/* SDF recipe: a plain JSON tree of primitives and smooth boolean operations, evaluated on the CPU.
   Zero dependencies, pure ESM, no DOM: it runs in a Web Worker, in Node and in the page.

   Recipe   {sdf:1, res:48, bounds:null|[minx,miny,minz,maxx,maxy,maxz], crease:40, materials:[{name,color}], tree:Node}
   Node     a primitive:  {t:'sphere'|'box'|'roundbox'|'capsule'|'cylinder'|'cone'|'torus'|'plane', ...size fields}
            an operation: {t:'union'|'subtract'|'intersect', k:0..2 (blend radius, metres), children:[Node,...]}   (folded left to right)
   Any node may also carry:
            pos:[x,y,z] metres · rot:[x,y,z] degrees (three.js "XYZ" order) · scale: number | [x,y,z]
            mirror:"x"|"y"|"z"|"xy"... (mirrors the node across the parent's planes, so place it on one side and get both) · shell: thickness · twist: degrees per metre about y · bend: degrees per metre about z
            noise:{amp,freq,seed} · mat: material index · name: label for the node list
   Primitive sizes (metres, centred on the node origin):
            sphere {r} · box {size:[x,y,z]} · roundbox {size:[x,y,z], r} · capsule {h, r} (h = distance between the cap centres, along y)
            cylinder {r, h} · cone {r, h} (base radius r at -h/2, point at +h/2) · torus {R, r} (ring in the xz plane) · plane {n:[0,1,0], d:0}

   Honest limits: non-uniform scale, twist, bend and noise keep the surface exact but make the distance an approximation (the mesher
   and the preview cope; sphere tracing just takes smaller steps). Smooth blends use the polynomial smooth minimum.
   Distance formulas for the primitives and the smooth minimum follow Inigo Quilez, https://iquilezles.org/articles/distfunctions/ (public formulas, original code). */
import { expandNode, normMaterial } from './parts.js';
export const VERSION = 1;
export const LIMITS = { nodes: 1024, depth: 16, res: 400, minRes: 8, samples: 6_000_000, vertices: 400_000, materials: 16, k: 4, size: 200 };
const hasMacro = n => !!(n && (n.part != null || n.repeat != null || (n.children && n.children.some(hasMacro))));
export const PRIMS = ['sphere', 'box', 'roundbox', 'capsule', 'cylinder', 'cone', 'torus', 'plane'];
export const OPS = ['union', 'subtract', 'intersect'];
const D2R = Math.PI / 180;
const isNum = v => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export class SdfError extends Error { constructor(msg, path) { super(msg); this.path = path || ''; } }

const num = (v, d, lo, hi, path) => { if (v == null) return d; if (!isNum(v)) throw new SdfError(`${path} must be a number`, path); return clamp(v, lo, hi); };
const vec = (v, d, lo, hi, path) => { if (v == null) return d.slice(); if (!Array.isArray(v) || v.length !== 3 || !v.every(isNum)) throw new SdfError(`${path} must be [x,y,z] numbers`, path); return v.map(n => clamp(n, lo, hi)); };

