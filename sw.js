const C='taxelea-v8', F=['./','index.html','app.js','manifest.webmanifest','icon192.png','icon512.png','lib/jszip.min.js','lib/pdf.min.js','lib/pdf.worker.min.js','lib/purify.min.js','lib/display.woff2'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
// newest version when online, saved copy when offline
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!='GET'||new URL(r.url).origin!=location.origin)return;
  e.respondWith(fetch(r).then(n=>{if(n.ok){const copy=n.clone();caches.open(C).then(c=>c.put(r,copy))}return n}).catch(()=>caches.match(r,{ignoreSearch:true})))});
