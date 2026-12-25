const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const root = path.join(__dirname, ".."), read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const store = new Map();
beforeEach(() => {
  store.clear();
  globalThis.localStorage = { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), removeItem: (key) => store.delete(key) };
  globalThis.window = { dispatchEvent: () => true };
});
const pages = () => fs.readdirSync(path.join(root, "app"), { recursive: true }).filter((file) => /(^|\/)page\.tsx$/.test(file))
  .map((file) => `/${path.dirname(file)}`.replace(/\/\([^)]+\)/g, "").replace(/^\/\.$/, "") || "/");

test("optional storage is used only after it is allowed", async () => {
  const { chooseStorage, storageChoice } = await import("../src/lib/consent.ts");
  const { rememberReferral, referralFor, keepReferrals } = await import("../src/lib/referral.ts");
  assert.equal(storageChoice(), null);
  rememberReferral("job1", "abcdefghij12");
  assert.equal(referralFor("job1"), "abcdefghij12", "works during this visit");
  assert.equal(store.has("jobhub:referrals"), false, "but nothing is kept before the answer");
  chooseStorage("all"); keepReferrals();
  assert.match(store.get("jobhub:referrals"), /abcdefghij12/);
  chooseStorage("necessary");
  assert.equal(store.has("jobhub:referrals"), false, "refusing removes what was kept");
  rememberReferral("job2", "abcdefghij12");
  assert.equal(store.has("jobhub:referrals"), false);
  store.set("jobhub:storage-choice", "something else");
  assert.equal(storageChoice(), null);
});
test("the cookie policy names everything the site stores", () => {
  const files = fs.readdirSync(path.join(root, "src"), { recursive: true }).filter((file) => /\.tsx?$/.test(file) && /(local|session)Storage\.setItem/.test(read(`src/${file}`))).sort();
  assert.deepEqual(files, ["components/skill-tests/TakeTest.tsx", "lib/consent.ts", "lib/jobDraft.ts", "lib/referral.ts"], "add new storage to app/cookie-policy/page.tsx, then here");
});
test("every footer and sitemap address is a real page", async () => {
  const { FOOTER_LINKS, LEGAL_LINKS, SITE_LINKS } = await import("../src/lib/siteLinks.ts"), known = pages();
  const listed = JSON.parse(/const paths = (\[.*?\]);/.exec(read("app/sitemap.ts"))[1]);
  for (const href of [...FOOTER_LINKS.flatMap(({ links }) => links), ...LEGAL_LINKS, ...SITE_LINKS].map((link) => link.href).concat(listed)) assert.ok(known.includes(href), href);
});
test("plans are listed from cheapest to custom, in plain words", async () => {
  const { planPoints, planPrice, sortedPlans } = await import("../src/lib/plans.ts");
  assert.deepEqual(sortedPlans([{ priceCents: null }, { priceCents: 5900 }, { priceCents: 0 }]).map(({ priceCents }) => priceCents), [0, 5900, null]);
  assert.deepEqual([planPrice({ priceCents: 1900 }), planPrice({ priceCents: 1950 }), planPrice({ priceCents: null })], ["$19", "$19.50", "Custom"]);
  const limits = { activeJobs: 1, teamSeats: 100000, monthlyCredits: 5, skillTests: 0 };
  assert.deepEqual(planPoints({ limits, features: ["Help by email"] }), ["1 open job", "Unlimited people in the team", "5 weeks of promotion for a job each month", "Help by email"]);
  assert.deepEqual(planPoints({ limits, features: ["5 sponsored credits"] }), ["1 open job", "Unlimited people in the team", "5 sponsored credits"]);
});
test("questions are complete and asked once", async () => {
  const { FAQ, FIRST_QUESTIONS } = await import("../src/lib/faq.ts"), all = FAQ.flatMap(({ questions }) => questions);
  assert.equal(new Set(all.map(({ question }) => question)).size, all.length);
  for (const { question, answer } of [...all, ...FIRST_QUESTIONS]) { assert.match(question, /\?$/); assert.match(answer, /\.$/); }
});
test("movement stops for people who ask for less, and content does not wait for a script", () => {
  assert.match(read("src/hooks/useScrollFrame.ts"), /prefers-reduced-motion: no-preference/);
  const reveal = read("src/components/motion/Reveal.tsx");
  assert.match(reveal, /wantsLessMotion\(\)/); assert.match(read("src/lib/appearance.ts"), /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(reveal, /opacity-0|data-reveal=/, "hidden only by the script that also shows it");
});
test("candidate pictures are never asked from another website on public pages", () => {
  for (const file of ["Candidates/CandidatesListingPage.tsx", "Candidates/CandidateDetailsPage.tsx"]) assert.doesNotMatch(read(`src/Page/${file}`), /dicebear|https:\/\/api\./);
});
test("the landing page is not hidden behind a site-wide loading screen", () => {
  assert.equal(fs.existsSync(path.join(root, "app/loading.tsx")), false, "it would arrive hidden and need JavaScript to appear");
});
