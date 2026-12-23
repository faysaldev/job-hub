const assert = require('node:assert/strict');
const { suite, call, person, company, job, teammate, eventually, inDays, DAY, dist, model, api } = require('./support.cjs');
const test = suite();
const run = () => dist('scripts/phase4-scheduler').runScheduledTasks();
const offers = () => model('Talent/talent');
const events = () => dist('domains/Events/event.model');
const notice = (receiver, title) => eventually(() => model('Notifications/notifications').findOne({ receiver, title }).lean());
let place = 0;

/** Each test looks in its own place, so people from other tests never appear in its results. */
const open = async (fields = {}, where = `Town${++place}`) => {
  const seeker = await person('seeker');
  const saved = await call('POST', '/job-seekers', seeker, { designation: 'Senior Developer', skills: ['React', 'Node.js'], userLocation: where, experienceLevel: 'senior-level',
    preferences: { expectedSalaryMin: 80000, expectedSalaryCurrency: 'USD' }, workExperiences: [{ position: 'Dev', durationFrom: '2020', durationTo: '2022', companyName: 'Old Works Ltd.' }],
    privacy: { openToOffers: true }, ...fields });
  assert.equal(saved.status, 201, JSON.stringify(saved.body));
  return { seeker, where };
};
const employer = async (name) => { const owner = await person('recruiter'); return { owner, firm: await company(owner, name) }; };
const pool = async (user, where, extra = '') => (await call('GET', `/talent?location=${where}${extra}`, user)).data;
const offer = (user, talentId, body = {}) => call('POST', '/talent/offers', user, { talentId, title: 'React lead', salaryMin: 90000, salaryMax: 110000, currency: 'USD', period: 'yearly', message: 'We would love to talk with you.', ...body });

test('an offer stays anonymous until the person accepts, and then opens a chat', async () => {
  const { seeker, where } = await open(); const { owner } = await employer('Acme');
  const { people } = await pool(owner, where);
  assert.equal(people.length, 1);
  const text = JSON.stringify(people);
  const profile = await model('Seeker/seeker').findOne({ userId: seeker.id }).lean();
  for (const secret of [seeker.id, String(profile._id), seeker.email, 'seeker ', 'Old Works']) assert.ok(!text.includes(secret), `the list reveals ${secret}`);
  assert.deepEqual(people[0].expectedPay, { min: 80000, currency: 'USD' });
  const sent = await offer(owner, people[0].talentId);
  assert.equal(sent.status, 201, JSON.stringify(sent.body));
  assert.equal((await pool(owner, where)).people.length, 0, 'not offered twice');
  const before = JSON.stringify((await call('GET', '/talent/offers', owner)).data);
  assert.ok(!before.includes(seeker.id) && !before.includes(String(profile._id)) && !before.includes(seeker.email));
  assert.equal((await call('POST', '/conversations', owner, { participantId: seeker.id, participants: [owner.id, seeker.id] })).status >= 400, true, 'no chat before the answer');
  const [mine] = (await call('GET', '/talent/offers/mine', seeker)).data.offers;
  assert.equal(mine.companyId.companyName, 'Acme');
  assert.equal(mine.sentBy, undefined);
  assert.ok(await notice(seeker.id, /Acme wants to talk: React lead, USD 90,000–110,000 yearly/));
  const other = await person('seeker');
  assert.equal((await call('POST', `/talent/offers/${mine._id}/answer`, other, { answer: 'accept' })).status, 409);
  const answers = await Promise.all(['accept', 'accept'].map((answer) => call('POST', `/talent/offers/${mine._id}/answer`, seeker, { answer })));
  assert.deepEqual(answers.map((row) => row.status).sort(), [200, 409]);
  const [after] = (await call('GET', '/talent/offers', owner)).data.offers;
  assert.equal(after.person.email, seeker.email);
  assert.equal(after.person.profileId, undefined, 'a private profile stays private');
  const chat = await model('Conversations/conversations').findOne({ participants: { $all: [owner.id, seeker.id] } });
  assert.ok(chat);
  await dist('domains/Messages/message.post').postChat(owner.id, seeker.id, 'Great, when are you free?');
  assert.equal(await model('Messages/message').countDocuments({ conversationId: chat._id }), 2, 'both can write');
});

test('a "no" never says who, and the company waits before asking again', async () => {
  const { seeker, where } = await open(); const { owner } = await employer('Beta');
  const [found] = (await pool(owner, where)).people;
  await offer(owner, found.talentId);
  const [mine] = (await call('GET', '/talent/offers/mine', seeker)).data.offers;
  assert.equal((await call('POST', `/talent/offers/${mine._id}/answer`, seeker, { answer: 'decline' })).status, 200);
  const told = await notice(owner.id, /declined your offer to talk/);
  assert.equal(String(told.sender), owner.id, 'the notice carries no trace of the person');
  assert.equal((await offer(owner, found.talentId)).status, 404);
  await offers().collection.updateOne({ _id: (await offers().findById(mine._id))._id }, { $set: { createdAt: inDays(-91) } });
  assert.equal((await offer(owner, found.talentId)).status, 201);
  assert.ok(!JSON.stringify((await call('GET', '/talent/offers', owner)).data).includes(seeker.email));
});

