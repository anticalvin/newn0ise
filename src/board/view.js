// The infinite canvas: camera, gestures (one finger, two-finger pinch, wheel, mouse), tools, selection and transforms.
// Draws with render.js, reads and writes the document through Board transactions (one gesture = one undo step).
import { drawBoard, drawObject, measureText, fitCamera, contentBox } from './render.js';
import { uid, bounds, hitLeaf, unionBounds } from './doc.js';

export const COLORS = ['#ede8df', '#ffffff', '#6b6760', '#0c0b0b', '#ff6b5e', '#f0c46a', '#8fd6a0', '#9fc2ff', '#c4a8ff', '#ff9ec7'];
export const STICKY = ['#f0c46a', '#ff9ec7', '#9fc2ff', '#8fd6a0', '#c4a8ff', '#ede8df'];
const HANDLE_R = 11, HIT_R = 24, ROT_OFF = 34, LP_MS = 480;
const MIN_Z = 0.02, MAX_Z = 40;
const SIZES = { rect: [180, 120], ellipse: [160, 120], triangle: [160, 140], diamond: [160, 140], sticky: [200, 200], frame: [380, 260] };

export class View {
  /** host: {canvas, board, images, onSelect, onTool, onEditText, onMenu, onLocked, onHaptic, onChange, onCamera} */
  constructor(host) {
    Object.assign(this, host);
    this.ctx = this.canvas.getContext('2d');
    this.cam = { ...this.board.camera };
    this.W = 1; this.H = 1; this.dpr = 1;
    this.tool = 'select'; this.shape = 'rect'; this.pen = 'pen'; this.sel = new Set(); this.multi = false; this.snap = true;
    this.style = { stroke: '#ede8df', fill: 'none', sw: 4, inkSw: 4, hlSw: 22, size: 32, dash: 0 };
    this.tstyle = { font: 'sans', weight: 400, italic: false, align: 'left', lh: 1.25, ls: 0, bg: 'none', list: 'none' };
    this.pointers = new Map(); this.g = null; this.live = null; this.marquee = null; this.fling = null; this.penAt = 0; this.editing = null; this.guides = []; this.hint = null; this.visible = [];
    this._raf = 0; this._bind();
    this.unsub = this.board.on(() => this.invalidate());
    new ResizeObserver(() => this.resize()).observe(this.canvas.parentElement || this.canvas);
    this.resize();
  }
  destroy() { cancelAnimationFrame(this._raf); this.unsub(); this._off && this._off(); }

