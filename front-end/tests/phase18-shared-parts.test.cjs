const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, ".."), read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("every text size of the theme is known to the class merger", () => {
  const sizes = [...read("app/theme.css").matchAll(/--text-([a-z]+):/g)].map((match) => match[1]);
  const known = JSON.parse(read("lib/utils.ts").match(/text: (\[[^\]]+\])/)[1]);
  assert.ok(sizes.length > 5);
  assert.deepEqual(known.sort(), sizes.sort());
});
test("each workspace has five phone tabs, all of them also in its menu", async () => {
  const text = read("src/lib/navigation.ts");
  for (const role of text.split(/^  (?:seeker|recruiter|admin): \{/m).slice(1)) {
    const [menu, rest] = role.split("tabs: ["), hrefs = [...rest.split("]")[0].matchAll(/href: "([^"]+)"/g)].map((match) => match[1]);
    assert.equal(hrefs.length, 5);
    for (const href of hrefs) assert.ok(menu.includes(`"${href}"`), href);
  }
});
test("the code from the email is one field, so it can be pasted", () => {
  const field = read("src/components/auth/CodeField.tsx");
  assert.equal(field.match(/<Input /g).length, 1);
  assert.match(field, /autoComplete="one-time-code"/);
});
test("a new password signs the person in, and a failed sign-in still leads to the sign-in page", () => {
  const page = read("src/Page/Auth/ForgotPasswordPage.tsx");
  assert.ok(page.indexOf("resetPassword({") < page.indexOf("signIn({"));
  assert.match(page, /catch \{ router\.replace\("\/sign-in"\); \}/);
});
