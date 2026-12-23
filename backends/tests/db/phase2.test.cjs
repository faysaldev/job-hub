const assert = require('node:assert/strict');
const { suite, call, person, company, job, jobFields, teammate, apply, inDays, dist, model, storage } = require('./support.cjs');
const { docx, LINES } = require('./resume-files.cjs');
const test = suite();

const PUBLIC = { profileVisibility: 'public', searchable: true };
/** Each test uses its own made-up skill, so tests in this file do not see each other's jobs and people. */
let skills = 0;
const newSkill = () => `Testskill${++skills}`;
const profile = async (fields = {}, user) => {
  user ??= await person('seeker');
  const seeker = await model('Seeker/seeker').create({ userId: user.id, designation: 'Dev', privacy: PUBLIC, ...fields });
  return { ...user, seekerId: String(seeker._id) };
};
const setup = async () => {
  const owner = await person('recruiter');
  return { owner, employer: await company(owner), skill: newSkill() };
};
const block = (user, other) => model('User/user').updateOne({ _id: user.id }, { $addToSet: { blockedUsers: other.id } });
const recommended = async (user, query = '') => (await call('GET', `/job-seekers/recommended-jobs${query}`, user)).data;
const candidates = async (user, listing, query = '') => call('GET', `/job/${listing._id}/candidates${query}`, user);
const ids = (rows) => rows.map((row) => String(row._id));

test('jobs for you: best match first, without closed, applied or blocked jobs', async () => {
  const { owner, employer, skill } = await setup();
  const seeker = await profile({ skills: [skill], experienceLevel: 'mid-level', userLocation: 'Dhaka' });
  const partial = await job(owner, employer, { title: 'Partial', skills: [skill, 'Rust'] });
  const full = await job(owner, employer, { title: 'Full', skills: [skill.toUpperCase()] });
  const applied = await job(owner, employer, { skills: [skill] });
  for (const fields of [{ status: 'closed' }, { applicationDeadline: inDays(-1) }, { isDeleted: true }, { moderation: { status: 'blocked' } }, { skills: ['Rust'] }])
    await job(owner, employer, { skills: [skill], ...fields });
  assert.equal((await apply(seeker, applied)).status, 201);

  const first = await recommended(seeker);
  assert.deepEqual(ids(first.jobs), ids([full, partial]));
  assert.equal(first.jobs[0].match.score, 100);
  assert.deepEqual(first.jobs[1].match.missingSkills, ['Rust']);
  assert.equal(first.jobs[0].company.companyName, 'Acme');
  assert.equal(first.jobs[0].author, undefined);
  const second = await recommended(seeker, '?page=2&limit=1');
  assert.deepEqual([ids(second.jobs), second.pagination.total], [ids([partial]), 2]);

  // Changes show at once: a withdrawn application, an edited profile, a closed job.
  await model('Applications/application').updateOne({ applicant: seeker.id }, { isWithdrawn: true });
  await call('PUT', '/job-seekers', seeker, { skills: [skill, 'Rust'] });
  await model('Jobs/job').updateOne({ _id: full._id }, { status: 'closed', isActive: false });
  const after = await recommended(seeker);
  assert.deepEqual(new Set(ids(after.jobs)).has(String(applied._id)), true);
  assert.equal(after.jobs.find((row) => row._id === String(partial._id)).match.score, 100);
  assert.equal(after.jobs.some((row) => row._id === String(full._id)), false);

  await block(owner, seeker);
  assert.equal((await recommended(seeker)).jobs.length, 0, 'the recruiter blocked the seeker');
  await model('User/user').updateOne({ _id: owner.id }, { blockedUsers: [] });
  await block(seeker, owner);
  assert.equal((await recommended(seeker)).jobs.length, 0, 'the seeker blocked the recruiter');
});

test('match scores: own profile only, open jobs only, seekers only', async () => {
  const { owner, employer, skill } = await setup();
  const seeker = await profile({ skills: [skill] });
  const open = await job(owner, employer, { skills: [skill, 'Rust'] }), draft = await job(owner, employer, { skills: [skill], status: 'draft' });
  const get = (user, list) => call('GET', `/job/matches?ids=${list}`, user);
  const { data } = await get(seeker, `${open._id},${draft._id}`);
  assert.deepEqual(Object.keys(data.matches), [String(open._id)]);
  assert.deepEqual(data.matches[open._id].matchedSkills, [skill]);
  const newcomer = await person('seeker');
  assert.deepEqual((await get(newcomer, open._id)).data, { needsSkills: true, matches: { [open._id]: null } });
  assert.equal((await recommended(newcomer)).needsSkills, true);
  assert.equal((await get(undefined, open._id)).status, 401);
  assert.equal((await get(owner, open._id)).status, 403);
  for (const bad of ['', 'x', Array.from({ length: 51 }, (_, i) => i.toString(16).padStart(24, '0')).join(',')]) assert.equal((await get(seeker, bad)).status, 400);
});

