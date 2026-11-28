/* Service worker: aplikace funguje i bez internetu. Data se sem neukládají. */
const CACHE="ovbk-v1";
const FILES=["./","index.html","styles.css","config.js","manifest.webmanifest","vendor/msal-browser.min.js",
  "js/data.js","js/typology.js","js/importer.js","js/store.js","js/sync.js","js/views.js","js/app.js",
  "icons/icon-192.png","icons/icon-512.png","icons/apple-touch-icon.png"];
self.addEventListener("install",e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())); });
self.addEventListener("activate",e=>{ e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())); });
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET" || u.origin!==location.origin) return; // Graph, Google apod. jdou vždy přímo
  // síť napřed (ať jsou hned nové verze), při výpadku z cache
  e.respondWith(fetch(e.request).then(r=>{ const c=r.clone(); caches.open(CACHE).then(x=>x.put(e.request,c)); return r; }).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
