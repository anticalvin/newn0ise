/* Procedural materials (matsys.js) live in a shader, so the offline renderer can't read them. This is the same pattern set in plain JS:
   it is evaluated once per triangle, at the triangle's centre, to give the tracer a colour, metalness, roughness and glow for it. */
const fract = x => x - Math.floor(x);
const hash = (x, y, z) => { let px = fract(x * .3183099 + .1), py = fract(y * .3183099 + .1), pz = fract(z * .3183099 + .1); px *= 17; py *= 17; pz *= 17; return fract(px * py * pz * (px + py + pz)); };
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function noise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const h = (a, b, c) => hash(ix + a, iy + b, iz + c);
  return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), fx), mix(h(0, 1, 0), h(1, 1, 0), fx), fy), mix(mix(h(0, 0, 1), h(1, 0, 1), fx), mix(h(0, 1, 1), h(1, 1, 1), fx), fy), fz);
}
function fbm(x, y, z, det) { let s = 0, a = .5, n = 0; for (let i = 0; i < 6 && i < det; i++) { s += a * noise(x, y, z); n += a; x = x * 2.03 + 1.7; y = y * 2.03 + 9.2; z = z * 2.03 + 3.1; a *= .5; } return s / Math.max(n, .001); }
function cells(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz; let d1 = 8, d2 = 8, id = 0;
  for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const rx = i + hash(ix + i, iy + j, iz + k) - fx, ry = j + hash(ix + i + 17.3, iy + j + 17.3, iz + k + 17.3) - fy, rz = k + hash(ix + i + 41.7, iy + j + 41.7, iz + k + 41.7) - fz, d = rx * rx + ry * ry + rz * rz;
    if (d < d1) { d2 = d1; d1 = d; id = hash(ix + i + 7.1, iy + j + 7.1, iz + k + 7.1); } else if (d < d2) d2 = d;
  }
  return [Math.sqrt(d1), Math.sqrt(d2), id];
}
/* value 0..1 for one pattern at point (x,y,z) in units where the object spans about [-1,1] */
function pat(id, s, x, y, z, fr = 0) {
  const sc = s.sc || 1, det = s.det || 3; let px = x * 2 * sc, py = y * 2 * sc, pz = z * 2 * sc;
  if (s.dis > 0 && id !== 'gradient' && id !== 'radial' && id !== 'rim') { const k = s.dis * 2; px += k * (noise(px * .7 + 3.1, py * .7 + 3.1, pz * .7 + 3.1) - .5); py += k * (noise(px * .7 + 7.7, py * .7, pz * .7) - .5); pz += k * (noise(px * .7, py * .7 + 1.3, pz * .7 + 1.3) - .5); }
  let v = 0;
  switch (id) {
  case 'rim': v = Math.min(1, fr * sc); break;
    case 'noise': v = fbm(px, py, pz, det); break;
    case 'turb': v = Math.abs(2 * fbm(px, py, pz, det) - 1); break;
    case 'cells': v = Math.min(1, cells(px, py, pz)[0]); break;
    case 'cracks': { const w = cells(px, py, pz); v = 1 - smooth(0, .1, w[1] - w[0]); break; }
    case 'patches': v = cells(px, py, pz)[2]; break;
    case 'checker': v = (Math.floor(px) + Math.floor(py) + Math.floor(pz)) & 1; break;
    case 'stripes': v = .5 + .5 * Math.sin(py * 6.2832); break;
    case 'waves': v = .5 + .5 * Math.sin((py + px * .3) * 6.2832 + 3 * fbm(px * .5, py * .5, pz * .5, Math.max(det, 2))); break;
    case 'marble': v = .5 + .5 * Math.sin((px + py * .5) * 3.14159 + 8 * fbm(px * .5, py * .5, pz * .5, Math.max(det, 3))); break;
    case 'wood': v = fract(Math.hypot(px, pz) * 1.5 + 1.2 * fbm(px * .3, py * 2, pz * .3, 3)); break;
    case 'gradient': v = Math.min(1, Math.max(0, .5 + .5 * y * sc)); break;
    case 'radial': v = Math.min(1, Math.max(0, 1 - Math.hypot(x, y, z) * sc * .7)); break;
    case 'dots': { const fx = fract(px) - .5, fy = fract(py) - .5, fz = fract(pz) - .5; v = 1 - smooth(.28, .4, Math.hypot(fx, fy, fz)); break; }
    case 'grain': v = hash(Math.floor(px * 6), Math.floor(py * 6), Math.floor(pz * 6)); break;
    case 'sparkle': v = hash(Math.floor(px * 10), Math.floor(py * 10), Math.floor(pz * 10)) > .93 ? 1 : 0; break;
    default: v = 0;
  }
  return Math.min(1, Math.max(0, (v - .5) * (s.con ?? 1) + .5 + (s.off || 0)));
}
const hex = h => { const n = parseInt(String(h).replace('#', ''), 16) || 0; const l = c => { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }; return [l((n >> 16) & 255), l((n >> 8) & 255), l(n & 255)]; };

/* returns a function (x,y,z in object units, centred) -> {col:[r,g,b]|null, metal, rough, glow:[r,g,b]|null, alpha} or null if the object has no procedural material */
export function bakeFn(mat) {
  if (!mat) return null;
  const used = ['base', 'metal', 'rough', 'emit', 'alpha'].some(k => mat[k] && mat[k].p && mat[k].p !== 'off');
  if (!used) return null;
  const sc = (ch, x, y, z, fr) => { const s = mat[ch]; if (!s || s.p === 'off') return null; if (s.p === 'const') return s; return { t: pat(s.p, s, x, y, z, fr), s }; };
  return (x, y, z, fr = 0) => {
    const out = { col: null, metal: null, rough: null, glow: null, alpha: null };
    const b = sc('base', x, y, z, fr); if (b) { if (b.t == null) out.col = hex(b.a); else { const A = hex(b.s.a), B = hex(b.s.b); out.col = [mix(A[0], B[0], b.t), mix(A[1], B[1], b.t), mix(A[2], B[2], b.t)]; } }
    for (const [k, key] of [['metal', 'metal'], ['rough', 'rough'], ['alpha', 'alpha']]) { const v = sc(k, x, y, z, fr); if (v) out[key] = v.t == null ? +v.a : mix(+v.s.a, +v.s.b, v.t); }
    const e = sc('emit', x, y, z, fr); if (e) { let c; if (e.t == null) c = hex(e.a); else { const A = hex(e.s.a), B = hex(e.s.b); c = [mix(A[0], B[0], e.t), mix(A[1], B[1], e.t), mix(A[2], B[2], e.t)]; } const k = mat.ek || 1; if (c[0] + c[1] + c[2] > .02) out.glow = c.map(x2 => x2 * k); }
    return out;
  };
}
