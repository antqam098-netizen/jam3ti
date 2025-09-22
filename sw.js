const CACHE_NAME = 'jam3ti-cache-v1';
const FILES_TO_CACHE = [
  '/','/index.html','/styles.css','/app.js','/manifest.json','/assets/icon.svg','/offline.html',
  '/assets/icon-192.png','/assets/icon-512.png'
];

self.addEventListener('install', evt =>{
  evt.waitUntil(
    caches.open(CACHE_NAME).then(cache=>cache.addAll(FILES_TO_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', evt =>{
  evt.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', evt =>{
  if(evt.request.method !== 'GET') return;
  // navigation requests -> serve index.html (App Shell) or offline.html when offline
  if(evt.request.mode === 'navigate'){
    evt.respondWith(
      fetch(evt.request).catch(()=>caches.match('/offline.html'))
    );
    return;
  }
  evt.respondWith(
    caches.match(evt.request).then(res=>{
      return res || fetch(evt.request).then(fresp=>{
        return caches.open(CACHE_NAME).then(cache=>{ cache.put(evt.request, fresp.clone()); return fresp; });
      }).catch(()=>caches.match('/index.html'));
    })
  );
});
