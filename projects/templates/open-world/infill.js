// Two things the detailed cities need before a square of them is complete. No three.js here, so node can test it.
// 1. fillStreets(): OpenStreetMap has the streets of Cape Town and Johannesburg, but on many of them nobody has drawn the houses. A free plot beside such a street gets one, the size of its neighbours
//    (a small house among small houses, a shed on an industrial road). Records say hs: 'infill'. Parks, woods, rock, scrub, pitches, beaches, water and airfields are left alone, and so is about one plot in seven.
// 2. joinEdge(): the detailed data stops at a line of longitude or latitude, in the middle of a square. Beyond that line the country's own streets, houses and places take over.
import { CLASSES, carriageWidth } from './roads.js';
import { hash, paint } from './country.js';

const C = 4, N = 250, KEEP = /^(water|wetland|beach|pitch|park|wood|scrub|rock|grass|vineyard|orchard)$/;
/* flat ring, any unit; k turns it into cells */
function fill(g, p, k, v) { let a = 1e9, b = -1e9; for (let i = 1; i < p.length; i += 2) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); } for (let j = Math.max(0, Math.floor(a * k - .5)); j <= Math.min(N - 1, Math.ceil(b * k)); j++) { const z = (j + .5) / k, xs = []; for (let i = 0, q = p.length - 2; i < p.length; q = i, i += 2) if ((p[i + 1] > z) !== (p[q + 1] > z)) xs.push((p[q] - p[i]) * (z - p[i + 1]) / (p[q + 1] - p[i + 1]) + p[i]); xs.sort((m, n) => m - n); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.floor(xs[i] * k)); x <= Math.min(N - 1, Math.floor(xs[i + 1] * k)); x++) g[j * N + x] = v; } }
/* everything within r metres of a line (metres) */
function band(g, p, r, v) { for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2], az = p[i - 1], dx = p[i] - ax, dz = p[i + 1] - az, L2 = dx * dx + dz * dz || 1; for (let j = Math.max(0, Math.floor((Math.min(az, az + dz) - r) / C)); j <= Math.min(N - 1, Math.floor((Math.max(az, az + dz) + r) / C)); j++) for (let q = Math.max(0, Math.floor((Math.min(ax, ax + dx) - r) / C)); q <= Math.min(N - 1, Math.floor((Math.max(ax, ax + dx) + r) / C)); q++) { const x = (q + .5) * C - ax, z = (j + .5) * C - az, u = Math.max(0, Math.min(1, (x * dx + z * dz) / L2)); if (Math.hypot(x - dx * u, z - dz * u) <= r) g[j * N + q] = v; } } }

