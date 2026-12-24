// ===================== CheckAir – λογαριασμοί (Firebase): σύνδεση, «ενεργό έως», 1 συσκευή =====================
// Αντικαθιστά το access.js όταν το firebase_config.js είναι συμπληρωμένο (FIREBASE_READY) – το build διαλέγει μόνο του.
// • Σύνδεση με email/κωδικό ή Google (Firebase Auth).
// • Κάθε λογαριασμός έχει «Ενεργό έως» (users/{uid}.activeUntil). Το βάζει ΜΟΝΟ ο ιδιοκτήτης (Διαχείριση).
// • Η εφαρμογή κλειδώνει ΑΜΕΣΩΣ μόλις περάσει η ημερομηνία – και χωρίς internet (κρατάμε την ημερομηνία στη συσκευή).
// • 1 ενεργή συσκευή ανά λογαριασμό. Μεταφορά σε νέα συσκευή με κωδικό που πάει στο email του λογαριασμού.
// • Μετά τη λήξη ο χρήστης μπορεί μόνο να εξάγει τα δικά του δεδομένα (αντίγραφο).
// Τα δεδομένα του χρήστη (πελάτες, ατζέντα…) μένουν στη συσκευή· αντίγραφο στο cloud (αν το ενεργοποιήσει) από το sync.js μέσω accSyncHook().
var ACC_ON = true, ACC_FB = true, ACC_SHARED = "";
var ACC_KEY = "ca_acc", ACC_DEV_KEY = "ca_dev";   // όχι «vl_»: έτσι δεν μπαίνουν στα αντίγραφα που στέλνονται σε συνεργάτες
var ACC_WARN_DAYS = [7, 1];
var FB_REGION = "europe-west1";                   // ίδια περιοχή με τις Cloud Functions (firebase/functions/index.js)
var FB_SDK = "13.5.1";                             // Firebase JS SDK· φορτώνεται από www.gstatic.com μόνο όταν υπάρχει internet                        // υπενθύμιση στην εφαρμογή από 7 ημέρες πριν, πιο έντονη την τελευταία ημέρα

// ---- Στοιχεία συνδρομής & πληρωμής (ίδια με πριν· αλλάζουν μόνο εδώ) ----
var PAY = {
  month: "4,99 €", year: "39,99 €",
  iban: "",                    // π.χ. "GR.. .... ...." – αν μείνει κενό, τα στοιχεία πληρωμής στέλνονται με email
  holder: "ΚΑΛΥΒΑΣ ΠΕΤΡΟΣ",
  email: "kalivaspetros@hotmail.com"   // προσωρινά, μέχρι να ενεργοποιηθεί το info@checkair.gr
};
function accMail(subj, lines){ return "mailto:"+PAY.email+"?subject="+encodeURIComponent("CheckAir – "+subj)+"&body="+encodeURIComponent(lines.join("\n")); }
function accMailBtn(subj, lines, label){ return '<a class="mini prim" href="'+accMail(subj, lines)+'">✉️ '+(label||"Στείλε email")+'</a>'; }

// ---- Τοπική μνήμη (για χρήση χωρίς internet) ----
// {uid, email, name, until(ms), dev(συσκευή στον server), devName, off, admin, at, mine(ήταν κάποτε αυτή η συσκευή), kicked, out}
function accGet(){ try{ return JSON.parse(localStorage.getItem(ACC_KEY)||"null"); }catch(e){ return null; } }
function accSet(a){ try{ if(a) localStorage.setItem(ACC_KEY, JSON.stringify(a)); else localStorage.removeItem(ACC_KEY); }catch(e){} }
function accDevId(){
  var d = ""; try{ d = localStorage.getItem(ACC_DEV_KEY)||""; }catch(e){}
  if(!d){ d = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now().toString(36)+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2)); try{ localStorage.setItem(ACC_DEV_KEY, d); }catch(e){} }
  return d;
}
function accDevName(){
  var u = navigator.userAgent||"";
  var os = /Android/.test(u) ? "Android" : /iPhone|iPod/.test(u) ? "iPhone" : /iPad|Macintosh.*Mobile/.test(u) ? "iPad" : /Windows/.test(u) ? "Windows" : /Mac OS/.test(u) ? "Mac" : /Linux/.test(u) ? "Linux" : "Συσκευή";
  var br = /SamsungBrowser/.test(u) ? "Samsung Internet" : /Edg\//.test(u) ? "Edge" : /Firefox|FxiOS/.test(u) ? "Firefox" : /CriOS|Chrome/.test(u) ? "Chrome" : /Safari/.test(u) ? "Safari" : "";
  return os+(br?" · "+br:"");
}
function accDate(ms){ if(!ms) return ""; var d = new Date(ms); return ("0"+d.getDate()).slice(-2)+"/"+("0"+(d.getMonth()+1)).slice(-2)+"/"+d.getFullYear(); }
function accDaysLeft(a){ if(!a || !a.until) return null; var t = new Date(); t.setHours(0,0,0,0); var e = new Date(a.until); e.setHours(0,0,0,0); return Math.round((e - t)/864e5); }
function accStatus(a){
  if(!a || !a.uid || a.out) return "out";
  if(a.off) return "off";
  if(a.dev && a.dev!==accDevId()) return "moved";
  if(!a.until) return "pending";
  if(Date.now() > a.until) return "exp";
  if(!a.dev) return "claim";
  return "ok";
}
function accTestSkip(){ return navigator.webdriver && !window.__accTest; }
function accNeeded(){ return ACC_ON && !accTestSkip() && accStatus(accGet())!=="ok"; }

