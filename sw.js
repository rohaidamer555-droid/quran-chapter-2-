// Offline support: the page, data and fonts live in 'baq-shell'; audio in 'baq-audio-v1'.
const SHELL='baq-shell';
const CORE=['./','index.html','baqarah.json','tr.json','amiri-quran.woff2','amiri-bold-ar.woff2','amiri-bold-lat.woff2','icon-180.png','icon-192.png','manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);if(req.method!=='GET'||url.origin!==location.origin)return;
  const isAudio=/\.mp3$/.test(url.pathname);
  if(isAudio){
    // audio: from the phone if saved, else download and keep it
    e.respondWith(caches.match(req,{ignoreSearch:true}).then(hit=>hit||fetch(req).then(r=>{if(r.ok&&r.status===200){const cp=r.clone();caches.open('baq-audio-v1').then(c=>c.put(req,cp))}return r})));
    return;
  }
  if(url.pathname==='/namaz.js'||url.pathname==='/plan.js'){
    // the code of the daily plan, shared with the My Quran home page: fresh when online, saved copy when offline
    e.respondWith(fetch(req).then(r=>{if(r.ok&&r.status===200){const cp=r.clone();caches.open(SHELL).then(c=>c.put(url.pathname,cp))}return r}).catch(()=>caches.match(url.pathname).then(hit=>hit||Response.error())));
    return;
  }
  if(req.mode==='navigate'){
    // the page itself: fresh when online, saved copy when offline
    e.respondWith(fetch(req).then(r=>{if(r.ok&&r.status===200){const cp=r.clone();caches.open(SHELL).then(c=>c.put(req,cp))}return r}).catch(()=>caches.match(req,{ignoreSearch:true}).then(hit=>hit||caches.match('index.html'))));
    return;
  }
  // page/data/fonts: show saved copy at once, refresh it in the background when online
  e.respondWith(caches.match(req,{ignoreSearch:true}).then(hit=>{
    const net=fetch(req).then(r=>{if(r.ok&&r.status===200){const cp=r.clone();caches.open(SHELL).then(c=>c.put(req,cp))}return r}).catch(()=>hit||(req.mode==='navigate'?caches.match('index.html'):Response.error()));
    return hit||net;
  }));
});
