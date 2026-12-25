const V='agitaapp-20261225-push';
const FILES=['./','index.html','manifest.json','icon-192.png','icon-512.png','favicon.ico'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const q=e.request;
  // Supabase e outros sites passam direto, sem cache
  if(q.method!=='GET'||new URL(q.url).origin!==location.origin)return;
  e.respondWith(fetch(q).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(q,c));}return r;})
    .catch(()=>caches.match(q).then(m=>m||(q.mode==='navigate'?caches.match('index.html'):Response.error()))));
});
self.addEventListener('push',e=>{let d={};try{d=e.data.json();}catch(_){}
  e.waitUntil(self.registration.showNotification(d.titulo||'AgitaAPP',{body:d.corpo||'',icon:'icon-192.png',badge:'favicon-32.png'}));});
self.addEventListener('notificationclick',e=>{e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window'}).then(l=>l[0]?l[0].focus():self.clients.openWindow('./')));});