// ---- Firebase: φορτώνεται μόνο όταν υπάρχει internet· όλα περνούν από αυτό το μικρό «κέλυφος» ----
var FBP = null;
function fbLoad(){
  if(window.__fbMock) return Promise.resolve(window.__fbMock);      // για δοκιμές
  if(FBP) return FBP;
  if(typeof FIREBASE_CONFIG==="undefined" || !FIREBASE_READY) return Promise.reject(new Error("noconfig"));
  var u = "https://www.gstatic.com/firebasejs/"+FB_SDK+"/firebase-";
  FBP = Promise.all([import(u+"app.js"), import(u+"auth.js"), import(u+"firestore.js"), import(u+"functions.js")]).then(function(m){
    var A = m[0], Au = m[1], F = m[2], Fn = m[3];
    var app = A.initializeApp(FIREBASE_CONFIG);
    var auth = Au.initializeAuth(app, {persistence:[Au.indexedDBLocalPersistence, Au.browserLocalPersistence], popupRedirectResolver: Au.browserPopupRedirectResolver});
    auth.languageCode = "el";
    // Firestore με μόνιμη τοπική μνήμη (IndexedDB): οι αλλαγές που γίνονται χωρίς internet μένουν στην ουρά και ανεβαίνουν αργότερα.
    var db; try{ db = F.initializeFirestore(app, {localCache: F.persistentLocalCache({tabManager: F.persistentMultipleTabManager()})}); }catch(x){ db = F.getFirestore(app); }
    var fns = Fn.getFunctions(app, FB_REGION);
    var dcol = function(uid){ return F.collection(db, "users", uid, "data"); };
    var dconv = function(s){ var d = s.data()||{}; if(d.su && d.su.toMillis) d.su = d.su.toMillis(); return {id:s.id, d:d}; };
    var conv = function(d){ d = d||{}; return {email:d.email||"", name:d.name||"", until: d.activeUntil && d.activeUntil.toMillis ? d.activeUntil.toMillis() : 0, deviceId:d.deviceId||"", deviceName:d.deviceName||"", disabled:!!d.disabled, note:d.note||"", xfer:d.xfer||null, created: d.createdAt && d.createdAt.toMillis ? d.createdAt.toMillis() : 0}; };
    return {
      onUser: function(cb){ return Au.onAuthStateChanged(auth, function(x){ cb(x ? {uid:x.uid, email:x.email||"", name:x.displayName||""} : null); }); },
      signInEmail: function(e, p){ return Au.signInWithEmailAndPassword(auth, e, p); },
      signUpEmail: function(e, p, n){ return Au.createUserWithEmailAndPassword(auth, e, p).then(function(c){ return Au.updateProfile(c.user, {displayName:n}).catch(function(){}).then(function(){ return Au.sendEmailVerification(c.user).catch(function(){}); }); }); },
      signInGoogle: function(){ var p = new Au.GoogleAuthProvider(); p.setCustomParameters({prompt:"select_account"});
        return Au.signInWithPopup(auth, p).catch(function(err){ if(err && /popup-blocked|operation-not-supported|cancelled-popup/.test(err.code||"")) return Au.signInWithRedirect(auth, p); throw err; }); },
      resetPw: function(e){ return Au.sendPasswordResetEmail(auth, e); },
      signOut: function(){ return Au.signOut(auth); },
      watchMe: function(uid, cb, onErr){ return F.onSnapshot(F.doc(db, "users", uid), function(s){ cb(s.exists() ? conv(s.data()) : null); }, onErr||function(){}); },
      createMe: function(uid, o){ var d = {email:o.email, name:o.name||"", createdAt:F.serverTimestamp()};
      // Απόδειξη αποδοχής: ποια έκδοση όρων δέχτηκε και πότε, και η δήλωση επαγγελματία (όταν πατήθηκε το τικ).
      if(o.terms){ d.terms = o.terms; d.termsAt = F.serverTimestamp(); } if(o.pro) d.pro = true;
      return F.setDoc(F.doc(db, "users", uid), d); },
      isAdmin: function(uid){ return F.getDoc(F.doc(db, "admins", uid)).then(function(s){ return s.exists(); }); },
      call: function(name, data){ return Fn.httpsCallable(fns, name)(data||{}).then(function(r){ return r.data; }); },
      listUsers: function(){ return F.getDocs(F.query(F.collection(db, "users"), F.orderBy("email"))).then(function(q){ return q.docs.map(function(s){ var o = conv(s.data()); o.id = s.id; return o; }); }); },
      updateUser: function(id, p){ var o = {};
        Object.keys(p).forEach(function(k){ if(k==="until") o.activeUntil = p.until ? F.Timestamp.fromMillis(p.until) : F.deleteField(); else o[k] = p[k]; });
        return F.updateDoc(F.doc(db, "users", id), o); },
      listAlerts: function(){ return F.getDocs(F.query(F.collection(db, "alerts"), F.where("seen", "==", false))).then(function(q){ return q.docs.map(function(s){ var d = s.data(); return {id:s.id, email:d.email||"", n:d.n||0, month:d.month||""}; }); }); },
      ackAlert: function(id){ return F.updateDoc(F.doc(db, "alerts", id), {seen:true}); },
      // ---- Αντίγραφο στο cloud (sync.js): users/{uid}/data/{id} ----
      // list: [{id, d:{...}, ts:true → d.su = ώρα server}] ή [{id, del:true}] για σβήσιμο εγγράφου
      dataWrite: function(uid, list){ var b = F.writeBatch(db);
        list.forEach(function(x){ var r = F.doc(dcol(uid), x.id); if(x.del) b.delete(r); else { var d = Object.assign({}, x.d); if(x.ts) d.su = F.serverTimestamp(); b.set(r, d); } });
        return b.commit(); },
      dataSince: function(uid, ms){ return F.getDocs(F.query(dcol(uid), F.where("su", ">", F.Timestamp.fromMillis(Math.max(0, ms||0))), F.orderBy("su"))).then(function(q){ return q.docs.map(dconv); }); },
      dataGet: function(uid, id){ return F.getDoc(F.doc(dcol(uid), id)).then(function(s){ return s.exists() ? dconv(s).d : null; }); }
    };
  });
  FBP.catch(function(){ FBP = null; });
  return FBP;
}
function accErr(e){
  var c = (e && (e.code||e.message))||"";
  return /invalid-credential|wrong-password|user-not-found|invalid-login/.test(c) ? "Λάθος email ή κωδικός."
    : /email-already-in-use/.test(c) ? "Υπάρχει ήδη λογαριασμός με αυτό το email. Πάτα «Σύνδεση»."
    : /weak-password/.test(c) ? "Ο κωδικός θέλει τουλάχιστον 8 χαρακτήρες."
    : /invalid-email/.test(c) ? "Γράψε σωστό email."
    : /too-many-requests|resource-exhausted/.test(c) ? "Πολλές προσπάθειες – δοκίμασε σε λίγα λεπτά."
    : /network|unavailable|noconfig|Failed to fetch|import/.test(c) ? "Χρειάζεται internet. Δοκίμασε ξανά."
    : /popup-closed|cancelled/.test(c) ? ""
    : "Κάτι δεν πήγε καλά. Δοκίμασε ξανά.";
}

