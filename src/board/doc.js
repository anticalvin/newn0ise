// Board document model: plain JSON objects on an infinite canvas, a z-order list, a transactional history (undo / redo),
// a validator that sanitises untrusted data (imports, drafts) and a migration chain. No DOM here: it runs in node tests.
import { RTree } from './rtree.js';

export const FORMAT_VERSION = 1;
export const LIMITS = { objects: 20000, inkPoints: 20000, text: 20000, name: 120, coord: 1e7, size: 1e7, group: 5000, assetId: 80 };
export const TYPES = ['text', 'rect', 'ellipse', 'triangle', 'diamond', 'line', 'image', 'ink', 'sticky', 'frame', 'group'];
export const SHAPES = ['rect', 'ellipse', 'triangle', 'diamond'];
const LIST = ['none', 'bullet', 'number'];
const LINK = /^(https?:\/\/|mailto:)[^\s<>"']{1,500}$/i;
export const FONTS = ['sans', 'serif', 'mono'];
const ID = /^[A-Za-z0-9_-]{1,40}$/;
const COLOR = /^(#[0-9a-fA-F]{3,8}|none|transparent)$/;
const ASSET = /^[a-f0-9]{16,80}$/;
const BG = ['dots', 'grid', 'plain'];

export const uid = (p = 'o') => p + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const clampNum = (v, lo, hi, d) => { v = +v; return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
const str = (v, n, d = '') => (typeof v === 'string' ? v.slice(0, n) : d);

export function emptyDoc(name = 'Untitled') {
  return { format: 'n0board-doc', v: FORMAT_VERSION, name, bg: 'dots', camera: { x: 0, y: 0, z: 1 }, order: [], objects: {} };
}

/* ---------- migrations: data of version N becomes version N+1 ---------- */
export const MIGRATIONS = {
  // v0 was the pre-release shape: objects as an array (z-order = array order), camera as [x, y, zoom]
  0(d) {
    const objects = {}, order = [];
    for (const o of Array.isArray(d.objects) ? d.objects : []) { if (!o || !ID.test(String(o.id))) continue; objects[o.id] = o; order.push(o.id); }
    const c = Array.isArray(d.camera) ? { x: d.camera[0], y: d.camera[1], z: d.camera[2] } : d.camera;
    return { ...d, format: 'n0board-doc', v: 1, objects, order, camera: c || { x: 0, y: 0, z: 1 } };
  },
};
/** Bring a document of any known version to the current one. Throws a readable Error for newer or unknown versions. */
export function migrateDoc(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('This is not a board');
  let v = Number.isInteger(d.v) ? d.v : 0;
  if (v > FORMAT_VERSION) throw new Error('This board was made with a newer n0ise. Update the app and try again');
  if (v < 0) throw new Error('This board has an unknown version');
  while (v < FORMAT_VERSION) { if (!MIGRATIONS[v]) throw new Error('No way to open a version ' + v + ' board'); d = MIGRATIONS[v](d); v = d.v; }
  return d;
}

/* ---------- validation: returns a clean copy, drops what it cannot trust, lists what it dropped ---------- */
export function cleanObject(o, warn = () => {}) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  if (!ID.test(String(o.id)) || o.id === '__proto__') return null;
  if (!TYPES.includes(o.type)) { warn('unknown type ' + String(o.type).slice(0, 20)); return null; }
  const C = LIMITS.coord, S = LIMITS.size;
  const r = { id: o.id, type: o.type, x: clampNum(o.x, -C, C, 0), y: clampNum(o.y, -C, C, 0), w: clampNum(o.w, 0, S, 0), h: clampNum(o.h, 0, S, 0), r: clampNum(o.r, -1e3, 1e3, 0) };
  r.opacity = clampNum(o.opacity, 0, 1, 1);
  if (o.locked) r.locked = true;
  if (o.parent != null && ID.test(String(o.parent))) r.parent = o.parent;
  if (o.type !== 'group') {
    r.stroke = COLOR.test(o.stroke) ? o.stroke : '#ede8df';
    r.fill = COLOR.test(o.fill) ? o.fill : 'none';
    r.sw = clampNum(o.sw, 0, 200, 3);
    if (o.dash === 1 || o.dash === 2) r.dash = o.dash;
  }
  switch (o.type) {
    case 'text': case 'sticky':
      r.text = str(o.text, LIMITS.text); r.size = clampNum(o.size, 4, 2000, o.type === 'sticky' ? 22 : 28); r.font = FONTS.includes(o.font) ? o.font : 'sans';
      r.align = ['left', 'center', 'right'].includes(o.align) ? o.align : 'left'; r.color = COLOR.test(o.color) ? o.color : r.stroke;
      r.weight = o.weight === 700 || o.weight === 500 ? o.weight : 400; if (o.italic) r.italic = true;
      r.lh = clampNum(o.lh, 0.9, 3, 1.25); r.ls = clampNum(o.ls, -0.1, 1, 0); r.bg = COLOR.test(o.bg) ? o.bg : 'none';
      r.list = LIST.includes(o.list) ? o.list : 'none'; if (typeof o.link === 'string' && LINK.test(o.link)) r.link = o.link;
      if (o.type === 'sticky') r.rad = clampNum(o.rad, 0, S, 6);
      break;
    case 'frame': r.title = str(o.title, LIMITS.name, ''); r.rad = clampNum(o.rad, 0, S, 14); break;
    case 'triangle': case 'diamond': break;
    case 'rect': r.rad = clampNum(o.rad, 0, S, 0); break;
    case 'line': r.x2 = clampNum(o.x2, -C, C, 0); r.y2 = clampNum(o.y2, -C, C, 0); r.arrow = !!o.arrow; if (o.curve) r.curve = true; if (o.ta != null && ID.test(String(o.ta))) r.ta = o.ta; if (o.tb != null && ID.test(String(o.tb))) r.tb = o.tb; break;
    case 'image': r.asset = ASSET.test(o.asset) ? o.asset : ''; r.alt = str(o.alt, 200); break;
    case 'ink': {
      const p = Array.isArray(o.pts) ? o.pts.slice(0, LIMITS.inkPoints * 3) : [];
      r.pts = []; for (let i = 0; i + 2 < p.length + 0 && r.pts.length < LIMITS.inkPoints * 3; i += 3) r.pts.push(clampNum(p[i], -C, C, 0), clampNum(p[i + 1], -C, C, 0), clampNum(p[i + 2], 0, 1, 0.5));
      r.iw = clampNum(o.iw, 0.001, S, r.w || 1); r.ih = clampNum(o.ih, 0.001, S, r.h || 1); if (o.hl) r.hl = true; break;
    }
    case 'group': r.kids = Array.isArray(o.kids) ? o.kids.filter(k => ID.test(String(k))).slice(0, LIMITS.group) : []; break;
  }
  return r;
}

/** @returns {{doc, warnings: string[]}} never throws on malformed content, only on a document that is unusable as a whole. */
export function validateDoc(raw) {
  const warnings = [], warn = m => { if (warnings.length < 50) warnings.push(m); };
  const d = migrateDoc(raw);
  const doc = emptyDoc(str(d.name, LIMITS.name, 'Untitled') || 'Untitled');
  doc.bg = BG.includes(d.bg) ? d.bg : 'dots';
  const c = d.camera && typeof d.camera === 'object' ? d.camera : {};
  doc.camera = { x: clampNum(c.x, -LIMITS.coord, LIMITS.coord, 0), y: clampNum(c.y, -LIMITS.coord, LIMITS.coord, 0), z: clampNum(c.z, 0.005, 256, 1) };
  const src = d.objects && typeof d.objects === 'object' && !Array.isArray(d.objects) ? d.objects : {};
  const ids = Array.isArray(d.order) ? d.order : Object.keys(src);
  const seen = new Set();
  for (const id of ids) {
    if (seen.has(id) || !Object.prototype.hasOwnProperty.call(src, id)) continue;
    if (doc.order.length >= LIMITS.objects) { warn('too many objects, the rest were dropped'); break; }
    const o = cleanObject({ ...src[id], id }, warn);
    if (!o) { warn('dropped an object that could not be read'); continue; }
    seen.add(id); doc.objects[id] = o; doc.order.push(id);
  }
  for (const id of doc.order) { const o = doc.objects[id]; if (o.type === 'line') { if (o.ta && (!doc.objects[o.ta] || o.ta === id)) delete o.ta; if (o.tb && (!doc.objects[o.tb] || o.tb === id)) delete o.tb; } }
  // groups: keep only live kids, kids must point back, no cycles
  for (const id of doc.order) {
    const o = doc.objects[id];
    if (o.type === 'group') o.kids = o.kids.filter(k => doc.objects[k] && k !== id);
    if (o.parent && (!doc.objects[o.parent] || doc.objects[o.parent].type !== 'group')) delete o.parent;
  }
  for (const id of doc.order) {
    const o = doc.objects[id];
    if (o.type !== 'group') continue;
    for (const k of o.kids) doc.objects[k].parent = id;
  }
  for (const id of doc.order) { // break cycles by walking up
    let p = doc.objects[id].parent, n = 0;
    while (p && n++ < 1000) { if (p === id) { delete doc.objects[id].parent; warn('broke a group loop'); break; } p = doc.objects[p]?.parent; }
    if (n >= 1000) delete doc.objects[id].parent;
  }
  for (const id of doc.order) { const o = doc.objects[id]; if (o.type === 'group') o.kids = o.kids.filter(k => doc.objects[k].parent === id); }
  for (const id of [...doc.order]) { const o = doc.objects[id]; if (o.type === 'group' && !o.kids.length) { delete doc.objects[id]; doc.order = doc.order.filter(x => x !== id); } }
  return { doc, warnings };
}

/* ---------- geometry ---------- */
/** polyline of a line or connector (straight: two points; curved: a sampled quadratic bow) */
export function linePts(o, n = 18) {
  if (!o.curve) return [[o.x, o.y], [o.x2, o.y2]];
  const dx = o.x2 - o.x, dy = o.y2 - o.y, cx = (o.x + o.x2) / 2 - dy * 0.25, cy = (o.y + o.y2) / 2 + dx * 0.25, out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t; out.push([a * o.x + b * cx + c * o.x2, a * o.y + b * cy + c * o.y2]); }
  return out;
}
export function bounds(o, doc) {
  if (o.type === 'group') return groupBounds(o, doc);
  if (o.type === 'line') {
    const pad = (o.sw || 1) / 2 + (o.arrow ? (o.sw || 1) * 3 + 6 : 0); let b = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
    for (const [x, y] of linePts(o)) { b.minX = Math.min(b.minX, x); b.maxX = Math.max(b.maxX, x); b.minY = Math.min(b.minY, y); b.maxY = Math.max(b.maxY, y); }
    return { minX: b.minX - pad, minY: b.minY - pad, maxX: b.maxX + pad, maxY: b.maxY + pad };
  }
  const pad = (o.sw || 0) / 2 + 1, top = o.type === 'frame' ? 36 : 0;
  if (!o.r) return { minX: o.x - pad, minY: o.y - pad - top, maxX: o.x + o.w + pad, maxY: o.y + o.h + pad };
  const cx = o.x + o.w / 2, cy = o.y + o.h / 2, c = Math.abs(Math.cos(o.r)), s = Math.sin(o.r) < 0 ? -Math.sin(o.r) : Math.sin(o.r);
  const hw = (o.w * c + o.h * s) / 2 + pad, hh = (o.w * s + o.h * c) / 2 + pad;
  return { minX: cx - hw, minY: cy - hh, maxX: cx + hw, maxY: cy + hh };
}
/** the plain box of a leaf or group (no stroke padding): where connectors attach */
export function box(o, doc) {
  if (o.type === 'group') { const b = groupBounds(o, doc); return { x: b.minX, y: b.minY, w: b.maxX - b.minX, h: b.maxY - b.minY, ell: false }; }
  if (o.type === 'line') { const b = bounds(o, doc); return { x: b.minX, y: b.minY, w: b.maxX - b.minX, h: b.maxY - b.minY, ell: false }; }
  return { x: o.x, y: o.y, w: o.w, h: o.h, ell: o.type === 'ellipse' };
}
/** where a connector leaves box B on its way to (tx,ty): the border point on the line from the box centre, with a small gap */
export function anchor(bx, tx, ty, gap = 6) {
  const cx = bx.x + bx.w / 2, cy = bx.y + bx.h / 2, dx = tx - cx, dy = ty - cy, d = Math.hypot(dx, dy) || 1;
  const hw = bx.w / 2 + gap, hh = bx.h / 2 + gap; let t;
  if (bx.ell) t = 1 / Math.hypot(dx / hw || 0, dy / hh || 0) / d; else t = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity);
  if (!Number.isFinite(t)) t = 0;
  return [cx + dx * t, cy + dy * t];
}
function groupBounds(g, doc, depth = 0) {
  const b = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  if (depth > 50) return { minX: g.x, minY: g.y, maxX: g.x, maxY: g.y };
  for (const k of g.kids) {
    const o = doc.objects[k]; if (!o) continue;
    const c = o.type === 'group' ? groupBounds(o, doc, depth + 1) : bounds(o, doc);
    if (c.minX < b.minX) b.minX = c.minX; if (c.minY < b.minY) b.minY = c.minY; if (c.maxX > b.maxX) b.maxX = c.maxX; if (c.maxY > b.maxY) b.maxY = c.maxY;
  }
  return Number.isFinite(b.minX) ? b : { minX: g.x, minY: g.y, maxX: g.x, maxY: g.y };
}
export const unionBounds = list => list.reduce((a, b) => ({ minX: Math.min(a.minX, b.minX), minY: Math.min(a.minY, b.minY), maxX: Math.max(a.maxX, b.maxX), maxY: Math.max(a.maxY, b.maxY) }), { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });

