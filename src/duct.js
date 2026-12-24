// ===== Κανάλια καναλάτου: διάμετροι καναλιών & διαστάσεις στομίων =====
// Αέρας & στατική της μονάδας: ΜΟΝΟ από τα επίσημα στοιχεία (PUNIT / DUCTU) ή από το φυλλάδιο που γράφει ο τεχνικός.
// Κανόνες σχεδιασμού – κάθε αριθμός από μία πηγή (DUCT_SRC):
//  • αγωγοί: Darcy–Weisbach + Altshul–Tsal (ASHRAE), εύκαμπτο τεντωμένο ε = 3 mm · καμπύλες εύκαμπτου: μετρήσεις LBNL
//  • ΟΛΑ τα στόμια από τους πίνακες ενός κατασκευαστή (KOOLAIR): θόρυβος LwA σε dB(A), ρίψη σε ψύξη ΔT −10 °C
var DUCT_SRC = [
  "Στόμια: KOOLAIR – πίνακες επιλογής: Π2Π = 20-DH, Π1Π = 20-SH, γραμμικό τοίχου = 31-1, γραμμικό ταβανιού = 31-45 (Coanda), στόμιο κυκλικού αγωγού = 21-DVC, επιστροφή = 31-45",
  "Ρίψη (KOOLAIR): απόσταση με ≤ 0,25 m/s στη ζώνη διαμονής, ψύξη ΔT −10 °C, ύψος 2,7 m · στόχος 0,7–1,0 × απόσταση ως τον απέναντι τοίχο",
  "Θόρυβος: LwA dB(A) όπως στους καταλόγους · πολλά στόμια μαζί: +10·log(πλήθος) · όριο θορύβου εγκαταστάσεων σε κατοικίες 30 dB(A) στον χώρο (REHVA)",
  "Αγωγοί: ASHRAE Fundamentals (Altshul–Tsal) · καμπύλες και συμπίεση εύκαμπτου: LBNL (Abushakra, Walker, Sherman)",
  "Φίλτρο επιστροφής G4 1″: Airclean (πτώση πίεσης ανά ταχύτητα)",
  "Σλοτ: Αερογραμμή «S» (SLB-N) – υπολογιστής SELAIR: dB(A), πίεση και ταχύτητα φλέβας σε απόσταση, 1–4 σχισμές · λαιμοί στο πλάι ≥ 1 ανά m, πάνω από 2,5 m σε κομμάτια",
  "Ύψος πλένουμ σλοτ = Φ λαιμού + 100 mm: AIRTECHNIC SLP"
];
// lw = ανώτατη LwA ανά στόμιο/χώρο σε dB(A), όπως στους καταλόγους (στο δωμάτιο ακούγεται λιγότερο· όριο REHVA για κατοικίες: 30 dB(A) στον χώρο)
var DUCT_RT = {
  bed:{n:"Υπνοδωμάτιο", v:2.5, lw:30},
  liv:{n:"Σαλόνι / καθιστικό", v:3.0, lw:35},
  kit:{n:"Κουζίνα", v:3.0, lw:40},
  off:{n:"Γραφείο", v:3.0, lw:35},
  oth:{n:"Άλλος χώρος", v:3.0, lw:40},
  ofo:{n:"Ανοιχτό γραφείο", v:3.0, lw:40},
  shop:{n:"Κατάστημα", v:3.5, lw:45},
  rest:{n:"Εστιατόριο / καφέ", v:3.5, lw:45}
};
var DUCT_D = {flex:[102,127,152,160,203,254,305,356,406], spiro:[100,125,150,160,180,200,250,280,315,355,400,450,500,560,630]};
var DUCT_G = [[300,75],[400,75],[500,75],[600,75],[800,75],[1000,75],[1200,75],[1500,75],[800,100],[1000,100],[1200,100],[1500,100],[2000,100],[1000,125],[1200,125],[1500,125],[1200,150],[1500,150],[2000,150],[1500,200],[2000,200],[200,100],[300,100],[400,100],[500,100],[600,100],[300,150],[400,150],[500,150],[600,150],[800,150],[1000,150],[400,200],[500,200],[600,200],[800,200],[1000,200],[600,250],[800,250],[1000,250],[600,300],[800,300],[1000,300]];
function dInterp(xs, ys, x){ if(x <= xs[0]) return ys[0]*x/xs[0]; for(var i=1;i<xs.length;i++) if(x <= xs[i]) return ys[i-1] + (ys[i]-ys[i-1])*(x-xs[i-1])/(xs[i]-xs[i-1]); return null; }
// ===================================================================================================
// ΣΤΟΜΙΑ – ΜΙΑ ΠΗΓΗ: KOOLAIR (Ισπανία), πίνακες επιλογής καταλόγου. Θόρυβος = LwA σε dB(A) (στάθμη ηχητικής ισχύος,
// όπως γράφουν όλοι οι κατάλογοι). Ρίψη X = απόσταση που ο αέρας στη ζώνη διαμονής μένει ≤ 0,25 m/s, ψύξη ΔT = −10 °C,
// ύψος 2,7 m, με φαινόμενο ταβανιού (ορισμός KOOLAIR).
// Κάθε πίνακας αποδίδεται με τους νόμους LwA = a + b·log(Vk) + c·log(Ak), Δp = k·Vk², X = d·Vk·√Ak, που ταιριάζουν
// σε ΟΛΕΣ τις γραμμές του πίνακα (απόκλιση στη σχόλια). Έξω από τα όρια του πίνακα δεν δίνεται αποτέλεσμα.
// ===================================================================================================
function dLin(xs, ys, x){ if(x < xs[0] || x > xs[xs.length-1]) return null; for(var i=1;i<xs.length;i++) if(x <= xs[i]) return ys[i-1] + (ys[i]-ys[i-1])*(x-xs[i-1])/(xs[i]-xs[i-1]); return ys[ys.length-1]; }
function dClampLin(xs, ys, x){ return dLin(xs, ys, Math.min(xs[xs.length-1], Math.max(xs[0], x))); }
function dLog(x){ return Math.log(x)/Math.LN10; }
// πολλά ίδια στόμια στον ίδιο χώρο: οι ηχητικές ισχύεις προστίθενται (+3 dB για 2, +4,8 για 3 …)
function dNCn(n){ return n <= 1 ? 0 : 10*dLog(n); }
// KM: a,b,c (θόρυβος) · k (Δp) · d (ρίψη) · Ak = r(A)·L·H · όρια πίνακα Ak και Vk
var KM = {
 dd:{n:"KOOLAIR 20-DH (Π2Π)", a:8.8, b:54.4, c:10, k:0.40, d:6.02, r:[[0.02,0.49],[0.15,0.49],[0.22,0.52],[0.30,0.52]], ak:[0.0098,0.157], vk:[2.7,8.8]},   // ±0,9 dB · Δp ±11% · X ±2%
 p1:{n:"KOOLAIR 20-SH (Π1Π)", a:13.0, b:50.7, c:10, k:0.50, d:5.93, r:[[0.02,0.61],[0.09,0.615],[0.12,0.65],[0.30,0.65]], ak:[0.0122,0.195], vk:[2.3,7.9]}, // ±0,5 dB · ±12% · ±2%
 fx:{n:"KOOLAIR 31-1 (γραμμικό, λάμες 0°)", a:9.1, b:58.8, c:10, k:0.58, d:6.66, r:[[0.05,0.48],[0.10,0.50],[0.15,0.53],[0.20,0.55],[0.30,0.58]], ak:[0.024,0.175], vk:[2.4,6.3], perM:true}, // ανά m · ±0,5 dB · ±12% · ±1%
 c45:{n:"KOOLAIR 31-45 (γραμμικό ταβανιού, λάμες 45°, Coanda)", a:25.4, b:75.2, c:25.1, k:0.91, d:5.44, r:[[0.048,0.44],[0.125,0.45],[0.15,0.48],[0.20,0.47],[0.30,0.50]], ak:[0.021,0.153], vk:[1.8,5.7]}, // ±1,1 dB · ±10% · ±2%
 ret:{n:"KOOLAIR 31-45 (επιστροφή)", a:30.5, b:77.0, c:26.6, k:1.93, d:0, r:[[0.048,0.44],[0.125,0.45],[0.15,0.48],[0.20,0.47],[0.30,0.50]], ak:[0.021,0.153], vk:[1.8,5.7]}, // ±2,5 dB · ±6%
 dvc:{n:"KOOLAIR 21-DVC (Π2Π σε κυκλικό αγωγό)", a:12.5, b:54.5, c:10, k:0.66, d:7.22, ak:[0.0066,0.122], vk:[2.4,8.1]}, // ±0,7 dB · ±12% · ±2%
};
var KLW_MIN = 20; // κάτω από το χαμηλότερο σημείο των πινάκων γράφουμε «<20» – δεν ακούγεται
function dKEval(t, Ak, q, AkJet){ var M = KM[t], vk = q/3600/Ak, Ar = AkJet || Ak; if(Ar > M.ak[1]*1.02 || vk > M.vk[1]*1.02) return null;
  var lo = vk < M.vk[0] || Ar < M.ak[0]*0.98, lw = M.a + M.b*dLog(vk) + M.c*dLog(Ak);
  return {t:t, vk:vk, Ak:Ak, nc:lw, lt15:lw < KLW_MIN, dp:M.k*vk*vk, x:M.d ? M.d*vk*Math.sqrt(AkJet || Ak) : 0, lo:lo}; }
function dKr(t, A){ return dClampLin(KM[t].r.map(function(z){ return z[0]; }), KM[t].r.map(function(z){ return z[1]; }), A); }
// στόμιο L×H mm (για γραμμικά: H = ύψος, L = μήκος)
function dGEval(t, Lmm, Hmm, q){ var M = KM[t]; if(!M) return null; var e;
  if(M.perM){ var Lm = Lmm/1000, akm = dKr(t, Hmm/1000)*Hmm/1000; e = dKEval(t, akm, q/Lm); if(!e) return null; e.nc += 10*dLog(Lm); e.lt15 = e.nc < KLW_MIN; e.Ak = akm*Lm; e.qm = q/Lm; }
  else { var A = Lmm*Hmm/1e6, Ak = (t === "dvc" ? (Hmm <= 75 ? 0.40 : Hmm <= 125 ? 0.47 : 0.52) : dKr(t, A))*A; e = dKEval(t, Ak, q); if(!e) return null; }
  e.L = Lmm; e.H = Hmm; return e; }