// ---- Σύνδεση με τον server (όταν υπάρχει internet) ----
var ACC_UNSUB = null, ACC_CLAIMING = false, ACC_NEWNAME = "", ACC_CREATING = false, ACC_STARTED = false;
function accStart(){
  if(!ACC_ON || ACC_STARTED || accTestSkip()) return;
  if(navigator.onLine===false){ window.addEventListener("online", accStart, {once:true}); return; }
  ACC_STARTED = true;
  fbLoad().then(function(fb){
    fb.onUser(function(u){
      if(ACC_UNSUB){ try{ ACC_UNSUB(); }catch(x){} ACC_UNSUB = null; }
      var a = accGet();
      if(u && a && a.out){ fb.signOut().catch(function(){}); return; }                     // αποσύνδεση που έγινε χωρίς internet
      if(!u){ if(a && a.uid){ accSet(a.kicked ? {kicked:1, email:a.email} : null); } accRender(); return; }
      ACC_UNSUB = fb.watchMe(u.uid, function(d){
        if(!d){ if(!ACC_CREATING){ ACC_CREATING = true; fb.createMe(u.uid, {email:u.email, name:u.name||ACC_NEWNAME, terms:(typeof TERMS_VER!=="undefined" ? TERMS_VER : ""), pro:LS.get("ca_pro", false)===true}).catch(function(){}).then(function(){ ACC_CREATING = false; }); } return; }
        var p = accGet()||{}, me = accDevId(), same = p.uid===u.uid;
        var wasMine = same && (p.mine || p.dev===me);
        var a2 = {uid:u.uid, email:u.email||d.email, name:d.name||u.name||"", until:d.until||0, dev:d.deviceId||"", devName:d.deviceName||"", off:d.disabled, admin: same ? !!p.admin : false, at:Date.now(), mine: d.deviceId===me || wasMine};
        if(wasMine && a2.dev && a2.dev!==me){                                                    // μεταφέρθηκε σε άλλη συσκευή → αυτή αποσυνδέεται
          accSet({kicked:1, email:a2.email}); fb.signOut().catch(function(){}); accRender(); return;
        }
        accSet(a2);
        if(!a2.dev && !a2.off) accClaim(fb);
        accRender();
        accSyncHook(a2);
      }, function(){ accRender(); });
      fb.isAdmin(u.uid).then(function(x){ var a = accGet(); if(a && a.uid===u.uid && a.admin!==x){ a.admin = x; accSet(a); } }).catch(function(){});
    });
  }).catch(function(){ ACC_STARTED = false; accRender(); });
}
function accClaim(fb){
  if(ACC_CLAIMING) return; ACC_CLAIMING = true;
  fb.call("claimDevice", {deviceId:accDevId(), deviceName:accDevName()}).catch(function(){}).then(function(){ ACC_CLAIMING = false; });
}
// Άγκιστρο για τον μελλοντικό συγχρονισμό δεδομένων στο cloud: καλείται κάθε φορά που ενημερώνεται ο λογαριασμός.
// Οι κανόνες του Firestore ήδη επιτρέπουν users/{uid}/data/* μόνο σε ενεργό λογαριασμό και μόνο από την ενεργή συσκευή.
function accSyncHook(a){ if(typeof window.caSync==="function" && accStatus(a)==="ok") try{ window.caSync(a, fbLoad); }catch(e){} }

