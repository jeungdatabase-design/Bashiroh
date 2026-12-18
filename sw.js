const CACHE_NAME="bashiroh-pwa-v4";
const CORE=["/","/manifest.webmanifest","/icons/bashiroh-pwa.svg","/icons/bashiroh.jpg"];
self.addEventListener("install",event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE_NAME);
  await Promise.all(CORE.map(async path=>{try{const response=await fetch(path,{cache:"reload"});if(response.ok)await cache.put(path,response)}catch(e){}}));
  await self.skipWaiting();
 })());
});
self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith("bashiroh-pwa-")&&key!==CACHE_NAME).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});
self.addEventListener("fetch",event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=="GET"||url.origin!==self.location.origin||url.pathname.startsWith("/api/"))return;
 if(req.mode==="navigate"){
  event.respondWith((async()=>{try{const response=await fetch(req);if(response.ok){const cache=await caches.open(CACHE_NAME);await cache.put("/",response.clone())}return response}catch(e){return (await caches.match("/"))||Response.error()}})());
  return;
 }
 event.respondWith((async()=>{const cached=await caches.match(req);if(cached)return cached;const response=await fetch(req);if(response.ok){const cache=await caches.open(CACHE_NAME);await cache.put(req,response.clone())}return response})());
});