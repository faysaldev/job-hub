const test = require('node:test');
const assert = require('node:assert/strict');
const lib = import('../src/lib/companyInsights.ts');
test('waiting times are rounded, never falsely exact', async () => {
  const { waitingTime } = await lib;
  assert.deepEqual([1, 5, 24, 30, 72, 336, 700].map(waitingTime), ['about an hour', 'about 5 hours', 'about 1 day', 'about 1 day', 'about 3 days', 'about 2 weeks', 'about 4 weeks']);
});
test('empty startup fields are left out, not sent as zero', async () => {
  const { startupFromForm, equityRange } = await lib;
  assert.deepEqual(startupFromForm({ stage: 'seed', totalRaised: '', teamSize: '4', equityMin: '0', investors: ' A , ,B', equityNote: ' ' }), { stage: 'seed', teamSize: 4, investors: ['A', 'B'], equityMin: 0 });
  assert.deepEqual([equityRange({}), equityRange({ equityMax: 1 }), equityRange({ equityMin: 0, equityMax: 0.5 })], [null, 'Up to 1%', '0% – 0.5%']);
});