// ---- Οθόνες ----
function accHd(t, s){ return '<div class="tahd">'+(typeof mini==="function"?mini('protect'):'')+'<div><b id="acch">'+t+'</b><div class="small">'+s+'</div></div></div>'; }
function accBig(id, label, prim){ return '<button class="mini'+(prim?' prim':'')+'" id="'+id+'" style="width:100%;min-height:48px;margin-top:8px;font-size:16px">'+label+'</button>'; }
function accMsgBox(){ return '<div class="small acmsg" id="ac_msg" role="status" aria-live="polite"></div>'; }
function accOfflineNote(){ return navigator.onLine===false ? '<div class="pver warn" style="margin-top:8px">📶 Δεν υπάρχει internet. Η σύνδεση χρειάζεται internet μία φορά.</div>' : ''; }
function accHasData(){ try{ return (typeof HIST!=="undefined" && HIST.length>0) || !!localStorage.getItem("vl_notes") || !!localStorage.getItem("vl_agenda"); }catch(e){ return false; } }
function accExportBox(){
  var cl = typeof caCloudExportBtn==="function" ? caCloudExportBtn() : '';
  return '<div class="accwait"><b>⬇️ Τα δεδομένα σου</b><div class="small">Πελάτες, επισκέψεις, φωτογραφίες και σημειώσεις '+(cl ? 'μένουν στη συσκευή και στο αντίγραφο cloud σου' : 'είναι μόνο σε αυτή τη συσκευή')+' και δεν σβήνονται. Μπορείς να κρατήσεις αντίγραφο όποτε θέλεις.</div>'+
    '<button class="mini" id="ac_export">⬇️ Εξαγωγή των δεδομένων μου</button>'+cl+'</div>';
}
function accPayHtml(){
  var a = accGet()||{};
  var mail = accMail("Συνδρομή", ["Γεια σας,", "", "Θέλω να ενεργοποιήσω / ανανεώσω τη συνδρομή μου στο CheckAir.", "", "Email λογαριασμού: "+(a.email||""), "Ονοματεπώνυμο: "+(a.name||""), "Συνδρομή: μηνιαία "+PAY.month+" / ετήσια "+PAY.year+" (σβήσε όποια δεν θέλεις)", "Για εταιρεία (πολλοί τεχνικοί): γράψε πόσους", "", "Ευχαριστώ"]);
  return '<div class="accpay"><div class="accprice"><div><b>'+PAY.month+'</b><small>τον μήνα</small></div><div class="best"><b>'+PAY.year+'</b><small>τον χρόνο · 2 μήνες δώρο</small></div></div>'+
    '<ol class="accsteps"><li>Πάτα <b>«Στείλε email»</b> – το μήνυμα είναι έτοιμο, διάλεξε μόνο μηνιαία ή ετήσια.</li>'+
    '<li>Σου απαντάμε με τα <b>στοιχεία πληρωμής</b> (IRIS ή κατάθεση)'+(PAY.iban?' – ή κατάθεσε απευθείας στο IBAN <b class="accib">'+esc(PAY.iban)+'</b> ('+esc(PAY.holder)+') με αιτιολογία <b>CheckAir '+esc(a.email||"")+'</b>':'')+'.</li>'+
    '<li>Μόλις φανεί η πληρωμή, ενεργοποιούμε <b>την ίδια μέρα</b> και σου στέλνουμε απόδειξη. Η εφαρμογή ανοίγει μόνη της.</li></ol>'+
    '<div class="scbtns"><a class="mini prim" href="'+mail+'">✉️ Στείλε email</a></div>'+
    '<div class="small" style="margin-top:6px">Η συνδρομή δεν ανανεώνεται αυτόματα – αν δεν πληρώσεις, απλώς λήγει. Για εταιρείες με πολλούς τεχνικούς υπάρχει ξεχωριστή τιμή.</div></div>';
}
var ACC_XFER_SENT = 0;
function accScreen(mode){
  var a = accGet()||{}, out = '<button class="ledreset" id="ac_out2" style="margin-top:12px">Αποσύνδεση</button>';
  if(mode==="out" || mode==="signup" || mode==="reset"){
    var kicked = a.kicked ? '<div class="pver warn">Ο λογαριασμός σου ('+esc(a.email||"")+') μεταφέρθηκε σε άλλη συσκευή, οπότε εδώ αποσυνδέθηκες. Αν το θέλεις πάλι εδώ, συνδέσου και επιβεβαίωσε τη μεταφορά.</div>' : '';
    var em = '<label>Email<input id="ac_e" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" value="'+esc(a.email||"")+'" placeholder="το email σου"></label>';
    if(mode==="reset") return accHd("Νέος κωδικός", "Θα σου στείλουμε σύνδεσμο στο email")+em+accMsgBox()+accBig("ac_reset", "Στείλε μου σύνδεσμο", true)+'<button class="ledreset" id="ac_tologin" style="margin-top:10px">← Πίσω στη σύνδεση</button>';
    var su = mode==="signup";
    return accHd(su ? "Νέος λογαριασμός" : "Είσοδος στο CheckAir", su ? "Με email ή με Google" : "Με τον λογαριασμό σου")+kicked+accOfflineNote()+
      '<button class="mini acgbtn" id="ac_google"><span class="acg" aria-hidden="true">G</span>'+(su?"Λογαριασμός":"Σύνδεση")+' με Google</button>'+
      '<div class="acor"><span>ή με email</span></div>'+
      (su ? '<label>Ονοματεπώνυμο<input id="ac_n" autocomplete="name" placeholder="π.χ. Γιώργος Παπαδόπουλος"></label>' : '')+em+
      '<label>Κωδικός'+(su?' <span class="small">(τουλάχιστον 8 χαρακτήρες)</span>':'')+'<input id="ac_p" type="password" autocomplete="'+(su?'new-password':'current-password')+'" autocapitalize="none"></label>'+
      (su ? '<label class="acpro"><input type="checkbox" id="ac_pro"><span>Είμαι επαγγελματίας τεχνικός και χρησιμοποιώ το CheckAir για τη δουλειά μου.</span></label>' : '')+
      accMsgBox()+accBig(su ? "ac_signup" : "ac_login", su ? "Δημιουργία λογαριασμού" : "Σύνδεση", true)+
      (su ? '<div class="small" style="margin-top:8px">Με τη δημιουργία αποδέχεσαι τους <a href="terms.html" target="_blank" rel="noopener">Όρους χρήσης</a> και την <a href="privacy.html" target="_blank" rel="noopener">Πολιτική απορρήτου</a>. Κρατάμε μόνο email, όνομα και ημερομηνία συνδρομής'+(typeof SYNC_ON!=="undefined" && SYNC_ON ? ' – και αντίγραφο των δεδομένων σου στο cloud, μόνο αν το ενεργοποιήσεις' : '')+'.</div><button class="ledreset" id="ac_tologin" style="margin-top:10px">Έχω ήδη λογαριασμό → Σύνδεση</button>'
          : '<div class="acrow"><button class="ledreset" id="ac_tosignup">Νέος λογαριασμός</button><button class="ledreset" id="ac_toreset">Ξέχασα τον κωδικό</button></div>')+
      (accHasData() ? accExportBox() : '');
  }
  if(mode==="pending") return accHd("Ο λογαριασμός σου είναι έτοιμος", esc(a.email||"")+" · μένει η ενεργοποίηση")+
    '<div class="small" style="margin-bottom:8px">Για να ανοίξει η εφαρμογή, ενεργοποιούμε τη συνδρομή σου μόλις πληρώσεις.</div>'+accPayHtml()+
    accMsgBox()+accBig("ac_recheck", "🔄 Έλεγχος ξανά")+(accHasData() ? accExportBox() : '')+out;
  if(mode==="exp") return accHd("Η πρόσβασή σου έληξε", "Έληξε στις "+accDate(a.until)+" · "+esc(a.email||""))+
    '<div class="small" style="margin-bottom:8px">Ανανέωσε τη συνδρομή για να συνεχίσεις. Μέχρι τότε μπορείς μόνο να εξάγεις τα δεδομένα σου.</div>'+accPayHtml()+
    accMsgBox()+accBig("ac_recheck", "🔄 Πλήρωσα – έλεγχος ξανά")+accExportBox()+out;
  if(mode==="off") return accHd("Ο λογαριασμός είναι απενεργοποιημένος", esc(a.email||""))+
    '<div class="small">Για οποιαδήποτε απορία στείλε μας email.</div><div class="scbtns" style="margin-top:8px">'+accMailBtn("Λογαριασμός", ["Γεια σας,", "", "Ο λογαριασμός μου ("+(a.email||"")+") εμφανίζεται απενεργοποιημένος.", "", "Ευχαριστώ"])+'</div>'+accExportBox()+out;
  if(mode==="moved") return accHd("Ο λογαριασμός είναι ενεργός σε άλλη συσκευή", esc(a.email||""))+
    '<div class="pver">📱 Ενεργή συσκευή τώρα: <b>'+esc(a.devName||"άλλη συσκευή")+'</b></div>'+
    '<div class="small" style="margin:8px 0">Η συνδρομή ισχύει για <b>1 συσκευή</b>. Θέλεις να τη μεταφέρεις εδώ; Θα σου στείλουμε κωδικό στο email για επιβεβαίωση και η άλλη συσκευή θα αποσυνδεθεί.</div>'+
    accMsgBox()+accBig("ac_xsend", "Ναι, μεταφορά εδώ", true)+accBig("ac_out2", "Όχι, αποσύνδεση")+(accHasData() ? accExportBox() : '');
  if(mode==="xfer") return accHd("Επιβεβαίωση μεταφοράς", "Στείλαμε 6ψήφιο κωδικό στο "+esc(a.email||""))+
    '<label>Κωδικός από το email<input id="ac_x" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" style="font-size:22px;letter-spacing:6px;text-align:center"></label>'+
    accMsgBox()+accBig("ac_xok", "Επιβεβαίωση", true)+
    '<div class="small" style="margin-top:8px">Δεν ήρθε; Δες και στα ανεπιθύμητα. Ο κωδικός ισχύει 15 λεπτά.</div>'+
    '<div class="acrow"><button class="ledreset" id="ac_xsend">Στείλε νέο κωδικό</button><button class="ledreset" id="ac_out2">Ακύρωση</button></div>';
  // claim: μόλις συνδέθηκε, περιμένουμε να «δεθεί» η συσκευή
  return accHd("Σύνδεση συσκευής…", esc(a.email||""))+accOfflineNote()+'<div class="small">Ένα λεπτό – ετοιμάζουμε τον λογαριασμό σε αυτή τη συσκευή.</div>'+accMsgBox()+accBig("ac_recheck", "🔄 Δοκίμασε ξανά")+out;
}
function accShow(mode){
  if(!ACC_ON || accTestSkip()) return;
  var st = accStatus(accGet());
  if(!mode){ if(st==="ok") return; mode = st; }
  var cur = document.getElementById("accask");
  if(cur && cur.getAttribute("data-mode")===mode) return;
  if(cur) cur.remove();
  var d = document.createElement("div"); d.id = "accask"; d.className = "taov"; d.setAttribute("data-mode", mode);
  d.innerHTML = '<div class="tabox card" role="dialog" aria-modal="true" aria-labelledby="acch">'+accScreen(mode)+'</div>';
  document.body.appendChild(d);
  setTimeout(function(){ var f = d.querySelector("input"); if(f && !f.value && !("ontouchstart" in window)) try{ f.focus({preventScroll:true}); }catch(x){} }, 350);
  accStart();
}
function accDone(){ var d = document.getElementById("accask"); if(d) d.remove(); accBar(); if(typeof techAskShow==="function") setTimeout(techAskShow, 250); }
// Ξαναζωγραφίζει ό,τι χρειάζεται όταν αλλάξει κάτι (server, ώρα, σύνδεση)
function accRender(){
  if(!ACC_ON || accTestSkip()) return;
  if(typeof termsOk==="function" && !termsOk()) return;     // πρώτα οι όροι – μετά καλεί techAskShow → accShow
  var st = accStatus(accGet()), cur = document.getElementById("accask");
  if(st==="ok"){ if(cur) accDone(); else accBar(); return; }
  if(cur && cur.getAttribute("data-mode")==="xfer" && st==="moved") return;   // ο χρήστης γράφει τον κωδικό
  if(cur && /^(signup|reset)$/.test(cur.getAttribute("data-mode")) && st==="out") return;
  var b = document.getElementById("accbar"); if(b) b.remove();
  if(typeof movClose==="function" && !cur) movClose();
  accShow(st);
}
// Κλείδωμα τη στιγμή της λήξης, και χωρίς internet
function accTick(){ if(!ACC_ON || accTestSkip()) return; var st = accStatus(accGet()), cur = document.getElementById("accask"); if((st!=="ok") !== !!cur) accRender(); }