/* Validate a recipe and return a canonical copy (defaults filled, numbers clamped, counts enforced). Throws SdfError with a path. */
export function normalize(recipe) {
  if (!recipe || typeof recipe !== 'object') throw new SdfError('An SDF recipe is an object like {"sdf":1,"tree":{...}}', '');
  if (recipe.tree && (hasMacro(recipe.tree))) recipe = { ...recipe, tree: expandNode(recipe.tree, (m, p) => { throw new SdfError(m, p); }) };
  if (recipe.sdf != null && recipe.sdf !== VERSION) throw new SdfError(`This recipe is version ${recipe.sdf}; this build understands version ${VERSION}.`, 'sdf');
  let count = 0;
  const S = LIMITS.size;
  const walk = (n, depth, path) => {
    if (!n || typeof n !== 'object') throw new SdfError(`${path} must be a node object`, path);
    if (depth > LIMITS.depth) throw new SdfError(`The tree nests deeper than ${LIMITS.depth} levels. Flatten it.`, path);
    if (++count > LIMITS.nodes) throw new SdfError(`The tree has more than ${LIMITS.nodes} nodes. Simplify it.`, path);
    const o = { t: n.t };
    if (typeof n.name === 'string') o.name = n.name.slice(0, 40);
    if (n.id != null) o.id = String(n.id).slice(0, 24);
    if (n.hidden) o.hidden = true;
    if (PRIMS.includes(n.t)) {
      switch (n.t) {
        case 'sphere': o.r = num(n.r, 0.5, 0.0005, S, path + '.r'); break;
        case 'box': o.size = vec(n.size, [1, 1, 1], 0.001, S, path + '.size'); break;
        case 'roundbox': o.size = vec(n.size, [1, 1, 1], 0.001, S, path + '.size'); o.r = Math.min(num(n.r, 0.1, 0, S, path + '.r'), Math.min(...o.size) * 0.5); break;   // a corner radius over half the thinnest side is not a shape
        case 'capsule': o.h = num(n.h, 1, 0, S, path + '.h'); o.r = num(n.r, 0.25, 0.0005, S, path + '.r'); break;
        case 'cylinder': o.r = num(n.r, 0.5, 0.0005, S, path + '.r'); o.h = num(n.h, 1, 0.001, S, path + '.h'); break;
        case 'cone': o.r = num(n.r, 0.5, 0.0005, S, path + '.r'); o.h = num(n.h, 1, 0.001, S, path + '.h'); break;
        case 'torus': o.R = num(n.R, 0.5, 0.001, S, path + '.R'); o.r = num(n.r, 0.15, 0.0005, S, path + '.r'); break;
        case 'plane': { const v = vec(n.n, [0, 1, 0], -1, 1, path + '.n'); const l = Math.hypot(...v) || 1; o.n = v.map(x => x / l); o.d = num(n.d, 0, -S, S, path + '.d'); break; }
      }
    } else if (OPS.includes(n.t)) {
      if (!Array.isArray(n.children) || n.children.length < 1) throw new SdfError(`${path} (${n.t}) needs a list of children`, path + '.children');
      o.k = num(n.k, 0, 0, LIMITS.k, path + '.k');
      o.children = n.children.map((c, i) => walk(c, depth + 1, `${path}.children[${i}]`));
    } else throw new SdfError(`${path}.t "${n.t}" is not a shape. Use: ${PRIMS.concat(OPS).join(', ')}.`, path + '.t');
    if (n.pos != null) o.pos = vec(n.pos, [0, 0, 0], -S, S, path + '.pos');
    if (n.rot != null) o.rot = vec(n.rot, [0, 0, 0], -36000, 36000, path + '.rot');
    if (n.scale != null) o.scale = isNum(n.scale) ? [clamp(n.scale, 0.001, 1000), clamp(n.scale, 0.001, 1000), clamp(n.scale, 0.001, 1000)] : vec(n.scale, [1, 1, 1], 0.001, 1000, path + '.scale');
    if (n.mirror != null) { const m = String(n.mirror).toLowerCase().replace(/[^xyz]/g, ''); if (m) o.mirror = [...new Set(m)].sort().join(''); }
    if (n.shell != null) o.shell = num(n.shell, 0, 0, S, path + '.shell');
    if (n.twist != null) o.twist = num(n.twist, 0, -3600, 3600, path + '.twist');
    if (n.bend != null) o.bend = num(n.bend, 0, -3600, 3600, path + '.bend');
    if (n.noise != null) { if (typeof n.noise !== 'object') throw new SdfError(`${path}.noise must be {amp,freq,seed}`, path + '.noise'); o.noise = { amp: num(n.noise.amp, 0.02, 0, S, path + '.noise.amp'), freq: num(n.noise.freq, 4, 0.01, 1000, path + '.noise.freq'), seed: Math.floor(num(n.noise.seed, 1, 0, 1e9, path + '.noise.seed')) }; }
    if (n.mat != null) o.mat = Math.floor(num(n.mat, 0, 0, LIMITS.materials - 1, path + '.mat'));
    return o;
  };
  const tree = walk(recipe.tree, 0, 'tree');
  const out = { sdf: VERSION, ...(recipe.auto ? { auto: true } : {}), res: Math.floor(num(recipe.res, 48, LIMITS.minRes, LIMITS.res, 'res')), crease: num(recipe.crease, 40, 0, 180, 'crease'), tree };
  if (recipe.bounds != null) {
    const b = recipe.bounds;
    if (!Array.isArray(b) || b.length !== 6 || !b.every(isNum) || b[0] >= b[3] || b[1] >= b[4] || b[2] >= b[5]) throw new SdfError('bounds must be [minx,miny,minz,maxx,maxy,maxz] with min below max', 'bounds');
    out.bounds = b.map(x => clamp(x, -S, S));
  }
  if (recipe.materials != null) {
    if (!Array.isArray(recipe.materials) || recipe.materials.length > LIMITS.materials) throw new SdfError(`materials must be a list of up to ${LIMITS.materials} {name,color}`, 'materials');
    out.materials = recipe.materials.map(normMaterial);
  }
  return out;
}

