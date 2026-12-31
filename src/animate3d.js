/* Animate for the 3D page: a timeline for objects and the camera. Keys live on the object (o.keys) and in S.film {len, fps, loop, cam}. The maths is src/keys.js.
   Three ways to animate: press Key, turn on Auto key and move things, or press Perform and act it out with a finger while the clock runs. */
import {EASES, ease, sample, pose, setKey, times, moveTime, dropTime, setEase, simplify, clean, bake} from './keys.js';

const CSS = `
#a3{position:fixed;z-index:30;left:50%;bottom:max(12px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(880px,calc(100vw - 24px));box-sizing:border-box;padding:10px;border:1px solid var(--g-edge,#ffffff24);border-radius:22px;background:var(--g-fill-strong,#161618f2);-webkit-backdrop-filter:blur(24px) saturate(1.6);backdrop-filter:blur(24px) saturate(1.6);color:var(--ink,#f2efe9);font:500 13px/1.2 var(--f-ui,system-ui);touch-action:manipulation;user-select:none;-webkit-user-select:none}
#a3[hidden]{display:none}#a3 .a3r{display:flex;align-items:center;gap:6px;min-width:0}#a3 .a3r+canvas{margin-top:8px}
#a3 button,#a3 select{min-width:44px;height:44px;padding:0 12px;border:0;border-radius:14px;background:#ffffff14;color:inherit;font:600 13px/1 var(--f-ui,system-ui);cursor:pointer;flex:none}
#a3 button svg{width:20px;height:20px;display:block;margin:auto}#a3 button[aria-pressed=true]{background:#f4f4f5;color:#111}#a3 button.go{background:#f4f4f5;color:#111}#a3 button.rec[aria-pressed=true]{background:#ff453a;color:#fff}
#a3 .tm{flex:1;min-width:58px;text-align:center;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;color:var(--mute,#a5a5ab)}#a3 .tm b{color:var(--ink,#fff);font-size:16px}
#a3 canvas{display:block;width:100%;height:112px;border-radius:12px;background:#0006;touch-action:none;cursor:pointer}
#a3 .a3m{flex-wrap:wrap;margin-top:8px}#a3 .a3m[hidden]{display:none}#a3 .eases{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;flex:1 1 100%}#a3 .eases button{width:70px;height:62px;padding:4px;font-size:11px;background:#ffffff0d}#a3 .eases svg{width:34px;height:26px;margin-bottom:5px}
#a3 label{display:flex;align-items:center;gap:6px;color:var(--mute,#a5a5ab);font-size:12px}#a3 :focus-visible{outline:2px solid #fff;outline-offset:2px}
body[data-anim] #sheet:not(.x){transition:opacity .15s}
@media(max-width:899px){body[data-anim] #sheet,body[data-anim] #p3dock{display:none!important}#a3{border-radius:24px}#a3 .a3w{display:none}}
@media(min-width:900px){#a3{left:calc((100vw - var(--a3-side,320px))/2);width:min(880px,calc(100vw - var(--a3-side,320px) - 32px));bottom:64px}}`;
const I = {play: '<path d="M8 5v14l11-7z" fill="currentColor"/>', stop: '<path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z" fill="currentColor"/>', start: '<path d="M6 5v14M19 5v14L9 12z" fill="currentColor" stroke="currentColor" stroke-width="2"/>', key: '<path d="m12 4 8 8-8 8-8-8z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8.500v7M8.500 12h7" stroke="currentColor" stroke-width="2"/>', more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>', close: '<path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>', bin: '<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 13h9l1-13" fill="none" stroke="currentColor" stroke-width="1.700"/>', rec: '<circle cx="12" cy="12" r="6" fill="currentColor"/>', cam: '<path d="M4 8h10v9H4zM14 11l6-3v9l-6-3z" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round"/>'};
const svg = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>', wait = () => new Promise(r => setTimeout(r, 0));

export function createAnimate(c) {
  const {THREE, S, camera, controls, scene, objById, tc, bump, markDirty, toast, uPush, rebase, setColor, colorOf} = c;
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const F = S.film = {len: 4, fps: 30, loop: true, cam: {}}; let T = 0, playing = false, from = 0, open = false, auto = false, rec = null, picked = null, busy = false, camSel = false;
  const root = document.createElement('section'); root.id = 'a3'; root.hidden = true; root.setAttribute('aria-label', 'Animate');
  const B = (label, icon, fn, cls = '') => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.title = label; b.setAttribute('aria-label', label); if (icon) b.innerHTML = svg(icon); else b.textContent = label; b.onclick = fn; return b; };
  const row = cls => { const d = document.createElement('div'); d.className = 'a3r ' + (cls || ''); return d; };
  const bar = row(), more = row('a3m'), tm = document.createElement('div'), cv = document.createElement('canvas'), g = cv.getContext('2d'); tm.className = 'tm'; more.hidden = true;
  const bPlay = B('Play', I.play, () => toggle(), 'go'), bKey = B('Set a key here', I.key, () => keyNow()), bRec = B('Perform: move it while the clock runs', I.rec, () => perform(), 'rec'), bAuto = B('Auto key', '', () => { auto = !auto; bAuto.setAttribute('aria-pressed', auto); toast(auto ? 'Every move sets a key at the playhead.' : 'Auto key is off.', 2000); }), bCam = B('Animate the camera', I.cam, () => { camSel = !camSel; paint(); }), bDel = B('Delete the picked key', I.bin, () => del());
  bar.append(B('Back to the start', I.start, () => { seek(0); }, 'a3w'), bPlay, tm, bKey, bRec, bCam, B('Easing, length and export', I.more, e => { more.hidden = !more.hidden; e.currentTarget.setAttribute('aria-pressed', !more.hidden); paint(); }), B('Close Animate', I.close, () => show(false)));
  const eases = document.createElement('div'); eases.className = 'eases';
  for (const [k, l] of Object.entries(EASES)) { let d = ''; for (let i = 0; i <= 24; i++) d += (i ? 'L' : 'M') + (3 + i / 24 * 28) + ' ' + (22 - (k === 'hold' ? (i === 24 ? 1 : 0) : k === 'flow' ? (i / 24) ** 2 * (3 - 2 * i / 24) * .5 + i / 48 : ease(k, i / 24)) * 16); const b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<svg viewBox="0 0 34 26" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' + l; b.dataset.e = k; b.onclick = () => { const kk = target(); if (!kk || !times(kk).length) return toast('Set a key first.', 1800); setEase(kk, picked, k); done(); toast(l + (picked == null ? ' on every key.' : ' from this key to the next.'), 1600); }; eases.append(b); }
  const sel = (label, opts, get, set) => { const w = document.createElement('label'), s = document.createElement('select'); s.setAttribute('aria-label', label); for (const [v, t] of opts) s.add(new Option(t, v)); s.value = String(get()); s.onchange = () => { set(+s.value || s.value); paint(); }; s.sync = () => { if (![...s.options].some(o => o.value === String(get()))) s.add(new Option(get() + ' s', get())); s.value = String(get()); }; w.append(label, s); more.append(w); return s; };
  more.append(eases, bAuto, bDel); let size = 1280;
  const sLen = sel('Length', [1, 2, 3, 4, 6, 8, 10, 15, 20, 30, 60].map(v => [v, v + ' s']), () => F.len, v => { F.len = v; T = Math.min(T, v); markDirty(); }), sFps = sel('Frames', [[24, '24'], [25, '25'], [30, '30'], [60, '60']], () => F.fps, v => { F.fps = v; markDirty(); });
  sel('Picture', [[1280, '720p'], [1920, '1080p'], ...(matchMedia('(pointer:fine)').matches ? [[2560, '1440p'], [3840, '4K']] : [])], () => size, v => { size = v; });
  const bOut = B('Export movie', '', () => movie(), 'go'); more.append(bOut); root.append(bar, cv, more); document.body.append(root); bAuto.setAttribute('aria-pressed', false);

  const cur = () => { const o = objById(S.sel); return o && typeof o.id === 'number' && o.holder ? o : null; }, target = () => camSel ? F.cam : cur()?.keys;
  const any = () => S.objs.some(o => o.keys) || Object.keys(F.cam).length > 0;
  const read = o => ({p: o.holder.position.toArray(), q: o.holder.quaternion.toArray(), s: o.holder.scale.toArray()});
  const col = new THREE.Color();
  function apply(t, camToo = true) {
    for (const o of S.objs) { if (!o.keys || rec?.o === o) continue; const v = pose(o.keys, t), h = o.holder; if (v.p) h.position.fromArray(v.p); if (v.q) h.quaternion.fromArray(v.q); if (v.s) h.scale.fromArray(v.s); if (v.v) { o.vis = v.v[0] > .5; h.visible = o.vis; } if (v.c) setColor(o, '#' + col.setRGB(...v.c).getHexString()); h.updateMatrixWorld(true); }
    if (camToo && F.cam.p?.length && !(rec && rec.cam)) { const v = pose(F.cam, t); camera.position.fromArray(v.p); controls.target.fromArray(v.t); if (v.f) { camera.fov = v.f[0]; camera.updateProjectionMatrix(); } camera.lookAt(controls.target); }
    bump();
  }
  const settle = () => { try { c.setSelBox(); } catch (e) {} rebase(); };
  function seek(t) { T = Math.min(F.len, Math.max(0, t)); from = performance.now() - T * 1000; apply(T); paint(); }
  function toggle(on = !playing) { if (busy) return; if (on && !any()) { toast('Set a key, move along the timeline, then set another.', 3200); return; } playing = on; if (on) { if (T >= F.len - .01) T = 0; from = performance.now() - T * 1000; tc.detach(); } else { if (rec) finishRec(); settle(); const o = cur(); if (o && S.gizmo) c.attach(o); } paint(); }
  function tick() {
    if (!open || !playing) return; T = (performance.now() - from) / 1000;
    if (T >= F.len) { if (rec) { T = F.len; toggle(false); return; } if (F.loop) { from += F.len * 1000; T %= F.len; } else { T = F.len; apply(T); toggle(false); return; } }
    apply(T); if (rec) capture(); paint();
  }
  const done = () => { markDirty(); uPush(); paint(); bump(); };
  function keyNow(quiet) {
    if (camSel) { for (const [k, v] of [['p', camera.position.toArray()], ['t', controls.target.toArray()], ['f', [camera.fov]]]) setKey(F.cam, k, T, v); picked = T; done(); if (!quiet) toast('Camera key at ' + T.toFixed(1) + ' s.', 1400); return; }
    const o = cur(); if (!o) { toast('Tap an object first, or press the camera button.', 2600); return; } o.keys ||= {}; const v = read(o); for (const k of ['p', 'q', 's']) setKey(o.keys, k, T, v[k]);
    const h = colorOf(o); if (h && (o.keys.c || times(o.keys).length > 0)) { col.set(h); setKey(o.keys, 'c', T, [col.r, col.g, col.b]); } picked = T; done(); if (!quiet) toast(times(o.keys).length === 1 ? 'First key set. Move along the timeline, change something, then press Key again.' : 'Key at ' + T.toFixed(1) + ' s.', times(o.keys).length === 1 ? 3600 : 1400);
  }
  function del() { const k = target(); if (!k) return; if (picked == null) { if (!times(k).length) return; for (const ch of Object.keys(k)) delete k[ch]; } else dropTime(k, picked); const o = cur(); if (!camSel && o && !Object.keys(k).length) delete o.keys; picked = null; done(); }
  function perform() {
    if (rec) { toggle(false); return; } if (camSel) { rec = {cam: true, l: {p: [], t: []}}; toast('Move the camera now. Recording ' + F.len + ' seconds.', 2400); }
    else { const o = cur(); if (!o) { toast('Tap the object you want to act out, then press Perform.', 2800); return; } rec = {o, l: {p: [], q: [], s: []}}; toast('Drag it anywhere. Recording ' + F.len + ' seconds.', 2400); }
    T = 0; playing = true; from = performance.now(); if (rec.o) tc.detach(); navigator.vibrate?.(12); paint();
  }
  function capture() { const v = rec.cam ? {p: camera.position.toArray(), t: controls.target.toArray()} : read(rec.o); for (const k in rec.l) rec.l[k].push({t: T, v: v[k], e: 'line'}); }
  function finishRec() {
    const r = rec; rec = null; if ((r.l.p?.length || 0) < 3) return; const b = r.cam ? 1 : c.holderBox(r.o.holder).getSize(new THREE.Vector3()).length() || 1, out = {};
    for (const k in r.l) { const l = simplify(r.l[k], k === 'q' ? .02 : k === 's' ? .004 * Math.max(...r.l.s[0].v) : .008 * b, k === 'q'); const still = l.length === 2 && l[0].v.every((x, i) => Math.abs(x - l[1].v[i]) < 1e-5); out[k] = still ? [l[0]] : l; }
    if (r.cam) { for (const k of Object.keys(F.cam)) delete F.cam[k]; Object.assign(F.cam, out, {f: [{t: 0, v: [camera.fov], e: 'smooth'}]}); } else r.o.keys = {...r.o.keys, ...out};
    navigator.vibrate?.([8, 40, 8]); done(); toast('Recorded. Press play to watch it.', 2400);
  }
  /* while performing, a finger moves the object across the plane facing the camera; two fingers turn and scale it */
  const pts = new Map(), plane = new THREE.Plane(), ray = new THREE.Raycaster(), hit = new THREE.Vector3(), grab = new THREE.Vector3(), v2 = new THREE.Vector2(); let two = null;
  const at = e => { const r = c.canvas.getBoundingClientRect(); ray.setFromCamera(v2.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1)), camera); return ray.ray.intersectPlane(plane, hit); };
  c.canvas.addEventListener('pointerdown', e => { if (!rec?.o) return; e.stopImmediatePropagation(); e.preventDefault(); try { c.canvas.setPointerCapture(e.pointerId); } catch (_) {} pts.set(e.pointerId, [e.clientX, e.clientY]); const h = rec.o.holder; plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()), h.position); if (pts.size === 1 && at(e)) grab.copy(h.position).sub(hit); if (pts.size === 2) { const [a, b] = [...pts.values()]; two = {a: Math.atan2(b[1] - a[1], b[0] - a[0]), d: Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, q: h.quaternion.clone(), s: h.scale.clone(), n: camera.getWorldDirection(new THREE.Vector3())}; } }, true);
  c.canvas.addEventListener('pointermove', e => { if (!rec?.o || !pts.has(e.pointerId)) return; e.stopImmediatePropagation(); pts.set(e.pointerId, [e.clientX, e.clientY]); const h = rec.o.holder; if (pts.size === 1 && !two && at(e)) h.position.copy(hit).add(grab); else if (pts.size === 2 && two) { const [a, b] = [...pts.values()]; h.quaternion.copy(two.q).premultiply(new THREE.Quaternion().setFromAxisAngle(two.n, Math.atan2(b[1] - a[1], b[0] - a[0]) - two.a)); h.scale.copy(two.s).multiplyScalar(Math.min(8, Math.max(.05, Math.hypot(b[0] - a[0], b[1] - a[1]) / two.d))); } bump(); }, true);
  for (const n of ['pointerup', 'pointercancel']) c.canvas.addEventListener(n, e => { if (!pts.delete(e.pointerId)) return; e.stopImmediatePropagation(); if (!pts.size) two = null; }, true);

  /* auto key: a finished move with the handles writes a key */
  let was = ''; tc.addEventListener('mouseDown', () => { const o = cur(); was = o ? JSON.stringify(read(o)) : ''; }); tc.addEventListener('mouseUp', () => { const o = cur(); if (open && auto && !camSel && o && JSON.stringify(read(o)) !== was) keyNow(true); });

  /* the strip: ruler on top, then the camera and every animated object. Drag a key to retime it, drag anywhere else to scrub */
  const RH = 26, TOP = 22, pad = 14, LB = 92; let W = 0, scroll = 0;
  const rows = () => { const o = cur(), l = [{cam: true, name: 'Camera', k: F.cam, on: camSel}]; for (const x of [o, ...S.objs.filter(x => x !== o && x.keys)]) if (x) l.push({o: x, name: x.name, k: x.keys, on: !camSel && x === o}); return l; };
  const X = t => LB + t / F.len * (W - pad - LB), Tx = x => Math.min(F.len, Math.max(0, (x - LB) / (W - pad - LB) * F.len)), snap = t => Math.round(t * F.fps) / F.fps;
  function paint() {
    if (!open) return; bPlay.innerHTML = svg(playing ? I.stop : I.play); bPlay.setAttribute('aria-label', playing ? 'Pause' : 'Play'); bRec.setAttribute('aria-pressed', !!rec); bCam.setAttribute('aria-pressed', camSel); tm.innerHTML = '<b>' + T.toFixed(2) + '</b> / ' + F.len + ' s'; sLen.sync(); sFps.sync();
    const d = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w) return; W = w; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    g.font = '500 10px system-ui'; g.fillStyle = '#8d8d94'; const step = F.len > 24 ? 5 : F.len > 10 ? 2 : 1; for (let t = 0; t <= F.len; t += step / 4) { const big = Math.abs(t / step - Math.round(t / step)) < 1e-6; g.fillRect(X(t), big ? 12 : 16, 1, big ? 7 : 3); if (big) g.fillText(Math.round(t) + 's', Math.min(w - 16, X(t) + 3), 11); }
    const R = rows(); scroll = Math.max(0, Math.min(scroll, R.length * RH + TOP - h + 4)); g.save(); g.beginPath(); g.rect(0, TOP - 2, w, h); g.clip();
    R.forEach((r, i) => { const y = TOP + i * RH - scroll; if (y > h || y < -RH) return; g.fillStyle = r.on ? '#ffffff1c' : '#ffffff0a'; g.beginPath(); g.roundRect(4, y + 1, w - 8, RH - 3, 8); g.fill(); const ts = times(r.k || {}); if (ts.length > 1) { g.fillStyle = r.cam ? '#7db4ff44' : '#ffffff2e'; g.beginPath(); g.roundRect(X(ts[0]), y + RH / 2 - 3, X(ts.at(-1)) - X(ts[0]), 4, 2); g.fill(); } g.fillStyle = r.on ? '#fff' : '#b9b9bf'; g.font = '600 11px system-ui'; g.fillText(r.name.length > 12 ? r.name.slice(0, 11) + '…' : r.name, 12, y + 16); for (const t of ts) { const p = r.on && picked != null && Math.abs(picked - t) < 1e-3, x = X(t), z = p ? 7 : 5; g.fillStyle = p ? '#ffd60a' : r.cam ? '#7db4ff' : '#fff'; g.beginPath(); g.moveTo(x, y + 12 - z); g.lineTo(x + z, y + 12); g.lineTo(x, y + 12 + z); g.lineTo(x - z, y + 12); g.fill(); } });
    g.restore(); g.fillStyle = rec ? '#ff453a' : '#fff'; g.fillRect(X(T) - 1, 0, 2, h); g.beginPath(); g.arc(X(T), 6, 5, 0, 7); g.fill();
  }
  let drag = null; cv.addEventListener('pointerdown', e => { if (playing) toggle(false); cv.setPointerCapture(e.pointerId); const x = e.offsetX, y = e.offsetY, R = rows(), i = Math.floor((y - TOP + scroll) / RH), r = y >= TOP ? R[i] : null; drag = {x, y, s: scroll}; if (r) { camSel = !!r.cam; if (r.o && r.o.id !== S.sel) c.select(r.o.id); let best = null, bd = 16; for (const t of times(r.k || {})) { const d = Math.abs(X(t) - x); if (d < bd) { bd = d; best = t; } } picked = best; if (best != null) { drag.k = r.k; drag.t = best; seek(best); navigator.vibrate?.(6); paint(); return; } } picked = null; seek(snap(Tx(x))); });
  cv.addEventListener('pointermove', e => { if (!drag) return; const t = snap(Tx(e.offsetX)); if (drag.k) { if (Math.abs(e.offsetX - drag.x) > 5 || drag.moved) { if (Math.abs(t - drag.t) > 1e-4 && !times(drag.k).some(x => Math.abs(x - t) < 1e-3)) { moveTime(drag.k, drag.t, t); drag.t = t; picked = t; drag.moved = true; seek(t); } } } else if (Math.abs(e.offsetY - drag.y) > 24 && Math.abs(e.offsetX - drag.x) < 12) { scroll = drag.s + drag.y - e.offsetY; paint(); } else seek(t); });
  const up = () => { if (!drag) return; const d = drag; drag = null; settle(); if (d.moved) done(); const o = cur(); if (o && S.gizmo && !camSel) c.attach(o); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { scroll += e.deltaY; paint(); }, {passive: true});
  cv.tabIndex = 0; cv.setAttribute('role', 'slider'); cv.setAttribute('aria-label', 'Timeline'); cv.addEventListener('keydown', e => { const k = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (k) { e.preventDefault(); e.stopPropagation(); seek(snap(T + k / F.fps * (e.shiftKey ? 10 : 1))); settle(); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); del(); } });
  addEventListener('keydown', e => { if (!open || e.target.matches?.('input,textarea,select,button,[contenteditable]') || e.metaKey || e.ctrlKey) return; if (e.code === 'Space') { e.preventDefault(); toggle(); } else if (e.key.toLowerCase() === 'k') { e.preventDefault(); keyNow(); } });
  new ResizeObserver(() => paint()).observe(cv);

  function show(on = true) { open = on; root.hidden = !on; document.body.toggleAttribute('data-anim', on); if (!on) { if (playing) toggle(false); } else { c.enter?.(); const side = document.getElementById('sheet')?.getBoundingClientRect(); if (side && innerWidth >= 900) document.documentElement.style.setProperty('--a3-side', Math.round(innerWidth - side.left) + 'px'); requestAnimationFrame(paint); if (!any()) toast('Pick an object and press Perform to act a move out, or set keys by hand.', 4200); } bump(); }

  /* exact movie: every frame is posed, drawn and encoded in turn, so a slow phone makes the same film as a fast desktop */
  async function movie() {
    if (busy) return; if (!any()) { toast('There is no movement to export yet.', 2400); return; } if (playing) toggle(false); busy = true; const ac = new AbortController(), keep = T, d = document.createElement('dialog'), p = document.createElement('progress'), l = document.createElement('p'), x = B('Cancel', '', () => ac.abort());
    d.style.cssText = 'padding:20px;border-radius:18px;max-width:min(330px,92vw);color:#eee;background:#1a1a1d;border:1px solid #fff3'; x.style.cssText = 'min-height:44px;padding:0 18px;border:0;border-radius:12px;margin-top:12px;font:600 14px system-ui'; l.textContent = 'Preparing…'; p.max = 1; p.value = 0; p.style.width = '100%'; d.append(l, p, x); d.addEventListener('cancel', e => { e.preventDefault(); ac.abort(); }); document.body.append(d); d.showModal();
    try { const r = await c.capture({edge: size, seconds: F.len, fps: F.fps, useCam: !!F.cam.p?.length}, ac.signal, (i, n) => { p.max = n; p.value = i; l.textContent = 'Frame ' + i + ' of ' + n; }, i => apply(i / F.fps)); d.close(); await c.deliver(r.blob, r.name); toast('Movie saved: ' + r.plan.width + ' × ' + r.plan.height + ', ' + r.plan.frames + ' frames.', 3600); }
    catch (e) { toast(e?.name === 'AbortError' ? 'Export cancelled.' : String(e?.message || e), 4600); } finally { if (d.open) d.close(); d.remove(); busy = false; T = keep; apply(T); settle(); paint(); await wait(); }
  }
  /* glTF clips for the objects in list; nodeOf gives the exported copy of an object's holder */
  function clips(list, nodeOf) { const tr = []; for (const o of list) { if (!o.keys) continue; const n = nodeOf(o); if (!n) continue; n.name ||= 'object_' + o.id; n.name = THREE.PropertyBinding.sanitizeNodeName(n.name) + '_' + o.id; for (const [k, prop, K] of [['p', 'position', THREE.VectorKeyframeTrack], ['q', 'quaternion', THREE.QuaternionKeyframeTrack], ['s', 'scale', THREE.VectorKeyframeTrack]]) if (o.keys[k]?.length > 1) { const b = bake(o.keys[k], F.len, F.fps, k === 'q'); tr.push(new K(n.name + '.' + prop, b.times, b.values)); } } return tr.length ? [new THREE.AnimationClip('n0ise', F.len, tr)] : []; }
  return {tick, show, toggle, seek, keyNow, perform, apply, clips, movie, paint, any, get open() { return open; }, get T() { return T; }, get busy() { return busy; }, cover: () => open && innerWidth < 900 ? root.getBoundingClientRect().height + 12 : 0, get camSel() { return camSel; }, set camSel(v) { camSel = v; },
    save: () => any() || F.len !== 4 ? {len: F.len, fps: F.fps, loop: F.loop, cam: F.cam} : undefined,
    load(d) { T = 0; F.len = Math.min(600, Math.max(.5, +d?.len || 4)); F.fps = [24, 25, 30, 60].includes(d?.fps) ? d.fps : 30; F.loop = d?.loop !== false; F.cam = clean(d?.cam) || {}; paint(); }, clean};
}
