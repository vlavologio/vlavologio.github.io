// ===== Οπτικός άτλαντας: κάρτες εξαρτημάτων (δικά μας σχέδια SVG, τιμές από τα δεδομένα του βλαβολογίου) =====
// Κάθε κάρτα: κεφαλίδα · σχέδιο με αριθμημένα σημεία · οθόνες πολυμέτρου · ✓/✗ · δέντρο ΝΑΙ/ΟΧΙ.
var ATL_NO = {sensor:1, ipm:2, comp:3, fan:4, eev:5, fourway:6, cap:7, pswitch:8, pres:9};
var ATL_IC = {sensor:"🌡️", ipm:"🔌", comp:"⚙️", fan:"🌀", eev:"🔧", fourway:"🔀", cap:"🔋", pswitch:"📈", pres:"📏"};
function atlHdr(t, s, id){ return '<div class="athd"><div class="atic" aria-hidden="true">'+(mini(id)||ATL_IC[id]||'')+'</div><div><div class="att">'+esc(t)+'</div><div class="ats">'+esc(s)+'</div></div></div><div class="atbar"></div>'; }
function atlMeter(v, lab, st){ return '<div class="atm '+(st||'')+'"><div class="atlcd"><span>'+esc(v)+'</span></div><div class="atml">'+lab+'</div></div>'; }
function atlOkBad(items){ return '<div class="atob">'+items.map(function(x){ return '<div class="'+(x[0]?'ok':'bad')+'"><b>'+(x[0]?'✓':'✗')+'</b><span>'+x[1]+'</span></div>'; }).join("")+'</div>'; }
// δέντρο: [[ερώτηση, αποτέλεσμα στο ΟΧΙ, κακό(true)/καλό], ..., τελικό στο ΝΑΙ]
function atlTree(rows, fin){ return '<div class="atsteps"><div class="atsth">Με ποια σειρά ελέγχεις</div>'+rows.map(function(r, k){ return '<div class="atst"><div class="atsn">'+(k+1)+'</div><div class="atsb"><div class="atsq">'+r[0]+'</div><div class="atsr '+(r[2]?'bad':'warn')+'">αν όχι → <b>'+r[1]+'</b></div></div></div>'; }).join("")+'<div class="atst fin"><div class="atsn">✓</div><div class="atsb"><div class="atsq">'+fin.replace(/^✓\s*/,'')+'</div></div></div></div>'; }
function atlLeg(items){ return '<ol class="atleg">'+items.map(function(x){ return '<li>'+x+'</li>'; }).join("")+'</ol>'; }
function atlPin(x, y, n){ return '<g class="atpin"><circle cx="'+x+'" cy="'+y+'" r="11"/><text x="'+x+'" y="'+(y+4)+'" text-anchor="middle">'+n+'</text></g>'; }
function atlWrap(id, inner){ return '<section class="atcard" id="atl_'+id+'" aria-label="Οπτική κάρτα">'+inner+'</section>'; }

// ---- 1. Αισθητήριο NTC: καμπύλη της μάρκας που διάλεξες ----
function atlSensor(){
  var sl = sensList(), i = 0; try{ var e = $("psel"); if(e) i = +e.value || 0; }catch(x){}
  var it = sl.L[i] || sl.L[0]; if(!it) return '';
  var Ts = [-10, 0, 25, 50], R = Ts.map(function(t){ return rAt(it.s, t); }), mx = R[0];
  var W = 300, H = 150, X = function(t){ return 34 + (t+15)*(W-50)/75; }, Y = function(r){ return 16 + (1 - r/mx)*(H-40); };
  var pts = []; for(var t = -12; t <= 58; t += 2) pts.push(X(t).toFixed(1)+','+Y(rAt(it.s, t)).toFixed(1));
  var svg = '<svg viewBox="0 0 '+W+' '+H+'" class="atsvg" role="img" aria-label="Καμπύλη αντίστασης αισθητηρίου">'+
    '<line x1="34" y1="'+(H-24)+'" x2="'+(W-8)+'" y2="'+(H-24)+'" class="atax"/><line x1="34" y1="10" x2="34" y2="'+(H-24)+'" class="atax"/>'+
    '<text x="8" y="16" class="atxt">kΩ</text><text x="'+(W-22)+'" y="'+(H-8)+'" class="atxt">°C</text>'+
    '<polyline points="'+pts.join(" ")+'" class="atcurve" fill="none"/>'+
    Ts.map(function(t, k){ var x = X(t), y = Y(R[k]); var end = x > W-110, ly = k===3 ? y-22 : k===2 ? y-10 : y-8; return '<circle cx="'+x+'" cy="'+y+'" r="5" class="atdot"/><text x="'+(end?x-8:x+8)+'" y="'+ly+'"'+(end?' text-anchor="end"':'')+' class="atlab">'+t+'°C · '+fmtk(R[k])+' kΩ</text>'; }).join("")+'</svg>';
  var r25 = rAt(it.s, 25);
  return atlWrap('sensor', atlHdr('Αισθητήριο NTC', it.lab+(it.s.ok?' · από πίνακα manual':' · τυπική καμπύλη'), 'sensor')+
    '<div class="atgrid"><div class="atfig">'+svg+'</div><div class="atside">'+
      atlMeter(fmtk(r25)+' kΩ', 'στους 25°C (±'+it.s.tol+'%)', 'ok')+atlMeter('OL', 'κομμένο καλώδιο', 'bad')+atlMeter('0.0 Ω', 'βραχυκύκλωμα', 'bad')+'</div></div>'+
    '<div class="attbl">'+Ts.map(function(t, k){ return '<div><b>'+t+'°C</b><span>'+fmtk(R[k])+' kΩ</span></div>'; }).join("")+'</div>'+
    atlTree([['Ταιριάζει η αντίσταση με τον πίνακα; <small>(ρεύμα κλειστό, φίσα έξω)</small>','Αλλαγή αισθητηρίου',false],
             ['Κουνώντας το καλώδιο μένει σταθερή;','Κομμένο καλώδιο / φίσα',false],
             ['Έχει τάση η φίσα της πλακέτας; <small>(με ρεύμα, ανάμεσα σε 0 και 5 V)</small>','Πλακέτα',true]],
            '✓ Αισθητήριο και πλακέτα εντάξει → ξαναδές τον κωδικό: μπορεί να δείχνει πραγματική θερμοκρασία εκτός ορίων (π.χ. βρώμικο στοιχείο, λίγο φρέον).')+
    '<div class="atfoot">Κανόνας: πρώτα το φθηνό εξάρτημα, μετά η πλακέτα. Μέτρα και τη θερμοκρασία δίπλα στο αισθητήριο.</div>');
}
function atlSensUpd(){ var el = document.getElementById("atl_sensor"); if(el){ var d = document.createElement("div"); d.innerHTML = atlasCard("sensor"); if(d.firstChild) el.replaceWith(d.firstChild); } }