test('who is hidden from whom', async () => {
  const { seeker, where } = await open(); const { owner, firm } = await employer('Gamma');
  const seen = async (user) => (await pool(user, where)).people.length;
  assert.equal(await seen(owner), 1);
  const past = await employer('OLD WORKS (Bangladesh)');
  assert.equal(await seen(past.owner), 0, 'an employer on the profile');
  const mate = await teammate(owner, firm);
  await model('User/user').updateOne({ _id: seeker.id }, { $set: { blockedUsers: [mate.id] } });
  assert.equal(await seen(owner), 0, 'blocking one person hides from the whole team');
  await model('User/user').updateOne({ _id: seeker.id }, { $set: { blockedUsers: [] } });
  const listing = await job(owner, firm);
  await call('POST', '/applications', seeker, { job_id: String(listing._id), resume_url: 'https://example.com/r.pdf' });
  assert.equal(await seen(owner), 0, 'already in contact');
  const rival = (await employer('Delta')).owner;
  const [{ talentId }] = (await pool(rival, where)).people;
  await call('PUT', '/job-seekers', seeker, { privacy: { openToOffers: false } });
  assert.equal(await seen(rival), 0);
  assert.equal((await offer(rival, talentId)).status, 404);
  await call('PUT', '/job-seekers', seeker, { privacy: { openToOffers: true } });
  const [again] = (await pool(rival, where)).people;
  assert.notEqual(again.talentId, talentId, 'switching off and on gives a new name');
  assert.equal((await call('GET', '/talent', seeker)).status, 403);
  assert.equal((await call('GET', '/talent')).status, 401);
});

test('a headline that names the person or their employer is left out', async () => {
  const { safeHeadline, sameEmployer } = dist('domains/Talent/talent.anonymous');
  assert.equal(safeHeadline('Senior React Developer', 'Sara Khan', ['Acme Inc']), 'Senior React Developer');
  for (const text of ['Developer at Acme', 'Sara, developer', 'sara@example.com', 'Dev https://sara.dev', 'Call 01700000000']) assert.equal(safeHeadline(text, 'Sara Khan', ['Acme, Inc.']), undefined, text);
  assert.ok(sameEmployer('Acme, Inc.', 'ACME') && sameEmployer('Acme', 'Acme Bangladesh Ltd'));
  assert.ok(!sameEmployer('Acme', 'Acmeology') && !sameEmployer('', 'Acme') && !sameEmployer('Ltd', 'Acme'));
});

test('monthly offers stop at the plan limit, even when sent together', async () => {
  const { owner, firm } = await employer('Limited'); const where = `Town${++place}`;
  for (let i = 0; i < 4; i++) await open({}, where);
  const { people, plan } = await pool(owner, where);
  assert.deepEqual([people.length, plan.limit, plan.used], [4, 3, 0]);
  const results = await Promise.all(people.map((row) => offer(owner, row.talentId)));
  assert.deepEqual(results.map((row) => row.status).sort(), [201, 201, 201, 403], JSON.stringify(results.map((row) => row.body.message)));
  assert.equal((await call('GET', '/billing/dashboard', owner)).data.usage.talentOffers, 3);
  await offers().collection.updateMany({ companyId: firm._id }, { $set: { createdAt: inDays(-40), expiresAt: inDays(-26) } });
  await run();
  assert.equal(await offers().countDocuments({ companyId: firm._id, status: 'expired' }), 3);
  const [left] = (await pool(owner, where)).people;
  assert.equal((await offer(owner, left.talentId)).status, 201, 'a new month starts again');
  const [open3] = (await call('GET', '/talent/offers', owner)).data.offers;
  assert.equal((await call('DELETE', `/talent/offers/${open3._id}`, owner)).status, 200);
});

const plan = async (admin, { start = inDays(3), hours = 3, publish = true } = {}) => {
  const made = await call('POST', '/events', admin, { title: 'Winter tech fair', description: 'Meet companies that are hiring right now.', startsAt: start.toISOString(), endsAt: new Date(start.getTime() + hours * 3600_000).toISOString() });
  assert.equal(made.status, 201, JSON.stringify(made.body));
  if (publish) assert.equal((await call('PATCH', `/events/${made.data._id}`, admin, { status: 'published' })).status, 200);
  return made.data._id;
};
const startNow = (id) => events().default.updateOne({ _id: id }, { $set: { startsAt: new Date(Date.now() - 60_000), endsAt: new Date(Date.now() + 3600_000) } });
const booth = (user, id, body = {}) => call('PUT', `/events/${id}/booth`, user, { headline: 'We hire developers', ...body });

