// ===== Κανάλια καναλάτου: διάμετροι καναλιών & διαστάσεις στομίων =====
// Αέρας & στατική της μονάδας: ΜΟΝΟ από τα επίσημα στοιχεία (PUNIT / DUCTU) ή από το φυλλάδιο που γράφει ο τεχνικός.
// Κανόνες σχεδιασμού – κάθε αριθμός από μία πηγή (DUCT_SRC):
//  • αγωγοί: Darcy–Weisbach + Altshul–Tsal (ASHRAE), εύκαμπτο τεντωμένο ε = 3 mm · καμπύλες εύκαμπτου: μετρήσεις LBNL
//  • ΟΛΑ τα στόμια από τους πίνακες δοκιμών ενός κατασκευαστή (Price, ASHRAE 70) – βλ. παρακάτω
//  • άνεση: όρια ρίψης ASHRAE ADPI · θόρυβος: NC στον χώρο (απόσβεση 10 dB), όρια ανά χρήση
var DUCT_SRC = [
  "Στόμια: Price Industries – πίνακες δοκιμών ASHRAE 70: Π2Π/Π1Π = 520/510, γραμμικό σταθερό = LBP πυρήνας 15B, σλοτ = Custom Flow 48″ με πλένουμ, επιστροφή = 530 (45°)",
  "Άνεση: ASHRAE, πίνακας ADPI – ρίψη T50 / απόσταση: στόμιο τοίχου 1,2–2,3 (καλύτερο 1,6), σλοτ 0,3–1,1",
  "Αγωγοί: ASHRAE Fundamentals (Altshul–Tsal) · καμπύλες και συμπίεση εύκαμπτου: LBNL (Abushakra, Walker, Sherman)",
  "Φίλτρο επιστροφής G4 1″: Airclean (πτώση πίεσης ανά ταχύτητα)",
  "Ταχύτητα στομίου 2,5–4,1 m/s (500–800 fpm): Hart & Cooley, οδηγία επιλογής",
  "Ύψος πλένουμ σλοτ = Φ λαιμού + 100 mm: AIRTECHNIC SLP"
];
// lw = ανώτατο NC στον χώρο (ASHRAE: κατοικία/υπνοδωμάτια NC 25–35)
var DUCT_RT = {
  bed:{n:"Υπνοδωμάτιο", v:2.5, lw:25},
  liv:{n:"Σαλόνι / καθιστικό", v:3.0, lw:30},
  kit:{n:"Κουζίνα", v:3.0, lw:35},
  off:{n:"Γραφείο", v:3.0, lw:30},
  oth:{n:"Άλλος χώρος", v:3.0, lw:35},
  ofo:{n:"Ανοιχτό γραφείο", v:3.0, lw:35},
  shop:{n:"Κατάστημα", v:3.5, lw:40},
  rest:{n:"Εστιατόριο / καφέ", v:3.5, lw:40}
};
var DUCT_D = {flex:[102,127,152,160,203,254,305,356,406], spiro:[100,125,150,160,180,200,250,280,315,355,400,450,500,560,630]};
var DUCT_G = [[300,75],[400,75],[500,75],[600,75],[800,75],[1000,75],[1200,75],[1500,75],[800,100],[1000,100],[1200,100],[1500,100],[2000,100],[1000,125],[1200,125],[1500,125],[1200,150],[1500,150],[2000,150],[1500,200],[2000,200],[200,100],[300,100],[400,100],[500,100],[600,100],[300,150],[400,150],[500,150],[600,150],[800,150],[1000,150],[400,200],[500,200],[600,200],[800,200],[1000,200],[600,250],[800,250],[1000,250],[600,300],[800,300],[1000,300]];
function dInterp(xs, ys, x){ if(x <= xs[0]) return ys[0]*x/xs[0]; for(var i=1;i<xs.length;i++) if(x <= xs[i]) return ys[i-1] + (ys[i]-ys[i-1])*(x-xs[i-1])/(xs[i]-xs[i-1]); return null; }
// ===================================================================================================
// ΣΤΟΜΙΑ – ΜΙΑ ΠΗΓΗ: Price Industries, δοκιμές κατά ASHRAE Standard 70-2023, NC με απόσβεση χώρου 10 dB.
// Όλα τα στόμια (Π1Π/Π2Π, γραμμικό σταθερό, σλοτ, επιστροφή) υπολογίζονται από τους ΠΙΝΑΚΕΣ του ίδιου
// κατασκευαστή με γραμμική παρεμβολή. Έξω από τα όρια των πινάκων δεν δίνεται αποτέλεσμα (null).
// ===================================================================================================
var IN_WG = 249.09, CFM = 1.699, FT = 0.3048;
function dLin(xs, ys, x){ if(x < xs[0] || x > xs[xs.length-1]) return null; for(var i=1;i<xs.length;i++) if(x <= xs[i]) return ys[i-1] + (ys[i]-ys[i-1])*(x-xs[i-1])/(xs[i]-xs[i-1]); return ys[ys.length-1]; }
function dClampLin(xs, ys, x){ return dLin(xs, ys, Math.min(xs[xs.length-1], Math.max(xs[0], x))); }
// Price Table B: πολλά στόμια στον ίδιο χώρο → +NC
function dNCn(n){ return n <= 1 ? 0 : dClampLin([1,2,3,4,8], [0,3,5,6,9], n); }

// ---------- Π2Π / Π1Π: Price 520 (διπλής εκτροπής) / 510 (μονής), πίνακας «510/520/610/620/710/720 – Supply», 0° ----------
// NC '-' (<15) → 15 (άνω όριο). Δύο προφανή τυπογραφικά της ρίψης διορθώθηκαν για μονοτονία (Ac 1,80 @1600: 87→97 · Ac 6,25 @600: 103→110).
var P520 = {V:[300,400,500,600,700,800,1000,1200,1400,1600,1800],
 TP:[0.014,0.024,0.038,0.052,0.071,0.094,0.146,0.212,0.287,0.374,0.475],
 TP22:[0.017,0.028,0.045,0.063,0.085,0.114,0.176,0.256,0.347,0.452,0.574],
 TP45:[0.025,0.042,0.067,0.093,0.126,0.168,0.261,0.379,0.514,0.669,0.850],
 AC:[0.15,0.18,0.22,0.26,0.30,0.34,0.39,0.46,0.52,0.60,0.69,0.81,0.90,1.07,1.18,1.34,1.60,1.80,2.08,2.45,2.78,3.11,3.61,4.29,4.65,5.58,6.25],
 NC:[[0,0,0,0,15,19,26,31,36,40,44],[0,0,0,0,16,20,27,32,37,41,45],[0,0,0,0,17,21,27,33,38,42,45],[0,0,0,0,17,21,28,34,38,42,46],[0,0,0,0,18,22,29,34,39,43,47],[0,0,0,0,19,23,29,35,40,44,47],[0,0,0,0,19,23,30,35,40,44,48],[0,0,0,15,20,24,31,36,41,45,49],[0,0,0,16,20,24,31,37,41,45,49],[0,0,0,16,21,25,32,37,42,46,50],[0,0,0,17,22,26,32,38,43,47,50],[0,0,0,18,22,26,33,39,43,47,51],[0,0,0,18,23,27,34,39,44,48,51],[0,0,0,19,24,28,34,40,45,49,52],[0,0,0,19,24,28,35,40,45,49,53],[0,0,0,20,24,28,35,41,45,50,53],[0,0,15,21,25,29,36,42,46,50,54],[0,0,16,21,26,30,37,42,47,51,54],[0,0,16,22,26,30,37,43,47,51,55],[0,0,17,22,27,31,38,43,48,52,56],[0,0,17,23,28,32,38,44,49,53,56],[0,0,18,23,28,32,39,44,49,53,57],[0,0,19,24,29,33,40,45,50,54,57],[0,0,19,24,29,33,40,45,50,54,58],[0,0,20,25,30,34,41,46,51,55,59],[0,0,20,26,31,35,41,47,52,56,59],[0,0,21,27,31,35,42,48,52,56,60]],
 T:[[12,14,16,17,19,20,22,24,26,28,30],[13,15,17,19,20,22,24,26,29,31,33],[14,17,19,21,23,24,27,29,32,34,36],[16,19,21,23,24,26,29,32,35,37,40],[17,20,22,24,26,28,31,34,37,40,42],[18,21,24,26,28,30,33,37,40,42,45],[19,23,25,28,30,32,36,40,42,45,48],[22,25,27,30,32,35,39,43,46,49,52],[23,26,29,32,35,37,41,45,49,52,55],[24,28,31,34,37,40,45,48,52,56,59],[26,30,34,37,40,43,47,52,56,60,63],[28,33,37,40,43,46,51,56,60,64,68],[30,34,39,42,45,48,55,59,63,68,72],[32,38,42,46,49,53,59,64,69,74,79],[34,40,44,48,52,56,62,67,73,78,83],[36,42,47,51,56,59,65,72,78,83,89],[40,46,51,56,60,64,72,79,85,91,97],[42,48,55,59,63,68,76,84,90,97,103],[45,52,58,63,68,73,82,90,97,104,110],[49,57,62,68,74,80,89,97,106,113,120],[52,60,67,73,79,85,95,104,112,122,128],[55,63,71,78,84,90,100,110,118,128,135],[59,68,76,84,90,97,108,118,128,137,146],[64,74,83,91,98,106,118,130,140,149,158],[67,78,87,95,103,110,123,135,146,156,164],[73,85,95,104,113,122,135,148,160,171,180],[78,90,100,110,119,128,143,156,169,180,192]]};