// ---- 2. Πλακέτα inverter: χάρτης σημείων + IPM ----
function atlIpm(){
  var b = '<svg viewBox="0 0 320 210" class="atsvg" role="img" aria-label="Σχέδιο πλακέτας inverter με αριθμημένα σημεία">'+
    '<rect x="8" y="8" width="304" height="194" rx="10" class="atpcb"/>'+
    // ασφάλεια
    '<rect x="22" y="26" width="34" height="12" rx="6" class="atfuse"/><line x1="26" y1="32" x2="52" y2="32" class="atwire2"/>'+
    // γέφυρα
    '<rect x="70" y="20" width="34" height="34" rx="3" class="atchip"/><text x="87" y="41" text-anchor="middle" class="atchipt">~ +</text>'+
    // πηνίο PFC
    '<circle cx="40" cy="90" r="22" class="atcoil"/><circle cx="40" cy="90" r="9" class="atpcbh"/>'+
    // πυκνωτές
    '<circle cx="132" cy="40" r="20" class="atcap"/><path d="M122 40h20M132 30v20" class="atcapx"/><circle cx="178" cy="40" r="20" class="atcap"/><path d="M168 40h20M178 30v20" class="atcapx"/>'+
    // IPM + ψύκτρα
    '<rect x="206" y="18" width="94" height="112" rx="4" class="atsink"/>'+[0,1,2,3,4,5,6].map(function(k){ return '<line x1="'+(214+k*12)+'" y1="22" x2="'+(214+k*12)+'" y2="126" class="atfin"/>'; }).join("")+
    '<rect x="110" y="80" width="80" height="44" rx="4" class="atchip"/><text x="150" y="107" text-anchor="middle" class="atchipt">IPM</text>'+
    [0,1,2,3,4,5,6,7,8].map(function(k){ return '<line x1="'+(116+k*8.5)+'" y1="124" x2="'+(116+k*8.5)+'" y2="132" class="atleg2"/>'; }).join("")+
    // U V W
    '<rect x="214" y="150" width="16" height="20" rx="2" class="atu"/><rect x="238" y="150" width="16" height="20" rx="2" class="atv"/><rect x="262" y="150" width="16" height="20" rx="2" class="atw"/>'+
    '<text x="222" y="185" text-anchor="middle" class="atxt">U</text><text x="246" y="185" text-anchor="middle" class="atxt">V</text><text x="270" y="185" text-anchor="middle" class="atxt">W</text>'+
    // φίσες
    '<rect x="24" y="160" width="40" height="14" rx="2" class="atconn"/><rect x="78" y="160" width="52" height="14" rx="2" class="atconn"/><rect x="144" y="160" width="28" height="14" rx="2" class="atconn"/>'+
    atlPin(39,15,1)+atlPin(87,64,2)+atlPin(66,74,3)+atlPin(155,68,4)+atlPin(170,142,5)+atlPin(296,142,6)+atlPin(246,198,7)+atlPin(104,186,8)+'</svg>';
  var leg = atlLeg(['Ασφάλεια','Γέφυρα ανόρθωσης (~ ~ + −)','Πηνίο PFC','Πυκνωτές DC (P / N)','IPM','Ψύκτρα','Έξοδος U · V · W → συμπιεστής','Φίσες: ανεμιστήρας, αισθητήρια, επικοινωνία']);
  var ipm = '<svg viewBox="0 0 220 170" class="atsvg" role="img" aria-label="Σχηματικό IPM: P, N και U V W">'+
    '<line x1="30" y1="24" x2="190" y2="24" class="atrail"/><line x1="30" y1="146" x2="190" y2="146" class="atrail"/>'+
    '<text x="12" y="28" class="atpn">P</text><text x="12" y="150" class="atpn">N</text>'+
    ['U','V','W'].map(function(L, k){ var x = 60 + k*55; return '<line x1="'+x+'" y1="24" x2="'+x+'" y2="146" class="atwire"/>'+
      '<path d="M'+(x-7)+' 62 l7 -12 l7 12 z" class="atdio"/><line x1="'+(x-8)+'" y1="49" x2="'+(x+8)+'" y2="49" class="atwire"/>'+
      '<path d="M'+(x-7)+' 120 l7 -12 l7 12 z" class="atdio"/><line x1="'+(x-8)+'" y1="107" x2="'+(x+8)+'" y2="107" class="atwire"/>'+
      '<line x1="'+x+'" y1="85" x2="'+(x+20)+'" y2="85" class="atwire"/><rect x="'+(x+20)+'" y="76" width="20" height="18" rx="4" class="at'+L.toLowerCase()+'"/><text x="'+(x+30)+'" y="89" text-anchor="middle" class="atchipt">'+L+'</text>'; }).join("")+'</svg>';
  return atlWrap('ipm', atlHdr('Πλακέτα inverter', 'Χάρτης σημείων μέτρησης · IPM σε 5 λεπτά', 'ipm')+
    '<div class="atfig">'+b+'</div>'+leg+
    '<div class="atrow">'+atlMeter('~325 V', '④ P–N σε αναμονή (230 V AC) · <b>με ρεύμα</b>', 'warn')+atlMeter('< 5 V', '④ πριν ακουμπήσεις · <b>χωρίς ρεύμα</b>', 'ok')+'</div>'+
    '<div class="atsubh">IPM: δοκιμή διόδου ▶| · ρεύμα κλειστό, U·V·W έξω</div>'+
    '<div class="atgrid"><div class="atfig">'+ipm+'</div><div class="atside">'+atlMeter('0.45', 'π.χ. (0,3–0,7) – μαύρο P → κόκκινο U, V, W', 'ok')+atlMeter('0.45', 'κόκκινο N → μαύρο U, V, W', 'ok')+atlMeter('OL', 'ανάποδα', 'ok')+'</div></div>'+
    atlOkBad([[1,'Ίδια τιμή 0,3–0,7 V σε U, V, W'],[0,'0,00 V σε έστω ένα σημείο = καμένο'],[1,'OL στα ανάποδα'],[0,'OL και στις δύο φορές = κομμένο']])+
    atlTree([['Ο διακόπτης κρατάει όταν δίνεις ρεύμα;','Γέφυρα / IPM βραχυκυκλωμένα ή συμπιεστής στο σασί',true],
             ['Έχει ~325 V στα P–N;','Ασφάλεια, γέφυρα, PFC',true],
             ['Το IPM δίνει ίδιες τιμές σε U, V, W;','Καμένο IPM → πρώτα μέτρα τον συμπιεστή, μετά άλλαξε πλακέτα',true]],
            '✓ Πλακέτα ισχύος εντάξει → συμπιεστής (κάρτα 3) ή κωδικός της μάρκας.')+
    '<div class="atfoot">⚠️ Οι πυκνωτές κρατούν πάνω από 300 V μετά το σβήσιμο. Τάση μόνο με κροκοδειλάκια, όλα τα άλλα χωρίς ρεύμα.</div>');
}

