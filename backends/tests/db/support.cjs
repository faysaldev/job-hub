/**
 * Runs the real API (compiled to dist/) against a real MongoDB replica set.
 *   TEST_DATABASE_URL=mongodb://127.0.0.1:27017/?replicaSet=rs0 pnpm test:db
 * Every test file creates its own randomly named database and drops it afterwards;
 * the database named in the URL is never touched. Stripe, R2 and SMTP are not contacted.
 */
const crypto = require('node:crypto');
const Module = require('node:module');
const { test, before, after } = require('node:test');

const base = process.env.TEST_DATABASE_URL;
const secret = () => crypto.randomBytes(48).toString('hex');
const database = `jobhub_test_${process.pid}_${crypto.randomBytes(4).toString('hex')}`;
if (base) {
  const url = new URL(base);
  url.pathname = `/${database}`;
  Object.assign(process.env, {
    DATABASE_URL: url.href, NODE_ENV: 'test', FRONTEND_URL: 'http://localhost:3000', TRUST_PROXY: 'true',
    REDIS_URL: '', REDIS_HOST: '127.0.0.1', REDIS_PORT: '1', // unreachable: the cache is optional
    JWT_SECRET: secret(), JWT_REFRESH_SECRET: secret(), MAIL_OUTBOX_KEY: secret(),
    SMTP_HOST: '127.0.0.1', SMTP_PORT: '1', SMTP_USER: 'test', SMTP_PASSWORD: 'test',
    STRIPE_SECRET_KEY: 'sk_test_fake', STRIPE_WEBHOOK_SECRET: 'whsec_fake',
    R2_ACCOUNT_ID: 'test', R2_ACCESS_KEY_ID: 'test', R2_SECRET_ACCESS_KEY: 'test', R2_PUBLIC_BUCKET: 'public',
    R2_PRIVATE_BUCKET: 'private', R2_PUBLIC_BASE_URL: 'https://media.example.com', ACCOUNT_ERASURE_DAYS: '30',
  });
}

/** Records what the API asks of Stripe. Tests set `subscription` and `sessions`. */
const stripe = { subscription: null, sessions: [], refunds: [], updates: [], canceled: [] };
class FakeStripe {
  constructor() {
    this.subscriptions = {
      retrieve: async () => stripe.subscription, list: async () => ({ data: [] }),
      update: async (id, change) => { stripe.updates.push(change); return stripe.subscription; },
      cancel: async (id) => { stripe.canceled.push(id); },
    };
    this.checkout = { sessions: { list: async () => ({ data: stripe.sessions }) } };
    this.invoicePayments = { list: async () => ({ data: [] }) };
    this.prices = { create: async (data, options) => ({ id: options.idempotencyKey }) };
    this.refunds = { create: async (data) => { stripe.refunds.push(data); return { id: 're_1' }; } };
  }
}
/** Files "stored" in R2, by key. Nothing reaches the network in these tests. */
const storage = { removed: [], fail: false, files: {} };
/** Push notices "sent". A test may set `fail` to the status a push service answers with. */
const push = { sent: [], fail: 0 };
const load = Module._load;
Module._load = function (request, ...rest) {
  if (request === 'stripe') return { __esModule: true, default: FakeStripe };
  if (request === 'web-push') return { __esModule: true, default: { generateVAPIDKeys: () => ({ publicKey: 'public', privateKey: 'private' }),
    sendNotification: async (target, payload) => {
      if (push.fail) throw Object.assign(new Error('gone'), { statusCode: push.fail });
      push.sent.push({ endpoint: target.endpoint, ...JSON.parse(payload) });
    } } };
  const loaded = load.call(this, request, ...rest);
  if (request === './asset.storage' && !loaded.fake) return { ...loaded, fake: true,
    remove: async (bucket, key) => { if (storage.fail) throw new Error('storage down'); storage.removed.push(key); },
    readObject: async (bucket, key) => storage.files[key] };
  return loaded;
};
const dist = (name) => require(`../../dist/${name}.js`);
const model = (name) => dist(`domains/${name}.model`).default;

