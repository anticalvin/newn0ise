// The infinite canvas: camera, gestures (one finger, two-finger pinch, wheel, mouse), tools, selection and transforms.
// Draws with render.js, reads and writes the document through Board transactions (one gesture = one undo step).
import { drawBoard, drawObject, measureText, fitCamera, contentBox } from './render.js';
import { uid, bounds, unionBounds } from './doc.js';

export const COLORS = ['#ede8df', '#ffffff', '#6b6760', '#0c0b0b', '#ff6b5e', '#f0c46a', '#8fd6a0', '#9fc2ff', '#c4a8ff', '#ff9ec7'];
const HANDLE_R = 11, HIT_R = 24, ROT_OFF = 34;
const MIN_Z = 0.02, MAX_Z = 40;

export class View {
  /** host: {canvas, board, images, onSelect, onTool, onEditText, toast, onChange} */
  constructor(host) {
    Object.assign(this, host);
    this.ctx = this.canvas.getContext('2d');
    this.cam = { ...this.board.camera };
    this.W = 1; this.H = 1; this.dpr = 1;
    this.tool = 'select'; this.shape = 'rect'; this.sel = new Set(); this.multi = false;
    this.style = { stroke: '#ede8df', fill: 'none', sw: 4, inkSw: 4, size: 32 };
    this.pointers = new Map(); this.g = null; this.live = null; this.marquee = null; this.fling = null; this.dirty = true; this.penAt = 0; this.editing = null;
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
  zoomAt(sx, sy, z) {
    z = Math.min(MAX_Z, Math.max(MIN_Z, z)); const [wx, wy] = this.toWorld(sx, sy);
    this.cam.z = z; this.cam.x = wx - sx / z; this.cam.y = wy - sy / z; this.camChanged();
  }
  panBy(dx, dy) { this.cam.x -= dx / this.cam.z; this.cam.y -= dy / this.cam.z; this.camChanged(); }
  camChanged() { this.board.camera.x = this.cam.x; this.board.camera.y = this.cam.y; this.board.camera.z = this.cam.z; this.onCamera && this.onCamera(this.cam); this.invalidate(); }
  /** animate the camera to a target (critically damped, interruptible by touch) */
  flyTo(t, ms = 320) {
    cancelAnimationFrame(this._fly); const a = { ...this.cam }, t0 = performance.now(), red = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (red) { Object.assign(this.cam, t); this.camChanged(); return; }
    const step = now => { const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3); // ease out
      const z = a.z * Math.pow(t.z / a.z, e); this.cam.z = z; this.cam.x = a.x + (t.x - a.x) * e; this.cam.y = a.y + (t.y - a.y) * e; this.camChanged(); if (k < 1) this._fly = requestAnimationFrame(step); };
    this._fly = requestAnimationFrame(step);
  }
  fit(ids) {
    const box = ids && ids.length ? this.board.boundsOf(ids) : contentBox(this.board);
    this.flyTo(fitCamera(box, this.W, this.H, 56, ids && ids.length ? 4 : 1.5));
  }
  zoomBy(f) { cancelAnimationFrame(this._fly); const c = { x: this.W / 2, y: this.H / 2 }; const [wx, wy] = this.toWorld(c.x, c.y); const z = Math.min(MAX_Z, Math.max(MIN_Z, this.cam.z * f)); this.flyTo({ z, x: wx - c.x / z, y: wy - c.y / z }, 220); }

  /* ----- selection ----- */
  setSel(ids) { this.sel = new Set(ids.filter(i => this.board.get(i))); this.invalidate(); this.onSelect && this.onSelect([...this.sel]); }
  selLeaves() { const out = []; for (const id of this.sel) this.board.leavesOf(id, out); return out; }
  selBox() { return this.sel.size ? this.board.boundsOf([...this.sel]) : null; }
  setTool(t) { this.tool = t; if (t !== 'select') this.setSel([]); this.canvas.dataset.tool = t; this.onTool && this.onTool(t); this.invalidate(); }

  /** the transform frame of the selection: single rotated object keeps its rotation; everything else is an axis-aligned box */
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
  selLocked() { return this.selLeaves().some(o => o.locked); }

