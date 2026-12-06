// ===================== CheckAir – πρόσβαση με όνομα χρήστη & κωδικό (δίνεται από εμάς) =====================
// Η σύνδεση ζητείται στις εκδόσεις των stores (Google Play / App Store ανοίγουν με ?src=twa ή ?src=ios)
// ή όταν ενεργοποιηθεί για όλους (ACC_ALL = true). Η web έκδοση μένει ανοιχτή μέχρι τότε.
var ACC_ALL = false;
var ACC_STORE = (function(){ try{ var m = /[?&]src=(twa|ios|android)/.exec(location.search); if(m) localStorage.setItem("vl_store", m[1]); return !!localStorage.getItem("vl_store"); }catch(e){ return false; } })();
var ACC_ON = ACC_ALL || ACC_STORE;
var ACC_RECHECK = 7*864e5, ACC_GRACE = 30*864e5;
function accGet(){ try{ return JSON.parse(localStorage.getItem("vl_acc")||"null"); }catch(e){ return null; } }
function accSet(a){ try{ if(a) localStorage.setItem("vl_acc", JSON.stringify(a)); else localStorage.removeItem("vl_acc"); }catch(e){} }
function accCall(kind, u, c){
  return fetch(REPORT_APP, {method:"POST", body: kind+"|"+u+"|"+c}).then(function(r){ return r.json(); });
}
function accNeeded(){
  if(!ACC_ON || (navigator.webdriver && !window.__accTest)) return false;
  var a = accGet(); if(!a || !a.u) return true;
  return (Date.now() - (a.at||0)) > ACC_GRACE;   // πάνω από 30 ημέρες χωρίς επιβεβαίωση
}
function accMsg(err){ return err==="off" ? "Η πρόσβαση έχει απενεργοποιηθεί. Επικοινώνησε μαζί μας." : err==="exp" ? "Η πρόσβασή σου έληξε. Επικοινώνησε μαζί μας." : err==="rate" ? "Πολλές προσπάθειες – δοκίμασε σε λίγα λεπτά." : "Λάθος όνομα χρήστη ή κωδικός."; }
function accShow(){
  if(!accNeeded() || document.getElementById("accask")) return;
  var a = accGet() || {};
  var d = document.createElement("div"); d.id = "accask"; d.className = "taov";
  d.innerHTML = '<div class="tabox card" role="dialog" aria-modal="true" aria-labelledby="acch"><div class="tahd">'+(typeof mini==="function"?mini('protect'):'')+'<div><b id="acch">Σύνδεση στο CheckAir</b><div class="small">Με τα στοιχεία που σου δώσαμε</div></div></div>'+
    '<label>Όνομα χρήστη<input id="ac_u" autocomplete="username" autocapitalize="none" value="'+esc(a.u||"")+'" placeholder="email ή κινητό"></label>'+
    '<label>Κωδικός πρόσβασης<input id="ac_c" type="password" autocomplete="current-password" autocapitalize="none"></label>'+
    '<div class="small" id="ac_msg"></div><button class="mini prim" id="ac_ok" style="width:100%;height:48px;margin-top:6px;font-size:16px">Σύνδεση</button>'+
    '<div class="small" style="margin-top:10px">Δεν έχεις στοιχεία; Ζήτησέ τα στο <a href="mailto:info@checkair.gr?subject=CheckAir%20-%20πρόσβαση">info@checkair.gr</a>.</div></div>';
  document.body.appendChild(d);
}
function accRecheck(){
  if(!ACC_ON) return; var a = accGet(); if(!a || !a.u || !a.c) return;
  if(Date.now() - (a.at||0) < ACC_RECHECK || navigator.onLine===false) return;
  accCall("CAAUTH", a.u, a.c).then(function(j){
    if(j && j.ok){ a.at = Date.now(); a.name = j.name||a.name; accSet(a); }
    else if(j && (j.err==="off" || j.err==="exp" || j.err==="bad")){ a.at = 0; accSet(a); accShow(); var m = document.getElementById("ac_msg"); if(m) m.textContent = accMsg(j.err); }
  }).catch(function(){});
}
function accPanel(){
  var a = accGet();
  if(!ACC_ON || !a) return '<div>Η εφαρμογή είναι προς το παρόν ανοιχτή χωρίς σύνδεση.</div><div class="small" style="margin-top:8px">Δεν κρατάμε λογαριασμό για σένα. Ό,τι γράφεις μένει μόνο στη συσκευή.</div>';
  return '<div><b>'+esc(a.name||a.u)+'</b></div><div class="small">Χρήστης: '+esc(a.u)+'</div>'+
    '<div class="scbtns" style="margin-top:12px"><button class="mini" id="ac_out">Αποσύνδεση</button><button class="mini" id="ac_del" style="color:#b91c1c">Διαγραφή λογαριασμού</button></div>'+
    '<div class="small" id="ac_dmsg" style="margin-top:8px">Η διαγραφή σβήνει τον λογαριασμό πρόσβασης από τον κατάλογό μας. Τα δεδομένα στη συσκευή σου τα σβήνεις από τις ρυθμίσεις του κινητού.</div>';
}
document.addEventListener("click", function(e){
  var b = e.target.closest("#ac_ok,#ac_out,#ac_del,#mn_acc"); if(!b) return;
  if(b.id==="mn_acc"){ if(typeof movOpen==="function") movOpen("👤 Λογαριασμός", accPanel()); return; }
  if(b.id==="ac_out"){ accSet(null); location.reload(); return; }
  if(b.id==="ac_del"){
    var a = accGet(); if(!a) return;
    if(!confirmDel()) return;
    accCall("CADEL", a.u, a.c).then(function(j){ if(j && j.ok){ accSet(null); location.reload(); } else { var m = document.getElementById("ac_dmsg"); if(m) m.textContent = "Δεν έγινε η διαγραφή – δοκίμασε με internet ή γράψε στο info@checkair.gr."; } })
      .catch(function(){ var m = document.getElementById("ac_dmsg"); if(m) m.textContent = "Χρειάζεται internet για τη διαγραφή."; });
    return;
  }
  var u = (document.getElementById("ac_u")||{}).value||"", c = (document.getElementById("ac_c")||{}).value||"", m = document.getElementById("ac_msg");
  u = u.trim().toLowerCase(); c = c.trim();
  if(!u || !c){ if(m) m.textContent = "Γράψε όνομα χρήστη και κωδικό."; return; }
  b.disabled = true; if(m) m.textContent = "Έλεγχος…";
  accCall("CAAUTH", u, c).then(function(j){
    b.disabled = false;
    if(j && j.ok){ accSet({u:u, c:c, name:j.name||"", at:Date.now()}); var d = document.getElementById("accask"); if(d) d.remove(); setTimeout(techAskShow, 250); }
    else if(m) m.textContent = accMsg(j && j.err);
  }).catch(function(){ b.disabled = false; if(m) m.textContent = "Χρειάζεται internet για την πρώτη σύνδεση."; });
});
var ACC_DEL_ARMED = 0;
function confirmDel(){ var m = document.getElementById("ac_dmsg"); if(Date.now() - ACC_DEL_ARMED < 6000) return true; ACC_DEL_ARMED = Date.now(); if(m) m.textContent = "Πάτα ξανά «Διαγραφή λογαριασμού» για επιβεβαίωση."; return false; }
setTimeout(accRecheck, 3000);
