// ===================== CheckAir – λογαριασμός: δοκιμή 14 ημερών, συνδρομή, σύνδεση =====================
// Η σύνδεση ζητείται όταν ACC_ALL = true (web) ή στις εκδόσεις των stores (?src=twa / ?src=ios).
// Νέος χρήστης: γράφει όνομα + κινητό → παίρνει αυτόματα κωδικό για 14 ημέρες (φύλλο «Πρόσβαση»).
// Μετά πληρώνει με IRIS/κατάθεση και ο ιδιοκτήτης αλλάζει τη «Λήξη» στο φύλλο.
var ACC_ALL = true;
var ACC_TRIAL = false;
// Κοινός κωδικός για όλους (χωρίς όνομα χρήστη). Εδώ μένει μόνο το «αποτύπωμα» (hash) του κωδικού, όχι ο ίδιος.
// Για να κόψεις την πρόσβαση: νέο hash με accHash("νέος κωδικός") και ανέβασμα – όσοι είχαν τον παλιό ξαναρωτιούνται.
var ACC_SHARED = "fabccdae";
function accHash(x){ var h = 0x811c9dc5, s = unescape(encodeURIComponent("checkair|"+accNorm(x))); for(var i=0;i<s.length;i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ("0000000"+h.toString(16)).slice(-8); }
function accSharedOk(c){ return !!c && (c===ACC_SHARED || accHash(c)===ACC_SHARED); }
function accNorm(x){ return String(x||"").replace(/[\s\-–.·_]+/g,"").toUpperCase().replace(/[ΑΆ]/g,"A").replace(/Β/g,"B").replace(/Ε/g,"E").replace(/Ζ/g,"Z").replace(/Η/g,"H").replace(/Ι/g,"I").replace(/Κ/g,"K").replace(/Μ/g,"M").replace(/Ν/g,"N").replace(/Ο/g,"O").replace(/Ρ/g,"P").replace(/Τ/g,"T").replace(/Υ/g,"Y").replace(/Χ/g,"X"); }   // αυτόματη δοκιμή 14 ημερών: κλειστή – κωδικούς δίνει μόνο ο ιδιοκτήτης
var ACC_STORE = (function(){ try{ var m = /[?&]src=(twa|ios|android)/.exec(location.search); if(m) localStorage.setItem("vl_store", m[1]); return !!localStorage.getItem("vl_store"); }catch(e){ return false; } })();
var ACC_ON = ACC_ALL || ACC_STORE;
var ACC_RECHECK = 864e5, ACC_GRACE = 30*864e5;

// ---- Στοιχεία συνδρομής & πληρωμής (αλλάζουν μόνο εδώ) ----
var PAY = {
  month: "4,99 €", year: "39,99 €",
  iban: "",                    // π.χ. "GR.. .... ...." – αν μείνει κενό, τα στοιχεία πληρωμής στέλνονται με email
  holder: "ΚΑΛΥΒΑΣ ΠΕΤΡΟΣ",
  email: "kalivaspetros@hotmail.com"   // προσωρινά, μέχρι να ενεργοποιηθεί το info@checkair.gr    // όλη η επικοινωνία γίνεται με email – δεν δείχνουμε τηλέφωνο
};
// Έτοιμο email (ο χρήστης απλώς πατάει «Αποστολή»)
function accMail(subj, lines){ return "mailto:"+PAY.email+"?subject="+encodeURIComponent("CheckAir – "+subj)+"&body="+encodeURIComponent(lines.join("\n")); }
function accMailBtn(subj, lines, label){ return '<a class="mini prim" href="'+accMail(subj, lines)+'">✉️ '+(label||"Στείλε email")+'</a>'; }

function accGet(){ try{ return JSON.parse(localStorage.getItem("vl_acc")||"null"); }catch(e){ return null; } }
function accSet(a){ try{ if(a) localStorage.setItem("vl_acc", JSON.stringify(a)); else localStorage.removeItem("vl_acc"); }catch(e){} }
function accCall(kind){
  var args = [].slice.call(arguments, 1).map(function(x){ return String(x||"").replace(/\|/g," "); });
  return fetch(REPORT_APP, {method:"POST", body: [kind].concat(args).join("|")}).then(function(r){ return r.json(); });
}
function accToday(){ var d = new Date(); return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2); }
function accDaysLeft(a){ if(!a || !a.exp) return null; return Math.round((new Date(a.exp+"T23:59:59") - new Date())/864e5); }
function accExpired(a){ return !!(a && a.exp && a.exp < accToday()); }
function accDate(s){ if(!s) return ""; var p = s.split("-"); return p[2]+"/"+p[1]+"/"+p[0]; }
function accNeeded(){
  if(!ACC_ON || (navigator.webdriver && !window.__accTest)) return false;
  var a = accGet();
  if(ACC_SHARED) return !(a && a.shared && accSharedOk(a.c));
  if(!a || !a.u) return true;
  if(accExpired(a)) return true;
  return !a.at;   // ο κωδικός μπαίνει μία φορά· ξαναζητείται μόνο αν ο ημερήσιος έλεγχος πει ότι έληξε ή απενεργοποιήθηκε (τότε at = 0)
}
function accMsg(err){
  return err==="off" ? "Ο λογαριασμός είναι απενεργοποιημένος. Στείλε μας email στο "+PAY.email+"."
    : err==="exp" ? "Η δοκιμή ή η συνδρομή σου έληξε. Δες παρακάτω πώς ανανεώνεις."
    : err==="rate" ? "Πολλές προσπάθειες – δοκίμασε σε λίγα λεπτά."
    : err==="exists" ? "Υπάρχει ήδη λογαριασμός με αυτό το κινητό. Πάτα «Έχω ήδη λογαριασμό» και συνδέσου."
    : err==="phone" ? "Γράψε σωστό κινητό (10 ψηφία, π.χ. 69xxxxxxxx)."
    : err==="name" ? "Γράψε ονοματεπώνυμο."
    : "Λάθος όνομα χρήστη ή κωδικός.";
}
function accPhone(x){ var d = String(x||"").replace(/[^\d]/g,""); if(d.indexOf("0030")===0) d = d.slice(4); else if(d.length===12 && d.indexOf("30")===0) d = d.slice(2); return d; }