// ---- 3. Συμπιεστής inverter: U-V-W ----
function atlComp(){
  var svg = '<svg viewBox="0 0 220 180" class="atsvg" role="img" aria-label="Ακροδέκτες συμπιεστή U V W">'+
    '<ellipse cx="110" cy="96" rx="78" ry="72" class="atcomp"/><ellipse cx="110" cy="96" rx="56" ry="50" class="atcompi"/>'+
    '<line x1="110" y1="56" x2="74" y2="122" class="atres"/><line x1="110" y1="56" x2="146" y2="122" class="atres"/><line x1="74" y1="122" x2="146" y2="122" class="atres"/>'+
    '<circle cx="110" cy="56" r="13" class="atu"/><circle cx="74" cy="122" r="13" class="atv"/><circle cx="146" cy="122" r="13" class="atw"/>'+
    '<text x="110" y="60" text-anchor="middle" class="atchipt">U</text><text x="74" y="126" text-anchor="middle" class="atchipt dk">V</text><text x="146" y="126" text-anchor="middle" class="atchipt">W</text>'+
    '<text x="76" y="86" class="atlab">Ω</text><text x="136" y="86" class="atlab">Ω</text><text x="106" y="140" class="atlab">Ω</text>'+
    '<line x1="186" y1="150" x2="206" y2="170" class="atwire"/><text x="176" y="176" class="atlab">σασί</text></svg>';
  return atlWrap('comp', atlHdr('Συμπιεστής inverter', 'Περιελίξεις U · V · W και γείωση · ρεύμα κλειστό', 'comp')+
    '<div class="atgrid"><div class="atfig">'+svg+'</div><div class="atside">'+atlMeter('1.2 Ω', 'π.χ. – U-V = V-W = W-U (διαφορά < 5–10%)', 'ok')+atlMeter('OL', 'κάθε ακροδέκτης → σασί', 'ok')+atlMeter('> 2 MΩ', 'με megger 500 V', 'ok')+'</div></div>'+
    atlOkBad([[1,'Τρεις ίδιες τιμές (οικιακά ~0,5–3 Ω, ακριβής στο manual)'],[0,'Μία τιμή διαφορετική ή OL = κομμένη περιέλιξη'],[1,'OL προς σασί'],[0,'Τιμή προς σασί = διαρροή → αλλαγή συμπιεστή']])+
    atlTree([['Είναι ίσες οι τρεις περιελίξεις;','Συμπιεστής (περιέλιξη)',true],['Προς σασί δίνει OL;','Συμπιεστής (διαρροή) – μην βάλεις καινούργια πλακέτα πριν',true],['Το IPM είναι εντάξει; (κάρτα 2)','Πλακέτα inverter',true]],
            '✓ Ηλεκτρικά εντάξει → μηχανικά κολλημένος ή θέμα φρέον / πιέσεων.')+
    '<div class="atfoot">Ένωσε πρώτα τις ακίδες του πολυμέτρου και αφαίρεσε την τιμή τους (π.χ. 0,2 Ω). Ποτέ απευθείας 230 V σε συμπιεστή inverter.</div>');
}