/* the tree without nodes marked hidden (an operation left with no children disappears too); null when nothing is left */
export function stripHidden(n) {
  if (!n || n.hidden) return null;
  if (!n.children) return n;
  const kids = n.children.map(stripHidden).filter(Boolean);
  return kids.length ? { ...n, children: kids } : null;
}

/* ---- noise: integer-hash value noise, identical on the CPU and in the GLSL generator ---- */
function hash3(ix, iy, iz, seed) {
  let h = Math.imul(ix, 73856093) ^ Math.imul(iy, 19349663) ^ Math.imul(iz, 83492791) ^ Math.imul(seed, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967295 * 2 - 1;
}
export function vnoise(x, y, z, seed) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10), w = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash3(ix, iy, iz, seed), hash3(ix + 1, iy, iz, seed), u), L(hash3(ix, iy + 1, iz, seed), hash3(ix + 1, iy + 1, iz, seed), u), v),
    L(L(hash3(ix, iy, iz + 1, seed), hash3(ix + 1, iy, iz + 1, seed), u), L(hash3(ix, iy + 1, iz + 1, seed), hash3(ix + 1, iy + 1, iz + 1, seed), u), v), w);
}

/* ---- smooth min / max (polynomial, k = blend radius) ---- */
export const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => { if (k <= 0) return Math.max(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };

/* rotation matrix for three.js Euler "XYZ" (degrees) as [m00..m22] row-major; the node uses its transpose to go world -> local */
export function eulerMatrix(rx, ry, rz) {
  const a = Math.cos(rx * D2R), b = Math.sin(rx * D2R), c = Math.cos(ry * D2R), d = Math.sin(ry * D2R), e = Math.cos(rz * D2R), f = Math.sin(rz * D2R);
  const ae = a * e, af = a * f, be = b * e, bf = b * f;
  return [c * e, -c * f, d, af + be * d, ae - bf * d, -b * c, bf - ae * d, be + af * d, a * c];
}

/* distance functions of the primitives, in the node's local space */
function primFn(n) {
  switch (n.t) {
    case 'sphere': { const r = n.r; return (x, y, z) => Math.sqrt(x * x + y * y + z * z) - r; }
    case 'box': { const [bx, by, bz] = n.size.map(v => v / 2); return (x, y, z) => { const qx = Math.abs(x) - bx, qy = Math.abs(y) - by, qz = Math.abs(z) - bz; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0); }; }
    case 'roundbox': { const r = n.r, bx = Math.max(0, n.size[0] / 2 - r), by = Math.max(0, n.size[1] / 2 - r), bz = Math.max(0, n.size[2] / 2 - r); return (x, y, z) => { const qx = Math.abs(x) - bx, qy = Math.abs(y) - by, qz = Math.abs(z) - bz; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; }; }
    case 'capsule': { const hh = n.h / 2, r = n.r; return (x, y, z) => { const cy = y - clamp(y, -hh, hh); return Math.sqrt(x * x + cy * cy + z * z) - r; }; }
    case 'cylinder': { const r = n.r, hh = n.h / 2; return (x, y, z) => { const dx = Math.hypot(x, z) - r, dy = Math.abs(y) - hh; return Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0)); }; }
    case 'cone': { // capped cone: radius r at y=-h/2 down to 0 at y=+h/2 (exact distance to a 2D triangle revolved)
      const r = n.r, h = n.h, hh = h / 2, lx = -r, ly = h; const l2 = lx * lx + ly * ly;
      return (x, y, z) => { const px = Math.hypot(x, z), py = y + hh; // base at py=0, tip at py=h
        // closest point on the slanted edge from (r,0) to (0,h)
        const t = clamp(((px - r) * lx + py * ly) / l2, 0, 1), ex = r + lx * t - px, ey = ly * t - py; let d = Math.sqrt(ex * ex + ey * ey);
        const inside = py >= 0 && py <= h && px <= r * (1 - py / h); return inside ? -Math.min(d, py) : d; }; }
    case 'torus': { const R = n.R, r = n.r; return (x, y, z) => { const q = Math.hypot(x, z) - R; return Math.hypot(q, y) - r; }; }
    case 'plane': { const [nx, ny, nz] = n.n, d = n.d; return (x, y, z) => x * nx + y * ny + z * nz - d; }
  }
}