test('suggested candidates: only people who chose to be found, and nothing private', async () => {
  const { owner, employer, skill } = await setup();
  const listing = await job(owner, employer, { skills: [skill], salaryMin: 10, salaryMax: 20 });
  const good = await profile({ skills: [skill], experienceLevel: 'mid-level', userLocation: 'Dhaka',
    preferences: { expectedSalaryMin: 777777, locations: ['Secretville'] }, resume: { resumeName: 'r', resumeLink: 'https://example.com/private.pdf' } });
  await profile({ skills: [skill], privacy: { profileVisibility: 'private', searchable: true } });
  await profile({ skills: [skill], privacy: { profileVisibility: 'public', searchable: false } });
  await profile({ skills: ['Rust'] });
  for (const fields of [{ isDeleted: true }, { suspendedAt: new Date() }, { isEmailVerified: false }]) {
    const gone = await profile({ skills: [skill] });
    await model('User/user').updateOne({ _id: gone.id }, fields);
  }
  const applicant = await profile({ skills: [skill] });
  await apply(applicant, listing);
  const member = await teammate(owner, employer);
  const blockedByTeam = await profile({ skills: [skill] }), blocksTeam = await profile({ skills: [skill] });
  await block(member, blockedByTeam);
  await block(blocksTeam, owner);

  const result = await candidates(owner, listing);
  assert.deepEqual(ids(result.data.candidates), [good.seekerId]);
  assert.equal(result.data.candidates[0].match.score, 100);
  assert.equal(result.data.candidates[0].match.parts.salary, undefined, 'expected pay must not influence what a recruiter sees');
  assert.doesNotMatch(JSON.stringify(result.body), /777777|Secretville|private\.pdf|preferences|person\d+@|017000|"userId"/);
  assert.equal(result.data.candidates[0].bookmark, 'none');
  await call('PATCH', `/job-seekers/${good.seekerId}/engagement`, owner, { action: 'save' });
  assert.equal((await candidates(member, listing)).data.candidates[0].bookmark, 'saved');

  await call('PUT', '/job-seekers', good, { privacy: { searchable: false } });
  assert.equal((await candidates(owner, listing)).data.candidates.length, 0, 'hiding a profile works at once');
});

test('suggested candidates: only the hiring team of that job', async () => {
  const { owner, employer, skill } = await setup();
  const listing = await job(owner, employer, { skills: [skill] }), blank = await job(owner, employer, { skills: [] });
  const stranger = await person('recruiter');
  await company(stranger, 'Other');
  const interviewer = await teammate(owner, employer, 'interviewer');
  assert.equal((await candidates(undefined, listing)).status, 401);
  assert.equal((await candidates(await profile({ skills: [skill] }), listing)).status, 403);
  assert.ok([403, 404].includes((await candidates(stranger, listing)).status));
  assert.equal((await candidates(interviewer, listing)).status, 403);
  assert.equal((await candidates(owner, blank)).data.needsSkills, true);
});

test('applicant scores: shown for public profiles only', async () => {
  const { owner, employer, skill } = await setup();
  const listing = await job(owner, employer, { skills: [skill] });
  const open = await profile({ skills: [skill] }), hidden = await profile({ skills: [skill], privacy: { profileVisibility: 'private' } });
  await apply(open, listing); await apply(hidden, listing); await apply(await person('seeker'), listing);
  const rows = (await call('GET', `/applications/recruiter?jobId=${listing._id}`, owner)).data;
  assert.equal(rows.length, 3);
  const matchOf = (user) => rows.find((row) => row.applicant._id === user.id).match;
  assert.equal(matchOf(open).parts.skills, 100);
  assert.equal(matchOf(hidden), null);
});