// ---- Υπενθύμιση πριν τη λήξη (7 ημέρες και τελευταία ημέρα) ----
function accBar(){
  var a = accGet(), n = accDaysLeft(a), old = document.getElementById("accbar"); if(old) old.remove();
  if(!ACC_ON || accStatus(a)!=="ok" || n===null || n > ACC_WARN_DAYS[0] || n < 0) return;
  var key = "ca_bar_"+(n<=ACC_WARN_DAYS[1] ? "last" : "week")+"_"+a.until;
  try{ if(sessionStorage.getItem(key)) return; }catch(e){}
  var b = document.createElement("div"); b.id = "accbar"; b.className = "accbar"+(n<=ACC_WARN_DAYS[1]?" acurgent":""); b.setAttribute("data-k", key);
  b.innerHTML = '<span>⏳ '+(n===0 ? "Η πρόσβασή σου λήγει σήμερα" : n===1 ? "Η πρόσβασή σου λήγει αύριο" : "Η πρόσβασή σου λήγει σε "+n+" ημέρες")+' ('+accDate(a.until)+')</span><button class="mini prim" id="ac_renew">Ανανέωση</button><button class="mini" id="ac_barx" aria-label="Κλείσιμο">✕</button>';
  document.body.appendChild(b);
}

// ---- Λογαριασμός (μενού) ----
function accPanel(){
  var a = accGet(), st = accStatus(a);
  if(!a || st==="out") return '<div>Δεν έχεις συνδεθεί.</div>';
  var n = accDaysLeft(a);
  return '<div><b>'+esc(a.name||a.email)+'</b></div><div class="small">'+esc(a.email)+'</div>'+
    (a.until ? '<div class="small" style="margin-top:4px">Ενεργός έως: <b>'+accDate(a.until)+'</b>'+(n!==null && n>=0 ? ' ('+(n===0?'λήγει σήμερα':n+(n===1?' ημέρα':' ημέρες'))+')' : '')+'</div>' : '')+
    '<div class="small" style="margin-top:4px">Συσκευή: <b>'+esc(a.devName||accDevName())+'</b> (η συνδρομή ισχύει για 1 συσκευή)</div>'+
    '<details class="hx" style="margin-top:10px"'+(n!==null && n<=7 ? ' open' : '')+'><summary>💳 Ανανέωση συνδρομής</summary>'+accPayHtml()+'</details>'+
    (typeof caSyncPanel==="function" ? caSyncPanel() : '')+
    (a.admin ? '<button class="mini prim" id="ac_admin" style="width:100%;min-height:44px;margin-top:10px">🛠 Διαχείριση λογαριασμών</button>' : '')+
    '<div class="scbtns" style="margin-top:12px"><button class="mini" id="ac_out">Αποσύνδεση</button><button class="mini" id="ac_del" style="color:#b91c1c">Διαγραφή λογαριασμού</button></div>'+
    '<div class="small" id="ac_dmsg" style="margin-top:8px">Η διαγραφή σβήνει τον λογαριασμό (email, όνομα, συνδρομή)'+(typeof SYNC_ON!=="undefined" && SYNC_ON ? ' και το αντίγραφο cloud' : '')+' από τον server μας. Τα δεδομένα στη συσκευή σου μένουν – τα σβήνεις από τις ρυθμίσεις του κινητού.</div>';
}

