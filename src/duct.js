// ===== Κανάλια καναλάτου: διάμετροι καναλιών & διαστάσεις στομίων =====
// Αέρας & στατική της μονάδας: ΜΟΝΟ από τα επίσημα στοιχεία (PUNIT / DUCTU) ή από το φυλλάδιο που γράφει ο τεχνικός.
// Κανόνες σχεδιασμού (πηγές στο DUCT_SRC):
//  • ταχύτητα σε κλάδο προς στόμιο: κατοικία 2,5–3,6 m/s (500–700 fpm) – κρατάμε ≤2,5 υπνοδωμάτιο, ≤3,0 υπόλοιπα
//  • κεντρικό κανάλι / plenum: κατοικία 3,6–4,6 m/s (700–900 fpm) – κρατάμε ≤4,5
//  • τριβή ≤ 1 Pa/m (Darcy–Weisbach, συντελεστής Altshul–Tsal, ASHRAE Fundamentals κεφ. 21)
//  • στόμιο προσαγωγής διπλής εκτροπής: ενεργός επιφάνεια Ak ≈ 0,50·Π·Υ, πτώση ≈ 0,40·Vk² Pa,
//    ρίψη (0,25 m/s) ≈ 6,0·Vk·√Ak, στάθμη ηχ. ισχύος ≈ 6,5 + 57,5·log(Vk) + 10·log(Ak) dB(A)
//    (προσαρμογή στα σημεία επιλογής που δημοσιεύει η KOOLAIR για 20-DH/21-DH, ΔT −10 K, ύψος 2,7 m, Coanda)
//  • γρίλια επιστροφής: ταχύτητα πρόσοψης ≤ 2,0 m/s (400 fpm, ACCA Manual D), πτώση ≈ 1,1·V² Pa (Hart & Cooley 650)
var DUCT_SRC = [
  "ASHRAE Fundamentals κεφ. 21 (τριβή αγωγών)",
  "HVAC School / ACCA Manual D (ταχύτητες αέρα, γρίλια επιστροφής ≤ 2 m/s)",
  "KOOLAIR σειρές 20.1 & 30 (Π1Π, Π2Π, γραμμικά σταθερά)",
  "Price CF & Nailor 5015 (σλοτ: αέρας, πίεση, NC)",
  "Αερογραμμή SLB-N & SELAIR (σλοτ: λαιμοί στο πλάι ≥ 1 ανά m, πίεση, dB(A))",
  "AIRTECHNIC SLP/STS (σχισμές 25–76 mm, ύψος πλένουμ = Φ λαιμού + 100 mm)",
  "TROX PURELINE35 (1 λαιμός ως 1,2 m, 2 από 0,9 m · στάθμη χώρου ≈ LwA − 8 dB)",
  "Lindab MTL (σλοτ 2 σχισμών: παράδειγμα επιλογής)"
];
var DUCT_RT = {
  bed:{n:"Υπνοδωμάτιο", v:2.5, lw:30},
  liv:{n:"Σαλόνι / καθιστικό", v:3.0, lw:35},
  kit:{n:"Κουζίνα", v:3.0, lw:38},
  off:{n:"Γραφείο", v:3.0, lw:35},
  oth:{n:"Άλλος χώρος", v:3.0, lw:38},
  ofo:{n:"Ανοιχτό γραφείο", v:3.0, lw:38},
  shop:{n:"Κατάστημα", v:3.5, lw:42},
  rest:{n:"Εστιατόριο / καφέ", v:3.5, lw:42}
};
var DUCT_D = {flex:[102,127,152,160,203,254,305,356,406], spiro:[100,125,150,160,180,200,250,280,315,355,400,450,500,560,630]};
var DUCT_G = [[300,75],[400,75],[500,75],[600,75],[800,75],[1000,75],[1200,75],[1500,75],[800,100],[1000,100],[1200,100],[1500,100],[2000,100],[1000,125],[1200,125],[1500,125],[1200,150],[1500,150],[2000,150],[1500,200],[2000,200],[200,100],[300,100],[400,100],[500,100],[600,100],[300,150],[400,150],[500,150],[600,150],[800,150],[1000,150],[400,200],[500,200],[600,200],[800,200],[1000,200],[600,250],[800,250],[1000,250],[600,300],[800,300],[1000,300]];
// Σλοτ (στόμιο σχισμής): 1 ή 2 σχισμές, πλάτος σχισμής 1″ / 1½″ / 2″ / 2½″ – Price Industries, CF Custom Flow slot diffuser,
// «AS with pressurized ceiling plenum»: ανά πόδι μήκους αέρας (cfm/ft), στατική (in.wg), NC (απόσβεση χώρου 10 dB, τμήμα 4 ft), ρίψη στα 50 fpm (0,25 m/s)
var SLOTP = {
 "1_1":{V:[25,40,55,70,85,100,115], P:[.01,.05,.15,.25,.34,.44,.54], N:[null,19,27,34,39,44,49], T:[17,24,28,32,35,38,41]},
 "2_1":{V:[50,75,100,125,150,175,200], P:[.01,.06,.13,.21,.28,.36,.43], N:[null,23,30,36,41,45,49], T:[24,29,33,37,41,44,47]},
 "1_1.5":{V:[30,45,60,75,90,105,120], P:[.01,.05,.14,.22,.31,.39,.48], N:[null,17,25,31,36,42,47], T:[17,24,28,31,34,37,39]},
 "2_1.5":{V:[60,85,110,135,160,185,210], P:[.01,.06,.13,.19,.26,.32,.39], N:[null,21,28,34,38,43,48], T:[24,28,32,35,39,42,44]},
 "1_2":{V:[30,50,70,90,110,130,150], P:[.01,.01,.09,.17,.24,.32,.40], N:[null,17,21,28,34,40,45], T:[15,24,28,32,35,38,41]},
 "2_2":{V:[60,95,130,165,200,235,270], P:[.01,.02,.08,.15,.21,.27,.34], N:[null,17,24,31,37,42,47], T:[21,27,32,36,39,42,45]},
 "1_2.5":{V:[30,55,80,105,130,155,180], P:[.01,.01,.07,.14,.22,.29,.37], N:[null,null,20,28,34,40,44], T:[13,23,28,32,35,39,42]},
 "2_2.5":{V:[60,105,150,195,240,285,330], P:[.01,.01,.06,.13,.19,.25,.31], N:[null,16,23,31,38,43,48], T:[17,25,30,35,39,42,45]}};
var SLOT_ORDER = [[1,1],[1,1.5],[1,2],[2,1],[1,2.5],[2,1.5],[2,2],[2,2.5]]; // από το πιο «λεπτό» στο πιο φαρδύ
var SLOT_NCT = {bed:25, liv:30, kit:35, off:30, oth:35, ofo:35, shop:40, rest:40}; // στόχος NC της εφαρμογής ανά χρήση
function dInterp(xs, ys, x){ if(x <= xs[0]) return ys[0]*x/xs[0]; for(var i=1;i<xs.length;i++) if(x <= xs[i]) return ys[i-1] + (ys[i]-ys[i-1])*(x-xs[i-1])/(xs[i]-xs[i-1]); return null; }
// διορθώσεις μήκους (Nailor 5015, ίδια λογική με Price): NC προσαγωγής −3/0/+2/+3/+5/+8 για 2/4/6/8/10/15 ft · επιστροφή +3 NC (Price) · ρίψη ×0,72/1,0/1,5/1,7/1,8 για 2/4/8/10/12 ft
function dSlotNCc(Lm){ var f = Lm/0.3048, xs = [2,4,6,8,10,15], ys = [-3,0,2,3,5,8]; if(f <= 2) return -3; if(f >= 15) return 8; return dInterp(xs, ys, f); }
function dSlotTc(Lm){ var f = Lm/0.3048, xs = [2,4,8,10,12], ys = [0.72,1.0,1.5,1.7,1.8]; if(f <= 2) return 0.72; if(f >= 12) return 1.8; return dInterp(xs, ys, f); }
function dInch(w){ return w===1 ? '1″' : w===1.5 ? '1½″' : w===2 ? '2″' : '2½″'; }
function dSlotMm(w){ return w===1 ? 25 : w===1.5 ? 38 : w===2 ? 50 : 63; }
function dSlotEval(q, n, w, Lm, ret){ var S = SLOTP[n+"_"+w]; if(!S) return null; var cfmft = q/1.699/(Lm/0.3048); if(cfmft > S.V[S.V.length-1]) return null;
  var N = S.N.map(function(v){ return v == null ? 14 : v; }), nc = dInterp(S.V, N, Math.max(cfmft, S.V[0])), ps = dInterp(S.V, S.P, cfmft)*249, t = dInterp(S.V, S.T, cfmft)*0.3048;
  // διασταύρωση με Αερογραμμή SELAIR (σλοτ «S», ανά σχισμή ανά m): κρατάμε το δυσμενέστερο
  var qe = q/Lm/n/w; if(qe > 400) return null; var ap = dInterp(SLOT_AG.V, SLOT_AG.P, qe), an = dInterp(SLOT_AG.V, SLOT_AG.A, qe) - 7;
  ps = Math.max(ps, ap); nc = Math.max(nc, an);
  return {slot:true, n:n, w:w, Lm:Lm, ret:!!ret, vm:q/Lm, nc:Math.max(10, nc + dSlotNCc(Lm) + (ret?3:0)), dp:ps, x:ret ? 0 : t*dSlotTc(Lm)}; }
var SLOT_AG = {V:[0,50,100,150,200,250,300,400], P:[0,3.2,8.6,15.3,22.9,31.4,40.6,60.9], A:[15,15,15,24.6,32.6,38.9,44,52]};
function dSlotFitNW(q, n, w, ncMax, depth, ret){
  var ok = []; for(var Lm = 0.5; Lm <= 8.001; Lm += 0.25){ var e = dSlotEval(q, n, w, Math.round(Lm*100)/100, ret); if(e && e.nc <= ncMax && e.dp <= 25) ok.push(e); }
  if(!ok.length) return null; if(ret || !(depth > 0)) return ok[0];
  // ASHRAE ADPI για σλοτ: T50/L 0,3–1,1 (φορτίο ~125 W/m²) – το πιο κοντό σλοτ που ρίχνει μέσα σε αυτά τα όρια
  var f = ok.filter(function(e){ return e.x >= 0.3*depth && e.x <= 1.1*depth; }); if(f.length){ f[0].thr = true; return f[0]; }
  var lo = ok.filter(function(e){ return e.x > 1.1*depth; }); if(lo.length === ok.length) return ok.reduce(function(a,b){ return b.x < a.x ? b : a; });
  return ok[0]; }
// το πιο λεπτό σλοτ (1–2 σχισμές, 1″→2½″) που βγαίνει ήσυχο και χωράει στο διαθέσιμο μήκος
function dSlotAuto(q, nct, dep, cap, ret){ var best = null;
  var fit = []; for(var i=0;i<SLOT_ORDER.length;i++){ var e = dSlotFitNW(q, SLOT_ORDER[i][0], SLOT_ORDER[i][1], nct, dep, ret); if(e) fit.push(e); }
  var a = fit.filter(function(e){ return e.Lm <= cap && (ret || !(dep > 0) || e.thr); }); if(a.length) return a[0];
  a = fit.filter(function(e){ return e.Lm <= cap; }); if(a.length) return a[0];
  fit.forEach(function(e){ if(!best || e.Lm < best.Lm) best = e; }); return best; }
function dSlotLab(g){ return g.n+' σχισμ. '+dSlotMm(g.w)+' mm ('+dInch(g.w)+')'; }
function dLab(g){ return g.slot ? 'σλοτ '+dSlotLab(g)+' '+String(g.Lm).replace(".", ",")+' m' : g.L+'×'+g.H+' mm'; }
var DUCT_GT = {dd:"Π2Π – διπλής σειράς πτερυγίων", p1:"Π1Π – μονής σειράς πτερυγίων", s1:"Γραμμικό 1 σχισμής", s2:"Γραμμικό 2 σχισμών", s3:"Γραμμικό 3 σχισμών", s4:"Γραμμικό 4 σχισμών"};
// γρίλια επιστροφής με φίλτρο G4 1″: πρόσοψη ≤ 1,5 m/s · καθαρό φίλτρο 25/30/55/75 Pa σε 1,25/1,5/2,0/2,5 m/s (Airclean G4 pleated panel)
function dFilt(v){ return dInterp([0,1.25,1.5,2.0,2.5,3.0],[0,25,30,55,75,87], v); }
// στάθμη στον χώρο ≈ LwA − 8 dB (TROX)
function dRoomTxt(lw){ var r = lw - 8; return (r < 20 ? '<20' : '≈ '+Math.round(r))+' dB(A) στον χώρο'; }
function dRetG(Q){ for(var n=1;n<=3;n++){ var rg = null; DUCT_RG.forEach(function(g){ var vf = Q/n/3600/(g[0]*g[1]/1e6); if(vf <= 1.5 && (!rg || g[0]*g[1] < rg.L*rg.H)) rg = {L:g[0], H:g[1], n:n, v:vf, gdp:1.1*vf*vf, df:dFilt(vf)}; }); if(rg){ rg.dp = rg.gdp + rg.df; return rg; } } return null; }
var DUCT_RG = [[300,150],[400,150],[400,200],[500,200],[600,200],[500,250],[600,250],[600,300],[800,300],[600,400],[800,400],[1000,400],[800,500],[1000,500],[1200,500],[1200,600]];
var DSt = (function(){ try{ return JSON.parse(localStorage.getItem("vl_duct")||"null") || null; }catch(e){ return null; } })() ||
  {b:"", m:"", q:"", e:"", emax:"", h:"2.7", gc:"10", vd:"30", gh:"", t:"flex", n:"3", ret:"0", rows:[]};
