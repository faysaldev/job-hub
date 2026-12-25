/** Sign-in pages, dashboards and the workspaces of seekers and recruiters. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const sources = fs.readdirSync(path.join(root, "src"), { recursive: true }).filter((file) => file.endsWith(".tsx")).map((file) => `src/${file}`);

test("sign-in and sign-up are separate pages and old addresses still work", () => {
  for (const page of ["sign-in", "sign-up", "reset-password", "verify-email"]) assert.ok(fs.existsSync(path.join(root, `app/(auth)/${page}/page.tsx`)), page);
  assert.ok(!fs.existsSync(path.join(root, "app/(auth)/auth")));
  const config = read("next.config.ts");
  assert.match(config, /source: "\/auth", destination: "\/sign-in"/);
  assert.match(config, /source: "\/recruiter\/interviews", destination: "\/recruiter\/interview-schedule"/);
  for (const file of sources) assert.doesNotMatch(read(file), /["'`]\/auth["'`?]/, file);
});
test("signing in only returns to a page of this site, and of the right account", async () => {
  const { safeNext, afterSignIn, signInPath, signUpPath } = await import("../src/lib/signIn.ts");
  for (const bad of ["//evil.com", "/\\evil.com", "/a\\b", "https://evil.com", "javascript:alert(1)", "evil", "", null, undefined, "/job\n", "/sign-in", "/sign-up?role=seeker", "/auth", "/verify-email"]) assert.equal(safeNext(bad), null, String(bad));
  assert.equal(safeNext("/job/1?a=b#c"), "/job/1?a=b#c");
  assert.equal(safeNext("/sign-in-help"), "/sign-in-help");
  assert.equal(afterSignIn("/recruiter", "/job-seeker/profile"), "/recruiter");
  assert.equal(afterSignIn("/recruiter", "/recruiter/jobs?page=2"), "/recruiter/jobs?page=2");
  assert.equal(afterSignIn("/job-seeker", "/job/1"), "/job/1");
  assert.equal(afterSignIn("/job-seeker", "//evil.com"), "/job-seeker");
  assert.equal(signInPath("/job/1?x=1"), "/sign-in?next=%2Fjob%2F1%3Fx%3D1");
  assert.equal(signUpPath("recruiter", "//evil.com"), "/sign-up?role=recruiter");
});
test("charts show quiet days, and stages have one name everywhere", async () => {
  const { fillDays, stageOf, counted } = await import("../src/lib/stages.ts");
  assert.deepEqual(fillDays([{ day: "2026-03-01", count: 4 }], "2026-03-02T10:00:00Z", 3), [{ day: "2026-02-28", count: 0 }, { day: "2026-03-01", count: 4 }, { day: "2026-03-02", count: 0 }]);
  assert.equal(stageOf("rejected").label, "Not selected");
  assert.equal(stageOf("something_new").label, "something new");
  assert.equal(stageOf().label, "Applied");
  assert.deepEqual([counted(1, "job"), counted(0, "job"), counted(2, "person", "people")], ["1 job", "0 jobs", "2 people"]);
});
test("an interview is over when its last minute has passed", async () => {
  const { hasEnded } = await import("../src/lib/interviewTimes.ts");
  const now = Date.parse("2026-03-02T12:00:00Z"), date = "2026-03-02T00:00:00Z";
  assert.equal(hasEnded({ date, endAt: "2026-03-02T11:59:00Z" }, now), true);
  assert.equal(hasEnded({ date, endAt: "2026-03-02T12:30:00Z" }, now), false);
  assert.equal(hasEnded({ date, startAt: "2026-03-02T11:30:00Z" }, now), false);
  assert.equal(hasEnded({ date }, now), false);
  assert.equal(hasEnded({ date: "2026-02-28T00:00:00Z" }, now), true);
});
test("both roles use one message screen", () => {
  for (const role of ["JobSeeker", "Recruiter"]) assert.match(read(`src/Page/${role}/MessagesPage.tsx`), /components\/messages\/MessagesPage/);
});
test("forms use the shared fields", () => {
  // Search bars draw one frame around several fields, so their own fields stay plain.
  const plain = /\/ui\/|Admin|\/admin\/|HeroSearch|SearchSection|CandidatesListingPage|ContactPage/;
  for (const file of sources.filter((name) => !plain.test(name))) assert.doesNotMatch(read(file), /<(select|textarea)\b|<input(?![^>]*type="(checkbox|radio|file)")/, file);
});
test("no library is installed that no page uses", () => {
  const names = Object.keys(JSON.parse(read("package.json")).dependencies);
  for (const name of ["gsap", "@gsap/react"]) assert.ok(!names.includes(name), name);
});