// ---- 4. Ανεμιστήρας DC 5 καλωδίων ----
function atlFan(){
  var W = [['#d33','Vdc','280–380 V DC'],['#222','GND','0 V (αναφορά)'],['#f2f2f2','Vcc','15 V DC'],['#e7c21c','Vsp','0–6,5 V (εντολή στροφών)'],['#2b6fd6','FG','παλμοί (στροφές)']];
  var svg = '<svg viewBox="0 0 230 160" class="atsvg" role="img" aria-label="Φίσα ανεμιστήρα DC 5 καλωδίων">'+
    '<circle cx="62" cy="80" r="52" class="atcomp"/><circle cx="62" cy="80" r="14" class="atcompi"/>'+[0,1,2,3,4].map(function(k){ var a = k*72*Math.PI/180; return '<path d="M62 80 L'+(62+44*Math.cos(a)).toFixed(1)+' '+(80+44*Math.sin(a)).toFixed(1)+'" class="atblade"/>'; }).join("")+
    W.map(function(w, k){ var y = 32 + k*24; return '<path d="M110 80 C140 80 140 '+y+' 168 '+y+'" stroke="'+w[0]+'" class="atwirec" fill="none"/><text x="174" y="'+(y+4)+'" class="atlab">'+w[1]+'</text>'; }).join("")+'</svg>';
  return atlWrap('fan', atlHdr('Ανεμιστήρας DC', '5 καλώδια με ενσωματωμένο driver · μαύρος ακροδέκτης στο GND', 'fan')+
    '<div class="atgrid"><div class="atfig">'+svg+'</div><div class="atside">'+W.filter(function(w){ return w[1]!=="GND"; }).map(function(w){ return atlMeter(w[2].split(' ')[0]+(w[1]==="FG"?'':' V'), w[1]+' – '+w[2], w[1]==="Vdc"?'warn':'ok'); }).join("")+'</div></div>'+
    atlTree([['Γυρίζει ελεύθερα με το χέρι; <small>(ρεύμα κλειστό)</small>','Ρουλεμάν / φτερωτή',false],['Έρχονται Vdc και 15 V;','Πλακέτα (τροφοδοσία μοτέρ)',true],['Ανεβαίνει η Vsp όταν ζητά στροφές;','Πλακέτα (εντολή)',true]],
            'Vsp υπάρχει αλλά δεν γυρίζει → μοτέρ (driver μέσα στο μοτέρ).')+
    '<div class="atfoot">Τα χρώματα είναι τα συνηθισμένα (Fujitsu manual, Welling, Nidec, Broad-Ocean) – επιβεβαίωσε στο wiring diagram της μονάδας.</div>');
}

