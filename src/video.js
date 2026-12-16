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


  function pr(x1, y1, x2, y2, red, s, h){ return probe("M"+x1+" "+y1+" C"+x1+" "+(y1-50)+" "+x2+" "+(y2+60)+" "+x2+" "+y2, red, s, h); }
  function L(x1, y1, x2, y2, red, s, h){ return probe("M"+x1+" "+y1+" C"+(x1-50)+" "+(y1+24)+" "+x2+" "+(y2+44)+" "+x2+" "+y2, red, s, h); }
  function tag(x, y, t, s, h, anchor){ return '<text'+(s!=null?' data-s="'+s+'"':'')+(h?' data-h="'+h+'"':'')+' x="'+x+'" y="'+y+'" text-anchor="'+(anchor||"middle")+'" class="v-tag">'+t+'</text>'; }
  function warn(x, y, s, h){ return '<g data-s="'+s+'"'+(h?' data-h="'+h+'"':'')+' class="v-pop"><path d="M'+x+' '+(y-16)+' L'+(x+17)+' '+(y+13)+' H'+(x-17)+'Z" class="v-warn"/><text x="'+x+'" y="'+(y+9)+'" text-anchor="middle" class="v-warnt">!</text></g>'; }
  function onPower(x, y, s, h){ return '<g data-s="'+s+'"'+(h?' data-h="'+h+'"':'')+' class="v-pop"><circle cx="'+x+'" cy="'+y+'" r="17" class="v-onp"/><path d="M'+(x+3)+' '+(y-11)+' l-8 12 h7 l-3 10 9-13 h-7z" class="v-bolt"/></g>'; }
  function fanBlades(cx, cy, sp, sph){ return '<g class="v-fanb" data-spin="'+sp+'"'+(sph?' data-spinh="'+sph+'"':'')+' style="transform-origin:'+cx+'px '+cy+'px">'+[0,120,240].map(function(a){ return '<path d="M'+cx+' '+cy+' C'+(cx-10)+' '+(cy-40)+' '+(cx+30)+' '+(cy-54)+' '+(cx+36)+' '+(cy-36)+' C'+(cx+38)+' '+(cy-20)+' '+(cx+16)+' '+(cy-6)+' '+cx+' '+cy+'Z" transform="rotate('+a+' '+cx+' '+cy+')" class="v-blade"/>'; }).join("")+'</g><circle cx="'+cx+'" cy="'+cy+'" r="8" class="v-hub"/>'; }
  function compBody(lbl, pins){ return '<rect x="40" y="56" width="110" height="134" rx="40" class="v-comp"/><text x="95" y="140" text-anchor="middle" class="v-compl">'+lbl+'</text><rect x="58" y="22" width="74" height="40" rx="8" class="v-term"/>'+
      pins.map(function(p){ return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="6" class="v-pin"/><text x="'+p[0]+'" y="16" text-anchor="middle" class="v-pinl">'+p[2]+'</text>'; }).join(""); }

  return {
    comp: { label:"Συμπιεστής INVERTER", steps:7, svg: svg(
      compBody("INV", [[72,40,"U"],[95,32,"V"],[118,40,"W"]])+
      '<g data-h="2"><path d="M72 34 C90 0 230 0 280 26 M95 26 C110 4 230 8 280 34 M118 34 C140 14 230 16 280 42" class="v-wire"/><rect x="278" y="18" width="54" height="34" rx="5" class="v-pcb"/><text x="305" y="40" text-anchor="middle" class="v-pcbt">IPM</text></g>'+
      noPower(300, 92, 1)+meter(220, 124, 3)+
      pr(240,124, 72,40, true, 3,4)+pr(300,124, 95,32, false, 3,4)+mtxt(220,124,"1.2Ω",3,4)+
      pr(240,124, 95,32, true, 4,5)+pr(300,124, 118,40, false, 4,5)+mtxt(220,124,"1.2Ω",4,5)+
      pr(240,124, 72,40, true, 5,6)+pr(300,124, 118,40, false, 5,6)+mtxt(220,124,"1.2Ω",5,6)+
      probe("M240 124 C210 130 170 160 150 160", true, 6)+pr(300,124, 118,40, false, 6)+mtxt(220,124,"OL",6)+'<circle data-s="6" cx="150" cy="160" r="4" class="v-dot"/>'+ok(300, 80, 7)) },
    comp_oo: { label:"Συμπιεστής ON/OFF", steps:8, svg: svg(
      compBody("ON/OFF", [[95,32,"C"],[72,44,"S"],[118,44,"R"]])+
      '<g data-h="2"><path d="M72 38 C80 10 200 10 232 22 M118 38 C140 18 210 20 248 30" class="v-wire"/><rect x="230" y="10" width="40" height="30" rx="8" class="v-cap"/><text x="250" y="30" text-anchor="middle" class="v-pcbt">µF</text><path d="M95 26 C120 -4 280 0 316 20" class="v-wire"/></g>'+
      noPower(300, 92, 1)+meter(220, 124, 3)+
      pr(240,124, 95,32, true, 3,4)+pr(300,124, 118,44, false, 3,4)+mtxt(220,124,"2.0Ω",3,4)+
      pr(240,124, 95,32, true, 4,5)+pr(300,124, 72,44, false, 4,5)+mtxt(220,124,"4.0Ω",4,5)+
      pr(240,124, 72,44, true, 5,6)+pr(300,124, 118,44, false, 5,6)+mtxt(220,124,"6.0Ω",5,6)+
      probe("M240 124 C210 130 170 160 150 160", true, 6, 7)+pr(300,124, 118,44, false, 6, 7)+mtxt(220,124,"OL",6,7)+'<circle data-s="6" data-h="7" cx="150" cy="160" r="4" class="v-dot"/>'+
      '<g data-s="7" data-h="8"><rect x="168" y="70" width="150" height="34" rx="8" class="v-resb"/><text x="243" y="92" text-anchor="middle" class="v-rest">2 + 4 = 6 ✔</text></g>'+ok(300, 40, 7, 8)+
      '<g data-s="8"><circle cx="190" cy="56" r="16" class="v-heat"/><path d="M190 44 v24 M178 56 h24" class="v-sun"/></g>'+tag(190, 96, "θερμικό", 8)) },
    ipm: { label:"IPM (μόνο σε inverter)", steps:9, svg: svg(
      '<rect x="10" y="10" width="200" height="186" rx="8" class="v-pcb"/><text x="110" y="32" text-anchor="middle" class="v-tagw">πλακέτα εξωτερικής</text>'+
      '<rect x="40" y="46" width="150" height="76" rx="6" class="v-ipm"/><text x="115" y="80" text-anchor="middle" class="v-pcbt">IPM</text>'+
      ['P','U','V','W','N'].map(function(t,i){ return '<rect x="'+(52+i*28)+'" y="122" width="10" height="34" class="v-pin2"/><text x="'+(57+i*28)+'" y="116" text-anchor="middle" class="v-pinl2">'+t+'</text>'; }).join("")+
      '<g data-h="2"><path d="M85 156 C88 192 250 150 288 54 M113 156 C118 186 246 146 300 62 M141 156 C148 180 240 140 312 56" class="v-wire"/></g>'+
      '<g data-s="2"><path d="M288 54 C284 70 276 80 270 92 M300 62 C298 76 296 86 294 98 M312 56 C318 70 322 80 326 92" class="v-wire"/></g>'+
      '<circle cx="300" cy="38" r="22" class="v-comp"/><text x="300" y="44" text-anchor="middle" class="v-pcbt">M</text>'+
      noPower(246, 34, 1, 9)+meter(230, 124, 3)+
      L(230,168, 85,156, true, 4,5)+L(230,180, 57,156, false, 4,5)+mtxt(230,124,"0.45",4,5)+
      L(230,168, 57,156, true, 5,6)+L(230,180, 85,156, false, 5,6)+mtxt(230,124,"OL",5,6)+
      L(230,168, 169,156, true, 6,7)+L(230,180, 85,156, false, 6,7)+mtxt(230,124,"0.45",6,7)+
      L(230,168, 85,156, true, 7,8)+L(230,180, 169,156, false, 7,8)+mtxt(230,124,"OL",7,8)+
      ok(113, 140, 8)+ok(141, 140, 8)+ok(246, 34, 9)) },
    fan: { label:"Μοτέρ ανεμιστήρα AC (on/off)", steps:9, svg: svg(
      '<rect x="14" y="20" width="150" height="170" rx="10" class="v-ou"/><circle cx="89" cy="105" r="62" class="v-fanring"/>'+fanBlades(89,105,2,3)+
      '<g data-s="2" data-h="3"><path d="M30 56 A70 70 0 0 1 120 34" class="v-arr2"/><path d="M112 26 l10 8 -10 8" class="v-arr2"/></g>'+
      '<path d="M140 150 C160 160 170 120 186 92" class="v-wire"/>'+
      '<g data-s="3" data-dx="-26"><rect x="186" y="74" width="54" height="22" rx="4" class="v-plug"/>'+[["C",198],["R",213],["S",228]].map(function(q){ return '<circle cx="'+q[1]+'" cy="85" r="4" class="v-pin"/><text x="'+q[1]+'" y="68" text-anchor="middle" class="v-pinl">'+q[0]+'</text>'; }).join("")+'</g>'+
      '<g data-h="3"><rect x="160" y="74" width="26" height="22" rx="4" class="v-plugw"/></g>'+tag(200, 50, "φις μοτέρ", 3)+
      noPower(300, 30, 1, 8)+meter(230, 126, 4)+
      pr(250,126, 198,85, true, 4,5)+pr(310,126, 213,85, false, 4,5)+mtxt(230,126,"180Ω",4,5)+
      pr(250,126, 198,85, true, 5,6)+pr(310,126, 228,85, false, 5,6)+mtxt(230,126,"250Ω",5,6)+
      pr(250,126, 213,85, true, 6,7)+pr(310,126, 228,85, false, 6,7)+mtxt(230,126,"430Ω",6,7)+
      probe("M250 126 C220 150 180 170 160 172", true, 7, 8)+pr(310,126, 198,85, false, 7, 8)+mtxt(230,126,"OL",7,8)+'<circle data-s="7" data-h="8" cx="160" cy="172" r="4" class="v-dot"/>'+
      '<g data-s="8"><rect x="282" y="14" width="34" height="44" rx="8" class="v-cap"/><text x="299" y="40" text-anchor="middle" class="v-pcbt">µF</text></g>'+ok(300, 80, 9)) },
    fan_dc: { label:"Μοτέρ ανεμιστήρα DC (inverter)", steps:9, svg: svg(
      '<circle cx="70" cy="110" r="60" class="v-fanring"/>'+fanBlades(70,110,5,7)+
      '<path d="M120 140 C150 160 170 120 182 82" class="v-wire"/>'+
      '<rect x="168" y="14" width="168" height="80" rx="8" class="v-pcb"/>'+'<text x="252" y="88" text-anchor="middle" class="v-tagw">πλακέτα</text>'+'<rect x="178" y="54" width="150" height="22" rx="4" class="v-plugw"/>'+
      [["Vdc",192,"#E5372C"],["GND",222,"#222"],["Vcc",252,"#F28C28"],["Vsp",282,"#E8C22E"],["FG",312,"#2C7BE5"]].map(function(q){ return '<circle cx="'+q[1]+'" cy="65" r="5" fill="'+q[2]+'"/><text x="'+q[1]+'" y="48" text-anchor="middle" class="v-pinl2">'+q[0]+'</text>'; }).join("")+
      warn(30, 30, 1)+onPower(70, 30, 1)+meter(222, 128, 2)+
      pr(302,128, 222,65, false, 2)+
      pr(242,128, 192,65, true, 3,4)+mtxt(222,128,"325V",3,4)+
      pr(242,128, 252,65, true, 4,5)+mtxt(222,128,"15.0V",4,5)+
      pr(242,128, 282,65, true, 5,6)+mtxt(222,128,"3.2V",5,6)+
      pr(242,128, 312,65, true, 6,7)+'<g data-s="6" data-h="7" class="v-pulse">'+mtxt(222,128,"5V⎍0V",6,7)+'</g>'+
      bad(70, 110, 7, 8)+bad(160, 54, 8, 9)+ok(150, 182, 9)) },
    cap: { label:"Πυκνωτής", steps:6, svg: svg(
      '<rect x="40" y="50" width="80" height="120" rx="12" class="v-cap"/><ellipse cx="80" cy="50" rx="40" ry="12" class="v-capt"/>'+
      '<rect x="60" y="28" width="12" height="16" class="v-pin2"/><rect x="88" y="28" width="12" height="16" class="v-pin2"/>'+
      noPower(300, 30, 1)+
      '<g data-s="2" data-h="4" data-dx="60"><path d="M66 22 L94 22" class="v-screw"/><rect x="94" y="14" width="60" height="16" rx="6" class="v-handle"/></g>'+
      '<g data-s="3" data-h="4" class="v-pop"><path d="M74 14 l6 -8 4 8 6 -8" class="v-spark"/></g>'+
      num(134, 116, "0V", 3, "", 4)+
      meter(220, 120, 4)+probe("M240 120 C180 60 90 20 66 26", true, 4)+probe("M300 120 C230 60 120 20 94 26", false, 4)+
      mtxt(220, 120, "2.48µF", 5)+'<g data-s="5"><rect x="150" y="70" width="58" height="22" rx="4" class="v-label"/><text x="179" y="85" text-anchor="middle" class="v-small">2.5µF</text></g>'+ok(300, 80, 6)) },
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
      '<g data-s="3"><circle cx="300" cy="40" r="15" class="v-heat"/>'+[0,45,90,135,180,225,270,315].map(function(a){ return '<path d="M300 40 m0 -19 v-7" transform="rotate('+a+' 300 40)" class="v-sun"/>'; }).join("")+'</g>'+mtxt(240, 130, "230V~", 4)+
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
      noPower(300, 150, 1, 5)+meter(150, 124, 3)+probe("M168 124 C160 108 150 100 140 98", true, 3)+probe("M228 124 C210 112 160 112 140 110", false, 3)+mtxt(150, 124, "10.0kΩ", 4)+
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
  comp_oo:["Συμπιεστής ON/OFF (μονοφασικός): ακροδέκτες C (κοινός), S (εκκίνησης), R (λειτουργίας) + πυκνωτής","Κλείσε το ρεύμα","Βγάλε τα καλώδια από τους ακροδέκτες","Πολύμετρο σε Ω: C–R → η μικρότερη τιμή (εδώ 2 Ω)","C–S → μεγαλύτερη (εδώ 4 Ω)","S–R → η μεγαλύτερη, το άθροισμα (εδώ 6 Ω)","Κάθε ακροδέκτης προς το σώμα → πρέπει OL","✔ C–R + C–S = S–R και OL στο σώμα = εντάξει · έλεγξε και τον πυκνωτή","Αν C–R και C–S δείχνουν OL αλλά S–R έχει τιμή: άνοιξε το θερμικό – άφησέ τον να κρυώσει και ξαναμέτρα"],
  fan_dc:["Μοτέρ DC (inverter): 5 καλώδια στο φις της πλακέτας – Vdc, GND, Vcc, Vsp, FG","⚠ Εδώ ΔΕΝ μετράς ωμικά: φις συνδεδεμένο, ρεύμα ανοιχτό – προσοχή, υψηλή τάση","Πολύμετρο σε V DC: μαύρο πάντα στο GND","Κόκκινο στο Vdc → 310–340 V DC (τροφοδοσία μοτέρ)","Κόκκινο στο Vcc → 15 V DC","Βάλε τη μονάδα να δουλέψει: Vsp → 1–5 V DC (εντολή στροφών)","Μονάδα σβηστή με ρεύμα: γύρνα τη φτερωτή με το χέρι – στο FG βγαίνουν παλμοί","Όλες οι τάσεις σωστές αλλά δεν γυρίζει → χαλασμένο μοτέρ","Λείπει Vdc, Vcc ή Vsp → χαλασμένη πλακέτα","✔ Τιμές από Daikin service manual (π.χ. FTXS) – σε άλλη μάρκα δες το δικό της manual"],
  comp:["Συμπιεστής INVERTER: 3 ακροδέκτες U, V, W – τον τροφοδοτεί το IPM της πλακέτας","Κλείσε το ρεύμα και περίμενε να αδειάσουν οι πυκνωτές της πλακέτας","Βγάλε τα 3 καλώδια από τους ακροδέκτες του συμπιεστή","Πολύμετρο σε Ω: U–V → λίγα Ω (εδώ 1.2 Ω)","V–W → ίδια τιμή","U–W → ίδια τιμή","Κάθε ακροδέκτης προς το σώμα (γυμνό σημείο σωλήνα) → πρέπει OL","✔ 3 ίσες τιμές + OL στο σώμα = εντάξει · άνισες, 0 ή τιμή προς το σώμα = χαλασμένος"],
  cap:["Πυκνωτής με δύο ακροδέκτες","Κλείσε το ρεύμα","Εκφόρτισε: ένωσε τους ακροδέκτες με μονωμένο κατσαβίδι","Σπινθήρας → τώρα έχει 0 V, είναι ασφαλής","Πολύμετρο στη θέση µF στους δύο ακροδέκτες","Σύγκρινε με την ετικέτα: 2.48 έναντι 2.5 µF","✔ Μέσα στην ανοχή της ετικέτας → καλός"],
  fan:["Μοτέρ AC (μονάδες ON/OFF): 3 καλώδια C, R, S + πυκνωτής","Κλείσε το ρεύμα","Γύρνα τη φτερωτή με το χέρι – πρέπει να γυρίζει ελεύθερα, χωρίς να κολλάει","Βγάλε το φις του μοτέρ από την πλακέτα","Πολύμετρο σε Ω: C–R → τιμή (εδώ 180 Ω)","C–S → τιμή (εδώ 250 Ω)","R–S → περίπου το άθροισμα (εδώ 430 Ω)","Κάθε καλώδιο προς το σώμα του μοτέρ → πρέπει OL","Έλεγξε και τον πυκνωτή του μοτέρ (βίντεο «Πυκνωτής»)","✔ Λογικές τιμές + OL = μοτέρ εντάξει · 0 ή OL στο τύλιγμα = αλλαγή μοτέρ · οι τιμές είναι παράδειγμα"],
  ipm:["IPM: υπάρχει ΜΟΝΟ σε inverter μονάδες – οδηγεί τον συμπιεστή inverter (στις ON/OFF δεν υπάρχει)","Κλείσε το ρεύμα και περίμενε να αδειάσουν οι πυκνωτές (μέτρα: 0 V DC)","Βγάλε τα 3 καλώδια του συμπιεστή (U, V, W) από την πλακέτα","Πολύμετρο στη θέση διόδου ⊳|","Κόκκινο στο U, μαύρο στο P → περίπου 0.4–0.5","Ανάποδα: κόκκινο στο P, μαύρο στο U → OL","Κόκκινο στο N, μαύρο στο U → περίπου 0.4–0.5","Ανάποδα: κόκκινο στο U, μαύρο στο N → OL","Κάνε τις ίδιες 4 μετρήσεις στο V και στο W","✔ Ίδιες τιμές σε U, V, W = εντάξει · 0 ή OL και προς τις δύο μεριές = χαλασμένο IPM (αλλαγή πλακέτας)"],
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
var VS_MULTI = { pipe:[], inst:[["inst","Σύνδεση μονάδων"],["pipe","Φλάντζα & ροπή"]], comp:[["comp","Συμπιεστής inverter"],["comp_oo","Συμπιεστής on/off"]], fan:[["fan_dc","Μοτέρ DC (inverter)"],["fan","Μοτέρ AC (on/off)"]] };
function vsButton(id){
  if(VS_MULTI[id] && !VS_MULTI[id].length) return '';
  if(VS_MULTI[id]) return '<div class="vsbtns">'+VS_MULTI[id].map(function(q){ return '<button class="vsbtn" type="button" data-vs="'+q[0]+'"><span class="vsplay">▶</span> Βίντεο: '+q[1]+'</button>'; }).join("")+'</div>';
  return VS[id] ? '<button class="vsbtn" type="button" data-vs="'+id+'"><span class="vsplay">▶</span> Δες σχετικό βίντεο</button>' : ''; }
var VS_T = null;

// Ετικέτες εξαρτημάτων [x, y, κείμενο, από βήμα, έως βήμα, λευκό] και κόκκινος κύκλος «κοίτα εδώ» ανά βήμα {βήμα:[x,y,r]}
var VS_TAGS = {
  cap:[[80,118,"2.5 µF",0,0,1],[80,190,"πυκνωτής"]],
  eev:[[80,30,"πηνίο"],[165,48,"φις"],[90,182,"σωλήνας / βαλβίδα"]],
  fourway:[[125,190,"από συμπιεστή"],[125,30,"αναρρόφηση"],[210,78,"πηνίο"],[300,72,"θέρμανση",3],[54,56,"ζεστό",5],[200,56,"κρύο",5]],
  pswitch:[[60,170,"πιεσοστάτης"],[260,108,"πίεση"],[75,28,"reset",6]],
  sensor:[[67,40,"πλακέτα",0,0,1],[306,92,"αισθητήριο"],[128,78,"φις",2]],
  pres:[[290,60,"αέριο (χοντρός)"],[300,112,"υγρό (λεπτός)"],[172,22,"R32 · 23.8 bar",2],[96,176,"εξωτερική μονάδα"]],
  charge:[[275,104,"μονάδα"],[95,140,"φιάλη",0,0,1]],
  pt:[[70,22,"μανόμετρο"],[240,22,"καμπύλη R32"]],
  fgas:[[158,146,"ρακόρ"],[237,104,"αφρός",1,2]],
  air:[[170,80,"εσωτερική μονάδα"],[40,32,"μπαίνει",1],[40,144,"βγαίνει",3]],
  duct:[[120,126,"κανάλι"],[250,44,"στόμιο"]],
  pipe:[[196,72,"ρακόρ",3],[270,84,"δυναμόκλειδο",4]],
  inst:[[65,30,"εξωτερική"],[280,32,"εσωτερική"],[180,56,"καλώδιο",3],[276,124,"κλέμες",4]],
  louver:[[170,80,"εσωτερική μονάδα"],[100,186,"τηλεχειριστήριο",1]],
  fan_dc:[[70,186,"μοτέρ DC"]]
};
var VS_FOC = {
  cap:{2:[80,30,24],3:[80,22,24],4:[80,30,28],5:[268,153,46]},
  eev:{1:[165,76,26],2:[180,66,16],3:[180,78,16],4:[180,88,16],5:[34,70,30]},
  fourway:{1:[210,100,28],3:[300,40,24],4:[210,100,28],5:[125,40,58]},
  pswitch:{2:[110,80,26],3:[188,163,46],4:[260,60,42],6:[75,44,16]},
  sensor:{2:[118,100,24],3:[140,104,22],4:[198,157,46],5:[296,120,30]},
  pres:{1:[141,120,18],2:[172,54,30],3:[224,120,26],4:[224,166,26],5:[298,164,42]},
  charge:{1:[95,182,38],2:[250,60,20],3:[175,26,32],4:[95,182,38],5:[218,167,52]},
  pt:{1:[70,80,48],2:[70,145,42],3:[237,120,18],4:[237,180,24]},
  fgas:{1:[158,110,32],2:[162,80,28],3:[162,110,42],4:[160,96,34]},
  air:{2:[170,16,32],4:[170,172,32],5:[278,168,48]},
  duct:{1:[270,140,54],2:[330,85,42],3:[120,85,62]},
  pipe:{1:[180,100,22],2:[188,100,22],3:[196,100,28],4:[270,100,58],5:[270,146,58]},
  inst:{1:[195,110,32],2:[195,130,32],3:[170,66,32],4:[275,102,40]},
  louver:{1:[35,150,28],2:[170,112,70]},
  conv:{2:[70,140,60],4:[240,140,60]},
  comp:{2:[95,36,42],3:[84,36,24],4:[106,36,24],5:[95,40,36],6:[150,160,20]},
  comp_oo:{2:[95,38,42],3:[106,38,26],4:[84,38,26],5:[95,44,36],6:[150,160,20],8:[190,56,26]},
  ipm:{2:[113,166,44],3:[278,157,52],4:[71,150,28],5:[71,150,28],6:[127,150,54],7:[127,150,54],8:[127,140,36]},
  fan:{2:[89,105,66],3:[200,85,32],4:[205,85,18],5:[213,85,22],6:[220,85,18],7:[160,172,20],8:[299,36,28]},
  fan_dc:{1:[50,30,36],2:[222,65,16],3:[192,65,16],4:[252,65,16],5:[282,65,16],6:[312,65,16],7:[70,110,64],8:[252,54,70]}
};
function vsDecor(id){
  var h = (VS_TAGS[id]||[]).map(function(t){ return '<text x="'+t[0]+'" y="'+t[1]+'" text-anchor="middle" class="'+(t[5]?"v-tagw":"v-tag2")+'"'+(t[3]?' data-s="'+t[3]+'"':'')+(t[4]?' data-h="'+t[4]+'"':'')+'>'+esc(t[2])+'</text>'; }).join("");
  return h + '<g id="vsfoc" class="vfoc"><circle r="20" class="v-foc"/></g>';
}
function vsOpen(id){
  var sc = VS[id]; if(!sc) return;
  var ov = document.getElementById("vsov"); if(!ov){ ov = document.createElement("div"); ov.id = "vsov"; document.body.appendChild(ov); }
  ov.innerHTML = '<button id="vsx" type="button" aria-label="Κλείσιμο βίντεο">✕</button><div class="vsbox" role="dialog" aria-modal="true" aria-label="'+esc(sc.label)+'"><div class="vshd"><b>'+esc(sc.label)+'</b><button class="mini" id="vsclose" aria-label="Κλείσιμο">✕</button></div><div class="vsstage">'+sc.svg+'</div><div class="vscap"><span id="vsstep"></span><p id="vstxt"></p></div><p class="vdiscl">⚠ Συμβουλευτικό – όχι οδηγίες εργασίας. Εργάζεσαι με δική σου ευθύνη, μόνο αν είσαι εκπαιδευμένος.</p><div class="vsbar"><i id="vsprog"></i></div><div class="vsctl"><button class="mini" id="vsprev" aria-label="Προηγούμενο βήμα">◀</button><button class="mini" id="vspause" aria-label="Παύση">⏸</button><button class="mini" id="vsnext" aria-label="Επόμενο βήμα">▶</button><button class="mini" id="vsre">↻ Από την αρχή</button></div></div>';
  var svgEl = ov.querySelector(".vsstage svg"); if(svgEl) svgEl.insertAdjacentHTML("beforeend", vsDecor(id));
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
  st.querySelectorAll("[data-spin]").forEach(function(g){ g.classList.toggle("vspin", step >= +g.getAttribute("data-spin") && step < +(g.getAttribute("data-spinh")||1e9)); });
  st.querySelectorAll("[data-swing]").forEach(function(g){ g.classList.toggle("vswing", step >= +g.getAttribute("data-swing")); });
  var p = document.getElementById("vsprog"); if(p) p.style.width = Math.round(100*step/n)+"%";
  var fg = st.querySelector("#vsfoc"), f = (VS_FOC[VS_ID]||{})[step];
  if(fg){ if(f){ fg.style.transform = "translate("+f[0]+"px,"+f[1]+"px)"; fg.firstChild.setAttribute("r", f[2]); fg.classList.add("on"); } else fg.classList.remove("on"); }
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
  if(b.id==="vsclose"){ vsClose(); return; }
  if(b.id==="vsre"){ vsPlay(VS_ID); return; }
  if(b.id==="vspause"){ vsSetPause(!VS_PAUSE); return; }
  if(b.id==="vsprev" || b.id==="vsnext"){ var n = VS[VS_ID].steps, k = VS_K + (b.id==="vsnext" ? 1 : -1); if(k < 0) k = 0; if(k > n) k = n; vsShow(k); vsSetPause(true); }
});
document.addEventListener("keydown", function(e){ if(e.key==="Escape"){ var ov = document.getElementById("vsov"); if(ov && ov.style.display==="flex"){ clearTimeout(VS_T); ov.style.display = "none"; } } });
window.vsDebug = { open: vsOpen, show: vsShow, VS: VS };

// ===================== Οδηγοί χρήσης: πραγματικές εγγραφές της εφαρμογής (site/vid/*.mp4) =====================
var GUIDES = [
  ["code","Βρες μια βλάβη","Μάρκα → κωδικός → αιτίες και έλεγχοι"],
  ["kb","Γνώσεις: εξαρτήματα και βίντεο","Πώς ελέγχεις κάθε εξάρτημα"],
  ["cust","Πελάτες & ιστορικό","Πού μένουν οι εκθέσεις και οι επισκέψεις"],
  ["report","Τεχνική έκθεση σε PDF","Στοιχεία πελάτη → κείμενο → WhatsApp / Viber / Email"],
  ["pipe","Σωληνόγραμμα VRF","Μονάδες, διατομές, joints, φρέον"],
  ["duct","Κανάλια καναλάτου","Στόμια, διάμετροι, θόρυβος"],
  ["pres","Πιέσεις φρέον","Υπερθέρμανση και υπόψυξη"],
  ["pt","Πίνακας P/T","Πίεση ↔ θερμοκρασία"],
  ["charge","Επιπλέον φρέον","Γραμμάρια για μακριές σωληνώσεις"],
  ["fgas","F‑gas","Κάθε πότε έλεγχος διαρροής"],
  ["air","Αέρας: ΔT","Είσοδος–έξοδος και σημείο δρόσου"],
  ["conv","Μετατροπές","bar/psi, °C/°F, BTU/kW"],
  ["inst","Σωλήνες & καλώδια","Ανά μοντέλο"]
];
function gdFind(id){ for(var i=0;i<GUIDES.length;i++) if(GUIDES[i][0]===id) return GUIDES[i]; return null; }
function gdButton(id){ return gdFind(id) ? '<button class="gdbtn" type="button" data-gd="'+id+'"><span class="gdic">▶</span> Οδηγός: πώς το χρησιμοποιώ</button>' : ''; }
function gdShell(title, body){
  clearTimeout(VS_T); var ov = document.getElementById("vsov"); if(!ov){ ov = document.createElement("div"); ov.id = "vsov"; document.body.appendChild(ov); }
  ov.innerHTML = '<button id="vsx" type="button" aria-label="Κλείσιμο βίντεο">✕</button><div class="vsbox" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><div class="vshd"><b>'+esc(title)+'</b><button class="mini" id="vsclose" aria-label="Κλείσιμο">✕</button></div>'+body+'</div>';
  ov.style.display = "flex"; return ov;
}
var GD_CACHE = "vl-vid-3"; try{ if(window.caches){ caches.delete("vl-vid-1"); caches.delete("vl-vid-2"); } }catch(e){}
function gdUrl(id){ return "vid/g_"+id+".mp4"; }
function gdCached(id){ try{ if(!window.caches) return Promise.resolve(null); return caches.open(GD_CACHE).then(function(c){ return c.match(gdUrl(id)); }); }catch(e){ return Promise.resolve(null); } }
function gdSave(id){ try{ if(!window.caches) return Promise.resolve(false); return fetch(gdUrl(id), {cache:"no-store"}).then(function(r){ if(!r.ok) return false; return caches.open(GD_CACHE).then(function(c){ return c.put(gdUrl(id), r).then(function(){ return true; }); }); }).catch(function(){ return false; }); }catch(e){ return Promise.resolve(false); } }
var GD_OBJ = null;
function gdVidOpen(id){
  var g = gdFind(id); if(!g) return;
  gdShell(g[1], '<video poster="vid/g_'+id+'.jpg" controls playsinline autoplay muted preload="auto"></video>'+
    '<div class="vsctl gdspd" style="margin-top:8px"><span class="gdlbl">Ταχύτητα</span><button class="mini" data-gdsp="0.75">0.75×</button><button class="mini on" data-gdsp="1">1×</button><button class="mini" data-gdsp="1.5">1.5×</button></div>'+
    '<p class="vdiscl">⚠ Συμβουλευτικό – όχι οδηγίες εργασίας. Εργάζεσαι με δική σου ευθύνη.</p><div class="gdnote" id="gdnote">Χωρίς ήχο – τα βήματα γράφονται πάνω στο βίντεο.</div>'+
    '<div class="vsctl" style="margin-top:8px"><button class="mini" data-gdlist="1">🎬 Όλοι οι οδηγοί</button></div>');
  var v = document.querySelector("#vsov video"); if(!v) return;
  if(GD_OBJ){ try{ URL.revokeObjectURL(GD_OBJ); }catch(e){} GD_OBJ = null; }
  var note = function(t){ var n = document.getElementById("gdnote"); if(n) n.textContent = t; };
  v.addEventListener("error", function(){ note(navigator.onLine===false ? "Δεν είναι αποθηκευμένο στο κινητό και δεν έχεις internet. Άνοιξέ το μία φορά με internet και μετά παίζει και χωρίς." : "Δεν φορτώνει το βίντεο – δοκίμασε ξανά."); });
  var play = function(){ try{ var pr = v.play(); if(pr && pr.catch) pr.catch(function(){}); }catch(e){} };
  gdCached(id).then(function(r){ return r ? r.blob() : null; }).then(function(b){
    if(b){ GD_OBJ = URL.createObjectURL(b); v.src = GD_OBJ; note("Χωρίς ήχο · ✓ αποθηκευμένο στο κινητό – παίζει και χωρίς internet."); }
    else { v.src = gdUrl(id); gdSave(id).then(function(ok){ if(ok) note("Χωρίς ήχο · ✓ αποθηκεύτηκε – την επόμενη φορά παίζει και χωρίς internet."); }); }
    play();
  }).catch(function(){ v.src = gdUrl(id); play(); });
}
function gdList(){
  gdShell("Οδηγός χρήσης σε βίντεο", '<div class="gdlist">'+GUIDES.map(function(g){ return '<button class="gdit" type="button" data-gd="'+g[0]+'"><img src="vid/g_'+g[0]+'.jpg" alt="" loading="lazy"><span><b>▶ '+esc(g[1])+'</b><small>'+esc(g[2])+'</small><small class="gdok" data-gdok="'+g[0]+'"></small></span></button>'; }).join("")+'</div>'+
    '<div class="vsctl" style="margin-top:10px"><button class="mini" id="gdall">⬇ Αποθήκευσε όλους για χρήση χωρίς internet</button></div><div class="gdnote" id="gdallnote">Περίπου 9 MB συνολικά.</div>');
  GUIDES.forEach(function(g){ gdCached(g[0]).then(function(r){ var e = document.querySelector('[data-gdok="'+g[0]+'"]'); if(e && r) e.textContent = "✓ παίζει και χωρίς internet"; }); });
}
document.addEventListener("click", function(e){
  var sp = e.target.closest("[data-gdsp]"); if(sp){ var v = document.querySelector("#vsov video"); if(v) v.playbackRate = +sp.getAttribute("data-gdsp"); document.querySelectorAll("[data-gdsp]").forEach(function(x){ x.classList.toggle("on", x===sp); }); return; }
  if(e.target.closest("#gdall")){ var btn = e.target.closest("#gdall"), n = document.getElementById("gdallnote"), done = 0, okc = 0; btn.disabled = true;
    GUIDES.reduce(function(pr, g){ return pr.then(function(){ return gdSave(g[0]).then(function(ok){ done++; if(ok){ okc++; var m = document.querySelector('[data-gdok="'+g[0]+'"]'); if(m) m.textContent = "✓ παίζει και χωρίς internet"; } if(n) n.textContent = "Αποθήκευση "+done+" / "+GUIDES.length+"…"; }); }); }, Promise.resolve()).then(function(){ btn.disabled = false; if(n) n.textContent = okc===GUIDES.length ? "✓ Όλοι οι οδηγοί είναι στο κινητό – παίζουν και χωρίς internet." : "Αποθηκεύτηκαν "+okc+" από "+GUIDES.length+". Δοκίμασε ξανά με internet."; });
    return; }
  var b = e.target.closest("[data-gd],[data-gdlist],#mn_guides"); if(!b) return;
  if(b.id==="mn_guides"){ gdList(); return; }
  if(b.hasAttribute("data-gdlist")){ gdList(); return; }
  gdVidOpen(b.getAttribute("data-gd"));
});
function gdStop(){ var v = document.querySelector("#vsov video"); if(v){ try{ v.pause(); }catch(e){} } }
document.addEventListener("click", function(e){ if(e.target.closest("#vsclose") || (e.target.id==="vsov")) gdStop(); }, true);
document.addEventListener("keydown", function(e){ if(e.key==="Escape") gdStop(); }, true);

// Κλείσιμο από παντού: ✕ πάνω δεξιά (πάντα ορατό), ✕ στην κεφαλίδα, κλικ έξω, Escape, κουμπί «πίσω» του κινητού
function vsClose(fromPop){
  var ov = document.getElementById("vsov"); if(!ov || ov.style.display==="none") return;
  clearTimeout(VS_T); gdStop(); ov.style.display = "none"; ov.innerHTML = "";
  if(!fromPop && history.state && history.state.vsov){ try{ history.back(); }catch(e){} }
}
function vsPushState(){ try{ if(!(history.state && history.state.vsov)) history.pushState({vsov:1}, ""); }catch(e){} }
window.addEventListener("popstate", function(){ vsClose(true); });
document.addEventListener("click", function(e){
  if(e.target.closest("#vsx,#vsclose") || e.target.id==="vsov"){ e.preventDefault(); e.stopPropagation(); vsClose(); return; }
  if(e.target.closest("[data-vs],[data-gd],[data-gdlist],#mn_guides")) setTimeout(function(){ var ov = document.getElementById("vsov"); if(ov && ov.style.display!=="none") vsPushState(); }, 0);
}, true);
document.addEventListener("keydown", function(e){ if(e.key==="Escape") vsClose(); });
