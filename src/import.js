// ===================== Εισαγωγή πελατών από Excel =====================
// Διαβάζει .xlsx/.xlsm, .csv/.txt και λίστες HTML που σώζονται ως «.xls», ΜΕΣΑ στη συσκευή: δεν στέλνεται τίποτα πουθενά.
// Χωρίς εξωτερική βιβλιοθήκη: ένα .xlsx είναι zip με XML μέσα. Το παλιό δυαδικό .xls δεν διαβάζεται (ζητάμε «Αποθήκευση ως .xlsx»).
// Κάθε γραμμή γίνεται μία εγγραφή στο HIST με:
//   imp  = αριθμός εισαγωγής (για αναίρεση· σβήνεται μόλις ο τεχνικός πειράξει την εγγραφή, ώστε η αναίρεση να μην την αγγίζει)
//   nodt = 1 όταν το αρχείο δεν είχε ημερομηνία επίσκεψης: δεν μετράει ως επίσκεψη και δείχνει «Από Excel» αντί για ημερομηνία.
// Τα κελιά είναι ξένο κείμενο: μπαίνουν στην οθόνη ΜΟΝΟ μέσα από esc().
var IMP = null, IMP_MAXB = 10*1024*1024, IMP_MAXR = 5000, IMP_READ = 20000, IMP_MAXC = 60;
var IMP_F = [["cust","Όνομα πελάτη"],["tel","Τηλέφωνο"],["addr","Διεύθυνση"],["brand","Μάρκα"],["model","Μοντέλο"],["ser","Σειριακός"],["date","Τελευταία επίσκεψη"],["note","Σημειώσεις"],["","Να μη μπει"]];
function impErr(t){ var e = new Error(t); e.imp = t; return e; }

