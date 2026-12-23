const assert = require('node:assert/strict');
const { suite, call, person, company, job, jobFields, teammate, apply, eventually, inDays, dist, model } = require('./support.cjs');
const test = suite();

const setup = async () => {
  const owner = await person('recruiter'), seeker = await person('seeker');
  const employer = await company(owner);
  return { owner, seeker, employer };
};
const QUESTIONS = [
  { question: 'Years of React?', type: 'number', knockout: { min: 3 } },
  { question: 'Can you work in Dhaka?', type: 'yes_no', required: false, knockout: { accept: ['yes'] } },
  { question: 'Preferred shift', type: 'choice', options: ['Day', 'Night'], knockout: { accept: ['Day', 'Night'] } },
  { question: 'Why us?', type: 'text', required: false },
];
const publish = (user, fields = {}) => call('POST', '/job', user, { ...jobFields, applicationDeadline: inDays(60), ...fields });
const send = (user, jobId, answers) => call('POST', '/applications', user, { job_id: jobId, resume_url: 'https://example.com/r.pdf',
  ...(answers ? { screening_answers: answers } : {}) });
const HIDDEN = /knockout|passed|screeningFlagged/;

test('must-have questions flag an application, and candidates never see the rule or the result', async () => {
  const { owner, seeker } = await setup();
  const other = await person('seeker');
  const created = await publish(owner, { screeningQuestions: QUESTIONS });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const jobId = created.data._id;
  const own = (await call('GET', `/job/${jobId}`, owner)).data.screeningQuestions;
  assert.deepEqual(own[0].knockout.min, 3);
  assert.equal(own[1].required, true, 'a must-have question cannot be skipped');
  assert.equal(own[2].knockout, undefined, 'a rule that accepts everything is dropped');
  for (const viewer of [undefined, seeker]) {
    const seen = await call('GET', `/job/${jobId}`, viewer);
    assert.equal(seen.data.screeningQuestions.length, 4);
    assert.doesNotMatch(JSON.stringify(seen.body), HIDDEN);
  }
  for (const path of ['/job', `/job/author/${owner.id}`, '/generals/top-jobs'])
    assert.doesNotMatch(JSON.stringify((await call('GET', path)).body), HIDDEN);

  const [years, dhaka, shift, why] = own.map((row) => row._id);
  const answers = (n, place = 'yes') => [{ question_id: years, answer: n }, { question_id: dhaka, answer: place }, { question_id: shift, answer: 'Day' }];
  const missing = await send(seeker, jobId);
  assert.equal(missing.status, 422);
  assert.equal(missing.body.errors?.length ?? JSON.stringify(missing.body).split('Answer required').length - 1, 3, JSON.stringify(missing.body));
  assert.equal((await send(seeker, jobId, [{ question_id: years, answer: 'many' }, ...answers(1).slice(1)])).status, 422);
  assert.equal((await send(seeker, jobId, [...answers(5).slice(0, 2), { question_id: shift, answer: 'Evening' }])).status, 422);

  const weak = await send(seeker, jobId, answers(1));
  assert.equal(weak.status, 201, JSON.stringify(weak.body));
  assert.doesNotMatch(JSON.stringify(weak.body), HIDDEN);
  assert.equal((await send(other, jobId, [...answers('4'), { question_id: why, answer: 'I like it' }])).status, 201);
  const list = async (query = '') => (await call('GET', `/applications/recruiter?jobId=${jobId}${query}`, owner)).data;
  assert.equal((await list()).length, 2);
  const flagged = await list('&screening=flagged');
  assert.deepEqual(flagged.map((row) => row.applicant._id), [seeker.id]);
  assert.deepEqual(flagged[0].screeningAnswers.map((row) => row.passed), [false, true, undefined]);
  assert.deepEqual((await list('&screening=passed')).map((row) => row.applicant._id), [other.id]);
  assert.equal((await call('GET', '/applications/recruiter?screening=x', owner)).status, 400);
  assert.doesNotMatch(JSON.stringify((await call('GET', '/applications', seeker)).body), HIDDEN);
  assert.doesNotMatch(JSON.stringify((await call('GET', '/users/export', seeker)).body), HIDDEN);

  // Editing keeps question IDs, and old answers keep the wording the candidate saw.
  const edited = await call('PUT', `/job/${jobId}`, owner, { screeningQuestions: own.map((row, i) => i ? row : { ...row, question: 'Years of React Native?' }) });
  assert.equal(edited.status, 200, JSON.stringify(edited.body));
  assert.equal((await call('GET', `/job/${jobId}`, owner)).data.screeningQuestions[0]._id, years);
  assert.equal((await list())[0].screeningAnswers[0].question, 'Years of React?');
  // Applying again replaces the answers.
  await call('DELETE', `/applications/${weak.data.application._id}`, seeker);
  const again = await send(seeker, jobId, answers(9));
  assert.equal(again.status, 201, JSON.stringify(again.body));
  assert.doesNotMatch(JSON.stringify(again.body), HIDDEN);
  assert.equal((await list('&screening=flagged')).length, 0);
});