// ---- Οθόνη πληρωμής ----
function accPayHtml(u){
  var a = accGet() || {};
  var mail = accMail("Συνδρομή", ["Γεια σας,", "", "Θέλω να ανανεώσω τη συνδρομή μου στο CheckAir.", "", "Όνομα χρήστη: "+(u||""), "Ονοματεπώνυμο: "+(a.name||""), "Συνδρομή: μηνιαία "+PAY.month+" / ετήσια "+PAY.year+" (σβήσε όποια δεν θέλεις)", "", "Ευχαριστώ"]);
  return '<div class="accpay"><div class="accprice"><div><b>'+PAY.month+'</b><small>τον μήνα</small></div><div class="best"><b>'+PAY.year+'</b><small>τον χρόνο · 2 μήνες δώρο</small></div></div>'+
    '<ol class="accsteps"><li>Πάτα <b>«Στείλε email»</b> – το μήνυμα είναι έτοιμο, διάλεξε μόνο μηνιαία ή ετήσια.</li>'+
    '<li>Σου απαντάμε με τα <b>στοιχεία πληρωμής</b> (IRIS ή κατάθεση)'+(PAY.iban?' – ή κατάθεσε απευθείας στο IBAN <b class="accib">'+esc(PAY.iban)+'</b> ('+esc(PAY.holder)+') με αιτιολογία <b>CheckAir '+esc(u||"")+'</b>':'')+'.</li>'+
    '<li>Μόλις φανεί η πληρωμή, ενεργοποιούμε <b>την ίδια μέρα</b> και σου στέλνουμε απόδειξη.</li></ol>'+
    '<div class="scbtns"><a class="mini prim" href="'+mail+'">✉️ Στείλε email</a></div>'+
    '<div class="small" style="margin-top:6px">Η συνδρομή δεν ανανεώνεται αυτόματα – αν δεν πληρώσεις, απλώς λήγει.</div></div>';
}

