'use strict';
// Cache the static app only. No entries, query content or other projects on the
// same GitHub Pages host are added to this cache.
const version='focus-desk-20261215-9';
const paths=['./','index.html','demo.html','app.js?v=9','work.js?v=9','workui.js?v=9','vault.js?v=9',
  'style.css?v=9','iphone.css?v=9','iphone.js?v=9','backup.js?v=9','icon.svg','icon-192.png','icon-512.png','app.webmanifest'];
const assets=new Set(paths.map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(version).then(c=>c.addAll(paths.map(p=>new Request(p,{cache:'reload'})))).then(()=>self.skipWaiting?.()));
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    for(const k of await caches.keys())if(k.startsWith('focus-desk-')&&k!==version)await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const r=event.request;
  if(r.method!=='GET')return;
  const url=new URL(r.url);
  if(r.mode==='navigate')url.search='';
  if(!assets.has(url.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(version);
    const cached=await cache.match(url.href);
    return cached||fetch(r);
  })());
});
