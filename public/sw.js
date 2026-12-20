const CACHE = 'idleon-compass-v7';
self.addEventListener('install', event => { event.waitUntil((async () => {
 const cache = await caches.open(CACHE);
 const root = new URL('./', self.location.href);
 const response = await fetch(root);
 const html = await response.clone().text();
 await cache.put(root, response);
 const assets = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => new URL(m[1],root)).filter(u => u.origin === root.origin);
 await Promise.allSettled(assets.map(u => cache.add(u)));
 for(const folder of ['cards','collection','systems','printer-items','profile-items']) {
  try {
   const manifestUrl = new URL(folder+'/manifest.json',root);
   const manifest = await fetch(manifestUrl);
   if(!manifest.ok) continue;
   const files = await manifest.clone().json();
   await cache.put(manifestUrl,manifest);
   for(let i=0;i<files.length;i+=24) {
    await Promise.allSettled(files.slice(i,i+24).map(file => cache.add(new URL(folder+'/'+file,root))));
   }
  } catch { /* The app can still install if an artwork manifest is unavailable. */ }
 }
 await self.skipWaiting();
})()); });
self.addEventListener('activate', event => { event.waitUntil((async () => {
 for(const key of await caches.keys()) {
  if(key.startsWith('idleon-compass-') && key!==CACHE) await caches.delete(key);
 }
 await self.clients.claim();
})()); });
self.addEventListener('fetch', event => {
 if(event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
 if(new URL(event.request.url).pathname.endsWith('/api/toolbox-profile')) return;
 event.respondWith((async () => {
  const cache = await caches.open(CACHE);
  if(event.request.mode === 'navigate') {
   try { const response = await fetch(event.request); if(response.ok) await cache.put(new URL('./',self.location.href),response.clone()); return response; }
   catch { return (await cache.match(new URL('./',self.location.href))) || Response.error(); }
  }
  const saved = await cache.match(event.request);
  if(saved) return saved;
  const response = await fetch(event.request);
  if(response.ok) await cache.put(event.request,response.clone());
  return response;
 })());
});
