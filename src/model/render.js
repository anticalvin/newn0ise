// Zero-GPU preview for agents: a software rasteriser that turns an evaluate() result into a PNG quad sheet
// (front, side, top, iso) and a dimensioned SVG blueprint. Pure JS: runs in Node, the browser and workers, no canvas, no WebGL.
//   renderSheet(result, {size=480, deflate?}) -> {png: Uint8Array, width, height, views}
//   blueprintSVG(result) -> string
// Sheet layout (always the same): top-left FRONT (looking along -Z, X right, Y up), top-right SIDE (looking along -X, Z right),
// bottom-left TOP (looking down, X right, Z down the page), bottom-right ISO. Flat shading, dark outlines where depth, part or
// angle changes. Parts are tinted by their material; a part with no material is grey.

import { cornerNormals } from './export.js';

const V = {
  front: { r: (x, y, z) => [x, y, -z] },
  side:  { r: (x, y, z) => [-z, y, -x] },
  top:   { r: (x, y, z) => [x, -z, -y] },
  iso:   { r: (x, y, z) => { const cy = Math.cos(-0.785), sy = Math.sin(-0.785), cp = Math.cos(0.5), sp = Math.sin(0.5); const x1 = x * cy - z * sy, z1 = x * sy + z * cy; return [x1, y * cp - z1 * sp, -(y * sp + z1 * cp)]; } },
};
const ORDER = ['front', 'side', 'top', 'iso'];

function crcTable() { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; }
const CRC = crcTable();
const crc32 = (b, s = 0, e = b.length) => { let c = ~0; for (let i = s; i < e; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
function adler(b) { let a = 1, s = 0; for (let i = 0; i < b.length; i++) { a = (a + b[i]) % 65521; s = (s + a) % 65521; } return ((s << 16) | a) >>> 0; }
function storedZlib(raw) {   // valid zlib stream made of uncompressed blocks (no dependency; pass opts.deflate for a smaller file)
  const blocks = Math.ceil(raw.length / 65535) || 1, out = new Uint8Array(2 + raw.length + blocks * 5 + 4); let o = 0; out[o++] = 0x78; out[o++] = 0x01;
  for (let i = 0; i < blocks; i++) { const s = i * 65535, n = Math.min(65535, raw.length - s), last = i === blocks - 1 ? 1 : 0; out[o++] = last; out[o++] = n & 255; out[o++] = n >> 8; out[o++] = ~n & 255; out[o++] = (~n >> 8) & 255; out.set(raw.subarray(s, s + n), o); o += n; }
  const a = adler(raw); out[o++] = a >>> 24; out[o++] = (a >>> 16) & 255; out[o++] = (a >>> 8) & 255; out[o++] = a & 255; return out;
}
export function encodePNG(rgb, w, h, deflate) {
  const raw = new Uint8Array((w * 3 + 1) * h); for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * (w * 3 + 1) + 1); }
  const z = deflate ? deflate(raw) : storedZlib(raw), chunks = [];
  const chunk = (type, data) => { const b = new Uint8Array(12 + data.length), dv = new DataView(b.buffer); dv.setUint32(0, data.length); for (let i = 0; i < 4; i++) b[4 + i] = type.charCodeAt(i); b.set(data, 8); dv.setUint32(8 + data.length, crc32(b, 4, 8 + data.length)); return b; };
  const ihdr = new Uint8Array(13), dv = new DataView(ihdr.buffer); dv.setUint32(0, w); dv.setUint32(4, h); ihdr[8] = 8; ihdr[9] = 2;
  chunks.push(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', z), chunk('IEND', new Uint8Array(0)));
  const len = chunks.reduce((s, c) => s + c.length, 0), out = new Uint8Array(len); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; } return out;
}

