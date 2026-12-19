// ===================== CheckAir – αντίγραφο στο cloud (Firestore) =====================
// Τι κάνει: κρατά αντίγραφο των δεδομένων του τεχνικού (επισκέψεις/πελάτες με υπογραφές, φωτογραφίες, ατζέντα,
// σημειώσεις, στοιχεία τεχνικού κ.λπ.) στο users/{uid}/data του λογαριασμού του, και τα φέρνει σε νέα συσκευή.
// • Η συσκευή μένει η «αλήθεια»: η εφαρμογή δουλεύει πάντα από το localStorage/IndexedDB, και χωρίς internet.
//   Ο συγχρονισμός απλώς συγκρίνει με την τελευταία κατάσταση που ανέβηκε (ca_sync) και στέλνει μόνο τις αλλαγές.
// • Μόνο αν το ενεργοποιήσει ο χρήστης (ερώτηση μία φορά· αλλάζει από 👤 Λογαριασμός). SYNC_ASK = false → ενεργό από μόνο του.
// • Πρώτη φορά σε συσκευή: πρώτα αντίγραφο ασφαλείας στη συσκευή (IndexedDB «casafe», κατεβαίνει ως αρχείο),
//   μετά ένωση με ό,τι υπάρχει στο cloud: τίποτα δεν σβήνεται, τίποτα δεν διπλασιάζεται (ίδιο id = ίδια εγγραφή).
// • Φωτογραφίες: σε κομμάτια ≤ 700 KB μέσα στο Firestore (χωρίς Cloud Storage → ένα SDK, ένας κανόνας, χωρίς CORS).
// • Μετά τη λήξη: δεν ανεβαίνει τίποτα, αλλά ο χρήστης μπορεί να εξάγει (και από το cloud) ή να σβήσει τα δεδομένα του.
// • Κόστος: διαβάζονται μόνο όσα άλλαξαν από την τελευταία φορά (πεδίο su = ώρα server).
// Μπαίνει στο build μόνο με τους λογαριασμούς (Firebase συμπληρωμένο)· αλλιώς η εφαρμογή μένει ακριβώς όπως πριν.
var SYNC_ON = true, SYNC_ASK = true;
var SYNC_KEYS = ["vl_notes", "vl_appt", "vl_jobs", "vl_jobsv", "vl_agcfg", "vl_agcfgv", "vl_mymap", "vl_tech", "vl_serlearn", "vl_plist", "vl_meas", "vl_mtsnooze"];
var SY_ST = "ca_sync", SY_PART = 700000, SY_MAXJ = 790000;
var SY = {a:null, load:null, busy:false, again:null, dirty:false, t:null, msg:"", state:"", lastPull:0, prog:"", retry:0};
function syKeyOk(k){ return SYNC_KEYS.indexOf(k)>=0; }
function syGet(){ try{ return JSON.parse(localStorage.getItem(SY_ST)||"null")||{}; }catch(e){ return {}; } }
function sySet(st){ try{ localStorage.setItem(SY_ST, JSON.stringify(st)); return true; }catch(e){ return false; } }
function syH(s){ s = String(s); var h = 0x811c9dc5; for(var i=0;i<s.length;i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h>>>0).toString(36)+"."+s.length; }
// Υπογραφή: για τη σύγκριση αρκεί μήκος + τέλος της εικόνας (γρήγορο ακόμα και με εκατοντάδες επισκέψεις)
function syHv(h){ var c = {}; for(var k in h) c[k] = h[k]; if(typeof c.sig==="string" && c.sig.length>200) c.sig = c.sig.length+":"+c.sig.slice(-120); return syH(JSON.stringify(c)); }
function sySafe(id){ return String(id).replace(/[^A-Za-z0-9_-]/g, function(c){ return "."+c.charCodeAt(0).toString(36); }); }
function syNow(){ return Date.now(); }
function syMass(n, tot){ return n > 5 && n > tot*0.5; }
function syHasLocal(){ try{ return HIST.length>0 || SYNC_KEYS.some(function(k){ return localStorage.getItem(k)!=null; }); }catch(e){ return false; } }

