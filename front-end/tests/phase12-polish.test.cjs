const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const sources = (folder) => fs.readdirSync(path.join(root, folder), { recursive: true }).filter((name) => /\.tsx?$/.test(name)).map((name) => path.join(folder, name));
const all = [...sources("src"), ...sources("app")];

test("no page uses the browser's own pop-ups, which some browsers block", () => {
  // confirm() with nothing in it is a local function, not the browser's.
  const found = all.filter((name) => /window\.(confirm|prompt|alert)\(|(?<![\w.])(confirm|prompt|alert)\((?!\))/.test(read(name)));
  assert.deepEqual(found, []);
});
test("a question for a short text gives the text, or nothing when cancelled or empty", async () => {
  const { askForText, confirmAction, pendingConfirm } = await import("../src/lib/confirm.ts");
  const ask = () => askForText({ title: "Save as template", confirmLabel: "Save", input: { label: "Name" } });
  const named = ask(); pendingConfirm().answer(true, "  Backend role "); assert.equal(await named, "Backend role");
  const empty = ask(); pendingConfirm().answer(true, "  "); assert.equal(await empty, null);
  const cancelled = ask(); pendingConfirm().answer(false, "typed"); assert.equal(await cancelled, null);
  const first = confirmAction({ title: "One", confirmLabel: "Yes" }), second = confirmAction({ title: "Two", confirmLabel: "Yes" });
  assert.equal(await first, false, "a new question cancels the one before");
  pendingConfirm().answer(true); assert.equal(await second, true);
});
test("web addresses are completed, and an address that is already right stays the same", async () => {
  const { webAddress } = await import("../src/lib/profileRules.ts");
  assert.equal(webAddress("example.com/jobs"), "https://example.com/jobs");
  assert.equal(webAddress("https://example.com"), "https://example.com", "a changed address would reset the company's verification");
  assert.equal(webAddress("  "), "");
  for (const wrong of ["hello", "javascript:alert(1)", "javascript://example.com/%0Aalert(1)", "ftp://example.com", "mailto:me@example.com"]) assert.equal(webAddress(wrong), null, wrong);
});
test("the password hints match what the API asks for", async () => {
  const { PASSWORD_RULES, HEADLINE_MAX, ABOUT_MAX, COMPANY_ABOUT_MAX } = await import("../src/lib/profileRules.ts");
  const accepted = (password) => PASSWORD_RULES.every((rule) => rule.met(password));
  assert.deepEqual(["abcdefg1", "abcdefgh", "12345678", "abc1"].map(accepted), [true, false, false, false]);
  const api = (name) => fs.readFileSync(path.join(root, "../backends/src/domains", name), "utf8");
  assert.ok(api("Seeker/seeker.validation.ts").includes(`max(${HEADLINE_MAX},`) && api("Seeker/seeker.validation.ts").includes(`max(${ABOUT_MAX},`));
  assert.ok(api("Company/company.validation.ts").includes(`max(${COMPANY_ABOUT_MAX},`));
});
test("errors from the API land on the matching profile field", async () => {
  const { profileField } = await import("../src/lib/profileRules.ts");
  assert.deepEqual(["designation", "aboutMe", "resume.resumeLink", "recentProjects.0.live_url"].map(profileField), ["headline", "bio", "resume", "recentProjects.0.live_url"]);
});
test("old pages show their messages in the toaster that is on the page", () => {
  assert.match(read("src/hooks/use-toast.ts"), /from "sonner"/);
  assert.match(read("app/layout.tsx"), /import \{ Toaster \} from "sonner"/);
});
test("visitors see no developer wording", () => {
  const pages = all.map((name) => [name, read(name)]);
  for (const text of ["create-job mutation", "backend scheduler", "Finds Jobs", "Authentications", "LinkedIn Apply", "to R2…", "instrumented event pipeline", "current codebase"])
    assert.deepEqual(pages.filter(([, source]) => source.includes(text)).map(([name]) => name), [], text);
});
test("Analytics has the recruiter menu", () => assert.match(read("src/components/analytics/RecruiterAnalyticsWorkspace.tsx"), /return <RecruiterLayout>/));