/* what gets built: small homes, a suburb, a works */
const KINDS = { small: { w: [6.4, 3], d: [5.8, 2.4], gap: 3.4, back: 3.4, h: [2.7, .5] }, house: { w: [9.5, 5], d: [8, 4], gap: 6.5, back: 5.6, h: [2.9, .7] }, shed: { w: [17, 16], d: [13, 11], gap: 9, back: 7.5, h: [5.6, 3.4] } };
export function fillStreets(data, H, o) { const g = fillSteps(data, H, o); let r; do r = g.next(); while (!r.done); return r.value; }
/* the same, a few milliseconds at a time */
export function* fillSteps(data, H, { style = 'wild', hard = null, most = 1600 } = {}) {
  const g = new Uint8Array(N * N), roads = data.roads || [], B = data.buildings || [], tx = data.tx || 0, tz = data.tz || 0, works = new Uint8Array(N * N);
  for (const a of data.areas || []) if (KEEP.test(a.k)) fill(g, a.p, 1 / (10 * C), 1); else if (a.k === 'industrial') fill(works, a.p, 1 / (10 * C), 1);
  for (const b of hard?.bands || []) band(g, b.p.flat(), b.w + 9, 1); for (const p of hard?.polys || []) fill(g, p, 1 / C, 1);
  for (const r of roads) if (r.p.length > 3 && r.tunnel !== 'yes') band(g, r.p.map(v => v / 10), CLASSES[r.c]?.car ? carriageWidth(r) / 2 + 3.4 : 1.8, 1); for (const r of data.rails || []) band(g, r.p.map(v => v / 10), 9, 1);
  yield; for (const p of data.pois || []) if (/fuel|school|hospital|worship|grave|playground|stadium|railway:station/.test(p.k)) band(g, [p.x / 10, p.z / 10, p.x / 10 + .1, p.z / 10], /fuel/.test(p.k) ? 30 : 24, 1);
  /* what stands round here already: the middle size of the mapped buildings within 250 m */
  const size = Array.from({ length: 100 }, () => []), all = []; for (const b of B) { const p = b.p; let A = 0, x = 0, z = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { A += p[j] * p[i + 1] - p[i] * p[j + 1]; x += p[i]; z += p[i + 1]; } A = Math.abs(A) / 200; const q = p.length / 2; fill(g, p, 1 / (10 * C), 1); band(g, p.map(v => v / 10).concat(p[0] / 10, p[1] / 10), 2.4, 1); if (A > 14) { all.push(A); size[Math.min(9, Math.max(0, Math.floor(z / q / 1000))) * 10 + Math.min(9, Math.max(0, Math.floor(x / q / 1000)))].push(A); } }
  const mid = l => l.length > 5 ? l.sort((a, b) => a - b)[l.length >> 1] : 0, whole = mid(all), near = size.map((_, k) => { const l = [], i = k % 10, j = (k - i) / 10; for (let v = -2; v < 3; v++) for (let u = -2; u < 3; u++) if (i + u >= 0 && j + v >= 0 && i + u < 10 && j + v < 10) l.push(...size[(j + v) * 10 + i + u]); return mid(l) || whole; });
  yield; const free = (x, z) => { const i = Math.floor(x / C), j = Math.floor(z / C); return i >= 0 && j >= 0 && i < N && j < N && !g[j * N + i]; }, out = []; let id = 0, n = 0;
  for (const r of roads) { if (++n % 60 === 0) yield;
    const c = CLASSES[r.c]; if (!c?.car || r.bridge && r.bridge !== 'no' || r.tunnel === 'yes' || r.deck || /motorway|trunk|primary|_link|track/.test(r.c)) continue; const home = /residential|living_street/.test(r.c), half = carriageWidth(r) / 2;
    for (const s of [-1, 1]) { let d = 9; for (let i = 0; i + 3 < r.p.length; i += 2) { const ax = r.p[i] / 10, az = r.p[i + 1] / 10, dx = r.p[i + 2] / 10 - ax, dz = r.p[i + 3] / 10 - az, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
      while (d < L) { const X = ax + ux * d, Z = az + uz * d, q = Math.min(N - 1, Math.max(0, Math.floor(Z / C))) * N + Math.min(N - 1, Math.max(0, Math.floor(X / C))), shed = works[q]; if (!home && !shed) { d += 12; continue; }
        const m = near[Math.min(9, Math.max(0, Math.floor(Z / 100))) * 10 + Math.min(9, Math.max(0, Math.floor(X / 100)))], K = shed ? KINDS.shed : m && m < 74 ? KINDS.small : KINDS.house, h = hash(Math.round(X) + tx * 1000, Math.round(Z) + tz * 1000, s), e = hash(id, tx * 31 + tz, s), w = K.w[0] + h * K.w[1], D = K.d[0] + e * K.d[1]; let done = false;
        if (hash(Math.floor((X + tx * 1000) / 26), Math.floor((Z + tz * 1000) / 26), 77) > .15) for (const extra of [0, 3.5]) { const off = half + 1.7 + K.back + D / 2 + extra, x = X - uz * off * s, z = Z + ux * off * s, P = (u, v) => [x + u * ux - v * uz, z + u * uz + v * ux]; let lo = 1e9, hi = -1e9, ok = x > 2 && z > 2 && x < 998 && z < 998; const nu = Math.ceil(w / 3.2), nv = Math.ceil(D / 3.2); for (let i = 0; ok && i <= nu; i++) for (let j = 0; ok && j <= nv; j++) { const [a, b] = P((i / nu * 2 - 1) * (w / 2 + 1), (j / nv * 2 - 1) * (D / 2 + 1)); if (!free(a, b)) { ok = false; break; } const y = H(a, b); lo = Math.min(lo, y); hi = Math.max(hi, y); if (hi - lo > 2.6 || lo < 1) ok = false; } if (!ok) continue;
          const p = []; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [a, b] = P(u * w / 2, v * D / 2); p.push(Math.round(a * 10), Math.round(b * 10)); } const o = { id: ((tx + 4000) * 8192 + tz + 4000) * 4096 + 500 + id++, k: shed ? 'industrial' : 'house', h: +(K.h[0] + e * K.h[1]).toFixed(1), hs: 'infill', p, r: Math.hypot(w, D) / 2 }; paint(o, style, hash(o.id % 1e9, tx, tz)); delete o.r; out.push(o); fill(g, p, 1 / (10 * C), 1); band(g, p.map(v => v / 10).concat(p[0] / 10, p[1] / 10), 1.6, 1); done = true; break; }
        if (out.length >= Math.min(most, 3500)) return { ...data, buildings: B.concat(out) }; d += done ? w + K.gap : 7; }
      d -= L; } }
  }
  return out.length ? { ...data, buildings: B.concat(out) } : data;
}

