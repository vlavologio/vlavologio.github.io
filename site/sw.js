var C="vl-v307";var F=["./","index.html","manifest.json","icon.png","icon-512.png","fonts/commissioner-greek.woff2","fonts/commissioner-latin.woff2","terms.html","privacy.html","disclaimer.html","support.html","scan/zxing.min.js"];
self.addEventListener("install",function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll(F);}));self.skipWaiting();});
// Ο αναγνώστης ταμπέλας (φάκελος ocr/, ~5 MB) φυλάγεται στη μόνιμη μνήμη «vl-ocr», όχι στη μνήμη της έκδοσης:
// αλλιώς κάθε νέα έκδοση τον έσβηνε και η ταμπέλα δεν δούλευε χωρίς ίντερνετ μέχρι να ξανακατέβει.
function isOcr(u){try{var x=new URL(u);return x.origin===self.location.origin&&/\/ocr\//.test(x.pathname);}catch(e){return false;}}
// Πριν σβηστούν οι παλιές μνήμες, ό,τι έχουν από τον αναγνώστη περνά στη μόνιμη (για όσους τον είχαν ήδη κατεβάσει).
function keepOcr(names){return caches.open("vl-ocr").then(function(o){return Promise.all(names.map(function(n){return caches.open(n).then(function(c){return c.keys().then(function(K){return Promise.all(K.filter(function(r){return isOcr(r.url);}).map(function(r){return o.match(r).then(function(h){return h||c.match(r).then(function(v){if(v)return o.put(r,v);});});}));});});}));}).catch(function(){});}
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(k){var old=k.filter(function(x){return x!==C&&x!=="vl-ocr";});return keepOcr(old).then(function(){return Promise.all(old.map(function(x){return caches.delete(x);}));});}));self.clients.claim();});
self.addEventListener("fetch",function(e){if(e.request.method==="GET"&&/^https:\/\/cdn\.jsdelivr\.net\/npm\/(tesseract|@tesseract)/.test(e.request.url)){e.respondWith(caches.open("vl-ocr").then(function(c){return c.match(e.request).then(function(r){return r||fetch(e.request).then(function(n){if(n&&(n.ok||n.type==="opaque"))c.put(e.request,n.clone());return n;});});}));return;}if(e.request.method!=="GET"||new URL(e.request.url).origin!==self.location.origin||/\/vid\//.test(new URL(e.request.url).pathname))return;
// Πρώτα δίκτυο, αλλά το πολύ 2,5 δευτ.: με κακό σήμα ανοίγει από τη μνήμη και η νέα έκδοση κατεβαίνει στο παρασκήνιο.
// Το index.html δίνεται ως εφεδρικό ΜΟΝΟ όταν ζητείται σελίδα (όχι για script/εικόνες που λείπουν).
var req=e.request,nav=req.mode==="navigate";
var net=fetch(req).then(function(r){if(r&&r.ok){var cp=r.clone();caches.open(isOcr(req.url)?"vl-ocr":C).then(function(c){c.put(req,cp);});}return r;});
e.waitUntil(net.then(function(){},function(){}));
e.respondWith(caches.match(req).then(function(hit){return hit||(nav?caches.match("index.html"):undefined);}).then(function(hit){
if(!hit)return net;
return Promise.race([net.then(function(r){return r&&r.ok?r:hit;},function(){return hit;}),new Promise(function(res){setTimeout(function(){res(hit);},2500);})]);
}));});

self.addEventListener("notificationclick",function(e){e.notification.close();var u=(e.notification.data&&e.notification.data.url)||"./";e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(function(L){for(var i=0;i<L.length;i++){var c=L[i];if("focus" in c){if(c.navigate){return c.navigate(u).then(function(w){return (w||c).focus();}).catch(function(){return c.focus();});}return c.focus();}}if(self.clients.openWindow)return self.clients.openWindow(u);}));});
