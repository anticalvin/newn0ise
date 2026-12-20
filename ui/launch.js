/* Launcher helper shared by the home (index.html) and the hub (hub.html). Tiny on purpose: it loads after first paint.
   - intent: hovering, focusing or touching an app link fetches that app's page and preloads its scripts and styles (modulepreload = fetch + compile off the main thread)
   - idle:   once the page has settled on a good connection, the app you used last is prefetched, and the small shared pieces of every app (pages and styles, not bundles)
   - the WASM engine is fetched once for Core; the HTTP cache and the service worker share the same bytes with every later page
   - registers the service worker (hashed bundles are cache-first there)
   Nothing here is required for a link to work: every app is a plain <a href>. */
const SAVE = (() => { const c = navigator.connection || {}; return !!c.saveData || /^(slow-2g|2g|3g)$/.test(c.effectiveType || ''); })();
const MOBILE = !!(window.n0Device && window.n0Device.mobile); // phones: launcher only, nothing of Core is fetched (ui/device.js)
export const APPS = ['effects.html', 'studio-app.html', 'lab.html', '3d.html', 'character.html', 'board.html', 'library.html', 'nodes.html'].concat(MOBILE ? [] : ['core.html']);
const EXTRA = {'core.html': ['assets/engine/n0engine_bg.wasm']};
const seen = new Set();
const page = href => { try { const u = new URL(href, location.href); if (u.origin !== location.origin) return ''; const s = u.pathname.split('/').pop(); if (!s) return ''; const f = /\./.test(s) ? s : s + '.html'; return f === 'studio.html' ? 'studio-app.html' : f; } catch (e) { return ''; } };
const add = (rel, href, as, extra) => {
  const k = rel + href; if (seen.has(k)) return; seen.add(k);
  const l = document.createElement('link'); l.rel = rel; l.href = href; if (as) l.as = as; if (extra) l.crossOrigin = extra; document.head.appendChild(l);
};
/** Fetch the app's page and hint its own scripts and styles. `deep` also takes the JS bundles (intent), otherwise only the page and CSS (idle). */
export async function prefetchApp(file, deep = true) {
  if (!APPS.includes(file) || seen.has('app' + file + deep)) return;
  seen.add('app' + file + deep);
  try {
    const html = await (await fetch(file)).text();
    for (const m of html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)) if (!/^https?:/.test(m[1])) add('prefetch', m[1], 'style');
    if (!deep) return;
    for (const m of html.matchAll(/<script[^>]+type="module"[^>]+src="([^"]+)"/g)) add('modulepreload', m[1]);
    for (const w of EXTRA[file] || []) add('prefetch', w, 'fetch', 'anonymous');
  } catch (e) { /* offline or blocked: the link still works */ }
}
/* The decisions (what to prefetch, at which depth, once) and the door springs run in the Rust engine once it has loaded (idle, after first paint);
   until then, and if it never loads, the JavaScript below makes the same decisions. */
let MOD = null, mem = null, rt = null;
async function engine() {
  if (rt || MOBILE || /[?&]rust=0/.test(location.search) || typeof WebAssembly !== 'object') return;
  try {
    const m = await import(/* @vite-ignore */ new URL('../assets/engine/n0engine.js', import.meta.url).href);
    const o = await m.default({module_or_path: new URL('../assets/engine/n0engine_bg.wasm', import.meta.url)});
    if (!m.N0Launcher) return;
    MOD = m; mem = o.memory; rt = new m.N0Launcher(APPS.length);
  } catch (e) { /* stays on the JavaScript path */ }
}
const jsSeen = new Set();
function plan(event, app, lastIdx) {
  if (rt) { const n = rt.plan(event, app, lastIdx, SAVE), a = new Uint32Array(mem.buffer, rt.plan_ptr(), n * 2); return Array.from({length: n}, (_, i) => [a[i * 2], a[i * 2 + 1]]); }
  const out = [], take = (a, d) => { const k = a + ':' + d; if (!jsSeen.has(k)) { jsSeen.add(k); out.push([a, d]); } };
  if (event === 1) { if (app >= 0 && app < APPS.length) take(app, 1); }
  else if (!SAVE) { if (lastIdx >= 0) take(lastIdx, 1); APPS.forEach((_, i) => take(i, 0)); }
  return out;
}
export const engineState = () => rt ? 'rust' : 'js';
const last = () => { try { return localStorage.getItem('n0ise-last-app'); } catch (e) { return null; } };
export function intent(file) { const i = APPS.indexOf(file); if (i < 0) return; for (const [a, d] of plan(1, i, -1)) prefetchApp(APPS[a], d === 1); }
export function wire(root = document) {
  const on = e => { const a = e.target.closest && e.target.closest('a[href]'); if (!a) return; const f = page(a.getAttribute('href')); if (f) intent(f); };
  root.addEventListener('pointerover', on, {passive: true});
  root.addEventListener('focusin', on, {passive: true});
  root.addEventListener('touchstart', on, {passive: true});
  root.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); const f = a && page(a.getAttribute('href')); if (f && APPS.includes(f)) try { localStorage.setItem('n0ise-last-app', f); } catch (e2) { /* private mode */ } }, true);
}
export function idle() {
  if (SAVE) return;
  const go = async () => { await engine(); for (const [a, d] of plan(0, -1, APPS.indexOf(last()))) prefetchApp(APPS[a], d === 1); };
  (window.requestIdleCallback || (f => setTimeout(f, 1800)))(go, {timeout: 6000});
}
if (/^https?:$/.test(location.protocol) && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
window.n0Prefetch = f => intent(String(f).split(/[?#]/)[0]);   // the room's monitor icons use this
wire(); addEventListener('load', () => setTimeout(idle, 800), {once: true});

/* Door and icon motion: spring-smoothed parallax. `n0Door(el, x, y)` sets a door's target offset in px; with the engine it eases there
   (critically damped, frame-rate independent), without it, or with reduced motion, the offset applies at once. */
const doors = new WeakMap(); let sp = null, raf = 0, last_t = 0; const els = [];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const put = (el, x, y) => { el.style.setProperty('--tx', x.toFixed(1) + 'px'); el.style.setProperty('--ty', y.toFixed(1) + 'px'); };
const loop = now => {
  raf = 0; if (!sp) return; const dt = last_t ? (now - last_t) / 1000 : 1 / 60; last_t = now;
  const moving = sp.step(dt), v = new Float32Array(mem.buffer, sp.values_ptr(), sp.len());
  els.forEach((el, i) => put(el, v[i * 2], v[i * 2 + 1]));
  if (moving) raf = requestAnimationFrame(loop); else last_t = 0;
};
window.n0Door = (el, x, y) => {
  if (!rt || reduce) { put(el, x, y); return; }
  let i = doors.get(el); if (i === undefined) { if (els.length >= 32) { put(el, x, y); return; } i = els.length; els.push(el); doors.set(el, i); }
  if (!sp) sp = new MOD.N0Springs(64, 5);   // 32 doors or icons, x and y each
  sp.set_target(i * 2, x); sp.set_target(i * 2 + 1, y);
  if (!raf) raf = requestAnimationFrame(loop);
};
