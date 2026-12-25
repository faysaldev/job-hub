const assert = require('node:assert/strict');
const { suite, call, person, company, job, teammate, apply, eventually, inDays, DAY, model, dist } = require('./support.cjs');
const test = suite();

const reviewBody = (companyId, fields = {}) => ({ kind: 'review', companyId: String(companyId), role: 'Developer', rating: 4, title: 'Good place to learn',
  pros: 'Kind colleagues and clear goals.', cons: 'Meetings can take the whole morning.', recommend: true, employment: 'former', ...fields });
const interviewBody = (companyId, fields = {}) => ({ kind: 'interview', companyId: String(companyId), role: 'Developer', experience: 'positive', difficulty: 3,
  outcome: 'offer', process: 'One call with a recruiter, then a task and a final talk.', questions: ['How do you test your work?'], ...fields });
const moderate = (admin, reviewId, decision, reason = '') => call('POST', '/operations/actions', admin, { action: 'moderate-review', reviewId, decision, reason });
const team = async () => { const owner = await person('recruiter'); return { owner, acme: await company(owner), admin: await person('admin') }; };
const post = async (user, body) => { const made = await call('POST', '/reviews', user, body); assert.equal(made.status, 201, JSON.stringify(made.body)); return made.data; };
const page = async (id, query = '') => (await call('GET', `/reviews/company/${id}${query}`)).data;

test('a review waits for approval, then changes the company rating', async () => {
  const { owner, acme, admin } = await team();
  const ann = await person('seeker'), ben = await person('seeker');
  const first = await post(ann, reviewBody(acme._id)), second = await post(ben, reviewBody(acme._id, { rating: 1, recommend: false, scores: { pay: 2 } }));
  assert.equal((await page(acme._id)).summary.reviews.count, 0);
  assert.equal((await call('GET', '/operations/overview', admin)).data.attention.pendingReviews >= 2, true);
  assert.equal((await moderate(admin, first._id, 'published')).status, 200);
  assert.equal((await moderate(admin, first._id, 'published')).status, 409);
  await moderate(admin, second._id, 'published');
  const shown = await page(acme._id);
  assert.deepEqual([shown.summary.reviews.average, shown.summary.reviews.count, shown.summary.reviews.recommendPercent], [2.5, 2, 50]);
  assert.equal(shown.summary.reviews.scores.pay, 2);
  const listed = (await call('GET', '/recruiter-company/all?limit=50')).data.companies.find((row) => row._id === String(acme._id));
  assert.deepEqual([listed.reviewStats.average, listed.reviewStats.reviews], [2.5, 2]);

  // An edit is checked again, and an answer to the old text goes with it.
  assert.equal((await call('PUT', `/reviews/${second._id}/reply`, owner, { text: 'Thank you for telling us.' })).status, 200);
  const { companyId, ...edited } = reviewBody(acme._id, { rating: 5 });
  assert.equal((await call('PUT', `/reviews/${second._id}`, ben, edited)).data.status, 'pending');
  assert.equal((await page(acme._id)).summary.reviews.average, 4);
  await moderate(admin, second._id, 'published');
  const again = (await page(acme._id, '?sort=highest')).reviews[0];
  assert.deepEqual([again.rating, again.reply, again.scores], [5, undefined, undefined]);
  assert.equal((await call('DELETE', `/reviews/${second._id}`, ben)).status, 200);
  assert.equal((await page(acme._id)).summary.reviews.count, 1);
});

test('nobody outside staff can find out who wrote a review', async () => {
  const { owner, acme, admin } = await team();
  const ann = await person('seeker');
  const made = await post(ann, interviewBody(acme._id));
  await moderate(admin, made._id, 'published');
  const publicText = JSON.stringify((await call('GET', `/reviews/company/${acme._id}?kind=interview`)).body);
  const reply = await call('PUT', `/reviews/${made._id}/reply`, owner, { text: 'Thanks, we changed the task.' });
  const records = JSON.stringify((await call('GET', '/operations/records?kind=reviews', admin)).body);
  const notices = await eventually(async () => { const rows = await model('Notifications/notifications').find({ receiver: owner.id }).lean(); return rows.length && rows; });
  for (const text of [publicText, JSON.stringify(reply.body), records, JSON.stringify(notices)]) {
    assert.ok(!text.includes(ann.id), text); assert.ok(!text.includes('authorId')); assert.ok(!text.includes(ann.email));
  }
  assert.match(publicText, /"month":"\d{4}-\d{2}"/);
  assert.ok(!publicText.includes('createdAt') && !publicText.includes('publishedAt'));
  assert.ok(await eventually(() => model('Notifications/notifications').exists({ receiver: ann.id, title: /replied to your interview/ })));
});