if(DSt.src === undefined){ DSt.src = ""; DSt.ch = ""; DSt.gt = ""; DSt.md = ""; DSt.ed = 0; } if(DSt.md === undefined) DSt.md = ""; if(/^s\d$/.test(DSt.gt||"")){ DSt.gt = "slot"; DSt.gcat = "slot"; } if(!DSt.sr) DSt.sr = "0"; if(!DSt.tr) DSt.tr = {rt:"shop", L:"", hf:"3", n:"", W:"", sd:"1"}; if(!DSt.sp) DSt.sp = {rt:"liv", m2:"", L:"", W:"", u:"1", n:"", len:"", bn:"2"};
DSt.h = "2.7"; DSt.gc = "10"; DSt.gh = ""; if(DSt.tr) DSt.tr.W = ""; // δεν τα ζητάμε πια – σταθερές τιμές
if(!DSt.ck) DSt.ck = {q:"", p:"", L:"", H:"", n:"1", ty:"sup", rt:"bed", d:"", len:"", dep:""};
function dSave(){ try{ localStorage.setItem("vl_duct", JSON.stringify(DSt)); }catch(e){} }
var DUCT_TY = {duct_low:"Λεπτό / χαμηλή στατική", duct_mid:"Μέση στατική", duct_high:"Υψηλή στατική", duct:"Καναλάτο"};
function dUnits(b){
  var o = [], add = function(P, tag){ if(!P) return; Object.keys(P).forEach(function(k){ if(!/^duct/.test(k) || !Array.isArray(P[k])) return;
    P[k].forEach(function(r){ o.push({ty:(DUCT_TY[k]||k)+(tag||""), m:r[1], W:r[2], H:r[3], D:r[4], q:r[6], emax:r[7], note:r[8]||"", src:P.src}); }); }); };
  if(typeof DUCTU!=="undefined") add(DUCTU[b], "");
  if(typeof PUNIT!=="undefined") add(PUNIT[b], " (VRF)");
  return o;
}
function dBrands(){ var s = {}; [typeof DUCTU!=="undefined"?DUCTU:{}, typeof PUNIT!=="undefined"?PUNIT:{}].forEach(function(X){ Object.keys(X).forEach(function(b){ if(dUnits(b).length) s[b]=1; }); }); return Object.keys(s).sort(); }
function dEsp(u){ // ονομαστική / εύρος στατικής από τη σημείωση του επίσημου πίνακα
  var n = String(u.note||""), m = n.match(/(?:ονομαστική|εργοστασιακή|nominal|factory)[^0-9]{0,12}(\d+)\s*Pa/i), r = n.match(/(\d+)\s*[–\-]\s*(\d+)\s*Pa/);
  var op = n.match(/επιλογές\s*([0-9\/ ]+)\s*Pa/);
  return {nom: m ? +m[1] : null, min: r ? +r[1] : null, max: u.emax || (r ? +r[2] : null), opts: op ? op[1].split("/").map(function(x){ return +x; }).filter(function(x){ return x > 0; }) : null};
}
// τριβή Pa/m – Darcy–Weisbach με Altshul–Tsal (ASHRAE Fundamentals κεφ. 21)
function dFric(q, Dmm, eps){ var D = Dmm/1000, A = Math.PI*D*D/4, v = q/3600/A, Re = 66.4*D*1000*v, f1 = 0.11*Math.pow(eps/1000/D + 68/Re, 0.25), f = f1 >= 0.018 ? f1 : 0.85*f1 + 0.0028;
  return {v:v, R:f/D*1.204*v*v/2, pd:1.204*v*v/2}; }
// ισοδύναμο ορθογώνιο κανάλι (Huebscher, ASHRAE Fundamentals κεφ. 21): De = 1,30·(a·b)^0,625 / (a+b)^0,25
function dRect(Dmm, hmax){ var best = null; [100,125,150,175,200,250,300,350,400].forEach(function(b){ if(hmax && b > hmax) return;
  for(var a = Math.max(Math.ceil(b/50)*50, 100); a <= 1500; a += 50){ var De = 1.30*Math.pow(a*b, 0.625)/Math.pow(a+b, 0.25); if(De >= Dmm){ if(!best || a*b < best.a*best.b || (a*b === best.a*best.b && b > best.b)) best = {a:a, b:b}; break; } } });
  if(best && best.a/best.b > 4){ var alt = null; } return best; }