// ---- Μικρά βοηθήματα IndexedDB ----
function syIdb(name, store){ return new Promise(function(res, rej){ try{ var r = indexedDB.open(name, 1); r.onupgradeneeded = function(){ r.result.createObjectStore(store); }; r.onsuccess = function(){ res(r.result); }; r.onerror = function(){ rej(r.error); }; }catch(x){ rej(x); } }); }
function sySafeGet(k){ return syIdb("casafe", "b").then(function(db){ return new Promise(function(res){ var q = db.transaction("b").objectStore("b").get(k); q.onsuccess = function(){ res(q.result||null); }; q.onerror = function(){ res(null); }; }); }).catch(function(){ return null; }); }
function sySafePut(k, v){ return syIdb("casafe", "b").then(function(db){ return new Promise(function(res){ var t = db.transaction("b", "readwrite"); t.objectStore("b").put(v, k); t.oncomplete = function(){ res(true); }; t.onerror = t.onabort = function(){ res(false); }; }); }).catch(function(){ return false; }); }
function syPhotoIds(){ return pdb().then(function(db){ return new Promise(function(res, rej){ var q = db.transaction("p").objectStore("p").getAllKeys(); q.onsuccess = function(){ res(q.result||[]); }; q.onerror = function(){ rej(q.error); }; }); }); }
function syPhotoGet(id){ return pdb().then(function(db){ return new Promise(function(res){ var q = db.transaction("p").objectStore("p").get(id); q.onsuccess = function(){ res(q.result||null); }; q.onerror = function(){ res(null); }; }); }).catch(function(){ return null; }); }

// ---- Αντίγραφο ασφαλείας πριν την πρώτη ένωση + κρατάμε κάθε τοπική εκδοχή που αντικαθίσταται ----
function sySnapshot(uid){
  return sySafeGet("presync").then(function(old){
    if(old && old.uid===uid) return true;
    if(!syHasLocal()) return true;
    return (typeof SIG_READY!=="undefined" ? SIG_READY.catch(function(){}) : Promise.resolve()).then(function(){
      // ίδια μορφή με το «Αντίγραφο ασφαλείας», ώστε να γίνεται «Επαναφορά» κανονικά (οι φωτογραφίες δεν κινδυνεύουν: δεν σβήνονται ποτέ εδώ)
      var o = {app:"vlavologio", v:3, ts:syNow(), hist:HIST, ls:vlAllLS(), photos:[], note:"Αντίγραφο πριν τον πρώτο συγχρονισμό με το cloud"};
      return sySafePut("presync", {uid:uid, ts:o.ts, json:JSON.stringify(o)});
    });
  });
}
function syKeepLocal(kind, id, val){ return sySafeGet("conflicts").then(function(L){ L = Array.isArray(L) ? L : []; L.push({kind:kind, id:id, ts:syNow(), val:val}); return sySafePut("conflicts", L.slice(-200)); }); }

// ---- Ένωση τιμών (μόνο όταν άλλαξαν και στις δύο μεριές): λίστες ενώνονται ανά id, αντικείμενα ανά κλειδί ----
function syMerge(l, r){
  if(Array.isArray(l) && Array.isArray(r)){
    var key = function(x){ return x && typeof x==="object" && x.id!=null ? "i:"+x.id : "j:"+JSON.stringify(x); }, pos = {}, out = [];
    l.forEach(function(x){ var k = key(x); if(pos[k]==null){ pos[k] = out.length; out.push(x); } });
    r.forEach(function(x){ var k = key(x); if(pos[k]==null){ pos[k] = out.length; out.push(x); } else out[pos[k]] = x; });
    return out;
  }
  if(l && r && typeof l==="object" && typeof r==="object" && !Array.isArray(l) && !Array.isArray(r)){ var o = {}, k; for(k in l) o[k] = l[k]; for(k in r) o[k] = r[k]; return o; }
  return r;
}
function syMergeStr(lv, rv){ try{ return JSON.stringify(syMerge(JSON.parse(lv), JSON.parse(rv))); }catch(e){ return rv; } }

