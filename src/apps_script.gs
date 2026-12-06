// Βλαβολόγιο Κλιματισμού – ιδιωτική αποθήκευση αναφορών τεχνικών
// Δέχεται αναφορές (POST, text/plain) και δίνει τη λίστα μόνο με το PIN του ιδιοκτήτη.
var SHEET_NAME = 'Αναφορές';
var OLD_SHEET_ID = '1g4K_Ma62cAzZPtMqHo_j9a1MbOHJdeduXwR1lwe3488'; // παλιές αναφορές (Google Form)
var MAX_LEN = 50000;          // μέγιστο μέγεθος μίας αποστολής
var MAX_PER_10MIN = 80;       // όριο αποστολών ανά 10 λεπτά (προστασία από spam)

function sh_() {
  var ss = SpreadsheetApp.getActive();
  var s = ss.getSheetByName(SHEET_NAME);
  if (!s) { s = ss.insertSheet(SHEET_NAME, 0); s.appendRow(['Χρονική σήμανση', 'Αναφορά']); }
  return s;
}
function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function hash_(s) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'vl:' + s, Utilities.Charset.UTF_8));
}
function count_(key, ttl) {
  var c = CacheService.getScriptCache(), n = +(c.get(key) || 0) + 1;
  c.put(key, String(n), ttl);
  return n;
}

function doPost(e) {
  var t = String((e && e.postData && e.postData.contents) || '');
  if (t.indexOf('VLADMIN|') === 0) return list_(t.slice(8));
  if (t.indexOf('CAAUTH|') === 0) return auth_(t.slice(7), false);
  if (t.indexOf('CADEL|') === 0) return auth_(t.slice(6), true);
  if (t.indexOf('CAREG|') === 0) return reg_(t.slice(6));
  if (!t || t.length > MAX_LEN || !(t.indexOf('Βλαβολόγιο') === 0 || t.indexOf('CheckAir') === 0 || t.indexOf('VLPHOTO|') === 0)) return out_({ ok: false });
  if (count_('n' + Math.floor(Date.now() / 600000), 900) > MAX_PER_10MIN) return out_({ ok: false, err: 'rate' });
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { sh_().appendRow([new Date(), t]); } finally { lock.releaseLock(); }
  return out_({ ok: true });
}

function list_(pin) {
  pin = String(pin || '');
  if (count_('p' + Math.floor(Date.now() / 600000), 900) > 20) return out_({ ok: false, err: 'rate' });
  if (pin.length < 4) return out_({ ok: false, err: 'pin' });
  var props = PropertiesService.getScriptProperties(), h = props.getProperty('PINHASH');
  if (!h) { h = hash_(pin); props.setProperty('PINHASH', h); }   // η πρώτη χρήση ορίζει το PIN
  if (hash_(pin) !== h) { Utilities.sleep(1500); return out_({ ok: false, err: 'pin' }); }
  var tz = Session.getScriptTimeZone(), rows = [];
  function add(vals) {
    vals.slice(1).forEach(function (r) {
      if (r[1]) rows.push([r[0] instanceof Date ? Utilities.formatDate(r[0], tz, 'dd/MM/yyyy HH:mm:ss') : String(r[0]), String(r[1])]);
    });
  }
  add(sh_().getDataRange().getValues());
  return out_({ ok: true, rows: rows });
}

// Για τον καθημερινό έλεγχο: λίστα σε απλό κείμενο (χωρίς τα κομμάτια των φωτογραφιών).
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.a !== 'list') return out_({ ok: true, app: 'vlavologio', acc: 1 });
  var j = JSON.parse(list_(p.pin).getContent());
  if (!j.ok) return ContentService.createTextOutput('ERROR ' + (j.err || ''));
  var ph = {}, txt = [];
  j.rows.forEach(function (r) { if (r[1].indexOf('VLPHOTO|') === 0) { var a = r[1].split('|'); ph[a[1]] = (ph[a[1]] || 0) + 1; } });
  j.rows.forEach(function (r) {
    if (r[1].indexOf('VLPHOTO|') === 0) return;
    var m = r[1].match(/Φωτογραφία: (\S+) \((\d+)/);
    txt.push('=== ' + r[0] + ' ===\n' + r[1] + (m ? '\n[φωτογραφία: ' + (ph[m[1]] || 0) + '/' + m[2] + ' μέρη έφτασαν – προβολή στην οθόνη «Αναφορές» της εφαρμογής]' : ''));
  });
  return ContentService.createTextOutput(txt.join('\n\n') || 'ΚΑΜΙΑ ΑΝΑΦΟΡΑ');
}

// Μεταφορά των παλιών αναφορών (Google Form) στο ιδιωτικό φύλλο – τρέχει μία φορά.
function migrate() {
  var old = SpreadsheetApp.openById(OLD_SHEET_ID).getSheets()[0].getDataRange().getDisplayValues().slice(1).filter(function (r) { return r[1]; });
  var s = sh_(), have = s.getDataRange().getDisplayValues().map(function (r) { return r[1]; });
  old.forEach(function (r) { if (have.indexOf(r[1]) < 0) s.appendRow([r[0], r[1]]); });
}

// Τρέξε μία φορά από τον editor για να δημιουργηθεί το φύλλο και να δοθεί η άδεια.
function setup() { sh_(); SpreadsheetApp.getActive().rename('Βλαβολόγιο – Αναφορές (ιδιωτικό)'); }