function dGrille(q, gh, vmaxLw){
  var best = null; DUCT_G.forEach(function(g){ if(gh && g[1] > gh) return; var Ak = 0.5*g[0]*g[1]/1e6, vk = q/3600/Ak, lw = 6.5 + 57.5*Math.log10(vk) + 10*Math.log10(Ak);
    var c = {L:g[0], H:g[1], Ak:Ak, vk:vk, lw:lw, dp:0.40*vk*vk, x:6.0*vk*Math.sqrt(Ak)}; c.ok = lw <= vmaxLw && vk >= 1.5; if(!c.ok) return; if(!best || c.L*c.H < best.L*best.H) best = c; });
  return best;
}
// Π2Π (διπλής σειράς πτερυγίων) και Π1Π (μονής σειράς): προσαρμογή στα σημεία επιλογής KOOLAIR 20-DH/21-DH και 20-SH/21-SH
var GK = {dd:{a:0.50, dp:0.40, x:6.0, l0:6.5, l1:57.5}, p1:{a:0.62, dp:0.52, x:5.8, l0:11.8, l1:53}, fx:{a:0.50, dp:0.67, x:6.8, l0:6.0, l1:58.7}}; // fx: γραμμικό με σταθερά πτερύγια 0° (KOOLAIR 31-1-LT, 31-1-BANKSIDE)
function dGT(t){ return GK[t] ? t : "dd"; }
function dCurGT(){ return GK[DSt.gt] ? DSt.gt : "dd"; }
function dGEval(t, Lmm, Hmm, q){ var K = GK[dGT(t)], Ak = K.a*Lmm*Hmm/1e6, vk = q/3600/Ak; return {L:Lmm, H:Hmm, Ak:Ak, vk:vk, lw:K.l0 + K.l1*Math.log10(vk) + 10*Math.log10(Ak), dp:K.dp*vk*vk, x:K.x*vk*Math.sqrt(Ak), t:dGT(t)}; }
function dGrilleFit(q, gh, lwMax, depth, t){
  // στόχος ρίψης: 0,7–1,0 × απόσταση μέχρι τον απέναντι τοίχο (να φτάνει ο αέρας χωρίς να «χτυπά» και να πέφτει πάνω στον άνθρωπο)
  var L = []; DUCT_G.forEach(function(g){ if(gh && g[1] > gh) return; if(g[0]/g[1] < 3) return; var c = dGEval(t || dCurGT(), g[0], g[1], q); if(c.vk < 1.5) return; L.push(c); });
  var ok = L.filter(function(c){ return c.lw <= lwMax; }); if(!ok.length) return null;
  if(depth > 0){ var t = ok.filter(function(c){ return c.x >= 0.7*depth && c.x <= 1.0*depth; }); if(t.length) return t.sort(function(a,b){ return a.L*a.H - b.L*b.H; })[0];
    return ok.sort(function(a,b){ return Math.abs(a.x-0.85*depth) - Math.abs(b.x-0.85*depth); })[0]; }
  return ok.sort(function(a,b){ return a.L*a.H - b.L*b.H; })[0];
}
function dRows(){ var n = Math.max(1, Math.min(12, parseInt(DSt.n)||1)); while(DSt.rows.length < n) DSt.rows.push({rt:DSt.rows.length?"bed":"liv", m2:"", dep:"", len:"", bn:"2"}); DSt.rows.length = n; return DSt.rows; }
function ductForm(){
  var B = dBrands(), U = DSt.b && DSt.b!=="_" ? dUnits(DSt.b) : [], rows = dRows();
  var o = function(v, t, s){ return '<option value="'+esc(v)+'"'+(s?' selected':'')+'>'+esc(t)+'</option>'; };
  var chip = function(k, v, t, sel){ return '<button type="button" class="dchip'+(sel?' on':'')+'" data-dch="'+k+':'+v+'">'+t+'</button>'; };
  var step = function(n, title, done, sum, body){ return '<div class="dstep'+(done?' done':'')+'"><div class="dsth"><span class="dstn">'+(done?'✓':n)+'</span><b>'+title+'</b>'+(done?'<span class="dsts">'+sum+'</span><button type="button" class="dedit" data-dch="edit:'+n+'">αλλαγή</button>':'')+'</div>'+(done?'':'<div class="dstb">'+body+'</div>')+'</div>'; };
  var h = '<div class="pcalcw" id="dcw"><div class="lbl">🌀 Μελέτη καναλιών καναλάτου</div>';
  // 1) αέρας & στατική
  var q1 = DSt.src==="q" && dNum(DSt.q) > 0, m1 = DSt.src==="m" && DSt.b && DSt.b!=="_" && DSt.m!=="" && U[+DSt.m];
  var s1done = (q1 || m1) && DSt.ed !== 1;
  var b1 = '';
  if(!DSt.src) b1 = '<div class="small">Ξέρεις πόσο αέρα (m³/h) και πόσα Pa δίνει το μηχάνημα;</div><div class="dchips">'+chip("src","q","Ναι, τα γράφω")+chip("src","m","Όχι – διαλέγω μάρκα & μοντέλο")+'</div>';
  else if(DSt.src==="q") b1 = '<div class="row4"><label>Αέρας (m³/h, υψηλή)<input id="d_q" class="dv" inputmode="decimal" value="'+esc(DSt.q)+'" placeholder="π.χ. 900"></label><label>Στατική (Pa)<input id="d_e" class="dv" inputmode="decimal" value="'+esc(DSt.e)+'" placeholder="π.χ. 40"></label></div>'+
    '<div class="dchips">'+chip("ok","1","Συνέχεια ›", true)+chip("src","m","Δεν τα ξέρω – μάρκα & μοντέλο")+'</div>';
  else b1 = '<div class="row4"><label>Μάρκα<select id="d_b" class="dv"><option value="">– διάλεξε –</option>'+B.map(function(x){ return o(x,x,x===DSt.b); }).join("")+'</select></label>'+
    (DSt.b && DSt.b!=="_" ? '<label>Μοντέλο<select id="d_m" class="dv"><option value="">– διάλεξε –</option>'+U.map(function(u,i){ return o(String(i), u.m+" · "+u.q+" m³/h", String(i)===DSt.m); }).join("")+'</select></label>' : '<label>&nbsp;</label>')+'</div>'+
    '<div class="dchips">'+(DSt.b?chip("ok","1","Συνέχεια ›", true):'')+chip("src","q","Ξέρω m³/h & Pa")+'</div>';
  var sum1 = q1 ? esc(DSt.q)+' m³/h'+(DSt.e?' · '+esc(DSt.e)+' Pa':'') : m1 ? esc(DSt.b)+' '+esc(U[+DSt.m].m)+' · '+U[+DSt.m].q+' m³/h' : '';
  h += step(1, "Μηχάνημα", s1done, sum1, b1);
  if(!s1done){ h += '</div>'; return h + dCheckHtml(); }
  // 2) κανάλι
  var s2done = !!DSt.ch && DSt.ed !== 2;
  h += step(2, "Κανάλι", s2done, DSt.ch==="exp"?"Εμφανής στρογγυλός (σπιράλ)":"Κρυφό με εύκαμπτα",
    '<div class="dchips">'+chip("ch","flex","Κρυφό με εύκαμπτα", DSt.ch==="flex")+chip("ch","exp","Εμφανής στρογγυλός (σπιράλ)", DSt.ch==="exp")+'</div>');
  if(!s2done){ h += '</div>'; return h + dCheckHtml(); }
  // 3) στόμιο
  var sl = DSt.gt==="slot", lin = DSt.gcat==="lin" || ["fx","p1","dd"].indexOf(DSt.gt)>=0;
  var gtOk = !!DSt.gt && (DSt.ch==="exp" ? !sl : true), slOk = !sl || DSt.srSet;
  var posOk = DSt.ch !== "flex" || DSt.scon === "f" || DSt.scon === "v";
  var s3done = gtOk && slOk && posOk && DSt.ed !== 3;
  var b3 = '<div class="dchips">'+chip("gcat","lin","Γραμμικό", lin)+(DSt.ch==="flex"?chip("gcat","slot","Σλοτ", sl):'')+'</div>';
  if(lin) b3 += '<div class="small" style="margin-top:6px">Τι πτερύγια;</div><div class="dchips">'+chip("gt","fx","Σταθερά", DSt.gt==="fx")+chip("gt","p1","Π1Π", DSt.gt==="p1")+chip("gt","dd","Π2Π", DSt.gt==="dd")+'</div>';
  if(DSt.ch === "flex" && DSt.gt) b3 += '<div class="small" style="margin-top:6px">Πού μπαίνει το στόμιο;</div><div class="dchips">'+chip("scon","f","Μετωπικά – στον τοίχο/φάλτσο, κάτω από το ταβάνι", DSt.scon==="f")+chip("scon","v","Στο ταβάνι – πρόσωπο με το ταβάνι", DSt.scon==="v")+'</div>';
  if(sl) b3 += '<div class="small" style="margin-top:6px">Η επιστροφή;</div><div class="dchips">'+chip("sr","0","Ξεχωριστή γρίλια", DSt.srSet && DSt.sr==="0")+chip("sr","1","Στο ίδιο σλοτ (μισό-μισό)", DSt.srSet && DSt.sr==="1")+'</div>';
  h += step(3, "Στόμιο", s3done, ({fx:"Γραμμικό – σταθερά πτερύγια", p1:"Γραμμικό Π1Π", dd:"Γραμμικό Π2Π", slot:"Σλοτ"+(DSt.sr==="1"?" · μισό επιστροφή":"")})[DSt.gt] ? ({fx:"Γραμμικό – σταθερά πτερύγια", p1:"Γραμμικό Π1Π", dd:"Γραμμικό Π2Π", slot:"Σλοτ"+(DSt.sr==="1"?" · μισό επιστροφή":"")})[DSt.gt]+(DSt.ch==="flex"?(DSt.scon==="v"?" · στο ταβάνι":" · μετωπικά"):"") : "", b3);
  if(!s3done){ h += '</div>'; return h + dCheckHtml(); }
  // 4) χώρος
  var b4 = '';
  if(DSt.ch === "exp"){ DSt.md = "trunk"; }
  else { if(DSt.md === "trunk") DSt.md = ""; b4 += '<div class="dchips">'+chip("md","one","Ένας χώρος", DSt.md==="one")+chip("md","multi","Πολλοί χώροι (σπίτι)", DSt.md==="multi")+chip("md","pro","Επαγγελματικός χώρος", DSt.md==="pro")+'</div>'; }
  if(DSt.md){
  if(DSt.md === "trunk"){ var TR = DSt.tr;
    b4 += '<div class="dcrow"><div class="small"><b>Ευθύγραμμος εμφανής αγωγός</b> – βγαίνει από τη μονάδα και τα στόμια μπαίνουν πάνω του, σε ίσες αποστάσεις.</div>'+
      '<div class="row4"><label>Χρήση<select data-tr="rt" class="dv">'+["shop","rest","ofo","off","liv","bed","kit","oth"].map(function(k){ return o(k, DUCT_RT[k].n, k===TR.rt); }).join("")+'</select></label>'+
      '<label>Μήκος αγωγού (m)<input data-tr="L" class="dv" inputmode="decimal" value="'+esc(TR.L)+'" placeholder="π.χ. 12"></label></div>'+
      '<div class="row4"><label>Ύψος στομίων από πάτωμα (m)<input data-tr="hf" class="dv" inputmode="decimal" value="'+esc(TR.hf)+'" placeholder="π.χ. 3"></label>'+
      '<label>Πόσα στόμια<input data-tr="n" class="dv" inputmode="numeric" value="'+esc(TR.n)+'" placeholder="π.χ. 4"></label></div>'+
      '<div class="row4">'+
      '<label>Στόμια<select data-tr="sd" class="dv">'+o("1","στη μία πλευρά",TR.sd!=="2")+o("2","και στις δύο πλευρές (ζεύγη)",TR.sd==="2")+'</select></label></div></div>';
  } else
  if(DSt.md !== "multi"){ var SP = DSt.sp, ks = DSt.md==="pro" ? ["shop","rest","ofo","off","oth"] : ["liv","bed","kit","off","oth"];
    b4 += '<div class="dcrow"><div class="small"><b>'+(DSt.md==="pro"?'Επαγγελματικός χώρος':'Ο χώρος')+'</b> – τα στόμια μπαίνουν στη μία μακριά πλευρά και φυσάνε προς την απέναντι.</div>'+
      '<div class="row4"><label>Χρήση<select data-sp="rt" class="dv">'+ks.map(function(k){ return o(k, DUCT_RT[k].n, k===SP.rt); }).join("")+'</select></label>'+
      '<label>Μήκος τοίχου με τα στόμια (m)<input data-sp="L" class="dv" inputmode="decimal" value="'+esc(SP.L)+'" placeholder="π.χ. '+(DSt.md==="pro"?'12':'6')+'"></label></div>'+
      '<div class="row4"><label>Πόσο μακριά να φτάσει ο αέρας (m)<input data-sp="W" class="dv" inputmode="decimal" value="'+esc(SP.W)+'" placeholder="π.χ. '+(DSt.md==="pro"?'8':'4')+'"></label>'+
      '<label>'+(DSt.gt==="slot"?'Πόσα σλοτ θέλεις στον χώρο':'Πόσα στόμια')+'<input data-sp="n" class="dv" inputmode="numeric" value="'+esc(SP.n)+'" placeholder="π.χ. 2"></label></div>'+
      '<div class="row4"><label>'+(DSt.gt==="slot"?'Απόσταση εύκαμπτου ως κάθε σλοτ (m)':'Μήκος καναλιού ως κάθε στόμιο (m)')+'<input data-sp="len" class="dv" inputmode="decimal" value="'+esc(SP.len)+'" placeholder="π.χ. 4"></label>'+
      (DSt.md==="pro"?'<label>Πόσα ίδια μηχανήματα<input data-sp="u" class="dv" inputmode="numeric" value="'+esc(SP.u)+'"></label>':'<label>&nbsp;</label>')+'</div></div>';
  } else
  { b4 += '<div class="row4"><label>Πόσα στόμια (δωμάτια)<input id="d_n" class="dv" inputmode="numeric" value="'+esc(DSt.n)+'"></label><label>&nbsp;</label></div>'; rows.forEach(function(r, i){
    b4 += '<div class="dcrow"><div class="small"><b>Στόμιο '+(i+1)+'</b></div><div class="row4"><label>Χώρος<select data-dr="'+i+'" data-dk="rt" class="dv">'+Object.keys(DUCT_RT).map(function(k){ return o(k, DUCT_RT[k].n, k===r.rt); }).join("")+'</select></label>'+
      '<label>m² χώρου<input data-dr="'+i+'" data-dk="m2" class="dv" inputmode="decimal" value="'+esc(r.m2)+'" placeholder="π.χ. 14"></label></div>'+
      '<div class="row4"><label>Μέχρι απέναντι τοίχο (m)<input data-dr="'+i+'" data-dk="dep" class="dv" inputmode="decimal" value="'+esc(r.dep)+'" placeholder="π.χ. 4"></label>'+
      '<label>'+(DSt.gt==="slot"?'Απόσταση εύκαμπτου (m)':'Μήκος καναλιού (m)')+'<input data-dr="'+i+'" data-dk="len" class="dv" inputmode="decimal" value="'+esc(r.len)+'" placeholder="π.χ. 5"></label></div>'+
      '</div>';
  }); }
    if(DSt.ch === "flex") b4 += '<details class="dmore"><summary>⚙️ Ψευδοροφή '+esc(DSt.vd)+' cm · επιστροφή '+(DSt.ret==="0"?'με γρίλια δίπλα στο μηχάνημα':'με κανάλι')+' (αλλαγή)</summary>'+
      '<div class="row4"><label>Ελεύθερο κενό ψευδοροφής (cm)<input id="d_vd" class="dv" inputmode="decimal" value="'+esc(DSt.vd)+'"></label><label>&nbsp;</label></div>'+
      (DSt.sr==="1" && sl ? '' : '<div class="row4"><label>Επιστροφή<select id="d_rt" class="dv">'+o("0","Γρίλια δίπλα στο μηχάνημα",DSt.ret==="0")+o("1","Με κανάλι επιστροφής",DSt.ret!=="0")+'</select></label>'+(DSt.ret!=="0" ? '<label>Μήκος (m)<input id="d_rl" class="dv" inputmode="decimal" value="'+esc(DSt.ret)+'"></label>' : '<label>&nbsp;</label>')+'</div>')+'</details>';
  }
  h += step(4, DSt.ch==="exp" ? "Αγωγός & στόμια" : "Χώρος", false, "", b4);
  h += '<div id="d_o"></div><div style="margin-top:8px"><button class="btn" id="d_reset" type="button">🗑️ Νέα μελέτη</button></div></div>';
  return h + dCheckHtml();
}
function dCheckHtml(){
  var C = DSt.ck, hc = '<details class="pcalcw" id="dck"'+(DSt.ckOpen?' open':'')+'><summary class="lbl" style="cursor:pointer">🔎 Έχω ήδη στόμιο – θα δουλέψει; πόσο θόρυβο κάνει;</summary>'+
   '<div class="small" style="margin:2px 0 8px">Γράψε τον αέρα, τη στατική και τη διάσταση του στομίου. Αν έχεις κανάλι, βάλε και Φ / μήκος για πλήρη έλεγχο.</div>'+
   '<div class="row4"><label>Αέρας (m³/h)<input id="k_q" class="kv" inputmode="decimal" value="'+esc(C.q)+'" placeholder="π.χ. 400"></label>'+
   '<label>Στατική μονάδας (Pa)<input id="k_p" class="kv" inputmode="decimal" value="'+esc(C.p)+'" placeholder="π.χ. 30"></label></div>'+
   '<div class="row4"><label>Στόμιο πλάτος / μήκος γραμμικού (mm)<input id="k_L" class="kv" inputmode="decimal" value="'+esc(C.L)+'" placeholder="π.χ. 400 ή 1500"></label>'+
   '<label>Στόμιο ύψος (mm)<input id="k_H" class="kv" inputmode="decimal" value="'+esc(C.H)+'" placeholder="π.χ. 150"></label></div>'+
   '<div class="row4"><label>Πόσα ίδια στόμια μοιράζονται τον αέρα<input id="k_n" class="kv" inputmode="numeric" value="'+esc(C.n)+'"></label>'+
   '<label>Τύπος<select id="k_ty" class="kv"><option value="sup"'+(C.ty==="sup"?' selected':'')+'>Π2Π προσαγωγή (διπλής σειράς)</option><option value="p1"'+(C.ty==="p1"?' selected':'')+'>Π1Π προσαγωγή (μονής σειράς)</option><option value="fx"'+(C.ty==="fx"?' selected':'')+'>Γραμμικό σταθερά πτερύγια – προσαγωγή</option><option value="ret"'+(C.ty==="ret"?' selected':'')+'>Επιστροφή (γρίλια)</option>'+SLOT_ORDER.map(function(c){ var k = c[0]+"_"+c[1]; return '<option value="s'+k+'"'+(C.ty==="s"+k?' selected':'')+'>Σλοτ '+c[0]+' σχισμ. '+dInch(c[1])+' – προσαγωγή</option><option value="r'+k+'"'+(C.ty==="r"+k?' selected':'')+'>Σλοτ '+c[0]+' σχισμ. '+dInch(c[1])+' – επιστροφή</option>'; }).join("")+'</select></label></div>'+
   '<div class="row4"><label>Χώρος<select id="k_rt" class="kv">'+Object.keys(DUCT_RT).map(function(k){ return '<option value="'+k+'"'+(k===C.rt?' selected':'')+'>'+esc(DUCT_RT[k].n)+'</option>'; }).join("")+'</select></label>'+
   '<label>Μέχρι απέναντι τοίχο (m)<input id="k_dep" class="kv" inputmode="decimal" value="'+esc(C.dep)+'" placeholder="προαιρετικό"></label></div>'+
   '<div class="row4"><label>Κανάλι Φ (mm)<input id="k_d" class="kv" inputmode="decimal" value="'+esc(C.d)+'" placeholder="προαιρετικό"></label>'+
   '<label>Μήκος καναλιού (m)<input id="k_len" class="kv" inputmode="decimal" value="'+esc(C.len)+'" placeholder="προαιρετικό"></label></div>'+
   '<div id="k_o"></div></details>';
  return hc;
}
function ductCheck(){
  var O = document.getElementById("k_o"); if(!O) return; var C = DSt.ck, Q = dNum(C.q), P = dNum(C.p), L = dNum(C.L), H = dNum(C.H), n = Math.max(1, parseInt(C.n)||1);
  var f1 = function(x){ return (Math.round(x*10)/10).toLocaleString("el-GR"); }, f0 = function(x){ return String(Math.round(x)); };
  var isS = /^[sr]\d_/.test(C.ty||"");
  if(!(Q > 0) || !(L > 0) || (!isS && !(H > 0))){ O.innerHTML = '<div class="small">Γράψε αέρα και διαστάσεις στομίου'+(isS?' (μήκος γραμμικού σε mm)':'')+'.</div>'; return; }
  var q = Q/n, rt = DUCT_RT[C.rt] || DUCT_RT.oth, out = [], bad = 0, warn = 0, dp = 0;
  if(isS){ var nw = C.ty.slice(1).split("_"), ns = +nw[0], sw = +nw[1], rr = C.ty[0]==="r", Lm = L/1000, e = dSlotEval(q, ns, sw, Lm, rr), nct = SLOT_NCT[C.rt] || 35;
    if(!e){ bad++; out.push('❌ Πάρα πολύς αέρας για σλοτ '+ns+' σχισμ. '+dInch(sw)+' '+f1(Lm)+' m ('+f0(q/Lm)+' m³/h ανά m). Μάκρυνέ το ή πάρε φαρδύτερη σχισμή.'); }
    else { dp += e.dp; out.push('Αέρας <b>'+f0(e.vm)+' m³/h ανά m</b> · πτώση πίεσης ~'+f0(e.dp)+' Pa'+(rr?'':' · ρίψη ~<b>'+f1(e.x)+' m</b>'));
      out.push('Θόρυβος στον χώρο <b>≈ '+f0(e.nc+7)+' dB(A)</b> (NC '+f0(e.nc)+'). Στόχος για '+esc(rt.n.toLowerCase())+': NC ≤ '+nct+'.');
      if(e.nc > nct + 5){ bad++; out.push('❌ Θα κάνει φασαρία. '); } else if(e.nc > nct){ warn++; out.push('⚠ Στο όριο – θα ακούγεται λίγο.'); } else out.push('✅ Ήσυχο.');
      if(e.nc > nct){ var sug = dSlotFitNW(q, ns, sw, nct, 0, rr), sug2 = dSlotAuto(q, nct, 0, Lm, rr);
        out.push('Πρόταση: '+(sug ? 'ίδιο σλοτ <b>'+String(sug.Lm).replace('.',',')+' m</b>' : '')+(sug && sug2 && sug2.Lm <= Lm ? ' ή στο ίδιο μήκος <b>'+dSlotLab(sug2)+'</b>' : '')+'.'); }
      var dpt = dNum(C.dep); if(!rr && dpt > 0){ if(e.x < 0.3*dpt){ warn++; out.push('⚠ Ο αέρας φτάνει ~'+f1(e.x)+' m – λιγότερο από τα '+f1(dpt)+' m.'); } else if(e.x > 1.5*dpt){ warn++; out.push('⚠ Ρίψη μεγαλύτερη από τον χώρο: γύρνα τα πτερύγια λοξά 30–45°.'); } else out.push('✅ Η ρίψη ταιριάζει.'); } }
  } else if(C.ty === "ret"){
    var vf = q/3600/(L*H/1e6), dr = 1.1*vf*vf; dp += dr;
    out.push('Ταχύτητα πρόσοψης <b>'+f1(vf)+' m/s</b> · πτώση πίεσης ~'+f0(dr)+' Pa');
    if(vf > 2.5){ bad++; out.push('❌ Πολύ μικρή γρίλια: πάνω από 2,5 m/s σφυρίζει και «πνίγει» το μηχάνημα. Θέλει πρόσοψη ≥ '+(Math.ceil(q/3600/2.0*1e6/H/100)*100)+'×'+f0(H)+' mm ή δεύτερη γρίλια.'); }
    else if(vf > 2.0){ warn++; out.push('⚠ Λίγο μικρή: πάνω από 2,0 m/s ακούγεται. Ιδανικά ≤ 2,0 m/s.'); }
    else out.push('✅ Μέγεθος σωστό για ήσυχη επιστροφή (≤ 2,0 m/s).');
  } else {
    var ge = dGEval(C.ty==="p1" ? "p1" : C.ty==="fx" ? "fx" : "dd", L, H, q), Ak = ge.Ak, vk = ge.vk, lw = ge.lw, x = ge.x, dg = ge.dp; dp += dg;
    out.push('Ταχύτητα στο στόμιο (ενεργή) <b>'+f1(vk)+' m/s</b> · ρίψη ~<b>'+f1(x)+' m</b> · πτώση πίεσης ~'+f0(dg)+' Pa');
    out.push('Θόρυβος στον χώρο <b>'+dRoomTxt(lw).replace(' στον χώρο','')+'</b> (στάθμη ισχύος στομίου '+(lw < 20 ? '<20' : '~'+f0(lw))+' dB(A) όπως στους καταλόγους· όριο για '+esc(rt.n.toLowerCase())+' ~'+rt.lw+').');
    if(lw > rt.lw + 5){ bad++; out.push('❌ Θα κάνει φασαρία: '+f0(lw - rt.lw)+' dB πάνω από το όριο. Μεγαλύτερο στόμιο ή δεύτερο στόμιο.'); }
    else if(lw > rt.lw){ warn++; out.push('⚠ Στο όριο: θα ακούγεται λίγο σε ήσυχο χώρο ('+f0(lw - rt.lw)+' dB πάνω).'); }
    else out.push('✅ Ήσυχο για '+esc(rt.n.toLowerCase())+'.');
    var g = dGrilleFit(q, 0, rt.lw, dNum(C.dep)||0, C.ty==="p1" ? "p1" : C.ty==="fx" ? "fx" : "dd"); if((lw > rt.lw) && g) out.push('Πρόταση: <b>'+g.L+'×'+g.H+' mm</b> → '+dRoomTxt(g.lw)+', ρίψη ~'+f1(g.x)+' m.');
    var dep = dNum(C.dep); if(dep > 0){ if(x < 0.7*dep){ warn++; out.push('⚠ Ο αέρας φτάνει ~'+f1(x)+' m αλλά ο χώρος είναι '+f1(dep)+' m: το βάθος του χώρου δεν θα δροσίζει καλά.'); }
      else if(x > 1.15*dep){ warn++; out.push('⚠ Ρίψη ~'+f1(x)+' m μεγαλύτερη από τον χώρο ('+f1(dep)+' m): ο αέρας χτυπά στον απέναντι τοίχο και πέφτει πάνω στους ανθρώπους – άνοιξε τις κατακόρυφες περσίδες.'); }
      else out.push('✅ Η ρίψη ταιριάζει στον χώρο.'); }
    if(vk < 1.5){ warn++; out.push('⚠ Πολύ χαμηλή ταχύτητα: ο κρύος αέρας «πέφτει» αμέσως μπροστά από το στόμιο.'); }
  }
  var D = dNum(C.d), len = dNum(C.len) || 0;
  if(D > 0){ var F = dFric(q, D, 3.0), dd = F.R*len*1.15 + 1.5*F.pd; dp += dd;
    out.push('Κανάλι Φ'+f0(D)+': ταχύτητα <b>'+f1(F.v)+' m/s</b>, τριβή '+f1(F.R)+' Pa/m'+(len?' · απώλεια ~'+f0(dd)+' Pa στα '+f1(len)+' m':'')+' (εύκαμπτο).');
    var sug = null; for(var i=0;i<DUCT_D.flex.length;i++){ var F2 = dFric(q, DUCT_D.flex[i], 3.0); if(F2.v <= rt.v && F2.R <= 1.0){ sug = DUCT_D.flex[i]; break; } }
    if(F.v > rt.v + 1){ bad++; out.push('❌ Το κανάλι είναι μικρό: θα σφυρίζει. Βάλε Φ'+(sug||"μεγαλύτερο")+'.'); } else if(F.v > rt.v){ warn++; out.push('⚠ Το κανάλι είναι λίγο μικρό για '+esc(rt.n.toLowerCase())+' (όριο '+f1(rt.v)+' m/s)'+(sug?' – ιδανικά Φ'+sug:'')+'.'); } }
  if(P > 0 && !(isS && !e)){ out.push('Χρειάζονται ~<b>'+f0(dp)+' Pa</b> '+(D>0?'(στόμιο + κανάλι)':'(μόνο το στόμιο)')+' · έχεις '+f0(P)+' Pa.');
    if(dp > P){ bad++; out.push('❌ Δεν φτάνει η στατική: ο αέρας θα βγαίνει λιγότερος από '+f0(Q)+' m³/h. Ανέβασε τη στατική της μονάδας ή μεγάλωσε στόμιο/κανάλι.'); }
    else if(P - dp > 40){ warn++; out.push('⚠ Περισσεύει πολλή στατική ('+f0(P-dp)+' Pa): θα βγαίνει περισσότερος αέρας και θόρυβος από όσο υπολογίζεις. Χαμήλωσε τη ρύθμιση στατικής αν γίνεται.'); }
    else out.push('✅ Η στατική φτάνει.'); }
  var head = bad ? '<div class="plnote" style="background:#ffd9d9;color:#5a0000">❌ Όχι όπως είναι – δες παρακάτω.</div>' : warn ? '<div class="plnote">⚠ Δουλεύει, με επιφυλάξεις.</div>' : '<div class="plnote" style="background:#d9f7e6;color:#053d22">✅ Θα δουλέψει σωστά και ήσυχα.</div>';
  O.innerHTML = head + '<div class="small" style="line-height:1.6">'+out.join("<br>")+(n>1?'<br>Υπολογισμός ανά στόμιο: '+f0(q)+' m³/h.':'')+'</div>'+
    '<div class="small" style="margin-top:6px">Εκτίμηση για στόμιο διπλής εκτροπής / γρίλια επιστροφής / γραμμικό σχισμής με βάση δημοσιευμένα στοιχεία κατασκευαστών (KOOLAIR, Price, Αερογραμμή, AIRTECHNIC, TROX)· ο πραγματικός θόρυβος στον χώρο είναι συνήθως λίγο χαμηλότερος από τη στάθμη ισχύος.</div>';
}
document.addEventListener("input", function(e){ var t = e.target; if(!t || !t.classList || !t.classList.contains("kv")) return; var m = {k_q:"q", k_p:"p", k_L:"L", k_H:"H", k_n:"n", k_ty:"ty", k_rt:"rt", k_d:"d", k_len:"len", k_dep:"dep"}; if(m[t.id]){ DSt.ck[m[t.id]] = t.value; dSave(); ductCheck(); } });
document.addEventListener("change", function(e){ var t = e.target; if(!t || !t.classList || !t.classList.contains("kv")) return; var m = {k_ty:"ty", k_rt:"rt"}; if(m[t.id]){ DSt.ck[m[t.id]] = t.value; dSave(); ductCheck(); } });
function dSvg(res, rg, U){
  var n = res.length, rowH = 46, H = Math.max(150, n*rowH + 70), W = 360, ux = 12, uy = H/2 - 34, px = 92, gx = 262;
  var o = '<svg viewBox="0 0 '+W+' '+H+'" width="100%" style="max-width:520px;display:block;margin:6px auto" role="img" aria-label="Σχέδιο καναλιών">';
  o += '<rect x="'+ux+'" y="'+uy+'" width="62" height="56" rx="8" fill="#1fb6ff22" stroke="#1fb6ff" stroke-width="2"/><text x="'+(ux+31)+'" y="'+(uy+24)+'" font-size="11" text-anchor="middle" fill="currentColor" font-weight="700">ΜΟΝΑΔΑ</text><text x="'+(ux+31)+'" y="'+(uy+40)+'" font-size="9" text-anchor="middle" fill="currentColor">'+esc(U ? U.m.split(" ")[0] : "")+'</text>';
  o += '<rect x="'+(ux+62)+'" y="'+(uy+6)+'" width="18" height="44" fill="#3ee6c433" stroke="#3ee6c4" stroke-width="2"/>';
  res.forEach(function(x, i){ var y = 35 + i*rowH + rowH/2, yy = Math.max(10, y);
    o += '<path d="M '+(px)+' '+(uy+28)+' C '+(px+60)+' '+(uy+28)+' '+(gx-80)+' '+yy+' '+(gx-6)+' '+yy+'" fill="none" stroke="#1fb6ff" stroke-width="'+(x.d.D>250?5:x.d.D>180?4:3)+'" stroke-linecap="round"/>';
    o += '<text x="'+(gx-70)+'" y="'+(yy-6)+'" font-size="10" fill="currentColor" font-weight="700">'+(x.d.n>1?x.d.n+'×':'')+'Φ'+x.d.D+'</text>';
    o += '<rect x="'+gx+'" y="'+(yy-9)+'" width="20" height="18" fill="#fff4c2" stroke="#e0a800"/><text x="'+(gx+26)+'" y="'+(yy-1)+'" font-size="10" fill="currentColor" font-weight="700">'+(x.i+1)+'. '+(x.g ? (x.g.slot ? x.g.n+'×'+dInch(x.g.w)+' '+String(x.sr?x.g.Lm*2:x.g.Lm).replace(".",",")+'m' : x.g.L+'×'+x.g.H) : x.two ? '2×'+x.two.L+'×'+x.two.H : '–')+'</text><text x="'+(gx+26)+'" y="'+(yy+11)+'" font-size="9" fill="currentColor">'+Math.round(x.q)+' m³/h</text>'; });
  if(rg) o += '<rect x="'+(ux+6)+'" y="'+(uy+70)+'" width="50" height="14" fill="#e8e8e8" stroke="#888"/><text x="'+(ux+31)+'" y="'+(uy+96)+'" font-size="9" text-anchor="middle" fill="currentColor">↩ '+rg.L+'×'+rg.H+'</text>';
  return o + '</svg>';
}
function ductTrunk(O, U, Q, E){
  var TR = DSt.tr, f1 = function(x){ return (Math.round(x*10)/10).toLocaleString("el-GR"); }, f0 = function(x){ return String(Math.round(x)); };
  var L = dNum(TR.L), N = parseInt(TR.n), hf = dNum(TR.hf), dep = 0, rt = DUCT_RT[TR.rt] || DUCT_RT.oth, two = TR.sd === "2";
  if(!(L > 0) || !(N > 0)){ O.innerHTML = '<div class="small">Γράψε μήκος αγωγού και πόσα στόμια.</div>'; return; }
  if(N > 40 || L > 100){ O.innerHTML = '<div class="plnote">⚠ Έλεγξε μήκος / αριθμό στομίων.</div>'; return; }
  var DL = DUCT_D.spiro, eps = 0.09, VM = 4.5, pos = Math.ceil(N/(two?2:1)), sp = L/pos, W = [], h = "";
  // τμήματα: πριν από κάθε θέση στομίων ο αέρας μειώνεται κατά q·(στόμια στη θέση)
  var qo = Q/N, seg = [];
  for(var k=0;k<pos;k++){ var nb = two ? Math.min(2, N - 2*k) : 1, qk = Q - qo*(two ? Math.min(N, 2*k) : k), Dk = null, Fk = null;
    for(var j=0;j<DL.length;j++){ var F = dFric(qk, DL[j], eps); if(F.v <= VM && F.R <= 1.0){ Dk = DL[j]; Fk = F; break; } }
    if(!Dk){ Dk = DL[DL.length-1]; Fk = dFric(qk, Dk, eps); W.push("Ο αέρας είναι πολύς για έναν αγωγό Φ"+Dk+" – χώρισε σε δύο κλάδους."); }
    seg.push({k:k, q:qk, D:Dk, F:Fk, nb:nb, from:(k===0?0:(k-0.5)*sp), to:(k+0.5)*sp}); }
  // λιγότερες συστολές: κρατάμε την ίδια διάμετρο όσο η ταχύτητα μένει ≥ 2,5 m/s· μικραίνουμε μόνο όταν πέφτει κάτω από αυτό
  for(var k2=1;k2<seg.length;k2++){ var prev = seg[k2-1].D, Fp = dFric(seg[k2].q, prev, eps);
    if(seg[k2].D >= prev || Fp.v >= 2.5){ seg[k2].D = prev; seg[k2].F = Fp; } }
  // στόμιο σε κάθε θέση: ύψος στομίου ≤ Φ−100 (καμπυλωτό στόμιο για κυκλικό αγωγό)
  var gr = seg.map(function(sg){ var gh = Math.max(100, Math.floor((sg.D-100)/50)*50); return {gh:gh, g:dGrilleFit(qo, gh, rt.lw, dep ? dep/0.8 : 0, dCurGT())}; });
  // συστολές
  var red = []; for(var k3=1;k3<seg.length;k3++) if(seg[k3].D < seg[k3-1].D) red.push({after:k3, at:(k3-0.5)*sp, from:seg[k3-1].D, to:seg[k3].D});
  // πίεση: τριβή + μετάβαση από μονάδα + συστολές + τελευταίο στόμιο
  var fr = 0; seg.forEach(function(sg){ fr += sg.F.R*(sg.to - sg.from); });
  var last = gr[gr.length-1].g, dp = fr + 1.0*seg[0].F.pd + red.length*0.05*seg[0].F.pd + (last ? last.dp : 25) + seg[seg.length-1].F.pd;
  var rg = dRetG(Q);
  var rdp = rg ? rg.dp : 10, tot = dp + rdp;
  if(U) h += '<div class="small" style="margin-top:8px">Μονάδα: <b>'+esc(U.m)+'</b> · αέρας υψηλής <b>'+f0(Q)+' m³/h</b>'+(E.nom!=null?' · ονομαστική στατική <b>'+E.nom+' Pa</b>':'')+(E.max?' · μέγιστη <b>'+E.max+' Pa</b>':'')+'</div>';
  h += '<div class="plnote" style="background:#e6f0ff;color:#0b2a55"><b>'+N+' στόμια</b> των '+f0(qo)+' m³/h'+(two?' σε '+pos+' ζεύγη (ένα σε κάθε πλευρά)':'')+', ένα κάθε <b>'+f1(sp)+' m</b> – το πρώτο στα '+f1(sp/2)+' m από την αρχή του αγωγού, το τελευταίο '+f1(sp/2)+' m πριν από την τάπα.</div>';
  h += '<table class="dtab"><tr><th>Θέση</th><th>Αγωγός</th><th>Στόμιο</th></tr>';
  seg.forEach(function(sg, i){ var g = gr[i].g;
    h += '<tr><td><b>'+(i+1)+'</b> στα '+f1((i+0.5)*sp)+' m</td><td><b>Φ'+sg.D+'</b><br><span class="small">'+f0(sg.q)+' m³/h · '+f1(sg.F.v)+' m/s</span></td><td>'+(g ? (sg.nb>1?'2 × ':'')+'<b>'+g.L+'×'+g.H+'</b> mm<br><span class="small">ρίψη ~'+f1(g.x*0.8)+' m · '+dRoomTxt(g.lw)+'</span>' : '<span class="plwarn">δεν χωράει αθόρυβο στόμιο στο Φ'+sg.D+' – περισσότερα στόμια</span>')+'</td></tr>'; });
  h += '</table>';
  if(red.length) h += '<div class="psec"><div class="pst">🔻 Συστολές</div><div class="psb">'+red.map(function(r){ return 'Συστολή <b>Φ'+r.from+' → Φ'+r.to+'</b> αμέσως μετά τη θέση '+r.after+' (στα ~'+f1(r.at+0.3)+' m)'; }).join("<br>")+'<br><span class="small">Η διατομή μικραίνει όσο λιγοστεύει ο αέρας, ώστε η ταχύτητα να μένει σταθερή και να βγαίνει ίδιος αέρας από όλα τα στόμια. Κάθε συστολή με κλίση ≤ 30°.</span></div></div>';
  else h += '<div class="psec"><div class="pst">🔻 Συστολές</div><div class="psb">Δεν χρειάζεται συστολή: ίδια διάμετρος σε όλο το μήκος.</div></div>';
  var supN = Math.ceil(L/1.5) + 1;
  // επισημάνσεις ύψους
  W.push("Συμπύκνωση: στην ψύξη ο αέρας στον αγωγό είναι ~12–14 °C, ενώ το σημείο δρόσου σε χώρο 26 °C με υγρασία 55–65% είναι ~16–19 °C – ο γυμνός γαλβανιζέ αγωγός θα «ιδρώνει» και θα στάζει. Πάρε αγωγό διπλού τοιχώματος με μόνωση ή μόνωσε εξωτερικά (ελαστομερές ≥ 13 mm, κλειστές ραφές).");
  if(hf > 0 && hf < 2.4) W.push("Στόμια στα "+f1(hf)+" m: ο κρύος αέρας θα πέφτει πάνω στα κεφάλια. Ανέβασε τον αγωγό ή γύρνα τις περσίδες προς τα πάνω.");
  if(hf > 3.5) W.push("Στόμια στα "+f1(hf)+" m: τον χειμώνα ο ζεστός αέρας μένει ψηλά – γύρνα τις περσίδες 15–30° προς τα κάτω στη θέρμανση.");
  if(dep > 0) gr.forEach(function(x, i){ if(x.g && x.g.x*0.8 < 0.7*dep) W.push("Θέση "+(i+1)+": ο αέρας φτάνει ~"+f1(x.g.x*0.8)+" m, λιγότερο από τα "+f1(dep)+" m που θέλεις – περισσότερα/μεγαλύτερα στόμια."); });
  h += '<div class="psec"><div class="pst">📊 Στατική πίεση</div><div class="psb">Αγωγός ~'+f0(fr)+' Pa · στόμια/εξαρτήματα ~'+f0(dp-fr)+' Pa · επιστροφή ~'+f0(rdp)+' Pa · σύνολο ~'+f0(tot)+' Pa'+dVerdict(tot, E, f0)+'</div></div>';
  if(rg) h += '<div class="psec"><div class="pst">↩️ Επιστροφή</div><div class="psb">Γρίλια επιστροφής <b>'+(rg.n>1?rg.n+' × ':'')+rg.L+'×'+rg.H+' mm</b> με φίλτρο, κοντά στη μονάδα ('+f1(rg.v)+' m/s · καθαρό φίλτρο ~'+f0(rg.df)+' Pa, μέσα στη στατική).</div></div>';
  // υλικά
  var bom = [], byD = {}; seg.forEach(function(sg){ byD[sg.D] = (byD[sg.D]||0) + (sg.to - sg.from); });
  Object.keys(byD).sort(function(a,b){ return b-a; }).forEach(function(d){ bom.push("Αγωγός σπιράλ γαλβανιζέ Φ"+d+": "+Math.ceil(byD[d]*1.05)+" m (+5%)"); });
  red.forEach(function(r){ bom.push("Συστολή Φ"+r.from+"→Φ"+r.to+": 1 τεμ."); });
  bom.push("Μετάβαση στόμιο μονάδας → Φ"+seg[0].D+(U && U.W ? " (από "+U.W+"×"+U.H+" mm)" : "")+": 1 τεμ.");
  bom.push("Τάπα Φ"+seg[seg.length-1].D+": 1 τεμ.");
  bom.push("Μόνωση αγωγού κατά της συμπύκνωσης (ή αγωγός διπλού τοιχώματος): ίδιο μήκος με τον αγωγό");
  var gm = {}; gr.forEach(function(x, i){ if(x.g){ var k = x.g.L+"×"+x.g.H; gm[k] = (gm[k]||0) + seg[i].nb; } });
  Object.keys(gm).forEach(function(k){ bom.push("Καμπυλωτό γραμμικό στόμιο "+({fx:"σταθερά πτερύγια", p1:"Π1Π (μονής σειράς)", dd:"Π2Π (διπλής σειράς)"})[dCurGT()]+" για κυκλικό αγωγό "+k+" mm με ρυθμιστή όγκου: "+gm[k]+" τεμ."); });
  bom.push("Στηρίγματα (ντίζα + κολάρο στήριξης αγωγού) κάθε 1,5 m: "+supN+" τεμ.");
  bom.push("Μούφες/σύνδεσμοι σπιράλ: ~"+Math.max(1, Math.ceil(L/3) - 1 + red.length)+" τεμ. (τεμάχια των 3 m)");
  if(rg) bom.push("Γρίλια επιστροφής "+rg.L+"×"+rg.H+" mm με φίλτρο: "+rg.n+" τεμ.");
  h += '<div class="psec"><div class="pst">🧾 Λίστα υλικών</div><div class="psb">'+bom.map(function(b){ return "• "+esc(b); }).join("<br>")+'</div></div>';
  if(W.length) h += '<div class="plnote">'+W.map(function(w){ return "⚠ "+esc(w); }).join("<br>")+'</div>';
  // σχέδιο
  var SW = 360, x0 = 70, x1 = 340, yy = 60, sx = function(m){ return x0 + (x1-x0)*m/L; };
  var sv = '<svg viewBox="0 0 '+SW+' 120" width="100%" style="max-width:560px;display:block;margin:6px auto"><rect x="6" y="'+(yy-22)+'" width="56" height="44" rx="7" fill="#1fb6ff22" stroke="#1fb6ff" stroke-width="2"/><text x="34" y="'+(yy+4)+'" font-size="10" text-anchor="middle" fill="currentColor" font-weight="700">ΜΟΝΑΔΑ</text>';
  seg.forEach(function(sg){ var th = Math.max(6, sg.D/18); sv += '<rect x="'+sx(sg.from)+'" y="'+(yy-th/2)+'" width="'+(sx(sg.to)-sx(sg.from))+'" height="'+th+'" fill="#c9d3dc" stroke="#7b8a97"/>'; });
  seg.forEach(function(sg, i){ var cx = sx((i+0.5)*sp); sv += '<rect x="'+(cx-7)+'" y="'+(yy+12)+'" width="14" height="8" fill="#fff4c2" stroke="#e0a800"/><text x="'+cx+'" y="'+(yy+34)+'" font-size="8.5" text-anchor="middle" fill="currentColor">'+(gr[i].g?gr[i].g.L+'×'+gr[i].g.H:'–')+'</text>'; });
  var lastD = null; seg.forEach(function(sg){ if(sg.D !== lastD){ sv += '<text x="'+(sx(sg.from)+4)+'" y="'+(yy-16)+'" font-size="9.5" fill="currentColor" font-weight="700">Φ'+sg.D+'</text>'; lastD = sg.D; } });
  for(var q2=0;q2<supN;q2++){ var xs = sx(Math.min(L, q2*1.5)); sv += '<line x1="'+xs+'" y1="8" x2="'+xs+'" y2="'+(yy-10)+'" stroke="#999" stroke-dasharray="2 2"/>'; }
  sv += '<text x="'+x1+'" y="112" font-size="8.5" text-anchor="end" fill="currentColor">┆ στήριγμα κάθε 1,5 m · '+f1(L)+' m</text></svg>';
  h += sv;
  h += '<div class="small" style="margin-top:6px">Αγωγός: ταχύτητα ≤ 4,5 m/s, τριβή ≤ 1 Pa/m (σπιράλ γαλβανιζέ). Ρίψη υπολογισμένη χωρίς φαινόμενο Coanda (εμφανής αγωγός κάτω από το ταβάνι). Στόμια: εκτίμηση για στόμιο διπλής εκτροπής – επιβεβαίωσε στον κατάλογο. Πηγές: '+DUCT_SRC.map(esc).join(" · ")+'</div>';
  O.innerHTML = h; dFold(O);
}
function dVerdict(tot, E, f0){
  var vv = '';
  if(E.max && tot > E.max) vv = '<div class="plnote" style="background:#ffd9d9;color:#5a0000">❌ Χρειάζονται ~'+f0(tot)+' Pa αλλά η μονάδα δίνει έως '+E.max+' Pa. Μεγάλωσε τις διαμέτρους, κόψε μήκος/καμπύλες ή διάλεξε μονάδα υψηλότερης στατικής.</div>';
  else if(E.nom != null && tot > E.nom) vv = '<div class="plnote">⚙️ Χρειάζονται ~'+f0(tot)+' Pa: ρύθμισε τη στατική της μονάδας στα <b>'+Math.ceil(tot/10)*10+' Pa</b> (ονομαστική '+E.nom+' Pa'+(E.max?', μέγιστη '+E.max+' Pa':'')+') από το χειριστήριο / την πλακέτα, όπως λέει το εγχειρίδιο εγκατάστασης.'+(E.max?'':' Τη μέγιστη στατική αυτής της μονάδας δεν την έχω από επίσημη πηγή – έλεγξε στο εγχειρίδιο ότι φτάνει.')+'</div>';
  else if(E.nom != null) vv = '<div class="plnote" style="background:#d9f7e6;color:#053d22">✅ Χρειάζονται ~'+f0(tot)+' Pa – φτάνει η ονομαστική στατική ('+E.nom+' Pa).'+(E.nom - tot > 30 ? ' Περισσεύει αρκετή: αν η μονάδα ρυθμίζεται, χαμήλωσέ τη για λιγότερο θόρυβο.' : '')+'</div>';
  else if(E.opts && E.opts.length){ var pick = E.opts.filter(function(x){ return x >= tot; })[0];
    vv = pick != null ? '<div class="plnote">⚙️ Χρειάζονται ~'+f0(tot)+' Pa: διάλεξε τη ρύθμιση στατικής <b>'+pick+' Pa</b> (η μονάδα έχει '+E.opts.join(" / ")+' Pa). Μη βάλεις μεγαλύτερη από όση χρειάζεται: κάνει θόρυβο.</div>' :
      '<div class="plnote" style="background:#ffd9d9;color:#5a0000">❌ Χρειάζονται ~'+f0(tot)+' Pa – πάνω από τη μεγαλύτερη ρύθμιση της μονάδας ('+Math.max.apply(0,E.opts)+' Pa). Μεγάλωσε διαμέτρους / κόψε μήκος.</div>'; }
  else if(E.min != null && E.max) vv = '<div class="plnote">⚙️ Χρειάζονται ~'+f0(tot)+' Pa: η μονάδα ρυθμίζεται '+E.min+'–'+E.max+' Pa – ρύθμισέ τη στα <b>'+Math.max(E.min, Math.ceil(tot/5)*5)+' Pa</b> περίπου, όπως λέει το εγχειρίδιο εγκατάστασης.</div>';
  else vv = '<div class="plnote">Χρειάζονται ~'+f0(tot)+' Pa εξωτερική στατική'+(E.max?' (η μονάδα δίνει έως '+E.max+' Pa)':'')+'. Η ονομαστική ρύθμιση της μονάδας δεν είναι στα επίσημα στοιχεία που έχω – δες το εγχειρίδιο εγκατάστασης.</div>';
  return vv;
}
// αποτελέσματα: φαίνονται μόνο τα βασικά· τα υπόλοιπα σε υπομενού που ανοίγουν με πάτημα
function dFold(O){
  [].slice.call(O.querySelectorAll(".psec")).forEach(function(sec){ var t = sec.querySelector(".pst"), b = sec.querySelector(".psb"); if(!t || !b) return;
    var d = document.createElement("details"); d.className = "psec"; if(/Συστολές/.test(t.textContent)) d.open = true;
    var sm = document.createElement("summary"); sm.className = "pst"; sm.innerHTML = t.innerHTML; d.appendChild(sm);
    var notes = [].slice.call(b.children).filter(function(n){ return n.classList && n.classList.contains("plnote"); }); d.appendChild(b);
    sec.parentNode.replaceChild(d, sec); notes.forEach(function(n){ d.parentNode.insertBefore(n, d); }); });
  var info = [].slice.call(O.children).filter(function(n){ return n.classList && n.classList.contains("small") && /^(Πηγές|Οι διαστάσεις|Αγωγός: ταχύτητα|Αλλαγές αέρα)/.test(n.textContent.trim()); });
  if(info.length){ var d2 = document.createElement("details"); d2.className = "psec"; d2.innerHTML = '<summary class="pst">ℹ️ Πώς υπολογίστηκε – πηγές</summary>'; info[0].parentNode.insertBefore(d2, info[0]); info.forEach(function(n){ d2.appendChild(n); }); }
  var act = O.querySelector("#d_share"); if(act && act.parentNode) O.appendChild(act.parentNode);
}
function dNum(v){ var x = parseFloat(String(v==null?"":v).replace(",", ".")); return isNaN(x) ? NaN : x; }
function dReady(){ var q1 = DSt.src==="q" && dNum(DSt.q) > 0, m1 = DSt.src==="m" && DSt.b && DSt.b!=="_" && DSt.m!=="";
  if(!(q1||m1) || !DSt.ch || !DSt.gt || DSt.ed) return false; if((DSt.gt==="slot") && !DSt.srSet) return false; if(DSt.ch==="flex" && DSt.scon!=="f" && DSt.scon!=="v") return false; return DSt.ch==="exp" || ["one","multi","pro"].indexOf(DSt.md) >= 0; }