test('review rules: who may write, reply and moderate', async () => {
  const { owner, acme, admin } = await team();
  const ann = await person('seeker'), stranger = await person('recruiter'); await company(stranger, 'Other');
  const recruiter = await teammate(owner, acme, 'recruiter'), manager = await teammate(owner, acme, 'admin');
  assert.equal((await call('POST', '/reviews', owner, reviewBody(acme._id))).status, 403);
  assert.equal((await call('POST', '/reviews', undefined, reviewBody(acme._id))).status, 401);
  assert.equal((await call('POST', '/reviews', ann, reviewBody(acme._id, { rating: 6 }))).status, 400);
  const made = await post(ann, reviewBody(acme._id, { status: 'published', authorId: owner.id }));
  assert.equal(made.status, 'pending');
  assert.equal((await call('POST', '/reviews', ann, reviewBody(acme._id))).status, 409);
  assert.equal((await call('PUT', `/reviews/${made._id}/reply`, owner, { text: 'Too early to answer' })).status, 404);
  assert.equal((await moderate(admin, made._id, 'rejected')).status, 400, 'a reason is required');
  assert.equal((await moderate(owner, made._id, 'published')).status, 403);
  assert.equal((await moderate(admin, made._id, 'rejected', 'Names a private person')).status, 200);
  assert.equal((await call('GET', '/reviews/mine', ann)).data.reviews[0].moderation.reason, 'Names a private person');
  await moderate(admin, made._id, 'published');
  assert.equal((await call('PUT', `/reviews/${made._id}/reply`, stranger, { text: 'Not my company' })).status, 404);
  assert.equal((await call('PUT', `/reviews/${made._id}/reply`, recruiter, { text: 'Not my job here' })).status, 403);
  assert.equal((await call('PUT', `/reviews/${made._id}/reply`, manager, { text: 'Thanks for the review' })).status, 200);
  assert.equal((await call('POST', '/operations/reports', owner, { targetKind: 'review', targetId: made._id, category: 'misleading', description: 'This never happened at our office.' })).status, 201);
  assert.equal((await moderate(admin, made._id, 'remove-reply', 'Rude to the author')).status, 200);
  assert.equal((await page(acme._id)).reviews[0].reply, undefined);
  assert.equal((await call('DELETE', `/reviews/${made._id}`, await person('seeker'))).status, 404);
});

test('"viewed" is recorded once, by the employer only, and shown to the candidate', async () => {
  const { owner, acme, admin } = await team();
  const ann = await person('seeker'), interviewer = await teammate(owner, acme, 'interviewer');
  const { data: { application } } = await apply(ann, await job(owner, acme));
  const view = (user) => call('PATCH', `/applications/${application._id}`, user, { action: 'viewed' });
  const mine = async () => (await call('GET', '/applications', ann)).data[0];
  assert.equal((await view(ann)).status, 403);
  assert.equal((await view(interviewer)).status, 403);
  await view(admin);
  assert.equal((await mine()).viewedAt, undefined, 'staff looking is not the employer');
  assert.equal((await view(owner)).status, 200);
  const { viewedAt } = await mine();
  assert.ok(viewedAt);
  await new Promise((resolve) => setTimeout(resolve, 10));
  await view(owner); await call('PATCH', `/applications/${application._id}`, owner, { action: 'stage', status: 'under_review' });
  assert.equal((await mine()).viewedAt, viewedAt);
  await call('DELETE', `/applications/${application._id}`, ann);
  await apply(ann, { _id: application.job_id });
  assert.equal((await mine()).viewedAt, undefined, 'a new application starts unseen');
});

test('usual reply time needs enough answers and ignores what the candidate did', async () => {
  const { owner, acme } = await team();
  const posting = await job(owner, acme), seeker = await person('seeker');
  const Application = model('Applications/application');
  const add = async (days, steps, fields = {}) => {
    const applicant = (await model('User/user').collection.insertOne({ name: 'x', email: `${Math.random()}@x.test`, phoneNumber: String(Math.random()) })).insertedId;
    const createdAt = inDays(-days);
    await Application.collection.insertOne({ applicant, job_id: posting._id, resume_url: 'https://example.com/r.pdf', status: 'applied', createdAt, updatedAt: createdAt,
      stageHistory: steps.map(([to, hours, self]) => ({ to, at: new Date(createdAt.getTime() + hours * 3600_000), actorId: self ? applicant : posting.author })), ...fields });
  };
  const get = async () => (await call('GET', `/recruiter-company/${acme._id}/reply-time`)).data.replies;
  for (const hours of [10, 20, 30, 40]) await add(30, [['applied', 0, true], ['under_review', hours], ['rejected', hours + 100]]);
  assert.equal(await get(), null);
  await add(30, [['applied', 0, true], ['shortlisted', 500]]);
  assert.deepEqual(await get(), { medianHours: 30, replies: 5, replyPercent: 100 });
  await add(30, [['applied', 0, true]]);                                       // never answered: counts against them
  await add(2, [['applied', 0, true]]);                                        // too new to judge
  await add(30, [['applied', 0, true], ['withdrawn', 1, true]], { isWithdrawn: true });
  assert.deepEqual(await get(), { medianHours: 30, replies: 5, replyPercent: 83 });
  await apply(seeker, posting);
  assert.equal((await call('GET', '/applications', seeker)).data[0].usualReply.medianHours, 30);
});