var DUCT_GW = (function(){ var o = []; [200,300,400,500,600,800,1000,1200].forEach(function(L){ [100,150,200,250,300].forEach(function(H){ if(L >= 2*H) o.push([L,H]); }); }); return o; })();
var DUCT_GL = (function(){ var o = []; [50,75,100,125,150,200].forEach(function(H){ for(var L = 500; L <= 2000; L += 100) o.push([L,H]); }); return o; })();
function dHLab(H){ return H; }
var DUCT_GDVC = (function(){ var o = []; [225,325,425,525,625,825,1025].forEach(function(L){ [75,125,225].forEach(function(H){ o.push([L,H]); }); }); return o; })();
// τύπος στομίου ανάλογα με την επιλογή και τη θέση: γραμμικό στο ταβάνι = 31-45 (λάμες 45°)
// στο ταβάνι (γραμμικό ή Π): μετρημένη περίπτωση KOOLAIR = 31-45, στόμιο ταβανιού με πτερύγια 45° που «κολλά» τον αέρα στο ταβάνι
function dCurGT(){ var t = (DSt.gt === "fx" || DSt.gt === "p1" || DSt.gt === "dd") ? DSt.gt : "dd"; return (DSt.ch === "flex" && DSt.scon === "v") ? "c45" : t; }
// ρίψη (ορισμός KOOLAIR): X ≤ απόσταση ως τον απέναντι τοίχο, αλλιώς ο αέρας χτυπά τον τοίχο και πέφτει πάνω στους ανθρώπους·
// κάτω από 0,7 × απόσταση το βάθος του χώρου δεν αερίζεται καλά.
// σλοτ (ρίψη φλέβας ως 0,25 m/s, Αερογραμμή): ASHRAE ADPI για σλοτ – ρίψη 0,3–1,1 × απόσταση
var ADPI = {wall:[0.7, 1.0], slot:[0.3, 1.1]};
var dF1 = function(x){ return (Math.round(x*10)/10).toLocaleString("el-GR"); }, dF0 = function(x){ return String(Math.round(x)); };
// Έλεγχος μήκους που δίνει ο χρήστης (cm): διαλέγουμε το ύψος (ή τις σχισμές) που του ταιριάζει καλύτερα και λέμε αν δουλεύει.
function dUserCheck(cm, q, gh, nct, dep, so, cap, w){ w = w > 0 ? w : 0; if(!(cm > 0) && !w) return null; var t = dCurGT(), C = [], lim, sl = DSt.gt === "slot", wOnly = !(cm > 0);
  var thrOk0 = function(c, L){ return !(dep > 0) || (c.x >= L[0]*dep && c.x <= L[1]*dep); };
  if(sl){ lim = ADPI.slot; var ns = w ? [Math.min(4, Math.max(1, Math.round(w)))] : [1,2,3,4];
    if(wOnly){ // μόνο σχισμές: το πιο κοντό μήκος που δουλεύει
      for(var Lm = 0.5; Lm <= 9.0 + 1e-6 && !C.length; Lm += 0.25){ var e0 = dSlotEval(q, ns[0], 1, Lm, false, so); if(e0 && !e0.lo && e0.nc <= nct && thrOk0(e0, lim) && !(cap > 0 && Lm > cap + 0.01)) C.push(e0); }
      if(!C.length) for(var Lm2 = 0.5; Lm2 <= 9.0 + 1e-6 && !C.length; Lm2 += 0.25){ var e1 = dSlotEval(q, ns[0], 1, Lm2, false, so); if(e1 && !e1.lo && e1.nc <= nct) C.push(e1); }
      if(C.length) cm = Math.round(C[0].Lm*100); }
    else ns.forEach(function(n){ var e = dSlotEval(q, n, 1, cm/100, false, so); if(e) C.push(e); }); }
  else { lim = ADPI.wall; var S = (t === "fx" || (t === "c45" && DSt.gt === "fx")) ? DUCT_GL : t === "dvc" ? DUCT_GDVC : DUCT_GW, Hs = [];
    S.forEach(function(g){ if(Hs.indexOf(g[1]) < 0) Hs.push(g[1]); }); Hs.sort(function(a,b){ return a-b; });
    if(w) Hs = [Math.round(w)];
    if(wOnly){ var Ls = []; S.forEach(function(g){ if(Ls.indexOf(g[0]) < 0) Ls.push(g[0]); }); Ls.sort(function(a,b){ return a-b; });
      var cands = Ls.map(function(L){ var e = dGEval(t, L, Hs[0], q); if(e) e.t = e.t || t; return e; }).filter(function(e){ return e; });
      var g1 = cands.filter(function(e){ return !e.lo && e.nc <= nct && thrOk0(e, lim) && !(cap > 0 && e.L/1000 > cap + 0.01); })[0] || cands.filter(function(e){ return !e.lo && e.nc <= nct; })[0];
      if(g1){ C.push(g1); cm = g1.L/10; } }
    else { var Lmm = Math.round(cm*10); Hs.forEach(function(H){ if(!w && gh && H > gh) return; if(!w && !KM[t].perM && Lmm < 2*H) return; var e = dGEval(t, Lmm, H, q); if(e){ e.t = e.t || t; C.push(e); } }); } }
  if(!C.length) return {cm:cm, w:w, none:true, wOnly:wOnly};
  var thrOk = function(c){ return !(dep > 0) || (c.x >= lim[0]*dep && c.x <= lim[1]*dep); };
  var good = C.filter(function(c){ return !c.lo && c.nc <= nct && thrOk(c); });
  var dev = function(c){ return (c.lo ? 1000 : 0) + Math.max(0, c.nc - nct)*10 + (dep > 0 ? Math.max(0, c.x - lim[1]*dep, lim[0]*dep - c.x) : 0); };
  var b = good[0] || C.slice().sort(function(a,c){ return dev(a) - dev(c); })[0];
  var why = [];
  if(cap > 0 && cm/100 > cap + 0.01) why.push("δεν χωράει: στον τοίχο υπάρχουν ~"+dF1(cap*100)+" cm για κάθε στόμιο");
  if(b.lo) why.push("λίγος αέρας για τόσο μεγάλο στόμιο: ο αέρας βγαίνει αργά και «πέφτει» κοντά στο στόμιο");
  if(b.nc > nct) why.push("θόρυβος "+dNCTxt(b)+", "+Math.round(b.nc - nct)+" dB πάνω από τον στόχο "+Math.round(nct)+" dB(A)");
  if(!b.lo && dep > 0 && b.x > lim[1]*dep) why.push("ρίψη ~"+dF1(b.x)+" m, μεγαλύτερη από τα "+dF1(dep)+" m: ο κρύος αέρας χτυπά τον απέναντι τοίχο");
  if(!b.lo && dep > 0 && b.x < lim[0]*dep) why.push("ρίψη ~"+dF1(b.x)+" m, δεν φτάνει ως τα "+dF1(lim[0]*dep)+" m");
  if(!sl && w && gh && w > gh) why.push("ύψος "+w+" mm: δεν χωράει στο κενό (ως "+gh+" mm)");
  return {cm:cm, w:w, wOnly:wOnly, g:b, ok:!why.length, why:why}; }
function dUserTxt(u){ if(!u) return ""; var sl = DSt.gt === "slot", L = u.wOnly ? (sl ? u.w+" σχισμ." : "ύψος "+u.w+" mm") : (String(u.cm).replace(".",",")+" cm"+(u.w ? (sl ? " · "+u.w+" σχισμ." : " × "+u.w+" mm") : ""));
  if(u.none) return '<div class="plwarn" style="margin-top:6px">Το δικό σου '+L+': δεν δουλεύει – '+(u.wOnly ? 'δεν βγαίνει αθόρυβο σε κανένα μήκος. Βάλε μεγαλύτερο '+(sl?'αριθμό σχισμών':'ύψος')+' ή περισσότερα στόμια.' : 'ο αέρας είναι πολύς για αυτή τη διάσταση (εκτός πινάκων κατασκευαστή). Βάλε μεγαλύτερο στόμιο ή περισσότερα στόμια.')+'</div>';
  if(u.wOnly) L += ' → μήκος '+String(u.cm).replace(".",",")+' cm';
  var g = u.g, nm = g.slot ? dSlotLab(g)+' '+String(g.Lm).replace('.',',')+' m' : g.L+'×'+g.H+' mm';
  return '<div style="margin-top:6px;padding:6px 8px;border-radius:8px;background:'+(u.ok?'#e7f6ec;color:#0d4a22':'#fff1e0;color:#5a3200')+'"><b>Το δικό σου '+L+': '+(u.ok?'✅ δουλεύει':'⚠️ δεν προτείνεται')+'</b> ('+esc(nm)+')<br><span class="small">'+(g.slot ? dF0(g.vm)+' m³/h ανά m' : g.t==="fx" ? dF0(g.qm)+' m³/h ανά m' : dF1(g.vk)+' m/s')+' · ρίψη ~'+dF1(g.x)+' m · '+dNCTxt(g)+' · ~'+dF0(g.dp)+' Pa'+(u.why.length?'<br>'+u.why.map(esc).join('<br>'):'')+(!g.slot && g.L > 1199 ? '<br>πάνω από 1,2 m: κουτί με 2 λαιμούς':'')+'</span></div>'; }
function dSlotLim(){ return ADPI.slot; }
// επιλογή: LwA ≤ όριο, ρίψη μέσα στο [0,7–1,0] × απόσταση· το μικρότερο στόμιο που τα πετυχαίνει (= ρίψη πιο κοντά στον τοίχο)
function dGrilleFit(q, gh, ncMax, depth, t){ t = t || dCurGT();
  var S = (t === "fx" || (t === "c45" && DSt.gt === "fx")) ? DUCT_GL : t === "dvc" ? DUCT_GDVC : DUCT_GW, L = [];
  S.forEach(function(g){ if(gh && (t === "dvc" ? g[1] !== gh : g[1] > gh)) return; var c = dGEval(t, g[0], g[1], q); if(c && !c.lo && c.nc <= ncMax) L.push(c); });
  if(!L.length) return null; L.sort(function(a,b){ return a.L*a.H - b.L*b.H; });
  if(!(depth > 0)) return L[0];
  var ok = L.filter(function(c){ return c.x >= ADPI.wall[0]*depth && c.x <= ADPI.wall[1]*depth; }); if(ok.length){ ok[0].thr = true; return ok[0]; }
  var under = L.filter(function(c){ return c.x <= ADPI.wall[1]*depth; }); if(under.length) return under[0]; // καλύτερα να μη φτάνει, παρά να χτυπά τον τοίχο
  return L.slice().sort(function(a,b){ return a.x - b.x; })[0]; }

// ---------- Σλοτ: Αερογραμμή «S» (SLB-N), 1–4 σχισμές – τιμές από τον υπολογιστή SELAIR της Αερογραμμής ----------
// Ανά μέτρο σλοτ · προσαγωγή 14 °C σε χώρο 26 °C · οριζόντια εκτόξευση κατά μήκος του ταβανιού.
// Ωφέλιμη διατομή 0,0197 m² ανά μέτρο και σχισμή (ταχύτητα = αέρας / διατομή, όπως δείχνει το SELAIR).
var AG_AKM = 0.0197, SLOT_SEC = 1.0;
var AG_LW = { // dB(A) ανά μέτρο σλοτ, προσαγωγή: m³/h ανά m → dB(A)
 1:{q:[100,150,200,250,300,400,500], l:[13.2,24.6,32.6,38.9,44,52,58.3]},
 2:{q:[150,200,250,300,400,500], l:[11.7,19.8,26,31.2,39.2,45.5]},
 3:{q:[150,200,300,400,500,600,800], l:[7.6,15.7,27,35.1,41.3,46.4,54.5]},
 4:{q:[150,200,300,400,500,600,800], l:[6,14,25.4,33.4,39.7,44.8,52.8]}};
var AG_LWR = { // επιστροφή (SELAIR «SLOT επιστροφής»)
 1:{q:[100,200,300,400,600], l:[4.2,23.6,35,43,54.4]},
 2:{q:[200,300,400,600], l:[9.9,20.4,27.8,38.2]},
 3:{q:[200,300,400,600], l:[6.1,16.6,24,34.4]},
 4:{q:[200,300,400,600], l:[4.6,15.1,22.5,32.9]}};
// πτώση πίεσης ανά ταχύτητα σχισμής (ίδια σε όλα τα πλήθη σχισμών και στην επιστροφή)
var AG_DP = {v:[0,0.35,0.47,0.53,0.71,0.94,1.06,1.41,1.76,2.12,2.35,2.82,3.53,4.23,5.64,7.05,8.46], p:[0,1.2,1.8,2.2,3.2,4.9,5.8,8.6,11.8,15.3,17.7,22.9,31.4,40.6,60.9,83.4,107.9]};
// ρίψη: απόσταση όπου η ταχύτητα της φλέβας στο ταβάνι πέφτει στα 0,25 m/s (SELAIR, ψύξη 14/26 °C) – εξαρτάται μόνο από την ταχύτητα σχισμής
var AG_X = {v:[0.53,0.71,0.94,1.06,1.41,1.76,2.12,2.35,2.82,3.53,4.23,5.64], x:[3.24,3.66,4.51,4.93,5.77,7.04,7.88,8.3,9.57,10.84,12.52,13.79]};
var SLOT_ORDER = [[1,1],[2,1],[3,1],[4,1]];
function dInch(w){ return ''; }
function dSlotMm(w){ return 0; }
function dLogLin(xs, ys, x){ return dLin(xs.map(dLog), ys, dLog(x)); }
// o = {vmax (m/s στον λαιμό), vd (mm ψευδοροφής)}
function dSlotEval(q, n, w, Lm, ret, o){ o = o || {}; Lm = Math.round(Lm*100)/100; if(Lm < 0.5 || !AG_LW[n]) return null;
  var T = (ret ? AG_LWR : AG_LW)[n], qm = q/Lm, v = qm/3600/(AG_AKM*n); if(qm > T.q[T.q.length-1]*1.02) return null;
  var lt = qm < T.q[0], lw = lt ? T.l[0] : dLogLin(T.q, T.l, Math.min(qm, T.q[T.q.length-1]));
  lw += 10*dLog(Lm); // ανά μέτρο → όλο το μήκος (οι ηχητικές ισχύεις προστίθενται)
  var dp = dLin(AG_DP.v, AG_DP.p, Math.min(v, 8.46)), lo = !ret && v < AG_X.v[0], x = ret ? 0 : dClampLin(AG_X.v, AG_X.x, v);
  var k = Math.max(1, Math.ceil(Lm - 0.01)), qn = q/k, D = null; // λαιμοί στο πλάι του πλένουμ, ≥ 1 ανά μέτρο (Αερογραμμή SLB-N)
  for(var i=0;i<DUCT_D.flex.length;i++){ var Dd = DUCT_D.flex[i]; if(qn/3600/(Math.PI*Dd*Dd/4e6) <= (o.vmax || 3.0)){ D = Dd; break; } } if(!D) D = DUCT_D.flex[DUCT_D.flex.length-1];
  var vn = qn/3600/(Math.PI*D*D/4e6), hok = !(o.vd > 0) || D + 100 <= o.vd, vok = !(o.vmax > 0) || vn <= o.vmax;
  return {slot:true, n:n, w:1, Lm:Lm, k:k, u:Math.max(1, Math.ceil(Lm/2.5 - 0.01)), D:D, vn:vn, hok:hok, sc:(hok?2:0)+(vok?1:0), okv:hok && vok, ret:!!ret,
    vk:v, vm:qm, nc:lw, lt15:lt || lw < KLW_MIN, dp:dp, x:x, lo:lo}; }