function ductCalc(){
  ductCheck();
  var O0 = document.getElementById("d_o"); if(O0 && !dReady()){ O0.innerHTML = ""; return; }
  var O = document.getElementById("d_o"); if(!O) return; var h = "", W = [], f1 = function(x){ return (Math.round(x*10)/10).toLocaleString("el-GR"); }, f0 = function(x){ return String(Math.round(x)); };
  var U = null, Q, E = {nom:null, min:null, max:null};
  if(DSt.b && DSt.b!=="_"){ var L = dUnits(DSt.b); U = L[+DSt.m]; if(!U || DSt.m===""){ O.innerHTML = '<div class="small">Διάλεξε μοντέλο.</div>'; return; } Q = U.q; E = dEsp(U); }
  else if(DSt.b==="_"){ Q = dNum(DSt.q); E = {nom:dNum(DSt.e)||null, min:null, max:dNum(DSt.emax)||null}; if(!(Q > 0)){ O.innerHTML = '<div class="small">Γράψε τον αέρα της μονάδας (m³/h, υψηλή ταχύτητα) από το φυλλάδιο.</div>'; return; } }
  else { O.innerHTML = '<div class="small">Διάλεξε μάρκα και μοντέλο.</div>'; return; }
  var bad = [], hv = dNum(DSt.h), vv0 = dNum(DSt.vd), gc0 = dNum(DSt.gc);
  if(!isNaN(hv) && (hv < 2 || hv > 10)) bad.push("Ύψος ταβανιού "+DSt.h+" m: γράψε σε μέτρα (π.χ. 2,7).");
  if(!isNaN(vv0) && (vv0 < 10 || vv0 > 200)) bad.push("Κενό "+DSt.vd+" cm: γράψε σε εκατοστά (π.χ. 30).");
  if(!isNaN(gc0) && (gc0 < 0 || gc0 > 300)) bad.push("Απόσταση στομίου από ταβάνι "+DSt.gc+" cm: γράψε σε εκατοστά.");
  if(Q > 20000) bad.push("Αέρας "+Q+" m³/h: πολύ μεγάλος – μήπως είναι σε άλλη μονάδα (l/s, m³/min);");
  if(bad.length){ O.innerHTML = '<div class="plnote">'+bad.map(function(b){ return "⚠ "+esc(b); }).join("<br>")+'</div>'; return; }
  if(DSt.md === "trunk"){ ductTrunk(O, U, Q, E); return; }
  var MU = 1, SPinfo = null, rows;
  if(DSt.md !== "multi"){ var SP = DSt.sp, rtS = DUCT_RT[SP.rt] || DUCT_RT.oth, dep0 = dNum(SP.W) || 0, ghS = dNum(DSt.gh) || 0;
    MU = DSt.md==="pro" ? Math.max(1, parseInt(SP.u)||1) : 1;
    var nU = parseInt(SP.n) > 0 ? Math.max(1, Math.ceil(parseInt(SP.n)/MU)) : 0, auto = !nU;
    if(auto){ var DLa = DUCT_D[DSt.t] || DUCT_D.flex, epa = DSt.t==="spiro" ? 0.09 : 3.0, vda = dNum(DSt.vd)*10, La = dNum(SP.L) || 0;
      // τα λιγότερα στόμια που: βγαίνουν ήσυχα, η ρίψη δεν ξεπερνά τον χώρο, το κανάλι τους χωράει μονό στο κενό, και η απόσταση μεταξύ τους δεν ξεπερνά τη ρίψη
      for(var nn=1; nn<=12; nn++){ var qa = Q/nn, gq = ((DSt.gt==="slot")) ? dSlotAuto(qa, SLOT_NCT[SP.rt]||35, dep0, La > 0 ? La/nn*0.8 : 2.0, false) : dGrilleFit(qa, ghS, rtS.lw, dep0); if(!gq || (gq.slot && gq.nc > (SLOT_NCT[SP.rt]||35)) || (dep0 && gq.x > 1.15*dep0 && !gq.slot)) continue;
        var fit = false; for(var k3=0;k3<DLa.length;k3++){ var F3 = dFric(qa, DLa[k3], epa); if(F3.v <= rtS.v && F3.R <= 1.0){ fit = !(vda > 0) || DLa[k3] + 30 <= vda; break; } }
        if(!fit) continue; if(La > 0 && La/(nn*MU) > gq.x) continue; nU = nn; break; }
      if(!nU){ for(var nn2=1; nn2<=12; nn2++){ var gq2 = dGrilleFit(Q/nn2, ghS, rtS.lw, dep0); if(gq2){ nU = nn2; break; } } } if(!nU) nU = 12; }
    rows = []; for(var j=0;j<nU;j++) rows.push({rt:SP.rt, m2:"", dep:SP.W, len:SP.len, bn:""});
    SPinfo = {n:nU, auto:auto, A:(dNum(SP.L)||0)*(dNum(SP.W)||0), L:dNum(SP.L), rt:rtS};
  } else rows = dRows();
  var eps = DSt.t==="spiro" ? 0.09 : 3.0, DL = DUCT_D[DSt.t] || DUCT_D.flex, vd = dNum(DSt.vd)*10, gh = dNum(DSt.gh) || 0, Hc = dNum(DSt.h), gc = dNum(DSt.gc);
  var A = rows.map(function(r){ return dNum(r.m2); }), haveA = A.every(function(a){ return a > 0; }), SA = haveA ? A.reduce(function(s,a){ return s+a; },0) : 0;
  var Kb = DSt.t==="spiro" ? 0.25 : 0.8; // καμπύλη 90°: σπιράλ R/D≈1,5 ~0,25 · εύκαμπτο ~0,8 (συντηρητικά)
  var res = rows.map(function(r, i){
    var qi = haveA ? Q*A[i]/SA : Q/rows.length, rt = DUCT_RT[r.rt] || DUCT_RT.oth, d = null;
    for(var k=0;k<DL.length;k++){ var F = dFric(qi, DL[k], eps); if(F.v <= rt.v && F.R <= 1.0){ d = {D:DL[k], F:F}; break; } }
    if(!d){ var Dx = DL[DL.length-1]; d = {D:Dx, F:dFric(qi, Dx, eps), big:true}; }
    d.n = 1;
    // δεν χωράει στο κενό (+30 mm μόνωση); μοιράζουμε σε 2–3 παράλληλα κανάλια που χωράνε
    if(vd > 0 && d.D + 30 > vd){ for(var nn=2; nn<=3 && d.n===1; nn++){ for(var k2=0;k2<DL.length;k2++){ if(DL[k2] + 30 > vd) break; var F2 = dFric(qi/nn, DL[k2], eps); if(F2.v <= rt.v && F2.R <= 1.0){ d = {D:DL[k2], F:F2, n:nn}; break; } } } if(d.n===1) d.nofit = true; }
    var len = dNum(r.len) || 0, bn = isNaN(parseInt(r.bn)) ? (DSt.t==="spiro" ? 0 : 2) : parseInt(r.bn), dep = dNum(r.dep) || 0;
    var g, two = null, rg2 = null;
    if((DSt.gt==="slot")){ var nct = SLOT_NCT[r.rt] || 35, capS = (SPinfo && SPinfo.L > 0) ? Math.max(0.5, Math.floor(SPinfo.L/(SPinfo.n*MU)*0.8*2)/2) : 2.0;
      if(DSt.sr === "1"){ // ίδιο μήκος προσαγωγή/επιστροφή: διαλέγουμε σχισμές ώστε το σύνολο να χωράει
        g = null; var lastHH = null; for(var oi=0; oi<SLOT_ORDER.length && !g; oi++){ var nn3 = SLOT_ORDER[oi][0], ww3 = SLOT_ORDER[oi][1], a1 = dSlotFitNW(qi, nn3, ww3, nct, dep, false), a2 = dSlotFitNW(qi, nn3, ww3, nct, 0, true); if(!a1 || !a2) continue; var Lh = Math.max(a1.Lm, a2.Lm); lastHH = [nn3, ww3, Lh]; if(2*Lh <= capS){ g = dSlotEval(qi, nn3, ww3, Lh, false); rg2 = dSlotEval(qi, nn3, ww3, Lh, true); } }
        if(!g && lastHH){ g = dSlotEval(qi, lastHH[0], lastHH[1], lastHH[2], false); rg2 = dSlotEval(qi, lastHH[0], lastHH[1], lastHH[2], true); } }
      else g = dSlotAuto(qi, nct, dep, capS, false); }
    else { g = dGrilleFit(qi, gh, rt.lw, dep * ((gc > 30) ? 1/0.8 : 1)); // στόμιο >30 cm κάτω από ταβάνι: χωρίς Coanda η ρίψη πέφτει ~20%
      if(!g){ var g2 = dGrilleFit(qi/2, gh, rt.lw, dep); if(g2) two = g2; } }
    var gd = g ? g.dp : (two ? two.dp : 25), kin = 1.5, spg = null;
    if(g && g.slot){ // σλοτ στο ταβάνι (πρόσωπο) ή μετωπικά σε τοίχο/φάλτσο κάτω από το ταβάνι
      var cv = DSt.scon === "v"; spg = Math.max(1, Math.ceil(g.Lm - 0.01)); // λαιμοί στο πλάι του πλένουμ, ≥ 1 ανά μέτρο (Αερογραμμή) – από πάνω στο ταβάνι, από πίσω στο μετωπικό
      var vmx = Math.min(rt.v, 3.5), dd2 = null;
      var pick5 = function(nn, useVd){ for(var k5=0;k5<DL.length;k5++){ var F5 = dFric(qi/nn, DL[k5], eps); if(F5.v <= vmx && F5.R <= 1.0 && (!useVd || !(vd > 0) || DL[k5] + 100 <= vd)) return {D:DL[k5], F:F5, n:nn}; } return null; };
      // χαμηλή ψευδοροφή: περισσότεροι και μικρότεροι λαιμοί (πλένουμ ύψους Φ+100 mm κατά AIRTECHNIC)
      for(var nn5 = spg; nn5 <= spg + 4 && !dd2; nn5++) dd2 = pick5(nn5, true);
      if(!dd2) dd2 = pick5(spg, false);
      if(dd2){ d = dd2; spg = dd2.n; } kin = cv ? 1.5 : 1.0; }
    var dp = d.F.R*len*(DSt.t==="flex" ? 1.15 : 1) + bn*Kb*d.F.pd + kin*d.F.pd + gd; // +15% εύκαμπτο όχι τελείως τεντωμένο · 1,5·pd είσοδος από plenum + κουτί στομίου
    return {i:i, q:qi, rt:rt, d:d, g:g, two:two, sr:rg2, spg:spg, dp:dp, fr:d.F.R*len, len:len, dep:dep, ach:(haveA && Hc>0) ? qi/(A[i]*Hc) : null};
  });
  // επιστροφή
  var rq = Q, rg = dRetG(rq);
  var rdp = rg ? rg.dp : 10, rd = null, rl = DSt.ret!=="0" ? (dNum(DSt.ret)||0) : 0;
  if(rl > 0){ for(var k=0;k<DL.length;k++){ var F = dFric(rq, DL[k], eps); if(F.v <= 3.0 && F.R <= 1.0){ rd = {D:DL[k], F:F}; break; } }
    if(!rd){ var Dm = DL[DL.length-1], n2 = 2; while(n2 < 4 && !(dFric(rq/n2, Dm, eps).v <= 3.0)) n2++; rd = {D:Dm, n:n2, F:dFric(rq/n2, Dm, eps)}; }
    rdp += rd.F.R*rl*(DSt.t==="flex"?1.15:1) + 1.5*rd.F.pd; }
  var worst = Math.max.apply(0, res.map(function(x){ return x.dp; })), tot = worst + rdp;

  if(U) h += '<div class="small" style="margin-top:8px">Μονάδα: <b>'+esc(U.m)+'</b> ('+esc(U.ty)+') · αέρας υψηλής <b>'+f0(Q)+' m³/h</b>'+(E.nom!=null?' · ονομαστική στατική <b>'+E.nom+' Pa</b>':'')+(E.opts?' · ρυθμίσεις '+E.opts.join("/")+' Pa':'')+(E.max?' · μέγιστη <b>'+E.max+' Pa</b>':'')+(U.W?' · σώμα '+U.W+'×'+U.H+'×'+U.D+' mm':'')+'</div>';
  if(SPinfo){ var NT = SPinfo.n*MU;
    h += '<div class="plnote" style="background:#e6f0ff;color:#0b2a55">'+(MU>1?'<b>'+MU+' μηχανήματα</b> × ':'')+'<b>'+SPinfo.n+' στόμια</b>'+(MU>1?' το καθένα = <b>'+NT+' στόμια</b> συνολικά':'')+(SPinfo.auto?' (τα λιγότερα που βγαίνουν ήσυχα, με σωστή ρίψη, μονό κανάλι που χωράει στο κενό και απόσταση μεταξύ τους όχι μεγαλύτερη από τη ρίψη)':'')+'.'+
      (SPinfo.L>0 ? ' Βάλ\'τα ομοιόμορφα στον τοίχο των '+f1(SPinfo.L)+' m: ένα κάθε ~'+f1(SPinfo.L/NT)+' m, το πρώτο ~'+f1(SPinfo.L/NT/2)+' m από τη γωνία.' : '')+
      
      (MU>1?' Κάθε μηχάνημα με δικό του plenum, κανάλια και επιστροφή· ο υπολογισμός παρακάτω είναι για ένα μηχάνημα.':'')+'</div>';
    haveA = true; }
  if(SPinfo && SPinfo.L > 0 && (DSt.gt==="slot")){ var totS = res.reduce(function(a,x){ return a + (x.g && x.g.slot ? x.g.Lm*(x.sr?2:1) : 0); }, 0)*MU; if(totS > SPinfo.L) W.push("Τα σλοτ βγαίνουν συνολικά "+f1(totS)+" m αλλά ο τοίχος είναι "+f1(SPinfo.L)+" m: διάλεξε περισσότερες σχισμές (κοντύτερα στόμια)"+(DSt.sr==="1"?" ή ξεχωριστή γρίλια επιστροφής":"")+"."); }
  if(!haveA) W.push("Δεν έγραψες m² σε όλους τους χώρους: μοίρασα τον αέρα ίσα. Με τα m² ο αέρας μοιράζεται ανάλογα με τον χώρο.");
  h += '<table class="dtab"><tr><th>Στόμιο</th><th>Αέρας</th><th>Κανάλι</th><th>Στόμιο προσαγωγής</th></tr>';
  res.forEach(function(x){
    var gtxt = x.g && x.g.slot ? '<b>'+(x.sr ? 'Σλοτ '+dSlotLab(x.g)+' '+String(x.g.Lm*2).replace(".",",")+' m</b><br><span class="small">'+String(x.g.Lm).replace(".",",")+' m προσαγωγή + '+String(x.sr.Lm).replace(".",",")+' m επιστροφή</span><br>' : '<b>'+dLab(x.g)+'</b><br>')+'<span class="small">'+(x.spg ? x.spg+' λαιμ'+(x.spg>1?'οί':'ός')+' '+(DSt.scon==="v"?'από πάνω (σλοτ πρόσωπο με το ταβάνι)':'από πίσω (σλοτ μετωπικά, κάτω από το ταβάνι)')+(x.sr?' για την προσαγωγή και ίδια για την επιστροφή':'')+'<br>' : '')+f0(x.g.vm)+' m³/h ανά m · ρίψη ~'+f1(x.g.x)+' m · NC '+f0(x.g.nc)+(x.sr?' / επιστρ. NC '+f0(x.sr.nc):'')+' (≈ '+f0(x.g.nc+7)+' dB(A) στον χώρο)</span>' :
      x.g ? '<b>'+x.g.L+'×'+x.g.H+'</b> mm<br><span class="small">Vk '+f1(x.g.vk)+' m/s · ρίψη ~'+f1(x.g.x)+' m · '+dRoomTxt(x.g.lw)+(DSt.ch==="flex"?'<br>'+(DSt.scon==="v"?'στο ταβάνι, λαιμός από πάνω'+(DSt.gt==="fx"?' – πτερύγια 15° για να πάει ο αέρας στο ταβάνι':' – γύρνα τα πτερύγια να «κολλάει» ο αέρας στο ταβάνι'):'μετωπικά κάτω από το ταβάνι, λαιμός από πίσω'):'')+'</span>' :
      (x.two ? '<b>2 × '+x.two.L+'×'+x.two.H+'</b> mm<br><span class="small">ένα στόμιο δεν βγαίνει αθόρυβο</span>' : '<span class="plwarn">δεν βρέθηκε στόμιο – βάλε περισσότερα στόμια</span>');
    h += '<tr><td><b>'+(x.i+1)+'</b> '+esc(x.rt.n)+'</td><td>'+f0(x.q)+' m³/h</td><td><b>'+(x.d.n>1?x.d.n+' × ':'')+'Φ'+x.d.D+'</b>'+(x.d.n>1?'<br><span class="small">'+(x.spg?'ένα εύκαμπτο σε κάθε λαιμό':'παράλληλα (χωράνε στο κενό)')+'</span>':'')+'<br><span class="small">'+f1(x.d.F.v)+' m/s · '+f1(x.d.F.R)+' Pa/m</span>'+(function(){ var rc = DSt.t==="flex" ? null : dRect(x.d.D, vd > 0 ? vd-30 : 0); return rc ? '<br><span class="small">ή ορθογώνιο '+rc.a+'×'+rc.b+'</span>' : ''; })()+'</td><td>'+gtxt+'</td></tr>';
    if((DSt.gt==="slot") && !x.g) W.push("Στόμιο "+(x.i+1)+": ο αέρας ("+f0(x.q)+" m³/h) είναι πολύς για ένα σλοτ – βάλε περισσότερα στόμια στον χώρο.");
    if(x.g && x.g.slot && x.g.nc > (SLOT_NCT[rows[x.i].rt]||35)) W.push("Στόμιο "+(x.i+1)+": ακόμα και στο μέγιστο μήκος ο θόρυβος περνά τον στόχο – περισσότερα στόμια στον χώρο.");
    if(x.g && x.g.slot && vd > 0 && x.d.D + 100 > vd) W.push("Στόμιο "+(x.i+1)+": το πλένουμ του σλοτ θέλει ύψος ≈ "+(x.d.D+100)+" mm (λαιμός Φ"+x.d.D+" + 100 mm, AIRTECHNIC) – η ψευδοροφή έχει "+vd+" mm.");
    if(x.g && x.g.slot && x.g.Lm > 2.5) W.push("Στόμιο "+(x.i+1)+": σλοτ "+String(x.g.Lm).replace(".",",")+" m – πάνω από 2,5 m φτιάχνεται σε κομμάτια που ενώνονται στη σειρά (Αερογραμμή).");
    if(x.d.big) W.push("Στόμιο "+(x.i+1)+": ο αέρας είναι πολύς για ένα κανάλι – βάλε δύο κανάλια προς τον χώρο ή κεντρικό κανάλι.");
    if(x.d.nofit) W.push("Στόμιο "+(x.i+1)+": το Φ"+x.d.D+" δεν χωράει στο κενό των "+f0(vd/10)+" cm (θέλει ~"+Math.ceil((x.d.D+30)/10)+" cm με τη μόνωση). Λύση: δύο μικρότερα κανάλια ή οβάλ/ορθογώνιο κανάλι.");
    if(x.g && x.dep > 0 && (x.g.x < 0.7*x.dep)) W.push("Στόμιο "+(x.i+1)+": ο αέρας φτάνει ~"+f1(x.g.x)+" m αλλά ο χώρος είναι "+f1(x.dep)+" m. Με τόσο αέρα δεν φτάνει αθόρυβα στο βάθος – σκέψου δεύτερο στόμιο στον χώρο ή θέση στομίου στη μεγάλη πλευρά.");
    if(x.g && x.dep > 0 && x.g.x > (x.g.slot ? 1.5 : 1.15)*x.dep) W.push("Στόμιο "+(x.i+1)+": η ρίψη (~"+f1(x.g.x)+" m) ξεπερνά τον χώρο ("+f1(x.dep)+" m): ο αέρας θα χτυπά στον απέναντι τοίχο και θα πέφτει – "+(x.g.slot ? "ρύθμισε τους εκτροπείς του σλοτ να φυσούν εναλλάξ ή λοξά, ή βάλε περισσότερα σλοτ για να κοντύνει η ρίψη." : "άνοιξε τις κατακόρυφες περσίδες (εκτροπή) ή πάρε μεγαλύτερο στόμιο."));
  });
  h += '</table>';
  h += dSvg(res, ((DSt.gt==="slot") && DSt.sr==="1") ? null : rg, U);
  // plenum
  var nsp = res.reduce(function(s,x){ return s + x.d.n; }, 0), sumD = res.reduce(function(s,x){ return s + x.d.D*x.d.n; }, 0) + (nsp+1)*40, maxD = Math.max.apply(0, res.map(function(x){ return x.d.D; }));
  var pv = U && U.W ? Q/3600/((U.W/1000)*Math.max(maxD+50, (U.H||200))/1000) : null;
  h += '<div class="psec"><div class="pst">📦 Plenum (κουτί) στην έξοδο</div><div class="psb">Λαιμοί (σπιράλ) πάνω στο κουτί: '+res.map(function(x){ return (x.d.n>1?x.d.n+"×":"")+"Φ"+x.d.D; }).join(" + ")+
    '. Θέλουν πλάτος ~'+f0(sumD)+' mm σε μία σειρά και ύψος κουτιού ≥ '+f0(maxD+50)+' mm.'+(U && U.W ? (sumD <= U.W ? ' Χωράνε στο πλάτος της μονάδας ('+U.W+' mm).' : ' Δεν χωράνε σε μία σειρά στο πλάτος της μονάδας ('+U.W+' mm): βάλε δύο σειρές ή πλευρικές εξόδους στο κουτί.') : '')+
    (pv && pv > 4.5 ? ' Η ταχύτητα μέσα στο κουτί βγαίνει '+f1(pv)+' m/s – κάν\'το πιο ψηλό.' : '')+' Κουτί μονωμένο εσωτερικά, με κλαπέτο ρύθμισης σε κάθε λαιμό για ζυγοστάθμιση.</div></div>';
  // επιστροφή
  if((DSt.gt==="slot") && DSt.sr==="1"){ rg = null; rdp = Math.max.apply(0, res.map(function(x){ return x.sr ? x.sr.dp : 0; })) + (rd ? rd.F.R*rl : 0); tot = worst + rdp; }
  h += '<div class="psec"><div class="pst">↩️ Επιστροφή</div><div class="psb">'+((DSt.gt==="slot") && DSt.sr==="1" ? 'Η επιστροφή γίνεται από το μισό κάθε γραμμικού στομίου (με διαχωριστικό στο πλένουμ). Βάλε την προσαγωγή να φυσάει μακριά από το κομμάτι της επιστροφής, για να μη «βραχυκυκλώνει» ο αέρας. Το κομμάτι επιστροφής συνδέεται με κανάλι στην αναρρόφηση της μονάδας.' : '')+((DSt.gt==="slot") && DSt.sr==="1" ? '' : rg ? 'Γρίλια επιστροφής <b>'+(rg.n>1?rg.n+' × ':'')+rg.L+'×'+rg.H+' mm</b> με φίλτρο (πρόσοψη '+f1(rg.v)+' m/s · γρίλια ~'+f0(rg.gdp)+' Pa + καθαρό φίλτρο ~'+f0(rg.df)+' Pa, μέσα στη στατική).' : 'Ο αέρας είναι πολύς για τις γρίλιες του πίνακα – βάλε περισσότερες γρίλιες επιστροφής.')+
    (rd ? ' Κανάλι επιστροφής <b>'+(rd.n ? rd.n+' × ':'')+'Φ'+rd.D+'</b> ('+f1(rd.F.v)+' m/s).' : '')+' Φίλτρο σε ένα σημείο μόνο: ή στη γρίλια ή στη μονάδα. Το βρόμικο φίλτρο προσθέτει έως ~125 Pa και ρίχνει τον αέρα – καθάρισμα κάθε 1–2 μήνες στη χρήση.</div></div>';
  // στατική
  var vv = dVerdict(tot, E, f0);
  h += '<div class="psec"><div class="pst">📊 Στατική πίεση (πιο δυσμενής διαδρομή + επιστροφή)</div><div class="psb">Προσαγωγή ~'+f0(worst)+' Pa · επιστροφή ~'+f0(rdp)+' Pa · σύνολο ~'+f0(tot)+' Pa'+vv+''+(DSt.t==="flex" ? (function(){ var tc = Math.max.apply(0, res.map(function(x){ return x.dp + x.fr*(4-1.15); })) + rdp; return '<br><span class="small">Το εύκαμπτο υπολογίστηκε τεντωμένο (+15%). Αν μείνει μαζεμένο, η τριβή του γίνεται έως ×4 (μετρήσεις LBNL) → σύνολο ~'+f0(tc)+' Pa'+(E.nom!=null && tc > E.nom ? ' – δεν το σηκώνει η ονομαστική στατική' : '')+'. Κόψε το εύκαμπτο στο μήκος του και τέντωσέ το, με στήριγμα κάθε ~1,2–1,5 m και χωρίς «κοιλιές».</span>'; })() : '')+'</div></div>';
  if(Hc > 3.5) W.push("Ψηλό ταβάνι ("+f1(Hc)+" m): στη θέρμανση ο ζεστός αέρας μένει ψηλά – γύρνα τις οριζόντιες περσίδες προς τα κάτω τον χειμώνα.");
  if(gc > 30) W.push("Το στόμιο είναι "+f0(gc)+" cm κάτω από το ταβάνι: χάνεται το φαινόμενο Coanda και ο κρύος αέρας «πέφτει» νωρίτερα. Καλύτερα ως 20–30 cm από το ταβάνι.");
  res.forEach(function(x){ if(x.ach != null) x.achTxt = f1(x.ach); });
  if(W.length) h += '<div class="plnote">'+W.map(function(w){ return "⚠ "+esc(w); }).join("<br>")+'</div>';
  h += '<div class="small" style="margin-top:8px">Οι διαστάσεις στομίων είναι εκτίμηση για στόμιο <b>'+(DSt.gt==='slot'?'σλοτ (σχισμής)':({fx:'γραμμικό με σταθερά πτερύγια', p1:'γραμμικό Π1Π (μονής σειράς)', dd:'γραμμικό Π2Π (διπλής σειράς)'})[dCurGT()])+'</b> με βάση δημοσιευμένα σημεία επιλογής κατασκευαστή· επιβεβαίωσε θόρυβο και ρίψη στον κατάλογο του στομίου που θα αγοράσεις. Ταχύτητες: κλάδος ≤ '+'2,5 m/s υπνοδωμάτιο / 3,0 m/s υπόλοιπα, τριβή ≤ 1 Pa/m.</div>'+
    '<div class="small" style="margin-top:4px">Πηγές: '+DUCT_SRC.map(esc).join(" · ")+(U && U.src ? ' · Μονάδα: '+esc(U.src) : '')+'</div>';
  // ---- λίστα υλικών ----
  var mu = MU || 1, bom = [], dm = {}, gm = {}, bx = {}, ln = {}, noLen = false, typ = DSt.t==="spiro" ? "γαλβανιζέ σπιράλ" : "εύκαμπτο μονωμένο";
  res.forEach(function(x){ var k = "Φ"+x.d.D; if(!(x.len > 0)) noLen = true; dm[k] = (dm[k]||0) + (x.len||0)*x.d.n*mu*(x.sr ? 2 : 1);
    ln[k] = (ln[k]||0) + x.d.n*mu*(x.sr ? 2 : 1); if(!(x.g && x.g.slot)) bx[k] = (bx[k]||0) + x.d.n*mu;
    if(x.g && x.g.slot){ var gks = "Σλοτ "+x.g.n+" σχισμ. πλάτους "+dSlotMm(x.g.w)+" mm ("+dInch(x.g.w)+") μήκους "+String(x.sr ? x.g.Lm*2 : x.g.Lm).replace(".",",")+" m"+(x.sr?" (μισό προσαγωγή / μισό επιστροφή, με διαχωριστικό στο πλένουμ)":"")+" με πλένουμ ύψους ≥ "+(x.d.D+100)+" mm και "+(x.d.n*(x.sr?2:1))+" λαιμ"+(x.d.n*(x.sr?2:1)>1?"ούς":"ό")+" Φ"+x.d.D+" στο πλάι"; gm[gks] = (gm[gks]||0) + mu; }
    else if(x.g){ var gk = x.g.L+"×"+x.g.H; gm[gk] = (gm[gk]||0) + mu; } else if(x.two){ var gk2 = x.two.L+"×"+x.two.H; gm[gk2] = (gm[gk2]||0) + 2*mu; } });
  Object.keys(dm).forEach(function(k){ bom.push("Κανάλι "+typ+" "+k+": "+(dm[k] > 0 ? Math.ceil(dm[k]*1.1)+" m (+10% φύρα)" : "– γράψε μήκη")); });
  if(rd) bom.push("Κανάλι επιστροφής "+typ+" "+(rd.n?rd.n+"×":"")+"Φ"+rd.D+": "+Math.ceil(rl*1.1*(rd.n||1)*mu)+" m");
  Object.keys(gm).forEach(function(k){ bom.push((/^Γραμμικό/.test(k) ? k : "Γραμμικό στόμιο προσαγωγής "+({fx:"σταθερά πτερύγια", p1:"Π1Π (μονής σειράς πτερυγίων)", dd:"Π2Π (διπλής σειράς πτερυγίων)"})[dCurGT()]+" "+k+" mm")+": "+gm[k]+" τεμ."); });
  Object.keys(bx).forEach(function(k){ bom.push("Κουτί (πλένουμ) στομίου με λαιμό "+k+(DSt.scon==="v"?" από πάνω":" από πίσω")+" (ύψος κουτιού ≥ "+(parseInt(k.slice(1))+20)+" mm): "+bx[k]+" τεμ."); });
  bom.push("Plenum εξόδου μονάδας"+(U && U.W ? " πλάτος "+U.W+" mm":"")+", ύψος ≥ "+f0(maxD+50)+" mm, μονωμένο: "+mu+" τεμ.");
  Object.keys(ln).forEach(function(k){ bom.push("Λαιμός "+k+" με κλαπέτο ρύθμισης στο πλένουμ: "+ln[k]+" τεμ."); });
  if(rg) bom.push("Γρίλια επιστροφής "+rg.L+"×"+rg.H+" mm με φίλτρο: "+(rg.n*mu)+" τεμ.");
  if(res.some(function(x){ return x.sr; })) bom.push("Plenum επιστροφής στην αναρρόφηση της μονάδας με "+res.length+" λαιμούς (τα κανάλια επιστροφής είναι μέσα στα μέτρα καναλιού πιο πάνω) + φίλτρο: "+mu+" τεμ.");
  h += '<div class="psec"><div class="pst">🧾 Λίστα υλικών'+(mu>1?' (για '+mu+' μηχανήματα)':'')+'</div><div class="psb">'+bom.map(function(b){ return "• "+esc(b); }).join("<br>")+
    (noLen ? '<br><span class="plwarn">Γράψε μήκη καναλιών για να βγουν τα μέτρα.</span>' : '')+'</div></div>';
  h += '<div class="row4" style="margin-top:8px"><button class="btn" id="d_share" type="button">📤 Στείλε τη μελέτη (Viber / email)</button><button class="btn" id="d_copy" type="button">📋 Αντιγραφή</button></div>';
  O.innerHTML = h; dFold(O);
  var txt = function(){ var L = ["ΜΕΛΕΤΗ ΚΑΝΑΛΙΩΝ ΚΑΝΑΛΑΤΟΥ"]; if(U) L.push("Μονάδα: "+(DSt.b||"")+" "+U.m+" – "+f0(Q)+" m³/h");
    res.forEach(function(x){ L.push("Στόμιο "+(x.i+1)+" ("+x.rt.n+"): "+f0(x.q)+" m³/h · κανάλι "+(x.d.n>1?x.d.n+"×":"")+"Φ"+x.d.D+" · στόμιο "+(x.g && x.g.slot ? dLab(x.g)+(x.sr?" + "+String(x.sr.Lm).replace(".",",")+" m επιστροφή":"")+" (NC "+f0(x.g.nc)+", ρίψη ~"+f1(x.g.x)+" m)" : x.g ? x.g.L+"×"+x.g.H+" (~"+dRoomTxt(x.g.lw).replace("≈ ","")+", ρίψη ~"+f1(x.g.x)+" m)" : x.two ? "2×"+x.two.L+"×"+x.two.H : "–")); });
    if(rg) L.push("Επιστροφή: γρίλια "+rg.L+"×"+rg.H+(rd?" · κανάλι "+(rd.n?rd.n+"×":"")+"Φ"+rd.D:""));
    var sv = ([].slice.call(O.querySelectorAll(".plnote")).map(function(n){ return n.innerText; }).filter(function(t){ return /Χρειάζονται/.test(t); })[0]); if(sv) L.push("Στατική: "+sv.replace(/\s+/g," ").trim());
    L.push(""); L.push("Υλικά:"); bom.forEach(function(b){ L.push("• "+b); }); L.push(""); L.push("Βλαβολόγιο Κλιματισμού – εκτίμηση, επιβεβαίωσε με καταλόγους κατασκευαστών."); return L.join("\n"); };
  var bs = document.getElementById("d_share"), bc = document.getElementById("d_copy");
  if(bs) bs.onclick = function(){ var t = txt(); if(navigator.share){ navigator.share({title:"Μελέτη καναλιών", text:t}).catch(function(){}); } else { try{ navigator.clipboard.writeText(t); bs.textContent = "✅ Αντιγράφηκε"; }catch(e){} } };
  if(bc) bc.onclick = function(){ try{ navigator.clipboard.writeText(txt()).then(function(){ bc.textContent = "✅ Αντιγράφηκε"; }); }catch(e){} };
}
document.addEventListener("input", function(e){ var t = e.target; if(!t || !t.classList || !t.classList.contains("dv")) return; dTake(t, false); });
document.addEventListener("click", function(e){ var t = e.target && e.target.closest ? e.target.closest("[data-dch]") : null; if(!t) return;
  var kv = t.getAttribute("data-dch").split(":"), k = kv[0], v = kv[1];
  if(k==="src"){ DSt.src = v; if(v==="q") DSt.b = "_"; else if(DSt.b==="_") { DSt.b = ""; DSt.m = ""; } DSt.ed = 0; }
  else if(k==="ok"){ DSt.ed = 0; var okq = DSt.src==="q" ? dNum(DSt.q) > 0 : (DSt.b && DSt.m!==""); if(!okq){ try{ alert(DSt.src==="q" ? "Γράψε τα m³/h του μηχανήματος." : "Διάλεξε μοντέλο."); }catch(x){} return; } }
  else if(k==="edit"){ DSt.ed = +v; }
  else if(k==="ch"){ DSt.ch = v; DSt.t = v==="exp" ? "spiro" : "flex"; if(v==="exp" && (DSt.gt==="slot")){ DSt.gt = ""; DSt.gcat = ""; } DSt.ed = 0; }
  else if(k==="gcat"){ DSt.gcat = v; if(v==="slot"){ DSt.gt = "slot"; DSt.srSet = false; } else if(DSt.gt==="slot") DSt.gt = ""; }
  else if(k==="gt"){ DSt.gt = v; DSt.gcat = "lin"; DSt.ed = 0; }
  else if(k==="sr"){ DSt.sr = v; DSt.srSet = true; DSt.ed = 0; }
  else if(k==="scon"){ DSt.scon = v; }
  else if(k==="md"){ DSt.md = v; if(v==="pro" && ["shop","rest","ofo","off","oth"].indexOf(DSt.sp.rt)<0) DSt.sp.rt = "shop"; if(v==="one" && ["liv","bed","kit","off","oth"].indexOf(DSt.sp.rt)<0) DSt.sp.rt = "liv"; }
  dSave(); var w = document.getElementById("dcw"); if(w){ var tmp = document.createElement("div"); tmp.innerHTML = ductForm(); w.parentNode.replaceChild(tmp.querySelector("#dcw"), w); } ductCalc(); });
