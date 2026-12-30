// ===================== Ατζέντα ραντεβού (μένει μόνο στο κινητό) =====================
var AG = LS.get("vl_appt", []); if(!Array.isArray(AG)) AG = [];
var AG_JOBS_DEF = [
  {k:"ins", n:"Εγκατάσταση κλιματιστικού", m:120, u:1, b:1, ic:"🛠️"},
  {k:"srv", n:"Συντήρηση κλιματιστικού", m:30, u:1, ic:"🧽"},
  {k:"rep", n:"Βλάβη / επισκευή", m:60, ic:"⚠️"},
  {k:"hp",  n:"Εγκατάσταση αντλίας θερμότητας", m:480, ic:"🔥"},
  {k:"fg",  n:"Έλεγχος διαρροών F‑gas", m:45, ic:"❄️"},
  {k:"aut", n:"Αυτοψία / προσφορά", m:30, ic:"📋"}
];
var AG_BTU = [9000, 12000, 18000, 24000];
// μία φορά: το ωράριο ξεκινά 08:30 (αν είχε μείνει η παλιά προεπιλογή 08:00)
(function(){ try{ if(LS.get("vl_agcfgv", 0) >= 2) return; var c = LS.get("vl_agcfg", null); if(c && c.start==="08:00"){ c.start = "08:30"; LS.set("vl_agcfg", c); } LS.set("vl_agcfgv", 2); }catch(x){} })();
// μία φορά: οι παλιές προεπιλεγμένες διάρκειες γίνονται οι νέες (εγκατάσταση 2ω/μονάδα, συντήρηση 30′/μονάδα, βλάβη 1ω)
(function(){ try{ if(LS.get("vl_jobsv", 0) >= 2) return; var j = LS.get("vl_jobs", null);
  if(Array.isArray(j)){ var old = {srv:60, rep:90, ins:180}, nw = {srv:30, rep:60, ins:120}; j.forEach(function(x){ if(old[x.k]!==undefined && +x.m===old[x.k]) x.m = nw[x.k]; if(x.k==="srv" && x.n==="Συντήρηση / service") x.n = "Συντήρηση κλιματιστικού"; if(x.k==="rep" && x.n==="Επισκευή βλάβης") x.n = "Βλάβη / επισκευή"; });
    var ord = {ins:0, srv:1, rep:2}; j.sort(function(a,b){ return (ord[a.k]!=null?ord[a.k]:9) - (ord[b.k]!=null?ord[b.k]:9); }); LS.set("vl_jobs", j); }
  LS.set("vl_jobsv", 2); }catch(x){} })();
var AG_DAYS = ["Κυριακή","Δευτέρα","Τρίτη","Τετάρτη","Πέμπτη","Παρασκευή","Σάββατο"];
var AG_MSG_DEF = "Καλησπέρα σας! Σας υπενθυμίζω το ραντεβού μας {πότε} στις {ώρα} για {εργασία}. Αν χρειάζεται αλλαγή, ενημερώστε με. {υπογραφή}";
function agSave(){ return LS.set("vl_appt", AG); }
// Ίδια ατζέντα σε δύο καρτέλες / παράθυρα: αν άλλαξε αλλού, την ξαναδιαβάζουμε, ώστε η επόμενη αποθήκευση εδώ να μη σβήσει ραντεβού που σώθηκε εκεί.
function agReload(){
  try{ var raw = localStorage.getItem("vl_appt")||"[]"; if(raw===JSON.stringify(AG)) return false; }catch(x){ return false; }
  var L = LS.get("vl_appt", []); AG = Array.isArray(L) ? L : [];
  var ov = document.getElementById("histov"); if(ov && ov.style.display==="flex" && ov.querySelector(".agnav") && !document.getElementById("agsave")) agGo("agenda");   // ανοιχτή εβδομάδα: δείξε τα νέα
  if(typeof agNavDot==="function") agNavDot();
  return true;
}
window.addEventListener("storage", function(e){ if((!e.storageArea || e.storageArea===localStorage) && (e.key===null || e.key==="vl_appt")) agReload(); });
document.addEventListener("visibilitychange", function(){ if(document.visibilityState==="visible") agReload(); });

// ===== Πρόχειρο ραντεβού =====
// Ό,τι γράφεις στη φόρμα ραντεβού κρατιέται αν φύγεις χωρίς αποθήκευση («πίσω», άλλη καρτέλα, κλείσιμο) και σε περιμένει στην ίδια φόρμα.
// Μένει μόνο στη συσκευή και δεν μπαίνει στα αντίγραφα (κλειδί χωρίς «vl_»). Κρατάμε έως 5: ένα για νέο ραντεβού και ένα για κάθε ραντεβού που άλλαζες.
var AGD_KEY = "ca_agdraft", AGF = null, AGD_T = 0, AGD_USED = null;
function agDrafts(){ var L = LS.get(AGD_KEY, []); return Array.isArray(L) ? L.filter(function(d){ return d && d.o && typeof d.id==="string"; }) : []; }
function agDraftsSet(L){ try{ if(L.length) localStorage.setItem(AGD_KEY, JSON.stringify(L)); else localStorage.removeItem(AGD_KEY); return true; }catch(x){ return false; } }
function agDraftGet(id){ return agDrafts().filter(function(d){ return d.id===(id||""); })[0] || null; }
function agDraftDel(id){ var L = agDrafts(), K = L.filter(function(d){ return d.id!==(id||""); }); if(K.length!==L.length) agDraftsSet(K); }
function agFormRead(){
  var g = function(k){ var x = document.getElementById("ag_"+k); return x ? String(x.value).trim() : ""; }, fs = agFormState();
  return {cust:g("cust"), tel:g("tel"), addr:g("addr"), job:g("job"), d:g("d"), t:g("t"), dur:g("dur"), note:g("note"), price:g("price"), units:fs.units||null, qty:fs.qty||0};
}
// «Γραμμένα»: μόνο ό,τι πληκτρολογείται. Αλλαγή μέρας/ώρας/εργασίας με ένα πάτημα δεν αφήνει πρόχειρο.
function agTyped(o){ return [o.cust, o.tel, o.addr, o.note, o.price].join("\u0001"); }
function agDraftFlush(){
  clearTimeout(AGD_T); if(!AGF || !document.getElementById("agsave") || !document.getElementById("ag_cust")) return false;
  var o = agFormRead(); if(!AGF.force && agTyped(o)===AGF.base){ return false; }
  if(!(o.cust || o.tel || o.addr || o.note)){ agDraftDel(AGF.id); return false; }
  var L = agDrafts().filter(function(d){ return d.id!==AGF.id; }).slice(-4); L.push({id:AGF.id, ts:Date.now(), o:o}); AGD_ERR = !agDraftsSet(L); return !AGD_ERR;
}
var AGD_ERR = false;
function agDraftLeave(){ AGD_ERR = false; var kept = agDraftFlush(); AGF = null; if(typeof repToast==="function"){ if(kept) repToast("📝 Κρατήθηκε πρόχειρο"); else if(AGD_ERR) repToast("⚠️ Η μνήμη γέμισε: το πρόχειρο ΔΕΝ κρατήθηκε"); } }
function agDraftBar(d){ return '<div class="drbar"><b>📝 Συνεχίζεις από εκεί που έμεινες</b><div class="small">Πρόχειρο από '+esc(new Date(d.ts).toLocaleDateString("el-GR"))+' · δεν έχει αποθηκευτεί ακόμα</div><div class="mtb"><button class="mini" id="agdrdel">🗑️ Σβήσε το πρόχειρο</button></div></div>'; }
document.addEventListener("input", function(e){ if(AGF && e.target && e.target.closest && e.target.closest(".agform")){ clearTimeout(AGD_T); AGD_T = setTimeout(agDraftFlush, 400); } });
document.addEventListener("visibilitychange", function(){ if(document.visibilityState==="hidden") agDraftFlush(); });
window.addEventListener("pagehide", agDraftFlush);
document.addEventListener("click", function(e){
  var el = e.target.closest && e.target.closest("#agdrdel"); if(!el) return;
  if(el.getAttribute("data-c")!=="1"){ el.setAttribute("data-c","1"); el.textContent = "Πάτα ξανά για διαγραφή"; return; }
  var id = AGF ? AGF.id : ((document.getElementById("agsave")||{getAttribute:function(){ return ""; }}).getAttribute("data-id")||""); AGF = null; agDraftDel(id);
  agGo("agform", id ? {id:id} : null);
});
function agJobs(){ var j = LS.get("vl_jobs", null), D = {}; AG_JOBS_DEF.forEach(function(x){ D[x.k] = x; });
  var L = Array.isArray(j) && j.length ? j : AG_JOBS_DEF.map(function(x){ return {k:x.k, n:x.n, m:x.m}; });
  return L.map(function(x){ var d = D[x.k] || {}; return {k:x.k, n:x.n, m:x.m, u:d.u||0, b:d.b||0, ic:d.ic||"🔹"}; }); }
function agUnitsN(a){ if(a.units){ var n = 0; for(var k in a.units) n += +a.units[k]||0; return n; } return +a.qty||1; }
function agBtuTxt(u){ var p = []; AG_BTU.concat(Object.keys(u||{}).map(Number)).filter(function(v,i,A){ return A.indexOf(v)===i; }).forEach(function(b){ var n = +(u||{})[b]||0; if(n) p.push((n>1?n+"× ":"")+b.toLocaleString("el-GR")); }); return p.length ? p.join(" + ")+" BTU" : ""; }
function agJobText(a, lower){ var j = agJob(a.job), n = j ? j.n : (a.jobn || "Ραντεβού"), x = "";
  if(j && j.b && a.units){ var q = agUnitsN(a); n = q>1 ? "Εγκατάσταση "+q+" κλιματιστικών" : n; x = agBtuTxt(a.units); }
  else if(j && j.u && agUnitsN(a)>1){ n = n.replace("κλιματιστικού", agUnitsN(a)+" κλιματιστικών"); if(n===j.n) n += " ×"+agUnitsN(a); }
  if(lower) n = n.charAt(0).toLowerCase()+n.slice(1);
  return n + (x ? " ("+x+")" : ""); }
function agAutoDur(job, a){ var j = agJob(job); if(!j) return 60; return j.u ? Math.max(15, (+j.m||60) * Math.max(1, agUnitsN(a))) : (+j.m||60); }
// ελεύθερα παράθυρα της ημέρας (με χρόνο μετακίνησης)
function agFreeWins(day){ var c = agCfg(), gap = +c.gap||0, st = agMin(c.start), en = agMin(c.end), t = st, W = [];
  if(day===agToday()){ var n = new Date(), now = Math.ceil((n.getHours()*60+n.getMinutes())/15)*15; if(now>t) t = now; }
  agOfDay(day).forEach(function(a){ var s = agMin(a.t) - gap, e = agEnd(a) + gap; if(s - t >= 30) W.push([t, Math.min(s, en)]); if(e > t) t = Math.ceil(e/15)*15; });
  if(en - t >= 30) W.push([t, en]); return W.filter(function(w){ return w[1]-w[0] >= 30; }); }
function agFreeMin(day){ return agFreeWins(day).reduce(function(s,w){ return s + w[1]-w[0]; }, 0); }
// πρώτες ελεύθερες θέσεις για «dur» λεπτά από «from» και μετά
function agSlots(dur, from, n, skipId){ var c = agCfg(), en = agMin(c.end), d = from, R = [];
  for(var i=0;i<45 && R.length<n;i++){ if(agIsWork(d) && d>=agToday()){ var f = agFree(d, dur, skipId); if(f + dur <= en) R.push({d:d, t:agHm(f)}); } d = agAdd(d, 1); }
  return R; }
