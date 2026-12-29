const key='s7x-offline-__VERSION__';
const staticPaths=['/','/manifest.webmanifest','/icon180.png','/icon192.png','/icon512.png'];
self.addEventListener('install',ev=>ev.waitUntil((async()=>{
 const cache=await caches.open(key);
 for(const path of staticPaths){
  const res=await fetch(path,{redirect:'error',credentials:'same-origin',cache:'reload'});
  if(!res.ok||path==='/'&&!(await res.clone().text()).includes('s7x-hosted'))throw Error('not available');
  await cache.put(path,res)
 }
 await self.skipWaiting()
})()));
self.addEventListener('activate',ev=>ev.waitUntil((async()=>{
 for(const n of await caches.keys())if(n.startsWith('s7x-offline-')&&n!==key)await caches.delete(n);
 await self.clients.claim()
})()));
self.addEventListener('fetch',ev=>{
 const r=ev.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==self.location.origin||!staticPaths.includes(u.pathname))return;
 ev.respondWith(fetch(r).catch(async()=>await (await caches.open(key)).match(u.pathname)||Response.error()))
});
