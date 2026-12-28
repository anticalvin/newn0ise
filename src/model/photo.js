// n0ise modeling kit, layer 10b: a lit camera for agents. Pure JS, no GPU: real perspective, studio reflections, soft shadows, contact shade,
// material patterns, glass, cutaways, one-part close-ups and part labels. Slower than renderSheet (about a second), far closer to the 3D page.
//   photo(result, {view, az, el, fov, zoom, focus, only, hide, target, span, orthographic, section, mode, labels, width, height, floor, aa})
//   span is the vertical field in scene units at target; orthographic makes it a constant scale.
//   photoSheet(result, [views], opts) -> {png, width, height, views}
import { cornerNormals, renderGeometry, UNIT_M } from './export.js';
import { makeSurfaceTangents, anisotropicGGX, rotatedFrame } from './anisotropy.js';
import { hasPattern, projectionPattern, sample, sampleWeathered, coatMicroNormal, faceAxis, longAxis, uvAt, projectedUV } from './surfaces.js';
import { encodePNG } from './png.js';
import { textStrokes } from './solids.js';
import { bbox, triNormal } from './geom.js';

export const VIEWS = { hero: [35, 22], front: [0, 4], back: [180, 4], right: [90, 4], left: [-90, 4], top: [0, 89.5], bottom: [0, -89.5], low: [30, -8], high: [40, 48], hero_left: [-35, 22], hero_back: [145, 22] };
export const PHOTO_MODES = ['lit', 'clay', 'parts', 'normal', 'wire', 'albedo', 'roughness', 'metallic', 'uv', 'depth'];
// Selected-part matte is distinct from ordinary material channels: it needs a selector.
export const PHOTO_VIEW_MODES = [...PHOTO_MODES, 'matte'];
const CHANNELS = new Set(['albedo', 'roughness', 'metallic', 'uv', 'depth']);
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
const LIN = Float32Array.from({ length: 1025 }, (_, i) => { const c = i / 1024; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }), lin = v => LIN[Math.round(cl(v) * 1024)];
const tone = x => { x = Math.max(0, x * 0.95); const t = x < 0.7 ? x : 0.7 + 0.3 * (1 - Math.exp(-(x - 0.7) / 0.42)); return Math.round(255 * cl(t <= 0.0031308 ? t * 12.92 : 1.055 * Math.pow(t, 1 / 2.4) - 0.055)); };
// the studio: a bright soft room with a big softbox above, two strips and a dark floor; `r` blurs it
function env(d, r) { const s = 0.05 + r * 0.55, soft = (c, w) => { const k = (dot3(d, c) - w) / s; return k <= -1 ? 0 : k >= 1 ? 1 : 0.5 + 0.5 * k * (1.5 - 0.5 * k * k); }; const up = 0.5 + 0.5 * d[1], horizon = 0.34 + 0.5 * Math.pow(up, 1.6); return horizon * (0.72 + 0.28 * r) + 2.3 * soft([-0.30, 0.90, 0.32], 0.86) / (1 + 2.4 * r) + 1.5 * soft([0.93, 0.25, 0.27], 0.93) / (1 + 3 * r) + 0.8 * soft([-0.88, 0.2, -0.43], 0.92) / (1 + 3 * r); }
const irradiance = n => 0.34 + 0.30 * (0.5 + 0.5 * n[1]) + 0.05 * n[0];
const KEY = unit([-0.45, 0.86, 0.5]);

export function photo(result, o = {}) { return renderPhoto(result, o, null, null); }

// Shared full-frame camera/shadow/normal context for rectangular output regions.
// Region coordinates are *output* pixels, before AA, with origin at frame top-left.
// Pixel neighbourhood effects (AO) require a 72-pixel halo around the requested
// core rectangle, cropped by the frame; the headless tiled writer manages this.
// A renderer is valid for one immutable evaluated scene and one set of options.
export const PHOTO_TILE_HALO = 72;
export function createPhotoRegionRenderer(result, o = {}) {
  const mode = o.mode || 'lit', width = o.width, height = o.height;
  if (![width, height].every(v => Number.isInteger(v) && v >= 96 && v <= 8192)) throw new Error('Regional photo frame axes need integer sizes from 96 to 8192.');
  if (['depth', 'wire'].includes(mode) || o.labels || o.caption) throw new Error('Regional photo supports surface modes, not global depth ranges, wire overlays, labels or captions.');
  const options = { ...o, aa: o.aa ?? (width * height > 1.2e6 ? 1 : 2) }, cache = {};
  for (const k of ['target', 'focus', 'only', 'hide', 'section', 'matte']) if (Array.isArray(options[k])) options[k] = options[k].slice();
  return region => { if (!region || typeof region !== 'object') throw new Error('A photo region rectangle is required.'); return renderPhoto(result, options, region, cache); };
}

