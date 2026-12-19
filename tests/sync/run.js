// Αυτόματος έλεγχος του αντιγράφου cloud (src/sync.js + src/sigstore.js) με ψεύτικο Firebase.
// Δύο «συσκευές» (χωριστά προφίλ browser) μοιράζονται ένα ψεύτικο cloud που ζει εδώ στο Node και ελέγχει
// τους ίδιους κανόνες με το firestore.rules (μόνο ενεργή συνδρομή + ενεργή συσκευή γράφει).
// Οδηγίες: docs/cloud-sync.md › «Δοκιμή χωρίς Firebase».
const puppeteer = require('puppeteer-core'); const fs = require('fs');
const BASE = process.env.FB_URL || 'http://localhost:8771/', OUT = process.env.OUT || '/tmp/checkair-shots/sync-'; fs.mkdirSync(require('path').dirname(OUT), {recursive:true});
const mock = fs.readFileSync(__dirname+'/../accounts/mock.js','utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++; };
const DAY = 864e5;

// ---- ψεύτικο cloud ----
const cloud = {docs:{}, clock:Date.now(), active:true, dev:'devA', writes:0, reads:0};
function cloudOp(op, uid, a){
  const col = cloud.docs[uid] = cloud.docs[uid] || {};
  if(op==='write'){
    for(const x of a) if(!x.del && (!cloud.active || x.d.dev!==cloud.dev)) throw {code:'permission-denied'};
    for(const x of a){ cloud.writes++; if(x.del) delete col[x.id]; else { const d = JSON.parse(JSON.stringify(x.d)); if(x.ts) d.su = ++cloud.clock; if((d.j||'').length > 800000) throw {code:'invalid-argument'}; col[x.id] = d; } }
    return true;
  }
  if(op==='since'){ const L = Object.keys(col).filter(k => col[k].su && col[k].su > a).sort((x,y) => col[x].su-col[y].su).map(k => ({id:k, d:col[k]})); cloud.reads += L.length; return L; }
  if(op==='get'){ cloud.reads++; return col[a] || null; }
}
const ext = `(function(){ var fb = window.__fbMock; if(!fb) return;
  var c = function(op, uid, a){ return window.__cloud(op, uid, a).then(function(r){ if(r && r.__err) throw {code:r.__err}; return r; }); };
  fb.dataWrite = function(uid, list){ return c('write', uid, list); };
  fb.dataSince = function(uid, ms){ return c('since', uid, ms||0); };
  fb.dataGet = function(uid, id){ return c('get', uid, id); };
})();`;

async function device(br, w, dark, dev, pre){
  const ctx = await br.createBrowserContext(); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: '+e.message)); p.on('console', m => { if(m.type()==='error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push(m.text()); });
  await p.exposeFunction('__cloud', (op, uid, a) => { try{ return cloudOp(op, uid, a); }catch(e){ return {__err: e.code||'x'}; } });
  await p.setViewport({width:w, height:740, deviceScaleFactor:1, isMobile:true, hasTouch:true});
  await p.emulateMediaFeatures([{name:'prefers-color-scheme', value: dark?'dark':'light'}]);
  await p.evaluateOnNewDocument(mock); await p.evaluateOnNewDocument(ext);
  await p.evaluateOnNewDocument((dark, dev, pre) => { if(!localStorage.getItem('mock_init')){ localStorage.clear(); localStorage.setItem('mock_init','1');
    const base = {vl_terms:'"2026-12-06d"', vl_welcomed:'true', vl_agseen:'true', vl_theme:JSON.stringify(dark?'dark':'light'), ca_dev:dev};
    Object.assign(base, pre||{}); Object.keys(base).forEach(k => localStorage.setItem(k, base[k])); } }, dark, dev, pre||{});
  p.errs = errs; return p;
}
const overflow = p => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const lsj = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem(k)||'null'), k);
const idbAll = (p, db, st) => p.evaluate((db, st) => new Promise(res => { const r = indexedDB.open(db, 1); r.onupgradeneeded = () => r.result.createObjectStore(st, st==='p'?{keyPath:'id'}:undefined); r.onsuccess = () => { const out = {}; const q = r.result.transaction(st).objectStore(st).openCursor(); q.onsuccess = () => { const c = q.result; if(c){ out[c.key] = c.value; c.continue(); } else res(out); }; }; }), db, st);
const kinds = uid => { const c = cloud.docs[uid]||{}, o = {}; Object.values(c).forEach(d => { const k = d.k+(d.del?'-del':''); o[k] = (o[k]||0)+1; }); return o; };
const user = (until, dev) => JSON.stringify({users:{u_t:{email:'t@test.gr', name:'Τεχνικός', until, deviceId:dev, deviceName:'Συσκευή', disabled:false}}, me:{uid:'u_t', email:'t@test.gr', name:''}});
const sigA = 'data:image/jpeg;base64,'+'A'.repeat(30000), sigB = 'data:image/jpeg;base64,'+'B'.repeat(25000);
const bigPhoto = 'data:image/jpeg;base64,'+'Q'.repeat(1600000);   // > 2 κομμάτια των 700 KB

