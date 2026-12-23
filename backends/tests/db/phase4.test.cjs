const assert = require('node:assert/strict');
const { suite, call, person, company, job, teammate, apply, eventually, inDays, dist, model, push } = require('./support.cjs');
const test = suite();
const run = () => dist('scripts/phase4-scheduler').runScheduledTasks();
const day = (n) => inDays(n).toISOString().slice(0, 10);
const attempts = () => dist('domains/SkillTests/skill-test.model').TestAttempt;

const hiring = async (fields = {}) => {
  const owner = await person('recruiter'), seeker = await person('seeker');
  const employer = await company(owner); const listing = await job(owner, employer, fields);
  await model('Seeker/seeker').create({ userId: seeker.id, skills: ['js'], privacy: { profileVisibility: 'public', searchable: true } });
  const { data } = await apply(seeker, listing);
  const application = data.application._id;
  await call('PATCH', `/applications/${application}`, owner, { action: 'stage', status: 'under_review' });
  return { owner, seeker, employer, listing, application };
};
const invite = (owner, application, body = {}) => call('POST', '/interviews/invites', owner, { application_id: application, durationMinutes: 30, timeZone: 'UTC',
  meet_link: 'https://meet.example.com/room', windows: [{ date: day(3), start_time: '09:00', end_time: '10:30' }], ...body });

test('a candidate picks a time, moves it, and both sides are told', async () => {
  const { owner, seeker, application } = await hiring();
  const sent = await invite(owner, application);
  assert.equal(sent.status, 201, JSON.stringify(sent.body));
  assert.equal(sent.data.slots.length, 3);
  assert.equal((await model('Applications/application').findById(application)).status, 'interview');
  const [mine] = (await call('GET', '/interviews/invites', seeker)).data.invites;
  assert.equal(mine.slots.length, 3);
  assert.equal(mine.job_id.title, 'Developer');
  const book = (startAt) => call('POST', `/interviews/invites/${mine._id}/book`, seeker, { startAt });
  assert.equal((await book(inDays(9))).status, 409, 'only offered times');
  const booked = await book(mine.slots[1].startAt);
  assert.equal(booked.status, 200, JSON.stringify(booked.body));
  assert.equal(booked.data.start_time, '09:30');
  const moved = await book(mine.slots[2].startAt);
  assert.equal(moved.data._id, booked.data._id, 'moving keeps the same interview');
  assert.equal(moved.data.start_time, '10:00');
  assert.equal(await model('Interviews/interviews').countDocuments({ application_id: application }), 1);
  assert.ok(await eventually(() => model('Notifications/notifications').exists({ receiver: owner.id, title: /moved the interview/ })));
  assert.ok(await model('Messages/message').exists({ senderId: seeker.id, content: /moved the interview/ }), 'the chat says so too');
  // Once the team fixes a time, the old options are gone.
  const fixed = await call('PATCH', `/interviews/${booked.data._id}/reschedule`, owner, { date: day(5), start_time: '14:00', end_time: '15:00', timeZone: 'UTC' });
  assert.equal(fixed.status, 200, JSON.stringify(fixed.body));
  assert.equal((await book(mine.slots[0].startAt)).status, 409);
});

test('two candidates cannot take the same time, even at the same moment', async () => {
  const first = await hiring();
  const other = await person('seeker');
  const second = (await apply(other, first.listing)).data.application._id;
  await call('PATCH', `/applications/${second}`, first.owner, { action: 'stage', status: 'under_review' });
  const windows = [{ date: day(4), start_time: '09:00', end_time: '09:30' }];
  const a = (await invite(first.owner, first.application, { windows })).data, b = (await invite(first.owner, second, { windows })).data;
  const results = await Promise.all([call('POST', `/interviews/invites/${a._id}/book`, first.seeker, { startAt: a.slots[0].startAt }),
    call('POST', `/interviews/invites/${b._id}/book`, other, { startAt: b.slots[0].startAt })]);
  assert.deepEqual(results.map((row) => row.status).sort(), [200, 409], JSON.stringify(results.map((row) => row.body)));
  assert.equal(await model('Interviews/interviews').countDocuments({ interviewer: first.owner.id, status: 'scheduled' }), 1);
  const loser = results[0].status === 409 ? first.seeker : other;
  assert.equal((await call('GET', '/interviews/invites', loser)).data.invites.length <= 1, true);
  // Scheduling by hand at the same time is refused as well.
  const manual = await call('POST', '/interviews', first.owner, { application_id: second, job_id: String(first.listing._id), interviewee: other.id, date: day(4), start_time: '09:15', end_time: '10:00', timeZone: 'UTC' });
  assert.equal(manual.status, 409);
});

