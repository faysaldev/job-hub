#!/usr/bin/env node
/** Hide jobs whose owner was suspended or deleted before Job.ownerUnavailable existed.
 * Preview by default; --apply requires PHASE6_OWNER_FIX_APPROVED=YES. Safe to re-run.
 * Also lists deleted owners who may still be billed. It never calls Stripe. */
require('dotenv').config();
const mongoose = require('mongoose');
const load = name => require(`../dist/domains/${name}.js`).default;
const User = load('User/user.model');
const Job = load('Jobs/job.model');
const Company = load('Company/company.model');
const Account = load('Billing/billing.account.model');
const apply = process.argv.includes('--apply');
(async () => {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL required');
  if (apply && process.env.PHASE6_OWNER_FIX_APPROVED !== 'YES')
    throw new Error('Set PHASE6_OWNER_FIX_APPROVED=YES before --apply');
  await mongoose.connect(process.env.DATABASE_URL);
  const owners = await Job.distinct('author');
  const unavailable = await User.find({ _id: { $in: owners },
    $or: [{ isDeleted: true }, { suspendedAt: { $exists: true } }] }).distinct('_id');
  const filter = { author: { $in: unavailable }, ownerUnavailable: { $ne: true } };
  const jobsToHide = await Job.countDocuments(filter);
  if (apply) await Job.updateMany(filter, { $set: { ownerUnavailable: true } });
  const deleted = await User.find({ isDeleted: true, role: 'recruiter' }).distinct('_id');
  const companies = await Company.find({ userId: { $in: deleted } }).distinct('_id');
  const billed = await Account.find({ companyId: { $in: companies }, stripeSubscriptionId: { $exists: true },
    stripeStatus: { $nin: ['canceled', 'incomplete_expired'] } }).select('stripeSubscriptionId stripeStatus').lean();
  console.log(JSON.stringify({ mode: apply ? 'apply' : 'preview', unavailableOwners: unavailable.length, jobsToHide,
    cancelTheseInStripe: billed.map(row => ({ subscription: row.stripeSubscriptionId, status: row.stripeStatus })) }, null, 2));
})().catch(error => { console.error('Owner availability check failed:', error.message); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
