// Δοκιμές για τις διορθώσεις των ελέγχων 27/12 (κινητό + υπολογιστής): δύο καρτέλες, πρόχειρο ραντεβού, αναζήτηση, λίστα, φωτογραφία από συλλογή, αντίγραφο.
// cd site && python3 -m http.server 8766   ·   NODE_PATH=<φάκελος με puppeteer-core>/node_modules node tests/audit3/run.js
const puppeteer = require('puppeteer-core'), fs = require('fs'), path = require('path');
const BASE = process.env.URL_ || 'http://localhost:8766/';
const sleep = ms => new Promise(r => setTimeout(r, ms)), DAY = 864e5;
let fails = 0; const ok = (c, m, x) => { if(!c) fails++; console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' → '+JSON.stringify(x))); };
const ymd = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const HIST = [
  {id:'h1', ts:Date.now()-400*DAY, cust:'Παπαδόπουλος Γιώργος', tel:'6912345678', addr:'Ασκληπιού 12, Ναύπλιο', brand:'Daikin', model:'FTXM35R', ser:'J0123456', mrem:true, mint:'12', fix:'Service'},
  {id:'h2', ts:Date.now()-20*DAY, cust:'Ξενοδοχείο Αμφιτρύων – Κεντρικό κτήριο', tel:'+302752012345', brand:'Mitsubishi Electric', model:'PUHY-P250YNW', code:'E6', fix:'Συμπλήρωμα φρέον'},
  {id:'h3', ts:Date.now()-3*DAY, cust:'Μαρία Κ.', tel:'6970000000', brand:'Gree', model:'GWH12', fix:'Αισθητήριο'}];
