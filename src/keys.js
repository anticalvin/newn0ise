/* Keyframes: pure data and maths, no DOM and no three.js (tools/keys-test.mjs). One object's keys are {p:[...], q:[...], s:[...], c:[...], v:[...]}:
   a list per property, sorted by time, each key {t: seconds, v: number[], e: ease into the NEXT key}. An ease is a name or [x1,y1,x2,y2].
   'flow' passes through the points on a smooth path, which is what a recorded or drawn movement wants. */
export const CHANNELS = {p: 3, q: 4, s: 3, c: 3, v: 1, t: 3, f: 1};
export const EASES = {smooth: 'Smooth', flow: 'Flow', line: 'Steady', in: 'Speed up', out: 'Slow down', hold: 'Hold', back: 'Overshoot', bounce: 'Bounce', spring: 'Spring'};
const MAX_KEYS = 4000, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), eps = 1e-4;
export function bezier([x1, y1, x2, y2], x) {
  if (x <= 0) return 0; if (x >= 1) return 1; const B = (a, b, t) => 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t; let lo = 0, hi = 1, t = x;
  for (let i = 0; i < 24; i++) { const v = B(x1, x2, t); if (Math.abs(v - x) < 1e-6) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
  return B(y1, y2, t);
}
export function ease(e, u) {
  if (Array.isArray(e)) return bezier(e, u);
  switch (e) {
    case 'line': case 'flow': return u;
    case 'hold': return 0;
    case 'in': return u * u * u;
    case 'out': return 1 - (1 - u) ** 3;
    case 'back': { const c = 1.70158, d = c + 1; return 1 + d * (u - 1) ** 3 + c * (u - 1) ** 2; }
    case 'bounce': { const n = 7.5625, d = 2.75; let x = u; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + .75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + .9375; return n * (x -= 2.625 / d) * x + .984375; }
    case 'spring': return u <= 0 ? 0 : u >= 1 ? 1 : 1 - Math.exp(-6 * u) * Math.cos(u * 14) * (1 - u * u * u);
    default: return u * u * (3 - 2 * u);
  }
}
export function slerp(a, b, u) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], k = 1; if (d < 0) { d = -d; k = -1; }
  let x = 1 - u, y = u; if (d < .9995) { const th = Math.acos(clamp(d, -1, 1)), s = Math.sin(th); x = Math.sin((1 - u) * th) / s; y = Math.sin(u * th) / s; }
  const o = a.map((v, i) => v * x + b[i] * y * k), l = Math.hypot(...o) || 1; return o.map(v => v / l);
}
/* the value of one property at a time. Before the first key and after the last it holds */
export function sample(list, time, quat = false) {
  const n = list?.length; if (!n) return null; if (time <= list[0].t) return list[0].v.slice(); if (time >= list[n - 1].t) return list[n - 1].v.slice();
  let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = lo + hi >> 1; if (list[m].t <= time) lo = m; else hi = m; }
  const a = list[lo], b = list[hi], u = ease(a.e, (time - a.t) / (b.t - a.t));
  if (quat) return slerp(a.v, b.v, u);
  if (a.e !== 'flow') return a.v.map((v, i) => v + (b.v[i] - v) * u);
  const z = list[lo - 1] || a, c = list[hi + 1] || b, h = b.t - a.t, u2 = u * u, u3 = u2 * u;   // Hermite with real time spacing, so uneven keys do not lurch
  return a.v.map((v, i) => { const m0 = b.t - z.t > eps ? (b.v[i] - z.v[i]) / (b.t - z.t) * h : 0, m1 = c.t - a.t > eps ? (c.v[i] - v) / (c.t - a.t) * h : 0; return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b.v[i] + (u3 - u2) * m1; });
}
export const pose = (keys, time) => { const o = {}; for (const k in keys) if (keys[k]?.length) o[k] = sample(keys[k], time, k === 'q'); return o; };
export function setKey(keys, ch, t, v, e) {
  const list = keys[ch] ||= [], i = list.findIndex(k => Math.abs(k.t - t) < eps * 5), key = {t: Math.round(t * 1e4) / 1e4, v: Array.from(v, x => Math.round(x * 1e6) / 1e6), e: e || (i >= 0 ? list[i].e : list.length ? list.filter(k => k.t < t).at(-1)?.e || 'smooth' : 'smooth')};
  if (i >= 0) list[i] = key; else { if (list.length >= MAX_KEYS) throw new Error('That is as many keys as one object can hold.'); list.push(key); list.sort((a, b) => a.t - b.t); } return key;
}
export const times = keys => [...new Set(Object.values(keys || {}).flatMap(l => l.map(k => k.t)))].sort((a, b) => a - b);
export function moveTime(keys, from, to) { for (const l of Object.values(keys)) { const k = l.find(k => Math.abs(k.t - from) < eps * 5); if (!k) continue; const hit = l.findIndex(o => o !== k && Math.abs(o.t - to) < eps * 5); if (hit >= 0) l.splice(hit, 1); k.t = Math.round(to * 1e4) / 1e4; l.sort((a, b) => a.t - b.t); } }
export function dropTime(keys, t) { for (const ch of Object.keys(keys)) { keys[ch] = keys[ch].filter(k => Math.abs(k.t - t) >= eps * 5); if (!keys[ch].length) delete keys[ch]; } }
export function setEase(keys, t, e) { for (const l of Object.values(keys)) for (const k of l) if (t == null || Math.abs(k.t - t) < eps * 5) k.e = e; }
/* a recording has a key every frame. Keep only the ones the movement needs, never drifting further than tol from what was performed */
export function simplify(list, tol, quat = false) {
  if (list.length < 3) return list.map(k => ({...k})); const keep = new Set([0, list.length - 1]), st = [[0, list.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let at = -1, worst = tol; for (let i = a + 1; i < b; i++) { const u = (list[i].t - list[a].t) / (list[b].t - list[a].t), w = quat ? slerp(list[a].v, list[b].v, u) : list[a].v.map((v, k) => v + (list[b].v[k] - v) * u); let d; if (quat) d = 2 * Math.acos(Math.min(1, Math.abs(w.reduce((s, v, k) => s + v * list[i].v[k], 0)))); else d = Math.hypot(...w.map((v, k) => v - list[i].v[k])); if (d > worst) { worst = d; at = i; } } if (at > 0) { keep.add(at); st.push([a, at], [at, b]); } }
  return [...keep].sort((a, b) => a - b).map(i => ({...list[i], e: 'flow'}));
}
/* what a file may contain: anything unknown or broken is dropped, never trusted */
export function clean(keys) {
  if (!keys || typeof keys !== 'object') return null; const out = {};
  for (const [ch, n] of Object.entries(CHANNELS)) { const l = Array.isArray(keys[ch]) ? keys[ch].filter(k => k && Number.isFinite(k.t) && k.t >= 0 && k.t <= 3600 && Array.isArray(k.v) && k.v.length === n && k.v.every(Number.isFinite)).slice(0, MAX_KEYS).map(k => ({t: k.t, v: k.v.slice(), e: Array.isArray(k.e) && k.e.length === 4 && k.e.every(Number.isFinite) ? [clamp(k.e[0], 0, 1), k.e[1], clamp(k.e[2], 0, 1), k.e[3]] : Object.hasOwn(EASES, k.e) ? k.e : 'smooth'})) : []; if (l.length) out[ch] = l.sort((a, b) => a.t - b.t); }
  return Object.keys(out).length ? out : null;
}
/* evenly spaced samples for formats that only know straight lines between keys (glTF) */
export function bake(list, len, fps, quat) { const n = Math.max(1, Math.round(len * fps)), T = new Float32Array(n + 1), V = []; let last = null; for (let i = 0; i <= n; i++) { T[i] = i / fps; let v = sample(list, i / fps, quat); if (quat && last && last.reduce((s, x, k) => s + x * v[k], 0) < 0) v = v.map(x => -x); V.push(...v); last = v; } return {times: T, values: Float32Array.from(V)}; }