function dSlotFitNW(q, n, w, ncMax, depth, ret, o){ var ok = [];
  for(var L = 0.5; L <= 9.0 + 1e-6; L += 0.25){ var e = dSlotEval(q, n, w, L, ret, o); if(e && !e.lo && e.nc <= ncMax) ok.push(e); }
  if(!ok.length) return null; if(ret || !(depth > 0)) return ok[0];
  var f = ok.filter(function(e){ return e.x >= ADPI.slot[0]*depth && e.x <= ADPI.slot[1]*depth; }); if(f.length){ f[0].thr = true; return f[0]; }
  var u = ok.filter(function(e){ return e.x <= ADPI.slot[1]*depth; }); return u.length ? u[0] : ok.reduce(function(a,b){ return b.x < a.x ? b : a; }); }
function dSlotAuto(q, nct, dep, cap, ret, o){ var all = [];
  for(var i=0;i<SLOT_ORDER.length;i++) for(var L = 0.5; L <= 9.0 + 1e-6; L += 0.25){ var e = dSlotEval(q, SLOT_ORDER[i][0], 1, L, ret, o); if(!e || e.lo || e.nc > nct) continue;
    e.thr = ret || !(dep > 0) || (e.x >= ADPI.slot[0]*dep && e.x <= ADPI.slot[1]*dep); e.under = !(dep > 0) || e.x <= ADPI.slot[1]*dep; e.oi = i; all.push(e); }
  if(!all.length) return null;
  var inCap = all.filter(function(e){ return e.Lm <= cap + 0.01; }), pool = inCap.length ? inCap : all.slice().sort(function(a,b){ return a.Lm - b.Lm; }).slice(0, 1);
  var tests = [function(e){ return e.sc === 3 && e.thr; }, function(e){ return e.hok && e.thr; }, function(e){ return e.thr; }, function(e){ return e.sc === 3 && e.under; }, function(e){ return e.hok && e.under; }, function(e){ return e.under; }, function(){ return true; }];
  for(var t=0;t<tests.length;t++){ var c = pool.filter(tests[t]); if(c.length) return c.sort(function(a,b){ return (a.Lm - b.Lm) || (a.oi - b.oi); })[0]; }
  return pool[0]; }
function dSlotLab(g){ return g.n+' σχισμ'+(g.n>1?'ές':'ή')+' «S»'; }
function dLab(g){ return g.slot ? 'σλοτ '+dSlotLab(g)+' '+String(g.Lm).replace(".", ",")+' m' : g.L+'×'+g.H+' mm'; }
function dNCTxt(g){ return (g.lt15 || g.nc < KLW_MIN ? 'LwA <20 dB(A)' : 'LwA '+Math.round(g.nc)+' dB(A)'); }

// ---------- Γρίλια επιστροφής: KOOLAIR 31-45 (λάμες 45°) ως επιστροφή + φίλτρο ----------
var DUCT_RG = [[300,150],[400,150],[400,200],[500,200],[600,200],[500,250],[600,250],[600,300],[800,300],[600,400],[800,400],[1000,400],[800,500],[1000,500],[1200,500],[1200,600]];
// φίλτρο G4 1″ (Airclean, pleated panel): καθαρό 25/30/55/75/87 Pa σε 1,25/1,5/2,0/2,5/3,0 m/s – ταχύτητα στην ονομαστική πρόσοψη
function dFilt(v){ return dClampLin([0,1.25,1.5,2.0,2.5,3.0], [0,25,30,55,75,87], v); }
// ταχύτητα στο φίλτρο ≤ 1,5 m/s → καθαρό φίλτρο ≤ 30 Pa, ώστε να μένει περιθώριο για τη σκόνη
function dRetEval(Lmm, Hmm, q){ var A = Lmm*Hmm/1e6, Ak = dKr("ret", Math.min(A, 0.30))*A, e = dKEval("ret", Math.min(Ak, KM.ret.ak[1]), q*Math.min(1, KM.ret.ak[1]/Ak)); if(!e) return null;
  if(Ak > KM.ret.ak[1]) e.nc += 10*dLog(Ak/KM.ret.ak[1]); // μεγαλύτερη από τον πίνακα: ίδια ταχύτητα, περισσότερη επιφάνεια
  var vface = q/3600/A; return {L:Lmm, H:Hmm, vk:e.vk, v:vface, nc:e.nc, lt15:e.nc < KLW_MIN, gdp:e.dp, df:dFilt(vface), fok:vface <= 1.5}; }
function dRetG(Q, ncMax){ ncMax = ncMax || 35;
  for(var n=1;n<=3;n++){ var rg = null; DUCT_RG.forEach(function(g){ var e = dRetEval(g[0], g[1], Q/n); if(!e || !e.fok || e.nc + dNCn(n) > ncMax) return; if(!rg || g[0]*g[1] < rg.L*rg.H) rg = e; });
    if(rg){ rg.n = n; rg.nc += dNCn(n); rg.dp = rg.gdp + rg.df; return rg; } }
  for(var n2=1;n2<=3;n2++){ var r2 = null; DUCT_RG.forEach(function(g){ var e = dRetEval(g[0], g[1], Q/n2); if(!e || !e.fok) return; if(!r2 || e.nc < r2.nc) r2 = e; }); if(r2){ r2.n = n2; r2.nc += dNCn(n2); r2.dp = r2.gdp + r2.df; return r2; } }
  return null; }

// ---------- Τοπικές απώλειες (σε πιέσεις ταχύτητας pd) ----------
// καμπύλη 90° εύκαμπτου, «φυσικό τέντωμα», μετρήσεις LBNL (Abushakra, Walker, Sherman 2002): Φ150 1,18 · Φ200 2,85 · Φ250 1,73
function dKbFlex(D){ return D <= 150 ? 1.18 : D <= 203 ? 2.85 : 1.73; }
var LEN_DEF = 6; // όταν δεν δίνεται μήκος: 6 m εύκαμπτο (συντηρητικά για κατοικία, ώστε να μη φαίνεται μικρότερη η πίεση)
var K_ENTRY = 0.5;  // είσοδος από το πλένουμ της μονάδας στον αγωγό (ακμή χωρίς στρογγύλεμα)
var K_BOX = 1.0;    // είσοδος αγωγού σε κουτί στομίου (LBNL: «boot» χωρίς στόμιο K ≈ 1,0)
var SLOT_NCT = {}; Object.keys(DUCT_RT).forEach(function(k){ SLOT_NCT[k] = DUCT_RT[k].lw; }); // όριο LwA ανά χρήση (ίδιο για όλα τα στόμια)
var DSt = (function(){ try{ return JSON.parse(localStorage.getItem("vl_duct")||"null") || null; }catch(e){ return null; } })() ||
  {b:"", m:"", q:"", e:"", emax:"", h:"2.7", gc:"10", vd:"30", gh:"", t:"flex", n:"3", ret:"0", rows:[]};