/* compile a normalized recipe into functions: dist(x,y,z) -> number and matAt(x,y,z) -> material index. One shared scratch records the winner. */
/* a box that surely holds the part's surface, or null when the part's distance is only approximate (mirror, twist, bend, noise, stretched) */
export const inexact = n => !!(n.mirror || n.twist || n.bend || n.noise || (n.scale && (Math.abs(n.scale[0] - n.scale[1]) > 1e-9 || Math.abs(n.scale[0] - n.scale[2]) > 1e-9)) || (n.children && n.children.some(inexact)));
export const cullBox = n => { if (n.hidden || n.t === 'plane' || inexact(n)) return null; try { return boundsNode(n); } catch (e) { return null; } };
export function compile(recipe, opts = {}) {
  const rec = normalize(recipe), vis = stripHidden(rec.tree), minShell = opts.minShell || 0;
  const ctx = { m: 0 };
  const build = n => {
    let inner;
    const mat = n.mat != null ? n.mat : null;
    if (PRIMS.includes(n.t)) {
      const f = primFn(n); inner = (x, y, z) => { ctx.m = mat == null ? 0 : mat; return f(x, y, z); };
    } else {
      const kids = n.children.map(build), k = n.k, op = n.t, cnt = kids.length;
      /* far from a part's box, the part cannot change the result: skip it. That keeps a model with hundreds of small parts fast. */
      const boxes = cnt > 3 && op !== 'intersect' ? n.children.map(c => cullBox(c)) : null;
      inner = (x, y, z) => {
        let d = kids[0](x, y, z), m = ctx.m;
        for (let i = 1; i < cnt; i++) {
          if (boxes && boxes[i]) { const b = boxes[i], dx = Math.max(b[0] - x, 0, x - b[3]), dy = Math.max(b[1] - y, 0, y - b[4]), dz = Math.max(b[2] - z, 0, z - b[5]), db = Math.sqrt(dx * dx + dy * dy + dz * dz); if (op === 'union' ? db > d + k : db >= k - d) continue; }
          const e = kids[i](x, y, z), me = ctx.m;
          if (op === 'union') { const pick = e < d; d = smin(d, e, k); if (pick) m = me; }
          else if (op === 'subtract') { const ne = -e, pick = ne > d; d = smax(d, ne, k); if (pick) m = me; }
          else { const pick = e > d; d = smax(d, e, k); if (pick) m = me; }
        }
        ctx.m = mat != null ? mat : m; return d;
      };
    }
    const pos = n.pos, rot = n.rot, sc = n.scale;
    const hasXf = !!(pos || rot || sc), mir = n.mirror || '', mx = mir.includes('x'), my = mir.includes('y'), mz = mir.includes('z');
    const tw = (n.twist || 0) * D2R, bd = (n.bend || 0) * D2R, sh = n.shell ? Math.max(n.shell, minShell) : 0, nz = n.noise;
    if (!hasXf && !mir && !tw && !bd && !sh && !nz) return inner;
    const px = pos ? pos[0] : 0, py = pos ? pos[1] : 0, pz = pos ? pos[2] : 0;
    const RT = rot ? (() => { const m = eulerMatrix(rot[0], rot[1], rot[2]); return [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]; })() : null;
    const isx = sc ? 1 / sc[0] : 1, isy = sc ? 1 / sc[1] : 1, isz = sc ? 1 / sc[2] : 1, dscale = sc ? Math.min(sc[0], sc[1], sc[2]) : 1;
    return (x0, y0, z0) => {
      let x = x0, y = y0, z = z0;
      if (mx) x = Math.abs(x); if (my) y = Math.abs(y); if (mz) z = Math.abs(z);   // mirror across the parent's planes, then place
      x -= px; y -= py; z -= pz;
      if (RT) { const a = RT[0] * x + RT[1] * y + RT[2] * z, b = RT[3] * x + RT[4] * y + RT[5] * z, c = RT[6] * x + RT[7] * y + RT[8] * z; x = a; y = b; z = c; }
      x *= isx; y *= isy; z *= isz;
      if (tw) { const a = tw * y, c = Math.cos(a), s = Math.sin(a), tx = c * x - s * z; z = s * x + c * z; x = tx; }
      if (bd) { const a = bd * x, c = Math.cos(a), s = Math.sin(a), tx = c * x - s * y; y = s * x + c * y; x = tx; }
      let d = inner(x, y, z) * dscale;
      if (sh) d = Math.abs(d) - sh / 2;
      if (nz) d += nz.amp * vnoise(x0 * nz.freq, y0 * nz.freq, z0 * nz.freq, nz.seed);
      return d;
    };
  };
  const dist = vis ? build(vis) : () => 1e9;
  return { dist: (x, y, z) => dist(x, y, z), matAt: (x, y, z) => { dist(x, y, z); return ctx.m; }, both: (x, y, z) => { const d = dist(x, y, z); return [d, ctx.m]; }, recipe: rec };
}

