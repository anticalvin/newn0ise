// Place on surface: a shape (an eye, a plus, an SVG outline) laid onto a body so it really follows the body's curve.
//   conform  a thin skin that rides the surface            inset  a pocket filled flush with the surface, recessed by `depth`
//   raise    a relief standing `height` above the surface
// The shape is triangulated once, then every vertex is dropped onto the surface along the view axis (a ray against the body mesh), so a rounded body
// gives a curved insert. If any part of the shape lands off the body, it is refused with the insert's name and where it missed. Nothing is moved quietly.
import { buildVolume } from './volume.js';
import { buildBVH, rayFirst } from './bvh.js';
import * as G from './geom.js';

const TAU = Math.PI * 2;
export const SHAPES = ['circle', 'ellipse', 'plus', 'rounded', 'diamond', 'star', 'ring'];
const circ = (n, rx, ry) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * TAU) * rx, Math.sin(i / n * TAU) * ry]);

// size is the width; aspect makes it taller or wider. Returns [[x, y]] centred on the origin, counter-clockwise.
export function shapePoints(shape, size = 1, aspect = 1) {
  const w = size / 2, h = size * aspect / 2;
  switch (shape) {
    case 'circle': return circ(48, w, w);
    case 'ellipse': return circ(48, w, h);
    case 'plus': { const a = Math.min(w, h) * 0.34; return [[-a, -h], [a, -h], [a, -a], [w, -a], [w, a], [a, a], [a, h], [-a, h], [-a, a], [-w, a], [-w, -a], [-a, -a]]; }
    case 'diamond': return [[0, -h], [w, 0], [0, h], [-w, 0]];
    case 'star': return Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.42 : 1, t = i / 10 * TAU + Math.PI / 2; return [Math.cos(t) * w * r, Math.sin(t) * h * r]; });
    case 'rounded': { const r = Math.min(w, h) * 0.45, pts = []; for (const [cx, cy, a0] of [[w - r, h - r, 0], [-w + r, h - r, 90], [-w + r, -h + r, 180], [w - r, -h + r, 270]]) for (let k = 0; k <= 8; k++) { const t = (a0 + k / 8 * 90) * Math.PI / 180; pts.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } return pts; }
    default: return null;
  }
}

// A small SVG path reader: M L H V C S Q T Z, absolute and relative; arcs are drawn as straight lines to their end. First subpath only. Returns [[x, y]] with Y up, fitted to `size` wide.
export function svgPoints(d, size = 1) {
  const tok = String(d).match(/[MmLlHhVvCcSsQqTtZzAa]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi); if (!tok) return null;
  let i = 0, cx = 0, cy = 0, sx = 0, sy = 0, cmd = '', pts = [], done = false, lx = 0, ly = 0;
  const n = () => parseFloat(tok[i++]), isN = () => i < tok.length && !/^[A-Za-z]$/.test(tok[i]);
  const bez = (p0, p1, p2, p3) => { for (let k = 1; k <= 12; k++) { const t = k / 12, u = 1 - t; pts.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]); } };
  while (i < tok.length && !done) {
    if (/^[A-Za-z]$/.test(tok[i])) cmd = tok[i++];
    const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
    if (C === 'Z') { done = true; break; }
    if (C === 'M') { let x = n(), y = n(); if (rel) { x += cx; y += cy; } cx = sx = x; cy = sy = y; pts.push([cx, cy]); cmd = rel ? 'l' : 'L'; continue; }
    if (C === 'L') { let x = n(), y = n(); if (rel) { x += cx; y += cy; } cx = x; cy = y; pts.push([cx, cy]); continue; }
    if (C === 'H') { let x = n(); if (rel) x += cx; cx = x; pts.push([cx, cy]); continue; }
    if (C === 'V') { let y = n(); if (rel) y += cy; cy = y; pts.push([cx, cy]); continue; }
    if (C === 'C') { let a = [n(), n()], b = [n(), n()], e = [n(), n()]; if (rel) { a = [a[0] + cx, a[1] + cy]; b = [b[0] + cx, b[1] + cy]; e = [e[0] + cx, e[1] + cy]; } bez([cx, cy], a, b, e); lx = b[0]; ly = b[1]; cx = e[0]; cy = e[1]; continue; }
    if (C === 'S') { let b = [n(), n()], e = [n(), n()]; if (rel) { b = [b[0] + cx, b[1] + cy]; e = [e[0] + cx, e[1] + cy]; } bez([cx, cy], [2 * cx - lx, 2 * cy - ly], b, e); lx = b[0]; ly = b[1]; cx = e[0]; cy = e[1]; continue; }
    if (C === 'Q' || C === 'T') { let q = C === 'Q' ? [n(), n()] : [2 * cx - lx, 2 * cy - ly], e = [n(), n()]; if (rel) { if (C === 'Q') q = [q[0] + cx, q[1] + cy]; e = [e[0] + cx, e[1] + cy]; } bez([cx, cy], [cx + 2 / 3 * (q[0] - cx), cy + 2 / 3 * (q[1] - cy)], [e[0] + 2 / 3 * (q[0] - e[0]), e[1] + 2 / 3 * (q[1] - e[1])], e); lx = q[0]; ly = q[1]; cx = e[0]; cy = e[1]; continue; }
    if (C === 'A') { n(); n(); n(); n(); n(); let x = n(), y = n(); if (rel) { x += cx; y += cy; } cx = x; cy = y; pts.push([cx, cy]); continue; }
    break;
  }
  const out = []; for (const p of pts) if (!out.length || Math.hypot(p[0] - out[out.length - 1][0], p[1] - out[out.length - 1][1]) > 1e-9) out.push(p);
  if (out.length > 1 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < 1e-9) out.pop();
  if (out.length < 3) return null;
  if (size === null) return out;   // the path's own numbers, untouched
  const xs = out.map(p => p[0]), ys = out.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = size / Math.max(x1 - x0, 1e-9);
  return out.map(p => [(p[0] - (x0 + x1) / 2) * k, -(p[1] - (y0 + y1) / 2) * k]);   // SVG Y points down
}

