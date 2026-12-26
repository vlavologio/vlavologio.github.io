// Δοκιμές για το πρώτο πακέτο UI/UX: πρόχειρο επίσκεψης, «πίσω», F‑gas χωρίς κιλά, έκθεση, κουμπιά 44px.
// cd site && python3 -m http.server 8780   ·   NODE_PATH=<φάκελος με puppeteer-core>/node_modules node tests/uiux/run.js
const puppeteer = require('puppeteer-core'), fs = require('fs');
const BASE = process.env.URL_ || 'http://localhost:8780/', OUT = process.env.OUT || '/tmp/checkair-uiux/'; fs.mkdirSync(OUT, {recursive:true});
const sleep = ms => new Promise(r => setTimeout(r, ms)), DAY = 864e5;
let fails = 0; const ok = (c, m, x) => { if(!c) fails++; console.log((c?'PASS ':'FAIL ')+m+(c||x===undefined?'':' → '+JSON.stringify(x))); };
const HIST = [
  {id:'h1', ts:Date.now()-400*DAY, cust:'Παπαδόπουλος Γιώργος', tel:'6912345678', brand:'Daikin', model:'FTXM35R', ser:'J0123456', mrem:true, mint:'12', fix:'Service'},
  {id:'h2', ts:Date.now()-20*DAY, cust:'Ξενοδοχείο Αμφιτρύων – Κεντρικό κτήριο', tel:'2752012345', brand:'Mitsubishi Electric', model:'PUHY-P250YNW', ser:'8K001234', code:'E6', fix:'Συμπλήρωμα φρέον', ref:'R410A', add:'2'},
  {id:'h3', ts:Date.now()-3*DAY, cust:'Μαρία Κ.', tel:'6970000000', brand:'Gree', model:'GWH12', fix:'Αισθητήριο', ref:'R32', chg:'0,8'}];