function agJob(k){ return agJobs().filter(function(j){ return j.k===k; })[0] || null; }
function agCfg(){ var c = LS.get("vl_agcfg", {}) || {}, d = {start:"08:30", end:"17:00", gap:20, rem:"19:00", msg:AG_MSG_DEF}; for(var k in c) if(c[k]!==undefined && c[k]!=="") d[k] = c[k]; return d; }
function agP(n){ return (n<10?"0":"")+n; }
function agYmd(d){ return d.getFullYear()+"-"+agP(d.getMonth()+1)+"-"+agP(d.getDate()); }
function agDate(s){ var a = String(s||"").split("-"); return new Date(+a[0], (+a[1]||1)-1, +a[2]||1); }
function agMin(t){ var a = String(t||"0:0").split(":"); return (+a[0]||0)*60 + (+a[1]||0); }
function agHm(m){ m = Math.max(0, Math.round(m)); return agP(Math.floor(m/60)%24)+":"+agP(m%60); }
function agDur(m){ m = +m||0; var h = Math.floor(m/60), r = m%60; return (h?h+"ω":"")+(h&&r?" ":"")+(r||!h?r+"′":""); }
function agDayLbl(s){ var d = agDate(s); return AG_DAYS[d.getDay()]+" "+d.getDate()+"/"+(d.getMonth()+1); }
function agToday(){ return agYmd(new Date()); }
function agTomorrowCal(){ var d = new Date(); d.setDate(d.getDate()+1); return agYmd(d); }
// εργάσιμες: Δευτέρα–Σάββατο (Κυριακή ποτέ· το Σάββατο βγαίνει από τις ρυθμίσεις)
function agIsWork(s){ var w = agDate(s).getDay(); return w!==0 && !(w===6 && agCfg().sat===false); }
function agNextWork(s){ var d = s; for(var i=0;i<8;i++){ d = agAdd(d, 1); if(agIsWork(d)) return d; } return agAdd(s, 1); }
function agWorkDays(mon){ var R = []; for(var i=0;i<7;i++){ var d = agAdd(mon, i); if(agIsWork(d)) R.push(d); } return R; }
// «αύριο» για υπενθυμίσεις = η επόμενη εργάσιμη (το Σάββατο → Δευτέρα)
function agTomorrow(){ return agNextWork(agToday()); }
function agMonday(s){ var d = agDate(s), w = (d.getDay()+6)%7; d.setDate(d.getDate()-w); return agYmd(d); }
function agAdd(s, n){ var d = agDate(s); d.setDate(d.getDate()+n); return agYmd(d); }
function agOfDay(s){ return AG.filter(function(a){ return a.d===s; }).sort(function(a,b){ return agMin(a.t)-agMin(b.t); }); }
function agEnd(a){ return agMin(a.t) + (+a.dur||0); }
function agClash(a, list){ var s = agMin(a.t), e = agEnd(a); return (list||agOfDay(a.d)).filter(function(b){ return b.id!==a.id && agMin(b.t) < e && s < agEnd(b); }); }
// επόμενο ελεύθερο κενό της ημέρας για εργασία «dur» λεπτών (με χρόνο μετακίνησης ανάμεσα)
function agFree(day, dur, skipId){
  var c = agCfg(), gap = +c.gap||0, t = agMin(c.start), L = agOfDay(day).filter(function(a){ return a.id!==skipId; });
  if(day===agToday()){ var n = new Date(), now = n.getHours()*60+n.getMinutes(); now = Math.ceil(now/15)*15; if(now>t) t = now; }
  for(var i=0;i<L.length;i++){ var s = agMin(L[i].t), e = agEnd(L[i]); if(t + dur + gap <= s) break; if(e + gap > t) t = e + gap; }
  return Math.ceil(t/15)*15;
}
function agEur(n){ n = +n||0; return n ? (Math.round(n*100)/100).toLocaleString("el-GR",{minimumFractionDigits:0, maximumFractionDigits:2})+" €" : ""; }
function agUnpaid(){ return AG.filter(function(a){ return a.done && +a.price && !a.paid; }); }
function agSum(L){ return L.reduce(function(s,a){ return s + (+a.price||0); }, 0); }
function agMapUrl(addr){ return "https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(addr); }
function agNavUrl(addr){ return "https://www.google.com/maps/dir/?api=1&travelmode=driving&destination="+encodeURIComponent(addr); }
function agRouteUrl(L){ var A = L.filter(function(a){ return a.addr; }).map(function(a){ return a.addr; }); if(!A.length) return ""; var dst = A.pop(); return "https://www.google.com/maps/dir/?api=1&travelmode=driving&destination="+encodeURIComponent(dst)+(A.length?"&waypoints="+encodeURIComponent(A.join("|")):""); }
function agSig(){ var t = (typeof TECH==="function"?TECH():{}) || {}; return [t.name, t.company].filter(Boolean).join(" – "); }
function agOmw(a, eta){ var cust = String(a.cust||"").split(/[–-]/)[0].trim(), sg = agSig(); var hh = new Date().getHours(); return (hh>=5&&hh<12?"Καλημέρα σας":"Καλησπέρα σας")+(cust?" κ. "+cust:"")+"! Ξεκινάω για εσάς, θα είμαι εκεί σε περίπου "+eta+" λεπτά."+(sg?" "+sg:""); }
function agSendLinks(a, m, mark){ var tel = agTel(a.tel), em = encodeURIComponent(m), ios = /iPhone|iPad|iPod/i.test(navigator.userAgent), dm = mark ? ' data-agsend="'+esc(a.id)+'"' : '';
  if(!tel) return "";
  return '<a class="mini"'+dm+' href="sms:'+esc(tel)+(ios?'&':'?')+'body='+em+'">💬 SMS</a><a class="mini"'+dm+' href="viber://forward?text='+em+'">Viber</a><a class="mini"'+dm+' href="https://wa.me/'+esc(agWaTel(tel))+'?text='+em+'" target="_blank" rel="noopener">WhatsApp</a>'; }
// πρώτη επόμενη μέρα (όχι Κυριακή) που χωράει εργασία «dur» λεπτών μέσα στο ωράριο
function agNextFreeDay(from, dur, skipId){ var c = agCfg(), end = agMin(c.end), d = from;
  for(var i=0;i<60;i++){ d = agAdd(d, 1); if(!agIsWork(d)) continue; var f = agFreeSkip(d, dur, skipId); if(f + dur <= end) return {d:d, t:agHm(f)}; }
  return null; }
function agFreeSkip(day, dur, skipId){ return agFree(day, dur, skipId); }
function agR15(m){ return Math.ceil(m/15)*15; }
function agTouch(a){ a.sent = 0; a.conf = 0; a.chg = Date.now(); }
// αλλαγή σειράς με το προηγούμενο/επόμενο ραντεβού της ίδιας μέρας
function agSwap(id, dir){ var a = AG.filter(function(x){ return x.id===id; })[0]; if(!a) return false;
  var L = agOfDay(a.d), i = L.indexOf(a), j = i + dir; if(j<0 || j>=L.length) return false;
  var first = dir<0 ? L[j] : a, second = dir<0 ? a : L[j], st = agMin(first.t), gap = +agCfg().gap||0;
  second.t = agHm(st); first.t = agHm(agR15(st + (+second.dur||60) + gap)); agTouch(first); agTouch(second); agSave(); return true; }
// τακτοποίηση: όλα τα ραντεβού της μέρας στη σειρά από την αρχή του ωραρίου, με χρόνο μετακίνησης
function agPack(day){ var c = agCfg(), gap = +c.gap||0, t = agMin(c.start), L = agOfDay(day), ch = 0;
  L.forEach(function(a){ if(a.done){ t = Math.max(t, agR15(agEnd(a)+gap)); return; } var nt = agHm(t); if(nt!==a.t){ a.t = nt; agTouch(a); ch++; } t = agR15(agEnd(a) + gap); });
  agSave(); return ch; }
function agMoveTo(id, day, t){ var a = AG.filter(function(x){ return x.id===id; })[0]; if(!a) return null; a.d = day; a.t = t || agHm(agFree(day, +a.dur||60, a.id)); agTouch(a); agSave(); return a; }
function agMoveHtml(id){ var a = AG.filter(function(x){ return x.id===id; })[0]; if(!a) return agWeekHtml();
  var c = agCfg(), dur = +a.dur||60, en = agMin(c.end), d = agToday(), rows = "";
  for(var i=0, k=0; i<21 && k<14; i++, d = agAdd(agToday(), i)){ if(!agIsWork(d) && d!==a.d) continue; k++;
    var f = agFree(d, dur, a.id), fits = f + dur <= en, cur = d===a.d; if(d===agToday() && !fits && !cur){ k--; continue; } var fm = agFreeWins(d).reduce(function(s,w){ return s+w[1]-w[0]; }, 0);
    rows += '<button class="agmvd'+(fits?'':' agmvno')+(cur?' agmvcur':'')+'" '+(fits?'data-agmvto="'+esc(a.id)+'|'+d+'|'+agHm(f)+'"':'disabled')+'><b>'+esc(agDayLbl(d))+(cur?' · τώρα εδώ':'')+'</b><span>'+(fits?'🟢 '+agHm(f)+'–'+agHm(f+dur):'🔴 δεν χωράει')+'</span><small>ελεύθερο '+agDur(fm)+'</small></button>'; }
  return '<div class="agtools"><button class="mini" data-ag="agenda">‹ Εβδομάδα</button></div><div class="aghd">📆 Μεταφορά ραντεβού</div><div class="small"><b>'+esc(a.t)+' · '+esc(a.cust||"—")+'</b> – '+esc(agJobText(a))+' ('+agDur(dur)+'). Διάλεξε μέρα: μπαίνει στο πρώτο ελεύθερο κενό. Η υπενθύμιση θα χρειαστεί να ξανασταλεί.</div>'+
    '<div class="agmvl">'+rows+'</div><div class="agrow" style="margin-top:8px"><label>Ή άλλη ημερομηνία<input id="agmv_d" type="date" min="'+agToday()+'"></label><label>Ώρα<input id="agmv_t" type="time" step="900"></label></div><div class="scbtns"><button class="mini prim" id="agmvgo" data-id="'+esc(a.id)+'">📆 Μεταφορά</button></div>'; }
// επιλογή από τις επαφές του κινητού (Contact Picker – Chrome σε Android)
function agCanPick(){ try{ return !!(navigator.contacts && navigator.contacts.select && window.isSecureContext); }catch(x){ return false; } }
function agPickBtn(telId, nameId){ return agCanPick() ? '<button type="button" class="mini agpick" data-agpick="'+telId+'|'+(nameId||"")+'">📇 Από τις επαφές</button>' :
  '<button type="button" class="mini agpick" data-agpaste="'+telId+'">📋 Επικόλληση αριθμού</button><div class="small agpkh" id="'+telId+'_h" hidden>Στις <b>Επαφές</b> του κινητού: άνοιξε τον πελάτη → κράτα πατημένο τον αριθμό → <b>Αντιγραφή</b>. Μετά γύρνα εδώ και πάτα «📋 Επικόλληση αριθμού».</div>'; }
function agPaste(telId){
  var ti = document.getElementById(telId), h = document.getElementById(telId+"_h");
  var tip = function(){ if(h) h.hidden = false; if(ti) ti.focus(); };
  var put = function(t){ var T = String(t||"").match(/(?:\+|00)?[\d][\d \-().]{8,}\d/g) || [], n = T.map(agNormTel).filter(function(x){ return x.length>=10; });
    var tel = n.filter(function(x){ return /^69\d{8}$/.test(x); })[0] || n[0];
    if(!tel || !ti){ tip(); return; } ti.value = tel; ti.dispatchEvent(new Event("input", {bubbles:true})); if(h) h.hidden = true;
    if(typeof toast==="function") toast("📋 Μπήκε ο αριθμός "+tel); };
  try{ if(navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(put, tip); else tip(); }catch(x){ tip(); } }
function agNormTel(t){ t = String(t||"").replace(/[^\d+]/g,""); t = t.replace(/^(\+|00)30(?=(69|2)\d{8,9}$)/,""); return t; }
function agPick(telId, nameId){
  navigator.contacts.select(["name","tel"], {multiple:false}).then(function(r){ var c = r && r[0]; if(!c) return;
    var T = (c.tel||[]).map(agNormTel).filter(Boolean), tel = T.filter(function(x){ return /^69\d{8}$/.test(x); })[0] || T[0] || "", nm = (c.name||[])[0] || "";
    var ti = document.getElementById(telId), ni = nameId && document.getElementById(nameId);
    if(ti && tel){ ti.value = tel; ti.dispatchEvent(new Event("input", {bubbles:true})); }
    if(ni && nm && !ni.value.trim()){ ni.value = nm; ni.dispatchEvent(new Event("input", {bubbles:true})); }
    if(!tel && ti) alert("Η επαφή δεν έχει τηλέφωνο.");
  }).catch(function(){}); }
function agTel(v){ return String(v||"").replace(/[^\d+]/g,""); }
function agWaTel(t){ t = agTel(t).replace(/^\+/,""); return /^69\d{8}$/.test(t) || /^2\d{9}$/.test(t) ? "30"+t : t; }
function agWhen(day){ var tm = agTomorrowCal(), td = agToday(); return (day===tm?"αύριο ":day===td?"σήμερα ":"")+agDayLbl(day); }
function agMsg(a){
  var c = agCfg(), t = (typeof TECH==="function"?TECH():{}) || {}, j = agJob(a.job), sig = [t.name, t.company].filter(Boolean).join(" – ")+(t.phone?(t.name||t.company?", ":"")+"τηλ. "+t.phone:"");
  var cust = String(a.cust||"").split(/[–-]/)[0].trim();
  return String(c.msg||AG_MSG_DEF).replace(/\{πότε\}/g, agWhen(a.d)).replace(/\{ώρα\}/g, a.t||"").replace(/\{εργασία\}/g, agJobText(a, true))
    .replace(/\{πελάτης\}/g, cust).replace(/\{διεύθυνση\}/g, a.addr||"").replace(/\{υπογραφή\}/g, sig).replace(/\s+([.,!])/g,"$1").replace(/\s{2,}/g," ").trim();
}
function agUnsentTomorrow(){ return agOfDay(agTomorrow()).filter(function(a){ return !a.sent && !a.done && agTel(a.tel); }); }
function agRemDue(){ var c = agCfg(), n = new Date(); return agUnsentTomorrow().length && (n.getHours()*60+n.getMinutes()) >= agMin(c.rem); }
function agBadge(){ var n = agUnsentTomorrow().length; return n && agRemDue() ? ' <span class="fgb">'+n+'</span>' : ''; }
function agTmWord(){ var t = agTomorrow(); return t===agTomorrowCal() ? 'Αύριο' : 'Τη '+AG_DAYS[agDate(t).getDay()]; }
function agBanner(){
  var td = agOfDay(agToday()).filter(function(a){ return !a.done; }), n = new Date(), now = n.getHours()*60+n.getMinutes(), nx = td.filter(function(a){ return agEnd(a) > now; })[0], h = "";
  if(agRemDue()){ var k = agUnsentTomorrow().length; h += '<div class="mtdue agdue" data-ag="agrem">💬 '+agTmWord()+' έχεις <b>'+k+'</b> ραντεβού χωρίς υπενθύμιση – πάτα για να στείλεις</div>'; }
  if(nx) h += '<div class="mtdue agdue" data-ag="agenda">📅 Σήμερα: <b>'+td.length+'</b> ραντεβού · επόμενο <b>'+esc(nx.t)+'</b> '+esc(nx.cust||"")+'</div>';
  return h;
}
function agHeroHtml(){
  var n = new Date(), nm = n.getHours()*60+n.getMinutes(), td = agOfDay(agToday()).filter(function(a){ return !a.done; }), left = td.filter(function(a){ return agEnd(a) > nm; }), tm = agOfDay(agTomorrow()), r = agRemDue() ? agUnsentTomorrow().length : 0;
  var b = function(cls, ic, txt, hx){ return '<button type="button" class="hag'+cls+'" data-hx="'+hx+'"><span class="hagi">'+ic+'</span><span>'+txt+'</span><span class="hgo">›</span></button>'; };
  if(r) return b(" hagr", "💬", 'Στείλε υπενθύμιση σε <b>'+r+'</b> '+(r===1?'πελάτη':'πελάτες')+' για '+(agTomorrow()===agTomorrowCal()?'τα αυριανά ραντεβού':'τα ραντεβού της '+AG_DAYS[agDate(agTomorrow()).getDay()]), "agrem");
  if(left.length) return b("", "📅", 'Σήμερα <b>'+td.length+'</b> ραντεβού · επόμενο <b>'+esc(left[0].t)+'</b> '+esc(String(left[0].cust||"").split(/[–-]/)[0].trim()), "ag");
  if(tm.length) return b("", "📅", agTmWord()+' <b>'+tm.length+'</b> ραντεβού · πρώτο στις <b>'+esc(tm[0].t)+'</b>', "ag");
  if(LS.get("vl_agseen", false)) return '';
  return b("", "📅", (false ? '' : '<b>Νέο: Ατζέντα ραντεβού</b> – οργάνωσε την εβδομάδα σου και στείλε υπενθυμίσεις με ένα πάτημα'), "ag");
}
function agTabChip(mode){ return '<button class="chip'+(String(mode).indexOf("ag")===0?' on':'')+'" data-ag="agenda">📅 Ατζέντα'+agBadge()+'</button>'; }

function agHtml(mode, arg){
  if(mode==="agform") return agFormHtml(arg);
  if(mode==="agset") return agSetHtml();
  if(mode==="agrem") return agRemHtml(arg);
  if(mode==="agpay") return agPayHtml();
  if(mode==="agmv") return agMoveHtml(arg);
  if(mode==="agarch") return agArchHtml(arg);
  return agWeekHtml();
}
// Κυριακή ή Σάββατο μετά το ωράριο → δείξε την επόμενη εβδομάδα (εκεί κάνεις πλάνο)
function agDefWeek(){ var n = new Date(), td = agToday(), dw = n.getDay(), after = n.getHours()*60+n.getMinutes() >= agMin(agCfg().end); if((dw===0 || (dw===6 && after)) && !AG.some(function(a){ return a.d===td && !a.done; })) return agMonday(agAdd(td, 2));   // Σαββατοκύριακο χωρίς ανοιχτό ραντεβού σήμερα: η επόμενη εβδομάδα
  return agMonday(td); }
var AG_COL = {ins:"#3b82f6", srv:"#16a34a", rep:"#f59e0b", hp:"#ef4444", fg:"#06b6d4", aut:"#8b5cf6"};
function agCol(k){ return AG_COL[k] || "#94a3b8"; }
function agStrip(mon){ var td = agToday(), c = agCfg(), av = agMin(c.end)-agMin(c.start), h = '<div class="agstrip" role="list">';
  var WD = agWorkDays(mon).filter(function(d){ return d >= td; }); if(WD.length < 2) return ''; h = h.replace('class="agstrip"', 'class="agstrip" style="grid-template-columns:repeat('+WD.length+',minmax(0,1fr))"');
  for(var i=0;i<WD.length;i++){ var d = WD[i], L = agOfDay(d), busy = L.reduce(function(s,a){ return s+(+a.dur||0); },0), pct = av>0 ? busy/av : 0, dt = agDate(d);
    var lv = !L.length ? "" : pct >= .85 ? " agsfull" : pct >= .5 ? " agsmid" : " agslow";
    h += '<button class="agsd'+(d===td?' agstd':'')+(d<td?' agspast':'')+lv+'" data-agjump="'+d+'" role="listitem" aria-label="'+esc(agDayLbl(d))+(L.length?', '+L.length+' ραντεβού':', ελεύθερη')+'"><small>'+AG_DAYS[dt.getDay()].slice(0,3)+'</small><b>'+dt.getDate()+'</b><i>'+(L.length||"")+'</i></button>'; }
  return h+'</div>'; }
function agWeekHtml(){
  var td = agToday(), mon = S.agw || agDefWeek(); if(mon < agMonday(td)){ mon = agMonday(td); S.agw = mon; }
  var sun = agAdd(mon, 6), c = agCfg(), wk = 0, cnt = 0, nArch = agArchList().length;
  var wOff = Math.round((agDate(mon) - agDate(agMonday(td)))/(7*864e5)), wLbl = wOff===0 ? "Αυτή η εβδομάδα" : wOff===1 ? "Επόμενη εβδομάδα" : wOff===-1 ? "Προηγούμενη εβδομάδα" : wOff>1 ? "Σε "+wOff+" εβδομάδες" : "Πριν από "+(-wOff)+" εβδομάδες";
  var h = '<div class="agnav">'+(mon > agMonday(td) ? '<button class="mini" data-agw="-7" aria-label="Προηγούμενη εβδομάδα">‹</button>' : '<span class="agnavsp"></span>')+'<div class="agnavc"><b>'+esc(wLbl)+'</b><span class="small">'+esc((function(){ var W = agWorkDays(mon), e = agDate(W[W.length-1]||sun); return agDate(mon).getDate()+"/"+(agDate(mon).getMonth()+1)+" – "+e.getDate()+"/"+(e.getMonth()+1); })())+'</span></div><button class="mini" data-agw="7" aria-label="Επόμενη εβδομάδα">›</button></div>'+
    '<div class="agweeks">'+[[0,"Αυτή"],[1,"Επόμενη"],[2,"Σε 2 εβδ."]].map(function(x){ return '<button class="chip'+(wOff===x[0]?' on':'')+'" data-agwk="'+x[0]+'">'+x[1]+'</button>'; }).join("")+'<label class="chip agjumpd">📆 Ημερομηνία<input type="date" id="ag_jump" min="'+agToday()+'" aria-label="Πήγαινε σε ημερομηνία"></label></div>'+
    (function(){ var AL = agArchList(); return '<button class="agarchbar" data-ag="agarch"><span>🗂️ <b>Αρχείο</b> – όλα τα προηγούμενα ραντεβού</span><span class="agarchn">'+(AL.length ? AL.length+' ›' : 'κενό ›')+'</span></button>'; })()+'<div class="agtools"><button class="mini prim" data-agnewq="'+mon+'">➕ Ραντεβού</button><button class="mini" data-ag="agrem">💬 Μηνύματα'+agBadge()+'</button><button class="mini agicon" data-ag="agset" aria-label="Ρυθμίσεις ατζέντας">⚙️</button></div>'+
    agStrip(mon)+
    (agRemDue() ? '<div class="mtdue agdue" data-ag="agrem">💬 '+(agTomorrow()===agTomorrowCal()?'Αύριο':'Τη '+AG_DAYS[agDate(agTomorrow()).getDay()])+' έχεις <b>'+agUnsentTomorrow().length+'</b> ραντεβού χωρίς υπενθύμιση – πάτα για να στείλεις</div>' : '') +
    (agUnpaid().length ? '<div class="mtdue agdue" data-ag="agpay">💶 Ανεξόφλητα: <b>'+agEur(agSum(agUnpaid()))+'</b> από '+agUnpaid().length+' '+(agUnpaid().length===1?'δουλειά':'δουλειές')+' – πάτα για λίστα</div>' : '') +
    agMaintCard() + (AG.length ? '' : agEmptyHtml());
  var days = "", WL = []; for(var q=0;q<7;q++){ var dq = agAdd(mon, q); if(dq >= td && (agIsWork(dq) || agOfDay(dq).length)) WL.push(dq); }
  for(var i=0;i<WL.length;i++){
    var d = WL[i], L = agOfDay(d), busy = L.reduce(function(s,a){ return s + (+a.dur||0); }, 0), free = agFree(d, 30), avail = agMin(c.end) - agMin(c.start);
    wk += busy; cnt += L.length;
    if(d < td && !L.length){ var e2 = d; while(i+1 < WL.length && WL[i+1] < td && !agOfDay(WL[i+1]).length){ i++; e2 = WL[i]; }
      days += '<div class="agday agpast agmini"><span class="small">'+esc(agDayLbl(d))+(e2!==d?' – '+esc(agDayLbl(e2)):'')+' · χωρίς ραντεβού</span></div>'; continue; }
    // άδεια εργάσιμη (σήμερα ή μετά): μία γραμμή – ελεύθερη όλη μέρα + ➕
    if(!L.length && agIsWork(d) && !(d===td && agFreeWins(d).length===0)){ var W0 = agFreeWins(d), full = W0.length===1 && W0[0][0]===agMin(c.start) && W0[0][1]===agMin(c.end);
      days += '<div class="agday agempty1'+(d===td?' agtoday':'')+'" id="agd-'+d+'"><div class="agdh"><b>'+(d===td?'📍 Σήμερα · ':'')+esc(agDayLbl(d))+'</b><span class="agfreeb">🟢 '+(full?'ελεύθερη όλη μέρα':'ελεύθερη από '+agHm(W0[0][0]))+'</span></div><button class="mini agaddb" data-agnew="'+d+'">➕ Ραντεβού</button></div>'; continue; }
    var nw = !agIsWork(d);
    days += '<div class="agday'+(d===td?' agtoday':'')+(d<td?' agpast':'')+'" id="agd-'+d+'"><div class="agdh"><b>'+(d===td?'📍 Σήμερα · ':'')+esc(agDayLbl(d))+'</b><span class="small">'+(L.length?(d===td?L.filter(function(x){ return x.done; }).length+'/'+L.length+' έγιναν · ':L.length+' ραντ. · ')+agDur(busy)+(agSum(L)?' · '+agEur(agSum(L)):''):'ελεύθερη')+'</span></div>'+
      (L.length && avail>0 ? '<div class="agbar"><i style="width:'+Math.min(100, Math.round(busy/avail*100))+'%"></i></div>' : '')+
      (nw ? '<div class="agwarnt agnwork">⛔ '+esc(AG_DAYS[agDate(d).getDay()])+': μη εργάσιμη – πάτα «📆 Άλλη μέρα» για να μεταφέρεις '+(L.length===1?'το ραντεβού':'τα ραντεβού')+'.</div>' : d >= td ? (function(){ var W = agFreeWins(d); return W.length ? '<div class="agfree">🟢 Ελεύθερο: '+W.map(function(w){ return '<button class="agfw" data-agnewt="'+d+'|'+agHm(w[0])+'">'+agHm(w[0])+'–'+agHm(w[1])+'</button>'; }).join("")+'</div>' : (d===td && (new Date().getHours()*60+new Date().getMinutes()) >= agMin(c.end) - 30 ? '<div class="agfree agdoneday">⏹ Το ωράριο τελείωσε για σήμερα</div>' : '<div class="agfree agfull">🔴 Γεμάτη μέρα</div>'); })() : '')+
      (function(){ FC = d===td ? agFocus(td) : null; return ''; })()+
      L.map(function(a){ var cl = agClash(a, L), j = agJob(a.job), isF = FC && FC.a.id===a.id;
        var tl = agTel(a.tel), q = (tl?'<a class="agq" href="tel:'+esc(tl)+'" aria-label="Κλήση '+esc(a.cust||"")+'">📞</a>':'')+(a.addr?'<a class="agq" href="'+esc(agNavUrl(a.addr))+'" target="_blank" rel="noopener" aria-label="Πλοήγηση">🗺️</a>':'');
        var ix = L.indexOf(a), act = (d >= td && !a.done) ? '<div class="agacts"><button class="agab agabe" data-agid="'+esc(a.id)+'">✏️ Αλλαγή</button>'+(ix>0?'<button class="agab" data-agsw="'+esc(a.id)+'|-1" aria-label="Νωρίτερα">▲</button>':'')+(ix<L.length-1?'<button class="agab" data-agsw="'+esc(a.id)+'|1" aria-label="Αργότερα">▼</button>':'')+'<button class="agab agabw" data-agmv="'+esc(a.id)+'">📆 Άλλη μέρα</button></div>' : '';
        return '<div class="agit'+(a.done?' agdone':'')+(cl.length?' agclash':'')+(isF?' agfocus':'')+'" style="--jc:'+agCol(a.job)+'" data-agid="'+esc(a.id)+'"><div class="agt">'+esc(a.t)+'<small>'+esc(agHm(agEnd(a)))+'</small></div><div class="agb">'+(isF?'<span class="agnowl">'+esc(FC.lbl)+'</span><br>':'')+'<b>'+esc(a.cust||"—")+'</b><div class="small"><span class="agjic">'+((agJob(a.job)||{}).ic||"🔹")+'</span> '+esc(agJobText(a))+' · '+agDur(a.dur)+(a.price?' · '+agEur(a.price):'')+(a.addr?' · '+esc(a.addr):'')+'</div>'+
          (cl.length?'<div class="agwarn">⚠️ Πέφτει πάνω σε: '+esc(cl.map(function(x){ return x.t+" "+(x.cust||""); }).join(", "))+'</div>':'')+
          (a.done?'<div class="small">✅ Ολοκληρώθηκε'+(+a.price?(a.paid?' · 💶 πληρώθηκε':' · <span class="agwarnt">💶 ανεξόφλητο</span>'):'')+'</div>':(a.chg && !a.sent && L.length? '<div class="small agwarnt">🔁 Άλλαξε ώρα/μέρα – ξαναστείλε υπενθύμιση</div>':'')+(a.conf?'<div class="small">👍 Επιβεβαίωσε ο πελάτης</div>':a.sent?'<div class="small">💬 Στάλθηκε υπενθύμιση</div>':''))+'</div>'+(q?'<div class="agqs">'+q+'</div>':'')+(act || '<div class="agacts"><button class="agab agabe" data-agid="'+esc(a.id)+'">✏️ Αλλαγή</button></div>')+(isF?'<div class="agfacts">'+agNowActs(FC.a, FC.cur)+'</div>':'')+'</div>';
      }).join("")+
      ((function(){ var pk = L.filter(function(x){ return !x.done; }).length>1 && d>=td, rt = L.length>1 && agRouteUrl(L) && d>=td; if(!L.length || d<td) return '';
        return '<div class="agdtools">'+'<button class="mini" data-agshare="'+d+'">📤 Πρόγραμμα</button>'+(pk?'<button class="mini" data-agpack="'+d+'" title="Βάζει τα ραντεβού στη σειρά από '+esc(c.start)+', με τον χρόνο μετακίνησης">⇅ Σειρά ωρών</button>':'')+(rt?'<a class="mini" href="'+esc(agRouteUrl(L))+'" target="_blank" rel="noopener">🧭 Διαδρομή ημέρας</a>':'')+'</div>'; })())+
      (d < td || nw ? '' : '<button class="mini agaddb" data-agnew="'+d+'">➕ Ραντεβού</button>')+'</div>';
  }
  var wL = AG.filter(function(a){ return a.d>=mon && a.d>=td && a.d<=sun; }), ws = agSum(wL), wf = 0;
  agWorkDays(mon).forEach(function(dd2){ if(dd2 >= td) wf += agFreeMin(dd2); });
  h += '<div class="agsum agsum1 small"><b>Εβδομάδα:</b> '+cnt+' ραντ. · '+(wk?agDur(wk):'0')+' δουλειά'+(sun >= td ? ' · <span class="agst-free">'+(wf?agDur(wf):'0')+' ελεύθερο</span>' : '')+(ws?' · '+agEur(ws):'')+'</div>' + days;
  h += '<div class="scbtns" style="margin-top:10px"><button class="mini agwrap" id="agics">📅 Η εβδομάδα στο ημερολόγιο του κινητού (.ics)</button></div>'+
    '';
  return h;
}
var FC = null;
// Τρέχον ή επόμενο σημερινό ραντεβού – φωτίζεται μέσα στη λίστα της ημέρας
function agFocus(td){
  var L = agOfDay(td), open = L.filter(function(a){ return !a.done; }), n = new Date(), nm = n.getHours()*60+n.getMinutes();
  var cur = open.filter(function(a){ return agMin(a.t) <= nm && agEnd(a) > nm; })[0], nx = open.filter(function(a){ return agMin(a.t) > nm; })[0], a = cur || nx || open.filter(function(a){ return agEnd(a) <= nm; })[0];
  if(!a) return null;
  return {a:a, cur:!!cur, lbl: cur ? 'Τώρα' : (agMin(a.t) > nm ? 'Επόμενο σε '+agDur(agMin(a.t)-nm) : 'Εκκρεμεί')};
}
function agNowActs(a, cur){
  var tl = agTel(a.tel), h = '<div class="mtb">'+(tl?'<a class="mini agq" href="tel:'+esc(tl)+'">📞 Κλήση</a>':'')+(a.addr?'<a class="mini agq" href="'+esc(agNavUrl(a.addr))+'" target="_blank" rel="noopener">🗺️ Πλοήγηση</a>':'')+'<button class="mini" id="agdone" data-id="'+esc(a.id)+'">✅ Τελείωσα</button></div>';
  if(tl && !cur) h += '<div class="small" style="margin-top:6px">🚗 Στείλε «ξεκινάω, έρχομαι σε…»</div><div class="mtb">'+[10,20,30,45].map(function(m){ return '<button class="chip" data-agomw="'+m+'" data-id="'+esc(a.id)+'">'+m+'′</button>'; }).join("")+'</div><div id="agomwbox"></div>';
  return h;
}
function agPayHtml(){
  var L = agUnpaid().sort(function(a,b){ return a.d<b.d?-1:1; }), h = '<div class="agtools"><button class="mini" data-ag="agenda">‹ Εβδομάδα</button></div><div class="aghd">💶 Ανεξόφλητες δουλειές</div>';
  if(!L.length) return h + '<div class="empty"><span class="big">💶</span>Δεν σου χρωστάει κανείς. 👌</div>';
  h += '<div class="small">Σύνολο: <b>'+agEur(agSum(L))+'</b>. Εμφανίζονται οι ολοκληρωμένες δουλειές με τιμή που δεν σημείωσες ως πληρωμένες.</div>';
  return h + L.map(function(a){ var tl = agTel(a.tel), j = agJob(a.job);
    return '<div class="mtc"><div><b>'+esc(a.cust||"—")+'</b> · <b>'+agEur(a.price)+'</b></div><div class="small">'+esc(agDayLbl(a.d))+' · '+esc(agJobText(a))+'</div><div class="mtb"><button class="mini prim" data-agpaid="'+esc(a.id)+'">✓ Πληρώθηκε</button>'+(tl?'<a class="mini agq" href="tel:'+esc(tl)+'">📞 Κλήση</a>':'')+'<button class="mini" data-agid="'+esc(a.id)+'">✏️ Άνοιγμα</button></div></div>'; }).join("");
}
// Η επίσκεψη που ξεκίνησε από ραντεβού αποθηκεύτηκε: τώρα το ραντεβού σημειώνεται ολοκληρωμένο.
function agVisitSaved(pid){ if(!pid) return; agReload(); var ch = false; AG.forEach(function(a){ if(a.vpid===pid){ a.done = true; delete a.vpid; ch = true; } }); if(ch) agSave(); }
function agDoneHtml(a){
  return '<div class="agdonebox"><div><b>✅ '+esc(a.cust||"Ραντεβού")+' – ολοκληρώθηκε</b></div>'+(+a.price?'<label class="chk"><input type="checkbox" id="agd_paid"'+(a.paid?' checked':'')+' data-id="'+esc(a.id)+'"> 💶 Πληρώθηκε ('+agEur(a.price)+')</label>':'')+
    '<div class="mtb"><button class="mini prim" id="agvisit" data-id="'+esc(a.id)+'">📒 Καταχώρηση επίσκεψης</button><button class="mini" data-ag="agenda">Αργότερα</button></div><div class="small">Η επίσκεψη κρατά ιστορικό, φωτογραφίες και δελτίο εργασίας για τον πελάτη.</div></div>';
}
function agEmptyHtml(){
  return '<div class="agempty"><b>📅 Η επαγγελματική σου ατζέντα</b><ol><li>Πάτα <b>➕ Ραντεβού</b> σε μια μέρα – η ώρα μπαίνει μόνη της στο πρώτο ελεύθερο κενό.</li><li>Διάλεξε εργασία: η διάρκεια υπολογίζεται αυτόματα (αλλάζει στις ⚙️ Ρυθμίσεις).</li><li>Το βράδυ στέλνεις με ένα πάτημα υπενθύμιση στους πελάτες της επόμενης μέρας.</li></ol><button class="mini prim" data-agnewq="'+agToday()+'">➕ Κλείσε το πρώτο ραντεβού</button></div>';
}
function agFormHtml(arg){
  var a = null, isNew = true;
  if(arg && arg.id){ a = AG.filter(function(x){ return x.id===arg.id; })[0]; isNew = !a; }
  var J = agJobs(), c = agCfg();
  if(!a){ var j0 = (arg && arg.job) || (agJob(LS.get("vl_aglastjob","")) ? LS.get("vl_aglastjob","") : J[0].k), jj = agJob(j0) || J[0], d0 = (arg && arg.d) || agToday();
    if(d0 < agToday()) d0 = agToday();
    if(!agIsWork(d0)) d0 = agNextWork(d0);
    a = {id:"", d:d0, job:jj.k, dur:agAutoDur(jj.k, {qty:(arg&&arg.qty)||1}), qty:(arg&&arg.qty)||1, units:null, price:(arg&&arg.price)||"", cust:(arg&&arg.cust)||"", tel:(arg&&arg.tel)||"", addr:(arg&&arg.addr)||"", note:(arg&&arg.note)||"", hid:(arg&&arg.hid)||""};
    a.t = agHm(agFree(a.d, a.dur)); }
  // πρόχειρο: για νέο ραντεβού μόνο όταν η φόρμα ανοίγει κενή (όχι όταν έρχεται έτοιμη από πελάτη/συντήρηση)
  var dr = isNew ? ((arg && (arg.cust || arg.tel || arg.hid || arg.id)) ? null : agDraftGet("")) : agDraftGet(a.id);
  AGD_USED = null;
  if(dr){ var a2 = {}, k2; for(k2 in a) a2[k2] = a[k2]; a = a2; var o2 = dr.o, keepDay = isNew && ((arg && arg.d) || !o2.d || o2.d < agToday());
    ["cust","tel","addr","note","price","job"].forEach(function(k){ if(o2[k]!=null) a[k] = o2[k]; }); a.units = o2.units || null; if(o2.qty) a.qty = o2.qty;
    if(+o2.dur) a.dur = +o2.dur; if(!keepDay){ a.d = o2.d; if(o2.t) a.t = o2.t; }
    AGD_USED = {id:isNew ? "" : a.id, time:!keepDay && !!o2.t}; }
  var names = {}, dl = "";
  HIST.forEach(function(h){ if(h.cust && !names[h.cust]){ names[h.cust] = h.tel||""; } });
  dl = '<datalist id="agcl">'+Object.keys(names).slice(0,2000).map(function(n){ return '<option value="'+esc(n)+'">'; }).join("")+'</datalist>';
  var h = (dr ? agDraftBar(dr) : '')+'<div class="hform card agform"><div class="agfh"><b>'+(isNew?'➕ Νέο ραντεβού':'✏️ Ραντεβού')+'</b></div>'+
    '<div class="agsec">👤 Πελάτης</div><label>Όνομα<input id="ag_cust" list="agcl" value="'+esc(a.cust||"")+'" placeholder="π.χ. Παπαδόπουλος – Καλαμαριά" autocomplete="off"></label>'+dl+
    '<label>Τηλέφωνο<input id="ag_tel" type="tel" inputmode="tel" value="'+esc(a.tel||"")+'" placeholder="69xxxxxxxx"></label>'+agPickBtn("ag_tel","ag_cust")+
    '<label>Διεύθυνση<input id="ag_addr" value="'+esc(a.addr||"")+'" placeholder="οδός, αριθμός, περιοχή"></label>'+
    '<div class="agsec">🛠️ Εργασία</div>'+agJobPick(a)+
    '<div class="agsec">🕒 Πότε</div><div class="agrow"><label>Ημέρα<input id="ag_d" type="date" value="'+esc(a.d)+'"></label><label>Ώρα<input id="ag_t" type="time" step="900" value="'+esc(a.t)+'"></label></div>'+
    '<label>Διάρκεια <span class="small">(βγαίνει μόνη της – άλλαξέ τη αν θέλεις)</span><div class="agdurs">'+[30,45,60,90,120,180,240,480].map(function(m){ return '<button class="chip agdurb'+(+a.dur===m?' on':'')+'" data-agdur="'+m+'">'+agDur(m)+'</button>'; }).join("")+'<input id="ag_dur" type="number" min="15" step="15" inputmode="numeric" value="'+(+a.dur||60)+'" aria-label="Διάρκεια σε λεπτά"><span class="small">λεπτά</span></div></label>'+
    '<div id="ag_calc" class="agcalc"></div>'+
    (isNew?'':'<div class="scbtns" style="margin-top:4px"><button class="mini agwrap" id="agmove">📆 Μετάθεση στην επόμενη ελεύθερη μέρα</button></div>')+
    '<label>Τιμή (προαιρετικά)<div class="agrow agprice"><input id="ag_price" type="number" min="0" step="0.01" inputmode="decimal" value="'+(a.price?esc(a.price):'')+'" placeholder="π.χ. 60"><span class="small">€ – μόνο για δική σου εικόνα</span></div></label>'+
    '<div class="agsec">📝 Λοιπά</div><label>Σημειώσεις<textarea id="ag_note" placeholder="π.χ. 2 split, θέλει σκάλα, κλειδί από τον θυρωρό">'+esc(a.note||"")+'</textarea></label>'+
    (isNew?'':'<div class="agsec">📌 Κατάσταση</div><div class="agst4"><label class="agtg"><input type="checkbox" id="ag_sent"'+(a.sent?' checked':'')+'><span>💬 Στάλθηκε μήνυμα</span></label><label class="agtg"><input type="checkbox" id="ag_conf"'+(a.conf?' checked':'')+'><span>👍 Επιβεβαίωσε</span></label><label class="agtg"><input type="checkbox" id="ag_done"'+(a.done?' checked':'')+'><span>✅ Έγινε</span></label><label class="agtg"><input type="checkbox" id="ag_paid"'+(a.paid?' checked':'')+'><span>💶 Πληρώθηκε</span></label></div>'+
      '<div class="agsec">⚡ Ενέργειες</div><div class="agacts2">'+(agTel(a.tel)?'<a class="mini" href="tel:'+esc(agTel(a.tel))+'">📞 Κλήση</a>':'')+(a.addr?'<a class="mini" href="'+esc(agNavUrl(a.addr))+'" target="_blank" rel="noopener">🗺️ Πλοήγηση</a>':'')+'<button class="mini" id="agcal1" data-id="'+esc(a.id)+'">📅 Στο ημερολόγιο</button><button class="mini" id="agvisit" data-id="'+esc(a.id)+'">📒 Καταχώρηση επίσκεψης</button><button class="mini agdelb" id="agdel" data-id="'+esc(a.id)+'">🗑️ Διαγραφή</button></div>')+
    '<div class="scbtns agsavebar"><button class="mini prim" id="agsave" data-id="'+esc(a.id||"")+'" data-aghid="'+esc(a.hid||"")+'">💾 Αποθήκευση</button><button class="mini" data-ag="'+(!isNew && a.d < agToday() ? 'agarch' : 'agenda')+'">Άκυρο</button></div>'+
    '</div>';
  return h;
}
var AG_SHORT = {ins:"Εγκατάσταση", srv:"Συντήρηση", rep:"Βλάβη", hp:"Αντλία θερμότητας", fg:"Έλεγχος F‑gas", aut:"Αυτοψία"};
function agJobPick(a){
  var J = agJobs(), cj = agJob(a.job) || J[0], u = a.units || {}, q = +a.qty || 1;
  return '<div class="agjobs">'+J.map(function(j){ return '<button type="button" class="agjb'+(j.k===cj.k?' on':'')+'" data-agjob="'+esc(j.k)+'"><span class="agji">'+j.ic+'</span><span class="agjn">'+esc(AG_SHORT[j.k] && j.n===(AG_JOBS_DEF.filter(function(d){return d.k===j.k;})[0]||{}).n ? AG_SHORT[j.k] : j.n)+'</span><small>'+agDur(j.m)+(j.u?' / μονάδα':'')+'</small></button>'; }).join("")+'</div>'+
    '<input type="hidden" id="ag_job" value="'+esc(cj.k)+'">'+
    '<div id="ag_btu" class="agunits"'+(cj.b?'':' hidden')+'><div class="aglbl">Πόσες μονάδες και τι BTU;</div>'+AG_BTU.map(function(b){ var n = +u[b]||0; return '<div class="agu"><span>'+b.toLocaleString("el-GR")+' BTU</span><button type="button" class="agst" data-agu="'+b+'" data-dv="-1" aria-label="Λιγότερες">−</button><b id="agu_'+b+'">'+n+'</b><button type="button" class="agst" data-agu="'+b+'" data-dv="1" aria-label="Περισσότερες">+</button></div>'; }).join("")+'</div>'+
    '<div id="ag_qtyb" class="agunits"'+(cj.u && !cj.b?'':' hidden')+'><div class="agu"><span>Πόσα κλιματιστικά;</span><button type="button" class="agst" data-agq="-1" aria-label="Λιγότερα">−</button><b id="ag_qty">'+q+'</b><button type="button" class="agst" data-agq="1" aria-label="Περισσότερα">+</button></div></div>'+
    '<div id="ag_auto" class="agauto"></div>';
}
function agFormUnits(){ var u = {}, any = false; AG_BTU.forEach(function(b){ var e = document.getElementById("agu_"+b), n = e ? +e.textContent||0 : 0; if(n){ u[b] = n; any = true; } }); return any ? u : null; }
function agFormState(){ var job = (document.getElementById("ag_job")||{}).value, j = agJob(job), o = {job:job};
  if(j && j.b) o.units = agFormUnits(); else if(j && j.u) o.qty = +((document.getElementById("ag_qty")||{}).textContent)||1; return o; }
function agRecalc(fromJob){
  var st = agFormState(), j = agJob(st.job), di = document.getElementById("ag_dur"), au = document.getElementById("ag_auto"); if(!j || !di) return;
  var dur = agAutoDur(st.job, st), n = agUnitsN(st);
  if(fromJob) di.removeAttribute("data-manual");
  if(!di.getAttribute("data-manual")){ di.value = dur; document.querySelectorAll(".agdurb").forEach(function(b){ b.classList.toggle("on", +b.getAttribute("data-agdur")===dur); }); }
  if(au) au.innerHTML = j.u ? '⏱️ <b>'+(j.b && !st.units ? 'Διάλεξε BTU – μέχρι τότε λογαριάζω 1 μονάδα' : n+' '+(n===1?'μονάδα':'μονάδες')+' × '+agDur(j.m)+' = '+agDur(dur))+'</b>'+(j.b && st.units ? ' · '+esc(agBtuTxt(st.units)) : '') : '⏱️ <b>'+esc(j.n)+': περίπου '+agDur(j.m)+'</b>';
  var id = (document.getElementById("agsave")||{getAttribute:function(){return "";}}).getAttribute("data-id"), ti = document.getElementById("ag_t"), dd = document.getElementById("ag_d");
  if(!id && ti && dd && dd.value && !ti.getAttribute("data-manual")) ti.value = agHm(agFree(dd.value, +di.value||60));
  agCalc();
}
function agCalc(){
  var o = document.getElementById("ag_calc"); if(!o) return;
  var d = (document.getElementById("ag_d")||{}).value, t = (document.getElementById("ag_t")||{}).value, dur = +((document.getElementById("ag_dur")||{}).value)||0, id = (document.getElementById("agsave")||{getAttribute:function(){return "";}}).getAttribute("data-id");
  if(!d || !t || !dur){ o.innerHTML = ""; return; }
  var c = agCfg(), a = {id:id, d:d, t:t, dur:dur}, L = agOfDay(d), cl = agClash(a, L), e = agEnd(a), gap = +c.gap||0, h = [];
  if(!agIsWork(d)) h.push('<div class="agwarnt">⛔ '+esc(AG_DAYS[agDate(d).getDay()])+' – δεν είναι εργάσιμη στο πρόγραμμά σου.</div>');
  h.push('<div>🕒 <b>'+esc(t)+' – '+agHm(e)+'</b> ('+agDur(dur)+')'+(e>agMin(c.end)?' · <span class="agwarnt">μετά το τέλος ωραρίου ('+esc(c.end)+')</span>':'')+'</div>');
  if(cl.length) h.push('<div class="agwarnt">⚠️ Πέφτει πάνω σε: '+esc(cl.map(function(x){ return x.t+"–"+agHm(agEnd(x))+" "+(x.cust||""); }).join(", "))+'</div>');
  else { var near = L.filter(function(x){ return x.id!==id && ((agEnd(x) <= agMin(t) && agMin(t)-agEnd(x) < gap) || (agMin(x.t) >= e && agMin(x.t)-e < gap)); });
    if(near.length) h.push('<div class="agwarnt">🚗 Λιγότερο από '+gap+'′ για μετακίνηση από/προς: '+esc(near.map(function(x){ return x.t+" "+(x.cust||""); }).join(", "))+'</div>'); }
  var f = agFree(d, dur, id); if(cl.length || agMin(t)!==f) h.push('<button class="mini" data-agfree="'+agHm(f)+'">⏩ Πρώτο ελεύθερο κενό: '+agHm(f)+'</button>');
  var sl = agSlots(dur, d < agToday() ? agToday() : d, 4, id).filter(function(x){ return !(x.d===d && x.t===t); }).slice(0,3);
  if(sl.length) h.push('<div class="small" style="margin-top:4px">📆 Ελεύθερες θέσεις για '+agDur(dur)+':</div><div class="agslots">'+sl.map(function(x){ return '<button class="chip" data-agslot="'+x.d+'|'+x.t+'">'+esc(agDayLbl(x.d).replace(/^(\S{3})\S*/,"$1"))+' '+x.t+'</button>'; }).join("")+'</div>');
  var others = L.filter(function(x){ return x.id!==id; });
  if(others.length) h.push('<div class="small">Την ίδια μέρα: '+esc(others.map(function(x){ return x.t+"–"+agHm(agEnd(x))+" "+(x.cust||""); }).join(" · "))+'</div>');
  o.innerHTML = h.join("");
}
function agSetHtml(){
  var c = agCfg(), J = agJobs();
  return '<div class="hform card agform agsetf"><div class="agfh"><b>⚙️ Ρυθμίσεις ατζέντας</b></div><div class="agsec">🕒 Ωράριο</div>'+
    '<div class="agrow"><label>Έναρξη ωραρίου<input id="as_start" type="time" value="'+esc(c.start)+'"></label><label>Τέλος ωραρίου<input id="as_end" type="time" value="'+esc(c.end)+'"></label></div>'+
    '<label class="agtg" style="margin-top:8px"><input type="checkbox" id="as_sat"'+(c.sat===false?'':' checked')+'><span>Δουλεύω και Σάββατο</span></label><div class="small" style="margin-top:4px">Η Κυριακή δεν μπαίνει ποτέ στο πρόγραμμα.</div>'+
    '<label>Χρόνος μετακίνησης ανάμεσα σε ραντεβού (λεπτά)<input id="as_gap" type="number" min="0" step="5" inputmode="numeric" value="'+esc(c.gap)+'"></label>'+
    '<div class="agsec">⏱️ Διάρκεια ανά εργασία</div><div class="small">Εγκατάσταση και συντήρηση μετράνε <b>ανά μονάδα</b> (π.χ. 3 κλιματιστικά × 30′ = 1ω 30′). Τη χρησιμοποιώ για να βρίσκω το επόμενο ελεύθερο κενό· αλλάζει και σε κάθε ραντεβού.</div><div id="as_jobs">'+
    J.map(function(j,i){ return '<div class="agjob"><input class="as_jn" value="'+esc(j.n)+'" data-k="'+esc(j.k)+'" aria-label="Όνομα εργασίας"><input class="as_jm" type="number" min="15" step="15" inputmode="numeric" value="'+(+j.m||60)+'" aria-label="Λεπτά"><span class="small agju">λεπτά'+(j.u?' / μονάδα':'')+'</span><button class="mini" data-asdel="'+i+'" aria-label="Αφαίρεση">✕</button></div>'; }).join("")+
    '</div><button class="mini" id="as_addjob">➕ Νέα εργασία</button>'+
    '<div class="agsec">💬 Μήνυμα υπενθύμισης</div>'+
    '<label>Ώρα που θέλεις να στέλνεις για την επόμενη μέρα<input id="as_rem" type="time" value="'+esc(c.rem)+'"></label>'+
    '<label>Κείμενο μηνύματος<textarea id="as_msg" rows="4">'+esc(c.msg)+'</textarea></label>'+
    '<div class="small">Λέξεις που αλλάζουν μόνες τους: {πότε} {ώρα} {εργασία} {πελάτης} {διεύθυνση} {υπογραφή}. Η υπογραφή παίρνει τα «👤 Στοιχεία τεχνικού».</div>'+
    '<div class="scbtns" style="margin-top:8px"><button class="mini" id="as_msgdef">↺ Αρχικό κείμενο</button></div>'+
    '<div class="agsec">🔔 Ειδοποιήσεις από την εφαρμογή</div>'+agNotifSetHtml()+
    '<div class="agsec">⏰ Ειδοποίηση στο ημερολόγιο του κινητού</div><div class="small">Βάζει στο ημερολόγιο του κινητού ξυπνητήρι στις '+esc(c.rem)+' κάθε βράδυ πριν από εργάσιμη ('+(c.sat===false?'Κυριακή–Πέμπτη':'Κυριακή–Παρασκευή')+'): «Στείλε υπενθυμίσεις για την επόμενη εργάσιμη». Πατάς την ειδοποίηση, ανοίγεις το CheckAir και στέλνεις με ένα πάτημα ανά πελάτη.</div>'+
    '<div class="scbtns"><button class="mini agwrap" id="as_ics">⏰ Βάλε την ειδοποίηση στο ημερολόγιο</button></div>'+
    '<div class="scbtns agsavebar"><button class="mini prim" id="as_save">💾 Αποθήκευση</button><button class="mini" data-ag="agenda">Άκυρο</button></div></div>';
}
function agRemHtml(day){
  day = day || S.agrd || agTomorrow(); S.agrd = day;
  var L = agOfDay(day).filter(function(a){ return !a.done; }), ios = /iPhone|iPad|iPod/i.test(navigator.userAgent), c = agCfg();
  var h = '<div class="agtools"><button class="mini" data-ag="agenda">‹ Εβδομάδα</button><button class="mini" data-ag="agset">⚙️ Ρυθμίσεις</button></div><div class="chips" style="margin:6px 0">'+(function(){ var D = [], t1 = agTomorrow(), t2 = agNextWork(t1); if(agIsWork(agToday())) D.push([agToday(),"Σήμερα"]); D.push([t1, t1===agTomorrowCal()?"Αύριο":AG_DAYS[agDate(t1).getDay()]]); D.push([t2, AG_DAYS[agDate(t2).getDay()]]);
      return D.map(function(x){ return '<button class="chip'+(day===x[0]?' on':'')+'" data-agrd="'+x[0]+'">'+esc(x[1])+' '+agDate(x[0]).getDate()+'/'+(agDate(x[0]).getMonth()+1)+'</button>'; }).join(""); })()+'</div>'+
    '<div class="small">Υπενθυμίσεις για <b>'+esc(agDayLbl(day))+'</b>. Κάθε κουμπί ανοίγει το μήνυμα έτοιμο· εσύ πατάς αποστολή. Ώρα αποστολής στις ρυθμίσεις: '+esc(c.rem)+'.</div>';
  if(!L.length) return h+'<div class="empty"><span class="big">📅</span>Δεν έχεις ραντεβού αυτή τη μέρα.</div>';
  return h + L.map(function(a){ var tel = agTel(a.tel), m = agMsg(a), em = encodeURIComponent(m);
    return '<div class="mtc agremc'+(a.sent?' agsent':'')+'"><div><b>'+esc(a.t)+'</b> · <b>'+esc(a.cust||"—")+'</b>'+(a.sent?' · <span class="small">💬 στάλθηκε</span>':'')+(a.conf?' · <span class="small">👍 επιβεβαίωσε</span>':'')+'</div>'+
      '<div class="agmsg">'+esc(m)+'</div>'+
      (tel ? '<div class="mtb"><a class="mini" data-agsend="'+esc(a.id)+'" href="sms:'+esc(tel)+(ios?'&':'?')+'body='+em+'">💬 SMS</a><a class="mini" data-agsend="'+esc(a.id)+'" href="viber://forward?text='+em+'">Viber</a><a class="mini" data-agsend="'+esc(a.id)+'" href="https://wa.me/'+esc(agWaTel(tel))+'?text='+em+'" target="_blank" rel="noopener">WhatsApp</a></div>'
           : '<div class="small">Δεν υπάρχει τηλέφωνο – <button class="mini" data-agid="'+esc(a.id)+'">πρόσθεσέ το</button></div>')+
      '<div class="mtb"><button class="mini" data-agcopy="'+esc(a.id)+'">📋 Αντιγραφή</button>'+(a.sent?'<button class="mini" data-agunsent="'+esc(a.id)+'">↺ Δεν στάλθηκε</button>':'<button class="mini" data-agsent="'+esc(a.id)+'">✓ Το έστειλα</button>')+'<button class="mini'+(a.conf?' on':'')+'" data-agconf="'+esc(a.id)+'">'+(a.conf?'👍 Επιβεβαίωσε':'👍 Είπε ΟΚ;')+'</button></div></div>';
  }).join("");
}
function agIcs(list, name){
  var es = function(s){ return String(s||"").replace(/[\\;,]/g, function(x){ return "\\"+x; }).replace(/\n/g,"\\n"); };
  var L = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//CheckAir//Agenda//EL","CALSCALE:GREGORIAN"], st = icsDate(new Date());
  list.forEach(function(x){ var s = agDate(x.d); s.setHours(0, agMin(x.t), 0, 0); var e = new Date(s.getTime() + (+x.dur||60)*60000), j = agJob(x.job);
    L.push("BEGIN:VEVENT","UID:checkair-ag-"+x.id+"@checkair","DTSTAMP:"+st,"DTSTART:"+icsDate(s),"DTEND:"+icsDate(e),"SUMMARY:"+es(agJobText(x)+" – "+(x.cust||"")),"LOCATION:"+es(x.addr||""),"DESCRIPTION:"+es([x.tel?"Τηλ. "+x.tel:"", x.note||""].filter(Boolean).join("\n")),"BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:"+es(x.cust||"Ραντεβού"),"TRIGGER:-PT60M","END:VALARM","END:VEVENT"); });
  L.push("END:VCALENDAR"); agShareFile(L.join("\r\n"), name);
}
function agIcsDaily(){
  var c = agCfg(), d = new Date(); d.setHours(0, agMin(c.rem), 0, 0); if(d.getTime() < Date.now()) d.setDate(d.getDate()+1);
  var e = new Date(d.getTime()+10*60000), url = location.origin+location.pathname+"#agrem";
  var txt = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//CheckAir//Agenda//EL","BEGIN:VEVENT","UID:checkair-agrem@checkair","DTSTAMP:"+icsDate(new Date()),"DTSTART:"+icsDate(d),"DTEND:"+icsDate(e),"RRULE:FREQ=WEEKLY;BYDAY="+(agCfg().sat===false?"SU,MO,TU,WE,TH":"SU,MO,TU,WE,TH,FR"),"SUMMARY:CheckAir – στείλε υπενθυμίσεις για την επόμενη εργάσιμη","URL:"+url,"DESCRIPTION:Άνοιξε: "+url,"BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:Στείλε υπενθυμίσεις ραντεβού για αύριο","TRIGGER:PT0M","END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n");
  agShareFile(txt, "checkair-ypenthymisi.ics");
}
function agShareFile(txt, fn){
  var blob = new Blob([txt], {type:"text/calendar"});
  try{ var file = new File([blob], fn, {type:"text/calendar"}); if(navigator.canShare && navigator.canShare({files:[file]})){ navigator.share({files:[file], title:"CheckAir – ατζέντα"}).catch(function(){}); return; } }catch(x){}
  var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = fn; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function agAfter(mode){
  if(mode!=="agform"){ AGD_USED = null; return; }
  var u = AGD_USED; AGD_USED = null;
  if(u){ var di = document.getElementById("ag_dur"), ti = document.getElementById("ag_t"); if(di) di.setAttribute("data-manual","1"); if(ti && u.time) ti.setAttribute("data-manual","1"); }   // η διάρκεια/ώρα του προχείρου να μη ξαναϋπολογιστεί
  agRecalc(false);
  var sv = document.getElementById("agsave"); AGF = {id:(sv && sv.getAttribute("data-id"))||"", force:!!u, base:""}; AGF.base = agTyped(agFormRead());
}
function agGo(mode, arg){ histOpen(mode, arg); }
function agMark(id, v){ AG.forEach(function(a){ if(a.id===id){ a.sent = v ? Date.now() : 0; if(v) a.chg = 0; } }); agSave(); }

document.addEventListener("click", function(e){
  var el = e.target.closest("[data-ag],[data-agw],[data-agnew],[data-agid],#agsave,#agdel,#agvisit,[data-agdur],[data-agfree],#agics,#as_save,#as_addjob,[data-asdel],#as_msgdef,#as_ics,[data-agrd],[data-agsent],[data-agunsent],[data-agsend],[data-agcopy],#mn_agenda,#nav_ag,#agmove,[data-agomw],#agdone,[data-agpaid],[data-agconf],#agcal1,[data-agjob],[data-agu],[data-agq],[data-agslot],[data-agnewt],[data-agsw],[data-agpack],[data-agmv],[data-agmvto],#agmvgo,[data-agpick],[data-agpaste],[data-agjump],[data-agwk],[data-agnewq],[data-agshare]"); if(!el) return;
  if(e.target.closest("a.agq")) return;
  if(el.hasAttribute("data-agpaste")){ e.preventDefault(); agPaste(el.getAttribute("data-agpaste")); return; }
  if(el.hasAttribute("data-agpick")){ e.preventDefault(); var pk = el.getAttribute("data-agpick").split("|"); agPick(pk[0], pk[1]); return; }
  if(el.id==="mn_agenda" || el.id==="nav_ag"){ LS.set("vl_agseen", true); if(typeof hmSet==="function") hmSet(false); S.agw = agDefWeek(); agGo("agenda"); setTimeout(agNavDot, 50); return; }
  if(el.hasAttribute("data-ag")){ if(AGF && el.closest(".agsavebar")){ var cid = AGF.id; AGF = null; agDraftDel(cid); }   // «Άκυρο» στη φόρμα: δεν κρατάμε πρόχειρο
    agGo(el.getAttribute("data-ag")); return; }
  if(el.hasAttribute("data-agshare")){ agShareDay(el.getAttribute("data-agshare"), el); return; }
  if(el.hasAttribute("data-agwk")){ S.agw = agAdd(agMonday(agToday()), 7*(+el.getAttribute("data-agwk"))); agGo("agenda"); return; }
  if(el.hasAttribute("data-agnewq")){ var mq = el.getAttribute("data-agnewq"), fr = mq < agToday() ? agToday() : mq, sq = agSlots(agAutoDur(agJobs()[0].k, {}), fr, 1); agGo("agform", {d:(sq[0]||{d:fr}).d}); return; }
  if(el.hasAttribute("data-agw")){ var n = +el.getAttribute("data-agw"); S.agw = n ? agAdd(S.agw || agDefWeek(), n) : agMonday(agToday()); agGo("agenda"); return; }
  if(el.hasAttribute("data-agjump")){ var dj = document.getElementById("agd-"+el.getAttribute("data-agjump")); if(dj && dj.scrollIntoView) dj.scrollIntoView({behavior:"smooth", block:"start"}); return; }
  if(el.hasAttribute("data-agsw")){ var sw = el.getAttribute("data-agsw").split("|"); agSwap(sw[0], +sw[1]); agGo("agenda"); return; }
  if(el.hasAttribute("data-agpack")){ var nch = agPack(el.getAttribute("data-agpack")); agGo("agenda"); if(!nch){ var pb2 = document.querySelector('[data-agpack="'+el.getAttribute("data-agpack")+'"]'); if(pb2) pb2.textContent = "✓ Οι ώρες είναι ήδη στη σειρά"; } return; }
  if(el.hasAttribute("data-agmv")){ agGo("agmv", el.getAttribute("data-agmv")); return; }
  if(el.hasAttribute("data-agmvto")){ var mv = el.getAttribute("data-agmvto").split("|"), ma = agMoveTo(mv[0], mv[1], mv[2]); if(ma) S.agw = agMonday(ma.d); agGo("agenda"); return; }
  if(el.id==="agmvgo"){ var md = (document.getElementById("agmv_d")||{}).value, mt = (document.getElementById("agmv_t")||{}).value; if(!md){ alert("Διάλεξε ημερομηνία."); return; } var mb = agMoveTo(el.getAttribute("data-id"), md, mt||""); if(mb) S.agw = agMonday(mb.d); agGo("agenda"); return; }
  if(el.hasAttribute("data-agnew")){ agGo("agform", {d:el.getAttribute("data-agnew")}); return; }
  if(el.hasAttribute("data-agnewt")){ var pt = el.getAttribute("data-agnewt").split("|"); agGo("agform", {d:pt[0]}); var tt = document.getElementById("ag_t"); if(tt){ tt.value = pt[1]; tt.setAttribute("data-manual","1"); agCalc(); } return; }
  if(el.hasAttribute("data-agid")){ agGo("agform", {id:el.getAttribute("data-agid")}); return; }
  if(el.hasAttribute("data-agjob")){ e.preventDefault(); var jk = el.getAttribute("data-agjob"), jo = agJob(jk), hj = document.getElementById("ag_job"); if(hj) hj.value = jk;
    document.querySelectorAll(".agjb").forEach(function(b){ b.classList.toggle("on", b===el); });
    var bb = document.getElementById("ag_btu"), qb = document.getElementById("ag_qtyb"); if(bb) bb.hidden = !(jo && jo.b); if(qb) qb.hidden = !(jo && jo.u && !jo.b); agRecalc(true); return; }
  if(el.hasAttribute("data-agu")){ e.preventDefault(); var ue = document.getElementById("agu_"+el.getAttribute("data-agu")); if(ue) ue.textContent = Math.max(0, Math.min(20, (+ue.textContent||0) + (+el.getAttribute("data-dv")))); agRecalc(false); return; }
  if(el.hasAttribute("data-agq")){ e.preventDefault(); var qe = document.getElementById("ag_qty"); if(qe) qe.textContent = Math.max(1, Math.min(30, (+qe.textContent||1) + (+el.getAttribute("data-agq")))); agRecalc(false); return; }
  if(el.hasAttribute("data-agslot")){ e.preventDefault(); var ps = el.getAttribute("data-agslot").split("|"), d3 = document.getElementById("ag_d"), t3 = document.getElementById("ag_t"); if(d3) d3.value = ps[0]; if(t3){ t3.value = ps[1]; t3.setAttribute("data-manual","1"); } agCalc(); return; }
  if(el.hasAttribute("data-agdur")){ e.preventDefault(); var m = el.getAttribute("data-agdur"), di = document.getElementById("ag_dur"); if(di){ di.value = m; di.setAttribute("data-manual","1"); } document.querySelectorAll(".agdurb").forEach(function(b){ b.classList.toggle("on", b===el); }); agCalc(); return; }
  if(el.hasAttribute("data-agfree")){ e.preventDefault(); var ti = document.getElementById("ag_t"); if(ti) ti.value = el.getAttribute("data-agfree"); agCalc(); return; }
  if(el.id==="agsave"){
    var g = function(k){ var x = document.getElementById("ag_"+k); return x ? x.value.trim() : ""; }, id = el.getAttribute("data-id");
    var o = {cust:g("cust"), tel:g("tel"), addr:g("addr"), job:g("job"), d:g("d"), t:g("t"), dur:Math.max(15, +g("dur")||60), note:g("note"), price:Math.max(0, +String(g("price")).replace(",",".")||0)};
    var fs = agFormState(); o.units = fs.units || null; o.qty = fs.qty || 0;
    if(!o.d || !o.t){ alert("Βάλε ημέρα και ώρα."); return; }
    if(!o.cust && !o.tel){ alert("Βάλε όνομα ή τηλέφωνο πελάτη."); return; }
    var sb = document.getElementById("ag_sent"), db = document.getElementById("ag_done"), cb = document.getElementById("ag_conf"), pb = document.getElementById("ag_paid");
    if(id){ AG.forEach(function(a){ if(a.id===id){ var moved = a.d!==o.d || a.t!==o.t; for(var k in o) a[k] = o[k]; if(sb) a.sent = sb.checked ? (moved ? 0 : (a.sent||Date.now())) : 0; if(db) a.done = db.checked; if(cb) a.conf = cb.checked ? (moved ? 0 : (a.conf||Date.now())) : 0; if(pb) a.paid = pb.checked ? (a.paid||Date.now()) : 0; } }); }
    else { o.id = "a"+Date.now().toString(36); o.hid = el.getAttribute("data-aghid")||""; o.sent = 0; o.done = false; AG.push(o); LS.set("vl_aglastjob", o.job); }
    if(!agSave()){ AG = LS.get("vl_appt", []); if(!Array.isArray(AG)) AG = []; return; }   // γεμάτη μνήμη: μένουμε στη φόρμα, δεν φαίνεται σαν αποθηκευμένο
    AGF = null; agDraftDel(id||"");
    if(o.d < agToday()){ agGo("agarch"); return; } S.agw = agMonday(o.d); agGo("agenda"); return;
  }
  if(el.id==="agmove"){ e.preventDefault(); var dI = document.getElementById("ag_d"), tI = document.getElementById("ag_t"), du2 = +((document.getElementById("ag_dur")||{}).value)||60, sid2 = (document.getElementById("agsave")||{getAttribute:function(){return "";}}).getAttribute("data-id");
    var nf = agNextFreeDay(dI && dI.value || agToday(), du2, sid2); if(!nf){ alert("Δεν βρέθηκε ελεύθερη μέρα τις επόμενες 2 μήνες."); return; } dI.value = nf.d; tI.value = nf.t; el.textContent = "📆 "+agDayLbl(nf.d)+" "+nf.t+" – πάτα 💾 για να μείνει"; agCalc(); return; }
  if(el.id==="agdone"){ var ad = AG.filter(function(x){ return x.id===el.getAttribute("data-id"); })[0]; if(!ad) return; ad.done = true; agSave(); agGo("agenda"); agNavDot();
    var nw = document.querySelector("#histov .agtoday"), bx2 = document.createElement("div"); bx2.innerHTML = agDoneHtml(ad); var tgt = nw || document.querySelector("#histov .agsum"); if(tgt) tgt.parentNode.insertBefore(bx2.firstChild, tgt); return; }
  if(el.hasAttribute("data-agpaid")){ AG.forEach(function(a){ if(a.id===el.getAttribute("data-agpaid")) a.paid = Date.now(); }); agSave(); agGo("agpay"); return; }
  if(el.hasAttribute("data-agconf")){ AG.forEach(function(a){ if(a.id===el.getAttribute("data-agconf")) a.conf = a.conf ? 0 : Date.now(); }); agSave(); agGo("agrem", S.agrd); return; }
  if(el.id==="agcal1"){ var a1 = AG.filter(function(x){ return x.id===el.getAttribute("data-id"); })[0]; if(a1) agIcs([a1], "checkair-rantevou.ics"); return; }
  if(el.hasAttribute("data-agomw")){ var ao = AG.filter(function(x){ return x.id===el.getAttribute("data-id"); })[0], bx = document.getElementById("agomwbox"); if(!ao || !bx) return;
    document.querySelectorAll("[data-agomw]").forEach(function(b){ b.classList.toggle("on", b===el); });
    var om = agOmw(ao, el.getAttribute("data-agomw")); bx.innerHTML = '<div class="agmsg">'+esc(om)+'</div><div class="mtb">'+agSendLinks(ao, om, false)+'</div>'; return; }
  if(el.id==="agdel"){ if(el.getAttribute("data-c")!=="1"){ el.setAttribute("data-c","1"); el.textContent = "Πάτα ξανά για διαγραφή"; return; } var d = el.getAttribute("data-id"); AG = AG.filter(function(a){ return a.id!==d; }); agSave(); AGF = null; agDraftDel(d); agGo("agenda"); return; }
  if(el.id==="agvisit"){ var a = AG.filter(function(x){ return x.id===el.getAttribute("data-id"); })[0]; if(!a) return; histOpen("form"); if(!a.done){ a.vpid = S.formPid; agSave(); }   // «έγινε» μόνο όταν αποθηκευτεί η επίσκεψη (agVisitSaved)
    var set = function(k, v){ var x = document.getElementById("hf_"+k); if(x && v && !x.value) x.value = v; }; set("cust", a.cust); set("tel", a.tel); set("fix", agJobText(a)); set("note", a.note); if(typeof formRebase==="function") formRebase(); return; }
  if(el.id==="agics"){ var mon = S.agw || agMonday(agToday()), sun = agAdd(mon, 6), L = AG.filter(function(a){ return a.d>=mon && a.d<=sun; }); if(!L.length){ alert("Δεν υπάρχουν ραντεβού αυτή την εβδομάδα."); return; } agIcs(L, "checkair-ebdomada-"+mon+".ics"); return; }
  if(el.id==="as_addjob"){ var box = document.getElementById("as_jobs"), dv = document.createElement("div"); dv.className = "agjob"; dv.innerHTML = '<input class="as_jn" value="" placeholder="π.χ. Καθαρισμός VRF" data-k="j'+Date.now().toString(36)+'" aria-label="Όνομα εργασίας"><input class="as_jm" type="number" min="15" step="15" inputmode="numeric" value="60" aria-label="Λεπτά"><span class="small agju">λεπτά</span><button class="mini" data-asdel="x" aria-label="Αφαίρεση">✕</button>'; box.appendChild(dv); dv.querySelector("input").focus(); return; }
  if(el.hasAttribute("data-asdel")){ var r = el.closest(".agjob"); if(r && document.querySelectorAll("#as_jobs .agjob").length>1) r.remove(); return; }
  if(el.id==="as_msgdef"){ var t = document.getElementById("as_msg"); if(t) t.value = AG_MSG_DEF; return; }
  if(el.id==="as_save" || el.id==="as_ics"){
    var v = function(id){ var x = document.getElementById(id); return x ? x.value.trim() : ""; };
    var J = Array.prototype.map.call(document.querySelectorAll("#as_jobs .agjob"), function(r){ var n = r.querySelector(".as_jn"); return {k:n.getAttribute("data-k"), n:n.value.trim(), m:Math.max(15, +r.querySelector(".as_jm").value||60)}; }).filter(function(j){ return j.n; });
    if(J.length) LS.set("vl_jobs", J);
    LS.set("vl_agcfg", {start:v("as_start")||"08:00", end:v("as_end")||"17:00", gap:Math.max(0, +v("as_gap")||0), rem:v("as_rem")||"19:00", msg:v("as_msg")||AG_MSG_DEF, sat:!!(document.getElementById("as_sat")||{checked:true}).checked, notif:agCfg().notif===true});
    if(el.id==="as_ics"){ agIcsDaily(); return; }
    agGo("agenda"); return;
  }
  if(el.hasAttribute("data-agrd")){ agGo("agrem", el.getAttribute("data-agrd")); return; }
  if(el.hasAttribute("data-agsent")){ agMark(el.getAttribute("data-agsent"), true); agGo("agrem", S.agrd); return; }
  if(el.hasAttribute("data-agunsent")){ agMark(el.getAttribute("data-agunsent"), false); agGo("agrem", S.agrd); return; }
  if(el.hasAttribute("data-agsend")){ var sid = el.getAttribute("data-agsend"); setTimeout(function(){ agMark(sid, true); var ov = document.getElementById("histov"); if(ov && ov.style.display==="flex") agGo("agrem", S.agrd); }, 800); return; }
  if(el.hasAttribute("data-agcopy")){ var ca = AG.filter(function(x){ return x.id===el.getAttribute("data-agcopy"); })[0]; if(!ca) return; var tx = agMsg(ca);
    (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(tx) : Promise.reject()).then(function(){ el.textContent = "✓ Αντιγράφηκε"; }).catch(function(){ prompt("Αντέγραψε το κείμενο:", tx); }); return; }
});
// το «📅 Ραντεβού» στις συντηρήσεις ανοίγει πλέον την ατζέντα με τον πελάτη έτοιμο
document.addEventListener("click", function(e){
  var b = e.target.closest("[data-mtcal]"); if(!b) return; e.stopImmediatePropagation(); e.preventDefault();
  var h = HIST.filter(function(x){ return x.id===b.getAttribute("data-mtcal"); })[0]; if(!h) return;
  agGo("agform", {d:agTomorrow(), job:"srv", cust:h.cust, tel:h.tel, addr:h.addr||"", note:[h.brand,h.model].filter(Boolean).join(" "), hid:h.id});
}, true);
document.addEventListener("input", function(e){
  var t = e.target; if(!t || !t.id) return;
  if(t.id==="ag_cust"){ var tel = document.getElementById("ag_tel"), m = HIST.filter(function(h){ return h.cust===t.value && h.tel; }).sort(function(a,b){ return b.ts-a.ts; })[0]; if(m && tel && !tel.value) tel.value = m.tel;
    var ad = document.getElementById("ag_addr"), m2 = HIST.filter(function(h){ return h.cust===t.value && h.addr; }).sort(function(a,b){ return b.ts-a.ts; })[0]; if(m2 && ad && !ad.value) ad.value = m2.addr; return; }
  if(t.id==="ag_t") t.setAttribute("data-manual","1");
  if(t.id==="ag_dur"){ t.setAttribute("data-manual","1"); document.querySelectorAll(".agdurb").forEach(function(b){ b.classList.toggle("on", b.getAttribute("data-agdur")===t.value); }); }
  if(t.id==="ag_d" || t.id==="ag_t" || t.id==="ag_dur") agCalc();
});
document.addEventListener("change", function(e){
  var t = e.target; if(!t) return;
  if(t.id==="agd_paid"){ AG.forEach(function(a){ if(a.id===t.getAttribute("data-id")) a.paid = t.checked ? Date.now() : 0; }); agSave(); return; }
  if(t.id==="ag_job"){ var o = t.options[t.selectedIndex], m = o && o.getAttribute("data-m"), di = document.getElementById("ag_dur"), ti = document.getElementById("ag_t"), dd = document.getElementById("ag_d"), id = (document.getElementById("agsave")||{getAttribute:function(){return "";}}).getAttribute("data-id");
    if(m && di){ di.value = m; document.querySelectorAll(".agdurb").forEach(function(b){ b.classList.toggle("on", b.getAttribute("data-agdur")===m); }); }
    if(!id && ti && dd && dd.value) ti.value = agHm(agFree(dd.value, +m||60));
    agCalc(); }
  if(t.id==="ag_d"){ var id2 = (document.getElementById("agsave")||{getAttribute:function(){return "";}}).getAttribute("data-id"), ti2 = document.getElementById("ag_t"), du = +((document.getElementById("ag_dur")||{}).value)||60; if(!id2 && ti2) ti2.value = agHm(agFree(t.value, du)); agCalc(); }
});
// άνοιγμα από την καθημερινή ειδοποίηση (…/#agrem)
setTimeout(function(){ if(/#agrem/.test(location.hash)){ try{ history.replaceState(null, "", location.pathname+location.search); }catch(x){} S.agrd = agTomorrow(); agGo("agrem"); } }, 600);
// σήμα στο «Πελάτες» όταν πέρασε η ώρα υπενθύμισης και υπάρχουν αυριανά ραντεβού χωρίς μήνυμα
function agNavDot(){
  if(typeof mtNavDot==="function") mtNavDot();
  try{ var b = document.getElementById("nav_ag"); if(!b) return; var n = agRemDue() ? agUnsentTomorrow().length : 0, left = 0, now = new Date(), nm = now.getHours()*60+now.getMinutes();
    if(!n) left = agOfDay(agToday()).filter(function(a){ return !a.done && agEnd(a) > nm; }).length;
    var bd = b.querySelector(".nbd"); if(!bd){ bd = document.createElement("span"); bd.className = "nbd"; b.appendChild(bd); }
    var isNew = !LS.get("vl_agseen", false);
    bd.textContent = n ? String(n) : left ? String(left) : isNew ? "ΝΕΟ" : "";
    bd.className = "nbd"+(n?" nbdr":left?" nbdb":isNew?" nbdn":""); bd.hidden = !(n||left||isNew);
    b.setAttribute("aria-label", "Ατζέντα"+(n?" – "+n+" υπενθυμίσεις για αύριο":left?" – "+left+" ραντεβού σήμερα":""));
    var ov = document.getElementById("histov"); b.classList.toggle("on", !!(ov && ov.style.display==="flex" && ov.getAttribute("data-agm")==="1"));
  }catch(x){}
}
setTimeout(agNavDot, 700); setInterval(agNavDot, 60000); document.addEventListener("click", function(){ setTimeout(agNavDot, 320); });

// ===================== Ειδοποιήσεις (Notification API μέσω service worker) =====================
function agNotifOk(){ try{ return "Notification" in window && Notification.permission==="granted" && agCfg().notif===true; }catch(x){ return false; } }
function agNotifSetHtml(){
  var sup = "Notification" in window, perm = sup ? Notification.permission : "unsupported", on = agNotifOk();
  if(!sup) return '<div class="small">Αυτό το κινητό/πρόγραμμα περιήγησης δεν υποστηρίζει ειδοποιήσεις από εφαρμογές web. Στο iPhone χρειάζεται iOS 16.4+ και η εφαρμογή να είναι στην αρχική οθόνη («Προσθήκη στην οθόνη Αφετηρίας»). Χρησιμοποίησε την ειδοποίηση στο ημερολόγιο παρακάτω.</div>';
  if(perm==="denied") return '<div class="small agwarnt">Οι ειδοποιήσεις είναι μπλοκαρισμένες για το CheckAir. Άνοιξέ τες από τις ρυθμίσεις του κινητού (Ρυθμίσεις → Εφαρμογές/Ειδοποιήσεις → CheckAir ή Chrome → Ρυθμίσεις ιστοτόπου).</div>';
  return '<label class="agtg"><input type="checkbox" id="as_notif"'+(on?' checked':'')+'><span>Ειδοποιήσεις ατζέντας</span></label>'+
    '<div class="small" style="margin-top:6px">• Στις '+esc(agCfg().rem)+': «Στείλε υπενθυμίσεις για την επόμενη εργάσιμη».<br>• 30′ πριν από κάθε ραντεβού της ημέρας: πελάτης, εργασία, διεύθυνση.<br>Έρχονται όσο η εφαρμογή είναι ανοιχτή ή στο παρασκήνιο. Για να είσαι σίγουρος και με κλειστή εφαρμογή, βάλε και την ειδοποίηση στο ημερολόγιο (παρακάτω).</div>'+
    (on?'<div class="scbtns" style="margin-top:6px"><button class="mini" id="as_ntest">🔔 Δοκιμαστική ειδοποίηση</button></div>':'');
}
function agNotify(title, body, tag, hash){
  var opt = {body:body, tag:tag, icon:"icon.png", badge:"icon.png", data:{url:location.pathname+(hash||"#ag")}, renotify:false};
  try{
    if(navigator.serviceWorker && navigator.serviceWorker.ready){ navigator.serviceWorker.ready.then(function(r){ return r.showNotification(title, opt); }).catch(function(){ try{ new Notification(title, opt); }catch(x){} }); return; }
    new Notification(title, opt);
  }catch(x){}
}
function agNotifTick(){
  if(!agNotifOk()) return;
  var st = LS.get("vl_agnt", {}) || {}, td = agToday(), n = new Date(), nm = n.getHours()*60+n.getMinutes(), ch = false;
  if(st.day !== td){ st = {day:td, rem:false, ap:{}}; ch = true; }
  if(!st.rem && agRemDue()){ var k = agUnsentTomorrow().length, t = agTomorrow();
    agNotify("💬 Υπενθυμίσεις για "+AG_DAYS[agDate(t).getDay()]+" "+agDate(t).getDate()+"/"+(agDate(t).getMonth()+1), k+" "+(k===1?"πελάτης περιμένει":"πελάτες περιμένουν")+" μήνυμα. Πάτα για να τα στείλεις με ένα πάτημα.", "agrem-"+t, "#agrem"); st.rem = true; ch = true; }
  agOfDay(td).forEach(function(a){ var dm = agMin(a.t) - nm;
    if(!a.done && dm > 0 && dm <= 30 && !st.ap[a.id]){ agNotify("📅 Σε "+dm+"′: "+(a.cust||"ραντεβού"), a.t+" · "+agJobText(a)+(a.addr?" · "+a.addr:""), "agap-"+a.id, "#ag"); st.ap[a.id] = 1; ch = true; } });
  if(ch) LS.set("vl_agnt", st);
}
setInterval(agNotifTick, 60000); setTimeout(agNotifTick, 3000);
document.addEventListener("visibilitychange", function(){ if(!document.hidden) setTimeout(agNotifTick, 500); });
document.addEventListener("change", function(e){
  var t = e.target; if(!t || t.id!=="as_notif") return;
  var save = function(v){ var c = LS.get("vl_agcfg", {}) || {}; c.notif = v; LS.set("vl_agcfg", c); };
  if(!t.checked){ save(false); agGo("agset"); return; }
  if(!("Notification" in window)){ t.checked = false; return; }
  Notification.requestPermission().then(function(p){ if(p==="granted"){ save(true); agNotify("🔔 Οι ειδοποιήσεις ατζέντας άνοιξαν", "Θα σε ειδοποιώ στις "+agCfg().rem+" για τα μηνύματα και 30′ πριν από κάθε ραντεβού.", "agtest", "#ag"); } else { save(false); } agGo("agset"); });
});
document.addEventListener("click", function(e){ if(e.target.closest && e.target.closest("#as_ntest")){ agNotify("🔔 Δοκιμή CheckAir", "Έτσι θα φαίνονται οι ειδοποιήσεις της ατζέντας.", "agtest", "#ag"); } });
// άνοιγμα από ειδοποίηση: …/#ag → εβδομάδα
setTimeout(function(){ if(location.hash==="#ag"){ try{ history.replaceState(null, "", location.pathname+location.search); }catch(x){} S.agw = agDefWeek(); agGo("agenda"); } }, 650);

// μετάβαση σε ημερομηνία + σύρσιμο αριστερά/δεξιά για αλλαγή εβδομάδας
document.addEventListener("change", function(e){ var t = e.target; if(!t || t.id!=="ag_jump" || !t.value) return; S.agw = agMonday(t.value); var d = t.value; agGo("agenda"); setTimeout(function(){ var el = document.getElementById("agd-"+d); if(el && el.scrollIntoView) el.scrollIntoView({behavior:"smooth", block:"start"}); }, 80); });
(function(){ var x0 = null, y0 = 0, t0 = 0;
  document.addEventListener("touchstart", function(e){ var ov = document.getElementById("histov"); if(!ov || ov.getAttribute("data-agm")!=="1" || !e.target.closest || !e.target.closest(".agnav,.agstrip,.agweeks,.agstats,.agsum1,.agday")) { x0 = null; return; } if(e.target.closest("input,textarea,select,a")){ x0 = null; return; } var p = e.touches[0]; x0 = p.clientX; y0 = p.clientY; t0 = Date.now(); }, {passive:true});
  document.addEventListener("touchend", function(e){ if(x0===null) return; var p = e.changedTouches[0], dx = p.clientX - x0, dy = p.clientY - y0; x0 = null;
    if(Math.abs(dx) > 70 && Math.abs(dx) > 2*Math.abs(dy) && Date.now()-t0 < 700 && document.querySelector("#histov .agnav")){ S.agw = agAdd(S.agw || agDefWeek(), dx < 0 ? 7 : -7); agGo("agenda"); } }, {passive:true});
})();

// ===== Αρχείο: ραντεβού από μέρες που πέρασαν (δεν φαίνονται στην εβδομάδα) =====
function agArchList(){ var td = agToday(); return AG.filter(function(a){ return a.d < td; }).sort(function(a,b){ return a.d===b.d ? agMin(b.t)-agMin(a.t) : (a.d < b.d ? 1 : -1); }); }
var AG_MON = ["Ιανουάριος","Φεβρουάριος","Μάρτιος","Απρίλιος","Μάιος","Ιούνιος","Ιούλιος","Αύγουστος","Σεπτέμβριος","Οκτώβριος","Νοέμβριος","Δεκέμβριος"];
function agArchItems(q){ var ql = String(q||"").trim().toLowerCase(), all = agArchList();
  return !ql ? all : all.filter(function(a){ return [a.cust, a.tel, a.addr, a.note, agJobText(a)].join(" ").toLowerCase().indexOf(ql) >= 0; }); }
function agArchRows(q){
  var L = agArchItems(q), all = agArchList(), h = "", mo = "", dd = "";
  if(!all.length) return '<div class="hempty"><b>Το αρχείο είναι άδειο</b><div class="small">Τα ραντεβού έρχονται εδώ μόλις περάσει η μέρα τους.</div></div>';
  if(!L.length) return '<div class="hempty"><b>Δεν βρέθηκε ραντεβού</b><div class="small">Δοκίμασε άλλο όνομα ή τηλέφωνο.</div></div>';
  L.slice(0, S.agalim || 300).forEach(function(a){ var dt = agDate(a.d), m = AG_MON[dt.getMonth()]+" "+dt.getFullYear();
    if(m !== mo){ mo = m; var ML = L.filter(function(x){ var y = agDate(x.d); return y.getMonth()===dt.getMonth() && y.getFullYear()===dt.getFullYear(); });
      h += '<div class="agamo"><b>'+esc(m)+'</b><span class="small">'+ML.length+' ραντ.'+(agSum(ML)?' · '+agEur(agSum(ML)):'')+'</span></div>'; }
    if(a.d !== dd){ dd = a.d; h += '<div class="agad small">'+esc(agDayLbl(a.d))+'</div>'; }
    var st = a.done ? (+a.price ? (a.paid ? '✅ Έγινε · 💶 πληρώθηκε' : '✅ Έγινε · <span class="agwarnt">💶 ανεξόφλητο</span>') : '✅ Έγινε') : '<span class="agwarnt">⏳ δεν σημειώθηκε «Έγινε»</span>';
    h += '<div class="agit agarit'+(a.done?' agdone':'')+'" style="--jc:'+agCol(a.job)+'" data-agid="'+esc(a.id)+'"><div class="agt">'+esc(a.t)+'</div><div class="agb"><b>'+esc(a.cust||"—")+'</b><div class="small"><span class="agjic">'+((agJob(a.job)||{}).ic||"🔹")+'</span> '+esc(agJobText(a))+(a.price?' · '+agEur(a.price):'')+(a.addr?' · '+esc(a.addr):'')+'</div><div class="small">'+st+'</div></div><div class="agacts"><button class="agab agabe" data-agid="'+esc(a.id)+'">✏️ Αλλαγή</button></div></div>'; });
  var lim = S.agalim || 300; return h + (L.length > lim ? '<button class="mini agamore" data-agamore="1">⬇️ Δείξε παλιότερα ('+(L.length-lim)+' ακόμα)</button>' : (L.length > 5 ? '<div class="small" style="text-align:center;margin:8px 0">— Τέλος αρχείου: '+L.length+' ραντεβού —</div>' : ''));
}
function agArchHtml(){
  return '<div class="agtools"><button class="mini" data-ag="agenda">‹ Ατζέντα</button></div><div class="aghd">🗂️ Αρχείο ραντεβού</div>'+
    (function(){ var A = agArchList(); if(!A.length) return ''; var o = agDate(A[A.length-1].d), n = agDate(A[0].d); return '<div class="small" style="margin:-2px 0 8px"><b>'+A.length+'</b> προηγούμενα ραντεβού, από '+o.getDate()+'/'+(o.getMonth()+1)+'/'+o.getFullYear()+' έως '+n.getDate()+'/'+(n.getMonth()+1)+'/'+n.getFullYear()+'. Πάτα «✏️ Αλλαγή» για να διορθώσεις ένα ραντεβού.</div>'; })()+
    '<input id="ag_aq" class="agaq" type="search" placeholder="🔍 Πελάτης, τηλέφωνο, διεύθυνση" value="'+esc(S.agaq||"")+'" autocomplete="off" aria-label="Αναζήτηση στο αρχείο">'+
    '<div id="ag_arows">'+agArchRows(S.agaq)+'</div>';
}
document.addEventListener("click", function(e){ var b = e.target.closest && e.target.closest("[data-agamore]"); if(!b) return; S.agalim = (S.agalim || 300) + 300; var r = document.getElementById("ag_arows"); if(r) r.innerHTML = agArchRows(S.agaq); });
document.addEventListener("input", function(e){ var t = e.target; if(!t || t.id!=="ag_aq") return; S.agaq = t.value; S.agalim = 300; var r = document.getElementById("ag_arows"); if(r) r.innerHTML = agArchRows(t.value); });

// ===== Πρόγραμμα ημέρας ως κείμενο (για συνεργάτη / βοηθό) =====
function agDayText(d){
  var L = agOfDay(d), t = "📅 "+agDayLbl(d)+"\n";
  L.forEach(function(a){ t += "\n"+a.t+"–"+agHm(agEnd(a))+" · "+(a.cust||"—")+"\n   "+agJobText(a)+(a.addr?"\n   📍 "+a.addr:"")+(agTel(a.tel)?"\n   📞 "+agTel(a.tel):"")+(a.note?"\n   📝 "+a.note:"")+"\n"; });
  var r = agRouteUrl(L); if(r && L.length>1) t += "\n🧭 Διαδρομή: "+r+"\n";
  return t;
}
function agShareDay(d, el){
  var t = agDayText(d);
  if(navigator.share){ navigator.share({title:"Πρόγραμμα "+agDayLbl(d), text:t}).catch(function(){}); return; }
  try{ navigator.clipboard.writeText(t).then(function(){ if(el){ el.textContent = "✓ Αντιγράφηκε"; setTimeout(function(){ el.textContent = "📤 Πρόγραμμα"; }, 1800); } }); }catch(x){}
}
// ===== Συντηρήσεις που λήγουν και δεν έχουν ραντεβού =====
function agMaintDue(){
  if(typeof mtUnits!=="function" || typeof HIST==="undefined") return [];
  var future = AG.filter(function(a){ return a.d >= agToday() && !a.done; }), lim = Date.now() + 30*864e5;
  return mtUnits().filter(function(u){ return u.next <= lim; }).filter(function(u){
    var tel = agTel(u.h.tel), nm = String(u.h.cust||"").trim().toLowerCase();
    return !future.some(function(a){ return (tel && agTel(a.tel)===tel) || (nm && String(a.cust||"").trim().toLowerCase()===nm); });
  }).sort(function(a,b){ return a.next-b.next; });
}
function agMaintCard(){
  var D = agMaintDue(); if(!D.length) return '';
  var open = S.agmt === true, show = open ? D : D.slice(0,2);
  return '<div class="agmaint"><div class="agnowh"><b>🧽 Συντηρήσεις προς κλείσιμο ('+D.length+')</b><span class="small">λήγουν σε 30 μέρες ή έχουν λήξει</span></div>'+
    show.map(function(u){ var late = u.next <= Date.now(), dt = new Date(u.next);
      return '<div class="agmrow"><div class="agmb"><b>'+esc(u.h.cust||"Πελάτης")+'</b><div class="small">'+esc([u.h.brand, u.h.model].filter(Boolean).join(" "))+' · '+(late?'<span class="agwarnt">έληξε '+dt.getDate()+'/'+(dt.getMonth()+1)+'</span>':'λήγει '+dt.getDate()+'/'+(dt.getMonth()+1))+'</div></div><button class="mini prim" data-mtcal="'+esc(u.h.id)+'">📅 Κλείσε</button></div>'; }).join("")+
    (D.length>2 ? '<button class="mini agmmore" data-agmt="1">'+(open?'Λιγότερα':'Όλες ('+D.length+')')+'</button>' : '')+'</div>';
}
document.addEventListener("click", function(e){ var b = e.target.closest && e.target.closest("[data-agmt]"); if(!b) return; S.agmt = !S.agmt; agGo("agenda"); });
