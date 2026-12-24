// Έλεγχος της οθόνης αποτελέσματος ταμπέλας σε 320px σκούρο και 390px ανοιχτό: χωρίς υπερχείλιση, χωρίς σφάλματα, διόρθωση με ένα πάτημα, μετά πεδίο κωδικού.
// Χρήση: node tests/plates/ui.js <φωτογραφία.jpg> [φάκελος για screenshots]   (θέλει τοπικό server στο site/: PORT, προεπιλογή 8794)
const puppeteer = require('puppeteer-core'), fs = require('fs'), path = require('path'), http = require('http');
const IMG = path.resolve(process.argv[2]), OUT = process.argv[3] || '/tmp/plate-shots/', SITE = path.resolve(__dirname, '../../site'), PORT = +(process.env.PORT || 8794); fs.mkdirSync(OUT, {recursive: true});
const MIME = {'.html':'text/html', '.js':'text/javascript', '.json':'application/json', '.wasm':'application/wasm', '.gz':'application/gzip', '.png':'image/png'};
http.createServer((q, s) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(SITE, u === '/' ? 'index.html' : u); if(!f.startsWith(SITE)){ s.writeHead(403); return s.end(); }
  fs.readFile(f, (e, b) => { if(e){ s.writeHead(404); return s.end(); } s.writeHead(200, {'content-type': MIME[path.extname(f)] || 'application/octet-stream'}); s.end(b); }); }).listen(PORT);
const sleep = ms => new Promise(r => setTimeout(r, ms)); let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ')+m); if(!c) fails++; };
(async () => {
  const br = await puppeteer.launch({executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-gpu']});
  for(const [w, dark] of [[320, true], [390, false]]){ const tag = w+(dark ? 'dark' : 'light'), ctx = await br.createBrowserContext(), p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if(m.type() === 'error') errs.push(m.text()); });
    await p.setViewport({width: w, height: 720, deviceScaleFactor: 2, isMobile: true, hasTouch: true}); await p.emulateMediaFeatures([{name: 'prefers-color-scheme', value: dark ? 'dark' : 'light'}]);
    await p.evaluateOnNewDocument(d => { localStorage.setItem('vl_terms', '"2026-12-24a"'); localStorage.setItem('vl_welcomed', 'true'); localStorage.setItem('vl_agseen', 'true'); localStorage.setItem('vl_theme', JSON.stringify(d ? 'dark' : 'light')); }, dark);
    await p.goto('http://localhost:'+PORT+'/', {waitUntil: 'load'}); await sleep(1500);
    const over = () => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const inner = () => p.evaluate(() => { const o = document.getElementById('scanov'); return o ? Math.max(0, ...[...o.querySelectorAll('*')].map(e => Math.round(e.getBoundingClientRect().right - window.innerWidth))) : 0; });
    await (await p.$('input.plin')).uploadFile(IMG);
    await p.waitForFunction(() => !!window.__plP, {timeout: 120000}); await sleep(400);
    ok(await p.$('#scres .plsum') !== null, tag+' σύνοψη μάρκα/εργοστάσιο'); ok(await over() <= 0 && await inner() <= 0, tag+' αποτέλεσμα χωρίς υπερχείλιση'); await p.screenshot({path: OUT+tag+'-1-result.png'});
    await p.click('#plfix'); await sleep(200); ok(await p.$eval('#plpick', e => !e.hidden && e.querySelectorAll('[data-plb]').length > 5), tag+' ανοίγει η διόρθωση');
    ok(await over() <= 0 && await inner() <= 0, tag+' διόρθωση χωρίς υπερχείλιση'); await p.screenshot({path: OUT+tag+'-2-fix.png'});
    await p.type('#plpq', 'inv'); await sleep(150); await p.click('#plpick [data-plb="Inventor"]'); await sleep(150);
    ok(await p.$eval('#plsumrows', e => /Inventor/.test(e.textContent) && /Το όρισες εσύ/.test(e.textContent)), tag+' αλλαγή μάρκας με ένα πάτημα');
    ok(await p.$$eval('#plpick [data-plo]', a => a.length >= 2), tag+' εργοστάσια της μάρκας προς επιλογή');
    await p.click('#plpick [data-plo="midea"]'); await sleep(150); ok(await p.$eval('#scres .plgo', e => e.getAttribute('data-qb') === 'Inventor' && e.getAttribute('data-qo') === 'midea'), tag+' το κουμπί συνέχειας παίρνει τη διόρθωση');
    await p.screenshot({path: OUT+tag+'-3-fixed.png'});
    await p.click('#scres .plgo'); await sleep(500);
    ok(await p.evaluate(() => { const o = document.getElementById('scanov'); return !o || o.style.display === 'none'; }), tag+' κλείνει ο σαρωτής');
    ok(await p.$eval('#plask', e => /Inventor/.test(e.textContent) && /Midea/.test(e.textContent)), tag+' ρωτάει τον κωδικό βλάβης'); ok(await p.evaluate(() => document.activeElement && document.activeElement.id === 'q'), tag+' ο δρομέας στο πεδίο κωδικού');
    ok(await p.evaluate(() => [...document.querySelectorAll('#oembox .chip.on')].map(e => e.textContent).join() === 'Midea'), tag+' ανοίγει ο πίνακας του εργοστασίου που διάλεξε');
    ok(await over() <= 0, tag+' σελίδα κωδικού χωρίς υπερχείλιση'); await p.screenshot({path: OUT+tag+'-4-ask.png'});
    await p.type('#q', 'E1'); await sleep(500); ok(await p.$('#plask') === null, tag+' η υπενθύμιση φεύγει μόλις γράψεις'); ok(await p.evaluate(() => document.body.innerText.includes('E1')), tag+' δείχνει αποτέλεσμα για τον κωδικό'); await p.screenshot({path: OUT+tag+'-5-code.png'});
    ok(errs.length === 0, tag+' χωρίς σφάλματα κονσόλας'+(errs.length ? ': '+errs.slice(0, 3).join(' | ') : '')); await ctx.close(); }
  await br.close(); console.log(fails ? fails+' FAIL' : 'ΟΛΑ ΟΚ'); process.exit(fails ? 1 : 0);
})();