/** to local (unrotated) coordinates of object o */
export function toLocal(o, px, py) {
  if (!o.r) return [px - o.x, py - o.y];
  const cx = o.x + o.w / 2, cy = o.y + o.h / 2, c = Math.cos(-o.r), s = Math.sin(-o.r), dx = px - cx, dy = py - cy;
  return [dx * c - dy * s + o.w / 2, dx * s + dy * c + o.h / 2];
}
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
/** does the point (px,py) hit the leaf object? tol is in world units (about 10 screen px) */
export function hitLeaf(o, px, py, tol) {
  if (o.type === 'line') { const p = linePts(o); for (let i = 0; i + 1 < p.length; i++) if (segDist(px, py, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]) <= (o.sw || 1) / 2 + tol) return true; return false; }
  const [lx, ly] = toLocal(o, px, py);
  if (o.type === 'ink') {
    const sx = o.iw ? o.w / o.iw : 1, sy = o.ih ? o.h / o.ih : 1, p = o.pts, rad = (o.sw || 1) / 2 + tol;
    if (lx < -rad || ly < -rad || lx > o.w + rad || ly > o.h + rad) return false;
    if (p.length < 6) return Math.hypot(lx - p[0] * sx, ly - p[1] * sy) <= rad;
    for (let i = 0; i + 5 < p.length; i += 3) if (segDist(lx, ly, p[i] * sx, p[i + 1] * sy, p[i + 3] * sx, p[i + 4] * sy) <= rad) return true;
    return false;
  }
  if (o.type === 'frame') { if (lx < -tol || lx > o.w + tol || ly < -36 || ly > o.h + tol) return false; } else if (lx < -tol || ly < -tol || lx > o.w + tol || ly > o.h + tol) return false;
  if (o.type === 'frame') { const e = tol + 2; if (lx >= -e && lx <= o.w + e && ly >= -36 && ly < 0) return true; return lx < e || ly < e || lx > o.w - e || ly > o.h - e; }
  if (o.type === 'text' || o.type === 'image' || o.type === 'sticky') return true;
  const filled = o.fill && o.fill !== 'none' && o.fill !== 'transparent';
  if (o.type === 'ellipse') {
    const rx = o.w / 2 || 1, ry = o.h / 2 || 1, nx = (lx - rx) / rx, ny = (ly - ry) / ry, d = Math.hypot(nx, ny);
    if (filled) return d <= 1 + tol / Math.min(rx, ry);
    return Math.abs(d - 1) <= (tol + (o.sw || 1) / 2) / Math.min(rx, ry);
  }
  if (filled) return true;
  const e = tol + (o.sw || 1) / 2;
  return lx < e || ly < e || lx > o.w - e || ly > o.h - e;
}

