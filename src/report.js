// ===================== Τεχνική έκθεση από κάθε κωδικό βλάβης =====================
// Προσυμπληρώνει μονάδα, βλάβη, ευρήματα και τεχνικό· ο χρήστης γράφει μόνο τα στοιχεία πελάτη.
// Το συνοδευτικό κείμενο το προτείνει η εφαρμογή και ξαναγράφεται μόνο του μέχρι να το αλλάξεις με το χέρι.
var TR = null;
function trButton(key, code, plat){ return '<button class="mini trepbtn" data-trep="'+esc(key)+'|'+esc(plat||"")+'|'+esc(code)+'">'+(typeof mini==="function"?mini('book','epic'):'📄 ')+'<span>Έκθεση πελάτη</span></button>'; }
function trFind(key, code){ var t = T[key]; if(!t) return null; for(var i=0;i<t.codes.length;i++) if(t.codes[i][0].indexOf(code)>=0) return {tbl:t, c:t.codes[i]}; return null; }
// «Καλωδίωση, πλακέτες» → [Καλωδίωση, Πλακέτα εσωτερικής, Πλακέτα εξωτερικής]
function trSteps(st){
  var out = [];
  st.forEach(function(x){ String(x).replace(/\.$/,"").split(/,\s+|\s+·\s+/).forEach(function(y){
    y = y.trim(); if(!y || y.length>90) { if(y) out.push(y); return; }
    if(/^πλακέτ(ες|α)$/i.test(y) || /^πλακέτες\s/i.test(y)){ out.push("Πλακέτα εσωτερικής", "Πλακέτα εξωτερικής"); return; }
    out.push(y.charAt(0).toUpperCase()+y.slice(1));
  }); });
  return out.filter(function(v, i){ return out.indexOf(v)===i; }).slice(0,10);
}
function trCatLabel(){ for(var i=0;i<CATS.length;i++) if(CATS[i].id===S.cat) return CATS[i].label.replace(/\s*\(.*\)$/,""); return ""; }
function trOpen(key, plat, code){
  var f = trFind(key, code); if(!f) return;
  var b = brandObj();
  var st = typeof stepsOf==="function" ? (stepsOf(f.c[2]) || (f.c[2] ? [f.c[2]] : [])) : [];
  var shown = (f.tbl.ch && typeof chCode==="function") ? chCode(f.tbl, code) : code;
  TR = {key:key, code:shown, title:f.c[1], steps:trSteps(st),
        brand:b ? b.n : "", oem:(plat && PLAT[plat] && b && !b.own) ? PLAT[plat].name : "", cat:trCatLabel(), model:S.model||"", ser:(S.fw&&S.fw.ser)||"",
        pick:[], act:"", hid:"", edited:false, date:new Date(), unoff:!!f.tbl.unoff};
  draftLeave();
  if(!document.getElementById("histov") || document.getElementById("histov").style.display!=="flex") ovPush();
  var ov = document.getElementById("histov"); if(!ov){ ov = document.createElement("div"); ov.id = "histov"; document.body.appendChild(ov); }
  ov.style.display = "flex"; document.body.style.overflow = "hidden";
  ov.innerHTML = trFormHtml(); trText(true);
}
function trFormHtml(){
  var t = TECH(), r = TR, inp = function(id, l, v, ph, typ){ return '<label>'+esc(l)+'<input id="tr_'+id+'"'+(typ?' type="'+typ+'"':'')+' value="'+esc(v||"")+'" placeholder="'+esc(ph||"")+'"></label>'; };
  return '<div class="schead"><b>Τεχνική έκθεση</b><button class="mini" id="histclose">✕</button></div>'+
   '<div class="hform card trf">'+
    '<div class="trsec"><div class="trh">1 · Στοιχεία πελάτη <span class="small">(τα μόνα που γράφεις)</span></div>'+
      inp("cust","Ονοματεπώνυμο / επωνυμία","","π.χ. Γ. Παπαδόπουλος")+inp("addr","Διεύθυνση εγκατάστασης","","οδός, αριθμός, περιοχή")+
      '<div class="row2">'+inp("tel","Τηλέφωνο","","69…","tel")+inp("mail","Email (προαιρετικό)","","","email")+'</div></div>'+
    '<div class="trsec"><div class="trh">2 · Μηχάνημα <span class="small">(συμπληρωμένα – διόρθωσε αν χρειάζεται)</span></div>'+
      '<div class="row2">'+inp("brand","Μάρκα",r.brand)+inp("cat","Τύπος",r.cat)+'</div>'+
      '<div class="row2">'+inp("model","Μοντέλο",r.model,"από το ταμπελάκι")+inp("ser","Σειριακός",r.ser)+'</div></div>'+
    '<div class="trsec"><div class="trh">3 · Βλάβη</div>'+
      '<div class="trcode"><span class="code">'+esc(r.code)+'</span><b>'+esc(r.title)+'</b></div>'+
      (r.steps.length?'<div class="small" style="margin:8px 0 4px">Τι βρήκες χαλασμένο; <span class="small">(πάτα ό,τι ισχύει)</span></div><div class="chips trpick">'+r.steps.map(function(s, i){ return '<button class="chip" data-trpk="'+i+'">'+esc(s)+'</button>'; }).join("")+'</div>':'')+
      '<label>Άλλο εξάρτημα / εύρημα<input id="tr_other" placeholder="π.χ. πυκνωτής ανεμιστήρα 2,5 µF"></label>'+'<div class="small" style="margin:10px 0 4px">Τι χρειάζεται;</div><div class="tract">'+[["repair","Επισκευή εξαρτήματος"],["repl","Αντικατάσταση εξαρτήματος"],["unit","Αντικατάσταση μονάδας (εσωτερική & εξωτερική)"],["check","Χρειάζεται διερεύνηση"],["done","Φτιάχτηκε σήμερα"]].map(function(o, i){ return '<button class="chip'+(i<2?' big':i===2?' big wide':'')+(r.act===o[0]?' on':'')+'" data-tract="'+o[0]+'">'+o[1]+'</button>'; }).join("")+'</div><div class="small" id="tr_acthint" style="margin-top:6px">Διάλεξε ένα για να γραφτεί το συμπέρασμα στο κείμενο.</div></div>'+
    '<div class="trsec"><div class="trh">4 · Συνοδευτικό κείμενο <span class="small">(προτεινόμενο – μπορείς να το αλλάξεις)</span></div>'+
      '<textarea id="tr_txt" rows="9"></textarea><button class="mini" id="tr_regen" type="button">↺ Ξαναγράψε το προτεινόμενο</button></div>'+
    '<div class="trsec"><div class="trh">5 · Τεχνικός</div>'+
      '<div class="row2">'+inp("tname","Ονοματεπώνυμο",techNameOf(t))+inp("tcomp","Επωνυμία",t.company)+'</div>'+
      '<div class="row2">'+inp("tphone","Τηλέφωνο",t.phone,"","tel")+inp("tcert","Πιστοποίηση F‑gas",t.cert)+'</div>'+
      '<div class="small">Αποθηκεύονται για την επόμενη φορά.</div></div>'+
    '<div class="trh" style="margin-top:12px">6 · Αποστολή στον πελάτη</div>'+
    '<div class="trsend"><button class="trs trs-wa" data-trsend="wa">WhatsApp</button><button class="trs trs-vb" data-trsend="vb">Viber</button><button class="trs trs-em" data-trsend="em">Email</button></div>'+
    '<div class="small" id="tr_sendmsg">Στέλνεται ως PDF. Στο κινητό ανοίγει η λίστα εφαρμογών – διάλεξε αυτή που πάτησες.</div>'+
    '<div class="scbtns" style="margin-top:8px"><button class="mini prim" id="tr_pdf">📄 Άνοιγμα PDF</button><button class="mini" id="tr_print">🖨️ Εκτύπωση</button></div>'+
    '<div class="scbtns" style="margin-top:6px"><button class="mini" id="tr_save">💾 Αποθήκευση στους πελάτες</button></div>'+
    '<div class="small" id="tr_saved" role="status">Με την αποστολή αποθηκεύεται και στους πελάτες σου.</div>'+
   '</div>';
}
function trVal(id){ var e = document.getElementById("tr_"+id); return e ? String(e.value).trim() : ""; }
function trDate(){ return TR.date.toLocaleDateString("el-GR"); }
function trSuggest(){
  var r = TR, unit = "κλιματιστική μονάδα"+(trVal("brand")?" "+trVal("brand"):"")+(trVal("cat")?" ("+trVal("cat")+")":"")+(trVal("model")?", μοντέλο "+trVal("model"):"");
  var found = r.pick.map(function(i){ return r.steps[i]; }).concat(trVal("other")?[trVal("other")]:[]).filter(Boolean), fl = found.join(", ").toLowerCase();
  var act = r.act, L = [];
  L.push("Κατά την επίσκεψή μας στις "+trDate()+" ελέγξαμε την "+unit+(trVal("ser")?" (σειριακός "+trVal("ser")+")":"")+".");
  L.push(r.unoff ? "Η μονάδα εμφάνιζε τον κωδικό βλάβης "+r.code+", που σύμφωνα με διαθέσιμες πληροφορίες σημαίνει «"+r.title.replace(/^\([^)]*\)\s*/,"")+"»." : "Η μονάδα εμφάνιζε τον κωδικό βλάβης "+r.code+", που σύμφωνα με τον πίνακα αυτοδιάγνωσης του κατασκευαστή σημαίνει «"+r.title+"».");
  // Χωρίς επιλογή του τεχνικού δεν γράφεται συμπέρασμα ούτε υπόσχεση για προσφορά.
  if(!act){ if(found.length) L.push("Εντοπίστηκε πρόβλημα σε: "+fl+"."); }
  else if(act==="done") L.push(found.length ? "Εντοπίστηκε πρόβλημα σε: "+fl+". Η βλάβη αποκαταστάθηκε και η μονάδα δοκιμάστηκε σε λειτουργία ψύξης/θέρμανσης χωρίς να επανεμφανιστεί ο κωδικός." : "Η βλάβη αποκαταστάθηκε και η μονάδα δοκιμάστηκε σε λειτουργία χωρίς να επανεμφανιστεί ο κωδικός.");
  else if(act==="check") L.push("Ελέγχθηκαν"+(r.steps.length?" τα σημεία που προβλέπει ο κατασκευαστής ("+r.steps.slice(0,4).join(", ").toLowerCase()+")":" τα βασικά σημεία")+". Για τον ακριβή εντοπισμό της αιτίας απαιτείται περαιτέρω διερεύνηση, η οποία θα πραγματοποιηθεί σε νέα επίσκεψη.");
  else if(act==="unit"){ L.push((found.length?"Από τους ελέγχους διαπιστώθηκε βλάβη σε: "+fl+". ":"")+"Η επισκευή της μονάδας δεν είναι εφικτή ή δεν συμφέρει οικονομικά (π.χ. μη διαθεσιμότητα ανταλλακτικού ή κόστος επισκευής δυσανάλογο με την αξία και την ηλικία της μονάδας).");
    L.push("Προτείνεται η αντικατάσταση ολόκληρης της κλιματιστικής μονάδας (εσωτερική και εξωτερική) με νέα, αντίστοιχης ή μεγαλύτερης απόδοσης. Μια νέα μονάδα έχει συνήθως καλύτερη ενεργειακή απόδοση και συνοδεύεται από εγγύηση κατασκευαστή, ενώ το ψυκτικό της παλιάς μονάδας θα ανακτηθεί σύμφωνα με τον Κανονισμό (ΕΕ) 2024/573 για τα F‑gas."); }
  else if(act==="repair") L.push((fl?"Από τους ελέγχους διαπιστώθηκε βλάβη σε: "+fl+". ":"Από τους ελέγχους διαπιστώθηκε βλάβη που χρειάζεται επισκευή. ")+(/πλακέτ/i.test(fl)?"Η πλακέτα μπορεί να επισκευαστεί σε εξειδικευμένο εργαστήριο ηλεκτρονικών, ως οικονομικότερη λύση από την αντικατάσταση. Μετά την επισκευή θα επανατοποθετηθεί και θα γίνει δοκιμή λειτουργίας.":"Απαιτείται επισκευή / αποκατάσταση ώστε η μονάδα να λειτουργήσει κανονικά."));
  else L.push((fl?"Από τους ελέγχους διαπιστώθηκε ότι "+(found.length>1?"τα εξής εξαρτήματα είναι ελαττωματικά: ":"είναι ελαττωματικό το εξάρτημα: ")+fl+". Απαιτείται αντικατάσταση"+(found.length>1?" τους":""):"Από τους ελέγχους διαπιστώθηκε ελαττωματικό εξάρτημα. Απαιτείται αντικατάσταση")+" με γνήσιο ανταλλακτικό του κατασκευαστή.");
  if(act==="unit") L.push("Μέχρι την αντικατάσταση συνιστάται να μη χρησιμοποιείται η μονάδα. Η προσφορά για τη νέα μονάδα και την εγκατάσταση θα σας αποσταλεί ξεχωριστά.");
  else if(act && act!=="done") L.push("Μέχρι την ολοκλήρωση της επισκευής συνιστάται να μη χρησιμοποιείται η μονάδα, για να αποφευχθεί περαιτέρω ζημιά. Η προσφορά για ανταλλακτικά και εργασία θα σας αποσταλεί ξεχωριστά.");
  L.push("Παραμένουμε στη διάθεσή σας για οποιαδήποτε διευκρίνιση.");
  return L.join("\n\n");
}
function trText(force){ var e = document.getElementById("tr_txt"); if(!e) return; if(force || !TR.edited){ e.value = trSuggest(); TR.edited = false; } }
function trSaveTech(){ var t = TECH(); if(trVal("tname")!==techNameOf(t)){ var p = trVal("tname").split(/\s+/); t.last = upGr(p[0]||""); t.first = upGr(p.slice(1).join(" ")); } t.name = upGr(trVal("tname")); t.company = upGr(trVal("tcomp")); t.phone = trVal("tphone"); t.cert = trVal("tcert"); LS.set("vl_tech", t); }
function trReportHtml(){
  var row = function(l, v){ return v ? '<tr><th>'+esc(l)+'</th><td>'+esc(v)+'</td></tr>' : ''; }, t = TECH();
  return '<div class="rp-h"><div><b style="font-size:19px">'+esc(trVal("tcomp")||t.company||"Τεχνική έκθεση")+'</b>'+(trVal("tname")?'<br>'+esc(trVal("tname")):'')+(trVal("tphone")?'<br>'+esc(trVal("tphone")):'')+(trVal("tcert")?'<br>Πιστ. F‑gas: '+esc(trVal("tcert")):'')+'</div>'+
    '<div style="text-align:right"><b style="font-size:17px">ΤΕΧΝΙΚΗ ΕΚΘΕΣΗ</b><br>'+esc(trDate())+'</div></div>'+
    '<table class="rp-t">'+row("Πελάτης", trVal("cust"))+row("Διεύθυνση", trVal("addr"))+row("Τηλέφωνο", trVal("tel"))+row("Email", trVal("mail"))+
      row("Μονάδα", [trVal("brand"), trVal("cat"), trVal("model")].filter(Boolean).join(" · "))+row("Σειριακός", trVal("ser"))+
      row("Κωδικός βλάβης", TR.code+" – "+TR.title)+row("Ευρήματα", TR.pick.map(function(i){ return TR.steps[i]; }).concat(trVal("other")?[trVal("other")]:[]).join(", "))+'</table>'+
    '<div class="rp-txt">'+esc(trVal("txt")).replace(/\n/g,"<br>")+'</div>'+
    '<div class="rp-s"><div>Ο τεχνικός<br><div class="rp-l"></div>'+esc(trVal("tname"))+'</div><div>Ο πελάτης<br><div class="rp-l"></div>'+esc(trVal("cust"))+'</div></div>';
}
function trPlain(){
  var L = ["ΤΕΧΝΙΚΗ ΕΚΘΕΣΗ – "+trDate()];
  if(trVal("cust")) L.push("Πελάτης: "+trVal("cust")); if(trVal("addr")) L.push("Διεύθυνση: "+trVal("addr"));
  L.push("Μονάδα: "+[trVal("brand"), trVal("cat"), trVal("model")].filter(Boolean).join(" · ")); if(trVal("ser")) L.push("Σειριακός: "+trVal("ser"));
  L.push("Κωδικός βλάβης: "+TR.code+" – "+TR.title, "", trVal("txt"), "");
  L.push([trVal("tname"), trVal("tcomp"), trVal("tphone"), trVal("tcert")?("πιστ. F‑gas "+trVal("tcert")):""].filter(Boolean).join(" · "));
  return L.join("\n");
}
// Αποθήκευση στους πελάτες: μία εγγραφή ανά έκθεση. Νέα αποστολή ή αποθήκευση ενημερώνει την ίδια.
function trStore(){
  var m = document.getElementById("tr_saved"), say = function(t){ if(m) m.textContent = t; };
  if(!trVal("cust") && !trVal("tel")){ say("⚠️ Δεν αποθηκεύτηκε στους πελάτες: βάλε όνομα ή τηλέφωνο πελάτη."); return false; }
  var o = {cust:[trVal("cust"), trVal("addr")].filter(Boolean).join(" – "), tel:trVal("tel"), brand:trVal("brand"), oem:TR.oem, model:trVal("model"), ser:trVal("ser"), code:TR.code,
    fix:TR.pick.map(function(i){ return TR.steps[i]; }).concat(trVal("other")?[trVal("other")]:[]).join(", "), note:trVal("txt")};
  var h = TR.hid ? HIST.filter(function(x){ return x.id===TR.hid; })[0] : null, isNew = !h;
  if(isNew){ h = {id:"h"+Date.now().toString(36), ts:Date.now(), cat:S.cat}; HIST.push(h); }
  for(var k in o) h[k] = o[k];
  if(!histSave()){ say("⚠️ Δεν αποθηκεύτηκε στους πελάτες."); return false; }
  TR.hid = h.id; say(isNew ? "✅ Αποθηκεύτηκε στους πελάτες." : "✅ Ενημερώθηκε στους πελάτες."); return true;
}
document.addEventListener("click", function(e){
  var el = e.target.closest("[data-trep],[data-trpk],[data-tract],#tr_regen,#tr_print,#tr_pdf,[data-trsend],#tr_save"); if(!el) return;
  if(el.hasAttribute("data-trep")){ var a = el.getAttribute("data-trep").split("|"); trOpen(a[0], a[1], a.slice(2).join("|")); return; }
  if(!TR) return;
  if(el.hasAttribute("data-trpk")){ var i = +el.getAttribute("data-trpk"), k = TR.pick.indexOf(i); if(k>=0) TR.pick.splice(k,1); else TR.pick.push(i); el.classList.toggle("on", k<0); trText(); return; }
  if(el.hasAttribute("data-tract")){ TR.act = el.getAttribute("data-tract"); [].forEach.call(document.querySelectorAll("[data-tract]"), function(x){ x.classList.toggle("on", x===el); }); var ah = document.getElementById("tr_acthint"); if(ah) ah.hidden = true; trText(); return; }
  if(el.id==="tr_regen"){ trText(true); return; }
  trSaveTech();
  if(el.id==="tr_print"){ var w = document.getElementById("printarea"); if(!w){ w = document.createElement("div"); w.id = "printarea"; document.body.appendChild(w); } w.innerHTML = trReportHtml();
    document.documentElement.classList.add("printing"); setTimeout(function(){ try{ window.print(); }catch(x){} setTimeout(function(){ document.documentElement.classList.remove("printing"); }, 500); }, 50); return; }
  if(el.id==="tr_pdf"){ trPdfOpen(); return; }
  if(el.hasAttribute("data-trsend")){ trSend(el.getAttribute("data-trsend")); return; }
  if(el.id==="tr_save"){ trStore(); return; }
});
document.addEventListener("input", function(e){
  var t = e.target; if(!TR || !t.id || t.id.indexOf("tr_")!==0) return;
  if(t.id==="tr_txt"){ TR.edited = true; return; }
  if(/^tr_(brand|cat|model|ser|other)$/.test(t.id)) trText();
});