(async () => {
  const br = await puppeteer.launch({executablePath: process.env.CHROME || '/usr/bin/google-chrome', args:['--no-sandbox','--disable-gpu']});
  // ======== Συσκευή A (320px σκούρο): παλιός χρήστης με δεδομένα μόνο στη συσκευή ========
  const histA = [{id:'h1', ts:Date.now()-5*DAY, cust:'Παπαδόπουλος', model:'X1', sig:sigA}, {id:'h2', ts:Date.now()-3*DAY, cust:'Γεωργίου', sig:sigB}, {id:'h3', ts:Date.now()-DAY, cust:'Νικολάου'}];
  const A = await device(br, 320, true, 'devA', {mock:user(Date.now()+30*DAY, 'devA'), vl_hist:JSON.stringify(histA), vl_appt:JSON.stringify([{id:'a1', d:'2026-12-20', cust:'Παπαδόπουλος'}]), vl_notes:JSON.stringify({n1:'σημείωση A'}), vl_tech:JSON.stringify({name:'Τεχνικός'})});
  await A.goto(BASE, {waitUntil:'load'}); await sleep(500);
  await A.evaluate((big) => new Promise(res => { const r = indexedDB.open('vlphotos', 1); r.onupgradeneeded = () => { const s = r.result.createObjectStore('p', {keyPath:'id'}); s.createIndex('hid','hid'); }; r.onsuccess = () => { const t = r.result.transaction('p','readwrite'); t.objectStore('p').put({id:'ph1', hid:'h1', ts:1, data:'data:image/jpeg;base64,'+'P'.repeat(50000)}); t.objectStore('p').put({id:'ph2', hid:'h2', ts:2, data:big}); t.oncomplete = res; }; }), bigPhoto);
  await A.reload({waitUntil:'load'}); await sleep(3000);
  ok(await A.evaluate(() => !document.getElementById('accask')), 'A: account active → app open');
  ok(await A.evaluate(() => !!document.getElementById('syask')), 'A: asks once to turn on cloud backup');
  ok(await overflow(A)===0, 'A 320 dark: ask dialog no overflow'); await A.screenshot({path:OUT+'A-320dark-1-ask.png'});
  // υπογραφές ήδη έξω από το localStorage (και χωρίς cloud)
  const lsh = await lsj(A, 'vl_hist');
  ok(lsh[0].sig==='idb:h1' && lsh[1].sig==='idb:h2' && !lsh[2].sig, 'A: signatures moved out of localStorage (refs left)');
  const sigs = await idbAll(A, 'casig', 's'); ok(sigs.h1===sigA && sigs.h2===sigB, 'A: signatures safe in IndexedDB');
  ok(Object.keys(cloud.docs).length===0, 'A: nothing uploaded before the user says yes');
  await A.click('#sy_yes'); await sleep(4000);
  let k = kinds('u_t');
  ok(k.h===3 && k.p===2 && k.pd===4 && k.ls>=3, 'A: first upload → 3 visits, 2 photos (4 parts), settings '+JSON.stringify(k));
  ok(JSON.parse(cloud.docs.u_t.h_h1.j).sig===sigA, 'A: cloud visit has the real signature, not the ref');
  ok(cloud.docs.u_t['p_ph2~0'].j.length===700000 && cloud.docs.u_t['p_ph2~2'] && !cloud.docs.u_t['p_ph2~0'].su, 'A: big photo split in 700 KB parts (parts not in "changed since" query)');
  const pre = await idbAll(A, 'casafe', 'b'); ok(pre.presync && JSON.parse(pre.presync.json).hist.length===3 && JSON.parse(pre.presync.json).hist[0].sig===sigA, 'A: safety copy kept on device before first sync (with signatures)');
  // αλλαγές στη συσκευή → ανεβαίνουν μόνο οι αλλαγές
  const w0 = cloud.writes;
  await A.evaluate(() => { document.getElementById('histbtn').click(); }); await sleep(400);
  await A.evaluate(() => document.getElementById('histnew').click()); await sleep(400);
  await A.evaluate(() => { document.getElementById('hf_cust').value = 'Νέος πελάτης'; document.getElementById('histsave').click(); }); await sleep(6000);
  ok(kinds('u_t').h===4 && cloud.writes - w0 === 1, 'A: new visit → exactly 1 write ('+(cloud.writes-w0)+')');
  await A.evaluate(() => document.getElementById('histclose') && document.getElementById('histclose').click()); await sleep(300);
  await A.evaluate(() => document.getElementById('mn_acc').click()); await sleep(500);
  ok(await A.evaluate(() => /Ενημερωμένο.*4 επισκέψεις, 2 φωτογραφίες/.test(document.getElementById('sy_st').textContent)), 'A: account panel shows status');
  ok(await overflow(A)===0, 'A 320 dark: panel no overflow'); await A.screenshot({path:OUT+'A-320dark-2-panel.png'});
  // χωρίς internet: τίποτα δεν χάνεται, ανεβαίνει μετά
  await A.evaluate(() => { const m = document.getElementById('movx'); m && m.click(); });
  await A.setOfflineMode(true); await A.evaluate(() => { window.dispatchEvent(new Event('offline')); });
  await A.evaluate(() => { const n = JSON.parse(localStorage.getItem('vl_notes')); n.n2 = 'offline σημείωση'; localStorage.setItem('vl_notes', JSON.stringify(n)); });
  await A.setOfflineMode(false); await A.evaluate(() => window.dispatchEvent(new Event('online'))); await sleep(3000);
  ok(JSON.parse(cloud.docs.u_t.ls_vl_notes.j).n2==='offline σημείωση', 'A: change made offline (even outside LS.set) uploaded when back online');
  ok(A.errs.length===0, 'A: no console errors '+JSON.stringify(A.errs));

  // ======== Συσκευή B (390px ανοιχτό): μεταφορά λογαριασμού σε νέο κινητό που έχει ήδη λίγα δικά του ========
  cloud.dev = 'devB';
  const B = await device(br, 390, false, 'devB', {mock:user(Date.now()+30*DAY, 'devB'), vl_hist:JSON.stringify([{id:'hB', ts:Date.now(), cust:'Μόνο στο B'}, {id:'h3', ts:Date.now()-DAY, cust:'Νικολάου'}]), vl_notes:JSON.stringify({nb:'σημείωση B'}), vl_tech:JSON.stringify({name:'Τεχνικός', phone:'69'})});
  await B.goto(BASE, {waitUntil:'load'}); await sleep(300); await B.reload({waitUntil:'load'}); await sleep(3000);   // 1η φόρτωση: το mock διαβάζει τον χρήστη πριν μπει στη μνήμη
  ok(await B.evaluate(() => !!document.getElementById('syask')), 'B: asks');
  await B.screenshot({path:OUT+'B-390light-1-ask.png'}); ok(await overflow(B)===0, 'B 390 light: ask no overflow');
  await B.click('#sy_yes'); await sleep(6000);   // ένωση → ξαναφόρτωση
  const hB = await lsj(B, 'vl_hist'), ids = hB.map(h => h.id).sort();
  ok(JSON.stringify(ids)===JSON.stringify(['h1','h2','h3','hB',ids.find(x=>!/^h[123B]$/.test(x))].sort()) && hB.length===5, 'B: visits merged, no duplicates ('+ids.join(',')+')');
  const nB = await lsj(B, 'vl_notes'); ok(nB.n1 && nB.n2 && nB.nb, 'B: notes merged from both devices');
  ok((await lsj(B, 'vl_appt')).length===1, 'B: agenda came from cloud');
  ok((await lsj(B, 'vl_tech')).phone==='69', 'B: same setting changed on both → merged (phone kept)');
  const phB = await idbAll(B, 'vlphotos', 'p'); ok(phB.ph1 && phB.ph2 && phB.ph2.data===bigPhoto, 'B: photos downloaded and big photo re-joined exactly');
  const sB = await idbAll(B, 'casig', 's'); ok(sB.h1===sigA && hB.find(h=>h.id==='h1').sig==='idb:h1', 'B: signatures from cloud stored in IndexedDB, not localStorage');
  k = kinds('u_t'); ok(k.h===5 && JSON.parse(cloud.docs.u_t.ls_vl_notes.j).nb, 'B: its own data uploaded too '+JSON.stringify(k));
  const w1 = cloud.writes; await B.evaluate(() => __sync.run()); await sleep(3000);
  ok(cloud.writes===w1 && kinds('u_t').h===5, 'B: second sync changes nothing (no echo / duplicates)');
  ok(await B.evaluate(() => /ήρθαν από το cloud/.test((document.getElementById('copied')||{}).textContent||'')), 'B: toast after data arrived');
  // η παλιά συσκευή A δεν μπορεί πια να γράψει
  await A.evaluate(() => { localStorage.setItem('vl_notes', JSON.stringify({n1:'από την παλιά'})); __sync.run(); }); await sleep(2000);
  ok(JSON.parse(cloud.docs.u_t.ls_vl_notes.j).n1!=='από την παλιά', 'A: old device cannot overwrite cloud after transfer');
  // σβήσιμο επίσκεψης στο B → «σβησμένο» στο cloud
  await B.evaluate(() => { const h = JSON.parse(localStorage.getItem('vl_hist')).filter(x => x.id!=='hB'); localStorage.setItem('vl_hist', JSON.stringify(h)); }); await B.reload({waitUntil:'load'}); await sleep(3500);
  ok(cloud.docs.u_t.h_hB && cloud.docs.u_t.h_hB.del===true && !cloud.docs.u_t.h_hB.j, 'B: deleted visit marked deleted in cloud');
  // λήξη → εξαγωγή από το cloud
  cloud.active = false;
  await B.evaluate(() => __M.setUser('u_t', {until: Date.now()-1000})); await sleep(800); await B.evaluate(() => __acc.tick()); await sleep(400);
  ok(await B.evaluate(() => document.getElementById('accask') && document.getElementById('accask').getAttribute('data-mode')==='exp' && !!document.getElementById('ac_cexp')), 'B: expired → lock screen offers export from cloud');
  ok(await overflow(B)===0, 'B 390 light: expired screen no overflow'); await B.screenshot({path:OUT+'B-390light-2-expired.png'});
  await B.click('#ac_cexp'); await sleep(2500);
  ok(await B.evaluate(() => /Έτοιμο: 4 επισκέψεις, 2 φωτογραφίες/.test(document.getElementById('ac_cmsg').textContent)), 'B: export after expiry works ('+await B.evaluate(() => document.getElementById('ac_cmsg').textContent)+')');
  // ανανέωση → σβήσιμο αντιγράφου cloud
  cloud.active = true;
  await B.evaluate(() => __M.setUser('u_t', {until: Date.now()+30*864e5})); await sleep(1500);
  await B.evaluate(() => document.getElementById('mn_acc').click()); await sleep(500);
  await B.click('#sy_wipe'); await sleep(200); await B.click('#sy_wipe'); await sleep(1500);
  ok(Object.keys(cloud.docs.u_t).length===0, 'B: cloud copy wiped completely (incl. photo parts)');
  ok((await lsj(B, 'vl_hist')).length===4, 'B: device data untouched after wipe');
  await B.screenshot({path:OUT+'B-390light-3-wiped.png'}); ok(await overflow(B)===0, 'B 390 light: panel no overflow');
  ok(B.errs.length===0, 'B: no console errors '+JSON.stringify(B.errs));
  console.log('cloud ops: writes '+cloud.writes+', reads '+cloud.reads);
  await br.close(); console.log(fails ? fails+' FAILED' : 'ALL PASSED'); process.exit(fails?1:0);
})();