// ---- 5. Πηνίο εκτονωτικής EEV ----
function atlEev(){
  var svg = '<svg viewBox="0 0 230 150" class="atsvg" role="img" aria-label="Πηνίο εκτονωτικής: κοινό και 4 φάσεις">'+
    '<rect x="20" y="30" width="80" height="90" rx="12" class="atcoilb"/><rect x="48" y="10" width="24" height="24" rx="4" class="atsink"/><text x="60" y="80" text-anchor="middle" class="atchipt">EEV</text>'+
    ['κοινό','A','B','C','D'].map(function(n, k){ var y = 30 + k*22; return '<path d="M100 '+(60+k*8)+' C130 '+(60+k*8)+' 130 '+y+' 156 '+y+'" class="'+(k?'atwire':'atwirek')+'" fill="none"/><text x="162" y="'+(y+4)+'" class="atlab">'+n+'</text>'; }).join("")+'</svg>';
  return atlWrap('eev', atlHdr('Εκτονωτική EEV', 'Βηματικό μοτέρ 12 V · ρεύμα κλειστό, φίσα έξω', 'eev')+
    '<div class="atgrid"><div class="atfig">'+svg+'</div><div class="atside">'+atlMeter('46 Ω', 'π.χ. – κοινό → κάθε φάση (~42–50 Ω)', 'ok')+atlMeter('92 Ω', 'π.χ. – φάση → φάση (~διπλάσια)', 'ok')+atlMeter('OL', 'κάθε καλώδιο → σώμα', 'ok')+'</div></div>'+
    atlOkBad([[1,'Ίδια τιμή σε όλες τις φάσεις'],[0,'OL σε μία φάση = κομμένο πηνίο']])+
    atlTree([['Είναι σωστές οι αντιστάσεις;','Πηνίο',false],['Ακούγεται «τικ-τικ» όταν δίνεις ρεύμα;','Πλακέτα',true],['Αλλάζει η θερμοκρασία των σωλήνων;','Βαλβίδα κολλημένη μηχανικά',true]],'✓ Η εκτονωτική δουλεύει.')+
    '<div class="atfoot">Το κοινό είναι το καλώδιο που δίνει την ίδια τιμή προς όλα τα άλλα. Κάποια πηνία έχουν ~150 Ω (π.χ. Fujitsu σειρά J).</div>');
}

// ---- 6. Πηνίο 4οδης ----
function atlFour(){
  var svg = '<svg viewBox="0 0 230 130" class="atsvg" role="img" aria-label="Πηνίο τετράοδης βαλβίδας">'+
    '<rect x="14" y="44" width="110" height="38" rx="19" class="atvalve"/><rect x="50" y="20" width="44" height="40" rx="6" class="atcoilb"/>'+
    '<path d="M94 32 C130 32 140 50 170 50" class="atwire" fill="none"/><path d="M94 46 C130 46 140 74 170 74" class="atwire" fill="none"/><text x="176" y="54" class="atlab">L</text><text x="176" y="78" class="atlab">N</text></svg>';
  return atlWrap('fourway', atlHdr('Τετράοδη βαλβίδα', 'Πηνίο 230 V AC · παίρνει ρεύμα στη θέρμανση στις περισσότερες μάρκες', 'fourway')+
    '<div class="atgrid"><div class="atfig">'+svg+'</div><div class="atside">'+atlMeter('1.4 kΩ', 'π.χ. – πηνίο (~1–2,5 kΩ)', 'ok')+atlMeter('230 V', 'σε θέρμανση · <b>με ρεύμα</b>', 'warn')+atlMeter('OL', 'κάθε καλώδιο → σασί', 'ok')+'</div></div>'+
    atlTree([['Έχει σωστή αντίσταση το πηνίο;','Πηνίο',false],['Έρχονται 230 V σε θέρμανση;','Πλακέτα / ρελέ',true],['Τραβάει μαγνητικά (κατσαβίδι) και αλλάζουν οι σωλήνες;','Βαλβίδα κολλημένη',true]],'✓ Η τετράοδη δουλεύει.')+
    '<div class="atfoot">Τιμές manual: Toshiba RAS 1435 ±144 Ω · ME MUZ-LN 1,17–2,00 kΩ.</div>');
}

function atlasCard(id){
  try{ var h = id==="sensor" ? atlSensor() : id==="ipm" ? atlIpm() : id==="comp" ? atlComp() : id==="fan" ? atlFan() : id==="eev" ? atlEev() : id==="fourway" ? atlFour() : id==="cap" ? atlCap() : id==="pswitch" ? atlPsw() : id==="pres" ? atlPres() : atlPlain(id);
    if(typeof ATL_ANIM!=="undefined" && ATL_ANIM[id]) h = h.replace('<div class="atbar"></div>', '<div class="atbar"></div>'+atlAnim(id));
    if(h && typeof vsButton==="function"){ var vb = (typeof gdButton==="function" ? gdButton(id) : "") + vsButton(id); if(vb) h = h.replace(/<\/section>\s*$/, vb+'</section>'); }
    return h; }catch(e){ return ''; }
}

