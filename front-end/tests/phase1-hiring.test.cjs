const assert = require('node:assert/strict');
const test = require('node:test');
// Next resolves "./countries" without an extension; plain Node needs this small hook.
require('node:module').registerHooks({ resolve: (specifier, context, next) =>
  next(/^\.\/\w+$/.test(specifier) && context.parentURL?.endsWith('.ts') ? `${specifier}.ts` : specifier, context) });
const load = (name) => import(`../src/lib/${name}.ts`);
const base = { _id: 'a'.repeat(24), title: 'Engineer', description: 'Build <b>things</b>\n\nWith us', type: 'full-time', location: 'Dhaka, Bangladesh',
  locationType: 'onsite', salaryMin: 100, salaryMax: 200, salaryPeriod: 'monthly', salaryCurrency: 'BDT', createdAt: '2026-01-01T00:00:00.000Z',
  applicationDeadline: '2027-01-01T00:00:00.000Z', company: { companyName: 'Acme', website: 'javascript:alert(1)' }, positions: 2 };

test('Google Jobs data carries the required fields and escapes employer text', async () => {
  const { jobPosting, jsonLd } = await load('jobPosting');
  const data = jobPosting({ ...base, description: '</script><script>alert(1)</script>' }, 'https://x.test/job/1');
  assert.equal(data['@type'], 'JobPosting');
  assert.equal(data.datePosted, base.createdAt);
  assert.equal(data.employmentType, 'FULL_TIME');
  assert.deepEqual(data.jobLocation.address, { '@type': 'PostalAddress', addressLocality: 'Dhaka', addressCountry: 'BD' });
  assert.deepEqual(data.baseSalary.value, { '@type': 'QuantitativeValue', minValue: 100, maxValue: 200, unitText: 'MONTH' });
  assert.equal(data.baseSalary.currency, 'BDT');
  assert.equal(data.hiringOrganization.sameAs, undefined, 'only http links are published');
  assert.ok(!data.description.includes('<script'));
  assert.ok(!jsonLd({ text: '</script>' }).includes('</script'));
  assert.deepEqual(JSON.parse(jsonLd(data)), data);
});
test('remote jobs say where candidates may live, and unclear places publish nothing', async () => {
  const { jobPosting } = await load('jobPosting');
  const remote = jobPosting({ ...base, locationType: 'remote', location: 'Anywhere', country: 'DE' }, 'https://x.test');
  assert.equal(remote.jobLocationType, 'TELECOMMUTE');
  assert.equal(remote.applicantLocationRequirements.name, 'Germany');
  assert.equal(remote.jobLocation, undefined);
  assert.equal(jobPosting({ ...base, location: 'Springfield' }, 'https://x.test'), null);
  assert.equal(jobPosting({ ...base, company: null }, 'https://x.test'), null);
});
test('screening questions are cleaned before saving', async () => {
  const { cleanQuestions, questionProblem } = await load('screening');
  const row = { question: ' Shift? ', type: 'choice', required: false, options: ['Day ', '', 'Night'], knockout: { accept: ['Night', 'Gone'] } };
  assert.deepEqual(cleanQuestions([row, { ...row, question: ' ' }]),
    [{ question: 'Shift?', type: 'choice', required: true, options: ['Day', 'Night'], knockout: { accept: ['Night'] } }]);
  assert.equal(questionProblem([row]), '');
  assert.match(questionProblem([{ ...row, options: ['Day'] }]), /two options/);
  assert.match(questionProblem([{ ...row, type: 'number', knockout: { min: 5, max: 1 } }]), /minimum/);
});