test('startup profiles: saved by managers, filtered in the company list, removable', async () => {
  const { owner, acme } = await team();
  const recruiter = await teammate(owner, acme, 'recruiter');
  const startup = { stage: 'seed', totalRaised: 1500000, foundedYear: 2024, teamSize: 12, investors: ['First Fund'], equityMin: 0.1, equityMax: 0.5 };
  const save = (user, value) => call('PUT', '/recruiter-company', user, { startup: value });
  assert.equal((await save(owner, startup)).status, 200);
  assert.equal((await save(recruiter, startup)).status, 403);
  assert.equal((await save(owner, { ...startup, equityMin: 2 })).status, 400);
  assert.equal((await save(owner, { ...startup, foundedYear: 2999 })).status, 400);
  const list = async (query) => (await call('GET', `/recruiter-company/all?limit=50&startup=${query}`));
  const has = async (query) => (await list(query)).data.companies.some((row) => row._id === String(acme._id));
  assert.deepEqual([await has('any'), await has('seed'), await has('later')], [true, true, false]);
  assert.equal((await list('$where')).status, 400);
  assert.equal((await call('GET', `/recruiter-company/${acme._id}`)).data.startup.teamSize, 12);
  await call('PUT', '/recruiter-company', owner, { reviewStats: { average: 5, reviews: 99 }, companyName: 'Acme' });
  assert.equal((await call('GET', `/recruiter-company/${acme._id}`)).data.reviewStats, undefined, 'a company cannot rate itself');
  assert.equal((await save(owner, null)).status, 200);
  assert.equal(await has('any'), false);
});

test('reviews are in the data download and go with the account', async () => {
  const { acme, admin } = await team();
  const ann = await person('seeker');
  const made = await post(ann, reviewBody(acme._id));
  await moderate(admin, made._id, 'published');
  const accounts = dist('domains/User/account.services');
  assert.equal((await accounts.exportAccount(ann.id)).reviews[0].title, 'Good place to learn');
  await model('User/user').updateOne({ _id: ann.id }, { $set: { isDeleted: true, deletedAt: inDays(-31) } });
  assert.ok(await accounts.eraseClosedAccounts() >= 1);
  assert.equal((await page(acme._id)).summary.reviews.count, 0);
  assert.equal((await model('Company/company').findById(acme._id)).reviewStats.reviews, 0);
});

test('the home page shows top companies and only published, favourable reviews without their author', async () => {
  const admin = await person('admin'), owner = await person('recruiter'), plain = await person('recruiter');
  const loved = await company(owner), quiet = await company(plain);
  await job(plain, quiet);
  const [ann, ben, cat] = [await person('seeker'), await person('seeker'), await person('seeker')];
  const good = await post(ann, reviewBody(loved._id, { rating: 5, pros: 'Kind people and clear goals here' }));
  const poor = await post(ben, reviewBody(loved._id, { rating: 2 }));
  const waiting = await post(cat, reviewBody(loved._id, { rating: 5 }));
  for (const review of [good, poor]) assert.equal((await moderate(admin, review._id, 'published')).status, 200);
  const { companies, reviews } = (await call('GET', '/generals/discovery')).data;
  const shown = reviews.map(({ _id }) => _id);
  assert.ok(shown.includes(good._id), 'published and favourable');
  assert.ok(!shown.includes(poor._id) && !shown.includes(waiting._id), 'neither low nor unchecked ones');
  assert.deepEqual(Object.keys(reviews.find(({ _id }) => _id === good._id)).filter((key) => /author|created|published|moderation/i.test(key)), []);
  assert.ok(!JSON.stringify(reviews).includes(String(ann.id)));
  assert.ok(companies.length <= 10 && companies.every(({ openJobs, reviewStats }) => openJobs > 0 || reviewStats?.reviews > 0));
  assert.equal(companies.find(({ _id }) => _id === String(quiet._id))?.openJobs ?? 1, 1);
});
