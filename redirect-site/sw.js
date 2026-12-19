// Γέφυρα της παλιάς διεύθυνσης: αντικαθιστά τον παλιό service worker.
// Όταν υπάρχει ίντερνετ φέρνει πάντα τη σελίδα «μετακόμισε» από το δίκτυο.
// Χωρίς ίντερνετ δίνει ό,τι είχε μείνει αποθηκευμένο από την παλιά εφαρμογή, για να μη μείνει κανείς χωρίς εργαλείο στο πεδίο.
// Δεν σβήνει τίποτα και δεν αποθηκεύει τίποτα καινούριο.
self.addEventListener("install", function(){ self.skipWaiting(); });
self.addEventListener("activate", function(e){ e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", function(e){
  if(e.request.method !== "GET" || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(fetch(e.request).catch(function(){ return caches.match(e.request, {ignoreSearch: true}).then(function(r){ return r || caches.match("index.html").then(function(i){ return i || Response.error(); }); }); }));
});
