/** Source-contract tests, not a substitute for browser E2E. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const src = p => fs.readFileSync(path.join(__dirname,'..','src',p),'utf8');
test('create wizard supports native mouse selections, date and inline API validation',()=>{
  const content=src('Page/Recruiter/CreateJobPage.tsx');
  const steps=src('components/hiring/JobFormSteps.tsx');
  assert.match(steps, /<NativeSelect[\s\S]+id="subcategory"/);
  assert.match(steps, /id="applicationDeadline" type="date"/);
  assert.match(content, /localDeadlineToISO/);
  assert.match(content, /apiFieldErrors\(error\)/);
  assert.match(steps, /errors\.applicationDeadline/);
  assert.match(steps, /errorProps\(`list-\$\{name\}`/);
});
test('review displays responsibilities, benefits and separate skill chips',()=>{
  const content=src('components/hiring/JobFormSteps.tsx');
  for (const list of ['requirements','responsibilities','benefits','skills']) assert.match(content,new RegExp(`job\\.${list}`),list);
  assert.match(content,/name === "skills" \? text\.split\(\/\[,\\n\]\+\//);
});
test('job search uses a structured remote filter and server-driven facets',()=>{
  const content=src('Page/Jobs/JobsPage.tsx');
  assert.match(src('lib/jobSearch.ts'),/locationType: \(search\.work/);
  assert.match(content,/searchJobsData\?\.data\?\.facets/);
  assert.doesNotMatch(src('lib/jobCategories.ts'), /count: [1-9]\d{2,}/);
});
test('workspace actions use existing job endpoints and invalidate dependent cache tags',()=>{
  const api=src('redux/features/jobs/jobsApi.ts');
  assert.match(api,/url: "\/job\/mine"/);
  assert.match(api,/url: `\/job\/\$\{jobId\}`/);
  assert.match(api,/invalidatesTags: \["jobs", "billing", "analytics"\]/);
  assert.match(src('components/hiring/JobsWorkspace.tsx'), /Job archived/);
});
