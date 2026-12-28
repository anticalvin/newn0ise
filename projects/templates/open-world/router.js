// Driving directions over the real road network of the country. Works straight on the packed cells (country.js), so a route can run from Musina to Cape Point without any of it being
// streamed. Close to both ends every street counts; in between only roads that go somewhere. Pure: node tests it with cells read from disk.
import { decode, LINE } from './country.js';

const Q = 65535, KMH = { motorway: 118, trunk: 96, primary: 82, secondary: 70, tertiary: 60, unclassified: 46, residential: 32, living_street: 18, service: 14, track: 18, motorway_link: 60, trunk_link: 52, primary_link: 46, secondary_link: 42, tertiary_link: 38 };
const key = (X, Y) => X * 33554432 + Y, MAJOR = new Set([0, 1, 2, 7, 8, 9, 10, 11, 12, 13, 14]);
/* cell units: X = lon * 4 * 65535, Y = lat (shifted positive) * 4 * 65535; a border point has the same number in both cells */
const toX = lon => lon * 4 * Q, toY = lat => (lat + 40) * 4 * Q, lonOf = X => X / Q / 4, latOf = Y => Y / Q / 4 - 40;

class Heap { constructor() { this.a = []; } push(k, v) { const a = this.a; let i = a.length; a.push([k, v]); while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } } pop() { const a = this.a, r = a[0], l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[i][0] <= a[c][0]) break; [a[c], a[i]] = [a[i], a[c]]; i = c; } } return r; } get size() { return this.a.length; } }

/* which cells a journey may use: everything within `pad` cells of the straight line */
export function corridor(a, b, pad = 1) { const out = new Set(), n = Math.max(1, Math.ceil(Math.hypot(b.lat - a.lat, b.lon - a.lon) * 8)); for (let i = 0; i <= n; i++) { const r = Math.floor((a.lat + (b.lat - a.lat) * i / n) * 4), c = Math.floor((a.lon + (b.lon - a.lon) * i / n) * 4); for (let j = -pad; j <= pad; j++) for (let k = -pad; k <= pad; k++) out.add((r + j) + '_' + (c + k)); } return [...out]; }