function bounds(result) {
  const lo = [1e18, 1e18, 1e18], hi = [-1e18, -1e18, -1e18];
  for (const p of result.parts) { const q = p.mesh.pos; for (let i = 0; i < q.length; i += 3) for (let k = 0; k < 3; k++) { if (q[i + k] < lo[k]) lo[k] = q[i + k]; if (q[i + k] > hi[k]) hi[k] = q[i + k]; } }
  return { lo, hi, c: lo.map((v, k) => (v + hi[k]) / 2), size: hi.map((v, k) => v - lo[k]) };
}
const srgb = v => Math.round(255 * Math.pow(Math.max(0, Math.min(1, v)), 1 / 2.2));

function renderView(result, name, W, H, B, scale) {
  const rot = V[name].r, depth = new Float32Array(W * H).fill(Infinity), pid = new Int16Array(W * H).fill(-1), fnr = new Float32Array(W * H * 3), col = new Uint8Array(W * H * 3);
  const L = [-0.35, 0.8, 0.5], ll = Math.hypot(...L); L[0] /= ll; L[1] /= ll; L[2] /= ll;
  result.parts.forEach((p, pi) => {
    const q = p.mesh.pos, ix = p.mesh.idx, mt = p.mesh.mat, CN = cornerNormals(p.mesh, 38).corner;
    for (let t = 0; t < ix.length; t += 3) {
      const P = [0, 1, 2].map(j => { const o = ix[t + j] * 3, r = rot(q[o] - B.c[0], q[o + 1] - B.c[1], q[o + 2] - B.c[2]); return [W / 2 + r[0] * scale, H / 2 - r[1] * scale, r[2]]; });
      const ax = P[1][0] - P[0][0], ay = P[1][1] - P[0][1], bx = P[2][0] - P[0][0], by = P[2][1] - P[0][1], area = ax * by - ay * bx; if (Math.abs(area) < 1e-9) continue;
      // normal in view space (x right, y up, z toward the viewer): from the rotated 3D points
      const A = [0, 1, 2].map(j => { const o = ix[t + j] * 3; return rot(q[o], q[o + 1], q[o + 2]); });
      const ux = A[1][0] - A[0][0], uy = A[1][1] - A[0][1], uz = A[1][2] - A[0][2], vx = A[2][0] - A[0][0], vy = A[2][1] - A[0][1], vz = A[2][2] - A[0][2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      const flip = nz < 0 ? -1 : 1; nx *= flip; ny *= flip; nz *= flip;   // meshes are closed, so a back face is never the nearest one; this keeps flipped triangles visible
      const m = result.materials[mt ? mt[t / 3] : 0] || result.materials[0], c = (m && m.color) || [0.72, 0.72, 0.72];
      const VN = [0, 1, 2].map(j => { const r = rot(CN[(t / 3) * 9 + j * 3], CN[(t / 3) * 9 + j * 3 + 1], CN[(t / 3) * 9 + j * 3 + 2]); return [r[0] * flip, r[1] * flip, r[2] * flip]; });   // smooth corner normals, so a vase shades round instead of in facets
      const x0 = Math.max(0, Math.floor(Math.min(P[0][0], P[1][0], P[2][0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(P[0][0], P[1][0], P[2][0]))), y0 = Math.max(0, Math.floor(Math.min(P[0][1], P[1][1], P[2][1]))), y1 = Math.min(H - 1, Math.ceil(Math.max(P[0][1], P[1][1], P[2][1])));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5 - P[0][0], py = y + 0.5 - P[0][1], w1 = (px * by - py * bx) / area, w2 = (ax * py - ay * px) / area, w0 = 1 - w1 - w2;
        if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
        const z = w0 * P[0][2] + w1 * P[1][2] + w2 * P[2][2], k = y * W + x;
        if (z < depth[k]) {
          const sx = w0 * VN[0][0] + w1 * VN[1][0] + w2 * VN[2][0], sy = w0 * VN[0][1] + w1 * VN[1][1] + w2 * VN[2][1], sz = w0 * VN[0][2] + w1 * VN[1][2] + w2 * VN[2][2], sl = Math.hypot(sx, sy, sz) || 1, lit = 0.32 + 0.68 * Math.max(0, (sx * L[0] + sy * L[1] + sz * L[2]) / sl);
          depth[k] = z; pid[k] = pi; fnr[k * 3] = nx; fnr[k * 3 + 1] = ny; fnr[k * 3 + 2] = nz; col[k * 3] = srgb(c[0] * lit); col[k * 3 + 1] = srgb(c[1] * lit); col[k * 3 + 2] = srgb(c[2] * lit);
        }
      }
    }
  });
  // outlines: depth jump, part change or a crease between neighbouring pixels
  const out = new Uint8Array(W * H * 3).fill(246), span = (B.size[0] + B.size[1] + B.size[2]) / 3 * scale, thr = Math.max(1e-6, 0.012 * Math.max(...B.size));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x; if (pid[k] < 0) { if ((x % 40 === 0 || y % 40 === 0)) { out[k * 3] = out[k * 3 + 1] = out[k * 3 + 2] = 238; } continue; }
    let edge = false; for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) { edge = true; break; } const j = yy * W + xx; if (pid[j] < 0 || pid[j] !== pid[k] || Math.abs(depth[j] - depth[k]) > thr || fnr[j * 3] * fnr[k * 3] + fnr[j * 3 + 1] * fnr[k * 3 + 1] + fnr[j * 3 + 2] * fnr[k * 3 + 2] < 0.82) { edge = true; break; } }   // a crease: faces more than about 35 degrees apart
    if (edge) { out[k * 3] = out[k * 3 + 1] = out[k * 3 + 2] = 28; } else { out[k * 3] = col[k * 3]; out[k * 3 + 1] = col[k * 3 + 1]; out[k * 3 + 2] = col[k * 3 + 2]; }
  }
  return out;
}