// ---- 7. Πυκνωτής λειτουργίας ----
function atlCap(){
  var svg = '<svg viewBox="0 0 230 150" class="atsvg" role="img" aria-label="Διπλός πυκνωτής με ακροδέκτες C, HERM, FAN">'+
    '<rect x="30" y="40" width="80" height="100" rx="10" class="atcap"/><ellipse cx="70" cy="40" rx="40" ry="12" class="atcaptop"/>'+
    [['HERM',46],['C',70],['FAN',94]].map(function(t){ return '<rect x="'+(t[1]-6)+'" y="22" width="12" height="14" rx="2" class="atsink"/>'; }).join("")+
    '<text x="70" y="96" text-anchor="middle" class="atchipt">µF</text>'+
    '<path d="M46 22 C46 4 150 4 160 30" class="atwire" fill="none"/><text x="164" y="34" class="atlab">HERM/text>'+
    '<path d="M70 22 C80 10 150 50 160 60" class="atwirek" fill="none"/><text x="164" y="64" class="atlab">C (κοινό)</text>'+
    '<path d="M94 22 C110 20 150 86 160 92" class="atwire" fill="none"/><text x="164" y="96" class="atlab">FAN/text></svg>';
  return atlWrap('cap', atlHdr('Πυκνωτής λειτουργίας', 'Ανεμιστήρας 1–5 µF · συμπιεστής on/off 20–60 µF · HERM = συμπιεστής, FAN = ανεμιστήρας', 'cap')+
    '<div class="atgrid"><div class="atfig">'+svg+'</div><div class="atside">'+atlMeter('2.5 µF', 'π.χ. – ετικέτα 2,5 µF ±5%', 'ok')+atlMeter('2.2 µF', 'π.χ. – >10% κάτω = άλλαξέ τον', 'bad')+atlMeter('0 V', 'πριν τον πιάσεις: ξεφορτωμένος', 'warn')+'</div></div>'+
    atlOkBad([[1,'Μέσα στο ±10% της ετικέτας'],[0,'Φουσκωμένος, με υγρό ή μαυρισμένος → αλλαγή χωρίς μέτρηση']])+
    atlTree([['Ρεύμα κλειστό και πυκνωτής ξεφορτωμένος <small>(μονωμένο κατσαβίδι ή αντίσταση στους ακροδέκτες)</small>;','Σταμάτα – κίνδυνος ηλεκτροπληξίας',true],['Βγήκαν τα καλώδια και το πολύμετρο είναι στα µF;','Η μέτρηση με καλώδια πάνω δεν είναι σωστή',false],['Σε διπλό: C–HERM και C–FAN κοντά στην ετικέτα;','Πυκνωτής (αλλάζει ολόκληρος)',true]],'✓ Ο πυκνωτής είναι καλός – ψάξε μοτέρ ή ρελέ.')+
    '<div class="atfoot">Ο καινούργιος πρέπει να έχει ίδια µF και ίδια ή μεγαλύτερη τάση (π.χ. 450 V).</div>');
}

// ---- 8. Πιεσοστάτης / αισθητήρας πίεσης ----
function atlPsw(){
  var svg = '<svg viewBox="0 0 230 150" class="atsvg" role="img" aria-label="Πιεσοστάτης 2 καλωδίων και αισθητήρας πίεσης 3 καλωδίων">'+
    '<rect x="14" y="20" width="56" height="40" rx="8" class="atcoilb"/><rect x="34" y="60" width="16" height="16" class="atvalve"/><text x="42" y="45" text-anchor="middle" class="atchipt">HP/LP</text>'+
    '<path d="M70 32 C90 32 90 26 104 26" class="atwire" fill="none"/><path d="M70 48 C90 48 90 50 104 50" class="atwire" fill="none"/><text x="108" y="30" class="atlab">2 καλώδια</text><text x="108" y="54" class="atlab">ON/OFF</text>'+
    '<rect x="14" y="88" width="56" height="44" rx="22" class="atcoilb"/><rect x="34" y="132" width="16" height="12" class="atvalve"/><text x="42" y="115" text-anchor="middle" class="atchipt">P</text>'+
    [['#d33','5 V',94],['#222','GND',114],['#e7c21c','σήμα 0,5–4,5 V',134]].map(function(w){ return '<path d="M70 110 C90 110 90 '+w[2]+' 104 '+w[2]+'" stroke="'+w[0]+'" class="atwirec" fill="none"/><text x="108" y="'+(w[2]+4)+'" class="atlab">'+w[1]+'</text>'; }).join("")+'</svg>';
  return atlWrap('pswitch', atlHdr('Πιεσοστάτης & αισθητήρας', 'Διακόπτης κανονικά κλειστός · μεταδότης 5 V με σήμα', 'pswitch')+
    '<div class="atgrid"><div class="atfig">'+svg+'</div><div class="atside">'+atlMeter('0.0 Ω', 'πιεσοστάτης σε κανονική πίεση · ρεύμα κλειστό', 'ok')+atlMeter('OL', 'έχει πέσει ή είναι χαλασμένος', 'bad')+atlMeter('5.0 V', 'αισθητήρας: τροφοδοσία · <b>με ρεύμα</b>', 'warn')+atlMeter('2.1 V', 'π.χ. – σήμα, ανεβαίνει με την πίεση', 'ok')+'</div></div>'+
    atlOkBad([[1,'Το σήμα ακολουθεί το μανόμετρο'],[0,'Σήμα σταθερό 0 V ή 5 V = αισθητήρας ή καλώδιο']])+
    atlTree([['Με μανόμετρο: είναι η πίεση κανονική;','Πρόβλημα κυκλώματος (φρέον, πάγος, κλειστός κρουνός, βρόμικο στοιχείο) – όχι ο πιεσοστάτης',false],['Πιεσοστάτης: 0 Ω με κανονική πίεση; <small>(HP: δοκίμασε πρώτα το κουμπί reset)</small>','Πιεσοστάτης',true],['Αισθητήρας: 5 V και σήμα που αλλάζει;','Αισθητήρας ή πλακέτα (αν λείπουν τα 5 V)',true]],'✓ Εξαρτήματα καλά – δες την είσοδο στην πλακέτα.')+
    '<div class="atfoot">Τάσεις σήματος: Fujitsu 0,5–4,5 V· Mitsubishi Electric 63HS 0,5–3,5 V. Τα χρώματα καλωδίων διαφέρουν – δες το wiring diagram.</div>');
}

