const BUILD = __BUILD_JSON__;
const SHELL = __SHELL_JSON__;
const ART = __ART_JSON__;
const CACHE = 'idleon-compass-' + BUILD;
const scope = self.registration.scope;
const url = path => new URL(path, scope).href;

self.addEventListener('install', event => {
 event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  const response = await fetch(url('index.html?build=' + BUILD), {cache:'no-store'});
  if (!response.ok) throw new Error('Unable to load the current app');
  const html = await response.clone().text();
  const entry = SHELL.find(path => path.endsWith('.js'));
  if (entry && !html.includes(entry)) throw new Error('App update is still publishing');
  await cache.put(url('./'), response.clone());
  await cache.put(url('index.html'), response);
  await cache.addAll(SHELL.map(url));
  await self.skipWaiting();
 })());
});

self.addEventListener('activate', event => {
 event.waitUntil((async () => {
  for (const key of await caches.keys()) {
   if (key.startsWith('idleon-compass-') && key !== CACHE) await caches.delete(key);
  }
  await self.clients.claim();
 })());
});

// Cache artwork after the app is usable. A failed image never blocks updates.
self.addEventListener('message', event => {
 if (event.data?.type !== 'CACHE_ART') return;
 event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  for (let i=0; i<ART.length; i+=16) {
   await Promise.allSettled(ART.slice(i,i+16).map(async path => {
    const address=url(path);
    if (!await cache.match(address)) await cache.add(address);
   }));
  }
 })());
});

self.addEventListener('fetch', event => {
 const request=event.request;
 const requestUrl = new URL(request.url);
 if (request.method !== 'GET' || requestUrl.origin !== self.location.origin || requestUrl.pathname.includes('/api/toolbox/')) return;
 event.respondWith((async () => {
  const cache=await caches.open(CACHE);
  if (request.mode === 'navigate') {
   try {
    const fresh=new URL(request.url);
    fresh.searchParams.set('_compass', BUILD);
    const response=await fetch(fresh.href, {cache:'no-store'});
    if (response.ok) await cache.put(url('./'), response.clone());
    return response;
   } catch { return (await cache.match(url('./'))) || Response.error(); }
  }
  const saved=await cache.match(request);
  if (saved) return saved;
  const response=await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
 })());
});
