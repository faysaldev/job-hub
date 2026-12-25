const assert = require('node:assert/strict');
const { suite, call, person, company, job, teammate, apply, model, inDays, eventually } = require('./support.cjs');
const test = suite();
const act = (id, user, body) => call('PATCH', `/applications/${id}`, user, body);
const setup = async () => {
  const [owner, seeker, stranger] = [await person('recruiter'), await person('seeker'), await person('recruiter')];
  const employer = await company(owner, 'Nimbus'), other = await company(stranger, 'Elsewhere'), listing = await job(owner, employer, { title: 'Port planner' });
  await apply(seeker, listing);
  const { _id } = await model('Applications/application').findOne({ applicant: seeker.id });
  return { owner, seeker, stranger, employer, other, listing, id: String(_id) };
};
const letterOf = (user, employer, fields = {}) => model('Asset/asset').create({ owner: user.id, companyId: employer._id, kind: 'offer-letter', status: 'ready', visibility: 'private',
  bucket: 'private', key: `offer-letter/${Math.random()}`, fileName: 'Offer.pdf', mimeType: 'application/pdf', size: 1200, ...fields });

test('an offer carries its terms and a letter, and can be changed until it is answered', async () => {
  const { owner, seeker, stranger, employer, other, id } = await setup();
  await act(id, owner, { action: 'stage', status: 'shortlisted' });
  const letter = await letterOf(owner, employer), foreign = await letterOf(stranger, other);
  const offer = { action: 'offer', salary: 70000, currency: 'USD', period: 'yearly', startDate: inDays(40), contract: '12-months', trialMonths: 3, terms: 'Two days in the office', expiresAt: inDays(5) };
  assert.equal((await act(id, owner, { ...offer, letterId: String(foreign._id) })).status, 404, 'only an own upload');
  assert.equal((await act(id, owner, { ...offer, startDate: inDays(-5) })).status, 400);
  assert.equal((await call('GET', `/assets/${letter._id}/access`, seeker)).status, 404, 'not before it is sent');
  assert.equal((await act(id, owner, { ...offer, letterId: String(letter._id) })).status, 200);
  const seen = (await call('GET', `/applications/${id}`, seeker)).data.offer;
  assert.deepEqual([seen.period, seen.contract, seen.trialMonths, seen.terms, seen.letter.name], ['yearly', '12-months', 3, 'Two days in the office', 'Offer.pdf']);
  assert.equal((await call('GET', `/assets/${letter._id}/access`, seeker)).status, 200);
  assert.equal((await call('GET', `/assets/${letter._id}/access`, await teammate(owner, employer))).status, 200);
  assert.equal((await call('GET', `/assets/${letter._id}/access`, stranger)).status, 404);

  assert.equal((await act(id, owner, offer)).status, 409, 'not replaced by accident');
  assert.equal((await act(id, owner, { ...offer, change: true, salary: 74000, letterId: String(letter._id) })).status, 200);
  assert.equal((await call('GET', `/applications/${id}`, seeker)).data.offer.salary, 74000);
  assert.ok(await eventually(() => model('Notifications/notifications').exists({ receiver: seeker.id, title: /was changed/ })));
  assert.equal((await act(id, seeker, { action: 'offer-response', decision: 'accepted' })).status, 200);
  assert.equal((await act(id, owner, { ...offer, change: true })).status, 409, 'an answered offer stays as it is');
});

test('the reason for a no stays in the team, and the person can be brought back', async () => {
  const { owner, seeker, id } = await setup();
  assert.equal((await act(id, owner, { action: 'stage', status: 'under_review', message: 'Hello' })).status, 400);
  assert.equal((await act(id, owner, { action: 'stage', status: 'rejected', note: 'Pay expectation too high', message: 'Thank you {{candidate_name}}, not this time for {{job_title}}.' })).status, 200);
  const own = await call('GET', `/applications/${id}`, seeker);
  assert.match(own.data.employer_message, /^Thank you seeker \d+, not this time for Port planner\.$/);
  assert.doesNotMatch(JSON.stringify([own.body, (await call('GET', '/applications', seeker)).body, (await call('GET', '/users/export', seeker)).body]), /too high/);
  const page = (await call('GET', `/applications/recruiter/${id}`, owner)).data;
  assert.equal(page.rejection_note, 'Pay expectation too high');
  assert.equal(page.stageHistory.at(-1).by, 'recruiter 1'.replace('1', page.stageHistory.at(-1).by.split(' ')[1]));
  assert.equal((await act(id, owner, { action: 'stage', status: 'hired' })).status, 409);
  assert.equal((await act(id, owner, { action: 'stage', status: 'under_review' })).status, 200);
  const back = (await call('GET', `/applications/recruiter/${id}`, owner)).data;
  assert.deepEqual([back.status, back.rejection_note, back.employer_message], ['under_review', undefined, undefined]);
});

