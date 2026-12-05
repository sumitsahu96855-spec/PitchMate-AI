const test = require("node:test");
const assert = require("node:assert/strict");
const { createQuotaChecker } = require("../quota");

function makeFixture(overrides = {}) {
  let time = new Date("2026-11-28T10:00:00.000Z");
  let usage = {
    date: "2026-11-28",
    minute: Math.floor(time.getTime() / 60000),
    minuteCount: 0,
    dailyCount: 0,
    users: {}
  };
  let saves = 0;
  const checker = createQuotaChecker({
    getUsage: () => usage,
    setUsage: (next) => { usage = next; },
    saveUsage: () => { saves += 1; },
    now: () => time,
    getDate: (date) => date.toISOString().slice(0, 10),
    limits: { DAILY_GLOBAL_LIMIT: 10, DAILY_IP_LIMIT: 2, GLOBAL_MINUTE_LIMIT: 3, ...overrides }
  });
  return {
    checker,
    get usage() { return usage; },
    get saves() { return saves; },
    setTime(next) { time = new Date(next); }
  };
}

test("allows requests up to the per-IP limit, then blocks", () => {
  const f = makeFixture();
  assert.equal(f.checker("192.0.2.1"), null);
  assert.equal(f.checker("192.0.2.1"), null);
  assert.match(f.checker("192.0.2.1"), /network.*daily request limit/i);
});

test("different IPs have separate counters", () => {
  const f = makeFixture();
  assert.equal(f.checker("192.0.2.1"), null);
  assert.equal(f.checker("192.0.2.2"), null);
});

test("global minute limit blocks further requests", () => {
  const f = makeFixture();
  assert.equal(f.checker("one"), null);
  assert.equal(f.checker("two"), null);
  assert.equal(f.checker("three"), null);
  assert.match(f.checker("four"), /wait a minute/i);
});

test("daily counter resets on a new date", () => {
  const f = makeFixture({ DAILY_IP_LIMIT: 10, GLOBAL_MINUTE_LIMIT: 10 });
  assert.equal(f.checker("192.0.2.1"), null);
  f.setTime("2026-11-29T10:00:00.000Z");
  assert.equal(f.checker("192.0.2.1"), null);
  assert.equal(f.usage.dailyCount, 1);
});

test("increments and persists counters when a request is accepted", () => {
  const f = makeFixture();
  assert.equal(f.checker("192.0.2.1"), null);
  assert.equal(f.usage.dailyCount, 1);
  assert.equal(f.saves, 1);
});
