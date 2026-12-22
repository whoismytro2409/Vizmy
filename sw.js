'use strict';
const CACHE='vizmy-1-0';
const FILES=['./','./index.html','./styles.css','./app.js','./data.js','./flows.js','./flows.css','./assist.js','./assist.css','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',ev=>ev.waitUntil((async()=>{const c=await caches.open(CACHE);await c.addAll(FILES.map(f=>new Request(new URL(f,self.registration.scope),{cache:'reload'})));await self.skipWaiting();})()));
self.addEventListener('activate',ev=>ev.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('vizmy-')&&key!==CACHE)await caches.delete(key);await self.clients.claim();})()));
self.addEventListener('fetch',ev=>{
 const r=ev.request,u=new URL(r.url),scope=new URL(self.registration.scope);
 if(r.method!=='GET'||u.origin!==scope.origin||!u.href.startsWith(scope.href)||u.pathname.includes('/api/'))return;
 if(r.mode==='navigate'){
  ev.respondWith((async()=>{try{const res=await fetch(r);if(res.ok){const c=await caches.open(CACHE);await c.put(new URL('./index.html',scope),res.clone());return res;}throw Error('offline');}catch{return await caches.match(new URL('./index.html',scope))||Response.error();}})());return;
 }
 if(!FILES.some(f=>new URL(f,scope).pathname===u.pathname))return;
 ev.respondWith((async()=>{try{const res=await fetch(r);if(res.ok){const c=await caches.open(CACHE);await c.put(new Request(u.origin+u.pathname),res.clone());return res;}throw Error('offline');}catch{return await caches.match(new Request(u.origin+u.pathname))||Response.error();}})());
});