  /* ----- camera ----- */
  resize() {
    const r = (this.canvas.parentElement || this.canvas).getBoundingClientRect(); this.dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.W = Math.max(1, r.width); this.H = Math.max(1, r.height);
    this.canvas.width = Math.round(this.W * this.dpr); this.canvas.height = Math.round(this.H * this.dpr); this.canvas.style.width = this.W + 'px'; this.canvas.style.height = this.H + 'px';
    this.invalidate();
  }
  toWorld(sx, sy) { return [sx / this.cam.z + this.cam.x, sy / this.cam.z + this.cam.y]; }
  toScreen(wx, wy) { return [(wx - this.cam.x) * this.cam.z, (wy - this.cam.y) * this.cam.z]; }
  zoomAt(sx, sy, z) { z = Math.min(MAX_Z, Math.max(MIN_Z, z)); const [wx, wy] = this.toWorld(sx, sy); this.cam.z = z; this.cam.x = wx - sx / z; this.cam.y = wy - sy / z; this.camChanged(); }
  panBy(dx, dy) { this.cam.x -= dx / this.cam.z; this.cam.y -= dy / this.cam.z; this.camChanged(); }
  camChanged() { this.board.camera.x = this.cam.x; this.board.camera.y = this.cam.y; this.board.camera.z = this.cam.z; this.onCamera && this.onCamera(this.cam); this.invalidate(); }
  flyTo(t, ms = 320) {
    cancelAnimationFrame(this._fly); const a = { ...this.cam }, t0 = performance.now();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || ms <= 1) { Object.assign(this.cam, t); this.camChanged(); return; }
    const step = now => { const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3); this.cam.z = a.z * Math.pow(t.z / a.z, e); this.cam.x = a.x + (t.x - a.x) * e; this.cam.y = a.y + (t.y - a.y) * e; this.camChanged(); if (k < 1) this._fly = requestAnimationFrame(step); };
    this._fly = requestAnimationFrame(step);
  }
  fit(ids) { const box = ids && ids.length ? this.board.boundsOf(ids) : contentBox(this.board); this.flyTo(fitCamera(box, this.W, this.H, 56, ids && ids.length ? 4 : 1.5)); }
  zoomBy(f) { cancelAnimationFrame(this._fly); const [wx, wy] = this.toWorld(this.W / 2, this.H / 2), z = Math.min(MAX_Z, Math.max(MIN_Z, this.cam.z * f)); this.flyTo({ z, x: wx - this.W / 2 / z, y: wy - this.H / 2 / z }, 220); }

  /* ----- selection ----- */
  setSel(ids) { this.sel = new Set(ids.filter(i => this.board.get(i))); this.invalidate(); this.onSelect && this.onSelect([...this.sel]); }
  selLeaves() { const out = []; for (const id of this.sel) this.board.leavesOf(id, out); return out; }
  setTool(t) { this.tool = t; this.cancelLP(); if (t !== 'select') this.setSel([]); this.canvas.dataset.tool = t; this.onTool && this.onTool(t); this.invalidate(); }
  selLocked() { const l = this.selLeaves(); return l.length > 0 && l.some(o => o.locked); }
  frame() {
    if (!this.sel.size) return null;
    const ls = this.selLeaves(); if (!ls.length) return null;
    if (this.sel.size === 1 && ls.length === 1 && ls[0].type !== 'line') { const o = ls[0]; return { cx: o.x + o.w / 2, cy: o.y + o.h / 2, w: o.w, h: o.h, r: o.r || 0, single: o }; }
    if (ls.length === 1 && ls[0].type === 'line') return { line: ls[0] };
    const b = this.board.boundsOf([...this.sel]); return { cx: (b.minX + b.maxX) / 2, cy: (b.minY + b.maxY) / 2, w: b.maxX - b.minX, h: b.maxY - b.minY, r: 0 };
  }
  handles(f) {
    if (!f) return [];
    if (f.line) return [{ k: 'p1', x: f.line.x, y: f.line.y }, { k: 'p2', x: f.line.x2, y: f.line.y2 }];
    const c = Math.cos(f.r), s = Math.sin(f.r), pt = (lx, ly) => ({ x: f.cx + lx * c - ly * s, y: f.cy + lx * s + ly * c });
    const hw = f.w / 2, hh = f.h / 2, out = [{ k: 'nw', ...pt(-hw, -hh) }, { k: 'ne', ...pt(hw, -hh) }, { k: 'se', ...pt(hw, hh) }, { k: 'sw', ...pt(-hw, hh) }];
    const off = ROT_OFF / this.cam.z; out.push({ k: 'rot', ...pt(0, -hh - off) }); return out;
  }
  hitHandle(sx, sy) {
    const f = this.frame(); if (!f || this.selLocked()) return null;
    let best = null, bd = HIT_R * (this.pointerType === 'mouse' ? .6 : 1);
    for (const h of this.handles(f)) { const [px, py] = this.toScreen(h.x, h.y), d = Math.hypot(px - sx, py - sy); if (d <= bd) { bd = d; best = h; } }
    return best;
  }

  /* ----- locks: every locked object wears a badge you can tap ----- */
  lockedRoots() {
    const seen = new Map();
    for (const id of this.visible) { const o = this.board.get(id); if (!o || !o.locked) continue; const r = this.board.rootOf(id); if (seen.has(r)) continue; seen.set(r, this.board.leavesOf(r).every(l => l.locked)); }
    return [...seen].filter(([, all]) => all).map(([r]) => r);
  }
  badgePos(root) { const b = this.board.boundsOf([root]), [x, y] = this.toScreen(b.maxX, b.minY); return [Math.min(this.W - 22, Math.max(22, x + 4)), Math.min(this.H - 22, Math.max(70, y - 4))]; }
  lockBadgeAt(sx, sy) { for (const r of this.lockedRoots()) { const [x, y] = this.badgePos(r); if (Math.hypot(x - sx, y - sy) <= 22) return r; } return null; }
  unlock(ids) { this.board.transact(b => b.setLocked(ids, false)); this.onChange && this.onChange(); this.onHaptic && this.onHaptic(); this.invalidate(); this.onSelect && this.onSelect([...this.sel]); }

  /* ----- pointer handling ----- */
  _bind() {
    const c = this.canvas; c.style.touchAction = 'none';
    const on = (t, f, o) => { c.addEventListener(t, f, o); (this._offs ||= []).push(() => c.removeEventListener(t, f, o)); };
    on('pointerdown', e => this.down(e)); on('pointermove', e => this.move(e)); on('pointerup', e => this.up(e)); on('pointercancel', e => this.up(e, true));
    on('wheel', e => this.wheel(e), { passive: false }); on('dblclick', e => this.dbl(e));
    on('contextmenu', e => { e.preventDefault(); if (e.pointerType === 'touch' || this.g?.fired) return; const [sx, sy] = this.pos(e); this.menuAt(sx, sy); });
    this._off = () => this._offs.forEach(f => f());
  }
  pos(e) { const r = this.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  cancelLP() { if (this.g && this.g.lp) { clearTimeout(this.g.lp); this.g.lp = 0; } }
  /** the long-press menu: on an object its context menu, on empty canvas the Add menu at that point */
  menuAt(sx, sy) {
    const [wx, wy] = this.toWorld(sx, sy), hit = this.board.pick(wx, wy, 8 / this.cam.z);
    this.onHaptic && this.onHaptic();
    if (hit) { if (!this.sel.has(hit)) this.setSel([hit]); this.onMenu && this.onMenu({ kind: 'object', x: sx, y: sy, wx, wy, ids: [...this.sel] }); }
    else { this.setSel([]); this.onMenu && this.onMenu({ kind: 'add', x: sx, y: sy, wx, wy }); }
  }
  down(e) {
    if (e.pointerType === 'mouse' && e.button === 2) return;
    this.onPointerDown && this.onPointerDown();
    if (this.editing) { this.onEditEnd && this.onEditEnd(); }
    cancelAnimationFrame(this._fly); this.fling = null; this.pointerType = e.pointerType;
    const [sx, sy] = this.pos(e); try { this.canvas.setPointerCapture(e.pointerId); } catch { /* synthetic or finished pointer */ }
    if (e.pointerType === 'pen') this.penAt = performance.now();
    this.pointers.set(e.pointerId, { sx, sy, t: performance.now(), type: e.pointerType });
    if (this.pointers.size === 2) { this.startPinch(); return; }
    if (this.pointers.size > 2) return;
    const touchAfterPen = e.pointerType === 'touch' && performance.now() - this.penAt < 2500;
    const panKey = e.button === 1 || this.space || this.tool === 'hand';
    const [wx, wy] = this.toWorld(sx, sy);
    this.g = { id: e.pointerId, sx, sy, wx, wy, t: performance.now(), moved: false, kind: null, type: e.pointerType, vel: [0, 0], last: [sx, sy, performance.now()] };
    if (panKey || touchAfterPen) { this.g.kind = 'pan'; return; }
    if (this.tool === 'pen') { this.g.kind = 'ink'; const hl = this.pen === 'hl'; this.live = { pts: [[wx, wy, e.pointerType === 'pen' ? e.pressure : .5]], sw: (hl ? this.style.hlSw : this.style.inkSw) / this.cam.z, stroke: this.style.stroke, hl, opacity: hl ? .4 : 1 }; this.invalidate(); return; }
    if (this.tool === 'text') { this.g.kind = 'text'; return; }
    if (this.tool === 'shape') { this.g.kind = 'shape'; return; }
    // select tool: lock badges first, then handles, then objects
    const lb = this.lockBadgeAt(sx, sy); if (lb) { this.g.kind = 'badge'; this.g.hit = lb; return; }
    const h = this.hitHandle(sx, sy);
    if (h) { this.beginTransform(h, wx, wy); return; }
    const hit = this.board.pick(wx, wy, 8 / this.cam.z);
    const g = this.g;
    if (hit) {
      g.hit = hit;
      if (e.shiftKey || this.multi) g.kind = 'toggle';
      else { if (!this.sel.has(hit)) this.setSel([hit]); g.kind = 'move'; this.beginMove(); }
    } else { g.kind = e.pointerType === 'mouse' || this.multi ? 'marquee' : 'pan-or-marquee'; if (g.kind === 'marquee') this.marquee = { x0: wx, y0: wy, x1: wx, y1: wy }; if (!e.shiftKey && !this.multi) g.clear = true; }
    if (e.pointerType !== 'mouse' || !hit || true) g.lp = setTimeout(() => this.fireLP(g), LP_MS);
  }
  fireLP(g) {
    if (this.g !== g || g.moved || this.pointers.size !== 1 || this.pinch) return; g.lp = 0; g.fired = true; g.kind = 'lp'; this.marquee = null;
    if (this.board.tx) this.board.cancel(); this.menuAt(g.sx, g.sy);
  }
  move(e) {
    const p = this.pointers.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') this.hover(e); return; }
    const [sx, sy] = this.pos(e), t = performance.now(); p.sx = sx; p.sy = sy;
    if (this.pinch && this.pointers.size >= 2) { this.doPinch(); return; }
    const g = this.g; if (!g || g.id !== e.pointerId) return;
    const dist = Math.hypot(sx - g.sx, sy - g.sy);
    if (!g.moved && dist > (g.type === 'mouse' ? 3 : 7)) { g.moved = true; this.cancelLP(); }
    if (g.kind === 'lp') return;
    const [wx, wy] = this.toWorld(sx, sy);
    switch (g.kind) {
      case 'pan': case 'pan-or-marquee': {
        if (g.kind === 'pan-or-marquee' && !g.moved) break;
        g.kind = 'pan';
        const dt = Math.max(1, t - g.last[2]); g.vel = [(sx - g.last[0]) / dt, (sy - g.last[1]) / dt]; g.last = [sx, sy, t];
        this.panBy(sx - (g.px ?? g.sx), sy - (g.py ?? g.sy)); g.px = sx; g.py = sy; break;
      }
      case 'marquee': this.marquee = { x0: g.wx, y0: g.wy, x1: wx, y1: wy }; this.marqueeSel(); this.invalidate(); break;
      case 'move': if (g.moved) this.doMove(wx, wy, e); break;
      case 'ink': {
        const L = this.live, ev = e.getCoalescedEvents ? e.getCoalescedEvents() : [e], r = this.canvas.getBoundingClientRect();
        for (const q of (ev.length ? ev : [e])) {
          const [qx, qy] = this.toWorld(q.clientX - r.left, q.clientY - r.top), last = L.pts[L.pts.length - 1], pr = e.pointerType === 'pen' ? (q.pressure || .5) : .5;
          if (Math.hypot(qx - last[0], qy - last[1]) * this.cam.z < 1.6) continue;
          const a = 0.55; L.pts.push([last[0] + (qx - last[0]) * a, last[1] + (qy - last[1]) * a, last[2] + (pr - last[2]) * .5]);
        }
        this.invalidate(); break;
      }
      case 'shape': if (g.moved) { this.live = this.shapeFrom(g.wx, g.wy, wx, wy, e.shiftKey); this.invalidate(); } break;
      case 'xf': this.doTransform(wx, wy, e); break;
    }
  }
  up(e, cancel) {
    const p = this.pointers.get(e.pointerId); this.pointers.delete(e.pointerId);
    if (this.pinch) { if (this.pointers.size < 2) { this.pinch = null; this.g = null; this.board.tx && this.board.cancel(); const rest = [...this.pointers.values()][0]; if (rest) this.g = { id: [...this.pointers.keys()][0], kind: 'pan', sx: rest.sx, sy: rest.sy, px: rest.sx, py: rest.sy, t: performance.now(), moved: true, type: rest.type, vel: [0, 0], last: [rest.sx, rest.sy, performance.now()] }; } return; }
    const g = this.g; if (!g || g.id !== e.pointerId || !p) return; this.cancelLP(); this.g = null;
    const [wx, wy] = this.toWorld(...this.pos(e));
    if (cancel) { this.board.tx && this.board.cancel(); this.live = null; this.marquee = null; this.guides = []; this.hint = null; this.invalidate(); return; }
    switch (g.kind) {
      case 'pan': case 'pan-or-marquee':
        if (!g.moved && g.kind === 'pan-or-marquee') { if (g.clear) this.setSel([]); }
        else if (g.moved && Math.hypot(...g.vel) > .25 && performance.now() - g.last[2] < 80) this.startFling(g.vel);
        break;
      case 'lp': break;
      case 'badge': { const r = g.hit; if (!g.moved) { this.setSel([r]); this.unlock([r]); } break; }
      case 'toggle': { const s = new Set(this.sel); if (s.has(g.hit)) s.delete(g.hit); else s.add(g.hit); this.setSel([...s]); break; }
      case 'move': this.guides = []; if (this.board.tx) { this.board.commit(); this.onChange && this.onChange(); } else if (!g.moved && this.sel.size === 1 && g.hit) { const o = this.board.get(g.hit); if (o && (o.type === 'text' || o.type === 'sticky' || o.type === 'frame') && !o.locked && this.lastTap && this.lastTap.id === g.hit && performance.now() - this.lastTap.t < 400) this.editText(o); this.lastTap = { id: g.hit, t: performance.now() }; } this.invalidate(); break;
      case 'marquee': this.marquee = null; this.invalidate(); break;
      case 'xf': this.finishTransform(); break;
      case 'ink': this.live && this.live.pts.push([wx, wy, this.live.pts[this.live.pts.length - 1][2]]); this.finishInk(); break;
      case 'text': if (!g.moved) this.newText(wx, wy); break;
      case 'shape': this.finishShape(g, wx, wy); break;
    }
  }
  hover(e) { const [sx, sy] = this.pos(e); if (this.tool !== 'select') { this.canvas.style.cursor = this.tool === 'hand' ? 'grab' : 'crosshair'; return; } const h = this.hitHandle(sx, sy); const [wx, wy] = this.toWorld(sx, sy); this.canvas.style.cursor = this.lockBadgeAt(sx, sy) ? 'pointer' : h ? (h.k === 'rot' ? 'grab' : 'nwse-resize') : this.board.pick(wx, wy, 8 / this.cam.z) ? 'move' : 'default'; }
  dbl(e) { if (this.tool !== 'select') return; const [wx, wy] = this.toWorld(...this.pos(e)), id = this.board.pick(wx, wy, 8 / this.cam.z), o = id && this.board.get(id); if (o && (o.type === 'text' || o.type === 'sticky' || o.type === 'frame') && !o.locked) this.editText(o); else if (!id) this.newText(wx, wy); }
  wheel(e) {
    e.preventDefault(); cancelAnimationFrame(this._fly); const [sx, sy] = this.pos(e);
    const line = e.deltaMode === 1 ? 16 : 1, dy = e.deltaY * line, dx = e.deltaX * line;
    const mouseWheel = !e.ctrlKey && e.deltaX === 0 && Number.isInteger(e.deltaY) && Math.abs(e.deltaY) >= 50;
    if (e.ctrlKey || e.metaKey || mouseWheel) this.zoomAt(sx, sy, this.cam.z * Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0016)));
    else this.panBy(-dx, -dy);
  }
  startFling(v) {
    let vx = v[0] * 16, vy = v[1] * 16; const step = () => { if (!this.fling) return; vx *= .94; vy *= .94; if (Math.hypot(vx, vy) < .15) { this.fling = null; return; } this.panBy(vx, vy); this._fl = requestAnimationFrame(step); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; this.fling = true; this._fl = requestAnimationFrame(step);
  }
  startPinch() {
    this.cancelLP(); if (this.board.tx) this.board.cancel(); this.live = null; this.marquee = null; this.guides = []; this.g = null;
    const [a, b] = [...this.pointers.values()]; this.pinch = { d: Math.hypot(a.sx - b.sx, a.sy - b.sy) || 1, cx: (a.sx + b.sx) / 2, cy: (a.sy + b.sy) / 2, z: this.cam.z };
    const [wx, wy] = this.toWorld(this.pinch.cx, this.pinch.cy); this.pinch.wx = wx; this.pinch.wy = wy;
  }
  doPinch() {
    const [a, b] = [...this.pointers.values()], P = this.pinch, d = Math.hypot(a.sx - b.sx, a.sy - b.sy) || 1, cx = (a.sx + b.sx) / 2, cy = (a.sy + b.sy) / 2;
    const z = Math.min(MAX_Z, Math.max(MIN_Z, P.z * d / P.d)); this.cam.z = z; this.cam.x = P.wx - cx / z; this.cam.y = P.wy - cy / z; this.camChanged();
  }

  /* ----- move (with snapping, frames that carry their contents, connectors that follow) ----- */
  beginMove() {
    const leaves = new Map(this.selLeaves().map(o => [o.id, o]));
    for (const id of this.sel) { const o = this.board.get(id); if (o && o.type === 'frame') for (const r of this.board.frameContents(id)) for (const l of this.board.leavesOf(r)) leaves.set(l.id, l); }
    this.start = new Map([...leaves].map(([id, o]) => [id, JSON.parse(JSON.stringify(o))]));
    this.startBox = unionBounds([...this.start.values()].map(o => bounds(o, this.board)));
    this.others = null;
  }
  snapCandidates() {
    if (this.others) return this.others; const xs = [], ys = [], v = this.visibleBox(), skip = new Set(this.start.keys());
    for (const id of this.board.query(v.x0, v.y0, v.x1, v.y1)) { if (skip.has(id)) continue; const o = this.board.get(id); if (o.type === 'line' || o.type === 'ink' && o.hl) continue; const b = bounds(o, this.board); xs.push(b.minX, (b.minX + b.maxX) / 2, b.maxX); ys.push(b.minY, (b.minY + b.maxY) / 2, b.maxY); if (xs.length > 900) break; }
    return (this.others = { xs, ys });
  }
  visibleBox() { return { x0: this.cam.x, y0: this.cam.y, x1: this.cam.x + this.W / this.cam.z, y1: this.cam.y + this.H / this.cam.z }; }
  doMove(wx, wy, e) {
    const g = this.g; if (this.selLocked()) { if (!g.warned) { g.warned = true; this.onLocked && this.onLocked(); } return; }
    if (!this.board.tx) { this.board.begin(); this.detachMoved(); }
    let dx = wx - g.wx, dy = wy - g.wy; this.guides = [];
    if (this.snap && !(e && e.altKey)) {
      const sb = this.startBox, th = 7 / this.cam.z, c = this.snapCandidates(), bx = [sb.minX + dx, (sb.minX + sb.maxX) / 2 + dx, sb.maxX + dx], by = [sb.minY + dy, (sb.minY + sb.maxY) / 2 + dy, sb.maxY + dy];
      let bestX = th + 1, bestY = th + 1, ax = 0, ay = 0, gx = null, gy = null;
      for (const x of bx) for (const cx of c.xs) { const d = cx - x; if (Math.abs(d) < Math.abs(bestX)) { bestX = d; gx = cx; } }
      for (const y of by) for (const cy of c.ys) { const d = cy - y; if (Math.abs(d) < Math.abs(bestY)) { bestY = d; gy = cy; } }
      if (Math.abs(bestX) <= th) { dx += bestX; ax = 1; } if (Math.abs(bestY) <= th) { dy += bestY; ay = 1; }
      if (ax) this.guides.push({ x: gx, y0: sb.minY + dy - 40, y1: sb.maxY + dy + 40 }); if (ay) this.guides.push({ y: gy, x0: sb.minX + dx - 40, x1: sb.maxX + dx + 40 });
      if ((ax || ay) && (!g.snapped || g.snapped !== gx + ':' + gy)) { g.snapped = gx + ':' + gy; this.onHaptic && this.onHaptic(); }
    }
    for (const [id, o0] of this.start) { const p = { x: o0.x + dx, y: o0.y + dy }; if (o0.type === 'line') { p.x2 = o0.x2 + dx; p.y2 = o0.y2 + dy; } this.board.set(id, p); }
    this.board.reroute();
  }
  /** a connector dragged on its own lets go of what it was attached to; ends attached to things that move with it stay */
  detachMoved() {
    for (const [id, o] of this.start) { if (o.type !== 'line') continue; for (const k of ['ta', 'tb']) if (o[k] && !this.start.has(o[k]) && !this.board.leavesOf(o[k]).some(l => this.start.has(l.id))) this.board.setAttach(id, k, null); }
  }

  /* ----- transform ----- */
  beginTransform(h, wx, wy) {
    this.g.kind = 'xf'; const f = this.frame(); this.start = new Map(this.selLeaves().map(o => [o.id, JSON.parse(JSON.stringify(o))]));
    this.g.h = h; this.g.f = f; this.g.moved = true; this.board.begin(); this.g.ang0 = f.line ? 0 : Math.atan2(wy - f.cy, wx - f.cx);
  }
  doTransform(wx, wy, e) {
    const { h, f } = this.g, B = this.board;
    if (h.k === 'p1' || h.k === 'p2') { const hint = this.attachAt(wx, wy, f.line.id); this.hint = hint; B.set(f.line.id, h.k === 'p1' ? { x: wx, y: wy } : { x2: wx, y2: wy }); return; }
    if (h.k === 'rot') {
      let a = Math.atan2(wy - f.cy, wx - f.cx) - this.g.ang0;
      if (e.shiftKey) { const q = Math.PI / 12; a = Math.round((a + f.r) / q) * q - f.r; } else { const q = Math.PI / 2, tot = f.r + a, near = Math.round(tot / q) * q; if (Math.abs(tot - near) < 0.05) a = near - f.r; }
      for (const [id, o0] of this.start) {
        if (o0.type === 'line') { const rot = (x, y) => [f.cx + (x - f.cx) * Math.cos(a) - (y - f.cy) * Math.sin(a), f.cy + (x - f.cx) * Math.sin(a) + (y - f.cy) * Math.cos(a)]; const [x1, y1] = rot(o0.x, o0.y), [x2, y2] = rot(o0.x2, o0.y2); B.set(id, { x: x1, y: y1, x2, y2 }); continue; }
        const ox = o0.x + o0.w / 2 - f.cx, oy = o0.y + o0.h / 2 - f.cy, nx = f.cx + ox * Math.cos(a) - oy * Math.sin(a), ny = f.cy + ox * Math.sin(a) + oy * Math.cos(a);
        B.set(id, { x: nx - o0.w / 2, y: ny - o0.h / 2, r: (o0.r || 0) + a });
      } B.reroute(); return;
    }
    const sgn = { nw: [-1, -1], ne: [1, -1], se: [1, 1], sw: [-1, 1] }[h.k], c = Math.cos(f.r), s = Math.sin(f.r);
    const ax = f.cx - sgn[0] * (f.w / 2) * c + sgn[1] * (f.h / 2) * s, ay = f.cy - sgn[0] * (f.w / 2) * s - sgn[1] * (f.h / 2) * c;
    const lx = (wx - ax) * c + (wy - ay) * s, ly = -(wx - ax) * s + (wy - ay) * c;
    let nw = Math.max(2 / this.cam.z, lx * sgn[0]), nh = Math.max(2 / this.cam.z, ly * sgn[1]);
    const single = f.single, uniform = e.shiftKey || !single || ['image', 'text'].includes(single.type);
    if (uniform) { const k = Math.max(nw / f.w, nh / f.h); nw = f.w * k; nh = f.h * k; }
    const sx = f.w ? nw / f.w : 1, sy = f.h ? nh / f.h : 1;
    const ncx = ax + (sgn[0] * nw / 2) * c - (sgn[1] * nh / 2) * s, ncy = ay + (sgn[0] * nw / 2) * s + (sgn[1] * nh / 2) * c;
    if (single) {
      const p = { x: ncx - nw / 2, y: ncy - nh / 2, w: nw, h: nh };
      if (single.type === 'text') { p.size = Math.max(4, single.size * sx); const m = measureText({ ...single, size: p.size }); p.w = m.w; p.h = m.h; p.x = ncx - m.w / 2; p.y = ncy - m.h / 2; }
      B.set(single.id, p); B.reroute(); return;
    }
    const u = (sx + sy) / 2;
    for (const [id, o0] of this.start) {
      const mx = x => ax + (x - ax) * u, my = y => ay + (y - ay) * u;
      if (o0.type === 'line') { B.set(id, { x: mx(o0.x), y: my(o0.y), x2: mx(o0.x2), y2: my(o0.y2), sw: o0.sw * u }); continue; }
      const p = { x: mx(o0.x), y: my(o0.y), w: o0.w * u, h: o0.h * u };
      if (o0.type === 'text') { p.size = Math.max(4, o0.size * u); const m = measureText({ ...o0, size: p.size }); p.w = m.w; p.h = m.h; }
      if (o0.type === 'sticky') p.size = Math.max(4, o0.size * u);
      if (o0.type === 'ink' || o0.type === 'rect' || o0.type === 'ellipse') p.sw = o0.sw * u;
      B.set(id, p);
    }
    B.reroute();
  }
  finishTransform() {
    const { h, f } = this.g;
    if (h && (h.k === 'p1' || h.k === 'p2')) { const key = h.k === 'p1' ? 'ta' : 'tb'; this.board.setAttach(f.line.id, key, this.hint || null); this.board.reroute(); }
    this.hint = null; this.board.commit(); this.onChange && this.onChange(); this.invalidate();
  }
  /** the object a connector end would attach to at this point (never lines, frames or ink) */
  attachAt(wx, wy, exclude) {
    const t = 12 / this.cam.z;
    for (const id of [...this.board.query(wx - t, wy - t, wx + t, wy + t)].reverse()) { const o = this.board.get(id); if (id === exclude || o.type === 'line' || o.type === 'frame' || o.type === 'ink') continue; if (hitLeaf(o, wx, wy, t)) return this.board.rootOf(id); }
    return null;
  }
  marqueeSel() {
    const m = this.marquee, x0 = Math.min(m.x0, m.x1), x1 = Math.max(m.x0, m.x1), y0 = Math.min(m.y0, m.y1), y1 = Math.max(m.y0, m.y1), roots = new Set();
    for (const id of this.board.query(x0, y0, x1, y1)) { const o = this.board.get(id); if (o.locked) continue; const b = bounds(o, this.board); if (b.minX >= x0 && b.maxX <= x1 && b.minY >= y0 && b.maxY <= y1) roots.add(this.board.rootOf(id)); }
    this.setSel([...roots]);
  }

  /* ----- creating things ----- */
  shapeFrom(x0, y0, x1, y1, shift) {
    const t = this.shape, st = this.style;
    if (t === 'frame' || t === 'sticky') { const o = this.makeAt(t, 0, 0); let w = Math.abs(x1 - x0), h = Math.abs(y1 - y0); if (shift) w = h = Math.max(w, h); return { ...o, x: x1 < x0 ? x0 - w : x0, y: y1 < y0 ? y0 - h : y0, w, h }; }
    if (t === 'line' || t === 'arrow') { if (shift) { const a = Math.round(Math.atan2(y1 - y0, x1 - x0) / (Math.PI / 12)) * Math.PI / 12, d = Math.hypot(x1 - x0, y1 - y0); x1 = x0 + d * Math.cos(a); y1 = y0 + d * Math.sin(a); } return { type: 'line', x: x0, y: y0, x2: x1, y2: y1, w: 0, h: 0, stroke: st.stroke, fill: 'none', sw: st.sw, arrow: t === 'arrow', dash: st.dash || undefined, opacity: 1 }; }
    let w = Math.abs(x1 - x0), h = Math.abs(y1 - y0); if (shift) w = h = Math.max(w, h);
    return { type: t, x: x1 < x0 ? x0 - w : x0, y: y1 < y0 ? y0 - h : y0, w, h, r: 0, stroke: st.stroke, fill: st.fill, sw: st.sw, dash: st.dash || undefined, rad: t === 'rect' ? 12 : 0, opacity: 1 };
  }
  /** place a shape of a given kind centred on a world point (the Add menu and taps use this) */
  makeAt(kind, wx, wy) {
    const st = this.style;
    if (kind === 'line' || kind === 'arrow') { const L = 110; return { type: 'line', x: wx - L, y: wy, x2: wx + L, y2: wy, w: 0, h: 0, stroke: st.stroke, fill: 'none', sw: st.sw, arrow: kind === 'arrow', dash: st.dash || undefined, opacity: 1 }; }
    const [w, h] = SIZES[kind] || SIZES.rect, base = { type: kind, x: wx - w / 2, y: wy - h / 2, w, h, r: 0, opacity: 1 };
    if (kind === 'sticky') return { ...base, stroke: '#0c0b0b', color: '#0c0b0b', fill: STICKY[Math.floor(Math.random() * 3)], sw: 0, text: '', size: 22, font: 'sans', weight: 500, align: 'left', lh: 1.25, ls: 0, bg: 'none', list: 'none', rad: 6 };
    if (kind === 'frame') return { ...base, x: wx - w / 2, y: wy - h / 2, stroke: '#ede8df4d', fill: 'none', sw: 1.5, title: 'Frame', rad: 16 };
    return { ...base, stroke: st.stroke, fill: st.fill, sw: st.sw, dash: st.dash || undefined, rad: kind === 'rect' ? 12 : 0 };
  }
  addObject(o) {
    o.id = o.id || uid(o.type === 'sticky' ? 's' : 'o');
    if (o.type === 'line') { const a = this.attachAt(o.x, o.y, o.id), b = this.attachAt(o.x2, o.y2, o.id); if (a) o.ta = a; if (b && b !== a) o.tb = b; }
    this.board.transact(b => { b.add(o); if (o.type === 'frame') b.setOrder([o.id, ...b.order.filter(i => i !== o.id)]); if (o.type === 'line') b.reroute(); });
    this.onChange && this.onChange(); this.onHaptic && this.onHaptic(); return o;
  }
  finishShape(g, wx, wy) {
    const z = this.cam.z; let s = this.live; this.live = null;
    if (!g.moved || !s || (s.type !== 'line' && (s.w * z < 8 || s.h * z < 8)) || (s.type === 'line' && Math.hypot(s.x2 - s.x, s.y2 - s.y) * z < 8)) s = this.makeAt(this.shape, wx, wy);
    this.addObject(s); this.setTool('select'); this.setSel([s.id]);
  }
  addAt(kind, wx, wy) {
    if (kind === 'text') return this.newText(wx, wy);
    if (kind === 'sticky') { const o = this.addObject(this.makeAt('sticky', wx, wy)); this.setSel([o.id]); return this.editText(o); }
    const o = this.addObject(this.makeAt(kind, wx, wy)); this.setSel([o.id]); if (kind === 'frame') this.editText(o); return o;
  }
  finishInk() {
    const L = this.live; this.live = null; if (!L || !L.pts.length) { this.invalidate(); return; }
    let pts = L.pts; if (pts.length === 1) pts = [pts[0], [pts[0][0] + 0.01, pts[0][1], pts[0][2]]];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    const w = Math.max(x1 - x0, 0.01), h = Math.max(y1 - y0, 0.01), flat = []; for (const p of pts) flat.push(+(p[0] - x0).toFixed(2), +(p[1] - y0).toFixed(2), +p[2].toFixed(2));
    const o = { id: uid('o'), type: 'ink', x: x0, y: y0, w, h, iw: w, ih: h, pts: flat, stroke: L.stroke, fill: 'none', sw: L.sw, opacity: L.opacity ?? 1, hl: L.hl || undefined };
    this.board.transact(b => b.add(o)); this.onChange && this.onChange(); this.invalidate();
  }
  newText(wx, wy) { this.editText({ id: uid('o'), type: 'text', x: wx, y: wy, w: 10, h: 40, r: 0, text: '', size: Math.round(this.style.size / this.cam.z * 10) / 10, ...this.tstyle, stroke: this.style.stroke, color: this.style.stroke, fill: 'none', sw: 0, opacity: 1, _new: true }); }
  editText(o) { this.editing = o.id; this.setSel(o._new ? [] : [o.id]); this.onEditText && this.onEditText(o); this.invalidate(); }
  endEdit(o, text, title) {
    this.editing = null;
    if (o.type === 'frame') { const t = (text || '').replace(/\s+/g, ' ').trim(); if (t !== o.title) { this.board.transact(b => b.set(o.id, { title: t || 'Frame' })); this.onChange && this.onChange(); } this.invalidate(); return; }
    if (o._new) { delete o._new; if (text.trim()) { o.text = text; Object.assign(o, measureText(o)); this.board.transact(b => b.add(o)); this.setSel([o.id]); this.onChange && this.onChange(); } }
    else if (text !== o.text) {
      if (!text.trim() && o.type === 'text') { this.board.transact(b => b.removeDeep([o.id])); this.setSel([]); }
      else this.board.transact(b => b.set(o.id, o.type === 'text' ? { text, ...measureText({ ...o, text }) } : { text }));
      this.onChange && this.onChange();
    }
    this.setTool('select'); this.invalidate();
  }

  /* ----- drawing ----- */
  invalidate() { if (this._raf) return; this._raf = requestAnimationFrame(() => { this._raf = 0; this.draw(); }); }
  draw() {
    const ctx = this.ctx, d = this.dpr; ctx.setTransform(d, 0, 0, d, 0, 0);
    this.visible = drawBoard(ctx, this.board, this.cam, this.W, this.H, { images: this.images, skip: this.editing ? new Set([this.editing]) : null });
    ctx.save(); ctx.scale(this.cam.z, this.cam.z); ctx.translate(-this.cam.x, -this.cam.y);
    if (this.live) { const L = this.live; if (L.pts) { const pts = L.pts, flat = [], x0 = pts[0][0], y0 = pts[0][1]; for (const p of pts) flat.push(p[0] - x0, p[1] - y0, p[2]); drawObject(ctx, { type: 'ink', x: x0, y: y0, w: 1, h: 1, iw: 1, ih: 1, pts: flat.length < 6 ? flat.concat([0.01, 0, flat[2]]) : flat, stroke: L.stroke, sw: L.sw, hl: L.hl, opacity: L.opacity ?? 1 }, null, this.cam.z); } else drawObject(ctx, { id: 'live', ...L }, null, this.cam.z); }
    ctx.restore();
    this.drawUI(ctx);
  }
  drawUI(ctx) {
    const acc = '#e9dfcb', z = this.cam.z;
    if (this.hint) { const o = this.board.get(this.hint); if (o) { const b = this.board.boundsOf([this.hint]), [x0, y0] = this.toScreen(b.minX, b.minY), [x1, y1] = this.toScreen(b.maxX, b.maxY); ctx.save(); ctx.strokeStyle = '#9fc2ff'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.strokeRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8); ctx.restore(); } }
    if (this.guides.length) { ctx.save(); ctx.strokeStyle = '#9fc2ff'; ctx.lineWidth = 1; ctx.beginPath(); for (const g of this.guides) { if (g.x != null) { const [x, y0] = this.toScreen(g.x, g.y0), [, y1] = this.toScreen(g.x, g.y1); ctx.moveTo(Math.round(x) + .5, y0); ctx.lineTo(Math.round(x) + .5, y1); } else { const [x0, y] = this.toScreen(g.x0, g.y), [x1] = this.toScreen(g.x1, g.y); ctx.moveTo(x0, Math.round(y) + .5); ctx.lineTo(x1, Math.round(y) + .5); } } ctx.stroke(); ctx.restore(); }
    if (this.sel.size) {
      ctx.save(); ctx.lineWidth = 1.5; ctx.strokeStyle = acc;
      for (const o of this.selLeaves()) { if (o.type === 'line') continue; const cx = (o.x + o.w / 2 - this.cam.x) * z, cy = (o.y + o.h / 2 - this.cam.y) * z; ctx.save(); ctx.translate(cx, cy); ctx.rotate(o.r || 0); ctx.globalAlpha = this.sel.size > 1 || this.selLeaves().length > 1 ? .45 : 0; ctx.strokeRect(-o.w * z / 2, -o.h * z / 2, o.w * z, o.h * z); ctx.restore(); }
      const f = this.frame(), locked = this.selLocked();
      if (f && !f.line) { ctx.save(); const [cx, cy] = this.toScreen(f.cx, f.cy); ctx.translate(cx, cy); ctx.rotate(f.r); ctx.setLineDash(locked ? [5, 4] : []); ctx.strokeRect(-f.w * z / 2, -f.h * z / 2, f.w * z, f.h * z); ctx.restore(); }
      if (f && f.line) { const b = this.board.boundsOf([f.line.id]); void b; }
      if (f && !locked) {
        const hs = this.handles(f);
        if (!f.line) { const top = hs.find(h => h.k === 'rot'), nw = hs.find(h => h.k === 'nw'), ne = hs.find(h => h.k === 'ne'), [a, b] = this.toScreen((nw.x + ne.x) / 2, (nw.y + ne.y) / 2), [c, d] = this.toScreen(top.x, top.y); ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); }
        for (const h of hs) { const [x, y] = this.toScreen(h.x, h.y); ctx.beginPath(); ctx.arc(x, y, HANDLE_R, 0, 7); ctx.fillStyle = '#171614'; ctx.fill(); ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.stroke(); if (h.k === 'rot') { ctx.beginPath(); ctx.arc(x, y, 4, -2.2, 1.6); ctx.stroke(); } }
      }
      ctx.restore();
    }
    for (const r of this.lockedRoots()) { // lock badges
      const [x, y] = this.badgePos(r); ctx.save(); ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.fillStyle = '#e9dfcb'; ctx.fill(); ctx.strokeStyle = '#0f0e0d'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = '#171614'; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 3.6, y - 1.5); ctx.lineTo(x - 3.6, y - 3.6); ctx.arc(x, y - 3.6, 3.6, Math.PI, 0); ctx.lineTo(x + 3.6, y - 1.5); ctx.stroke();
      ctx.fillStyle = '#171614'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - 5.2, y - 1.6, 10.4, 7.6, 2) : ctx.rect(x - 5.2, y - 1.6, 10.4, 7.6); ctx.fill(); ctx.restore();
    }
    if (this.marquee) { const m = this.marquee, [x0, y0] = this.toScreen(Math.min(m.x0, m.x1), Math.min(m.y0, m.y1)), [x1, y1] = this.toScreen(Math.max(m.x0, m.x1), Math.max(m.y0, m.y1)); ctx.fillStyle = 'rgba(233,223,203,.08)'; ctx.strokeStyle = acc; ctx.lineWidth = 1; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.strokeRect(x0 + .5, y0 + .5, x1 - x0, y1 - y0); }
  }

  /* ----- commands the toolbar, menus and keyboard call ----- */
  guard(fn) { if (this.selLocked()) { this.onLocked && this.onLocked(); return false; } return true; }
  apply(fn, { locked = false } = {}) { const ids = [...this.sel]; if (!ids.length) return; if (!locked && !this.guard()) return; this.board.transact(() => { fn(ids, this.selLeaves()); this.board.reroute(); }); this.onChange && this.onChange(); this.invalidate(); }
  setStyle(patch) {
    if (!this.sel.size) return;
    this.apply((ids, ls) => { for (const o of ls) { const p = {}; for (const k in patch) { if (k === 'fill' && (o.type === 'line' || o.type === 'ink' || o.type === 'text')) continue; if (k === 'sw' && (o.type === 'text' || o.type === 'sticky')) continue; if (k === 'rad' && o.type !== 'rect' && o.type !== 'sticky' && o.type !== 'frame') continue; if (k === 'dash' && (o.type === 'text' || o.type === 'sticky' || o.type === 'ink' || o.type === 'image')) continue; p[k] = patch[k] === 0 && k === 'dash' ? undefined : patch[k]; } if ((o.type === 'text' || o.type === 'sticky') && 'stroke' in patch) p.color = patch.stroke; this.board.set(o.id, p); if (p.dash === undefined && 'dash' in p) delete this.board.get(o.id).dash; } });
  }
  /** text options on the selection (or the defaults for the next text when nothing is selected) */
  setText(patch) {
    Object.assign(this.tstyle, Object.fromEntries(Object.entries(patch).filter(([k]) => k in this.tstyle)));
    if (!this.sel.size) return;
    this.apply((ids, ls) => { for (const o of ls) { if (o.type !== 'text' && o.type !== 'sticky') continue; const n = { ...o, ...patch }; this.board.set(o.id, o.type === 'text' ? { ...patch, ...measureText(n) } : patch); } });
  }
  del() { if (!this.guard()) return false; this.apply(ids => this.board.removeDeep(ids)); this.setSel([]); return true; }
  dup() { let made = []; this.apply(ids => { made = this.board.duplicate(ids, 28 / this.cam.z, 28 / this.cam.z); }, { locked: true }); this.setSel(made); }
  group() { let g = null; this.apply(ids => { g = this.board.group(ids); }, { locked: true }); if (g) this.setSel([g]); return !!g; }
  ungroup() { let kids = []; this.apply(ids => { for (const id of ids) if (this.board.get(id)?.type === 'group') kids.push(...this.board.ungroup(id)); }, { locked: true }); if (kids.length) this.setSel(kids); return kids.length > 0; }
  order(where) { this.apply(ids => { const leaves = new Set(); for (const id of ids) for (const l of this.board.leavesOf(id)) leaves.add(l.id); const rest = this.board.order.filter(i => !leaves.has(i)), mine = this.board.order.filter(i => leaves.has(i)); this.board.setOrder(where === 'front' ? [...rest, ...mine] : [...mine, ...rest]); }, { locked: true }); }
  lock(on) { this.apply(ids => this.board.setLocked(ids, on), { locked: true }); this.onSelect && this.onSelect([...this.sel]); }
  unlockAll() { const n = this.board.lockedIds().length; if (n) { this.board.transact(b => b.setLocked(b.lockedIds(), false)); this.onChange && this.onChange(); this.invalidate(); this.onSelect && this.onSelect([...this.sel]); } return n; }
  align(mode) { this.apply(ids => this.board.align(ids, mode)); }
  distribute(axis) { this.apply(ids => this.board.distribute(ids, axis)); }
  selectAll() { this.setSel(this.board.order.filter(i => !this.board.get(i).parent && !this.board.get(i).locked)); }
  nudge(dx, dy) { if (!this.guard()) return; this.apply(ids => this.board.translate(ids, dx / this.cam.z, dy / this.cam.z)); }
  addImage(asset, nw, nh, sx = this.W / 2, sy = this.H / 2) {
    const max = Math.min(this.W, this.H) * .7 / this.cam.z, k = Math.min(1, max / Math.max(nw, nh)), w = nw * k, h = nh * k, [wx, wy] = this.toWorld(sx, sy);
    const o = { id: uid('o'), type: 'image', x: wx - w / 2, y: wy - h / 2, w, h, r: 0, asset, stroke: 'none', fill: 'none', sw: 0, opacity: 1 };
    this.board.transact(b => b.add(o)); this.setSel([o.id]); this.onChange && this.onChange(); return o;
  }
}