test('interview invitations: who may use them, and what ends them', async () => {
  const { owner, seeker, employer, application } = await hiring();
  const stranger = await person('seeker'), rival = await person('recruiter');
  await company(rival, 'Rival');
  assert.equal((await invite(rival, application)).status, 404);
  assert.equal((await invite(owner, application, { windows: [{ date: day(2), start_time: '09:00', end_time: '09:20' }] })).status, 400, 'too short for one interview');
  assert.equal((await invite(owner, application, { windows: [{ date: day(-2), start_time: '09:00', end_time: '11:00' }] })).status, 400, 'in the past');
  assert.equal((await invite(owner, application, { interviewer: rival.id })).status, 403);
  const interviewer = await teammate(owner, employer, 'interviewer');
  const one = (await invite(owner, application, { interviewer: interviewer.id })).data;
  const two = (await invite(owner, application, { interviewer: interviewer.id })).data;
  const invites = dist('domains/Interviews/interview.invite.model').default;
  assert.equal((await invites.findById(one._id)).status, 'cancelled', 'new times replace old ones');
  assert.equal((await call('POST', `/interviews/invites/${two._id}/book`, stranger, { startAt: two.slots[0].startAt })).status, 409);
  assert.equal((await call('DELETE', `/interviews/invites/${two._id}`, rival)).status, 404);
  await call('DELETE', `/applications/${application}`, seeker);
  assert.equal((await invites.findById(two._id)).status, 'cancelled', 'withdrawing ends the invitation');
  // Nobody chose in time.
  const again = await hiring();
  const open = (await invite(again.owner, again.application)).data;
  await invites.updateOne({ _id: open._id }, { expiresAt: inDays(-1) });
  assert.deepEqual((await run()).failed, []);
  assert.equal((await invites.findById(open._id)).status, 'expired');
  assert.ok(await model('Notifications/notifications').exists({ receiver: again.owner.id, title: /No interview time was chosen/ }));
});

test('reminders are sent once each, and the calendar file follows changes', async () => {
  const { owner, seeker, listing, application } = await hiring();
  const Interview = model('Interviews/interviews');
  const made = await call('POST', '/interviews', owner, { application_id: application, job_id: String(listing._id), interviewee: seeker.id, date: day(3), start_time: '09:00', end_time: '10:00',
    timeZone: 'UTC', meet_link: 'https://meet.example.com/a' });
  assert.equal(made.status, 201, JSON.stringify(made.body));
  const id = made.data._id, notices = () => model('Notifications/notifications').countDocuments({ receiver: seeker.id, title: /^Interview (within|starting)/ });
  const at = (startAt) => Interview.updateOne({ _id: id }, { startAt, endAt: new Date(startAt.getTime() + 3600_000), updatedAt: inDays(-2) }, { timestamps: false });
  await at(new Date(Date.now() + 20 * 3600_000));
  await run(); await run();
  assert.equal(await notices(), 1);
  await at(new Date(Date.now() + 40 * 60_000));
  await run(); await run();
  assert.equal(await notices(), 2);
  const calendar = (user) => call('GET', `/interviews/${id}/calendar.ics`, user);
  const file = await calendar(seeker);
  assert.equal(file.status, 200);
  assert.match(file.headers.get('content-type'), /text\/calendar/);
  assert.match(file.text, /^BEGIN:VCALENDAR\r\n/);
  assert.match(file.text, /SUMMARY:Interview: Developer at Acme\r\n/);
  assert.match(file.text, /SEQUENCE:0\r\n/);
  assert.ok(file.text.split('\r\n').every((line) => Buffer.byteLength(line) <= 75));
  assert.equal((await calendar(await person('seeker'))).status, 404);
  await call('PUT', `/interviews/${id}/status`, owner, { status: 'cancelled' });
  assert.match((await calendar(owner)).text, /SEQUENCE:1[\s\S]*STATUS:CANCELLED/);
});

