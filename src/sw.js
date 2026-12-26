// Proteo: la app abre al instante y sin conexión muestra la última versión; nunca guarda vídeo ni datos del servidor
const C='proteo-v19',BASE=['./','index.html','manifest.webmanifest','icon.svg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(BASE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
 if(u.pathname.startsWith('/_proteo_/'))return;
 if(u.origin===location.origin&&!/\.(m3u8|m4s|ts|mp4|mkv)$/.test(u.pathname)){ // la app: red primero, caché si no hay red
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request)))}
 else if(u.hostname==='cdn.jsdelivr.net'){ // hls.js: caché primero
  e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r})))}
});
