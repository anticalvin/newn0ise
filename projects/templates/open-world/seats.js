// Sitting down properly. Where the seat of a chair, crate, bench or low wall really is, read from its own shape, and how a body folds onto a seat of that height. Pure, tested in node.
const LOW = .22, HIGH = .62, REACH = .75, TABLE = /domino|display|fruit|flower|folding-table|tailor|vetkoek|drum|counter|cartons/;
/* the highest flat surface of a model you could sit on, at a point in its own metres, or null. g: { p: positions, i: indices } */
export function flatTop(g, x, z, high = HIGH) {
  const p = g.p, I = g.i; let best = null;
  for (let k = 0; k < I.length; k += 3) {
    const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3, ax = p[a] - x, az = p[a + 2] - z, bx = p[b] - x, bz = p[b + 2] - z, cx = p[c] - x, cz = p[c + 2] - z;
    if (ax > 0 && bx > 0 && cx > 0 || ax < 0 && bx < 0 && cx < 0 || az > 0 && bz > 0 && cz > 0 || az < 0 && bz < 0 && cz < 0) continue;
    const D = (bx - ax) * (cz - az) - (bz - az) * (cx - ax); if (Math.abs(D) < 1e-9) continue; const u = (bx * cz - bz * cx) / D, v = (cx * az - cz * ax) / D; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
    const y = p[a + 1] * u + p[b + 1] * v + p[c + 1] * (1 - u - v), lo = Math.min(p[a + 1], p[b + 1], p[c + 1]), hi = Math.max(p[a + 1], p[b + 1], p[c + 1]); if (hi - lo > .12 || y < LOW || y > high) continue; if (best === null || y > best) best = y;
  }
  return best;
}
/* the seat nearest to (x, z) among things [model, x, y, z, yaw]: { x, y, z } with y the top of it, or null. get(name) gives { b, full } */
export function seatAt(things, get, x, z, taken = []) {
  const near = []; for (const q of things) { const m = !q.gone && !TABLE.test(q[0]) && get(q[0]); if (!m) continue; const r = Math.hypot(Math.max(-m.b[0], m.b[3]), Math.max(-m.b[2], m.b[5])); if (m.b[4] > LOW && Math.hypot(q[1] - x, q[3] - z) < r + REACH) near.push([q, m]); } if (!near.length) return null;
  const top = (X, Z) => { let y = null; for (const [q, m] of near) { const s = Math.sin(q[4] || 0), c = Math.cos(q[4] || 0), dx = X - q[1], dz = Z - q[3], h = flatTop(m.full, dx * c - dz * s, dx * s + dz * c, /stool/.test(q[0]) ? .82 : HIGH); if (h !== null && (y === null || q[2] + h > y)) y = q[2] + h; } return y; };
  for (const r of [0, .12, .24, .36, .48, .6, REACH]) for (let k = 0, n = r ? 12 : 1; k < n; k++) {
    const X = x + r * Math.cos(k / n * 6.2832), Z = z + r * Math.sin(k / n * 6.2832), y = taken.some(t => Math.hypot(t.x - X, t.z - Z) < .45) ? null : top(X, Z); if (y === null) continue;
    if ([[.1, 0], [-.1, 0], [0, .1], [0, -.1]].filter(([a, b]) => { const h = top(X + a, Z + b); return h !== null && Math.abs(h - y) < .05; }).length > 2) return { x: X, y, z: Z };
  }
  return null;
}
/* how the legs fold: the hip joint rests just above the seat, the shins hang straight, and the thighs slope so the feet reach the floor. seat: metres above the floor; knee: the height a knee has with the foot flat */
export function fold(seat, thigh = .47, knee = .5) { const hip = Math.max(.18, Math.min(.86, seat)) + .09, a = Math.acos(Math.max(-.45, Math.min(.96, (hip - knee) / thigh))); return { hip, leg: -a, shin: a }; }
