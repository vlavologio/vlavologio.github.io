// ===================== «Δες σχετικό βίντεο»: κινούμενα βίντεο χωρίς λόγια για κάθε εργαλείο/εξάρτημα =====================
// Κάθε σκηνή είναι ένα SVG· τα στοιχεία με data-s="N" εμφανίζονται στο βήμα N (και κρύβονται στο data-h),
// με data-dx/data-dy έρχονται από εκεί (κίνηση). Χωρίς ήχο· κάτω από την εικόνα γράφει τι κάνεις σε κάθε βήμα.
var VS = (function(){
  // βοηθητικά σχέδια
  function lcd(x, y, w, t, s, h){ return '<g data-s="'+s+'"'+(h?' data-h="'+h+'"':'')+'><rect x="'+x+'" y="'+y+'" width="'+w+'" height="26" rx="4" class="v-lcd"/><text x="'+(x+w/2)+'" y="'+(y+18)+'" text-anchor="middle" class="v-lcdt">'+t+'</text></g>'; }
  function meter(x, y, s){ return '<g data-s="'+s+'" data-dy="40"><rect x="'+x+'" y="'+y+'" width="96" height="66" rx="10" class="v-mb"/><rect x="'+(x+10)+'" y="'+(y+8)+'" width="76" height="26" rx="4" class="v-lcd"/><circle cx="'+(x+32)+'" cy="'+(y+50)+'" r="7" class="v-knob"/><circle cx="'+(x+66)+'" cy="'+(y+50)+'" r="4" class="v-jack"/></g>'; }
  function mtxt(x, y, t, s, h){ return '<text data-s="'+s+'"'+(h?' data-h="'+h+'"':'')+' x="'+(x+48)+'" y="'+(y+27)+'" text-anchor="middle" class="v-lcdt">'+t+'</text>'; }
  function probe(d, red, s, h){ return '<path data-s="'+s+'"'+(h?' data-h="'+h+'"':'')+' class="v-probe '+(red?'v-red':'v-blk')+'" d="'+d+'"/>'; }
  function ok(x, y, s){ return '<g data-s="'+s+'" class="v-pop"><circle cx="'+x+'" cy="'+y+'" r="15" class="v-okc"/><path d="M'+(x-7)+' '+y+' l5 5 9-10" class="v-okp"/></g>'; }
  function bad(x, y, s, h){ return '<g data-s="'+s+'"'+(h?' data-h="'+h+'"':'')+' class="v-pop"><circle cx="'+x+'" cy="'+y+'" r="15" class="v-badc"/><path d="M'+(x-6)+' '+(y-6)+' l12 12 M'+(x+6)+' '+(y-6)+' l-12 12" class="v-okp"/></g>'; }
  function noPower(x, y, s, h){ return '<g data-s="'+s+'"'+(h?' data-h="'+h+'"':'')+' class="v-pop"><circle cx="'+x+'" cy="'+y+'" r="17" class="v-np"/><path d="M'+(x+3)+' '+(y-11)+' l-8 12 h7 l-3 10 9-13 h-7z" class="v-bolt"/><path d="M'+(x-12)+' '+(y+12)+' L'+(x+12)+' '+(y-12)+'" class="v-npx"/></g>'; }
  function num(x, y, t, s, cls, h){ return '<text data-s="'+s+'"'+(h?' data-h="'+h+'"':'')+' x="'+x+'" y="'+y+'" class="v-num '+(cls||'')+'">'+t+'</text>'; }
  function svg(inner, label){ return '<svg viewBox="0 0 340 200" class="vsvg" role="img" aria-label="'+label+'">'+inner+'</svg>'; }
  var pipeH = function(x1, y, x2, thin){ return '<path d="M'+x1+' '+y+' H'+x2+'" class="'+(thin?'v-liq':'v-gas')+'"/>'; };

  return {
    comp: { label:"Έλεγχος συμπιεστή", steps:7, svg: svg(
      '<rect x="40" y="40" width="110" height="140" rx="40" class="v-comp"/><rect x="60" y="20" width="70" height="40" rx="8" class="v-term"/>'+
      '<circle cx="78" cy="40" r="6" class="v-pin"/><circle cx="95" cy="32" r="6" class="v-pin"/><circle cx="112" cy="40" r="6" class="v-pin"/>'+
      noPower(300, 30, 1)+ meter(220, 120, 2)+
      probe("M240 120 C200 90 120 70 78 46", true, 2, 4)+probe("M300 120 C260 80 130 60 95 38", false, 2, 3)+mtxt(220, 120, "1.2Ω", 2, 3)+
      probe("M300 120 C260 90 150 70 112 46", false, 3, 4)+mtxt(220, 120, "1.2Ω", 3, 4)+
      probe("M240 120 C200 120 160 140 150 140", true, 4, 6)+probe("M300 120 C270 100 140 70 112 46", false, 4, 6)+mtxt(220, 120, "OL", 4, 6)+
      ok(170, 100, 6)+ok(300, 80, 7)) },
    cap: { label:"Πυκνωτής", steps:6, svg: svg(
      '<rect x="40" y="50" width="80" height="120" rx="12" class="v-cap"/><ellipse cx="80" cy="50" rx="40" ry="12" class="v-capt"/>'+
      '<rect x="60" y="28" width="12" height="16" class="v-pin2"/><rect x="88" y="28" width="12" height="16" class="v-pin2"/>'+
      noPower(300, 30, 1)+
      '<g data-s="2" data-h="4" data-dx="60"><path d="M66 22 L94 22" class="v-screw"/><rect x="94" y="14" width="60" height="16" rx="6" class="v-handle"/></g>'+
      '<g data-s="3" data-h="4" class="v-pop"><path d="M74 14 l6 -8 4 8 6 -8" class="v-spark"/></g>'+
      num(134, 116, "0V", 3, "", 4)+
      meter(220, 120, 4)+probe("M240 120 C180 60 90 20 66 26", true, 4)+probe("M300 120 C230 60 120 20 94 26", false, 4)+
      mtxt(220, 120, "2.48µF", 5)+'<g data-s="5"><rect x="150" y="70" width="58" height="22" rx="4" class="v-label"/><text x="179" y="85" text-anchor="middle" class="v-small">2.5µF</text></g>'+ok(300, 80, 6)) },
    fan: { label:"Ανεμιστήρας", steps:6, svg: svg(
      '<circle cx="90" cy="100" r="62" class="v-fanring"/><g class="v-fanb" data-spin="3">'+[0,120,240].map(function(a){ return '<path d="M90 100 C80 60 120 46 126 64 C128 80 106 94 90 100Z" transform="rotate('+a+' 90 100)" class="v-blade"/>'; }).join("")+'</g><circle cx="90" cy="100" r="9" class="v-hub"/>'+
      noPower(300, 30, 1)+
      '<g data-s="2" data-h="4"><path d="M150 40 A70 70 0 0 1 160 120" class="v-arr2"/><path d="M152 112 l8 10 6 -12" class="v-arr2"/></g>'+ok(170, 60, 3)+
      '<rect x="168" y="150" width="34" height="22" rx="4" class="v-plug"/><path d="M152 100 C160 130 160 150 168 160" class="v-wire"/>'+
      meter(230, 120, 4)+probe("M250 120 C230 120 210 150 202 156", true, 4)+probe("M310 120 C290 140 220 170 202 166", false, 4)+mtxt(230, 120, "180Ω", 5)+ok(300, 80, 6)) },
    ipm: { label:"Μονάδα ισχύος IPM", steps:7, svg: svg(
      '<rect x="40" y="60" width="150" height="80" rx="6" class="v-ipm"/>'+['P','U','V','W','N'].map(function(t,i){ return '<rect x="'+(52+i*28)+'" y="140" width="10" height="34" class="v-pin2"/><text x="'+(57+i*28)+'" y="190" text-anchor="middle" class="v-small">'+t+'</text>'; }).join("")+
      noPower(300, 30, 1)+'<g data-s="2"><text x="60" y="108" class="v-diode">⊳|</text></g>'+meter(220, 110, 2)+
      probe("M240 110 C200 160 100 180 85 172", true, 3, 5)+probe("M300 110 C250 170 70 190 57 172", false, 3, 5)+mtxt(220, 110, "0.45", 3, 4)+
      probe("M240 110 C200 160 80 190 57 172", true, 4, 5)+probe("M300 110 C260 170 110 180 85 172", false, 4, 5)+mtxt(220, 110, "OL", 4, 5)+
      probe("M240 110 C210 160 170 180 169 172", true, 5, 7)+probe("M300 110 C270 160 100 180 85 172", false, 5, 7)+mtxt(220, 110, "0.45", 5, 7)+
      ok(300, 80, 7)) },
    eev: { label:"Εκτονωτική βαλβίδα", steps:6, svg: svg(
      '<rect x="40" y="40" width="80" height="70" rx="10" class="v-coil"/><rect x="70" y="110" width="20" height="30" class="v-cu"/>'+pipeH(20, 150, 160, true)+
      '<rect x="150" y="56" width="30" height="40" rx="4" class="v-plug"/><path d="M120 66 H150 M120 76 H150 M120 86 H150" class="v-wire"/>'+
      noPower(300, 30, 1)+meter(220, 110, 2)+
      [["M240 110 C210 80 190 64 180 62","M300 110 C260 90 200 78 180 74","46Ω",2,3],["M240 110 C210 80 190 64 180 62","M300 110 C260 96 200 86 180 82","46Ω",3,4],["M240 110 C210 80 190 64 180 62","M300 110 C260 100 200 94 180 90","46Ω",4,5]].map(function(p){ return probe(p[0], true, p[3], p[4])+probe(p[1], false, p[3], p[4])+mtxt(220, 110, p[2], p[3], p[4]); }).join("")+
      '<g data-s="5" class="v-pulse"><path d="M28 60 a10 10 0 0 0 0 20 M18 54 a18 18 0 0 0 0 32" class="v-wave"/></g>'+ok(300, 80, 6)) },
    fourway: { label:"Τετράοδη βαλβίδα", steps:6, svg: svg(
      '<rect x="60" y="80" width="130" height="40" rx="18" class="v-cu"/>'+['M80 80 V40','M125 80 V40','M170 80 V40','M125 120 V170'].map(function(d){ return '<path d="'+d+'" class="v-gas"/>'; }).join("")+
      '<rect x="190" y="84" width="40" height="32" rx="4" class="v-coil"/>'+
      meter(240, 130, 1)+probe("M260 130 C240 110 232 106 230 100", true, 1, 3)+probe("M320 130 C300 120 240 112 230 110", false, 1, 3)+mtxt(240, 130, "1.4kΩ", 2, 3)+
      '<g data-s="3"><circle cx="300" cy="40" r="16" class="v-heat"/><path d="M300 28 v24 M288 40 h24" class="v-sun"/></g>'+mtxt(240, 130, "230V~", 4)+
      '<g data-s="5"><path d="M80 34 l-6 8 h12z" class="v-hotarr"/><path d="M170 34 l-6 -8 h12z" class="v-coldarr"/></g>'+ok(130, 190-12, 6)) },
    pswitch: { label:"Πιεσοστάτης", steps:6, svg: svg(
      '<rect x="40" y="50" width="70" height="56" rx="10" class="v-coil"/><rect x="66" y="106" width="18" height="24" class="v-cu"/>'+pipeH(20, 140, 180, false)+
      '<circle cx="260" cy="60" r="34" class="v-gface"/><path class="v-needle" data-rot="1" d="M260 60 L240 46"/>'+
      noPower(160, 30, 1, 3)+meter(140, 130, 2)+probe("M160 130 C140 110 120 100 110 90", true, 2)+probe("M220 130 C190 110 130 80 110 70", false, 2)+
      mtxt(140, 130, "0.0Ω", 2, 4)+'<g data-s="4"><path d="M260 60 L292 52" class="v-needle2"/></g>'+mtxt(140, 130, "OL", 4)+ok(300, 150, 5)+'<g data-s="6"><circle cx="75" cy="44" r="8" class="v-reset"/></g>') },
    sensor: { label:"Αισθητήριο θερμίστορ", steps:6, svg: svg(
      '<rect x="12" y="20" width="110" height="150" rx="8" class="v-pcb"/><rect x="96" y="86" width="20" height="30" rx="3" class="v-sock"/>'+
      '<path d="M118 95 H140 C190 95 200 60 250 60 M118 107 H140 C190 107 205 72 250 72" class="v-wire"/><path d="M236 40 H330" class="v-gas"/><rect x="246" y="52" width="40" height="26" rx="13" class="v-bulb"/>'+
      '<g data-s="2" data-dx="-22"><rect x="118" y="88" width="22" height="26" rx="4" class="v-plugw"/></g><g data-h="2"><rect x="96" y="88" width="22" height="26" rx="4" class="v-plugw"/></g>'+
      noPower(300, 150, 1)+meter(150, 124, 3)+probe("M168 124 C160 108 150 100 140 98", true, 3)+probe("M228 124 C210 112 160 112 140 110", false, 3)+mtxt(150, 124, "10.0kΩ", 4)+
      '<g data-s="5"><rect x="300" y="96" width="10" height="40" rx="5" class="v-thb"/><circle cx="305" cy="140" r="8" class="v-thr"/></g>'+num(288, 172, "25°", 5)+ok(318, 24, 6)) },
    pres: { label:"Υπόψυξη", steps:6, svg: svg(
      '<rect x="10" y="30" width="120" height="120" rx="10" class="v-ou"/><circle cx="58" cy="90" r="34" class="v-fanring"/>'+pipeH(130, 70, 330, false)+pipeH(130, 120, 330, true)+
      '<rect x="134" y="62" width="14" height="16" rx="2" class="v-valve"/><rect x="134" y="112" width="14" height="16" rx="2" class="v-valve"/>'+
      '<g data-s="1" data-dy="-30"><path d="M141 112 V96 C141 90 150 86 160 80" class="v-hose"/><circle cx="172" cy="54" r="22" class="v-gface"/><path d="M172 54 L186 44" class="v-needle"/></g>'+num(200, 50, "40°", 2, "v-hot")+
      '<g data-s="3"><rect x="196" y="110" width="58" height="20" rx="4" class="v-ins"/></g><g data-s="3" data-dy="-40"><rect x="214" y="108" width="20" height="24" rx="5" class="v-cl"/><path d="M224 132 V156" class="v-clw"/></g>'+lcd(200, 156, 48, "35°", 4)+
      '<g data-s="5"><rect x="262" y="146" width="72" height="36" rx="8" class="v-resb"/><text x="298" y="169" text-anchor="middle" class="v-rest">Δ 5 K</text></g>'+ok(318, 24, 6)) },
    charge: { label:"Επιπλέον φρέον", steps:6, svg: svg(
      '<rect x="40" y="150" width="110" height="20" rx="4" class="v-scale"/><rect x="66" y="60" width="58" height="90" rx="14" class="v-cyl"/><rect x="86" y="44" width="18" height="18" rx="3" class="v-valve"/>'+
      lcd(60, 174, 70, "10.00kg", 1, 4)+
      '<g data-s="2" data-dx="40"><path d="M95 44 C95 10 230 10 250 60" class="v-hose"/></g><rect x="230" y="60" width="90" height="80" rx="8" class="v-ou"/><rect x="244" y="54" width="14" height="14" class="v-valve"/>'+
      '<g data-s="3" class="v-pulse"><path d="M150 26 h20 M180 26 h20" class="v-flow"/></g>'+lcd(60, 174, 70, "9.35kg", 4)+
      '<g data-s="5"><rect x="170" y="150" width="96" height="34" rx="8" class="v-resb"/><text x="218" y="172" text-anchor="middle" class="v-rest">+0.65 kg</text></g>'+ok(318, 24, 6)) },
    pt: { label:"Πίνακας πίεσης–θερμοκρασίας", steps:5, svg: svg(
      '<circle cx="70" cy="80" r="44" class="v-gface"/><path data-s="1" class="v-needle" d="M70 80 L96 58"/>'+num(40, 150, "7.1 bar", 2)+
      '<rect x="160" y="30" width="160" height="140" rx="6" class="v-chart"/><path d="M175 160 C220 150 270 110 310 40" class="v-curve"/>'+
      '<g data-s="3"><path d="M175 120 H237" class="v-dash"/><circle cx="237" cy="120" r="5" class="v-dot"/></g><g data-s="4"><path d="M237 120 V160" class="v-dash"/></g>'+num(222, 190, "0°", 4, "v-cold")+ok(318, 18, 5)) },
    fgas: { label:"Έλεγχος διαρροής", steps:6, svg: svg(
      pipeH(20, 110, 140, false)+'<rect x="140" y="92" width="36" height="36" rx="4" class="v-nut"/>'+pipeH(176, 110, 320, false)+
      '<g data-s="1" data-dx="60" data-dy="-40"><rect x="220" y="30" width="34" height="56" rx="8" class="v-spray"/><rect x="226" y="18" width="22" height="14" rx="3" class="v-spray2"/></g>'+
      '<g data-s="2" data-h="4" class="v-bub">'+[[150,84,6],[166,78,8],[158,70,5],[174,88,5]].map(function(b){ return '<circle cx="'+b[0]+'" cy="'+b[1]+'" r="'+b[2]+'" class="v-bubble"/>'; }).join("")+'</g>'+bad(300, 30, 2, 4)+
      '<g data-s="3" data-h="5"><path d="M130 150 C150 170 180 170 196 150" class="v-arr2"/><path d="M190 146 l8 4 -2 8" class="v-arr2"/></g>'+ok(300, 30, 5)) },
    air: { label:"Αέρας: ΔT", steps:6, svg: svg(
      '<rect x="40" y="40" width="260" height="70" rx="20" class="v-idu"/><path d="M60 110 H280" class="v-louv"/>'+
      '<g data-s="1"><path d="M90 20 v18 M170 20 v18 M250 20 v18" class="v-airin"/></g>'+lcd(140, 4, 60, "26°", 2)+
      '<g data-s="3"><path d="M90 120 v30 M170 120 v34 M250 120 v30" class="v-airout"/></g>'+lcd(140, 160, 60, "12°", 4)+
      '<g data-s="5"><rect x="230" y="150" width="96" height="36" rx="8" class="v-resb"/><text x="278" y="173" text-anchor="middle" class="v-rest">Δ 14 K</text></g>'+ok(318, 24, 6)) },
    duct: { label:"Κανάλια και στόμια", steps:5, svg: svg(
      '<rect x="20" y="60" width="200" height="50" rx="4" class="v-duct"/><rect x="220" y="50" width="100" height="70" rx="4" class="v-grill"/>'+[0,1,2,3,4].map(function(i){ return '<path d="M228 '+(60+i*12)+' H312" class="v-slat"/>'; }).join("")+
      '<g data-s="1"><path d="M220 140 H320" class="v-tape"/><path d="M220 134 v12 M320 134 v12" class="v-tape"/></g>'+num(250, 160, "60 cm", 1)+
      '<g data-s="2"><path d="M330 50 V120" class="v-tape"/></g>'+num(300, 40, "15", 2)+
      '<g data-s="3" class="v-pulse"><path d="M40 85 h40 M100 85 h40 M160 85 h40" class="v-flow"/></g>'+num(60, 50, "m³/h", 3)+ok(30, 24, 5)) },
    pipe: { label:"Φλάντζα και ροπή", steps:6, svg: svg(
      pipeH(20, 100, 180, true)+'<g data-s="1"><path d="M180 86 v28" class="v-cut"/></g>'+
      '<g data-s="2"><path d="M180 92 l14 -6 v28 l-14 -6z" class="v-flare"/></g>'+
      '<g data-s="3" data-dx="40"><rect x="176" y="80" width="40" height="40" rx="4" class="v-nut"/></g>'+
      '<g data-s="4" data-dx="0" data-dy="-30"><rect x="216" y="92" width="110" height="16" rx="6" class="v-wrench"/></g>'+num(230, 150, "14–17 N·m", 5)+'<text x="40" y="150" class="v-small">1/4"</text>'+ok(318, 24, 6)) },
    inst: { label:"Σωλήνες και καλώδιο", steps:5, svg: svg(
      '<rect x="20" y="40" width="90" height="120" rx="10" class="v-ou"/><rect x="230" y="40" width="100" height="50" rx="16" class="v-idu"/>'+
      '<g data-s="1">'+pipeH(110, 110, 280, false)+'</g>'+num(160, 104, '3/8"', 1)+'<g data-s="2">'+pipeH(110, 130, 280, true)+'</g>'+num(160, 150, '1/4"', 2)+
      '<g data-s="3"><path d="M110 70 C170 70 200 60 230 64" class="v-cable"/></g>'+'<g data-s="4">'+[1,2,3].map(function(n,i){ return '<circle cx="'+(250+i*18)+'" cy="102" r="7" class="v-tb"/><text x="'+(250+i*18)+'" y="106" text-anchor="middle" class="v-small">'+n+'</text>'; }).join("")+'<text x="304" y="106" class="v-small">⏚</text></g>'+ok(318, 24, 5)) },
    louver: { label:"Περσίδα", steps:5, svg: svg(
      '<rect x="40" y="40" width="260" height="70" rx="20" class="v-idu"/><g class="v-louvg" data-swing="2"><path d="M70 112 H270" class="v-louv"/></g>'+
      '<g data-s="1"><rect x="20" y="130" width="30" height="60" rx="8" class="v-rc"/><circle cx="35" cy="150" r="6" class="v-jack"/></g>'+
      '<g data-s="2" class="v-pulse"><path d="M58 150 a10 10 0 0 1 0 -16 M66 154 a18 18 0 0 1 0 -24" class="v-wave"/></g>'+ok(318, 24, 5)) },
    conv: { label:"Μετατροπές", steps:5, svg: svg(
      num(30, 70, "12 000 BTU/h", 1)+'<g data-s="2"><path d="M60 90 V120" class="v-arr2"/><path d="M52 112 l8 10 8 -10" class="v-arr2"/></g>'+num(30, 150, "≈ 3.5 kW", 2, "v-hot")+
      num(200, 70, "10 bar", 3)+'<g data-s="4"><path d="M230 90 V120" class="v-arr2"/><path d="M222 112 l8 10 8 -10" class="v-arr2"/></g>'+num(200, 150, "≈ 145 psi", 4, "v-hot")+ok(318, 24, 5)) }
  };
})();

