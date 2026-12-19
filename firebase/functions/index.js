// ===================== CheckAir – Cloud Functions για τους λογαριασμούς =====================
// claimDevice       – η πρώτη συσκευή που συνδέεται γίνεται η ενεργή (1 συσκευή ανά λογαριασμό).
// sendTransferCode  – στέλνει 6ψήφιο κωδικό στο email του λογαριασμού για μεταφορά σε νέα συσκευή.
// confirmTransfer   – ελέγχει τον κωδικό, κάνει ενεργή τη νέα συσκευή (η παλιά αποσυνδέεται μόνη της),
//                     και ειδοποιεί τον ιδιοκτήτη όταν κάποιος κάνει πάνω από 3 μεταφορές τον μήνα.
// deleteAccount     – ο χρήστης σβήνει τον λογαριασμό του.
// expiryReminders   – κάθε πρωί email 7 ημέρες και 1 ημέρα πριν τη λήξη.
// Τα email φεύγουν μέσω της επέκτασης «Trigger Email from Firestore» (συλλογή «mail»).
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { setGlobalOptions } = require("firebase-functions/v2");
const { defineString } = require("firebase-functions/params");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue, Timestamp } = require("firebase-admin/firestore");
const { getAuth } = require("firebase-admin/auth");
const crypto = require("crypto");
const L = require("./lib");

initializeApp();
const db = getFirestore();
setGlobalOptions({ region: "europe-west1", maxInstances: 5 });

const OWNER_EMAIL = defineString("OWNER_EMAIL", { description: "Email του ιδιοκτήτη για ειδοποιήσεις (π.χ. πολλές μεταφορές συσκευής)" });
const APP_URL = defineString("APP_URL", { default: "https://vlavologio.github.io/" });

function need(req) {
  if (!req.auth) throw new HttpsError("unauthenticated", "login");
  return req.auth.uid;
}
function mail(to, subject, text) {
  return db.collection("mail").add({ to, message: { subject, text } });
}

exports.claimDevice = onCall(async (req) => {
  const uid = need(req);
  const { deviceId, deviceName } = L.cleanDev(req.data);
  const ref = db.doc(`users/${uid}`);
  return db.runTransaction(async (t) => {
    const s = await t.get(ref);
    if (!s.exists) throw new HttpsError("failed-precondition", "no-user");
    const d = s.data();
    if (d.deviceId === deviceId) return { ok: true };
    if (!d.deviceId) {
      t.update(ref, { deviceId, deviceName, deviceAt: FieldValue.serverTimestamp() });
      return { ok: true };
    }
    return { ok: false, other: true, deviceName: d.deviceName || "" };
  });
});

exports.sendTransferCode = onCall(async (req) => {
  const uid = need(req);
  const { deviceId } = L.cleanDev(req.data);
  const email = req.auth.token.email;
  if (!email) throw new HttpsError("failed-precondition", "no-email");
  const ref = db.doc(`xferCodes/${uid}`);
  const now = Date.now();
  const s = await ref.get();
  const sent = ((s.exists && s.data().sent) || []).filter((t) => now - t < 3600e3);
  if (sent.length >= 5) throw new HttpsError("resource-exhausted", "rate");
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
  await ref.set({ hash: L.hashCode(uid, code), deviceId, exp: now + 15 * 60e3, tries: 0, sent: [...sent, now] });
  await mail(email, `CheckAir – κωδικός μεταφοράς: ${code}`,
    `Γεια σου,\n\nΖητήθηκε μεταφορά του λογαριασμού σου στο CheckAir σε νέα συσκευή.\n\nΚωδικός: ${code}\n\n` +
    `Ισχύει 15 λεπτά. Μόλις τον γράψεις, η άλλη συσκευή θα αποσυνδεθεί.\n` +
    `Αν δεν το ζήτησες εσύ, αγνόησε αυτό το μήνυμα και άλλαξε τον κωδικό σου.\n\nCheckAir`);
  return { ok: true };
});

