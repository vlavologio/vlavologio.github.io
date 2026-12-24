// Αυτόματος έλεγχος της οθόνης λογαριασμών (320px σκούρο, 390px ανοιχτό) με ψεύτικο Firebase (mock.js).
// Οδηγίες: docs/logariasmoi.md › «Δοκιμή χωρίς Firebase».
const puppeteer = require('puppeteer-core'); const fs = require('fs');
const BASE = process.env.FB_URL || 'http://localhost:8771/', OUT = process.env.OUT || '/tmp/checkair-shots/'; fs.mkdirSync(OUT, {recursive:true});
const mock = fs.readFileSync(__dirname+'/mock.js','utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++; };
async function page(br, w, dark, preLS){
  const ctx = await br.createBrowserContext(); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: '+e.message)); p.on('console', m => { if(m.type()==='error') errs.push(m.text()); });
  await p.setViewport({width:w, height:740, deviceScaleFactor:1, isMobile:true, hasTouch:true});
  await p.emulateMediaFeatures([{name:'prefers-color-scheme', value: dark?'dark':'light'}]);
  await p.evaluateOnNewDocument(mock); 
  await p.evaluateOnNewDocument((dark, pre) => { if(!localStorage.getItem('mock_init')){ localStorage.clear(); localStorage.setItem('mock_init','1'); localStorage.setItem('vl_terms','"2026-12-24a"'); localStorage.setItem('vl_welcomed','true'); localStorage.setItem('vl_agseen','true'); localStorage.setItem('ca_sync', JSON.stringify({uid:'u_tech', on:false}));  /* αντίγραφο cloud: δοκιμάζεται χωριστά (tests/sync) */ localStorage.setItem('vl_theme', JSON.stringify(dark?'dark':'light')); Object.keys(pre||{}).forEach(k => localStorage.setItem(k, pre[k])); } }, dark, preLS||{});
  p.errs = errs; return p;
}
const overflow = p => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const mode = p => p.evaluate(() => { const d = document.getElementById('accask'); return d ? d.getAttribute('data-mode') : null; });
(async () => {
  const br = await puppeteer.launch({executablePath: process.env.CHROME || '/usr/bin/google-chrome', args:['--no-sandbox','--disable-gpu']});
  for (const [w, dark] of [[320, true], [390, false]]) {
    const tag = w+(dark?'dark':'light');
    const p = await page(br, w, dark);
    await p.goto(BASE, {waitUntil:'load'}); await sleep(2500);
    ok(await mode(p)==='out', tag+' login screen shown without account');
    ok(await overflow(p)===0, tag+' login no overflow'); await p.screenshot({path:OUT+tag+'-1-login.png'});
    await p.click('#ac_tosignup'); await sleep(200); ok(await mode(p)==='signup', tag+' signup screen');
    await p.type('#ac_n','Γιώργος Τεστ'); await p.type('#ac_e','tech@test.gr'); await p.type('#ac_p','goodpass1');
    await p.click('#ac_signup'); await sleep(300);
    ok(await mode(p)==='signup', tag+' still on signup without the tick'); ok(await overflow(p)===0, tag+' signup with tick line no overflow'); await p.screenshot({path:OUT+tag+'-1b-signup.png'});
    await p.click('#ac_pro'); await p.click('#ac_signup'); await sleep(800);
    ok(await mode(p)==='pending', tag+' after signup → pending'); ok(await overflow(p)===0, tag+' pending no overflow'); await p.screenshot({path:OUT+tag+'-2-pending.png', fullPage:false});
    const created = await p.evaluate(() => __M.calls.filter(c => c[0]==='createMe'));
    ok(created.length===1 && created[0][1].name==='Γιώργος Τεστ', tag+' user doc created once with name');
    // owner activates for 30 days
    await p.evaluate(() => __M.setUser('u_tech', {until: Date.now()+30*864e5})); await sleep(600);
    ok(await mode(p)===null, tag+' activated → app opens');
    ok(await p.evaluate(() => !!__M.users.u_tech.deviceId && __M.users.u_tech.deviceId===localStorage.getItem('ca_dev')), tag+' device claimed');
    // 5 days left → banner
    await p.evaluate(() => __M.setUser('u_tech', {until: Date.now()+5*864e5})); await sleep(300); await p.evaluate(() => __acc.bar());
    ok(await p.evaluate(() => !!document.getElementById('accbar') && /5 ημέρες/.test(document.getElementById('accbar').textContent)), tag+' 7-day reminder bar');
    ok(await overflow(p)===0, tag+' bar no overflow'); await p.screenshot({path:OUT+tag+'-3-bar.png'});
    await p.evaluate(() => __M.setUser('u_tech', {until: Date.now()+3*3600e3})); await sleep(300); await p.evaluate(() => { sessionStorage.clear(); __acc.bar(); });
    ok(await p.evaluate(() => document.getElementById('accbar').classList.contains('acurgent') && /σήμερα|αύριο/.test(document.getElementById('accbar').textContent)), tag+' last-day urgent bar');
    // account panel
    await p.evaluate(() => { document.getElementById('accbar') && document.getElementById('accbar').remove(); document.getElementById('mn_acc').click(); });
    await sleep(300); ok(await p.evaluate(() => /Ενεργός έως/.test(document.getElementById('mov').textContent)), tag+' account panel'); ok(await overflow(p)===0, tag+' panel no overflow');
    await p.screenshot({path:OUT+tag+'-4-panel.png'}); await p.evaluate(() => __acc.close());
    // offline expiry: server unreachable; cached date passes → lock within tick
    await p.setOfflineMode(true);
    await p.evaluate(() => { var a = __acc.get(); a.until = Date.now()+1500; __acc.set(a); });
    await sleep(2000); await p.evaluate(() => __acc.tick());
    ok(await mode(p)==='exp', tag+' offline: locks right at expiry'); ok(await p.evaluate(() => !!document.getElementById('ac_export')), tag+' expired: export button');
    ok(await overflow(p)===0, tag+' exp no overflow'); await p.screenshot({path:OUT+tag+'-5-expired.png'});
    // reload offline still locked
    await p.setOfflineMode(false); await p.evaluate(()=>localStorage.setItem('mockdown','1')); await p.reload({waitUntil:'load'}).catch(()=>{}); await sleep(2500);  ok(await mode(p)==='exp', tag+' still locked after reload');
    await p.evaluate(()=>localStorage.removeItem('mockdown')); await p.reload({waitUntil:'load'}); await sleep(1500);
    // renew → unlock
    await p.evaluate(() => __M.setUser('u_tech', {until: Date.now()+365*864e5})); await sleep(2500);
    ok(await mode(p)===null, tag+' renewed → unlocks live');
    // transfer: another device took over → this one kicked
    await p.evaluate(() => __M.setUser('u_tech', {deviceId:'other-device-123', deviceName:'iPhone · Safari'})); await sleep(600);
    ok(await mode(p)==='out' && await p.evaluate(() => /μεταφέρθηκε/.test(document.getElementById('accask').textContent)), tag+' old device logged out after transfer');
    await p.screenshot({path:OUT+tag+'-6-kicked.png'});
    // log in again here → moved → transfer with code
    await p.type('#ac_p','goodpass1'); await p.click('#ac_login'); await sleep(800);
    ok(await mode(p)==='moved', tag+' login on second device → "move here?"'); ok(await overflow(p)===0, tag+' moved no overflow'); await p.screenshot({path:OUT+tag+'-7-moved.png'});
    await p.click('#ac_xsend'); await sleep(400); ok(await mode(p)==='xfer', tag+' code screen');
    await p.type('#ac_x','000000'); await p.click('#ac_xok'); await sleep(300);
    ok(await p.evaluate(() => /Λάθος/.test(document.getElementById('ac_msg').textContent)), tag+' wrong code rejected');
    await p.evaluate(() => document.getElementById('ac_x').value=''); await p.type('#ac_x','123456'); await p.click('#ac_xok'); await sleep(800);
    ok(await mode(p)===null, tag+' right code → app opens on this device');
    await p.screenshot({path:OUT+tag+'-8-xfer-ok.png'});
    // admin
    await p.evaluate(() => { __M.admins.u_tech = 1; var a = __acc.get(); a.admin = true; __acc.set(a); __M.users.u_other = {email:'other@test.gr', name:'Άλλος', until:0, deviceId:'', deviceName:'', disabled:false}; document.getElementById('mn_acc').click(); });
    await sleep(200); await p.click('#ac_admin'); await sleep(500);
    ok(await p.evaluate(() => document.querySelectorAll('.adrow').length===2), tag+' admin lists accounts');
    ok(await overflow(p)===0, tag+' admin no overflow'); await p.screenshot({path:OUT+tag+'-9-admin.png'});
    await p.evaluate(() => document.querySelector('.adrow[data-uid="u_other"] [data-ad="y1"]').click()); await sleep(300);
    const up = await p.evaluate(() => __M.users.u_other.until);
    ok(up > Date.now()+360*864e5 && new Date(up).getHours()===23, tag+' admin +1 year sets end-of-day date');
    ok(p.errs.length===0, tag+' no console errors '+JSON.stringify(p.errs));
    await p.close();
  }
  // legacy build sanity in separate port
  const p = await page(br, 320, true); await p.goto((process.env.LEGACY_URL || 'http://localhost:8772/'), {waitUntil:'load'}); await sleep(2000);
  ok(await p.evaluate(() => { const h = document.documentElement.innerHTML; return h.includes('var ACC_SHARED = "fabccdae"') && !h.includes('function fbLoad'); }), 'legacy build keeps old shared-code access');
  ok(p.errs.length===0, 'legacy no console errors '+JSON.stringify(p.errs));
  await br.close(); console.log(fails ? fails+' FAILED' : 'ALL PASSED'); process.exit(fails?1:0);
})();