// ---- Εφαρμογή μιας εγγραφής από το cloud ----
function syApply(fb, st, d, first, out){
  var dev = accDevId();
  if(d.k==="h"){
    var id = d.id, idx = -1; for(var i=0;i<HIST.length;i++) if(HIST[i] && String(HIST[i].id)===String(id)){ idx = i; break; }
    if(d.del){
      if(!first && idx>=0){ var lh = syHv(HIST[idx]); if(lh!==st.h[id]) syKeepLocal("h", id, HIST[idx]); HIST.splice(idx, 1); out.hist = true; }
      if(!first) delete st.h[id];
      return Promise.resolve();
    }
    var obj; try{ obj = JSON.parse(d.j); }catch(e){ return Promise.resolve(); }
    if(!obj || obj.id==null) return Promise.resolve();
    var hs = syHv(obj);
    if(st.h[id]===hs) return Promise.resolve();
    if(idx<0){ HIST.push(obj); out.hist = true; out.n++; }
    else {
      var lhs = syHv(HIST[idx]);
      if(lhs!==hs){
        if(first && out.keepLocal){ st.h[id] = hs; return Promise.resolve(); }   // δεν έγινε αντίγραφο → κρατάμε το τοπικό
        if(lhs!==st.h[id]) syKeepLocal("h", id, HIST[idx]);
        HIST[idx] = obj; out.hist = true; out.n++;
      }
    }
    st.h[id] = hs; return Promise.resolve();
  }
  if(d.k==="ls"){
    var k = d.id; if(!syKeyOk(k)) return Promise.resolve();
    var lv = null; try{ lv = localStorage.getItem(k); }catch(e){}
    if(d.del){ if(!first && lv!=null && syH(lv)===st.ls[k]){ try{ localStorage.removeItem(k); out.ls = true; }catch(e){} } if(!first) delete st.ls[k]; return Promise.resolve(); }
    var rv = String(d.j||""), rh = syH(rv);
    if(st.ls[k]===rh) return Promise.resolve();
    if(lv!==rv){
      var nv = (lv==null || (!first && syH(lv)===st.ls[k])) ? rv : syMergeStr(lv, rv);   // άλλαξε και εδώ → ένωση
      if(nv!==lv){ try{ localStorage.setItem(k, nv); out.ls = true; out.n++; }catch(e){ out.err = "full"; return Promise.resolve(); } }
    }
    st.ls[k] = rh; return Promise.resolve();
  }
  if(d.k==="p"){
    var pid = d.id;
    if(d.del){ if(!first){ delete st.p[pid]; return pDel(pid); } return Promise.resolve(); }
    if(st.p[pid]) return Promise.resolve();
    return syPhotoGet(pid).then(function(have){
      if(have){ st.p[pid] = d.n||1; return; }
      var n = d.n||1, parts = [], i = 0;
      var next = function(){ if(i>=n) return Promise.resolve(); var j = i++; return fb.dataGet(st.uid, "p_"+sySafe(pid)+"~"+j).then(function(x){ parts[j] = x && x.j || ""; return next(); }); };
      out.ph++; syProg("📷 Λήψη φωτογραφίας "+out.ph);
      return next().then(function(){ var data = parts.join(""); if(data.indexOf("data:")!==0) return; return pPut({id:pid, hid:d.hid, ts:d.ts||syNow(), data:data}).then(function(){ st.p[pid] = n; out.n++; }); });
    });
  }
  return Promise.resolve();
}
function syPull(fb, st, first, out){
  var since = first ? 0 : Math.max(0, (st.seen||0) - 5000);
  return fb.dataSince(st.uid, since).then(function(L){
    var max = st.seen||0;
    return L.reduce(function(pr, x){ return pr.then(function(){ return syApply(fb, st, x.d, first, out).then(function(){ if(x.d.su && x.d.su>max) max = x.d.su; }); }); }, Promise.resolve()).then(function(){
      st.seen = max; SY.lastPull = syNow();
      if(out.hist) histSave();
    });
  });
}