  /* ----- pointer handling ----- */
  _bind() {
    const c = this.canvas; c.style.touchAction = 'none';
    const on = (t, f, o) => { c.addEventListener(t, f, o); (this._offs ||= []).push(() => c.removeEventListener(t, f, o)); };
    on('pointerdown', e => this.down(e)); on('pointermove', e => this.move(e)); on('pointerup', e => this.up(e)); on('pointercancel', e => this.up(e, true));
    on('wheel', e => this.wheel(e), { passive: false }); on('dblclick', e => this.dbl(e)); on('contextmenu', e => e.preventDefault());
    this._off = () => this._offs.forEach(f => f());
  }
  pos(e) { const r = this.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  down(e) {
    if (this.editing) { this.onEditEnd && this.onEditEnd(); }
    cancelAnimationFrame(this._fly); this.fling = null; this.pointerType = e.pointerType;
    const [sx, sy] = this.pos(e); try { this.canvas.setPointerCapture(e.pointerId); } catch { /* synthetic or finished pointer */ }
    if (e.pointerType === 'pen') this.penAt = performance.now();
    this.pointers.set(e.pointerId, { sx, sy, t: performance.now(), type: e.pointerType });
    if (this.pointers.size === 2) { this.startPinch(); return; }
    if (this.pointers.size > 2) return;
    const touchAfterPen = e.pointerType === 'touch' && performance.now() - this.penAt < 2500;
    const panKey = e.button === 1 || e.button === 2 || this.space || this.tool === 'hand';
    const [wx, wy] = this.toWorld(sx, sy);
    this.g = { id: e.pointerId, sx, sy, wx, wy, t: performance.now(), moved: false, kind: null, type: e.pointerType, vel: [0, 0], last: [sx, sy, performance.now()] };
    if (panKey || touchAfterPen) { this.g.kind = 'pan'; return; }
    if (this.tool === 'pen') { this.g.kind = 'ink'; this.live = { pts: [[wx, wy, e.pointerType === 'pen' ? e.pressure : .5]], sw: this.style.inkSw / this.cam.z, stroke: this.style.stroke }; this.invalidate(); return; }
    if (this.tool === 'text') { this.g.kind = 'text'; return; }
    if (this.tool === 'shape') { this.g.kind = 'shape'; return; }
    // select tool
    const h = this.hitHandle(sx, sy);
    if (h) { this.beginTransform(h, wx, wy); return; }
    const hit = this.board.pick(wx, wy, 8 / this.cam.z);
    if (hit) {
      this.g.hit = hit;
      if (e.shiftKey || this.multi) { this.g.kind = 'toggle'; }
      else { if (!this.sel.has(hit)) this.setSel([hit]); this.g.kind = 'move'; this.beginMove(); }
    } else { this.g.kind = e.pointerType === 'mouse' ? 'marquee' : 'pan-or-marquee'; if (!e.shiftKey && !this.multi) this.g.clear = true; }
  }
  move(e) {
    const p = this.pointers.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') this.hover(e); return; }
    const [sx, sy] = this.pos(e), t = performance.now(); p.sx = sx; p.sy = sy;
    if (this.pinch && this.pointers.size >= 2) { this.doPinch(); return; }
    const g = this.g; if (!g || g.id !== e.pointerId) return;
    const dist = Math.hypot(sx - g.sx, sy - g.sy);
    if (!g.moved && dist > (g.type === 'mouse' ? 3 : 6)) g.moved = true;
    const [wx, wy] = this.toWorld(sx, sy);
    switch (g.kind) {
      case 'pan': case 'pan-or-marquee': {
        if (g.kind === 'pan-or-marquee' && !g.moved) { if (t - g.t > 380 && dist < 10) { g.kind = 'marquee'; this.marquee = { x0: g.wx, y0: g.wy, x1: wx, y1: wy }; this.onHaptic && this.onHaptic(); this.invalidate(); } break; }
        if (g.kind === 'pan-or-marquee') g.kind = 'pan';
        const dt = Math.max(1, t - g.last[2]); g.vel = [(sx - g.last[0]) / dt, (sy - g.last[1]) / dt]; g.last = [sx, sy, t];
        this.panBy(sx - (g.px ?? g.sx), sy - (g.py ?? g.sy)); g.px = sx; g.py = sy; break;
      }
      case 'marquee': this.marquee = { x0: g.wx, y0: g.wy, x1: wx, y1: wy }; this.marqueeSel(); this.invalidate(); break;
      case 'move': if (g.moved) this.doMove(wx, wy, e); break;
      case 'ink': {
        const L = this.live; const ev = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; const r = this.canvas.getBoundingClientRect();
        for (const q of (ev.length ? ev : [e])) {
          const [qx, qy] = this.toWorld(q.clientX - r.left, q.clientY - r.top), last = L.pts[L.pts.length - 1];
          const pr = e.pointerType === 'pen' ? (q.pressure || .5) : .5;
          if (Math.hypot(qx - last[0], qy - last[1]) * this.cam.z < 1.6) continue;
          const a = 0.55; L.pts.push([last[0] + (qx - last[0]) * a, last[1] + (qy - last[1]) * a, last[2] + (pr - last[2]) * .5]); // stabiliser: follow the finger a little behind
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
    const g = this.g; if (!g || g.id !== e.pointerId || !p) return; this.g = null;
    const [wx, wy] = this.toWorld(...this.pos(e)), quick = performance.now() - g.t < 500;
    if (cancel) { this.board.tx && this.board.cancel(); this.live = null; this.marquee = null; this.invalidate(); return; }
    switch (g.kind) {
      case 'pan': case 'pan-or-marquee':
        if (!g.moved && g.kind === 'pan-or-marquee') { if (g.clear) this.setSel([]); }
        else if (g.moved && (Math.hypot(...g.vel) > .25) && performance.now() - g.last[2] < 80) this.startFling(g.vel);
        break;
      case 'toggle': { const s = new Set(this.sel); if (s.has(g.hit)) s.delete(g.hit); else s.add(g.hit); this.setSel([...s]); break; }
      case 'move': if (this.board.tx) { this.board.commit(); this.onChange && this.onChange(); } else if (!g.moved && this.sel.size === 1 && g.hit) { const o = this.board.get(g.hit); if (o && o.type === 'text' && this.lastTap && this.lastTap.id === g.hit && performance.now() - this.lastTap.t < 400) this.editText(o); this.lastTap = { id: g.hit, t: performance.now() }; } break;
      case 'marquee': this.marquee = null; this.invalidate(); break;
      case 'xf': this.board.commit(); this.onChange && this.onChange(); this.invalidate(); break;
      case 'ink': this.live && this.live.pts.push([wx, wy, this.live.pts[this.live.pts.length - 1][2]]); this.finishInk(); break;
      case 'text': if (!g.moved) this.newText(wx, wy); break;
      case 'shape': this.finishShape(g, wx, wy); break;
    }
  }
  hover(e) { const [sx, sy] = this.pos(e); if (this.tool !== 'select') { this.canvas.style.cursor = this.tool === 'hand' ? 'grab' : 'crosshair'; return; } const h = this.hitHandle(sx, sy); const [wx, wy] = this.toWorld(sx, sy); this.canvas.style.cursor = h ? (h.k === 'rot' ? 'grab' : 'nwse-resize') : this.board.pick(wx, wy, 8 / this.cam.z) ? 'move' : 'default'; }
  dbl(e) { if (this.tool !== 'select') return; const [wx, wy] = this.toWorld(...this.pos(e)), id = this.board.pick(wx, wy, 8 / this.cam.z), o = id && this.board.get(id); if (o && o.type === 'text') this.editText(o); else if (!id) this.newText(wx, wy); }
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

  /* pinch: two pointers pan and zoom together */
  startPinch() {
    if (this.board.tx) this.board.cancel(); this.live = null; this.marquee = null; this.g = null;
    const [a, b] = [...this.pointers.values()]; this.pinch = { d: Math.hypot(a.sx - b.sx, a.sy - b.sy) || 1, cx: (a.sx + b.sx) / 2, cy: (a.sy + b.sy) / 2, z: this.cam.z };
    const [wx, wy] = this.toWorld(this.pinch.cx, this.pinch.cy); this.pinch.wx = wx; this.pinch.wy = wy;
  }
  doPinch() {
    const [a, b] = [...this.pointers.values()], P = this.pinch, d = Math.hypot(a.sx - b.sx, a.sy - b.sy) || 1, cx = (a.sx + b.sx) / 2, cy = (a.sy + b.sy) / 2;
    const z = Math.min(MAX_Z, Math.max(MIN_Z, P.z * d / P.d)); this.cam.z = z; this.cam.x = P.wx - cx / z; this.cam.y = P.wy - cy / z; this.camChanged();
  }

  /* ----- move and transform ----- */
  beginMove() { this.start = new Map(this.selLeaves().map(o => [o.id, JSON.parse(JSON.stringify(o))])); }
  doMove(wx, wy) {
    const g = this.g; if (this.selLocked()) return; if (!this.board.tx) this.board.begin();
    let dx = wx - g.wx, dy = wy - g.wy;
    for (const [id, o0] of this.start) { const p = { x: o0.x + dx, y: o0.y + dy }; if (o0.type === 'line') { p.x2 = o0.x2 + dx; p.y2 = o0.y2 + dy; } this.board.set(id, p); }
  }
  beginTransform(h, wx, wy) {
    this.g.kind = 'xf'; const f = this.frame(); this.start = new Map(this.selLeaves().map(o => [o.id, JSON.parse(JSON.stringify(o))]));
    this.g.h = h; this.g.f = f; this.g.moved = true; this.board.begin();
    this.g.ang0 = Math.atan2(wy - f.cy, wx - f.cx);
  }
  doTransform(wx, wy, e) {
    const { h, f } = this.g, B = this.board;
    if (h.k === 'p1' || h.k === 'p2') { B.set(f.line.id, h.k === 'p1' ? { x: wx, y: wy } : { x2: wx, y2: wy }); return; }
    if (h.k === 'rot') {
      let a = Math.atan2(wy - f.cy, wx - f.cx) - this.g.ang0; if (e.shiftKey || this.snapRot) { const q = Math.PI / 12; a = Math.round((a + f.r) / q) * q - f.r; }
      else { const q = Math.PI / 2, tot = f.r + a, near = Math.round(tot / q) * q; if (Math.abs(tot - near) < 0.05) a = near - f.r; } // sticks at right angles
      for (const [id, o0] of this.start) {
        if (o0.type === 'line') { const rot = (x, y) => [f.cx + (x - f.cx) * Math.cos(a) - (y - f.cy) * Math.sin(a), f.cy + (x - f.cx) * Math.sin(a) + (y - f.cy) * Math.cos(a)]; const [x1, y1] = rot(o0.x, o0.y), [x2, y2] = rot(o0.x2, o0.y2); B.set(id, { x: x1, y: y1, x2, y2 }); continue; }
        const ox = o0.x + o0.w / 2 - f.cx, oy = o0.y + o0.h / 2 - f.cy, nx = f.cx + ox * Math.cos(a) - oy * Math.sin(a), ny = f.cy + ox * Math.sin(a) + oy * Math.cos(a);
        B.set(id, { x: nx - o0.w / 2, y: ny - o0.h / 2, r: (o0.r || 0) + a });
      } return;
    }
    // scale: anchor is the opposite corner; work in the frame's rotated axes
    const sgn = { nw: [-1, -1], ne: [1, -1], se: [1, 1], sw: [-1, 1] }[h.k], c = Math.cos(f.r), s = Math.sin(f.r);
    const ax = f.cx - sgn[0] * (f.w / 2) * c + sgn[1] * (f.h / 2) * s, ay = f.cy - sgn[0] * (f.w / 2) * s - sgn[1] * (f.h / 2) * c;
    let lx = (wx - ax) * c + (wy - ay) * s, ly = -(wx - ax) * s + (wy - ay) * c; // pointer in frame axes relative to anchor
    let nw = Math.max(2 / this.cam.z, lx * sgn[0]), nh = Math.max(2 / this.cam.z, ly * sgn[1]);
    const single = f.single, uniform = e.shiftKey || !single || ['image', 'text', 'ink'].includes(single.type) && single.type !== 'ink';
    if (uniform) { const k = Math.max(nw / f.w, nh / f.h); nw = f.w * k; nh = f.h * k; }
    const sx = f.w ? nw / f.w : 1, sy = f.h ? nh / f.h : 1;
    const ncx = ax + (sgn[0] * nw / 2) * c - (sgn[1] * nh / 2) * s, ncy = ay + (sgn[0] * nw / 2) * s + (sgn[1] * nh / 2) * c;
    if (single) {
      const p = { x: ncx - nw / 2, y: ncy - nh / 2, w: nw, h: nh }; if (single.type === 'text') { p.size = Math.max(4, single.size * sx); const m = measureText({ ...single, size: p.size }); p.w = m.w; p.h = m.h; p.x = ncx - m.w / 2; p.y = ncy - m.h / 2; } B.set(single.id, p); return;
    }
    // many objects: scale positions and sizes about the anchor (axis-aligned frame)
    const k = Math.min(sx, sy) === sx && Math.abs(sx - 1) < Math.abs(sy - 1) ? sy : sx; const u = (sx + sy) / 2; void k;
    for (const [id, o0] of this.start) {
      const mx = (x) => ax + (x - ax) * u, my = (y) => ay + (y - ay) * u;
      if (o0.type === 'line') { B.set(id, { x: mx(o0.x), y: my(o0.y), x2: mx(o0.x2), y2: my(o0.y2), sw: o0.sw * u }); continue; }
      const p = { x: mx(o0.x), y: my(o0.y), w: o0.w * u, h: o0.h * u };
      if (o0.type === 'text') { p.size = Math.max(4, o0.size * u); const m = measureText({ ...o0, size: p.size }); p.w = m.w; p.h = m.h; }
      if (o0.type === 'ink' || o0.type === 'rect' || o0.type === 'ellipse') p.sw = o0.sw * u;
      B.set(id, p);
    }
  }
  marqueeSel() {
    const m = this.marquee, x0 = Math.min(m.x0, m.x1), x1 = Math.max(m.x0, m.x1), y0 = Math.min(m.y0, m.y1), y1 = Math.max(m.y0, m.y1), roots = new Set();
    for (const id of this.board.query(x0, y0, x1, y1)) { const o = this.board.get(id); if (o.locked) continue; const b = bounds(o, this.board); if (b.minX >= x0 && b.maxX <= x1 && b.minY >= y0 && b.maxY <= y1 || this.partial) roots.add(this.board.rootOf(id)); }
    this.setSel([...roots]);
  }

  /* ----- creating things ----- */
  shapeFrom(x0, y0, x1, y1, shift) {
    const t = this.shape, st = this.style;
    if (t === 'line' || t === 'arrow') { if (shift) { const a = Math.round(Math.atan2(y1 - y0, x1 - x0) / (Math.PI / 12)) * Math.PI / 12, d = Math.hypot(x1 - x0, y1 - y0); x1 = x0 + d * Math.cos(a); y1 = y0 + d * Math.sin(a); } return { type: 'line', x: x0, y: y0, x2: x1, y2: y1, w: 0, h: 0, stroke: st.stroke, fill: 'none', sw: st.sw, arrow: t === 'arrow', opacity: 1 }; }
    let w = Math.abs(x1 - x0), h = Math.abs(y1 - y0); if (shift) w = h = Math.max(w, h);
    return { type: t, x: x1 < x0 ? x0 - w : x0, y: y1 < y0 ? y0 - h : y0, w, h, r: 0, stroke: st.stroke, fill: st.fill, sw: st.sw, rad: t === 'rect' ? 12 : 0, opacity: 1 };
  }
  finishShape(g, wx, wy) {
    const z = this.cam.z; let s = this.live; this.live = null;
    if (!g.moved || !s || (s.type !== 'line' && (s.w * z < 8 || s.h * z < 8)) || (s.type === 'line' && Math.hypot(s.x2 - s.x, s.y2 - s.y) * z < 8)) { // a tap drops a default-size shape
      const t = this.shape, W = 160 / z * 1, H = 100 / z; s = this.shapeFrom(wx - (t === 'line' || t === 'arrow' ? 80 / z : W / 2), wy, wx + (t === 'line' || t === 'arrow' ? 80 / z : W / 2), wy + (t === 'line' || t === 'arrow' ? 0 : H));
      if (t === 'ellipse') { s.y = wy - H / 2; } else if (t === 'rect') s.y = wy - H / 2; }
    s.id = uid('o'); s.sw = s.sw / 1; this.board.transact(b => b.add(s)); this.setTool('select'); this.setSel([s.id]); this.onChange && this.onChange(); this.onHaptic && this.onHaptic();
  }
  finishInk() {
    const L = this.live; this.live = null; if (!L || !L.pts.length) { this.invalidate(); return; }
    let pts = L.pts; if (pts.length === 1) pts = [pts[0], [pts[0][0] + 0.01, pts[0][1], pts[0][2]]];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    const w = Math.max(x1 - x0, 0.01), h = Math.max(y1 - y0, 0.01), flat = []; for (const p of pts) flat.push(+(p[0] - x0).toFixed(2), +(p[1] - y0).toFixed(2), +p[2].toFixed(2));
    const o = { id: uid('o'), type: 'ink', x: x0, y: y0, w, h, iw: w, ih: h, pts: flat, stroke: L.stroke, fill: 'none', sw: L.sw, opacity: 1 };
    this.board.transact(b => b.add(o)); this.onChange && this.onChange(); this.invalidate();
  }
  newText(wx, wy) { this.editText({ id: uid('o'), type: 'text', x: wx, y: wy, w: 10, h: 40, r: 0, text: '', size: Math.round(this.style.size / this.cam.z * 10) / 10, font: 'sans', align: 'left', stroke: this.style.stroke, color: this.style.stroke, fill: 'none', sw: 0, opacity: 1, _new: true }); }
  editText(o) { this.editing = o.id; this.setSel(o._new ? [] : [o.id]); this.onEditText && this.onEditText(o); this.invalidate(); }
  /** called by the app when the text editor closes */
  endEdit(o, text) {
    this.editing = null;
    if (o._new) { delete o._new; if (text.trim()) { o.text = text; Object.assign(o, measureText(o)); this.board.transact(b => b.add(o)); this.setSel([o.id]); this.onChange && this.onChange(); } }
    else if (text !== o.text) { if (!text.trim()) { this.board.transact(b => b.removeDeep([o.id])); this.setSel([]); } else this.board.transact(b => b.set(o.id, { text, ...measureText({ ...o, text }) })); this.onChange && this.onChange(); }
    this.setTool('select'); this.invalidate();
  }

  /* ----- drawing ----- */
  invalidate() { if (this._raf) return; this._raf = requestAnimationFrame(() => { this._raf = 0; this.draw(); }); }
  draw() {
    const ctx = this.ctx, d = this.dpr; ctx.setTransform(d, 0, 0, d, 0, 0);
    this.visible = drawBoard(ctx, this.board, this.cam, this.W, this.H, { images: this.images, skip: this.editing ? new Set([this.editing]) : null });
    ctx.save(); ctx.scale(this.cam.z, this.cam.z); ctx.translate(-this.cam.x, -this.cam.y);
    if (this.live) { const L = this.live; if (L.pts) { const pts = L.pts, flat = []; let x0 = pts[0][0], y0 = pts[0][1]; for (const p of pts) flat.push(p[0] - x0, p[1] - y0, p[2]); drawObject(ctx, { type: 'ink', x: x0, y: y0, w: 1, h: 1, iw: 1, ih: 1, pts: flat.length < 6 ? flat.concat([0.01, 0, flat[2]]) : flat, stroke: L.stroke, sw: L.sw, opacity: 1 }); } else drawObject(ctx, { id: 'live', ...L }); }
    ctx.restore();
    this.drawUI(ctx);
  }
  drawUI(ctx) {
    const acc = '#e9dfcb', z = this.cam.z;
    if (this.sel.size && !this.g?.hideSel) {
      ctx.save(); ctx.lineWidth = 1.5; ctx.strokeStyle = acc;
      for (const o of this.selLeaves()) { const b = o.type === 'line' ? null : o; if (!b) continue; const cx = (b.x + b.w / 2 - this.cam.x) * z, cy = (b.y + b.h / 2 - this.cam.y) * z; ctx.save(); ctx.translate(cx, cy); ctx.rotate(b.r || 0); ctx.globalAlpha = this.sel.size > 1 || this.selLeaves().length > 1 ? .45 : 0; ctx.strokeRect(-b.w * z / 2, -b.h * z / 2, b.w * z, b.h * z); ctx.restore(); }
      const f = this.frame();
      if (f && !f.line) { ctx.save(); const [cx, cy] = this.toScreen(f.cx, f.cy); ctx.translate(cx, cy); ctx.rotate(f.r); ctx.strokeStyle = acc; ctx.setLineDash(this.selLocked() ? [5, 4] : []); ctx.strokeRect(-f.w * z / 2, -f.h * z / 2, f.w * z, f.h * z); ctx.restore(); }
      if (f && !this.selLocked()) {
        const hs = this.handles(f);
        if (!f.line) { const top = hs.find(h => h.k === 'rot'), nw = hs.find(h => h.k === 'nw'), ne = hs.find(h => h.k === 'ne'); const mid = { x: (nw.x + ne.x) / 2, y: (nw.y + ne.y) / 2 }; const [a, b] = this.toScreen(mid.x, mid.y), [c, d] = this.toScreen(top.x, top.y); ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); }
        for (const h of hs) { const [x, y] = this.toScreen(h.x, h.y); ctx.beginPath(); ctx.arc(x, y, HANDLE_R, 0, 7); ctx.fillStyle = '#171614'; ctx.fill(); ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.stroke(); if (h.k === 'rot') { ctx.beginPath(); ctx.arc(x, y, 4, -2.2, 1.6); ctx.stroke(); } }
      }
      ctx.restore();
    }
    if (this.marquee) { const m = this.marquee, [x0, y0] = this.toScreen(Math.min(m.x0, m.x1), Math.min(m.y0, m.y1)), [x1, y1] = this.toScreen(Math.max(m.x0, m.x1), Math.max(m.y0, m.y1)); ctx.fillStyle = 'rgba(233,223,203,.08)'; ctx.strokeStyle = acc; ctx.lineWidth = 1; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.strokeRect(x0 + .5, y0 + .5, x1 - x0, y1 - y0); }
  }

  /* ----- commands the toolbar and keyboard call ----- */
  apply(fn) { const ids = [...this.sel]; if (!ids.length) return; this.board.transact(() => fn(ids, this.selLeaves())); this.onChange && this.onChange(); this.invalidate(); }
  setStyle(patch) { Object.assign(this.style, patch.__style || {}); delete patch.__style; if (!this.sel.size) return; this.apply((ids, ls) => { for (const o of ls) { const p = {}; for (const k in patch) { if (k === 'fill' && (o.type === 'line' || o.type === 'ink' || o.type === 'text')) continue; if (k === 'sw' && o.type === 'text') continue; p[k] = patch[k]; } if (o.type === 'text' && 'stroke' in patch) p.color = patch.stroke; this.board.set(o.id, p); } }); }
  del() { this.apply(ids => this.board.removeDeep(ids)); this.setSel([]); }
  dup() { let made = []; this.apply(ids => { made = this.board.duplicate(ids, 28 / this.cam.z, 28 / this.cam.z); }); this.setSel(made); }
  group() { let g = null; this.apply(ids => { g = this.board.group(ids); }); if (g) this.setSel([g]); return !!g; }
  ungroup() { let kids = []; this.apply(ids => { for (const id of ids) if (this.board.get(id)?.type === 'group') kids.push(...this.board.ungroup(id)); }); if (kids.length) this.setSel(kids); return kids.length > 0; }
  order(where) { this.apply(ids => { const leaves = new Set(); for (const id of ids) for (const l of this.board.leavesOf(id)) leaves.add(l.id); const rest = this.board.order.filter(i => !leaves.has(i)), mine = this.board.order.filter(i => leaves.has(i)); this.board.setOrder(where === 'front' ? [...rest, ...mine] : [...mine, ...rest]); }); }
  lock(on) { this.apply((ids, ls) => { for (const o of ls) this.board.set(o.id, { locked: on || undefined }); }); }
  selectAll() { this.setSel(this.board.order.filter(i => !this.board.get(i).parent && !this.board.get(i).locked)); }
  nudge(dx, dy) { this.apply(ids => this.board.translate(ids, dx / this.cam.z, dy / this.cam.z)); }
  addImage(asset, nw, nh, sx = this.W / 2, sy = this.H / 2) {
    const max = Math.min(this.W, this.H) * .7 / this.cam.z, k = Math.min(1, max / Math.max(nw, nh)), w = nw * k, h = nh * k, [wx, wy] = this.toWorld(sx, sy);
    const o = { id: uid('o'), type: 'image', x: wx - w / 2, y: wy - h / 2, w, h, r: 0, asset, stroke: 'none', fill: 'none', sw: 0, opacity: 1 };
    this.board.transact(b => b.add(o)); this.setSel([o.id]); this.onChange && this.onChange(); return o;
  }
}
