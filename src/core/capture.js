// Capture for Scout and Direct: a still (thumbnail + a camera bookmark you can return to) and a walk take (the resolved virtual camera, lens and time, plus moments you mark).
// It records what the game camera does, never raw keys or the real device camera or microphone, and it never takes input: while the viewfinder is up the session's context is
// 'viewfinder', which counts as Play, so you walk with the normal keys, mouse, touch or controller. Stills and takes are saved through the Direction gateway (undoable, validated).
import { DIRECTION } from './direction.js';

const MAX_SECONDS = 180, HZ = 30;
const css = 'pointer-events:auto;min-width:44px;min-height:44px;border-radius:14px;border:1px solid rgba(255,255,255,.3);background:rgba(18,18,20,.62);backdrop-filter:blur(12px);color:#f4efe6;font:600 14px system-ui,sans-serif;cursor:pointer;padding:0 14px';
export function createCapture(app) {
  let rec = null, wantStill = null, raf = 0, bars = new Set(), pending = null;
  const exec = c => window.n0.exec(c), stage = () => app.sequence.stage();
  const nextId = (p, map) => { let i = 1; while (map[p + i]) i++; return p + i; };
  const toast = m => app.ui && app.ui.toast && app.ui.toast(m);
  const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const C = {
    get recording() { return !!rec; }, get waiting() { return !!wantStill; }, get elapsed() { return rec ? (performance.now() - rec.t0) / 1000 : 0; }, get marks() { return rec ? rec.markers.length : 0; },
    // a still is taken right after the next render, because the canvas only holds the picture then
    still(label) { if (!stage()) return { ok: false, msg: 'No scene is running.' }; return new Promise(res => { wantStill = { label, res }; }); },
    afterRender() { if (!wantStill) return; const w = wantStill; wantStill = null; try { const st = stage(), pose = st.cameraPose(), id = nextId('k', DIRECTION.stills), r = exec({ cmd: 'direction.stillput', id, label: w.label || 'Still ' + id.slice(1), thumb: st.thumb(), mark: pose }); if (r.ok) { r.still = id; toast('Still saved. It is in Scene.'); } w.res(r); } catch (e) { w.res({ ok: false, msg: 'Could not save the still: ' + e.message }); } },
    start() { if (rec) return { ok: false, code: 'capture.busy', msg: 'A take is already recording.' }; const st = stage(); if (!st) return { ok: false, msg: 'No scene is running.' }; rec = { t0: performance.now(), keys: [], markers: [], st, last: -1 }; sample(); loop(); paint(); return { ok: true, msg: 'Recording.' }; },
    mark(label) { if (!rec) return { ok: false, code: 'capture.idle', msg: 'Start a take first.' }; const t = Math.round(C.elapsed * 1000) / 1000; rec.markers.push({ t, label: label || 'mark ' + (rec.markers.length + 1) }); paint(); return { ok: true, msg: 'Marked at ' + fmt(t) + '.', t }; },
    stop(label) { if (!rec) return { ok: false, code: 'capture.idle', msg: 'No take is recording.' }; sample(true); const r = rec; rec = null; cancelAnimationFrame(raf); paint(); if (r.keys.length < 2) return { ok: false, msg: 'That take was too short to keep.' };
      const id = nextId('t', DIRECTION.takes), res = exec({ cmd: 'direction.takeadd', id, label: label || 'Walk ' + id.slice(1), keys: r.keys, markers: r.markers }); if (res.ok) { res.take = id; toast('Take saved: camera path only. It is in Scene.'); } else toast(res.msg); return res; },
    toggle() { return rec ? C.stop() : C.start(); },
    // buttons for the viewfinder: Still, Rec, Mark. `host` is the element they are added to.
    controls(host) { const row = document.createElement('div'); row.id = 'cap-controls'; row.style.cssText = 'pointer-events:none;position:absolute;left:0;right:0;bottom:calc(124px + env(safe-area-inset-bottom));display:flex;gap:8px;justify-content:center;align-items:center';
      row.innerHTML = '<button id="cap-rec" style="' + css + '" aria-label="Record take">Rec</button><button id="cap-mark" style="' + css + '" aria-label="Mark this moment">Mark</button><span id="cap-status" style="pointer-events:none;color:#f4efe6;font:600 13px system-ui;text-shadow:0 1px 3px #000;min-width:64px"></span>';
      row.querySelector('#cap-rec').onclick = () => { const r = C.toggle(); if (!r.ok) toast(r.msg); }; row.querySelector('#cap-mark').onclick = () => { const r = C.mark(); if (!r.ok) toast(r.msg); };
      host.appendChild(row); bars.add(row); return row; },
    release(row) { bars.delete(row); },
    // First Light (and any scene without its own camera app): a plain viewfinder with the same controls
    viewfinder() { if (pending) return pending; const el = document.createElement('div'); el.id = 'cap-viewfinder'; el.style.cssText = 'position:fixed;inset:0;z-index:10001;pointer-events:none;font:600 13px system-ui';
      el.innerHTML = '<div style="position:absolute;inset:max(14px,env(safe-area-inset-top)) 14px 14px 14px;border:2px solid rgba(255,255,255,.55);border-radius:22px"></div><button id="vf-shot" aria-label="Take still" style="pointer-events:auto;position:absolute;left:50%;bottom:calc(36px + env(safe-area-inset-bottom));width:72px;height:72px;margin-left:-36px;border-radius:50%;border:4px solid #fff;background:rgba(255,255,255,.85);cursor:pointer"></button><button id="vf-done" style="' + css + ';position:absolute;right:20px;bottom:calc(52px + env(safe-area-inset-bottom))">Done</button>';
      document.body.appendChild(el); C.controls(el); app.session.enter('viewfinder'); pending = el; el.querySelector('#vf-shot').onclick = () => { C.still(); }; el.querySelector('#vf-done').onclick = () => C.closeViewfinder();
      el.__esc = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); C.closeViewfinder(); } }; addEventListener('keydown', el.__esc, true); paint(); return el; },
    closeViewfinder() { if (!pending) return; if (rec) C.stop(); removeEventListener('keydown', pending.__esc, true); C.release(pending.querySelector('#cap-controls')); pending.remove(); pending = null; app.session.leave('viewfinder'); },
    get viewfinderOpen() { return !!pending; },
  };
  function sample(final) { const t = (performance.now() - rec.t0) / 1000; if (!final && t - rec.last < 1 / HZ - 1e-3) return; const p = rec.st.cameraPose(); rec.keys.push([Math.round(t * 1000) / 1000, ...p.pos.map(v => Math.round(v * 1000) / 1000), Math.round(p.yaw * 1000) / 1000, Math.round(p.pitch * 1000) / 1000, Math.round(p.fov * 100) / 100]); rec.last = t; }
  function loop() { raf = requestAnimationFrame(() => { if (!rec) return; sample(); if (C.elapsed >= MAX_SECONDS) { C.stop(); toast('Take stopped at ' + MAX_SECONDS + ' s.'); return; } paint(); loop(); }); }
  function paint() { for (const row of bars) { const b = row.querySelector('#cap-rec'), m = row.querySelector('#cap-mark'), s = row.querySelector('#cap-status'); if (!b) continue; b.textContent = rec ? 'Stop' : 'Rec'; b.style.background = rec ? 'rgba(210,60,50,.9)' : 'rgba(18,18,20,.62)'; m.disabled = !rec; m.style.opacity = rec ? 1 : 0.45; s.textContent = rec ? fmt(C.elapsed) + (rec.markers.length ? ' · ' + rec.markers.length + ' marks' : '') : ''; } }
  return C;
}
