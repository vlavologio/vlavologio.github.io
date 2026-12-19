// Καθαρές βοηθητικές συναρτήσεις (χωρίς Firebase) – ελέγχονται με: npm test
const crypto = require("crypto");

function cleanDev(data) {
  const d = data || {};
  const deviceId = String(d.deviceId || "");
  if (!/^[A-Za-z0-9-]{8,64}$/.test(deviceId)) {
    const { HttpsError } = require("firebase-functions/v2/https");
    throw new HttpsError("invalid-argument", "device");
  }
  const deviceName = String(d.deviceName || "").replace(/[<>]/g, "").slice(0, 60);
  return { deviceId, deviceName };
}
function hashCode(uid, code) {
  return crypto.createHash("sha256").update(uid + ":" + code).digest("hex");
}
function checkCode(c, { uid, deviceId, code, now }) {
  if (!c || c.deviceId !== deviceId || now > c.exp) return { ok: false, err: "expired" };
  if ((c.tries || 0) >= 5) return { ok: false, err: "tries" };
  const a = Buffer.from(c.hash || "", "hex"), b = Buffer.from(hashCode(uid, code), "hex");
  if (code.length !== 6 || a.length !== b.length || !crypto.timingSafeEqual(a, b)) return { ok: false, err: "bad" };
  return { ok: true };
}
const athens = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Athens", year: "numeric", month: "2-digit", day: "2-digit" });
function athensDate(d) { return athens.format(d); }                  // "2026-12-19"
function monthKey(d) { return athensDate(d).slice(0, 7); }           // "2026-12"
function nextXfer(x, m) { return (x && x.m === m ? x.n || 0 : 0) + 1; }
function daysBetween(a, b) {                                          // ημερολογιακές ημέρες (ώρα Ελλάδας)
  return Math.round((Date.parse(athensDate(b)) - Date.parse(athensDate(a))) / 864e5);
}
function grDate(d) { const [y, m, dd] = athensDate(d).split("-"); return `${dd}/${m}/${y}`; }

module.exports = { cleanDev, hashCode, checkCode, athensDate, monthKey, nextXfer, daysBetween, grDate };