function renderPhoto(result, o, region, cache) {
  for (const [name, v] of [['width', o.width], ['height', o.height]]) if (v != null && (!Number.isInteger(v) || v < 1)) throw new Error('Photo ' + name + ' needs a positive integer.');
  const FW = region ? o.width : Math.max(96, Math.min(2400, o.width || 900)), FH = region ? o.height : Math.max(96, Math.min(2400, o.height || Math.round(FW * 0.75)));
  if (region && (!['x', 'y', 'width', 'height'].every(k => Number.isInteger(region[k])) || region.x < 0 || region.y < 0 || region.width < 1 || region.height < 1 || region.x + region.width > FW || region.y + region.height > FH)) throw new Error('Photo region must be a positive integer rectangle inside the full frame.');
  const W = region ? region.width : FW, H = region ? region.height : FH, AA = o.aa ?? (FW * FH > 1.2e6 ? 1 : 2), w = W * AA, h = H * AA, fw = FW * AA, fh = FH * AA, ox = (region?.x || 0) * AA, oy = (region?.y || 0) * AA, mode = o.mode || 'lit', scaleM = UNIT_M[result.unit] || 1;
  // Keep memory predictable even for large, user-selected AA. Existing defaults use at most 4.8M samples.
  if (!Number.isInteger(AA) || AA < 1 || AA > 3 || w * h > 6e6) throw new Error('Photo antialiasing needs 1, 2, or 3 samples per side, at most 6 million samples total. Lower size or AA.');
  if (!PHOTO_VIEW_MODES.includes(mode)) throw new Error('Unknown photo mode: ' + mode);
  for (const [name, v] of [['span', o.span], ['zoom', o.zoom], ['fov', o.fov]]) if (v != null && (!Number.isFinite(v) || v <= 0 || (name === 'fov' && v >= 180))) throw new Error(name + ' needs a positive finite value' + (name === 'fov' ? ' below 180 degrees' : '') + '.');
  if (o.target != null && (!Array.isArray(o.target) || o.target.length !== 3 || o.target.some(v => !Number.isFinite(v)))) throw new Error('target needs three finite scene coordinates.');
  const has = (list, n) => list && list.some(x => n === x || n.startsWith(x + '.')), all = result.parts.filter(p => !(o.only && o.only.length && !has(o.only, p.name)) && !has(o.hide, p.name)); if (!all.length) throw new Error('No part matches. Parts: ' + result.parts.map(p => p.name).join(', '));
  const matte = mode === 'matte';
  if (matte && (!Array.isArray(o.matte) || !o.matte.length || o.matte.some(n => typeof n !== 'string' || !n.trim()))) throw new Error('Matte needs one or more part or branch names.');
  if (!matte && o.matte != null) throw new Error('Matte selectors require mode matte.');
  if (matte && (o.transparent || o.labels || o.caption)) throw new Error('Matte is a data plate: no transparent, labels or caption options.');
  if (matte) for (const n of o.matte) if (!all.some(p => has([n], p.name))) throw new Error('No rendered part matches matte selector: ' + n);
  const matteParts = matte ? all.filter(p => has(o.matte, p.name)).map(p => p.name) : null;
  const box = list => { const mn = [1e18, 1e18, 1e18], mx = [-1e18, -1e18, -1e18]; for (const p of list) { const b = bbox(p.mesh); for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], b.min[k]); mx[k] = Math.max(mx[k], b.max[k]); } } return { mn, mx, c: mn.map((v, k) => (v + mx[k]) / 2), r: Math.max(1e-9, Math.hypot(...mx.map((v, k) => v - mn[k])) / 2) }; };
  const F = o.focus && o.focus.length ? all.filter(p => has(o.focus, p.name)) : all; if (!F.length) throw new Error('No part matches the focus. Parts: ' + result.parts.map(p => p.name).join(', ')); const B = box(F), S = box(all);
  const [paz, pel] = VIEWS[o.view] || VIEWS.hero, az = (o.az == null ? paz : o.az) * Math.PI / 180, el = Math.max(-89.9, Math.min(89.9, o.el == null ? pel : o.el)) * Math.PI / 180, fov = (o.fov || 28) * Math.PI / 180, dir = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], fz = dir.map(v => -v), rx = unit(cr(fz, [0, 1, 0])), uy = cr(rx, fz);
  // Fit the complete focused box by default. A scene coordinate target and a vertical span allow
  // inspecting a region of one big object without first splitting or changing its geometry.
  const ortho = !!o.orthographic, centre = o.target || B.c, tY = Math.tan(fov / 2), tX = tY * fw / fh, zoom = o.zoom || 1;
  let D = 0, orthoHalf = 0;
  for (let i = 0; i < 8; i++) {
    const q = [0, 1, 2].map(k => (i >> k & 1 ? B.mx[k] : B.mn[k]) - centre[k]), z = dot3(q, fz);
    D = Math.max(D, Math.abs(dot3(q, rx)) / tX - z, Math.abs(dot3(q, uy)) / tY - z);
    orthoHalf = Math.max(orthoHalf, Math.abs(dot3(q, rx)) * fh / fw, Math.abs(dot3(q, uy)));
  }
  let span = o.span ?? (ortho ? Math.max(1e-9, orthoHalf * 2.24) : D * 2.24 * tY);
  span /= zoom;
  if (ortho) {
    // In orthographic view move behind the nearest visible bounds, then zoom by scale
    // rather than moving into the object (which would clip a technical view).
    D = dot3(S.c.map((v, k) => v - centre[k]), dir) + S.r * 1.1 + Math.max(S.r * 0.01, 1e-8);
    D = Math.max(D, S.r * 0.01);
  } else D = o.span == null ? D * 1.12 / zoom : span / (2 * tY);
  D = Math.max(1e-12, D);
  const eye = centre.map((v, k) => v + dir[k] * D), f = fh / 2 / tY, os = fh / span, near = ortho ? Math.max(1e-12, S.r * 1e-6) : D * 0.01;
  const camera = { projection: ortho ? 'orthographic' : 'perspective', target: [...centre], verticalSpan: span, horizontalSpan: span * FW / FH, unit: result.unit || 'm', eye };
  const cam = p => { const d = [p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]]; return [dot3(d, rx), dot3(d, uy), dot3(d, fz)]; };
  // Project screen coordinates and depth; the third term is a perspective reciprocal
  // (ortho interpolates linearly). Near clipping preserves original triangle barycentrics.
  const screen = c => [fw / 2 + (ortho ? c[0] * os : c[0] / c[2] * f), fh / 2 - (ortho ? c[1] * os : c[1] / c[2] * f), ortho ? c[2] : 1 / c[2]];
  const lerp3 = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
  const clipNear = tri => {
    if (tri.every(v => v.c[2] >= near)) return tri;
    const poly = [];
    for (let k = 0; k < tri.length; k++) {
      const a = tri[k], b = tri[(k + 1) % tri.length], ia = a.c[2] >= near, ib = b.c[2] >= near;
      if (ia) poly.push(a);
      if (ia !== ib) { const t = (near - a.c[2]) / (b.c[2] - a.c[2]), c = lerp3(a.c, b.c, t); c[2] = near; poly.push({ c, b: lerp3(a.b, b.b, t) }); }
    }
    return poly;
  };
  const depth = new Float32Array(w * h).fill(Infinity), hit = new Int32Array(w * h).fill(-1), b1 = new Float32Array(w * h), b2 = new Float32Array(w * h), withGlass = !matte && (!region || mode === 'lit'), gd = withGlass ? new Float32Array(w * h).fill(Infinity) : null, gh = withGlass ? new Int32Array(w * h).fill(-1) : null, g1 = withGlass ? new Float32Array(w * h) : null, g2 = withGlass ? new Float32Array(w * h) : null;
  const T = cache?.T || [];
  if (!cache?.T) {
    const projected = p => {
      const B = bbox(p.mesh), C = Array.from({ length: 8 }, (_, i) => cam(B.min.map((v, k) => (i >> k & 1) ? B.max[k] : v)));
      if (C.every(c => c[2] < near)) return { empty: true };
      if (C.some(c => c[2] < near)) return null; // crosses near plane; cannot bound from only original corners
      const P = C.map(screen); return { minX: Math.min(...P.map(c => c[0])), maxX: Math.max(...P.map(c => c[0])), minY: Math.min(...P.map(c => c[1])), maxY: Math.max(...P.map(c => c[1])) };
    };
    all.forEach((p, pi) => {
      const CN = cornerNormals(p.mesh, 38), nt = p.mesh.idx.length / 3, local = p.local || p.mesh;
      let atlas = null;
      if (!matte && local.mat.some(i => result.materials[i]?.pattern?.weather?.atlas)) {
        const b = bbox(local), axes = new Uint8Array(nt);
        for (let t = 0; t < nt; t++) if (result.materials[local.mat[t]]?.pattern?.weather?.atlas) axes[t] = faceAxis(triNormal(local,t));
        atlas = { mesh: local, axes, long: longAxis(b.size), center: b.center.map(v => v * scaleM), frames: new Map() };
      }
      // Directional finish uses the exact local render-geometry tangent seam
      // split as the browser and GLB. Preserve raster corner order on mirrors.
      let directional=null;
      if (local.mat.some(i=>result.materials[i]?.anisotropy>0||result.materials[i]?.pattern?.coatMicro) && !['clay','parts','depth','wire','matte'].includes(mode)) {
        const g=renderGeometry(local,38,{materials:result.materials,unit:result.unit}), tangent=makeSurfaceTangents(g,result.materials,true),
          groups=new Map(g.groups.map(gr=>[gr.material,{ix:gr.indices,at:0}]));
        directional={frames:new Float32Array(nt*12),uvs:new Float32Array(nt*6)};
        const M=p.matrix;
        for(let t=0;t<nt;t++) {
          const mid=local.mat[t],gr=groups.get(mid),at=gr.at;gr.at+=3;
          if(!result.materials[mid]?.anisotropy&&!result.materials[mid]?.pattern?.coatMicro)continue;
          for(let k=0;k<3;k++) {
            const worldVertex=p.mesh.idx[t*3+k];
            let localCorner=0;while(localCorner<2 && local.idx[t*3+localCorner]!==worldVertex)localCorner++;
            const vi=gr.ix[at+localCorner]*4, v=Array.from(tangent.subarray(vi,vi+3));
            const world=M?[M[0]*v[0]+M[4]*v[1]+M[8]*v[2],M[1]*v[0]+M[5]*v[1]+M[9]*v[2],M[2]*v[0]+M[6]*v[1]+M[10]*v[2]]:v;
            directional.frames.set([...unit(world),tangent[vi+3]], t*12+k*4);
            directional.uvs.set(g.uvs.subarray(vi/2,vi/2+2),t*6+k*2);
          }
        }
      }
      T.push({ p, pi, CN, off: T.length ? T.at(-1).off + T.at(-1).nt : 0, nt, long: longAxis(bbox(p.mesh).size), inst: 0, screenBounds: region ? projected(p) : null, ...(atlas ? { atlas } : {}), ...(directional ? { directional } : {}) });
    });
    if (cache) cache.T = T;
  }
  const cut = o.section ? { k: 'xyz'.indexOf(o.section[0]), v: +o.section[1], s: o.section[2] === '-' ? -1 : 1 } : null, gone = P => cut && (P[cut.k] - cut.v) * cut.s > 0;
  const owner = g => { let a = 0, b = T.length - 1; while (a < b) { const c = (a + b + 1) >> 1; if (T[c].off <= g) a = c; else b = c - 1; } return T[a]; }, V = (m, t, k) => { const i = m.idx[t * 3 + k] * 3; return [m.pos[i], m.pos[i + 1], m.pos[i + 2]]; };
  for (const q of T) {
    const b = q.screenBounds;
    if (b && (b.empty || b.maxX < ox - 1 || b.minX > ox + w + 1 || b.maxY < oy - 1 || b.minY > oy + h + 1)) continue;
    const m = q.p.mesh; for (let t = 0; t < q.nt; t++) {
    const P = [0, 1, 2].map(k => V(m, t, k)), Cc = P.map(cam);
    const poly = clipNear(Cc.map((c, j) => ({ c, b: [j === 0 ? 1 : 0, j === 1 ? 1 : 0, j === 2 ? 1 : 0] })));
    if (poly.length < 3) continue;
    const mt = result.materials[m.mat[t]] || result.materials[0], clear = mode === 'lit' && (mt.glass > 0 || mt.opacity < 0.98), dd = clear ? gd : depth, hh = clear ? gh : hit, u1 = clear ? g1 : b1, u2 = clear ? g2 : b2;
    for (let fan = 1; fan + 1 < poly.length; fan++) {
      const tri = [poly[0], poly[fan], poly[fan + 1]], s = tri.map(v => screen(v.c));
      const ax = s[1][0] - s[0][0], ay = s[1][1] - s[0][1], bx = s[2][0] - s[0][0], by = s[2][1] - s[0][1], area = ax * by - ay * bx;
      if (Math.abs(area) < 1e-9) continue;
      const x0 = Math.max(0, Math.floor(Math.min(s[0][0], s[1][0], s[2][0])) - ox), x1 = Math.min(w - 1, Math.ceil(Math.max(s[0][0], s[1][0], s[2][0])) - ox), y0 = Math.max(0, Math.floor(Math.min(s[0][1], s[1][1], s[2][1])) - oy), y1 = Math.min(h - 1, Math.ceil(Math.max(s[0][1], s[1][1], s[2][1])) - oy);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + ox + 0.5 - s[0][0], py = y + oy + 0.5 - s[0][1], w1 = (px * by - py * bx) / area, w2 = (ax * py - ay * px) / area, w0 = 1 - w1 - w2;
        if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
        const iz = w0 * s[0][2] + w1 * s[1][2] + w2 * s[2][2], z = ortho ? iz : 1 / iz, i = y * w + x;
        if (z >= dd[i]) continue;
        const a = ortho ? w0 : w0 * s[0][2] * z, b = ortho ? w1 : w1 * s[1][2] * z, c = ortho ? w2 : w2 * s[2][2] * z;
        const c1 = a * tri[0].b[1] + b * tri[1].b[1] + c * tri[2].b[1], c2 = a * tri[0].b[2] + b * tri[1].b[2] + c * tri[2].b[2];
        if (cut) { const c0 = 1 - c1 - c2; if ((c0 * P[0][cut.k] + c1 * P[1][cut.k] + c2 * P[2][cut.k] - cut.v) * cut.s > 0) continue; }
        dd[i] = z; hh[i] = q.off + t; u1[i] = c1; u2[i] = c2;
      }
    }
  } }
  // Coverage follows the actual z-buffer, not shaded colours or an isolated render.
  // The matte is geometric: nearest glass/transparent geometry owns the sample too.
  // Do not gamma-encode, tone-map or label data values.
  if (matte) {
    const chosen = new Set(matteParts), selected = T.map(q => chosen.has(q.p.name)), rgb = new Uint8Array(W * H * 3);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let count = 0;
      for (let j = 0; j < AA; j++) for (let i = 0; i < AA; i++) {
        const g = hit[(y * AA + j) * w + x * AA + i];
        if (g >= 0 && selected[owner(g).pi]) count++;
      }
      const value = Math.round(255 * count / (AA * AA)), d = (y * W + x) * 3;
      rgb[d] = rgb[d + 1] = rgb[d + 2] = value;
    }
    return { rgb, width: W, height: H, camera, renderedParts: all.map(p => p.name), matteParts, mattePolicy: 'nearest-geometric-surface' };
  }
  // shadow map from the key light
  const SM = 900, lx = unit(cr([0, 0, 1], KEY)), ly = cr(KEY, lx), sm = cache?.sm || new Float32Array(SM * SM).fill(-Infinity), sk = SM / 2 / (S.r * 1.05), toL = p => { const d = [p[0] - S.c[0], p[1] - S.c[1], p[2] - S.c[2]]; return [SM / 2 + dot3(d, lx) * sk, SM / 2 + dot3(d, ly) * sk, dot3(d, KEY)]; };
  if (!cache?.sm && (mode === 'lit' || mode === 'clay')) for (const q of T) for (let t = 0; t < q.nt; t++) { const mt = result.materials[q.p.mesh.mat[t]]; if (mode === 'lit' && mt && mt.glass) continue; const P = [0, 1, 2].map(k => V(q.p.mesh, t, k)); if (P.every(gone)) continue; const s = P.map(toL), ax = s[1][0] - s[0][0], ay = s[1][1] - s[0][1], bx = s[2][0] - s[0][0], by = s[2][1] - s[0][1], a = ax * by - ay * bx; if (Math.abs(a) < 1e-12) continue; const x0 = Math.max(0, Math.floor(Math.min(s[0][0], s[1][0], s[2][0]))), x1 = Math.min(SM - 1, Math.ceil(Math.max(s[0][0], s[1][0], s[2][0]))), y0 = Math.max(0, Math.floor(Math.min(s[0][1], s[1][1], s[2][1]))), y1 = Math.min(SM - 1, Math.ceil(Math.max(s[0][1], s[1][1], s[2][1]))); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + 0.5 - s[0][0], py = y + 0.5 - s[0][1], w1 = (px * by - py * bx) / a, w2 = (ax * py - ay * px) / a; if (w1 < 0 || w2 < 0 || w1 + w2 > 1) continue; if (cut && ((1 - w1 - w2) * P[0][cut.k] + w1 * P[1][cut.k] + w2 * P[2][cut.k] - cut.v) * cut.s > 0) continue; const z = s[0][2] + w1 * (s[1][2] - s[0][2]) + w2 * (s[2][2] - s[0][2]), i = y * SM + x; if (z > sm[i]) sm[i] = z; } }
  if (cache) cache.sm = sm;
  const TAPS = Array.from({ length: 12 }, (_, i) => { const r = Math.sqrt((i + 0.5) / 12), a = i * 2.39996; return [Math.cos(a) * r, Math.sin(a) * r]; }), lit = (P, n, spread, j) => { const off = S.r * 0.006, [x, y, z] = toL([P[0] + n[0] * off, P[1] + n[1] * off, P[2] + n[2] * off]), c = Math.cos(j * 6.283), s = Math.sin(j * 6.283); let l = 0; for (const [a, b] of TAPS) { const i = Math.round(x + (a * c - b * s) * spread), k = Math.round(y + (a * s + b * c) * spread); if (i < 0 || k < 0 || i >= SM || k >= SM || sm[k * SM + i] <= z + S.r * 0.004) l++; } return l / 12; };
  const floorY = S.mn[1], floor = !CHANNELS.has(mode) && o.floor !== false && el > 0.02 && !o.only, pxW = z => ortho ? 1 / os : z / f;
  // contact shade: how much of the neighbourhood sits in front of this pixel
  const ao = (x, y, z, P, n) => { const R = S.r * 0.09, pr = Math.min(70 * AA, Math.max(3, R / pxW(z))), j = fract(Math.sin((x + ox) * 12.9898 + (y + oy) * 78.233) * 43758.5453); let k = 0; for (let i = 0; i < 10; i++) { const a = (i + j) * 2.39996, r = pr * Math.sqrt((i + 0.6) / 10), xx = Math.round(x + ox + Math.cos(a) * r) - ox, yy = Math.round(y + oy + Math.sin(a) * r) - oy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const zz = depth[yy * w + xx]; if (zz === Infinity) continue; const cx = ortho ? (xx + ox + 0.5 - fw / 2) / os : (xx + ox + 0.5 - fw / 2) / f * zz, cy = ortho ? -(yy + oy + 0.5 - fh / 2) / os : -(yy + oy + 0.5 - fh / 2) / f * zz, q = [eye[0] + rx[0] * cx + uy[0] * cy + fz[0] * zz - P[0], eye[1] + rx[1] * cx + uy[1] * cy + fz[1] * zz - P[1], eye[2] + rx[2] * cx + uy[2] * cy + fz[2] * zz - P[2]], l = Math.hypot(...q); if (l < R * 0.02 || l > R * 1.6) continue; k += Math.max(0, dot3(q, n) / l - 0.12) * (1 - l / (R * 1.6)); } return 1 - Math.min(0.85, k * 0.34); };
  const fract = v => v - Math.floor(v), pal = i => { const a = fract(i * 0.61803) * 6.283; return [0.55 + 0.35 * Math.cos(a), 0.55 + 0.35 * Math.cos(a + 2.1), 0.55 + 0.35 * Math.cos(a + 4.2)]; }, out = new Float32Array(w * h * 3), ids = !region || o.labels ? new Int16Array(w * h).fill(-1) : null, cover = o.transparent ? new Uint8Array(w * h) : null;
  const ray = (x, y) => ortho ? fz : unit([rx[0] * (x + ox + 0.5 - fw / 2) / f - uy[0] * (y + oy + 0.5 - fh / 2) / f + fz[0], rx[1] * (x + ox + 0.5 - fw / 2) / f - uy[1] * (y + oy + 0.5 - fh / 2) / f + fz[1], rx[2] * (x + ox + 0.5 - fw / 2) / f - uy[2] * (y + oy + 0.5 - fh / 2) / f + fz[2]]);
  // Near = white; far = black, using actual visible surfaces, not floor/background.
  let depthMin = Infinity, depthMax = -Infinity;
  if (mode === 'depth') for (const z of depth) if (Number.isFinite(z)) { depthMin = Math.min(depthMin, z); depthMax = Math.max(depthMax, z); }
  const encode = CHANNELS.has(mode) ? x => Math.round(255 * cl(x)) : tone;
  // A localized atlas follows the part's local mesh, even for rotated/mirrored
  // assembly instances. The flattened mesh preserves vertex IDs (its indices
  // can be reversed by a mirror), so use the actual rasterized corner indices.
  const atlasAt = (q,t,c0,c1,c2,p,z) => {
    const a = q.atlas, ax = a.axes[t], lg = ['x','y','z'].includes(p.grain) ? 'xyz'.indexOf(p.grain) : a.long, ix = q.p.mesh.idx, pos = a.mesh.pos;
    const i0 = ix[t*3]*3, i1 = ix[t*3+1]*3, i2 = ix[t*3+2]*3;
    const P = [0,1,2].map(k => (c0*pos[i0+k]+c1*pos[i1+k]+c2*pos[i2+k])*scaleM), dims = p.weather.atlas,
      uv = projectedUV(p,P,ax,lg,a.center), key = ax*3+lg;
    let frame = a.frames.get(key);
    if (!frame) {
      const local = [0,1,2].map(k => { const e = [0,0,0]; e[k]=1; return uvAt(e,ax,lg); });
      const M = q.p.matrix, dirs = [0,1].map(i => {
        const v=local.map(e=>e[i]);
        return M ? [M[0]*v[0]+M[4]*v[1]+M[8]*v[2], M[1]*v[0]+M[5]*v[1]+M[9]*v[2], M[2]*v[0]+M[6]*v[1]+M[10]*v[2]] : v;
      });
      frame={dirs:dirs.map(unit), scales:dirs.map(v=>Math.max(1e-10,Math.hypot(...v)))}; a.frames.set(key,frame);
    }
    const f=pxW(z)*scaleM;
    const feet=[f/(dims[0]*frame.scales[0]),f/(dims[1]*frame.scales[1])];
    return {uv,feet,dirs:frame.dirs,baseFoot:Math.max(feet[0]*dims[0],feet[1]*dims[1])/p.scale};
  };
  function shade(g, c1, c2, x, y, z, vd) {
    const q = owner(g), t = g - q.off, m = q.p.mesh, c0 = 1 - c1 - c2, A = V(m, t, 0), Bq = V(m, t, 1), C = V(m, t, 2), P = [0, 1, 2].map(k => c0 * A[k] + c1 * Bq[k] + c2 * C[k]), fn = [q.CN.face[t * 3], q.CN.face[t * 3 + 1], q.CN.face[t * 3 + 2]], cn = q.CN.corner; let n = unit([0, 1, 2].map(k => c0 * cn[t * 9 + k] + c1 * cn[t * 9 + 3 + k] + c2 * cn[t * 9 + 6 + k]));
    const back = dot3(fn, vd) > 0; if (back && cut && !CHANNELS.has(mode)) return { cap: true, P, q }; if (back) n = n.map(v => -v); let mt = result.materials[m.mat[t]] || result.materials[0]; if (mode === 'clay') mt = { color: [0.74, 0.72, 0.69], metallic: 0, roughness: 0.75, emissive: [0, 0, 0], opacity: 1 }; if (mode === 'parts') mt = { color: pal(q.pi + 1), metallic: 0, roughness: 0.8, emissive: [0, 0, 0], opacity: 1 };
    if (mode === 'depth') { const d = depthMax > depthMin + 1e-12 ? 1 - (z - depthMin) / (depthMax - depthMin) : 1; return { rgb: [d, d, d], q, P, n }; }
    let col = mt.color, rough = mt.roughness, metal = mt.metallic, coat = mt.coat || 0, coatRoughness = mt.coatRoughness || 0.03;
    // Opt-in directional materials use actual local corner UVs, including
    // translated/rotated assemblies and even a textureless tangent projection.
    let directedUV=null, directedT=null, directedHand=1, directedFrame=null, clearN=null;
    if ((mt.anisotropy>0||mt.pattern?.coatMicro) && q.directional) {
      const uv=q.directional.uvs,o=t*6, d=q.directional.frames,j=t*12;
      const surfaceUV=[0,1].map(k=>c0*uv[o+k]+c1*uv[o+2+k]+c2*uv[o+4+k]),
        surfaceT=[0,1,2].map(k=>c0*d[j+k]+c1*d[j+4+k]+c2*d[j+8+k]), surfaceHand=d[j+3];
      if (mt.anisotropy>0) {directedUV=surfaceUV;directedT=surfaceT;directedHand=surfaceHand;directedFrame=rotatedFrame(n,directedT,directedHand,0);}
      if (mode==='lit' && mt.pattern?.coatMicro) {
        // Independent coat follows the actual local UV frame, even when the
        // base normal is subsequently perturbed. Mirror handedness follows
        // the instance transform, without changing legacy directional paths.
        const M=q.p.matrix,det=M?M[0]*(M[5]*M[10]-M[9]*M[6])-M[4]*(M[1]*M[10]-M[9]*M[2])+M[8]*(M[1]*M[6]-M[5]*M[2]):1,
          frame=rotatedFrame(n,surfaceT,surfaceHand*(det<0?-1:1),0);
        if(frame) {
          const p=mt.pattern, dims=p.weather?.atlas||[p.scale,p.scale], f=pxW(z)*scaleM,
            uvFeet=p.weather?.atlas?atlasAt(q,t,c0,c1,c2,p,z).feet:dims.map(v=>f/v),
            cn=coatMicroNormal(p,surfaceUV[0],surfaceUV[1],uvFeet);
          clearN=unit(n.map((v,k)=>v*cn[2]+frame.t[k]*cn[0]+frame.b[k]*cn[1]));
        }
      }
    }
    if (mode === 'uv') {
      // Purple = no pattern/export UV on this surface. Otherwise alternate blue/gold
      // checker regions and use scene-projected UV scale, exactly as GLB does.
      if (!projectionPattern(mt)) return { rgb: [0.53, 0.32, 0.62], q, P, n };
      const p = projectionPattern(mt), ax = faceAxis(fn), lg = ['x', 'y', 'z'].includes(p.grain) ? 'xyz'.indexOf(p.grain) : q.long;
      const localized = p.weather?.atlas ? atlasAt(q,t,c0,c1,c2,p,z) : null;
      const [u, v] = directedUV || (localized ? localized.uv : uvAt(P.map(c => c * scaleM), ax, lg).map(c => c / p.scale));
      const foot = localized ? Math.max(...localized.feet) : pxW(z) * scaleM / p.scale, line = Math.min(fract(u), 1 - fract(u), fract(v), 1 - fract(v)) < Math.max(0.018, foot * 0.75);
      const checker = (Math.floor(u * 2) + Math.floor(v * 2)) & 1;
      const rgb = foot > 0.2 ? [0.63, 0.65, 0.64] : line ? [0.12, 0.16, 0.18] : checker ? [0.92, 0.75, 0.36] : [0.27, 0.65, 0.81];
      return { rgb, q, P, n };
    }
    if (hasPattern(mt) && mt.pattern.weather?.atlas) {
      const p=mt.pattern, a=atlasAt(q,t,c0,c1,c2,p,z), [u,v]=a.uv, [fu,fv]=a.feet, dims=p.weather.atlas,
        fade=Math.max(0,1-a.baseFoot*9), read=(u,v)=>sampleWeathered(mt,u,v),
        taps=Math.max(a.baseFoot,fu,fv)<0.006 ? [[0,0]] : [[-0.36,-0.12],[0.12,-0.36],[0.36,0.12],[-0.12,0.36],[0,0],[-0.30,0.30],[0.30,-0.30]],
        values=taps.map(d=>read(u+d[0]*fu*1.6,v+d[1]*fv*1.6)), avg=f=>values.reduce((s,x)=>s+f(x),0)/values.length;
      col=[0,1,2].map(k=>avg(s=>s.color[k])); rough=avg(s=>s.roughness); metal=avg(s=>s.metallic); coat*=avg(s=>s.coatMask); coatRoughness=avg(s=>s.coatRoughness);
      if (!CHANNELS.has(mode) && (p.bump>0 || p.weather.depth>0) && fade>0) {
        const eu=Math.max(fu,1/512),ev=Math.max(fv,1/512), u0=cl(u-eu),u1=cl(u+eu),v0=cl(v-ev),v1=cl(v+ev),
          hu=(read(u1,v).height-read(u0,v).height)/Math.max(1e-12,(u1-u0)*dims[0])*fade,
          hv=(read(u,v1).height-read(u,v0).height)/Math.max(1e-12,(v1-v0)*dims[1])*fade;
        n=unit(n.map((v,k)=>v-a.dirs[0][k]*hu-a.dirs[1][k]*hv));
      }
    } else if (hasPattern(mt) && mt.pattern.weather) {
      const p = mt.pattern, ax = faceAxis(fn), lg = ['x', 'y', 'z'].includes(p.grain) ? 'xyz'.indexOf(p.grain) : q.long, at = directedUV || uvAt(P.map(v => v * scaleM), ax, lg).map(v => v / p.scale), u = at[0], v = at[1], foot = pxW(z) * scaleM / p.scale, fade = Math.max(0, 1 - foot * 9);
      const read = (u, v) => sampleWeathered(mt, u, v), taps = foot < 0.006 ? [[0,0]] : [[-0.36, -0.12], [0.12, -0.36], [0.36, 0.12], [-0.12, 0.36], [0, 0], [-0.3, 0.3], [0.3, -0.3]], values = taps.map(d => read(u + d[0] * foot * 1.6, v + d[1] * foot * 1.6)), avg = f => values.reduce((s, a) => s + f(a), 0) / values.length;
      col = [0, 1, 2].map(k => avg(s => s.color[k])); rough = avg(s => s.roughness); metal = avg(s => s.metallic); coat *= avg(s => s.coatMask); coatRoughness = avg(s => s.coatRoughness);
      if (!CHANNELS.has(mode) && (p.bump > 0 || p.weather.depth > 0) && fade > 0) { const e = Math.max(foot, 1 / 512), hu = (read(u + e, v).height - read(u - e, v).height) / (2 * e * p.scale) * fade, hv = (read(u, v + e).height - read(u, v - e).height) / (2 * e * p.scale) * fade, dU = [0, 1, 2].map(k => { const d = [0, 0, 0]; d[k] = 1; return uvAt(d, ax, lg); }); n = unit([0, 1, 2].map(k => n[k] - (directedFrame ? directedFrame.t[k] : dU[k][0]) * hu - (directedFrame ? directedFrame.b[k] : dU[k][1]) * hv)); }
    } else if (hasPattern(mt)) {
      const p = mt.pattern, ax = faceAxis(fn), lg = ['x', 'y', 'z'].includes(p.grain) ? 'xyz'.indexOf(p.grain) : q.long, at = R => { const a = uvAt([R[0] * scaleM, R[1] * scaleM, R[2] * scaleM], ax, lg); return [a[0] / p.scale, a[1] / p.scale]; }, [u, v] = directedUV || at(P), foot = pxW(z) * scaleM / p.scale, s = foot < 0.006 ? sample(p.kind, u, v) : [[-0.36, -0.12], [0.12, -0.36], [0.36, 0.12], [-0.12, 0.36], [0, 0], [-0.3, 0.3], [0.3, -0.3]].map(d => sample(p.kind, u + d[0] * foot * 1.6, v + d[1] * foot * 1.6)).reduce((a, b, i) => { for (const k in b) a[k] = (a[k] || 0) + b[k] / 7; return a; }, {}), fade = Math.max(0, 1 - foot * 9), c = p.color2 || mt.color;
      col = [0, 1, 2].map(k => (mt.color[k] + (c[k] - mt.color[k]) * cl(s.k)) * s.s); rough = Math.max(0.04, Math.min(1, rough + s.r)); if (s.m != null) metal *= s.m;
      if (!CHANNELS.has(mode) && p.bump > 0 && fade > 0) { const e = Math.max(foot, 1 / 512), hu = (sample(p.kind, u + e, v).h - sample(p.kind, u - e, v).h) / (2 * e) * p.bump / p.scale * fade, hv = (sample(p.kind, u, v + e).h - sample(p.kind, u, v - e).h) / (2 * e) * p.bump / p.scale * fade, dU = [0, 1, 2].map(k => { const d = [0, 0, 0]; d[k] = 1; return uvAt(d, ax, lg); }); n = unit([0, 1, 2].map(k => n[k] - (directedFrame ? directedFrame.t[k] : dU[k][0]) * hu - (directedFrame ? directedFrame.b[k] : dU[k][1]) * hv)); }
    }
    if (mode === 'albedo') return { rgb: col, q, P, n };
    if (mode === 'roughness' || mode === 'metallic') { const v = mode === 'roughness' ? rough : metal; return { rgb: [v, v, v], q, P, n }; }
    if (mode === 'normal') return { rgb: n.map(v => Math.pow(v * 0.5 + 0.5, 2.2)), q, P, n }; col = col.map(lin); const nv = Math.max(0.02, -dot3(n, vd)), R = [0, 1, 2].map(k => vd[k] + 2 * nv * n[k]), j = fract(Math.sin((x + ox) * 91.7 + (y + oy) * 37.3) * 9301.1), nl = Math.max(0, dot3(n, KEY)), sh = nl > 0 ? lit(P, n, 5, j) : 0, a = ao(x, y, z, P, n), F0 = [0, 1, 2].map(k => 0.04 + (col[k] - 0.04) * metal), fr5 = Math.pow(1 - nv, 5), Hh = unit([0, 1, 2].map(k => KEY[k] - vd[k])), nh = Math.max(0, dot3(n, Hh)), a2 = Math.max(0.0025, rough ** 4), Dg = a2 / (Math.PI * (nh * nh * (a2 - 1) + 1) ** 2), spec = Math.min(6, Dg / (4 * Math.max(0.15, nv * 0.5 + nl * 0.5)) * nl * sh), e = env(R, rough), ir = irradiance(n) * a, Fc = coat * (0.04 + 0.96 * (clearN ? Math.pow(1-Math.max(.02,-dot3(clearN,vd)),5) : fr5)), ec = coat ? env(clearN ? vd.map((v,k)=>v+2*Math.max(.02,-dot3(clearN,vd))*clearN[k]) : R, coatRoughness) : 0, sheen = (mt.sheen || 0) * Math.pow(1 - nv, 3) * 0.6;
    // The original isotropic pipeline is unchanged. For an authored axis,
    // use anisotropic GGX + a directionally bent studio environment sample.
    let sd=spec,ed=e;
    if (directedT) {
      const frame=rotatedFrame(n,directedT,directedHand,mt.anisotropyRotation||0);
      if(frame) {
        const D=anisotropicGGX(rough,mt.anisotropy,n,frame.t,frame.b,Hh);
        sd=Math.min(6,D/(4*Math.max(.15,nv*.5+nl*.5))*nl*sh);
        let bent=unit(cr(frame.b,vd)); bent=unit(cr(frame.b,bent));
        if(dot3(bent,n)<0)bent=bent.map(v=>-v);
        const blend=(1-mt.anisotropy*(1-rough))**4, nn=unit(n.map((v,k)=>v*blend+bent[k]*(1-blend))),
          dnv=Math.max(.02,-dot3(nn,vd));
        const rr=unit(vd.map((v,k)=>v+2*dnv*nn[k]));
        // Extend the reflected highlight across the rougher tangent axis.
        // This is a small analytic studio approximation, not a PMREM.
        const spread=mt.anisotropy**2*(1-rough)*.22;
        const side=sign=>unit(rr.map((v,k)=>v+sign*frame.t[k]*spread));
        ed=.58*env(rr,rough)+.21*(env(side(-1),rough)+env(side(1),rough));
      }
    }
    return { q, P, n, nv, e:ed, fr5, mt, col, rgb: [0, 1, 2].map(k => { const Fk = F0[k] + (Math.max(1 - rough, F0[k]) - F0[k]) * fr5; let v = col[k] * (1 - metal) * (ir + 0.85 * nl * sh) + Fk * ed * (0.35 + 0.65 * a) + F0[k] * sd + col[k] * sheen; if (mt.iridescence) v += Fk * 0 + mt.iridescence * 0.18 * (0.5 + 0.5 * Math.cos(6.283 * (1.4 * (1 - nv) + k / 3))); v = v * (1 - Fc) + Fc * ec; return v + lin(Math.min(1, mt.emissive ? mt.emissive[k] : 0)) * 1.1; }) };
  }
  const bgAt = y => { const t = (y + oy) / fh; return 0.86 - 0.14 * t; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, vd = ray(x, y); let c; if (hit[i] >= 0) { const s = shade(hit[i], b1[i], b2[i], x, y, depth[i], vd); if (ids) ids[i] = s.q.pi; if (s.cap) { const st = fract((s.P[0] + s.P[1] + s.P[2]) / S.r * 14 + (x + ox + y + oy) / (AA * 9)) < 0.5, p = pal(s.q.pi + 1); c = st ? p.map(v => v * 0.55 + 0.25) : p.map(v => v * 0.75 + 0.2); } else c = s.rgb; }
    else { let v = CHANNELS.has(mode) ? 0.44 : bgAt(y); if (floor && vd[1] < -1e-4) { const e = ortho ? eye.map((p, k) => p + rx[k] * (x + ox + 0.5 - fw / 2) / os - uy[k] * (y + oy + 0.5 - fh / 2) / os) : eye, t = (floorY - e[1]) / vd[1], P = [e[0] + vd[0] * t, floorY, e[2] + vd[2] * t], d = Math.hypot(P[0] - S.c[0], P[2] - S.c[2]) / S.r, near2 = cl(1.9 - d * 0.75); if (near2 > 0) { const j = fract(Math.sin((x + ox) * 91.7 + (y + oy) * 37.3) * 9301.1), s = mode === 'normal' || mode === 'parts' ? 1 : lit(P, [0, 1, 0], 16, j); v *= 1 - (1 - s) * 0.42 * near2; } } c = [v, v, v * 0.995]; }
    if (gh && gh[i] >= 0 && gd[i] < depth[i]) { const s = shade(gh[i], g1[i], g2[i], x, y, gd[i], vd); if (s.cap) c = [0.55, 0.7, 0.8]; else { if (ids) ids[i] = s.q.pi; const g = s.mt.glass || 0, F = 0.04 + 0.96 * s.fr5, thr = g ? 0.94 * g : 1 - s.mt.opacity, haze = g ? s.mt.roughness * 0.55 : 0; c = [0, 1, 2].map(k => { const through = c[k] * (g ? 0.35 + 0.65 * s.col[k] : 1) * (1 - haze) + haze * (0.35 + 0.5 * s.col[k]); return (g ? through * thr * (1 - F) * (0.72 + 0.28 * s.nv) + F * s.e + (1 - thr) * s.rgb[k] : through * thr + s.rgb[k] * (1 - thr)); }); } }
    if (cover) cover[i] = hit[i] >= 0 || (gh && gh[i] >= 0) ? 255 : 0;
    out[i * 3] = c[0]; out[i * 3 + 1] = c[1]; out[i * 3 + 2] = c[2];
  }
  const rgb = new Uint8Array(W * H * 3); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 3; k++) { let s = 0; for (let j = 0; j < AA; j++) for (let i = 0; i < AA; i++) s += encode(out[((y * AA + j) * w + x * AA + i) * 3 + k]); rgb[(y * W + x) * 3 + k] = s / AA / AA; }
  // Clip wire edges against the same near and section planes as the faces. An edge
  // on an open perimeter must not disappear just because its two indices descend.
  const projectCam = c => [screen(c)[0] / AA, screen(c)[1] / AA, c[2]];
  if (mode === 'wire') for (const q of T) {
    const m = q.p.mesh, seen = new Set();
    for (let t = 0; t < q.nt; t++) for (let k = 0; k < 3; k++) {
      const a = m.idx[t * 3 + k], b = m.idx[t * 3 + (k + 1) % 3], key = a < b ? a + ',' + b : b + ',' + a;
      if (seen.has(key)) continue; seen.add(key);
      let A = V(m, t, k), Bp = V(m, t, (k + 1) % 3);
      if (cut) {
        const da = (A[cut.k] - cut.v) * cut.s, db = (Bp[cut.k] - cut.v) * cut.s;
        if (da > 0 && db > 0) continue;
        if ((da > 0) !== (db > 0)) { const c = lerp3(A, Bp, da / (da - db)); if (da > 0) A = c; else Bp = c; }
      }
      A = cam(A); Bp = cam(Bp);
      if (A[2] < near && Bp[2] < near) continue;
      if ((A[2] < near) !== (Bp[2] < near)) { const c = lerp3(A, Bp, (near - A[2]) / (Bp[2] - A[2])); c[2] = near; if (A[2] < near) A = c; else Bp = c; }
      const a2 = projectCam(A), b2q = projectCam(Bp);
      // Interpolate perspective depth correctly along the projected edge, and do
      // not draw either discarded geometry or wire on an uncovered background.
      if (!ortho) { a2[2] = 1 / a2[2]; b2q[2] = 1 / b2q[2]; }
      line(rgb, W, H, a2, b2q, [20, 60, 160], 0.65, (x, y, z) => { const d = depth[Math.min(h - 1, y * AA) * w + Math.min(w - 1, x * AA)]; return Number.isFinite(d) && (ortho ? z : 1 / z) <= d * 1.004; });
    }
  }
  if (o.labels) label(rgb, W, H, ids, w, AA, all.map(p => p.name)); if (o.caption) text(rgb, W, H, o.caption, 12, H - 14, 12, [60, 60, 62]);
  if (cover) { const rgba = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let a = 0; const c = [0, 0, 0]; for (let j = 0; j < AA; j++) for (let i = 0; i < AA; i++) { const q = (y * AA + j) * w + x * AA + i; if (cover[q]) { a++; for (let k = 0; k < 3; k++) c[k] += encode(out[q * 3 + k]); } } const d = (y * W + x) * 4; for (let k = 0; k < 3; k++) rgba[d + k] = a ? c[k] / a : 0; rgba[d + 3] = 255 * a / AA / AA; } return { rgb, rgba, width: W, height: H, camera, renderedParts: all.map(p => p.name), ...(mode === 'depth' ? { depthRange: Number.isFinite(depthMin) ? [depthMin, depthMax] : null } : {}) }; }   // edges keep their own colour, so there is no halo on a poster
  return { rgb, width: W, height: H, camera, renderedParts: all.map(p => p.name), ...(mode === 'depth' ? { depthRange: Number.isFinite(depthMin) ? [depthMin, depthMax] : null } : {}) };
}
function dab(rgb, W, H, x, y, c, a) { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 3; for (let k = 0; k < 3; k++) rgb[i + k] = rgb[i + k] * (1 - a) + c[k] * a; }
function line(rgb, W, H, A, B, c, a = 1, ok = null) {
  // Clip line segment to the viewport before stepping, including its depth term.
  let lo = 0, hi = 1;
  for (let k = 0; k < 2; k++) {
    const d = B[k] - A[k], max = (k === 0 ? W : H) - 1;
    if (d === 0) { if (A[k] < 0 || A[k] > max) return; continue; }
    let p = -A[k] / d, q = (max - A[k]) / d; if (p > q) [p, q] = [q, p]; lo = Math.max(lo, p); hi = Math.min(hi, q); if (lo > hi) return;
  }
  const T = (t) => A.map((v, k) => v + (B[k] - v) * t);
  // Existing label calls provide 2D points; their optional depth is irrelevant.
  const a1 = T(lo), b1 = T(hi); A = a1; B = b1;
  const n = Math.min(4000, Math.ceil(Math.max(Math.abs(B[0] - A[0]), Math.abs(B[1] - A[1])))) || 1; for (let i = 0; i <= n; i++) { const t = i / n, x = Math.round(A[0] + (B[0] - A[0]) * t), y = Math.round(A[1] + (B[1] - A[1]) * t); if (x < 0 || y < 0 || x >= W || y >= H) continue; if (ok && !ok(x, y, A[2] + (B[2] - A[2]) * t)) continue; dab(rgb, W, H, x, y, c, a); } }