// ===================== Στοιχεία τεχνικού: ζητούνται μία φορά στο ξεκίνημα =====================
// Όνομα, επώνυμο, αριθμός πιστοποίησης F-gas (αν υπάρχει). Μένουν ΜΟΝΟ σε αυτό το κινητό.
// Γράφονται πάντα με ΚΕΦΑΛΑΙΑ χωρίς τόνους (π.χ. «ΚΑΛΥΒΑΣ ΠΕΤΡΟΣ»).
function upGr(v){ return String(v||"").normalize("NFD").replace(/\u0301/g,"").normalize("NFC").toUpperCase(); }
document.addEventListener("input", function(e){ var t = e.target; if(!t || !t.id || !/^(ta_(first|last|company)|tf_(first|last|company)|tr_(tname|tcomp))$/.test(t.id)) return;
  var u = upGr(t.value); if(u!==t.value){ var p = t.selectionStart; t.value = u; try{ t.setSelectionRange(p, p); }catch(x){} } });
function techNameOf(t){ t = t||{}; return [t.last, t.first].filter(Boolean).join(" ") || t.name || ""; }
function techAskShow(){
  if(!termsOk()) return;
  if(typeof accNeeded==='function' && accNeeded()){ accShow(); return; }
  var t = TECH(); if((t.last && t.first) || SS.get("vl_techlater", false) || (navigator.webdriver && !window.__techAskTest)) return;
  if(document.getElementById("techask")) return;
  var d = document.createElement("div"); d.id = "techask"; d.className = "taov";
  var f = function(k, l, ph, v, req){ return '<label>'+esc(l)+(req?'':' <span class="small">(αν έχεις)</span>')+'<input id="ta_'+k+'" value="'+esc(v||"")+'" placeholder="'+esc(ph)+'" autocapitalize="characters"></label>'; };
  var nm = String(t.name||"").trim().split(/\s+/);
  d.innerHTML = '<div class="tabox card" role="dialog" aria-modal="true" aria-labelledby="tah"><div class="tahd">'+(typeof mini==="function"?mini('protect'):'')+'<div><b id="tah">Στοιχεία τεχνικού</b><div class="small">Μπαίνουν αυτόματα στις τεχνικές εκθέσεις, στις αναφορές και στο βιβλίο F‑gas.</div></div></div>'+
    f("first","Όνομα","π.χ. ΓΙΩΡΓΟΣ", t.first||(nm.length>1?nm.slice(1).join(" "):""), true)+f("last","Επώνυμο","π.χ. ΠΑΠΑΔΟΠΟΥΛΟΣ", t.last||(nm.length?nm[0]:""), true)+
    f("cert","Αρ. αναφοράς πιστοποιητικού F‑gas","π.χ. 9/0000", t.cert, false)+
    f("company","Επωνυμία εταιρείας","", t.company, false)+f("phone","Τηλέφωνο","", t.phone, false)+
    '<div class="small" id="ta_msg"></div><div class="scbtns"><button class="mini prim" id="ta_ok">Αποθήκευση</button><button class="mini" id="ta_later">Αργότερα</button></div>'+
    '<div class="small" style="margin-top:8px">Μένουν μόνο σε αυτό το κινητό – δεν στέλνονται πουθενά. Τα αλλάζεις από το μενού ⋯ › Στοιχεία τεχνικού.</div></div>';
  document.body.appendChild(d);
}
document.addEventListener("click", function(e){
  var b = e.target.closest("#ta_ok,#ta_later"); if(!b) return;
  var d = document.getElementById("techask");
  if(b.id==="ta_later"){ SS.set("vl_techlater", true); if(d) d.remove(); return; }
  var v = function(k){ var x = document.getElementById("ta_"+k); return x ? x.value.trim() : ""; };
  if(!v("first") || !v("last")){ var m = document.getElementById("ta_msg"); if(m) m.textContent = "Γράψε όνομα και επώνυμο."; return; }
  var t = TECH(); t.first = upGr(v("first")); t.last = upGr(v("last")); t.name = techNameOf(t); t.cert = v("cert"); t.company = upGr(v("company")); t.phone = v("phone");
  LS.set("vl_tech", t); if(d) d.remove();
});
// ---------- Όροι χρήσης & απόρρητο: αποδοχή μία φορά ----------
var TERMS_VER = "2026-12-06d";
function termsOk(){ return LS.get("vl_terms", "")===TERMS_VER || (navigator.webdriver && !window.__termsTest); }
function termsAskShow(){
  if(termsOk() || document.getElementById("termsask")) return;
  var d = document.createElement("div"); d.id = "termsask"; d.className = "taov";
  d.innerHTML = '<div class="tabox card" role="dialog" aria-modal="true" aria-labelledby="tmh"><div class="tahd">'+(typeof mini==="function"?mini('protect'):'')+'<div><b id="tmh">Καλώς ήρθες στο CheckAir</b><div class="small">Πριν ξεκινήσεις</div></div></div>'+
    '<ul class="tmul"><li>Το CheckAir <b>συμβουλεύει – δεν δίνει οδηγίες εργασίας</b>. Κάθε εργασία την κάνεις με δική σου ευθύνη, τηρώντας τους κανόνες ασφαλείας και το manual του μοντέλου.</li><li>Ο πάροχος δεν ευθύνεται για τραυματισμό ή ζημιά από εργασίες που έγιναν με βάση την εφαρμογή.</li><li>Ό,τι γράφεις (πελάτες, εκθέσεις) <b>μένει μόνο στο κινητό σου</b>. Χωρίς διαφημίσεις, χωρίς παρακολούθηση.</li><li>Οι μάρκες ανήκουν στους κατασκευαστές τους· η εφαρμογή δεν συνδέεται με αυτούς.</li></ul>'+
    '<label class="tmchk"><input type="checkbox" id="tm_ck"><span>Διάβασα και αποδέχομαι τους <a href="terms.html" target="_blank" rel="noopener">Όρους χρήσης</a>, την <a href="disclaimer.html" target="_blank" rel="noopener">Αποποίηση ευθύνης</a> και την <a href="privacy.html" target="_blank" rel="noopener">Πολιτική απορρήτου</a></span></label>'+
    '<div class="small" id="tm_msg"></div><button class="mini prim" id="tm_ok" style="width:100%;height:48px;margin-top:8px;font-size:16px">Συνέχεια</button></div>';
  document.body.appendChild(d);
}
document.addEventListener("click", function(e){
  if(!e.target.closest("#tm_ok")) return;
  var c = document.getElementById("tm_ck");
  if(!c || !c.checked){ var m = document.getElementById("tm_msg"); if(m) m.textContent = "Τσέκαρε ότι αποδέχεσαι για να συνεχίσεις."; return; }
  LS.set("vl_terms", TERMS_VER); var d = document.getElementById("termsask"); if(d) d.remove(); setTimeout(techAskShow, 250);
});
document.addEventListener("click", function(e){
  var b = e.target.closest("#mn_terms,#mn_privacy,#mn_disc"); if(!b) return;
  window.open(b.id==="mn_terms" ? "terms.html" : b.id==="mn_disc" ? "disclaimer.html" : "privacy.html", "_blank", "noopener");
});
setTimeout(termsAskShow, 500);
setTimeout(techAskShow, 700);