export function renderSheet(result, o = {}) {
  const S = Math.max(160, Math.min(1024, o.size || 480)), W = S, H = S;
  if (!result || !result.parts || !result.parts.length) { const e = new Uint8Array(W * 2 * H * 2 * 3).fill(246); return { png: encodePNG(e, W * 2, H * 2, o.deflate), width: W * 2, height: H * 2, views: ORDER }; }
  const B = bounds(result), diag = Math.hypot(...B.size) || 1, scale = (S * 0.43) / (diag / 2 || 1) * 0.9;   // one scale for all views so sizes compare
  const sheet = new Uint8Array(W * 2 * H * 2 * 3);
  ORDER.forEach((name, i) => {
    const v = renderView(result, name, W, H, B, scale), ox = (i % 2) * W, oy = Math.floor(i / 2) * H;
    for (let y = 0; y < H; y++) sheet.set(v.subarray(y * W * 3, (y + 1) * W * 3), ((oy + y) * W * 2 + ox) * 3);
  });
  for (let y = 0; y < H * 2; y++) for (let x = 0; x < W * 2; x++) if (x === W || y === H || x === W - 1 || y === H - 1) { const k = (y * W * 2 + x) * 3; sheet[k] = sheet[k + 1] = sheet[k + 2] = 200; }
  return { png: encodePNG(sheet, W * 2, H * 2, o.deflate), width: W * 2, height: H * 2, views: ORDER, scale: +scale.toFixed(3) };
}