exports.confirmTransfer = onCall(async (req) => {
  const uid = need(req);
  const { deviceId, deviceName } = L.cleanDev(req.data);
  const code = String((req.data && req.data.code) || "").replace(/\D/g, "");
  const cref = db.doc(`xferCodes/${uid}`);
  const uref = db.doc(`users/${uid}`);
  const res = await db.runTransaction(async (t) => {
    const [cs, us] = await Promise.all([t.get(cref), t.get(uref)]);
    if (!cs.exists || !us.exists) return { ok: false, err: "expired" };
    const r = L.checkCode(cs.data(), { uid, deviceId, code, now: Date.now() });
    if (!r.ok) {
      if (r.err === "bad") t.update(cref, { tries: FieldValue.increment(1) });
      return r;
    }
    const u = us.data();
    const m = L.monthKey(new Date());
    const n = L.nextXfer(u.xfer, m);
    t.update(uref, { deviceId, deviceName, deviceAt: FieldValue.serverTimestamp(), xfer: { m, n } });
    t.delete(cref);
    return { ok: true, n, m, email: u.email || "" };
  });
  if (res.ok && res.n > 3) {
    await db.collection("alerts").add({ uid, email: res.email, n: res.n, month: res.m, seen: false, at: FieldValue.serverTimestamp() });
    const owner = OWNER_EMAIL.value();
    if (owner) await mail(owner, `CheckAir – ${res.email}: ${res.n} μεταφορές συσκευής τον ${res.m}`,
      `Ο λογαριασμός ${res.email} μετέφερε τη συνδρομή σε άλλη συσκευή ${res.n} φορές αυτόν τον μήνα.\n` +
      `Ίσως μοιράζεται τον λογαριασμό. Δες τον στη Διαχείριση: ${APP_URL.value()}`);
  }
  return { ok: !!res.ok, err: res.err || null };
});

exports.deleteAccount = onCall(async (req) => {
  const uid = need(req);
  // recursiveDelete: σβήνει και το αντίγραφο cloud (users/{uid}/data/*), όχι μόνο το έγγραφο του λογαριασμού.
  await Promise.all([db.recursiveDelete(db.doc(`users/${uid}`)), db.doc(`xferCodes/${uid}`).delete()]);
  await getAuth().deleteUser(uid);
  return { ok: true };
});

exports.expiryReminders = onSchedule({ schedule: "every day 09:00", timeZone: "Europe/Athens" }, async () => {
  const now = new Date();
  const q = await db.collection("users")
    .where("activeUntil", ">=", Timestamp.fromDate(now))
    .where("activeUntil", "<=", Timestamp.fromMillis(now.getTime() + 8 * 864e5))
    .get();
  const jobs = [];
  q.forEach((s) => {
    const u = s.data();
    if (u.disabled || !u.email) return;
    const until = u.activeUntil.toDate();
    const days = L.daysBetween(now, until);
    const key = L.athensDate(until);
    const field = days === 7 ? "d7" : days === 1 ? "d1" : null;
    if (!field || (u.remind && u.remind[field] === key)) return;
    const when = days === 1 ? "αύριο" : "σε 7 ημέρες";
    jobs.push(mail(u.email, `CheckAir – η συνδρομή σου λήγει ${when}`,
      `Γεια σου${u.name ? " " + u.name : ""},\n\nΗ συνδρομή σου στο CheckAir λήγει ${when} (${L.grDate(until)}).\n` +
      `Μετά τη λήξη η εφαρμογή κλειδώνει και μένει μόνο η εξαγωγή των δεδομένων σου.\n\n` +
      `Για ανανέωση: άνοιξε την εφαρμογή › μενού › Λογαριασμός › Ανανέωση συνδρομής.\n${APP_URL.value()}\n\nCheckAir`)
      .then(() => s.ref.update({ [`remind.${field}`]: key })));
  });
  await Promise.all(jobs);
});
