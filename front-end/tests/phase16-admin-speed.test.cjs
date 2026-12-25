/** Admin workspace, the look an administrator can change, and what keeps pages light. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("the look falls back to normal for anything unknown, and unreadable colours are refused", async () => {
  const { readAppearance, DEFAULT_APPEARANCE: normal, colourProblem, BRAND_COLOURS, BUTTON_COLOURS } = await import("../src/lib/appearance.ts");
  for (const bad of [null, undefined, "x", 3, [], {}, { brand: "red;}body{display:none", corners: "toString", motion: "constructor", shadows: 9, pillButtons: "yes" }, { brand: "#ffff00", button: "#ffffff" }]) assert.deepEqual(readAppearance(bad), normal, JSON.stringify(bad));
  assert.deepEqual(readAppearance({ ...normal, brand: "#1D4ED8", corners: "square", pillButtons: false, motion: "off" }), { ...normal, brand: "#1d4ed8", corners: "square", pillButtons: false, motion: "off" });
  assert.match(colourProblem("#ffff00"), /too light/); assert.match(colourProblem("blue"), /such as/);
  for (const [name, colour] of [...BRAND_COLOURS, ...BUTTON_COLOURS]) assert.equal(colourProblem(colour), "", name);
});
test("the normal look is the one in the theme, on the page and in the API", async () => {
  const { DEFAULT_APPEARANCE: normal, appearanceVars, BACKGROUNDS } = await import("../src/lib/appearance.ts");
  const theme = read("app/theme.css"), value = (name) => theme.match(new RegExp(`${name}: ([^;]+);`))[1];
  const vars = appearanceVars(normal);
  for (const name of ["--jh-brand", "--jh-canvas", "--jh-corner", "--jh-button-radius", "--jh-shadow"]) assert.equal(vars[name], value(name), name);
  assert.equal(vars["--jh-button"], value("--jh-ink"));
  const api = fs.readFileSync(path.join(root, "../backends/src/domains/Appearance/appearance.validation.ts"), "utf8");
  assert.ok(api.includes(`brand: "${normal.brand}", button: "${normal.button}", background: "${normal.background}", corners: "${normal.corners}", pillButtons: true, shadows: "${normal.shadows}", motion: "${normal.motion}"`));
  for (const name of Object.keys(BACKGROUNDS)) assert.ok(api.includes(`"${name}"`), name);
});
test("administrators are only offered decisions that change something", async () => {
  const { decisionsFor, actionFor, ADMIN_SECTIONS, stateOf, groupOf, decisionName, decisionAbout, isAdminSection } = await import("../src/lib/adminRecords.ts");
  const offered = (kind, row) => decisionsFor(kind, { _id: "1", ...row }).map(({ value }) => value);
  assert.deepEqual(offered("users", { role: "seeker" }), ["suspend"]);
  assert.deepEqual(offered("users", { role: "seeker", suspendedAt: "2026-01-01" }), ["restore"]);
  assert.deepEqual(offered("users", { role: "admin" }), []);
  assert.deepEqual(offered("jobs", { status: "published" }), ["blocked"]);
  assert.deepEqual(offered("jobs", { state: "reported" }), ["blocked", "left"], "only a reported job can be left online");
  assert.deepEqual(offered("jobs", { status: "published", moderation: { status: "blocked" } }), ["restored"]);
  assert.deepEqual(offered("companies", { verification: { status: "pending" } }), ["verified", "rejected"]);
  assert.deepEqual(offered("companies", { verification: { status: "verified" } }), []);
  assert.deepEqual(offered("reports", { status: "resolved" }), []);
  assert.deepEqual(offered("reviews", { status: "published" }), ["rejected", "closed"]);
  assert.deepEqual(offered("reviews", { status: "rejected", moderation: { closed: true } }), ["published"]);
  assert.deepEqual(offered("reviews", { status: "pending", reply: { text: "x" } }), ["published", "rejected", "closed", "remove-reply"]);
  assert.deepEqual(offered("support", {}), ["in_progress", "resolved"]);
  assert.deepEqual(offered("audit", {}), []);
  assert.deepEqual(actionFor("jobs", "1", "blocked", "Spam job"), { action: "moderate-job", jobId: "1", decision: "blocked", reason: "Spam job" });
  assert.equal(actionFor("audit", "1", "", ""), null);
  for (const kind of Object.keys(ADMIN_SECTIONS)) assert.doesNotMatch(stateOf(kind, { _id: "1" }).join(), /undefined|null|NaN/, kind);
  assert.equal(groupOf("companies", null), "pending"); assert.equal(groupOf("companies", "constructor"), "pending"); assert.equal(groupOf("jobs", "blocked"), "blocked");
  assert.equal(decisionName({ action: "job.moderation", after: "blocked" }), "Job blocked"); assert.equal(decisionName({ action: "job.moderation", after: "clear" }), "Job put back"); assert.equal(decisionName({ action: "site.appearance", after: "brand #123456" }), "Look changed");
  assert.equal(decisionAbout({ _id: "1", targetKind: "company" }), "Company that was removed");
  assert.equal(isAdminSection("toString"), false);
});
test("every admin list is in the side menu, and every admin page sits in the shared layout", async () => {
  const { ADMIN_SECTIONS } = await import("../src/lib/adminRecords.ts"), menu = read("src/lib/navigation.ts");
  for (const name of [...Object.keys(ADMIN_SECTIONS), "plans", "tests", "events", "appearance"]) assert.ok(menu.includes(`"/admin/${name}"`), name);
  assert.match(read("app/admin/layout.tsx"), /WorkspaceShell role="admin"/);
  for (const file of ["events/AdminEvents", "skill-tests/AdminTests", "billing/AdminPlanManager"]) assert.doesNotMatch(read(`src/components/${file}.tsx`), /common\/Header|useAuth/, file);
});
test("visitors do not download chat, pop-ups or the phone menu before they need them", () => {
  assert.doesNotMatch(read("src/lib/socket.ts"), /import \{[^}]*\bio\b[^}]*\} from "socket/);
  assert.match(read("src/lib/socket.ts"), /await import\("socket\.io-client"\)/);
  assert.doesNotMatch(read("src/components/common/Header.tsx"), /ui\/dialog"/);
  assert.doesNotMatch(read("app/layout.tsx"), /ConfirmHost/);
});
test("public lists are not hidden behind a loading screen, and admin lists can be rebuilt", () => {
  assert.ok(!fs.existsSync(path.join(root, "app/(public)/loading.tsx")) && !fs.existsSync(path.join(root, "app/loading.tsx")));
  // With this setting Next answers "not found" once a finished page is renewed after a new look.
  assert.doesNotMatch(read("app/admin/[section]/page.tsx"), /dynamicParams/);
});
test("jobs and companies are read on the server, and pictures are resized", () => {
  for (const page of ["app/(public)/job/page.tsx", "app/(public)/companies/page.tsx", "app/(public)/job/[details]/page.tsx", "app/(public)/company/[id]/page.tsx"]) assert.match(read(page), /first=\{/, page);
  const plain = fs.readdirSync(path.join(root, "src"), { recursive: true }).filter((file) => file.endsWith(".tsx") && /<img\b/.test(read(`src/${file}`)));
  assert.deepEqual(plain.map((file) => path.basename(file)).sort(), ["JobFormSteps.tsx", "Picture.tsx"]);
});