// ---- Αποστολή αλλαγών ----
function syPush(fb, st){
  var dev = accDevId(), now = syNow(), ops = [], cur = {};
  HIST.forEach(function(h){
    if(!h || h.id==null) return; var id = String(h.id); cur[id] = 1; var hs = syHv(h); if(st.h[id]===hs) return;
    var j = JSON.stringify(h); if(j.length > SY_MAXJ){ var c = {}; for(var k in h) c[k] = h[k]; c.sig = ""; j = JSON.stringify(c); }   // σπάνιο: χωρίς υπογραφή αντί για τίποτα
    ops.push({w:{id:"h_"+sySafe(id), d:{k:"h", id:id, j:j, u:now, dev:dev}, ts:true}, done:function(){ st.h[id] = hs; }, sz:j.length});
  });
  // Προστασία: αν «χάθηκαν» ξαφνικά σχεδόν όλα (π.χ. χαλασμένη τοπική μνήμη), ΔΕΝ σβήνουμε τίποτα από το cloud.
  var goneH = Object.keys(st.h).filter(function(id){ return !cur[id]; });
  if(syMass(goneH.length, Object.keys(st.h).length)){ SY.warn = "h"; goneH = []; }
  goneH.forEach(function(id){ ops.push({w:{id:"h_"+sySafe(id), d:{k:"h", id:id, del:true, u:now, dev:dev}, ts:true}, done:function(){ delete st.h[id]; }, sz:100}); });
  SYNC_KEYS.forEach(function(k){
    var v = null; try{ v = localStorage.getItem(k); }catch(e){}
    if(v==null){ if(st.ls[k]) ops.push({w:{id:"ls_"+k, d:{k:"ls", id:k, del:true, u:now, dev:dev}, ts:true}, done:function(){ delete st.ls[k]; }, sz:100}); return; }
    var hs = syH(v); if(st.ls[k]===hs || v.length > SY_MAXJ) return;
    ops.push({w:{id:"ls_"+k, d:{k:"ls", id:k, j:v, u:now, dev:dev}, ts:true}, done:function(){ st.ls[k] = hs; }, sz:v.length});
  });
  // σε πακέτα ≤ ~3 MB / 400 εγγραφές (όριο Firestore 10 MB / 500)
  var batches = [], b = [], sz = 0;
  ops.forEach(function(o){ if(b.length && (sz + o.sz > 3e6 || b.length>=400)){ batches.push(b); b = []; sz = 0; } b.push(o); sz += o.sz; }); if(b.length) batches.push(b);
  var p = batches.reduce(function(pr, bt){ return pr.then(function(){ return fb.dataWrite(st.uid, bt.map(function(o){ return o.w; })).then(function(){ bt.forEach(function(o){ o.done(); }); sySet(st); }); }); }, Promise.resolve());
  // φωτογραφίες: μία-μία (κάθε μία σε κομμάτια)
  return p.then(function(){ return syPhotoIds(); }).then(function(ids){
    var have = {}; ids.forEach(function(id){ have[id] = 1; });
    var add = ids.filter(function(id){ return !st.p[id]; }), gone = Object.keys(st.p).filter(function(id){ return !have[id]; }), k = 0;
    if(syMass(gone.length, Object.keys(st.p).length)){ SY.warn = "p"; gone = []; }
    var up = add.reduce(function(pr, id){ return pr.then(function(){ return syPhotoGet(id).then(function(ph){
      if(!ph || typeof ph.data!=="string") return;
      k++; syProg("📷 Ανέβασμα φωτογραφίας "+k+"/"+add.length);
      var parts = []; for(var i=0;i<ph.data.length;i+=SY_PART) parts.push(ph.data.slice(i, i+SY_PART));
      var w = parts.map(function(x, i){ return {id:"p_"+sySafe(id)+"~"+i, d:{k:"pd", id:String(id), i:i, j:x, dev:dev}}; });
      w.push({id:"p_"+sySafe(id), d:{k:"p", id:String(id), hid:String(ph.hid||""), ts:ph.ts||now, n:parts.length, u:now, dev:dev}, ts:true});   // τα στοιχεία μπαίνουν τελευταία
      return fb.dataWrite(st.uid, w).then(function(){ st.p[id] = parts.length; sySet(st); });
    }); }); }, Promise.resolve());
    return up.then(function(){ return gone.reduce(function(pr, id){ return pr.then(function(){
      var n = st.p[id]||1, w = [{id:"p_"+sySafe(id), d:{k:"p", id:String(id), del:true, u:now, dev:dev}, ts:true}];
      for(var i=0;i<n;i++) w.push({id:"p_"+sySafe(id)+"~"+i, del:true});
      return fb.dataWrite(st.uid, w).then(function(){ delete st.p[id]; sySet(st); });
    }); }, Promise.resolve()); });
  });
}

