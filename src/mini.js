// ===== Μικρές εικόνες (δικά μας SVG 48×48) για πλακίδια, κουμπιά, κάρτες και αποτελέσματα =====
// Χρώματα: μπλε λογοτύπου (--brn), κόκκινο λογοτύπου (--brr), γκρι, χαλκός. Όλα «flat», χωρίς κείμενο.
var MINI_P = {
  sensor: '<rect x="20" y="6" width="8" height="26" rx="4" class="mf"/><circle cx="24" cy="36" r="7" class="mr"/><rect x="22.5" y="16" width="3" height="18" rx="1.5" class="mrr"/><path d="M31 12h5M31 18h4M31 24h5" class="ms"/>',
  fan: '<circle cx="24" cy="24" r="19" class="mf"/>'+[0,120,240].map(function(a){ return '<path d="M24 24 C22 14 30 8 34 12 C36 16 30 22 24 24Z" class="mb" transform="rotate('+a+' 24 24)"/>'; }).join("")+'<circle cx="24" cy="24" r="4" class="mr"/>',
  comp: '<rect x="11" y="10" width="26" height="30" rx="11" class="mn"/><rect x="15" y="40" width="18" height="4" rx="1" class="mg"/><path d="M18 10V5M30 10V5" class="mcu"/><circle cx="24" cy="24" r="5" class="mr"/>',
  eev: '<rect x="12" y="10" width="24" height="22" rx="5" class="mn"/><rect x="20" y="32" width="8" height="10" class="mcuf"/><path d="M6 42h36" class="mcu"/><path d="M18 21h12" class="mw"/><circle cx="24" cy="21" r="3" class="mr"/>',
  fourway: '<rect x="8" y="20" width="32" height="12" rx="6" class="mcuf"/><path d="M14 20V10M24 20V10M34 20V10M24 32v10" class="mcu"/><rect x="17" y="24" width="14" height="4" rx="2" class="mr"/>',
  pswitch: '<circle cx="24" cy="20" r="14" class="mf"/><path d="M24 20 L32 13" class="mrs"/><circle cx="24" cy="20" r="3" class="mr"/><path d="M14 26a12 12 0 0 1 20 0" class="ms"/><rect x="20" y="34" width="8" height="10" class="mcuf"/>',
  ipm: '<rect x="6" y="12" width="36" height="24" rx="3" class="mgreen"/><rect x="14" y="17" width="16" height="12" rx="2" class="mn"/><path d="M16 29v6M20 29v6M24 29v6M28 29v6" class="ms"/><circle cx="36" cy="20" r="3" class="mr"/><path d="M10 12V7M38 12V7" class="mcu"/>',
  pres: '<circle cx="18" cy="20" r="12" class="mf"/><path d="M18 20 L24 14" class="mrs"/><circle cx="18" cy="20" r="2.5" class="mr"/><path d="M18 32v8H40" class="mcu"/><rect x="32" y="34" width="8" height="12" rx="3" class="mr"/>',
  cap: '<rect x="12" y="12" width="24" height="30" rx="6" class="mbl"/><ellipse cx="24" cy="12" rx="12" ry="4" class="mbl2"/><path d="M18 8V3M30 8V3" class="mcu"/><path d="M19 26h10M24 21v10" class="mw"/>',
  louver: '<rect x="5" y="12" width="38" height="16" rx="8" class="mf"/><path d="M10 30 C18 36 30 36 38 30" class="mrs"/><path d="M14 38l-3 5M24 39v6M34 38l3 5" class="ms"/>',
  pipe: '<circle cx="10" cy="24" r="6" class="mn"/><path d="M16 24H26M26 24V12H38M26 24V36H38" class="mcu"/><rect x="34" y="8" width="10" height="8" rx="2" class="mr"/><rect x="34" y="32" width="10" height="8" rx="2" class="mr"/><circle cx="26" cy="24" r="3" class="mrr"/>',
  inst: '<path d="M6 16H42" class="mcu"/><path d="M6 26H42" class="mcuT"/><path d="M6 36 C14 32 20 40 28 36 S38 32 42 36" class="mrs"/>',
  charge: '<rect x="8" y="34" width="32" height="8" rx="2" class="mn"/><rect x="16" y="10" width="16" height="22" rx="6" class="mr"/><rect x="21" y="5" width="6" height="6" rx="1" class="mg"/>',
  conv: '<path d="M10 18H36l-6-6M38 30H12l6 6" class="mrs"/><circle cx="10" cy="18" r="3" class="mn0"/><circle cx="38" cy="30" r="3" class="mn0"/>',
  pt: '<rect x="8" y="8" width="32" height="32" rx="4" class="mf"/><path d="M8 18H40M8 28H40M20 8V40" class="ms"/><path d="M12 36 C20 34 28 24 36 12" class="mrs"/>',
  fgas: '<circle cx="24" cy="24" r="17" class="mf"/><path d="M10 20h28M10 28h28M24 7c-8 9-8 25 0 34M24 7c8 9 8 25 0 34" class="ms"/><circle cx="35" cy="35" r="7" class="mr"/><path d="M32 35l2 2 4-4" class="mw"/>',
  air: '<path d="M6 16H30a5 5 0 1 0-5-5M6 26H38a5 5 0 1 1-5 5M6 36H22" class="mrs2"/>',
  duct: '<rect x="4" y="16" width="26" height="14" rx="2" class="mg"/><path d="M30 18l10-6v22l-10-6Z" class="mg"/><path d="M12 34v6M20 34v6" class="ms"/><rect x="34" y="38" width="10" height="4" rx="1" class="mr"/>',
  remote: '<rect x="15" y="4" width="18" height="40" rx="6" class="mn"/><rect x="19" y="9" width="10" height="8" rx="1.5" class="mlcd"/><circle cx="24" cy="25" r="3" class="mr"/><path d="M20 32h8M20 37h8" class="mw"/>',
  board: '<rect x="6" y="10" width="36" height="28" rx="3" class="mgreen"/><rect x="15" y="17" width="12" height="12" rx="1.5" class="mn"/><path d="M15 21h-4M15 25h-4M27 21h4M27 25h4" class="mw"/><circle cx="36" cy="16" r="2.5" class="mr"/>',
  comm: '<rect x="4" y="8" width="18" height="12" rx="3" class="mf"/><rect x="26" y="28" width="18" height="14" rx="3" class="mn"/><path d="M13 20 C13 30 24 24 26 34" class="mrs"/><circle cx="35" cy="35" r="3" class="mg0"/>',
  water: '<path d="M24 6 C16 18 12 24 12 30a12 12 0 0 0 24 0c0-6-4-12-12-24Z" class="mwa"/><path d="M18 31a6 6 0 0 0 6 6" class="mw"/>',
  protect: '<path d="M24 5l15 6v10c0 10-6 18-15 22C15 39 9 31 9 21V11Z" class="mn"/><path d="M17 23l5 5 9-10" class="mw2"/>',
  elec: '<path d="M27 4L11 27h11l-3 17 18-25H26Z" class="mr"/>',
  refrig: '<path d="M24 6v36M8 15l32 18M8 33l32-18" class="mrs2"/><circle cx="24" cy="24" r="5" class="mn0"/>'
};
// είδος βλάβης → εικόνα
var MINI_K = {"Επικοινωνία":"comm","Αισθητήριο":"sensor","Ψυκτικό / πίεση":"pswitch","Ανεμιστήρας":"fan","Ηλεκτρικό / inverter":"elec","Πλακέτα":"board","Νερό / αποχέτευση":"water","Προστασία":"protect"};
function mini(id, cls){ var p = MINI_P[id]; return p ? '<svg class="mpic'+(cls?' '+cls:'')+'" viewBox="0 0 48 48" aria-hidden="true" focusable="false">'+p+'</svg>' : ''; }
// επιπλέον εικόνες για συμπτώματα και αρχική
(function(){
  var X = {
    snow: '<path d="M24 5v38M7.5 14.5l33 19M7.5 33.5l33-19" class="mrs2"/><path d="M19 8l5 4 5-4M19 40l5-4 5 4" class="mrs2"/>',
    outoff: '<rect x="6" y="12" width="36" height="26" rx="4" class="mf"/><circle cx="19" cy="25" r="8" class="mg"/><path d="M33 18v14" class="ms"/><path d="M9 41L41 9" class="mrs"/>',
    ice: '<path d="M24 4l17 10v20L24 44 7 34V14Z" class="mice"/><path d="M24 4v40M7 14l34 20M41 14L7 34" class="mw"/>',
    plug: '<rect x="14" y="14" width="20" height="16" rx="4" class="mn"/><path d="M19 14V5M29 14V5" class="mcu"/><path d="M24 30v6c0 5-6 5-6 9" class="mrs"/>',
    cycle: '<path d="M38 20A15 15 0 0 0 11 15M10 28a15 15 0 0 0 27 5" class="mrs2"/><path d="M11 6v9h9M37 42v-9h-9" class="mrs"/>',
    smell: '<path d="M14 42c-4-6 4-10 0-16s4-10 0-16M24 42c-4-6 4-10 0-16s4-10 0-16M34 42c-4-6 4-10 0-16s4-10 0-16" class="mgs"/>',
    noise: '<path d="M6 18h8l10-9v30l-10-9H6Z" class="mn"/><path d="M30 17a9 9 0 0 1 0 14M35 12a16 16 0 0 1 0 24" class="mrs"/>',
    stop: '<circle cx="24" cy="24" r="18" class="mr"/><path d="M14 24h20" class="mw2"/>',
    remotec: '<rect x="15" y="4" width="18" height="40" rx="6" class="mn"/><rect x="19" y="9" width="10" height="8" rx="1.5" class="mlcd"/><circle cx="24" cy="26" r="3" class="mr"/>',
    brain: '<rect x="8" y="10" width="32" height="28" rx="4" class="mgreen"/><rect x="17" y="17" width="14" height="14" rx="2" class="mn"/><path d="M17 21h-5M17 27h-5M31 21h5M31 27h5M21 17v-5M27 17v-5M21 31v5M27 31v5" class="mw"/>',
    dial: '<circle cx="24" cy="24" r="17" class="mf"/><circle cx="24" cy="24" r="9" class="mn"/><path d="M24 24l5-5" class="mw2"/><path d="M24 4v4M44 24h-4M4 24h4" class="ms"/>',
    book: '<path d="M6 10c7-3 13-2 18 2v28c-5-4-11-5-18-2Z" class="mbl"/><path d="M42 10c-7-3-13-2-18 2v28c5-4 11-5 18-2Z" class="mbl2"/>',
    camera: '<rect x="5" y="14" width="38" height="26" rx="5" class="mn"/><rect x="16" y="9" width="14" height="7" rx="2" class="mn"/><circle cx="24" cy="27" r="8" class="mlcd"/><circle cx="24" cy="27" r="4" class="mn"/><circle cx="37" cy="20" r="2" class="mr"/>',
    plus: '<rect x="6" y="6" width="36" height="36" rx="10" class="mgreenf"/><path d="M24 15v18M15 24h18" class="mw2"/>',
    bell: '<path d="M12 34V22a12 12 0 0 1 24 0v12l4 4H8Z" class="mamber"/><circle cx="24" cy="41" r="4" class="mr"/><rect x="22" y="5" width="4" height="5" rx="2" class="mamber"/>',
    thermo: '<rect x="20" y="5" width="8" height="27" rx="4" class="mf"/><circle cx="24" cy="36" r="7" class="mr"/><rect x="22.5" y="14" width="3" height="20" rx="1.5" class="mrr"/>'
  };
  for(var k in X) MINI_P[k] = X[k];
})();
var EMO_PIC = {"❄️":"snow","❄":"snow","🔇":"outoff","⚡":"elec","💧":"water","🧊":"ice","🔌":"plug","🔁":"cycle","👃":"smell","🌡️":"thermo","🌡":"thermo","🔊":"noise","⛔":"stop","🌀":"fan","🎛️":"remotec","🧠":"brain","📖":"book","📘":"book","🧭":"pipe","📷":"camera","➕":"plus","🔔":"bell"};
// «❄️ Κείμενο» → εικόνα + κείμενο (escaped)
function epic(txt, cls){
  var s = String(txt), m = s.match(/^(\S+)\s+([\s\S]*)$/);
  if(m && EMO_PIC[m[1]]) return mini(EMO_PIC[m[1]], 'epic'+(cls?' '+cls:''))+'<span>'+esc(m[2])+'</span>';
  return esc(s);
}
