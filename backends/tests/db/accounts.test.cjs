const assert = require('node:assert/strict');
const { suite, call, person, company, job, teammate, apply, eventually, inDays, dist, model, storage, api } = require('./support.cjs');
const test = suite();

test('bad requests get a clear 4xx, never a 500', async () => {
  const seeker = await person('seeker');
  assert.equal((await call('POST', '/auth/login', null, '{bad')).status, 400);
  assert.equal((await call('POST', '/auth/login', null, { email: 'a@b.co', password: 'x'.repeat(300_000) })).status, 413);
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(5_100_000)], { type: 'image/png' }), 'a.png');
  const upload = await fetch(`${api()}/api/v1/assets/upload`, { method: 'POST', headers: { authorization: `Bearer ${seeker.token}` }, body: form });
  assert.equal(upload.status, 413);
  assert.equal((await call('POST', '/job-seekers', seeker, { designation: 'Dev' })).status, 201);
  assert.equal((await call('POST', '/job-seekers', seeker, { designation: 'Dev' })).status, 409);
});

test('profile settings are saved one by one, links are safe and strength is calculated', async () => {
  const seeker = await person('seeker');
  await call('POST', '/job-seekers', seeker, { designation: 'Dev', privacy: { profileVisibility: 'public', searchable: true, allowContact: false } });
  assert.equal((await call('PUT', '/job-seekers', seeker, { privacy: { allowContact: true } })).status, 200);
  const saved = await model('Seeker/seeker').findOne({ userId: seeker.id }).lean();
  assert.deepEqual([saved.privacy.profileVisibility, saved.privacy.searchable, saved.privacy.allowContact], ['public', true, true]);
  assert.equal((await call('PUT', '/job-seekers', seeker, { portfolio: 'javascript:alert(1)' })).status, 400);
  assert.equal((await call('PUT', '/job-seekers', seeker, { portfolio: 'example.com/me', skills: ['js'], socialProfiles: { github: 'octo' } })).status, 200);
  const next = await model('Seeker/seeker').findOne({ userId: seeker.id }).lean();
  assert.equal(next.portfolio, 'https://example.com/me'); assert.equal(next.socialProfiles.github, 'https://github.com/octo');
  // A link stored before validation existed is hidden from visitors.
  await model('Seeker/seeker').collection.updateOne({ _id: next._id }, { $set: { portfolio: 'javascript:alert(1)' } });
  const shown = await call('GET', `/job-seekers/${next._id}`, await person('recruiter'));
  assert.equal(shown.status, 200); assert.equal(shown.data.portfolio, undefined);
  await model('Seeker/seeker').collection.updateOne({ _id: next._id }, { $set: { portfolio: '' } });
  assert.equal((await call('GET', '/job-seekers/profile', seeker)).data.profileStrength, 25); // role 5, skills 15, social 5
  assert.equal((await call('PUT', '/job-seekers', seeker, { preferences: { expectedSalaryMax: 100 } })).status, 200);
  assert.equal((await call('PUT', '/job-seekers', seeker, { preferences: { expectedSalaryMin: 200 } })).status, 400);
});

test('admins cannot delete admins or themselves; other deletions are audited', async () => {
  const admin = await person('admin'), second = await person('admin'), user = await person('seeker');
  assert.equal((await call('DELETE', `/auth/delete/${second.id}`, admin)).status, 404);
  assert.equal((await call('DELETE', `/auth/delete/${admin.id}`, admin)).status, 403);
  assert.equal((await model('User/user').findById(second.id)).isDeleted, false);
  assert.equal((await call('DELETE', `/auth/delete/${user.id}`, admin)).status, 200);
  assert.equal((await model('User/user').findById(user.id)).isDeleted, true);
  assert.ok(await model('Operations/operations.audit').exists({ targetId: user.id, action: 'user.delete' }));
});

test('a stolen, already replaced refresh token closes the session', async () => {
  const { rotateSession } = dist('domains/Auth/auth.token.services');
  const Session = model('Auth/auth.session');
  const user = await person('seeker');
  const next = await rotateSession(user.refresh);
  assert.ok(await rotateSession(user.refresh), 'a second tab moments later is fine');
  await Session.updateMany({ userId: user.id }, { $set: { previousRefreshValidUntil: new Date(Date.now() - 5_000) } });
  await assert.rejects(rotateSession(user.refresh), { statusCode: 401 });
  assert.equal(await Session.countDocuments({ userId: user.id, revokedAt: { $exists: false } }), 1, 'a slow tab does not sign anyone out');
  await Session.updateMany({ userId: user.id }, { $set: { previousRefreshValidUntil: inDays(-1) } });
  await assert.rejects(rotateSession(user.refresh), { statusCode: 401 });
  await assert.rejects(rotateSession(next.refreshToken), { statusCode: 401 });
});

test('visitors behind one proxy do not share a rate limit', async () => {
  const codes = new Set();
  for (let i = 0; i < 70; i++) codes.add((await call('POST', '/auth/refresh', null, null,
    { origin: 'http://localhost:3000', 'x-forwarded-for': `10.0.0.${i}` })).status);
  assert.deepEqual([...codes], [401]);
});

test('uploads are signed for one exact size and type', async () => {
  const { signedPut } = dist('domains/Asset/asset.storage');
  const url = new URL(await signedPut('public', 'avatar/x.png', 'image/png', 123));
  assert.equal(url.searchParams.get('X-Amz-SignedHeaders'), 'content-length;content-type;host;if-none-match');
});