test('salary insights: hidden until there are enough jobs from enough companies', async () => {
  const subcategory = newSkill(), get = async (query = '') => (await call('GET', `/generals/salary-insights?subcategory=${subcategory}${query}`)).data;
  const teams = [await setup(), await setup(), await setup()];
  const add = (team, amount, fields = {}) => job(team.owner, team.employer, { subcategory, salaryMin: amount, salaryMax: amount, ...fields });
  assert.deepEqual((await get()).overall, null);
  for (const amount of [10, 20, 30, 40, 50]) await add(teams[0], amount * 1000);
  assert.equal((await get()).overall, null, 'five jobs from one company describe that company');
  await add(teams[1], 5000, { salaryPeriod: 'monthly' }); // 60,000 a year
  await add(teams[2], 70000, { status: 'closed' });
  const shown = await get();
  assert.deepEqual(shown.overall, { jobs: 7, low: 25000, median: 40000, high: 55000 });
  assert.deepEqual(shown.levels, [{ level: 'mid', jobs: 7, low: 25000, median: 40000, high: 55000 }]);

  // None of these may change the figures.
  await add(teams[1], 9e6, { status: 'draft' }); await add(teams[1], 9e6, { isDeleted: true }); await add(teams[1], 0);
  await add(teams[1], 9e6, { moderation: { status: 'blocked' } }); await add(teams[1], 9e6, { publishedAt: inDays(-400) });
  await add(teams[1], 9e6, { salaryCurrency: 'BDT' });
  const later = await get();
  assert.deepEqual(later.overall, shown.overall);
  assert.deepEqual(later.currencies, [{ code: 'USD', jobs: 7 }, { code: 'BDT', jobs: 1 }]);
  const taka = await get('&currency=bdt');
  assert.deepEqual([taka.currency, taka.overall], ['BDT', null]);
  assert.equal((await get('&q=(((')).overall, null);
  assert.equal((await call('GET', '/generals/salary-insights?experienceLevel=x')).status, 400);
});

test('resume suggestions: own uploads only, and nothing is saved', async () => {
  const seeker = await profile({ designation: 'Keep me', skills: ['Rust'] }), other = await person('seeker'), recruiter = await person('recruiter');
  const Asset = model('Asset/asset');
  const upload = async (owner, fields = {}) => {
    const key = `resume-${Math.random()}`;
    storage.files[key] = docx(LINES);
    return `asset:${(await Asset.create({ owner: owner.id, kind: 'resume', visibility: 'private', status: 'ready', bucket: 'private', key,
      fileName: 'cv.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', size: 1000, ...fields }))._id}`;
  };
  const parse = (user, resume) => call('POST', '/job-seekers/resume/parse', user, { ...(resume ? { resume } : {}) });
  const mine = await upload(seeker);
  const read = await parse(seeker, mine);
  assert.equal(read.status, 200, JSON.stringify(read.body));
  assert.equal(read.data.designation, 'Senior Frontend Developer');
  assert.equal(read.data.workExperiences.length, 2);
  const saved = await model('Seeker/seeker').findOne({ userId: seeker.id });
  assert.deepEqual([saved.designation, [...saved.skills], saved.workExperiences.length], ['Keep me', ['Rust'], 0]);

  assert.equal((await parse(seeker)).status, 404, 'no resume on the profile yet');
  await call('PUT', '/job-seekers', seeker, { resume: { resumeName: 'cv', resumeLink: mine } });
  assert.equal((await parse(seeker)).status, 200);
  assert.equal((await parse(other, mine)).status, 404);
  assert.equal((await parse(seeker, await upload(seeker, { purgeAt: new Date() }))).status, 404);
  assert.equal((await parse(seeker, 'https://example.com/cv.pdf')).status, 400);
  assert.equal((await parse(recruiter, mine)).status, 403);
  assert.equal((await parse(undefined, mine)).status, 401);
});

test('expected pay and its currency are saved without touching other preferences', async () => {
  const seeker = await profile({ skills: ['Rust'], preferences: { jobTypes: ['full-time'] } });
  assert.equal((await call('PUT', '/job-seekers', seeker, { preferences: { expectedSalaryMin: 5, expectedSalaryCurrency: 'bdt' } })).status, 200);
  const saved = (await call('GET', '/job-seekers/profile', seeker)).data.preferences;
  assert.deepEqual([saved.expectedSalaryMin, saved.expectedSalaryCurrency, saved.jobTypes], [5, 'BDT', ['full-time']]);
  assert.equal((await call('PUT', '/job-seekers', seeker, { preferences: { expectedSalaryCurrency: 'TAKA' } })).status, 400);
});

test('a profile can be saved with lists left on "Select", which also clears an earlier choice', async () => {
  const user = await person('seeker');
  const blank = { designation: 'Dev', experienceLevel: '', availability: '', jobType: '' };
  assert.equal((await call('POST', '/job-seekers', user, blank)).status, 201);
  assert.equal((await call('PUT', '/job-seekers', user, { jobType: 'remote' })).data.jobType, 'remote');
  const cleared = await call('PUT', '/job-seekers', user, blank);
  assert.equal(cleared.status, 200, JSON.stringify(cleared.body));
  assert.equal(cleared.data.jobType, null);
  assert.equal((await call('PUT', '/job-seekers', user, { jobType: 'moon' })).status, 400);
});