// χωρίς διάφραγμα στο στόμιο (η ρύθμιση γίνεται με το κλαπέτο του λαιμού) – Price, πίνακας διορθώσεων ανά εκτροπή πτερυγίων 0° / 22,5° / 45°
// (πίεση ×, NC +) · ρίψη με εκτροπή: −20% / −50% (Price, Table A)
var P520K = {dd:{0:{p:0.85, n:-7}, 22.5:{p:0.92, n:-3}, 45:{p:0.93, n:3}}, p1:{0:{p:0.77, n:-10}, 22.5:{p:0.80, n:-6}, 45:{p:0.82, n:1}}};
var P520X = {0:1, 22.5:0.8, 45:0.5};
function d2D(AC, V, Z, ac, v){ // παρεμβολή σε Ac (κατά ft²) και ταχύτητα πυρήνα (fpm)
  if(ac < AC[0] || ac > AC[AC.length-1] || v < V[0] || v > V[V.length-1]) return null;
  var i = 1; while(i < AC.length-1 && ac > AC[i]) i++; var a0 = AC[i-1], a1 = AC[i], t = (ac-a0)/(a1-a0);
  var z0 = dLin(V, Z[i-1], v), z1 = dLin(V, Z[i], v); return z0 + (z1-z0)*t; }
// Ac (πυρήνας) από ονομαστικές διαστάσεις: (L−19)·(H−19) mm² – ελέγχθηκε στους πίνακες Price (±4%)
function dAc(Lmm, Hmm){ return (Lmm-19)*(Hmm-19)/1e6; }
function dWallEval(t, Lmm, Hmm, q, df){ df = df || 0; var K = (P520K[t] || P520K.dd)[df], Ac = dAc(Lmm, Hmm), acf = Ac/0.0929, vk = q/3600/Ac, vf = vk/0.00508;
  if(acf < P520.AC[0] || acf > P520.AC[P520.AC.length-1] || vf > P520.V[P520.V.length-1]) return null;
  var lo = vf < P520.V[0], v1 = lo ? P520.V[0] : vf;
  var nc = d2D(P520.AC, P520.V, P520.NC.map(function(r){ return r.map(function(z){ return z || 15; }); }), acf, v1);
  var tp = dLin(P520.V, df === 45 ? P520.TP45 : df === 22.5 ? P520.TP22 : P520.TP, v1) * (lo ? Math.pow(vf/P520.V[0], 2) : 1);
  var x = d2D(P520.AC, P520.V, P520.T, acf, v1) * (lo ? vf/P520.V[0] : 1) * FT * P520X[df];
  return {t:t, L:Lmm, H:Hmm, Ak:Ac, vk:vk, df:df, nc:nc + K.n, lt15:(lo || nc + K.n < 15), dp:tp*K.p*IN_WG, x:x, lo:lo}; }
var DUCT_GW = (function(){ var o = []; [200,250,300,350,400,450,500,600,700,800,1000,1200].forEach(function(L){ [100,150,200,250,300].forEach(function(H){ if(L >= 2*H) o.push([L,H]); }); }); return o; })();

// ---------- Γραμμικό σταθερών πτερυγίων: Price LBP, πυρήνας 15B (0°, βήμα 13 mm, λάμα 3 mm) – μετρικός πίνακας ----------
// στήλες: στατική Pa · L/s ανά m · NC (βάση μήκους 3 m) · ρίψη 0,25 m/s (βάση ενεργού μήκους 1,2 m), «Side Wall»
var LBP = {P:[2,5,9,14,20,27,36,45], H:{
 51:{Q:[34,51,68,85,102,119,136,153], N:[0,0,0,18,23,27,31,34], T:[2.1,3.7,4.9,6.1,7.0,7.9,8.5,9.1]},
 76:{Q:[59,90,119,149,178,208,239,268], N:[0,0,0,17,22,26,30,33], T:[3.0,4.3,5.8,7.0,7.9,9.1,10.4,11.6]},
 100:{Q:[87,129,172,215,259,302,344,387], N:[0,0,0,18,23,27,31,34], T:[3.4,5.2,6.4,7.6,9.1,10.4,11.3,12.8]},
 125:{Q:[112,166,222,277,333,387,443,499], N:[0,0,0,18,23,27,31,34], T:[4.0,5.5,7.0,8.2,9.8,11.0,12.2,13.4]},
 150:{Q:[136,206,274,342,410,480,548,617], N:[0,0,0,19,24,28,32,35], T:[4.6,6.1,7.3,8.8,10.4,11.9,12.5,14.0]}}};
// διόρθωση NC για μήκος (0 στα 3 m) και πολλαπλασιαστής ρίψης για ενεργό μήκος (1,0 στα 1,2 m) – σημειώσεις Price LBP
function dLbNCc(Lm){ return dClampLin([0.3,0.6,1.2,2.4,2.7,3,4.6,6.1,7.6,9.1], [-16,-11,-6,-3,-2,0,3,5,6,8], Lm); }
function dLbTc(Lm){ return dClampLin([0.3,1.2,3.0], [0.7,1.0,1.2], Lm); }
function dLbEval(Lmm, Hmm, q){ var R = LBP.H[Hmm]; if(!R) return null; var Lm = Lmm/1000, qm = q/3.6/Lm; if(qm > R.Q[R.Q.length-1]) return null;
  var lo = qm < R.Q[0], q1 = lo ? R.Q[0] : qm, f = lo ? qm/R.Q[0] : 1;
  var nc = dLin(R.Q, R.N.map(function(z){ return z || 15; }), q1), ps = dLin(LBP.P.length ? R.Q : R.Q, LBP.P, q1)*f*f, x = dLin(R.Q, R.T, q1)*f*dLbTc(Lm);
  return {t:"fx", L:Lmm, H:Hmm, Ak:Lm*Hmm/1000, vk:qm/1000/(Hmm/1000), nc:Math.max(15, nc) + dLbNCc(Lm), lt15:(lo || nc <= 15), dp:ps, x:x, lo:lo, qm:qm}; }
var DUCT_GL = (function(){ var o = []; [51,76,100,125,150].forEach(function(H){ for(var L = 600; L <= 3000; L += 100) o.push([L,H]); }); return o; })();
function dHLab(H){ return H === 51 ? 50 : H === 76 ? 75 : H; }