// ---- dimensioned blueprint (SVG): front, side and top outlines with overall sizes and one box per part ----
function edgesOf(mesh, ang = 25) {
  const { pos: q, idx: ix } = mesh, nt = ix.length / 3, N = new Float64Array(nt * 3), map = new Map(), out = [];
  for (let t = 0; t < nt; t++) { const a = ix[t * 3] * 3, b = ix[t * 3 + 1] * 3, c = ix[t * 3 + 2] * 3, ux = q[b] - q[a], uy = q[b + 1] - q[a + 1], uz = q[b + 2] - q[a + 2], vx = q[c] - q[a], vy = q[c + 1] - q[a + 1], vz = q[c + 2] - q[a + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; N[t * 3] = nx / l; N[t * 3 + 1] = ny / l; N[t * 3 + 2] = nz / l;
    for (let e = 0; e < 3; e++) { const i0 = ix[t * 3 + e], i1 = ix[t * 3 + (e + 1) % 3], k = i0 < i1 ? i0 + ',' + i1 : i1 + ',' + i0, p = map.get(k); if (p === undefined) map.set(k, [t, i0, i1]); else { const s = N[t * 3] * N[p[0] * 3] + N[t * 3 + 1] * N[p[0] * 3 + 1] + N[t * 3 + 2] * N[p[0] * 3 + 2]; if (s < Math.cos(ang * Math.PI / 180)) out.push([p[1], p[2]]); map.delete(k); } } }
  for (const [, v] of map) out.push([v[1], v[2]]); return out;
}
const fmt = v => (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2)).replace(/\.?0+$/, '');
export function blueprintSVG(result, o = {}) {
  const B = bounds(result), unit = result.unit || 'm', cell = o.cell || 320, pad = 46, views = [['FRONT', 0, 1], ['SIDE', 2, 1], ['TOP', 0, 2]];
  const sc = (cell - pad * 2) / Math.max(B.size[0], B.size[1], B.size[2], 1e-9), parts = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cell * 3} ${cell}" width="${cell * 3}" height="${cell}" font-family="ui-monospace,Menlo,monospace" font-size="11"><rect width="100%" height="100%" fill="#fff"/>`];
  views.forEach(([label, ax, ay], i) => {
    const ox = i * cell, w = B.size[ax] * sc, h = B.size[ay] * sc, x0 = ox + (cell - w) / 2, y0 = (cell - h) / 2, flip = ay === 2;   // top view: Z grows downward
    const X = v => x0 + (v - B.lo[ax]) * sc, Y = v => flip ? y0 + (v - B.lo[ay]) * sc : y0 + h - (v - B.lo[ay]) * sc;
    parts.push(`<text x="${ox + 10}" y="18" fill="#333">${label}</text>`);
    for (const p of result.parts) { const q = p.mesh.pos; let d = ''; for (const [a, b] of edgesOf(p.mesh)) d += `M${X(q[a * 3 + ax]).toFixed(1)} ${Y(q[a * 3 + ay]).toFixed(1)}L${X(q[b * 3 + ax]).toFixed(1)} ${Y(q[b * 3 + ay]).toFixed(1)}`; parts.push(`<path d="${d}" stroke="#222" stroke-width="0.8" fill="none" stroke-linecap="round"><title>${p.name}</title></path>`); }
    const dimH = `<g stroke="#c33" fill="#c33" stroke-width="0.8"><line x1="${x0}" y1="${y0 + h + 22}" x2="${x0 + w}" y2="${y0 + h + 22}"/><line x1="${x0}" y1="${y0 + h + 16}" x2="${x0}" y2="${y0 + h + 28}"/><line x1="${x0 + w}" y1="${y0 + h + 16}" x2="${x0 + w}" y2="${y0 + h + 28}"/><text stroke="none" x="${x0 + w / 2}" y="${y0 + h + 38}" text-anchor="middle">${fmt(B.size[ax])} ${unit}</text></g>`;
    const dimV = `<g stroke="#c33" fill="#c33" stroke-width="0.8"><line x1="${x0 - 22}" y1="${y0}" x2="${x0 - 22}" y2="${y0 + h}"/><line x1="${x0 - 28}" y1="${y0}" x2="${x0 - 16}" y2="${y0}"/><line x1="${x0 - 28}" y1="${y0 + h}" x2="${x0 - 16}" y2="${y0 + h}"/><text stroke="none" x="${x0 - 30}" y="${y0 + h / 2}" text-anchor="end">${fmt(B.size[ay])} ${unit}</text></g>`;
    parts.push(dimH, dimV);
  });
  parts.push('</svg>'); return parts.join('');
}
