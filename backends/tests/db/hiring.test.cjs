const assert = require('node:assert/strict');
const { suite, call, person, company, job, jobFields, teammate, apply, eventually, inDays, dist, model } = require('./support.cjs');
const test = suite();

const setup = async () => {
  const owner = await person('recruiter'), seeker = await person('seeker');
  const employer = await company(owner);
  return { owner, seeker, employer, listing: await job(owner, employer) };
};
const act = (id, user, body) => call('PATCH', `/applications/${id}`, user, body);

test('a withdrawn application can be sent again, a rejected one cannot', async () => {
  const { owner, seeker, listing } = await setup();
  const first = await apply(seeker, listing);
  assert.equal(first.status, 201, JSON.stringify(first.body));
  const id = first.data.application._id;
  assert.equal((await apply(seeker, listing)).status, 409);
  assert.equal((await call('DELETE', `/applications/${id}`, seeker)).status, 200);
  assert.equal((await apply(seeker, listing)).status, 201);
  assert.equal(await model('Applications/application').countDocuments({ applicant: seeker.id }), 1);
  assert.equal((await act(id, owner, { action: 'stage', status: 'rejected' })).status, 200);
  assert.equal((await apply(seeker, listing)).status, 409);
});

test('an expired offer can be replaced, and both sides are told', async () => {
  const { owner, seeker, listing } = await setup();
  const id = (await apply(seeker, listing)).data.application._id;
  for (const status of ['under_review', 'interview']) assert.equal((await act(id, owner, { action: 'stage', status })).status, 200);
  const offer = { action: 'offer', salary: 5000, currency: 'USD', expiresAt: inDays(5) };
  assert.equal((await act(id, owner, offer)).status, 200);
  assert.equal((await act(id, owner, offer)).status, 409, 'a live offer is not replaced');
  await model('Applications/application').updateOne({ _id: id }, { $set: { 'offer.expiresAt': inDays(-1) } });
  assert.equal((await act(id, seeker, { action: 'offer-response', decision: 'accepted' })).status, 409);
  assert.equal(await dist('domains/Applications/application.services').default.expireOffers(), 1);
  assert.ok(await model('Notifications/notifications').exists({ receiver: owner.id, title: /expired without an answer/ }));
  const again = await act(id, owner, offer);
  assert.equal(again.status, 200, JSON.stringify(again.body));
  assert.equal((await act(id, seeker, { action: 'offer-response', decision: 'accepted' })).status, 200);
  assert.equal((await act(id, owner, { action: 'stage', status: 'hired' })).status, 200);
});

test('withdrawing cancels interviews, and a candidate cannot be double-booked', async () => {
  const { owner, seeker, employer, listing } = await setup();
  const other = await job(owner, employer, { title: 'Second' });
  const colleague = await teammate(owner, employer);
  const ids = [];
  for (const target of [listing, other]) {
    const id = (await apply(seeker, target)).data.application._id;
    await act(id, owner, { action: 'stage', status: 'under_review' });
    ids.push(id);
  }
  const slot = { interviewee: seeker.id, date: inDays(3).toISOString().slice(0, 10), start_time: '10:00', end_time: '11:00', timeZone: 'UTC' };
  const booked = await call('POST', '/interviews', owner, { ...slot, application_id: ids[0], job_id: String(listing._id) });
  assert.equal(booked.status, 201, JSON.stringify(booked.body));
  const clash = await call('POST', '/interviews', owner, { ...slot, application_id: ids[1], job_id: String(other._id), interviewer: colleague.id });
  assert.equal(clash.status, 409, JSON.stringify(clash.body));
  assert.equal((await call('DELETE', `/applications/${ids[0]}`, seeker)).status, 200);
  assert.equal((await model('Interviews/interviews').findOne({ application_id: ids[0] })).status, 'cancelled');
});

test('applications, interviews and offers send email unless switched off', async () => {
  const { owner, seeker, listing } = await setup();
  const emails = (user) => model('Outbox').countDocuments({ to: user.email, purpose: 'activity' });
  const id = (await apply(seeker, listing)).data.application._id;
  assert.ok(await eventually(() => emails(owner)), 'recruiter hears about the application');
  await act(id, owner, { action: 'stage', status: 'under_review' });
  const before = await eventually(() => emails(seeker));
  assert.ok(before, 'candidate hears about progress');
  assert.equal((await call('PATCH', '/users/update', seeker, { emailPreferences: { activity: false } })).status, 200);
  await act(id, owner, { action: 'offer', salary: 1, currency: 'USD', expiresAt: inDays(5) });
  assert.ok(await model('Notifications/notifications').exists({ receiver: seeker.id, title: /New offer/ }));
  assert.equal(await emails(seeker), before);
  const user = await model('User/user').findById(seeker.id).lean();
  assert.deepEqual(user.emailPreferences, { activity: false, jobAlerts: true });
});

