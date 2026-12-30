// Δοκιμές για τα υπόλοιπα των ελέγχων 27/12 (vl-v306): ραντεβού → επίσκεψη, γεμάτη μνήμη, υπόδειξη iPhone, .ods, ημερολόγιο συντηρήσεων, πλήκτρο Tab, Κυριακή.
// cd site && python3 -m http.server 8766   ·   NODE_PATH=<φάκελος με puppeteer-core>/node_modules node tests/audit3/run2.js
// Το αρχείο .ods φτιάχνεται με: soffice --headless --convert-to ods (αν λείπει, η δοκιμή του παραλείπεται).
const {open,sleep,HIST}=require('./lib'); const DAY=864e5, fs=require('fs'), puppeteer=require('puppeteer-core');
const BASE=process.env.URL_||'http://localhost:8766/', IMP=process.env.IMP||'/tmp/imp/';
let F=0; const ok=(c,m,x)=>{ if(!c) F++; console.log((c?'PASS ':'FAIL ')+m+(c?'':' → '+JSON.stringify(x))); };
const iso=d=>{ const p=n=>('0'+n).slice(-2); return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); };
const today=iso(new Date());
const AG=[{id:'a1',d:today,t:'10:00',cust:'Παπαδόπουλος Γιώργος',tel:'6912345678',note:'Service'},{id:'a2',d:today,t:'12:00',cust:'Άλλος',tel:'6900000002'}];
(async()=>{
 let T=await open({w:390,base:BASE,ls:{vl_hist:JSON.stringify(HIST),vl_appt:JSON.stringify(AG)}}); const p=T.p, br=T.br;
 const ag=async id=>(await T.lsget('vl_appt')).filter(a=>a.id===id)[0];
 // 1 appointment -> visit
 await T.tap('#nav_ag'); await T.tap('[data-agid="a1"]'); await sleep(200); await T.tap('#agvisit'); await sleep(300);
 ok(await T.val('#hf_cust')==='Παπαδόπουλος Γιώργος','ραντεβού → φόρμα επίσκεψης προσυμπληρωμένη');
 ok(!(await ag('a1')).done,'το ραντεβού ΔΕΝ είναι «έγινε» πριν αποθηκευτεί η επίσκεψη',await ag('a1'));
 await T.back(); await sleep(300); ok(!(await ag('a1')).done,'έφυγα χωρίς αποθήκευση: το ραντεβού μένει ανοιχτό');
 ok(!(await T.lsget('ca_draft')||[]).length,'και δεν έμεινε πρόχειρο χωρίς να γράψω κάτι',await T.lsget('ca_draft'));
 await T.tap('#nav_ag'); await T.tap('[data-agid="a1"]'); await sleep(200); await T.tap('#agvisit'); await sleep(300); await T.set('#hf_fix','Καθαρισμός'); await sleep(600);
 await p.reload({waitUntil:'load'}); await sleep(900); ok(!(await ag('a1')).done,'έκλεισε η εφαρμογή στη μέση: ραντεβού ανοιχτό');
 await T.tap('#histbtn'); await T.tap('#histnew'); await sleep(300); ok(await T.val('#hf_fix')==='Καθαρισμός','το πρόχειρο της επίσκεψης συνεχίζει',await T.val('#hf_fix'));
 const n0=(await T.lsget('vl_hist')).length; await T.tap('#histsave'); await sleep(300);
 ok((await T.lsget('vl_hist')).length===n0+1,'η επίσκεψη αποθηκεύτηκε'); ok((await ag('a1')).done===true && !('vpid' in await ag('a1')),'τώρα το ραντεβού είναι «έγινε»',await ag('a1')); ok(!(await ag('a2')).done,'το άλλο ραντεβού δεν πειράχτηκε');
 ok(!T.errs.length,'κανένα σφάλμα',T.errs.splice(0)); await T.ctx.close();
 // 2 storage full draft message
 T=await open({w:390,br,base:BASE,ls:{vl_hist:JSON.stringify(HIST)}});
 await T.tap('#histbtn'); await T.tap('#histnew'); await sleep(200);
 await T.p.evaluate(()=>{ let s='x'.repeat(1024*1024), n=0; try{ for(;;){ localStorage.setItem('junk'+n, s); n++; } }catch(e){} s='x'.repeat(1024); try{ for(let i=0;;i++) localStorage.setItem('junks'+i, s); }catch(e){} let t='x'.repeat(16); try{ for(let i=0;;i++) localStorage.setItem('junkt'+i, t); }catch(e){} });
 await T.set('#hf_cust','Γεμάτη μνήμη δοκιμή με αρκετό κείμενο'); await sleep(700); await T.back(); await sleep(300);
 const toast=await T.p.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>e.children.length===0 && /πρόχειρο/.test(e.textContent)).map(e=>e.textContent).join('|'));
 ok(/ΔΕΝ κρατήθηκε/.test(toast),'γεμάτη μνήμη: λέει ότι το πρόχειρο δεν κρατήθηκε',[toast,T.dlg]); await T.ctx.close();
 // 3 iOS hint
 T=await open({w:320,dark:true,br,base:BASE,ua:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'});
 const hint=await T.txt('.ioshint'); ok(/χωριστά δεδομένα/.test(hint),'iPhone: η υπόδειξη λέει για χωριστά δεδομένα',hint);
 const r=await T.p.evaluate(()=>{ const b=document.querySelector('.ioshint').getBoundingClientRect(); return [Math.round(b.left),Math.round(b.right),Math.round(b.height),document.documentElement.scrollWidth]; }); ok(r[0]>=0&&r[1]<=320&&r[3]===320&&r[2]<200,'χωράει στα 320px',r); 
 await T.tap('.ioshint button'); await T.tap('#menubtn'); await T.tap('#mn_install'); await sleep(200); ok(/χωριστά/.test(await T.txt('#mov')),'και στις οδηγίες εγκατάστασης'); const f=await T.fit('#mov'); ok(f.over<=0&&!f.overEl.length,'οδηγίες χωράνε στα 320',f.overEl);  await T.ctx.close();
 // 4 .ods
 T=await open({w:390,br,base:BASE,ls:{vl_hist:JSON.stringify(HIST)}}); await T.tap('#histbtn'); await T.tap('#impopen'); await sleep(200);
 if(fs.existsSync(IMP+'typiko.ods')){ await (await T.p.$('#impfile')).uploadFile(IMP+'typiko.ods'); await sleep(800); const it=await T.txt('#histov'); ok(/LibreOffice/.test(it),'αρχείο .ods: καθαρό μήνυμα',it.slice(0,200)); } else console.log('SKIP .ods (δεν υπάρχει αρχείο)');
 await (await T.p.$('#impfile')).uploadFile(IMP+'typiko.xlsx'); await sleep(800); ok(!/LibreOffice|δεν είναι Excel/.test(await T.txt('#histov')),'κανονικό xlsx διαβάζεται όπως πριν'); await T.ctx.close();
 // 5 ics
 const H=[{id:'m1',ts:Date.now()-500*DAY,cust:'Ληγμένος',brand:'Daikin',mrem:true,mint:'12'},{id:'m2',ts:Date.now()-100*DAY,cust:'Κανονικός',brand:'LG',mrem:true,mint:'12'}];
 T=await open({w:390,br,base:BASE,ls:{vl_hist:JSON.stringify(H)}});
 await T.tap('#histbtn'); await T.tap('#htab_m'); await sleep(200);
 const ics=await T.p.evaluate(async()=>{ let got=null; const o=URL.createObjectURL; URL.createObjectURL=b=>{ got=b; return o.call(URL,b); }; navigator.canShare=()=>false; document.querySelector('#mtics').click(); await new Promise(r=>setTimeout(r,300)); return got?await got.text():''; });
 const evs=ics.split('BEGIN:VEVENT').slice(1).map(e=>({s:(e.match(/SUMMARY:(.*)/)||[])[1], d:(e.match(/DTSTART;VALUE=DATE:(\d+)/)||[])[1], r:/RRULE/.test(e)}));
 const ymd=d=>d.getFullYear()+('0'+(d.getMonth()+1)).slice(-2)+('0'+d.getDate()).slice(-2); const due1=new Date(H[0].ts); const nx=new Date(due1); nx.setFullYear(nx.getFullYear()+2); const due2=new Date(H[1].ts); due2.setFullYear(due2.getFullYear()+1);
 console.log('  ', JSON.stringify(evs));
 ok(evs.length===3,'ημερολόγιο: 3 εγγραφές (ληγμένη σήμερα, η σειρά της, η κανονική)',evs.length);
 ok(evs.some(e=>/έχει λήξει/.test(e.s)&&e.d===ymd(new Date())&&!e.r),'η ληγμένη έχει μία υπενθύμιση σήμερα, χωρίς επανάληψη');
 ok(evs.some(e=>/Ληγμένος/.test(e.s)&&e.r&&e.d===ymd(nx)),'η επανάληψή της μένει στην πραγματική ημερομηνία',[ymd(nx)]);
 ok(evs.some(e=>/Κανονικός/.test(e.s)&&e.r&&e.d===ymd(due2)),'η κανονική δεν άλλαξε',[ymd(due2)]);
 ok(!T.errs.length,'κανένα σφάλμα',T.errs); await T.ctx.close();

 // 6 πλήκτρο Tab σε υπολογιστή, 7 Κυριακή
 const p2=n=>('0'+n).slice(-2);
 const mk=async(base,ls,pre)=>{ const ctx=await br.createBrowserContext(), p=await ctx.newPage(); await p.setViewport({width:1366,height:800}); p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message));
  if(pre) await p.evaluateOnNewDocument(pre);
  await p.evaluateOnNewDocument(ls=>{ if(location.protocol==='about:'||localStorage.getItem('t0')) return; Object.assign(ls,{t0:'1',vl_terms:'"2026-12-06d"',vl_welcomed:'true',vl_agseen:'true'}); for(const k in ls) localStorage.setItem(k,ls[k]); }, ls);
  await p.goto('about:blank'); await p.goto(base,{waitUntil:'load'}); await sleep(700); p.ctx=ctx; return p; };
 for(const [tag,base] of [['new',BASE]]){
  const p=await mk(base,{vl_hist:JSON.stringify(HIST)});
  const walk=async(n,sel,extra)=>{ let out=0, seen=new Set(); for(let i=0;i<n;i++){ await p.keyboard.press('Tab'); const r=await p.evaluate((sel,extra)=>{ const a=document.activeElement; if(!a||a===document.body) return 'body'; return (a.closest(sel)||(extra&&a.closest(extra)))?'in:'+(a.id||a.className||a.tagName):'OUT:'+(a.id||a.className||a.tagName); },sel,extra); if(r.startsWith('OUT')||r==='body') out++; seen.add(r); } return {out,n:seen.size}; };
  const cases=[['Πελάτες','#histbtn','#histov','#bnav'],['Μενού','#menubtn','#hmenu'],['Αναφορά',null,'#repdlg'],['Οδηγίες',null,'#mov']];
  for(const [name,btn,sel,extra] of cases){ await p.goto(base,{waitUntil:'load'}); await sleep(600);
   if(name==='Αναφορά'){ await p.click('#menubtn'); await p.evaluate(()=>document.querySelector('#repgen').click()); } else if(name==='Οδηγίες'){ await p.click('#menubtn'); await p.evaluate(()=>document.querySelector('#mn_help').click()); } else await p.click(btn); await sleep(300);
   const r=await walk(60,sel,extra); const r2=await (async()=>{ let out=0; for(let i=0;i<30;i++){ await p.keyboard.down('Shift'); await p.keyboard.press('Tab'); await p.keyboard.up('Shift'); if(await p.evaluate((sel,extra)=>{ const a=document.activeElement; return !(a.closest(sel)||(extra&&a.closest(extra))); },sel,extra)) out++; } return out; })();
   if(tag==='new') ok(r.out===0&&r2===0&&r.n>1,'Tab μένει μέσα: '+name+' ('+r.n+' στοιχεία)',[r,r2]); else console.log('  old',name,'έξω:',r.out,'/60'); }
  // no overlay: Tab works normally through the page
  await p.goto(base,{waitUntil:'load'}); await sleep(600); const s=new Set(); for(let i=0;i<15;i++){ await p.keyboard.press('Tab'); s.add(await p.evaluate(()=>document.activeElement.id||document.activeElement.className)); }
  if(tag==='new'){ ok(s.size>8,'χωρίς ανοιχτό παράθυρο το Tab δουλεύει όπως πριν',[...s]); ok(!p.errs.length,'κανένα σφάλμα',p.errs); }
  await p.ctx.close(); }
 // Sunday default week
 const sun=new Date(); sun.setDate(sun.getDate()+((7-sun.getDay())%7)); sun.setHours(11,0,0,0); const ts=sun.getTime(); const d0=iso(sun), mon=new Date(sun); mon.setDate(mon.getDate()-6); const nextMon=new Date(sun); nextMon.setDate(nextMon.getDate()+1);
 const fake=`(function(){ var RD=Date, off=${ts}-RD.now(); function D(a,b,c,d,e,f,g){ if(!(this instanceof D)) return new RD(RD.now()+off).toString(); var n=arguments.length; return n===0?new RD(RD.now()+off):n===1?new RD(a):new RD(a,b,c||1,d||0,e||0,f||0,g||0); } D.prototype=RD.prototype; D.now=function(){ return RD.now()+off; }; D.UTC=RD.UTC; D.parse=RD.parse; window.Date=D; })();`;
 for(const [name,ag,want] of [['Κυριακή με ραντεβού σήμερα',[{id:'s1',d:d0,t:'12:00',cust:'Κυριακάτικος',tel:'6900000000'}],iso(mon)],['Κυριακή χωρίς ραντεβού',[],iso(nextMon)],['Κυριακή με ραντεβού που έγινε',[{id:'s1',d:d0,t:'09:00',cust:'Έγινε',done:true}],iso(nextMon)]]){
  const p=await mk(BASE,{vl_appt:JSON.stringify(ag)},fake); await p.click('#nav_ag'); await sleep(300); const cur=await p.evaluate(()=>!!document.querySelector('#histov .agtoday')); ok(cur===(want===iso(mon)),name+': '+(want===iso(mon)?'μένει στην τρέχουσα εβδομάδα':'δείχνει την επόμενη'),cur);
  if(ag.length&&!ag[0].done){ ok(/Κυριακάτικος/.test(await p.evaluate(()=>document.querySelector('#histov').innerText)),'το σημερινό ραντεβού φαίνεται με το που ανοίγει η ατζέντα'); }
  ok(!p.errs.length,'κανένα σφάλμα',p.errs); await p.ctx.close(); }
 await br.close(); console.log(F?F+' FAIL':'ALL PASS'); process.exit(F?1:0); })();
