// Walks through the insides of real buildings from the city tiles: every room must be reachable from the street door, every drawer reachable by hand, and the same building always the same.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { kindOf, areaOf, front, fit, floorPlan, flatPlan, storeys, contents, dweller, newDial, spin, feel, stop, core, noise, HIGH } from '../projects/templates/open-world/insides.js';
import { clear } from '../projects/templates/open-world/homeplan.js';
import { GOODS } from '../projects/templates/open-world/goods.js';
import { FOOD } from '../projects/templates/open-world/daily-rules.js';

const R = .24, S = .12, stat = { tried: 0, inside: 0, floors: 0, rooms: 0, spots: 0, kinds: {}, safes: 0, small: 0, bad: [] };
/* everywhere a person can walk from a point */
function reach(P, W, D, x, z) {
  const nx = Math.ceil(W / S) + 1, nz = Math.ceil(D / S) + 1, seen = new Uint8Array(nx * nz), at = (i, j) => [-W / 2 + i * S, -D / 2 + j * S], ok = (i, j) => { const [u, v] = at(i, j); if (Math.abs(u) > W / 2 - R || Math.abs(v) > D / 2 - R) return false; const q = clear(u, v, P.solid, R); return Math.hypot(q[0] - u, q[1] - v) < 1e-6; };
  let q = [], i0 = Math.round((x + W / 2) / S), j0 = Math.round((z + D / 2) / S), start = null; for (let r = 0; r < 7 && !start; r++) for (let a = -r; a <= r && !start; a++) for (let b = -r; b <= r; b++) if (i0 + a >= 0 && j0 + b >= 0 && i0 + a < nx && j0 + b < nz && ok(i0 + a, j0 + b)) { start = [i0 + a, j0 + b]; break; }
  if (start) { q.push(start); seen[start[1] * nx + start[0]] = 1; } while (q.length) { const [i, j] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= nx || J >= nz || seen[J * nx + I] || !ok(I, J)) continue; seen[J * nx + I] = 1; q.push([I, J]); } }
  return (u, v, r) => { for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (seen[j * nx + i]) { const [a, b] = at(i, j); if (Math.hypot(a - u, b - v) < r) return true; } return false; };
}
const walk = (P, W, D, x, z, name) => { const can = reach(P, W, D, x, z); stat.floors++; for (const r of P.rooms) { if (r.t === 'corridor' && P.level === 0) continue; stat.rooms++; const w = r.x1 - r.x0, d = r.z1 - r.z0; let ok = false; for (let i = 1; i < 8 && !ok; i++) for (let j = 1; j < 8 && !ok; j++) ok = can(r.x0 + w * i / 8, r.z0 + d * j / 8, .12); if (!ok) stat.bad.push(name + ' room ' + r.t + ` ${w.toFixed(1)}x${d.toFixed(1)}`); } for (const s of P.spots) { stat.spots++; if (!can(s.x, s.z, s.r)) stat.bad.push(name + ' spot ' + s.thing + ' ' + s.k); } };

