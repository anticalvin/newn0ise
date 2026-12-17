/* Surface shader (surface.js) runs in the viewport's GLSL, so the offline renderer can't see it. This is the same set of looks in plain JS,
   evaluated per triangle corner while the scene is gathered for rendering. Looks that are computed from screen pixels in the viewport
   (halftone, scan lines, dither, LCD) use object-space coordinates instead, so they still read as that look on the surface.
   Input is a lit-ish colour (linear), output is a colour plus an optional glow, or "drop" for the dissolve look. */
const fract = x => x - Math.floor(x);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const step = (e, x) => (x < e ? 0 : 1);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const sH = (x, y) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
const lum = c => c[0] * .299 + c[1] * .587 + c[2] * .114;
const lin = h => { const n = parseInt(String(h).replace('#', ''), 16) || 0; const l = c => { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }; return [l((n >> 16) & 255), l((n >> 8) & 255), l(n & 255)]; };
const hue = h => [0, 4, 2].map(o => clamp(Math.abs(((h * 6 + o) % 6 + 6) % 6 - 3) - 1));
const b2 = (x, y) => { x = Math.floor(x); y = Math.floor(y); return fract(x / 2 + y * y * .75); };
const b4 = (x, y) => b2(.5 * x, .5 * y) * .25 + b2(x, y);
const heat = t => {
  t = clamp(t); const a = [0, 0, .1], b = [.3, 0, .55], c = [.85, .15, .25], d = [1, .6, 0], e = [1, .97, .6];
  return t < .25 ? mix3(a, b, t * 4) : t < .5 ? mix3(b, c, (t - .25) * 4) : t < .75 ? mix3(c, d, (t - .5) * 4) : mix3(d, e, (t - .75) * 4);
};
const GLOWY = new Set(['thermal', 'holo', 'xray', 'scan', 'nvg', 'gameboy', 'dissolve']);

