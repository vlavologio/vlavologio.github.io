// ===== Ανάγνωση ταμπέλας (OCR): μία φωτογραφία → μάρκα, μοντέλο, εργοστάσιο, ψυκτικό, σειριακός =====
var OCR_CONF = {"0":"O","O":"0","1":"I","I":"1","L":"1","6":"G","G":"6","5":"S","S":"5","8":"B","B":"8","2":"Z","Z":"2","4":"A","A":"4","Q":"0","D":"0"};
function ocrVariants(tok){
  var out = [tok], pos = [];
  for(var i=0;i<tok.length;i++) if(OCR_CONF[tok[i]]) pos.push(i);
  pos = pos.slice(-6);                                  // οι αλλαγές γίνονται συνήθως στο τέλος (π.χ. 18IG → 1816)
  var n = Math.min(1<<pos.length, 64);
  for(var m=1;m<n;m++){ var a = tok.split(""); for(var j=0;j<pos.length;j++) if(m & (1<<j)) a[pos[j]] = OCR_CONF[a[pos[j]]]; out.push(a.join("")); }
  return out;
}
// λέξεις της ταμπέλας που δεν είναι ποτέ μάρκα (για να μη «μοιάσουν» με μάρκα κατά λάθος)
var GENW = /^(SPLIT|CONDITIONER|CONDITIONING|INDOOR|OUTDOOR|INVERTER|HEATING|COOLING|CAPACITY|REFRIGERANT|VOLTAGE|PRESSURE|WEIGHT|MOISTURE|PROTECTION|OPERATING|CURRENT|FREQUENCY|SERIAL|NUMBER|RATED|INPUT|POWER|SUPPLY|CLIMATE|SYSTEM|SERIES|DESIGN|EUROPE|MODEL|ENERGY|CHARGE|SUCTION|DISCHARGE|MAXIMUM|MINIMUM|NOMINAL|STANDARD|CONTAINS|FLUORINATED|GREENHOUSE|PRODUCT|WARNING|CAUTION)$/;
function plLev(a, b){ var m = a.length, n = b.length, p = [], i, j; for(j=0;j<=n;j++) p[j] = j;
  for(i=1;i<=m;i++){ var q = [i]; for(j=1;j<=n;j++) q[j] = Math.min(p[j]+1, q[j-1]+1, p[j-1]+(a[i-1]===b[j-1]?0:1)); p = q; } return p[n]; }