// ένα «στόμιο τοίχου» (Π1Π/Π2Π/σταθερό) – ίδια διεπαφή για όλα
function dGEval(t, Lmm, Hmm, q, df){ return t === "fx" ? dLbEval(Lmm, Hmm, q) : dWallEval(t, Lmm, Hmm, q, df); }
function dCurGT(){ return (DSt.gt === "fx" || DSt.gt === "p1" || DSt.gt === "dd") ? DSt.gt : "dd"; }
// ASHRAE (πίνακας ADPI, φορτίο ~125 W/m²): στόμιο τοίχου ψηλά T50/L 1,2–2,3, μέγιστη άνεση στο 1,6 · σλοτ 0,3–1,1
var ADPI = {wall:[1.2, 2.3], wbest:1.6, slot:[0.3, 1.1]};
// ταχύτητα στόμιου προσαγωγής ≤ 800 fpm (4,1 m/s) – οδηγία επιλογής Hart & Cooley (500–800 fpm)
// σλοτ μετωπικά στον τοίχο = «στόμιο τοίχου ψηλά» για το ADPI· σλοτ στο ταβάνι = «σλοτ»
function dSlotLim(){ return (typeof DSt !== 'undefined' && DSt.scon === 'f') ? ADPI.wall : ADPI.slot; }
var VK_MAX = 4.06, VK_GOOD = 3.56; // 700 fpm: «συνήθης στόχος» κατά Hart & Cooley
// επιλογή: NC ≤ όριο, ρίψη μέσα στα όρια ADPI και όσο πιο κοντά στο 1,6 × απόσταση (μέγιστη άνεση)· ισοβαθμία → μικρότερο
function dGrilleFit(q, gh, ncMax, depth, t){ t = t || dCurGT();
  var S = (t === "fx" ? DUCT_GL : DUCT_GW), L = [];
  S.forEach(function(g){ if(gh && g[1] > gh) return; (t === "fx" ? [0] : [0, 22.5, 45]).forEach(function(df){ var c = dGEval(t, g[0], g[1], q, df); if(c && !c.lo && c.nc <= ncMax && c.vk <= VK_MAX) L.push(c); }); });
  if(!L.length) return null; L.sort(function(a,b){ return (a.L*a.H - b.L*b.H) || ((a.df||0) - (b.df||0)); });
  if(!(depth > 0)) return L[0];
  var mid = ADPI.wbest*depth, by = function(a,b){ var d = Math.abs(a.x-mid) - Math.abs(b.x-mid); if(Math.abs(d) > 0.3) return d; var e = Math.abs(a.vk-VK_GOOD) - Math.abs(b.vk-VK_GOOD); return Math.abs(e) > 0.15 ? e : (a.L*a.H - b.L*b.H) || (a.df - b.df); };
  var ok = L.filter(function(c){ return c.x >= ADPI.wall[0]*depth && c.x <= ADPI.wall[1]*depth; }); if(ok.length){ ok.sort(by); ok[0].thr = true; return ok[0]; }
  return L.slice().sort(by)[0]; }

// ---------- Σλοτ: Price CF Custom Flow, «48" Length AS with Engineered Plenum (CFP)» ----------
// Κάθε τμήμα 1,2 m (48″) έχει δικό του πλένουμ και λαιμό Φ152/203/254 (6″/8″/10″). Πίεση = ολική του συνόλου σλοτ+πλένουμ+λαιμού.
// Πολλά τμήματα: NC + Table B · ρίψη: Table C (ενεργό μήκος 4 ft = 1,0 · 8 ft = 1,65) · επιστροφή: +3 NC (σημ. Price).
var CFP = {
 "1_1_152":{c:[60,90,120,150,180,210,240,270,300], p:[.021,.046,.082,.128,.185,.252,.329,.416,.514], n:[0,0,0,22,28,33,37,41,44], t:[10,15,21,23,26,28,30,31,33]},
 "1_1_203":{c:[60,95,130,165,200,235,270,305,340], p:[.015,.038,.071,.114,.167,.231,.304,.388,.483], n:[0,0,0,21,27,32,37,41,44], t:[10,16,22,25,27,29,31,33,35]},
 "1_1_254":{c:[60,95,130,165,200,235,270,305,340], p:[.013,.034,.063,.102,.150,.206,.273,.348,.432], n:[0,0,0,20,26,31,35,39,43], t:[10,16,22,25,27,29,31,33,35]},
 "1_1.5_152":{c:[75,105,135,165,195,225,255,285,315], p:[.028,.054,.089,.133,.186,.248,.319,.398,.486], n:[0,0,17,23,29,33,37,41,44], t:[11,15,19,23,25,27,29,30,32]},
 "1_1.5_203":{c:[75,110,145,180,215,250,285,320,355], p:[.019,.041,.071,.109,.156,.211,.275,.346,.426], n:[0,0,0,21,27,32,36,40,43], t:[11,16,20,24,26,28,30,32,34]},
 "1_1.5_254":{c:[75,110,145,180,215,250,285,320,355], p:[.017,.036,.062,.096,.136,.184,.240,.302,.372], n:[0,0,0,19,25,30,34,38,41], t:[11,16,20,24,26,28,30,32,34]},
 "1_2_203":{c:[85,130,175,220,265,310,355,400,445], p:[.014,.034,.061,.096,.140,.191,.251,.318,.394], n:[0,0,0,21,27,32,36,40,43], t:[10,16,22,25,27,29,32,33,35]},
 "1_2_254":{c:[85,135,185,235,285,335,385,435,485], p:[.011,.029,.054,.087,.128,.176,.233,.297,.370], n:[0,0,0,20,26,31,35,39,43], t:[10,17,23,26,28,31,33,35,37]},
 "1_2.5_254":{c:[95,155,215,275,335,395,455,515,575], p:[.009,.025,.048,.079,.117,.162,.216,.276,.344], n:[0,0,0,19,26,31,35,39,43], t:[10,17,23,26,28,31,33,35,37]},
 "1_3_254":{c:[105,175,245,315,385,455,525,595,665], p:[.009,.024,.047,.078,.116,.162,.216,.277,.346], n:[0,0,0,20,26,32,36,40,44], t:[10,17,22,25,28,31,33,35,37]},
 "2_1_203":{c:[75,130,185,240,295,350,405,460,515], p:[.008,.026,.052,.087,.131,.185,.248,.320,.401], n:[0,0,0,19,26,31,36,40,43], t:[11,19,23,26,29,31,34,36,38]},
 "2_1_254":{c:[75,135,195,255,315,375,435,495,555], p:[.006,.020,.042,.073,.111,.157,.211,.274,.344], n:[0,0,0,17,24,29,34,38,42], t:[11,19,23,27,30,32,35,37,39]},
 "2_1.5_203":{c:[100,160,220,280,340,400,460,520,580], p:[.013,.033,.063,.102,.150,.208,.275,.352,.438], n:[0,0,0,22,28,33,38,42,45], t:[11,18,23,26,28,31,33,35,37]},
 "2_1.5_254":{c:[100,165,230,295,360,425,490,555,620], p:[.009,.025,.049,.081,.120,.168,.223,.286,.357], n:[0,0,0,19,26,31,36,40,43], t:[11,18,23,26,29,31,34,36,38]},
 "2_2_203":{c:[130,200,270,340,410,480,550,620,690], p:[.015,.036,.066,.105,.153,.210,.276,.351,.434], n:[0,0,0,22,28,33,37,41,44], t:[11,17,23,26,28,30,32,34,36]},
 "2_2_254":{c:[130,210,290,370,450,530,610,690,770], p:[.010,.026,.049,.080,.118,.164,.217,.278,.346], n:[0,0,0,20,27,32,36,40,44], t:[11,18,24,27,29,32,34,36,38]},
 "2_2.5_254":{c:[160,250,340,430,520,610,700,790,880], p:[.011,.027,.051,.081,.119,.163,.215,.274,.340], n:[0,0,0,21,27,32,36,40,44], t:[11,17,23,26,28,31,33,35,37]},
 "2_3_254":{c:[205,310,415,520,625,730,835,940,1045], p:[.015,.035,.063,.098,.142,.194,.254,.322,.398], n:[0,0,16,23,29,34,38,42,45], t:[11,17,22,25,28,30,32,34,36]}};
var SLOT_SEC = 1.2; // m ανά τμήμα (48″)
var SLOT_ORDER = [[1,1],[1,1.5],[1,2],[2,1],[1,2.5],[2,1.5],[1,3],[2,2],[2,2.5],[2,3]]; // ≤ 2 σχισμές· μετά φαρδύτερη σχισμή
function dInch(w){ return w===1 ? '1″' : w===1.5 ? '1½″' : w===2 ? '2″' : w===2.5 ? '2½″' : '3″'; }
function dSlotMm(w){ return w===1 ? 25 : w===1.5 ? 38 : w===2 ? 51 : w===2.5 ? 63 : 76; }
function dSlotTk(k){ return k <= 1 ? 1.0 : 1.65; } // Table C (CF 48″): 4 ft → 0 · 8 ft → +65% (μεγαλύτερο μήκος: δεν δίνεται – κρατάμε +65%)
// k τμήματα των 1,2 m· o = {vmax (m/s στον λαιμό), vd (mm ψευδοροφής)}
function dSlotEval(q, n, w, Lm, ret, o){ o = o || {}; var k = Math.max(1, Math.round(Lm/SLOT_SEC)), qs = q/k/CFM, best = null;
  (o.D ? [o.D] : [152,203,254]).forEach(function(D){ var R = CFP[n+"_"+w+"_"+D]; if(!R || best && best.sc === 3) return; if(qs > R.c[R.c.length-1]) return;
    var lo = qs < R.c[0], c1 = lo ? R.c[0] : qs, f = lo ? qs/R.c[0] : 1;
    var nc = dLin(R.c, R.n.map(function(z){ return z || 15; }), c1), tp = dLin(R.c, R.p, c1)*f*f*IN_WG, t = dLin(R.c, R.t, c1)*f*FT*dSlotTk(k);
    var vn = q/k/3600/(Math.PI*D*D/4e6), hok = !(o.vd > 0) || D + 100 <= o.vd, vok = !(o.vmax > 0) || vn <= o.vmax, sc = (hok ? 2 : 0) + (vok ? 1 : 0), okv = sc === 3;
    var e = {slot:true, sc:sc, hok:hok, n:n, w:w, k:k, Lm:k*SLOT_SEC, D:D, vn:vn, okv:okv, ret:!!ret, vm:q/(k*SLOT_SEC), nc:Math.max(15, nc) + dNCn(k) + (ret ? 3 : 0), lt15:(lo || nc <= 15) && k === 1 && !ret, dp:tp, x:ret ? 0 : t, lo:lo};
    if(!best || sc > best.sc) best = e; });
  return best; }