for (const city of ['capetown', 'johannesburg', 'durban']) {
  const dir = new URL(`../data/world/za/${city}/`, import.meta.url), files = readdirSync(dir).filter(f => /^t_-?\d+_-?\d+\.json$/.test(f)); let n = 0;
  for (const f of files.filter((_, i) => i % Math.ceil(files.length / 12) === 0)) { const t = JSON.parse(readFileSync(new URL(f, dir))); for (const b of (t.buildings || []).filter((_, i) => i % 7 === 0)) {
    const pts = b.p.map(v => v / 10), A = Math.abs(areaOf(pts)), k = kindOf(b, A); if (!k) continue; if (++n > 700) break; stat.tried++; const d = front(pts); if (!d) { stat.small++; continue; } const F = fit(pts, d, k); if (!F) { stat.small++; continue; }
    stat.inside++; stat.kinds[k] = (stat.kinds[k] || 0) + 1; const h = b.h || 4, N = storeys(k, h, F.w, F.d), seed = Math.abs(b.id) % 1000003, name = `${city} ${b.id} ${k} ${F.w.toFixed(1)}x${F.d.toFixed(1)}`;
    const P = floorPlan(k, F, seed, 0, h); assert.deepEqual(JSON.stringify(P), JSON.stringify(floorPlan(k, F, seed, 0, h)), 'the same twice'); walk(P, F.w, F.d, F.door, F.d / 2 - .5, name + ' ground'); if (P.has) stat.safes++;
    if (P.stair) { const U = floorPlan(k, F, seed, 1, h), s = P.stair; walk(U, F.w, F.d, (s.x0 + s.x1) / 2, s.hi + .45, name + ' upstairs'); if (U.has) stat.safes++; const can = reach(P, F.w, F.d, F.door, F.d / 2 - .5); if (!can((s.x0 + s.x1) / 2, s.lo + .3, .3)) stat.bad.push(name + ' foot of the stairs'); }
    if (P.lift && N > 1) for (const l of [1, N - 1]) { const U = floorPlan(k, F, seed, l, h), C = core(F.w, F.d); walk(U, F.w, F.d, C.x, C.back + .6, name + ' floor ' + l); for (const u of (U.units || []).slice(0, 3)) { const Q = flatPlan(u); walk(Q, u.w, u.d, Q.door, u.d / 2 - .5, name + ' flat ' + u.id + ` ${u.w.toFixed(1)}x${u.d.toFixed(1)}`); if (Q.has) stat.safes++; } }
  } }
}
const kinds = {}; for (const b of stat.bad) { const k = b.replace(/^.*?(ground|upstairs|floor \d+|flat \d+[^ ]* ?[\d.x]*) /, ''); kinds[k] = (kinds[k] || 0) + 1; } console.log(stat.tried, 'buildings,', stat.inside, 'can be entered,', stat.small, 'too small,', stat.floors, 'floors,', stat.rooms, 'rooms,', stat.spots, 'things to open,', stat.safes, 'safes', JSON.stringify(stat.kinds)); if (stat.bad.length) console.log(stat.bad.length, 'cannot be reached', JSON.stringify(kinds).slice(0, 1500), stat.bad.slice(0, 12).join('\n'));
assert.ok(stat.inside / stat.tried > .8, 'most buildings can be entered'); assert.equal(stat.bad.filter(b => / room /.test(b)).length, 0, 'every room can be reached'); assert.ok(stat.bad.length / stat.spots < .004, 'things can be reached');

// places left in peace
for (const k of ['church', 'school', 'hospital', 'mosque', 'clinic', 'police']) assert.equal(kindOf({ id: 1, k, h: 8 }, 300), null);
// what is in a drawer is a real thing, and a safe is always worth opening
for (let i = 0; i < 3000; i++) for (const k of ['small', 'clothes', 'jewels', 'tech', 'books', 'papers', 'kitchen', 'food', 'cabinet', 'stock', 'post', 'safe', 'hidden', 'till', 'picture']) { const c = contents(k, i); for (const g of c.goods) assert.ok(GOODS[g] || FOOD[g], g); assert.ok(c.cash >= 0 && c.cash < 7200); if (k === 'safe') assert.ok(c.cash >= 600 && c.goods.length); }
// people are mostly out in the middle of the day and in at night
{ let day = 0, night = 0; for (let i = 0; i < 2000; i++) { if (dweller(i, 'house', 11).home) day++; if (dweller(i, 'house', 2).home) night++; } assert.ok(day < 1000 && night > 1200); assert.ok(noise(5.2, 4) > noise(1, 4) * 5); }
// the dial can be opened by feel, and guessing does not do it
{ const D = newDial(77); let t = 0, r; while (r !== 'open' && t < 90) { spin(D, feel(D) > 1 ? .3 : 1, 1 / 60); if (feel(D) === 3) r = stop(D); t += 1 / 60; } assert.equal(r, 'open'); assert.ok(t > 1.5 && t < 60, String(t)); }
void HIGH; console.log('insides ok');
import test from 'node:test';
test('a back door stands on the real back wall, and the passage inside leads straight to it', async () => { const { front, fit, backDoor, floorPlan, depth, storeys } = await import('../projects/templates/open-world/insides.js'); let n = 0; for (let i = 0; i < 300; i++) { const w = 6 + i % 9, d = 6 + i % 8, pts = [0, 0, w, 0, w, d, 0, d], f = front(pts, 0), F = fit(pts, f, 'house'); if (!F) continue; const B = backDoor(pts, F, i * 37, () => true); assert.equal(backDoor(pts, F, i * 37, () => false), null); if (!B) continue; n++; F.back = B.u; assert.ok(depth(pts, B.x + B.nx * .3, B.z + B.nz * .3) < 0 && depth(pts, B.x - B.nx * .3, B.z - B.nz * .3) > 0); const P = floorPlan('house', F, i * 37, 0, i % 2 ? 6 : 3, () => true), D = P.doors.find(q => q.k === 'back'); assert.ok(D && Math.abs(D.x - B.u) < .01, 'door'); assert.ok(!P.solid.some(([x, z, a, b]) => Math.abs(x - D.x) < a + .25 && Math.abs(z - D.z - .6) < b + .25), i + ' something stands behind the door'); } assert.ok(n > 200, n + ' back doors'); });
