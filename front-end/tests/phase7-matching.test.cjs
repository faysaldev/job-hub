const assert = require('node:assert/strict');
const test = require('node:test');
const load = (name) => import(`../src/lib/${name}.ts`);
const empty = { name: 'A', phoneNumber: '', headline: '', bio: '', location: '', website: '', resume: 'asset:x', skills: [], totalExperience: '', experienceLevel: '',
  availability: '', jobType: '', socialProfiles: { linkedin: '', github: '', twitter: '' }, recentProjects: [], experience: [], education: [] };
const found = { designation: 'Developer', phoneNumber: '01700000000', skills: ['React', 'Git'], socialProfiles: { github: 'https://github.com/a' },
  workExperiences: [{ position: 'Dev', companyName: 'Acme', durationFrom: '2020-01-15T12:00:00.000Z', durationTo: 'Present', responsibilities: ['Built'] }],
  educations: [{ school: 'DU', degree: 'BSc', year: ' - 2018-12-15T12:00:00.000Z' }] };

test('resume suggestions fill an empty form in the shape it uses', async () => {
  const { mergeResume } = await load('resumeAutofill');
  const { changes, filled } = mergeResume(empty, found, () => 'id');
  assert.equal(changes.headline, 'Developer');
  assert.deepEqual(changes.experience, [{ id: 'id', title: 'Dev', company: 'Acme', startDate: '2020-01-15T12:00:00.000Z', endDate: '', current: true, description: 'Built' }]);
  assert.deepEqual(changes.education, [{ id: 'id', institution: 'DU', degree: 'BSc', startDate: '', endDate: '2018-12-15T12:00:00.000Z', current: false }]);
  assert.deepEqual(filled, ['headline', 'phone number', '2 skills', '1 profile link', 'work history', 'education']);
});
test('resume suggestions never replace what the person wrote', async () => {
  const { mergeResume } = await load('resumeAutofill');
  const form = { ...empty, headline: 'Mine', phoneNumber: '1', skills: ['react'], socialProfiles: { linkedin: 'l', github: 'g', twitter: '' },
    experience: [{ id: '1' }], education: [{ id: '2' }] };
  const { changes, filled } = mergeResume(form, found, () => 'id');
  assert.deepEqual(changes, { skills: ['react', 'Git'] });
  assert.deepEqual(filled, ['1 skill']);
  assert.deepEqual(form.skills, ['react'], 'the form itself is not changed');
});
test('yearly pay uses the middle of the range', async () => {
  const { yearlyPay } = await load('match');
  assert.equal(yearlyPay(1000, 2000, 'monthly'), 18000);
  assert.equal(yearlyPay(0, 10, 'hourly'), 20800);
  assert.equal(yearlyPay(0, 0, 'yearly'), null);
});