// ===================== PDF της τεχνικής έκθεσης (φτιάχνεται μέσα στο κινητό, χωρίς ίντερνετ) =====================
// Κάθε σελίδα ζωγραφίζεται σε καμβά A4 (150 dpi) και μπαίνει ως εικόνα JPEG σε αρχείο PDF.
function trPdfPages(){
  var W = 1240, H = 1754, M = 95, pages = [], c, x, y, t = TECH();
  var F = "Helvetica, Arial, 'Segoe UI', sans-serif";
  function page(){ c = document.createElement("canvas"); c.width = W; c.height = H; x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0,0,W,H); x.textBaseline = "top"; pages.push(c); y = M; }
  function font(sz, w){ x.font = (w||"400")+" "+sz+"px "+F; }
  function wrap(txt, maxW){ var out = []; String(txt||"").split("\n").forEach(function(par){ var words = par.split(/\s+/), line = ""; if(!par.trim()){ out.push(""); return; } words.forEach(function(w){ var tst = line ? line+" "+w : w; if(x.measureText(tst).width > maxW && line){ out.push(line); line = w; } else line = tst; }); out.push(line); }); return out; }
  function need(h){ if(y + h > H - M - 40){ footer(); page(); } }
  function footer(){ font(20); x.fillStyle = "#8C949C"; x.fillText("Τεχνική έκθεση · "+trDate()+" · σελ. "+pages.length, M, H - M + 10); }
  page();
  // κεφαλίδα
  var comp = trVal("tcomp") || t.company || "", tn = trVal("tname"), tp = trVal("tphone"), tc = trVal("tcert");
  font(38, "700"); x.fillStyle = "#1E3A6E"; x.fillText(comp || tn || "Τεχνική έκθεση", M, y);
  font(24); x.fillStyle = "#333"; var hy = y + 52;
  [comp && tn ? tn : "", tp ? "Τηλ. "+tp : "", tc ? "Πιστ. F‑gas: "+tc : ""].filter(Boolean).forEach(function(l){ x.fillText(l, M, hy); hy += 32; });
  font(34, "700"); x.fillStyle = "#1E3A6E"; x.textAlign = "right"; x.fillText("ΤΕΧΝΙΚΗ ΕΚΘΕΣΗ", W - M, y); font(24); x.fillStyle = "#333"; x.fillText(trDate(), W - M, y + 48); x.textAlign = "left";
  y = Math.max(hy, y + 90) + 14;
  x.fillStyle = "#1E3A6E"; x.fillRect(M, y, (W-2*M)*0.78, 8); x.fillStyle = "#E5372C"; x.fillRect(M + (W-2*M)*0.78, y, (W-2*M)*0.22, 8); y += 36;
  // πίνακας στοιχείων
  var rows = [["Πελάτης", trVal("cust")], ["Διεύθυνση", trVal("addr")], ["Τηλέφωνο", trVal("tel")], ["Email", trVal("mail")],
    ["Μονάδα", [trVal("brand"), trVal("cat"), trVal("model")].filter(Boolean).join(" · ")], ["Σειριακός", trVal("ser")],
    ["Κωδικός βλάβης", TR.code+" – "+TR.title], ["Ευρήματα", TR.pick.map(function(i){ return TR.steps[i]; }).concat(trVal("other")?[trVal("other")]:[]).join(", ")]].filter(function(r){ return r[1]; });
  var LW = 270, VW = W - 2*M - LW - 20;
  rows.forEach(function(r, i){
    font(26); var lines = wrap(r[1], VW), h = Math.max(1, lines.length) * 36 + 20; need(h);
    if(i % 2 === 0){ x.fillStyle = "#F1F4F8"; x.fillRect(M, y, W-2*M, h); }
    font(24, "700"); x.fillStyle = "#1E3A6E"; x.fillText(r[0], M + 14, y + 12);
    font(26); x.fillStyle = "#111"; lines.forEach(function(l, k){ x.fillText(l, M + LW + 20, y + 10 + k*36); });
    y += h;
  });
  y += 34;
  // κείμενο
  font(28); x.fillStyle = "#111";
  wrap(trVal("txt"), W - 2*M).forEach(function(l){ need(42); x.fillText(l, M, y); y += l ? 42 : 24; });
  // υπογραφές
  need(220); y += 70; var cw = (W - 2*M - 80)/2;
  [["Ο τεχνικός", tn], ["Ο πελάτης", trVal("cust")]].forEach(function(sg, i){ var sx = M + i*(cw + 80); font(24); x.fillStyle = "#333"; x.fillText(sg[0], sx, y); x.strokeStyle = "#555"; x.lineWidth = 2; x.beginPath(); x.moveTo(sx, y + 110); x.lineTo(sx + cw, y + 110); x.stroke(); font(24); x.fillText(sg[1]||"", sx, y + 122); });
  footer();
  return pages;
}
function trPdfBlob(){
  var pages = trPdfPages(), enc = new TextEncoder(), parts = [], off = 0, offs = [];
  function add(d){ var b = typeof d === "string" ? enc.encode(d) : d; parts.push(b); off += b.length; }
  function b64(u){ var bin = atob(u.split(",")[1]), a = new Uint8Array(bin.length); for(var i=0;i<bin.length;i++) a[i] = bin.charCodeAt(i); return a; }
  var n = pages.length, kids = [];
  for(var i=0;i<n;i++) kids.push((3 + i*3)+" 0 R");
  add("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  offs[1] = off; add("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  offs[2] = off; add("2 0 obj\n<< /Type /Pages /Kids ["+kids.join(" ")+"] /Count "+n+" >>\nendobj\n");
  pages.forEach(function(cv, i){
    var pid = 3 + i*3, cid = pid + 1, iid = pid + 2, img = b64(cv.toDataURL("image/jpeg", 0.9));
    var cs = "q 595.28 0 0 841.89 0 0 cm /Im"+i+" Do Q";
    offs[pid] = off; add(pid+" 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im"+i+" "+iid+" 0 R >> >> /Contents "+cid+" 0 R >>\nendobj\n");
    offs[cid] = off; add(cid+" 0 obj\n<< /Length "+cs.length+" >>\nstream\n"+cs+"\nendstream\nendobj\n");
    offs[iid] = off; add(iid+" 0 obj\n<< /Type /XObject /Subtype /Image /Width "+cv.width+" /Height "+cv.height+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+img.length+" >>\nstream\n"); add(img); add("\nendstream\nendobj\n");
  });
  var total = 3 + n*3, xref = off, xr = "xref\n0 "+total+"\n0000000000 65535 f \n";
  for(var k=1;k<total;k++) xr += ("0000000000"+offs[k]).slice(-10)+" 00000 n \n";
  add(xr+"trailer\n<< /Size "+total+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF");
  return new Blob(parts, {type:"application/pdf"});
}
var TR_LAT = {α:"a",β:"v",γ:"g",δ:"d",ε:"e",ζ:"z",η:"i",θ:"th",ι:"i",κ:"k",λ:"l",μ:"m",ν:"n",ξ:"x",ο:"o",π:"p",ρ:"r",σ:"s",ς:"s",τ:"t",υ:"y",φ:"f",χ:"ch",ψ:"ps",ω:"o"};
function trLatin(s){ return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[α-ω]/g, function(ch){ return TR_LAT[ch]||""; }); }
function trPdfName(){ var c = trLatin(trVal("cust")||"pelatis").replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"").slice(0,30) || "pelatis"; var d = TR.date; return "Texniki_ekthesi_"+c+"_"+d.getFullYear()+("0"+(d.getMonth()+1)).slice(-2)+("0"+d.getDate()).slice(-2)+".pdf"; }
function trMsg(t){ var m = document.getElementById("tr_sendmsg"); if(m){ m.textContent = t; m.classList.add("on"); } }
function trPdfOpen(){
  trSaveTech(); var b = trPdfBlob(), u = URL.createObjectURL(b), a = document.createElement("a");
  a.href = u; a.download = trPdfName(); a.target = "_blank"; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){ URL.revokeObjectURL(u); }, 60000);
}
function trPhoneIntl(p){ var d = String(p||"").replace(/\D/g,""); if(/^00/.test(d)) d = d.slice(2); if(/^(69|2)\d{8}$/.test(d)) d = "30"+d; return d; }
function trSend(how){
  trSaveTech(); trStore();
  var name = trPdfName(), blob = trPdfBlob(), file = null, txt = trPlain(), subj = "Τεχνική έκθεση – "+trDate();
  try{ file = new File([blob], name, {type:"application/pdf"}); }catch(e){}
  var appName = {wa:"WhatsApp", vb:"Viber", em:"Email (Mail/Gmail)"}[how];
  // Κινητό: στέλνουμε το ίδιο το PDF – ανοίγει η λίστα εφαρμογών του κινητού
  if(file && navigator.canShare && navigator.canShare({files:[file]})){
    trMsg("Στη λίστα που άνοιξε πάτα «"+appName+"».");
    navigator.share({files:[file], title:subj, text:"Τεχνική έκθεση"+(trVal("cust")?" – "+trVal("cust"):"")}).then(function(){ trMsg("✅ Στάλθηκε."); }, function(err){ if(err && err.name==="AbortError") trMsg("Η αποστολή ακυρώθηκε."); else trLinkSend(how, txt, subj, true); });
    return;
  }
  trLinkSend(how, txt, subj, false);
}
// Υπολογιστής / χωρίς κοινοποίηση αρχείου: κατεβαίνει το PDF και ανοίγει η εφαρμογή με το κείμενο
function trLinkSend(how, txt, subj, already){
  if(!already) trPdfOpen();
  var tel = trPhoneIntl(trVal("tel")), em = trVal("mail"), url;
  if(how==="wa") url = "https://wa.me/"+(tel||"")+"?text="+encodeURIComponent(txt);
  else if(how==="vb") url = "viber://forward?text="+encodeURIComponent(txt);
  else url = "mailto:"+encodeURIComponent(em)+"?subject="+encodeURIComponent(subj)+"&body="+encodeURIComponent(txt+"\n\n(Επισυνάπτεται η τεχνική έκθεση σε PDF.)");
  trMsg("Το PDF κατέβηκε («"+trPdfName()+"»). Επισύναψέ το στο μήνυμα που άνοιξε.");
  window.open(url, "_blank");
}