function dSlotFitNW(q, n, w, ncMax, depth, ret, o){ var ok = [];
  for(var k = 1; k <= 8; k++){ var e = dSlotEval(q, n, w, k*SLOT_SEC, ret, o); if(e && e.nc <= ncMax) ok.push(e); }
  if(!ok.length) return null; var top = Math.max.apply(0, ok.map(function(e){ return e.sc; })); ok = ok.filter(function(e){ return e.sc === top; });
  if(ret || !(depth > 0)) return ok[0];
  var lim = dSlotLim(), f = ok.filter(function(e){ return e.x >= lim[0]*depth && e.x <= lim[1]*depth; }); if(f.length){ f[0].thr = true; return f[0]; }
  if(ok.every(function(e){ return e.x > lim[1]*depth; })) return ok.reduce(function(a,b){ return b.x < a.x ? b : a; });
  return ok[0]; }
function dSlotAuto(q, nct, dep, cap, ret, o){ var all = [], lim = dSlotLim();
  for(var i=0;i<SLOT_ORDER.length;i++) for(var k=1;k<=8;k++){ var e = dSlotEval(q, SLOT_ORDER[i][0], SLOT_ORDER[i][1], k*SLOT_SEC, ret, o); if(!e || e.nc > nct) continue;
    e.thr = ret || !(dep > 0) || (e.x >= lim[0]*dep && e.x <= lim[1]*dep); e.oi = i; all.push(e); }
  if(!all.length) return null;
  var inCap = all.filter(function(e){ return e.Lm <= cap + 0.01; }), pool = inCap.length ? inCap : all.slice().sort(function(a,b){ return a.Lm - b.Lm; }).slice(0, 1);
  var tests = [function(e){ return e.sc === 3 && e.thr; }, function(e){ return e.sc === 3; }, function(e){ return e.hok && e.thr; }, function(e){ return e.hok; }, function(e){ return e.thr; }, function(){ return true; }];
  for(var t=0;t<tests.length;t++){ var c = pool.filter(tests[t]); if(c.length) return c.sort(function(a,b){ return (a.oi - b.oi) || (a.k - b.k); })[0]; }
  return pool[0]; }
function dSlotLab(g){ return g.n+' σχισμ. '+dSlotMm(g.w)+' mm ('+dInch(g.w)+')'; }
function dLab(g){ return g.slot ? 'σλοτ '+dSlotLab(g)+' '+String(g.Lm).replace(".", ",")+' m' : g.L+'×'+(g.t==="fx" ? dHLab(g.H) : g.H)+' mm'; }
function dNCTxt(g){ return (g.lt15 || g.nc < 15.5 ? 'NC <15' : 'NC '+Math.round(g.nc)); }

// ---------- Γρίλια επιστροφής: Price 530 (σταθερές λάμες 45°, βήμα ¾″), χωρίς διάφραγμα: πίεση ×0,91, NC −5 ----------
var P530 = {V:[200,300,400,500,600,700,800,900,1000,1100], SP:[0.011,0.025,0.044,0.069,0.100,0.136,0.177,0.224,0.277,0.335],
 AC:[0.15,0.18,0.22,0.26,0.30,0.34,0.39,0.46,0.52,0.60,0.69,0.81,0.90,1.07,1.18,1.34,1.60,1.80,2.08,2.45,2.78,3.11,3.61,4.29,4.65,5.58,6.25],
 NC:[[15,15,15,19,24,28,32,35,38,40],[15,15,15,19,24,28,32,35,38,41],[15,15,15,20,25,29,33,36,39,41],[15,15,15,20,25,29,33,36,39,42],[15,15,15,21,26,30,33,37,40,42],[15,15,15,21,26,30,34,37,40,43],[15,15,15,21,26,31,34,37,40,43],[15,15,16,22,27,31,35,38,41,43],[15,15,16,22,27,31,35,38,41,44],[15,15,16,23,28,32,35,39,42,44],[15,15,17,23,28,32,36,39,42,45],[15,15,17,23,28,33,36,40,42,45],[15,15,18,24,29,33,37,40,43,45],[15,15,18,24,29,33,37,40,43,46],[15,15,18,25,29,34,37,41,43,46],[15,15,19,25,30,34,38,41,44,46],[15,15,19,25,30,35,38,41,44,47],[15,15,20,26,31,35,39,42,45,47],[15,15,20,26,31,35,39,42,45,48],[15,15,20,27,32,36,39,43,46,48],[15,15,21,27,32,36,40,43,46,48],[15,15,21,27,32,36,40,43,46,49],[15,15,22,28,33,37,41,44,47,49],[15,15,22,28,33,37,41,44,47,50],[15,15,22,28,33,38,41,44,47,50],[15,15,23,29,34,38,42,45,48,50],[15,15,23,29,34,38,42,45,48,51]]};
var DUCT_RG = [[300,150],[400,150],[400,200],[500,200],[600,200],[500,250],[600,250],[600,300],[800,300],[600,400],[800,400],[1000,400],[800,500],[1000,500],[1200,500],[1200,600]];
// φίλτρο G4 1″ (Airclean, pleated panel): καθαρό 25/30/55/75/87 Pa σε 1,25/1,5/2,0/2,5/3,0 m/s – ταχύτητα στην ονομαστική πρόσοψη
function dFilt(v){ return dClampLin([0,1.25,1.5,2.0,2.5,3.0], [0,25,30,55,75,87], v); }
// επιλογή γρίλιας επιστροφής: ταχύτητα στο φίλτρο ≤ 1,5 m/s → καθαρό φίλτρο ≤ 30 Pa, ώστε να μένει περιθώριο για τη σκόνη
function dRetEval(Lmm, Hmm, q){ var Ac = dAc(Lmm, Hmm), acf = Ac/0.0929, vf = q/3600/Ac/0.00508; if(acf < P530.AC[0] || acf > P530.AC[P530.AC.length-1] || vf > 1100) return null;
  var v1 = Math.max(200, vf), f = vf < 200 ? vf/200 : 1, nc = d2D(P530.AC, P530.V, P530.NC, acf, v1) - 5, sp = dLin(P530.V, P530.SP, v1)*f*f*0.91*IN_WG, vface = q/3600/(Lmm*Hmm/1e6);
  return {L:Lmm, H:Hmm, vk:vf*0.00508, v:vface, nc:Math.max(10, nc), lt15:nc < 15, gdp:sp, df:dFilt(vface), fok:vface <= 1.5}; }
function dRetG(Q, ncMax){ ncMax = ncMax || 30;
  for(var n=1;n<=3;n++){ var rg = null; DUCT_RG.forEach(function(g){ var e = dRetEval(g[0], g[1], Q/n); if(!e || !e.fok || e.nc + dNCn(n) > ncMax) return; if(!rg || g[0]*g[1] < rg.L*rg.H) rg = e; });
    if(rg){ rg.n = n; rg.nc += dNCn(n); rg.dp = rg.gdp + rg.df; return rg; } } return null; }