// ---- Διαχείριση (μόνο για τον ιδιοκτήτη: έγγραφο admins/{uid} στο Firestore) ----
var ADM = {users:[], alerts:[], q:""};
function admEndOfDay(d){ d = new Date(d); d.setHours(23,59,59,0); return d.getTime(); }
function admAdd(until, months){ var b = new Date(Math.max(Date.now(), until||0)); var day = b.getDate(); b.setMonth(b.getMonth()+months); if(b.getDate()!==day) b.setDate(0); return admEndOfDay(b); }
function admMonth(){ var d = new Date(); return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2); }
function admIso(ms){ if(!ms) return ""; var d = new Date(ms); return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2); }
function admStatus(u){ return u.disabled ? ["off","Απενεργ."] : !u.until ? ["pend","Αναμονή"] : Date.now() > u.until ? ["exp","Έληξε"] : (u.until - Date.now() < 7*864e5) ? ["soon","Λήγει σύντομα"] : ["ok","Ενεργός"]; }
function admRows(){
  var q = ADM.q.toLowerCase(), L = ADM.users.filter(function(u){ return !q || (u.email+" "+u.name+" "+u.note).toLowerCase().indexOf(q)>=0; });
  var cnt = {pend:0, ok:0, soon:0, exp:0, off:0}; ADM.users.forEach(function(u){ cnt[admStatus(u)[0]]++; });
  return '<div class="small" style="margin:6px 0">Σύνολο '+ADM.users.length+' · ενεργοί '+(cnt.ok+cnt.soon)+' · λήγουν σε 7 ημ. '+cnt.soon+' · σε αναμονή '+cnt.pend+' · έληξαν '+cnt.exp+'</div>'+
    ADM.alerts.map(function(x){ return '<div class="pver warn adal"><span>⚠️ <b>'+esc(x.email)+'</b>: '+x.n+' μεταφορές συσκευής τον '+esc(x.month)+'</span><button class="mini" data-adack="'+esc(x.id)+'">Το είδα</button></div>'; }).join("")+
    (L.length ? L.map(function(u){ var s = admStatus(u), xf = u.xfer && u.xfer.m===admMonth() ? u.xfer.n : 0;
      return '<div class="adrow" data-uid="'+esc(u.id)+'"><div class="adtop"><b>'+esc(u.email)+'</b><span class="adst ad-'+s[0]+'">'+s[1]+'</span></div>'+
        '<div class="small">'+(u.name?esc(u.name)+' · ':'')+'Έως: <b>'+(u.until?accDate(u.until):'—')+'</b> · '+(u.deviceName?esc(u.deviceName):'χωρίς συσκευή')+(xf?' · μεταφορές μήνα: <b'+(xf>3?' style="color:#b91c1c"':'')+'>'+xf+'</b>':'')+(u.note?' · 📝 '+esc(u.note):'')+'</div>'+
        '<div class="adbtns"><button class="mini prim" data-ad="m1">+1 μήνας</button><button class="mini prim" data-ad="y1">+1 έτος</button></div>'+
        '<details class="hx"><summary>Περισσότερα</summary><div class="adbtns">'+
          '<label class="small">Ενεργός έως<input type="date" data-adf="date" value="'+admIso(u.until)+'"></label><button class="mini" data-ad="set">Ορισμός ημερομηνίας</button><button class="mini" data-ad="stop">Λήξη τώρα</button>'+
          '<label class="small">Σημείωση (π.χ. εταιρεία, τιμολόγιο)<input data-adf="note" value="'+esc(u.note)+'"></label><button class="mini" data-ad="note">Αποθήκευση σημείωσης</button>'+
          '<button class="mini" data-ad="dev">Αποδέσμευση συσκευής</button><button class="mini" data-ad="off" style="color:#b91c1c">'+(u.disabled?'Ενεργοποίηση':'Απενεργοποίηση')+'</button>'+
        '</div></details></div>'; }).join("") : '<div class="small">Κανένας λογαριασμός.</div>');
}
function admOpen(){
  if(typeof hmSet==="function") hmSet(false);
  movOpen("🛠 Διαχείριση λογαριασμών", '<input id="adq" type="search" placeholder="Αναζήτηση: email, όνομα, σημείωση" style="width:100%;box-sizing:border-box"><div class="small" id="admsg" role="status"></div><div id="adlist">Φόρτωση…</div>');
  admLoad();
}
function admLoad(){
  fbLoad().then(function(fb){ return Promise.all([fb.listUsers(), fb.listAlerts().catch(function(){ return []; })]); })
    .then(function(r){ ADM.users = r[0]; ADM.alerts = r[1]; var l = document.getElementById("adlist"); if(l) l.innerHTML = admRows(); })
    .catch(function(e){ var l = document.getElementById("adlist"); if(l) l.textContent = "Δεν φορτώθηκαν οι λογαριασμοί. "+accErr(e); });
}
function admSave(id, patch, msg){
  var m = document.getElementById("admsg"); if(m) m.textContent = "Αποθήκευση…";
  fbLoad().then(function(fb){ return fb.updateUser(id, patch); }).then(function(){
    ADM.users.forEach(function(u){ if(u.id===id) Object.keys(patch).forEach(function(k){ u[k] = patch[k]; }); });
    var l = document.getElementById("adlist"); if(l) l.innerHTML = admRows(); if(m) m.textContent = "✅ "+msg;
  }).catch(function(e){ if(m) m.textContent = "Δεν αποθηκεύτηκε. "+accErr(e); });
}
document.addEventListener("input", function(e){ if(e.target && e.target.id==="adq"){ ADM.q = e.target.value; var l = document.getElementById("adlist"); if(l) l.innerHTML = admRows(); } });
document.addEventListener("click", function(e){
  var k = e.target.closest("[data-adack]");
  if(k){ var id = k.getAttribute("data-adack"); fbLoad().then(function(fb){ return fb.ackAlert(id); }).then(function(){ ADM.alerts = ADM.alerts.filter(function(x){ return x.id!==id; }); var l = document.getElementById("adlist"); if(l) l.innerHTML = admRows(); }).catch(function(){}); return; }
  var b = e.target.closest("[data-ad]"); if(!b) return;
  var row = b.closest(".adrow"), id = row && row.getAttribute("data-uid"), u = ADM.users.filter(function(x){ return x.id===id; })[0]; if(!u) return;
  var act = b.getAttribute("data-ad"), f = function(n){ var x = row.querySelector('[data-adf="'+n+'"]'); return x ? x.value : ""; };
  if(act==="m1" || act==="y1"){ var t = admAdd(u.until, act==="m1"?1:12); admSave(id, {until:t}, u.email+": ενεργός έως "+accDate(t)); return; }
  if(act==="set"){ var v = f("date"); if(!/^\d{4}-\d\d-\d\d$/.test(v)) return; var p = v.split("-"), t2 = admEndOfDay(new Date(+p[0], +p[1]-1, +p[2])); admSave(id, {until:t2}, u.email+": ενεργός έως "+accDate(t2)); return; }
  if(act==="stop"){ admSave(id, {until:Date.now()-1000}, u.email+": έληξε τώρα"); return; }
  if(act==="note"){ admSave(id, {note:f("note").slice(0,200)}, "Η σημείωση αποθηκεύτηκε"); return; }
  if(act==="dev"){ admSave(id, {deviceId:"", deviceName:""}, u.email+": η επόμενη συσκευή που θα συνδεθεί γίνεται η ενεργή"); return; }
  if(act==="off"){ admSave(id, {disabled:!u.disabled}, u.email+(u.disabled?": ενεργοποιήθηκε":": απενεργοποιήθηκε")); return; }
});