/* eval(recipe, [x,y,z]) -> signed distance in metres (negative inside). Accepts a raw or a normalized recipe. */
export function evalAt(recipe, p) { return compile(recipe).dist(p[0], p[1], p[2]); }
/* the gradient (outward direction) by central differences, unit length */
export function gradient(dist, x, y, z, e = 1e-3) {
  const gx = dist(x + e, y, z) - dist(x - e, y, z), gy = dist(x, y + e, z) - dist(x, y - e, z), gz = dist(x, y, z + e) - dist(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1;
  return [gx / l, gy / l, gz / l];
}

/* conservative axis-aligned bounds of the shape, [minx,miny,minz,maxx,maxy,maxz] (null when empty) */
export function boundsOf(recipe) {
  const rec = normalize(recipe); if (rec.bounds) return rec.bounds.slice();
  const vis = stripHidden(rec.tree);
  return vis ? boundsNode(vis) : null;
}

/* bounds of one (already normalized, visible) node in its parent's space */
export function boundsNode(n0) {
  const prim = n => {
    switch (n.t) {
      case 'sphere': return [-n.r, -n.r, -n.r, n.r, n.r, n.r];
      case 'box': case 'roundbox': { const [a, b, c] = n.size.map(v => v / 2); return [-a, -b, -c, a, b, c]; }
      case 'capsule': return [-n.r, -n.h / 2 - n.r, -n.r, n.r, n.h / 2 + n.r, n.r];
      case 'cylinder': case 'cone': return [-n.r, -n.h / 2, -n.r, n.r, n.h / 2, n.r];
      case 'torus': { const e = n.R + n.r; return [-e, -n.r, -e, e, n.r, e]; }
      case 'plane': return [-10, -10, -10, 10, 10, 10]; // an infinite plane: a finite slab so it can be meshed
    }
  };
  const go = n => {
    let b;
    if (PRIMS.includes(n.t)) b = prim(n);
    else {
      const kb = n.children.map(go).filter(Boolean);
      if (n.t === 'union') { if (!kb.length) return null; b = kb.reduce((a, c) => [Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.min(a[2], c[2]), Math.max(a[3], c[3]), Math.max(a[4], c[4]), Math.max(a[5], c[5])]); const g = n.k * 0.25; b = [b[0] - g, b[1] - g, b[2] - g, b[3] + g, b[4] + g, b[5] + g]; }
      else if (n.t === 'subtract') { b = kb[0] || null; if (!b) return null; }
      else { if (kb.length < n.children.length) return null; b = kb.reduce((a, c) => [Math.max(a[0], c[0]), Math.max(a[1], c[1]), Math.max(a[2], c[2]), Math.min(a[3], c[3]), Math.min(a[4], c[4]), Math.min(a[5], c[5])]); if (b[0] >= b[3] || b[1] >= b[4] || b[2] >= b[5]) return null; }
    }
    if (n.mirror) { for (const [ax, ch] of [[0, 'x'], [1, 'y'], [2, 'z']]) if (n.mirror.includes(ch)) { const m = Math.max(Math.abs(b[ax]), Math.abs(b[ax + 3])); b[ax] = -m; b[ax + 3] = m; } }
    if (n.twist || n.bend) { const R = Math.hypot(Math.max(Math.abs(b[0]), Math.abs(b[3])), Math.max(Math.abs(b[1]), Math.abs(b[4])), Math.max(Math.abs(b[2]), Math.abs(b[5]))); b = [-R, -R, -R, R, R, R]; }
    if (n.shell) { const g = n.shell / 2; b = [b[0] - g, b[1] - g, b[2] - g, b[3] + g, b[4] + g, b[5] + g]; }
    if (n.pos || n.rot || n.scale) {
      const s = n.scale || [1, 1, 1], R = n.rot ? eulerMatrix(n.rot[0], n.rot[1], n.rot[2]) : [1, 0, 0, 0, 1, 0, 0, 0, 1], t = n.pos || [0, 0, 0];
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < 8; i++) { const x = (i & 1 ? b[3] : b[0]) * s[0], y = (i & 2 ? b[4] : b[1]) * s[1], z = (i & 4 ? b[5] : b[2]) * s[2];
        const w = [R[0] * x + R[1] * y + R[2] * z + t[0], R[3] * x + R[4] * y + R[5] * z + t[1], R[6] * x + R[7] * y + R[8] * z + t[2]];
        for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], w[a]); hi[a] = Math.max(hi[a], w[a]); } }
      b = [...lo, ...hi];
    }
    if (n.noise) { const g = n.noise.amp; b = [b[0] - g, b[1] - g, b[2] - g, b[3] + g, b[4] + g, b[5] + g]; }
    return b;
  };
  return go(n0);
}

