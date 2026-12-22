'use strict';
const VERSION='3.0', CACHE='vizmy-3-0';
const FILES=['./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./brand-mark.svg','./brand-wordmark.svg','./favicon.svg','./styles.css','./app.js','./data.js','./flows.js','./flows.css','./assist.js','./assist.css','./community.js','./community.css','./map.js','./market.js','./market.css'];
const scope=new URL(self.registration.scope);
const canon=f=>{const u=new URL(f,scope);if(/\.(css|js)$/.test(u.pathname))u.searchParams.set('v',VERSION);return u};
self.addEventListener('install',ev=>ev.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 await c.addAll(FILES.map(f=>new Request(canon(f),{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',ev=>ev.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('vizmy-')&&key!==CACHE)await caches.delete(key);await self.clients.claim();})()));
self.addEventListener('fetch',ev=>{
 const r=ev.request,u=new URL(r.url);
 // External map tiles are never intercepted; respect the provider's browser caching.
 if(r.method!=='GET'||u.origin!==scope.origin||!u.href.startsWith(scope.href)||u.pathname.includes('/api/'))return;
 if(r.mode==='navigate'){
  ev.respondWith((async()=>{try{const res=await fetch(r);if(res.ok){const c=await caches.open(CACHE);await c.put(canon('./index.html'),res.clone());return res;}throw Error('offline');}catch{return await caches.match(canon('./index.html'))||Response.error();}})());return;
 }
 const file=FILES.find(f=>new URL(f,scope).pathname===u.pathname);
 if(!file)return;
 ev.respondWith((async()=>{const url=canon(file);try{const res=await fetch(r);if(res.ok){const c=await caches.open(CACHE);await c.put(url,res.clone());return res;}throw Error('offline');}catch{return await caches.match(url)||Response.error();}})());
});
