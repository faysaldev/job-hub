const assert = require('node:assert/strict');
const { suite, call, person, model } = require('./support.cjs');
const test = suite();
const normal = { brand: '#5b4ff0', button: '#16181d', background: 'cool', corners: 'normal', pillButtons: true, shadows: 'light', motion: 'full' };

test('everyone can read the look, and only an administrator can change it', async () => {
  assert.deepEqual((await call('GET', '/appearance')).data, normal);
  const next = { ...normal, brand: '#0F766E', corners: 'round', pillButtons: false, motion: 'calm' }, saved = { ...next, brand: '#0f766e' };
  assert.equal((await call('PUT', '/appearance', null, next)).status, 401);
  for (const role of ['seeker', 'recruiter']) assert.equal((await call('PUT', '/appearance', await person(role), next)).status, 403, role);
  const admin = await person('admin');
  assert.deepEqual((await call('PUT', '/appearance', admin, next)).data, saved);
  assert.deepEqual((await call('GET', '/appearance')).data, saved);
  const Audit = model('Operations/operations.audit');
  const [entry] = await Audit.find({ action: 'site.appearance' }).lean();
  assert.match(entry.before, /brand #5b4ff0/); assert.match(entry.after, /brand #0f766e, corners round, pillButtons false, motion calm/);
  await call('PUT', '/appearance', admin, saved);
  assert.equal(await Audit.countDocuments({ action: 'site.appearance' }), 1, 'saving the same look again records nothing');
});
test('a look that cannot be read, or is not a look, is refused', async () => {
  const admin = await person('admin'), before = (await call('GET', '/appearance')).data;
  for (const [field, value] of [['brand', '#ffff00'], ['brand', 'red;} body{display:none}'], ['button', '#fff'], ['corners', 'toString'], ['motion', ''], ['pillButtons', 'yes']]) {
    const answer = await call('PUT', '/appearance', admin, { ...normal, [field]: value });
    assert.equal(answer.status, 400, `${field} ${value}`); assert.equal(answer.body.errors[0].field, field);
  }
  assert.equal((await call('PUT', '/appearance', admin, { ...normal, extra: 1 })).status, 400);
  assert.deepEqual((await call('GET', '/appearance')).data, before);
  // A damaged record must not break the site.
  await model('Appearance/appearance').collection.updateOne({ _id: 'site' }, { $set: { brand: 'broken' } });
  assert.deepEqual((await call('GET', '/appearance')).data, normal);
});
