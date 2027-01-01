const CACHE_NAME="sukogaraz-static-v1";
self.addEventListener("install",event=>{
 event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(["/icon.svg"])).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",event=>{
 const url=new URL(event.request.url);
 if(event.request.method==="GET"&&url.origin===self.location.origin&&url.pathname==="/icon.svg"){
  event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request)));
 }
});