test('abandoned uploads are deleted, and kept for retry while storage is down', async () => {
  const Asset = model('Asset/asset');
  const owner = await person('seeker');
  const add = (key, fields) => Asset.create({ owner: owner.id, kind: 'resume', visibility: 'private', bucket: 'private', key,
    fileName: 'a.pdf', mimeType: 'application/pdf', size: 1, ...fields });
  await add('old', { status: 'pending', uploadExpiresAt: inDays(-1) });
  await add('fresh', { status: 'pending', uploadExpiresAt: inDays(1) });
  await add('kept', { status: 'ready' });
  const { purgeAssets } = dist('domains/Asset/asset.services');
  storage.fail = true;
  assert.equal(await purgeAssets(), 0); assert.equal(await Asset.countDocuments({ owner: owner.id }), 3);
  storage.fail = false;
  assert.equal(await purgeAssets(), 1); assert.deepEqual(storage.removed, ['old']);
});

test('people can export their data, without private employer notes', async () => {
  const owner = await person('recruiter'), seeker = await person('seeker');
  const listing = await job(owner, await company(owner));
  const id = (await apply(seeker, listing)).data.application._id;
  await call('PATCH', `/applications/${id}`, owner, { action: 'note', text: 'PRIVATE-NOTE' });
  const file = await call('GET', '/users/export', seeker);
  assert.equal(file.status, 200); assert.match(file.headers.get('content-disposition'), /attachment/);
  assert.equal(file.body.account.email, seeker.email); assert.equal(file.body.applications.length, 1);
  const text = JSON.stringify(file.body);
  for (const hidden of ['PRIVATE-NOTE', 'password', owner.email]) assert.ok(!text.includes(hidden), hidden);
  const business = await call('GET', '/users/export', owner);
  assert.equal(business.body.jobs.length, 1); assert.equal(business.body.company.companyName, 'Acme');
});

test('a closed account is erased after 30 days and its email can be used again', async () => {
  const owner = await person('recruiter'), seeker = await person('seeker'), bystander = await person('seeker');
  const listing = await job(owner, await company(owner));
  const id = (await apply(seeker, listing)).data.application._id;
  await apply(bystander, listing);
  await call('POST', '/job-seekers', seeker, { designation: 'Dev' });
  await model('Asset/asset').create({ owner: seeker.id, kind: 'resume', status: 'ready', visibility: 'private', bucket: 'private',
    key: 'resume/cv', fileName: 'cv.pdf', mimeType: 'application/pdf', size: 1 });
  assert.equal((await call('DELETE', '/users/delete-profile', seeker, { password: 'passw0rd1' })).status, 200);
  assert.equal((await call('GET', '/users/export', seeker)).status, 401);
  const { eraseClosedAccounts } = dist('domains/User/account.services');
  assert.equal(await eraseClosedAccounts(), 0);
  assert.ok(await eraseClosedAccounts(inDays(31)) >= 1);
  assert.equal(await eraseClosedAccounts(inDays(31)), 0);
  const user = await model('User/user').findById(seeker.id).select('+password').lean();
  assert.ok(!JSON.stringify(user).includes(seeker.email)); assert.equal(user.name, 'Deleted user');
  assert.equal(await model('Seeker/seeker').countDocuments({ userId: seeker.id }), 0);
  assert.equal(await model('Outbox').countDocuments({ userId: seeker.id }), 0);
  const application = await model('Applications/application').findById(id).lean();
  assert.equal(application.resume_url, 'erased'); assert.equal(application.isWithdrawn, true);
  assert.equal(await model('Applications/application').countDocuments({ applicant: bystander.id, isWithdrawn: { $ne: true } }), 1);
  await dist('domains/Asset/asset.services').purgeAssets(inDays(32));
  assert.ok(storage.removed.includes('resume/cv'));
  await model('User/user').create({ name: 'Back again', email: seeker.email, password: 'passw0rd1', phoneNumber: '01799999999', role: 'seeker' });
});

test('erasing an employer closes its jobs and team but not the teammate account', async () => {
  const owner = await person('recruiter');
  const employer = await company(owner, 'Secret Ltd');
  const mate = await teammate(owner, employer);
  const listing = await job(owner, employer);
  await call('DELETE', '/users/delete-profile', owner, { password: 'passw0rd1' });
  assert.equal((await call('GET', `/job/${listing._id}`)).status, 404);
  await dist('domains/User/account.services').eraseClosedAccounts(inDays(31));
  assert.equal((await model('Company/company').findById(employer._id)).companyName, 'Closed company');
  assert.equal((await model('Jobs/job').findById(listing._id)).isDeleted, true);
  assert.equal(await model('Company/company.member').countDocuments({ companyId: employer._id }), 0);
  assert.equal((await model('User/user').findById(mate.id)).isDeleted, false);
});

test('a profile saved without a resume holds no resume record, and removing a resume clears it', async () => {
  const seeker = await person('seeker'), empty = { resumeName: 'Resume', resumeLink: '' };
  const link = 'https://example.com/cv.pdf';
  const stored = () => model('Seeker/seeker').findOne({ userId: seeker.id }).lean();
  const created = await call('POST', '/job-seekers/create', seeker, { designation: 'Developer', resume: empty });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  assert.equal((await stored()).resume, undefined);
  const save = async (body) => { const saved = await call('PUT', '/job-seekers/update', seeker, body); assert.equal(saved.status, 200, JSON.stringify(saved.body)); };
  await save({ resume: { resumeName: 'CV', resumeLink: link } });
  assert.equal((await stored()).resume.resumeLink, link);
  await save({ designation: 'Engineer' });
  assert.equal((await stored()).resume.resumeLink, link, 'other changes keep the resume');
  await save({ designation: 'Lead', resume: empty });
  assert.equal((await stored()).resume, undefined);
  assert.equal((await stored()).designation, 'Lead');
});
