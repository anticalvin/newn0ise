/* n0ise update prompt. For the installed (downloaded) web app: it checks version.json (stamped by tools/build.mjs on every build of main),
   and when a newer build is live it asks "Update now / Later". Later only snoozes: it asks again on the next check, so the installed app always nudges.
   Browser tabs are not nagged unless ?update=1. window.n0Update.check() forces a check. No dependencies. */
(() => {
  if (window.n0Update || !/^https?:$/.test(location.protocol)) return;
  const q = new URLSearchParams(location.search);
  const installed = matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)').matches || navigator.standalone === true;
  const enabled = installed || q.get('update') === '1';
  const KEY = 'n0.build', SNOOZE = 'n0.build.snooze';
  const url = new URL('version.json', document.baseURI).href;
  let loaded = null, asking = false, timer = 0;

  const fetchVersion = async () => {
    try { const r = await fetch(url + '?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return null; const j = await r.json(); return j && j.v ? String(j.v) : null; } catch { return null; }
  };

  const css = `.n0u{position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147483000;width:max-content;max-width:calc(100vw - 24px);
display:flex;align-items:center;gap:12px;padding:10px 10px 10px 18px;border-radius:999px;color:var(--n-ink,#ede8df);font:500 14px/1.3 var(--font-ui,system-ui,-apple-system,sans-serif);
background:var(--g-grain,none),var(--g-fill,rgba(30,28,26,.72));-webkit-backdrop-filter:blur(18px) saturate(1.5);backdrop-filter:blur(18px) saturate(1.5);
border:1px solid var(--g-edge,rgba(255,248,235,.14));box-shadow:inset 0 1px 0 var(--g-hi,rgba(255,255,255,.16)),inset 0 0 18px var(--g-glow,rgba(255,240,220,.05)),0 12px 40px rgba(0,0,0,.45);animation:n0u-in .35s cubic-bezier(.2,.9,.25,1.2)}
.n0u span{flex:1 1 auto;min-width:0;white-space:nowrap}.n0u button{white-space:nowrap;flex:none}.n0u button{font:inherit;min-height:44px;min-width:44px;padding:0 16px;border-radius:999px;border:1px solid var(--n-line-2,#ffffff26);background:transparent;color:inherit;cursor:pointer}
.n0u button.go{background:var(--n-acc,#e9dfcb);color:var(--n-on-acc,#171614);border-color:transparent;font-weight:600}
.n0u button:focus-visible{outline:2px solid var(--n-acc,#e9dfcb);outline-offset:2px}
@keyframes n0u-in{from{opacity:0;transform:translate(-50%,16px)}}@media (prefers-reduced-motion:reduce){.n0u{animation:none}}`;

  function ask(v) {
    if (asking) return; asking = true;
    const st = document.createElement('style'); st.textContent = css;
    const box = document.createElement('div'); box.className = 'n0u'; box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-label', 'Update available');
    const msg = document.createElement('span'); msg.textContent = 'Update ready';
    const later = document.createElement('button'); later.type = 'button'; later.textContent = 'Later';
    const go = document.createElement('button'); go.type = 'button'; go.className = 'go'; go.textContent = 'Update now';
    const close = () => { box.remove(); st.remove(); asking = false; };
    later.onclick = () => { try { sessionStorage.setItem(SNOOZE, v); } catch {} close(); };
    go.onclick = async () => {
      go.disabled = true; go.textContent = 'Updating';
      try { localStorage.setItem(KEY, v); } catch {}
      try { const rs = await navigator.serviceWorker?.getRegistrations?.() || []; await Promise.all(rs.map(r => r.update().catch(() => {}))); } catch {}
      location.reload();
    };
    box.append(msg, later, go); document.head.append(st); document.body.append(box); go.focus({ preventScroll: true });
  }

  async function check(force) {
    const v = await fetchVersion(); if (!v) return false;
    if (loaded === null) { loaded = v; try { localStorage.setItem(KEY, v); } catch {} return false; }
    if (v === loaded) return false;
    if (!force) { try { if (sessionStorage.getItem(SNOOZE) === v && document.visibilityState !== 'visible') return true; } catch {} }
    if (enabled || force) ask(v);
    return true;
  }

  window.n0Update = { check: () => check(true), installed, enabled };
  const boot = () => {
    check();
    timer = setInterval(() => check(), 15 * 60 * 1000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
    addEventListener('online', () => check());
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