// ---- Κύκλος συγχρονισμού ----
function syProg(t){ SY.prog = t; syPaint(); }
function syActive(){ var st = syGet(), a = accGet(); return !!(a && a.uid && st.uid===a.uid && st.on && accStatus(a)==="ok"); }
function sySchedule(ms, pull){ if(pull) SY.wantPull = true; clearTimeout(SY.t); SY.t = setTimeout(syRun, ms||0); }
function syRun(){
  if(!syActive() || !SY.load) return;
  if(SY.busy){ SY.again = true; return; }
  if(navigator.onLine===false){ SY.state = "offline"; syPaint(); return; }
  var st = syGet(); st.h = st.h||{}; st.ls = st.ls||{}; st.p = st.p||{};
  var first = !st.first, pull = first || SY.wantPull || (syNow() - SY.lastPull > 5*60e3);
  SY.busy = true; SY.again = false; SY.wantPull = false; SY.dirty = false; SY.state = "busy"; syPaint();
  var out = {n:0, ph:0, hist:false, ls:false, keepLocal:false}, fb;
  SY.load().then(function(f){ fb = f; if(typeof SIG_READY!=="undefined") return SIG_READY.catch(function(){}); })
    .then(function(){ if(first) return sySnapshot(st.uid).then(function(ok){ out.keepLocal = !ok; }); })
    .then(function(){ if(pull) return syPull(fb, st, first, out); })
    .then(function(){ sySet(st); return syPush(fb, st); })
    .then(function(){
      st.first = true; st.last = syNow(); sySet(st); SY.state = "ok"; SY.prog = ""; SY.retry = 0;
      if(out.ls){ try{ sessionStorage.setItem("ca_sync_msg", String(out.n)); }catch(e){} syReload(); }
      else if(out.n && typeof repToast==="function"){ repToast("☁️ Ήρθαν "+out.n+" αλλαγές από το cloud"); if(typeof histList==="function" && document.getElementById("histl")) histList(); }
    })
    .catch(function(e){
      SY.state = /permission/i.test((e && (e.code||e.message))||"") ? "denied" : "err"; SY.prog = ""; sySet(st);
      SY.retry = Math.min((SY.retry||0)+1, 5); clearTimeout(SY.t); SY.t = setTimeout(function(){ sySchedule(0, true); }, [0, 30e3, 120e3, 600e3, 1800e3, 3600e3][SY.retry]);
      if(window.console) console.warn("CheckAir sync:", e && (e.code||e.message||e));
    })
    .then(function(){ SY.busy = false; syPaint(); if(SY.again || SY.dirty) sySchedule(1500); });
}
// Νέα δεδομένα σε ρυθμίσεις/ατζέντα: τα modules τα κρατούν στη μνήμη, οπότε ξαναφορτώνουμε (όχι ενώ γράφει ο χρήστης)
function syReload(){
  var typing = function(){ var e = document.activeElement; return e && /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName); };
  if(!typing()) { location.reload(); return; }
  var go = function(){ if(!typing()){ document.removeEventListener("focusout", go2); location.reload(); } }, go2 = function(){ setTimeout(go, 300); };
  document.addEventListener("focusout", go2); document.addEventListener("visibilitychange", function(){ if(document.hidden) location.reload(); }, {once:true});
}
function syDirty(){ if(!syActive()) return; SY.dirty = true; sySchedule(4000); }
// Κάθε αλλαγή στα δεδομένα → συγχρονισμός λίγα δευτερόλεπτα μετά
var LS_set0 = LS.set; LS.set = function(k, v){ var r = LS_set0.call(LS, k, v); if(syKeyOk(k)) syDirty(); return r; };
var histSave1 = histSave; histSave = function(){ var r = histSave1.apply(this, arguments); syDirty(); return r; };
var pPut1 = pPut; pPut = function(o){ var r = pPut1(o); if(r && r.then) r.then(syDirty); return r; };
var pDel1 = pDel; pDel = function(id){ var r = pDel1(id); if(r && r.then) r.then(syDirty); return r; };

// ---- Σημείο σύνδεσης με τους λογαριασμούς (account.js → accSyncHook) ----
window.caSync = function(a, load){
  SY.a = a; SY.load = load;
  var st = syGet();
  if(st.uid && st.uid!==a.uid && st.on){ SY.state = "other"; syPaint(); return; }   // τα τοπικά δεδομένα ήταν άλλου λογαριασμού: ρωτάμε
  if(st.uid!==a.uid){ st = {uid:a.uid, email:a.email, on: SYNC_ASK ? null : true}; sySet(st); }
  if(st.on===null || st.on===undefined){ syAsk(); return; }
  if(st.on && (!SY.started || SY.state==="denied")){ SY.started = true; sySchedule(800, true); }
};
function syAsk(){
  if(document.getElementById("syask")) return;
  if(document.querySelector(".taov") || (document.getElementById("mov") && !document.getElementById("mov").hidden)){ clearTimeout(SY.askT); SY.askT = setTimeout(syAsk, 3000); return; }   // πρώτα τα άλλα παράθυρα
  var st0 = syGet(), a0 = accGet(); if(!a0 || st0.uid!==a0.uid || (st0.on!==null && st0.on!==undefined)) return;
  try{ if(sessionStorage.getItem("ca_sync_asked")) return; sessionStorage.setItem("ca_sync_asked", "1"); }catch(e){}
  var d = document.createElement("div"); d.id = "syask"; d.className = "taov";
  d.innerHTML = '<div class="tabox card" role="dialog" aria-modal="true" aria-labelledby="syh"><div class="tahd">'+(typeof mini==="function"?mini('protect'):'')+'<div><b id="syh">☁️ Αντίγραφο στο cloud</b><div class="small">Για να μη χαθεί τίποτα</div></div></div>'+
    '<div class="small" style="margin:6px 0 10px">Να κρατάμε αντίγραφο των <b>πελατών, επισκέψεων, φωτογραφιών, υπογραφών, ατζέντας και σημειώσεων</b> σου στον λογαριασμό σου; Αν χαθεί ή αλλάξεις κινητό, τα βρίσκεις όλα με τη σύνδεση.</div>'+
    '<ul class="small" style="margin:0 0 10px;padding-left:18px"><li>Τα βλέπεις <b>μόνο εσύ</b>.</li><li>Η εφαρμογή δουλεύει κανονικά και χωρίς internet· οι αλλαγές ανεβαίνουν μόλις συνδεθείς.</li><li>Πριν το πρώτο ανέβασμα κρατάμε και αντίγραφο στη συσκευή.</li><li>Το κλείνεις ή το σβήνεις όποτε θέλεις από το 👤 Λογαριασμός.</li></ul>'+
    '<button class="mini prim" id="sy_yes" style="width:100%;min-height:48px;font-size:16px">Ναι, ενεργοποίηση</button>'+
    '<button class="ledreset" id="sy_no" style="margin-top:10px">Όχι τώρα</button></div>';
  document.body.appendChild(d);
}
function sySetOn(on){
  var st = syGet(), a = accGet(); if(!a || !a.uid) return;
  if(on){ st = {uid:a.uid, email:a.email, on:true}; }   // νέα αρχή: ασφαλής ένωση σαν πρώτη φορά
  else { st = {uid:a.uid, email:a.email, on:false}; }
  sySet(st); SY.state = on ? "" : "off"; SY.started = on;
  if(on) sySchedule(200, true); syPaint();
}