if(DSt.src === undefined){ DSt.src = ""; DSt.ch = ""; DSt.gt = ""; DSt.md = ""; DSt.ed = 0; } if(DSt.md === undefined) DSt.md = ""; if(/^s\d$/.test(DSt.gt||"")){ DSt.gt = "slot"; DSt.gcat = "slot"; } if(!DSt.sr) DSt.sr = "0"; if(!DSt.tr) DSt.tr = {rt:"shop", L:"", hf:"3", n:"", W:"", sd:"1"}; if(!DSt.sp) DSt.sp = {rt:"liv", m2:"", L:"", W:"", u:"1", n:"", len:"", bn:"2"};
// προεπιλογές: ο χρήστης δίνει μόνο μηχάνημα και χώρο – τα υπόλοιπα αλλάζουν με «αλλαγή»
function dDef(){ if(!DSt.src) DSt.src = "m"; if(!DSt.ch){ DSt.ch = "flex"; DSt.t = "flex"; } if(!DSt.gt){ DSt.gt = "fx"; DSt.gcat = "lin"; } if(!DSt.scon) DSt.scon = "f"; if(!DSt.md) DSt.md = "one"; }
dDef();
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
function dRows(){ var n = Math.max(1, Math.min(12, parseInt(DSt.n)||1)); while(DSt.rows.length < n) DSt.rows.push({rt:DSt.rows.length?"bed":"liv", m2:"", dep:"", len:"", bn:"2"}); DSt.rows.length = n; return DSt.rows; }
function ductForm(){
  var B = dBrands(), U = DSt.b && DSt.b!=="_" ? dUnits(DSt.b) : [], rows = dRows();
  var o = function(v, t, s){ return '<option value="'+esc(v)+'"'+(s?' selected':'')+'>'+esc(t)+'</option>'; };
  var chip = function(k, v, t, sel){ return '<button type="button" class="dchip'+(sel?' on':'')+'" data-dch="'+k+':'+v+'">'+t+'</button>'; };
  var step = function(n, title, done, sum, body){ return '<div class="dstep'+(done?' done':'')+'"><div class="dsth"><span class="dstn">'+(done?'✓':n)+'</span><b>'+title+'</b>'+(done?'<span class="dsts">'+sum+'</span><button type="button" class="dedit" data-dch="edit:'+n+'">αλλαγή</button>':'')+'</div>'+(done?'':'<div class="dstb">'+body+'</div>')+'</div>'; };
  var h = '<div class="pcalcw" id="dcw"><div class="lbl">🌀 Υπολογισμός καναλιών καναλάτου</div>';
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
  var ceilOk = true, posOk = DSt.ch !== "flex" || DSt.scon === "f" || (DSt.scon === "v" && ceilOk);
  var s3done = gtOk && slOk && posOk && DSt.ed !== 3;
  var b3 = '<div class="dchips">'+chip("gcat","lin","Γραμμικό", lin)+(DSt.ch==="flex"?chip("gcat","slot","Σλοτ", sl):'')+'</div>';
  if(lin) b3 += '<div class="small" style="margin-top:6px">Τι πτερύγια;</div><div class="dchips">'+chip("gt","fx","Σταθερά", DSt.gt==="fx")+chip("gt","p1","Π1Π", DSt.gt==="p1")+chip("gt","dd","Π2Π", DSt.gt==="dd")+'</div>';
  if(DSt.ch === "flex" && DSt.gt) b3 += '<div class="small" style="margin-top:6px">Πού μπαίνει το στόμιο;</div><div class="dchips">'+chip("scon","f","Μετωπικά – στον τοίχο/φάλτσο, κάτω από το ταβάνι", DSt.scon==="f")+chip("scon","v","Στο ταβάνι – πρόσωπο με το ταβάνι", DSt.scon==="v")+'</div>'+(DSt.scon==="v" && DSt.gt!=="slot" ? '<div class="small" style="margin-top:6px">Στο ταβάνι '+(DSt.gt==="fx"?'το γραμμικό μπαίνει με λάμες 45°':'τα πτερύγια γυρίζουν στις 45° προς τον χώρο')+', για να «κολλήσει» ο αέρας στο ταβάνι. Υπολογίζεται με τον πίνακα KOOLAIR 31-45 (στόμιο ταβανιού 45°).</div>' : '');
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
      '<label>&nbsp;</label></div>'+
      '<details class="dmore" id="d_opt"'+((SP.n||SP.len||SP.gl||SP.gw||(SP.u&&SP.u!=="1"))?' open':'')+'><summary>Προαιρετικά: πόσα στόμια, μήκη, δικό σου στόμιο</summary>'+
      '<div class="row4"><label>'+(DSt.gt==="slot"?'Πόσα σλοτ θέλεις στον χώρο':'Πόσα στόμια')+'<input data-sp="n" class="dv" inputmode="numeric" value="'+esc(SP.n)+'" placeholder="κενό = αυτόματα"></label><label>&nbsp;</label></div>'+
      '<div class="row4"><label>'+(DSt.gt==="slot"?'Μήκος εύκαμπτου από το μηχάνημα ως κάθε σλοτ (m)':'Μήκος εύκαμπτου από το μηχάνημα ως κάθε στόμιο (m)')+'<input data-sp="len" class="dv" inputmode="decimal" value="'+esc(SP.len)+'" placeholder="αν δεν ξέρεις, άσ\'το κενό"></label>'+
      (DSt.md==="pro"?'<label>Πόσα ίδια μηχανήματα<input data-sp="u" class="dv" inputmode="numeric" value="'+esc(SP.u)+'"></label>':'<label>&nbsp;</label>')+'</div>'+
      '<div class="small" style="margin-top:6px"><b>Έχεις δικό σου στόμιο στο μυαλό;</b> Γράψε μήκος, '+(DSt.gt==="slot"?'σχισμές':'ύψος')+' ή και τα δύο – σου λέω αν δουλεύει και, αν λείπει το ένα, το βρίσκω εγώ.</div>'+
      '<div class="row4"><label>'+(DSt.gt==="slot"?'Μήκος σλοτ (cm)':'Μήκος στομίου (cm)')+'<input data-sp="gl" class="dv" inputmode="decimal" value="'+esc(SP.gl||"")+'" placeholder="π.χ. '+(DSt.gt==="slot"?'150':'100')+'"></label>'+
      '<label>'+(DSt.gt==="slot"?'Σχισμές (1–4)':'Ύψος στομίου (mm)')+'<input data-sp="gw" class="dv" inputmode="numeric" value="'+esc(SP.gw||"")+'" placeholder="π.χ. '+(DSt.gt==="slot"?'2':'150')+'"></label></div></details></div>';
  } else
  { b4 += '<div class="row4"><label>Πόσα στόμια (δωμάτια)<input id="d_n" class="dv" inputmode="numeric" value="'+esc(DSt.n)+'"></label><label>&nbsp;</label></div>'; rows.forEach(function(r, i){
    b4 += '<div class="dcrow"><div class="small"><b>Στόμιο '+(i+1)+'</b></div><div class="row4"><label>Χώρος<select data-dr="'+i+'" data-dk="rt" class="dv">'+Object.keys(DUCT_RT).map(function(k){ return o(k, DUCT_RT[k].n, k===r.rt); }).join("")+'</select></label>'+
      '<label>m² χώρου<input data-dr="'+i+'" data-dk="m2" class="dv" inputmode="decimal" value="'+esc(r.m2)+'" placeholder="π.χ. 14"></label></div>'+
      '<div class="row4"><label>Μέχρι απέναντι τοίχο (m)<input data-dr="'+i+'" data-dk="dep" class="dv" inputmode="decimal" value="'+esc(r.dep)+'" placeholder="π.χ. 4"></label><label>&nbsp;</label></div>'+
      '<details class="dmore"'+((r.len||r.gl||r.gw)?' open':'')+'><summary>Προαιρετικά: μήκος εύκαμπτου, δικό σου στόμιο</summary>'+
      '<div class="row4"><label>'+(DSt.gt==="slot"?'Εύκαμπτο ως το σλοτ (m)':'Εύκαμπτο ως το στόμιο (m)')+'<input data-dr="'+i+'" data-dk="len" class="dv" inputmode="decimal" value="'+esc(r.len)+'" placeholder="κενό = 6 m"></label><label>&nbsp;</label></div>'+
      '<div class="row4"><label>'+(DSt.gt==="slot"?'Δικό σου σλοτ: μήκος (cm)':'Δικό σου στόμιο: μήκος (cm)')+'<input data-dr="'+i+'" data-dk="gl" class="dv" inputmode="decimal" value="'+esc(r.gl||"")+'" placeholder="προαιρετικό"></label><label>'+(DSt.gt==="slot"?'σχισμές (1–4)':'ύψος (mm)')+'<input data-dr="'+i+'" data-dk="gw" class="dv" inputmode="numeric" value="'+esc(r.gw||"")+'" placeholder="προαιρετικό"></label></div></details>'+
      '</div>';
  }); }
    if(DSt.ch === "flex") b4 += '<details class="dmore"><summary>⚙️ Ψευδοροφή '+esc(DSt.vd)+' cm · επιστροφή '+(DSt.ret==="0"?'με γρίλια δίπλα στο μηχάνημα':'με κανάλι')+' (αλλαγή)</summary>'+
      '<div class="row4"><label>Ελεύθερο κενό ψευδοροφής (cm)<input id="d_vd" class="dv" inputmode="decimal" value="'+esc(DSt.vd)+'"></label><label>&nbsp;</label></div>'+
      (DSt.sr==="1" && sl ? '' : '<div class="row4"><label>Επιστροφή<select id="d_rt" class="dv">'+o("0","Γρίλια δίπλα στο μηχάνημα",DSt.ret==="0")+o("1","Με κανάλι επιστροφής",DSt.ret!=="0")+'</select></label>'+(DSt.ret!=="0" ? '<label>Μήκος (m)<input id="d_rl" class="dv" inputmode="decimal" value="'+esc(DSt.ret)+'"></label>' : '<label>&nbsp;</label>')+'</div>')+'</details>';
  }
  h += step(4, DSt.ch==="exp" ? "Αγωγός & στόμια" : "Χώρος", false, "", b4);
  h += '<div id="d_o"></div><div style="margin-top:8px"><button class="btn" id="d_reset" type="button">🗑️ Νέος υπολογισμός</button></div></div>';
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
   '<label>Τύπος<select id="k_ty" class="kv"><option value="sup"'+(C.ty==="sup"?' selected':'')+'>Π2Π προσαγωγή (διπλής σειράς)</option><option value="p1"'+(C.ty==="p1"?' selected':'')+'>Π1Π προσαγωγή (μονής σειράς)</option><option value="fx"'+(C.ty==="fx"?' selected':'')+'>Γραμμικό τοίχου (λάμες 0°) – προσαγωγή</option><option value="c45"'+(C.ty==="c45"?' selected':'')+'>Γραμμικό ταβανιού (λάμες 45°) – προσαγωγή</option><option value="ret"'+(C.ty==="ret"?' selected':'')+'>Επιστροφή (γρίλια)</option>'+SLOT_ORDER.map(function(c){ var k = c[0]+"_"+c[1]; return '<option value="s'+k+'"'+(C.ty==="s"+k?' selected':'')+'>Σλοτ «S» '+c[0]+' σχισμ. – προσαγωγή</option><option value="r'+k+'"'+(C.ty==="r"+k?' selected':'')+'>Σλοτ «S» '+c[0]+' σχισμ. – επιστροφή</option>'; }).join("")+'</select></label></div>'+
   '<div class="row4"><label>Χώρος<select id="k_rt" class="kv">'+Object.keys(DUCT_RT).map(function(k){ return '<option value="'+k+'"'+(k===C.rt?' selected':'')+'>'+esc(DUCT_RT[k].n)+'</option>'; }).join("")+'</select></label>'+
   '<label>Μέχρι απέναντι τοίχο (m)<input id="k_dep" class="kv" inputmode="decimal" value="'+esc(C.dep)+'" placeholder="προαιρετικό"></label></div>'+
   '<div class="row4"><label>Κανάλι Φ (mm)<input id="k_d" class="kv" inputmode="decimal" value="'+esc(C.d)+'" placeholder="προαιρετικό"></label>'+
   '<label>Μήκος καναλιού (m)<input id="k_len" class="kv" inputmode="decimal" value="'+esc(C.len)+'" placeholder="προαιρετικό"></label></div>'+
   '<div id="k_o"></div></details>';
  return hc;
}
function ductCheck(){
  var O = document.getElementById("k_o"); if(!O) return; if(DSt.ck && /^[sr][12]_(1\.5|2|2\.5|3)$/.test(DSt.ck.ty || "")) DSt.ck.ty = DSt.ck.ty.replace(/_.*/, "_1");
  var C = DSt.ck, Q = dNum(C.q), P = dNum(C.p), L = dNum(C.L), H = dNum(C.H), n = Math.max(1, parseInt(C.n)||1);
  var f1 = function(x){ return (Math.round(x*10)/10).toLocaleString("el-GR"); }, f0 = function(x){ return String(Math.round(x)); };
  var isS = /^[sr]\d_/.test(C.ty||"");
  if(!(Q > 0) || !(L > 0) || (!isS && !(H > 0))){ O.innerHTML = '<div class="small">Γράψε αέρα και διαστάσεις στομίου'+(isS?' (μήκος γραμμικού σε mm)':'')+'.</div>'; return; }
  var q = Q/n, rt = DUCT_RT[C.rt] || DUCT_RT.oth, out = [], bad = 0, warn = 0, dp = 0;
  var nct = (rt.lw || 35) - dNCn(n), dpt = dNum(C.dep), e = null, ncl = function(z){ return z.lt15 || z.nc < KLW_MIN ? 'κάτω από 20 dB(A)' : f0(z.nc)+' dB(A)'; };
  var ncVerdict = function(z){ var tot = {nc:z.nc + dNCn(n), lt15:z.lt15 && n === 1}, ov = tot.nc - (rt.lw||35); out.push('Θόρυβος (LwA) <b>'+ncl(tot)+'</b>'+(n>1?' (και τα '+n+' στόμια μαζί)':'')+' · όριο για '+esc(rt.n.toLowerCase())+': '+(rt.lw||35)+' dB(A).');
    if(ov > 5){ bad++; out.push('❌ Θα ακούγεται: '+f0(ov)+' dB πάνω από το όριο.'); } else if(ov > 0.5){ warn++; out.push('⚠ Λίγο πάνω από το όριο ('+f0(ov)+' dB).'); } else out.push('✅ Ήσυχο για '+esc(rt.n.toLowerCase())+'.'); };
  var thrVerdict = function(z, lim){ if(!(dpt > 0) || !(z.x > 0)) return; if(z.x < lim[0]*dpt){ warn++; out.push('⚠ Ρίψη ~'+f1(z.x)+' m: ο αέρας δεν φτάνει ως το βάθος ('+f1(dpt)+' m).'); }
    else if(z.x > lim[1]*dpt){ warn++; out.push('⚠ Ρίψη ~'+f1(z.x)+' m: μεγαλύτερη από την απόσταση '+f1(dpt)+' m – ο κρύος αέρας χτυπά τον απέναντι τοίχο και πέφτει πάνω στους ανθρώπους.'); } else out.push('✅ Ρίψη ~'+f1(z.x)+' m: φτάνει ως το βάθος χωρίς να χτυπά τον τοίχο.'); };
  var outT = function(){ out.push('ℹ️ Έξω από τα όρια του πίνακα KOOLAIR – δεν δίνω νούμερο.'); };
  if(isS){ var nw = C.ty.slice(1).split("_"), ns = +nw[0], rr = C.ty[0]==="r", Lm = Math.round(L/10)/100;
    e = dSlotEval(q, ns, 1, Lm, rr, {});
    if(!e || e.lo){ bad++; out.push(e ? 'ℹ️ Πολύ λίγος αέρας για αυτό το σλοτ: η φλέβα δεν κρατιέται στο ταβάνι (κάτω από 0,5 m/s στη σχισμή).' : '❌ Πάρα πολύς αέρας για σλοτ «S» '+ns+' σχισμ., '+String(Lm).replace('.',',')+' m – έξω από τον υπολογιστή της Αερογραμμής. Μακρύτερο σλοτ ή περισσότερες σχισμές.'); e = null; }
    else { dp += e.dp; out.push('Ταχύτητα στη σχισμή <b>'+f1(e.vk)+' m/s</b> · '+f0(e.vm)+' m³/h ανά m · πίεση ~'+f0(e.dp)+' Pa'+(rr?'':' · ρίψη ~<b>'+f1(e.x)+' m</b>'));
      ncVerdict(e); if(e.nc > nct){ var sug = dSlotAuto(q, nct, 0, 99, rr, {}); if(sug) out.push('Πρόταση: <b>'+dLab(sug)+'</b> → '+ncl(sug)+'.'); }
      if(!rr) thrVerdict(e, ADPI.slot); }
  } else if(C.ty === "ret"){
    e = dRetEval(L, H, q);
    if(!e){ bad++; out.push('❌ Πολύ μικρή γρίλια για τόσο αέρα (πάνω από τα όρια του πίνακα KOOLAIR).'); }
    else { dp += e.gdp; out.push('Ταχύτητα <b>'+f1(e.vk)+' m/s</b> · πίεση γρίλιας ~'+f0(e.gdp)+' Pa (KOOLAIR 31-45, λάμες 45°).'); ncVerdict(e);
      out.push('Αν έχει φίλτρο G4: πρόσοψη '+f1(e.v)+' m/s → καθαρό φίλτρο ~'+f0(e.df)+' Pa ακόμα'+(e.v > 1.5 ? ' – πάνω από 1,5 m/s το φίλτρο «τρώει» πολλή στατική· μεγαλύτερη γρίλια.' : '.')); }
  } else {
    var t = C.ty==="p1" ? "p1" : C.ty==="fx" ? "fx" : C.ty==="c45" ? "c45" : "dd";
    e = dGEval(t, L, H, q);
    if(!e){ bad++; out.push('❌ Πάρα πολύς αέρας για το στόμιο – έξω από τον πίνακα KOOLAIR ('+KM[t].n+').'); }
    else { dp += e.dp; out.push((e.qm ? 'Αέρας <b>'+f0(e.qm)+' m³/h ανά m</b> · ' : '')+'Ταχύτητα <b>'+f1(e.vk)+' m/s</b> · ρίψη ~<b>'+f1(e.x)+' m</b> · πίεση ~'+f0(e.dp)+' Pa');
      if(e.lo) out.push('ℹ️ Πολύ λίγος αέρας για αυτό το στόμιο (κάτω από τον πίνακα KOOLAIR): ο κρύος αέρας πέφτει κοντά στο στόμιο.');
      ncVerdict(e); if(e.nc > nct){ var g = dGrilleFit(q, 0, nct, dpt||0, t); if(g) out.push('Πρόταση: <b>'+dLab(g)+'</b> → '+ncl(g)+', ρίψη ~'+f1(g.x)+' m.'); }
      thrVerdict(e, ADPI.wall); }
  }
  var D = dNum(C.d), len = dNum(C.len) || 0;
  if(D > 0){ var F = dFric(q, D, 3.0), dd = F.R*len + 2*dKbFlex(D)*F.pd + K_ENTRY*F.pd + (isS ? 0 : K_BOX*F.pd); dp += dd;
    out.push('Κανάλι Φ'+f0(D)+': ταχύτητα <b>'+f1(F.v)+' m/s</b>, τριβή '+f1(F.R)+' Pa/m'+' · απώλεια ~'+f0(dd)+' Pa'+(len?' στα '+f1(len)+' m':'')+' (εύκαμπτο τεντωμένο, 2 καμπύλες, είσοδος'+(isS?'':', κουτί στομίου')+').');
    var sug = null; for(var i=0;i<DUCT_D.flex.length;i++){ var F2 = dFric(q, DUCT_D.flex[i], 3.0); if(F2.v <= rt.v && F2.R <= 1.0){ sug = DUCT_D.flex[i]; break; } }
    if(F.v > rt.v + 1){ bad++; out.push('❌ Το κανάλι είναι μικρό: θα σφυρίζει. Βάλε Φ'+(sug||"μεγαλύτερο")+'.'); } else if(F.v > rt.v){ warn++; out.push('⚠ Το κανάλι είναι λίγο μικρό για '+esc(rt.n.toLowerCase())+' (όριο '+f1(rt.v)+' m/s)'+(sug?' – ιδανικά Φ'+sug:'')+'.'); } }
  if(P > 0 && e){ out.push('Χρειάζονται ~<b>'+f0(dp)+' Pa</b> '+(D>0?'(στόμιο + κανάλι)':'(μόνο το στόμιο)')+' · έχεις '+f0(P)+' Pa.');
    if(dp > P){ bad++; out.push('❌ Δεν φτάνει η στατική: ο αέρας θα βγαίνει λιγότερος από '+f0(Q)+' m³/h. Ανέβασε τη στατική της μονάδας ή μεγάλωσε στόμιο/κανάλι.'); }
    else if(P - dp > 40){ warn++; out.push('⚠ Περισσεύει πολλή στατική ('+f0(P-dp)+' Pa): θα βγαίνει περισσότερος αέρας και θόρυβος από όσο υπολογίζεις. Χαμήλωσε τη ρύθμιση στατικής αν γίνεται.'); }
    else out.push('✅ Η στατική φτάνει.'); }
  var head = bad ? '<div class="plnote" style="background:#ffd9d9;color:#5a0000">❌ Όχι όπως είναι – δες παρακάτω.</div>' : warn ? '<div class="plnote">⚠ Δουλεύει, με επιφυλάξεις.</div>' : '<div class="plnote" style="background:#d9f7e6;color:#053d22">✅ Θα δουλέψει σωστά και ήσυχα.</div>';
  O.innerHTML = head + '<div class="small" style="line-height:1.6">'+out.join("<br>")+(n>1?'<br>Υπολογισμός ανά στόμιο: '+f0(q)+' m³/h.':'')+'</div>'+
    '<div class="small" style="margin-top:6px">Υπολογισμός από τους πίνακες KOOLAIR: Π2Π = 20-DH, Π1Π = 20-SH, γραμμικό τοίχου = 31-1, γραμμικό ταβανιού = 31-45, σλοτ = Αερογραμμή «S» (υπολογιστής SELAIR), επιστροφή = 31-45. Θόρυβος LwA σε dB(A) όπως στους καταλόγους· ρίψη σε ψύξη (ΔT −10 °C). Άλλη μάρκα με ίδια διάσταση δίνει κοντινά, όχι ίδια, νούμερα.</div>';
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
  // στόμια πάνω στον εμφανή αγωγό: KOOLAIR 21-DVC · ύψος στομίου ανάλογα με τη διάμετρο (H75: Φ160–400 · H125: Φ315–900 · H225: Φ630–1400)
  var gr = seg.map(function(sg){ var gh = sg.D >= 630 ? 225 : sg.D >= 315 ? 125 : 75; return {gh:gh, g:dGrilleFit(qo, gh, (rt.lw||35) - dNCn(N), dep || 0, "dvc")}; }); // στόμιο πάνω σε εμφανή αγωγό: ρίψη −30% (Price)
  // συστολές
  var red = []; for(var k3=1;k3<seg.length;k3++) if(seg[k3].D < seg[k3-1].D) red.push({after:k3, at:(k3-0.5)*sp, from:seg[k3-1].D, to:seg[k3].D});
  // πίεση: τριβή + μετάβαση από μονάδα + συστολές + τελευταίο στόμιο
  var fr = 0; seg.forEach(function(sg){ fr += sg.F.R*(sg.to - sg.from); });
  var last = gr[gr.length-1].g, dp = fr + K_ENTRY*seg[0].F.pd + red.length*0.05*seg[0].F.pd + (last ? last.dp : 0) + seg[seg.length-1].F.pd; // είσοδος + κωνικές συστολές (0,05·pd) + στροφή 90° προς το στόμιο (1·pd)
  var rg = dRetG(Q, (rt.lw||35) + 5);
  var rdp = rg ? rg.dp : 10, tot = dp + rdp;
  if(U) h += '<div class="small" style="margin-top:8px">Μονάδα: <b>'+esc(U.m)+'</b> · αέρας υψηλής <b>'+f0(Q)+' m³/h</b>'+(E.nom!=null?' · ονομαστική στατική <b>'+E.nom+' Pa</b>':'')+(E.max?' · μέγιστη <b>'+E.max+' Pa</b>':'')+'</div>';
  h += '<div class="plnote" style="background:#e6f0ff;color:#0b2a55"><b>'+N+' στόμια</b> των '+f0(qo)+' m³/h'+(two?' σε '+pos+' ζεύγη (ένα σε κάθε πλευρά)':'')+', ένα κάθε <b>'+f1(sp)+' m</b> – το πρώτο στα '+f1(sp/2)+' m από την αρχή του αγωγού, το τελευταίο '+f1(sp/2)+' m πριν από την τάπα.</div>';
  h += '<table class="dtab"><tr><th>Θέση</th><th>Αγωγός</th><th>Στόμιο</th></tr>';
  seg.forEach(function(sg, i){ var g = gr[i].g;
    h += '<tr><td><b>'+(i+1)+'</b> στα '+f1((i+0.5)*sp)+' m</td><td><b>Φ'+sg.D+'</b><br><span class="small">'+f0(sg.q)+' m³/h · '+f1(sg.F.v)+' m/s</span></td><td>'+(g ? (sg.nb>1?'2 × ':'')+'<b>'+dLab(g)+'</b><br><span class="small">ρίψη ~'+f1(g.x)+' m · '+dNCTxt(g)+' · ~'+f0(g.dp)+' Pa'+(g.df ? ' · πτερύγια '+String(g.df).replace('.',',')+'°' : '')+'</span>' : '<span class="plwarn">δεν χωράει αθόρυβο στόμιο στο Φ'+sg.D+' – περισσότερα στόμια</span>')+'</td></tr>'; });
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
  var gm = {}; gr.forEach(function(x, i){ if(x.g){ var k = dLab(x.g).replace(" mm",""); gm[k] = (gm[k]||0) + seg[i].nb; } });
  Object.keys(gm).forEach(function(k){ bom.push("Στόμιο διπλής εκτροπής για κυκλικό αγωγό (KOOLAIR 21-DVC ή ίδιου τύπου) "+k+" mm: "+gm[k]+" τεμ."); });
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
  h += '<div class="small" style="margin-top:6px">Αγωγός: ταχύτητα ≤ 4,5 m/s, τριβή ≤ 1 Pa/m (σπιράλ γαλβανιζέ). Στόμια KOOLAIR 21-DVC για κυκλικό αγωγό. Πηγές: '+DUCT_SRC.map(esc).join(" · ")+'</div>';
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
  vv += '<details class="note" style="margin-top:6px"><summary>⚙️ Πώς ρυθμίζω τη στατική στο μηχάνημα</summary><div class="small">'+
    (DSt.b && DSt.b!=="_" ? 'Για <b>'+esc(DSt.b)+'</b>: ' : 'Διάλεξε πρώτα μάρκα και μοντέλο από τη λίστα μονάδων πιο πάνω. ')+
    'Η ρύθμιση γίνεται με έναν από τους εξής τρόπους – ποιος ισχύει και με ποιον αριθμό ρύθμισης το γράφει το <b>manual εγκατάστασης του μοντέλου</b>, στην ενότητα «External static pressure (ESP) setting» / «Field settings» / «Function setting»:<br>'+
    '• από το ενσύρματο χειριστήριο, σε λειτουργία ρυθμίσεων εγκατάστασης (field / function setting),<br>'+
    '• με DIP switch ή βραχυκυκλωτήρα (jumper) στην πλακέτα της εσωτερικής,<br>'+
    '• σε μερικά μοντέλα με αυτόματη ρύθμιση αέρα (airflow auto‑adjust) που μετράει τη στατική του δικτύου – γίνεται με καθαρό φίλτρο και όλα τα στόμια ανοιχτά.<br>'+
    'Μετά τη ρύθμιση: μέτρα τον αέρα στα στόμια ή άκου για σφύριγμα. Μη βάζεις μεγαλύτερη στατική από όση χρειάζεται – αυξάνει θόρυβο και κατανάλωση.</div></details>';
  return vv;
}
// αποτελέσματα: φαίνονται μόνο τα βασικά· τα υπόλοιπα σε υπομενού που ανοίγουν με πάτημα
function dFold(O){
  [].slice.call(O.querySelectorAll(".psec")).forEach(function(sec){ var t = sec.querySelector(".pst"), b = sec.querySelector(".psb"); if(!t || !b) return;
    var d = document.createElement("details"); d.className = "psec"; if(/Συστολές/.test(t.textContent)) d.open = true;
    var sm = document.createElement("summary"); sm.className = "pst"; sm.innerHTML = t.innerHTML; d.appendChild(sm);
    var notes = [].slice.call(b.children).filter(function(n){ return n.classList && n.classList.contains("plnote"); }); d.appendChild(b);
    sec.parentNode.replaceChild(d, sec); notes.forEach(function(n){ d.parentNode.insertBefore(n, d); }); });
  var info = [].slice.call(O.children).filter(function(n){ return n.classList && n.classList.contains("small") && /^(Πηγές|Οι διαστάσεις|Αγωγός: ταχύτητα|Αλλαγές αέρα|Στόμια από|Σλοτ: Αερογραμμή|Υπολογισμός από|Μήκος εύκαμπτου)/.test(n.textContent.trim()); });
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
      // τα λιγότερα στόμια που: βγαίνουν ήσυχα (LwA, με +10·log(πλήθος) για πολλά στόμια), η ρίψη είναι μέσα στα όρια ADPI, το σλοτ χωράει στον τοίχο, το κανάλι χωράει στο κενό
      for(var nn=1; nn<=12; nn++){ var qa = Q/nn, ncn = (rtS.lw||35) - dNCn(nn*MU), gq = (DSt.gt==="slot") ? dSlotAuto(qa, ncn, dep0, La > 0 ? La/(nn*MU)*0.8 : 3*SLOT_SEC, false, {vmax:Math.min(rtS.v,3.5), vd:vda}) : dGrilleFit(qa, ghS, ncn, dep0);
        if(!gq || gq.nc > ncn || (dep0 > 0 && !gq.thr) || (gq.slot && La > 0 && gq.Lm > La/(nn*MU)*0.8 + 0.01)) continue;
        var fit = false; for(var k3=0;k3<DLa.length;k3++){ var F3 = dFric(qa, DLa[k3], epa); if(F3.v <= rtS.v && F3.R <= 1.0){ fit = !(vda > 0) || DLa[k3] + 30 <= vda; break; } }
        if(!fit && !gq.slot) continue; nU = nn; break; }
      if(!nU){ for(var nn2=1; nn2<=12; nn2++){ var ncn2 = (rtS.lw||35) - dNCn(nn2*MU), gq2 = (DSt.gt==="slot") ? dSlotAuto(Q/nn2, ncn2, 0, 99, false) : dGrilleFit(Q/nn2, ghS, ncn2, dep0); if(gq2 && gq2.nc <= ncn2){ nU = nn2; break; } } } if(!nU) nU = 12; }
    rows = []; for(var j=0;j<nU;j++) rows.push({rt:SP.rt, m2:"", dep:SP.W, len:SP.len, bn:"", gl:SP.gl, gw:SP.gw});
    SPinfo = {n:nU, auto:auto, A:(dNum(SP.L)||0)*(dNum(SP.W)||0), L:dNum(SP.L), rt:rtS};
  } else rows = dRows();
  var eps = DSt.t==="spiro" ? 0.09 : 3.0, DL = DUCT_D[DSt.t] || DUCT_D.flex, vd = dNum(DSt.vd)*10, gh = dNum(DSt.gh) || 0, Hc = dNum(DSt.h), gc = dNum(DSt.gc);
  var A = rows.map(function(r){ return dNum(r.m2); }), haveA = A.every(function(a){ return a > 0; }), SA = haveA ? A.reduce(function(s,a){ return s+a; },0) : 0;
  var res = rows.map(function(r, i){
    var qi = haveA ? Q*A[i]/SA : Q/rows.length, rt = DUCT_RT[r.rt] || DUCT_RT.oth, d = null;
    for(var k=0;k<DL.length;k++){ var F = dFric(qi, DL[k], eps); if(F.v <= rt.v && F.R <= 1.0){ d = {D:DL[k], F:F}; break; } }
    if(!d){ var Dx = DL[DL.length-1]; d = {D:Dx, F:dFric(qi, Dx, eps), big:true}; }
    d.n = 1;
    // δεν χωράει στο κενό (+30 mm μόνωση); μοιράζουμε σε 2–3 παράλληλα κανάλια που χωράνε
    if(vd > 0 && d.D + 30 > vd){ for(var nn=2; nn<=3 && d.n===1; nn++){ for(var k2=0;k2<DL.length;k2++){ if(DL[k2] + 30 > vd) break; var F2 = dFric(qi/nn, DL[k2], eps); if(F2.v <= rt.v && F2.R <= 1.0){ d = {D:DL[k2], F:F2, n:nn}; break; } } } if(d.n===1) d.nofit = true; }
    var lenIn = dNum(r.len) || 0, len = lenIn || LEN_DEF, bn = isNaN(parseInt(r.bn)) ? (DSt.t==="spiro" ? 0 : 2) : parseInt(r.bn), dep = dNum(r.dep) || 0;
    var g, two = null, rg2 = null, nIn = SPinfo ? SPinfo.n*MU : 1, nct = (rt.lw || 35) - dNCn(nIn); // πολλά στόμια στον ίδιο χώρο: +10·log(πλήθος)
    var spg = null, so = {vmax:Math.min(rt.v, 3.5), vd:vd};
    if(DSt.gt === "slot"){ var capS = (SPinfo && SPinfo.L > 0) ? Math.max(SLOT_SEC, SPinfo.L/(SPinfo.n*MU)*0.8) : 3*SLOT_SEC;
      if(DSt.sr === "1"){ // μισό προσαγωγή / μισό επιστροφή, ίδιο σλοτ
        for(var oi=0; oi<SLOT_ORDER.length && !g; oi++){ var n3 = SLOT_ORDER[oi][0], w3 = SLOT_ORDER[oi][1], a1 = dSlotFitNW(qi, n3, w3, nct, dep, false, so), a2 = dSlotFitNW(qi, n3, w3, nct, 0, true, so); if(!a1 || !a2) continue; var Lh = Math.max(a1.Lm, a2.Lm); if(2*Lh <= capS + 0.01 || oi === SLOT_ORDER.length-1){ g = dSlotEval(qi, n3, w3, Lh, false, so); rg2 = dSlotEval(qi, n3, w3, Lh, true, so); } } }
      else g = dSlotAuto(qi, nct, dep, capS, false, so);
      if(g){ spg = g.k; d = {D:g.D, F:dFric(qi/g.k, g.D, eps), n:g.k}; } } // ένα εύκαμπτο ίδιας διαμέτρου με τον λαιμό σε κάθε λαιμό (τεμάχιο > 1,2 m: 2 λαιμοί – KOOLAIR)
    else { g = dGrilleFit(qi, gh, nct, dep);
      if(!g){ var g2 = dGrilleFit(qi/2, gh, nct - 3, dep); if(g2) two = g2; }
      // κουτί στομίου μακρύτερο από 1,2 m: 2 λαιμοί (KOOLAIR, πλένουμ 31-1-LT: «L > 1199 → 2 στόμια»)
      if(g && g.L > 1199 && d.n === 1){ for(var k4=0;k4<DL.length;k4++){ var F4 = dFric(qi/2, DL[k4], eps); if(F4.v <= rt.v && F4.R <= 1.0 && (!(vd > 0) || DL[k4] + 30 <= vd)){ d = {D:DL[k4], F:F4, n:2, box2:true}; break; } } } }
    var uc = dUserCheck(dNum(r.gl), qi, gh, nct, dep, so, (SPinfo && SPinfo.L > 0) ? SPinfo.L/(SPinfo.n*MU) : 0, dNum(r.gw));
    var gd = g ? g.dp : (two ? two.dp : 0), Kb = DSt.t==="spiro" ? 0.25 : dKbFlex(d.D);
    // αγωγός (ASHRAE, εύκαμπτο τεντωμένο) + καμπύλες (LBNL) + είσοδος από το πλένουμ της μονάδας + κουτί στομίου (LBNL «boot» K≈1,0, και στο σλοτ – συντηρητικά) + στόμιο
    var dp = d.F.R*len + bn*Kb*d.F.pd + K_ENTRY*d.F.pd + K_BOX*d.F.pd + gd;
    return {i:i, q:qi, rt:rt, d:d, g:g, two:two, sr:rg2, spg:spg, dp:dp, fr:d.F.R*len, len:lenIn, lenA:!lenIn, uc:uc, dep:dep, ach:(haveA && Hc>0) ? qi/(A[i]*Hc) : null};
  });
  // επιστροφή
  var rq = Q, rg = dRetG(rq, Math.min.apply(0, rows.map(function(r){ return (DUCT_RT[r.rt]||DUCT_RT.oth).lw; })) + 5); // η γρίλια επιστροφής είναι συνήθως σε διάδρομο/σαλόνι: όριο NC +5 από τον πιο ήσυχο χώρο
  var rdp = rg ? rg.dp : 10, rd = null, rl = DSt.ret!=="0" ? (dNum(DSt.ret)||0) : 0;
  if(rl > 0){ for(var k=0;k<DL.length;k++){ var F = dFric(rq, DL[k], eps); if(F.v <= 3.0 && F.R <= 1.0){ rd = {D:DL[k], F:F}; break; } }
    if(!rd){ var Dm = DL[DL.length-1], n2 = 2; while(n2 < 4 && !(dFric(rq/n2, Dm, eps).v <= 3.0)) n2++; rd = {D:Dm, n:n2, F:dFric(rq/n2, Dm, eps)}; }
    rdp += rd.F.R*rl + (K_ENTRY + K_BOX)*rd.F.pd; }
  var worst = Math.max.apply(0, res.map(function(x){ return x.dp; })), tot = worst + rdp;

  if(U) h += '<div class="small" style="margin-top:8px">Μονάδα: <b>'+esc(U.m)+'</b> ('+esc(U.ty)+') · αέρας υψηλής <b>'+f0(Q)+' m³/h</b>'+(E.nom!=null?' · ονομαστική στατική <b>'+E.nom+' Pa</b>':'')+(E.opts?' · ρυθμίσεις '+E.opts.join("/")+' Pa':'')+(E.max?' · μέγιστη <b>'+E.max+' Pa</b>':'')+(U.W?' · σώμα '+U.W+'×'+U.H+'×'+U.D+' mm':'')+'</div>';
  if(SPinfo){ var NT = SPinfo.n*MU;
    h += '<div class="plnote" style="background:#e6f0ff;color:#0b2a55">'+(MU>1?'<b>'+MU+' μηχανήματα</b> × ':'')+'<b>'+SPinfo.n+' στόμια</b>'+(MU>1?' το καθένα = <b>'+NT+' στόμια</b> συνολικά':'')+(SPinfo.auto?' (τα λιγότερα που βγαίνουν ήσυχα και με σωστή ρίψη)':'')+'.'+
      (SPinfo.L>0 ? ' Βάλ\'τα ομοιόμορφα στον τοίχο των '+f1(SPinfo.L)+' m: ένα κάθε ~'+f1(SPinfo.L/NT)+' m, το πρώτο ~'+f1(SPinfo.L/NT/2)+' m από τη γωνία.' : '')+
      
      (MU>1?' Κάθε μηχάνημα με δικό του plenum, κανάλια και επιστροφή· ο υπολογισμός παρακάτω είναι για ένα μηχάνημα.':'')+'</div>';
    haveA = true; }
  if(SPinfo && SPinfo.L > 0 && (DSt.gt==="slot")){ var totS = res.reduce(function(a,x){ return a + (x.g && x.g.slot ? x.g.Lm*(x.sr?2:1) : 0); }, 0)*MU; if(totS > SPinfo.L) W.push("Τα σλοτ βγαίνουν συνολικά "+f1(totS)+" m αλλά ο τοίχος είναι "+f1(SPinfo.L)+" m: "+(DSt.sr==="1"?"βάλε ξεχωριστή γρίλια επιστροφής (όχι μισό σλοτ) ή ":"βάλε ")+"σλοτ και σε άλλο τοίχο ή γραμμικό στόμιο."); }
  if(!haveA) W.push("Δεν έγραψες m² σε όλους τους χώρους: μοίρασα τον αέρα ίσα. Με τα m² ο αέρας μοιράζεται ανάλογα με τον χώρο.");
  h += '<div class="lbl" style="margin-top:10px">✅ Αποτέλεσμα ανά στόμιο</div><table class="dtab dcards"><tr><th>Στόμιο</th><th>Αέρας</th><th>Κανάλι</th><th>Στόμιο προσαγωγής</th></tr>';
  var sig = function(x){ return JSON.stringify([Math.round(x.q), x.d.D, x.d.n, x.g ? dLab(x.g) : '', x.two ? dLab(x.two) : '', x.sr ? x.sr.Lm : '', dUserTxt(x.uc), x.len, x.dep]); }, same = !!SPinfo && res.length > 1 && res.every(function(x){ return sig(x) === sig(res[0]); });
  res.forEach(function(x){ if(same && x.i > 0) return;
    var gtxt = x.g && x.g.slot ? '<b>'+(x.sr ? 'Σλοτ '+dSlotLab(x.g)+' '+String(x.g.Lm*2).replace(".",",")+' m</b><br><span class="small">'+String(x.g.Lm).replace(".",",")+' m προσαγωγή + '+String(x.sr.Lm).replace(".",",")+' m επιστροφή</span><br>' : '<b>'+dLab(x.g)+'</b><br>')+'<span class="small">'+(x.spg ? (x.g.Lm > 2.5 ? 'σε '+x.g.u+' κομμάτια (πάνω από 2,5 m), ' : '')+x.spg+' λαιμ'+(x.spg>1?'οί':'ός')+' Φ'+x.g.D+' '+(DSt.scon==="v"?'από πάνω (σλοτ πρόσωπο με το ταβάνι)':'από πίσω (σλοτ μετωπικά, κάτω από το ταβάνι)')+(x.sr?' για την προσαγωγή και ίδια για την επιστροφή':'')+'<br>' : '')+f0(x.g.vm)+' m³/h ανά m · ρίψη ~'+f1(x.g.x)+' m · '+dNCTxt(x.g)+(x.sr?' / επιστρ. '+dNCTxt(x.sr):'')+' · ~'+f0(x.g.dp)+' Pa</span>' :
      x.g ? '<b>'+dLab(x.g)+'</b><br><span class="small">'+(x.g.t==="fx" ? f0(x.g.qm)+' m³/h ανά m' : f1(x.g.vk)+' m/s')+' · ρίψη ~'+f1(x.g.x)+' m · '+dNCTxt(x.g)+' · ~'+f0(x.g.dp)+' Pa'+(x.g.df ? '<br>πτερύγια ανοιχτά '+String(x.g.df).replace('.',',')+'° (εκτροπή) για να κοντύνει η ρίψη' : '')+(DSt.ch==="flex"?'<br>'+'μετωπικά κάτω από το ταβάνι, λαιμός από πίσω':'')+'</span>' :
      (x.two ? '<b>2 × '+dLab(x.two)+'</b><br><span class="small">ένα στόμιο δεν βγαίνει αθόρυβο</span>' : '<span class="plwarn">δεν βρέθηκε στόμιο – βάλε περισσότερα στόμια</span>');
    h += '<tr><td><b>'+(same ? (res.length > 2 ? '1–'+res.length : '1, 2')+'</b> ίδια · ' : (x.i+1)+'</b> ')+esc(x.rt.n)+'</td><td>'+f0(x.q)+' m³/h</td><td><b>'+(x.d.n>1?x.d.n+' × ':'')+'Φ'+x.d.D+'</b>'+(x.d.n>1?'<br><span class="small">'+((x.spg || x.d.box2)?'ένα εύκαμπτο σε κάθε λαιμό'+(x.d.box2?' (στόμιο πάνω από 1,2 m: 2 λαιμοί)':''):'παράλληλα (χωράνε στο κενό)')+'</span>':'')+'<br><span class="small">'+f1(x.d.F.v)+' m/s · '+f1(x.d.F.R)+' Pa/m</span>'+(function(){ var rc = DSt.t==="flex" ? null : dRect(x.d.D, vd > 0 ? vd-30 : 0); return rc ? '<br><span class="small">ή ορθογώνιο '+rc.a+'×'+rc.b+'</span>' : ''; })()+'</td><td>'+gtxt+dUserTxt(x.uc)+'</td></tr>';
    if((DSt.gt==="slot") && !x.g) W.push("Στόμιο "+(x.i+1)+": ο αέρας ("+f0(x.q)+" m³/h) είναι πολύς για ένα σλοτ – βάλε περισσότερα στόμια στον χώρο.");
    if(x.g && x.g.nc > (SLOT_NCT[rows[x.i].rt]||35)) W.push("Στόμιο "+(x.i+1)+": "+dNCTxt(x.g)+" – πάνω από το όριο "+(SLOT_NCT[rows[x.i].rt]||35)+" dB(A) για "+x.rt.n.toLowerCase()+". Βάλε περισσότερα στόμια στον χώρο.");
    if(x.g && x.g.slot && DSt.scon === "f" && x.i === 0) W.push("Σλοτ μετωπικά: η Αερογραμμή δίνει τη ρίψη για οριζόντια εκτόξευση κατά μήκος του ταβανιού· στον τοίχο κάτω από το ταβάνι η φλέβα κολλάει στο ταβάνι με τον ίδιο τρόπο, οπότε χρησιμοποιούνται τα ίδια νούμερα.");
    if(x.g && x.g.slot && vd > 0 && x.d.D + 100 > vd) W.push("Στόμιο "+(x.i+1)+": το πλένουμ του σλοτ με λαιμό Φ"+x.d.D+" θέλει ύψος ≈ "+(x.d.D+100)+" mm – η ψευδοροφή έχει "+vd+" mm.");
    if(x.g && x.g.slot && x.g.vn > Math.min(x.rt.v, 3.5) + 0.05) W.push("Στόμιο "+(x.i+1)+": ταχύτητα στον λαιμό Φ"+x.g.D+" "+f1(x.g.vn)+" m/s – πάνω από τα "+f1(Math.min(x.rt.v,3.5))+" m/s, μπορεί να ακούγεται. Περισσότερα τμήματα ή φαρδύτερο σλοτ.");
    if(x.d.big) W.push("Στόμιο "+(x.i+1)+": ο αέρας είναι πολύς για ένα κανάλι – βάλε δύο κανάλια προς τον χώρο ή κεντρικό κανάλι.");
    if(x.d.nofit) W.push("Στόμιο "+(x.i+1)+": το Φ"+x.d.D+" δεν χωράει στο κενό των "+f0(vd/10)+" cm (θέλει ~"+Math.ceil((x.d.D+30)/10)+" cm με τη μόνωση). Λύση: δύο μικρότερα κανάλια ή οβάλ/ορθογώνιο κανάλι.");
    if(x.g && x.dep > 0 && !x.g.thr){ var lim = x.g.slot ? dSlotLim() : ADPI.wall; W.push("Στόμιο "+(x.i+1)+": ρίψη ~"+f1(x.g.x)+" m για απόσταση "+f1(x.dep)+" m – "+(x.g.x > lim[1]*x.dep ? "μεγαλύτερη από την απόσταση: ο κρύος αέρας χτυπά τον απέναντι τοίχο και πέφτει στους ανθρώπους. " : "ο αέρας δεν φτάνει ως το βάθος (στόχος "+String(lim[0]).replace(".",",")+"–"+String(lim[1]).replace(".",",")+" × απόσταση, KOOLAIR σε ψύξη). ")+(x.g.x > lim[1]*x.dep ? (x.g.slot ? "Περισσότερα σλοτ με λιγότερο αέρα το καθένα." : "Περισσότερα στόμια με λιγότερο αέρα το καθένα.") : "Το στόμιο δεν θα φτάνει τον αέρα στο βάθος – βάλ' το στη μικρή πλευρά ή πρόσθεσε στόμιο απέναντι.")); }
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
    (rd ? ' Κανάλι επιστροφής <b>'+(rd.n ? rd.n+' × ':'')+'Φ'+rd.D+'</b> ('+f1(rd.F.v)+' m/s).' : '')+' Φίλτρο σε ένα σημείο μόνο: ή στη γρίλια ή στη μονάδα. Το βρώμικο φίλτρο προσθέτει έως ~125 Pa και ρίχνει τον αέρα – καθάρισμα κάθε 1–2 μήνες στη χρήση.</div></div>';
  // στατική
  var vv = dVerdict(tot, E, f0);
  h += '<div class="psec"><div class="pst">📊 Στατική πίεση (πιο δυσμενής διαδρομή + επιστροφή)</div><div class="psb">Προσαγωγή ~'+f0(worst)+' Pa · επιστροφή ~'+f0(rdp)+' Pa · σύνολο ~'+f0(tot)+' Pa'+vv+''+(DSt.t==="flex" ? (function(){ var tc = Math.max.apply(0, res.map(function(x){ return x.dp + x.fr*3; })) + rdp; return '<br><span class="small">Το εύκαμπτο υπολογίστηκε τεντωμένο. Αν μείνει μαζεμένο, η τριβή του γίνεται έως ×4 (μετρήσεις LBNL) → σύνολο ~'+f0(tc)+' Pa'+(E.nom!=null && tc > E.nom ? ' – δεν το σηκώνει η ονομαστική στατική' : '')+'. Κόψε το εύκαμπτο στο μήκος του και τέντωσέ το, με στήριγμα κάθε ~1,2–1,5 m και χωρίς «κοιλιές».</span>'; })() : '')+'</div></div>';
  if(Hc > 3.5) W.push("Ψηλό ταβάνι ("+f1(Hc)+" m): στη θέρμανση ο ζεστός αέρας μένει ψηλά – γύρνα τις οριζόντιες περσίδες προς τα κάτω τον χειμώνα.");
  if(gc > 30) W.push("Το στόμιο είναι "+f0(gc)+" cm κάτω από το ταβάνι: χάνεται το φαινόμενο Coanda και ο κρύος αέρας «πέφτει» νωρίτερα. Καλύτερα ως 20–30 cm από το ταβάνι.");
  res.forEach(function(x){ if(x.ach != null) x.achTxt = f1(x.ach); });
  if(same) W = W.map(function(w){ return w.replace(/^Στόμιο 1:/, res.length > 2 ? 'Κάθε στόμιο:' : 'Και τα δύο στόμια:'); });
  if(W.length) h += '<div class="plnote">'+W.map(function(w){ return "⚠ "+esc(w); }).join("<br>")+'</div>';
  h += '<div class="small" style="margin-top:8px">'+(DSt.gt==='slot'?'Σλοτ: Αερογραμμή «S», τιμές από τον υπολογιστή SELAIR (ψύξη 14/26 °C, ρίψη ως 0,25 m/s στο ταβάνι)':'Στόμια από τους πίνακες KOOLAIR: '+KM[dCurGT()].n+(dCurGT()==="c45" && DSt.gt!=="fx" ? " – για "+(DSt.gt==="p1"?"Π1Π":"Π2Π")+" στο ταβάνι με πτερύγια 45°" : ""))+'. Θόρυβος LwA σε dB(A) όπως στους καταλόγους, ρίψη σε ψύξη (ΔT −10 °C). Άλλη μάρκα στην ίδια διάσταση δίνει κοντινά, όχι ίδια, νούμερα. Παραδοχές: 2 καμπύλες εύκαμπτου ανά κλάδο, εύκαμπτο τεντωμένο.</div>'+
    '<div class="small" style="margin-top:4px">Πηγές: '+DUCT_SRC.map(esc).join(" · ")+(U && U.src ? ' · Μονάδα: '+esc(U.src) : '')+'</div>';
  // ---- λίστα υλικών ----
  if(res.some(function(x){ return x.lenA; })) h += '<div class="small" style="margin-top:4px">Μήκος εύκαμπτου: όπου δεν το έγραψες, η πίεση υπολογίστηκε με '+LEN_DEF+' m. Γράψε το πραγματικό (από το στόμιο εξόδου του μηχανήματος ως το κουτί του στομίου) για ακριβή πίεση και μέτρα στη λίστα υλικών.</div>';
  var mu = MU || 1, bom = [], dm = {}, gm = {}, bx = {}, ln = {}, noLen = false, typ = DSt.t==="spiro" ? "γαλβανιζέ σπιράλ" : "εύκαμπτο μονωμένο";
  res.forEach(function(x){ var k = "Φ"+x.d.D; if(!(x.len > 0)) noLen = true; dm[k] = (dm[k]||0) + (x.len||0)*x.d.n*mu*(x.sr ? 2 : 1);
    ln[k] = (ln[k]||0) + x.d.n*mu*(x.sr ? 2 : 1); if(!(x.g && x.g.slot)){ var kb = x.d.box2 ? k+" ×2" : k; bx[kb] = (bx[kb]||0) + (x.d.box2 ? 1 : x.d.n)*mu; }
    if(x.g && x.g.slot){ var gks = "Σλοτ "+x.g.n+" σχισμ. (Αερογραμμή «S» / SLB-N ή ίδιου τύπου) μήκους "+String(x.sr ? x.g.Lm*2 : x.g.Lm).replace(".",",")+" m"+(x.sr?" (μισό προσαγωγή / μισό επιστροφή, με διαχωριστικό στο πλένουμ)":"")+" με πλένουμ ύψους ≥ "+(x.d.D+100)+" mm και "+(x.d.n*(x.sr?2:1))+" λαιμ"+(x.d.n*(x.sr?2:1)>1?"ούς":"ό")+" Φ"+x.d.D+(x.g.u>1?" ("+x.g.u+" τεμάχια στη σειρά)":"")+""; gm[gks] = (gm[gks]||0) + mu; }
    else if(x.g){ var gk = dLab(x.g).replace(" mm","")+(x.g.df ? " (πτερύγια "+String(x.g.df).replace(".",",")+"°)" : ""); gm[gk] = (gm[gk]||0) + mu; } else if(x.two){ var gk2 = dLab(x.two).replace(" mm",""); gm[gk2] = (gm[gk2]||0) + 2*mu; } });
  Object.keys(dm).forEach(function(k){ bom.push("Κανάλι "+typ+" "+k+": "+(dm[k] > 0 ? Math.ceil(dm[k]*1.1)+" m (+10% φύρα)" : "– γράψε μήκη")); });
  if(rd) bom.push("Κανάλι επιστροφής "+typ+" "+(rd.n?rd.n+"×":"")+"Φ"+rd.D+": "+Math.ceil(rl*1.1*(rd.n||1)*mu)+" m");
  Object.keys(gm).forEach(function(k){ bom.push((/^(Γραμμικό|Σλοτ)/.test(k) ? k : "Στόμιο προσαγωγής "+({fx:"γραμμικό τοίχου, λάμες 0° (KOOLAIR 31-1 ή ίδιου τύπου)", c45:"γραμμικό ταβανιού, λάμες 45° (KOOLAIR 31-45 ή ίδιου τύπου)", p1:"Π1Π (KOOLAIR 20-SH ή ίδιου τύπου)", dd:"Π2Π (KOOLAIR 20-DH ή ίδιου τύπου)"})[dCurGT() === "c45" && DSt.gt !== "fx" ? DSt.gt : dCurGT()]+(dCurGT() === "c45" && DSt.gt !== "fx" ? " στο ταβάνι, πτερύγια στις 45°" : "")+" "+k+" mm")+": "+gm[k]+" τεμ."); });
  Object.keys(bx).forEach(function(k){ bom.push("Κουτί (πλένουμ) στομίου με "+(/×2$/.test(k) ? "2 λαιμούς "+k.replace(" ×2","") : "λαιμό "+k)+(DSt.scon==="v"?" από πάνω":" από πίσω")+" (ύψος κουτιού ≥ "+(parseInt(k.slice(1))+20)+" mm): "+bx[k]+" τεμ."); });
  bom.push("Plenum εξόδου μονάδας"+(U && U.W ? " (μονάδα "+U.m+": σώμα "+U.W+" mm πλάτος × "+(U.H||"?")+" mm ύψος)":"")+", ύψος κουτιού ≥ "+f0(maxD+50)+" mm, μονωμένο: "+mu+" τεμ. – ΠΡΟΣΟΧΗ: η πλευρά που βιδώνει στη μονάδα φτιάχνεται στα μέτρα της ΦΛΑΝΤΖΑΣ ΠΡΟΣΑΓΩΓΗΣ (πλάτος × ύψος, αποστάσεις οπών) από το σχέδιο διαστάσεων του manual εγκατάστασης του μοντέλου"+(U && U.W ? "" : " – διάλεξε τη μονάδα από τη λίστα (μάρκα/μοντέλο) για να βγουν οι διαστάσεις της")+". Μην παραγγείλεις πριν μετρήσεις τη φλάντζα στο μηχάνημα.");
  Object.keys(ln).forEach(function(k){ bom.push("Λαιμός "+k+" με κλαπέτο ρύθμισης στο πλένουμ: "+ln[k]+" τεμ."); });
  if(rg) bom.push("Γρίλια επιστροφής "+rg.L+"×"+rg.H+" mm με φίλτρο: "+(rg.n*mu)+" τεμ.");
  if(res.some(function(x){ return x.sr; })) bom.push("Plenum επιστροφής στην αναρρόφηση της μονάδας με "+res.length+" λαιμούς (τα κανάλια επιστροφής είναι μέσα στα μέτρα καναλιού πιο πάνω) + φίλτρο: "+mu+" τεμ.");
  h += '<div class="psec"><div class="pst">🧾 Λίστα υλικών'+(mu>1?' (για '+mu+' μηχανήματα)':'')+'</div><div class="psb">'+bom.map(function(b){ return "• "+esc(b); }).join("<br>")+
    (noLen ? '<br><span class="plwarn">Γράψε μήκη καναλιών για να βγουν τα μέτρα.</span>' : '')+'</div></div>';
  h += '<div class="row4" style="margin-top:8px"><button class="btn" id="d_share" type="button">📤 Στείλε τον υπολογισμό (Viber / email)</button><button class="btn" id="d_copy" type="button">📋 Αντιγραφή</button></div><div class="row4" style="margin-top:6px"><button class="btn" id="d_pdf" type="button">📄 PDF του υπολογισμού</button><span></span></div><div class="small" id="d_pdfmsg"></div>';
  O.innerHTML = h; dFold(O);
  var txt = function(){ var L = ["ΥΠΟΛΟΓΙΣΜΟΣ ΚΑΝΑΛΙΩΝ ΚΑΝΑΛΑΤΟΥ", "(Βοηθητικός υπολογισμός. Δεν είναι μελέτη μηχανικού.)"]; if(U) L.push("Μονάδα: "+(DSt.b||"")+" "+U.m+" – "+f0(Q)+" m³/h");
    res.forEach(function(x){ L.push("Στόμιο "+(x.i+1)+" ("+x.rt.n+"): "+f0(x.q)+" m³/h · κανάλι "+(x.d.n>1?x.d.n+"×":"")+"Φ"+x.d.D+" · στόμιο "+(x.g && x.g.slot ? dLab(x.g)+(x.sr?" + "+String(x.sr.Lm).replace(".",",")+" m επιστροφή":"")+" ("+x.g.k+" λαιμοί Φ"+x.g.D+", "+dNCTxt(x.g)+", ρίψη ~"+f1(x.g.x)+" m)" : x.g ? dLab(x.g)+" ("+dNCTxt(x.g)+", ρίψη ~"+f1(x.g.x)+" m"+(x.g.df?", πτερύγια "+String(x.g.df).replace(".",",")+"°":"")+")" : x.two ? "2×"+dLab(x.two) : "–")); });
    if(rg) L.push("Επιστροφή: γρίλια "+rg.L+"×"+rg.H+(rd?" · κανάλι "+(rd.n?rd.n+"×":"")+"Φ"+rd.D:""));
    var sv = ([].slice.call(O.querySelectorAll(".plnote")).map(function(n){ return n.innerText; }).filter(function(t){ return /Χρειάζονται/.test(t); })[0]); if(sv) L.push("Στατική: "+sv.replace(/\s+/g," ").trim());
    L.push(""); L.push("Υλικά:"); bom.forEach(function(b){ L.push("• "+b); }); L.push(""); L.push("CheckAir – εκτίμηση, επιβεβαίωσε με καταλόγους κατασκευαστών."); return L.join("\n"); };
  var bs = document.getElementById("d_share"), bc = document.getElementById("d_copy");
  var bp = document.getElementById("d_pdf"); if(bp) bp.onclick = function(){ bp.disabled = true; var mm = document.getElementById("d_pdfmsg"); if(mm) mm.textContent = "Ετοιμάζω το PDF…";
    docPdf({title:"Υπολογισμός καναλιών", info:[["Σημείωση", "Βοηθητικός υπολογισμός. Δεν είναι μελέτη μηχανικού."], ["Μονάδα", U ? (DSt.b||"")+" "+U.m+" – "+f0(Q)+" m³/h" : f0(Q)+" m³/h"], ["Κανάλι", DSt.ch==="exp"?"Εμφανής στρογγυλός (σπιράλ)":"Κρυφό με εύκαμπτα"]], svg:O.querySelector("svg"), from:O})
    .then(function(b){ bp.disabled = false; docShare(b, docName("Ypologismos_kanalion", ""), "Υπολογισμός καναλιών", document.getElementById("d_pdfmsg")); }).catch(function(){ bp.disabled = false; if(mm) mm.textContent = "Δεν έγινε το PDF."; }); };
  if(bs) bs.onclick = function(){ var t = txt(); if(navigator.share){ navigator.share({title:"Υπολογισμός καναλιών", text:t}).catch(function(){}); } else { try{ navigator.clipboard.writeText(t); bs.textContent = "✅ Αντιγράφηκε"; }catch(e){} } };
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
  else if(k==="scon"){ DSt.scon = v; if(DSt.gt && (DSt.gt!=="slot" || DSt.srSet)) DSt.ed = 0; }
  else if(k==="md"){ DSt.md = v; if(v==="pro" && ["shop","rest","ofo","off","oth"].indexOf(DSt.sp.rt)<0) DSt.sp.rt = "shop"; if(v==="one" && ["liv","bed","kit","off","oth"].indexOf(DSt.sp.rt)<0) DSt.sp.rt = "liv"; }
  dSave(); var w = document.getElementById("dcw"); if(w){ var tmp = document.createElement("div"); tmp.innerHTML = ductForm(); w.parentNode.replaceChild(tmp.querySelector("#dcw"), w); } ductCalc(); });