for(let i=0;i<150;i++) HIST.push({id:'x'+i, ts:Date.now()-i*3600e3-5*DAY, cust:'Πελάτης '+i, tel:'69000'+(10000+i)});
const AG = [{id:'a1', d:ymd(new Date(Date.now()+2*DAY)), t:'10:00', dur:60, cust:'Ραντεβού Ένα', tel:'6911111111', addr:'Οδός 1', job:'srv', note:'αρχική'}];
(async () => {
  const br = await puppeteer.launch({executablePath: process.env.CHROME || '/usr/bin/google-chrome', args:['--no-sandbox','--disable-gpu']});
  const ctx = await br.createBrowserContext(), errs = [], dlg = [];
  const mk = async (w) => { const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if(m.type()==='error') errs.push(m.text()); }); p.on('dialog', d => { dlg.push(d.message()); d.accept(); });
    await p.setViewport({width:w, height:780, isMobile:true, hasTouch:true});
    await p.evaluateOnNewDocument((H, A) => { window.open = () => null; if(location.protocol==='about:' || localStorage.getItem('t0')) return; const o = {t0:'1', vl_theme:'"light"', vl_terms:'"2026-12-06d"', vl_welcomed:'true', vl_agseen:'true', vl_hist:JSON.stringify(H), vl_appt:JSON.stringify(A)}; for(const k in o) localStorage.setItem(k, o[k]); }, HIST, AG);
    await p.goto('about:blank'); await p.goto(BASE, {waitUntil:'load'}); await sleep(900);
    const T = {p};
    T.tap = async s => { await p.evaluate(s => { const e = document.querySelector(s); if(!e) throw Error('λείπει '+s); e.click(); }, s); await sleep(110); };
    T.set = (s, v) => p.evaluate((s, v) => { const e = document.querySelector(s); if(!e) throw Error('λείπει '+s); e.value = v; e.dispatchEvent(new Event('input', {bubbles:true})); }, s, v);
    T.val = s => p.evaluate(s => { const e = document.querySelector(s); return e ? e.value : null; }, s);
    T.has = s => p.evaluate(s => { const e = document.querySelector(s); return !!e && !e.hidden && e.getClientRects().length>0; }, s);
    T.txt = s => p.evaluate(s => (document.querySelector(s)||{}).innerText||'', s);
    T.ls = k => p.evaluate(k => JSON.parse(localStorage.getItem(k)||'null'), k);
    T.back = async () => { await p.evaluate(() => history.back()).catch(() => {}); await sleep(200); };
    T.home = async () => { for(let i=0;i<6 && await p.evaluate(() => (history.state||{}).d||0); i++) await T.back(); };
    return T; };
  const A = await mk(390), B = await mk(390);

  // ---------- 1. δύο καρτέλες ----------
  await A.tap('#histbtn'); await A.tap('#histnew'); await A.set('#hf_cust', 'Από καρτέλα Α'); await A.tap('#histsave'); await sleep(250);
  await B.tap('#histbtn'); await B.tap('#histnew'); await B.set('#hf_cust', 'Από καρτέλα Β'); await B.tap('#histsave'); await sleep(250);
  let H = await A.ls('vl_hist'); ok(H.length===HIST.length+2 && H.some(h => h.cust==='Από καρτέλα Α') && H.some(h => h.cust==='Από καρτέλα Β'), 'δύο καρτέλες: μένουν και οι δύο επισκέψεις', H.length);
  ok((await A.txt('#histl')).includes('Από καρτέλα Β'), 'δύο καρτέλες: η ανοιχτή λίστα της Α δείχνει την επίσκεψη της Β');
  // η Β έχει ανοιχτή φόρμα αλλαγής, η Α αλλάζει άλλη επίσκεψη
  await B.set('#histq', 'Παπαδόπουλος'); await sleep(300); await B.tap('[data-hid="h1"]'); await B.set('#hf_fix', 'αλλαγή Β');
  await A.set('#histq', 'Μαρία'); await sleep(300); await A.tap('[data-hid="h3"]'); await A.set('#hf_fix', 'αλλαγή Α'); await A.tap('#histsave'); await sleep(250);
  ok(await B.val('#hf_fix')==='αλλαγή Β', 'δύο καρτέλες: η ανοιχτή φόρμα της Β δεν πειράχτηκε'); await B.tap('#histsave'); await sleep(250);
  H = await A.ls('vl_hist'); ok(H.find(h => h.id==='h1').fix==='αλλαγή Β' && H.find(h => h.id==='h3').fix==='αλλαγή Α', 'δύο καρτέλες: μένουν και οι δύο αλλαγές');
  await A.set('#histq', ''); await B.set('#histq', ''); await sleep(250);
  // ατζέντα
  await A.tap('#nav_ag'); await A.tap('[data-agnewq]'); await A.set('#ag_cust', 'Ραντεβού Α'); await A.tap('#agsave'); await sleep(250);
  await B.tap('#nav_ag'); await B.tap('[data-agnewq]'); await B.set('#ag_cust', 'Ραντεβού Β'); await B.tap('#agsave'); await sleep(250);
  let G = await A.ls('vl_appt'); ok(G.length===3 && G.some(a => a.cust==='Ραντεβού Α') && G.some(a => a.cust==='Ραντεβού Β'), 'δύο καρτέλες: μένουν και τα δύο ραντεβού', G.map(a => a.cust));
  // ανταλλακτικά
  await A.p.evaluate(() => { localStorage.setItem('vl_plist', JSON.stringify([{id:'p1', txt:'Πλακέτα', ctx:'', ts:1, done:false}])); });   // σαν να το έγραψε η Α
  await sleep(200); await B.tap('#histbtn'); await B.tap('#htab_p'); ok((await B.txt('#histov')).includes('Πλακέτα'), 'δύο καρτέλες: η Β βλέπει το ανταλλακτικό της Α');
  await B.tap('#histclose'); await A.tap('#histclose');

  // ---------- 2. πρόχειρο ραντεβού ----------
  const T = A, agd = () => T.ls('ca_agdraft');
  await T.tap('#nav_ag'); await T.tap('[data-agnewq]'); ok(!await T.has('#agdrdel') && await T.val('#ag_cust')==='', 'ραντεβού: καθαρή φόρμα χωρίς πρόχειρο');
  await T.tap('[data-agdur="120"]'); await T.tap('#histclose'); ok(!(await agd()), 'ραντεβού: μόνο πάτημα διάρκειας δεν αφήνει πρόχειρο');
  const ways = {'πίσω': T.back, '✕': () => T.tap('#histclose'), 'Πελάτες': () => T.tap('#histbtn'), 'ανανέωση': async () => { await T.p.reload({waitUntil:'load'}); await sleep(900); }};
  let i = 0; for(const k in ways){ i++;
    await T.home(); await T.tap('#nav_ag'); await T.tap('[data-agnewq]'); await T.set('#ag_cust', 'Νέος '+i); await T.set('#ag_tel', '690000000'+i); await T.set('#ag_note', 'σημείωση '+i); await T.tap('[data-agdur="120"]'); await sleep(450);
    await ways[k](); ok(!await T.has('#ag_cust'), 'ραντεβού '+k+': η φόρμα έκλεισε');
    await T.home(); await T.tap('#nav_ag'); await T.tap('[data-agnewq]');
    ok(await T.val('#ag_cust')==='Νέος '+i && await T.val('#ag_tel')==='690000000'+i && await T.val('#ag_note')==='σημείωση '+i && await T.val('#ag_dur')==='120' && await T.has('#agdrdel'), 'ραντεβού '+k+': συνεχίζει από εκεί που έμεινε', [await T.val('#ag_cust'), await T.val('#ag_dur')]); }
  ok((await agd()).length===1, 'ραντεβού: ένα πρόχειρο, όχι διπλά');
  const over = await T.p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(over<=0, 'ραντεβού: η φόρμα με πρόχειρο χωράει', over);
  await T.tap('#agsave'); await sleep(200); ok(!(await agd()) && (await T.ls('vl_appt')).some(a => a.cust==='Νέος 4' && a.dur===120), 'ραντεβού: η αποθήκευση σβήνει το πρόχειρο');
  await T.tap('[data-agnewq]'); ok(await T.val('#ag_cust')==='' && !await T.has('#agdrdel'), 'ραντεβού: μετά την αποθήκευση η νέα φόρμα είναι κενή');
  await T.set('#ag_cust', 'Θα ακυρωθεί'); await sleep(450); await T.tap('.agsavebar [data-ag]'); ok(!(await agd()), 'ραντεβού: «Άκυρο» δεν κρατά πρόχειρο');
  await T.tap('[data-agnewq]'); await T.set('#ag_cust', 'Για σβήσιμο'); await T.tap('#histclose'); await T.tap('#nav_ag'); await T.tap('[data-agnewq]'); await T.tap('#agdrdel'); await T.tap('#agdrdel');
  ok(await T.val('#ag_cust')==='' && !(await agd()) && await T.has('#ag_cust'), 'ραντεβού: «Σβήσε το πρόχειρο» δίνει κενή φόρμα');
  await T.tap('#histclose');
  // αλλαγή υπάρχοντος
  await T.tap('#nav_ag'); await T.tap('[data-agid="a1"]'); await T.set('#ag_note', 'αλλαγμένη'); await T.back();
  ok((await T.ls('vl_appt')).find(a => a.id==='a1').note==='αρχική', 'ραντεβού: το αποθηκευμένο δεν αλλάζει πριν την αποθήκευση');
  await T.tap('#nav_ag'); await T.tap('[data-agid="a1"]'); ok(await T.val('#ag_note')==='αλλαγμένη' && await T.val('#ag_t')==='10:00', 'ραντεβού: πρόχειρο αλλαγής, η ώρα μένει', await T.val('#ag_t'));
  await T.tap('#agsave'); await sleep(200); const a1 = (await T.ls('vl_appt')).find(a => a.id==='a1'); ok(a1.note==='αλλαγμένη' && a1.t==='10:00' && a1.d===AG[0].d && !(await agd()), 'ραντεβού: αποθήκευση αλλαγής', a1);
  // έτοιμη φόρμα από συντήρηση δεν παίρνει το πρόχειρο του «νέου»
  await T.tap('[data-agnewq]'); await T.set('#ag_cust', 'Πρόχειρος'); await T.tap('#histclose');
  await T.tap('#histbtn'); await T.tap('#htab_m'); const hasCal = await T.has('#histov [data-mtcal]');
  if(hasCal){ await T.tap('#histov [data-mtcal]'); ok(await T.val('#ag_cust')!=='Πρόχειρος' && (await T.val('#ag_cust')).length>0 && !await T.has('#agdrdel'), 'ραντεβού από συντήρηση: ανοίγει με τον πελάτη, όχι με το πρόχειρο', await T.val('#ag_cust'));
    await T.tap('#histclose'); ok((await agd()).length===1 && (await agd())[0].o.cust==='Πρόχειρος', 'ραντεβού από συντήρηση: κλείσιμο χωρίς γράψιμο δεν πειράζει το πρόχειρο'); } else ok(false, 'δεν βρέθηκε κουμπί ραντεβού στη συντήρηση');
  await T.home(); await T.p.evaluate(() => localStorage.removeItem('ca_agdraft'));

  // ---------- 3. έτοιμη φόρμα επίσκεψης από ραντεβού: χωρίς γράψιμο δεν μένει πρόχειρο ----------
  await T.tap('#nav_ag'); await T.tap('[data-agid="a1"]'); await T.tap('#agvisit'); ok(await T.val('#hf_cust')==='Ραντεβού Ένα', 'επίσκεψη από ραντεβού: έτοιμα στοιχεία');
  await T.tap('#histclose'); ok(!(await T.ls('ca_draft')), 'επίσκεψη από ραντεβού: κλείσιμο χωρίς γράψιμο δεν αφήνει πρόχειρο', await T.ls('ca_draft'));
  await T.tap('#nav_ag'); await T.tap('[data-agid="a1"]'); await T.tap('#agvisit'); await T.set('#hf_note', 'κάτι'); await T.tap('#histclose'); ok(((await T.ls('ca_draft'))||[]).length===1, 'επίσκεψη από ραντεβού: με γράψιμο μένει πρόχειρο');
  await T.p.evaluate(() => localStorage.removeItem('ca_draft'));

  // ---------- 4. αναζήτηση & θέση λίστας ----------
  await T.tap('#histbtn');
  const find = async q => { await T.set('#histq', q); await sleep(300); return T.p.evaluate(() => [...document.querySelectorAll('#histl .hcard b:first-child')].map(b => b.textContent)); };
  for(const [q, want] of [['Γιώργος Παπαδόπουλος','Παπαδόπουλος Γιώργος'], ['Παπαδόπουλος Γιώργος','Παπαδόπουλος Γιώργος'], ['παπαδοπουλος','Παπαδόπουλος Γιώργος'], ['papadopoulos','Παπαδόπουλος Γιώργος'], ['+306912345678','Παπαδόπουλος Γιώργος'], ['00306912345678','Παπαδόπουλος Γιώργος'], ['691 234 5678','Παπαδόπουλος Γιώργος'], ['2752012345','Ξενοδοχείο Αμφιτρύων – Κεντρικό κτήριο'], ['Αμφιτρύων κεντρικό','Ξενοδοχείο Αμφιτρύων – Κεντρικό κτήριο'], ['FTXM 35','Παπαδόπουλος Γιώργος'], ['ναυπλιο','Παπαδόπουλος Γιώργος']]){ const r = await find(q); ok(r.length===1 && r[0]===want, 'αναζήτηση «'+q+'»', r.slice(0,3)); }
  ok((await find('Γιώργος Ξενοδοχείο')).length===0 && (await find('ζζζ')).length===0, 'αναζήτηση: άσχετες λέξεις δεν βρίσκουν τίποτα');
  const r14 = await find('Πελάτης 14'); ok(r14.includes('Πελάτης 14') && r14.includes('Πελάτης 140') && r14.length<=12, 'αναζήτηση: «Πελάτης 14» βρίσκει 14 και 140–149 (και όποιον έχει και τις δύο λέξεις)', r14.length);
  await T.set('#histq', ''); await sleep(300); await T.tap('#histmore'); await T.tap('#histmore');
  const sc0 = await T.p.evaluate(() => { const c = document.querySelectorAll('#histl .hcard')[120]; c.scrollIntoView(); const s = document.getElementById('histov').scrollTop; c.click(); return s; }); await sleep(200);
  ok(await T.p.evaluate(() => document.getElementById('histov').scrollTop)===0, 'λίστα: η φόρμα ανοίγει από την αρχή'); await T.tap('#histlist'); await sleep(150);
  const sc1 = await T.p.evaluate(() => document.getElementById('histov').scrollTop); ok(sc0>3000 && Math.abs(sc1-sc0)<5, 'λίστα: γυρνώντας από πελάτη μένει στο ίδιο σημείο', [sc0, sc1]);
  await T.tap('#htab_p'); await T.tap('#htab_h'); ok(await T.p.evaluate(() => document.getElementById('histov').scrollTop)===0, 'λίστα: από άλλη καρτέλα ξεκινά από την αρχή');

  // ---------- 5. φωτογραφία από συλλογή ----------
  await T.tap('#histnew'); await T.set('#hf_cust', 'Με φωτογραφία');
  ok(await T.p.evaluate(() => { const a = document.getElementById('phin'), b = document.getElementById('phin2'); return !!a && !!b && a.hasAttribute('capture') && !b.hasAttribute('capture') && b.multiple; }), 'φωτογραφίες: κάμερα και συλλογή');
  const png = path.join(require('os').tmpdir(), 'checkair-test.png'); fs.writeFileSync(png, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mNk+M9Qz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC', 'base64'));
  await T.p.evaluate(() => { document.getElementById('phbox').open = true; }); await (await T.p.$('#phin2')).uploadFile(png); await sleep(700);
  ok(await T.p.evaluate(() => document.querySelectorAll('#phl img').length)===1, 'φωτογραφίες: μπήκε από τη συλλογή');
  const fit = await T.p.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('.phadd label')].map(l => { const r = l.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.height), W]; }); }); ok(fit.length===2 && fit.every(r => r[0]>=0 && r[1]<=r[3] && r[2]>=43), 'φωτογραφίες: τα δύο κουμπιά χωράνε, ≥44px', fit);
  await T.tap('#histclose'); ok(((await T.ls('ca_draft'))||[]).length===1, 'φωτογραφίες: η φόρμα με φωτογραφία κρατιέται πρόχειρο'); await T.p.evaluate(() => localStorage.removeItem('ca_draft'));

  // ---------- 6. αντίγραφο: αποτυχία κοινοποίησης ----------
  const bak = async (errName) => { await T.p.evaluate((errName) => { localStorage.removeItem('vl_lastbak'); window.__dl = 0; const oc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function(){ if(this.download) window.__dl++; else oc.call(this); };
      Object.defineProperty(navigator, 'canShare', {value:() => true, configurable:true}); Object.defineProperty(navigator, 'share', {value:() => Promise.reject(new DOMException('x', errName)), configurable:true}); }, errName);
    await T.home(); await T.tap('#menubtn'); await T.tap('#mn_bak'); await T.tap('#bakgo'); await sleep(900); return T.p.evaluate(() => [window.__dl, !!localStorage.getItem('vl_lastbak')]); };
  let r = await bak('NotAllowedError'); ok(r[0]===1 && r[1], 'αντίγραφο: αν η κοινοποίηση αποτύχει, κατεβαίνει ως αρχείο', r);
  r = await bak('AbortError'); ok(r[0]===0 && !r[1], 'αντίγραφο: αν ο χρήστης ακυρώσει, δεν γίνεται τίποτα', r);
  ok(!dlg.length, 'κανένα απρόσμενο μήνυμα', dlg); ok(!errs.length, 'κανένα σφάλμα', errs.slice(0,5));
  await br.close(); console.log(fails ? fails+' ΑΠΟΤΥΧΙΕΣ' : 'ALL PASS'); process.exit(fails?1:0);
})();