/* st is the object's surf settings (m, amt, sc, c1, c2, tint, ta). Returns null when nothing is set. */
export function surfBakeFn(st) {
  if (!st || (!st.m && !(st.ta > 0))) return null;
  const c1 = lin(st.c1 || '#ffffff'), c2 = lin(st.c2 || '#000000'), tint = lin(st.tint || '#ffffff');
  const amt = st.amt == null ? 1 : st.amt, sc = Math.max(.2, st.sc || 1), t = 2.5;
  /* c: linear colour as lit, N: world normal, V: direction to camera, P: object position in about [-1,1] */
  return (c, N, V, P) => {
    let o = c;
    if (st.ta > 0) { const l0 = lum(c); o = mix3(c, tint.map(k => k * (.2 + l0 * 1.55)), st.ta); c = o; }
    const m = st.m;
    if (!m) return { col: o, glow: null };
    const dn = Math.abs(N[0] * V[0] + N[1] * V[1] + N[2] * V[2]);
    const fr = Math.pow(1 - clamp(dn), 2.4), L = lum(c);
    const fx = (P[0] + P[2] * .6) * 70, fy = P[1] * 70; /* stand-in for the screen pixel */
    let glow = null, drop = false;
    switch (m) {
      case 'halftone': { const cell = 7 * sc, gx = fx / cell, gy = fy / cell, r = Math.hypot(fract(gx) - .5, fract(gy) - .5) * 2, s = Math.sqrt(clamp(L)) * 1.02; o = mix3(c2, c1.map((k, i) => k * (.35 + .65 * c[i] / Math.max(L, .2))), sstep(s + .1, s - .1, r)); break; }
      case 'crt': { const scn = .62 + .38 * Math.sin(fy * 3.14159 / (1.6 * sc)), k = Math.floor(fx / sc) % 3; const mk = [k < .5 ? 1 : .55, k > .5 && k < 1.5 ? 1 : .55, k > 1.5 ? 1 : .55]; o = c.map((v, i) => v * scn * mk[i] * 1.35); break; }
      case 'dither': { const th = b4(fx / (2 * sc), fy / (2 * sc)), lv = clamp(Math.floor(L * 3 + th) / 3); o = mix3(c2, c1, lv); break; }
      case 'thermal': { o = heat(L * .85 + fr * .35 + .06 * Math.sin(t * 2)); glow = o.map(k => k * .35); break; }
      case 'holo': { const bd = .5 + .5 * Math.sin(P[1] * 38 * sc - t * 4); o = c1.map(k => k * (.2 + L * .7) * (.55 + .45 * bd) + k * fr * 1.3); glow = o.map(k => k * .5); break; }
      case 'toon': { const q = Math.floor(L * 4) / 4 + .1; o = c.map(k => k / Math.max(L, .05) * q); o = mix3(o, c2, sstep(.5, .85, fr * 1.6)); break; }
      case 'glitch': { const band = Math.floor(P[1] * 12 * sc + t * 3), h = sH(band, Math.floor(t * 2)), sh = step(.78, h); o = mix3(c, [c[1], c[2], c[0]], sh); o = o.map((k, i) => k + c1[i] * sh * .25); o[0] += step(.9, sH(band, Math.floor(t * 5))) * .35; break; }
      case 'hatch': { const d = (1 - L) * 3.2, l1 = step(.5, fract((fx + fy) / (5 * sc))) * step(.8, d), l2 = step(.5, fract((fx - fy) / (5 * sc))) * step(1.8, d), l3 = step(.5, fract(fy / (4 * sc))) * step(2.6, d); o = mix3(c2, c1, Math.max(l1, l2, l3)); break; }
      case 'iris': { const h = hue(fr * 1.1 + P[1] * .25 * sc + t * .15); o = mix3(c, h.map(k => k * (.45 + L * .7)), .8).map((k, i) => k + h[i] * fr * .35); break; }
      case 'grid': { const g = P.map(k => Math.abs(fract(k * 3 * sc) - .5)), d = Math.min(.5 - g[0], .5 - g[1], .5 - g[2]), ln = 1 - sstep(0, .035, d); o = mix3(c.map(k => k * .6), c1, ln); break; }
      case 'grain': { const n = sH(Math.floor(fx), Math.floor(fy)); o = c.map(k => k + (n - .5) * .45); break; }
      case 'ink': { const n = sH(Math.floor(fx / (2 * sc)), Math.floor(fy / (2 * sc))); o = mix3(c1, c2, step(.48 + .12 * (n - .5), L)); break; }
      case 'bands': { const h = hue(P[1] * .45 * sc + t * .25); o = mix3(c, h, .6).map(k => k * (.45 + L)); break; }
      case 'dissolve': { const n = sH(Math.floor(P[0] * 14 * sc) + Math.floor(P[2] * 14 * sc) * 3, Math.floor(P[1] * 14 * sc)), th = fract(t * .12) * 1.15; if (n < th) drop = true; else if (n < th + .07) { o = c1.map(k => k * 1.4); glow = o.map(k => k * .8); } break; }
      case 'xray': { o = c1.map(k => k * (fr * 1.7 + .1) + 0); o = o.map((k, i) => k + c[i] * .1); glow = o.map(k => k * .4); break; }
      case 'pop': { const q = c.map(k => Math.floor(k * 4 + .5) / 4), r = Math.hypot(fract(fx / (6 * sc)) - .5, fract(fy / (6 * sc)) - .5) * 2, dots = step(r, Math.sqrt(clamp(1 - L)) * .9) * step(L, .55); o = q.map(k => k * 1.12 * (1 - dots * .55)); break; }
      case 'scan': { const y = Math.sin(t * .8) * 1.1, b = Math.exp(-Math.pow((P[1] - y) * 5, 2)); o = c.map((k, i) => k + c1[i] * b * 1.6); if (b > .05) glow = c1.map(k => k * b * .8); break; }
      case 'gmap': o = mix3(c2, c1, sstep(0, 1, L)); break;
      case 'voxel': { const cell = P.map(k => Math.floor(k * 6 * sc)), h = sH(cell[0] + cell[2] * 7, cell[1]); o = c.map(k => k * (.7 + .45 * h)); break; }
      case 'vhs': { const bar = 0; o = mix3([L, L, L], c, 1.25); o[0] += fr * .25; o[2] += fr * .3; o = o.map(k => k * (.88 + .12 * Math.sin(fy * 3.14159 / (1.5 * sc))) + bar); break; }
      case 'nvg': { const lv = clamp(L * 1.5 + .1); o = c1.map(k => k * lv * (1 - fr * .5)); glow = o.map(k => k * .4); break; }
      case 'lcd': { const gx = fract(fx / (6 * sc)), gy = fract(fy / (6 * sc)), k = Math.floor(gx * 3), mk = [k < .5 ? 1 : .2, k > .5 && k < 1.5 ? 1 : .2, k > 1.5 ? 1 : .2], gap = step(.12, gy) * step(.08, fract(gx * 3)); o = c.map((v, i) => v * mk[i] * gap * 1.9); break; }
      case 'gameboy': { const th = b4(Math.floor(fx / (3 * sc)), Math.floor(fy / (3 * sc))), lv = Math.floor(clamp(L + (th - .5) * .25, 0, .999) * 4) / 3; o = mix3(c2, c1, lv); glow = o.map(k => k * .15); break; }
      default: break;
    }
    if (drop) return { drop: true };
    o = mix3(c, o, amt);
    return { col: o.map(k => clamp(k, 0, 3)), glow: glow && glow.map(k => k * amt) };
  };
}
export const surfGlows = m => GLOWY.has(m);
