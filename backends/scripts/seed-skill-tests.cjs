#!/usr/bin/env node
/** Adds the starter badge tests. Safe to run again: a site test with the same title is never changed.
 *  node scripts/seed-skill-tests.cjs           shows what would be added
 *  node scripts/seed-skill-tests.cjs --apply   adds them */
const starter = require('./starter-skill-tests.cjs');

const seedSkillTests = async (write) => {
  const SkillTest = require('../dist/domains/SkillTests/skill-test.model.js').default;
  const User = require('../dist/domains/User/user.model.js').default;
  const admin = await User.findOne({ role: 'admin', isDeleted: { $ne: true } }).sort({ createdAt: 1 }).select('_id').lean();
  if (!admin) throw new Error('Create an administrator first: pnpm admin:create');
  const added = [];
  for (const test of starter) {
    if (await SkillTest.exists({ scope: 'site', title: test.title })) continue;
    if (write) await SkillTest.create({ ...test, scope: 'site', status: 'published', createdBy: admin._id });
    added.push(test.title);
  }
  return added;
};
module.exports = { seedSkillTests };

if (require.main === module) (async () => {
  require('dotenv').config({ quiet: true });
  const mongoose = require('mongoose');
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
  const write = process.argv.includes('--apply');
  await mongoose.connect(process.env.DATABASE_URL);
  try {
    const added = await seedSkillTests(write);
    console.log(added.length ? `${write ? 'Added' : 'Would add'}: ${added.join(', ')}` : 'Every starter test is already there');
  } finally { await mongoose.disconnect(); }
})().catch((error) => { console.error(error.message); process.exitCode = 1; });