/* ---------- the live document ---------- */
export class Board {
  constructor(data) {
    const { doc } = validateDoc(data || emptyDoc());
    Object.assign(this, { name: doc.name, bg: doc.bg, camera: doc.camera, order: doc.order, objects: doc.objects });
    this.version = 0; this.saved = 0; this.undoStack = []; this.redoStack = []; this.tx = null; this.listeners = new Set();
    this._tree = null; this._treeV = -1;
  }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  _emit(kind) { for (const f of this.listeners) f(kind); }
  get(id) { return this.objects[id] || null; }
  /** leaf objects in z-order (groups are logical, not drawn) */
  leaves() { return this.order.map(id => this.objects[id]).filter(o => o && o.type !== 'group'); }
  count() { return this.order.length; }
  toJSON() {
    return { format: 'n0board-doc', v: FORMAT_VERSION, name: this.name, bg: this.bg, camera: { ...this.camera }, order: [...this.order], objects: JSON.parse(JSON.stringify(this.objects)) };
  }

  /* transactions: everything between begin() and commit() is one undo step */
  begin() { if (!this.tx) this.tx = { before: new Map(), orderBefore: [...this.order], nameBefore: this.name, bgBefore: this.bg }; return this; }
  _touch(id) { if (!this.tx.before.has(id)) this.tx.before.set(id, this.objects[id] ? JSON.parse(JSON.stringify(this.objects[id])) : null); }
  add(o) {
    const c = cleanObject(o); if (!c) throw new Error('Cannot add this object');
    if (this.objects[c.id]) throw new Error('Duplicate id ' + c.id);
    if (this.order.length >= LIMITS.objects) throw new Error('This board is full (' + LIMITS.objects + ' objects)');
    this.begin(); this._touch(c.id); this.objects[c.id] = c; this.order.push(c.id); this._bump(); return c;
  }
  set(id, patch) {
    const o = this.objects[id]; if (!o) return null;
    this.begin(); this._touch(id); Object.assign(o, patch); this._bump(); return o;
  }
  remove(id) {
    const o = this.objects[id]; if (!o) return;
    this.begin(); this._touch(id);
    if (o.parent && this.objects[o.parent]) { this._touch(o.parent); const p = this.objects[o.parent]; p.kids = p.kids.filter(k => k !== id); if (!p.kids.length) this.remove(p.id); }
    delete this.objects[id]; this.order = this.order.filter(x => x !== id); this._bump();
  }
  /** delete objects and, for groups, everything inside */
  removeDeep(ids) { for (const id of ids) { const o = this.objects[id]; if (!o) continue; if (o.type === 'group') this.removeDeep([...o.kids]); this.remove(id); } }
  setOrder(order) { this.begin(); this.order = order; this._bump(); }
  setMeta(patch) { this.begin(); if (patch.name != null) this.name = str(patch.name, LIMITS.name, this.name); if (patch.bg && BG.includes(patch.bg)) this.bg = patch.bg; this._bump(); }
  _bump() { this.version++; this._emit('change'); }
  cancel() {
    if (!this.tx) return;
    const t = this.tx; this.tx = null;
    for (const [id, o] of t.before) { if (o) this.objects[id] = o; else delete this.objects[id]; }
    this.order = t.orderBefore; this.name = t.nameBefore; this.bg = t.bgBefore; this._bump();
  }
  commit() {
    const t = this.tx; if (!t) return false;
    this.tx = null;
    const after = new Map(); let changed = this.order.join() !== t.orderBefore.join() || this.name !== t.nameBefore || this.bg !== t.bgBefore;
    for (const [id, b] of t.before) { const a = this.objects[id] ? JSON.parse(JSON.stringify(this.objects[id])) : null; after.set(id, a); if (JSON.stringify(a) !== JSON.stringify(b)) changed = true; }
    if (!changed) return false;
    this.undoStack.push({ before: t.before, after, orderBefore: t.orderBefore, orderAfter: [...this.order], nameBefore: t.nameBefore, nameAfter: this.name, bgBefore: t.bgBefore, bgAfter: this.bg });
    if (this.undoStack.length > 200) this.undoStack.shift();
    this.redoStack.length = 0; this._emit('commit'); return true;
  }
  /** run fn as one undo step */
  transact(fn) { this.begin(); try { fn(this); } catch (e) { this.cancel(); throw e; } return this.commit(); }
  _apply(map, order, name, bg) {
    for (const [id, o] of map) { if (o) this.objects[id] = JSON.parse(JSON.stringify(o)); else delete this.objects[id]; }
    this.order = [...order]; this.name = name; this.bg = bg; this._bump();
  }
  canUndo() { return this.undoStack.length > 0; }
  canRedo() { return this.redoStack.length > 0; }
  undo() { if (this.tx) this.commit(); const e = this.undoStack.pop(); if (!e) return false; this.redoStack.push(e); this._apply(e.before, e.orderBefore, e.nameBefore, e.bgBefore); this._emit('commit'); return true; }
  redo() { const e = this.redoStack.pop(); if (!e) return false; this.undoStack.push(e); this._apply(e.after, e.orderAfter, e.nameAfter, e.bgAfter); this._emit('commit'); return true; }

