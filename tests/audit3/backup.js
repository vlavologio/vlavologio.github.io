// Δοκιμές για το αντίγραφο ασφαλείας με πολλές φωτογραφίες (vl-v307): πολλά μικρά αρχεία, επαναφορά όλων μαζί ή ένα ένα.
// cd site && python3 -m http.server 8766   ·   NODE_PATH=<φάκελος με puppeteer-core>/node_modules node tests/audit3/backup.js
// Προαιρετικά OLD_URL=<παλιότερη έκδοση> για έλεγχο ότι η παλιά διαβάζει τα νέα αρχεία και η νέα το παλιό ενιαίο.
const {open,sleep,HIST}=require('./lib'); const fs=require('fs');
let F=0; const ok=(c,m,x)=>{ if(!c) F++; console.log((c?'PASS ':'FAIL ')+m+(c?'':' → '+JSON.stringify(x))); };
const NEW=process.env.URL_||'http://localhost:8766/', OLD=process.env.OLD_URL||'';
const mkPhotos=(T,N,pre)=>T.p.evaluate(async(N,pre)=>{ const c=document.createElement('canvas'); c.width=1280;c.height=960; const x=c.getContext('2d'); const img=x.createImageData(1280,960); for(let i=0;i<img.data.length;i++) img.data[i]=(i*7+((i>>9)*13))%251; x.putImageData(img,0,0); const d=c.toDataURL('image/jpeg',0.8);
  const db=await new Promise(r=>{ const q=indexedDB.open('vlphotos',1); q.onupgradeneeded=()=>{ const st=q.result.createObjectStore('p',{keyPath:'id'}); st.createIndex('hid','hid'); }; q.onsuccess=()=>r(q.result); });
  for(let i=0;i<N;i++) await new Promise(r=>{ const t=db.transaction('p','readwrite'); t.objectStore('p').put({id:pre+i,hid:'h1',data:d,ts:Date.now()}); t.oncomplete=r; }); return d.length; },N,pre);
