// Μέτρηση ανάγνωσης ταμπέλας: τρέχει την πραγματική εφαρμογή (site/) σε headless Chrome πάνω σε φάκελο με φωτογραφίες.
// Χρήση: node tests/plates/run.js <φάκελος με jpg + truth.json> [έξοδος.json] [φίλτρο ονόματος]
// truth.json: [{file, brand, oem, model}] – brand/oem όπως τα γράφει η εφαρμογή (BRANDS.n, κλειδί PLAT).
const puppeteer = require('puppeteer-core'), fs = require('fs'), path = require('path'), http = require('http');
const DIR = path.resolve(process.argv[2] || '/tmp/plates-syn'), OUTF = process.argv[3] || path.join(DIR, 'result.json'), FILT = process.argv[4] || '';
const SITE = path.resolve(process.env.SITE || path.join(__dirname, '../../site')), PORT = +(process.env.PORT || 8793), CONC = +(process.env.CONC || 3);
const MIME = {'.html':'text/html', '.js':'text/javascript', '.json':'application/json', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.png':'image/png', '.wasm':'application/wasm', '.gz':'application/gzip', '.css':'text/css'};
http.createServer((q, s) => { let u = decodeURIComponent(q.url.split('?')[0]); let f = u.startsWith('/__p/') ? path.join(DIR, u.slice(5)) : path.join(SITE, u === '/' ? 'index.html' : u);
  if(!f.startsWith(DIR) && !f.startsWith(SITE)){ s.writeHead(403); return s.end(); }
  fs.readFile(f, (e, b) => { if(e){ s.writeHead(404); return s.end(); } s.writeHead(200, {'content-type': MIME[path.extname(f)] || 'application/octet-stream'}); s.end(b); }); }).listen(PORT);
const OWN = {}; fs.readFileSync(path.resolve(__dirname, '../../src/app.js'), 'utf8').replace(/\{n:"([^"]+)"[^\n]*?own:"([a-z_]+)"/g, (m, n, o) => { OWN[n] = o; });
const norm = s => String(s||'').toUpperCase().replace(/[^A-Z0-9]/g, '');
(async () => {
  let truth = JSON.parse(fs.readFileSync(path.join(DIR, 'truth.json'), 'utf8')).filter(t => !FILT || t.file.includes(FILT));
  const br = await puppeteer.launch({executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-gpu']});
  const res = []; let next = 0;
  const work = async () => {
    const p = await br.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.evaluateOnNewDocument(() => { localStorage.setItem('vl_terms', '"2026-12-24a"'); localStorage.setItem('vl_welcomed', 'true'); localStorage.setItem('vl_agseen', 'true'); });
    await p.setViewport({width: 390, height: 800}); await p.goto('http://localhost:'+PORT+'/', {waitUntil: 'load'}); await new Promise(r => setTimeout(r, 1200));
    while(next < truth.length){ const t = truth[next++], t0 = Date.now(); let P = null;
      try{ await p.evaluate(() => { window.__plP = null; const c = document.getElementById('scclose'); if(c) c.click(); });
        const inp = await p.$('input.plin'); if(!inp) throw new Error('no .plin input'); await inp.uploadFile(path.join(DIR, t.file));
        P = await p.evaluate(async () => { for(let i = 0; i < 600 && !window.__plP; i++){ await new Promise(r => setTimeout(r, 100)); const m = document.getElementById('scmsg'); if(m && /^⚠️ Δεν μπόρεσα|Δεν άνοιξε/.test(m.textContent)) break; }
          const o = window.__plP ? JSON.parse(window.__plP) : null; if(o) o.raw = window.__plraw; return o; });
      }catch(e){ errs.push(String(e)); }
      if(!P){ await p.goto('http://localhost:'+PORT+'/', {waitUntil: 'load'}); await new Promise(r => setTimeout(r, 1200)); }   // πάνω από 60″ = αποτυχία· νέα σελίδα για να μη μπλεχτεί με την επόμενη
      // νέα έκδοση: η τελική απόφαση είναι στο P.res· παλιά έκδοση: μάρκα/εργοστάσιο από το μοντέλο, αλλιώς το δικό της εργοστάσιο της μάρκας
      let gb = P ? (P.hit ? P.hit.b : (P.brands||[])[0] || '') : '', go = P && P.hit ? P.hit.o : (OWN[gb] || '');
      if(P && P.res){ gb = P.res.bsrc === 'mf' ? '' : P.res.b; go = P.res.o; }
      const r = {file: t.file, cond: t.cond, want: [t.brand, t.oem, t.model], got: [gb, go, P ? P.model : ''], brandOk: gb === t.brand || (t.logo === false && gb === ''), oemOk: go === t.oem, modelOk: !!P && norm(P.model) === norm(t.model),
        conf: P && P.res ? P.res.bconf+'/'+P.res.oconf : '', okFlags: P && P.ok, sec: Math.round((Date.now()-t0)/100)/10, raw: P ? P.raw : ''};
      r.both = r.brandOk && r.oemOk; res.push(r); console.log((r.both ? 'OK   ' : 'FAIL ')+t.file+'  → '+r.got.join(' | ')+'  ('+r.sec+'s)'+(r.both ? '' : '   ήθελα '+t.brand+' | '+t.oem));
    }
    if(errs.length) console.log('errors:', errs.slice(0, 3)); await p.close();
  };
  await Promise.all(Array.from({length: CONC}, work));
  res.sort((a, b) => a.file < b.file ? -1 : 1);
  const n = res.length, c = k => res.filter(r => r[k]).length, pc = k => c(k)+'/'+n+' ('+Math.round(100*c(k)/n)+'%)';
  console.log('\nΜάρκα σωστή: '+pc('brandOk')+'\nΕργοστάσιο σωστό: '+pc('oemOk')+'\nΜάρκα+εργοστάσιο: '+pc('both')+'\nΜοντέλο ακριβώς: '+pc('modelOk'));
  const hi = res.filter(r => /\/hi$/.test(r.conf)); if(hi.length) console.log('Με ένδειξη «Σίγουρο» στο εργοστάσιο: '+hi.length+'/'+n+', από αυτά σωστά '+hi.filter(r => r.oemOk).length);
  const wrong = res.filter(r => (r.got[0] && !r.brandOk) || (r.got[1] && !r.oemOk)).length; console.log('Λάθος απάντηση (όχι «δεν βρήκα»): '+wrong+'/'+n);
  const by = {}; res.forEach(r => { const k = r.cond || '-'; by[k] = by[k] || [0, 0]; by[k][1]++; if(r.both) by[k][0]++; }); console.log('Ανά συνθήκη:', Object.keys(by).map(k => k+' '+by[k][0]+'/'+by[k][1]).join(', '));
  console.log('Μέσος χρόνος: '+(res.reduce((s, r) => s+r.sec, 0)/n).toFixed(1)+'s');
  fs.writeFileSync(OUTF, JSON.stringify(res, null, 1)); await br.close(); process.exit(0);
})();