  /* grouping */
  /** the selectable root of an object: its outermost group, or itself */
  rootOf(id) { let o = this.objects[id], n = 0; while (o && o.parent && this.objects[o.parent] && n++ < 100) o = this.objects[o.parent]; return o ? o.id : null; }
  leavesOf(id, out = []) { const o = this.objects[id]; if (!o) return out; if (o.type === 'group') for (const k of o.kids) this.leavesOf(k, out); else out.push(o); return out; }
  group(ids) {
    const roots = [...new Set(ids.map(i => this.rootOf(i)).filter(Boolean))];
    if (roots.length < 2) return null;
    const id = uid('g');
    this.begin();
    this.add({ id, type: 'group', x: 0, y: 0, w: 0, h: 0, kids: roots });
    for (const r of roots) this.set(r, { parent: id });
    // z-order: the group id sits where its top child is; leaf order is unchanged
    return id;
  }
  ungroup(id) {
    const g = this.objects[id]; if (!g || g.type !== 'group') return [];
    this.begin(); const kids = [...g.kids];
    for (const k of kids) { this._touch(k); if (g.parent) this.objects[k].parent = g.parent; else delete this.objects[k].parent; }
    if (g.parent && this.objects[g.parent]) { this._touch(g.parent); const p = this.objects[g.parent]; p.kids = p.kids.flatMap(k => k === id ? kids : [k]); }
    this._touch(id); delete this.objects[id]; this.order = this.order.filter(x => x !== id); this._bump(); return kids;
  }
  /** copy objects (with groups inside) to fresh ids, offset by (dx,dy); returns the new root ids */
  duplicate(ids, dx = 24, dy = 24) {
    const roots = [...new Set(ids.map(i => this.rootOf(i)).filter(Boolean))], map = new Map(), made = [];
    const copy = (id, parent) => {
      const o = this.objects[id], n = JSON.parse(JSON.stringify(o)); n.id = uid(o.type === 'group' ? 'g' : 'o'); map.set(id, n.id);
      if (parent) n.parent = parent; else delete n.parent;
      if (o.type === 'group') { n.kids = []; made.push(n); for (const k of o.kids) n.kids.push(copy(k, n.id)); }
      else { n.x += dx; n.y += dy; if (n.type === 'line') { n.x2 += dx; n.y2 += dy; } made.push(n); }
      return n.id;
    };
    const rootIds = roots.map(r => copy(r, null));
    this.begin();
    // keep original z-order for leaves
    const byOld = [...map.entries()].sort((a, b) => this.order.indexOf(a[0]) - this.order.indexOf(b[0]));
    const created = new Map(made.map(m => [m.id, m]));
    for (const [, nid] of byOld) this.add(created.get(nid));
    return rootIds;
  }
  /** move / scale / rotate leaves; fn is applied to a copy for each leaf so callers can compute from a start snapshot */
  translate(ids, dx, dy) {
    for (const id of ids) for (const o of this.leavesOf(id)) { const p = { x: o.x + dx, y: o.y + dy }; if (o.type === 'line') { p.x2 = o.x2 + dx; p.y2 = o.y2 + dy; } this.set(o.id, p); }
  }