test('job alerts and followed employers send one email per new batch', async () => {
  const { owner, seeker, employer } = await setup();
  const search = await model('SavedJobs/savedsearch').create({ userId: seeker.id, name: 'Rust', filters: { q: 'Rustacean' },
    alertsEnabled: true, frequency: 'daily', lastCheckedAt: inDays(-2) });
  await model('SavedJobs/company-follow').create({ userId: seeker.id, companyId: employer._id, lastCheckedAt: inDays(-1) });
  await job(owner, employer, { title: 'Rustacean' });
  const { runScheduledTasks } = dist('scripts/phase4-scheduler');
  const { failed } = await runScheduledTasks();
  assert.deepEqual(failed, []);
  assert.equal(await model('Outbox').countDocuments({ to: seeker.email, purpose: 'job-alert' }), 2);
  await runScheduledTasks();
  assert.equal(await model('Outbox').countDocuments({ to: seeker.email, purpose: 'job-alert' }), 2);
  assert.ok((await model('SavedJobs/savedsearch').findById(search._id)).lastCheckedAt > inDays(-1));
});

test('salary filters compare yearly pay in one currency', async () => {
  const { owner, employer } = await setup();
  const make = (title, fields) => job(owner, employer, { title: `Pay ${title}`, category: 'Pay', ...fields });
  await make('hourly', { salaryMin: 40, salaryMax: 60, salaryPeriod: 'hourly' });
  await make('monthly', { salaryMin: 1000, salaryMax: 1500, salaryPeriod: 'monthly' });
  await make('taka', { salaryMin: 900000, salaryMax: 990000, salaryCurrency: 'BDT' });
  const search = async (query) => (await call('GET', `/job?category=Pay&${query}`)).data.jobs.map((row) => row.title).sort();
  assert.deepEqual(await search('minSalary=50000'), ['Pay hourly']);
  assert.deepEqual(await search('maxSalary=20000'), ['Pay monthly']);
  assert.deepEqual(await search('salaryRanges=0-30k'), ['Pay monthly']);
  assert.deepEqual(await search('minSalary=50000&currency=BDT'), ['Pay taka']);
  assert.equal((await search('')).length, 3);
});

test('editing a live job keeps its saved draft private until it is published', async () => {
  const { owner, listing } = await setup();
  const path = `/job/${listing._id}`;
  assert.equal((await call('PUT', path, owner, { title: 'Secret title', status: 'draft' })).status, 200);
  assert.equal((await call('PUT', path, owner, { positions: 3 })).status, 200);
  const live = (await call('GET', path)).data;
  assert.equal(live.title, jobFields.title); assert.equal(live.positions, 3); assert.equal(live.pendingDraft, undefined);
  assert.equal((await call('PUT', path, owner, { status: 'published' })).status, 200);
  assert.equal((await call('GET', path)).data.title, 'Secret title');
  assert.equal((await model('Jobs/job').findById(listing._id).lean()).pendingDraft, undefined);
});

test('newly published jobs come first, and views are counted for the owner only', async () => {
  const { owner, employer } = await setup();
  const old = await job(owner, employer, { title: 'Old draft', category: 'Order' });
  await job(owner, employer, { title: 'Newer', category: 'Order', publishedAt: inDays(-1) });
  await model('Jobs/job').collection.updateOne({ _id: old._id }, { $set: { createdAt: inDays(-90) } });
  const rows = (await call('GET', '/job?category=Order')).data.jobs;
  assert.deepEqual(rows.map((row) => row.title), ['Old draft', 'Newer']);
  assert.equal((await call('GET', '/job?category=Order&postedDate=week')).status < 500, true);
  const seen = await call('GET', `/job/${old._id}`);
  assert.equal(seen.data.viewCount, undefined);
  assert.ok(await eventually(async () => (await model('Jobs/job').findById(old._id)).viewCount === 1));
  await call('GET', `/job/${old._id}`, owner);
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.equal((await model('Jobs/job').findById(old._id)).viewCount, 1);
});