// body: a {pos, idx, mat} mesh. Returns {ok, mesh, hits} or {ok:false, reason, next, missed, total}.
export function placeOnSurface(body, o = {}) {
  const name = o.name || 'insert', size = o.size > 0 ? o.size : 0.2, mode = ['conform', 'inset', 'raise'].includes(o.mode) ? o.mode : 'conform';
  let pts = Array.isArray(o.points) ? o.points : o.svg ? svgPoints(o.svg, size) : shapePoints(o.shape || 'circle', size, o.aspect > 0 ? o.aspect : 1);
  if (!pts) return { ok: false, reason: `"${name}": the shape is not one of ${SHAPES.join(', ')} and has no usable outline.`, next: 'Pick a shape from the list, or paste an SVG path that draws a closed shape.' };
  const rot = (o.rot || 0) * Math.PI / 180, c = Math.cos(rot), s = Math.sin(rot), at = Array.isArray(o.at) ? o.at : [0, 0], flip = o.flip ? -1 : 1, front = o.face !== 'back';
  const place = p => { const x = p[0] * flip, y = p[1], rx = x * c - y * s, ry = x * s + y * c; return [at[0] + rx, at[1] + ry]; };
  const world = pts.map(place);
  const height = o.height > 0 ? o.height : size * 0.06, depth = o.depth > 0 ? o.depth : size * 0.12, tiny = size * 0.004;
  const [lo, hi] = mode === 'raise' ? [-tiny * 2, height] : mode === 'inset' ? [-depth, tiny] : [-height / 2, height / 2];
  const flat = buildVolume(pts.map(p => [p[0] * flip, p[1]]), { mode: 'extrude', depth: 1, target: o.target || 500 });
  if (!flat.ok) return { ok: false, reason: `"${name}": ${flat.reason}`, next: flat.next };
  const bvh = buildBVH(body), m = flat.mesh, pos = new Float64Array(m.pos.length); let zmin = Infinity, zmax = -Infinity;
  for (let i = 2; i < m.pos.length; i += 3) { zmin = Math.min(zmin, m.pos[i]); zmax = Math.max(zmax, m.pos[i]); }
  const cache = new Map(), top = 1e4, dir = front ? [0, 0, -1] : [0, 0, 1], sgn = front ? 1 : -1; let missed = 0; const missAt = [];
  for (let i = 0; i < m.pos.length; i += 3) {
    const [x, y] = place([m.pos[i], m.pos[i + 1]]), key = x.toFixed(9) + ',' + y.toFixed(9);
    let z = cache.get(key);
    if (z === undefined) { const h = rayFirst(bvh, [x, y, sgn * top], dir); z = h ? sgn * (top - h.t) : null; cache.set(key, z); if (z === null) { missed++; if (missAt.length < 3) missAt.push([+x.toFixed(4), +y.toFixed(4)]); } }
    if (z === null) continue;
    const k = (m.pos[i + 2] - zmin) / (zmax - zmin || 1);
    pos[i] = x; pos[i + 1] = y; pos[i + 2] = z + sgn * (lo + k * (hi - lo));
  }
  if (missed) return { ok: false, reason: `"${name}" does not sit on the body: ${missed} of ${cache.size} sample points land off its surface, for example at ${missAt.map(a => '(' + a.join(', ') + ')').join(', ')}.`, next: `Move "${name}" inward or make it smaller so all of it is over the body. Nothing was moved for you.`, missed, total: cache.size, at: missAt };
  let mesh = { pos, idx: new Uint32Array(m.idx), mat: new Uint16Array(m.mat) };
  if (!front) { for (let i = 0; i + 2 < mesh.idx.length; i += 3) { const t = mesh.idx[i + 1]; mesh.idx[i + 1] = mesh.idx[i + 2]; mesh.idx[i + 2] = t; } }
  mesh = G.orient(mesh);
  return { ok: true, mesh, hits: cache.size, mode, outline: world };
}