  /* connectors: a line with ta / tb follows the objects it is attached to */
  reroute() {
    for (const id of this.order) {
      const o = this.objects[id]; if (!o || o.type !== 'line' || (!o.ta && !o.tb)) continue;
      const A = o.ta && this.objects[o.ta], B = o.tb && this.objects[o.tb];
      if ((o.ta && !A) || (o.tb && !B)) { this.begin(); this._touch(id); if (o.ta && !A) delete o.ta; if (o.tb && !B) delete o.tb; this._bump(); continue; }
      const ba = A && box(A, this), bb = B && box(B, this); let x = o.x, y = o.y, x2 = o.x2, y2 = o.y2;
      if (ba && bb) { [x, y] = anchor(ba, bb.x + bb.w / 2, bb.y + bb.h / 2); [x2, y2] = anchor(bb, ba.x + ba.w / 2, ba.y + ba.h / 2); }
      else if (ba) [x, y] = anchor(ba, x2, y2); else if (bb) [x2, y2] = anchor(bb, x, y);
      if (Math.abs(x - o.x) + Math.abs(y - o.y) + Math.abs(x2 - o.x2) + Math.abs(y2 - o.y2) > 0.01) this.set(id, { x, y, x2, y2 });
    }
  }
  /** object roots lying fully inside a frame (they travel with it) */
  frameContents(frameId) {
    const f = this.objects[frameId]; if (!f || f.type !== 'frame') return [];
    const out = new Set(), x0 = f.x, y0 = f.y, x1 = f.x + f.w, y1 = f.y + f.h;
    for (const id of this.query(x0, y0, x1, y1)) { const o = this.objects[id]; if (o.id === frameId || o.locked) continue; const b = bounds(o, this); if (b.minX >= x0 - 1 && b.maxX <= x1 + 1 && b.minY >= y0 - 1 && b.maxY <= y1 + 1) out.add(this.rootOf(id)); }
    out.delete(frameId); return [...out];
  }
  /** align root objects: mode left|center|right|top|middle|bottom, to the box of the whole selection */
  align(ids, mode) {
    const roots = [...new Set(ids.map(i => this.rootOf(i)).filter(Boolean))]; if (roots.length < 2) return;
    const all = this.boundsOf(roots); this.begin();
    for (const r of roots) {
      const b = this.boundsOf([r]); let dx = 0, dy = 0;
      if (mode === 'left') dx = all.minX - b.minX; else if (mode === 'right') dx = all.maxX - b.maxX; else if (mode === 'center') dx = (all.minX + all.maxX) / 2 - (b.minX + b.maxX) / 2;
      else if (mode === 'top') dy = all.minY - b.minY; else if (mode === 'bottom') dy = all.maxY - b.maxY; else if (mode === 'middle') dy = (all.minY + all.maxY) / 2 - (b.minY + b.maxY) / 2;
      if (dx || dy) this.translate([r], dx, dy);
    }
    this.reroute();
  }
  /** spread root objects evenly along an axis ('h' or 'v'): equal gaps between neighbours */
  distribute(ids, axis) {
    const roots = [...new Set(ids.map(i => this.rootOf(i)).filter(Boolean))]; if (roots.length < 3) return;
    const h = axis === 'h', items = roots.map(r => ({ r, b: this.boundsOf([r]) })).sort((a, b) => h ? a.b.minX - b.b.minX : a.b.minY - b.b.minY);
    const lo = h ? items[0].b.minX : items[0].b.minY, hi = h ? items[items.length - 1].b.maxX : items[items.length - 1].b.maxY;
    const total = items.reduce((n, i) => n + (h ? i.b.maxX - i.b.minX : i.b.maxY - i.b.minY), 0), gap = (hi - lo - total) / (items.length - 1);
    this.begin(); let at = lo;
    for (const it of items) { const size = h ? it.b.maxX - it.b.minX : it.b.maxY - it.b.minY, d = at - (h ? it.b.minX : it.b.minY); if (Math.abs(d) > 1e-6) this.translate([it.r], h ? d : 0, h ? 0 : d); at += size + gap; }
    this.reroute();
  }
  /** attach (or detach with null) one end of a connector to an object */
  setAttach(id, key, target) { const o = this.objects[id]; if (!o || o.type !== 'line') return; this.begin(); this._touch(id); if (target) o[key] = target; else delete o[key]; this._bump(); }
  setLocked(ids, on) { this.begin(); for (const id of ids) for (const o of this.leavesOf(id)) this.set(o.id, { locked: on || undefined }); }
  lockedIds() { return this.order.filter(i => this.objects[i].locked); }

