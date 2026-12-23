#!/usr/bin/env node
/** Make an existing, verified account the first administrator of a new installation:
 *   pnpm build && pnpm admin:create person@example.com
 * Register the account in the app first, so its password is never typed here.
 * Refuses when an administrator already exists. */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../dist/domains/User/user.model.js').default;
const { recordAudit } = require('../dist/domains/Operations/operations.services.js');
const { revokeAllSessions } = require('../dist/domains/Auth/auth.token.services.js');
const email = String(process.argv[2] || '').trim().toLowerCase();
(async () => {
  if (!email.includes('@')) throw new Error('Usage: pnpm admin:create person@example.com');
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL required');
  await mongoose.connect(process.env.DATABASE_URL);
  if (await User.exists({ role: 'admin', isDeleted: { $ne: true } })) throw new Error('An administrator already exists');
  const user = await User.findOneAndUpdate({ email, isEmailVerified: true, isDeleted: { $ne: true },
    suspendedAt: { $exists: false } }, { $set: { role: 'admin' } }, { returnDocument: 'before' });
  if (!user) throw new Error('No active account with a verified email matches that address');
  const id = String(user._id);
  await recordAudit({ actorId: id, action: 'user.first-admin', targetKind: 'user', targetId: id, before: user.role, after: 'admin' });
  await revokeAllSessions(id);
  console.log('Done. Sign in again to use the admin area.');
})().catch(error => { console.error('Could not create the administrator:', error.message); process.exitCode = 1; })
  .finally(async () => { await mongoose.disconnect(); process.exit(); });