// ---- 9. Πιέσεις: πού συνδέω, τι υπολογίζω (οι οθόνες γεμίζουν από τον υπολογιστή πιο κάτω) ----
function atlPres(){
  var svg = '<svg viewBox="0 0 300 170" class="atsvg" role="img" aria-label="Σημεία μέτρησης πίεσης και θερμοκρασίας σε split, σε ψύξη">'+
    '<rect x="8" y="30" width="120" height="110" rx="10" class="atcoilb"/><text x="68" y="24" text-anchor="middle" class="atlab">Εξωτερική</text>'+
    '<circle cx="50" cy="105" r="20" class="atcomp"/><text x="50" y="109" text-anchor="middle" class="atchipt">ΣΥΜΠ</text>'+
    '<rect x="88" y="44" width="30" height="80" rx="3" class="atsink"/>'+
    '<path d="M128 60 H292" class="atpipeg"/><path d="M128 120 H292" class="atpipel"/>'+
    '<text x="292" y="82" text-anchor="end" class="atlab">αέριο (χοντρός)</text><text x="292" y="140" text-anchor="end" class="atlab">υγρό (λεπτός)</text>'+
    '<rect x="132" y="52" width="14" height="16" rx="2" class="atvalve"/><rect x="132" y="112" width="14" height="16" rx="2" class="atvalve"/>'+
    '<path d="M139 52 V36" class="atwire"/><circle cx="139" cy="26" r="12" class="atgauge"/><path d="M139 26 L146 20" class="atwirek"/>'+
    '<rect x="172" y="53" width="14" height="14" rx="3" class="atclamp"/><rect x="172" y="113" width="14" height="14" rx="3" class="atclamp"/>'+
    atlPin(139, 26, 1)+atlPin(179, 40, 2)+atlPin(179, 100, 3)+'</svg>';
  return atlWrap('pres', atlHdr('Υπερθέρμανση & υπόψυξη', 'Split σε ψύξη · μετά από 15′ σε test run', 'pres')+
    '<div class="atgrid"><div class="atfig">'+svg+'</div><div class="atside">'+
      atlMeter('—', '<span id="atp_te">εξάτμιση από ① (γράψε πίεση πιο κάτω)</span>', 'ok').replace('<span>—</span>','<span id="atp_tev">—</span>')+
      atlMeter('—', '<span id="atp_sh">υπερθέρμανση = ② − εξάτμιση</span>', 'ok').replace('<span>—</span>','<span id="atp_shv">—</span>')+
      atlMeter('—', '<span id="atp_sc">υπόψυξη = συμπύκνωση − ③</span>', 'ok').replace('<span>—</span>','<span id="atp_scv">—</span>')+'</div></div>'+
    atlLeg(['<b>Μανόμετρο</b> στη βάνα service του χοντρού σωλήνα (σε ψύξη = χαμηλή πίεση)','<b>Θερμόμετρο τσιμπίδα</b> στον χοντρό σωλήνα ~15 cm πριν τη βάνα, με μόνωση από πάνω','<b>Θερμόμετρο τσιμπίδα</b> στον λεπτό σωλήνα (για υπόψυξη θέλεις και υψηλή πίεση)'])+
    atlOkBad([[0,'Χαμηλή πίεση + <b>μεγάλη</b> υπερθέρμανση → έλλειψη φρέον'],[0,'Χαμηλή πίεση + <b>μικρή</b> υπερθέρμανση → λίγος αέρας (φίλτρα, ανεμιστήρας)']])+
    '<div class="atfoot">Τα όρια που δείχνει η εφαρμογή είναι τυπικές τιμές πρακτικής. Αν το service manual του μοντέλου έχει πίνακα «standard operation data», ισχύει εκείνος.</div>');
}
function atlPresUpd(te, sh, tc, sc, st){
  function set(id, v, cls){ var e = $(id); if(!e) return; e.textContent = isNaN(v) ? '—' : (Math.round(v*10)/10).toFixed(1)+(id==='atp_tev'?' °C':' K'); var m = e.closest('.atm'); if(m) m.className = 'atm '+(isNaN(v)?'ok':cls); }
  try{ set('atp_tev', te, st.te); set('atp_shv', sh, st.sh); set('atp_scv', sc, st.sc); }catch(e){}
}

// Σελίδες χωρίς δική τους κάρτα: μικρή κεφαλίδα με εικόνα
function atlPlain(id){
  if(!MINI_P[id]) return '';
  var P = typeof partById==="function" ? partById(id) : null; if(!P) return '';
  var nm = String(P.name), m = nm.match(/^(.*?)\s*[(:]\s*(.*?)\)?$/);
  return '<section class="atcard atplain" id="atl_'+id+'">'+atlHdr(m?m[1]:nm, m?m[2]:'', id)+'</section>';
}

