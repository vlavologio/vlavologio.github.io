// ===================== Υπογραφές πελατών εκτός localStorage (IndexedDB) =====================
// Γιατί: κάθε υπογραφή είναι εικόνα ~20–60 KB μέσα στο «vl_hist». Το localStorage χωράει ~5 MB, και όταν γέμιζε
// οι νέες επισκέψεις δεν αποθηκεύονταν (χάνονταν σιωπηλά).
// Τώρα: η υπογραφή φυλάγεται στη βάση «casig» (IndexedDB, πολύ μεγαλύτερο όριο) και στο localStorage μένει μόνο
// η αναφορά «idb:<id επίσκεψης>». Στη μνήμη (HIST) η επίσκεψη έχει πάντα την κανονική εικόνα, οπότε φόρμα,
// αναφορά/PDF, αντίγραφα και συνεργάτες δουλεύουν όπως πριν.
// Ασφάλεια: η αναφορά γράφεται ΜΟΝΟ αφού η εικόνα έχει σωθεί στη βάση. Αν δεν υπάρχει IndexedDB, όλα μένουν όπως πριν.
// Μπαίνει στο build μαζί με τους λογαριασμούς (ή με CHECKAIR_SIGIDB=1 και στην παλιά έκδοση).
var SIG_DB = null, SIG_IN = {}, SIG_LOADED = false;
function sigDb(){ return SIG_DB || (SIG_DB = new Promise(function(res, rej){ try{ var r = indexedDB.open("casig", 1); r.onupgradeneeded = function(){ r.result.createObjectStore("s"); }; r.onsuccess = function(){ res(r.result); }; r.onerror = function(){ rej(r.error); }; }catch(x){ rej(x); } })); }
function sigDbAll(){ return sigDb().then(function(db){ return new Promise(function(res, rej){ var out = {}, q = db.transaction("s").objectStore("s").openCursor(); q.onsuccess = function(){ var c = q.result; if(c){ out[c.key] = c.value; c.continue(); } else res(out); }; q.onerror = function(){ rej(q.error); }; }); }); }
function sigDbPut(list){   // list: [[id, εικόνα]] → true μόνο αν σώθηκαν όλες
  return sigDb().then(function(db){ return new Promise(function(res){ var t = db.transaction("s", "readwrite"), st = t.objectStore("s"); list.forEach(function(x){ st.put(x[1], x[0]); }); t.oncomplete = function(){ res(true); }; t.onerror = t.onabort = function(){ res(false); }; }); }).catch(function(){ return false; });
}
function sigDbDel(ids){ return sigDb().then(function(db){ return new Promise(function(res){ var t = db.transaction("s", "readwrite"), st = t.objectStore("s"); ids.forEach(function(id){ st.delete(id); }); t.oncomplete = t.onerror = t.onabort = function(){ res(); }; }); }).catch(function(){}); }
function sigIsImg(s){ return typeof s==="string" && s.indexOf("data:")===0; }

// Αντίγραφο του HIST για το localStorage: όσες υπογραφές είναι σίγουρα στη βάση γίνονται «idb:<id>»
function sigLsCopy(){ return HIST.map(function(h){ if(h && h.id && sigIsImg(h.sig) && SIG_IN[h.id]===h.sig){ var c = {}; for(var k in h) c[k] = h[k]; c.sig = "idb:"+h.id; return c; } return h; }); }
var histSave0 = histSave;
// Ίδια αποθήκευση με πριν (histSave του scan.js), αλλά με τις αναφορές στη θέση των εικόνων.
// Αν αποτύχει (γεμάτη μνήμη), το histSave γυρνά το HIST σε ό,τι είναι σωσμένο· εδώ ξαναβάζουμε μόνο τις εικόνες.
function sigSaveLS(){
  var real = HIST, r; HIST = sigLsCopy();
  try{ r = histSave0(); }
  finally {
    if(r===false) HIST = HIST.map(function(h){ if(h && typeof h.sig==="string" && h.sig.indexOf("idb:")===0 && SIG_IN[h.id]){ var c = {}; for(var k in h) c[k] = h[k]; c.sig = SIG_IN[h.id]; return c; } return h; });
    else HIST = real;
  }
  return r;
}
histSave = function(){
  if(!SIG_LOADED) return histSave0.apply(this, arguments);
  var need = HIST.filter(function(h){ return h && h.id && sigIsImg(h.sig) && SIG_IN[h.id]!==h.sig; });
  var r = sigSaveLS();
  if(need.length && r!==false){
    var list = need.map(function(h){ return [h.id, h.sig]; });
    sigDbPut(list).then(function(ok){ if(!ok) return; list.forEach(function(x){ SIG_IN[x[0]] = x[1]; }); sigSaveLS(); });
  }
  return r;
};
// Τα αντίγραφα (αρχείο, συνεργάτες, εξαγωγή) παίρνουν πάντα τις κανονικές εικόνες, όχι αναφορές.
var vlAllLS0 = vlAllLS;
vlAllLS = function(){ var o = vlAllLS0.apply(this, arguments); if(SIG_LOADED && o.vl_hist!=null) o.vl_hist = JSON.stringify(HIST); return o; };
var SIG_READY = (typeof indexedDB==="undefined" ? Promise.reject(new Error("noidb")) : sigDbAll()).then(function(all){
  var miss = 0;
  HIST.forEach(function(h){
    if(!h || !h.id || typeof h.sig!=="string") return;
    if(h.sig.indexOf("idb:")===0){ var v = all[h.id]; if(sigIsImg(v)){ h.sig = v; SIG_IN[h.id] = v; } else { h.sig = ""; miss++; } }
    else if(sigIsImg(h.sig) && all[h.id]===h.sig) SIG_IN[h.id] = h.sig;
  });
  SIG_LOADED = true;
  if(miss && window.console) console.warn("CheckAir: "+miss+" υπογραφές δεν βρέθηκαν στη συσκευή");
  // καθάρισμα: υπογραφές επισκέψεων που σβήστηκαν (μόνο αν το ιστορικό φορτώθηκε κανονικά)
  if(HIST.length){ var ids = {}; HIST.forEach(function(h){ if(h && h.id) ids[h.id] = 1; }); var gone = Object.keys(all).filter(function(k){ return !ids[k]; }); if(gone.length) sigDbDel(gone); }
  histSave();   // μεταφέρει στη βάση όσες υπογραφές είναι ακόμα μέσα στο localStorage
}).catch(function(){ SIG_LOADED = false; });
var bakBuild0 = bakBuild;
bakBuild = function(){ var args = arguments; return SIG_READY.catch(function(){}).then(function(){ return bakBuild0.apply(null, args); }); };
try{ if(navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(function(p){ if(!p) navigator.storage.persist().catch(function(){}); }).catch(function(){}); }catch(e){}
