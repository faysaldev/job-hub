const test = require("node:test");
const assert = require("node:assert/strict");
const store = new Map();
globalThis.localStorage = { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)) };
const DAY = 86_400_000;

test("a referral is remembered per job for 30 days, and only when it looks real", async () => {
  const { rememberReferral, referralFor, forgetReferral } = await import("../src/lib/referral.ts");
  rememberReferral("job1", "abcdefghij12", 0);
  rememberReferral("job2", "<script>", 0);
  assert.equal(referralFor("job1", 29 * DAY), "abcdefghij12");
  assert.equal(referralFor("job2", 0), undefined);
  assert.equal(referralFor("job1", 30 * DAY), undefined);
  forgetReferral("job1", 0);
  assert.equal(referralFor("job1", 0), undefined);
  store.set("jobhub:referrals", "not json");
  assert.equal(referralFor("job1", 0), undefined);
});
test("the test timer follows the server's clock, not the device's", async () => {
  const { clockOffset, secondsLeft, clock } = await import("../src/lib/skillTest.ts");
  const server = Date.parse("2030-01-01T10:00:00Z"), device = server + 600_000; // ten minutes fast
  const offset = clockOffset("2030-01-01T10:00:00Z", device);
  assert.equal(secondsLeft("2030-01-01T10:20:00Z", offset, device), 1200);
  assert.equal(secondsLeft("2030-01-01T10:20:00Z", offset, device + 1300_000), 0);
  assert.equal(clock(65), "1:05");
});
test("interview times are counted and grouped by the viewer's own day", async () => {
  const { countSlots, groupByDay } = await import("../src/lib/interviewTimes.ts");
  assert.equal(countSlots([{ date: "2030-01-01", start_time: "09:00", end_time: "12:00" }, { date: "", start_time: "09:00", end_time: "12:00" }], 45), 4);
  assert.equal(countSlots([{ date: "2030-01-01", start_time: "12:00", end_time: "09:00" }], 30), 0);
  const slots = [{ startAt: "2030-01-01T22:00:00Z" }, { startAt: "2030-01-01T23:30:00Z" }];
  assert.equal(groupByDay(slots, "UTC", "en-US").length, 1);
  assert.deepEqual(groupByDay(slots, "Europe/Paris", "en-US").map((row) => row.slots.length), [1, 1]);
});
test("a push key is decoded to its raw bytes", async () => {
  const { keyBytes } = await import("../src/lib/push.ts");
  const raw = Buffer.from([4, 255, 254, 1, 0, 62, 63]);
  assert.deepEqual(Buffer.from(keyBytes(raw.toString("base64url"))), raw);
});
test("the notice worker stays quiet on an open page and never opens another site", async () => {
  const handlers = {}, shown = [], opened = [];
  let clients = [{ focused: true }];
  globalThis.self = { addEventListener: (name, run) => { handlers[name] = run; }, location: { origin: "https://jobhub.test" }, skipWaiting() {},
    registration: { showNotification: async (title, options) => shown.push(options) }, clients: { matchAll: async () => clients, openWindow: async (url) => opened.push(url), claim() {} } };
  require("../public/sw.js");
  const fire = async (name, event) => { let work; handlers[name]({ ...event, waitUntil: (promise) => { work = promise; } }); await work; };
  const push = (body) => fire("push", { data: { json: () => body } });
  await push({ id: "1", title: "Hello", link: "/messages" });
  assert.equal(shown.length, 0);
  clients = [];
  await push({ id: "1", title: "Hello", link: "/messages" });
  assert.equal(shown[0].body, "Hello");
  const click = (link) => fire("notificationclick", { notification: { close() {}, data: { link } } });
  await click("/messages"); await click("https://evil.test/x"); await click("//evil.test");
  assert.deepEqual(opened, ["https://jobhub.test/messages", "https://jobhub.test/notifications", "https://jobhub.test/notifications"]);
});
