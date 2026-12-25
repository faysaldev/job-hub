const assert = require('node:assert/strict');
const { suite, call, person, company, job, inDays, teammate, dist, model } = require('./support.cjs');
const { seedSkillTests } = require('../../scripts/seed-skill-tests.cjs');
const { seedDemoBilling, isLocalDatabase } = require('../../scripts/seed-demo-billing.cjs');
const test = suite();

test('company cards count only the jobs people can apply to', async () => {
  const owner = await person('recruiter'), acme = await company(owner, 'Counting House');
  await company(await person('recruiter'), 'Counting Quiet');
  await job(owner, acme); await job(owner, acme, { title: 'Designer' });
  await job(owner, acme, { status: 'draft', isActive: false });
  await job(owner, acme, { status: 'closed', isActive: false });
  await job(owner, acme, { applicationDeadline: inDays(-1) });
  const { data } = await call('GET', '/recruiter-company/all?search=Counting');
  assert.deepEqual(data.companies.map((row) => [row.companyName, row.openJobs]).sort(), [['Counting House', 2], ['Counting Quiet', 0]]);
});

test('profile and company limits come back with the field and a clear message', async () => {
  const seeker = await person('seeker'), owner = await person('recruiter');
  await company(owner);
  await call('POST', '/job-seekers', seeker, { designation: 'Developer' });
  const profile = await call('PUT', '/job-seekers', seeker, { designation: 'x'.repeat(121), aboutMe: 'y'.repeat(3001) });
  assert.equal(profile.status, 400, JSON.stringify(profile.body));
  assert.deepEqual(profile.body.errors.map((row) => row.field).sort(), ['aboutMe', 'designation']);
  assert.match(profile.body.errors[0].message, /characters or fewer/);
  const about = await call('PUT', '/recruiter-company', owner, { description: 'z'.repeat(5001) });
  assert.equal(about.status, 400, JSON.stringify(about.body));
  assert.equal(about.body.errors[0].field, 'description');
  const weak = await call('POST', '/auth/register', null, { name: 'New Person', email: 'weak@example.com', phoneNumber: '01700000000', password: 'onlyletters', role: 'seeker' });
  assert.equal(weak.status, 400);
  assert.equal(weak.body.errors[0].message, 'Include at least one number');
});

test('starter skill tests can be taken, and adding them twice changes nothing', async () => {
  await assert.rejects(seedSkillTests(true), /administrator/);
  await person('admin');
  assert.equal((await seedSkillTests(false)).length, 4);
  assert.equal(await dist('domains/SkillTests/skill-test.model').default.countDocuments(), 0, 'a dry run adds nothing');
  assert.equal((await seedSkillTests(true)).length, 4);
  assert.deepEqual(await seedSkillTests(true), []);
  const { testInput } = dist('domains/SkillTests/skill-test.validation');
  for (const row of require('../../scripts/starter-skill-tests.cjs')) assert.equal(testInput.safeParse(row).success, true, row.title);

  const seeker = await person('seeker');
  await model('Seeker/seeker').create({ userId: seeker.id, skills: [] });
  const listed = (await call('GET', '/skill-tests', seeker)).data.tests;
  assert.equal(listed.length, 4);
  const started = await call('POST', `/skill-tests/${listed[0]._id}/start`, seeker);
  assert.equal(started.data.questions.length, 8, JSON.stringify(started.body));
  assert.equal(JSON.stringify(started.data).includes('"correct"'), false, 'the right answers are never sent');
});

test('demo invoices match the plan, and never go to a database elsewhere', async () => {
  const demo = await company(await person('recruiter')), real = await company(await person('recruiter'));
  const Account = model('Billing/billing.account'), Invoice = model('Billing/billing.invoice');
  const snapshot = { key: 'growth', version: 1, name: 'Growth', priceCents: 5900, currency: 'usd', limits: { activeJobs: 20, teamSeats: 3, monthlyCredits: 1 } };
  await Account.create({ companyId: demo._id, stripeStatus: 'active', snapshot, paidThrough: inDays(300) });
  await Account.create({ companyId: real._id, stripeStatus: 'active', snapshot, paidThrough: inDays(20), stripeSubscriptionId: 'sub_real' });
  await seedDemoBilling(true); await seedDemoBilling(true);
  assert.equal(await Invoice.countDocuments({ companyId: real._id }), 0);
  const rows = await Invoice.find({ companyId: demo._id }).lean();
  assert.deepEqual(rows.map((row) => [row.amountPaidCents, row.planKey]), [[5900, 'growth']]);
  assert.match(rows[0].stripeInvoiceId, /^in_demo_/);
  assert.deepEqual(['mongodb://localhost:27018/x', 'mongodb+srv://user:pw@cluster.example.net/x', undefined].map(isLocalDatabase), [true, false, false]);
});