// ---- Εξαγωγή από το cloud (και μετά τη λήξη) ----
function syDownload(o, fn){
  var j = JSON.stringify(o), blob = new Blob([j], {type:"application/json"});
  try{ var f = new File([blob], fn, {type:"application/json"}); if(navigator.canShare && navigator.canShare({files:[f]})) return navigator.share({files:[f], title:"CheckAir – αντίγραφο"}).catch(function(){}); }catch(x){}
  var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = fn; document.body.appendChild(a); a.click(); setTimeout(function(){ a.remove(); }, 500); return Promise.resolve();
}
function syDay(){ return new Date().toISOString().slice(0,10); }
function syCloudExport(msg){
  var a = accGet(); if(!a || !a.uid) return Promise.reject(new Error("out"));
  var say = function(t){ if(msg) msg.textContent = t; };
  say("Λήψη από το cloud…");
  return fbLoad().then(function(fb){ return fb.dataSince(a.uid, 0).then(function(L){
    var hist = [], ls = {}, ph = [], k = 0;
    L.forEach(function(x){ var d = x.d; if(d.del) return;
      if(d.k==="h"){ try{ hist.push(JSON.parse(d.j)); }catch(e){} }
      else if(d.k==="ls" && syKeyOk(d.id)) ls[d.id] = d.j;
      else if(d.k==="p") ph.push(d); });
    var photos = [];
    return ph.reduce(function(pr, d){ return pr.then(function(){ var n = d.n||1, parts = [], i = 0; k++; say("Λήψη φωτογραφίας "+k+"/"+ph.length+"…");
      var next = function(){ if(i>=n) return Promise.resolve(); var j = i++; return fb.dataGet(a.uid, "p_"+sySafe(d.id)+"~"+j).then(function(x){ parts[j] = x && x.j || ""; return next(); }); };
      return next().then(function(){ var data = parts.join(""); if(data.indexOf("data:")===0) photos.push({id:d.id, hid:d.hid, ts:d.ts, data:data}); }); }); }, Promise.resolve())
    .then(function(){
      // μαζί και ό,τι υπάρχει μόνο στη συσκευή (ίδιο id → κρατάμε της συσκευής)
      return (typeof bakBuild==="function" ? bakBuild() : Promise.resolve({hist:[], ls:{}, photos:[]})).then(function(loc){
        var ids = {}; (loc.hist||[]).forEach(function(h){ if(h && h.id!=null) ids[h.id] = 1; });
        var H = (loc.hist||[]).concat(hist.filter(function(h){ return h && !ids[h.id]; }));
        var LSo = {}; Object.keys(ls).forEach(function(k){ LSo[k] = ls[k]; }); Object.keys(loc.ls||{}).forEach(function(k){ LSo[k] = loc.ls[k]; });
        var pids = {}; (loc.photos||[]).forEach(function(p){ pids[p.id] = 1; });
        var P = (loc.photos||[]).concat(photos.filter(function(p){ return !pids[p.id]; }));
        LSo.vl_hist = JSON.stringify(H);
        say("✅ Έτοιμο: "+H.length+" επισκέψεις, "+P.length+" φωτογραφίες.");
        return syDownload({app:"vlavologio", v:3, ts:syNow(), hist:H, ls:LSo, photos:P}, "checkair-antigrafo-cloud-"+syDay()+".json");
      });
    });
  }); });
}
function caCloudExportBtn(){ var a = accGet(), st = syGet(); return a && a.uid && st.uid===a.uid && st.first ? '<button class="mini" id="ac_cexp" style="margin-top:8px">☁️ Εξαγωγή και από το cloud</button><div class="small" id="ac_cmsg" role="status" aria-live="polite"></div>' : ''; }
// Σβήσιμο του αντιγράφου cloud (τα δεδομένα στη συσκευή μένουν)
function syWipe(msg){
  var a = accGet(); if(!a || !a.uid) return Promise.resolve();
  if(msg) msg.textContent = "Σβήσιμο…";
  return fbLoad().then(function(fb){ return fb.dataSince(a.uid, 0).then(function(L){
    var w = []; L.forEach(function(x){ w.push({id:x.id, del:true}); if(x.d.k==="p") for(var i=0;i<(x.d.n||1);i++) w.push({id:x.id+"~"+i, del:true}); });
    var bs = []; for(var i=0;i<w.length;i+=400) bs.push(w.slice(i, i+400));
    return bs.reduce(function(pr, b){ return pr.then(function(){ return fb.dataWrite(a.uid, b); }); }, Promise.resolve()).then(function(){ return L.length; });
  }); }).then(function(n){ sySet({uid:a.uid, email:a.email, on:false}); SY.state = "off"; SY.started = false; syPaint(); if(msg) msg.textContent = "✅ Το αντίγραφο cloud σβήστηκε ("+n+" εγγραφές). Τα δεδομένα στη συσκευή έμειναν."; });
}

