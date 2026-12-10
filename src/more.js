// ===================== Νέα εργαλεία (12/2026): αισθητήρια, ιστορικό βλαβών, OEM, BTU, R32/R290, οδηγοί =====================
(function(){
  function el(id){ return document.getElementById(id); }
  function ival(id){ var e = el(id); if(!e) return NaN; var v = parseFloat(String(e.value).replace(",", ".")); return isNaN(v) ? NaN : v; }
  function f(x, d){ return (Math.round(x*Math.pow(10,d))/Math.pow(10,d)).toFixed(d).replace(".", ","); }
  function opt(v, t, sel){ return '<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(t)+'</option>'; }
  function curPlat(){ try{ var p = partPlats(); return p && p[0] || null; }catch(e){ return null; } }
  function platName(p){ return (PLAT[p] && PLAT[p].name) || p; }
  window.moreCalc = function(){ var P = partById(S.part); if(P && P.calc) P.calc(); };

  // ---------- 1. Τιμές αισθητηρίων ----------
  var NTC_P = Object.keys(PSENS).filter(function(k){ return PSENS[k] && PSENS[k].list && k!=="inv_gree"; });
  PARTS.push({id:"ntc", icon:"🌡️", name:"Τιμές αισθητηρίων (kΩ ανά °C)", body:[
    ["Τι δείχνει","Πίνακα αντίστασης ανά 5°C για κάθε τύπο αισθητηρίου της μάρκας, από τα service manuals. Γράψε τη θερμοκρασία και τι μέτρησες – σου λέω αν είναι μέσα στα όρια."],
    ["Πώς μετράς","Ρεύμα κλειστό, βγάζεις τη φίσα από την πλακέτα, πολύμετρο σε kΩ στα 2 pin. Θερμοκρασία: θερμόμετρο επαφής στο σημείο του αισθητηρίου ή άφησέ το 5′ στον αέρα."]
  ], form:function(){
    var cp = curPlat(), sel = S.ntcP || (PSENS[cp] ? cp : (cp==="inv_gree" ? "gree" : NTC_P[0]));
    return '<div class="pcalcw"><div class="lbl">🌡️ Αισθητήριο NTC – μάρκα και τύπος</div>'+
      '<div class="row4"><label class="small">Μάρκα / εργοστάσιο<select id="ntc_p" class="mrv">'+NTC_P.map(function(k){ return opt(k, platName(k), sel); }).join("")+'</select></label>'+
      '<label class="small">Αισθητήριο<select id="ntc_s" class="mrv"></select></label></div>'+
      '<div class="row4"><label>Θερμοκρασία °C<input id="ntc_t" class="mrv" inputmode="decimal" value="'+esc(S.ptemp||"25")+'"></label><label>Μέτρησα kΩ<input id="ntc_m" class="mrv" inputmode="decimal" placeholder="π.χ. 9,8"></label></div>'+
      '<div id="ntc_out"></div><div id="ntc_tab"></div></div>';
  }, calc:function(){
    var ps = el("ntc_p"), ss = el("ntc_s"); if(!ps || !ss) return;
    var d = PSENS[ps.value]; S.ntcP = ps.value; if(!d) return;
    if(ss.getAttribute("data-p")!==ps.value){ ss.innerHTML = d.list.map(function(x,i){ return opt(String(i), x[0], "0"); }).join(""); ss.setAttribute("data-p", ps.value); }
    var it = d.list[+ss.value||0], s = it[1], T = ival("ntc_t"), M = ival("ntc_m"), h = "";
    if(!isNaN(T)){
      var r = rAt(s, T), lo = r*(1-s.tol/100), hi = r*(1+s.tol/100);
      h += '<div class="pexp">Στους '+f(T,1)+'°C: <b>'+fmtk(r)+' kΩ</b> <span class="small">(όρια '+fmtk(lo)+' – '+fmtk(hi)+' kΩ · '+(s.ok?'από πίνακα manual':'≈ υπολογισμός')+')</span></div>';
      if(!isNaN(M)){ var ok = M>=lo && M<=hi;
        h += '<div class="pver '+(ok?'good':(M<=0.05||M>5000?'bad':'mid'))+'">'+(ok?'✅ Εντάξει – μέσα στα όρια':M<=0.05?'⛔ Σχεδόν 0 Ω: βραχυκύκλωμα':M>5000?'⛔ Άπειρο/OL: κομμένο':(M<lo?'⚠️ Χαμηλότερη':'⚠️ Υψηλότερη')+' από το αναμενόμενο ('+f(100*(M/r-1),0)+'%). Ξαναμέτρα τη θερμοκρασία στο ίδιο σημείο· αν μένει → αλλαγή αισθητηρίου.')+'</div>'; }
    }
    var rows = []; for(var t=-20; t<=100; t+=5){ if(!s.p || (t>=s.p[0][0]-0.01 && t<=s.p[s.p.length-1][0]+0.01)) rows.push('<tr'+(Math.abs(t-T)<2.5?' class="hl"':'')+'><td>'+t+'°C</td><td><b>'+fmtk(rAt(s,t))+'</b> kΩ</td></tr>'); }
    el("ntc_out").innerHTML = h;
    el("ntc_tab").innerHTML = '<details class="mmg" open><summary>📋 Πίνακας ανά 5°C – '+esc(it[0])+'</summary><table class="ptab"><tr><th>Θερμοκρασία</th><th>Αντίσταση</th></tr>'+rows.join("")+'</table></details>'+
      '<div class="small" style="margin-top:6px">ℹ️ '+esc(d.note)+'<br>Πηγή: '+esc(d.src)+'</div>';
  }});

  // ---------- 2. Ιστορικό βλαβών & κρυφές ενδείξεις ----------
  function svcList(p){ var v = SVC[p]; if(typeof v==="string") v = SVC[v]; return v || null; }
  var SVC_P = Object.keys(PLAT).filter(function(p){ return svcList(p) || (typeof INGUIDE!=="undefined" && INGUIDE[p]); });
  PARTS.push({id:"svc", icon:"🕵️", name:"Ιστορικό βλαβών & κρυφές ενδείξεις", body:[
    ["Τι δείχνει","Πώς βγάζεις από το τηλεχειριστήριο ή το ενσύρματο τον κωδικό που έχει κρατήσει η μονάδα (ακόμα κι αν τώρα δουλεύει), το ιστορικό βλαβών και – όπου υπάρχει – θερμοκρασίες και συχνότητα σε πραγματικό χρόνο. Μόνο από επίσημα manuals."],
    ["Προσοχή","Τα κουμπιά αλλάζουν ανά τηλεχειριστήριο. Αν δεν αντιδρά, δες το manual του μοντέλου σου."]
  ], form:function(){
    var cp = curPlat(), sel = S.svcP || (SVC_P.indexOf(cp)>=0 ? cp : "daikin");
    return '<div class="pcalcw"><div class="lbl">🕵️ Μάρκα / εργοστάσιο</div><select id="svc_p" class="mrv">'+SVC_P.map(function(p){ return opt(p, platName(p), sel); }).join("")+'</select><div id="svc_out" style="margin-top:8px"></div></div>';
  }, calc:function(){
    var p = el("svc_p"); if(!p) return; S.svcP = p.value;
    var L = svcList(p.value), h = "";
    if(L) h = L.map(function(x){ return '<div class="psec"><div class="pst">'+esc(x.k)+'</div><ol class="svcol">'+x.s.map(function(s){ return '<li>'+esc(s)+'</li>'; }).join("")+'</ol><div class="small">Πηγή: '+esc(x.src)+'</div></div>'; }).join("");
    var g = typeof INGUIDE!=="undefined" && INGUIDE[p.value];
    if(g) h += '<div class="psec"><div class="pst">Όταν αναβοσβήνει λυχνία</div><div class="psb">'+esc(g)+'</div></div>';
    if(!L) h += '<div class="pwarn">Δεν βρήκα επίσημη διαδικασία ιστορικού βλαβών για αυτή την πλατφόρμα – μόνο ό,τι δείχνει η οθόνη ή οι λυχνίες. Αν έχεις το service manual, στείλε μας τη σελίδα από την «Αναφορά λάθους».</div>';
    el("svc_out").innerHTML = h;
  }});

  // ---------- 9. Ποιο εργοστάσιο; ----------
  PARTS.push({id:"oem", icon:"🏭", name:"Ποιο εργοστάσιο; (μοντέλο → OEM)", body:[
    ["Τι δείχνει","Γράψε μοντέλο από ταμπελάκι (εσωτερικής ή εξωτερικής): βλέπεις ποιο εργοστάσιο το φτιάχνει όπου αυτό αποδεικνύεται από επίσημα έγγραφα. Χρήσιμο για ανταλλακτικά, πλακέτες και πίνακα κωδικών."],
    ["Όριο","Αν δεν βγει τίποτα, δεν σημαίνει ότι δεν είναι OEM – απλώς δεν υπάρχει επιβεβαιωμένος κανόνας. Δες «Manufacturer / Made by» στο ταμπελάκι της εξωτερικής."]
  ], form:function(){
    return '<div class="pcalcw"><div class="lbl">🏭 Μοντέλο</div><input id="oem_m" class="mrv" autocapitalize="characters" spellcheck="false" placeholder="π.χ. AW-YHDL035-H91" value="'+esc(S.oemM||S.model||"")+'"><div id="oem_out" style="margin-top:8px"></div></div>';
  }, calc:function(){
    var e = el("oem_m"); if(!e) return; S.oemM = e.value;
    var v = gr2lat(String(e.value||"")).toUpperCase().replace(/\s/g,""), o = el("oem_out");
    if(v.length<3){ o.innerHTML = '<div class="small">Γράψε τουλάχιστον 3 χαρακτήρες.</div>'; return; }
    var seen = {}, hits = OEMRX.filter(function(r){ if(!r.re.test(v)) return false; var k = r.o+"|"+(r.b||[]).join(","); if(seen[k]) return false; seen[k] = 1; return true; });
    if(!hits.length){ o.innerHTML = '<div class="pver mid">Δεν υπάρχει επιβεβαιωμένος κανόνας για «'+esc(v)+'». Δες «Manufacturer / Made by» στο ταμπελάκι της εξωτερικής ή φωτογράφισε την ταμπέλα από την αρχική.</div>'; return; }
    o.innerHTML = hits.map(function(r){
      var bn = r.b ? r.b.join(", ") : "κάθε μάρκα με αυτή την ονομασία";
      return '<div class="pver good"><b>'+esc(platName(r.o))+'</b><div class="small" style="font-weight:400;margin-top:4px">'+esc(r.w||"")+'</div><div class="small" style="font-weight:400">Ισχύει για: '+esc(bn)+'</div></div>';
    }).join("")+'<div class="small" style="margin-top:6px">Για τους κωδικούς: διάλεξε τη μάρκα στην αρχική και γράψε το ίδιο μοντέλο – ανοίγει ο σωστός πίνακας.</div>';
  }});

  // ---------- 8. BTU χώρου ----------
  PARTS.push({id:"btu", icon:"📏", name:"Πόσα BTU θέλει ο χώρος", body:[
    ["Τι κάνει","Πρώτη εκτίμηση ισχύος από τα τετραγωνικά, με τον πίνακα της ENERGY STAR και τις διορθώσεις της (σκιά, ήλιος, άτομα, κουζίνα)."],
    ["Όριο","Είναι γρήγορη εκτίμηση για συνηθισμένο δωμάτιο – δεν αντικαθιστά υπολογισμό φορτίου (μόνωση, τζάμια, προσανατολισμός, κλίμα περιοχής). Για μεγάλους ή ειδικούς χώρους κάνε μελέτη."]
  ], form:function(){
    return '<div class="pcalcw"><div class="lbl">📏 Χώρος</div>'+
      '<div class="row4"><label>Εμβαδόν m²<input id="btu_a" class="mrv" inputmode="decimal" placeholder="π.χ. 25" value="'+esc(S.btuA||"")+'"></label><label>Ύψος ταβανιού m<input id="btu_h" class="mrv" inputmode="decimal" value="'+esc(S.btuH||"2,6")+'"></label></div>'+
      '<div class="row4"><label class="small">Ήλιος<select id="btu_s" class="mrv">'+opt("0","Κανονικός")+opt("-1","Πολύ σκιερό (−10%)")+opt("1","Πολύ ηλιόλουστο (+10%)")+'</select></label>'+
      '<label class="small">Άτομα που μένουν συνήθως<input id="btu_p" class="mrv" inputmode="numeric" value="2"></label></div>'+
      '<label class="small"><input type="checkbox" id="btu_k" class="mrv"> Είναι κουζίνα (+4.000 BTU/h)</label><div id="btu_out" style="margin-top:8px"></div></div>';
  }, calc:function(){
    var A = ival("btu_a"), H = ival("btu_h"), o = el("btu_out"); if(!o) return; S.btuA = el("btu_a").value; S.btuH = el("btu_h").value;
    if(isNaN(A) || A<=0){ o.innerHTML = '<div class="small">Γράψε το εμβαδόν.</div>'; return; }
    var ft = A*10.7639, base = null; for(var i=0;i<BTU_TAB.length;i++) if(ft <= BTU_TAB[i][0]){ base = BTU_TAB[i][1]; break; }
    if(ft < 100) base = 5000;
    if(base==null){ o.innerHTML = '<div class="pver mid">Πάνω από ~232 m² ο πίνακας δεν ισχύει – χρειάζεται μελέτη φορτίου.</div>'; return; }
    var v = base, sn = +el("btu_s").value, n = parseInt(el("btu_p").value,10)||0, notes = [];
    if(sn===-1){ v *= 0.9; notes.push("σκιά −10%"); } if(sn===1){ v *= 1.1; notes.push("ήλιος +10%"); }
    if(n>2){ v += (n-2)*600; notes.push((n-2)+" άτομα × 600"); }
    if(el("btu_k").checked){ v += 4000; notes.push("κουζίνα +4.000"); }
    var hf = (!isNaN(H) && H>2.44) ? H/2.44 : 1; if(hf>1.02){ v *= hf; notes.push("ύψος "+f(H,2)+" m (αναλογικά)"); }
    var std = [7000,9000,12000,18000,24000,30000,36000,42000,48000], pick = std.filter(function(x){ return x>=v*0.95; })[0];
    o.innerHTML = '<div class="pver good">Χρειάζεται περίπου <b>'+Math.round(v).toLocaleString("el-GR")+' BTU/h</b> ('+f(v/3412.14,1)+' kW)'+(pick?'<br>Συνηθισμένο μέγεθος: <b>'+pick.toLocaleString("el-GR")+' BTU</b>':'')+'</div>'+
      '<div class="small">Βάση πίνακα: '+base.toLocaleString("el-GR")+' BTU/h για '+f(A,1)+' m² (≈'+Math.round(ft)+' ft²)'+(notes.length?' · διορθώσεις: '+esc(notes.join(", ")):'')+'.'+(hf>1.02?' Η διόρθωση ύψους είναι αναλογική εκτίμηση της εφαρμογής – ο πίνακας υποθέτει ~2,4 m.':'')+'<br>Πηγή: '+esc(BTU_SRC)+'</div>';
  }});

  // ---------- 11. R32 / R290 ----------
  PARTS.push({id:"flam", icon:"🔥", name:"R32 / R290: ελάχιστο εμβαδόν & ασφάλεια", body:[
    ["Τύπος","m_max = 2,5 × LFL^(5/4) × h0 × √A και A_min = (M / (2,5 × LFL^(5/4) × h0))². LFL: R32 0,306 kg/m³, R290 0,038 kg/m³. h0: δαπέδου 0,6 m, παραθύρου 1,0, τοίχου 1,8, οροφής 2,2."],
    ["Συνολικό φορτίο","Μετράει όλο το φρέον: εργοστασιακό + όσο πρόσθεσες για τις σωληνώσεις."]
  ], form:function(){
    return '<div class="pcalcw"><div class="lbl">🔥 Εύφλεκτο ψυκτικό</div>'+
      '<div class="row4"><label class="small">Ψυκτικό<select id="fl_r" class="mrv">'+opt("R32","R32",S.flR||"R32")+opt("R290","R290 (προπάνιο)",S.flR)+'</select></label>'+
      '<label class="small">Τοποθέτηση<select id="fl_h" class="mrv">'+FLAM_H0.map(function(x){ return opt(String(x[1]), x[0]+" (h0 "+String(x[1]).replace(".",",")+" m)", S.flH||"1.8"); }).join("")+'</select></label></div>'+
      '<div class="row4"><label>Συνολικό φορτίο kg<input id="fl_m" class="mrv" inputmode="decimal" placeholder="π.χ. 1,1" value="'+esc(S.flM||"")+'"></label><label>Εμβαδόν χώρου m²<input id="fl_a" class="mrv" inputmode="decimal" placeholder="π.χ. 12" value="'+esc(S.flA||"")+'"></label></div>'+
      '<div id="fl_out"></div><div class="psec"><div class="pst">Κανόνες ασφαλείας</div><ul class="svcol">'+FLAM_RULES.map(function(r){ return '<li>'+esc(r)+'</li>'; }).join("")+'</ul></div>'+
      '<div class="small">Πηγή: '+esc(FLAM_SRC)+'. Ο πίνακας ελάχιστου εμβαδού στο manual του μηχανήματος υπερισχύει.</div></div>';
  }, calc:function(){
    var o = el("fl_out"); if(!o) return; var r = el("fl_r").value, h0 = parseFloat(el("fl_h").value), M = ival("fl_m"), A = ival("fl_a");
    S.flR = r; S.flH = el("fl_h").value; S.flM = el("fl_m").value; S.flA = el("fl_a").value;
    var L = FLAM[r].lfl, k = 2.5*Math.pow(L,1.25)*h0, m1 = 4*L, m2 = 26*L, m3 = 130*L, h = [];
    h.push('<div class="small" style="margin:6px 0">'+r+' – '+FLAM[r].cls+' · m1 = '+f(m1,3)+' kg · m2 = '+f(m2,3)+' kg · m3 = '+f(m3,2)+' kg</div>');
    if(!isNaN(M)){
      if(M <= m1) h.push('<div class="pver good">'+f(M,2)+' kg ≤ m1 ('+f(m1,3)+' kg): ο κανόνας ελάχιστου εμβαδού δεν εφαρμόζεται για αυτό το φορτίο.</div>');
      else { var Am = Math.pow(M/k,2); h.push('<div class="pver '+(M>m2?'mid':'good')+'">Ελάχιστο εμβαδόν χώρου: <b>'+f(Am,1)+' m²</b> για '+f(M,2)+' kg'+(M>m2?'<br>⚠️ Πάνω από m2 ('+f(m2,2)+' kg): ισχύουν επιπλέον μέτρα (ανίχνευση διαρροής, αερισμός) – μόνο ό,τι γράφει το manual.':'')+'</div>');
        if(!isNaN(A)) h.push(A>=Am ? '<div class="pver good">✅ Ο χώρος ('+f(A,1)+' m²) είναι αρκετός.</div>' : '<div class="pver bad">⛔ Ο χώρος ('+f(A,1)+' m²) είναι μικρότερος από '+f(Am,1)+' m². Μικρότερο φορτίο, άλλη θέση ή μέτρα του manual.</div>'); }
    }
    if(!isNaN(A) && A>0) h.push('<div class="pexp">Μέγιστο φορτίο σε '+f(A,1)+' m² ('+FLAM_H0.filter(function(x){ return x[1]===h0; })[0][0].toLowerCase()+'): <b>'+f(k*Math.sqrt(A),2)+' kg</b></div>');
    if(isNaN(M) && isNaN(A)) h.push('<div class="small">Γράψε φορτίο ή εμβαδόν.</div>');
    o.innerHTML = h.join("");
  }});

  // ---------- 10. Οδηγοί βήμα-βήμα ----------
  PARTS.push({id:"steps", icon:"🧰", name:"Οδηγοί: κενό, άζωτο, R22 → R32", body:[
    ["Τι είναι","Βήματα από τα επίσημα εγχειρίδια εγκατάστασης, με σύντομο βίντεο για το καθένα. Οι τιμές (πίεση, χρόνος) διαφέρουν ανά μάρκα – υπερισχύει το manual του μηχανήματος."]
  ], form:function(){
    var k = S.stepK || "vac";
    return '<div class="pcalcw"><div class="chips">'+Object.keys(GUIDE_STEPS).map(function(id){ return '<button class="chip mrvb'+(id===k?' on':'')+'" data-stepk="'+id+'">'+esc(GUIDE_STEPS[id].t)+'</button>'; }).join("")+'</div><div id="steps_out" style="margin-top:8px"></div></div>';
  }, calc:function(){
    var o = el("steps_out"); if(!o) return; var g = GUIDE_STEPS[S.stepK||"vac"];
    o.innerHTML = '<div class="lbl">'+esc(g.t)+'</div>'+(VS[g.vs]?'<button class="vsbtn" type="button" data-vs="'+g.vs+'"><span class="vsplay">▶</span> Δες το βίντεο</button>':'')+
      '<ol class="svcol">'+g.steps.map(function(s){ return '<li>'+esc(s)+'</li>'; }).join("")+'</ol><div class="small">Πηγή: '+esc(g.src)+'</div>';
  }});
  document.addEventListener("click", function(e){ var b = e.target.closest("[data-stepk]"); if(!b) return; S.stepK = b.getAttribute("data-stepk"); [].forEach.call(document.querySelectorAll("[data-stepk]"), function(x){ x.classList.toggle("on", x===b); }); moreCalc(); });

  if(typeof MINI_P!=="undefined"){
    MINI_P.ntc = MINI_P.thermo; MINI_P.svc = MINI_P.remotec; MINI_P.steps = MINI_P.dial;
    MINI_P.oem = '<path d="M6 40V22l10 6v-6l10 6v-6l10 6V10h6v30Z" class="mn"/><rect x="12" y="32" width="5" height="5" class="mr"/><rect x="22" y="32" width="5" height="5" class="mr"/>';
    MINI_P.btu = '<path d="M6 22 24 8l18 14v18H6Z" class="mf"/><rect x="19" y="27" width="10" height="13" rx="1" class="mn"/><path d="M8 45h32" class="ms"/>';
    MINI_P.flam = '<path d="M24 4c6 9 14 13 14 24a14 14 0 0 1-28 0c0-7 4-11 7-14 0 5 2 8 5 9-1-7 1-13 2-19Z" class="mr"/><path d="M24 26c3 4 6 6 6 10a6 6 0 0 1-12 0c0-3 3-6 6-10Z" class="mamber"/>';
  }
  ["ntc","svc","oem","btu","flam","steps"].forEach(function(id){ if(TOOL_IDS.indexOf(id)<0) TOOL_IDS.push(id); });
  document.addEventListener("input", function(e){ if(e.target.classList && e.target.classList.contains("mrv")) moreCalc(); });
  document.addEventListener("change", function(e){ if(e.target.classList && e.target.classList.contains("mrv")) moreCalc(); });

  // ---------- Βίντεο για τους οδηγούς ----------
  function sv(inner, label){ return '<svg viewBox="0 0 340 200" class="vsvg" role="img" aria-label="'+label+'">'+inner+'</svg>'; }
  function gauge(cx, cy, s0, s1, txt, s){ return '<circle cx="'+cx+'" cy="'+cy+'" r="30" class="v-gface"/><path d="M'+cx+' '+cy+' L'+(cx-20)+' '+(cy+14)+'" class="v-needle" data-s="'+s0+'" data-h="'+s1+'"/><path d="M'+cx+' '+cy+' L'+(cx-22)+' '+(cy-8)+'" class="v-needle" data-s="'+s1+'"/>'+(txt?'<text x="'+cx+'" y="'+(cy+50)+'" text-anchor="middle" class="v-num" data-s="'+s+'">'+txt+'</text>':''); }
  function okm(x, y, s){ return '<g data-s="'+s+'" class="v-pop"><circle cx="'+x+'" cy="'+y+'" r="15" class="v-okc"/><path d="M'+(x-7)+' '+y+' l5 5 9-10" class="v-okp"/></g>'; }
  function badm(x, y, s, h){ return '<g data-s="'+s+'"'+(h?' data-h="'+h+'"':'')+' class="v-pop"><circle cx="'+x+'" cy="'+y+'" r="15" class="v-badc"/><path d="M'+(x-6)+' '+(y-6)+' l12 12 M'+(x+6)+' '+(y-6)+' l-12 12" class="v-okp"/></g>'; }
  function txt(x, y, t, s, h, cls){ return '<text x="'+x+'" y="'+y+'" text-anchor="middle" class="'+(cls||"v-tag2")+'"'+(s!=null?' data-s="'+s+'"':'')+(h?' data-h="'+h+'"':'')+'>'+t+'</text>'; }
  var ODU = '<rect x="14" y="60" width="96" height="86" rx="8" class="v-pcb"/><circle cx="52" cy="103" r="26" class="v-gface" style="stroke:#8C949C"/>'+txt(62,160,"εξωτερική");
  VS.vac = {label:"Κενό με αντλία", steps:6, svg: sv(ODU+
    '<path d="M110 92 H150" class="v-gas"/><path d="M110 120 H150" class="v-liq"/><rect x="146" y="84" width="16" height="16" rx="3" class="v-nut"/><rect x="146" y="112" width="16" height="16" rx="3" class="v-nut"/>'+
    '<path d="M162 92 C182 92 180 62 196 62" class="v-flow" style="fill:none" data-s="1"/>'+gauge(222, 62, 1, 3, "−1 bar", 3)+
    '<g data-s="1"><path d="M252 62 H266" class="v-flow" style="fill:none"/><rect x="266" y="40" width="62" height="44" rx="8" class="v-cyl" style="fill:#3B4A5C"/>'+txt(297,100,"αντλία")+'</g>'+
    txt(240,150,"⏱ ≥ 2 ώρες",2,4,"v-num")+txt(240,150,"αντλία σβηστή · 1 ώρα",4,6)+okm(318, 150, 5)+txt(150,160,"άνοιξε βάνες",6), "Κενό")};
  VS_CAP.vac = ["Εξωτερική μονάδα με κλειστές βάνες υγρού και αερίου","Σύνδεσε μανόμετρο στο service port της βάνας αερίου και την αντλία κενού","Τράβα κενό – η Daikin ζητά τουλάχιστον 2 ώρες","Το μανόμετρο φτάνει −0,1 MPa (−1 bar)","Κλείσε το μανόμετρο, σβήσε την αντλία, περίμενε 1 ώρα","Η βελόνα δεν ανέβηκε → δεν υπάρχει υγρασία ή διαρροή ✔","Άνοιξε πρώτα τη βάνα υγρού και μετά του αερίου"];
  VS_FOC.vac = {1:[185,75,30],3:[222,62,36],4:[297,62,36],6:[155,106,30]};
  VS.n2 = {label:"Δοκιμή με άζωτο", steps:6, svg: sv(
    '<rect x="20" y="40" width="40" height="120" rx="14" class="v-cyl" style="fill:#5B6672"/>'+txt(40,178,"άζωτο")+'<path d="M60 70 C100 70 110 70 130 70" class="v-flow" style="fill:none" data-s="1"/>'+gauge(160, 70, 1, 2, "30 bar", 2)+'<path d="M160 100 V100 C160 100 175 100 190 100" class="v-flow" style="fill:none" data-s="1"/>'+
    '<path d="M190 100 H320" class="v-gas"/><rect x="246" y="88" width="26" height="26" rx="4" class="v-nut"/>'+txt(258,140,"ρακόρ")+
    '<g data-s="3" data-h="5" class="v-bub"><circle cx="252" cy="80" r="6" class="v-bubble"/><circle cx="264" cy="72" r="8" class="v-bubble"/><circle cx="270" cy="84" r="5" class="v-bubble"/></g>'+badm(300, 40, 3, 5)+
    txt(160,24,"24 ώρες · ~0,01 MPa/°C",4)+okm(300, 40, 5), "Άζωτο")};
  VS_CAP.n2 = ["Φιάλη ξηρού αζώτου – ποτέ οξυγόνο ή φρέον","Σύνδεσε τη φιάλη με μειωτή και μανόμετρο, βάνες εξωτερικής κλειστές","Ανέβασε πίεση (Daikin split: προτείνει 30 bar) – όχι πάνω από το «PS High»","Αφρός σε κάθε ένωση: φυσαλίδες = διαρροή ✖","Περίμενε – διόρθωσε για θερμοκρασία ~0,01 MPa ανά 1°C","Καμία πτώση, καμία φυσαλίδα ✔ – άδειασε το άζωτο, πάμε για κενό"];
  VS_FOC.n2 = {1:[95,85,30],2:[160,70,36],3:[260,80,30],4:[160,24,60]};
  VS.r22 = {label:"R22 → R32 σε παλιές σωληνώσεις", steps:6, svg: sv(
    '<rect x="20" y="40" width="80" height="70" rx="8" class="v-pcb" data-h="5"/>'+txt(60,30,"παλιό R22",0,5)+'<rect x="20" y="40" width="80" height="70" rx="8" class="v-cyl" style="fill:#2C7BE5" data-s="5"/>'+txt(60,30,"νέο R32",5)+
    '<path d="M100 70 H320" class="v-gas"/><path d="M100 96 H320" class="v-liq"/>'+txt(210,130,"pump down",1,2)+
    '<g data-s="2" data-h="4"><path d="M300 70 l20 0" class="v-flow"/>'+txt(260,58,"ξέπλυμα με άζωτο")+'</g>'+
    '<g data-s="3" data-h="4"><circle cx="320" cy="150" r="14" style="fill:#4a3b10"/>'+txt(320,180,"λάδι;")+'</g>'+
    txt(210,160,"νέες φλάντζες R32",4,null,"v-num")+okm(318, 24, 6), "R22")};
  VS_CAP.r22 = ["Παλιό μηχάνημα R22 – ΠΟΤΕ δεν βάζεις R32 μέσα του, αλλάζεις όλο το μηχάνημα","Αν δουλεύει: ψύξη ~30′ και pump down (μαζεύεις φρέον και λάδι)","Βγάλε το παλιό και ξέπλυνε τους σωλήνες με άζωτο (Toshiba: 0,5 MPa)","Κοίτα το λάδι: σκούρο/πράσινο ή ρινίσματα → ΝΕΕΣ σωληνώσεις","Ξανακάνε όλες τις φλάντζες στις διαστάσεις R32/R410A με νέα ρακόρ","Βάλε το νέο R32 – μόνο αν το manual του επιτρέπει παλιές σωληνώσεις","Άζωτο, κενό, φρέον με ζυγαριά ✔"];
  VS_FOC.r22 = {1:[60,75,44],2:[300,62,30],3:[320,150,22],4:[210,152,60]};
})();

// ===================== 5. Βιβλίο F‑gas σε PDF =====================
function fgPdf(){
  var U = fgUnits(); if(!U.length){ if(typeof repToast==="function") repToast("Δεν υπάρχουν μονάδες στο βιβλίο F‑gas."); return; }
  var box = document.createElement("div"), t = TECH();
  var rows = '<tr><th>Ημ/νία</th><th>Πελάτης / μονάδα</th><th>Ψυκτικό · φορτίο</th><th>t CO₂</th><th>+kg / ανάκτηση kg</th><th>Έλεγχος</th><th>Εργασία</th></tr>';
  U.forEach(function(u){ u.ev.forEach(function(e){ var tt = fgT(e);
    rows += '<tr><td>'+esc(new Date(e.ts).toLocaleDateString("el-GR"))+'</td><td>'+esc([e.cust||u.cust, [e.brand||u.brand, e.model||u.model].filter(Boolean).join(" "), (e.ser||u.ser)?"S/N "+(e.ser||u.ser):""].filter(Boolean).join("\n"))+'</td><td>'+esc((e.ref||u.ref||"")+(e.chg?" · "+hd(e.chg)+" kg":""))+'</td><td>'+(tt!=null?hfx(tt,2):"")+'</td><td>'+esc([e.add?"+"+hd(e.add):"", e.rec?"↩ "+hd(e.rec):""].filter(Boolean).join(" / "))+'</td><td>'+(e.lchk==="ok"?"χωρίς διαρροή":e.lchk==="leak"?"ΔΙΑΡΡΟΗ":"")+'</td><td>'+esc(e.fix||"")+'</td></tr>'; }); });
  var sum = U.map(function(u){ var st = fgState(u); return '<tr><td>'+esc(u.cust||"—")+'</td><td>'+esc([u.brand,u.model].filter(Boolean).join(" "))+'</td><td>'+esc(u.ref||"")+'</td><td>'+(u.t!=null?hfx(u.t,2):"")+'</td><td>'+(u.m ? "κάθε "+u.m+" μήνες<br>επόμενος: "+(u.nolast?"δεν έχει καταγραφεί":esc(new Date(u.next).toLocaleDateString("el-GR")))+(st==="late"?" ⛔":"") : "χωρίς υποχρέωση")+'</td></tr>'; }).join("");
  box.innerHTML = '<div class="lbl">Μονάδες και επόμενος έλεγχος</div><table><tr><th>Πελάτης</th><th>Μονάδα</th><th>Ψυκτικό</th><th>t CO₂</th><th>Έλεγχος διαρροής</th></tr>'+sum+'</table>'+
    '<div class="lbl">Καταγραφές</div><table>'+rows+'</table>'+
    '<div class="small">Συχνότητα ελέγχου διαρροής από τόνους CO₂‑ισοδύναμου (φορτίο × GWP), Κανονισμός (ΕΕ) 2024/573, άρθρο 5. Δεν λαμβάνεται υπόψη σύστημα ανίχνευσης διαρροής.</div>';
  var msg = document.getElementById("fgpdfmsg"); if(msg) msg.textContent = "Ετοιμάζω το PDF…";
  docPdf({title:"Βιβλίο F-gas", info:[["Τεχνικός", techNameOf(t)],["Πιστοποιητικό F‑gas", t.cert||""],["Επωνυμία", t.company||""],["Μονάδες", String(U.length)]], from:box, foot:"Τα στοιχεία είναι αυτά που κατέγραψε ο τεχνικός στην εφαρμογή. Το PDF φτιάχτηκε μέσα στη συσκευή."})
    .then(function(b){ docShare(b, docName("Vivlio_Fgas", t.company||techNameOf(t)), "Βιβλίο F-gas", msg); });
}
document.addEventListener("click", function(e){ if(e.target.closest("#fgpdf")) fgPdf(); });

// ===================== 6. Όλες οι συντηρήσεις στο ημερολόγιο (.ics) =====================
function mtIcsAll(){
  var U = mtUnits(); if(!U.length) return;
  var p = function(n){ return ("0"+n).slice(-2); }, dt = function(d){ return d.getFullYear()+p(d.getMonth()+1)+p(d.getDate()); };
  var esI = function(s){ return String(s||"").replace(/[\\;,]/g, function(c){ return "\\"+c; }).replace(/\n/g,"\\n"); };
  var L = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//CheckAir//Maint//EL","CALSCALE:GREGORIAN"], now = new Date(), st = now.getUTCFullYear()+p(now.getUTCMonth()+1)+p(now.getUTCDate())+"T"+p(now.getUTCHours())+p(now.getUTCMinutes())+"00Z";
  U.forEach(function(u, i){ var d = new Date(Math.max(u.next, Date.now())), d2 = new Date(d.getTime()+864e5), x = u.h;
    L.push("BEGIN:VEVENT","UID:checkair-mt-"+i+"-"+String(u.k).replace(/[^A-Za-z0-9]/g,"")+"@checkair","DTSTAMP:"+st,"DTSTART;VALUE=DATE:"+dt(d),"DTEND;VALUE=DATE:"+dt(d2),
      "SUMMARY:"+esI("Συντήρηση: "+(x.cust||"πελάτης")), "DESCRIPTION:"+esI([[x.brand,x.model].filter(Boolean).join(" "), x.tel?"Τηλ. "+x.tel:"", "Κάθε "+u.m+" μήνες"].filter(Boolean).join("\n")),
      "RRULE:FREQ=MONTHLY;INTERVAL="+u.m,"BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:"+esI("Συντήρηση "+(x.cust||"")),"TRIGGER:-P7D","END:VALARM","END:VEVENT"); });
  L.push("END:VCALENDAR");
  var blob = new Blob([L.join("\r\n")], {type:"text/calendar"}), fn = "syntiriseis-checkair.ics";
  try{ var file = new File([blob], fn, {type:"text/calendar"}); if(navigator.canShare && navigator.canShare({files:[file]})){ navigator.share({files:[file], title:"Συντηρήσεις"}).catch(function(){}); return; } }catch(x){}
  var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = fn; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
document.addEventListener("click", function(e){ if(e.target.closest("#mtics")) mtIcsAll(); });

// ===================== 4. Κωδικός από φωτογραφία της οθόνης (7-segment, μέσα στο κινητό) =====================
var SEG7 = {"1111110":"0","0110000":"1","1101101":"2","1111001":"3","0110011":"4","1011011":"5","1011111":"6","1110000":"7","1111111":"8","1111011":"9","1110111":"A","0011111":"B","1001110":"C","0001101":"C","0111101":"D","1001111":"E","1000111":"F","0110111":"H","0010111":"H","0001110":"L","0010101":"N","0011101":"O","1100111":"P","0000101":"R","0001111":"T","0111110":"U","0011100":"U","0111000":"J","0111011":"Y","0000001":"-","1110110":"N","1011110":"G"};
function segRead(img, box){
  // box: [x0,y0,x1,y1] σε συντεταγμένες εικόνας · επιστρέφει {txt, alts, conf}
  var W = Math.max(8, Math.round(box[2]-box[0])), H = Math.max(8, Math.round(box[3]-box[1])), sc = Math.min(1, 360/W, 160/H);
  var w = Math.max(8, Math.round(W*sc)), h = Math.max(8, Math.round(H*sc)), c = document.createElement("canvas"); c.width = w; c.height = h;
  var x = c.getContext("2d"); x.drawImage(img, box[0], box[1], W, H, 0, 0, w, h);
  var d = x.getImageData(0,0,w,h).data, Y = new Float32Array(w*h), hist = new Array(256).fill(0);
  for(var i=0;i<w*h;i++){ var r = d[i*4], g = d[i*4+1], b = d[i*4+2], mx = Math.max(r,g,b), mn = Math.min(r,g,b); var v = Math.round(0.6*mx + 0.4*(0.299*r+0.587*g+0.114*b)); Y[i] = v; hist[v]++; }
  // Otsu
  var tot = w*h, sum = 0; for(i=0;i<256;i++) sum += i*hist[i]; var sB = 0, wB = 0, best = 0, th = 128;
  for(i=0;i<256;i++){ wB += hist[i]; if(!wB) continue; var wF = tot - wB; if(!wF) break; sB += i*hist[i]; var mB = sB/wB, mF = (sum-sB)/wF, bt = wB*wF*(mB-mF)*(mB-mF); if(bt>best){ best = bt; th = i; } }
  var on = new Uint8Array(w*h), nOn = 0; for(i=0;i<w*h;i++){ on[i] = Y[i] > th ? 1 : 0; nOn += on[i]; }
  if(nOn > tot*0.5){ for(i=0;i<w*h;i++) on[i] = 1-on[i]; }      // LCD: σκούρα ψηφία σε ανοιχτό φόντο
  var tries = [0,0.1,0.18,0.26,-0.1], res = null;
  tries.forEach(function(sh){ var r = segDecode(on, w, h, sh); if(r && (!res || r.score > res.score)) res = r; });
  return res;
}
function segDecode(on, w, h, sh){
  // ξεπλάγιασμα: x' = x + sh*(y - h/2)
  var cols = new Array(w).fill(0), rowsAll = new Array(h).fill(0), P = function(xx, yy){ var xs = Math.round(xx - sh*(yy - h/2)); return (xs>=0 && xs<w && yy>=0 && yy<h) ? on[yy*w+xs] : 0; };
  for(var y=0;y<h;y++) for(var x=0;x<w;x++) if(P(x,y)){ cols[x]++; rowsAll[y]++; }
  var y0 = 0, y1 = h-1, rmax = Math.max.apply(0, rowsAll); while(y0<h && rowsAll[y0] < rmax*0.08) y0++; while(y1>0 && rowsAll[y1] < rmax*0.08) y1--;
  var DH = y1 - y0 + 1; if(DH < 8) return null;
  var chars = [], inC = false, cs = 0, minc = Math.max(1, DH*0.02);
  for(x=0;x<=w;x++){ var v = x<w ? cols[x] : 0; if(v > minc && !inC){ inC = true; cs = x; } else if(v <= minc && inC){ inC = false; chars.push([cs, x-1]); } }
  // ενώνει πολύ κοντινά κομμάτια (κενό < 6% ύψους)
  var mg = []; chars.forEach(function(ch){ var L = mg[mg.length-1]; if(L && ch[0]-L[1] < DH*0.06) L[1] = ch[1]; else mg.push(ch.slice()); }); chars = mg;
  var out = "", score = 0, n = 0;
  chars.forEach(function(ch){
    var cw = ch[1]-ch[0]+1, ys = h, ye = 0; for(var yy=0;yy<h;yy++) for(var xx=ch[0];xx<=ch[1];xx++) if(P(xx,yy)){ if(yy<ys) ys = yy; if(yy>ye) ye = yy; }
    var chh = ye-ys+1; if(chh < DH*0.55) { if(chh < DH*0.35 && cw < DH*0.35) return; }   // τελεία
    if(cw < chh*0.28){ out += "1"; score += 1; n++; return; }
    var Z = function(u0,u1,v0,v1){ var a = 0, t = 0; for(var yy=Math.round(ys+v0*chh); yy<=Math.round(ys+v1*chh); yy++) for(var xx=Math.round(ch[0]+u0*cw); xx<=Math.round(ch[0]+u1*cw); xx++){ t++; a += P(xx,yy); } return t ? a/t : 0; };
    var z = [Z(.3,.7,0,.14), Z(.78,1,.16,.42), Z(.78,1,.58,.84), Z(.3,.7,.86,1), Z(0,.22,.58,.84), Z(0,.22,.16,.42), Z(.3,.7,.43,.57)];
    var bits = z.map(function(q){ return q > 0.33 ? "1" : "0"; }).join(""), chr = SEG7[bits];
    if(chr){ out += chr; score += 1; } else { out += "?"; score -= 1; }
    score += z.reduce(function(a,q){ return a + Math.abs(q-0.33); }, 0)/14; n++;
  });
  if(!n) return null;
  return {txt: out, score: score/Math.max(1,n) + (out.indexOf("?")<0 ? 1 : 0)};
}
function segUi(file){
  var ov = document.getElementById("segov"); if(!ov){ ov = document.createElement("div"); ov.id = "segov"; ov.className = "segov"; document.body.appendChild(ov); }
  var url = URL.createObjectURL(file), img = new Image();
  img.onload = function(){
    ov.innerHTML = '<div class="segbox"><div class="schead"><b>📷 Κωδικός από την οθόνη</b><button class="mini" id="segclose">✕</button></div>'+
      '<div class="small">Σύρε το δάχτυλο γύρω από τα <b>ψηφία</b> της οθόνης (μόνο ο κωδικός).</div><div class="segwrap"><canvas id="segcv"></canvas><div id="segrect"></div></div><div id="segres" class="small">👆 Σύρε γύρω από τα ψηφία.</div>'+
      '<div class="scbtns"><button class="mini" id="segok" disabled>✔ Ψάξε τον κωδικό</button><button class="mini" id="segtes">🔤 Διάβασέ το αλλιώς</button></div></div>';
    ov.style.display = "flex";
    var cv = document.getElementById("segcv"), mw = Math.min(window.innerWidth-40, 520), k = Math.min(1, mw/img.width, (window.innerHeight*0.5)/img.height);
    cv.width = Math.round(img.width*k); cv.height = Math.round(img.height*k); cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
    var rect = document.getElementById("segrect"), st = null, box = null, res = null;
    var pos = function(ev){ var r = cv.getBoundingClientRect(), t = ev.touches ? ev.touches[0] : ev; return [Math.max(0,Math.min(cv.width, t.clientX - r.left)), Math.max(0,Math.min(cv.height, t.clientY - r.top))]; };
    var draw = function(a, b){ var x0 = Math.min(a[0],b[0]), y0 = Math.min(a[1],b[1]); rect.style.cssText = "display:block;left:"+x0+"px;top:"+y0+"px;width:"+Math.abs(a[0]-b[0])+"px;height:"+Math.abs(a[1]-b[1])+"px"; return [x0/k, y0/k, Math.max(a[0],b[0])/k, Math.max(a[1],b[1])/k]; };
    var run = function(){ if(!box || box[2]-box[0] < 10 || box[3]-box[1] < 8) return; res = segRead(img, box); var o = document.getElementById("segres"), okb = document.getElementById("segok");
      if(res && res.txt && res.txt.indexOf("?")<0){ o.innerHTML = 'Διάβασα: <b style="font-size:22px">'+esc(res.txt)+'</b> – σωστό;'; okb.disabled = false; okb.setAttribute("data-v", res.txt); }
      else { o.innerHTML = res && res.txt ? 'Δεν είμαι σίγουρος (<b>'+esc(res.txt)+'</b>). Ξανασύρε πιο σφιχτά γύρω από τα ψηφία ή πάτα «Διάβασέ το αλλιώς».' : 'Δεν βρήκα ψηφία. Ξανασύρε γύρω από τον κωδικό.'; okb.disabled = !(res && res.txt); if(res) okb.setAttribute("data-v", res.txt.replace(/\?/g,"")); } };
    var dn = function(ev){ ev.preventDefault(); st = pos(ev); }, mv = function(ev){ if(!st) return; ev.preventDefault(); box = draw(st, pos(ev)); }, up = function(){ if(st){ st = null; run(); } };
    cv.addEventListener("mousedown", dn); cv.addEventListener("mousemove", mv); window.addEventListener("mouseup", up);
    cv.addEventListener("touchstart", dn, {passive:false}); cv.addEventListener("touchmove", mv, {passive:false}); cv.addEventListener("touchend", up);
    // αρχικό κουτί: κέντρο της φωτογραφίας
    ov._img = img; ov._box = function(){ return box || [0,0,img.width,img.height]; };
  };
  img.src = url;
}
document.addEventListener("click", function(e){
  var b = e.target.closest("#qcam,#segclose,#segok,#segtes"); if(!b) return;
  var ov = document.getElementById("segov");
  if(b.id==="qcam"){ var f = document.getElementById("qcamf"); if(f){ f.value = ""; f.click(); } return; }
  if(b.id==="segclose"){ ov.style.display = "none"; return; }
  if(b.id==="segok"){ var v = b.getAttribute("data-v")||""; ov.style.display = "none"; var q = document.getElementById("q"); if(q && v){ q.value = v; q.dispatchEvent(new Event("input", {bubbles:true})); q.focus(); } return; }
  if(b.id==="segtes"){ var o = document.getElementById("segres"); o.textContent = "Διαβάζω με OCR…";
    var bx = ov._box(), im = ov._img, c = document.createElement("canvas"), W = bx[2]-bx[0], H = bx[3]-bx[1], s = Math.max(1, 120/H); c.width = W*s; c.height = H*s; c.getContext("2d").drawImage(im, bx[0], bx[1], W, H, 0, 0, c.width, c.height);
    ocrLoad().then(function(){ return Tesseract.recognize(c, "eng", ocrOpt({})); }).then(function(r){ var t = String(r && r.data && r.data.text || "").toUpperCase().replace(/[^A-Z0-9\-]/g,"").slice(0,6);
      var okb = document.getElementById("segok"); if(t){ o.innerHTML = 'OCR: <b style="font-size:22px">'+esc(t)+'</b> – σωστό;'; okb.disabled = false; okb.setAttribute("data-v", t); } else o.textContent = "Δεν το διάβασα. Γράψ' τον με το χέρι."; })
      .catch(function(){ o.textContent = "Το OCR δεν φόρτωσε (θέλει σύνδεση την πρώτη φορά). Γράψ' τον με το χέρι."; });
  }
});
document.addEventListener("change", function(e){ if(e.target.id==="qcamf" && e.target.files && e.target.files[0]) segUi(e.target.files[0]); });
window.segDebug = {read: segRead};
