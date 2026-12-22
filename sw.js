// 離線快取：頁面以網路版本優先，連不上才用存好的版本；字型存一次就重複使用。
const PREFIX='fukuoka-',PAGE=PREFIX+'page-v1',FONT=PREFIX+'font-v1';
const SHELL=['./','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
const isFont=u=>/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u);

self.addEventListener('install',e=>e.waitUntil(caches.open(PAGE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys()
 .then(ks=>Promise.all(ks.filter(k=>k.startsWith(PREFIX)&&k!==PAGE&&k!==FONT).map(k=>caches.delete(k))))
 .then(()=>self.clients.claim())));

const saveFont=async u=>{const c=await caches.open(FONT);if(await c.match(u))return;const r=await fetch(u,{mode:'cors',credentials:'omit'});if(r.ok)await c.put(u,r)};
self.addEventListener('message',e=>{if(Array.isArray(e.data))e.waitUntil(Promise.allSettled(e.data.filter(isFont).map(saveFont)))});

const page=async req=>{
 const c=await caches.open(PAGE),old=await c.match('./');
 const net=fetch(req).then(r=>{if(r.ok)c.put('./',r.clone());return r});
 if(!old)return net;
 net.catch(()=>{});
 // 收訊很差時最多等 3 秒
 return Promise.race([net,new Promise(ok=>setTimeout(ok,3000,old))]).catch(()=>old);
};
self.addEventListener('fetch',e=>{
 const {request:q}=e;if(q.method!=='GET')return;
 if(q.mode==='navigate')e.respondWith(page(q));
 else if(isFont(q.url))e.respondWith(caches.match(q.url).then(r=>r||fetch(q)));
 else if(q.url.startsWith(self.registration.scope))e.respondWith(fetch(q).catch(()=>caches.match(q)));
});