// ---------- Τοπικές απώλειες (σε πιέσεις ταχύτητας pd) ----------
// καμπύλη 90° εύκαμπτου, «φυσικό τέντωμα», μετρήσεις LBNL (Abushakra, Walker, Sherman 2002): Φ150 1,18 · Φ200 2,85 · Φ250 1,73
function dKbFlex(D){ return D <= 150 ? 1.18 : D <= 203 ? 2.85 : 1.73; }
var K_ENTRY = 0.5;  // είσοδος από το πλένουμ της μονάδας στον αγωγό (ακμή χωρίς στρογγύλεμα)
var K_BOX = 1.0;    // είσοδος αγωγού σε κουτί στομίου (LBNL: «boot» χωρίς στόμιο K ≈ 1,0)
var SLOT_NCT = {}; Object.keys(DUCT_RT).forEach(function(k){ SLOT_NCT[k] = DUCT_RT[k].lw; }); // όριο NC ανά χρήση (ίδιο για όλα τα στόμια)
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
  var posOk = DSt.ch !== "flex" || DSt.scon === "f" || (DSt.scon === "v" && DSt.gt === "slot");
  var s3done = gtOk && slOk && posOk && DSt.ed !== 3;
  var b3 = '<div class="dchips">'+chip("gcat","lin","Γραμμικό", lin)+(DSt.ch==="flex"?chip("gcat","slot","Σλοτ", sl):'')+'</div>';
  if(lin) b3 += '<div class="small" style="margin-top:6px">Τι πτερύγια;</div><div class="dchips">'+chip("gt","fx","Σταθερά", DSt.gt==="fx")+chip("gt","p1","Π1Π", DSt.gt==="p1")+chip("gt","dd","Π2Π", DSt.gt==="dd")+'</div>';
  if(DSt.ch === "flex" && DSt.gt) b3 += '<div class="small" style="margin-top:6px">Πού μπαίνει το στόμιο;</div><div class="dchips">'+chip("scon","f","Μετωπικά – στον τοίχο/φάλτσο, κάτω από το ταβάνι", DSt.scon==="f")+chip("scon","v","Στο ταβάνι – πρόσωπο με το ταβάνι", DSt.scon==="v")+'</div>'+(DSt.scon==="v" && DSt.gt!=="slot" ? '<div class="plwarn" style="margin-top:6px">Για Π1Π / Π2Π / γραμμικό στο ταβάνι δεν υπάρχουν μετρημένα στοιχεία (οι πίνακες είναι για τοίχο). Στο ταβάνι διάλεξε <b>σλοτ</b>, ή βάλε το γραμμικό μετωπικά.</div>' : '');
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
   '<label>Τύπος<select id="k_ty" class="kv"><option value="sup"'+(C.ty==="sup"?' selected':'')+'>Π2Π προσαγωγή (διπλής σειράς)</option><option value="p1"'+(C.ty==="p1"?' selected':'')+'>Π1Π προσαγωγή (μονής σειράς)</option><option value="fx"'+(C.ty==="fx"?' selected':'')+'>Γραμμικό σταθερά πτερύγια – προσαγωγή</option><option value="ret"'+(C.ty==="ret"?' selected':'')+'>Επιστροφή (γρίλια)</option>'+SLOT_ORDER.map(function(c){ var k = c[0]+"_"+c[1]; return '<option value="s'+k+'"'+(C.ty==="s"+k?' selected':'')+'>Σλοτ '+c[0]+' σχισμ. '+dSlotMm(c[1])+' mm – προσαγωγή</option><option value="r'+k+'"'+(C.ty==="r"+k?' selected':'')+'>Σλοτ '+c[0]+' σχισμ. '+dSlotMm(c[1])+' mm – επιστροφή</option>'; }).join("")+'</select></label></div>'+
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
  var nct = (rt.lw || 35) - dNCn(n), dpt = dNum(C.dep), e = null, ncl = function(z){ return z.lt15 || z.nc < 15.5 ? 'κάτω από NC 15' : 'NC '+f0(z.nc); };
  var ncVerdict = function(z){ var tot = {nc:z.nc + dNCn(n), lt15:z.lt15 && n === 1}, ov = tot.nc - (rt.lw||35); out.push('Θόρυβος στον χώρο <b>'+ncl(tot)+'</b>'+(n>1?' (και τα '+n+' στόμια μαζί, Price)':'')+' · όριο για '+esc(rt.n.toLowerCase())+': NC '+(rt.lw||35)+'.');
    if(ov > 5){ bad++; out.push('❌ Θα ακούγεται: '+f0(ov)+' NC πάνω από το όριο.'); } else if(ov > 0.5){ warn++; out.push('⚠ Λίγο πάνω από το όριο ('+f0(ov)+' NC).'); } else out.push('✅ Ήσυχο για '+esc(rt.n.toLowerCase())+'.'); };
  var thrVerdict = function(z, lim){ if(!(dpt > 0) || !(z.x > 0)) return; if(z.x < lim[0]*dpt){ warn++; out.push('⚠ Ρίψη ~'+f1(z.x)+' m: κάτω από '+String(lim[0]).replace('.',',')+' × '+f1(dpt)+' m (ASHRAE ADPI) – ο αέρας δεν φτάνει στο βάθος.'); }
    else if(z.x > lim[1]*dpt){ warn++; out.push('⚠ Ρίψη ~'+f1(z.x)+' m: πάνω από '+String(lim[1]).replace('.',',')+' × '+f1(dpt)+' m (ASHRAE ADPI) – ρεύμα αέρα στους ανθρώπους.'); } else out.push('✅ Ρίψη ~'+f1(z.x)+' m: μέσα στα όρια άνεσης (ASHRAE ADPI).'); };
  if(isS){ var nw = C.ty.slice(1).split("_"), ns = +nw[0], sw = +nw[1], rr = C.ty[0]==="r", Lm = L/1000, k = Math.max(1, Math.round(Lm/SLOT_SEC));
    var Dk = dNum(C.d), Din = [152,203,254].filter(function(z){ return Math.abs(z - Dk) <= 6; })[0];
    e = dSlotEval(q, ns, sw, k*SLOT_SEC, rr, Din ? {D:Din} : {}); if(!e && Din){ e = dSlotEval(q, ns, sw, k*SLOT_SEC, rr, {}); if(e) out.push('ℹ️ Για αυτό το σλοτ η Price δίνει πίνακα μόνο με λαιμό Φ'+e.D+' – υπολογίζω με αυτόν.'); }
    if(Dk > 0 && !Din) out.push('ℹ️ Πίνακες Price υπάρχουν για λαιμό Φ152 / Φ203 / Φ254· υπολογίζω με τον μικρότερο διαθέσιμο.');
    if(Math.abs(k*SLOT_SEC - Lm) > 0.05) out.push('ℹ️ Τα στοιχεία Price είναι ανά τμήμα 1,2 m με δικό του λαιμό: υπολογίζω '+k+' τμήμα'+(k>1?'τα':'')+' ('+String(k*SLOT_SEC).replace('.',',')+' m).');
    if(!e){ bad++; out.push('❌ Πάρα πολύς αέρας για σλοτ '+ns+' σχισμ. '+dSlotMm(sw)+' mm σε '+k+' τμήμα'+(k>1?'τα':'')+' 1,2 m – έξω από τον πίνακα Price. Περισσότερα τμήματα ή φαρδύτερη σχισμή.'); }
    else { dp += e.dp; out.push('Αέρας <b>'+f0(e.vm)+' m³/h ανά m</b> · λαιμός Φ'+e.D+' ανά τμήμα · πίεση σλοτ+πλένουμ ~'+f0(e.dp)+' Pa'+(rr?'':' · ρίψη ~<b>'+f1(e.x)+' m</b>'));
      ncVerdict(e); if(e.nc > nct){ var sug = dSlotAuto(q, nct, 0, 99, rr, {}); if(sug) out.push('Πρόταση: <b>'+dLab(sug)+'</b> → '+ncl(sug)+'.'); }
      if(!rr) thrVerdict(e, dSlotLim()); }
  } else if(C.ty === "ret"){
    e = dRetEval(L, H, q);
    if(!e){ bad++; out.push('❌ Έξω από τον πίνακα Price (μέγεθος ή ταχύτητα πάνω από 5,6 m/s): πολύ μικρή γρίλια.'); }
    else { dp += e.gdp; out.push('Ταχύτητα πυρήνα <b>'+f1(e.vk)+' m/s</b> · πίεση γρίλιας ~'+f0(e.gdp)+' Pa (Price 530, λάμες 45°).'); ncVerdict(e);
      out.push('Αν έχει φίλτρο G4: πρόσοψη '+f1(e.v)+' m/s → καθαρό φίλτρο ~'+f0(e.df)+' Pa ακόμα'+(e.v > 1.5 ? ' – πάνω από 1,5 m/s το φίλτρο «τρώει» πολλή στατική· μεγαλύτερη γρίλια.' : '.')); }
  } else {
    var t = C.ty==="p1" ? "p1" : C.ty==="fx" ? "fx" : "dd", Hk = H;
    if(t === "fx"){ Hk = [51,76,100,125,150].filter(function(h){ return Math.abs(dHLab(h) - H) <= 3 || Math.abs(h - H) <= 3; })[0]; }
    e = Hk ? dGEval(t, L, Hk, q, 0) : null;
    if(!e){ bad++; out.push(t === "fx" && !Hk ? '❌ Για γραμμικό σταθερών πτερυγίων υπάρχουν μετρήσεις Price για ύψος 50/75/100/125/150 mm και μήκος έως 3 m.' : '❌ Έξω από τον πίνακα Price: '+(q/3600/dAc(L,H) > 9 ? 'πάρα πολύς αέρας για το στόμιο (πάνω από 9 m/s).' : 'το μέγεθος δεν καλύπτεται.')); }
    else { dp += e.dp; out.push((t==="fx" ? 'Αέρας <b>'+f0(e.qm*3.6)+' m³/h ανά m</b>' : 'Ταχύτητα πυρήνα <b>'+f1(e.vk)+' m/s</b>')+' · ρίψη ~<b>'+f1(e.x)+' m</b> · πίεση ~'+f0(e.dp)+' Pa');
      if(e.lo) out.push('ℹ️ Πολύ λίγος αέρας για το στόμιο: κάτω από το πρώτο σημείο του πίνακα – ρίψη/πίεση κατά προσέγγιση, ο κρύος αέρας πέφτει κοντά στο στόμιο.');
      ncVerdict(e); if(e.nc > nct){ var g = dGrilleFit(q, 0, nct, dpt||0, t); if(g) out.push('Πρόταση: <b>'+dLab(g)+'</b> → '+ncl(g)+', ρίψη ~'+f1(g.x)+' m.'); }
      thrVerdict(e, ADPI.wall);
      if(t !== "fx" && dpt > 0 && e.x > ADPI.wall[1]*dpt){ [22.5,45].forEach(function(df){ var e2 = dGEval(t, L, H, q, df); if(e2 && e2.x <= ADPI.wall[1]*dpt) out.push('Με πτερύγια ανοιχτά '+String(df).replace('.',',')+'°: ρίψη ~'+f1(e2.x)+' m, '+ncl(e2)+', ~'+f0(e2.dp)+' Pa.'); }); }
      if(t !== "fx" && e.vk > VK_MAX){ warn++; out.push('⚠ Πάνω από 4,1 m/s στο στόμιο (οδηγία κατασκευαστών 2,5–4,1 m/s).'); } }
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
    '<div class="small" style="margin-top:6px">Υπολογισμός από τους πίνακες δοκιμών Price (ASHRAE 70): Π2Π = 520, Π1Π = 510, γραμμικό σταθερό = LBP 15B, σλοτ = CF με πλένουμ, επιστροφή = 530· χωρίς διάφραγμα στο στόμιο. NC στον χώρο με απόσβεση 10 dB. Άλλη μάρκα με ίδια διάσταση δίνει κοντινά, όχι ίδια, νούμερα.</div>';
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
  var gr = seg.map(function(sg){ var gh = Math.max(100, Math.floor((sg.D-100)/50)*50); return {gh:gh, g:dGrilleFit(qo, gh, (rt.lw||35) - dNCn(N), dep ? dep/0.7 : 0, dCurGT())}; }); // στόμιο πάνω σε εμφανή αγωγό: ρίψη −30% (Price)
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
    h += '<tr><td><b>'+(i+1)+'</b> στα '+f1((i+0.5)*sp)+' m</td><td><b>Φ'+sg.D+'</b><br><span class="small">'+f0(sg.q)+' m³/h · '+f1(sg.F.v)+' m/s</span></td><td>'+(g ? (sg.nb>1?'2 × ':'')+'<b>'+dLab(g)+'</b><br><span class="small">ρίψη ~'+f1(g.x*0.7)+' m · '+dNCTxt(g)+' · ~'+f0(g.dp)+' Pa'+(g.df ? ' · πτερύγια '+String(g.df).replace('.',',')+'°' : '')+'</span>' : '<span class="plwarn">δεν χωράει αθόρυβο στόμιο στο Φ'+sg.D+' – περισσότερα στόμια</span>')+'</td></tr>'; });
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
  Object.keys(gm).forEach(function(k){ bom.push("Καμπυλωτό στόμιο "+({fx:"γραμμικό σταθερών πτερυγίων", p1:"Π1Π (μονής σειράς)", dd:"Π2Π (διπλής σειράς)"})[dCurGT()]+" για κυκλικό αγωγό "+k+" mm με ρυθμιστή όγκου: "+gm[k]+" τεμ."); });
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
  h += '<div class="small" style="margin-top:6px">Αγωγός: ταχύτητα ≤ 4,5 m/s, τριβή ≤ 1 Pa/m (σπιράλ γαλβανιζέ). Ρίψη στομίων πάνω σε εμφανή αγωγό −30% (Price). Πηγές: '+DUCT_SRC.map(esc).join(" · ")+'</div>';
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
  if(!(q1||m1) || !DSt.ch || !DSt.gt || DSt.ed) return false; if((DSt.gt==="slot") && !DSt.srSet) return false; if(DSt.ch==="flex" && DSt.scon!=="f" && !(DSt.scon==="v" && DSt.gt==="slot")) return false; return DSt.ch==="exp" || ["one","multi","pro"].indexOf(DSt.md) >= 0; }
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
      // τα λιγότερα στόμια που: βγαίνουν ήσυχα (NC με Price Table B για πολλά στόμια), η ρίψη είναι μέσα στα όρια ADPI, το σλοτ χωράει στον τοίχο, το κανάλι χωράει στο κενό
      for(var nn=1; nn<=12; nn++){ var qa = Q/nn, ncn = (rtS.lw||35) - dNCn(nn*MU), gq = (DSt.gt==="slot") ? dSlotAuto(qa, ncn, dep0, La > 0 ? La/(nn*MU)*0.8 : 3*SLOT_SEC, false, {vmax:Math.min(rtS.v,3.5), vd:vda}) : dGrilleFit(qa, ghS, ncn, dep0);
        if(!gq || gq.nc > ncn || (dep0 > 0 && !gq.thr) || (gq.slot && La > 0 && gq.Lm > La/(nn*MU)*0.8 + 0.01)) continue;
        var fit = false; for(var k3=0;k3<DLa.length;k3++){ var F3 = dFric(qa, DLa[k3], epa); if(F3.v <= rtS.v && F3.R <= 1.0){ fit = !(vda > 0) || DLa[k3] + 30 <= vda; break; } }
        if(!fit && !gq.slot) continue; nU = nn; break; }
      if(!nU){ for(var nn2=1; nn2<=12; nn2++){ var ncn2 = (rtS.lw||35) - dNCn(nn2*MU), gq2 = (DSt.gt==="slot") ? dSlotAuto(Q/nn2, ncn2, 0, 99, false) : dGrilleFit(Q/nn2, ghS, ncn2, dep0); if(gq2 && gq2.nc <= ncn2){ nU = nn2; break; } } } if(!nU) nU = 12; }
    rows = []; for(var j=0;j<nU;j++) rows.push({rt:SP.rt, m2:"", dep:SP.W, len:SP.len, bn:""});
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
    var len = dNum(r.len) || 0, bn = isNaN(parseInt(r.bn)) ? (DSt.t==="spiro" ? 0 : 2) : parseInt(r.bn), dep = dNum(r.dep) || 0;
    var g, two = null, rg2 = null, nIn = SPinfo ? SPinfo.n*MU : 1, nct = (rt.lw || 35) - dNCn(nIn); // πολλά στόμια στον ίδιο χώρο: Price Table B
    var spg = null, so = {vmax:Math.min(rt.v, 3.5), vd:vd};
    if(DSt.gt === "slot"){ var capS = (SPinfo && SPinfo.L > 0) ? Math.max(SLOT_SEC, SPinfo.L/(SPinfo.n*MU)*0.8) : 3*SLOT_SEC;
      if(DSt.sr === "1"){ // μισό προσαγωγή / μισό επιστροφή, ίδιο σλοτ
        for(var oi=0; oi<SLOT_ORDER.length && !g; oi++){ var n3 = SLOT_ORDER[oi][0], w3 = SLOT_ORDER[oi][1], a1 = dSlotFitNW(qi, n3, w3, nct, dep, false, so), a2 = dSlotFitNW(qi, n3, w3, nct, 0, true, so); if(!a1 || !a2) continue; var Lh = Math.max(a1.Lm, a2.Lm); if(2*Lh <= capS + 0.01 || oi === SLOT_ORDER.length-1){ g = dSlotEval(qi, n3, w3, Lh, false, so); rg2 = dSlotEval(qi, n3, w3, Lh, true, so); } } }
      else g = dSlotAuto(qi, nct, dep, capS, false, so);
      if(g){ spg = g.k; d = {D:g.D, F:dFric(qi/g.k, g.D, eps), n:g.k}; } } // ένα εύκαμπτο ίδιας διαμέτρου με τον λαιμό σε κάθε τμήμα 1,2 m
    else { g = dGrilleFit(qi, gh, nct, dep);
      if(!g){ var g2 = dGrilleFit(qi/2, gh, nct - 3, dep); if(g2) two = g2; } }
    var gd = g ? g.dp : (two ? two.dp : 0), Kb = DSt.t==="spiro" ? 0.25 : dKbFlex(d.D);
    // αγωγός (ASHRAE, εύκαμπτο τεντωμένο) + καμπύλες (LBNL) + είσοδος από το πλένουμ της μονάδας + κουτί στομίου (LBNL «boot» K≈1,0· στο σλοτ μέσα στον πίνακα Price) + στόμιο
    var dp = d.F.R*len + bn*Kb*d.F.pd + K_ENTRY*d.F.pd + (g && g.slot ? 0 : K_BOX*d.F.pd) + gd;
    return {i:i, q:qi, rt:rt, d:d, g:g, two:two, sr:rg2, spg:spg, dp:dp, fr:d.F.R*len, len:len, dep:dep, ach:(haveA && Hc>0) ? qi/(A[i]*Hc) : null};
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
    h += '<div class="plnote" style="background:#e6f0ff;color:#0b2a55">'+(MU>1?'<b>'+MU+' μηχανήματα</b> × ':'')+'<b>'+SPinfo.n+' στόμια</b>'+(MU>1?' το καθένα = <b>'+NT+' στόμια</b> συνολικά':'')+(SPinfo.auto?' (τα λιγότερα που βγαίνουν ήσυχα, με σωστή ρίψη, μονό κανάλι που χωράει στο κενό και απόσταση μεταξύ τους όχι μεγαλύτερη από τη ρίψη)':'')+'.'+
      (SPinfo.L>0 ? ' Βάλ\'τα ομοιόμορφα στον τοίχο των '+f1(SPinfo.L)+' m: ένα κάθε ~'+f1(SPinfo.L/NT)+' m, το πρώτο ~'+f1(SPinfo.L/NT/2)+' m από τη γωνία.' : '')+
      
      (MU>1?' Κάθε μηχάνημα με δικό του plenum, κανάλια και επιστροφή· ο υπολογισμός παρακάτω είναι για ένα μηχάνημα.':'')+'</div>';
    haveA = true; }
  if(SPinfo && SPinfo.L > 0 && (DSt.gt==="slot")){ var totS = res.reduce(function(a,x){ return a + (x.g && x.g.slot ? x.g.Lm*(x.sr?2:1) : 0); }, 0)*MU; if(totS > SPinfo.L) W.push("Τα σλοτ βγαίνουν συνολικά "+f1(totS)+" m αλλά ο τοίχος είναι "+f1(SPinfo.L)+" m: διάλεξε περισσότερες σχισμές (κοντύτερα στόμια)"+(DSt.sr==="1"?" ή ξεχωριστή γρίλια επιστροφής":"")+"."); }
  if(!haveA) W.push("Δεν έγραψες m² σε όλους τους χώρους: μοίρασα τον αέρα ίσα. Με τα m² ο αέρας μοιράζεται ανάλογα με τον χώρο.");
  h += '<table class="dtab"><tr><th>Στόμιο</th><th>Αέρας</th><th>Κανάλι</th><th>Στόμιο προσαγωγής</th></tr>';
  res.forEach(function(x){
    var gtxt = x.g && x.g.slot ? '<b>'+(x.sr ? 'Σλοτ '+dSlotLab(x.g)+' '+String(x.g.Lm*2).replace(".",",")+' m</b><br><span class="small">'+String(x.g.Lm).replace(".",",")+' m προσαγωγή + '+String(x.sr.Lm).replace(".",",")+' m επιστροφή</span><br>' : '<b>'+dLab(x.g)+'</b><br>')+'<span class="small">'+(x.spg ? x.spg+' τμήμα'+(x.spg>1?'τα':'')+' 1,2 m, '+x.spg+' λαιμ'+(x.spg>1?'οί':'ός')+' Φ'+x.g.D+' '+(DSt.scon==="v"?'από πάνω (σλοτ πρόσωπο με το ταβάνι)':'από πίσω (σλοτ μετωπικά, κάτω από το ταβάνι)')+(x.sr?' για την προσαγωγή και ίδια για την επιστροφή':'')+'<br>' : '')+f0(x.g.vm)+' m³/h ανά m · ρίψη ~'+f1(x.g.x)+' m · '+dNCTxt(x.g)+(x.sr?' / επιστρ. '+dNCTxt(x.sr):'')+' · ~'+f0(x.g.dp)+' Pa</span>' :
      x.g ? '<b>'+dLab(x.g)+'</b><br><span class="small">'+(x.g.t==="fx" ? f0(x.g.qm*3.6)+' m³/h ανά m' : f1(x.g.vk)+' m/s')+' · ρίψη ~'+f1(x.g.x)+' m · '+dNCTxt(x.g)+' · ~'+f0(x.g.dp)+' Pa'+(x.g.df ? '<br>πτερύγια ανοιχτά '+String(x.g.df).replace('.',',')+'° (εκτροπή) για να κοντύνει η ρίψη' : '')+(DSt.ch==="flex"?'<br>'+'μετωπικά κάτω από το ταβάνι, λαιμός από πίσω':'')+'</span>' :
      (x.two ? '<b>2 × '+dLab(x.two)+'</b><br><span class="small">ένα στόμιο δεν βγαίνει αθόρυβο</span>' : '<span class="plwarn">δεν βρέθηκε στόμιο – βάλε περισσότερα στόμια</span>');
    h += '<tr><td><b>'+(x.i+1)+'</b> '+esc(x.rt.n)+'</td><td>'+f0(x.q)+' m³/h</td><td><b>'+(x.d.n>1?x.d.n+' × ':'')+'Φ'+x.d.D+'</b>'+(x.d.n>1?'<br><span class="small">'+(x.spg?'ένα εύκαμπτο σε κάθε λαιμό':'παράλληλα (χωράνε στο κενό)')+'</span>':'')+'<br><span class="small">'+f1(x.d.F.v)+' m/s · '+f1(x.d.F.R)+' Pa/m</span>'+(function(){ var rc = DSt.t==="flex" ? null : dRect(x.d.D, vd > 0 ? vd-30 : 0); return rc ? '<br><span class="small">ή ορθογώνιο '+rc.a+'×'+rc.b+'</span>' : ''; })()+'</td><td>'+gtxt+'</td></tr>';
    if((DSt.gt==="slot") && !x.g) W.push("Στόμιο "+(x.i+1)+": ο αέρας ("+f0(x.q)+" m³/h) είναι πολύς για ένα σλοτ – βάλε περισσότερα στόμια στον χώρο.");
    if(x.g && x.g.nc > (SLOT_NCT[rows[x.i].rt]||35)) W.push("Στόμιο "+(x.i+1)+": "+dNCTxt(x.g)+" – πάνω από το όριο NC "+(SLOT_NCT[rows[x.i].rt]||35)+" για "+x.rt.n.toLowerCase()+". Βάλε περισσότερα στόμια στον χώρο.");
    if(x.g && x.g.slot && vd > 0 && x.d.D + 100 > vd) W.push("Στόμιο "+(x.i+1)+": το πλένουμ του σλοτ με λαιμό Φ"+x.d.D+" θέλει ύψος ≈ "+(x.d.D+100)+" mm – η ψευδοροφή έχει "+vd+" mm.");
    if(x.g && x.g.slot && x.g.vn > Math.min(x.rt.v, 3.5) + 0.05) W.push("Στόμιο "+(x.i+1)+": ταχύτητα στον λαιμό Φ"+x.g.D+" "+f1(x.g.vn)+" m/s – πάνω από τα "+f1(Math.min(x.rt.v,3.5))+" m/s, μπορεί να ακούγεται. Περισσότερα τμήματα ή φαρδύτερο σλοτ.");
    if(x.d.big) W.push("Στόμιο "+(x.i+1)+": ο αέρας είναι πολύς για ένα κανάλι – βάλε δύο κανάλια προς τον χώρο ή κεντρικό κανάλι.");
    if(x.d.nofit) W.push("Στόμιο "+(x.i+1)+": το Φ"+x.d.D+" δεν χωράει στο κενό των "+f0(vd/10)+" cm (θέλει ~"+Math.ceil((x.d.D+30)/10)+" cm με τη μόνωση). Λύση: δύο μικρότερα κανάλια ή οβάλ/ορθογώνιο κανάλι.");
    if(x.g && x.dep > 0 && !x.g.thr){ var lim = x.g.slot ? dSlotLim() : ADPI.wall; W.push("Στόμιο "+(x.i+1)+": ρίψη ~"+f1(x.g.x)+" m για απόσταση "+f1(x.dep)+" m – έξω από τα όρια άνεσης ASHRAE (ρίψη "+String(lim[0]).replace(".",",")+"–"+String(lim[1]).replace(".",",")+" × απόσταση). "+(x.g.x > lim[1]*x.dep ? (x.g.slot ? "Περισσότερα σλοτ με λιγότερο αέρα το καθένα." : "Περισσότερα στόμια με λιγότερο αέρα το καθένα.") : "Το στόμιο δεν θα φτάνει τον αέρα στο βάθος – βάλ' το στη μικρή πλευρά ή πρόσθεσε στόμιο απέναντι.")); }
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
  h += '<div class="psec"><div class="pst">📊 Στατική πίεση (πιο δυσμενής διαδρομή + επιστροφή)</div><div class="psb">Προσαγωγή ~'+f0(worst)+' Pa · επιστροφή ~'+f0(rdp)+' Pa · σύνολο ~'+f0(tot)+' Pa'+vv+''+(DSt.t==="flex" ? (function(){ var tc = Math.max.apply(0, res.map(function(x){ return x.dp + x.fr*3; })) + rdp; return '<br><span class="small">Το εύκαμπτο υπολογίστηκε τεντωμένο. Αν μείνει μαζεμένο, η τριβή του γίνεται έως ×4 (μετρήσεις LBNL) → σύνολο ~'+f0(tc)+' Pa'+(E.nom!=null && tc > E.nom ? ' – δεν το σηκώνει η ονομαστική στατική' : '')+'. Κόψε το εύκαμπτο στο μήκος του και τέντωσέ το, με στήριγμα κάθε ~1,2–1,5 m και χωρίς «κοιλιές».</span>'; })() : '')+'</div></div>';
  if(Hc > 3.5) W.push("Ψηλό ταβάνι ("+f1(Hc)+" m): στη θέρμανση ο ζεστός αέρας μένει ψηλά – γύρνα τις οριζόντιες περσίδες προς τα κάτω τον χειμώνα.");
  if(gc > 30) W.push("Το στόμιο είναι "+f0(gc)+" cm κάτω από το ταβάνι: χάνεται το φαινόμενο Coanda και ο κρύος αέρας «πέφτει» νωρίτερα. Καλύτερα ως 20–30 cm από το ταβάνι.");
  res.forEach(function(x){ if(x.ach != null) x.achTxt = f1(x.ach); });
  if(W.length) h += '<div class="plnote">'+W.map(function(w){ return "⚠ "+esc(w); }).join("<br>")+'</div>';
  h += '<div class="small" style="margin-top:8px">Στόμια από τους πίνακες δοκιμών Price (ASHRAE 70): '+(DSt.gt==='slot'?'σλοτ Custom Flow 48″ με πλένουμ':({fx:'γραμμικό σταθερών πτερυγίων LBP 15B', p1:'Π1Π (510)', dd:'Π2Π (520)'})[dCurGT()])+', χωρίς διάφραγμα στο στόμιο (ρύθμιση με το κλαπέτο του λαιμού). Άλλη μάρκα στην ίδια διάσταση δίνει κοντινά, όχι ίδια, νούμερα – για άλλη μάρκα έλεγξε στο «Έχω ήδη στόμιο» με τα δικά της στοιχεία. Παραδοχές: 2 καμπύλες εύκαμπτου ανά κλάδο, εύκαμπτο τεντωμένο, ψύξη με φορτίο ~125 W/m² για τα όρια ρίψης.</div>'+
    '<div class="small" style="margin-top:4px">Πηγές: '+DUCT_SRC.map(esc).join(" · ")+(U && U.src ? ' · Μονάδα: '+esc(U.src) : '')+'</div>';
  // ---- λίστα υλικών ----
  var mu = MU || 1, bom = [], dm = {}, gm = {}, bx = {}, ln = {}, noLen = false, typ = DSt.t==="spiro" ? "γαλβανιζέ σπιράλ" : "εύκαμπτο μονωμένο";
  res.forEach(function(x){ var k = "Φ"+x.d.D; if(!(x.len > 0)) noLen = true; dm[k] = (dm[k]||0) + (x.len||0)*x.d.n*mu*(x.sr ? 2 : 1);
    ln[k] = (ln[k]||0) + x.d.n*mu*(x.sr ? 2 : 1); if(!(x.g && x.g.slot)) bx[k] = (bx[k]||0) + x.d.n*mu;
    if(x.g && x.g.slot){ var gks = "Σλοτ "+x.g.n+" σχισμ. πλάτους "+dSlotMm(x.g.w)+" mm ("+dInch(x.g.w)+") μήκους "+String(x.sr ? x.g.Lm*2 : x.g.Lm).replace(".",",")+" m"+(x.sr?" (μισό προσαγωγή / μισό επιστροφή, με διαχωριστικό στο πλένουμ)":"")+" με πλένουμ ύψους ≥ "+(x.d.D+100)+" mm και "+(x.d.n*(x.sr?2:1))+" λαιμ"+(x.d.n*(x.sr?2:1)>1?"ούς":"ό")+" Φ"+x.d.D+" ("+x.g.k+" τμήμα"+(x.g.k>1?"τα":"")+" 1,2 m)"; gm[gks] = (gm[gks]||0) + mu; }
    else if(x.g){ var gk = dLab(x.g).replace(" mm","")+(x.g.df ? " (πτερύγια "+String(x.g.df).replace(".",",")+"°)" : ""); gm[gk] = (gm[gk]||0) + mu; } else if(x.two){ var gk2 = dLab(x.two).replace(" mm",""); gm[gk2] = (gm[gk2]||0) + 2*mu; } });
  Object.keys(dm).forEach(function(k){ bom.push("Κανάλι "+typ+" "+k+": "+(dm[k] > 0 ? Math.ceil(dm[k]*1.1)+" m (+10% φύρα)" : "– γράψε μήκη")); });
  if(rd) bom.push("Κανάλι επιστροφής "+typ+" "+(rd.n?rd.n+"×":"")+"Φ"+rd.D+": "+Math.ceil(rl*1.1*(rd.n||1)*mu)+" m");
  Object.keys(gm).forEach(function(k){ bom.push((/^(Γραμμικό|Σλοτ)/.test(k) ? k : "Στόμιο προσαγωγής "+({fx:"γραμμικό σταθερών πτερυγίων", p1:"Π1Π (μονής σειράς πτερυγίων)", dd:"Π2Π (διπλής σειράς πτερυγίων)"})[dCurGT()]+" "+k+" mm, χωρίς διάφραγμα")+": "+gm[k]+" τεμ."); });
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
    res.forEach(function(x){ L.push("Στόμιο "+(x.i+1)+" ("+x.rt.n+"): "+f0(x.q)+" m³/h · κανάλι "+(x.d.n>1?x.d.n+"×":"")+"Φ"+x.d.D+" · στόμιο "+(x.g && x.g.slot ? dLab(x.g)+(x.sr?" + "+String(x.sr.Lm).replace(".",",")+" m επιστροφή":"")+" ("+x.g.k+" λαιμοί Φ"+x.g.D+", "+dNCTxt(x.g)+", ρίψη ~"+f1(x.g.x)+" m)" : x.g ? dLab(x.g)+" ("+dNCTxt(x.g)+", ρίψη ~"+f1(x.g.x)+" m"+(x.g.df?", πτερύγια "+String(x.g.df).replace(".",",")+"°":"")+")" : x.two ? "2×"+dLab(x.two) : "–")); });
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
