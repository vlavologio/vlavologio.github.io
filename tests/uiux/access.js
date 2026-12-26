// Ο κοινός κωδικός δουλεύει όπως πριν: όποιος είναι ήδη μέσα μένει μέσα, ο νέος ρωτιέται, ο λάθος κωδικός δεν περνά.
const puppeteer = require('puppeteer-core'), fs = require('fs'), path = require('path');
const BASE = process.env.URL_ || 'http://localhost:8780/', sleep = ms => new Promise(r => setTimeout(r, ms));
const fp = /ACC_SHARED = "([0-9a-f]+)"/.exec(fs.readFileSync(path.join(__dirname, '../../src/access.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { if(!c) fails++; console.log((c?'PASS ':'FAIL ')+m); };
(async () => {
  const br = await puppeteer.launch({executablePath: process.env.CHROME || '/usr/bin/google-chrome', args:['--no-sandbox','--disable-gpu']});
  for(const inside of [true, false]){
    const ctx = await br.createBrowserContext(), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.setViewport({width:390, height:844, isMobile:true, hasTouch:true});
    await p.evaluateOnNewDocument((inside, fp) => { Object.defineProperty(navigator, 'webdriver', {get:() => false}); if(location.protocol==='about:' || localStorage.getItem('t0')) return;
      const o = {t0:'1', vl_terms:'"2026-12-06d"', vl_welcomed:'true', vl_agseen:'true', vl_tech:'{"first":"Α","last":"Β"}'}; if(inside) o.vl_acc = JSON.stringify({shared:true, c:fp, at:Date.now()}); for(const k in o) localStorage.setItem(k, o[k]); }, inside, fp);
    const gate = () => p.evaluate(() => !!document.getElementById('accask'));
    await p.goto(BASE, {waitUntil:'load'}); await sleep(1500);
    if(inside){ ok(!await gate(), 'ήδη συνδεδεμένος: μπαίνει χωρίς κωδικό'); await p.reload({waitUntil:'load'}); await sleep(1500); ok(!await gate(), 'και μετά από ανανέωση');
      ok(await p.evaluate(() => !!JSON.parse(localStorage.vl_acc).shared), 'η πρόσβασή του μένει αποθηκευμένη'); }
    else { ok(await gate(), 'νέος: ζητείται κωδικός'); await p.evaluate(() => history.back()).catch(() => {}); await sleep(300);
      await p.goto(BASE, {waitUntil:'load'}); await sleep(1500); await p.evaluate(() => { const i = document.querySelector('#accask input'); i.value = 'LATHOS-0000'; i.dispatchEvent(new Event('input', {bubbles:true})); const b = document.querySelector('#accask button.prim, #accask .prim'); b.click(); }); await sleep(600); ok(await gate(), 'λάθος κωδικός: δεν περνά'); }
    ok(!errs.length, 'κανένα σφάλμα '+errs.join()); await ctx.close();
  }
  await br.close(); process.exit(fails?1:0);
})();
