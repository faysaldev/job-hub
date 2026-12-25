#!/usr/bin/env node
/** For a demo database on this computer only: gives companies that have a paid plan but never paid
 *  through Stripe one matching invoice, so the billing pages have something to show.
 *  Its Stripe number starts with "in_demo_"; no such invoice exists in Stripe. Safe to run again.
 *  node scripts/seed-demo-billing.cjs [--apply] */
const LOCAL = new Set(['localhost', '127.0.0.1', '[::1]']);
const isLocalDatabase = (address) => { try { return LOCAL.has(new URL(address).hostname); } catch { return false; } };

const seedDemoBilling = async (write) => {
  const Account = require('../dist/domains/Billing/billing.account.model.js').default;
  const Invoice = require('../dist/domains/Billing/billing.invoice.model.js').default;
  const accounts = await Account.find({ stripeStatus: 'active', 'snapshot.priceCents': { $gt: 0 }, stripeSubscriptionId: { $exists: false } }).lean();
  const added = [];
  for (const account of accounts) {
    if (await Invoice.exists({ companyId: account.companyId })) continue;
    const { key, version, priceCents, currency } = account.snapshot;
    if (write) await Invoice.create({ companyId: account.companyId, stripeInvoiceId: `in_demo_${account.companyId}`, stripeSubscriptionId: `sub_demo_${account.companyId}`,
      amountPaidCents: priceCents, currency, paidAt: account.createdAt, periodEnd: new Date(account.createdAt.getTime() + 30 * 86_400_000), planKey: key, planVersion: version });
    added.push(String(account.companyId));
  }
  return added;
};
module.exports = { seedDemoBilling, isLocalDatabase };

if (require.main === module) (async () => {
  require('dotenv').config({ quiet: true });
  const mongoose = require('mongoose');
  if (process.env.NODE_ENV === 'production' || !isLocalDatabase(process.env.DATABASE_URL)) throw new Error('This adds invented invoices, so it only runs on a database on this computer');
  const write = process.argv.includes('--apply');
  await mongoose.connect(process.env.DATABASE_URL);
  try { console.log(`${write ? 'Added' : 'Would add'} ${(await seedDemoBilling(write)).length} demo invoices`); }
  finally { await mongoose.disconnect(); }
})().catch((error) => { console.error(error.message); process.exitCode = 1; });
