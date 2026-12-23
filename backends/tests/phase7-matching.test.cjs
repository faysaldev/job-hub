/** Match score and resume reading. Pure logic: no database, network or storage. Needs `pnpm build`. */
const assert = require('node:assert/strict');
const test = require('node:test');
const { docx, pdf, LINES } = require('./db/resume-files.cjs');
const { matchScore } = require('../dist/domains/Matching/match.score.js');
const { parseResume } = require('../dist/domains/Seeker/resume.parse.js');
const { resumeText } = require('../dist/domains/Seeker/resume.text.js');

const job = { skills: ['React', 'TypeScript'], experienceLevel: 'senior', location: 'Dhaka, Bangladesh', locationType: 'onsite', country: 'BD',
  salaryMin: 5000, salaryMax: 6000, salaryPeriod: 'monthly', salaryCurrency: 'USD' };
const seeker = { skills: ['react.js', 'type script'], experienceLevel: 'senior-level', userLocation: 'Dhaka', preferences: { expectedSalaryMin: 70000 } };
const score = (change, me = {}) => matchScore({ ...job, ...change }, { ...seeker, ...me });

test('a full match scores 100 and any spelling of a skill counts', () => {
  const match = score();
  assert.equal(match.score, 100);
  assert.deepEqual([match.matchedSkills, match.missingSkills], [['React', 'TypeScript'], []]);
  assert.deepEqual(match.parts, { skills: 100, experience: 100, location: 100, salary: 100 });
});
test('missing skills lower the score and are listed', () => {
  const match = score({ skills: ['React', 'reactjs', 'Go'] });
  assert.deepEqual(match.missingSkills, ['Go']);
  assert.equal(match.parts.skills, 50, 'the same skill twice counts once');
  assert.equal(match.score, 75);
});
test('there is no score without skills on both sides, and unknown parts are left out', () => {
  assert.equal(score({ skills: [] }), null);
  assert.equal(score({}, { skills: undefined }), null);
  const match = score({}, { experienceLevel: undefined, userLocation: '', preferences: undefined });
  assert.deepEqual(match.parts, { skills: 100 });
  assert.equal(match.score, 100);
});
test('experience: too junior counts against you more than too senior', () => {
  assert.equal(score({}, { experienceLevel: 'entry-level' }).parts.experience, 0);
  assert.equal(score({ experienceLevel: 'junior' }, { experienceLevel: 'entry-level' }).parts.experience, 100);
  assert.equal(score({ experienceLevel: 'entry' }).parts.experience, 70);
});
test('location: city, relocation, same country, remote', () => {
  const at = (change, me) => score(change, me).parts.location;
  assert.equal(at({}, { userLocation: 'Khulna, Bangladesh' }), 50);
  assert.equal(at({}, { userLocation: 'Berlin, Germany' }), 0);
  assert.equal(at({}, { userLocation: 'Berlin, Germany', preferences: { willingToRelocate: true } }), 80);
  assert.equal(at({}, { userLocation: 'Berlin', preferences: { locations: ['Dhaka'] } }), 100);
  assert.equal(at({}, { jobType: 'remote' }), 30, 'wants remote work only');
  assert.equal(at({ locationType: 'remote', country: undefined }, { userLocation: 'Berlin, Germany' }), 100);
  assert.equal(at({ locationType: 'remote' }, { userLocation: 'Berlin, Germany' }), 0, 'must live in the listed country');
  assert.equal(at({ locationType: 'remote' }), undefined, 'the country of "Dhaka" alone is not guessed');
});
test('salary: compared as yearly pay, never across currencies', () => {
  const pay = (change) => score(change).parts.salary;
  assert.equal(pay({ salaryMax: 5400, salaryMin: 5000 }), 60);
  assert.equal(pay({ salaryMax: 1000, salaryMin: 900 }), 0);
  assert.equal(pay({ salaryCurrency: 'BDT' }), undefined);
  assert.equal(pay({ salaryMin: 0, salaryMax: 0 }), undefined);
});

const NOW = new Date('2026-06-01T00:00:00Z');
const check = (found) => {
  assert.equal(found.designation, 'Senior Frontend Developer');
  assert.equal(found.phoneNumber, '+880 1712-345678');
  assert.equal(found.userLocation, 'Dhaka, Bangladesh');
  assert.equal(found.aboutMe, 'Frontend developer who builds accessible products & leads small teams.');
  assert.deepEqual(found.socialProfiles, { github: 'https://github.com/aminar' });
  assert.equal(found.totalExperience, '8+ years');
  assert.equal(found.experienceLevel, 'senior-level');
  assert.deepEqual(found.skills, ['JavaScript', 'React', 'Git', 'Vue']);
  assert.deepEqual(found.workExperiences.map((row) => [row.position, row.companyName, row.durationFrom.slice(0, 7), row.durationTo.slice(0, 7)]),
    [['Senior Frontend Developer', 'Pathao Ltd', '2021-01', 'Present'], ['Frontend Developer', 'Brain Station 23', '2018-03', '2020-12']]);
  assert.deepEqual(found.workExperiences[0].responsibilities, ['Moved the checkout to React.']);
  assert.deepEqual(found.educations.map((row) => [row.degree, row.school]), [['BSc in Computer Science', 'University of Dhaka']]);
};
test('a PDF resume is read into profile suggestions', async () => check(parseResume(await resumeText(pdf(LINES), 'application/pdf'), NOW)));
test('a DOCX resume is read into profile suggestions', async () => check(parseResume(await resumeText(docx(LINES), 'docx'), NOW)));

test('ordinary words and unsafe links are not turned into profile data', () => {
  const found = parseResume({ text: 'Sam Lee\nPeople who go above and react to change\nI swift work and express ideas', links: ['javascript:alert(1)', 'file:///etc/passwd'] }, NOW);
  assert.deepEqual(found, { skills: [], workExperiences: [], educations: [] });
});
test('unreadable, scanned and oversized files give a clear error', async () => {
  const fails = (bytes, type, message) => assert.rejects(resumeText(bytes, type), (error) => error.statusCode === 422 && message.test(error.message));
  await fails(Buffer.from('%PDF-1.4 broken'), 'application/pdf', /could not be read/);
  await fails(pdf(['']), 'application/pdf', /scanned image/);
  await fails(Buffer.from('not a zip at all, just text'), 'docx', /could not be read/);
  await fails(docx([], `<w:p>${' '.repeat(30_000_000)}</w:p>`), 'docx', /could not be read/);
});
test('hostile text does not slow the reader down', () => {
  const started = Date.now();
  for (const piece of ['a.', '1 ', '2020 - ', 'http://', ' | ', '((((', 'S K I L L S ', '-\n', 'a-', 'Developer, 2020 - 2021\n'])
    for (const heading of ['Experience', 'Skills', 'Education'])
      parseResume({ text: `${heading}\n${piece.repeat(100_000 / piece.length)}`, links: [] }, NOW);
  assert.ok(Date.now() - started < 3000, `took ${Date.now() - started} ms`);
});