// ===================== CheckAir – πρόσβαση χρηστών =====================
// Φύλλο «Πρόσβαση»: Χρήστης | Κωδικός | Όνομα | Ενεργός (ΝΑΙ/ΟΧΙ) | Λήξη (προαιρετικά) | Σημειώσεις | Τελευταία σύνδεση | Συνδέσεις
// Για νέο χρήστη: γράψε μια γραμμή με Χρήστη (π.χ. email ή κινητό), Κωδικό (π.χ. 8 χαρακτήρες), Όνομα, ΝΑΙ.
// Για να κόψεις κάποιον: βάλε ΟΧΙ. Ο χρήστης κλειδώνει στον επόμενο έλεγχο (μέχρι 7 ημέρες).
var ACC_SHEET = 'Πρόσβαση';
function acc_() {
  var ss = SpreadsheetApp.getActive(), s = ss.getSheetByName(ACC_SHEET);
  if (!s) { s = ss.insertSheet(ACC_SHEET); s.appendRow(['Χρήστης', 'Κωδικός', 'Όνομα', 'Ενεργός', 'Λήξη', 'Σημειώσεις', 'Τελευταία σύνδεση', 'Συνδέσεις']); s.setFrozenRows(1); }
  return s;
}
function norm_(x) { return String(x || '').trim().toLowerCase(); }
function auth_(body, del) {
  var a = String(body || '').split('|'), user = norm_(a[0]), code = String(a[1] || '').trim();
  if (count_('a' + Math.floor(Date.now() / 600000), 900) > 300) return out_({ ok: false, err: 'rate' });
  if (count_('u' + user + Math.floor(Date.now() / 600000), 900) > 10) { Utilities.sleep(1500); return out_({ ok: false, err: 'rate' }); }
  if (!user || !code) return out_({ ok: false, err: 'bad' });
  var s = acc_(), v = s.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) {
    if (norm_(v[i][0]) !== user) continue;
    if (String(v[i][1]).trim() !== code) { Utilities.sleep(1200); return out_({ ok: false, err: 'bad' }); }
    if (del) {   // διαγραφή λογαριασμού από τον ίδιο τον χρήστη
      s.getRange(i + 1, 1, 1, 8).setValues([['(διαγράφηκε) ' + new Date().toISOString().slice(0, 10), '', '', 'ΟΧΙ', '', 'Διαγραφή από τον χρήστη', new Date(), 0]]);
      return out_({ ok: true, deleted: true });
    }
    var active = norm_(v[i][3]) === 'ναι' || norm_(v[i][3]) === 'nai' || norm_(v[i][3]) === 'yes';
    var exp = v[i][4] instanceof Date ? v[i][4] : null;
    if (!active) return out_({ ok: false, err: 'off' });
    if (exp && exp.getTime() < Date.now()) return out_({ ok: false, err: 'exp' });
    s.getRange(i + 1, 7, 1, 2).setValues([[new Date(), (+v[i][7] || 0) + 1]]);
    return out_({ ok: true, name: String(v[i][2] || ''), exp: exp ? Utilities.formatDate(exp, Session.getScriptTimeZone(), 'yyyy-MM-dd') : '' });
  }
  Utilities.sleep(1200);
  return out_({ ok: false, err: 'bad' });
}

// Αυτόματη δοκιμή 14 ημερών: CAREG|Ονοματεπώνυμο|Κινητό|Email
var TRIAL_DAYS = 14;
function code_() {
  var A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', r = 'CA-';
  for (var i = 0; i < 8; i++) { if (i === 4) r += '-'; r += A.charAt(Math.floor(Math.random() * A.length)); }
  return r;
}
function reg_(body) {
  var a = String(body || '').split('|'), name = String(a[0] || '').trim().slice(0, 80);
  var ph = String(a[1] || '').replace(/[^\d]/g, ''), em = String(a[2] || '').trim().slice(0, 120);
  if (ph.indexOf('0030') === 0) ph = ph.slice(4); else if (ph.length === 12 && ph.indexOf('30') === 0) ph = ph.slice(2);
  if (count_('r' + Math.floor(Date.now() / 3600000), 4000) > 40) return out_({ ok: false, err: 'rate' });
  if (name.length < 3) return out_({ ok: false, err: 'name' });
  if (!/^69\d{8}$/.test(ph)) return out_({ ok: false, err: 'phone' });
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var s = acc_(), v = s.getDataRange().getValues();
    for (var i = 1; i < v.length; i++) if (norm_(v[i][0]) === ph) return out_({ ok: false, err: 'exists' });
    var exp = new Date(); exp.setHours(23, 59, 0, 0); exp.setDate(exp.getDate() + TRIAL_DAYS);
    var code = code_();
    s.appendRow([ph, code, name, 'ΝΑΙ', exp, 'Δοκιμή ' + TRIAL_DAYS + ' ημερών (αυτόματη)' + (em ? ' · ' + em : ''), new Date(), 1]);
    var tz = Session.getScriptTimeZone();
    return out_({ ok: true, u: ph, c: code, name: name, exp: Utilities.formatDate(exp, tz, 'yyyy-MM-dd') });
  } finally { lock.releaseLock(); }
}
