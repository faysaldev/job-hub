const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const walk = (dir) => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((entry) =>
  entry.isDirectory() ? walk(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`]);
const pages = [...walk("app"), ...walk("src")].filter((file) => file.endsWith(".tsx"));
const theme = read("app/theme.css");
const token = (name) => theme.match(new RegExp(`--jh-${name}: (#[0-9a-f]{6});`))?.[1];

test("pages take every colour and text size from the theme", () => {
  const fixed = pages.filter((file) => /#[0-9a-f]{6}\b|text-\[\d+(\.\d+)?px\]|\b(sky|blue|slate|neutral|indigo|violet)-\d{2,3}\b/i.test(read(file)));
  assert.deepEqual(fixed, []);
});

test("the copies of the theme colours for the crash page and sharing picture match the theme", () => {
  const brand = read("src/lib/brand.ts");
  for (const [key, name] of [["ink", "ink"], ["inkSoft", "ink-soft"], ["canvas", "canvas"]])
    assert.ok(brand.includes(`${key}: "${token(name)}"`), `${key} differs from --jh-${name}`);
});

test("text and buttons are easy to read on their backgrounds", () => {
  const light = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  for (const [front, back] of [["ink", "canvas"], ["ink-soft", "canvas"], ["ink-soft", "panel"], ["brand", "panel"], ["brand", "canvas"], ["danger", "panel"]])
    assert.ok(contrast(token(front), token(back)) >= 4.5, `${front} on ${back}`);
});

test("every link in the menus opens a page that exists", () => {
  const routes = new Set(walk("app").filter((file) => file.endsWith("/page.tsx"))
    .map((file) => file.slice(3, -9).replace(/\/\([^)]+\)/g, "") || "/"));
  // The admin lists share one page file, which knows their names.
  for (const [, name] of read("src/lib/adminRecords.ts").matchAll(/^  "?([a-z-]+)"?: \{ title:/gm)) routes.add(`/admin/${name}`);
  const links = [...(read("src/lib/navigation.ts") + read("src/lib/siteLinks.ts")).matchAll(/href: "([^"]+)"/g)].map((match) => match[1]);
  assert.ok(links.length > 30);
  assert.deepEqual(links.filter((href) => !routes.has(href)), []);
});
