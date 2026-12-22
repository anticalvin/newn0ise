// An app window's content: a sandboxed <iframe> with a loading state and an error state with a way out. The sandbox and permission policy come from apps.js.
import { el, btn } from './util.js';
import { sandboxFor, allowFor, FORBIDDEN_TOKENS } from './apps.js';

const TIMEOUT = 30000;
/** Resolve an app URL against this page. Only same-origin relative paths are allowed: no scheme, no host, no protocol-relative, no javascript:. */
export function resolveAppUrl(url, base = (typeof location !== 'undefined' ? location.href : 'http://localhost/desktop.html')) {
  if (typeof url !== 'string' || !url || /^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('//') || url.includes('\\')) throw new Error('Not a local app address: ' + url);
  const b = new URL(base), u = new URL(url, b); if (u.origin !== b.origin) throw new Error('Not a local app address: ' + url);
  return u;
}
export function mountPage(body, app, { onState } = {}) {
  const wrap = el('div', 'appframe', null, { 'data-app': app.id }); body.append(wrap);
  const frame = el('iframe'); frame.title = app.name; frame.setAttribute('sandbox', sandboxFor(app));
  const allow = allowFor(app); if (allow) frame.setAttribute('allow', allow);
  frame.setAttribute('referrerpolicy', 'same-origin'); frame.setAttribute('data-app', app.id);
  for (const t of frame.sandbox) if (FORBIDDEN_TOKENS.includes(t)) throw new Error('Forbidden sandbox token ' + t);
  const loading = el('div', 'apploading'); loading.setAttribute('role', 'status');
  loading.append(el('div', 'spin'), el('b', '', app.name), el('span', 'muted', app.id === 'core' ? 'Opening the Core workspace…' : app.heavy ? 'Starting up. Big pages take a few seconds.' : 'Starting…'));
  const err = el('div', 'apperror'); err.hidden = true;
  wrap.append(frame, loading, err);
  let url = null, timer = 0, state = 'idle', dead = false, gen = 0, bootWatch = null;
  function settle() { clearTimeout(timer); bootWatch?.disconnect(); bootWatch = null; }
  const set = s => { state = s; wrap.dataset.state = s; loading.hidden = s !== 'loading'; err.hidden = s !== 'error'; onState && onState(s); };
  function fail(msg) {
    settle(); set('error'); err.replaceChildren(el('b', '', app.name + ' did not start'), el('p', '', msg),
      btn('Try again', () => load(true), 'primary'), btn('Open in a new tab', () => window.open(url.href, '_blank', 'noopener')));
  }
  function load(force) {
    if (dead) return;
    try { url = resolveAppUrl(app.url + (app.query || '')); } catch (e) { return fail(e.message); }
    const my = ++gen; settle(); set('loading');
    const pending = () => my === gen && !dead && (state === 'loading' || state === 'starting');
    const ready = () => { settle(); set('ready'); };
    timer = setTimeout(() => { if (pending()) fail('It is taking too long. Check your connection, then try again.'); }, TIMEOUT);
    frame.onload = () => {
      if (!pending()) return;
      // A same-origin 404 still fires load. Core's module can also be awaiting WASM after load.
      try {
        const d = frame.contentDocument;
        if (d && (/^(404|not found)/i.test(d.title || '') || (d.body && !d.body.children.length && !d.body.textContent.trim()))) return fail('The page is missing or came back empty. Try again, or open it in a new tab.');
        const root = d?.documentElement;
        if (app.id === 'core' && root?.dataset.coreBoot) {
          const check = () => {
            if (!pending()) return;
            if (root.dataset.coreBoot === 'ready') ready();
            else if (root.dataset.coreBoot === 'error') fail(d.getElementById('core-startup-status')?.textContent || 'Core could not finish starting.');
          };
          // The real Core progress UI is now present. Reveal it, without declaring the app ready.
          set('starting');
          bootWatch = new MutationObserver(check); bootWatch.observe(root, { attributes: true, attributeFilter: ['data-core-boot'] });
          check(); return;
        }
      } catch (e) { /* no access: leave it */ }
      ready();
    };
    frame.onerror = () => fail('The page could not be loaded.');
    // a sandboxed frame without allow-same-origin cannot be inspected, so ask the server directly
    if (typeof fetch === 'function') fetch(url.href, { method: 'HEAD', cache: 'no-cache' }).then(r => { if (my === gen && !dead && r.status >= 400) fail('The page is missing (' + r.status + '). Try again, or open it in a new tab.'); }, () => { /* offline: the frame load decides */ });
    if (force && frame.src) { try { frame.contentWindow.location.replace(url.href); } catch (e) { frame.src = url.href; } } else frame.src = url.href;
  }
  return {
    frame, load, get state() { return state; }, get url() { return url; },
    show() { if (state === 'idle') load(); },
    hide() { },
    focus() { if (state === 'ready') { try { frame.focus(); frame.contentWindow && frame.contentWindow.focus(); } catch (e) { /* ignore */ } } },
    reload() { load(true); },
    destroy() { dead = true; settle(); frame.onload = frame.onerror = null; frame.src = 'about:blank'; frame.remove(); },
  };
}
