/* n0ise service worker.
   Install pre-caches only the launcher shell (home, hub, styles, helper, icon). Everything else is cached the first time it is used,
   so a first visit on a phone does not download every app up front (the old worker pre-cached ~20 MB, Core alone is 5 MB).
   Strategies:
   - content-hashed files (URL has ?v=<hash>), models, fonts and the pinned CDN libraries: cache first (they never change under the same URL)
   - the engine's .wasm and glue (assets/engine, not hashed yet): network first with a conditional request (304 when unchanged), so a rebuilt wasm never pairs with stale glue
   - the launcher pages (home, hub): stale-while-revalidate, so they paint from cache at once and refresh in the background
   - every other page and file: network first (updates arrive), cache fallback when offline, offline.html for navigations */
const V='n0ise-v23',SHELL=['./','index.html','hub.html','offline.html','ui/tokens.css','ui/kit.css','ui/kit.js','ui/room.css','ui/ui.css','ui/launch.js','touch-guard.js','manifest.webmanifest','icon.svg'];
const LAUNCHER=/(^|\/)(index\.html|hub\.html)?$/;
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.allSettled(SHELL.map(u=>c.add(u)))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
const put=(r,res)=>{if(res&&(res.ok||res.type==='opaque')){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp)).catch(()=>{});}return res;};
const cacheFirst=r=>caches.match(r).then(m=>m||fetch(r).then(res=>put(r,res)));
const swr=r=>caches.match(r,{ignoreSearch:false}).then(m=>{const n=fetch(r,{cache:'no-cache'}).then(res=>put(r,res)).catch(()=>m);return m||n;});
const netFirst=r=>fetch(r,{cache:'no-cache'}).then(res=>put(r,res)).catch(()=>caches.match(r).then(m=>m||caches.match(r,{ignoreSearch:true})).then(m=>m||(r.mode==='navigate'?caches.match('offline.html'):Response.error())));
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.origin===location.origin){
    if(/[?&]v=\w+/.test(u.search)||/\.(glb|ktx2|woff2?)$/.test(u.pathname))e.respondWith(cacheFirst(r).catch(()=>netFirst(r)));
    else if(r.mode==='navigate'&&LAUNCHER.test(u.pathname))e.respondWith(swr(r));
    else e.respondWith(netFirst(r));
  }else if(/(^|\.)(gstatic|googleapis)\.com$|^cdn\.jsdelivr\.net$|^cdnjs\.cloudflare\.com$/.test(u.hostname)){
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>put(r,res))));
  }
});