// Η επωνυμία του κατασκευαστή όπως τυπώνεται στην ταμπέλα → εργοστάσιο. (Είναι αυτό που γράφει η ίδια η ταμπέλα· όχι εκτίμηση.)
var PLMFR = [
  {o:"midea", n:"Midea", re:/G\.?\s?D\.?\s*M[I1L]DEA|M[I1L]DEA\s*(A[I1L]R|GROUP|HEAT|ELECTR|REFR)|FOSHAN\s*SHUNDE\s*M[I1L]DEA|WUHU\s*MATY|M[I1L]DEA\b[^\n]{0,40}(CO\.?,?\s*LTD|EQU[I1]PMENT)/},
  {o:"gree", n:"Gree", re:/GREE\s*ELECTR[I1L]C|GREE\b[^\n]{0,30}ZHUHA[I1L]|ZHUHA[I1L]\s*GREE/},
  {o:"aux", n:"AUX", re:/N[I1L]NGBO\s*AUX|AUX\s*(A[I1L]R|ELECTR[I1L]C|GROUP)/},
  {o:"tcl", n:"TCL", re:/TCL\s*A[I1L]R\s*COND|TCL\b[^\n]{0,30}(ZHONGSHAN|WUHAN)|TCL\s*(HOME|DE.?LONGH[I1L])/},
  {o:"haier", n:"Haier", re:/Q[I1L]NGDAO\s*HA[I1L]ER|HA[I1L]ER\s*(A[I1L]R|GROUP|ELECTR|OVERSEAS)/},
  {o:"hisense", n:"Hisense", re:/H[I1L]SENSE\s*\(?\s*(GUANGDONG|SHANDONG|ZHEJ[I1L]ANG)|H[I1L]SENSE\s*(A[I1L]R|HOME|KELON|INTERNAT|GROUP|H[I1L]TACH[I1L])|Q[I1L]NGDAO\s*H[I1L]SENSE/},
  {o:"daikin", n:"Daikin", re:/DA[I1L]K[I1L]N\s*(INDUSTR|EUROPE|A[I1L]R)/},
  {o:"me", n:"Mitsubishi Electric", re:/M[I1L]TSUB[I1L]SH[I1L]\s*ELECTR[I1L]C/},
  {o:"mhi", n:"Mitsubishi Heavy", re:/M[I1L]TSUB[I1L]SH[I1L]\s*HEAVY/},
  {o:"fujitsu", n:"Fujitsu", re:/FUJ[I1L]TSU\s*GENERAL/},
  {o:"toshiba", n:"Toshiba", re:/TOSH[I1L]BA\s*(CARR[I1L]ER|L[I1L]FESTYLE|HA\b|A[I1L]R)/},
  {o:"panasonic", n:"Panasonic", re:/PANASON[I1L]C\s*(CORP|APPL|MARKET|HOLD|A[I1L]R)/},
  {o:"lg", n:"LG", re:/\bLG\s*ELECTRON[I1L]CS/},
  {o:"samsung", n:"Samsung", re:/SAMSUNG\s*ELECTRON[I1L]CS/},
  {o:"hitachi", n:"Hitachi", re:/JOHNSON\s*CONTROLS.{0,3}H[I1L]TACH[I1L]|H[I1L]TACH[I1L]\s*(A[I1L]R|APPL|GLOBAL)/},
  {o:"chigo_o", n:"Chigo", re:/CH[I1L]GO\s*(A[I1L]R|HEAT)|GUANGDONG\s*CH[I1L]GO/}
];
function plFacBrand(o){ var nm = (PLMFR.filter(function(m){ return m.o===o; })[0]||{}).n || ""; return BRANDS.some(function(b){ return b.n===nm; }) ? nm : ""; }
// λέξη-κλειδί της επωνυμίας, για όταν ο αναγνώστης κάνει ένα λάθος γράμμα («MIDGA», «ZHUHAl»). Μετράει μόνο σε γραμμή που μοιάζει με επωνυμία εταιρείας.
var PLMFK = [["MIDEA","midea"],["ZHUHAI","gree"],["NINGBO","aux"],["ZHONGSHAN","tcl"],["HAIER","haier"],["HISENSE","hisense"],["DAIKIN","daikin"],["FUJITSU","fujitsu"],["PANASONIC","panasonic"],["SAMSUNG","samsung"]];
function plateMfr(text){ var T = String(text||"").toUpperCase(), r = null; PLMFR.some(function(m){ var x = T.match(m.re); if(!x) return false;
  var ln = T.split(/\n+/).filter(function(l){ return m.re.test(l); })[0] || x[0]; r = {o:m.o, n:m.n, txt:ln.replace(/^.*?(MANUFACTUR\w*|PRODUCED)\s*(BY)?\s*[:;.]?\s*/,"").replace(/\s+/g," ").trim().slice(0, 70)}; return true; });
  if(!r) T.split(/\n+/).some(function(l){ if(!/CO\.?,?\s*LTD|\bLTD\b|\bINC\b|\bCORP|EQU[I1L]PMENT|APPL[I1L]ANCES|ELECTR[I1L]C\s+CO|A[I1L]R.?COND[I1L]T[I1L]ON\w*\s+(EQU|CO\b|GENERAL)/.test(l)) return false;
    var tk = l.split(/[^A-Z0-9]+/); return PLMFK.some(function(k){ if(!tk.some(function(t){ return Math.abs(t.length-k[0].length) <= 1 && plLev(t, k[0]) <= 1; })) return false;
      if(k[1]==="aux" && !tk.some(function(t){ return /^A[UV][XK]$/.test(t); })) return false;
      var m = PLMFR.filter(function(z){ return z.o===k[1]; })[0]; r = {o:k[1], n:m.n, txt:l.replace(/^.*?(MANUFACTUR\w*|PRODUCED)\s*(BY)?\s*[:;.]?\s*/,"").replace(/\s+/g," ").trim().slice(0, 70), fz:1}; return true; }); });
  return r; }
function plateParse(raw){
  var T = String(raw||"").toUpperCase().replace(/[“”«»]/g,'"'), lines = T.split(/\n+/).map(function(l){ return l.trim(); }).filter(Boolean);
  var R = {brands:[], model:"", modelRaw:"", hit:null, ref:"", chg:"", date:"", w:[]};
  // γραμμές με επωνυμία εταιρείας (κατασκευαστής/εισαγωγέας): δεν είναι το λογότυπο της μάρκας
  var BAD = /IMPORT|MANUFACTUR|PRODUCED|ADDRESS|DISTRIBUT|TRADING|S\.P\.A|GMBH|\bLTD\b|CO\.?,?\s*LTD|\bINC\b|\bCORP|LIMITED|APPLIANCES|INDUSTRIES|ELECTRONICS|\bPARK\b|\bROAD\b|\bVIA\b|CHINA|ITALY|THAILAND/, after = 0;
  var logoLines = lines.filter(function(l){ var bad = BAD.test(l); if(/IMPORT|MANUFACTUR|ADDRESS/.test(l)) after = 3; else if(after > 0) after--; return (!bad && !(after > 0 && !/^[^A-Z]*[A-Z]+[^A-Z]*$/.test(l))) || (!bad && /^[^A-Z]*[A-Z]+[^A-Z]*$/.test(l)); }).filter(function(l){ return !PLMFR.some(function(m){ return m.re.test(l) && !(/^(me|mhi)$/.test(m.o) && !/CORP|LTD|INDUSTR|SYSTEMS|\bCO\b/.test(l)); }); });  /* «Mitsubishi Electric/Heavy» σκέτο = λογότυπο, όχι επωνυμία */
  // λογότυπα με αραιά γράμματα («L G», «A R G O») διαβάζονται χωριστά: τα ενώνουμε
  var unsp = function(l){ return l.replace(/(?:^|[^A-Z0-9])((?:[A-Z][ .]){1,9}[A-Z])(?![A-Z0-9])/g, function(m, g){ return " "+g.replace(/[ .]/g,"")+" "; }); };
  var flat = " "+logoLines.map(unsp).join(" ").replace(/[^A-Z0-9]+/g," ")+" ";
  var flatAll = " "+T.replace(/[^A-Z0-9]+/g," ")+" ", flatImp = " "+lines.filter(function(l){ return /IMPORT|DISTRIBUT/.test(l); }).join(" ").replace(/[^A-Z0-9]+/g," ")+" ";
  var addB = function(n, ix, src){ if(R.brands.indexOf(n)<0){ R.brands.push(n); R.bpos = R.bpos||{}; R.bpos[n] = ix; R.bsrc = R.bsrc||{}; R.bsrc[n] = src; } };
  BRANDS.forEach(function(b){ if(b.n==="Άλλη μάρκα…") return; var keys = [b.n].concat((typeof ALIAS!=="undefined" && ALIAS[b.n]) ? ALIAS[b.n].filter(function(a){ return /^[a-z0-9 ]+$/i.test(a); }) : []);
    keys.forEach(function(k){ var K = " "+String(k).toUpperCase().replace(/[^A-Z0-9]+/g," ").trim()+" "; var ix = K.length>4 ? flat.indexOf(K) : -1; if(ix<0 && K.length>6){ var k2 = K.replace(/ $/,""), j2 = flat.indexOf(k2); if(j2>=0){ var tail = (flat.slice(j2+k2.length).match(/^[A-Z]*/)||[""])[0]; if(tail.length <= 2) ix = j2; } } if(ix>=0) addB(b.n, ix, "logo"); }); });
  // «LG»: δύο γράμματα, μετράει μόνο όταν στέκεται μόνο του σε γραμμή (λογότυπο) ή στην αρχή της
  var lgSeen = logoLines.some(function(l){ return /^[^A-Z0-9]*L\s?G[^A-Z0-9]*$/.test(l) || /^[^A-Z0-9]*L\s?G\s+(SPLIT|AIR|INVERTER|ROOM|INDOOR|OUTDOOR|HEAT)/.test(l); });
  // ένα λάθος γράμμα στο λογότυπο (π.χ. «TOYOTOMl», «INVENT0R»): μόνο ονόματα με 6+ γράμματα, ίδιο μήκος ±1
  if(!R.brands.length){ var toks = flat.trim().split(" ").filter(function(t){ return t.length >= 5 && /^[A-Z0-9]+$/.test(t); }).slice(0, 60), bestF = null;
    BRANDS.forEach(function(b){ if(b.hidden) return; var K = String(b.n).toUpperCase().replace(/[^A-Z0-9]+/g,""); if(K.length < 6) return;
      toks.forEach(function(t, ti){ if(Math.abs(t.length-K.length) > 1 || GENW.test(t)) return; var dd = plLev(t, K); if(dd === 1 && (!bestF || ti < bestF.i)) bestF = {n:b.n, i:ti}; }); });
    if(bestF) addB(bestF.n, flat.indexOf(" "+toks[bestF.i]+" "), "fuzzy"); }
  // αλλιώς από τη γραμμή εισαγωγέα, και τελευταία από οπουδήποτε (π.χ. επωνυμία κατασκευαστή)
  if(!R.brands.length) BRANDS.forEach(function(b){ var K = " "+String(b.n).toUpperCase().replace(/[^A-Z0-9]+/g," ").trim()+" "; if(K.length>4 && flatImp.indexOf(K)>=0 && b.n!=="Άλλη μάρκα…") addB(b.n, flatImp.indexOf(K), "imp"); });
  if(!R.brands.length) BRANDS.forEach(function(b){ var K = " "+String(b.n).toUpperCase().replace(/[^A-Z0-9]+/g," ").trim()+" "; if(b.n!=="Άλλη μάρκα…" && ((K.length>4 && flatAll.indexOf(K)>=0) || (b.n==="LG" && /\bLG\s*ELECTRON/.test(T)))) addB(b.n, flatAll.indexOf(K), "mf"); });
  if(R.bpos) R.brands.sort(function(a,b){ return R.bpos[a]-R.bpos[b]; });
  // υποψήφια μοντέλα: πρώτα ό,τι γράφει δίπλα/κάτω από «MODEL», μετά κάθε «κωδικός» με γράμματα+αριθμούς
  var cands = [], GEN = /^(SPLIT|AIR|CONDITIONER|CONDITIONING|INDOOR|OUTDOOR|UNIT|INVERTER|HEAT|PUMP|MODEL|COOLING|HEATING|CAPACITY|TYPE|NAME|NUMBER|SERIAL|POWER|SUPPLY|RATED|WORKING|CONDITION)$/;
  var mtok = function(str){ var r = null; (str.match(/[A-Z0-9][A-Z0-9\-\/\.]{2,}/g)||[]).some(function(t){ t = t.replace(/[\.\-\/]+$/,""); if(t.length >= 4 && /\d/.test(t) && /[A-Z]/.test(t) && !GEN.test(t) && !/^(\d+(BTU|KW|W|V|A|HZ|KG|DB)|R\d+A?)$/.test(t) && !/^\d{3,}(B[TU]|8TU|BT|KW|W|HZ|KG|DB|M3)/.test(t) && !/^(D\.?B|W\.?B|DBWB|DB\/WB)/.test(t)){ r = t; return true; } return false; }); return r; };
  lines.forEach(function(l, i){
    if(!/MOD[EF]L\b/.test(l)) return;
    var same = mtok(l.replace(/^.*?MOD[EF]L\b[^A-Z0-9]*(?:NO\.?|NAME)?/, "")); if(same){ cands.push(same); return; }
    for(var k=1; k<=3 && lines[i+k]; k++){ var n = mtok(lines[i+k]); if(n){ cands.push(n); return; } }
  });
  var nModLine = cands.length;
  (T.match(/\b[A-Z]{1,6}[-\/]?[A-Z0-9]{2,}[A-Z0-9\-\/]*\b/g)||[]).forEach(function(t){ if(/\d/.test(t) && !GEN.test(t) && !/^(R32|R410A|R22|R290|IPX\d|EN\d+|MPA|KWH|BTU|PRC|LOT\d+|CE)$/.test(t) && !/^\d+(BTU|BT|BU|8TU|KW|W|V|A|HZ|KG|DB|M3|MM)/.test(t) && cands.indexOf(t)<0) cands.push(t); });
  cands = cands.map(function(c){ return c.replace(/[\.\-\/]+$/,""); });
  R.modelRaw = cands[0]||"";
  var nMod = nModLine, occ = function(c){ return T.split(c).length - 1; };
  var known = R.brands.length > 0, bObjs = known ? R.brands.map(function(n){ return BRANDS.filter(function(b){ return b.n===n; })[0]; }).filter(Boolean) : [{n:"\u0000"}];
  outer: for(var ci=0; ci<cands.length && ci<12; ci++){
    var vs = ocrVariants(cands[ci].replace(/\s/g,""));
    for(var vi=0; vi<vs.length; vi++){
      for(var bi=0; bi<bObjs.length; bi++){
        // χωρίς μάρκα: ο πρώτος κανόνας που ταιριάζει στο μοντέλο (οι κανόνες συγκεκριμένης μάρκας προηγούνται και δίνουν και τη μάρκα)
        var h = known ? detectOem(bObjs[bi], vs[vi]) : (vs[vi].length >= 4 ? OEMRX.filter(function(x){ return x.o && x.re.test(vs[vi]); })[0] : null); if(!h || !h.o) continue;
        // γενικός κανόνας (όχι της συγκεκριμένης μάρκας): δεκτός μόνο αν το διάβασμα είναι στέρεο (γραμμή «Model» ή ίδιο σε 2 αναγνώσεις, χωρίς «διόρθωση» γραμμάτων)
        var solid = ci < nMod || occ(cands[ci]) >= 2;
        if((!h.b || !known) && (!solid || (vi > 0 && occ(cands[ci]) < 2 && ci >= nMod))) continue;
        if(known && !(h.b || bObjs[bi].own===h.o || !bObjs[bi].own)) continue;
        var bn = known ? bObjs[bi].n : (h.b ? h.b[0] : plFacBrand(h.o));
        R.model = vs[vi]; R.modelRaw = cands[ci]; R.hit = {b:bn, o:h.o, w:h.w, spec:!!(h.b && h.b.length <= 2), own:!!h.b, anon:!known}; break outer; }
    }
  }
  // «LG» (δύο γράμματα) μπαίνει μόνο αν δεν βρέθηκε άλλη μάρκα και δεν το διαψεύδει το μοντέλο· η τελική απόφαση θέλει και δεύτερο στοιχείο (plateResolve)
  if(lgSeen && !known && (!R.hit || R.hit.o==="lg")) addB("LG", 0, "logo2");
  if(!R.model) R.model = R.modelRaw;
  var rf = T.match(/\bR[\s\-]?(32|410\s?A|22|290|454\s?B|407\s?C|134\s?A|1234YF|513A)\b/); if(rf) R.ref = "R"+rf[1].replace(/\s/g,"");
  // φορτίο ψυκτικού: ΜΟΝΟ από γραμμή που μιλά για ψυκτικό/φορτίο (ποτέ από «βάρος/weight»)
  lines.some(function(l, i){ if(/WEIGHT|WEIGTH|NET\s*W|GROSS/.test(l)) return false;
    if(!/CHARGE|REFRIGERANT|\bR[\s\-]?(?:32|410\s?A|22|290|454\s?B|407\s?C|134\s?A)\b/.test(l)) return false;
    var src = l + (/[0-9]\s*K?G/.test(l) ? "" : " " + (lines[i+1]||""));
    var m = src.match(/(?:^|[^0-9.,])([0-9]{1,2}[\.,][0-9]{1,3})\s*K\s?G/); if(m){ R.chg = m[1].replace(",", "."); return true; }
    var m0 = src.match(/(?:^|[^0-9])0([0-9]{2,3})\s*K\s?G/); if(m0){ R.chg = "0."+m0[1]; return true; }
    return false; });
  var dt = T.match(/MANUFACTUR\w*\s*DAT\w*[^0-9]{0,6}([0-9]{4}[\.\/\-][0-9]{1,2})/) || T.match(/(?:DATE|PROD)\w*[^0-9]{0,6}((?:19|20)[0-9]{2}[\.\/\-][0-9]{1,2})/); if(dt) R.date = dt[1];
  var sn = T.match(/\bS[EF]\w{0,3}[A1L]L?[ \t]*(?:NUMB\w{0,3}|N[O0]\.?)[ \t]*[:;.,]?[ \t]*([A-Z0-9]{8,})/); if(sn) R.ser = sn[1];
  // αλλιώς: η γραμμή κάτω από το barcode (μόνο γράμματα/αριθμοί σε ομάδες)
  if(!R.ser){ var cs = [];
    lines.forEach(function(l){ l = l.replace(/^[^A-Z0-9]*S[EF]R[I1L]A[L1I]\s*(?:N[O0U]\w{0,4}|NUMB\w{0,3})?\s*[:;.,]?\s*/,""); var m = l.match(/^[^A-Z0-9]*((?:[A-Z0-9]{3,}[ ]?){2,6})[^A-Z0-9]*$/); if(!m) return; var v = m[1].replace(/ /g,"");
      if(v.length<12 || v.length>30 || (v.match(/\d/g)||[]).length<5 || (v.match(/[A-Z]/g)||[]).length<2 || (R.modelRaw && v.indexOf(R.modelRaw.replace(/[^A-Z0-9]/g,""))>=0)) return; cs.push(v); });
    if(cs.length){ var L = cs[0].length, same = cs.filter(function(v){ return v.length===L; });
      // ψήφος ανά χαρακτήρα ανάμεσα στις αναγνώσεις· σε ισοπαλία προτιμάμε ψηφίο (B/8, O/0, I/1, S/5)
      R.ser = cs[0].split("").map(function(ch, i){ var c = {}; same.forEach(function(v){ c[v[i]] = (c[v[i]]||0) + 1; }); return Object.keys(c).sort(function(x,y){ return (c[y]-c[x]) || (/\d/.test(y)-/\d/.test(x)); })[0]; }).join(""); } }
  // ισχύς, τροφοδοσία, εσωτερική/εξωτερική
  var bt = T.match(/(\d{4,6})\s*B\s?T/); if(bt && +bt[1] >= 5000 && +bt[1] <= 200000) R.btu = bt[1];
  var kw = T.match(/(?:COOLING|CAPACITY|ΨΥΞΗ)[^\n]{0,40}?(\d{1,2}[\.,]\d{1,2})\s*K\s?W\b/) || T.match(/(\d{1,2}[\.,]\d{1,2})\s*K\s?W\b/); if(kw) R.kw = kw[1].replace(",", ".");
  var pv = T.match(/\b(220|230|240|380|400|415)\s*(?:[-–\/]\s*(?:220|230|240|380|400|415))?\s*V\b[^\n]{0,12}/);
  if(pv){ var tri = /^(380|400|415)$/.test(pv[1]) || /\b3\s*(N|PH|~)|3N~|3PH/.test(pv[0]); R.pwr = pv[0].replace(/(\d{3})Y\b/g,"$1V").replace(/\s+/g," ").replace(/[^A-Z0-9~]+$/,"").replace(/HZ$/,"Hz"); R.phase = tri ? 3 : 1; }
  var head = lines.slice(0, 6).join(" ");
  if(/INDOOR\s*UNIT|INDOOR UNIT|\bIDU\b/.test(head) || (/INDOOR\s*UNIT/.test(T) && !/OUTDOOR\s*UNIT/.test(T))) R.indoor = true;
  else if(/OUTDOOR\s*UNIT|\bODU\b/.test(head)) R.outdoor = true;
  // σειριακός μόνο με ψηφία, σε δική του γραμμή (π.χ. κάτω από το λογότυπο)
  if(!R.ser){ var dg = lines.filter(function(l){ return /^[^A-Z0-9]*\d{9,20}[^A-Z0-9]*$/.test(l); }).map(function(l){ return l.replace(/\D/g,""); }).filter(function(v){ return !/^(69|21|23|22|00)\d{8}$/.test(v); });
    if(dg.length) R.ser = dg[dg.length-1]; }
  return R;
}
// Τελική απόφαση: μάρκα + εργοστάσιο + πόσο σίγουροι είμαστε (hi/mid/low) και γιατί.
// Στοιχεία: λογότυπο, επωνυμία κατασκευαστή στην ταμπέλα, ονοματολογία μοντέλου, γνωστό εργοστάσιο της μάρκας. Δύο που συμφωνούν = «σίγουρο».
function plateResolve(P, texts){
  var Ps = texts.filter(function(t){ return String(t||"").trim().length > 3; }), reads = Ps.map(plateParse), cnt = {}, mf = null;
  Ps.map(plateMfr).forEach(function(m){ if(!m) return; cnt[m.o] = (cnt[m.o]||0) + 1; if(!mf || cnt[m.o] > cnt[mf.o]) mf = m; }); if(mf) mf.c = cnt[mf.o];
  var bn = P.hit && P.hit.b ? P.hit.b : (P.brands[0]||""), src = (P.bsrc||{})[bn] || (P.hit && P.hit.anon && bn ? "model" : "");
  if(!bn && mf){ bn = plFacBrand(mf.o); src = "mf"; }
  // επωνυμία κατασκευαστή χωρίς λογότυπο: στους κατασκευαστές που πουλάνε μόνο με το δικό τους όνομα, αυτή είναι και η μάρκα· στα εργοστάσια που φτιάχνουν και για άλλους (Midea, Gree, AUX, TCL, Haier, Hisense) η μάρκα μένει άγνωστη
  if(src==="mf" && mf && /^(daikin|me|mhi|fujitsu|panasonic|lg|samsung)$/.test(mf.o) && plFacBrand(mf.o)===bn) src = "mfown";
  if(src==="logo2" && !(mf && mf.o==="lg") && !(P.hit && P.hit.o==="lg") && reads.filter(function(p){ return p.brands.indexOf("LG")>=0; }).length < 2){ bn = mf ? plFacBrand(mf.o) : ""; src = bn ? "mf" : ""; }
  if(src==="logo2") src = "logo";
  var bo = bn ? BRANDS.filter(function(b){ return b.n===bn; })[0] : null, cs = [];
  if(bo && bo.cands) Object.keys(bo.cands).forEach(function(k){ (bo.cands[k]||[]).forEach(function(p){ if(cs.indexOf(p)<0) cs.push(p); }); });
  var bReads = reads.filter(function(p){ return p.brands.indexOf(bn)>=0 && (p.bsrc||{})[bn] !== "mf"; }).length, mOk = !!(P.ok && P.ok.model);
  var plat = function(f){ if(bo && bo.own) return bo.own; if(cs.indexOf(f)>=0) return f; if(f==="gree" && cs.indexOf("inv_gree")>=0) return "inv_gree"; return f; };
  var bconf = !bn ? "low" : ((src==="logo" && (bReads >= 2 || (P.hit && P.hit.own))) || (P.hit && !P.hit.anon && bo && bo.own===P.hit.o && mOk) || (src!=="logo" && mf && bo && bo.own===mf.o && P.hit && P.hit.o===mf.o)) ? "hi" : "mid";
  var o = "", oconf = "low", why = [];
  if(bo && bo.own){ o = bo.own; oconf = bconf; why.push(bo.oem||bo.fac ? (bo.oem||bo.fac) : "Η "+bn+" έχει δικό της εργοστάσιο και δικό της πίνακα κωδικών."); if(P.hit && P.hit.o===o) why.push(P.hit.w); }
  else if(P.hit && P.hit.own){ o = P.hit.o; oconf = (mf && plat(mf.o)===o) || mOk ? "hi" : "mid"; why.push(P.hit.w); }
  else if(mf){ o = plat(mf.o); if(P.hit && P.hit.o!==o && P.hit.o!==mf.o) P.hit = null; oconf = (mf.c >= 2 || (P.hit && (P.hit.o===o || P.hit.o===mf.o))) ? "hi" : "mid"; if(P.hit) why.push(P.hit.w); }
  else if(P.hit){ o = P.hit.o; oconf = mOk && !P.hit.anon ? "hi" : "mid"; why.push(P.hit.w); }
  if(mf) why.unshift("Η ταμπέλα γράφει κατασκευαστή: «"+mf.txt+"».");
  if(o && !PLAT[o]) o = "";
  if(P.blur){ if(bconf==="hi") bconf = "mid"; if(oconf==="hi") oconf = "mid"; }
  P.res = {b:bn, bsrc:src, bconf:bconf, o:o, oconf:o ? oconf : "low", why:why, mf:mf ? mf.txt : "", cands:cs};
  return P.res;
}
// Εξομάλυνση φωτισμού πριν την ανάγνωση: σκιές, γυάλισμα και σκούρες ταμπέλες (ανοιχτά γράμματα σε σκούρο φόντο) μπερδεύουν τον αναγνώστη.
// Διαιρούμε κάθε σημείο με το τοπικό φόντο· αν τα γράμματα είναι πιο ανοιχτά από το φόντο, αντιστρέφουμε.
function ocrNorm(c){
  try{ var W = c.width, H = c.height, o = document.createElement("canvas"); o.width = W; o.height = H; o._k = c._k; var x = o.getContext("2d", {willReadFrequently:true}); x.drawImage(c, 0, 0);
    var im = x.getImageData(0, 0, W, H), d = im.data, n = W*H, g = new Uint8Array(n), i, cx, cy;
    for(i=0;i<n;i++) g[i] = d[i*4];
    var s = Math.max(12, Math.round(Math.max(W, H)/36)), w = Math.ceil(W/s), h = Math.ceil(H/s), sm = new Float32Array(w*h), sq = new Float32Array(w*h), ct = new Float32Array(w*h);
    for(var y=0;y<H;y+=2){ cy = (y/s)|0; for(var xx=0;xx<W;xx+=2){ var ci = cy*w + ((xx/s)|0), v = g[y*W+xx]; sm[ci] += v; sq[ci] += v*v; ct[ci]++; } }
    var mean = new Float32Array(w*h), sd = new Float32Array(w*h); for(i=0;i<w*h;i++){ mean[i] = sm[i]/(ct[i]||1); sd[i] = Math.sqrt(Math.max(0, sq[i]/(ct[i]||1) - mean[i]*mean[i])); }
    // πολικότητα: τα γράμματα είναι λίγα σημεία μακριά από τον μέσο όρο του κελιού – προς τα σκούρα ή προς τα ανοιχτά;
    var dk = 0, lt = 0; for(y=0;y<H;y+=3){ cy = (y/s)|0; for(xx=0;xx<W;xx+=3){ ci = cy*w + ((xx/s)|0); if(sd[ci] < 10) continue; v = g[y*W+xx] - mean[ci]; if(v < -1.5*sd[ci]) dk++; else if(v > 1.5*sd[ci]) lt++; } }
    var inv = lt > dk*1.4;
    if(inv){ for(i=0;i<n;i++) g[i] = 255 - g[i]; for(i=0;i<w*h;i++) mean[i] = 255 - mean[i]; }
    var bg = new Float32Array(w*h); for(i=0;i<w*h;i++) bg[i] = Math.min(255, mean[i] + 1.0*sd[i]);
    // κόκκος του φόντου: ό,τι απέχει λιγότερο από ~3× τον κόκκο από το φόντο γίνεται καθαρό λευκό (αλλιώς ο κόκκος θα γινόταν «κουκκίδες»)
    var dv = []; for(y=1;y<H;y+=7){ cy = (y/s)|0; for(xx=1;xx<W;xx+=7){ ci = cy*w + ((xx/s)|0); dv.push(Math.abs(g[y*W+xx] - mean[ci])/(mean[ci]+1)); } }
    dv.sort(function(a,b){ return a-b; }); var thr = Math.max(.6, Math.min(.97, 1 - 3.2*dv[dv.length>>1]));
    var b2 = new Float32Array(w*h); for(cy=0;cy<h;cy++) for(cx=0;cx<w;cx++){ var a = 0, k = 0; for(var yy=Math.max(0,cy-1); yy<=Math.min(h-1,cy+1); yy++) for(var x2=Math.max(0,cx-1); x2<=Math.min(w-1,cx+1); x2++){ a += bg[yy*w+x2]; k++; } b2[cy*w+cx] = a/k; }
    for(y=0;y<H;y++){ var fy = Math.min(h-1.001, Math.max(0, y/s - .5)), y0 = fy|0, ty = fy-y0, y1 = Math.min(h-1, y0+1);
      for(xx=0;xx<W;xx++){ var fx = Math.min(w-1.001, Math.max(0, xx/s - .5)), x0 = fx|0, tx = fx-x0, x1 = Math.min(w-1, x0+1);
        var B = (b2[y0*w+x0]*(1-tx) + b2[y0*w+x1]*tx)*(1-ty) + (b2[y1*w+x0]*(1-tx) + b2[y1*w+x1]*tx)*ty, r = g[y*W+xx]/(B||1)/thr, q = r >= 1 ? 255 : 255*r*r; i = (y*W+xx)*4; d[i] = d[i+1] = d[i+2] = q; } }
    x.putImageData(im, 0, 0); o._inv = inv; return o;
  }catch(e){ return c; }
}
// Κόκκος (θόρυβος) από σκοτεινή λήψη: ο αναγνώστης «βλέπει» χιλιάδες κουκκίδες και αργεί λεπτά. Μετράμε τον κόκκο και, αν είναι πολύς, μικραίνουμε τη φωτογραφία (ο μέσος όρος γειτονικών σημείων τον σβήνει).
function ocrNoise(img){
  try{ var W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, n = Math.min(480, W, H), c = document.createElement("canvas"); c.width = c.height = n;
    var x = c.getContext("2d", {willReadFrequently:true}); x.imageSmoothingEnabled = false; x.drawImage(img, (W-n)/2, (H-n)/2, n, n, 0, 0, n, n);
    var d = x.getImageData(0, 0, n, n).data, v = [], g = function(i){ return d[i*4]*.3 + d[i*4+1]*.59 + d[i*4+2]*.11; };
    for(var y=1; y<n-1; y+=3) for(var xx=1; xx<n-1; xx+=3){ var i = y*n+xx; v.push(Math.abs(g(i) - (g(i-1)+g(i+1)+g(i-n)+g(i+n))/4)); }
    v.sort(function(a,b){ return a-b; }); return v[v.length>>1];   // διάμεσος: τα γράμματα (λίγα σημεία) δεν τον επηρεάζουν
  }catch(e){ return 0; }
}
function ocrDenoise(img){
  var nz = ocrNoise(img); if(nz < 5) return img;
  var W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, f = 2; if(Math.max(W, H)/f < 900) f = Math.max(1, Math.max(W, H)/900); if(f <= 1.2) return img;
  var c = document.createElement("canvas"); c.width = Math.round(W/f); c.height = Math.round(H/f); var x = c.getContext("2d");
  // δύο βήματα σμίκρυνσης = σωστός μέσος όρος σε όλους τους browsers
  var t = document.createElement("canvas"); t.width = Math.round(W/Math.sqrt(f)); t.height = Math.round(H/Math.sqrt(f)); var tx = t.getContext("2d"); tx.imageSmoothingEnabled = true; tx.imageSmoothingQuality = "high"; tx.drawImage(img, 0, 0, t.width, t.height);
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.drawImage(t, 0, 0, c.width, c.height); c._nz = nz; return c;
}
function ocrOpt(o){ var b = location.href.replace(/[#?].*$/,"").replace(/[^\/]*$/,""); o = o || {}; o.workerPath = b+"ocr/worker.min.js"; o.corePath = b+"ocr/core"; o.langPath = b+"ocr/lang"; o.workerBlobURL = false; return o; }
function ocrLoad(){
  return new Promise(function(res, rej){
    if(window.Tesseract) return res();
    var s = document.createElement("script"); s.src = "ocr/tesseract.min.js"; s.async = true;
    s.onload = function(){ window.Tesseract ? res() : rej(new Error("load")); }; s.onerror = function(){ rej(new Error("net")); }; document.head.appendChild(s);
  });
}
// ---- πολλαπλά περάσματα: 1) εντοπισμός ταμπέλας 2) ανάγνωση μόνο της ταμπέλας σε μεγέθυνση 3) η γραμμή «Model» σε μεγάλη μεγέθυνση ----
function ocrWords(d){ if(!d) return []; if(d.words && d.words.length) return d.words; var w = []; (d.blocks||[]).forEach(function(b){ (b.paragraphs||[]).forEach(function(p){ (p.lines||[]).forEach(function(l){ (l.words||[]).forEach(function(x){ w.push(x); }); }); }); }); return w; }
function ocrCrop(img, sx, sy, sw, sh, tw, maxUp){
  sw = Math.max(8, sw); sh = Math.max(8, sh); var k = Math.min(maxUp||3, tw/sw), W = Math.round(sw*k), H = Math.round(sh*k);
  if(W*H > 9e6){ var f = Math.sqrt(9e6/(W*H)); W = Math.round(W*f); H = Math.round(H*f); }
  var c = document.createElement("canvas"); c.width = W; c.height = H; var x = c.getContext("2d", {willReadFrequently:true});
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.filter = "grayscale(1)"; x.drawImage(img, sx, sy, sw, sh, 0, 0, W, H); x.filter = "none"; c._k = W/sw; return c;
}
function ocrLines(d){ if(d && d.lines && d.lines.length) return d.lines; var o = []; (d&&d.blocks||[]).forEach(function(b){ (b.paragraphs||[]).forEach(function(p){ (p.lines||[]).forEach(function(l){ o.push(l); }); }); }); return o; }
function ocrRot(img, deg){
  var W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, f = Math.min(1, 3200/Math.max(W,H)), w = Math.round(W*f), h = Math.round(H*f);
  var c = document.createElement("canvas"), sw = deg % 180 !== 0; c.width = sw ? h : w; c.height = sw ? w : h; var x = c.getContext("2d");
  x.translate(c.width/2, c.height/2); x.rotate(deg*Math.PI/180); x.drawImage(img, -w/2, -h/2, w, h); return c;
}
// κλίση της φωτογραφίας από το προφίλ γραμμών κειμένου (−15°…15°)
function ocrSkew(img){
  var W0 = img.naturalWidth || img.width, H0 = img.naturalHeight || img.height, f = 700/Math.max(W0,H0), W = Math.round(W0*f), H = Math.round(H0*f);
  var c = document.createElement("canvas"); c.width = W; c.height = H; var x = c.getContext("2d", {willReadFrequently:true}); x.drawImage(img, 0, 0, W, H);
  var d = x.getImageData(0,0,W,H).data, g = new Float32Array(W*H), pts = [];
  for(var i=0;i<W*H;i++) g[i] = d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11;
  for(var yy=2; yy<H-2; yy++) for(var xx=2; xx<W-2; xx++){ var i2 = yy*W+xx, m = (g[i2-2]+g[i2+2]+g[i2-2*W]+g[i2+2*W])/4; if(m - g[i2] > 28) pts.push(xx, yy); }
  if(pts.length < 400) return 0; var best = 0, bv = -1, v0 = 0, n = pts.length/2;
  for(var a = -25; a <= 25; a += 0.5){ var r = a*Math.PI/180, sn = Math.sin(r), cs = Math.cos(r), hist = new Float32Array(H*2+W);
    for(var j=0;j<pts.length;j+=2){ var y2 = Math.round(-pts[j]*sn + pts[j+1]*cs) + W; hist[y2]++; }
    var s2 = 0; for(var k=0;k<hist.length;k++) s2 += hist[k]*hist[k]; if(a === 0) v0 = s2; if(s2 > bv){ bv = s2; best = a; } }
  // μόνο αν η κλίση είναι ξεκάθαρη (αλλιώς η φωτογραφία είναι ίσια ή πλάγια 90°)
  return (bv > v0*1.15 && Math.abs(best) < 25) ? best : 0;
}
function ocrRotA(img, deg){
  var W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, f = Math.min(1, 3200/Math.max(W,H)), w = Math.round(W*f), h = Math.round(H*f), r = Math.abs(deg*Math.PI/180);
  var c = document.createElement("canvas"); c.width = Math.round(w*Math.cos(r)+h*Math.sin(r)); c.height = Math.round(w*Math.sin(r)+h*Math.cos(r)); var x = c.getContext("2d");
  var t = document.createElement("canvas"); t.width = t.height = 1; var tx = t.getContext("2d", {willReadFrequently:true}); tx.drawImage(img, 0, 0, 1, 1); var px = tx.getImageData(0,0,1,1).data;
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.fillStyle = "rgb("+px[0]+","+px[1]+","+px[2]+")"; x.fillRect(0,0,c.width,c.height); /* γωνίες στο μέσο χρώμα: το λευκό μπερδεύει τον αναγνώστη */ x.translate(c.width/2, c.height/2); x.rotate(deg*Math.PI/180); x.drawImage(img, -w/2, -h/2, w, h);
  // κρατάμε μόνο το εσωτερικό ορθογώνιο (χωρίς τις γεμισμένες γωνίες, που χαλάνε την ανάγνωση)
  var ix = Math.ceil(h*Math.sin(r)*Math.cos(r)) + 2, iy = Math.ceil(w*Math.sin(r)*Math.cos(r)) + 2, o = document.createElement("canvas");
  ix = Math.min(ix, c.width/3); iy = Math.min(iy, c.height/3); o.width = Math.round(c.width-2*ix); o.height = Math.round(c.height-2*iy); o.getContext("2d").drawImage(c, ix, iy, o.width, o.height, 0, 0, o.width, o.height); return o;
}
function ocrPct(a, q){ a = a.slice().sort(function(x,y){ return x-y; }); return a[Math.max(0, Math.min(a.length-1, Math.round((a.length-1)*q)))]; }
function ocrLabelBox(words, W, H){
  // η ταμπέλα = το πυκνό σύννεφο λέξεων (διάμεσος ± 3×MAD), μετά άνοιγμα για στήλη τιμών δεξιά και μάρκα πάνω
  var g = words.filter(function(w){ return w.confidence > 60 && (String(w.text).match(/[A-Za-z0-9]/g)||[]).length >= 3 && w.bbox; });
  if(g.length < 5) return null;
  var cx = g.map(function(w){ return (w.bbox.x0+w.bbox.x1)/2; }), cy = g.map(function(w){ return (w.bbox.y0+w.bbox.y1)/2; });
  var mx = ocrPct(cx,.5), my = ocrPct(cy,.5), dx = ocrPct(cx.map(function(v){ return Math.abs(v-mx); }),.5)||50, dy = ocrPct(cy.map(function(v){ return Math.abs(v-my); }),.5)||50;
  var k = g.filter(function(w,i){ return Math.abs(cx[i]-mx) <= 3*dx && Math.abs(cy[i]-my) <= 3*dy; }); if(k.length < 4) return null;
  var x0 = Math.min.apply(0, k.map(function(w){ return w.bbox.x0; })), x1 = Math.max.apply(0, k.map(function(w){ return w.bbox.x1; })),
      y0 = Math.min.apply(0, k.map(function(w){ return w.bbox.y0; })), y1 = Math.max.apply(0, k.map(function(w){ return w.bbox.y1; }));
  var w = x1-x0, h = y1-y0; x0 = Math.max(0, x0-.15*w); x1 = Math.min(W, x1+.7*w); y0 = Math.max(0, y0-.25*h); y1 = Math.min(H, y1+.15*h);
  return [x0, y0, x1-x0, y1-y0];
}
function ocrBarcodes(img){
  var out = []; if(!window.ZXing) return out;
  var Z = window.ZXing, sc = Math.min(1, 2400/Math.max(img.width, img.height)), W = Math.round(img.width*sc), H = Math.round(img.height*sc);
  var c = document.createElement("canvas"); c.width = W; c.height = H; var x = c.getContext("2d", {willReadFrequently:true}); x.drawImage(img, 0, 0, W, H);
  var g = BC.grayOf(x.getImageData(0,0,W,H)), seen = {};
  var add = function(t, f){ if(t && !seen[t]){ seen[t] = 1; out.push({t:t, f:f}); } };
  try{ var mr = new Z.GenericMultipleBarcodeReader(zxReader()), src = new Z.RGBLuminanceSource(new Uint8ClampedArray(g.buffer), W, H);
    (mr.decodeMultiple(new Z.BinaryBitmap(new Z.HybridBinarizer(src))) || []).forEach(function(r){ add(r.getText(), String(Z.BarcodeFormat[r.getBarcodeFormat()]||"").toLowerCase()); });
  }catch(e){ try{ zxReader().reset(); }catch(x){} }
  if(!out.length){ var z = zxGray(g, W, H) || zxGrayRot(g, W, H); if(z) add(z.t, z.f); }
  if(!out.length){ try{ var r = BC.decodeGray(g, W, H, {rows:70, y0:0.02, y1:0.98, cols:true}); if(r) add(r.t, "code_128"); }catch(e){} }
  return out;
}
function ocrSerOf(codes){
  var oneD = codes.filter(function(c){ return !/qr|matrix|aztec|pdf/.test(c.f) && /^[A-Z0-9\-\/]{8,}$/i.test(c.t); });
  return oneD.length ? oneD.sort(function(a,b){ return b.t.length-a.t.length; })[0].t : "";
}
// Έλεγχος αξιοπιστίας: ένα πεδίο θεωρείται σίγουρο μόνο αν το επιβεβαιώνουν δύο ανεξάρτητες αναγνώσεις (ή barcode / βάση μοντέλων) και είναι λογικό
function plateVerify(P, texts, serFromCode){
  var Ps = texts.filter(function(t){ return String(t||"").trim().length > 3; }).map(plateParse), n = function(v){ return String(v||"").replace(/[^A-Z0-9.]/gi,"").toUpperCase(); };
  var agree = function(f, v){ return v ? Ps.filter(function(p){ return n(p[f]) === n(v); }).length : 0; };
  // κάθε πεδίο παίρνει την τιμή που βγάζουν οι περισσότερες αναγνώσεις (ο σειριακός από barcode έχει πάντα προτεραιότητα)
  ["btu","kw","pwr"].forEach(function(f){ if(!P[f]) Ps.some(function(p){ if(p[f]){ P[f] = p[f]; if(f==="pwr") P.phase = p.phase; return true; } return false; }); });
  if(!P.indoor && !P.outdoor) Ps.some(function(p){ if(p.indoor || p.outdoor){ P.indoor = p.indoor; P.outdoor = p.outdoor; return true; } return false; });
  ["ref","chg","date"].concat(serFromCode ? [] : ["ser"]).forEach(function(f){ var best = P[f], bc = agree(f, P[f]);
    Ps.forEach(function(p){ var c = agree(f, p[f]); if(p[f] && c > bc && c >= 2){ best = p[f]; bc = c; } }); P[f] = best; });
  var ok = {}, y = new Date().getFullYear();
  var topB = Ps.filter(function(p){ return P.hit && p.brands[0] === P.hit.b; }).length;
  ok.model = !!P.hit && agree("model", P.model) >= 2;
  ok.brand = !!(P.hit && P.brands[0] === P.hit.b && (topB >= 2 || (P.hit.spec && ok.model)));
  ok.ref = !!P.ref && agree("ref", P.ref) >= 2;
  var c = parseFloat(P.chg); ok.chg = !!P.chg && c >= 0.1 && c <= 40 && agree("chg", P.chg) >= 2;
  var dm = String(P.date||"").match(/^((?:19|20)\d\d)\D(\d{1,2})$/); ok.date = !!dm && +dm[1] >= 1990 && +dm[1] <= y && +dm[2] >= 1 && +dm[2] <= 12 && agree("date", P.date) >= 2;
  if(serFromCode) ok.ser = true; else if(P.ser){ var sv = serVote(P.ser, texts); P.ser = sv.ser; ok.ser = sv.ok; } else ok.ser = false;
  return ok;
}
// Σειριακός χωρίς barcode: ευθυγραμμίζουμε όλες τις αναγνώσεις (και τις μισές) πάνω στην υποψήφια τιμή και ψηφίζουμε χαρακτήρα‑χαρακτήρα.
// Το O μετράει ως 0 (οι σειριακοί δεν χρησιμοποιούν O). Σίγουρο μόνο αν ΚΑΘΕ χαρακτήρας έχει ≥2 ψήφους και καθαρή πλειοψηφία.
function serVote(base, texts){
  var N = function(x){ return String(x||"").toUpperCase().replace(/[^A-Z0-9]/g,"").replace(/O/g,"0"); }, b = N(base), L = b.length, votes = b.split("").map(function(){ return {}; }), ext = [];
  if(L < 8) return {ser:b, ok:false};
  texts.forEach(function(t){ String(t||"").split(/\n+/).forEach(function(line){
    var l = N(line); if(l.length < 8) return; var best = null;
    for(var o = -(l.length-8); o <= L-8; o++){ var ov = 0, mm = 0; for(var i = Math.max(0,o); i < L && i-o < l.length; i++){ ov++; if(l[i-o] !== b[i]) mm++; }
      if(ov >= 8 && mm <= Math.max(1, Math.floor(ov*.15)) && (!best || ov-3*mm > best.sc)) best = {o:o, sc:ov-3*mm}; }
    if(!best) return; for(var i = Math.max(0,best.o); i < L && i-best.o < l.length; i++){ var ch = l[i-best.o]; votes[i][ch] = (votes[i][ch]||0) + 1; }
    // χαρακτήρες που συνεχίζουν ΜΕΤΑ το τέλος της υποψήφιας τιμής (ίσως κόπηκε): μετράνε κι αυτοί
    var raw = String(line).toUpperCase(), tail = l.slice(L-best.o); if(tail && !/^(MANUF|MADE|DATE|PROD)/.test(tail)) tail.slice(0,8).split("").forEach(function(ch, j){ ext[j] = ext[j] || {}; ext[j][ch] = (ext[j][ch]||0) + 1; });
  }); });
  var ok = true, out = votes.map(function(v, i){ var ks = Object.keys(v).sort(function(x,y){ return (v[y]-v[x]) || (/\d/.test(y)-/\d/.test(x)); });
    if(!ks.length){ ok = false; return b[i]; } if(v[ks[0]] < 2 || (ks[1] && v[ks[1]] >= v[ks[0]])) ok = false; return ks[0]; }).join("");
  // επέκταση: αν δύο αναγνώσεις συμφωνούν ότι συνεχίζει, την προσθέτουμε· αν μόνο μία, δεν είμαστε σίγουροι
  for(var j=0; j<ext.length; j++){ var v = ext[j]||{}, ks = Object.keys(v).sort(function(x,y){ return v[y]-v[x]; }); if(!ks.length) break;
    if(v[ks[0]] >= 2 && !(ks[1] && v[ks[1]] >= v[ks[0]])) out += ks[0]; else { ok = false; break; } }
  return {ser:out, ok:ok};
}
// Πόσο καθαρή είναι η φωτογραφία (0 = πολύ θολή). Μετράει τις ακμές στις 3 πιο «γεμάτες» λωρίδες, διορθωμένο ως προς την αντίθεση (για να μη μετράει το σκοτάδι ως θόλωμα).
function plateSharp(img){
  try{ var W = 600, H = Math.max(60, Math.round((img.naturalHeight||img.height) * W / (img.naturalWidth||img.width))), c = document.createElement("canvas"); c.width = W; c.height = H;
    var cx = c.getContext("2d", {willReadFrequently:true}); cx.drawImage(img, 0, 0, W, H); var d = cx.getImageData(0, 0, W, H).data, g = new Float32Array(W*H), i, x, y;
    for(i=0;i<W*H;i++) g[i] = .299*d[i*4] + .587*d[i*4+1] + .114*d[i*4+2];
    var NB = 12, bh = (H-2)/NB, R = [];
    for(var b=0;b<NB;b++){ var y0 = 1+Math.floor(b*bh), y1 = 1+Math.floor((b+1)*bh), sl = 0, s1 = 0, s2 = 0, n = 0;
      for(y=y0;y<y1;y++) for(x=1;x<W-1;x++){ var p = y*W+x, v = g[p]; sl += Math.abs(-4*v + g[p-W] + g[p+W] + g[p-1] + g[p+1]); s1 += v; s2 += v*v; n++; }
      if(n){ var m = s1/n, sd = Math.sqrt(Math.max(0, s2/n - m*m)); R.push((sl/n)/(sd+8)); } }
    R.sort(function(a,b){ return b-a; }); return (R[0]+R[1]+R[2])/3;
  }catch(x){ return 1; }
}
function platePhoto(file){
  if(!file) return; scanStop();
  var vb = document.querySelector("#scanov .scbox"); if(vb) vb.style.display = "none";
  var url = URL.createObjectURL(file), img = new Image();
  plProgStart(url); scanMsg("🏷️ Βρίσκω την ταμπέλα στη φωτογραφία…");
  img.onload = function(){
    var IW = img.naturalWidth || img.width, IH = img.naturalHeight || img.height, codes = [], worker = null, txt = [], shp = plateSharp(img);
    var T0 = Date.now(), late = function(){ return Date.now() - T0 > 25000; };   // στα 25″ σταματάμε τα επιπλέον περάσματα και δείχνουμε ό,τι βρέθηκε
    var run = ++PLRUN, fin = false, wd = setTimeout(function(){ done(); }, 45000);   // στα 45″ το πολύ δείχνουμε ό,τι βρέθηκε (και την επιλογή με το χέρι)
    var done = function(){ if(fin) return; fin = true; clearTimeout(wd); try{ if(worker) worker.terminate(); }catch(x){} URL.revokeObjectURL(url); if(run !== PLRUN) return;   /* ξεκίνησε νεότερη φωτογραφία: αυτή αγνοείται */ var text = txt.join("\n"), P = plateParse(text); window.__plraw = text; var _p = P, bs = ocrSerOf(codes); P.ser = bs || P.ser || ""; P.codes = codes; P.ok = plateVerify(P, txt, !!bs); plateResolve(P, txt); P.sharp = Math.round(shp*1000)/1000; P.blur = shp < 0.18; if(P.blur && P.res){ if(P.res.bconf==="hi") P.res.bconf = "mid"; if(P.res.oconf==="hi") P.res.oconf = "mid"; } window.__plP = JSON.stringify(P); plateShow(P, text); };
    zxLoad().catch(function(){}).then(function(){ try{ codes = ocrBarcodes(img); }catch(x){} }).then(ocrLoad).then(function(){
      return Tesseract.createWorker("eng", 1, ocrOpt({}));
    }).then(function(w){
      worker = w;
      try{ var dn = ocrDenoise(img); if(dn !== img){ img = dn; IW = img.width; IH = img.height; } }catch(x){}
      try{ var sk = ocrSkew(img); if(Math.abs(sk) >= 1.5){ img = ocrRotA(img, -sk); IW = img.width; IH = img.height; } }catch(x){}
      // 1) γρήγορο πέρασμα: πού είναι το κείμενο;
      var c1 = ocrCrop(img, 0, 0, IW, IH, Math.round((img._nz ? 1300 : 2000)*IW/Math.max(IW,IH)), 2);   // με κόκκο: μικρότερο πρώτο πέρασμα (μόνο για να βρει πού είναι το κείμενο)
      var good = function(r){ return ocrWords(r.data).filter(function(x){ return x.confidence > 60 && (String(x.text).match(/[A-Za-z0-9]/g)||[]).length >= 3; }).length; };
      return w.setParameters({tessedit_pageseg_mode:"11"}).then(function(){ return w.recognize(ocrNorm(c1), {}, {text:true, blocks:true}); }).then(function(r1){
        // φωτογραφία στραβά/πλάγια; δοκιμάζουμε περιστροφές και κρατάμε αυτή με το περισσότερο καθαρό κείμενο
        var g1 = good(r1); if(g1 >= 12) return r1;
        var best = {r:r1, g:g1, c:c1, im:img}, chain = img._nz ? Promise.resolve() : w.recognize(c1, {}, {text:true, blocks:true}).then(function(rn){ var gn = good(rn); if(gn > best.g){ best.r = rn; best.g = gn; } });
        scanMsg("🏷️ Ελέγχω αν η φωτογραφία είναι γυρισμένη…");
        [90, 270, 180].forEach(function(d){ chain = chain.then(function(){ if(best.g >= 12 || late()) return;
          var rc = ocrRot(img, d), cc = ocrCrop(rc, 0, 0, rc.width, rc.height, Math.round(2000*rc.width/Math.max(rc.width,rc.height)), 2);
          return w.recognize(cc, {}, {text:true, blocks:true}).then(function(r){ var g = good(r); if(g > best.g && g >= 6 && g >= best.g + 3) best = {r:r, g:g, c:cc, im:rc}; }); }); });
        return chain.then(function(){ img = best.im; IW = img.width; IH = img.height; c1 = best.c; if(best.g >= 12) return best.r;
        // μικρή ταμπέλα μέσα σε μεγάλη φωτογραφία: διαβάζουμε 4 επικαλυπτόμενα κομμάτια από πιο κοντά
        scanMsg("🏷️ Ψάχνω την ταμπέλα από πιο κοντά…");
        var tch = Promise.resolve(); [[0,0],[.4,0],[0,.4],[.4,.4],[.2,.4],[.2,.2],[.2,0]].forEach(function(t){ tch = tch.then(function(){ if(best.g >= 40 || late()) return;
          var tx = t[0]*IW, ty = t[1]*IH, tw = .6*IW, th = .6*IH, ct = ocrCrop(img, tx, ty, tw, th, Math.round(2000*tw/Math.max(tw,th)), 3), kt = ct._k;
          // στραβή ταμπέλα μέσα στο κομμάτι: ισιώνουμε μόνο για την ανάγνωση (οι θέσεις των λέξεων μένουν κατά προσέγγιση)
          try{ var skt = ocrSkew(ct); if(Math.abs(skt) >= 4 && Math.abs(skt) <= 25){ var rt = ocrRotA(ct, -skt); rt._k = kt; ct = rt; } }catch(x){}
          return w.recognize(ct, {}, {text:true, blocks:true}).then(function(r){ var g = good(r); if(g > best.g && g >= 12){
            var ws = ocrWords(r.data).map(function(x){ var b = x.bbox; return {text:x.text, confidence:x.confidence, bbox:{x0:(tx+b.x0/kt)*c1._k, x1:(tx+b.x1/kt)*c1._k, y0:(ty+b.y0/kt)*c1._k, y1:(ty+b.y1/kt)*c1._k}}; });
            best = {r:{data:{text:r.data.text, words:ws}}, g:g, c:c1, im:img}; } }); }); });
          return tch.then(function(){ return best.r; });
        });
      }).then(function(r1){
        txt.push(r1.data.text||""); scanMsg("🏷️ Διαβάζω την ταμπέλα από κοντά…");
        var bx = ocrLabelBox(ocrWords(r1.data), c1.width, c1.height), k = c1._k;
        var sx = bx ? bx[0]/k : 0, sy = bx ? bx[1]/k : 0, sw = bx ? bx[2]/k : IW, sh = bx ? bx[3]/k : IH;
        // 2) μόνο η ταμπέλα, μεγεθυμένη
        var c2 = ocrCrop(img, sx, sy, sw, sh, 1600, 4);
        // ταμπέλα στραβή μέσα στη φωτογραφία: ισιώνουμε και το κομμάτι της ταμπέλας
        try{ if(bx){ var sk2 = ocrSkew(c2); if(Math.abs(sk2) >= 4 && Math.abs(sk2) <= 25){ var r2c = ocrRotA(c2, -sk2); r2c._k = c2._k; c2 = r2c; } } }catch(x){}
        return w.setParameters({tessedit_pageseg_mode:"6"}).then(function(){ return w.recognize(c2, {}, {text:true, blocks:true}); }).then(function(r2){
          txt.unshift(r2.data.text||"");
          // 2β) δεύτερη ανεξάρτητη ανάγνωση της ταμπέλας (άλλη κλίμακα/τρόπος) για διασταύρωση
          scanMsg("🏷️ Διασταυρώνω τα στοιχεία…"); if(late()) return r2;
          return w.setParameters({tessedit_pageseg_mode:"4"}).then(function(){ return w.recognize(ocrNorm(ocrCrop(img, sx, sy, sw, sh, 2400, 5))); }).then(function(rb){ txt.splice(1, 0, rb.data.text||""); return r2; });
        }).then(function(r2){
          // 3) η γραμμή του μοντέλου
          var ws = ocrWords(r2.data), mw = ws.filter(function(x){ return /^MOD[EFI]L/i.test(x.text||""); })[0];
          var serStep = function(){
            // 4) σειριακός: αν δεν βγήκε από barcode/«Serial Number», ξαναδιαβάζουμε από κοντά τη γραμμή κάτω από το barcode
            var P0 = plateParse(txt.join("\n")); if(ocrSerOf(codes) || !P0.ser || /SERIAL[ \t]*(NUMBER|NO)[ \t]*[:;.]?[ \t]*[A-Z0-9]{8}/i.test(txt.join("\n"))) return;
            var ln = ocrLines(r2.data).filter(function(l){ return String(l.text||"").toUpperCase().replace(/[^A-Z0-9]/g,"").indexOf(P0.ser.slice(0,6))>=0; })[0]; if(!ln) return;
            var k2 = c2._k, hh = ln.bbox.y1-ln.bbox.y0, x0 = sx + Math.max(0, ln.bbox.x0 - hh)/k2, y0 = sy + (ln.bbox.y0 - hh*.4)/k2, ww = (ln.bbox.x1-ln.bbox.x0 + 2*hh)/k2, h3 = hh*1.8/k2;
            var c4 = ocrCrop(img, x0, y0, ww, h3, Math.min(2400, ww*64/(h3||1)), 5);
            return w.setParameters({tessedit_pageseg_mode:"7"}).then(function(){ return w.recognize(c4); }).then(function(r4){ var l = String(r4.data.text||"").trim(); if(l) txt.push(l); });
          };
          if(late()) return;
          if(!mw || plateParse(txt.join("\n")).hit) return serStep();
          scanMsg("🏷️ Διαβάζω το μοντέλο…");
          var k2 = c2._k, hh = (mw.bbox.y1-mw.bbox.y0), y0 = sy + (mw.bbox.y0 - hh*.45)/k2, y1 = sy + (mw.bbox.y1 + hh*.45)/k2;
          var c3 = ocrCrop(img, sx + mw.bbox.x0/k2, y0, sw - mw.bbox.x0/k2, y1-y0, Math.min(2400, (sw - mw.bbox.x0/k2) * 64/((y1-y0)||1)), 4);
          return w.setParameters({tessedit_pageseg_mode:"7"}).then(function(){ return w.recognize(c3); }).then(function(r3){
            var l = String(r3.data.text||"").trim(); if(l) txt.unshift(/^MOD/i.test(l) ? l : "MODEL "+l);
          }).then(serStep);
        });
      });
    }).then(done).catch(function(e){ try{ console.error("plate", e && (e.stack||e)); }catch(x){}
      var noLib = !!e && /^(net|load)$/.test(e.message||"");   // ο αναγνώστης δεν κατέβηκε (χωρίς internet την πρώτη φορά)
      if(fin) return; if(txt.length || codes.length || (navigator.onLine && !noLib)) return done();
      fin = true; clearTimeout(wd); try{ if(worker) worker.terminate(); }catch(x){}
      scanMsg(navigator.onLine && !noLib ? "⚠️ Δεν μπόρεσα να διαβάσω κείμενο. Δοκίμασε ξανά με τη φωτογραφία πιο κοντά και ίσια." : "⚠️ Χρειάζεται internet την πρώτη φορά για να κατέβει ο αναγνώστης.");
    });
  };
  img.onerror = function(){ scanMsg("Δεν άνοιξε η φωτογραφία."); };
  img.src = url;
}
// ---- Σύνοψη αποτελέσματος: μάρκα + εργοστάσιο, πόσο σίγουρο είναι, διόρθωση με ένα πάτημα ----
var PLCUR = {b:"", o:"", m:"", user:false}, PLRUN = 0;
var PLTOP = ["Daikin","Mitsubishi Electric","Toshiba","Fujitsu","LG","Samsung","Panasonic","Gree","Midea","Inventor","Toyotomi","Hisense","Haier","TCL","AUX","Carrier","Bosch","Kerosun"];
function plConf(c){ var x = {hi:["plc-hi","Σίγουρο"], mid:["plc-mid","Πιθανό – έλεγξέ το"], low:["plc-low","Αβέβαιο"], me:["plc-hi","Το όρισες εσύ"]}[c] || ["plc-low","Αβέβαιο"]; return ' <span class="plconf '+x[0]+'">'+x[1]+'</span>'; }
function plBrandO(n){ return BRANDS.filter(function(b){ return b.n===n; })[0] || null; }
function plFacList(n){ var b = plBrandO(n), cs = []; if(b && b.own) return [b.own];
  if(b && b.cands) ["split","hp","vrf","vrfhr"].forEach(function(k){ (b.cands[k]||[]).forEach(function(p){ if(PLAT[p] && cs.indexOf(p)<0) cs.push(p); }); });
  return cs.length ? cs : GENERIC.split.slice(); }
function plSumRows(){
  var c = PLCUR, bt = c.b ? esc(c.b)+plConf(c.user ? "me" : c.bconf)+(!c.user && c.bsrc==="imp" ? ' <span class="small">(από τον εισαγωγέα)</span>' : (!c.user && c.bsrc==="model" ? ' <span class="small">(από το μοντέλο)</span>' : '')) : '<span class="plnone">δεν φαίνεται στη φωτογραφία</span>'+(c.mfb ? ' <span class="small">(κατασκευαστής: '+esc(c.mfb)+')</span>' : '');
  var ot = c.o && PLAT[c.o] ? esc(PLAT[c.o].name)+plConf(c.user ? "me" : c.oconf) : '<span class="plnone">δεν το βρήκα – διάλεξέ το</span>';
  return '<div class="plsr"><span class="small">Μάρκα</span><b>'+bt+'</b></div><div class="plsr"><span class="small">Εργοστάσιο</span><b>'+ot+'</b></div>';
}
function plGoBtn(P){
  var c = PLCUR, bn = c.b || c.mfb || plFacBrand(c.o); if(!bn) return '<div class="plnote">Διάλεξε μάρκα παραπάνω για να συνεχίσεις στους κωδικούς βλάβης.</div>';
  // αν το μοντέλο «δείχνει» άλλο εργοστάσιο από αυτό που αποφασίστηκε (ή διάλεξε ο τεχνικός), δεν το περνάμε: αλλιώς η σελίδα θα γύριζε μόνη της το εργοστάσιο
  var qm = c.m||"", bo = plBrandO(bn); if(qm && c.o && !(bo && bo.own)){ var mv = gr2lat(qm).toUpperCase().replace(/\s/g,""), any = OEMRX.filter(function(x){ return x.o && (!x.b || x.b.indexOf(bn)>=0) && x.re.test(mv); })[0] || OEMRX.filter(function(x){ return x.o && x.re.test(mv); })[0]; if(any && any.o !== c.o) qm = ""; }
  var r = P || {}, g = document.querySelector("#scres .plgo"), ref = g ? g.getAttribute("data-qr") : (r.ref||""), chg = g ? g.getAttribute("data-qc") : (r.chg||"");
  return '<button class="mini prim plgo" data-plask="1" data-qb="'+esc(bn)+'" data-qm="'+esc(qm)+'" data-qo="'+esc(c.o||"")+'" data-qr="'+esc(ref||"")+'" data-qc="'+esc(chg||"")+'">✅ Σωστά – γράψε τον κωδικό βλάβης</button>';
}
function plPickDraw(q){
  var bx = document.getElementById("plpick"); if(!bx) return; q = gr2lat(String(q||"")).toUpperCase().replace(/[^A-Z0-9]/g,"");
  var all = BRANDS.filter(function(b){ return !b.hidden && b.n!=="Άλλη μάρκα…"; }).map(function(b){ return b.n; });
  var list = q ? all.filter(function(n){ var k = n.toUpperCase().replace(/[^A-Z0-9]/g,""); return k.indexOf(q)>=0 || (typeof ALIAS!=="undefined" && (ALIAS[n]||[]).some(function(a){ return gr2lat(a).toUpperCase().replace(/[^A-Z0-9]/g,"").indexOf(q)>=0; })); }) : PLTOP.filter(function(n){ return all.indexOf(n)>=0; });
  if(PLCUR.b && list.indexOf(PLCUR.b)<0 && !q) list.unshift(PLCUR.b);
  var fl = plFacList(PLCUR.b);
  var bc = document.getElementById("plpb"), oc = document.getElementById("plpo");
  if(bc) bc.innerHTML = list.slice(0, 24).map(function(n){ return '<button class="chip'+(PLCUR.b===n?' on':'')+'" data-plb="'+esc(n)+'">'+esc(n)+'</button>'; }).join("") || '<span class="small">Δεν βρέθηκε μάρκα με αυτό το όνομα.</span>';
  if(oc) oc.innerHTML = fl.map(function(p){ return '<button class="chip'+(PLCUR.o===p?' on':'')+'" data-plo="'+esc(p)+'">'+esc(PLAT[p].name)+'</button>'; }).join("");
}
function plPickOpen(open){
  var bx = document.getElementById("plpick"), fb = document.getElementById("plfix"); if(!bx) return;
  if(!bx.innerHTML) bx.innerHTML = '<div class="lbl">Μάρκα (γράψε ή διάλεξε)</div><input id="plpq" placeholder="π.χ. Toyotomi" autocomplete="off" autocorrect="off" spellcheck="false"><div class="chips" id="plpb"></div><div class="lbl">Εργοστάσιο</div><div class="chips" id="plpo"></div>';
  bx.hidden = !open; if(fb) fb.setAttribute("aria-expanded", open ? "true" : "false"); if(open) plPickDraw("");
}
function plPickApply(){
  var r = document.getElementById("plsumrows"); if(r) r.innerHTML = plSumRows();
  var g = document.getElementById("plgobox"); if(g) g.innerHTML = plGoBtn();
  var bn = PLCUR.b || PLCUR.mfb || plFacBrand(PLCUR.o);
  document.querySelectorAll("#scres [data-plhist]").forEach(function(b){ b.setAttribute("data-pb", bn); b.setAttribute("data-po", PLCUR.o||""); });
  var q = document.getElementById("plpq"); plPickDraw(q ? q.value : "");
}
document.addEventListener("click", function(e){
  var t = e.target; if(!t || !t.closest) return;
  if(t.closest("#plfix")){ var bx = document.getElementById("plpick"); plPickOpen(!bx || bx.hidden); return; }
  var cb = t.closest("#plpick [data-plb]"), co = t.closest("#plpick [data-plo]"); if(!cb && !co) return;
  if(cb){ var n = cb.getAttribute("data-plb"), fl = plFacList(n), bo = plBrandO(n); PLCUR.b = n; PLCUR.mfb = ""; PLCUR.user = true;
    // το εργοστάσιο ακολουθεί τη μάρκα: δικό της, αλλιώς μένει αυτό που βρέθηκε αν ταιριάζει, αλλιώς το διαλέγει ο τεχνικός
    var keep = PLCUR.o && (fl.indexOf(PLCUR.o)>=0 || (PLCUR.o==="gree" && fl.indexOf("inv_gree")>=0)); PLCUR.o = bo && bo.own ? bo.own : (keep ? (fl.indexOf(PLCUR.o)>=0 ? PLCUR.o : "inv_gree") : (fl.length===1 ? fl[0] : "")); }
  else { PLCUR.o = co.getAttribute("data-plo"); PLCUR.user = true; }
  plPickApply();
});
document.addEventListener("input", function(e){ if(e.target && e.target.id==="plpq") plPickDraw(e.target.value); });
// Μετά το «Σωστά»: πάμε κατευθείαν στο πεδίο του κωδικού βλάβης, με υπενθύμιση τι διαβάστηκε
document.addEventListener("click", function(e){
  var b = e.target && e.target.closest && e.target.closest("#scres .plgo[data-plask]"); if(!b) return;
  var bn = b.getAttribute("data-qb")||"", o = b.getAttribute("data-qo")||"", fac = o && PLAT[o] ? PLAT[o].name : "";
  setTimeout(function(){ try{
    var q = document.getElementById("q"); if(!q) return; var old = document.getElementById("plask"); if(old) old.remove();
    var host = q.closest(".qrow") || q.parentNode, d = document.createElement("div"); d.id = "plask"; d.className = "plask";
    d.innerHTML = '<b>🏷️ '+esc(bn)+(fac && fac!==bn ? ' · εργοστάσιο '+esc(fac) : '')+'</b><span>Τι κωδικό βλάβης δείχνει η μονάδα; Γράψ\' τον εδώ.</span>';
    host.parentNode.insertBefore(d, host); q.value = ""; q.dispatchEvent(new Event("input", {bubbles:true}));
    d.scrollIntoView({block:"center"}); q.focus();
    var off = function(){ if(q.value.trim()){ d.remove(); q.removeEventListener("input", off); } }; q.addEventListener("input", off);
  }catch(x){} }, 60);
});
function plateManual(m){
  return '<div class="lbl">Μοντέλο (όπως γράφει η ταμπέλα – διόρθωσέ το αν χρειάζεται):</div><input id="scmodel" value="'+esc(m||"")+'" placeholder="π.χ. TAG-18IG" autocapitalize="characters" spellcheck="false" autocomplete="off"><div id="scmres"></div>';
}
function plateShow(P, raw){
  SCAN.last = P.ser || SCAN.last || "";
  var bx = document.getElementById("scres"); if(!bx) return;
  document.querySelectorAll("#scanov > .scbtns").forEach(function(x){ x.style.display = "none"; });
  scanMsg(P.blur ? "📸 Η φωτογραφία είναι θολή" : ((P.res && (P.res.b || P.res.o)) || P.hit || P.brands.length || P.model ? "✅ Διάβασα την ταμπέλα – έλεγξε ότι είναι σωστά:" : "⚠️ Δεν διάβασα μάρκα ή μοντέλο. Διάλεξε μάρκα παρακάτω ή βγάλε νέα φωτογραφία πιο κοντά και με φως."));
  var ok = P.ok || {}, rows = [], mark = function(k){ return ok[k] ? ' <span class="plok" title="Επιβεβαιωμένο από δύο αναγνώσεις">✓</span>' : ' <span class="plwarn">⚠ έλεγξέ το</span>'; };
  var inp = function(k, v, ph){ return '<input class="plin2'+(ok[k]?'':' plchk')+'" data-plf="'+k+'" value="'+esc(v||"")+'" placeholder="'+esc(ph)+'" autocomplete="off" autocapitalize="characters" spellcheck="false">'; };
  if(P.indoor) rows.push(["Μονάδα", "Εσωτερική"]); else if(P.outdoor) rows.push(["Μονάδα", "Εξωτερική"]);
  if(P.btu || P.kw) rows.push(["Ισχύς", esc(P.btu ? (+P.btu).toLocaleString("el-GR")+" BTU/h ≈ "+(P.btu/3412).toFixed(1).replace(".", ",")+" kW" : P.kw.replace(".", ",")+" kW ≈ "+Math.round(P.kw*3412/1000)*1000+" BTU/h")]);
  if(P.pwr) rows.push(["Τροφοδοσία", esc(P.pwr)+' <span class="small">· '+(P.phase===3?'τριφασικό':'μονοφασικό')+'</span>']);
  var noRef = P.indoor && !P.ref && !P.chg;
  if(noRef) rows.push(["Ψυκτικό / φορτίο", '<span class="small" style="font-weight:400">Γράφεται στην ταμπέλα της εξωτερικής</span>']);
  else { rows.push(["Ψυκτικό"+mark("ref"), inp("ref", P.ref, "π.χ. R32")]);
    rows.push(["Φορτίο (kg)"+mark("chg"), inp("chg", P.chg, "π.χ. 0.85")]); }
  rows.push(["Κατασκευή"+mark("date"), inp("date", P.date, "π.χ. 2025.03")]);
  rows.push(["Σειριακός"+mark("ser"), inp("ser", P.ser, "όπως στην ταμπέλα")]);
  var res = P.res || {b:P.hit ? P.hit.b : (P.brands[0]||""), o:P.hit ? P.hit.o : "", bconf:"mid", oconf:"mid", why:[], cands:[]};
  PLCUR = {bsrc:res.bsrc, b:res.bsrc==="mf" ? "" : res.b, o:res.o, m:P.model||"", user:false, bconf:res.bconf, oconf:res.oconf, mfb:res.bsrc==="mf" ? res.b : ""};
  var sum = '<div class="plsum"><div id="plsumrows">'+plSumRows()+'</div>'+
    (P.model ? '<div class="plsr"><span class="small">Μοντέλο</span><b class="plmod">'+esc(P.model)+'</b>'+(ok.model ? ' <span class="plok" title="Διαβάστηκε ίδιο δύο φορές">✓</span>' : '')+'</div>' : '')+
    (res.why && res.why.length ? '<details class="small plwhy"><summary>Πώς το βρήκα</summary>'+res.why.map(function(w){ return '<div>• '+esc(w)+'</div>'; }).join("")+'</details>' : '')+
    '<button class="mini plfixb" id="plfix" aria-expanded="false">✏️ Λάθος; Άλλαξέ το</button><div id="plpick" hidden></div></div>'+
    '<div id="plgobox">'+plGoBtn(P)+'</div>';
  var h = (P.blur ? '<div class="plblur"><b>Ξαναπάρε τη φωτογραφία</b> – τα γράμματα δεν φαίνονται καθαρά, οπότε ό,τι διάβασα μπορεί να είναι λάθος.<div class="small">Κράτα το κινητό ακίνητο, πάτα πάνω στην ταμπέλα για εστίαση, χωρίς φλας αν γυαλίζει.</div><button class="mini prim" id="scagain2">🔁 Νέα φωτογραφία</button></div>' : '')+sum+'<details class="plmore"'+(SCAN.target==="quick" ? '' : ' open')+'><summary>Υπόλοιπα στοιχεία ταμπέλας (ψυκτικό, σειριακός…)</summary><div class="plres'+(P.blur?' plresblur':'')+'">'+rows.map(function(r){ return '<div><span class="small">'+r[0]+'</span><b>'+r[1]+'</b></div>'; }).join("")+'</div>';
  var nbad = (noRef ? ["date","ser"] : ["ref","chg","date","ser"]).filter(function(k){ return !ok[k]; }).length + (P.model && !ok.model ? 1 : 0);
  if(nbad >= 3) h += '<div class="plnote">📸 Η φωτογραφία δεν ήταν αρκετά καθαρή. Για αποτέλεσμα με ✓ παντού: πλησίασε ώστε η ταμπέλα να γεμίζει την οθόνη, κράτα το κινητό ίσια και πάτα «🔁 Νέα φωτογραφία».</div>';
  else if(nbad) h += '<div class="plnote">⚠ Τα κίτρινα πεδία δεν τα επιβεβαίωσα με δεύτερη ανάγνωση. Κοίταξέ τα με την ταμπέλα και διόρθωσέ τα εδώ πριν συνεχίσεις.</div>';
  if(!P.model || (!P.ref && !noRef)) h += '<div class="small" style="margin:6px 0">💡 Λείπουν στοιχεία; Πλησίασε ώστε η ταμπέλα να γεμίζει τη φωτογραφία, ίσια και χωρίς αντανάκλαση, και πάτα «🔁 Νέα φωτογραφία».</div>';
  h += '</details>';
  var bn = PLCUR.b || PLCUR.mfb || plFacBrand(PLCUR.o);
  h += '<button class="mini plhist" data-plhist="1" data-pb="'+esc(bn)+'" data-pm="'+esc(P.model||"")+'" data-po="'+esc(PLCUR.o||"")+'" data-pr="'+esc(P.ref||"")+'" data-pc2="'+esc(P.chg||"")+'" data-ps="'+esc(P.ser||"")+'" data-pd="'+esc(P.date||"")+'">📒 Νέα επίσκεψη με αυτά (και F‑gas)</button>';
  h += '<details class="small plfix"><summary>'+(P.hit ? 'Λάθος μοντέλο; Διόρθωσέ το' : 'Το μοντέλο δεν είναι στη βάση – διόρθωσέ το ή ψάξε άλλο')+'</summary>'+plateManual(P.model)+'</details>';
  h += '<div class="scbtns plsec"><button class="mini" id="scagain">🔁 Νέα φωτογραφία</button><button class="mini" data-repser="'+esc(P.ser||P.model||"")+'">📷 Στείλε μου την ταμπέλα</button></div>';
  h += '<details class="small" style="margin-top:8px"><summary>Τι διάβασε ο αναγνώστης</summary><pre style="white-space:pre-wrap;font-size:12px">'+esc(String(raw).slice(0,5000))+'</pre></details>';
  bx.innerHTML = h;
  if(!PLCUR.b && !PLCUR.o) plPickOpen(true);
}
document.addEventListener("change", function(e){ if(e.target && e.target.id==="scplate") platePhoto(e.target.files && e.target.files[0]); });

document.addEventListener("input", function(e){
  var t = e.target; if(!t || !t.matches || !t.matches("#scres [data-plf]")) return;
  var v = t.value.trim().toUpperCase().replace(",", "."), k = t.getAttribute("data-plf"); t.classList.remove("plchk"); t.classList.add("pledit");
  if(k==="ser") try{ SCAN.last = v; }catch(x){}
  var map = {ref:["data-qr","data-pr"], chg:["data-qc","data-pc2"], ser:[null,"data-ps"], date:[null,"data-pd"]}[k] || [];
  document.querySelectorAll("#scres .plgo, #scres [data-plhist]").forEach(function(b){ map.forEach(function(a){ if(a && (b.hasAttribute(a) || a==="data-pd")) b.setAttribute(a, v); }); });
});
// Φωτογραφία ταμπέλας κατευθείαν από τη σελίδα (βήμα «Μάρκα» ή «Μοντέλο»)
document.addEventListener("change", function(e){
  if(!e.target || !e.target.classList || !e.target.classList.contains("plin")) return;
  var f = e.target.files && e.target.files[0]; e.target.value = ""; if(!f) return;
  scanOpen("quick", true); platePhoto(f);
});

document.addEventListener("click", function(e){
  var b = e.target.closest("[data-plhist]"); if(!b) return; e.stopPropagation();
  var g = function(k){ return b.getAttribute(k)||""; };
  scanStop(); var so = document.getElementById("scanov"); if(so){ so.style.display = "none"; so.innerHTML = ""; } document.body.style.overflow = "";
  if(g("data-pb")){ S.brand = g("data-pb"); S.bedit = false; }
  if(g("data-po") && PLAT[g("data-po")]) S.oem = g("data-po");
  if(g("data-pm")) S.model = g("data-pm");
  S.fw = S.fw || {}; if(g("data-ps")) S.fw.ser = g("data-ps");
  S.plate = {ref:g("data-pr"), chg:g("data-pc2"), date:g("data-pd")};
  renderAll(); persist();
  histOpen("form");
}, true);
// Προετοιμασία του αναγνώστη κειμένου από πριν (μία φορά, όσο υπάρχει internet), ώστε η φωτογραφία ταμπέλας να δουλεύει και σε σημεία χωρίς σήμα
function ocrWarm(){
  try{
    if(!navigator.onLine) return;
    var c = navigator.connection; if(c && (c.saveData || /2g/.test(c.effectiveType||""))) return;
    var go = function(){ ocrLoad().then(function(){ if(!Tesseract.createWorker) return; return Tesseract.createWorker("eng", 1, ocrOpt()).then(function(w){ LS.set("vl_ocrready", Date.now()); try{ w.terminate(); }catch(x){} }); }).catch(function(){}); };
    if(!LS.get("vl_ocrready", false)){ go(); return; }
    // Το «έτοιμο» δεν αρκεί: αν τα αρχεία του αναγνώστη έχουν σβηστεί από τη μνήμη (π.χ. από παλιότερη ενημέρωση), τα ξανακατεβάζουμε.
    if(window.caches && caches.match) caches.match(ocrOpt().workerPath).then(function(h){ if(!h) go(); }).catch(function(){});
  }catch(x){}
}
window.addEventListener("load", function(){ setTimeout(function(){ if(window.requestIdleCallback) requestIdleCallback(ocrWarm, {timeout:20000}); else ocrWarm(); }, 15000); });
// «Νέα φωτογραφία» μετά από θολή: ανοίγει κατευθείαν την κάμερα
document.addEventListener("click", function(e){ var b = e.target.closest && e.target.closest("#scagain2"); if(!b) return; e.preventDefault();
  var i = document.querySelector("#platecta .platecta .plin") || document.querySelector(".platecta .plin"); if(i){ try{ scanClose(); }catch(x){} i.click(); } else { var t = document.getElementById("scagain"); if(t) t.click(); } });
