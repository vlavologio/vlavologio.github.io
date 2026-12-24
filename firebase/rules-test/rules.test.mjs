// Ελέγχει ότι ο χρήστης ΔΕΝ μπορεί να δώσει μόνος του συνδρομή ή να αλλάξει συσκευή, και ότι ο διαχειριστής μπορεί.
import test, { before, after, beforeEach } from "node:test";
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, serverTimestamp, Timestamp } from "firebase/firestore";

let env;
const day = 864e5;
before(async () => { env = await initializeTestEnvironment({ projectId: "demo-checkair", firestore: { rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8") } }); });
after(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, "admins/boss"), {});
    await setDoc(doc(db, "users/alice"), { email: "alice@x.gr", name: "Alice", createdAt: Timestamp.now(), activeUntil: Timestamp.fromMillis(Date.now() + 10 * day), deviceId: "dev-alice-1" });
    await setDoc(doc(db, "users/bob"), { email: "bob@x.gr", name: "Bob", createdAt: Timestamp.now(), activeUntil: Timestamp.fromMillis(Date.now() - day), deviceId: "dev-bob-1" });
    await setDoc(doc(db, "alerts/a1"), { email: "alice@x.gr", n: 4, month: "2026-12", seen: false });
  });
});
const as = (uid, email) => env.authenticatedContext(uid, { email }).firestore();