test('the candidate overview counts only what is still ahead, and what waits for an answer', async () => {
  const owner = await person('recruiter'), acme = await company(owner), seeker = await person('seeker');
  const [first, second] = [await job(owner, acme, { title: 'Baker' }), await job(owner, acme, { title: 'Cook' })];
  const make = (listing, fields) => model('Applications/application').create({ job_id: listing._id, applicant: seeker.id, resume_url: 'https://example.com/r.pdf', ...fields });
  const offered = await make(first, { status: 'offer', offer: { salary: 1, currency: 'USD', status: 'sent', expiresAt: inDays(3) } });
  await make(second, { status: 'interview', createdAt: inDays(-20) });
  const meet = (startAt, more = {}) => model('Interviews/interviews').create({ application_id: offered._id, job_id: first._id, interviewer: owner.id, interviewee: seeker.id,
    date: startAt, start_time: '10:00', end_time: '10:30', startAt, endAt: new Date(+startAt + 1800_000), ...more });
  await meet(inDays(-5)); await meet(inDays(2), { note: 'private to the team' }); await meet(inDays(4), { status: 'cancelled' });
  const { data } = await call('GET', '/generals/seeker-dashboard-stats', seeker);
  assert.equal(data.interviews.total, 1); assert.equal(data.interviews.next[0].job_id.title, 'Baker'); assert.equal(data.interviews.next[0].note, undefined);
  assert.deepEqual(data.waiting, { interviewTimes: 0, jobOffers: 1, talkOffers: 0, tests: 0, messages: 0 });
  assert.equal(data.applications.total, 2); assert.equal(data.applications.thisWeek, 1);
  assert.deepEqual(data.applications.perWeek.map((week) => week.count), [0, 0, 0, 0, 0, 1, 0, 1]);
  assert.ok(data.profileGaps.includes('resume')); assert.equal(data.recent.length, 2); assert.equal(data.recent[0].job_id.company.companyName, 'Acme');
});

test('the recruiter overview lists what needs doing, and an interviewer sees no applicants', async () => {
  const owner = await person('recruiter'), acme = await company(owner), seeker = await person('seeker'), helper = await teammate(owner, acme, 'interviewer');
  const other = await person('recruiter'), rival = await company(other); const soon = await job(owner, acme, { title: 'Closing', applicationDeadline: inDays(3) });
  await job(owner, acme, { status: 'draft', isActive: false }); await job(other, rival, { applicationDeadline: inDays(2) });
  const mine = await model('Applications/application').create({ job_id: soon._id, applicant: seeker.id, resume_url: 'https://example.com/r.pdf' });
  const meet = (startAt, interviewer) => model('Interviews/interviews').create({ application_id: mine._id, job_id: soon._id, interviewer, interviewee: seeker.id,
    date: startAt, start_time: '10:00', end_time: '10:30', startAt, endAt: new Date(+startAt + 1800_000) });
  await meet(inDays(-1), owner.id); await meet(inDays(1), owner.id); await meet(inDays(2), helper.id);
  const { data } = await call('GET', '/generals/recruiter-dashboard-stats', owner);
  assert.deepEqual(data.waiting, { newApplicants: 1, toFinish: 1, offersOut: 0, offersAccepted: 0, drafts: 1, messages: 0 });
  await mine.updateOne({ $set: { status: 'offer', offer: { salary: 1, currency: 'USD', status: 'accepted', expiresAt: inDays(3) } } });
  const later = (await call('GET', '/generals/recruiter-dashboard-stats', owner)).data.waiting;
  assert.deepEqual([later.newApplicants, later.offersOut, later.offersAccepted], [0, 0, 1], 'an accepted offer still needs the hire');
  assert.deepEqual(data.closing.map((row) => [row.title, row.applicants]), [['Closing', 1]]);
  assert.equal(data.applicants.newest.length, 1); assert.equal(data.applicants.newest[0].applicant.email, undefined);
  assert.equal(data.applicants.perDay.length, 30); assert.equal(data.applicants.perDay[29].count, 1); assert.equal(data.interviews.total, 2);
  const limited = (await call('GET', '/generals/recruiter-dashboard-stats', helper)).data;
  assert.equal(limited.interviews.total, 1); assert.deepEqual(limited.applicants.newest, []); assert.equal(limited.waiting.newApplicants, 0);
  assert.equal((await call('GET', '/generals/recruiter-dashboard-stats', seeker)).status, 403);
});