const nPhotos=T=>T.p.evaluate(async()=>{ const db=await new Promise(r=>{ const q=indexedDB.open('vlphotos',1); q.onupgradeneeded=()=>{ const st=q.result.createObjectStore('p',{keyPath:'id'}); st.createIndex('hid','hid'); }; q.onsuccess=()=>r(q.result); }); return new Promise(r=>{ const q=db.transaction('p').objectStore('p').count(); q.onsuccess=()=>r(q.result); }); });
const hook=T=>T.p.evaluate(()=>{ window.__dl=[]; navigator.canShare=()=>false; const o=URL.createObjectURL; URL.createObjectURL=b=>{ window.__cur=b; return o.call(URL,b); }; const oc=HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click=function(){ if(this.download){ window.__dl.push({fn:this.download,blob:window.__cur}); return; } return oc.call(this); }; });
const grab=async(T,dir)=>{ const L=await T.p.evaluate(async()=>{ const out=[]; for(const f of window.__dl){ const b=new Uint8Array(await f.blob.arrayBuffer()); let s=''; const CH=0x8000; for(let i=0;i<b.length;i+=CH) s+=String.fromCharCode.apply(null,b.subarray(i,i+CH)); out.push({fn:f.fn,b64:btoa(s)}); } return out; }); fs.mkdirSync(dir,{recursive:true}); return L.map(f=>{ const p=dir+'/'+f.fn; fs.writeFileSync(p,Buffer.from(f.b64,'base64')); return p; }); };
(async()=>{
 const AG=[{id:'a1',d:'2027-01-05',t:'10:00',cust:'Παπαδόπουλος',tel:'6912345678'}];
 // A) few photos: one file exactly as before
 let T=await open({w:390,base:NEW,ls:{vl_hist:JSON.stringify(HIST),vl_appt:JSON.stringify(AG)}}); const br=T.br;
 await mkPhotos(T,3,'s'); await hook(T); await T.tap('#menubtn'); await T.tap('#mn_bak'); await sleep(200); await T.tap('#bakgo'); await sleep(1500);
 let fl=await grab(T,'/tmp/bk/small'); ok(fl.length===1 && /checkair-antigrafo-\d{4}-\d\d-\d\d\.json$/.test(fl[0]),'λίγες φωτογραφίες: ένα αρχείο, όπως πριν',fl);
 let d=JSON.parse(fs.readFileSync(fl[0])); ok(d.photos.length===3 && !('parts' in d) && d.hist.length===3,'ίδιο περιεχόμενο με πριν',Object.keys(d)); ok(!(await T.has('[data-bakf]')),'δεν εμφανίζεται λίστα αρχείων'); await T.ctx.close();
 // B) many photos: split
 T=await open({w:320,dark:true,base:NEW,br,ls:{vl_hist:JSON.stringify(HIST),vl_appt:JSON.stringify(AG)}});
 const plen=await mkPhotos(T,100,'b'); await hook(T); await T.tap('#menubtn'); await T.tap('#mn_bak'); await sleep(200); const t0=Date.now(); await T.tap('#bakgo');
 for(let i=0;i<60 && !(await T.has('[data-bakf]'));i++) await sleep(500); const nb=await T.p.evaluate(()=>document.querySelectorAll('[data-bakf]').length);
 console.log('  φωτογραφία',Math.round(plen/1024),'KB x100, λίστα σε',Date.now()-t0,'ms, αρχεία',nb, '|', (await T.txt('#mov')).replace(/\n+/g,' | ').slice(0,420));
 ok(nb>=3,'πολλές φωτογραφίες: πολλά αρχεία',nb); const f=await T.fit('#mov'); ok(f.over<=0&&!f.overEl.length,'η λίστα χωράει στα 320',f.overEl);
 ok(await T.lsget('vl_lastbak')==null,'δεν μετρά ως αντίγραφο πριν σωθεί το αρχείο δεδομένων');
 for(let i=0;i<nb;i++){ await T.tap('[data-bakf="'+i+'"]'); await sleep(300); if(i===0) ok(await T.lsget('vl_lastbak')>0,'μετρά μόλις σωθεί το αρχείο δεδομένων'); }
 ok(/Και τα \d+ αρχεία αποθηκεύτηκαν/.test(await T.txt('#mov')),'στο τέλος λέει ότι σώθηκαν όλα',(await T.txt('#mov')).slice(-80));
 fl=await grab(T,'/tmp/bk/big'); const sz=fl.map(p=>fs.statSync(p).size); console.log('  ',fl.map((p,i)=>p.split('/').pop()+' '+Math.round(sz[i]/1e5)/10+'MB').join(', '));
 ok(Math.max(...sz)<16e6,'κανένα αρχείο πάνω από 16 MB',sz); const m=JSON.parse(fs.readFileSync(fl[0])); ok(m.hist.length===3&&m.photos.length===0&&m.ls&&m.parts===nb-1,'το πρώτο έχει όλα τα δεδομένα, χωρίς φωτογραφίες');
 let tot=0; fl.slice(1).forEach(p=>{ tot+=JSON.parse(fs.readFileSync(p)).photos.length; }); ok(tot===100,'όλες οι 100 φωτογραφίες είναι στα αρχεία, καμία διπλή',tot);
 ok(!T.errs.length,'κανένα σφάλμα',T.errs); await T.ctx.close();
 // C) restore all files at once into an empty app (new version)
 T=await open({w:390,base:NEW,br}); await T.tap('#menubtn'); await T.tap('#mn_bak'); await sleep(200); await (await T.p.$('#bakin')).uploadFile(...fl);
 for(let i=0;i<80 && !T.dlg.length;i++) await sleep(500); await sleep(1500);
 ok(/3 επισκέψεις συνολικά, 100 φωτογραφίες/.test(T.dlg.join())&&!/⚠️/.test(T.dlg.join()),'επαναφορά όλων μαζί: 3 επισκέψεις, 100 φωτογραφίες',T.dlg); ok(await nPhotos(T)===100 && (await T.lsget('vl_appt')).length===1,'φωτογραφίες και ραντεβού στη θέση τους'); await T.ctx.close();
 // D) only the data file: warns that photo files are missing; then add them later
 T=await open({w:390,base:NEW,br}); await T.tap('#menubtn'); await T.tap('#mn_bak'); await sleep(200); await (await T.p.$('#bakin')).uploadFile(fl[0]); for(let i=0;i<20 && !T.dlg.length;i++) await sleep(300); await sleep(1200);
 ok(/αρχεία φωτογραφιών που δεν διάλεξες/.test(T.dlg.join()),'μόνο το αρχείο δεδομένων: λέει ότι λείπουν οι φωτογραφίες',T.dlg); T.dlg.length=0;
 await T.tap('#menubtn'); await T.tap('#mn_bak'); await sleep(200); await (await T.p.$('#bakin')).uploadFile(...fl.slice(1)); for(let i=0;i<80 && !T.dlg.length;i++) await sleep(500); await sleep(1500);
 ok(await nPhotos(T)===100 && (await T.lsget('vl_hist')).length===3,'οι φωτογραφίες μπαίνουν και αργότερα, χωρίς διπλές επισκέψεις',[await nPhotos(T),T.dlg]); T.dlg.length=0;
 // bad file among good
 fs.writeFileSync('/tmp/bk/asxeto.json','{"x":1}'); await T.tap('#menubtn'); await T.tap('#mn_bak'); await sleep(200); await (await T.p.$('#bakin')).uploadFile('/tmp/bk/asxeto.json'); await sleep(800); ok(/δεν είναι αντίγραφο/.test(T.dlg.join()),'άσχετο αρχείο: ίδιο μήνυμα με πριν',T.dlg); await T.ctx.close();
 if(OLD){
 // E) OLD version reads the new split files one by one (rollback / partner on old version)
 T=await open({w:390,base:OLD,br}); for(const p of fl){ T.dlg.length=0; await T.tap('#menubtn'); await T.tap('#mn_bak'); await sleep(200); await (await T.p.$('#bakin')).uploadFile(p); for(let i=0;i<60 && !T.dlg.length;i++) await sleep(500); await sleep(1500); }
 ok(await nPhotos(T)===100 && (await T.lsget('vl_hist')).length===3,'η παλιά έκδοση (v304) διαβάζει τα νέα αρχεία ένα ένα',[await nPhotos(T),T.dlg]); await T.ctx.close();
 // F) old single big backup still restores in new
 T=await open({w:390,base:OLD,br,ls:{vl_hist:JSON.stringify(HIST)}}); await mkPhotos(T,100,'o'); await hook(T); await T.tap('#menubtn'); await T.tap('#mn_bak'); await sleep(200); await T.tap('#bakgo'); for(let i=0;i<60 && !(await T.p.evaluate(()=>window.__dl.length));i++) await sleep(500);
 const of=await grab(T,'/tmp/bk/old'); console.log('  παλιό ενιαίο',Math.round(fs.statSync(of[0]).size/1e6),'MB'); await T.ctx.close();
 T=await open({w:390,base:NEW,br}); await T.tap('#menubtn'); await T.tap('#mn_bak'); await sleep(200); await (await T.p.$('#bakin')).uploadFile(of[0]); for(let i=0;i<80 && !T.dlg.length;i++) await sleep(500); await sleep(1500);
 ok(await nPhotos(T)===100 && /100 φωτογραφίες/.test(T.dlg.join()),'παλιό μεγάλο ενιαίο αντίγραφο μπαίνει στη νέα έκδοση',T.dlg); ok(!T.errs.length,'κανένα σφάλμα',T.errs); await T.ctx.close();
 } else console.log('SKIP παλιά έκδοση (δεν δόθηκε OLD_URL)');
 await br.close(); console.log(F?F+' FAIL':'ALL PASS'); process.exit(F?1:0); })();