export class Router {
  /* fetchRaw(key) -> bytes, or null for a cell with nothing in it */
  constructor(fetchRaw) { this.fetchRaw = fetchRaw; }
  /* -> { points: [[lon, lat]], at: metres along at each point, names, metres, seconds } or null */
  async route(a, b, { pad = 1, alive = () => true, budget = 900000 } = {}) {
    const far = Math.hypot(b.lat - a.lat, (b.lon - a.lon) * 0.87) * 111, nodes = new Map(), ends = [a, b].map(p => ({ X: toX(p.lon), Y: toY(p.lat), best: null, d: 1e18 })), near = far < 14 ? 99 : 0.06, cells = corridor(a, b, pad), kx = Math.cos(a.lat * Math.PI / 180) * 111320 / 4 / Q, ky = 110570 / 4 / Q, wide = far > 260;
    const step = async k => {
      const u8 = await this.fetchRaw(k); if (!u8) return; const raw = decode(u8), L = raw.lines, [row, col] = k.split('_').map(Number), ox = col * Q, oy = (row + 160) * Q; for (let i = 0, o = 0; i < L.n; o += L.count[i++]) {
        const c = L.cls[i], n = L.count[i]; if (c > 14) continue; const x0 = ox + L.x[o], y0 = oy + L.y[o], close = ends.some(e => Math.abs(x0 - e.X) < near * 4 * Q && Math.abs(y0 - e.Y) < near * 4 * Q); if (!close && (!MAJOR.has(c) || wide && c === 2)) continue;
        const f = L.flag[i], v = (KMH[LINE[c]] || 30) * (f & 4 ? 0.62 : 1) / 3.6, one = f & 1, nm = raw.names[L.name[i]] || ''; let P = null, px = 0, py = 0;
        for (let q = o; q < o + n; q++) { const X = ox + L.x[q], Y = oy + L.y[q], id = key(X, Y); let N = nodes.get(id); if (!N) nodes.set(id, N = { X, Y, e: [], g: 1e18, from: null, via: '', done: false }); if (P) { const d = Math.hypot((X - px) * kx, (Y - py) * ky); P.e.push(N, d / v, nm); if (!one) N.e.push(P, d / v, nm); } P = N; px = X; py = Y; if (c < 12 && c !== 7) for (const e of ends) { const d = ((X - e.X) * kx) ** 2 + ((Y - e.Y) * ky) ** 2 + (c === 6 || c === 5 ? 900 : 0); if (d < e.d) { e.d = d; e.best = N; } } }
      }
    };
    for (let i = 0; i < cells.length; i += 6) { await Promise.all(cells.slice(i, i + 6).map(step)); if (!alive()) return null; }
    const [S, E] = ends.map(e => e.best); if (!S || !E) return null; const h = N => Math.hypot((N.X - E.X) * kx, (N.Y - E.Y) * ky) / 33, open = new Heap(); S.g = 0; open.push(h(S), S); let n = 0;
    while (open.size) { const [, N] = open.pop(); if (N.done) continue; if (N === E) break; N.done = true; if (++n > budget) return null; if (n % 40000 === 0) { await new Promise(r => setTimeout(r)); if (!alive()) return null; } const e = N.e; for (let i = 0; i < e.length; i += 3) { const M = e[i], g = N.g + e[i + 1]; if (g < M.g) { M.g = g; M.from = N; M.via = e[i + 2]; open.push(g + h(M), M); } } }
    if (E !== S && !E.from) return pad < 3 ? this.route(a, b, { pad: pad + 1, alive, budget }) : null;
    const pts = [], names = []; for (let N = E; N; N = N.from) { pts.push([lonOf(N.X), latOf(N.Y)]); names.push(N.via); } pts.reverse(); names.reverse(); const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot((pts[i][0] - pts[i - 1][0]) * 111320 * Math.cos(pts[i][1] * Math.PI / 180), (pts[i][1] - pts[i - 1][1]) * 110570));
    return { points: pts, at, names, metres: at.at(-1), seconds: E.g };
  }
}

/* the next instruction from a position `i` on a route: { d: metres to it, turn: 'Left' | 'Right' | 'Straight on' | 'Arrive', name } */
export function nextTurn(r, i) {
  const clean = s => { const [n, ref] = s.split('|'); return n || ref || ''; }, P = r.points, brg = (a, b) => Math.atan2((b[0] - a[0]) * 0.87, b[1] - a[1]); let cur = clean(r.names[Math.min(i + 1, P.length - 1)] || '');
  for (let k = Math.max(1, i + 1); k < P.length - 1; k++) { const nm = clean(r.names[k + 1]); let d = brg(P[k], P[k + 1]) - brg(P[Math.max(0, k - 1)], P[k]); d = Math.atan2(Math.sin(d), Math.cos(d)); const bend = Math.abs(d) > 0.6; if (nm && nm !== cur && (bend || cur)) return { d: r.at[k] - r.at[i], turn: bend ? d > 0 ? 'Right' : 'Left' : 'Straight on', name: nm }; if (nm) cur = nm; }
  return { d: r.at.at(-1) - r.at[i], turn: 'Arrive', name: '' };
}
/* The selected place is not necessarily the final mapped road vertex. Never invent a connecting route. */
export function roadEnd(r,p) { const end=r?.points?.at(-1); if(!end)return null; const [lon,lat]=end; return {lon,lat,offset:Math.hypot((lon-p.lon)*Math.cos(p.lat*Math.PI/180)*111320,(lat-p.lat)*110570)}; }
export const far = m => m < 950 ? Math.max(10, Math.round(m / 10) * 10) + ' m' : m < 9500 ? (m / 1000).toFixed(1) + ' km' : Math.round(m / 1000) + ' km';
export const clock = s => s < 3600 ? Math.max(1, Math.round(s / 60)) + ' min' : Math.floor(s / 3600) + ' h ' + String(Math.round(s % 3600 / 60)).padStart(2, '0');
