const assert = require('node:assert/strict');
const { suite, call, person, company, job, inDays } = require('./support.cjs');
const test = suite();

/** Each test looks only at its own jobs, through a word no other test uses. */
const search = async (word, query = '') => {
  const found = await call('GET', `/job?q=${word}&limit=50${query}`);
  assert.equal(found.status, 200, JSON.stringify(found.body));
  return { ...found.data, titles: found.data.jobs.map((row) => row.title) };
};
const counts = (rows, field) => Object.fromEntries(rows.map((row) => [row[field], row.count]));

test('the number beside each filter is what choosing it would show', async () => {
  const owner = await person('recruiter'), employer = await company(owner);
  const add = (title, fields) => job(owner, employer, { title: `Zebra ${title}`, ...fields });
  await add('one', { type: 'full-time', experienceLevel: 'mid', locationType: 'remote', category: 'IT' });
  await add('two', { type: 'full-time', experienceLevel: 'senior', locationType: 'onsite', category: 'IT' });
  await add('three', { type: 'contract', experienceLevel: 'senior', locationType: 'remote', category: 'Design' });

  const all = await search('Zebra');
  assert.equal(all.pagination.totalJobs, 3);
  assert.deepEqual(counts(all.facets.types, 'type'), { 'full-time': 2, contract: 1 });

  const contracts = await search('Zebra', '&type=contract');
  assert.deepEqual(contracts.titles, ['Zebra three']);
  // Its own list still shows what the other types hold; the rest follow the choice.
  assert.deepEqual(counts(contracts.facets.types, 'type'), { 'full-time': 2, contract: 1 });
  assert.deepEqual(counts(contracts.facets.experienceLevels, 'experienceLevel'), { senior: 1 });
  assert.deepEqual(counts(contracts.facets.categories, 'category'), { Design: 1 });

  for (const [query, facet, field, id] of [['&experienceLevel=', 'experienceLevels', 'experienceLevel', 'senior'], ['&locationType=', 'locationTypes', 'locationType', 'remote'],
    ['&category=', 'categories', 'category', 'IT'], ['&type=', 'types', 'type', 'full-time']])
    assert.equal((await search('Zebra', query + id)).pagination.totalJobs, counts(all.facets[facet], field)[id], id);
  assert.equal((await search('Zebra', '&type=full-time,contract&experienceLevel=senior')).pagination.totalJobs, 2);
});

test('sorting by pay compares yearly amounts and puts other currencies last', async () => {
  const owner = await person('recruiter'), employer = await company(owner);
  const add = (title, salaryMin, salaryMax, fields = {}) => job(owner, employer, { title, description: 'Quokka', salaryMin, salaryMax, ...fields });
  await add('yearly 90k', 60000, 90000);
  await add('hourly 104k', 20, 50, { salaryPeriod: 'hourly' });
  await add('monthly 72k', 5200, 6000, { salaryPeriod: 'monthly' });
  await add('taka', 900000, 9000000, { salaryCurrency: 'BDT' });
  assert.deepEqual((await search('Quokka', '&sort=salary_high')).titles, ['hourly 104k', 'yearly 90k', 'monthly 72k', 'taka']);
  assert.deepEqual((await search('Quokka', '&sort=salary_low')).titles, ['hourly 104k', 'yearly 90k', 'monthly 72k', 'taka']);
  assert.equal((await call('GET', '/job?sort=random')).status, 400);
});

test('newest first keeps sponsored jobs on top, and pay filters accept one limit', async () => {
  const owner = await person('recruiter'), employer = await company(owner);
  const add = (title, fields) => job(owner, employer, { title, description: 'Okapi', ...fields });
  await add('old', { publishedAt: inDays(-10), createdAt: inDays(-10) });
  await add('sponsored', { publishedAt: inDays(-20), sponsoredUntil: inDays(5), salaryMin: 20000, salaryMax: 30000 });
  await add('new', {});
  assert.deepEqual((await search('Okapi')).titles, ['sponsored', 'new', 'old']);
  assert.deepEqual((await search('Okapi', '&minSalary=50000')).titles, ['new', 'old']);
  assert.deepEqual((await search('Okapi', '&maxSalary=40000')).titles, ['sponsored']);
  assert.deepEqual((await search('Okapi', '&postedDate=week')).titles, ['new']);
});

test('the home page gets real totals and the places that are hiring', async () => {
  const owner = await person('recruiter'), employer = await company(owner);
  const read = async () => (await call('GET', '/generals/discovery')).data;
  const before = await read();
  await job(owner, employer, { location: 'Tartu, Estonia' });
  await job(owner, employer, { location: 'Estonia' });
  await job(owner, employer, { location: 'Remote', locationType: 'remote' });
  await job(owner, employer, { location: 'Riga, Latvia', status: 'draft', isActive: false });
  const after = await read();
  assert.equal(after.totals.jobs - before.totals.jobs, 3);
  assert.equal(after.totals.companies - before.totals.companies, 1);
  const places = Object.fromEntries(after.locations.map(({ name, count }) => [name, count]));
  assert.equal(places.Estonia, 2);
  assert.ok(!('Latvia' in places) && !('Remote' in places));
});