const questions = [1, 2, 3, 4].map((n) => ({ text: `Question number ${n}?`, options: ['Right', 'Wrong', 'Also wrong'], correct: 0 }));
const quiz = { title: 'Rust basics', skill: 'Rust', questions, timeLimitMinutes: 10, passPercent: 75 };
const answer = (questionList, right) => questionList.map((question, index) => question.options.indexOf(index < right ? 'Right' : 'Wrong'));

test('passing a test gives a badge and the skill, and never shows the answers', async () => {
  const admin = await person('admin'), seeker = await person('seeker');
  await model('Seeker/seeker').create({ userId: seeker.id, skills: ['js'], privacy: { profileVisibility: 'public', searchable: true } });
  const made = await call('POST', '/skill-tests', admin, quiz);
  assert.equal(made.status, 201, JSON.stringify(made.body));
  const id = made.data._id;
  assert.equal((await call('POST', `/skill-tests/${id}/start`, seeker)).status, 404, 'a draft cannot be taken');
  await call('PATCH', `/skill-tests/${id}`, admin, { status: 'published' });
  assert.ok((await call('GET', '/skill-tests')).data.tests.some((row) => row._id === id && row.questionCount === 4 && !row.questions));
  const [one, two] = await Promise.all([call('POST', `/skill-tests/${id}/start`, seeker), call('POST', `/skill-tests/${id}/start`, seeker)]);
  assert.equal(one.data._id, two.data._id, 'two tabs share one sitting');
  assert.ok(!JSON.stringify(one.body).includes('correct'));
  const submit = (attempt, right) => call('POST', `/skill-tests/attempts/${attempt._id}/submit`, seeker, { answers: answer(attempt.questions, right) });
  const failed = await submit(one.data, 2);
  assert.deepEqual([failed.data.score, failed.data.passed, failed.data.questions], [50, false, undefined]);
  assert.equal((await submit(one.data, 4)).status, 409, 'one try per sitting');
  assert.equal((await call('POST', `/skill-tests/${id}/start`, seeker)).status, 409, 'must wait a week');
  await attempts().updateMany({ userId: seeker.id }, { startedAt: inDays(-8) });
  const passed = await submit((await call('POST', `/skill-tests/${id}/start`, seeker)).data, 3);
  assert.deepEqual([passed.data.score, passed.data.passed], [75, true]);
  const profile = await model('Seeker/seeker').findOne({ userId: seeker.id });
  assert.deepEqual([...profile.skills], ['js', 'Rust']);
  assert.equal(profile.badges[0].skill, 'Rust');
  const visible = (await call('GET', `/job-seekers/${profile._id}`)).data;
  assert.equal(visible.badges?.[0].skill, 'Rust', JSON.stringify(visible));
  assert.equal(visible.badges[0].score, undefined, 'the score stays private');
  assert.equal((await call('POST', `/skill-tests/${id}/start`, seeker)).status, 409, 'already has the badge');
  const owner = await person('recruiter'), employer = await company(owner), listing = await job(owner, employer, { skills: ['Rust'] });
  const { candidates } = (await call('GET', `/job/${listing._id}/candidates`, owner)).data;
  assert.deepEqual(candidates.find((row) => row._id === String(profile._id)).match.verifiedSkills, ['Rust']);
});

