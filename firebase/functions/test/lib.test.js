const test = require("node:test");
const assert = require("node:assert");
const L = require("../lib");

test("κωδικός μεταφοράς", () => {
  const c = { hash: L.hashCode("u1", "123456"), deviceId: "dev-12345678", exp: 1000, tries: 0 };
  assert.deepStrictEqual(L.checkCode(c, { uid: "u1", deviceId: "dev-12345678", code: "123456", now: 999 }), { ok: true });
  assert.strictEqual(L.checkCode(c, { uid: "u1", deviceId: "dev-12345678", code: "123457", now: 999 }).err, "bad");
  assert.strictEqual(L.checkCode(c, { uid: "u2", deviceId: "dev-12345678", code: "123456", now: 999 }).err, "bad");
  assert.strictEqual(L.checkCode(c, { uid: "u1", deviceId: "other-123456", code: "123456", now: 999 }).err, "expired");
  assert.strictEqual(L.checkCode(c, { uid: "u1", deviceId: "dev-12345678", code: "123456", now: 1001 }).err, "expired");
  assert.strictEqual(L.checkCode({ ...c, tries: 5 }, { uid: "u1", deviceId: "dev-12345678", code: "123456", now: 999 }).err, "tries");
});
test("μετρητής μεταφορών ανά μήνα", () => {
  assert.strictEqual(L.nextXfer(null, "2026-12"), 1);
  assert.strictEqual(L.nextXfer({ m: "2026-12", n: 3 }, "2026-12"), 4);
  assert.strictEqual(L.nextXfer({ m: "2026-11", n: 9 }, "2026-12"), 1);
});
test("ημέρες και ώρα Ελλάδας", () => {
  assert.strictEqual(L.athensDate(new Date("2026-12-31T22:30:00Z")), "2027-01-01");
  assert.strictEqual(L.monthKey(new Date("2026-12-31T22:30:00Z")), "2027-01");
  assert.strictEqual(L.daysBetween(new Date("2026-12-19T07:00:00Z"), new Date("2026-12-26T21:59:59Z")), 7);
  assert.strictEqual(L.daysBetween(new Date("2026-12-19T07:00:00Z"), new Date("2026-12-20T21:59:59Z")), 1);
  assert.strictEqual(L.grDate(new Date("2026-12-20T21:59:59Z")), "20/12/2026");
});
test("έλεγχος συσκευής", () => {
  assert.deepStrictEqual(L.cleanDev({ deviceId: "abcd-1234-efgh", deviceName: "Android · <b>Chrome" }), { deviceId: "abcd-1234-efgh", deviceName: "Android · bChrome" });
  assert.throws(() => L.cleanDev({ deviceId: "x" }));
});
