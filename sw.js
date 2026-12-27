/* Service worker: aplikace funguje i bez internetu. Data se sem neukládají. */
const CACHE="ovbk-v42";
const FILES=["./","docs/enc/meta.json","docs/enc/content.bin","index.html","soukromi.html","styles.css","config.js","manifest.webmanifest","js/obsah-vychozi.js","data/obsah.js","js/obsah.js","js/vzhled.js","js/chyby.js","js/version.js","js/data.js","js/sklon.js","js/typology.js","js/xlsx.js","js/importer.js","js/import-ui.js","js/store.js","js/bio.js","js/sync.js","js/namedays.js","js/bday.js","js/views.js","js/calls.js","js/extra.js","js/market.js","js/grow.js","js/lib/qrcode.js","js/fin.js","js/fplan-tpl.js","js/fplan-graf.js","js/fplan.js","js/forms.js","js/dotaznik.js","formular.html","js/team.js","js/admin.js","js/icons.js","js/fx.js","js/ovbnews.js","img/bg-ovb.svg","js/namitky.js","js/pdfview.js","js/duvody.js","js/argumenty.js","js/navorder.js","js/cile-ikony.js","js/testmode.js","js/ur.js","js/kalk-tips.js","js/kalk.js","js/navrh.js","js/docs.js","js/mapa.js","js/guide.js","js/app.js",
  "icons/icon-192.png","icons/icon-512.png","icons/apple-touch-icon.png"];
self.addEventListener("install",e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting())); });
self.addEventListener("activate",e=>{ e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())); });
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET" || u.origin!==location.origin) return; // Graph, Google apod. jdou vždy přímo
  // síť napřed (ať jsou hned nové verze), při výpadku z cache
  const net=Promise.race([fetch(e.request), new Promise((_,rej)=>setTimeout(()=>rej(new Error("timeout")),4000))]);
  e.respondWith(net.then(r=>{ const c=r.clone(); caches.open(CACHE).then(x=>x.put(u.searchParams.has("t")? new Request(u.origin+u.pathname) : e.request,c)); return r; }).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==="navigate"?caches.match("index.html"):undefined))));
});