test('late answers do not count', async () => {
  const admin = await person('admin'), seeker = await person('seeker');
  await model('Seeker/seeker').create({ userId: seeker.id, skills: [] });
  const id = (await call('POST', '/skill-tests', admin, quiz)).data._id;
  await call('PATCH', `/skill-tests/${id}`, admin, { status: 'published' });
  const attempt = (await call('POST', `/skill-tests/${id}/start`, seeker)).data;
  await attempts().updateOne({ _id: attempt._id }, { dueAt: new Date(Date.now() - 60_000) });
  assert.equal((await call('POST', `/skill-tests/attempts/${attempt._id}/submit`, seeker, { answers: answer(attempt.questions, 4) })).status, 409);
  assert.deepEqual((await call('GET', '/skill-tests/mine', seeker)).data.attempts.map((row) => [row.status, row.passed]), [['expired', false]]);
});

test('a company tests its own applicants, within its plan, and only it sees the result', async () => {
  const { owner, seeker, application } = await hiring();
  const rival = await person('recruiter'); await company(rival, 'Rival');
  const id = (await call('POST', '/skill-tests', owner, quiz)).data._id;
  const send = (user, ids = [application], test = id) => call('POST', `/skill-tests/${test}/send`, user, { applicationIds: ids });
  assert.equal((await send(owner)).status, 409, 'not published yet');
  await call('PATCH', `/skill-tests/${id}`, owner, { status: 'published' });
  assert.equal((await send(rival)).status, 409);
  assert.equal((await call('GET', `/skill-tests/manage/${id}`, rival)).status, 404);
  assert.ok(!(await call('GET', '/skill-tests')).data.tests.some((row) => row._id === id), 'not a public test');
  assert.equal((await call('POST', `/skill-tests/${id}/start`, seeker)).status, 404);
  assert.equal((await send(owner)).data.succeeded, 1);
  assert.match((await send(owner)).data.results[0].error, /already sent/);
  const [waiting] = (await call('GET', '/skill-tests/mine', seeker)).data.attempts;
  assert.deepEqual([waiting.status, waiting.companyName, waiting.questions], ['invited', 'Acme', undefined]);
  const started = (await call('POST', `/skill-tests/attempts/${waiting._id}/start`, seeker)).data;
  await call('POST', `/skill-tests/attempts/${waiting._id}/submit`, seeker, { answers: answer(started.questions, 4) });
  const [row] = (await call('GET', '/applications/recruiter', owner)).data;
  assert.deepEqual([row.tests[0].score, row.tests[0].passed], [100, true]);
  assert.equal((await model('Seeker/seeker').findOne({ userId: seeker.id })).badges, undefined, 'a company test gives no public badge');
  // Free plan: five a month.
  await attempts().insertMany([1, 2, 3, 4].map(() => ({ testId: id, userId: seeker.id, companyId: row.job_id.companyId, title: 'x', skill: 'x', status: 'expired', questions: [], timeLimitMinutes: 10, passPercent: 50 })));
  const other = (await call('POST', '/skill-tests', owner, quiz)).data._id;
  await call('PATCH', `/skill-tests/${other}`, owner, { status: 'published' });
  assert.match((await send(owner, [application], other)).data.results[0].error, /5 skill tests a month/);
});

test('referral links count visits, applications and hires without naming anyone', async () => {
  const { owner, listing } = await hiring();
  const friend = await person('seeker'), candidate = await person('seeker'), jobId = String(listing._id);
  const { code } = (await call('POST', '/referrals', friend, { jobId })).data;
  assert.equal((await call('POST', '/referrals', friend, { jobId })).data.code, code, 'one link per job');
  assert.equal((await call('POST', `/referrals/${code}/visit`, undefined, { jobId })).data.valid, true);
  assert.equal((await call('POST', `/referrals/${code}/visit`, friend, { jobId })).data.valid, false, 'own visits do not count');
  assert.equal((await call('POST', '/referrals/not-a-real-code/visit', undefined, { jobId })).data.valid, false);
  const body = { job_id: jobId, resume_url: 'https://example.com/resume.pdf', referral_code: code };
  const own = await call('POST', '/applications', friend, body);
  assert.equal(own.status, 201);
  const applied = await call('POST', '/applications', candidate, body);
  assert.equal(applied.data.application.referral, undefined, 'the candidate gets no referrer ID');
  const [mine] = (await call('GET', '/referrals/mine', friend)).data.referrals;
  assert.deepEqual([mine.clicks, mine.applied, mine.hired], [1, 1, 0], 'referring yourself does not count');
  const row = (await call('GET', '/applications/recruiter', owner)).data.find((entry) => entry.applicant._id === candidate.id);
  assert.match(row.referredBy, /^seeker/);
  for (const status of ['under_review', 'shortlisted', 'interview', 'hired']) await call('PATCH', `/applications/${applied.data.application._id}`, owner, { action: 'stage', status });
  const notice = await eventually(() => model('Notifications/notifications').findOne({ receiver: friend.id, title: /was hired/ }));
  assert.ok(notice);
  assert.notEqual(String(notice.sender), candidate.id, 'the notice must not reveal the candidate');
  const team = (await call('GET', '/referrals/company', owner)).data;
  assert.deepEqual(team.totals, { clicks: 1, applied: 1, hired: 1 });
  assert.ok(!JSON.stringify((await call('GET', '/referrals/mine', friend)).data).includes(candidate.id));
});

