const assert = require('node:assert/strict');
const { suite, call, person, company, job, apply, model, inDays } = require('./support.cjs');
const test = suite();
const profile = (user, fields = {}) => model('Seeker/seeker').create({ userId: user.id, skills: ['js'], designation: 'Developer', privacy: { profileVisibility: 'public', searchable: true, openToOffers: true }, talentId: `t-${user.id}`, ...fields });

test('a hidden company never finds the person, others still do', async () => {
  const [owner, other, bare, seeker] = [await person('recruiter'), await person('recruiter'), await person('recruiter'), await person('seeker')];
  const hidden = await company(owner, 'Hidden Works'), open = await company(other, 'Open Works');
  const row = await profile(seeker), listing = await job(owner, hidden), openListing = await job(other, open);
  const seen = async (user) => ({ page: (await call('GET', `/job-seekers/${row._id}`, user)).status, list: (await call('GET', '/job-seekers/all', user)).data.seekers.some((item) => String(item._id) === String(row._id)) });
  assert.deepEqual(await seen(owner), { page: 200, list: true });

  const saved = await call('PUT', '/job-seekers', seeker, { privacy: { hiddenFrom: [String(hidden._id)] } });
  assert.equal(saved.status, 200);
  assert.deepEqual(await seen(owner), { page: 404, list: false });
  assert.deepEqual(await seen(other), { page: 200, list: true });
  assert.deepEqual(await seen(), { page: 404, list: false }, 'signing out must not be a way around it');
  assert.deepEqual(await seen(bare), { page: 404, list: false }, 'nor an account without a company');
  assert.equal((await call('GET', `/job-seekers/${row._id}`, seeker)).status, 200, 'the person sees their own page');
  assert.equal((await call('GET', `/job-seekers/${row._id}`, other)).data.privacy?.hiddenFrom, undefined, 'the list itself is private');
  assert.equal((await call('GET', `/job-seekers/${row._id}/engagement`, owner)).status, 404);
  assert.equal((await call('GET', `/job-seekers/${row._id}/engagement`, other)).status, 200);

  const { suggestedCandidates } = require('../../dist/domains/Matching/match.services');
  assert.equal((await suggestedCandidates(String(listing._id), owner.id, {})).candidates.length, 0);
  assert.equal((await suggestedCandidates(String(openListing._id), other.id, {})).candidates.length, 1);
  const { talentPool } = require('../../dist/domains/Talent/talent.services');
  assert.equal((await talentPool(owner.id, { page: 1, limit: 10 })).people.length, 0);
  assert.equal((await talentPool(other.id, { page: 1, limit: 10 })).people.length, 1);

  const own = (await call('GET', '/job-seekers/profile', seeker)).data.privacy;
  assert.deepEqual(own.hiddenFrom.map((item) => item.companyName), ['Hidden Works']);
  assert.equal(own.profileVisibility, 'public', 'other switches stay as they were');

  await apply(seeker, listing);
  assert.equal((await call('GET', `/job-seekers/${row._id}`, owner)).status, 200, 'applying shows the profile to that company again');
  assert.equal((await seen(owner)).list, false);

  await call('PUT', '/job-seekers', seeker, { privacy: { hiddenFrom: [] } });
  assert.deepEqual(await seen(), { page: 200, list: true });
});

test('only real companies can be on the list', async () => {
  const seeker = await person('seeker'); await profile(seeker);
  assert.equal((await call('PUT', '/job-seekers', seeker, { privacy: { hiddenFrom: ['nonsense'] } })).status, 400);
  assert.equal((await call('PUT', '/job-seekers', seeker, { privacy: { hiddenFrom: ['a'.repeat(24)] } })).status, 409);
});

test('one application shows its story to its owner only, without the team\'s notes', async () => {
  const [owner, seeker, stranger] = [await person('recruiter'), await person('seeker'), await person('seeker')];
  const listing = await job(owner, await company(owner, 'Story Works'));
  const id = (await apply(seeker, listing)).data.application._id;
  await call('PATCH', `/applications/${id}`, owner, { action: 'stage', status: 'shortlisted', note: 'secret note' });
  await call('PATCH', `/applications/${id}`, owner, { action: 'note', text: 'secret internal' });
  const { status, data } = await call('GET', `/applications/${id}`, seeker);
  assert.equal(status, 200);
  assert.deepEqual(data.stageHistory.map((row) => [row.to, row.byYou, !!row.by]), [['applied', true, false], ['shortlisted', false, true]]);
  assert.equal(data.job_id.company.companyName, 'Story Works'); assert.ok(data.conversationId); assert.equal(data.contactId, owner.id);
  assert.doesNotMatch(JSON.stringify(data), /secret/);
  assert.equal((await call('GET', `/applications/${id}`, stranger)).status, 404);
  assert.equal((await call('GET', `/applications/${id}`, owner)).status, 403);
  await call('PUT', `/applications/${id}/status`, owner, { status: 'rejected', rejection_note: 'secret reason' });
  assert.doesNotMatch(JSON.stringify([(await call('GET', `/applications/${id}`, seeker)).data, (await call('GET', '/applications', seeker)).data]), /secret/);

  const chats = await require('../../dist/domains/Conversations/conversations.services').default.getUserConversationsService(seeker.id);
  assert.equal(chats[0].about.company.companyName, 'Story Works'); assert.equal(String(chats[0].about.application._id), id); assert.equal(chats[0].about.job.title, 'Developer');
  const theirs = await require('../../dist/domains/Conversations/conversations.services').default.getUserConversationsService(owner.id);
  assert.equal(String(theirs[0].about.application._id), id); assert.equal(theirs[0].about.job.title, 'Developer');
  assert.doesNotMatch(JSON.stringify([chats, theirs]), /secret/);
});

