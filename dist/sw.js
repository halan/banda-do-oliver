const version='oliver-1.12.0', files=['./','./index.html','./style.css','./sounds.js','./lessons.js','./rhythms.js','./app.js','./img/kit.webp','./img/keys.webp','./img/oliver-192.png','./img/oliver-512.png','./manifest.webmanifest','./Banda-do-Oliver.html',...['cymbal','tom','bass','snare','piano','low','robot','bells','pixel','flute','wood','space'].map(n=>'./sounds/'+n+'.wav')];
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(all=>Promise.all(all.filter(v=>v.startsWith('oliver-')&&v!==version).map(v=>caches.delete(v)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
  if(!files.some(f=>new URL(f,self.registration.scope).pathname===new URL(request.url).pathname))return;
  if(request.mode==='navigate'){
    event.respondWith(fetch(request).catch(()=>caches.match(request,{ignoreSearch:true})));
    return;
  }
  event.respondWith(caches.open(version).then(cache=>cache.match(request,{ignoreSearch:true})).then(cached=>cached||fetch(request)));
});