// ---- Πάνελ στο 👤 Λογαριασμός ----
function syStatusTxt(){
  var st = syGet(), a = accGet();
  if(SY.state==="other") return '<div class="pver warn">Τα δεδομένα αυτής της συσκευής είχαν αντίγραφο σε άλλο λογαριασμό ('+esc(st.email||"")+'). Θέλεις να τα ενώσεις με αυτόν τον λογαριασμό;</div>';
  if(!a || st.uid!==a.uid || !st.on) return '<div class="small">Ανενεργό. Πελάτες, επισκέψεις και φωτογραφίες είναι μόνο σε αυτή τη συσκευή.</div>';
  var nh = Object.keys(st.h||{}).length, np = Object.keys(st.p||{}).length, t = st.last ? new Date(st.last) : null;
  var when = t ? (t.toDateString()===new Date().toDateString() ? ("0"+t.getHours()).slice(-2)+":"+("0"+t.getMinutes()).slice(-2) : accDate(st.last)) : "";
  if(SY.state==="busy") return '<div class="pver">⏳ Συγχρονισμός…'+(SY.prog?' '+esc(SY.prog):'')+'</div>';
  if(navigator.onLine===false || SY.state==="offline") return '<div class="pver warn">📶 Χωρίς internet – οι αλλαγές ανεβαίνουν μόλις συνδεθείς.</div>';
  if(SY.state==="denied") return '<div class="pver warn">Δεν έγινε ο συγχρονισμός (η συνδρομή ή η συσκευή δεν είναι ενεργή).</div>';
  if(SY.state==="err") return '<div class="pver warn">Δεν έγινε ο συγχρονισμός – θα ξαναδοκιμάσει μόνο του.</div>';
  return '<div class="pver good">✅ '+(st.first ? 'Ενημερωμένο'+(when?' '+when:'')+' · '+nh+' επισκέψεις, '+np+' φωτογραφίες' : 'Ενεργό – ξεκινά…')+'</div>';
}
function caSyncPanel(){
  var st = syGet(), a = accGet(), on = a && st.uid===a.uid && st.on, other = SY.state==="other";
  setTimeout(function(){ sySafeGet("presync").then(function(s){ var b = document.getElementById("sy_pre"); if(b && s && a && s.uid===a.uid) b.hidden = false; }); }, 0);
  return '<details class="hx" id="sybox" style="margin-top:10px" open><summary>☁️ Αντίγραφο στο cloud</summary><div id="sy_st">'+syStatusTxt()+'</div>'+
    '<div class="scbtns" style="margin-top:8px">'+
      (other ? '<button class="mini prim" id="sy_join">Ένωση με αυτόν τον λογαριασμό</button><button class="mini" id="sy_offx">Όχι</button>'
        : on ? '<button class="mini" id="sy_now">🔄 Συγχρονισμός τώρα</button><button class="mini" id="sy_off">Απενεργοποίηση</button>'
        : '<button class="mini prim" id="sy_on">Ενεργοποίηση</button>')+
    '</div>'+
    '<button class="mini" id="sy_pre" hidden style="display:block;width:100%;min-height:44px;margin-top:8px;white-space:normal">⬇️ Αρχείο: τα δεδομένα πριν το cloud</button>'+
    (!other && a && st.uid===a.uid && (st.first || st.on===false) ? '<button class="ledreset" id="sy_wipe" style="margin-top:8px;color:#b91c1c">Σβήσιμο του αντιγράφου από το cloud</button>' : '')+
    '<div class="small" id="sy_msg" role="status" aria-live="polite" style="margin-top:6px"></div></details>';
}
function syPaint(){ var e = document.getElementById("sy_st"); if(e) e.innerHTML = syStatusTxt(); }
var SY_WIPE_ARMED = 0;
document.addEventListener("click", function(e){
  var b = e.target.closest("#sy_yes,#sy_no,#sy_on,#sy_off,#sy_now,#sy_join,#sy_offx,#sy_pre,#sy_wipe,#ac_cexp"); if(!b) return;
  var m = document.getElementById("sy_msg"), refresh = function(){ var box = document.getElementById("sybox"); if(box){ var d = document.createElement("div"); d.innerHTML = caSyncPanel(); box.replaceWith(d.firstChild); } };
  if(b.id==="sy_yes" || b.id==="sy_no"){ var ov = document.getElementById("syask"); if(ov) ov.remove(); sySetOn(b.id==="sy_yes"); if(b.id==="sy_yes" && typeof repToast==="function") repToast("☁️ Το αντίγραφο cloud ενεργοποιήθηκε"); return; }
  if(b.id==="sy_on" || b.id==="sy_join"){ SY.state = ""; sySetOn(true); refresh(); return; }
  if(b.id==="sy_off" || b.id==="sy_offx"){ SY.state = ""; sySetOn(false); refresh(); return; }
  if(b.id==="sy_now"){ sySchedule(0, true); return; }
  if(b.id==="sy_pre"){ sySafeGet("presync").then(function(s){ if(!s) return; sySafeGet("conflicts").then(function(c){ var o = JSON.parse(s.json); if(c && c.length) o.conflicts = c; syDownload(o, "checkair-prin-to-cloud-"+new Date(s.ts).toISOString().slice(0,10)+".json"); }); }); return; }
  if(b.id==="sy_wipe"){
    if(Date.now() - SY_WIPE_ARMED > 6000){ SY_WIPE_ARMED = Date.now(); if(m) m.textContent = "Πάτα ξανά για να σβηστεί το αντίγραφο από το cloud. Τα δεδομένα στη συσκευή μένουν."; return; }
    b.disabled = true; syWipe(m).catch(function(){ if(m) m.textContent = "Δεν έγινε – χρειάζεται internet. Δοκίμασε ξανά."; }).then(function(){ b.disabled = false; setTimeout(refresh, 2500); }); return;
  }
  if(b.id==="ac_cexp"){ var cm = document.getElementById("ac_cmsg"); b.disabled = true; syCloudExport(cm).catch(function(){ if(cm) cm.textContent = "Δεν έγινε – χρειάζεται internet. Δοκίμασε ξανά."; }).then(function(){ b.disabled = false; }); return; }
});
window.addEventListener("online", function(){ if(syActive()) sySchedule(500, true); });
window.addEventListener("offline", function(){ if(syActive()){ SY.state = "offline"; syPaint(); } });
document.addEventListener("visibilitychange", function(){ if(!syActive()) return; if(document.hidden){ if(SY.dirty) sySchedule(0); } else if(syNow() - SY.lastPull > 5*60e3) sySchedule(500, true); });
setInterval(function(){ if(syActive() && SY.dirty && !SY.busy) sySchedule(0); }, 30000);
setTimeout(function(){ var n = null; try{ n = sessionStorage.getItem("ca_sync_msg"); sessionStorage.removeItem("ca_sync_msg"); }catch(e){} if(n && typeof repToast==="function") repToast("☁️ Τα δεδομένα σου ήρθαν από το cloud"); }, 1500);
if(window.__accTest) window.__sync = {get:syGet, run:function(){ sySchedule(0, true); }, state:function(){ return SY; }};   // μόνο για αυτόματες δοκιμές