// ===================== Κινούμενα σχέδια χωρίς λόγια (μόνο αριθμοί και σύμβολα) =====================
// Μπαίνουν κάτω από την κεφαλίδα της κάρτας. Παίζουν σε κύκλο ~9″, ↻ = από την αρχή.
// Με «λιγότερη κίνηση» στο κινητό δείχνουν μόνο την τελική εικόνα.
var ATL_ANIM = {
  sensor: function(){
    return '<svg viewBox="0 0 340 190" class="atanim an-sens" role="img" aria-label="Κινούμενο σχέδιο: βγάζεις τη φίσα του θερμίστορ από την πλακέτα, μετράς ωμ στους δύο ακροδέκτες της φίσας και συγκρίνεις με τη θερμοκρασία">'+
      // πλακέτα + υποδοχή
      '<rect x="12" y="20" width="110" height="150" rx="8" class="an-pcb"/><rect x="30" y="40" width="50" height="34" rx="3" class="an-chip"/><rect x="96" y="86" width="20" height="30" rx="3" class="an-sock"/>'+
      // φίσα + καλώδιο προς αισθητήριο
      '<path d="M118 95 H140 C190 95 200 60 250 60 M118 107 H140 C190 107 205 72 250 72" class="an-wire"/><g class="an-plug"><rect x="118" y="88" width="22" height="26" rx="4" class="an-plugb"/></g>'+
      '<path d="M236 40 H330" class="an-pipe"/><rect x="246" y="52" width="40" height="26" rx="13" class="an-bulb"/>'+
      // θερμόμετρο χώρου
      '<g class="an-th"><rect x="300" y="96" width="10" height="44" rx="5" class="an-thb"/><circle cx="305" cy="146" r="9" class="an-thr"/><text x="290" y="172" class="an-num">25°</text></g>'+
      // πολύμετρο + ακίδες
      '<g class="an-meter"><rect x="150" y="122" width="96" height="62" rx="10" class="an-mb"/><rect x="160" y="130" width="76" height="26" rx="4" class="an-lcd"/><text x="198" y="149" text-anchor="middle" class="an-lcdt">10.0k<tspan class="an-om">Ω</tspan></text><circle cx="182" cy="170" r="6" class="an-knob"/><circle cx="214" cy="170" r="4" class="an-jack"/></g>'+
      '<path class="an-probe an-pr1" d="M168 122 C160 108 150 100 146 98"/><path class="an-probe an-pr2" d="M228 122 C210 112 160 112 146 110"/>'+
      '<g class="an-ok"><circle cx="318" cy="22" r="14"/><path d="M311 22 l5 5 9-10"/></g>'+
      '</svg>';
  },
  pres: function(){
    return '<svg viewBox="0 0 340 190" class="atanim an-sub" role="img" aria-label="Κινούμενο σχέδιο: τσιμπίδα θερμομέτρου στον λεπτό σωλήνα υγρού κοντά στη βάνα της εξωτερικής, μανόμετρο υψηλής, υπόψυξη = θερμοκρασία συμπύκνωσης μείον θερμοκρασία σωλήνα">'+
      '<rect x="10" y="30" width="120" height="120" rx="10" class="an-ou"/><circle cx="58" cy="90" r="34" class="an-fan"/><g class="an-blades">'+[0,120,240].map(function(a){ return '<path d="M58 90 C54 70 70 62 76 70 C78 78 68 86 58 90Z" transform="rotate('+a+' 58 90)" class="an-blade"/>'; }).join("")+'</g>'+
      '<path d="M130 70 H330" class="an-gas"/><path d="M130 120 H330" class="an-liq"/>'+
      '<rect x="134" y="62" width="14" height="16" rx="2" class="an-valve"/><rect x="134" y="112" width="14" height="16" rx="2" class="an-valve"/>'+
      // μανόμετρο υψηλής (κόκκινο) στη θύρα υγρού
      '<g class="an-gauge"><path d="M141 112 V96 C141 90 150 86 160 80" class="an-hose"/><circle cx="172" cy="54" r="22" class="an-gface"/><path d="M172 54 L186 44" class="an-needle"/><text x="200" y="50" class="an-num an-hot">40°</text></g>'+
      // μόνωση + τσιμπίδα στον σωλήνα υγρού
      '<rect x="196" y="110" width="58" height="20" rx="4" class="an-ins"/>'+
      '<g class="an-clamp"><rect x="214" y="108" width="20" height="24" rx="5" class="an-cl"/><path d="M224 132 V156" class="an-clw"/><rect x="200" y="156" width="48" height="26" rx="5" class="an-lcd"/><text x="224" y="174" text-anchor="middle" class="an-lcdt">35°</text></g>'+
      // αποτέλεσμα: 40 − 35 = 5 K
      '<g class="an-res"><rect x="262" y="146" width="72" height="36" rx="8" class="an-resb"/><text x="298" y="169" text-anchor="middle" class="an-rest">Δ 5 K</text></g>'+
      '<g class="an-arrow"><path d="M150 140 C170 150 190 150 205 140" class="an-arr"/></g>'+
      '</svg>';
  }
};
function atlAnim(id){
  if(!ATL_ANIM[id]) return '';
  return '<div class="atanimw" data-anim="'+id+'">'+ATL_ANIM[id]()+'<button class="atreplay" type="button" data-animre="'+id+'" aria-label="Παίξε ξανά">↻</button></div>';
}
document.addEventListener("click", function(e){ var b = e.target.closest("[data-animre]"); if(!b) return; var w = b.parentNode, s = w.querySelector("svg"); if(!s) return; var c = s.cloneNode(true); s.replaceWith(c); });