test('recruiters find people by name or job, only among their own', async () => {
  const { owner, seeker, stranger, employer, other, id } = await setup();
  const name = (await model('User/user').findById(seeker.id)).name, find = async (user, query) => (await call('GET', `/applications/recruiter?${query}`, user)).data;
  assert.equal((await find(owner, `q=${encodeURIComponent(name.toUpperCase())}`)).length, 1);
  assert.equal((await find(owner, 'q=port%20pl')).length, 1);
  assert.equal((await find(owner, 'q=.*')).length, 0, 'signs are plain text');
  await job(stranger, other, { title: 'Port planner' });
  assert.equal((await find(stranger, 'q=port')).length, 0);
  assert.equal((await find(owner, 'status=under_review,shortlisted')).length, 0);
  await act(id, owner, { action: 'stage', status: 'shortlisted' });
  assert.equal((await find(owner, 'status=under_review,shortlisted')).length, 1);
  assert.equal((await call('GET', '/applications/recruiter?status=applied,nope', owner)).status, 400);
  assert.equal((await call('GET', `/applications/recruiter/${id}`, stranger)).status, 404);
  assert.equal((await call('GET', `/applications/recruiter/${id}`, seeker)).status, 403);
  assert.equal((await call('GET', `/applications/recruiter/${id}`, await teammate(owner, employer, 'interviewer'))).status, 403);
});

test('job posts are counted, searched and copied as a draft', async () => {
  const { owner, seeker, stranger, employer, listing } = await setup();
  await job(owner, employer, { title: 'Old post', status: 'closed', isActive: false, screeningQuestions: [{ question: 'Can you travel?', type: 'yes_no', required: true, knockout: { accept: ['yes'] } }] });
  const list = (await call('GET', '/job/mine', owner)).data;
  assert.deepEqual(list.counts, { published: 1, closed: 1 });
  assert.equal(list.jobs.find((row) => row._id === String(listing._id)).applicants, 1);
  const found = (await call('GET', '/job/mine?q=old', owner)).data;
  assert.equal(found.jobs.length, 1);
  const copy = await call('POST', `/job/${found.jobs[0]._id}/copy`, owner);
  assert.equal(copy.status, 201);
  const saved = await model('Jobs/job').findOne({ status: 'draft' }).select('+screeningQuestions.knockout').lean();
  assert.deepEqual([saved.title, saved.screeningQuestions[0].knockout.accept[0], saved.publishedAt], ['Old post', 'yes', undefined]);
  assert.equal((await call('POST', `/job/${found.jobs[0]._id}/copy`, stranger)).status, 404);

  const home = (await call('GET', '/generals/recruiter-dashboard-stats', owner)).data;
  assert.deepEqual(home.jobs.map((row) => row.stages), [{ applied: 1 }]);
  const numbers = (await call('GET', '/operations/recruiter/analytics?days=90', owner)).data;
  assert.equal(numbers.windowDays, 90);
  assert.deepEqual(numbers.progress, { applied: 1, read: 0, interview: 0, offer: 0, hired: 0 });
  assert.equal(numbers.jobs[0].applied, 1);
  assert.deepEqual([home.planName !== undefined, home.unread.length, home.toRate.length], [true, 0, 0]);
  const { menu } = (await call('GET', '/generals/header-stats', owner)).data;
  assert.deepEqual([menu.applicants, menu.interviews, menu.messages, menu.company.name], [1, 0, 0, 'Nimbus']);
  const { tests, results } = (await call('GET', '/skill-tests/manage', owner)).data;
  assert.deepEqual([tests, results], [[], []]);
  void seeker;
});