// ---- Παράθυρο λογαριασμού: δοκιμή / σύνδεση / έληξε ----
function accShow(mode){
  if(!accNeeded() && !mode) return;
  var old = document.getElementById("accask"); if(old) old.remove();
  var a = accGet() || {};
  if(!mode) mode = accExpired(a) ? "exp" : (a.u || !ACC_TRIAL ? "login" : "trial");
  var hd = function(t, s){ return '<div class="tahd">'+(typeof mini==="function"?mini('protect'):'')+'<div><b id="acch">'+t+'</b><div class="small">'+s+'</div></div></div>'; };
  var body;
  if(mode==="trial" && !ACC_TRIAL) mode = "login";
  if(mode==="trial"){
    body = hd("Δοκίμασε το CheckAir δωρεάν", "14 ημέρες, χωρίς κάρτα και χωρίς υποχρέωση")+
      '<label>Ονοματεπώνυμο<input id="ac_n" autocomplete="name" placeholder="π.χ. Γιώργος Παπαδόπουλος"></label>'+
      '<label>Κινητό<input id="ac_p" type="tel" inputmode="tel" autocomplete="tel" placeholder="69xxxxxxxx"></label>'+
      '<label>Email <span class="small">(προαιρετικά)</span><input id="ac_e" type="email" autocomplete="email" autocapitalize="none" placeholder="για την απόδειξη"></label>'+
      '<div class="small" id="ac_msg"></div><button class="mini prim" id="ac_reg" style="width:100%;height:48px;margin-top:6px;font-size:16px">Ξεκίνα τη δοκιμή</button>'+
      '<div class="small" style="margin-top:8px">Μετά τη δοκιμή: '+PAY.month+' τον μήνα ή '+PAY.year+' τον χρόνο. Τα στοιχεία σου μένουν σε εμάς μόνο για τον λογαριασμό – δες την <a href="privacy.html" target="_blank" rel="noopener">Πολιτική απορρήτου</a>.</div>'+
      '<button class="ledreset" id="ac_tologin" style="margin-top:10px">Έχω ήδη λογαριασμό → Σύνδεση</button>';
  } else if(mode==="done"){
    body = hd("Έτοιμο! Η δοκιμή ξεκίνησε", "Ισχύει έως "+accDate(a.exp))+
      '<div class="accred"><div><span class="small">Όνομα χρήστη</span><b>'+esc(a.u)+'</b></div><div><span class="small">Κωδικός</span><b>'+esc(a.c)+'</b></div></div>'+
      '<div class="small">📸 Κράτα αυτά τα στοιχεία (π.χ. τράβηξε στιγμιότυπο οθόνης). Θα τα χρειαστείς αν αλλάξεις κινητό ή σβήσεις την εφαρμογή.</div>'+
      '<button class="mini prim" id="ac_go" style="width:100%;height:48px;margin-top:12px;font-size:16px">Συνέχεια</button>';
  } else if(ACC_SHARED){
    body = hd("Είσοδος στο CheckAir", "Για όσους συμμετέχουν στη δοκιμή")+
      '<label>Κωδικός πρόσβασης<input id="ac_c" type="tel" inputmode="numeric" autocomplete="off" placeholder="κωδικός"></label>'+
      '<div class="small" id="ac_msg"></div><button class="mini prim" id="ac_ok" style="width:100%;height:48px;margin-top:6px;font-size:16px">Είσοδος</button>'+
      '<div class="small" style="margin-top:10px">Τον κωδικό τον γράφεις μία φορά – μετά η εφαρμογή ανοίγει κατευθείαν.</div>'+
      '<div class="accwait"><b>🔒 Κλειστή δοκιμή</b><div class="small">Το CheckAir δοκιμάζεται αυτή τη στιγμή από λίγους τεχνικούς και θα ανοίξει σύντομα για όλους. Γράψου στη λίστα αναμονής και θα σε ειδοποιήσουμε πρώτο – με τιμή γνωριμίας.</div>'+
      '<a class="mini" id="ac_wait" href="'+accMail("Λίστα αναμονής", ["Γεια σας,", "", "Θέλω να ενημερωθώ όταν ανοίξει το CheckAir.", "", "Ονοματεπώνυμο: ", "Περιοχή: ", "", "Ευχαριστώ"])+'">🔔 Ειδοποιήστε με όταν ανοίξει</a></div>';
  } else {
    var exp = mode==="exp";
    body = hd(exp ? "Η πρόσβασή σου έληξε" : "Σύνδεση στο CheckAir", exp ? "Ανανέωσε τη συνδρομή για να συνεχίσεις" : "Με το κινητό και τον κωδικό σου")+
      (exp ? accPayHtml(a.u)+'<div class="small" style="margin:10px 0 4px">Μόλις σου πούμε ότι ενεργοποιήθηκε, πάτα «Σύνδεση»:</div>' : '')+
      '<label>Όνομα χρήστη<input id="ac_u" autocomplete="username" autocapitalize="none" value="'+esc(a.u||"")+'" placeholder="κινητό ή email"></label>'+
      '<label>Κωδικός πρόσβασης<input id="ac_c" type="password" autocomplete="current-password" autocapitalize="none" value="'+esc(exp?(a.c||""):"")+'"></label>'+
      '<div class="small" id="ac_msg"></div><button class="mini prim" id="ac_ok" style="width:100%;height:48px;margin-top:6px;font-size:16px">Σύνδεση</button>'+
      (exp ? '' : (ACC_TRIAL ? '<button class="ledreset" id="ac_totrial" style="margin-top:10px">Νέος χρήστης; Δοκίμασε 14 ημέρες δωρεάν</button>' : '<div class="accwait"><b>🔒 Κλειστή δοκιμή</b><div class="small">Το CheckAir θα ανοίξει σύντομα για όλους. Γράψου στη λίστα αναμονής και θα σε ειδοποιήσουμε πρώτο.</div><a class="mini" href="'+accMail("Λίστα αναμονής", ["Γεια σας,", "", "Θέλω να ενημερωθώ όταν ανοίξει το CheckAir.", "", "Ονοματεπώνυμο: ", "Περιοχή: ", "", "Ευχαριστώ"])+'">🔔 Ειδοποιήστε με όταν ανοίξει</a></div>')+
      '<div class="small" style="margin-top:8px">Ξέχασες τον κωδικό; <a href="#" id="ac_forgot">Στείλε μας email</a> – το μήνυμα είναι έτοιμο.</div>');
  }
  var d = document.createElement("div"); d.id = "accask"; d.className = "taov";
  d.innerHTML = '<div class="tabox card" role="dialog" aria-modal="true" aria-labelledby="acch">'+body+'</div>';
  document.body.appendChild(d);
  setTimeout(function(){ var f = d.querySelector("input"); if(f && !f.value) try{ f.focus({preventScroll:true}); }catch(x){} }, 350);
}
function accDone(){ var d = document.getElementById("accask"); if(d) d.remove(); accBar(); setTimeout(techAskShow, 250); }