document.addEventListener("toggle", function(e){ if(e.target && e.target.id==="dck"){ DSt.ckOpen = e.target.open; dSave(); if(e.target.open) ductCheck(); } }, true);
document.addEventListener("click", function(e){ var t = e.target; if(!t || t.id !== "d_reset") return; if(!confirm("Να καθαριστεί ο υπολογισμός;")) return;
  var keep = DSt.ck; DSt = {src:"", ch:"", gt:"", sr:"0", srSet:false, ed:0, tr:{rt:"shop", L:"", hf:"3", n:"", W:"", sd:"1"}, b:"", m:"", q:"", e:"", emax:"", h:"2.7", gc:"10", vd:"30", gh:"", t:"flex", n:"3", ret:"0", rows:[], md:"", sp:{rt:DSt.md==="pro"?"shop":"liv", m2:"", L:"", W:"", u:"1", n:"", len:"", bn:"2"}, ck:keep}; dDef(); dSave();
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
  else if(map[t.id]){ DSt[map[t.id]] = t.value; if(t.id==="d_b"){ DSt.m = ""; re = true; } if(t.id==="d_m" && t.value!==""){ DSt.ed = 0; re = true; } if(t.id==="d_gt" || t.id==="d_sr") re = true; if(t.id==="d_m" || t.id==="d_t" || t.id==="d_gh") re = re || false; if(t.id==="d_n" && ch) re = true; }
  dSave();
  if(re){ var w = document.getElementById("dcw"); if(w){ var tmp = document.createElement("div"); tmp.innerHTML = ductForm(); w.parentNode.replaceChild(tmp.querySelector("#dcw"), w); } }
  // «change» μετά από πληκτρολόγηση: ο υπολογισμός έγινε ήδη στο «input» – μην ξαναχτίζεις τα αποτελέσματα (χανόταν το πάτημα σε κουμπί)
  if(ch && !re && t.tagName === "INPUT") return;
  ductCalc();
}
PARTS.push({id:"duct", icon:"🌀", name:"Κανάλια καναλάτου (διάμετροι & στόμια)", body:[
 ["Πώς το χρησιμοποιείς","Πας βήμα-βήμα: 1) αέρας & Pa (ή μάρκα & μοντέλο), 2) κρυφό με εύκαμπτα ή εμφανής στρογγυλός, 3) στόμιο Π1Π / Π2Π / γραμμικό, 4) ο χώρος. Σε κάθε βήμα εμφανίζονται μόνο οι επιλογές που χρειάζονται."],
 ["Τι βγάζει","Φ καναλιού, διατομές στομίων, θόρυβο, συστολές, ρύθμιση στατικής και λίστα υλικών (με στηρίγματα ανά 1,5 m στον εμφανή αγωγό). Τις λεπτομέρειες τις ανοίγεις πατώντας τους τίτλους."],
 ["Έχω ήδη στόμιο","Στο «🔎 Έχω ήδη στόμιο» γράφεις αέρα, Pa και διάσταση και σου λέει αν θα δουλέψει και πόσο θόρυβο κάνει."]
]});
