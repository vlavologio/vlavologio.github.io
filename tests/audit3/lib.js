// Κοινά βοηθητικά για τις δοκιμές του φακέλου (άνοιγμα σελίδας σε προσομοίωση κινητού, πάτημα, έλεγχος ότι τίποτα δεν βγαίνει έξω από την οθόνη).
const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DAY=864e5;
exports.sleep=sleep;
exports.open = async (opt={}) => {
  const w=opt.w||390,h=opt.h||780,dark=!!opt.dark, BASE=opt.base||process.env.URL_||'http://localhost:8766/';
  const br = opt.br || await puppeteer.launch({executablePath:'/usr/bin/google-chrome', args:['--no-sandbox','--disable-gpu','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
  const ctx = await br.createBrowserContext(), p = await ctx.newPage(), errs=[], dlg=[];
  p.on('pageerror', e => errs.push('PE '+e.message)); p.on('console', m => { if(m.type()==='error') errs.push('CE '+m.text()); });
  p.on('dialog', d => { dlg.push(d.type()+': '+d.message()); (opt.dismiss?d.dismiss():d.accept(opt.promptVal)).catch(()=>{}); });
  await p.setViewport({width:w,height:h,isMobile:true,hasTouch:true,deviceScaleFactor:opt.dpr||2});
  if(opt.ua) await p.setUserAgent(opt.ua);
  const ls = Object.assign({t0:'1', vl_theme:dark?'"dark"':'"light"', vl_terms:'"2026-12-06d"', vl_welcomed:'true', vl_agseen:'true'}, opt.ls||{});
  await p.evaluateOnNewDocument((ls) => { window.__opens=[]; window.open = (u)=>{ window.__opens.push(String(u)); return null; }; if(location.protocol==='about:' || localStorage.getItem('t0')) return; for(const k in ls) localStorage.setItem(k, ls[k]); }, ls);
  await p.goto('about:blank'); await p.goto(BASE,{waitUntil:'load'}); await sleep(opt.wait||900);
  const T = {br,ctx,p,errs,dlg,BASE};
  T.tap = async s => { await p.evaluate(s => { const e = document.querySelector(s); if(!e) throw Error('missing '+s); e.click(); }, s); await sleep(120); };
  T.set = (s,v) => p.evaluate((s,v)=>{ const e=document.querySelector(s); if(!e) throw Error('missing '+s); e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true})); }, s, v);
  T.val = s => p.evaluate(s => { const e=document.querySelector(s); return e?e.value:null; }, s);
  T.has = s => p.evaluate(s => { const e=document.querySelector(s); return !!e && !e.hidden && e.getClientRects().length>0; }, s);
  T.txt = s => p.evaluate(s => (document.querySelector(s)||{}).innerText||'', s);
  T.ev = s => p.evaluate(s => window.__ev(s), s);
  T.back = async () => { await p.evaluate(()=>history.back()).catch(()=>{}); await sleep(200); };
  T.d = () => p.evaluate(()=> (history.state||{}).d||0);
  T.lsget = k => p.evaluate(k => { try{return JSON.parse(localStorage.getItem(k));}catch(x){return localStorage.getItem(k);} }, k);
  T.shot = n => p.screenshot({path:(process.env.OUT||'/tmp/checkair-shots/')+n+'.png'});
  // layout check
  T.fit = (sc) => p.evaluate(sc => { const W=document.documentElement.clientWidth, root=document.querySelector(sc||'body')||document.body, over=[], low=[], tiny=[], zoom=[];
    const vis = e => { const r=e.getBoundingClientRect(); if(!r.width||!r.height) return null; const cs=getComputedStyle(e); if(cs.visibility==='hidden'||cs.display==='none') return null; return r; };
    root.querySelectorAll('*').forEach(e => { const r=vis(e); if(!r) return;
      // horizontal overflow excluding scrollable ancestors
      if(r.right>W+1.5 || r.left<-1.5){ let a=e.parentElement, sc=false; while(a){ const o=getComputedStyle(a).overflowX; if((o==='auto'||o==='scroll'||o==='hidden') && a!==document.body && a!==document.documentElement){ sc=true; break;} a=a.parentElement; } if(!sc) over.push((e.tagName+'#'+e.id+'.'+String(e.className).slice(0,20))+' '+Math.round(r.left)+'-'+Math.round(r.right)); }
      if(e.matches('button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],label.mini')){ const t=e.type; if(t==='checkbox'||t==='radio'){ const l=e.closest('label'); const lr=l?l.getBoundingClientRect():r; if(lr.height<40) low.push('chk '+(e.id||'')+' '+Math.round(lr.height)); } else if(r.height<40 || r.width<40) low.push((e.tagName+'#'+e.id+'.'+String(e.className).slice(0,16))+' "'+(e.innerText||e.placeholder||'').trim().slice(0,14)+'" '+Math.round(r.width)+'x'+Math.round(r.height)); }
      if(e.matches('input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]),select,textarea')){ const fs=parseFloat(getComputedStyle(e).fontSize); if(fs<16) zoom.push((e.id||e.className||e.tagName)+' '+fs); }
      if(e.children.length===0 && (e.innerText||'').trim().length>3){ const fs=parseFloat(getComputedStyle(e).fontSize); if(fs<12) tiny.push(Math.round(fs*10)/10+' "'+e.innerText.trim().slice(0,18)+'"'); }
    });
    return {over: document.documentElement.scrollWidth-W, overEl:over.slice(0,8), low:low.slice(0,40), lowN:low.length, tiny:tiny.slice(0,10), tinyN:tiny.length, zoom:zoom.slice(0,12), zoomN:zoom.length}; }, sc);
  return T;
};
exports.HIST = [
  {id:'h1', ts:Date.now()-400*DAY, cust:'Παπαδόπουλος Γιώργος', tel:'6912345678', addr:'Ασκληπιού 12, Ναύπλιο', brand:'Daikin', model:'FTXM35R', ser:'J0123456', mrem:true, mint:'12', fix:'Service', ref:'R32', chg:'1,1'},
  {id:'h2', ts:Date.now()-20*DAY, cust:'Ξενοδοχείο Αμφιτρύων – Κεντρικό κτήριο με πολύ μεγάλο όνομα πελάτη', tel:'2752012345', brand:'Mitsubishi Electric', model:'PUHY-P250YNW', ser:'8K001234', code:'E6', fix:'Συμπλήρωμα φρέον', ref:'R410A', chg:'12', add:'2', lchk:'ok'},
  {id:'h3', ts:Date.now()-3*DAY, cust:'Μαρία Κ.', tel:'6970000000', brand:'Gree', model:'GWH12', fix:'Αισθητήριο', ref:'R32', chg:'0,8'}];
