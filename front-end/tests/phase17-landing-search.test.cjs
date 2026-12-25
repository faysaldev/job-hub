const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

test("a field in use has one ring, and a search bar shows it for its fields", () => {
  const css = read("app/globals.css");
  assert.match(css, /outline-color: transparent !important[^}]*border-color: var\(--jh-brand\)/);
  assert.match(read("src/components/public/SearchFrame.tsx"), /jh-search/);
  assert.match(read("src/components/home/HeroSearch.tsx"), /<SearchSection/);
  for (const file of ["src/components/jobs/SearchSection.tsx", "src/Page/Candidates/CandidatesListingPage.tsx", "src/Page/Companies/CompaniesPage.tsx"]) assert.match(read(file), /<SearchFrame/, file);
});
test("moving parts stop for people who asked for less movement", () => {
  const css = read("app/globals.css"), reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(reduced, /\*, \*::before, \*::after \{ animation-duration: \.01ms !important/);
  assert.match(css, /\[data-motion="calm"\] \.jh-rise, \[data-motion="calm"\] \.jh-mark::before \{ animation: none; \}/);
});
test("days left are counted in whole days", async () => {
  const { daysLeft, closingText } = await import("../src/lib/jobPresentation.ts"), now = Date.parse("2026-12-25T10:00:00Z");
  const at = (date) => closingText(daysLeft(date, now));
  assert.deepEqual(["2026-12-25T20:00:00Z", "2026-12-26T11:00:00Z", "2027-01-04T10:00:00Z", "2026-12-24T10:00:00Z", undefined, "soon"].map(at), ["Closes today", "1 day left", "10 days left", "Closed", "", ""]);
});
test("an alert holds only what the alert service can look for, and says what it leaves out", async () => {
  const { alertFilters, readSearch } = await import("../src/lib/jobSearch.ts"), from = (query) => alertFilters(readSearch(new URLSearchParams(query)));
  assert.deepEqual(from("s=react&type=contract&work=remote"), { filters: { q: "react", category: undefined, location: undefined, type: "contract", locationType: "remote" }, leftOut: false });
  const wide = from("category=design&type=contract,full-time&min=50000");
  assert.equal(wide.filters.type, undefined); assert.equal(wide.leftOut, true);
});
test("applying goes step by step and a refused answer leads back to its step", () => {
  const apply = read("src/components/jobs/ApplyJobModal.tsx");
  assert.match(apply, /questions\.length \? \["questions"\] : \[\]/);
  assert.match(apply, /startsWith\("screening_answers"\)\)\) \{ setStep\("questions"\)/);
  assert.match(apply, /minLength=\{30\}/);
});
