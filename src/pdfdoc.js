// ===================== PDF εργαλείων (σωληνόγραμμα, υπολογισμός καναλιών) – φτιάχνεται μέσα στο κινητό =====================
// Παίρνει το σχέδιο (SVG) και τα αποτελέσματα όπως φαίνονται στην οθόνη και τα στήνει σε σελίδες A4.
function docTxt(el){ var c = el.cloneNode(true); [].slice.call(c.querySelectorAll("br")).forEach(function(b){ b.replaceWith("\n"); });
  [].slice.call(c.querySelectorAll("button,input,select,script,style,.pqfoot,.ppplus")).forEach(function(b){ b.remove(); });
  return String(c.textContent||"").replace(/[ \t]+/g," ").replace(/ *\n */g,"\n").trim(); }
function docLum(c){ var m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(c||""); if(!m) return null; if(m[4]!=null && +m[4]===0) return -1; return (0.2126*m[1] + 0.7152*m[2] + 0.0722*m[3])/255; }
// SVG της οθόνης → εικόνα (με τα χρώματα σε ανοιχτό φόντο, χωρίς τα κουμπιά +)
function docSvgImg(svg){
  return new Promise(function(res){
    if(!svg){ res(null); return; }
    var cl = svg.cloneNode(true), src = [svg].concat([].slice.call(svg.querySelectorAll("*"))), dst = [cl].concat([].slice.call(cl.querySelectorAll("*")));
    var P = ["fill","stroke","stroke-width","stroke-dasharray","stroke-linecap","stroke-linejoin","font-size","font-weight","font-family","opacity","paint-order"];
    src.forEach(function(s, i){ var d = dst[i]; if(!d) return; var cs = getComputedStyle(s);
      P.forEach(function(p){ var v = cs.getPropertyValue(p); if(v) d.style.setProperty(p, v); });
      var tag = s.tagName.toLowerCase(), f = docLum(cs.fill), st = docLum(cs.stroke);
      var keep = s.classList && s.classList.contains("pplet"); if((tag==="text" || tag==="tspan") && f!=null && f > 0.6 && !keep) d.style.fill = "#111";
      if(tag==="rect" && f!=null && f >= 0 && f < 0.35) d.style.fill = "#ffffff";
      if(st!=null && st > 0.7 && tag!=="text" && tag!=="tspan") d.style.stroke = "#4b5563"; if(keep && st!=null && st > 0.6) d.style.stroke = "#1E3A6E"; });
    [].slice.call(cl.querySelectorAll(".ppplus,.ppdash,.pphit,.pphitc")).forEach(function(n){ n.remove(); });
    cl.style.background = "none"; var vb = (cl.getAttribute("viewBox")||"0 0 340 300").split(/\s+/).map(Number), k = 3;
    cl.setAttribute("width", vb[2]*k); cl.setAttribute("height", vb[3]*k); cl.setAttribute("xmlns","http://www.w3.org/2000/svg");
    var url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(cl)], {type:"image/svg+xml"})), im = new Image();
    im.onload = function(){ URL.revokeObjectURL(url); res(im); }; im.onerror = function(){ URL.revokeObjectURL(url); res(null); }; im.src = url;
  });
}
function docPdfBlob(pages){
  var enc = new TextEncoder(), parts = [], off = 0, offs = [];
  function add(d){ var b = typeof d === "string" ? enc.encode(d) : d; parts.push(b); off += b.length; }
  function b64(u){ var bin = atob(u.split(",")[1]), a = new Uint8Array(bin.length); for(var i=0;i<bin.length;i++) a[i] = bin.charCodeAt(i); return a; }
  var n = pages.length, kids = []; for(var i=0;i<n;i++) kids.push((3 + i*3)+" 0 R");
  add("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  offs[1] = off; add("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  offs[2] = off; add("2 0 obj\n<< /Type /Pages /Kids ["+kids.join(" ")+"] /Count "+n+" >>\nendobj\n");
  pages.forEach(function(cv, i){ var pid = 3 + i*3, cid = pid + 1, iid = pid + 2, img = b64(cv.toDataURL("image/jpeg", 0.9)), cs = "q 595.28 0 0 841.89 0 0 cm /Im"+i+" Do Q";
    offs[pid] = off; add(pid+" 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im"+i+" "+iid+" 0 R >> >> /Contents "+cid+" 0 R >>\nendobj\n");
    offs[cid] = off; add(cid+" 0 obj\n<< /Length "+cs.length+" >>\nstream\n"+cs+"\nendstream\nendobj\n");
    offs[iid] = off; add(iid+" 0 obj\n<< /Type /XObject /Subtype /Image /Width "+cv.width+" /Height "+cv.height+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+img.length+" >>\nstream\n"); add(img); add("\nendstream\nendobj\n"); });
  var total = 3 + n*3, xref = off, xr = "xref\n0 "+total+"\n0000000000 65535 f \n";
  for(var k=1;k<total;k++) xr += ("0000000000"+offs[k]).slice(-10)+" 00000 n \n";
  add(xr+"trailer\n<< /Size "+total+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF");
  return new Blob(parts, {type:"application/pdf"});
}
// o = {title, info:[[ετικέτα, τιμή]], svg, from (στοιχείο με τα αποτελέσματα), foot}
function docPdf(o){
  return docSvgImg(o.svg).then(function(img){
    var W = 1240, H = 1754, M = 90, pages = [], c, x, y, t = (typeof TECH==="function" ? TECH() : {}) || {}, F = "Helvetica, Arial, 'Segoe UI', sans-serif", dt = new Date().toLocaleDateString("el-GR");
    function page(){ c = document.createElement("canvas"); c.width = W; c.height = H; x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0,0,W,H); x.textBaseline = "top"; pages.push(c); y = M; }
    function font(sz, w){ x.font = (w||"400")+" "+sz+"px "+F; }
    function wrap(txt, maxW){ var out = []; String(txt||"").split("\n").forEach(function(par){ var words = par.split(/\s+/), line = ""; if(!par.trim()){ out.push(""); return; } words.forEach(function(w){ var tst = line ? line+" "+w : w; if(x.measureText(tst).width > maxW && line){ out.push(line); line = w; } else line = tst;
        while(line.length > 1 && x.measureText(line).width > maxW){ var n = line.length - 1; while(n > 1 && x.measureText(line.slice(0, n)).width > maxW) n--; out.push(line.slice(0, n)); line = line.slice(n); }   // λέξη πιο φαρδιά από τη στήλη: κόβεται, δεν βγαίνει έξω
      }); out.push(line); }); return out; }
    function footer(){ font(19); x.fillStyle = "#8C949C"; x.textAlign = "left"; x.fillText(o.title+" · "+dt+" · σελ. "+pages.length, M, H - M + 14); x.textAlign = "right"; x.fillText("CheckAir – συμβουλευτικό, επιβεβαίωσε με το manual", W - M, H - M + 14); x.textAlign = "left"; }
    function need(h){ if(y + h > H - M - 20){ footer(); page(); } }
    function para(txt, sz, col, w){ font(sz||23, w); x.fillStyle = col||"#222"; wrap(txt, W-2*M).forEach(function(l){ need(sz*1.45||34); x.fillText(l, M, y); y += l ? (sz||23)*1.45 : 12; }); }
    function head(txt){ need(70); y += 18; font(27, "700"); x.fillStyle = "#1E3A6E"; x.fillText(txt, M, y); y += 40; x.fillStyle = "#D9E0E8"; x.fillRect(M, y, W-2*M, 2); y += 12; }
    function table(tb){ var rs = [].slice.call(tb.rows).map(function(r){ return [].slice.call(r.cells).map(function(cel){ return {t:docTxt(cel), h:cel.tagName==="TH", s:cel.colSpan||1}; }); }).filter(function(r){ return r.some(function(cel){ return cel.t; }); });
      if(!rs.length) return; var nc = Math.max.apply(0, rs.map(function(r){ return r.reduce(function(a,cel){ return a + cel.s; }, 0); })), TW = W-2*M;
      // Πλάτος στήλης από το πραγματικό πλάτος του κειμένου (όχι από το πλήθος γραμμάτων): κάθε στήλη χωράει τουλάχιστον τη μεγαλύτερη λέξη της,
      // ώστε τίτλοι και ημερομηνίες να μην πέφτουν πάνω στη διπλανή στήλη. Ο υπόλοιπος χώρος μοιράζεται ανάλογα με τη φαρδύτερη γραμμή κάθε στήλης.
      var mn = [], pf = []; for(var i=0;i<nc;i++){ mn[i] = 40; pf[i] = 40; }
      rs.forEach(function(r){ var ci = 0; r.forEach(function(cel){ if(cel.s===1){ font(cel.h?20:21, cel.h?"700":"400");
        cel.t.split(/\s+/).forEach(function(w){ if(w) mn[ci] = Math.max(mn[ci], x.measureText(w).width + 20); });
        cel.t.split("\n").forEach(function(l){ pf[ci] = Math.max(pf[ci], Math.min(TW*0.42, x.measureText(l).width + 20)); }); } ci += cel.s; }); });
      var smn = mn.reduce(function(a,b){ return a+b; }, 0), cw;
      if(smn >= TW) cw = mn.map(function(v){ return TW*v/smn; });
      else if(pf.reduce(function(a,b){ return a+b; }, 0) <= TW){ var sp = pf.reduce(function(a,b){ return a+b; }, 0); cw = pf.map(function(v){ return TW*v/sp; }); }   // χωράνε όλα σε μία γραμμή: μοιράζεται αναλογικά
      else { var ex = pf.map(function(v, k){ return Math.max(0, v - mn[k]); }), sex = ex.reduce(function(a,b){ return a+b; }, 0), left = TW - smn; cw = mn.map(function(v, k){ return v + (sex ? left*ex[k]/sex : left/nc); }); }
      rs.forEach(function(r, ri){ var ci = 0, cells = r.map(function(cel){ var w = 0; for(var k=0;k<cel.s;k++) w += cw[ci+k]||0; var cx = M + cw.slice(0,ci).reduce(function(a,b){ return a+b; }, 0); ci += cel.s; font(cel.h?20:21, cel.h?"700":"400"); return {cel:cel, x:cx, w:w, ln:wrap(cel.t, w-16)}; });
        var hgt = Math.max.apply(0, cells.map(function(z){ return z.ln.length; }))*28 + 14; need(hgt);
        if(r[0].h){ x.fillStyle = "#E8EEF5"; x.fillRect(M, y, TW, hgt); } else if(ri % 2 === 0){ x.fillStyle = "#F6F8FB"; x.fillRect(M, y, TW, hgt); }
        cells.forEach(function(z){ font(z.cel.h?20:21, z.cel.h?"700":"400"); x.fillStyle = z.cel.h ? "#1E3A6E" : "#111"; z.ln.forEach(function(l, k){ x.fillText(l, z.x + 8, y + 8 + k*28); }); });
        y += hgt; });
      y += 10; }
    function tiles(el){ var ts = [].slice.call(el.children).map(function(d){ var s = d.querySelector("small"), b = d.querySelector("b"); return {l:s?docTxt(s):"", v:b?docTxt(b):"", w:d.classList.contains("w")}; }).filter(function(z){ return z.l || z.v; });
      var col = 0, tw = (W-2*M-20)/2, rowH = 0, yy;
      ts.forEach(function(z){ var w = z.w ? W-2*M : tw; if(z.w && col){ y += rowH + 12; col = 0; rowH = 0; } font(30, "700"); var ln = wrap(z.v, w-28), hh = 46 + ln.length*38; if(col===0) need(hh); var tx = M + (col ? tw+20 : 0);
        x.fillStyle = "#F1F4F8"; x.fillRect(tx, y, w, hh); font(19); x.fillStyle = "#5B6672"; x.fillText(z.l, tx+14, y+10); font(30, "700"); x.fillStyle = "#111"; ln.forEach(function(l,k){ x.fillText(l, tx+14, y+38+k*38); });
        rowH = Math.max(rowH, hh); if(z.w || col===1){ y += rowH + 12; col = 0; rowH = 0; } else col = 1; });
      if(col) y += rowH + 12; }
    function walk(el){ [].slice.call(el.children).forEach(function(ch){
      if(/^(BUTTON|INPUT|SELECT|SCRIPT|STYLE|SVG|svg)$/.test(ch.tagName) || /pdfmsg$/.test(ch.id||"") || ch.classList.contains("pqfoot") || ch.classList.contains("ppkcd") || ch.classList.contains("pphint")) return;
      if(ch.tagName==="TABLE"){ table(ch); return; }
      if(ch.classList.contains("ppsum")){ tiles(ch); return; }
      if(ch.tagName==="DETAILS"){ var sm = ch.querySelector("summary"); if(sm) head(docTxt(sm).replace(/\s*\(αλλαγή\)$/,"")); [].slice.call(ch.children).forEach(function(k){ if(k.tagName!=="SUMMARY"){ var tmp = document.createElement("div"); tmp.appendChild(k.cloneNode(true)); walk(tmp); } }); return; }
      if(ch.classList.contains("lbl") || ch.classList.contains("pst")){ head(docTxt(ch)); return; }
      if(ch.classList.contains("pver") || ch.classList.contains("plnote")){ var tx = docTxt(ch); if(!tx) return; font(23, "700"); var ln = wrap(tx, W-2*M-30), hh = ln.length*33 + 22; need(hh);
        var bad = ch.classList.contains("bad"), mid = ch.classList.contains("mid") || ch.classList.contains("plnote"); x.fillStyle = bad ? "#FDECEC" : mid ? "#FFF6E0" : "#E7F6EC"; x.fillRect(M, y, W-2*M, hh);
        x.fillStyle = bad ? "#9B1C1C" : mid ? "#7A4B00" : "#0D4A22"; ln.forEach(function(l,k){ x.fillText(l, M+15, y+11+k*33); }); y += hh + 10; return; }
      var hasBlock = [].slice.call(ch.children).some(function(k){ return /^(DIV|TABLE|DETAILS|UL|OL|P|SECTION)$/.test(k.tagName); });
      if(hasBlock){ walk(ch); return; }
      var tx = docTxt(ch); if(tx) para(tx, ch.classList.contains("small") ? 20 : 22, ch.classList.contains("small") ? "#4B5563" : "#222");
    }); }
    page();
    // κεφαλίδα: στοιχεία τεχνικού αριστερά, τίτλος & ημερομηνία δεξιά
    var comp = t.company || "", tn = t.name || "", hy;
    font(34, "700"); x.fillStyle = "#1E3A6E"; x.fillText(comp || tn || "CheckAir", M, y);
    font(22); x.fillStyle = "#333"; hy = y + 48; [comp && tn ? tn : "", t.phone ? "Τηλ. "+t.phone : "", t.cert ? "Πιστ. F‑gas: "+t.cert : ""].filter(Boolean).forEach(function(l){ x.fillText(l, M, hy); hy += 30; });
    font(32, "700"); x.fillStyle = "#1E3A6E"; x.textAlign = "right"; x.fillText(o.title.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase(), W - M, y); font(22); x.fillStyle = "#333"; x.fillText(dt, W - M, y + 46); x.textAlign = "left";
    y = Math.max(hy, y + 86) + 10; x.fillStyle = "#1E3A6E"; x.fillRect(M, y, (W-2*M)*0.78, 8); x.fillStyle = "#E5372C"; x.fillRect(M + (W-2*M)*0.78, y, (W-2*M)*0.22, 8); y += 30;
    (o.info||[]).filter(function(r){ return r[1]; }).forEach(function(r, i){ font(23); var ln = wrap(r[1], W-2*M-300), hh = ln.length*32 + 16; need(hh); if(i%2===0){ x.fillStyle = "#F1F4F8"; x.fillRect(M, y, W-2*M, hh); }
      font(21, "700"); x.fillStyle = "#1E3A6E"; x.fillText(r[0], M+12, y+10); font(23); x.fillStyle = "#111"; ln.forEach(function(l,k){ x.fillText(l, M+300, y+8+k*32); }); y += hh; });
    y += 16;
    if(img){ var iw = img.width, ih = img.height, maxW = W-2*M, maxH = H-2*M-80, sc = Math.min(maxW/iw, maxH/ih, 1.6); if(y + ih*sc > H - M - 20){ footer(); page(); }
      x.drawImage(img, M + (maxW - iw*sc)/2, y, iw*sc, ih*sc); y += ih*sc + 16; }
    if(o.from) walk(o.from);
    if(o.foot){ y += 10; para(o.foot, 19, "#6B7280"); }
    footer();
    return docPdfBlob(pages);
  });
}
function docShare(blob, name, title, msgEl){
  var file = null; try{ file = new File([blob], name, {type:"application/pdf"}); }catch(e){}
  var say = function(t){ if(msgEl){ msgEl.textContent = t; } else if(typeof repToast==="function") repToast(t); };
  if(file && navigator.canShare && navigator.canShare({files:[file]})){ say("Διάλεξε πού θα το στείλεις (WhatsApp, Viber, Email…)."); navigator.share({files:[file], title:title}).then(function(){ say("✅ Στάλθηκε."); }, function(){}); return; }
  var u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = name; a.target = "_blank"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(u); }, 60000);
  say("Το PDF κατέβηκε («"+name+"»).");
}
function docName(pre, proj){ var p = (typeof trLatin==="function" ? trLatin(proj||"") : "").replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"").slice(0,30), d = new Date();
  return pre+(p?"_"+p:"")+"_"+d.getFullYear()+("0"+(d.getMonth()+1)).slice(-2)+("0"+d.getDate()).slice(-2)+".pdf"; }