// ---- Υπενθύμιση λίγο πριν τη λήξη ----
function accBar(){
  var a = accGet(), n = accDaysLeft(a), old = document.getElementById("accbar"); if(old) old.remove();
  if(!ACC_ON || !a || n===null || n > 3 || n < 0) return;
  try{ if(sessionStorage.getItem("vl_accbar")) return; }catch(e){}
  var b = document.createElement("div"); b.id = "accbar"; b.className = "accbar";
  b.innerHTML = '<span>⏳ '+(n<=0 ? "Η πρόσβασή σου λήγει σήμερα" : "Η πρόσβασή σου λήγει σε "+n+(n===1?" ημέρα":" ημέρες"))+'</span><button class="mini prim" id="ac_renew">Ανανέωση</button><button class="mini" id="ac_barx" aria-label="Κλείσιμο">✕</button>';
  document.body.appendChild(b);
}

function accRecheck(){
  if(!ACC_ON || ACC_SHARED) return; var a = accGet(); if(!a || !a.u || !a.c) return;
  if(Date.now() - (a.at||0) < ACC_RECHECK || navigator.onLine===false) return;
  accCall("CAAUTH", a.u, a.c).then(function(j){
    if(j && j.ok){ a.at = Date.now(); a.name = j.name||a.name; a.exp = j.exp||""; accSet(a); accBar(); }
    else if(j && (j.err==="off" || j.err==="exp" || j.err==="bad")){ a.at = 0; if(j.err==="exp" && !accExpired(a)) a.exp = "2000-01-01"; accSet(a); accShow(); var m = document.getElementById("ac_msg"); if(m && j.err!=="exp") m.textContent = accMsg(j.err); }
  }).catch(function(){});
}
function accPanel(){
  var a = accGet();
  if(!ACC_ON || !a) return '<div>Η εφαρμογή είναι προς το παρόν ανοιχτή χωρίς σύνδεση.</div><div class="small" style="margin-top:8px">Δεν κρατάμε λογαριασμό για σένα. Ό,τι γράφεις μένει μόνο στη συσκευή.</div>';
  if(a.shared) return '<div>Είσοδος με κωδικό πρόσβασης.</div><div class="small" style="margin-top:6px">Ό,τι γράφεις μένει μόνο στη συσκευή σου.</div><div class="scbtns" style="margin-top:12px"><button class="mini" id="ac_out">Αποσύνδεση</button></div>';
  var n = accDaysLeft(a);
  return '<div><b>'+esc(a.name||a.u)+'</b></div><div class="small">Χρήστης: '+esc(a.u)+'</div>'+
    (a.exp ? '<div class="small" style="margin-top:4px">Πρόσβαση έως: <b>'+accDate(a.exp)+'</b>'+(n!==null && n>=0 ? ' ('+n+(n===1?' ημέρα':' ημέρες')+')' : '')+'</div>' : '')+
    '<details class="hx" style="margin-top:10px"'+(n!==null && n<=7 ? ' open' : '')+'><summary>💳 Ανανέωση συνδρομής</summary>'+accPayHtml(a.u)+'</details>'+
    '<div class="scbtns" style="margin-top:12px"><button class="mini" id="ac_out">Αποσύνδεση</button><button class="mini" id="ac_del" style="color:#b91c1c">Διαγραφή λογαριασμού</button></div>'+
    '<div class="small" id="ac_dmsg" style="margin-top:8px">Η διαγραφή σβήνει τον λογαριασμό πρόσβασης από τον κατάλογό μας. Τα δεδομένα στη συσκευή σου τα σβήνεις από τις ρυθμίσεις του κινητού.</div>';
}

