const assert = require('node:assert/strict');
const { suite, call, person, dist, model } = require('./support.cjs');
const test = suite();

const cookieOf = (answer) => answer.headers.getSetCookie().find((row) => row.startsWith('jobhub_refresh=')) || '';

test('two people can sign up without a phone number, and a number still belongs to one account', async () => {
  const signUp = (n, extra = {}) => call('POST', '/auth/register', null, { name: `New Person ${n}`, email: `new${n}@example.com`, password: 'passw0rd1', role: 'seeker', ...extra });
  assert.equal((await signUp(1)).status, 201);
  assert.equal((await signUp(2)).status, 201);
  assert.equal((await signUp(3, { phoneNumber: '01711111111' })).status, 201);
  const taken = await signUp(4, { phoneNumber: '01711111111' });
  assert.equal(taken.status, 409);
  assert.equal(taken.body.errors[0].field, 'phoneNumber');
  await assert.rejects(model('User/user').create({ name: 'Copy', email: 'copy@example.com', password: 'passw0rd1', phoneNumber: '01711111111' }), { code: 11000 });
});

test('the old phone number index is replaced once, and only when the new one is there', async () => {
  const User = model('User/user'), { replacePhoneIndex } = dist('domains/User/phone.index');
  await User.collection.updateMany({ phoneNumber: { $exists: false } }, [{ $set: { phoneNumber: { $toString: '$_id' } } }]);
  await User.collection.createIndex({ phoneNumber: 1 }, { unique: true });
  await replacePhoneIndex(); await replacePhoneIndex();
  const names = (await User.collection.indexes()).filter((index) => index.key.phoneNumber).map((index) => index.name);
  assert.deepEqual(names, ['phoneNumber_when_given']);
});

test('without "Keep me signed in" the session ends with the browser, also after it was renewed', async () => {
  const user = await person('seeker'), signIn = (extra) => call('POST', '/auth/login', null, { email: user.email, password: 'passw0rd1', ...extra });
  const renewed = async (cookie) => cookieOf(await call('POST', '/auth/refresh', null, null, { cookie: cookie.split(';')[0] }));
  for (const [extra, kept] of [[{ remember: false }, false], [{ remember: true }, true], [{}, true]]) {
    const first = cookieOf(await signIn(extra)), second = await renewed(first), third = await renewed(first);
    assert.ok(first && second && third);
    for (const cookie of [first, second, third]) assert.equal(/max-age/i.test(cookie), kept, JSON.stringify(extra));
  }
});
