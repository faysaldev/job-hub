const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const src = (name) => fs.readFileSync(path.join(__dirname, "..", "src", name), "utf8");

test("the in-page question answers once, and a new question cancels the old one", async () => {
  const { confirmAction, pendingConfirm, onConfirmChange } = await import("../src/lib/confirm.ts");
  let changes = 0;
  const stop = onConfirmChange(() => { changes++; });
  const first = confirmAction({ title: "First?", confirmLabel: "Yes" });
  const second = confirmAction({ title: "Second?", confirmLabel: "Yes" });
  assert.equal(await first, false);
  assert.equal(pendingConfirm().title, "Second?");
  pendingConfirm().answer(true);
  assert.equal(await second, true);
  assert.equal(pendingConfirm(), null);
  assert.ok(changes >= 3);
  stop();
});
test("every role has its own home page", async () => {
  const { homeFor, roleLabel } = await import("../src/lib/roles.ts");
  assert.deepEqual(["recruiter", "seeker", "admin", undefined].map(homeFor), ["/recruiter", "/job-seeker", "/admin", "/"]);
  assert.deepEqual(["recruiter", "seeker", "admin", undefined].map(roleLabel), ["Recruiter", "Candidate", "Administrator", "Member"]);
});
test("country names do not depend on the server's or browser's own list", async () => {
  const { countryName } = await import("../src/lib/countries.ts");
  assert.deepEqual(["HK", "MO", "PS", "BD"].map(countryName), ["Hong Kong", "Macao", "Palestine", "Bangladesh"]);
});
test("an error on a custom job field clears once the field is fixed, so publishing is not blocked", async () => {
  const { createFormControl } = require("react-hook-form");
  const form = createFormControl({ defaultValues: { skills: [] } });
  form.register("skills", { validate: (items) => !!items?.length || "Add a skill" });
  assert.equal(await form.trigger("skills"), false);
  form.setValue("skills", ["React"], { shouldValidate: true });
  let sent = 0;
  await form.handleSubmit(() => { sent++; })();
  assert.equal(sent, 1);
  const page = src("Page/Recruiter/CreateJobPage.tsx");
  for (const field of ["category", "subcategory", "requirements", "skills", "screeningQuestions"]) assert.ok(page.includes(`register("${field}", {`), field);
  assert.match(page, /handleSubmit\(onSubmit, onInvalid\)/);
});
test("Next and Publish are separate buttons, so one click cannot do both", () => {
  const page = src("Page/Recruiter/CreateJobPage.tsx");
  assert.match(page, /key="next"\s+type="button"/);
  assert.match(page, /key="publish"\s+type="submit"/);
});
test("the apply form never treats an empty resume record as a file", () => {
  assert.doesNotMatch(src("components/jobs/ApplyJobModal.tsx"), /resumeLink \|\| profile\?\.resume\b/);
});
