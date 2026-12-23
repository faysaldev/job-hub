const assert = require('node:assert/strict');
const { suite, call, person, company, job, inDays, dist, model, stripe } = require('./support.cjs');
const test = suite();

let number = 0;
const event = (type, object) => dist('domains/Billing/billing.webhook').processStripeEvent({ id: `evt_${++number}`, type, data: { object } });
const entitlement = (employer) => dist('domains/Billing/billing.entitlements').currentEntitlement(String(employer._id));
const plan = (key, priceCents) => model('Billing/billing.plan').findOneAndUpdate({ key, version: 1 }, { $setOnInsert: { key, version: 1,
  name: key, priceCents, limits: { activeJobs: 5, teamSeats: 3, monthlyCredits: 2 }, published: true, isCurrent: true } }, { upsert: true, returnDocument: "after" });

/** A company whose first invoice has been paid. */
const customer = async (invoiceFields = {}) => {
  const owner = await person('recruiter');
  const employer = await company(owner);
  const pro = await plan('pro', 4900);
  const n = ++number;
  stripe.sessions = [];
  stripe.subscription = { id: `sub_${n}`, status: 'active', customer: `cus_${n}`, cancel_at_period_end: false,
    metadata: { type: 'recruiter_subscription', company_id: String(employer._id), plan_id: String(pro._id) },
    items: { data: [{ id: 'si_1', quantity: 1, current_period_end: Math.floor(inDays(30) / 1000),
      price: { id: `price_${n}`, unit_amount: 4900, currency: 'usd', recurring: { interval: 'month' } } }] } };
  const invoice = { id: `in_${n}`, status: 'paid', amount_paid: 4900, currency: 'usd', customer: `cus_${n}`, subscription: `sub_${n}`,
    payment_intent: `pi_${n}`, created: Math.floor(Date.now() / 1000), lines: { data: [{ amount: 4900, price: `price_${n}` }] }, ...invoiceFields };
  await event('invoice.paid', invoice);
  return { owner, employer, invoice, account: () => model('Billing/billing.account').findOne({ companyId: employer._id }),
    credits: () => model('Billing/billing.credit').findOne({ companyId: employer._id }) };
};

test('a paid plan survives the gap at renewal, but not cancellation, failure or refund', async () => {
  const { employer, account } = await customer();
  assert.equal((await entitlement(employer)).paid, true);
  const set = async (fields) => { await model('Billing/billing.account').updateOne({ _id: (await account())._id }, { $set: fields }); return (await entitlement(employer)).paid; };
  const justEnded = new Date(Date.now() - 3600_000);
  assert.equal(await set({ paidThrough: justEnded }), true);
  assert.equal(await set({ paidThrough: inDays(-2) }), false);
  assert.equal(await set({ paidThrough: justEnded, cancelAtPeriodEnd: true }), false);
  assert.equal(await set({ cancelAtPeriodEnd: false, stripeStatus: 'past_due' }), false);
  assert.equal(await set({ stripeStatus: 'active', paymentReversed: true }), false);
});

test('an invoice covered by account credit counts as paid; an unexplained zero does not', async () => {
  const credit = await customer({ amount_paid: 0, payment_intent: null, starting_balance: -4900, ending_balance: 0 });
  assert.equal((await entitlement(credit.employer)).paid, true); assert.equal((await credit.credits()).remaining, 2);
  const zero = await customer({ amount_paid: 0, payment_intent: null });
  assert.equal((await entitlement(zero.employer)).paid, false);
});

test('a won dispute gives the plan and credits back; a refund is final', async () => {
  const { employer, invoice, credits, account } = await customer();
  await model('Billing/billing.credit').updateOne({ companyId: employer._id }, { $set: { remaining: 1 } });
  const dispute = (status) => ({ payment_intent: invoice.payment_intent, status });
  await event('charge.dispute.created', dispute('warning_needs_response'));
  assert.equal((await entitlement(employer)).paid, true, 'a bank enquiry changes nothing');
  await event('charge.dispute.created', dispute('needs_response'));
  assert.equal((await entitlement(employer)).paid, false); assert.equal((await credits()).remaining, 0);
  await event('customer.subscription.updated', stripe.subscription);
  assert.equal((await entitlement(employer)).paid, false, 'no grace while disputed');
  await event('charge.dispute.closed', dispute('won'));
  assert.equal((await entitlement(employer)).paid, true); assert.equal((await credits()).remaining, 1);
  assert.ok((await credits()).expiresAt > inDays(20)); assert.equal((await account()).paymentReversed, undefined);
  await event('charge.refunded', { refunded: true, amount: 4900, amount_refunded: 4900, payment_intent: invoice.payment_intent });
  await event('charge.dispute.closed', dispute('won'));
  assert.equal((await entitlement(employer)).paid, false);
});

test('owners can move to a cheaper plan or Free at renewal, and change their mind', async () => {
  const { owner, account } = await customer();
  await plan('starter', 1900); await plan('max', 9900);
  const change = (planKey) => call('POST', '/billing/actions', owner, { action: 'downgrade', planKey });
  assert.equal((await change('max')).status, 400);
  stripe.updates = [];
  assert.equal((await change('starter')).status, 200);
  assert.equal(stripe.updates[0].proration_behavior, 'none');
  assert.equal((await account()).scheduledPlan.key, 'starter'); assert.equal((await account()).snapshot.key, 'pro');
  assert.equal((await change('free')).status, 200); assert.equal(stripe.updates[1].cancel_at_period_end, true);
  assert.equal((await change('pro')).status, 200);
  assert.equal((await account()).scheduledPlan, undefined); assert.equal((await account()).cancelAtPeriodEnd, false);
  assert.equal((await call('POST', '/billing/actions', await person('recruiter'), { action: 'downgrade', planKey: 'free' })).status, 403);
});

test('a promotion paid after the job closed is refunded once', async () => {
  const { owner, employer } = await customer();
  const Promotion = model('Billing/billing.promotion');
  const buy = async (listing) => {
    const n = ++number;
    const order = await Promotion.create({ companyId: employer._id, jobId: listing._id, requestId: `r${n}`, source: 'stripe',
      durationDays: 7, priceCents: 1500, stripeCheckoutSessionId: `cs_${n}` });
    return { id: `cs_${n}`, mode: 'payment', payment_status: 'paid', currency: 'usd', amount_total: 1500, payment_intent: `pi_promo_${n}`,
      order, metadata: { type: 'job_promotion', promotion_id: String(order._id), company_id: String(employer._id), job_id: String(listing._id) } };
  };
  const status = async (session) => (await Promotion.findById(session.order._id)).status;
  const open = await buy(await job(owner, employer));
  await event('checkout.session.completed', open);
  assert.equal(await status(open), 'active'); assert.equal(stripe.refunds.length, 0);
  const closed = await buy(await job(owner, employer, { status: 'closed', isActive: false }));
  await event('checkout.session.completed', closed); await event('checkout.session.completed', closed);
  assert.equal(await status(closed), 'refunded');
  assert.deepEqual(stripe.refunds.map((row) => row.payment_intent), [closed.payment_intent]);
  const abandoned = await buy(await job(owner, employer));
  await event('checkout.session.expired', abandoned);
  assert.equal(await status(abandoned), 'failed');
});