// ---- Κουμπιά ----
var ACC_DEL_ARMED = 0;
function confirmDel(){ var m = document.getElementById("ac_dmsg"); if(Date.now() - ACC_DEL_ARMED < 6000) return true; ACC_DEL_ARMED = Date.now(); if(m) m.textContent = "Πάτα ξανά «Διαγραφή λογαριασμού» για επιβεβαίωση."; return false; }
function accBusy(b, on, txt){ var m = document.getElementById("ac_msg"); if(b) b.disabled = !!on; if(m && txt!==undefined) m.textContent = txt; }
function accSignOut(){
  var a = accGet(); accSet(a && a.uid ? {out:1, email:a.email} : null);
  fbLoad().then(function(fb){ return fb.signOut(); }).then(function(){ accSet(null); }).catch(function(){}).then(function(){ location.reload(); });
}
document.addEventListener("click", function(e){
  var b = e.target.closest("#ac_login,#ac_signup,#ac_google,#ac_reset,#ac_tologin,#ac_tosignup,#ac_toreset,#ac_recheck,#ac_xsend,#ac_xok,#ac_out,#ac_out2,#ac_del,#ac_export,#ac_admin,#mn_acc,#ac_renew,#ac_barx"); if(!b) return;
  var v = function(id){ var x = document.getElementById(id); return x ? x.value.trim() : ""; };
  if(b.id==="mn_acc" || b.id==="ac_renew"){ var bar = document.getElementById("accbar"); if(bar) bar.remove(); if(typeof hmSet==="function") hmSet(false); movOpen("👤 Λογαριασμός", accPanel()); return; }
  if(b.id==="ac_barx"){ var br = document.getElementById("accbar"); try{ sessionStorage.setItem(br.getAttribute("data-k"), "1"); }catch(x){} if(br) br.remove(); return; }
  if(b.id==="ac_tologin"){ accShow("out"); return; }
  if(b.id==="ac_tosignup"){ accShow("signup"); return; }
  if(b.id==="ac_toreset"){ var em0 = v("ac_e"); accShow("reset"); var ee = document.getElementById("ac_e"); if(ee && em0) ee.value = em0; return; }
  if(b.id==="ac_export"){ if(typeof bakShare==="function") bakShare(false); return; }
  if(b.id==="ac_admin"){ admOpen(); return; }
  if(b.id==="ac_out" || b.id==="ac_out2"){ accSignOut(); return; }
  if(b.id==="ac_del"){
    if(!confirmDel()) return; var dm = document.getElementById("ac_dmsg"); if(dm) dm.textContent = "Διαγραφή…";
    fbLoad().then(function(fb){ return fb.call("deleteAccount", {}).then(function(){ return fb.signOut().catch(function(){}); }); })
      .then(function(){ accSet(null); location.reload(); })
      .catch(function(){ if(dm) dm.textContent = "Δεν έγινε η διαγραφή – δοκίμασε με internet ή στείλε email στο "+PAY.email+"."; });
    return;
  }
  if(b.id==="ac_recheck"){
    accBusy(b, true, "Έλεγχος…"); ACC_STARTED = false; FBP = window.__fbMock ? FBP : null;
    if(ACC_UNSUB){ try{ ACC_UNSUB(); }catch(x){} ACC_UNSUB = null; }
    accStart(); setTimeout(function(){ accBusy(b, false, navigator.onLine===false ? "Χρειάζεται internet." : (accStatus(accGet())==="ok" ? "" : "Δεν άλλαξε κάτι ακόμα.")); }, 2500);
    return;
  }
  if(b.id==="ac_reset"){
    var re = v("ac_e"); if(!/^\S+@\S+\.\S+$/.test(re)){ accBusy(null, false, "Γράψε σωστό email."); return; }
    accBusy(b, true, "Αποστολή…");
    fbLoad().then(function(fb){ return fb.resetPw(re); }).then(function(){ accBusy(b, false, "✅ Αν υπάρχει λογαριασμός με αυτό το email, σου στείλαμε σύνδεσμο. Δες και στα ανεπιθύμητα."); })
      .catch(function(err){ accBusy(b, false, accErr(err)); });
    return;
  }
  // Νέος λογαριασμός (email ή Google): χρειάζεται η δήλωση επαγγελματία.
  if((b.id==="ac_google" || b.id==="ac_signup") && document.getElementById("ac_pro")){
    if(!document.getElementById("ac_pro").checked){ accBusy(null, false, "Τσέκαρε ότι είσαι επαγγελματίας τεχνικός."); return; }
    LS.set("ca_pro", true);
  }
  if(b.id==="ac_google"){
    accBusy(b, true, "");
    fbLoad().then(function(fb){ return fb.signInGoogle(); }).then(function(){ accBusy(b, false, "Σύνδεση…"); }).catch(function(err){ accBusy(b, false, accErr(err)); });
    return;
  }
  if(b.id==="ac_login" || b.id==="ac_signup"){
    var em = v("ac_e"), pw = (document.getElementById("ac_p")||{}).value||"", nm = v("ac_n");
    if(!/^\S+@\S+\.\S+$/.test(em)){ accBusy(null, false, "Γράψε σωστό email."); return; }
    if(b.id==="ac_signup" && nm.length < 3){ accBusy(null, false, "Γράψε ονοματεπώνυμο."); return; }
    if(b.id==="ac_signup" && pw.length < 8){ accBusy(null, false, "Ο κωδικός θέλει τουλάχιστον 8 χαρακτήρες."); return; }
    if(!pw){ accBusy(null, false, "Γράψε τον κωδικό."); return; }
    accBusy(b, true, b.id==="ac_signup" ? "Δημιουργία λογαριασμού…" : "Σύνδεση…");
    if(b.id==="ac_signup") ACC_NEWNAME = nm;
    fbLoad().then(function(fb){ accStart(); return b.id==="ac_signup" ? fb.signUpEmail(em, pw, nm) : fb.signInEmail(em, pw); })
      .then(function(){ accBusy(b, false, "Σύνδεση…"); })
      .catch(function(err){ accBusy(b, false, accErr(err)); });
    return;
  }
  if(b.id==="ac_xsend"){
    if(Date.now() - ACC_XFER_SENT < 30000 && document.getElementById("ac_x")){ accBusy(null, false, "Περίμενε λίγα δευτερόλεπτα πριν ζητήσεις νέο κωδικό."); return; }
    accBusy(b, true, "Αποστολή κωδικού…");
    fbLoad().then(function(fb){ return fb.call("sendTransferCode", {deviceId:accDevId()}); })
      .then(function(){ ACC_XFER_SENT = Date.now(); var a = accGet(); if(a) a.mine = false; accShow("xfer"); accBusy(null, false, "✉️ Ο κωδικός στάλθηκε."); })
      .catch(function(err){ accBusy(b, false, accErr(err)); });
    return;
  }
  if(b.id==="ac_xok"){
    var code = v("ac_x").replace(/\D/g, ""); if(code.length!==6){ accBusy(null, false, "Γράψε τον 6ψήφιο κωδικό."); return; }
    accBusy(b, true, "Έλεγχος…");
    fbLoad().then(function(fb){ return fb.call("confirmTransfer", {deviceId:accDevId(), deviceName:accDevName(), code:code}); })
      .then(function(r){
        if(r && r.ok){ var a = accGet(); if(a){ a.dev = accDevId(); a.devName = accDevName(); a.mine = true; accSet(a); } accBusy(b, false, "✅ Έγινε!"); accRender(); return; }
        accBusy(b, false, r && r.err==="tries" ? "Πολλές λάθος προσπάθειες. Ζήτησε νέο κωδικό." : r && r.err==="expired" ? "Ο κωδικός έληξε. Ζήτησε νέο." : "Λάθος κωδικός.");
      }).catch(function(err){ accBusy(b, false, accErr(err)); });
    return;
  }
});
document.addEventListener("keydown", function(e){
  if(e.key!=="Enter" || !e.target || !e.target.closest || !e.target.closest("#accask")) return;
  var b = document.querySelector("#accask #ac_login, #accask #ac_signup, #accask #ac_reset, #accask #ac_xok"); if(b){ e.preventDefault(); b.click(); }
});
window.addEventListener("online", function(){ accRender(); accStart(); });
document.addEventListener("visibilitychange", function(){ if(!document.hidden) accTick(); });
setInterval(accTick, 15000);
setTimeout(accStart, 1200);
setTimeout(accBar, 2500);
if(window.__accTest) window.__acc = {get:accGet, set:accSet, tick:accTick, bar:accBar, close:function(){ if(typeof movClose==="function") movClose(); }};   // μόνο για αυτόματες δοκιμές