test('broken questions are refused', async () => {
  const { owner } = await setup();
  for (const bad of [{ question: 'Pick', type: 'choice', options: ['One'] }, { question: 'Pick', type: 'choice', options: ['A', 'A'] },
    { question: 'Pick', type: 'choice', options: ['A', 'B'], knockout: { accept: ['C'] } },
    { question: 'n', type: 'number', knockout: { min: 5, max: 2 } }, { question: '', type: 'text' }])
    assert.equal((await publish(owner, { screeningQuestions: [bad] })).status, 400, JSON.stringify(bad));
  assert.equal((await publish(owner, { screeningQuestions: Array(11).fill({ question: 'q', type: 'text' }) })).status, 400);
});

test('skills share one name on jobs and profiles, and every spelling is found', async () => {
  const { owner, seeker, employer } = await setup();
  const created = await publish(owner, { title: 'Skill names', skills: ['react.js', 'React', 'k8s', 'C++', 'C#', 'Underwater  Welding'], country: 'bd' });
  assert.deepEqual(created.data.skills, ['React', 'Kubernetes', 'C++', 'C#', 'Underwater Welding']);
  assert.equal(created.data.country, 'BD');
  await job(owner, employer, { title: 'Old spelling', skills: ['Node js'], description: 'x' });
  const titles = async (term) => (await call('GET', `/job?search=${encodeURIComponent(term)}`)).data.jobs.map((row) => row.title);
  assert.ok((await titles('kubernetes')).includes('Skill names'));
  assert.ok((await titles('K8S')).includes('Skill names'));
  assert.ok((await titles('nodejs')).includes('Old spelling'));
  assert.deepEqual(await titles('c'.repeat(5)), []);
  const profile = await call('POST', '/job-seekers', seeker, { skills: ['reactjs', 'React'], privacy: { profileVisibility: 'public', searchable: true } });
  assert.ok([200, 201].includes(profile.status), JSON.stringify(profile.body));
  await model('Seeker/seeker').updateOne({ userId: seeker.id }, { $set: { skills: ['React.JS', 'golang'] } });
  const found = async (skills) => JSON.stringify((await call('GET', `/job-seekers/all?skills=${encodeURIComponent(skills)}`, owner)).body).includes(seeker.id);
  assert.ok(await found('React,Go'));
  assert.ok(!(await found('React,Rust')));
  assert.ok((await call('GET', '/generals/skills')).data.includes('React'));
  // Removing the country again must work.
  assert.equal((await call('PUT', `/job/${created.data._id}`, owner, { country: '' })).status, 200);
});

test('templates belong to one company and refuse unknown placeholders', async () => {
  const { owner, employer } = await setup();
  const rival = await setup();
  const interviewer = await teammate(owner, employer, 'interviewer'), colleague = await teammate(owner, employer);
  const message = { kind: 'message', name: 'Hello', body: 'Hi {{candidate_name}}' };
  const saved = await call('POST', '/templates', owner, message);
  assert.equal(saved.status, 201, JSON.stringify(saved.body));
  const path = `/templates/${saved.data._id}`;
  assert.equal((await call('POST', '/templates', colleague, message)).status, 409);
  assert.equal((await call('POST', '/templates', owner, { ...message, name: 'Typo', body: 'Hi {{candidat}}' })).status, 400);
  assert.equal((await call('GET', '/templates', interviewer)).status, 403);
  assert.equal((await call('GET', '/templates', rival.seeker)).status, 403);
  const names = async (user, kind) => (await call('GET', `/templates?kind=${kind}`, user)).data.map((row) => row.name);
  assert.ok((await names(colleague, 'message')).includes('Hello'));
  assert.ok(!(await names(rival.owner, 'message')).includes('Hello'));
  assert.equal((await call('PUT', path, rival.owner, message)).status, 404);
  assert.equal((await call('DELETE', path, rival.owner)).status, 404);
  assert.equal((await call('PUT', path, colleague, { ...message, name: 'Hey' })).status, 200);
  assert.equal((await call('DELETE', path, owner)).status, 200);
  const role = await call('POST', '/templates', owner, { kind: 'job', name: 'Dev', job: { title: 'Dev', skills: ['js'], status: 'published', applicationDeadline: inDays(5) } });
  assert.equal(role.status, 201, JSON.stringify(role.body));
  assert.deepEqual(Object.keys(role.data.job).sort(), ['skills', 'title']);
  // Every ready-made template must pass the rules users' own templates follow.
  const { saveTemplate } = dist('domains/Templates/template.validation');
  for (const { _id, builtIn, ...template } of dist('domains/Templates/template.defaults').DEFAULT_TEMPLATES) {
    const parsed = saveTemplate.safeParse(template);
    assert.ok(parsed.success, `${_id}: ${JSON.stringify(parsed.error?.issues)}`);
    if (template.kind === 'job') assert.deepEqual(parsed.data.job.skills, template.job.skills);
  }
});