export function text(rgb, W, H, s, x, y, size, c, bg) {   // baseline at y; returns the width
  const { strokes, width } = textStrokes(s), k = size / 6, r = Math.max(0.55, size * 0.075), wd = width * k; if (bg) for (let j = Math.floor(y - size - 4); j <= y + 5; j++) for (let i = Math.floor(x - 5); i <= x + wd + 5; i++) dab(rgb, W, H, i, j, bg, 0.92);
  const x0 = Math.floor(x - 2), x1 = Math.ceil(x + wd + 2), y0 = Math.floor(y - size - 2), y1 = Math.ceil(y + size * 0.4 + 2), segs = []; for (const st of strokes) for (let i = 0; i < st.length - 1; i++) segs.push([x + st[i][0] * k, y - st[i][1] * k, x + st[i + 1][0] * k, y - st[i + 1][1] * k]); const cov = new Float32Array((x1 - x0 + 1) * (y1 - y0 + 1));
  for (const [ax, ay, bx, by] of segs) for (let j = Math.floor(Math.min(ay, by) - 2); j <= Math.max(ay, by) + 2; j++) for (let i = Math.floor(Math.min(ax, bx) - 2); i <= Math.max(ax, bx) + 2; i++) { if (i < x0 || i > x1 || j < y0 || j > y1) continue; const dx = bx - ax, dy = by - ay, t = cl(((i - ax) * dx + (j - ay) * dy) / (dx * dx + dy * dy || 1)), d = Math.hypot(i - ax - dx * t, j - ay - dy * t), q = (j - y0) * (x1 - x0 + 1) + i - x0; cov[q] = Math.max(cov[q], cl(r + 0.5 - d)); }
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const a = cov[(j - y0) * (x1 - x0 + 1) + i - x0]; if (a > 0) dab(rgb, W, H, i, j, c, a); } return wd;
}
function label(rgb, W, H, ids, w, AA, names) {   // names in the margins, a line to a pixel that really belongs to the part
  const sum = names.map(() => [0, 0, 0]); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = ids[y * AA * w + x * AA]; if (p >= 0) { sum[p][0] += x; sum[p][1] += y; sum[p][2]++; } }
  const best = names.map(() => [1e18, 0, 0]); for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const p = ids[y * AA * w + x * AA]; if (p < 0) continue; const s = sum[p], d = (x - s[0] / s[2]) ** 2 + (y - s[1] / s[2]) ** 2; if (d < best[p][0]) best[p] = [d, x, y]; }
  const L = names.map((n, i) => ({ n: n.length > 26 ? n.slice(0, 25) + '.' : n, x: best[i][1], y: best[i][2], a: sum[i][2] })).filter(l => l.a > 6).sort((a, b) => b.a - a.a).slice(0, Math.floor(H / 22) * 2), size = 10, step = 19;
  for (const left of [true, false]) { const col = L.filter(l => (l.x < W / 2) === left).sort((a, b) => a.y - b.y); let y = 0; col.forEach(l => { l.ty = Math.max(y + step, l.y); y = l.ty; }); for (let i = col.length - 1, m = H - 24; i >= 0; i--) { col[i].ty = Math.min(col[i].ty, m); m = col[i].ty - step; } for (const l of col) { const tw = textStrokes(l.n).width * size / 6, tx = left ? 9 : W - 9 - tw; line(rgb, W, H, [left ? tx + tw + 5 : tx - 5, l.ty - size / 2], [l.x, l.y], [30, 30, 32], 0.75); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j < 7) dab(rgb, W, H, l.x + i, l.y + j, [30, 30, 32], 1); text(rgb, W, H, l.n, tx, l.ty, size, [24, 24, 26], [255, 255, 255]); } }
}
export function photoSheet(result, views, o = {}) {
  if (!Array.isArray(views) || !views.length || views.length > 16) throw new Error('Photo sheet needs 1 to 16 camera views.');
  if (o.cols != null && (!Number.isInteger(o.cols) || o.cols < 1 || o.cols > 16)) throw new Error('Photo sheet columns need an integer from 1 to 16.');
  if (views.some(v => (v.mode ?? o.mode) === 'matte')) {
    if (views.length !== 1 || o.cols != null && o.cols !== 1) throw new Error('Matte plates need one camera view per file.');
    const v = views[0], s = photo(result, { ...o, ...v, width: o.width || 1000, height: o.height ?? Math.round((o.width || 1000) * .78) });
    return { png: encodePNG(s.rgb, s.width, s.height, o.deflate), width: s.width, height: s.height, views: [v.view], cameraFrames: [s.camera], renderedParts: [s.renderedParts], matteParts: s.matteParts, mattePolicy: s.mattePolicy };
  }
  if (views.length === 1 && o.transparent) { const W = o.width || 1000, s = photo(result, { ...o, ...views[0], width: W }); return { png: encodePNG(s.rgba, s.width, s.height, o.deflate, 4), width: s.width, height: s.height, views: [views[0].view], cameraFrames: [s.camera], renderedParts: [s.renderedParts], ...(s.depthRange !== undefined ? { depthRanges: [s.depthRange] } : {}) }; }
  const n = views.length, cols = o.cols || (n === 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 4), rows = Math.ceil(n / cols), W = Math.max(96, Math.min(2400, Math.round((o.width || (n === 1 ? 1000 : 1280)) / cols))), H = Math.max(96, Math.min(2400, Math.round(o.height ? o.height / rows : W * 0.78)));
  if (W * cols * H * rows > 6e6) throw new Error('Photo sheet exceeds 6 million output pixels. Lower size, columns or view count.');
  const all = new Uint8Array(W * cols * H * rows * 3).fill(216), depthRanges = [], cameraFrames = [], renderedParts = [];
  views.forEach((v, i) => { const s = photo(result, { ...o, ...v, width: W, height: H, aa: o.aa ?? (n > 1 ? 1 + (W * H < 260000 ? 1 : 0) : undefined), caption: n > 1 || v.caption ? v.caption || v.view : null }), ox = (i % cols) * W, oy = Math.floor(i / cols) * H; depthRanges.push(s.depthRange ?? null); cameraFrames.push(s.camera); renderedParts.push(s.renderedParts); for (let y = 0; y < H; y++) all.set(s.rgb.subarray(y * W * 3, (y + 1) * W * 3), ((oy + y) * W * cols + ox) * 3); });
  return { png: encodePNG(all, W * cols, H * rows, o.deflate), width: W * cols, height: H * rows, views: views.map(v => v.caption || v.view), cameraFrames, renderedParts, ...(views.some(v => (v.mode ?? o.mode) === 'depth') ? { depthRanges } : {}) };
}