/* the parts of a line (decimetres) where keep(x, z) holds, cut to within 10 cm of the edge. ends: where a cut was made */
export function part(p, keep) {
  const out = [], cuts = []; let run = null; const cut = (a, b, c, d) => { let u = 0, v = 1; const A = keep(a / 10, b / 10); for (let i = 0; i < 16; i++) { const m = (u + v) / 2; if (keep((a + (c - a) * m) / 10, (b + (d - b) * m) / 10) === A) u = m; else v = m; } return [Math.round(a + (c - a) * u), Math.round(b + (d - b) * u)]; };
  for (let i = 0; i < p.length; i += 2) { const on = keep(p[i] / 10, p[i + 1] / 10), was = i ? keep(p[i - 2] / 10, p[i - 1] / 10) : on; if (on !== was) { const q = cut(p[i - 2], p[i - 1], p[i], p[i + 1]); if (on) { run = [...q]; out.push(run); cuts.push([run, 0]); } else { run.push(...q); cuts.push([run, run.length - 2]); run = null; } } if (on) { if (!run) out.push(run = []); run.push(p[i], p[i + 1]); } }
  return { runs: out.filter(r => r.length > 3), cuts: cuts.filter(([r]) => r.length > 3) };
}
/* city: a tile of a detailed region; land: the same square from the country data; inside(x, z): does the region's own data reach here (tile metres)? */
export function joinEdge(city, land, inside) {
  const beyond = (x, z) => !inside(x, z), roads = [], ends = []; for (const r of city.roads) { const { runs, cuts } = part(r.p, inside); runs.forEach((p, i) => roads.push({ ...r, id: r.id + i * 1e5, p })); for (const [q, i] of cuts) ends.push([q[i], q[i + 1]]); }
  for (const r of land.roads) { const { runs, cuts } = part(r.p, beyond); for (const [q, i] of cuts) { let b = null, bd = 70; for (const e of ends) { const d = Math.hypot(e[0] - q[i], e[1] - q[i + 1]); if (d < bd) { bd = d; b = e; } } if (b) { q[i] = b[0]; q[i + 1] = b[1]; } } runs.forEach((p, i) => roads.push({ ...r, deck: undefined, id: r.id + i * 1e5, p })); }
  const there = b => { let x = 0, z = 0; for (let i = 0; i < b.p.length; i += 2) { x += b.p[i]; z += b.p[i + 1]; } return beyond(x / b.p.length / 5, z / b.p.length / 5); }, seen = new Set((city.pois || []).map(p => p.k + p.n));
  return { ...city, roads, buildings: city.buildings.filter(b => !there(b)).concat(land.buildings.filter(there)), areas: city.areas.concat(land.areas.filter(there)), pois: (city.pois || []).concat(land.pois.filter(p => beyond(p.x / 10, p.z / 10) && !seen.has(p.k + p.n))) };
}
