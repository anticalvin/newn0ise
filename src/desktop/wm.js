// Window manager: stacking, focus, drag, 8-way resize, snap zones, minimise, maximise, close. It knows nothing about what a window shows; the caller supplies `build(body, win)`.
// Cost: a window is moved with transform only, pointer moves are coalesced to one rAF, iframes are shielded (pointer-events:none) while dragging so no move is ever lost,
// and nothing runs per frame while nothing is being dragged.
import { clamp, el, btn, reducedMotion } from './util.js';
import { snapZone, zoneRect, fitRect, resizeRect, cascade } from './snap.js';

const MIN = [300, 200];
export function createWM({ layer, work, narrow, onChange, onFocus, dockTarget }) {
  const wins = new Map(), stack = []; let active = null, seq = 0, ghost = null;
  const notify = () => onChange && onChange();
  const reduced = () => reducedMotion();
  const effective = w => {
    const k = work();
    if (narrow()) return k;
    if (w.mode === 'max') return k;
    if (w.mode === 'snap') return zoneRect(w.snap, k) || w.rect;
    return fitRect(w.rect, k, w.minSize);
  };
  function apply(w) {
    const r = effective(w), s = w.el.style;
    s.transform = `translate3d(${r.x}px,${r.y}px,0)`; s.width = r.w + 'px'; s.height = r.h + 'px';
    const full = narrow() || w.mode === 'max';
    w.el.classList.toggle('max', full); w.el.classList.toggle('snapped', !full && w.mode === 'snap');
    w.el.dataset.mode = narrow() ? 'max' : w.mode;
    const mx = w.el.querySelector('.traffic .max'); if (mx) mx.setAttribute('aria-label', full ? 'Restore window size' : 'Zoom window');
  }
  function zOrder() { stack.forEach((id, i) => { const w = wins.get(id); if (w) w.el.style.zIndex = 10 + i; }); }
  function top() { for (let i = stack.length - 1; i >= 0; i--) { const w = wins.get(stack[i]); if (w && !w.min) return w; } return null; }
  function focus(id, { moveFocus = true } = {}) {
    const w = typeof id === 'string' ? wins.get(id) : id; if (!w) return null;
    if (w.min) restore(w);
    const i = stack.indexOf(w.id); if (i >= 0) stack.splice(i, 1); stack.push(w.id); zOrder();
    if (active !== w) { active = w; for (const x of wins.values()) x.el.classList.toggle('active', x === w); onFocus && onFocus(w); notify(); }
    if (moveFocus && w.content && w.content.focus) w.content.focus();
    return w;
  }
  function unfocusTo() { const t = top(); if (t) focus(t); else { active = null; for (const x of wins.values()) x.el.classList.remove('active'); onFocus && onFocus(null); } }
  function anim(w, kind) {
    if (reduced() || !w.el.animate) return Promise.resolve();
    let kf;
    if (kind === 'in') kf = [{ opacity: 0, scale: '.95' }, { opacity: 1, scale: '1' }];
    else if (kind === 'out') kf = [{ opacity: 1, scale: '1' }, { opacity: 0, scale: '.95' }];
    else { const t = dockTarget && dockTarget(w.app), r = effective(w); const dx = t ? t.x - (r.x + r.w / 2) : 0, dy = t ? t.y - (r.y + r.h / 2) : 80; kf = kind === 'min' ? [{ opacity: 1, translate: '0 0', scale: '1' }, { opacity: 0, translate: `${dx}px ${dy}px`, scale: '.15' }] : [{ opacity: 0, translate: `${dx}px ${dy}px`, scale: '.15' }, { opacity: 1, translate: '0 0', scale: '1' }]; }
    return w.el.animate(kf, { duration: kind === 'in' || kind === 'out' ? 140 : 220, easing: 'cubic-bezier(.2,.8,.2,1)' }).finished.catch(() => {});
  }

  function open(spec) {
    let id = spec.id; if (wins.has(id)) { focus(id); return wins.get(id); }
    const w = { id, app: spec.app, title: spec.title, arg: spec.arg || null, minSize: spec.minSize || MIN, mode: 'normal', snap: null, restore: null, min: false };
    const k = work();
    const size = spec.size || [640, 420];
    w.rect = spec.rect ? { ...spec.rect } : cascade(seq++, size, k);
    if (spec.state) { w.mode = spec.state.mode || 'normal'; w.snap = spec.state.snap || null; w.restore = spec.state.restore || null; }
    const root = w.el = el('section', 'win', null, { 'aria-label': spec.title, role: 'group' }); root.dataset.app = spec.app;
    const bar = w.bar = el('div', 'titlebar'), traffic = el('div', 'traffic');
    const mk = (cls, label, glyph, fn) => { const b = btn(glyph, e => { e.stopPropagation(); fn(); }, cls, { 'aria-label': label, title: label }); b.addEventListener('pointerdown', e => e.stopPropagation()); return b; };
    traffic.append(mk('close', 'Close window', '×', () => close(w)), mk('min', 'Minimise window', '−', () => minimize(w)), mk('max', 'Zoom window', '+', () => toggleMax(w)));
    w.titleEl = el('div', 'wtitle', spec.title);
    const tools = el('div', 'tbtools');
    for (const a of spec.actions || []) tools.append(mk('tool', a.label, a.glyph, () => a.run(w)));
    bar.append(traffic, w.titleEl, tools);
    w.body = el('div', 'body');
    root.append(bar, w.body);
    for (const dir of ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']) { const h = el('div', 'rz rz-' + dir); h.dataset.dir = dir; h.addEventListener('pointerdown', e => startResize(w, e, dir)); root.append(h); }
    bar.addEventListener('pointerdown', e => startDrag(w, e));
    bar.addEventListener('dblclick', e => { if (!e.target.closest('button')) toggleMax(w); });
    root.addEventListener('pointerdown', () => { if (active !== w) focus(w, { moveFocus: false }); }, true);
    wins.set(id, w); stack.push(id); layer.append(root); apply(w); zOrder();
    w.content = spec.build ? spec.build(w.body, w) : null;
    if (spec.state && spec.state.min) { w.min = true; root.classList.add('min'); w.content && w.content.hide && w.content.hide(); }
    else { w.content && w.content.show && w.content.show(); focus(w); anim(w, 'in'); }
    notify(); return w;
  }
  function close(w) {
    w = typeof w === 'string' ? wins.get(w) : w; if (!w) return;
    const done = () => { try { w.content && w.content.destroy && w.content.destroy(); } catch (e) { console.warn(e); } w.el.remove(); wins.delete(w.id); const i = stack.indexOf(w.id); if (i >= 0) stack.splice(i, 1); if (active === w) { active = null; unfocusTo(); } notify(); };
    w.el.style.pointerEvents = 'none'; anim(w, 'out').then(done);
  }
  function minimize(w) {
    w = typeof w === 'string' ? wins.get(w) : w; if (!w || w.min) return;
    w.min = true; w.content && w.content.hide && w.content.hide();
    anim(w, 'min').then(() => { if (w.min) w.el.classList.add('min'); });
    if (active === w) { active = null; unfocusTo(); }
    notify();
  }
  function restore(w) {
    if (!w.min) return; w.min = false; w.el.classList.remove('min'); apply(w); w.content && w.content.show && w.content.show(); anim(w, 'restore'); notify();
  }
  function keepRestore(w) { if (w.mode === 'normal') w.restore = { ...w.rect }; }
  function toggleMax(w) {
    if (narrow()) return;
    if (w.mode === 'max') { w.mode = 'normal'; if (w.restore) w.rect = { ...w.restore }; w.snap = null; } else { keepRestore(w); w.mode = 'max'; w.snap = null; }
    apply(w); focus(w, { moveFocus: false }); notify();
  }
  function snapTo(w, zone) {
    if (narrow()) return; if (!zone) return;
    if (zone === 'max') { keepRestore(w); w.mode = 'max'; w.snap = null; } else { keepRestore(w); w.mode = 'snap'; w.snap = zone; }
    apply(w); notify();
  }
  function unsnap(w) { if (w.mode === 'normal') return; w.mode = 'normal'; w.snap = null; if (w.restore) w.rect = { ...w.restore }; apply(w); notify(); }
  /** Alt + arrow. left/right half, up zoom, down restore (or minimise when already floating). */
  function arrow(w, dir) {
    if (!w || narrow()) return;
    if (dir === 'left') w.snap === 'left' && w.mode === 'snap' ? unsnap(w) : snapTo(w, 'left');
    else if (dir === 'right') w.snap === 'right' && w.mode === 'snap' ? unsnap(w) : snapTo(w, 'right');
    else if (dir === 'up') w.mode === 'max' ? unsnap(w) : snapTo(w, 'max');
    else if (dir === 'down') w.mode === 'normal' ? minimize(w) : unsnap(w);
  }

  function ghostEl() { if (!ghost) { ghost = el('div', 'snapghost'); ghost.hidden = true; layer.append(ghost); } return ghost; }
  function showGhost(r) { const g = ghostEl(); if (!r) { g.hidden = true; return; } g.hidden = false; g.style.transform = `translate3d(${r.x}px,${r.y}px,0)`; g.style.width = r.w + 'px'; g.style.height = r.h + 'px'; }

  function startDrag(w, e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('button')) return;
    focus(w);
    if (narrow()) return;
    e.preventDefault();
    const bar = w.bar; try { bar.setPointerCapture(e.pointerId); } catch (x) { /* synthetic events */ }
    const lb = layer.getBoundingClientRect(); let s = { x: e.clientX, y: e.clientY, r: { ...effective(w) } }, moved = false, zone = null, raf = 0, last = e;
    const tick = () => {
      raf = 0; const dx = last.clientX - s.x, dy = last.clientY - s.y, k = work();
      if (!moved) { if (Math.hypot(dx, dy) < 4) return; moved = true; layer.classList.add('dragging'); bar.classList.add('grabbing');
        if (w.mode !== 'normal') { const rr = w.restore || { x: 0, y: 0, w: Math.min(720, s.r.w), h: Math.min(480, s.r.h) }; const ratio = clamp((s.x - lb.left - s.r.x) / s.r.w, .1, .9); w.rect = { w: rr.w, h: rr.h, x: s.x - lb.left - ratio * rr.w, y: s.y - lb.top - 14 }; w.mode = 'normal'; w.snap = null; s = { x: last.clientX, y: last.clientY, r: { ...w.rect } }; apply(w); } }
      const nx = clamp(s.r.x + (last.clientX - s.x), k.x - s.r.w + 120, k.x + k.w - 120), ny = clamp(s.r.y + (last.clientY - s.y), k.y, k.y + k.h - 36);
      w.rect = { x: nx, y: ny, w: s.r.w, h: s.r.h }; apply(w);
      zone = snapZone(last.clientX - lb.left, last.clientY - lb.top, k); showGhost(zone ? zoneRect(zone, k) : null);
    };
    const mv = ev => { last = ev; if (!raf) raf = requestAnimationFrame(tick); };
    const end = ev => {
      bar.removeEventListener('pointermove', mv); bar.removeEventListener('pointerup', end); bar.removeEventListener('pointercancel', end); bar.removeEventListener('lostpointercapture', end);
      if (raf) { cancelAnimationFrame(raf); raf = 0; if (ev && ev.type !== 'pointercancel') { last = ev; tick(); } }
      layer.classList.remove('dragging'); bar.classList.remove('grabbing'); showGhost(null);
      if (moved && zone && ev && ev.type !== 'pointercancel') snapTo(w, zone); else if (moved) { w.rect = fitRect(w.rect, work(), w.minSize); apply(w); }
      if (moved) notify();
      // a quick second tap on a touch screen is a double tap: zoom
      if (!moved && ev && ev.pointerType === 'touch') { const t = performance.now(); if (w._tap && t - w._tap < 320) { w._tap = 0; toggleMax(w); } else w._tap = t; }
    };
    bar.addEventListener('pointermove', mv); bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end); bar.addEventListener('lostpointercapture', end);
  }
  function startResize(w, e, dir) {
    if (e.pointerType === 'mouse' && e.button !== 0) return; if (narrow()) return;
    e.preventDefault(); e.stopPropagation(); focus(w, { moveFocus: false });
    const h = e.currentTarget; try { h.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ }
    if (w.mode !== 'normal') { keepRestore(w); w.rect = { ...effective(w) }; w.mode = 'normal'; w.snap = null; apply(w); }
    const start = { ...w.rect }, ox = e.clientX, oy = e.clientY; let raf = 0, last = e; layer.classList.add('dragging');
    const tick = () => { raf = 0; w.rect = resizeRect(start, dir, last.clientX - ox, last.clientY - oy, work(), w.minSize); apply(w); };
    const mv = ev => { last = ev; if (!raf) raf = requestAnimationFrame(tick); };
    const end = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', end); h.removeEventListener('pointercancel', end); h.removeEventListener('lostpointercapture', end); if (raf) { cancelAnimationFrame(raf); tick(); } layer.classList.remove('dragging'); notify(); };
    h.addEventListener('pointermove', mv); h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end); h.addEventListener('lostpointercapture', end);
  }
  function relayout() { for (const w of wins.values()) if (!w.min) apply(w); }
  function cycle(dir = 1) { const vis = stack.filter(id => !wins.get(id).min); if (vis.length < 2) { const m = stack.map(id => wins.get(id)).find(x => x.min); if (m) focus(m); return; } const id = dir > 0 ? vis[0] : vis[vis.length - 2]; focus(id); }
  function serialize() { return stack.map(id => { const w = wins.get(id); return { id: w.id, app: w.app, arg: w.arg, rect: { ...w.rect }, restore: w.restore ? { ...w.restore } : null, mode: w.mode, snap: w.snap, min: w.min }; }); }
  return {
    open, close, minimize, restore, focus, toggleMax, snapTo, arrow, cycle, relayout, serialize,
    get: id => wins.get(id) || null, all: () => [...wins.values()], get active() { return active; }, topWindow: top, count: () => wins.size,
    setTitle(w, t) { w.title = t; w.titleEl.textContent = t; w.el.setAttribute('aria-label', t); },
  };
}
