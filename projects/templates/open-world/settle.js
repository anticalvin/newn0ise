// The last look over a square kilometre before it is drawn. Scenes and gardens are set out by the size of the whole scene, so a crate at the edge of one can end up half through somebody's wall, and two neighbours can both build the same wall.
// Here every thing is measured by its own turned footprint: it moves the few centimetres that clear it, staying on the side of the wall it is on, and takes along whatever stands on top of it. Nothing is thrown away except a wall that is already there.
// Pure (tools/settle-test.mjs). items: [model, x, y, z, yaw, tint, scene, isWall, stretch, home] in tile metres.
export const REACH = .95, TOUCH = .05;
/* what may well be up against, over or in a wall: plants, pipes, roofs you walk under, things that hang */
const EASY = /^downpipe|^dish|^wallac|^backdoor|^boards|^rug|^picture|^plinth|canopy|parasol|umbrella|sunshade|shelter|gazebo|tent|tree|hedge|shrub|fynbos|succulent|thicket|reeds|creeper|vine|poster|washing-line|veranda|gate|pool|court|driveway|^nature|^V\d|^G\d|^GT\d/;
/* the ground a thing covers. b: its model's box. Only a wall is ever stretched to fit (q[8]) */
export function foot(q, b) { const s = Math.sin(q[4]), c = Math.cos(q[4]), e = q[7] ? q[8] || 1 : 1, mx = (b[0] + b[3]) / 2 * e, mz = (b[2] + b[5]) / 2; return { q, x: q[1] + mx * c + mz * s, z: q[3] - mx * s + mz * c, s, c, w: (b[3] - b[0]) / 2 * e, d: (b[5] - b[2]) / 2, y0: q[2] + b[1], y1: q[2] + b[4] }; }
/* how far A has to go to be clear of B, as [dx, dz], or null when they do not meet */
export function apart(A, B, room = 0) {
  if (A.y0 > B.y1 - .05 || B.y0 > A.y1 - .05) return null; const dx = A.x - B.x, dz = A.z - B.z; let best = null, m = 1e9;
  for (const [x, z] of [[B.c, -B.s], [B.s, B.c], [A.c, -A.s], [A.s, A.c]]) { const r = o => Math.abs(x * o.c - z * o.s) * o.w + Math.abs(x * o.s + z * o.c) * o.d, on = dx * x + dz * z, g = r(A) + r(B) + room - Math.abs(on); if (g <= 0) return null; if (g < m) { m = g; const k = on < 0 ? -g : g; best = [x * k, z * k]; } }
  return best;
}
/* one wall on top of another: the same line, and most of its length already built */
export function twice(A, B) { const dx = A.x - B.x, dz = A.z - B.z; if (Math.abs(A.s * B.c - A.c * B.s) > .12) return false; const along = Math.abs(dx * B.c - dz * B.s), off = Math.abs(dx * B.s + dz * B.c); return off < .4 && A.w + B.w - along > A.w * 1.2; }
/* box(model) → its box or null; no(x, z): may nothing stand here (a road, a path, a house)? keep(item): somebody is sitting on it or serving at it */
export function* settle(items, box, no = () => false, keep = () => false) {
  const C = 8, key = (x, z) => Math.floor(x / C) * 4096 + Math.floor(z / C), walls = new Map(), scene = new Map(), all = [], stats = { moved: 0, stuck: 0, walls: 0, far: 0 }, gone = new Set(); let n = 0;
  const put = (M, o) => { const k = key(o.x, o.z); (M.get(k) || M.set(k, []).get(k)).push(o); }, near = function* (M, o) { const i = Math.floor(o.x / C), j = Math.floor(o.z / C); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) yield* M.get((i + a) * 4096 + j + b) || []; };
  for (const q of items) { if (++n % 3000 === 0) yield; const b = box(q[0]); if (!b) continue; const o = foot(q, b); if (q[7]) { if (/gate/.test(q[0])) { put(walls, o); continue; } let had = false; for (const p of near(walls, o)) if (!/gate/.test(p.q[0]) && twice(o, p)) { had = true; break; } if (had) { gone.add(q); stats.walls++; } else put(walls, o); continue; } if (q[6] >= 0) (scene.get(q[6]) || scene.set(q[6], []).get(q[6])).push(o); if (b[4] < .25 || o.w > 3.2 || o.d > 3.2 || EASY.test(q[0]) || keep(q)) continue; all.push(o); }
  for (const o of all) {
    if (++n % 400 === 0) yield; const x0 = o.x, z0 = o.z, W = [...near(walls, o)]; let hit = false, clear = false;
    for (let i = 0; i < 6 && !clear; i++) { clear = true; for (const w of W) { const v = apart(o, w); if (!v || !hit && Math.hypot(...v) < TOUCH) continue; const r = apart(o, w, .04) || v; o.x += r[0]; o.z += r[1]; hit = true; clear = false; } }
    if (!hit) continue; const dx = o.x - x0, dz = o.z - z0, d = Math.hypot(dx, dz), on = (x, z) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].some(([a, b]) => no(x + a * o.w * o.c + b * o.d * o.s, z - a * o.w * o.s + b * o.d * o.c));
    if (!clear || d > REACH || on(o.x, o.z) && !on(x0, z0)) { o.x = x0; o.z = z0; stats.stuck++; continue; }
    /* a table takes its cups with it */
    for (const p of scene.get(o.q[6]) || []) if (p !== o && p.y0 > o.y0 + .2 && p.y0 < o.y1 + .1) { const a = p.x - x0, b = p.z - z0; if (Math.abs(a * o.c - b * o.s) < o.w && Math.abs(a * o.s + b * o.c) < o.d) { p.x += dx; p.z += dz; p.q[1] += dx; p.q[3] += dz; } }
    o.q[1] += dx; o.q[3] += dz; stats.moved++; stats.far = Math.max(stats.far, d);
  }
  if (gone.size) { let k = 0; for (const q of items) if (!gone.has(q)) items[k++] = q; items.length = k; } return stats;
}