/* how fast the distance can change per metre: 1 for an exact field; noise, twist and bend make it larger. The mesher uses this to skip empty space safely. */
export function lipschitz(recipe) {
  const rec = normalize(recipe), b = boundsOf(rec), R = b ? Math.hypot(Math.max(Math.abs(b[0]), Math.abs(b[3])), Math.max(Math.abs(b[1]), Math.abs(b[4])), Math.max(Math.abs(b[2]), Math.abs(b[5]))) : 1;
  let L = 1;
  const go = n => { if (n.noise) L += n.noise.amp * n.noise.freq * 2; if (n.twist) L += Math.abs(n.twist * D2R) * R; if (n.bend) L += Math.abs(n.bend * D2R) * R; if (n.children) n.children.forEach(go); };
  go(rec.tree); return L;
}

/* Cheap analytic colliders: one axis-aligned box {c:[x,y,z], h:[hx,hy,hz]} per solid primitive, in the recipe's own space (a compound shape).
   Primitives that are cut away (the second part of a subtract, hidden nodes, planes) add nothing. Mirrors add the reflected box. Rotated parts
   get the box around their rotated bounds, so this is a safe over-estimate, not an exact fit. More than `max` boxes collapse into one box around everything. */
export function colliderBoxes(recipe, max = 48) {
  const rec = normalize(recipe), out = [], XF = ['pos', 'rot', 'scale', 'twist', 'bend', 'shell', 'noise'];
  const walk = (n, chain, carved) => {
    if (n.hidden || carved) return;
    const wrap = { ...Object.fromEntries(XF.filter(k => n[k] != null).map(k => [k, n[k]])), mirror: n.mirror };
    if (n.children) n.children.forEach((c, i) => walk(c, chain.concat([wrap]), n.t === 'subtract' && i > 0));
    else if (n.t !== 'plane') {
      let node = { ...n, children: undefined }; delete node.children; delete node.mirror; for (const k of XF) delete node[k];
      node = { ...node, ...Object.fromEntries(XF.filter(k => n[k] != null).map(k => [k, n[k]])) };
      const mir = [n.mirror || '']; chain.slice().reverse().forEach(w => mir.push(w.mirror || ''));
      let cur = node; for (const w of chain.slice().reverse()) { const t = { t: 'union', k: 0, children: [cur] }; for (const k of XF) if (w[k] != null) t[k] = w[k]; cur = t; }
      let b = boundsOf({ sdf: 1, tree: cur }); if (!b) return;
      let boxes = [b];
      // mirrors: the node's own and each ancestor's, applied from the inside out
      for (const m of mir) for (const [ax, ch] of [[0, 'x'], [1, 'y'], [2, 'z']]) if (m.includes(ch)) boxes = boxes.concat(boxes.map(q => { const r = q.slice(); r[ax] = -q[ax + 3]; r[ax + 3] = -q[ax]; return r; }));
      out.push(...boxes);
    }
  };
  walk(rec.tree, [], false);
  const toBox = b => ({ c: [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], h: [(b[3] - b[0]) / 2, (b[4] - b[1]) / 2, (b[5] - b[2]) / 2] });
  if (out.length > max) { const all = out.reduce((a, c) => [Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.min(a[2], c[2]), Math.max(a[3], c[3]), Math.max(a[4], c[4]), Math.max(a[5], c[5])]); return [toBox(all)]; }
  return out.map(toBox);
}