  /* spatial index, rebuilt lazily when the document changed */
  index() {
    if (this._tree && this._treeV === this.version) return this._tree;
    const items = [];
    for (const o of this.leaves()) { const b = bounds(o, this); items.push({ id: o.id, ...b }); }
    this._tree = new RTree().load(items); this._treeV = this.version; return this._tree;
  }
  /** leaf ids intersecting a world rect, in z-order */
  query(minX, minY, maxX, maxY) {
    const set = new Set(this.index().search(minX, minY, maxX, maxY));
    return this.order.filter(id => set.has(id));
  }
  /** topmost selectable root under a world point (null if none) */
  pick(px, py, tol = 6, opts = {}) {
    const cand = new Set(this.index().at(px, py, tol));
    for (let i = this.order.length - 1; i >= 0; i--) {
      const id = this.order[i]; if (!cand.has(id)) continue;
      const o = this.objects[id]; if (opts.skip && opts.skip.has(id)) continue; if (opts.only && !opts.only(o)) continue;
      if (hitLeaf(o, px, py, tol)) return this.rootOf(id);
    }
    return null;
  }
  boundsOf(ids) { return unionBounds(ids.map(i => this.objects[i]).filter(Boolean).map(o => bounds(o, this))); }
  /** all asset hashes referenced by images */
  assetIds() { const s = new Set(); for (const o of Object.values(this.objects)) if (o.type === 'image' && o.asset) s.add(o.asset); return s; }
  /** plain text of the whole board for search */
  searchText() { let t = ''; for (const o of Object.values(this.objects)) { if ((o.type === 'text' || o.type === 'sticky') && o.text) t += o.text + '\n'; if (o.type === 'frame' && o.title) t += o.title + '\n'; if (o.type === 'image' && o.alt) t += o.alt + '\n'; if (t.length > 4000) break; } return t.slice(0, 4000); }
}