document.addEventListener("click", function(e){
  var fg = e.target.closest("#ac_forgot");
  if(fg){ e.preventDefault(); var uu = ((document.getElementById("ac_u")||{}).value||"").trim(); location.href = accMail("Ξέχασα τον κωδικό", ["Γεια σας,", "", "Ξέχασα τον κωδικό πρόσβασης στο CheckAir.", "", "Όνομα χρήστη / κινητό: "+uu, "Ονοματεπώνυμο: ", "", "Ευχαριστώ"]); return; }
  var b = e.target.closest("#ac_ok,#ac_reg,#ac_go,#ac_tologin,#ac_totrial,#ac_out,#ac_del,#mn_acc,#ac_renew,#ac_barx"); if(!b) return;
  if(b.id==="mn_acc" || b.id==="ac_renew"){ var bar = document.getElementById("accbar"); if(bar) bar.remove(); if(typeof movOpen==="function") movOpen("👤 Λογαριασμός", accPanel()); return; }
  if(b.id==="ac_barx"){ try{ sessionStorage.setItem("vl_accbar","1"); }catch(x){} var br = document.getElementById("accbar"); if(br) br.remove(); return; }
  if(b.id==="ac_tologin"){ accShow("login"); return; }
  if(b.id==="ac_totrial"){ if(ACC_TRIAL) accShow("trial"); return; }
  if(b.id==="ac_go"){ accDone(); return; }
  if(b.id==="ac_out"){ accSet(null); location.reload(); return; }
  if(b.id==="ac_del"){
    var a = accGet(); if(!a) return;
    if(!confirmDel()) return;
    accCall("CADEL", a.u, a.c).then(function(j){ if(j && j.ok){ accSet(null); location.reload(); } else { var m = document.getElementById("ac_dmsg"); if(m) m.textContent = "Δεν έγινε η διαγραφή – δοκίμασε με internet ή στείλε email στο "+PAY.email+"."; } })
      .catch(function(){ var m = document.getElementById("ac_dmsg"); if(m) m.textContent = "Χρειάζεται internet για τη διαγραφή."; });
    return;
  }
  var m = document.getElementById("ac_msg");
  if(b.id==="ac_reg"){
    var nm = ((document.getElementById("ac_n")||{}).value||"").trim(), ph = accPhone((document.getElementById("ac_p")||{}).value), em = ((document.getElementById("ac_e")||{}).value||"").trim();
    if(nm.length < 3){ if(m) m.textContent = accMsg("name"); return; }
    if(!/^69\d{8}$/.test(ph)){ if(m) m.textContent = accMsg("phone"); return; }
    b.disabled = true; if(m) m.textContent = "Δημιουργία λογαριασμού…";
    accCall("CAREG", nm, ph, em).then(function(j){
      b.disabled = false;
      if(j && j.ok){ accSet({u:j.u||ph, c:j.c, name:j.name||nm, exp:j.exp||"", at:Date.now()}); accShow("done"); }
      else if(m) m.textContent = accMsg(j && j.err);
    }).catch(function(){ b.disabled = false; if(m) m.textContent = "Χρειάζεται internet για την εγγραφή."; });
    return;
  }
  if(ACC_SHARED && b.id==="ac_ok"){
    var sc = (document.getElementById("ac_c")||{}).value||"";
    if(accHash(sc)===ACC_SHARED){ accSet({u:"", c:ACC_SHARED, shared:1, at:Date.now()}); accDone(); }
    else if(m) m.textContent = sc.trim() ? "Λάθος κωδικός. Έλεγξε τους αριθμούς." : "Γράψε τον κωδικό.";
    return;
  }
  var u = (document.getElementById("ac_u")||{}).value||"", c = (document.getElementById("ac_c")||{}).value||"";
  u = u.trim().toLowerCase(); c = c.trim(); if(/^[\d\s+]+$/.test(u)) u = accPhone(u);
  if(!u || !c){ if(m) m.textContent = "Γράψε όνομα χρήστη και κωδικό."; return; }
  b.disabled = true; if(m) m.textContent = "Έλεγχος…";
  accCall("CAAUTH", u, c).then(function(j){
    b.disabled = false;
    if(j && j.ok){ accSet({u:u, c:c, name:j.name||"", exp:j.exp||"", at:Date.now()}); accDone(); }
    else if(m) m.textContent = accMsg(j && j.err);
  }).catch(function(){ b.disabled = false; if(m) m.textContent = "Χρειάζεται internet για τη σύνδεση."; });
});
var ACC_DEL_ARMED = 0;
function confirmDel(){ var m = document.getElementById("ac_dmsg"); if(Date.now() - ACC_DEL_ARMED < 6000) return true; ACC_DEL_ARMED = Date.now(); if(m) m.textContent = "Πάτα ξανά «Διαγραφή λογαριασμού» για επιβεβαίωση."; return false; }
setTimeout(accRecheck, 3000);
setTimeout(accBar, 2500);

document.addEventListener("keydown", function(e){ if(e.key==="Enter" && e.target && e.target.id==="ac_c" && e.target.closest("#accask")){ e.preventDefault(); var b = document.getElementById("ac_ok"); if(b) b.click(); } });