test('an event from draft to booth chat', async () => {
  const admin = await person('admin'), seeker = await person('seeker'), stranger = await person('seeker');
  const { owner, firm } = await employer('Fair Co'); const rival = await employer('Rival Co');
  const listing = await job(owner, firm), theirs = await job(rival.owner, rival.firm);
  const id = await plan(admin, { publish: false });
  assert.equal((await call('GET', `/events/${id}`)).status, 404, 'a draft is not public');
  assert.equal((await call('POST', '/events', owner, {})).status, 403);
  await call('PATCH', `/events/${id}`, admin, { status: 'published' });
  assert.equal((await booth(owner, id, { jobIds: [String(theirs._id)] })).status, 400, 'only own jobs');
  const mine = await booth(owner, id, { jobIds: [String(listing._id)] });
  assert.equal(mine.status, 200, JSON.stringify(mine.body));
  const view = (await call('GET', `/events/${id}`)).data;
  assert.equal(view.booths[0].jobs[0].title, 'Developer');
  assert.equal(view.createdBy, undefined);
  const chat = `/events/booths/${mine.data._id}/messages`, say = (user, text) => call('POST', chat, user, { text });
  assert.equal((await call('GET', chat, seeker)).status, 403, 'join first');
  assert.equal((await call('POST', `/events/${id}/register`, seeker)).status, 201);
  assert.equal((await call('POST', `/events/${id}/register`, seeker)).status, 201, 'joining twice is harmless');
  assert.equal((await say(seeker, 'Hello?')).status, 409, 'closed before the start');
  await startNow(id);
  const socket = require('socket.io-client');
  const connect = (user) => new Promise((resolve, reject) => { const client = socket.io(api(), { auth: { token: user.token }, transports: ['websocket'] }); client.on('connect', () => resolve(client)); client.on('connect_error', reject); });
  const [inside, outside] = await Promise.all([connect(seeker), connect(stranger)]);
  try {
    const heard = [], leaked = [];
    inside.on('booth:message', ({ message }) => heard.push(message)); outside.on('booth:message', (row) => leaked.push(row));
    const joined = new Promise((resolve) => inside.once('booth:joined', resolve)), refused = new Promise((resolve) => outside.once('socket:error', resolve));
    inside.emit('booth:join', { boothId: mine.data._id }); outside.emit('booth:join', { boothId: mine.data._id });
    await Promise.all([joined, refused]);
    const first = await say(seeker, 'Do you hire juniors?');
    assert.equal(first.status, 201, JSON.stringify(first.body));
    assert.equal((await say(owner, 'Yes, we do')).data.staff, true);
    assert.equal((await say(rival.owner, 'Come to us')).status, 403, 'other companies stay out');
    assert.equal((await say(stranger, 'hi')).status, 403);
    await eventually(() => heard.length === 2);
    assert.deepEqual([heard.length, leaked.length], [2, 0]);
    assert.ok(!JSON.stringify(heard).includes(seeker.id), 'no account IDs in a public room');
    const other = await person('seeker'); await call('POST', `/events/${id}/register`, other);
    assert.equal((await call('DELETE', `/events/messages/${first.data._id}`, other)).status, 403);
    const report = await call('POST', '/operations/reports', other, { targetKind: 'event-message', targetId: first.data._id, category: 'spam', description: 'This is not about the event at all' });
    assert.ok([200, 201].includes(report.status), JSON.stringify(report.body));
    const [listed] = (await call('GET', '/operations/records?kind=reports', admin)).data.records ?? (await call('GET', '/operations/records?kind=reports', admin)).data.rows ?? [];
    assert.equal(listed?.chatMessage?.text, 'Do you hire juniors?', 'the admin sees what was reported');
    const removed = new Promise((resolve) => inside.once('booth:message-removed', resolve));
    assert.equal((await call('DELETE', `/events/messages/${first.data._id}`, owner)).status, 200);
    assert.equal((await removed).messageId, first.data._id);
    assert.equal((await call('GET', chat, seeker)).data.messages.length, 1);
    await call('DELETE', `/events/${id}/register`, seeker);
    await say(owner, 'Still here');
    await new Promise((resolve) => setTimeout(resolve, 150));
    assert.equal(heard.length, 2, 'leaving the event leaves the chat');
  } finally { inside.close(); outside.close(); }
  await events().default.updateOne({ _id: id }, { $set: { endsAt: new Date(Date.now() - 1000) } });
  assert.equal((await say(owner, 'Bye')).status, 409);
});

