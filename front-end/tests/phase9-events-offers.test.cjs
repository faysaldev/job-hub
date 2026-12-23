const test = require("node:test");
const assert = require("node:assert/strict");
const message = (id, more = {}) => ({ _id: id, boothId: "b", name: "A", staff: false, text: id, createdAt: "2030-01-01T10:00:00Z", ...more });

test("a chat message that arrives twice is shown once and stays yours", async () => {
  const { mergeMessages } = await import("../src/lib/events.ts");
  for (const [first, second] of [[message("2", { mine: true }), message("2")], [message("2"), message("2", { mine: true })]]) {
    const rows = mergeMessages(mergeMessages([message("3")], [first]), [second, message("1")]);
    assert.deepEqual(rows.map((row) => row._id), ["1", "2", "3"]);
    assert.equal(rows[1].mine, true);
  }
});
test("a removed message does not come back with an older page", async () => {
  const { mergeMessages } = await import("../src/lib/events.ts");
  const removed = new Set(["1"]);
  assert.deepEqual(mergeMessages([message("1"), message("2")], [], removed).map((row) => row._id), ["2"]);
  assert.deepEqual(mergeMessages([message("2")], [message("1")], removed).map((row) => row._id), ["2"]);
});
test("event times name both days only when the event runs past midnight", async () => {
  const { eventTime, fieldTime } = await import("../src/lib/events.ts");
  assert.equal(eventTime("2030-01-01T10:00:00Z", "2030-01-01T12:00:00Z", "UTC", "en-US").match(/2030/g).length, 1);
  assert.equal(eventTime("2030-01-01T22:00:00Z", "2030-01-02T01:00:00Z", "UTC", "en-US").match(/2030/g).length, 2);
  assert.equal(new Date(fieldTime("2030-01-01T10:00:00.000Z")).toISOString(), "2030-01-01T10:00:00.000Z");
  assert.equal(fieldTime(), "");
});
test("offers show the pay and the days left", async () => {
  const { payText, daysLeft } = await import("../src/lib/offers.ts");
  assert.equal(payText({ salaryMin: 50000, salaryMax: 60000, currency: "USD", period: "yearly" }), "USD 50,000 – 60,000 yearly");
  assert.equal(payText({ salaryMin: 20, salaryMax: 20, currency: "EUR", period: "hourly" }), "EUR 20 hourly");
  assert.equal(daysLeft("2030-01-02T01:00:00Z", Date.parse("2030-01-01T00:00:00Z")), 2);
  assert.equal(daysLeft("2030-01-01T00:00:00Z", Date.parse("2030-01-05T00:00:00Z")), 0);
});