// ---- Αποσυμπίεση (deflate, RFC 1951): δική μας, ώστε να δουλεύει και σε παλιά κινητά ----
function impInflate(src, max){
  var out = new Uint8Array(Math.min(max, Math.max(1024, src.length*6))), op = 0, ip = 0, bb = 0, bn = 0;
  function bad(){ throw impErr("Το αρχείο είναι χαλασμένο. Άνοιξέ το στο Excel, σώσε το ξανά και δοκίμασε πάλι."); }
  function room(n){ if(op+n > max) throw impErr("Το αρχείο είναι πολύ μεγάλο."); if(op+n > out.length){ var o = new Uint8Array(Math.min(max, Math.max(out.length*2, op+n))); o.set(out); out = o; } }
  function bits(n){ while(bn < n){ if(ip >= src.length) bad(); bb |= src[ip++] << bn; bn += 8; } var v = bb & ((1<<n)-1); bb >>>= n; bn -= n; return v; }
  function tree(L){ var c = new Uint16Array(16), off = new Uint16Array(16), s = new Uint16Array(L.length), i; for(i=0;i<L.length;i++) c[L[i]]++; c[0] = 0; for(i=1;i<16;i++) off[i] = off[i-1]+c[i-1]; for(i=0;i<L.length;i++) if(L[i]) s[off[L[i]]++] = i; return {c:c, s:s}; }
  function sym(t){ var code = 0, first = 0, idx = 0; for(var l=1;l<16;l++){ code |= bits(1); var n = t.c[l]; if(code-n < first) return t.s[idx+(code-first)]; idx += n; first = (first+n)<<1; code <<= 1; } bad(); }
  var LB = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258], LE = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
  var DB = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577], DE = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
  var last = 0;
  while(!last){
    last = bits(1); var ty = bits(2), i, lt, dt;
    if(ty===0){ bb = 0; bn = 0; if(ip+4 > src.length) bad(); var n = src[ip] | src[ip+1]<<8; ip += 4; if(ip+n > src.length) bad(); room(n); out.set(src.subarray(ip, ip+n), op); op += n; ip += n; continue; }
    if(ty===3) bad();
    if(ty===1){ var f = new Uint8Array(288), g = new Uint8Array(30); for(i=0;i<288;i++) f[i] = i<144?8:i<256?9:i<280?7:8; for(i=0;i<30;i++) g[i] = 5; lt = tree(f); dt = tree(g); }
    else {
      var hl = bits(5)+257, hd2 = bits(5)+1, hc = bits(4)+4, cl = new Uint8Array(19), ord = [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15], A = new Uint8Array(hl+hd2);
      for(i=0;i<hc;i++) cl[ord[i]] = bits(3); var ct = tree(cl); i = 0;
      while(i < hl+hd2){ var s = sym(ct); if(s<16){ A[i++] = s; continue; } var p = 0, r; if(s===16){ if(!i) bad(); p = A[i-1]; r = 3+bits(2); } else r = s===17 ? 3+bits(3) : 11+bits(7); if(i+r > hl+hd2) bad(); while(r--) A[i++] = p; }
      lt = tree(A.subarray(0,hl)); dt = tree(A.subarray(hl));
    }
    for(;;){ var q = sym(lt); if(q<256){ room(1); out[op++] = q; continue; } if(q===256) break; q -= 257; if(q>28) bad(); var len = LB[q]+bits(LE[q]), d = sym(dt); if(d>29) bad(); var dist = DB[d]+bits(DE[d]); if(dist > op) bad(); room(len); for(i=0;i<len;i++,op++) out[op] = out[op-dist]; }
  }
  return out.subarray(0, op);
}
function impUtf8(b){ return new TextDecoder("utf-8").decode(b); }
function impZip(u8){
  var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), e = -1, i;
  for(i=u8.length-22; i>=0 && i>u8.length-66000; i--) if(dv.getUint32(i, true)===0x06054b50){ e = i; break; }
  if(e<0) throw impErr("Το αρχείο δεν ανοίγει. Άνοιξέ το στο Excel, σώσε το ξανά και δοκίμασε πάλι.");
  var n = dv.getUint16(e+10, true), p = dv.getUint32(e+16, true), F = {}, left = 80*1024*1024;
  for(i=0;i<n;i++){ if(p+46 > u8.length || dv.getUint32(p, true)!==0x02014b50) break;
    var nl = dv.getUint16(p+28, true), nm = impUtf8(u8.subarray(p+46, p+46+nl)); F["/"+nm.replace(/\\/g,"/").replace(/^\//,"")] = {m:dv.getUint16(p+10, true), c:dv.getUint32(p+20, true), o:dv.getUint32(p+42, true)};
    p += 46+nl+dv.getUint16(p+30, true)+dv.getUint16(p+32, true); }
  return function(name){ var f = Object.prototype.hasOwnProperty.call(F, name) ? F[name] : null; if(!f) return null;
    var s = f.o+30+dv.getUint16(f.o+26, true)+dv.getUint16(f.o+28, true), raw = u8.subarray(s, s+f.c), o = f.m===0 ? raw : f.m===8 ? impInflate(raw, left) : null;
    if(!o) throw impErr("Το αρχείο δεν ανοίγει. Σώσε το ξανά ως .xlsx."); left -= o.length; return impUtf8(o); };
}
function impXml(t){
  if(t==null) return null; if(/<!DOCTYPE|<!ENTITY/i.test(t)) throw impErr("Το αρχείο δεν είναι κανονικό Excel.");
  var d = new DOMParser().parseFromString(t.replace(/^\uFEFF/,""), "application/xml"); if(d.getElementsByTagName("parsererror").length) throw impErr("Το αρχείο είναι χαλασμένο. Σώσε το ξανά από το Excel."); return d;
}
function impEls(n, t){ return n ? n.getElementsByTagNameNS("*", t) : []; }
function impTxt(n){ var s = "", T = impEls(n, "t"); for(var i=0;i<T.length;i++) if(T[i].parentNode.localName!=="rPh") s += T[i].textContent; return s; }
function imp2(n){ return (n<10?"0":"")+n; }
function impSerial(v, d1904){ if(!(v>=1 && v<2958466)) return ""; var d = new Date(Date.UTC(1899,11,30) + (Math.floor(v)+(d1904?1462:0))*864e5); return imp2(d.getUTCDate())+"/"+imp2(d.getUTCMonth()+1)+"/"+d.getUTCFullYear(); }
function impXlsx(u8){
  var get = impZip(u8), rel = function(p){ var o = {}, L = impEls(impXml(get(p)), "Relationship"); for(var i=0;i<L.length;i++) o[L[i].getAttribute("Id")] = {t:L[i].getAttribute("Target")||"", y:L[i].getAttribute("Type")||""}; return o; };
  var wbp = "/xl/workbook.xml", R0 = rel("/_rels/.rels"); Object.keys(R0).forEach(function(k){ if(/\/officeDocument$/.test(R0[k].y)) wbp = "/"+R0[k].t.replace(/^\//,""); });
  var dir = wbp.replace(/[^\/]*$/,""), wb = impXml(get(wbp)); if(!wb){ var mt = ""; try{ mt = get("/mimetype") || ""; }catch(q){} if(/opendocument/i.test(mt)) throw impErr("Αυτό είναι αρχείο LibreOffice (.ods). Άνοιξέ το → Αρχείο → Αποθήκευση ως → «Excel 2007-365 (.xlsx)» και διάλεξε το νέο αρχείο."); throw impErr("Αυτό το αρχείο δεν είναι Excel με πελάτες."); }
  var abs = function(t){ if(t.charAt(0)==="/") return t; var a = (dir+t).split("/"), o = []; a.forEach(function(x){ if(x==="..") o.pop(); else if(x!==".") o.push(x); }); return o.join("/"); };
  var R = rel(dir+"_rels/"+wbp.slice(dir.length)+".rels"), byType = function(y){ for(var k in R) if(new RegExp("/"+y+"$").test(R[k].y)) return get(abs(R[k].t)); return null; };
  var pr = impEls(wb, "workbookPr")[0], d1904 = !!pr && /^(1|true)$/.test(pr.getAttribute("date1904")||"");
  var SS2 = [], si = impEls(impXml(byType("sharedStrings")), "si"), i; for(i=0;i<si.length;i++) SS2.push(impTxt(si[i]));
  var st = impXml(byType("styles")), fm = {}, isD = [], nf = impEls(st, "numFmt"); for(i=0;i<nf.length;i++) fm[nf[i].getAttribute("numFmtId")] = nf[i].getAttribute("formatCode")||"";
  var xfs = impEls(st, "cellXfs")[0], X = impEls(xfs, "xf"); for(i=0;i<X.length;i++){ var id = +X[i].getAttribute("numFmtId"); isD.push(fm[id]!=null ? /[dy]/i.test(fm[id].replace(/"[^"]*"|\\.|\[[^\]]*\]/g,"")) : (id>=14 && id<=17) || id===22 || (id>=27 && id<=36) || (id>=50 && id<=58)); }
  var out = [], sh = impEls(wb, "sheet");
  for(i=0;i<sh.length;i++){
    if(/hidden/i.test(sh[i].getAttribute("state")||"")) continue;
    var rid = null, at = sh[i].attributes; for(var a=0;a<at.length;a++) if(at[a].localName==="id" && at[a].prefix) rid = at[a].value;
    if(!R[rid] || !/\/worksheet$/.test(R[rid].y)) continue;
    var x = impXml(get(abs(R[rid].t))), rows = [], rr = impEls(x, "row");
    for(var j=0;j<rr.length && rows.length<=IMP_READ;j++){ var row = [], cs = impEls(rr[j], "c"), col = -1, any = false;
      for(var k=0;k<cs.length;k++){ var c = cs[k], m = /^([A-Z]+)/.exec(c.getAttribute("r")||""); if(m){ col = 0; for(var q=0;q<m[1].length;q++) col = col*26+m[1].charCodeAt(q)-64; col--; } else col++;
        if(col>=IMP_MAXC) continue; var ty = c.getAttribute("t")||"n", ve = impEls(c, "v")[0], v = ve ? ve.textContent : "";
        if(ty==="s") v = SS2[+v]||""; else if(ty==="inlineStr") v = impTxt(c); else if(ty==="e" || ty==="b") v = ""; else if(ty==="d") v = v.slice(0,10);
        else if(ty==="n" && v!=="" && !isNaN(+v)) v = isD[+(c.getAttribute("s")||0)] ? impSerial(+v, d1904) : String(+(+v).toPrecision(15));
        v = impCell(v); if(v) any = true; row[col] = v; }
      if(any) rows.push(row); }
    if(rows.length) out.push({n:sh[i].getAttribute("name")||"Φύλλο", rows:rows});
  }
  return out;
}
function impCell(v){ return String(v==null?"":v).replace(/[\u0000-\u0008\u000b-\u001f\u200b\ufeff]/g,"").replace(/[\u00a0\t]/g," ").replace(/ *\n */g,"\n").replace(/ {2,}/g," ").trim().slice(0, 1000); }

// ---- Κείμενο: CSV (; , ή tab) και λίστα HTML ----
function impDecode(u8){
  if(u8[0]===0xFF && u8[1]===0xFE) return new TextDecoder("utf-16le").decode(u8);
  if(u8[0]===0xFE && u8[1]===0xFF) return new TextDecoder("utf-16be").decode(u8);
  try{ return new TextDecoder("utf-8", {fatal:true}).decode(u8); }catch(e){ return new TextDecoder("windows-1253").decode(u8); }   // παλιό ελληνικό Excel
}
function impCsv(t){
  t = t.replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n"); var m = /^sep=(.)\n/i.exec(t), sep = m ? m[1] : null; if(m) t = t.slice(m[0].length);
  if(!sep){ var hd3 = t.slice(0,20000).replace(/"[^"]*"/g,""), best = 0; [";","\t",","].forEach(function(s){ var n = hd3.split(s).length; if(n > best){ best = n; sep = s; } }); }
  var rows = [], row = [], c = "", q = false, i, n = t.length;
  var end = function(){ row.push(impCell(c)); c = ""; }, nl = function(){ end(); if(row.some(Boolean)) rows.push(row.slice(0, IMP_MAXC)); row = []; };
  for(i=0;i<n && rows.length<=IMP_READ;i++){ var ch = t.charAt(i);
    if(q){ if(ch==='"'){ if(t.charAt(i+1)==='"'){ c += '"'; i++; } else q = false; } else c += ch; continue; }
    if(ch==='"' && !c.trim()){ q = true; c = ""; } else if(ch===sep) end(); else if(ch==="\n") nl(); else c += ch; }
  if(c || row.length) nl();
  return rows.length ? [{n:"", rows:rows}] : [];
}
function impHtmlT(t){   // DOMParser: δεν τρέχει scripts και δεν φορτώνει εικόνες
  var d = new DOMParser().parseFromString(t, "text/html"), out = [];
  [].forEach.call(d.querySelectorAll("table"), function(tb, i){ var rows = []; [].slice.call(tb.rows, 0, IMP_READ).forEach(function(r){ var L = [].slice.call(r.cells, 0, IMP_MAXC).map(function(c){ return impCell(c.textContent); }); if(L.some(Boolean)) rows.push(L); }); if(rows.length) out.push({n:"Πίνακας "+(i+1), rows:rows}); });
  return out;
}
function impParse(u8){
  if(u8[0]===0x50 && u8[1]===0x4B) return impXlsx(u8);
  if(u8[0]===0xD0 && u8[1]===0xCF) throw impErr("Αυτό είναι παλιό αρχείο Excel (.xls) ή έχει κωδικό. Άνοιξέ το στο Excel → Αρχείο → Αποθήκευση ως → «Βιβλίο εργασίας του Excel (.xlsx)», χωρίς κωδικό, και διάλεξε το νέο αρχείο.");
  if((u8[0]===0x25 && u8[1]===0x50) || (u8[0]===0xFF && u8[1]===0xD8) || u8[0]===0x89) throw impErr("Αυτό είναι PDF ή φωτογραφία. Χρειάζομαι το ίδιο το αρχείο Excel (.xlsx) ή CSV.");
  var t = impDecode(u8); if(/<table[\s>]/i.test(t)) return impHtmlT(t);
  if(/\u0000/.test(t) || /^\s*[{\[<]/.test(t)) throw impErr("Αυτό το αρχείο δεν είναι Excel ή CSV.");
  return impCsv(t);
}

// ---- Αναγνώριση στηλών ---- (προσοχή: το \b δεν δουλεύει με ελληνικά γράμματα)
function impNorm(s){ s = String(s||""); if(s.normalize) s = s.normalize("NFD").replace(/[\u0300-\u036f]/g,""); return s.toUpperCase().replace(/[^A-ZΑ-Ω0-9]+/g," ").trim(); }
var IMP_R = [
  ["", /^(Α Α|ΑΑ|A A|AA|ID|NO|NR|N)$|\b(LABEL|TYPE)$|^(LABELS|PHOTO)$|FORMATTED|PO BOX|EXTENDED/],
  ["note", /MAIL|ΑΦΜ|Α Φ Μ|ΔΟΥ|Δ Ο Υ|FAX|ΦΑΞ|ΚΩΔ|CODE$|ΕΠΟΜΕΝ|NEXT|ΓΕΝΝΗΣ|ΓΕΝΕΘΛ|BIRTH|ΕΓΚΑΤΑΣΤΑΣ|ΑΓΟΡΑΣ|ΠΑΤΡΩΝ|ΠΑΤΡΟΣ|PHONETIC|FILE AS|NICKNAME|ΨΥΚΤΙΚ|ΦΡΕΟΝ|ΦΟΡΤΙΟ|ΣΗΜΕΙΩΣ|ΠΑΡΑΤΗΡ|ΣΧΟΛΙ|NOTE|COMMENT/],
  ["tel", /ΤΗΛΕΦ|(^| )ΤΗΛ( |$)|ΚΙΝΗΤ|ΣΤΑΘΕΡ|PHONE|MOBILE|^TEL\b/],
  ["ser", /ΣΕΙΡΙΑΚ|SERIAL|^S N$|^SN$|ΑΡ[Α-Ω]* ΣΕΙΡΑΣ/],
  ["model", /ΜΟΝΤΕΛ|MODEL/],
  ["brand", /ΜΑΡΚΑ|BRAND|ΚΑΤΑΣΚΕΥΑΣΤ|MANUFACT/],
  ["addr", /ΔΙΕΥΘ|ΔΝΣΗ|ΟΔΟΣ|ΠΕΡΙΟΧ|ΠΟΛΗ|^ΤΚ$|^Τ Κ$|ΤΑΧ|ADDRESS|STREET|CITY|REGION|ZIP|POSTAL|ΔΗΜΟΣ|ΝΟΜΟΣ|ΤΟΠΟΘΕΣ|ΧΩΡΙΟ|^ΑΡΙΘΜΟΣ$|^ΑΡΙΘ$/],
  ["date", /ΗΜΕΡ|^ΗΜ( |$)|DATE|ΤΕΛΕΥΤ|ΕΠΙΣΚΕΨ|ΣΕΡΒΙΣ|SERVICE|ΣΥΝΤΗΡΗΣ/],
  ["cust", /ΠΕΛΑΤ|ΟΝΟΜΑ|ΕΠΩΝΥΜ|ΕΤΑΙΡ|ΕΠΙΧΕΙΡ|NAME|CUSTOMER|CLIENT|COMPANY/]
];
function impGuess(t){ var n = impNorm(t); if(!n) return null; for(var i=0;i<IMP_R.length;i++) if(IMP_R[i][1].test(n)) return IMP_R[i][0]; return null; }
function impDigits(v){ return String(v||"").replace(/\D/g,""); }
function impIsTel(v){ return /^[\d\s+()\-.\/,;]+$/.test(v) && /^(0030|30)?[26]\d{9}$/.test(impDigits(String(v).split(/[\/,;\n]/)[0])); }
function impDate(v){   // «24/12/2026», «24-12-26», «2026-12-24» → μεσημέρι της ημέρας, ή null
  var m = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})(?:\D|$)/.exec(v), y, mo, d; if(m){ y = +m[1]; mo = +m[2]; d = +m[3]; }
  else { m = /^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4}|\d{2})(?:\D|$)/.exec(v); if(!m) return null; d = +m[1]; mo = +m[2]; y = +m[3]; if(y<100) y += 2000; }
  var t = new Date(y, mo-1, d, 12); return t.getFullYear()===y && t.getMonth()===mo-1 && t.getDate()===d && y>=1980 && t.getTime() <= Date.now()+864e5 ? Math.min(t.getTime(), Date.now()) : null;
}
function impSheet(i){   // βρίσκει τη γραμμή με τους τίτλους και προτείνει τι είναι κάθε στήλη
  var R = IMP.sheets[i].rows, best = -1, bs = 0; IMP.si = i;
  R.slice(0,15).forEach(function(r, k){ var s = 0; r.forEach(function(c){ if(c && c.length<40 && !/\d{5}/.test(c) && impGuess(c)!==null) s++; }); if(s > bs){ bs = s; best = k; } });
  IMP.hdr = bs>=2 || (bs===1 && R[best].filter(Boolean).length===1 && R.length>best+1 && impGuess(R[best].filter(Boolean)[0])==="cust") ? best : -1; IMP.hdr0 = Math.max(0, best);   // πού είναι οι τίτλοι, για όταν ξαναμπεί το τικ
  impCols();
}
function impCols(){
  var R = IMP.sheets[IMP.si].rows, H = IMP.hdr>=0 ? R[IMP.hdr] : [], D = R.slice(IMP.hdr+1), n = 0; D.forEach(function(r){ n = Math.max(n, r.length); });
  IMP.cols = []; var hasDate = false, hasC = false;
  for(var c=0;c<n;c++){ var ex = "", tot = 0, tel = 0, dt = 0; D.forEach(function(r){ var v = r[c]; if(!v) return; if(!ex) ex = v; tot++; if(impIsTel(v)) tel++; if(impDate(v)) dt++; }); if(!tot) continue;
    var h = H[c]||"", g = h ? impGuess(h) : null;
    if(g===null) g = tel>tot*0.6 ? "tel" : h ? "note" : dt>tot*0.6 ? "date" : (!hasC && /[A-Za-zΑ-Ωα-ωά-ώ]{2}/.test(ex)) ? "cust" : "note";
    if(g==="date"){ if(hasDate || !dt) g = "note"; else hasDate = true; } if(g==="cust") hasC = true;
    IMP.cols.push({c:c, h:h, ex:ex, f:g}); }
}
function impCut(s, n){ s = String(s||""); return s.length>n ? s.slice(0,n-1)+"…" : s; }
// Μία γραμμή του αρχείου → πεδία πελάτη. Ό,τι δεν χωράει στο πεδίο του πάει στις σημειώσεις, δεν χάνεται.
function impRow(r){
  var o = {cust:[], tel:"", addr:[], brand:[], model:[], ser:[], note:[]}, ts = null;
  IMP.cols.forEach(function(k){ var v = r[k.c]; if(!v || !k.f) return; var lab = k.h ? impCut(k.h.replace(/\s+/g," "),40)+": " : "";
    if(k.f==="tel"){ var p = v.split(/[\/,;\n]/).map(function(x){ return x.trim(); }).filter(function(x){ return impDigits(x).length>=8; }), one = p[0] || (impDigits(v).length>=8 ? v : "");
      if(!o.tel && one){ o.tel = one.replace(/[^\d+()\-. ]/g,"").trim(); if(one!==v) o.note.push("Τηλ.: "+v); } else o.note.push((k.h?lab:"Τηλ.: ")+v); return; }
    if(k.f==="date"){ var t = impDate(v); if(t && !ts) ts = t; else o.note.push(lab+v); return; }
    if(k.f==="note"){ o.note.push((/ΣΗΜΕΙΩΣ|ΠΑΡΑΤΗΡ|ΣΧΟΛΙ|NOTE|COMMENT/.test(impNorm(k.h)) ? "" : lab)+v); return; }
    o[k.f].push(v.replace(/\n/g," ")); });
  var e = {cust:impCut(o.cust.join(" "),200) || o.tel, tel:impCut(o.tel,40), addr:impCut(o.addr.join(", "),300), brand:impCut(o.brand.join(" "),80), model:impCut(o.model.join(" "),80), ser:impCut(o.ser.join(" "),80), note:impCut(o.note.join("\n"),2000), ts:ts};
  return e.cust ? e : null;
}
// «Υπάρχει ήδη»: ίδιο όνομα και ΚΑΘΕ στοιχείο της γραμμής είναι ήδη γραμμένο. Αν η γραμμή έχει κάτι παραπάνω, μπαίνει.
function impKey(k, v){ return k==="tel" ? impDigits(v).replace(/^(0030|30)(?=[26]\d{9}$)/,"") : impNorm(v); }
function impIdx(I, h){ var k = "k"+impNorm(h.cust); (I[k] = I[k]||[]).push(h); }
function impDup(I, e){ return (I["k"+impNorm(e.cust)]||[]).some(function(h){
  return ["tel","addr","brand","model","ser"].every(function(k){ return !e[k] || impKey(k, h[k])===impKey(k, e[k]); }) && (!e.note || (h.note && (!h.fresh || h.note===e.note))) && (!e.ts || new Date(h.ts).toDateString()===new Date(e.ts).toDateString()); }); }
function impCalc(){
  var I = {}, R = IMP.sheets[IMP.si].rows.slice(IMP.hdr+1), res = {add:[], dup:0, bad:0, over:0}, names = {};
  HIST.forEach(function(h){ if(h) impIdx(I, h); });
  R.forEach(function(r){ var e = impRow(r); if(!e){ res.bad++; return; } if(impDup(I, e)){ res.dup++; return; } if(res.add.length>=IMP_MAXR){ res.over++; return; }
    res.add.push(e); names["k"+impNorm(e.cust)] = 1; impIdx(I, {cust:e.cust, tel:e.tel, addr:e.addr, brand:e.brand, model:e.model, ser:e.ser, note:e.note, ts:e.ts, fresh:1}); });
  res.names = Object.keys(names).length; return res;
}

// ---- Οθόνη ----
function impLast(){ var b = null, n = 0; HIST.forEach(function(h){ if(h.imp && (b===null || h.imp>b)) b = h.imp; }); if(b!==null) HIST.forEach(function(h){ if(h.imp===b) n++; }); return n ? {b:b, n:n} : null; }
function impUndoHtml(){ var l = impLast(); return l ? '<button class="mini impw" id="impundo" data-b="'+esc(l.b)+'">↩️ Αναίρεση τελευταίας εισαγωγής ('+l.n+')</button>' : ''; }
function impHtml(){
  if(!IMP) return '<div class="card impc"><b>📥 Φέρε τους πελάτες σου από Excel</b>'+
    '<div class="small">Διάλεξε το αρχείο με τη λίστα σου (.xlsx ή .csv). Θα δεις τι θα μπει <b>πριν</b> αποθηκευτεί οτιδήποτε. Το αρχείο διαβάζεται μέσα στη συσκευή και δεν στέλνεται πουθενά.</div>'+
    '<label class="mini prim scphoto impw">📂 Διάλεξε αρχείο<input type="file" id="impfile" accept=".xlsx,.xlsm,.xls,.ods,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv,text/plain" hidden></label>'+
    '<div id="impmsg" role="status"></div>'+impUndoHtml()+
    '<details class="small"><summary>Περισσότερα</summary><div>• Μία γραμμή για κάθε πελάτη ή μηχάνημα, με τίτλους στην πρώτη γραμμή (π.χ. Όνομα, Τηλέφωνο, Διεύθυνση, Μάρκα, Μοντέλο).<br>• Οι πελάτες μένουν στη συσκευή όπου κάνεις την εισαγωγή. Αν δουλεύεις με το κινητό, στείλε εκεί το αρχείο και κάν’ το από το κινητό.<br>• Αν βάλεις δύο φορές το ίδιο αρχείο, δεν διπλασιάζονται.</div></details>'+
    '<button class="mini impw" id="histlist">Πίσω στους πελάτες</button></div>';
  if(IMP.done!=null) return '<div class="card impc"><b>✅ '+(IMP.done===1?'Μπήκε 1 εγγραφή':'Μπήκαν '+IMP.done+' εγγραφές')+'</b><div class="small">Τις βρίσκεις στους πελάτες, με το σημάδι «📥 Από Excel» όσες δεν είχαν ημερομηνία.</div>'+
    '<button class="mini prim impw" id="histlist">📒 Δες τους πελάτες</button>'+impUndoHtml()+'</div>';
  var sh = IMP.sheets.length>1 ? '<label>Φύλλο<select id="impsh">'+IMP.sheets.map(function(s, i){ return '<option value="'+i+'"'+(i===IMP.si?' selected':'')+'>'+esc(impCut(s.n,40))+' ('+s.rows.length+')</option>'; }).join("")+'</select></label>' : '';
  return '<div class="card impc hform"><b class="impn">📄 '+esc(IMP.name)+'</b>'+sh+'<div id="impsum"></div>'+
    '<div class="lbl">Τι είναι κάθε στήλη</div><div class="small">Αν κάτι δεν το κατάλαβα σωστά, άλλαξέ το εδώ.</div>'+
    IMP.cols.map(function(k, i){ return '<label class="impcol"><span><b>'+esc(impCut(k.h||"Στήλη "+(k.c+1),40))+'</b><small>π.χ. '+esc(impCut(k.ex.replace(/\n/g," "),40))+'</small></span><select data-impc="'+i+'">'+IMP_F.map(function(f){ return '<option value="'+f[0]+'"'+(f[0]===k.f?' selected':'')+'>'+f[1]+'</option>'; }).join("")+'</select></label>'; }).join("")+
    '<label class="chk impchk"><input type="checkbox" id="imphdr"'+(IMP.hdr>=0?' checked':'')+'> Το αρχείο έχει γραμμή με τίτλους</label>'+
    '<button class="mini impw" id="impcancel">Άκυρο</button></div>';
}
function impSum(){
  var el = document.getElementById("impsum"); if(!el) return; var r = impCalc(), a = r.add;
  var card = function(e){ return '<div class="hcard"><b>'+esc(impCut(e.cust,80))+'</b><div class="hm">'+[e.tel&&'📞 '+esc(e.tel), e.addr&&'📍 '+esc(impCut(e.addr,80)), esc([e.brand,e.model].filter(Boolean).join(" ")), e.ser&&'S/N '+esc(e.ser), e.ts&&'🗓 '+esc(new Date(e.ts).toLocaleDateString("el-GR"))].filter(Boolean).join(" · ")+'</div>'+(e.note?'<div class="small">'+esc(impCut(e.note.replace(/\n/g," · "),110))+'</div>':'')+'</div>'; };
  var noC = !IMP.cols.some(function(k){ return k.f==="cust"; });
  el.innerHTML = (noC ? '<div class="pver warn">Διάλεξε παρακάτω ποια στήλη είναι το όνομα του πελάτη.</div>' : '')+
    (a.length ? '<div class="lbl">Έτσι θα μπουν (οι πρώτοι '+Math.min(3,a.length)+')</div>'+a.slice(0,3).map(card).join("") : '<div class="pver warn">Δεν βρήκα κάτι καινούργιο να προσθέσω.</div>')+
    '<div class="small">'+[r.dup ? (r.dup===1 ? '1 υπάρχει ήδη και δεν θα μπει ξανά' : r.dup+' υπάρχουν ήδη και δεν θα μπουν ξανά') : '', r.bad ? (r.bad===1 ? '1 γραμμή δεν έχει όνομα ή τηλέφωνο και μένει έξω' : r.bad+' γραμμές δεν έχουν όνομα ή τηλέφωνο και μένουν έξω') : '', r.over ? 'Μπαίνουν έως '+IMP_MAXR+' κάθε φορά· βάλε ξανά το ίδιο αρχείο για τις υπόλοιπες' : ''].filter(Boolean).join(".<br>")+'</div>'+
    (a.length ? '<button class="mini prim impw" id="impgo">📥 Πρόσθεσε '+r.names+(r.names===1?' πελάτη':' πελάτες')+(r.names!==a.length?' ('+a.length+' εγγραφές)':'')+'</button>' : '');
}
function impShow(){ histOpen("imp"); document.getElementById("histov").scrollTop = 0; }
function impRead(file){
  var msg = function(t){ var m = document.getElementById("impmsg"); if(m) m.innerHTML = t ? '<div class="pver warn">'+esc(t)+'</div>' : ''; };
  if(file.size > IMP_MAXB){ msg("Το αρχείο είναι πολύ μεγάλο (πάνω από 10 MB). Κράτα μόνο τη λίστα με τους πελάτες και δοκίμασε ξανά."); return; }
  var rd = new FileReader(); rd.onerror = function(){ msg("Το αρχείο δεν διαβάζεται. Κατέβασέ το πρώτα στη συσκευή."); };
  rd.onload = function(){ try{ var S2 = impParse(new Uint8Array(rd.result)).filter(function(s){ return s.rows.length; }); if(!S2.length) throw impErr("Το αρχείο είναι άδειο.");
      if(!document.getElementById("impfile")) return;   // ο χρήστης έφυγε από την οθόνη
      IMP = {name:file.name, sheets:S2}; var b = 0; S2.forEach(function(s, i){ if(s.rows.length > S2[b].rows.length) b = i; }); impSheet(b); impShow();
    }catch(x){ IMP = null; msg(x && x.imp || "Το αρχείο δεν ανοίγει. Σώσε το ξανά από το Excel ως .xlsx και δοκίμασε πάλι."); } };
  rd.readAsArrayBuffer(file);
}
function impGo(){
  var a = impCalc().add, now = Date.now(), b = now; if(!a.length) return;
  HIST = HIST.concat(a.map(function(e, i){ var h = {id:"h"+now.toString(36)+"x"+i, ts:e.ts || now-i, cust:e.cust, tel:e.tel, addr:e.addr, brand:e.brand, model:e.model, ser:e.ser, note:e.note, imp:b}; if(!e.ts) h.nodt = 1; return h; }));
  if(!histSave()) return;   // γεμάτη μνήμη: το histSave γυρνά τη λίστα όπως ήταν και το λέει
  IMP = {done:a.length}; impShow();
}
// Πελάτης από Excel που άνοιξε και σώθηκε με το χέρι: δεν τον αγγίζει πια η αναίρεση. Αν γράφτηκε δουλειά, γίνεται κανονική σημερινή επίσκεψη.
function impEdited(h){ delete h.imp; if(h.nodt && (h.fix || h.code || h.lp || h.hp || h.add || h.rec || h.lchk || h.sig || (h.items && h.items.length))){ delete h.nodt; h.ts = Date.now(); } }
// Σειρά για συντήρηση/F‑gas: η εισαγωγή μπαίνει πρώτη, ώστε να μη σβήνει την υπενθύμιση μιας δικής του επίσκεψης.
function impOrd(a, b){ return ((a.imp||a.nodt)?0:1)-((b.imp||b.nodt)?0:1) || a.ts-b.ts; }
document.addEventListener("click", function(e){
  var el = e.target.closest("#impopen,#impgo,#impcancel,#impundo"); if(!el) return;
  if(el.id==="impopen" || el.id==="impcancel"){ IMP = null; impShow(); return; }
  if(el.id==="impgo"){ el.disabled = true; impGo(); return; }
  if(el.getAttribute("data-c")!=="1"){ el.setAttribute("data-c","1"); el.textContent = "Σίγουρα; Πάτα ξανά για αναίρεση"; return; }
  var b = el.getAttribute("data-b"), n = HIST.length; HIST = HIST.filter(function(h){ return String(h.imp)!==b; }); n -= HIST.length; if(!histSave()) return;
  IMP = null; histOpen("list"); if(typeof repToast==="function") repToast("↩️ Βγήκαν "+n+" εγγραφές");
});
document.addEventListener("change", function(e){
  var t = e.target; if(!t) return;
  if(t.id==="impfile"){ if(t.files && t.files[0]) impRead(t.files[0]); t.value = ""; return; }
  if(!IMP || !IMP.sheets) return;
  if(t.id==="impsh"){ impSheet(+t.value); impShow(); return; }
  if(t.id==="imphdr"){ IMP.hdr = t.checked ? Math.max(0, IMP.hdr0||0) : -1; impCols(); impShow(); return; }
  if(t.hasAttribute("data-impc")){ var i = +t.getAttribute("data-impc"); IMP.cols[i].f = t.value;
    if(t.value==="date") IMP.cols.forEach(function(k, j){ if(j!==i && k.f==="date"){ k.f = "note"; var s = document.querySelector('[data-impc="'+j+'"]'); if(s) s.value = "note"; } });
    impSum(); }
});
