/** What administrators see and decide: lists with their numbers, details, table downloads, and the notices they get. */
const assert = require('node:assert/strict');
const { suite, call, person, company, job, inDays, model, dist } = require('./support.cjs');
const test = suite();
const list = async (admin, kind, more = '') => { const answer = await call('GET', `/operations/records?kind=${kind}${more}`, admin); assert.equal(answer.status, 200, JSON.stringify(answer.body)); return answer.data; };
const act = (admin, body) => call('POST', '/operations/actions', admin, body);
const soon = async (check) => { for (let i = 0; i < 40; i++) { if (await check()) return; await new Promise((done) => setTimeout(done, 50)); } assert.fail('did not happen in time'); };
const reported = (by, targetId, targetKind = 'job', category = 'fraud') => call('POST', '/operations/reports', by, { targetKind, targetId, category, description: 'They wanted money for a starter pack.' });

test('reports about one thing are one entry, and one decision answers all of them', async () => {
  const admin = await person('admin'), owner = await person('recruiter'), a = await person('seeker'), b = await person('seeker');
  const quick = await company(owner, 'Quick Cash'), bad = await job(owner, quick, { title: 'Easy money at home' });
  for (const one of [a, b]) assert.equal((await reported(one, bad._id)).status, 201);
  const found = await list(admin, 'reports');
  assert.equal(found.records.length, 1); assert.equal(found.records[0].count, 2); assert.equal(found.records[0].target.name, 'Easy money at home'); assert.equal(found.records[0].target.note, 'Quick Cash');
  assert.deepEqual(found.counts, { open: 1, reviewing: 0, closed: 0 });
  assert.equal((await list(admin, 'jobs')).records.find((row) => row._id === String(bad._id)).state, 'reported');
  assert.equal((await list(admin, 'users')).records.find((row) => row._id === String(owner.id)).reported, true);
  await soon(async () => await model('Notifications/notifications').countDocuments({ receiver: admin.id, title: /New abuse report: Easy money/ }) === 1);
  assert.equal((await act(admin, { action: 'review-report', reportId: found.records[0]._id, decision: 'reviewing', reason: '' })).status, 200);
  const checking = await list(admin, 'reports', '&status=reviewing'); assert.equal(checking.records[0].count, 2); assert.equal(checking.extra.beingChecked.length, 1); assert.ok(checking.records[0].reviewer);
  const facts = (await call('GET', `/operations/details/jobs/${bad._id}`, admin)).data;
  assert.equal(facts.reports, 2); assert.deepEqual(facts.categories, ['fraud']); assert.equal(facts.company.verified, false);
  assert.equal((await act(admin, { action: 'moderate-job', jobId: bad._id, decision: 'blocked', reason: 'Asks applicants to pay' })).status, 200);
  assert.deepEqual((await list(admin, 'reports', '&status=closed')).counts, { open: 0, reviewing: 0, closed: 1 });
  assert.equal((await list(admin, 'jobs', '&status=blocked')).records[0].state, 'blocked');
  assert.equal((await act(admin, { action: 'moderate-job', jobId: bad._id, decision: 'left', reason: '' })).status, 409, 'nothing open is left');
  const account = (await call('GET', `/operations/details/users/${owner.id}`, admin)).data;
  assert.equal(account.jobCount, 1); assert.equal(account.openJobs, 0); assert.equal(account.reports.count, 0); assert.equal(account.decisions[0].about, 'Easy money at home');
});
test('a job can be left online, which closes its reports without a change', async () => {
  const admin = await person('admin'), owner = await person('recruiter'); const good = await job(owner, await company(owner, 'Fine Firm'));
  await reported(await person('seeker'), good._id);
  assert.equal((await act(admin, { action: 'moderate-job', jobId: good._id, decision: 'left', reason: 'Follows the rules' })).status, 200);
  assert.equal((await list(admin, 'jobs', `&search=${encodeURIComponent(good.title)}`)).records.find((row) => row._id === String(good._id)).state, 'online');
  assert.equal((await model('Operations/operations.report').findOne({ targetId: good._id }).lean()).status, 'dismissed');
});
test('a company is checked with its website, its owner and its jobs', async () => {
  const admin = await person('admin'), owner = await person('recruiter'), firm = await company(owner, 'Delta Foods');
  await model('Company/company').updateOne({ _id: firm._id }, { $set: { website: 'https://www.example.com', description: 'We grow food.' } });
  await model('User/user').updateOne({ _id: owner.id }, { $set: { email: 'sales@example.com' } });
  assert.equal((await call('POST', `/company/${firm._id}/verification`, owner)).status < 500, true);
  await model('Company/company').updateOne({ _id: firm._id }, { $set: { 'verification.status': 'pending', 'verification.requestedAt': new Date() } });
  const facts = (await call('GET', `/operations/details/companies/${firm._id}`, admin)).data;
  assert.equal(facts.emailFits, true); assert.equal(facts.owner.email, 'sales@example.com'); assert.equal(facts.reports, 0);
  assert.deepEqual((await list(admin, 'companies', '&status=pending')).records.map((row) => row.companyName), ['Delta Foods']);
  const { emailFitsWebsite } = dist('domains/Operations/operations.records');
  for (const [email, site, fits] of [['a@example.com', 'jobs.example.com', true], ['a@mail.example.com', 'https://example.com/x', true], ['a@notexample.com', 'example.com', false], ['a@com', 'example.com', false], ['', '', false]]) assert.equal(emailFitsWebsite(email, site), fits, `${email} ${site}`);
});
test('a review that names someone is marked, and one that was closed cannot be sent again', async () => {
  const admin = await person('admin'), owner = await person('recruiter'), author = await person('seeker'), firm = await company(owner, 'Pine Health');
  await model('User/user').updateOne({ _id: owner.id }, { $set: { name: 'Greta Holm' } });
  const body = { kind: 'review', role: 'Support agent', rating: 1, title: 'Avoid the manager', pros: 'The pay is fine and on time.', cons: 'Greta shouts at people in front of patients.', recommend: false, employment: 'former' };
  const sent = await call('POST', '/reviews', author, { companyId: firm._id, ...body }); assert.equal(sent.status, 201, JSON.stringify(sent.body));
  const [row] = (await list(admin, 'reviews')).records; assert.deepEqual(row.check, { names: true, rude: false }); assert.ok(!JSON.stringify(row).includes(author.id));
  await soon(async () => await model('Notifications/notifications').countDocuments({ receiver: admin.id, title: 'A new review waits: Pine Health' }) === 1);
  assert.equal((await act(admin, { action: 'moderate-review', reviewId: row._id, decision: 'rejected', reason: 'It names a person' })).status, 200);
  assert.equal((await call('PUT', `/reviews/${row._id}`, author, { ...body, cons: 'Managers shout in front of patients.' })).status, 200, 'the author may change it');
  assert.deepEqual((await list(admin, 'reviews')).records[0].check, { names: false, rude: false });
  assert.equal((await act(admin, { action: 'moderate-review', reviewId: row._id, decision: 'closed', reason: 'Not about working there' })).status, 200);
  assert.equal((await call('PUT', `/reviews/${row._id}`, author, body)).status, 409);
  assert.equal((await act(admin, { action: 'moderate-review', reviewId: row._id, decision: 'published', reason: '' })).status, 200, 'staff can change their mind');
});
test('invoices and decisions come as a table that a spreadsheet cannot run', async () => {
  const admin = await person('admin'), owner = await person('recruiter'), firm = await company(owner, '=HYPERLINK("x"), Inc'), Invoice = model('Billing/billing.invoice');
  const base = { companyId: firm._id, stripeSubscriptionId: 'sub_1', currency: 'usd', periodEnd: inDays(20), planKey: 'growth', planVersion: 1 };
  await Invoice.create({ ...base, stripeInvoiceId: 'in_1', amountPaidCents: 5900, paidAt: inDays(-1) }, { ...base, stripeInvoiceId: 'in_2', amountPaidCents: 1900, paidAt: inDays(-50), reversedAt: inDays(-2) });
  assert.deepEqual((await list(admin, 'invoices')).extra, { paidCents: 5900, paid: 1, returnedCents: 1900, returned: 1 });
  const file = await call('GET', '/operations/export?kind=invoices', admin), text = file.text;
  assert.equal(file.status, 200); assert.ok(text.includes(`"'=HYPERLINK(""x""), Inc"`), text); assert.match(text, /59\.00,USD,Paid/); assert.match(text, /19\.00,USD,Given back/);
  assert.match((await call('GET', '/operations/export?kind=audit&status=jobs', admin)).text, /job\.moderation,Easy money at home/);
  assert.equal((await call('GET', '/operations/export?kind=users', admin)).status, 400);
  for (const who of [owner, await person('seeker')]) for (const path of ['/operations/export?kind=invoices', `/operations/details/users/${owner.id}`]) assert.equal((await call('GET', path, who)).status, 403);
});
test('decisions are found by the name of what they are about', async () => {
  const admin = await person('admin'), found = await list(admin, 'audit', '&search=Easy%20money');
  assert.ok(found.records.length && found.records.every((row) => row.about === 'Easy money at home'));
  assert.equal((await list(admin, 'audit', '&status=reviews')).records.every((row) => row.targetKind === 'review'), true);
  assert.equal((await call('GET', '/operations/records?kind=audit&status=constructor', admin)).status, 400);
});
test('the overview and the menu count what waits', async () => {
  const admin = await person('admin'), { data } = await call('GET', '/operations/overview', admin);
  assert.equal(data.decisions.length, 3); assert.equal(data.last30Days.paidUsdCents, 5900); assert.equal(typeof data.totals.openJobs, 'number');
  const { menu } = (await call('GET', '/generals/header-stats', admin)).data ?? {};
  assert.deepEqual([menu.companies, menu.reports], [data.attention.pendingVerification, data.attention.pendingReports]);
});
test('an event has room for as many booths as planned, and can end early', async () => {
  const admin = await person('admin'), hour = 3_600_000, input = { title: 'Design hiring fair', description: 'Studios show their open jobs and answer questions.', startsAt: new Date(Date.now() + hour).toISOString(), endsAt: new Date(Date.now() + 3 * hour).toISOString(), maxBooths: 1, timeZone: 'Asia/Dhaka', tellCompanies: true };
  assert.equal((await call('POST', '/events', admin, { ...input, timeZone: 'Moon/Base' })).status, 400);
  const made = await call('POST', '/events', admin, input), id = made.data._id; assert.equal(made.status, 201, JSON.stringify(made.body));
  const [first, second] = [await person('recruiter'), await person('recruiter')]; const studio = await company(first, 'First Studio'); await company(second, 'Second Studio'); await job(first, studio);
  assert.equal((await call('PATCH', `/events/${id}`, admin, { status: 'published' })).status, 200);
  await soon(async () => await model('Notifications/notifications').countDocuments({ receiver: first.id, title: 'New hiring event: Design hiring fair' }) === 1);
  assert.equal(await model('Notifications/notifications').countDocuments({ receiver: second.id, title: /New hiring event/ }), 0, 'only companies that hire');
  const booth = { headline: 'Meet our design team', description: '', jobIds: [] };
  assert.ok((await call('PUT', `/events/${id}/booth`, first, booth)).status < 300); assert.equal((await call('PUT', `/events/${id}/booth`, second, booth)).status, 409);
  assert.equal((await call('PATCH', `/events/${id}`, admin, { status: 'ended' })).status, 409, 'it has not started');
  await model('Events/event').updateOne({ _id: id }, { $set: { startsAt: new Date(Date.now() - hour) } });
  assert.equal((await call('PATCH', `/events/${id}`, admin, { status: 'ended' })).status, 200);
  assert.equal((await call('GET', `/events/${id}`)).data.phase, 'past');
});
test('plans show how many companies have them, and every change is on record', async () => {
  const admin = await person('admin'), limits = { activeJobs: 5, teamSeats: 1, monthlyCredits: 0 };
  const plan = (await call('POST', '/billing/admin/plans', admin, { key: 'trial', name: 'Trial plan', priceCents: 2400, limits })).data.plan;
  assert.equal((await call('PATCH', `/billing/admin/plans/${plan._id}`, admin, { action: 'publish' })).status, 200);
  const firm = await company(await person('recruiter'), 'Payer'); await model('Billing/billing.account').create({ companyId: firm._id, stripeStatus: 'active', paidThrough: inDays(20), snapshot: { key: 'trial', version: 1, name: 'Trial plan', priceCents: 2400, currency: 'usd', limits } });
  assert.equal((await call('GET', '/billing/admin/plans', admin)).data.plans.find((row) => row.key === 'trial').companies, 1);
  const about = (await list(admin, 'audit', '&status=money')).records.map((row) => [row.action, row.about]); assert.deepEqual(about.slice(0, 2), [['plan.publish', 'Trial plan, version 1'], ['plan.create', 'Trial plan, version 1']]);
  assert.equal((await list(admin, 'subscriptions', '&search=Payer')).counts.active, 1);
});