test('push notices reach signed-in browsers only', async () => {
  const user = await person('seeker'), other = await person('seeker');
  const { createNotification } = dist('domains/Notifications/notifications.service'), { flushPush } = dist('domains/Notifications/push.services');
  const Subscription = dist('domains/Notifications/push.model').default;
  const target = (name) => ({ endpoint: `https://fcm.googleapis.com/fcm/send/${name}`, keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) } });
  assert.equal((await call('GET', '/notifications/push/key', user)).data.publicKey, 'public');
  for (const endpoint of ['https://127.0.0.1/x', 'https://evil.example/x', 'http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.evil.example/x', 'https://fcm.googleapis.com:8443/x'])
    assert.equal((await call('POST', '/notifications/push', user, { ...target('a'), endpoint })).status, 400, endpoint);
  assert.equal((await call('POST', '/notifications/push', user, target('phone'))).status, 200);
  const notify = async (receiver) => { await createNotification({ title: 'Hello', link: '/notifications', sender: other.id, receiver: receiver.id }); await flushPush(); };
  push.sent.length = 0;
  await notify(user); await notify(other);
  assert.deepEqual(push.sent.map((row) => [row.title, row.link]), [['Hello', '/notifications']]);
  await call('POST', '/notifications/push', other, target('phone'));
  assert.equal(String((await Subscription.findOne({ endpoint: /phone$/ })).userId), other.id, 'the browser follows whoever is signed in');
  push.fail = 410; await notify(other); push.fail = 0;
  assert.equal(await Subscription.countDocuments({ userId: other.id }), 0, 'an ended subscription is dropped');
  await call('POST', '/notifications/push', user, target('laptop'));
  await dist('domains/Auth/auth.token.services').revokeAllSessions(user.id);
  assert.equal(await Subscription.countDocuments({ userId: user.id }), 0, 'signing out ends it');
});

test('data download and erasure cover tests, referrals and invitations', async () => {
  const { owner, seeker, listing, application } = await hiring();
  await invite(owner, application);
  const id = (await call('POST', '/skill-tests', owner, quiz)).data._id;
  await call('PATCH', `/skill-tests/${id}`, owner, { status: 'published' });
  await call('POST', `/skill-tests/${id}/send`, owner, { applicationIds: [application] });
  await call('POST', '/referrals', seeker, { jobId: String(listing._id) });
  const account = dist('domains/User/account.services');
  const data = await account.exportAccount(seeker.id);
  assert.deepEqual([data.skillTests.length, data.interviewInvites.length, data.referrals.length], [1, 1, 1]);
  assert.ok(!JSON.stringify(data.skillTests).includes('correct'));
  await account.closeAccount(seeker.id);
  await model('User/user').updateOne({ _id: seeker.id }, { deletedAt: inDays(-31) });
  await account.eraseClosedAccounts();
  for (const Model of [attempts(), dist('domains/Interviews/interview.invite.model').default, dist('domains/Referrals/referral.model').default])
    assert.equal(await Model.countDocuments({ $or: [{ userId: seeker.id }, { interviewee: seeker.id }, { referrerId: seeker.id }] }), 0, Model.modelName);
});