test('the overview names what is waiting and which saved jobs close soon', async () => {
  const [owner, seeker] = [await person('recruiter'), await person('seeker')];
  const employer = await company(owner, 'Waiting Works');
  const [first, soon, later, applied] = [await job(owner, employer), await job(owner, employer, { title: 'Soon', applicationDeadline: inDays(3) }), await job(owner, employer, { title: 'Later' }), await job(owner, employer, { title: 'Done', applicationDeadline: inDays(3) })];
  for (const listing of [soon, later, applied]) assert.ok((await call('POST', '/saved-jobs', seeker, { jobId: String(listing._id) })).status < 300);
  await apply(seeker, applied);
  const id = (await apply(seeker, first)).data.application._id;
  await call('PATCH', `/applications/${id}`, owner, { action: 'stage', status: 'shortlisted' });
  assert.equal((await call('PATCH', `/applications/${id}`, owner, { action: 'offer', salary: 90000, currency: 'USD', expiresAt: inDays(5).toISOString() })).status, 200);
  const { data } = await call('GET', '/generals/seeker-dashboard-stats', seeker);
  assert.deepEqual(data.closing.map((row) => row.title), ['Soon']);
  assert.equal(data.waiting.jobOffers, 1);
  assert.deepEqual(data.waitingFor.map((row) => [row.kind, String(row.id), row.company]), [['job-offer', id, 'Waiting Works']]);
  assert.equal(data.recent[0].offer.status, 'sent');
});

test('saved searches count this week\'s jobs, notices can show the unread ones, jobs for you can be newest first', async () => {
  const [owner, seeker] = [await person('recruiter'), await person('seeker')];
  const employer = await company(owner, 'Count Works');
  await job(owner, employer, { title: 'Numbat keeper', skills: ['numbat', 'zoo'] });
  await job(owner, employer, { title: 'Numbat vet', publishedAt: inDays(-20), skills: ['numbat'] });
  await call('POST', '/saved-jobs/searches', seeker, { name: 'Numbats', filters: { q: 'numbat' }, alertsEnabled: true });
  const [search] = (await call('GET', '/saved-jobs/searches', seeker)).data;
  assert.equal(search.newThisWeek, 1);

  await profile(seeker, { skills: ['numbat'] });
  const titles = async (sort) => (await call('GET', `/job-seekers/recommended-jobs?limit=10${sort}`, seeker)).data.jobs.map((row) => row.title);
  assert.deepEqual(await titles(''), ['Numbat vet', 'Numbat keeper']);
  assert.deepEqual(await titles('&sort=newest'), ['Numbat keeper', 'Numbat vet']);

  const Notice = model('Notifications/notifications');
  await Notice.create([{ title: 'Old', isRead: true }, { title: 'New', isRead: false }].map((row) => ({ ...row, link: '/', sender: owner.id, receiver: seeker.id })));
  const { getUserNotifications } = require('../../dist/domains/Notifications/notifications.service');
  const all = await getUserNotifications(seeker.id, 1, 10), unread = await getUserNotifications(seeker.id, 1, 10, false, true);
  assert.equal(all.total, 2); assert.equal(all.unread, 1); assert.deepEqual(unread.notifications.map((row) => row.title), ['New']);
});

test('a job is found by the name of its company, and the menu counts what is open', async () => {
  const [owner, seeker] = [await person('recruiter'), await person('seeker')];
  const works = await company(owner, 'Quokka Harbour'), [open, closed] = [await job(owner, works), await job(owner, works, { title: 'Tester' })];
  const found = await call('GET', '/job/search?q=quokka', undefined);
  assert.equal(found.status, 200); assert.equal((found.data.jobs || found.data).length, 2);
  await apply(seeker, open); const id = (await apply(seeker, closed)).data.application._id;
  await call('PATCH', `/applications/${id}`, owner, { action: 'stage', status: 'rejected' });
  const { data } = await call('GET', '/generals/header-stats', seeker);
  assert.deepEqual(data.menu, { applications: 1, interviews: 0, messages: 0, offers: 0 });
  assert.equal((await call('GET', '/generals/header-stats', owner)).data.menu.savedJobs, undefined, 'a recruiter gets their own counts');
  const { data: { recent } } = await call('GET', '/generals/seeker-dashboard-stats', seeker);
  assert.deepEqual(recent.map((row) => row.status), ['applied', 'rejected'], 'open ones come first');
});
