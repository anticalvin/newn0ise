/* Launcher helper shared by the home (index.html) and the hub (hub.html). Tiny on purpose: it loads after first paint.
   - intent: hovering, focusing or touching an app link fetches that app's page and preloads its scripts and styles (modulepreload = fetch + compile off the main thread)
   - idle:   once the page has settled on a good connection, the app you used last is prefetched, and the small shared pieces of every app (pages and styles, not bundles)
   - the WASM engine is fetched once for Core; the HTTP cache and the service worker share the same bytes with every later page
   - registers the service worker (hashed bundles are cache-first there)
   Nothing here is required for a link to work: every app is a plain <a href>. */
const SAVE = (() => { const c = navigator.connection || {}; return !!c.saveData || /^(slow-2g|2g|3g)$/.test(c.effectiveType || ''); })();
export const APPS = ['effects.html', 'studio-app.html', 'lab.html', 'studio.html', 'character.html', 'nodes.html', 'core.html'];
const EXTRA = {'core.html': ['assets/engine/n0engine_bg.wasm']};
const seen = new Set();
const page = href => { try { const u = new URL(href, location.href); return u.origin === location.origin ? u.pathname.split('/').pop() : ''; } catch (e) { return ''; } };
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
const last = () => { try { return localStorage.getItem('n0ise-last-app'); } catch (e) { return null; } };
export function wire(root = document) {
  const on = e => { const a = e.target.closest && e.target.closest('a[href]'); if (!a) return; const f = page(a.getAttribute('href')); if (f) prefetchApp(f, true); };
  root.addEventListener('pointerover', on, {passive: true});
  root.addEventListener('focusin', on, {passive: true});
  root.addEventListener('touchstart', on, {passive: true});
  root.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); const f = a && page(a.getAttribute('href')); if (f && APPS.includes(f)) try { localStorage.setItem('n0ise-last-app', f); } catch (e2) { /* private mode */ } }, true);
}
export function idle() {
  if (SAVE) return;
  const go = () => { const l = last(); if (l) prefetchApp(l, true); APPS.forEach(a => prefetchApp(a, false)); };
  (window.requestIdleCallback || (f => setTimeout(f, 1800)))(go, {timeout: 6000});
}
if (/^https?:$/.test(location.protocol) && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
window.n0Prefetch = f => prefetchApp(String(f).split(/[?#]/)[0], true);   // the room's monitor icons use this
wire(); addEventListener('load', () => setTimeout(idle, 800), {once: true});