test('a bulk rejection reaches each candidate once, with their own name', async () => {
  const { owner, employer } = await setup();
  const rival = await setup();
  const listing = await job(owner, employer, { title: 'Bulk role' });
  const people = [await person('seeker'), await person('seeker'), await person('seeker')];
  const ids = [];
  for (const user of people) ids.push((await apply(user, listing)).data.application._id);
  const foreign = (await apply(rival.seeker, await job(rival.owner, rival.employer))).data.application._id;
  const body = { ids: [ids[0], ids[0], ids[1], foreign], status: 'rejected', message: 'Dear {{candidate_name}}, thanks for applying to {{job_title}} at {{company_name}}.' };
  const done = await call('POST', '/applications/bulk', owner, body);
  assert.equal(done.status, 200, JSON.stringify(done.body));
  assert.deepEqual([done.data.succeeded, done.data.failed], [2, 1]);
  assert.equal(done.data.results.find((row) => row.id === foreign).ok, false);
  assert.equal((await model('Applications/application').findById(foreign)).status, 'applied');
  assert.equal((await model('Applications/application').findById(ids[2])).status, 'applied');
  const mine = (await call('GET', '/applications', people[0])).data[0];
  assert.equal(mine.employer_message, `Dear ${(await model('User/user').findById(people[0].id)).name}, thanks for applying to Bulk role at Acme.`);
  const mails = () => model('Outbox').countDocuments({ to: people[0].email, purpose: 'activity' });
  assert.equal(await eventually(mails), 1);
  const repeat = await call('POST', '/applications/bulk', owner, { ...body, ids: [ids[0]] });
  assert.equal(repeat.data.failed, 1);
  assert.equal(await mails(), 1, 'no second email');
  assert.equal((await call('POST', '/applications/bulk', owner, { ids })).status, 400);
  assert.equal((await call('POST', '/applications/bulk', owner, { ids, status: 'hired' })).status, 400);
  assert.equal((await call('POST', '/applications/bulk', owner, { ids, message: '{{oops}}' })).status, 400);
  assert.equal((await call('POST', '/applications/bulk', people[2], body)).status, 403);
});

test('a bulk message lands in the chat and respects contact choices and blocks', async () => {
  const { owner, employer } = await setup();
  const listing = await job(owner, employer);
  const [open, quiet, blocker] = [await person('seeker'), await person('seeker'), await person('seeker')];
  const ids = [];
  for (const user of [open, quiet, blocker]) ids.push((await apply(user, listing)).data.application._id);
  assert.equal((await call('PUT', `/users/blocked/${owner.id}`, blocker, { blocked: true })).status, 200);
  // Moving on opens a chat; "quiet" is still at "applied" and has not allowed direct contact.
  const moved = await call('POST', '/applications/bulk', owner, { ids: [ids[0], ids[2]], status: 'shortlisted', message: 'Well done {{candidate_name}}' });
  assert.deepEqual(moved.data.results.map((row) => row.ok), [true, false], JSON.stringify(moved.data));
  assert.match(moved.data.results[1].error, /Stage changed, but/);
  const asked = await call('POST', '/applications/bulk', owner, { ids: [ids[0], ids[1]], message: 'When can you talk?' });
  assert.deepEqual(asked.data.results.map((row) => row.ok), [true, false], JSON.stringify(asked.data));
  const texts = (await model('Messages/message').find({ receiverId: open.id }).sort({ createdAt: 1 })).map((row) => row.content);
  assert.equal(texts.length, 2);
  assert.match(texts[0], /^Well done seeker/);
  assert.equal(await model('Messages/message').countDocuments({ receiverId: { $in: [quiet.id, blocker.id] } }), 0);
});

test('the sitemap lists open jobs only', async () => {
  const { owner, employer } = await setup();
  const live = await job(owner, employer), ended = await job(owner, employer, { applicationDeadline: inDays(-1) });
  const draft = await job(owner, employer, { status: 'draft', isActive: false });
  const ids = (await call('GET', '/job/sitemap')).data.map((row) => row._id);
  assert.ok(ids.includes(String(live._id)));
  for (const hidden of [ended, draft]) assert.ok(!ids.includes(String(hidden._id)));
});

test('erasing an account removes screening answers and company templates', async () => {
  const { owner, seeker } = await setup();
  const created = await publish(owner, { screeningQuestions: [{ question: 'Why?', type: 'text' }] });
  await send(seeker, created.data._id, [{ question_id: created.data.screeningQuestions[0]._id, answer: 'private words' }]);
  await call('POST', '/templates', owner, { kind: 'message', name: 'Bye', body: 'Bye' });
  await model('User/user').updateMany({ _id: { $in: [owner.id, seeker.id] } }, { $set: { isDeleted: true, deletedAt: inDays(-40) } });
  await dist('domains/User/account.services').eraseClosedAccounts();
  const left = await model('Applications/application').findOne({ applicant: seeker.id }).select('+screeningFlagged').lean();
  assert.ok(left && !left.screeningAnswers && left.screeningFlagged === undefined);
  assert.equal(await model('Templates/template').countDocuments({ createdBy: owner.id }), 0);
});
