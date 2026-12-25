const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const src = (name) => fs.readFileSync(path.join(root, "src", name), "utf8");
const search = () => import("../src/lib/jobSearch.ts");
const read = async (query) => (await search()).readSearch(new URLSearchParams(query));

test("a fresh search has no filters chosen", async () => {
  const { searchPath, searchRequest, activeFilters } = await search();
  const empty = await read("");
  assert.equal(searchPath(empty), "/job");
  assert.deepEqual(activeFilters(empty), []);
  assert.deepEqual(Object.entries(searchRequest(empty)).filter(([, value]) => value !== undefined), [["page", 1], ["limit", 10]]);
});
test("the address holds the whole search and reads back the same", async () => {
  const { searchPath } = await search();
  const query = "s=react&location=Bangladesh&category=it&subcategory=web&type=full-time%2Ccontract&level=senior&work=hybrid&min=50000&max=90000&posted=week&size=11-50&sort=salary_high&page=3";
  assert.equal(searchPath(await read(query)), `/job?${query}`);
});
test("any new choice starts at page 1, and changing page keeps the choices", async () => {
  const { changeSearch } = await search();
  const third = await read("type=contract&page=3");
  assert.equal(changeSearch(third, { posted: "week" }).page, 1);
  assert.equal(changeSearch(third, { sort: "salary_low" }).page, 1);
  assert.deepEqual([changeSearch(third, { page: 2 }).page, changeSearch(third, { page: 2 }).types], [2, ["contract"]]);
});
test("two quick clicks in one list both count", async () => {
  const { changeSearch, toggled } = await search();
  const click = (id) => (now) => ({ types: toggled(now.types, id) });
  assert.deepEqual(changeSearch(changeSearch(await read("page=2"), click("contract")), click("full-time")).types, ["contract", "full-time"]);
  assert.equal((src("components/jobs/JobFilters.tsx").match(/onChange\(\(now\) =>/g) || []).length, 3);
});
test("old and damaged links still work", async () => {
  assert.equal((await read("q=designer")).q, "designer", "saved alerts use q");
  const remote = await read("location=Remote");
  assert.deepEqual([remote.location, remote.work], ["", "remote"]);
  const odd = await read("type=nonsense,contract&level=boss&posted=ever&sort=best&page=-2&min=90000&max=50000&subcategory=web");
  assert.deepEqual([odd.types, odd.levels, odd.posted, odd.sort, odd.page, odd.min, odd.max, odd.subcategory], [["contract"], [], "", "newest", 1, 50000, 90000, ""]);
});
test("pay can be typed in the usual ways", async () => {
  const { readPay, payLabel, PAY_BANDS } = await search();
  assert.deepEqual(["50000", "50,000", "$50k", "7.5k", "", "abc", "-5", "0", "1e9"].map(readPay), [50000, 50000, 50000, 7500, undefined, undefined, undefined, undefined, undefined]);
  assert.deepEqual([payLabel(150000), payLabel(undefined, 30000), payLabel(30000, 50000), payLabel()], ["$150,000 or more", "Up to $30,000", "$30,000 – $50,000", "Any pay"]);
  const top = PAY_BANDS.at(-1);
  assert.deepEqual([top.min, top.max], [150000, undefined]);
});
test("each active filter can be removed on its own", async () => {
  const { activeFilters, changeSearch, searchPath } = await search();
  const chosen = await read("category=it&subcategory=web&type=contract,full-time&min=50000");
  const labels = activeFilters(chosen, "IT", "Web").map(({ label }) => label);
  assert.deepEqual(labels, ["IT", "Web", "Full-time", "Contract", "$50,000 or more"]);
  let left = chosen;
  for (const { key } of activeFilters(chosen)) left = changeSearch(left, activeFilters(left).find((row) => row.key === key)?.remove || {});
  assert.equal(searchPath(left), "/job");
});
test("the count line matches the page being shown", async () => {
  const { showingText } = await search();
  assert.deepEqual([showingText(1, 10, 12), showingText(2, 2, 12), showingText(1, 1, 1), showingText(1, 4, 4), showingText(1, 0, 0)],
    ["Showing 1–10 of 12 jobs", "Showing 11–12 of 12 jobs", "Showing 1 job", "Showing all 4 jobs", "No jobs found"]);
});

const store = new Map();
beforeEach(() => { store.clear(); globalThis.localStorage = { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), removeItem: (key) => store.delete(key) }; });
afterEach(() => { delete globalThis.localStorage; });
test("a half-filled job form is kept per person and job, and gives way to newer saved work", async () => {
  const { draftKey, keepDraft, readDraft, dropDraft, hasContent } = await import("../src/lib/jobDraft.ts");
  const mine = draftKey("u1");
  assert.equal(keepDraft(mine, { title: "Designer" }, 2), true);
  assert.deepEqual([readDraft(mine).values, readDraft(mine).step], [{ title: "Designer" }, 2]);
  assert.equal(readDraft(draftKey("u2")), null);
  assert.equal(readDraft(draftKey("u1", "job1")), null);
  assert.ok(readDraft(mine, new Date(Date.now() - 60_000).toISOString()));
  assert.equal(readDraft(mine, new Date(Date.now() + 60_000).toISOString()), null);
  keepDraft(mine, { title: "x" }, 1); dropDraft(mine);
  assert.equal(readDraft(mine), null);
  store.set(mine, "{broken"); assert.equal(readDraft(mine), null);
  store.set(mine, JSON.stringify({ savedAt: Date.now() - 15 * 86400_000, step: 1, values: {} })); assert.equal(readDraft(mine), null);
  globalThis.localStorage.setItem = () => { throw new Error("full"); };
  assert.equal(keepDraft(mine, {}, 1), false);
  assert.deepEqual([hasContent({ title: " " }), hasContent({ title: "A" }), hasContent({ skills: ["a"] })], [false, true, true]);
});
test("saving or publishing a job clears the kept details", () => {
  const page = src("Page/Recruiter/CreateJobPage.tsx");
  assert.equal(page.match(/createJob\(body\)\.unwrap\(\);\n      forget\(\);/g).length, 2);
});
test("a refused request after signing out is not called an expired session", () => {
  const api = src("redux/baseApi/baseApi.ts");
  assert.ok(api.indexOf("if (sessionChecked && !updatedToken) return result;") < api.indexOf("await requestSessionRefresh()"));
});
test("pages carry no invented figures, people or services", () => {
  const files = ["Page/HomePage.tsx", "Page/Auth/SignInPage.tsx", "Page/Auth/SignUpPage.tsx", "components/auth/AuthShell.tsx", "Page/Jobs/JobsPage.tsx", "components/jobs/JobFilters.tsx", "components/jobs/SearchSection.tsx",
    ...fs.readdirSync(path.join(root, "src/components/home")).map((name) => `components/home/${name}`), ...fs.readdirSync(path.join(root, "src/components/public")).map((name) => `components/public/${name}`)];
  for (const file of files) assert.doesNotMatch(src(file), /\d,000\+|\d+%"|escrow|vetted|24\/7|thousands of|TestimonialsSection|images\.unsplash|\/hr"|\? \d{2,3} : /i, file);
});
