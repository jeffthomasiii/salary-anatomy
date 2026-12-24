'use strict';
const CACHE='salary-anatomy-static-v2';
const ASSETS=['./','./index.html','./app.js','./export.js','./onboarding.js','./compare.js','./tax-data.js','./estimate.js','./mobile.js','./pwa.js','./onboarding.css','./compare.css','./mobile.css','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/maskable-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('salary-anatomy-static-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url),scope=new URL(self.registration.scope);
 if(e.request.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 const known=ASSETS.some(p=>new URL(p,scope).pathname===u.pathname);if(!known&&e.request.mode!=='navigate')return;
 // A versioned, atomically installed app shell avoids mismatched JavaScript and HTML offline.
 e.respondWith(caches.open(CACHE).then(async cache=>{
   if(e.request.mode==='navigate')return (await cache.match('./index.html'))||fetch(e.request);
   return (await cache.match(e.request,{ignoreSearch:true}))||fetch(e.request);
 }));
});
