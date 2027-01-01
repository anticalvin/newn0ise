/* n0ise service worker.
   Install pre-caches only the launcher shell (home, hub, styles, helper, icon). Everything else is cached the first time it is used,
   so a first visit on a phone does not download every app up front (the old worker pre-cached ~20 MB, Core alone is 5 MB).
   Strategies:
   - content-hashed files (URL has ?v=<hash>), models, fonts and the pinned CDN libraries: cache first (they never change under the same URL)
   - the engine's .wasm and glue (assets/engine, not hashed yet): network first with a conditional request (304 when unchanged), so a rebuilt wasm never pairs with stale glue
   - the launcher pages (home, hub): stale-while-revalidate, so they paint from cache at once and refresh in the background
   - every other page and file: network first (updates arrive), cache fallback when offline, offline.html for navigations
   Cross-origin isolation: GitHub Pages cannot send headers, so documents and workers are re-served with COOP same-origin and COEP credentialless
   (SharedArrayBuffer for the Rust engine's threads, Phase A1). The page that registers the worker is not isolated until the next load; Safari has no
   `credentialless`, so it is left alone (COEP require-corp would break the CDN fonts and libraries). `crossOriginIsolated` is in n0.telemetry().engine. */
const SAFARI=/^((?!chrome|android|crios|fxios|edg).)*safari/i.test(self.navigator.userAgent);
const iso=r=>{try{if(SAFARI||!r||r.type==='opaque'||r.type==='opaqueredirect'||r.status===0)return r;const h=new Headers(r.headers);h.set('Cross-Origin-Opener-Policy','same-origin');h.set('Cross-Origin-Embedder-Policy','credentialless');return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h});}catch(_){return r;}};
const needsIso=r=>r.mode==='navigate'||r.destination==='worker'||r.destination==='sharedworker';
const V='n0ise-v37',SHELL=['ui/launcher.css','./','ui/device.js','ui/parked.js','index.html','hub.html','offline.html','ui/tokens.css','ui/kit.css','ui/kit.js','ui/room.css','ui/ui.css','ui/launch.js','desktop.html','ui/desktop.css','assets/brand/ghost.svg','touch-guard.js','manifest.webmanifest','icon.svg','favicon.ico','ui/update.js'];
const LAUNCHER=/(^|\/)(index\.html|hub\.html|hub)?$/;
/* clean addresses (/lab, /studio, /3d) are served by the .html file of the same name; offline, a navigation to one falls back to that cached file */
const htmlTwin=u=>{const p=u.pathname.replace(/\/+$/,'');return !p||/\.[a-z0-9]+$/i.test(p)?null:p+'.html';};
const twin=(r,u)=>{const t=r.mode==='navigate'&&htmlTwin(u);return t?caches.match(t).then(m=>m||(/\/studio\.html$/.test(t)?caches.match(t.replace('studio.html','studio-app.html')):null)):null;};
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.allSettled(SHELL.map(u=>c.add(u)))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!=='n0-share').map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
const put=(r,res)=>{if(res&&(res.ok||res.type==='opaque')){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp)).catch(()=>{});}return res;};
const cacheFirst=r=>caches.match(r).then(m=>m||fetch(r).then(res=>put(r,res)));
const swr=async r=>{
  const cached=await caches.match(r);
  const fresh=fetch(r,{cache:'no-cache'}).then(res=>put(r,res)).catch(async()=>{
    // A cold deep link can have a query string or use the clean /hub route.
    return cached || await caches.match(r,{ignoreSearch:true}) ||
      await twin(r,new URL(r.url)) || await caches.match('offline.html') || Response.error();
  });
  return cached || fresh;
};
const netFirst=r=>fetch(r,{cache:'no-cache'}).then(res=>put(r,res)).catch(()=>caches.match(r).then(m=>m||caches.match(r,{ignoreSearch:true})).then(m=>m||twin(r,new URL(r.url))).then(m=>m||(r.mode==='navigate'?caches.match('offline.html'):Response.error())));
/* Web Share Target: a .n0world shared to n0ise from another app arrives as a POST; keep the file in a cache for the viewer page, then send the browser there */
const shareTarget=async r=>{try{const f=(await r.formData()).get('file');if(f&&f.size){const c=await caches.open('n0-share');await c.put('shared-file',new Response(f,{headers:{'x-name':encodeURIComponent(f.name||'shared.n0world')}}));}}catch(_){}return Response.redirect(new URL('n0world.html?shared=1',self.registration.scope).href,303);};
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method==='POST'&&/\/n0world-share$/.test(new URL(r.url).pathname)){e.respondWith(shareTarget(r));return;}if(r.method!=='GET')return;const u=new URL(r.url);
  // Keep third-party live audio on the browser's direct media network path,
  // even when a source uses a CDN ordinarily cached for libraries.
  if(r.destination==='audio'&&u.origin!==location.origin)return;
  if(u.origin===location.origin){
    const w=needsIso(r)?p=>p.then(iso):p=>p;
    if(/[?&]v=\w+/.test(u.search)||/\.(glb|ktx2|woff2?)$/.test(u.pathname))e.respondWith(w(cacheFirst(r).catch(()=>netFirst(r))));
    else if(r.mode==='navigate'&&LAUNCHER.test(u.pathname))e.respondWith(w(swr(r)));
    else e.respondWith(w(netFirst(r)));
  }else if(/(^|\.)(gstatic|googleapis)\.com$|^cdn\.jsdelivr\.net$|^cdnjs\.cloudflare\.com$/.test(u.hostname)){
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>put(r,res))));
  }
});
