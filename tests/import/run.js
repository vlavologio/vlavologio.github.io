// Έλεγχος εισαγωγής από Excel (src/import.js).
//   python3 tests/import/gen.py /tmp/imp && (cd site && python3 -m http.server 8766 &) && FILES=/tmp/imp node tests/import/run.js
const puppeteer = require('puppeteer-core'), path = require('path'), fs = require('fs');
const BASE = process.env.URL || 'http://localhost:8766/', DIR = process.env.FILES || '/tmp/imp', OUT = process.env.OUT || '/tmp/checkair-shots/import-'; fs.mkdirSync(path.dirname(OUT), {recursive:true});
const sleep = ms => new Promise(r => setTimeout(r, ms)); let fails = 0; const ok = (c, m, x) => { console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' → '+JSON.stringify(x))); if(!c) fails++; };
(async () => {
  const br = await puppeteer.launch({executablePath: process.env.CHROME || '/usr/bin/google-chrome', args:['--no-sandbox','--disable-gpu']});
  const open = async (w, dark, hist) => { const ctx = await br.createBrowserContext(), p = await ctx.newPage(); p.errs = []; p.net = [];
    p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if(m.type()==='error') p.errs.push(m.text()); }); p.on('request', r => { if(!r.url().startsWith(BASE) && !/^(data|blob):/.test(r.url())) p.net.push(r.url()); });
    p.on('dialog', d => { p.dlg = d.message(); d.accept(); });
    await p.setViewport({width:w, height:w>800?800:740, isMobile:w<800, hasTouch:w<800});
    await p.evaluateOnNewDocument((dark, hist) => { if(localStorage.getItem('t0')) return; const o = {t0:'1', vl_terms:'"2026-12-06d"', vl_welcomed:'true', vl_agseen:'true', vl_theme:dark?'"dark"':'"light"'}; if(hist) o.vl_hist = JSON.stringify(hist); for(const k in o) localStorage.setItem(k, o[k]); }, dark, hist);
    await p.goto(BASE, {waitUntil:'load'}); await sleep(500); return p; };
  const tap = (p, s) => p.evaluate(s => { const e = document.querySelector(s); if(!e) throw Error('λείπει '+s); e.click(); }, s);
  const H = p => p.evaluate(() => JSON.parse(localStorage.getItem('vl_hist')||'[]'));
  const pick = async (p, f, wait) => { if(!await p.$('#impfile')){ await tap(p, '#histbtn'); await tap(p, '#impopen'); } await (await p.$('#impfile')).uploadFile(path.join(DIR, f)); await sleep(wait||400); };
  const flat = p => p.evaluate(() => { const W = document.documentElement.clientWidth, o = document.getElementById('histov'), bad = [...o.querySelectorAll('.impc *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > W+1 || r.left < -1); }).map(e => e.outerHTML.slice(0,80)); return document.documentElement.scrollWidth===W && o.scrollWidth<=o.clientWidth && !bad.length ? true : bad.slice(0,3).concat(o.scrollWidth+'/'+o.clientWidth); });
  const txt = p => p.evaluate(() => document.getElementById('histov').innerText);

  const DAY = 864e5, old = [{id:'h1', ts:Date.now()-400*DAY, cust:'Παπαδόπουλος Γιώργος', tel:'6912345678', brand:'', model:'', ser:'', mrem:true, mint:'12', fix:'service'}];
  const jobs = [];
  for(const [w, dark] of [[320,true],[390,false],[1280,false]]) jobs.push(async () => {
    const p = await open(w, dark, old), t = w+'px: '; await tap(p, '#histbtn'); await tap(p, '#impopen');
    let f = await flat(p); ok(f===true, t+'αρχική οθόνη χωρίς υπερχείλιση', f); await p.screenshot({path:OUT+w+'-1.png'});
    await pick(p, 'typiko.xlsx');
    const cols = await p.evaluate(() => [...document.querySelectorAll('.impcol')].map(l => l.querySelector('b').textContent+'='+l.querySelector('select').value));
    ok(cols.join('|')==='Α/Α=|Επώνυμο=cust|Όνομα=cust|Κινητό=tel|Σταθερό=tel|Διεύθυνση=addr|Πόλη=addr|Μάρκα=brand|Μοντέλο=model|Σειριακός αριθμός=ser|Τελευταίο service=date|Επόμενο service=note|ΑΦΜ=note|Παρατηρήσεις=note', t+'στήλες', cols);
    f = await flat(p); ok(f===true, t+'προεπισκόπηση χωρίς υπερχείλιση', f); await p.screenshot({path:OUT+w+'-2.png'}); await p.evaluate(() => { const o = document.getElementById('histov'); o.scrollTop = 620; }); await p.screenshot({path:OUT+w+'-3.png'});
    ok((await H(p)).length===1, t+'τίποτα δεν σώθηκε πριν το κουμπί');
    await tap(p, '#impgo'); await sleep(300); const h = await H(p); ok(h.length===5, t+'μπήκαν 4 (1 διπλή, 1 χωρίς όνομα έξω)', h.length); await p.screenshot({path:OUT+w+'-4.png'});
    const a = h[1]; ok(a.cust==='Παπαδόπουλος Γιώργος' && a.tel==='6912345678' && a.addr==='Σιδηράς Μεραρχίας 10, Ναύπλιο' && a.ser==='J012345' && new Date(a.ts).toLocaleDateString('el-GR')==='14/5/2026' && !a.nodt, t+'πεδία και ημερομηνία', a);
    ok(/Σταθερό: 2752012345/.test(a.note) && /Επόμενο service: 14\/05\/2027/.test(a.note) && /ΑΦΜ: 012345678/.test(a.note) && /Σκύλος/.test(a.note), t+'τα υπόλοιπα στις σημειώσεις', a.note);
    ok(h[2].tel==='694 123 4567' && /2752099999/.test(h[2].note), t+'δύο τηλέφωνα σε ένα κελί', h[2]); ok(h[3].nodt===1, t+'χωρίς ημερομηνία → nodt');
    await tap(p, '#histlist'); await sleep(200); ok(/📥 Από Excel/.test(await txt(p)), t+'λίστα δείχνει «Από Excel»'); ok(await p.evaluate(() => document.documentElement.scrollWidth===document.documentElement.clientWidth && document.getElementById('histov').scrollWidth<=document.getElementById('histov').clientWidth), t+'λίστα χωρίς υπερχείλιση'); await p.screenshot({path:OUT+w+'-5.png'});
    for(const x of h.slice(1)){ await tap(p, `[data-hid="${x.id}"]`); await sleep(60); await tap(p, '#histlist'); } await tap(p, '#htab_m'); await sleep(100);
    ok(/Παπαδόπουλος/.test(await txt(p)), t+'η παλιά υπενθύμιση συντήρησης δεν χάθηκε');
    ok(await p.evaluate(() => !window.__x), t+'κώδικας μέσα σε κελιά δεν τρέχει');
    // επεξεργασία → κανονική επίσκεψη, η αναίρεση δεν την αγγίζει
    await tap(p, '#htab_h'); await sleep(100); await tap(p, `[data-hid="${h[3].id}"]`); await p.evaluate(() => { document.getElementById('hf_fix').value = 'καθαρισμός'; }); await tap(p, '#histsave'); await sleep(100);
    const e = (await H(p)).find(x => x.id===h[3].id); ok(!e.nodt && !e.imp && Date.now()-e.ts<9000 && e.addr, t+'μετά από δουλειά γίνεται σημερινή επίσκεψη', e);
    await pick(p, 'typiko.xlsx'); ok(/υπάρχουν ήδη/.test(await txt(p)) && !await p.$('#impgo'), t+'ίδιο αρχείο ξανά → τίποτα καινούργιο', (await txt(p)).slice(0,500));
    await tap(p, '#impcancel'); await tap(p, '#impundo'); ok((await H(p)).length===5, t+'αναίρεση θέλει δεύτερο πάτημα'); await tap(p, '#impundo'); await sleep(100); const u = await H(p); ok(u.length===2 && u.some(x => x.id==='h1') && u.some(x => x.id===e.id), t+'αναίρεση κρατά τα δικά του', u.map(x => x.id));
    ok(!p.errs.length, t+'κονσόλα καθαρή', p.errs); ok(!p.net.length, t+'καμία κλήση σε άλλη διεύθυνση', p.net);
  });
  const one = async (f, chk, name) => { const p = await open(390, false); await pick(p, f); if(!await p.$('#impgo')){ ok(false, name, (await txt(p)).slice(0,300)); return; } await tap(p, '#impgo'); await sleep(200); const h = await H(p); ok(chk(h), name, h); ok(await p.evaluate(() => !window.__x) && !p.errs.length, name+' (καθαρό)', p.errs); };
  jobs.push(() => one('xoris-titlous.xlsx', h => h.length===3 && h[0].cust==='Νίκος Αλεξίου' && h[0].tel==='6971111111' && h[0].note==='Ναύπλιο', 'χωρίς τίτλους'));
  jobs.push(() => one('palio.csv', h => h.length===1 && h[0].cust==='Άννα Ράπτη' && h[0].addr==='Λυγουριό' && h[0].note==='έχει "παλιό" R22; θέλει αλλαγή', 'CSV παλιού ελληνικού Excel'));
  jobs.push(() => one('google.csv', h => h.length===1 && h[0].cust==='Κώστας Ρήγας' && h[0].tel==='+30 697 444 4444' && h[0].addr==='Οδός 1, Άργος' && /k@example/.test(h[0].note), 'επαφές Google'));
  jobs.push(() => one('unicode.txt', h => h.length===1 && h[0].cust==='Πέτρος Δήμου' && h[0].tel==='6975555555', 'κείμενο Unicode'));
  jobs.push(() => one('html.xls', h => h.length===1 && h[0].cust==='Ξενοδοχείο Άλφα' && h[0].tel==='2752044444', 'HTML ως .xls'));
  for(const x of (process.env.EXTRA||'').split(',').filter(Boolean)) jobs.push(() => one(x, h => h.length>=3 && h[0].tel==='6912345678' && new Date(h[0].ts).toLocaleDateString('el-GR')==='14/5/2026', 'επιπλέον '+x));
  for(const [f, re] of [['palio.xls',/παλιό αρχείο Excel/],['eikona.pdf',/PDF/],['adeio.csv',/άδειο/],['xalasmeno.xlsx',/δεν ανοίγει|χαλασμένο/],['xalasmeno2.xlsx',/δεν ανοίγει|χαλασμένο|Σώσε/],['word.xlsx',/δεν είναι Excel/],['vomva.xlsx',/πολύ μεγάλο/]]) jobs.push(async () => { const p = await open(390, false); await pick(p, f, 1500); const t = await txt(p); ok(re.test(t) && !(await H(p)).length && !p.errs.length, 'λάθος αρχείο '+f, [t.slice(0,400), p.errs]); });
  jobs.push(async () => { const p = await open(390, false); await tap(p, '#histbtn'); await tap(p, '#impopen'); const t0 = Date.now(); await (await p.$('#impfile')).uploadFile(path.join(DIR,'megalo.xlsx')); await p.waitForSelector('#impgo', {timeout:30000}); console.log('5.200 γραμμές: ανάγνωση '+(Date.now()-t0)+' ms');
    ok(/έως 5000/.test(await txt(p)), 'όριο 5.000 το λέει'); const t1 = Date.now(); await tap(p, '#impgo'); const h = await H(p); ok(h.length===5000, 'μπήκαν 5.000', h.length); console.log('αποθήκευση '+(Date.now()-t1)+' ms, '+(JSON.stringify(h).length/1e6).toFixed(2)+' MB');
    await tap(p, '#histlist'); await tap(p, '#impopen'); await (await p.$('#impfile')).uploadFile(path.join(DIR,'megalo.xlsx')); await p.waitForSelector('#impgo', {timeout:30000}); await tap(p,'#impgo'); ok((await H(p)).length===5200, 'δεύτερη φορά μπαίνουν οι υπόλοιπες 200', (await H(p)).length); });
  jobs.push(async () => { const p = await open(390, false, old); await p.evaluate(() => { let s = 'x'.repeat(1e6), i = 0; for(;;){ try{ localStorage.setItem('fill'+i++, s); }catch(e){ if(s.length<2000) break; s = s.slice(0, s.length/2); } } }); await pick(p, 'typiko.xlsx'); await tap(p, '#impgo'); await sleep(300); ok((await H(p)).length===1 && /γέμισε/.test(p.dlg||''), 'γεμάτη μνήμη: το λέει και δεν μένει τίποτα μισό', p.dlg); });
  const next = async () => { while(jobs.length) await jobs.shift()(); }; await Promise.all([next(), next(), next()]);
  await br.close(); console.log(fails ? fails+' ΑΠΟΤΥΧΙΕΣ' : 'ΟΛΑ ΕΝΤΑΞΕΙ'); process.exit(fails?1:0);
})();