(async () => {
  const br = await puppeteer.launch({executablePath: process.env.CHROME || '/usr/bin/google-chrome', args:['--no-sandbox','--disable-gpu']});
  const run = async (w, h, dark) => {
    const tag = w+(dark?'d ':'l '), ctx = await br.createBrowserContext(), p = await ctx.newPage(), errs = [], dlg = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if(m.type()==='error') errs.push(m.text()); }); p.on('dialog', d => { dlg.push(d.message()); d.accept(); });
    await p.setViewport({width:w, height:h, isMobile:w<800, hasTouch:w<800});
    await p.evaluateOnNewDocument((dark, H) => { window.open = () => null; if(location.protocol==='about:' || localStorage.getItem('t0')) return; const o = {t0:'1', vl_theme:dark?'"dark"':'"light"', vl_terms:'"2026-12-06d"', vl_welcomed:'true', vl_agseen:'true', vl_hist:JSON.stringify(H)}; for(const k in o) localStorage.setItem(k, o[k]); }, dark, HIST);
    await p.goto('about:blank'); await p.goto(BASE, {waitUntil:'load'}); await sleep(900);
    const tap = async s => { await p.evaluate(s => { const e = document.querySelector(s); if(!e) throw Error('λείπει '+s); e.click(); }, s); await sleep(90); };
    const set = (s, v) => p.evaluate((s, v) => { const e = document.querySelector(s); e.value = v; e.dispatchEvent(new Event('input', {bubbles:true})); }, s, v);
    const val = s => p.evaluate(s => { const e = document.querySelector(s); return e ? e.value : null; }, s), has = s => p.evaluate(s => { const e = document.querySelector(s); return !!e && !e.hidden && e.getClientRects().length>0; }, s);
    const txt = s => p.evaluate(s => (document.querySelector(s)||{}).textContent||'', s), hist = () => p.evaluate(() => JSON.parse(localStorage.vl_hist)), dr = () => p.evaluate(() => JSON.parse(localStorage.ca_draft||'[]'));
    const back = async () => { await p.evaluate(() => history.back()).catch(() => {}); await sleep(160); }, here = () => p.url().startsWith(BASE), d = () => p.evaluate(() => (history.state||{}).d||0);
    const fit = async (n, sc) => { const r = await p.evaluate(sc => { const W = document.documentElement.clientWidth, root = document.querySelector(sc||'body'), bad = [], low = [];
        root.querySelectorAll('button,a,input,select,textarea,label.mini').forEach(e => { const r = e.getBoundingClientRect(); if(!r.width || e.closest('.htabs,.trow,.pchips,.recent,svg')) return; if(r.right>W+1 || r.left<-1) bad.push((e.id||e.className)+' '+Math.round(r.left)+'-'+Math.round(r.right)); if(e.classList.contains('mini') && r.height<43.5) low.push((e.id||e.className)+' '+e.textContent.slice(0,15)+' '+Math.round(r.height)); if(e.classList.contains('mini') && e.scrollWidth>e.clientWidth+2) bad.push('κομμένο '+e.textContent.slice(0,20)); });
        return {over: document.documentElement.scrollWidth-W, bad, low}; }, sc); ok(r.over<=0 && !r.bad.length && !r.low.length, tag+n+': χωράει, κουμπιά ≥44px', r); await p.screenshot({path:OUT+tag.trim()+'-'+n.replace(/ /g,'_')+'.png'}); };
    const home = async () => { for(let i=0;i<6 && await d(); i++) await back(); };

    // --- πρόχειρο
    await tap('#histbtn'); await fit('πελάτες', '#histov'); await tap('#histnew'); await fit('φόρμα', '#histov');
    ok(await p.evaluate(() => { const r = document.getElementById('histsave').getBoundingClientRect(); const e = document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); return !!e && e.closest('#histsave')!==null; }), tag+'«Αποθήκευση» φαίνεται χωρίς κύλιση');
    await tap('#histclose'); ok((await dr()).length===0, tag+'άδεια φόρμα δεν αφήνει πρόχειρο');
    await tap('#histbtn'); await tap('#histnew'); await tap('#histsave'); ok(dlg.pop()==='Βάλε όνομα ή τηλέφωνο πελάτη.' && (await hist()).length===3 && await has('#hf_cust'), tag+'κενή επίσκεψη δεν αποθηκεύεται');
    const ways = {'✕':() => tap('#histclose'), 'κάτω μενού':() => tap('#toolsbtn'), 'καρτέλα F‑gas':() => tap('#htab_f'), 'Ατζέντα':() => tap('#nav_ag'), 'πίσω':back, 'ανανέωση':async () => { await p.reload({waitUntil:'load'}); await sleep(900); }};
    let i = 0; for(const k in ways){ i++;
      if(!await has('#hf_cust')){ await home(); await tap('#histbtn'); await tap('#histnew'); }
      await set('#hf_cust', 'Πελάτης '+i); await set('#hf_note', 'σημείωση '+i); await ways[k]();
      ok(!await has('#hf_cust') && here(), tag+k+': η φόρμα έκλεισε'); await home(); await tap('#histbtn'); if(i===1){ await fit('λίστα με πρόχειρο', '#histov'); ok(await p.evaluate(() => { const e = document.querySelector('.drcard'); return e.scrollHeight<=e.clientHeight+1; }), tag+'το πρόχειρο φαίνεται ολόκληρο'); } await tap('#histnew');
      ok(await val('#hf_cust')==='Πελάτης '+i && await val('#hf_note')==='σημείωση '+i, tag+k+': συνεχίζει από εκεί που έμεινε', await val('#hf_cust')); }
    ok((await dr()).length===1, tag+'ένα πρόχειρο, όχι διπλά'); await fit('συνέχεια προχείρου', '#histov');
    await p.evaluate(() => { const c = document.getElementById('sigpad'), r = c.getBoundingClientRect(), f = (t, x) => c.dispatchEvent(new PointerEvent(t, {bubbles:true, pointerId:1, clientX:r.left+x, clientY:r.top+20})); f('pointerdown', 10); f('pointermove', 90); f('pointerup', 90); });
    await tap('#drnew'); ok(await val('#hf_cust')==='' && (await dr()).length===1 && (await dr())[0].o.sig.length>500, tag+'«Άλλος πελάτης»: κενή φόρμα, το πρόχειρο και η υπογραφή μένουν');
    await set('#hf_cust', 'Δεύτερος'); await tap('#histsave'); ok((await hist()).length===4 && (await dr()).length===1, tag+'αποθηκεύτηκε ο δεύτερος, το πρώτο πρόχειρο μένει');
    await tap('[data-draft]'); ok(await val('#hf_cust')==='Πελάτης 6', tag+'άνοιγμα από τη λίστα'); await tap('#histsave'); ok((await hist()).length===5 && (await dr()).length===0 && (await hist())[4].sig.length>500, tag+'αποθήκευση σβήνει το πρόχειρο');
    // αλλαγή υπάρχουσας
    await tap('[data-hid="h1"]'); await set('#hf_fix', 'αλλαγμένο'); await tap('#htab_p'); ok((await hist())[0].fix==='Service', tag+'η παλιά επίσκεψη δεν αλλάζει πριν την αποθήκευση');
    await tap('#htab_h'); await tap('[data-hid="h1"]'); ok(await val('#hf_fix')==='αλλαγμένο', tag+'πρόχειρο αλλαγής'); await tap('#drdel'); await tap('#drdel'); ok(await val('#hf_fix')==='Service' && (await dr()).length===0, tag+'σβήσιμο προχείρου γυρνά στα αποθηκευμένα');
    await set('#hf_fix', 'x'); await tap('#histlist'); ok(await has('#hf_cust'), tag+'«Άκυρο» ρωτά πρώτα'); await fit('άκυρο', '#histov'); await tap('#histlist'); ok(!await has('#hf_cust') && (await dr()).length===0, tag+'«Άκυρο» δεύτερη φορά σβήνει');
    // --- καρτέλες, F‑gas, συντήρηση
    ok(!(await txt('.htabs')).includes('Ατζέντα'), tag+'χωρίς «Ατζέντα» στις καρτέλες');
    for(const t of ['htab_f','htab_m']){ await tap('#'+t); ok(await p.evaluate(() => { const r = document.querySelector('.htabs .on').getBoundingClientRect(); return r.left>=-1 && r.right<=innerWidth+1 && document.querySelector('.htabs').clientHeight>=r.height; }), tag+t+': η ενεργή καρτέλα φαίνεται'); await fit(t, '#histov'); }
    await tap('#htab_f'); const fg = await txt('#histov'); ok(fg.includes('Λείπουν τα κιλά') && fg.includes('— Χωρίς υποχρέωση'), tag+'F‑gas: «Λείπουν τα κιλά» μόνο όπου λείπουν');
    await tap('[data-fgfix="h2"]'); ok(await p.evaluate(() => document.activeElement.id)==='hf_chg', tag+'F‑gas: πάει στα κιλά'); await set('#hf_chg', '12'); await tap('#histsave'); await tap('#htab_f'); ok(!(await txt('#histov')).includes('Λείπουν'), tag+'F‑gas: συμπληρώθηκε');
    // --- «πίσω»
    await home(); ok(here() && await d()===0, tag+'πίσω ως την αρχική');
    await tap('#toolsbtn'); await tap('[data-pc="pres"]'); ok(await d()===2, tag+'εργαλείο = 2 βήματα', await d()); await fit('πιέσεις'); await back(); ok(await has('.ttile') && here(), tag+'πίσω: εργαλείο → λίστα'); await back(); ok(await has('#nav_code.on') && here(), tag+'πίσω: λίστα → Βλάβη');
    await tap('#nav_kb'); await tap('[data-pc="comp"]'); await back(); ok(await has('.kbparts') && !await has('#pcomp'), tag+'πίσω: γνώσεις → λίστα'); await tap('#nav_code'); await sleep(150); ok(await d()===0, tag+'κάτω μενού δεν αφήνει κρυφά βήματα', await d());
    for(const m of ['mn_help','mn_install','mn_about','mn_bak']){ await tap('#menubtn'); await tap('#'+m); await sleep(60); const o = await has('#mov'); await back(); ok(o && !await has('#mov') && here() && await d()===0, tag+'πίσω κλείνει '+m); }
    await tap('#menubtn'); await tap('#mn_sugg'); await sleep(60); await back(); ok(!await has('#repdlg') && here(), tag+'πίσω κλείνει την αναφορά'); await tap('#menubtn'); await back(); ok(!await has('#hmenu') && here(), tag+'πίσω κλείνει το μενού');
    await tap('#toolsbtn'); await tap('#histbtn'); await tap('#histnew'); await tap('[data-scan="hist"]'); await sleep(250); await tap('#scclose'); await sleep(150); ok(await has('#hf_cust'), tag+'✕ στη σάρωση γυρνά στη φόρμα'); await tap('#histclose'); await sleep(150); ok(await has('.ttile') && await d()===1, tag+'✕ γυρνά στα εργαλεία', await d());
    await p.reload({waitUntil:'load'}); await sleep(700); await home(); ok(here(), tag+'μετά από ανανέωση το πίσω δουλεύει');
    // --- ατζέντα και όλα τα εργαλεία/γνώσεις χωράνε
    await tap('#nav_ag'); await sleep(200); await fit('ατζέντα', '#histov'); await tap('#histov [data-ag="agset"]').catch(() => {}); await fit('ρυθμίσεις ατζέντας', '#histov'); await tap('#histov [data-ag="agenda"]'); await tap('#histov [data-agnew]'); await fit('ραντεβού', '#histov'); await tap('#histclose'); await sleep(150);
    for(const nav of ['toolsbtn','nav_kb']){ await tap('#'+nav); const ids = await p.evaluate(() => [...document.querySelectorAll('[data-pc]')].map(e => e.getAttribute('data-pc'))); for(const id of ids){ await tap('[data-pc="'+id+'"]'); await fit(nav+' '+id); } }
    await home();
    // --- έκθεση
    await p.evaluate(() => { const b = [...document.querySelectorAll('[data-b]')].find(x => x.getAttribute('data-b')==='Gree'); b.click(); }); await sleep(200); await set('#q', 'E6'); await sleep(500);
    await fit('κωδικός'); await tap('[data-trep]'); ok(await p.evaluate(() => !document.querySelector('[data-tract].on')), tag+'έκθεση: τίποτα προεπιλεγμένο');
    let t = await val('#tr_txt'); ok(!/προσφορά|διαπιστώθηκε|Απαιτείται/.test(t) && t.includes('E6'), tag+'έκθεση: χωρίς συμπέρασμα πριν την επιλογή', t); await fit('έκθεση', '#histov');
    if(await has('[data-trpk]')){ await tap('[data-trpk]'); t = await val('#tr_txt'); ok(t.includes('Εντοπίστηκε πρόβλημα') && !t.includes('προσφορά'), tag+'έκθεση: εύρημα χωρίς υπόσχεση'); }
    await tap('[data-tract="repair"]'); ok((await val('#tr_txt')).includes('προσφορά'), tag+'έκθεση: το συμπέρασμα γράφεται με την επιλογή');
    const n0 = (await hist()).length; await tap('[data-trsend="em"]'); await sleep(300); ok((await hist()).length===n0 && (await txt('#tr_saved')).includes('Δεν αποθηκεύτηκε'), tag+'έκθεση χωρίς όνομα: το λέει');
    await set('#tr_cust', 'Νέος Πελάτης'); await tap('[data-trsend="em"]'); await sleep(300); await set('#tr_tel', '6900000000'); await tap('[data-trsend="wa"]'); await sleep(300); await tap('#tr_save'); const H = await hist();
    ok(H.length===n0+1 && H[n0].tel==='6900000000' && H[n0].code==='E6', tag+'αποστολή x2 + αποθήκευση = μία εγγραφή', H.length-n0);
    await tap('#histclose'); await sleep(150); ok(!errs.length, tag+'κανένα σφάλμα κονσόλας', errs); ok(!dlg.length, tag+'κανένα απρόσμενο μήνυμα', dlg);
    // στην αρχική το «πίσω» βγαίνει από την εφαρμογή (δεν παγιδεύει τον χρήστη)
    await home(); await back(); await sleep(200); ok(!here(), tag+'στην αρχική το πίσω βγαίνει');
    await ctx.close();
  };
  const R = await Promise.allSettled([run(320, 568, true), run(390, 844, false), run(1280, 900, false)]);
  R.forEach(r => { if(r.status==='rejected'){ fails++; console.log('FAIL σταμάτησε: '+r.reason.stack.slice(0,500)); } });
  await br.close(); console.log(fails ? fails+' FAIL' : 'ALL PASS'); process.exit(fails?1:0);
})();