test('one booth a month on the free plan; closing and opening again costs nothing', async () => {
  const admin = await person('admin'); const { owner } = await employer('Booth Co');
  const [first, second] = [await plan(admin), await plan(admin)];
  assert.equal((await booth(owner, first)).status, 200);
  assert.equal((await booth(owner, second)).status, 403);
  assert.equal((await call('DELETE', `/events/${first}/booth`, owner)).status, 200);
  assert.equal((await call('GET', `/events/${first}`)).data.booths.length, 0);
  assert.equal((await booth(owner, second)).status, 403, 'a closed booth still counts');
  assert.equal((await booth(owner, first, { headline: 'We are back' })).status, 200);
});

test('event reminders go out once, and changes reach everyone who joined', async () => {
  const admin = await person('admin'), early = await person('seeker'), late = await person('seeker');
  const id = await plan(admin, { start: new Date(Date.now() + 20 * 3600_000) });
  await call('POST', `/events/${id}/register`, early); await call('POST', `/events/${id}/register`, late);
  await events().EventRegistration.collection.updateOne({ userId: (await events().EventRegistration.findOne({ userId: early.id })).userId }, { $set: { createdAt: inDays(-5) } });
  await Promise.all([run(), run()]);
  const count = (user, title) => model('Notifications/notifications').countDocuments({ receiver: user.id, title });
  assert.equal(await count(early, /Starts within a day/), 1);
  assert.equal(await count(late, /Starts within a day/), 0, 'joined after the reminder was due');
  const moved = await call('PUT', `/events/${id}`, admin, { title: 'Winter tech fair', description: 'Meet companies that are hiring right now.', startsAt: inDays(6).toISOString(), endsAt: new Date(inDays(6).getTime() + DAY / 12).toISOString() });
  assert.equal(moved.status, 200, JSON.stringify(moved.body));
  assert.ok(await notice(late.id, /New time for/));
  assert.equal((await call('PATCH', `/events/${id}`, admin, { status: 'cancelled' })).status, 200);
  assert.ok(await notice(early.id, /Cancelled: Winter tech fair/));
  assert.equal((await call('GET', `/events/${id}`, early)).status, 404);
  assert.equal((await call('PATCH', `/events/${id}`, admin, { status: 'published' })).status, 409);
});

test('plan limits: admins can set them, older plans keep working', async () => {
  const admin = await person('admin');
  const make = await call('POST', '/billing/admin/plans', admin, { key: 'plus', name: 'Plus', description: '', priceCents: 1000, limits: { activeJobs: 3, teamSeats: 1, monthlyCredits: 0, talentOffers: 7 }, features: [], enterprise: false });
  assert.ok([200, 201].includes(make.status), JSON.stringify(make.body));
  await model('Billing/billing.plan').updateOne({ key: 'plus' }, { $set: { published: true, isCurrent: true } });
  const plus = (await call('GET', '/billing/plans')).data.plans.find((row) => row.key === 'plus');
  assert.deepEqual([plus.limits.talentOffers, plus.limits.skillTests, plus.limits.eventBooths], [7, 100, 5]);
  const { withDefaults } = dist('domains/Billing/billing.entitlements');
  assert.equal(withDefaults({ activeJobs: 100000, teamSeats: 1, monthlyCredits: 0 }, true).talentOffers, 100000);
});

test('the data file and account erasure cover offers and events', async () => {
  const { seeker, where } = await open(); const { owner } = await employer('Echo'); const admin = await person('admin');
  await offer(owner, (await pool(owner, where)).people[0].talentId);
  const id = await plan(admin); const mine = await booth(owner, id); await call('POST', `/events/${id}/register`, seeker); await startNow(id);
  await call('POST', `/events/booths/${mine.data._id}/messages`, seeker, { text: 'My words' });
  const { exportAccount, closeAccount, eraseClosedAccounts } = dist('domains/User/account.services');
  const file = await exportAccount(seeker.id);
  assert.deepEqual([file.offersToTalk.length, file.events.length, file.eventMessages.length], [1, 1, 1]);
  const theirs = JSON.stringify(await exportAccount(owner.id));
  assert.ok(theirs.includes('React lead') && !theirs.includes(seeker.id), "the company's file does not name the person");
  await closeAccount(seeker.id);
  assert.equal((await pool((await employer('Foxtrot')).owner, where)).people.length, 0);
  await eraseClosedAccounts(inDays(31));
  assert.equal(await offers().countDocuments({ userId: seeker.id }), 0);
  assert.equal(await events().EventMessage.countDocuments({ userId: seeker.id }), 0);
  assert.equal(await events().EventRegistration.countDocuments({ userId: seeker.id }), 0);
});