test("νέος χρήστης φτιάχνει το έγγραφό του χωρίς συνδρομή", async () => {
  const db = as("carol", "carol@x.gr");
  await assertSucceeds(setDoc(doc(db, "users/carol"), { email: "carol@x.gr", name: "Carol", createdAt: serverTimestamp() }));
});
test("νέος χρήστης γράφει την αποδοχή όρων και τη δήλωση επαγγελματία, αλλά όχι με ψεύτικη ώρα", async () => {
  const db = as("erin", "erin@x.gr");
  await assertFails(setDoc(doc(db, "users/erin"), { email: "erin@x.gr", name: "Erin", createdAt: serverTimestamp(), terms: "2026-12-06d", termsAt: Timestamp.fromMillis(1), pro: true }));
  await assertFails(setDoc(doc(db, "users/erin"), { email: "erin@x.gr", name: "Erin", createdAt: serverTimestamp(), pro: false }));
  await assertSucceeds(setDoc(doc(db, "users/erin"), { email: "erin@x.gr", name: "Erin", createdAt: serverTimestamp(), terms: "2026-12-06d", termsAt: serverTimestamp(), pro: true }));
});
test("νέος χρήστης ΔΕΝ μπορεί να βάλει μόνος του «ενεργό έως» ή συσκευή ή ξένο email", async () => {
  const db = as("carol", "carol@x.gr");
  await assertFails(setDoc(doc(db, "users/carol"), { email: "carol@x.gr", name: "C", createdAt: serverTimestamp(), activeUntil: Timestamp.fromMillis(Date.now() + 365 * day) }));
  await assertFails(setDoc(doc(db, "users/carol"), { email: "carol@x.gr", name: "C", createdAt: serverTimestamp(), deviceId: "x" }));
  await assertFails(setDoc(doc(db, "users/carol"), { email: "boss@x.gr", name: "C", createdAt: serverTimestamp() }));
  await assertFails(setDoc(doc(db, "users/dave"), { email: "carol@x.gr", name: "C", createdAt: serverTimestamp() }));
});
test("ο χρήστης αλλάζει μόνο το όνομά του", async () => {
  const db = as("alice", "alice@x.gr");
  await assertSucceeds(updateDoc(doc(db, "users/alice"), { name: "Αλίκη" }));
  await assertFails(updateDoc(doc(db, "users/alice"), { activeUntil: Timestamp.fromMillis(Date.now() + 999 * day) }));
  await assertFails(updateDoc(doc(db, "users/alice"), { deviceId: "dev-new" }));
  await assertFails(updateDoc(doc(db, "users/alice"), { disabled: false }));
  await assertFails(deleteDoc(doc(db, "users/alice")));
});
test("ο χρήστης βλέπει μόνο τον δικό του λογαριασμό", async () => {
  const db = as("alice", "alice@x.gr");
  await assertSucceeds(getDoc(doc(db, "users/alice")));
  await assertFails(getDoc(doc(db, "users/bob")));
  await assertFails(getDocs(collection(db, "users")));
  await assertFails(getDocs(collection(db, "alerts")));
  await assertFails(getDoc(doc(db, "xferCodes/alice")));
  await assertFails(setDoc(doc(db, "admins/alice"), {}));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "users/alice")));
});
test("ο διαχειριστής βλέπει όλους και αλλάζει συνδρομή/συσκευή/σημείωση", async () => {
  const db = as("boss", "boss@x.gr");
  await assertSucceeds(getDocs(collection(db, "users")));
  await assertSucceeds(updateDoc(doc(db, "users/bob"), { activeUntil: Timestamp.fromMillis(Date.now() + 30 * day), note: "εταιρεία" }));
  await assertSucceeds(updateDoc(doc(db, "users/alice"), { deviceId: "", deviceName: "" }));
  await assertSucceeds(updateDoc(doc(db, "alerts/a1"), { seen: true }));
  await assertFails(updateDoc(doc(db, "users/alice"), { email: "other@x.gr" }));
});
test("αντίγραφο cloud: εγγραφή μόνο με ενεργή συνδρομή και από την ενεργή συσκευή", async () => {
  const a = as("alice", "alice@x.gr"), b = as("bob", "bob@x.gr");
  const rec = (dev, extra) => Object.assign({ k: "h", id: "h1", j: "{}", u: Date.now(), su: serverTimestamp(), dev }, extra || {});
  await assertSucceeds(setDoc(doc(a, "users/alice/data/h_h1"), rec("dev-alice-1")));
  await assertSucceeds(setDoc(doc(a, "users/alice/data/p_x~0"), { k: "pd", j: "data:image/jpeg;base64,AAAA", dev: "dev-alice-1" }));
  await assertFails(setDoc(doc(a, "users/alice/data/h_h1"), rec("dev-other")));                 // άλλη συσκευή
  await assertFails(setDoc(doc(a, "users/alice/data/h_h1"), rec("dev-alice-1", { evil: 1 })));   // άγνωστο πεδίο
  await assertFails(setDoc(doc(a, "users/alice/data/h_h1"), rec("dev-alice-1", { k: "zz" })));   // άγνωστο είδος
  await assertFails(setDoc(doc(a, "users/alice/data/h_h1"), rec("dev-alice-1", { su: Timestamp.fromMillis(1) })));   // ψεύτικη ώρα server
  await assertFails(setDoc(doc(a, "users/alice/data/h_h1"), rec("dev-alice-1", { j: "x".repeat(800001) })));        // πολύ μεγάλο
  await assertSucceeds(getDoc(doc(a, "users/alice/data/h_h1")));
  await assertFails(setDoc(doc(b, "users/bob/data/h_h1"), rec("dev-bob-1")));   // έληξε → όχι εγγραφή
  await assertFails(getDoc(doc(b, "users/alice/data/h_h1")));                      // ξένα δεδομένα
  await assertFails(setDoc(doc(b, "users/alice/data/h_h2"), rec("dev-alice-1")));
  await assertFails(deleteDoc(doc(b, "users/alice/data/h_h1")));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "users/alice/data/h_h1")));
});
test("αντίγραφο cloud: μετά τη λήξη ο χρήστης διαβάζει (εξαγωγή) και σβήνει τα δικά του", async () => {
  await env.withSecurityRulesDisabled(async (c) => { await setDoc(doc(c.firestore(), "users/bob/data/h_h1"), { k: "h", id: "h1", j: "{}", dev: "dev-bob-1" }); });
  const b = as("bob", "bob@x.gr");
  await assertSucceeds(getDoc(doc(b, "users/bob/data/h_h1")));
  await assertSucceeds(getDocs(collection(b, "users/bob/data")));
  await assertSucceeds(deleteDoc(doc(b, "users/bob/data/h_h1")));
});