// Λεζάντα για κάθε βήμα (0 = αρχή … steps = τέλος): τι κάνεις και τι πρέπει να δεις
var VS_CAP = {
  comp:["Συμπιεστής inverter – 3 ακροδέκτες U, V, W","Κλείσε το ρεύμα και περίμενε να αδειάσουν οι πυκνωτές","Πολύμετρο σε Ω: μέτρα U–V → λίγα Ω (εδώ 1.2 Ω)","Μέτρα U–W → ίδια τιμή (μέτρα και V–W)","Ένας ακροδέκτης προς το σώμα (γείωση)","Πρέπει να δείχνει OL = καλή μόνωση","Ίδια τιμή και στα 3 ζεύγη + OL στη γείωση","✔ Ο συμπιεστής είναι ηλεκτρικά εντάξει"],
  cap:["Πυκνωτής με δύο ακροδέκτες","Κλείσε το ρεύμα","Εκφόρτισε: ένωσε τους ακροδέκτες με μονωμένο κατσαβίδι","Σπινθήρας → τώρα έχει 0 V, είναι ασφαλής","Πολύμετρο στη θέση µF στους δύο ακροδέκτες","Σύγκρινε με την ετικέτα: 2.48 έναντι 2.5 µF","✔ Μέσα στην ανοχή της ετικέτας → καλός"],
  fan:["Ανεμιστήρας μονάδας","Κλείσε το ρεύμα","Γύρνα τη φτερωτή με το χέρι","✔ Γυρίζει ελεύθερα, χωρίς να φρενάρει","Βγάλε το φις του μοτέρ – πολύμετρο σε Ω (μόνο μοτέρ AC)","Η περιέλιξη δείχνει τιμή (εδώ 180 Ω) – όχι 0, όχι OL","✔ Η περιέλιξη είναι εντάξει"],
  ipm:["IPM – ακροδέκτες P, U, V, W, N","Κλείσε το ρεύμα, περίμενε να αδειάσουν οι πυκνωτές","Πολύμετρο στη θέση διόδου ⊳|","Κόκκινο στο U, μαύρο στο P → περίπου 0.45","Ανάποδα (κόκκινο P, μαύρο U) → OL","Κόκκινο στο N, μαύρο στο U → περίπου 0.45","Κάνε το ίδιο για V και W","✔ Ίδιες τιμές σε όλες τις φάσεις · 0 ή OL παντού = χαλασμένο"],
  eev:["Εκτονωτική: πηνίο πάνω στη βαλβίδα","Κλείσε το ρεύμα, βγάλε το φις του πηνίου","Πολύμετρο σε Ω: κοινός με 1η φάση → 46 Ω","Κοινός με 2η φάση → ίδια τιμή","Κοινός με 3η φάση → ίδια τιμή (τιμή κατασκευαστή)","Στο άναμμα ακούγεται «τικ-τικ»: η βαλβίδα κινείται","✔ Ίσες τιμές σε όλες τις φάσεις → πηνίο εντάξει"],
  fourway:["Τετράοδη βαλβίδα με το πηνίο της","Χωρίς ρεύμα: πολύμετρο σε Ω στο πηνίο","Το πηνίο δείχνει τιμή (εδώ 1.4 kΩ) – όχι 0, όχι OL","Βάλε τη μονάδα σε θέρμανση","Στο φις του πηνίου πρέπει να έρχεται τάση (εδώ 230 V~)","Η βαλβίδα αλλάζει: ο ζεστός και ο κρύος σωλήνας αλλάζουν θέση","✔ Η τετράοδη δουλεύει"],
  pswitch:["Πιεσοστάτης πάνω στη σωλήνα","Κλείσε το ρεύμα","Πολύμετρο σε Ω στις επαφές του","Κανονική πίεση → 0.0 Ω (επαφή κλειστή)","Πολύ υψηλή πίεση → η επαφή ανοίγει → OL","✔ Ανοίγει και κλείνει σωστά","Αν έχει κουμπί reset, πάτα το όταν πέσει η πίεση"],
  sensor:["Αισθητήριο συνδεδεμένο στην πλακέτα","Κλείσε το ρεύμα","Βγάλε το φις του αισθητηρίου από την πλακέτα","Πολύμετρο σε Ω στους δύο ακροδέκτες του φις","Διάβασε την τιμή: 10.0 kΩ","Μέτρα τη θερμοκρασία στο σημείο: 25 °C","✔ 10 kΩ στους 25 °C = σωστό (για αισθητήριο 10 kΩ)"],
  pres:["Εξωτερική μονάδα σε ψύξη – κάτω ο λεπτός σωλήνας υγρού","Μανόμετρο υψηλής πίεσης στη γραμμή υγρού","Η πίεση δίνει θερμοκρασία συμπύκνωσης: 40 °C","Θερμόμετρο-δαγκάνα πάνω στον λεπτό σωλήνα, με μόνωση από πάνω","Διάβασε τη θερμοκρασία του σωλήνα: 35 °C","Υπόψυξη = 40 − 35 = 5 K","✔ Σύγκρινε με την τιμή του κατασκευαστή"],
  charge:["Φιάλη φρέον πάνω στη ζυγαριά","Ζύγισε πριν: 10.00 kg","Σύνδεσε τον σωλήνα από τη φιάλη στη μονάδα","Άνοιξε τη φιάλη – το φρέον μπαίνει στη μονάδα","Κλείσε όταν φτάσει: 9.35 kg","Μπήκαν 10.00 − 9.35 = 0.65 kg","✔ Όσο γράφει η ετικέτα για τα επιπλέον μέτρα"],
  pt:["Μανόμετρο και καμπύλη πίεσης–θερμοκρασίας","Διάβασε τη βελόνα του μανομέτρου","Πίεση 7.1 bar (R32)","Βρες τα 7.1 bar πάνω στην καμπύλη","Κατέβα κάτω: θερμοκρασία βρασμού 0 °C","✔ Πίεση → θερμοκρασία"],
  fgas:["Σύνδεση σωλήνα με ρακόρ","Ψέκασε αφρό ανίχνευσης στη σύνδεση","Φυσαλίδες = διαρροή ✖","Σφίξε ή ξανακάνε τη φλάντζα","Ψέκασε ξανά – καμία φυσαλίδα","✔ Η σύνδεση είναι στεγανή","Έλεγξε με τον ίδιο τρόπο κάθε σύνδεση"],
  air:["Εσωτερική μονάδα σε ψύξη","Ο αέρας μπαίνει από πάνω (επιστροφή)","Μέτρα τον αέρα επιστροφής: 26 °C","Ο αέρας βγαίνει από κάτω (έξοδος)","Μέτρα τον αέρα εξόδου: 12 °C","ΔT = 26 − 12 = 14 K","✔ Σύγκρινε με τα στοιχεία της μονάδας"],
  duct:["Κανάλι και στόμιο","Μέτρα το πλάτος του στομίου: 60 cm","Μέτρα το ύψος: 15 cm","Ο αέρας περνά από το στόμιο (m³/h)","Βάλε τις διαστάσεις στο εργαλείο","✔ Το εργαλείο δείχνει αν φτάνει ο αέρας"],
  pipe:["Χαλκοσωλήνας 1/4\"","Κόψε ίσια με σωληνοκόφτη","Φλάντζωσε (το ρακόρ μπαίνει πριν τη φλάντζα)","Βίδωσε το ρακόρ στη βάνα","Σφίξε με δυναμόκλειδο","Ροπή για 1/4\": 14–17 N·m","✔ Σωστό σφίξιμο, χωρίς διαρροή"],
  inst:["Εξωτερική (αριστερά) και εσωτερική (δεξιά) μονάδα","Χοντρός σωλήνας αερίου (εδώ 3/8\")","Λεπτός σωλήνας υγρού (εδώ 1/4\")","Καλώδιο διασύνδεσης","Κλέμες 1-2-3 και γείωση: ίδιος αριθμός μέσα κι έξω","✔ Σωστή σύνδεση"],
  louver:["Εσωτερική μονάδα","Πάρε το τηλεχειριστήριο","Πάτα SWING – η περσίδα πρέπει να ανεβοκατεβαίνει","Αν δεν κινείται: έλεγξε το μοτεράκι της περσίδας","…και το φις του στην πλακέτα","✔ Η περσίδα κινείται"],
  conv:["Μετατροπές μονάδων","Ισχύς: 12 000 BTU/h","÷ 3412 → περίπου 3.5 kW","Πίεση: 10 bar","× 14.5 → περίπου 145 psi","✔ Έτοιμο"]
};
function vsButton(id){ return VS[id] ? '<button class="vsbtn" type="button" data-vs="'+id+'"><span class="vsplay">▶</span> Δες σχετικό βίντεο</button>' : ''; }
var VS_T = null;
function vsOpen(id){
  var sc = VS[id]; if(!sc) return;
  var ov = document.getElementById("vsov"); if(!ov){ ov = document.createElement("div"); ov.id = "vsov"; document.body.appendChild(ov); }
  ov.innerHTML = '<div class="vsbox" role="dialog" aria-modal="true" aria-label="'+esc(sc.label)+'"><div class="vshd"><b>'+esc(sc.label)+'</b><button class="mini" id="vsclose" aria-label="Κλείσιμο">✕</button></div><div class="vsstage">'+sc.svg+'</div><div class="vscap"><span id="vsstep"></span><p id="vstxt"></p></div><div class="vsbar"><i id="vsprog"></i></div><div class="vsctl"><button class="mini" id="vsprev" aria-label="Προηγούμενο βήμα">◀</button><button class="mini" id="vspause" aria-label="Παύση">⏸</button><button class="mini" id="vsnext" aria-label="Επόμενο βήμα">▶</button><button class="mini" id="vsre">↻ Από την αρχή</button></div></div>';
  ov.style.display = "flex"; vsPlay(id);
}
var VS_ID = null, VS_K = 0, VS_PAUSE = false, VS_STEP = 3200;
function vsShow(step){
  var sc = VS[VS_ID], st = document.querySelector("#vsov .vsstage svg"); if(!sc || !st) return;
  var n = sc.steps; VS_K = step;
  st.querySelectorAll("[data-s],[data-h]").forEach(function(e){ var s = +(e.getAttribute("data-s")||0), h = +(e.getAttribute("data-h")||1e9), on = step >= s && step < h;
    e.classList.toggle("von", on); e.classList.toggle("voff", !on);
    var dx = +(e.getAttribute("data-dx")||0), dy = +(e.getAttribute("data-dy")||0);
    if(dx || dy) e.style.transform = on ? "translate(0,0)" : "translate("+dx+"px,"+dy+"px)"; });
  st.querySelectorAll("[data-spin]").forEach(function(g){ g.classList.toggle("vspin", step >= +g.getAttribute("data-spin")); });
  st.querySelectorAll("[data-swing]").forEach(function(g){ g.classList.toggle("vswing", step >= +g.getAttribute("data-swing")); });
  var p = document.getElementById("vsprog"); if(p) p.style.width = Math.round(100*step/n)+"%";
  var c = (VS_CAP[VS_ID]||[])[step] || "", tx = document.getElementById("vstxt"), sp = document.getElementById("vsstep");
  if(tx){ tx.textContent = c; tx.classList.remove("vsin"); void tx.offsetWidth; tx.classList.add("vsin"); }
  if(sp) sp.textContent = step===0 ? "Αρχή" : step===n ? "Τέλος" : "Βήμα "+step+" / "+(n-1);
}
function vsTick(){
  clearTimeout(VS_T); if(VS_PAUSE) return; var n = VS[VS_ID].steps;
  if(VS_K < n) VS_T = setTimeout(function(){ vsShow(VS_K+1); vsTick(); }, VS_K===0 ? 2200 : VS_STEP);
  else VS_T = setTimeout(function(){ vsShow(0); vsTick(); }, 3500);
}
function vsSetPause(on){ VS_PAUSE = on; var b = document.getElementById("vspause"); if(b){ b.textContent = on ? "▶︎ Συνέχεια" : "⏸"; b.setAttribute("aria-label", on ? "Συνέχεια" : "Παύση"); } if(on) clearTimeout(VS_T); else vsTick(); }
function vsPlay(id){ if(!VS[id]) return; VS_ID = id; clearTimeout(VS_T); VS_PAUSE = false; vsSetPause(false); vsShow(0); vsTick(); }
document.addEventListener("click", function(e){
  var b = e.target.closest("[data-vs],#vsclose,#vsre,#vspause,#vsprev,#vsnext");
  if(!b){ var ov = document.getElementById("vsov"); if(ov && e.target===ov){ clearTimeout(VS_T); ov.style.display = "none"; } return; }
  if(b.hasAttribute("data-vs")){ vsOpen(b.getAttribute("data-vs")); return; }
  if(b.id==="vsclose"){ clearTimeout(VS_T); document.getElementById("vsov").style.display = "none"; return; }
  if(b.id==="vsre"){ vsPlay(VS_ID); return; }
  if(b.id==="vspause"){ vsSetPause(!VS_PAUSE); return; }
  if(b.id==="vsprev" || b.id==="vsnext"){ var n = VS[VS_ID].steps, k = VS_K + (b.id==="vsnext" ? 1 : -1); if(k < 0) k = 0; if(k > n) k = n; vsShow(k); vsSetPause(true); }
});
document.addEventListener("keydown", function(e){ if(e.key==="Escape"){ var ov = document.getElementById("vsov"); if(ov && ov.style.display==="flex"){ clearTimeout(VS_T); ov.style.display = "none"; } } });