const DAY = 86400_000;
const inDays = (days) => new Date(Date.now() + days * DAY);
let server, api, count = 0;

const call = async (method, path, user, body, headers = {}) => {
  const response = await fetch(`${api}/api/v1${path}`, { method, headers: {
    ...(user ? { authorization: `Bearer ${user.token}` } : {}), ...(body ? { 'content-type': 'application/json' } : {}), ...headers },
    body: body ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined });
  const text = await response.text();
  if (!response.headers.get('content-type')?.includes('json')) return { status: response.status, headers: response.headers, text };
  return { status: response.status, headers: response.headers, body: text ? JSON.parse(text) : null, data: text ? JSON.parse(text).data : null };
};
const person = async (role) => {
  const n = ++count;
  const user = await model('User/user').create({ name: `${role} ${n}`, email: `person${n}@example.com`, password: 'passw0rd1',
    phoneNumber: `0170000${String(n).padStart(4, '0')}`, role, isEmailVerified: true });
  const session = await dist('domains/Auth/auth.token.services').issueSession(user);
  return { id: String(user._id), email: user.email, token: session.accessToken, refresh: session.refreshToken };
};
const company = async (owner, name = 'Acme') => model('Company/company').create({ userId: owner.id, companyName: name,
  careersSlug: `slug-${++count}` });
const jobFields = { title: 'Developer', category: 'IT', subcategory: 'Web', type: 'full-time', location: 'Dhaka',
  locationType: 'onsite', salaryMin: 60000, salaryMax: 90000, salaryPeriod: 'yearly', experienceLevel: 'mid',
  description: 'Build things', requirements: ['Care'], skills: ['js'], positions: 1 };
const job = async (owner, employer, fields = {}) => model('Jobs/job').create({ ...jobFields, applicationDeadline: inDays(60),
  author: owner.id, companyId: employer._id, status: 'published', publishedAt: new Date(), ...fields });
const teammate = async (owner, employer, role = 'recruiter') => {
  const user = await person('recruiter');
  await model('Company/company.member').create({ companyId: employer._id, email: user.email, userId: user.id, role,
    status: 'active', invitedBy: owner.id });
  return user;
};
const apply = async (seeker, listing) => (await call('POST', '/applications', seeker,
  { job_id: String(listing._id), resume_url: 'https://example.com/resume.pdf' }));
/** Notifications and emails are sent after the response; wait for them. */
const eventually = async (check, ms = 4000) => {
  const end = Date.now() + ms;
  for (;;) {
    const value = await check();
    if (value || Date.now() > end) return value;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
};

/** Registers the start-up and clean-up, and returns a `test` that is skipped without a database. */
const suite = () => {
  const mongoose = require('mongoose');
  if (base) {
    before(async () => {
      await mongoose.connect(process.env.DATABASE_URL);
      const app = dist('server').default;
      server = require('node:http').createServer(app);
      dist('config/socketio').default(server);
      dist('scripts/phase4-scheduler');
      await Promise.all(Object.values(mongoose.models).map((entry) => entry.init()));
      await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
      api = `http://127.0.0.1:${server.address().port}`;
    });
    after(async () => {
      if (mongoose.connection.name === database) await mongoose.connection.dropDatabase();
      await dist('config/realtime').getIO()?.close();
      await mongoose.disconnect();
      dist('config/redis').default.disconnect();
      setTimeout(() => process.exit(), 200).unref();
    });
  }
  return (name, run) => test(name, { skip: base ? false : 'TEST_DATABASE_URL is not set', timeout: 30_000 }, run);
};
module.exports = { suite, call, person, company, job, jobFields, teammate, apply, eventually, inDays, DAY, dist, stripe, storage, push,
  model: (name) => name === 'Outbox' ? dist('lib/mail.outbox.model').default : model(name), api: () => api };