document.addEventListener("toggle", function(e){ if(e.target && e.target.id==="dck"){ DSt.ckOpen = e.target.open; dSave(); if(e.target.open) ductCheck(); } }, true);
document.addEventListener("click", function(e){ var t = e.target; if(!t || t.id !== "d_reset") return; if(!confirm("Να καθαριστεί η μελέτη;")) return;
  var keep = DSt.ck; DSt = {src:"", ch:"", gt:"", sr:"0", srSet:false, ed:0, tr:{rt:"shop", L:"", hf:"3", n:"", W:"", sd:"1"}, b:"", m:"", q:"", e:"", emax:"", h:"2.7", gc:"10", vd:"30", gh:"", t:"flex", n:"3", ret:"0", rows:[], md:"", sp:{rt:DSt.md==="pro"?"shop":"liv", m2:"", L:"", W:"", u:"1", n:"", len:"", bn:"2"}, ck:keep}; dSave();
  var w = document.getElementById("dcw"); if(w){ var tmp = document.createElement("div"); tmp.innerHTML = ductForm(); w.parentNode.replaceChild(tmp.querySelector("#dcw"), w); } ductCalc(); });
document.addEventListener("change", function(e){ var t = e.target; if(!t || !t.classList || !t.classList.contains("dv")) return; dTake(t, true); });
function dTake(t, ch){
  var map = {d_gt:"gt", d_sr:"sr", d_b:"b", d_m:"m", d_q:"q", d_e:"e", d_emax:"emax", d_h:"h", d_gc:"gc", d_vd:"vd", d_gh:"gh", d_t:"t", d_n:"n"}, re = false;
  if(t.id==="d_rt"){ DSt.ret = t.value==="0" ? "0" : (DSt.ret!=="0" ? DSt.ret : "3"); re = true; }
  else if(t.id==="d_rl"){ DSt.ret = t.value || "0.1"; }
  else if(t.id==="d_md"){ DSt.md = t.value; if(DSt.md==="pro" && ["shop","rest","ofo","off","oth"].indexOf(DSt.sp.rt)<0) DSt.sp.rt = "shop"; if(DSt.md==="one" && ["liv","bed","kit","off","oth"].indexOf(DSt.sp.rt)<0) DSt.sp.rt = "liv"; re = true; }
  else if(t.hasAttribute("data-tr")){ DSt.tr[t.getAttribute("data-tr")] = t.value; }
  else if(t.hasAttribute("data-sp")){ DSt.sp[t.getAttribute("data-sp")] = t.value; }
  else if(t.hasAttribute("data-dr")){ var r = dRows()[+t.getAttribute("data-dr")]; if(r) r[t.getAttribute("data-dk")] = t.value; }
  else if(map[t.id]){ DSt[map[t.id]] = t.value; if(t.id==="d_b"){ DSt.m = ""; re = true; } if(t.id==="d_gt" || t.id==="d_sr") re = true; if(t.id==="d_m" || t.id==="d_t" || t.id==="d_gh") re = re || false; if(t.id==="d_n" && ch) re = true; }
  dSave();
  if(re){ var w = document.getElementById("dcw"); if(w){ var tmp = document.createElement("div"); tmp.innerHTML = ductForm(); w.parentNode.replaceChild(tmp.querySelector("#dcw"), w); } }
  ductCalc();
}
PARTS.push({id:"duct", icon:"🌀", name:"Κανάλια καναλάτου (διάμετροι & στόμια)", body:[
 ["Πώς το χρησιμοποιείς","Πας βήμα-βήμα: 1) αέρας & Pa (ή μάρκα & μοντέλο), 2) κρυφό με εύκαμπτα ή εμφανής στρογγυλός, 3) στόμιο Π1Π / Π2Π / γραμμικό, 4) ο χώρος. Σε κάθε βήμα εμφανίζονται μόνο οι επιλογές που χρειάζονται."],
 ["Τι βγάζει","Φ καναλιού, διατομές στομίων, θόρυβο, συστολές, ρύθμιση στατικής και λίστα υλικών (με στηρίγματα ανά 1,5 m στον εμφανή αγωγό). Τις λεπτομέρειες τις ανοίγεις πατώντας τους τίτλους."],
 ["Έχω ήδη στόμιο","Στο «🔎 Έχω ήδη στόμιο» γράφεις αέρα, Pa και διάσταση και σου λέει αν θα δουλέψει και πόσο θόρυβο κάνει."]
]});
