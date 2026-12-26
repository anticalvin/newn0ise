// A mapped building can come in parts: a tower, a lift house, a lower wing. Only the parts are drawn, and where the map has none the building was a hole you could see the street through, though you walked into its outline.
// Here the outline itself is added as one more part, just inside the rest and no higher than the lowest of them, so there is always a building where the map says there is one. A street that runs through it is cut out afterwards (crossings.js).
import { inset } from './buildings.js';

const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const N = 16;
/* how much of the outline has a part standing on the ground: 0..1 */
export function covered(b) {
  const p = b.p; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, n = 0, g = 0; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = x0 + (i + .5) / N * (x1 - x0), z = z0 + (j + .5) / N * (z1 - z0); if (!inside(p, x, z)) continue; n++; if (b.parts.some(q => !q.mh && inside(q.p, x, z))) g++; } return n ? g / n : 1;
}
export function whole(tile) {
  for (const b of tile.buildings || []) {
    if (!b.parts?.length || b.mh || /^(roof|carport)$/.test(b.k) || b.parts.some(q => q.fill) || covered(b) > .97) continue;
    const tops = b.parts.map(q => q.mh || q.h).filter(h => h > 2), h = Math.min(b.h || 1e9, ...tops) - .06; if (!(h > 2 && h < 1e8)) continue;
    const xs = [], zs = []; let A = 0; const p = b.p, n = p.length; for (let i = 0; i < n; i += 2) { xs.push(p[i]); zs.push(p[i + 1]); A += p[i] * p[(i + 3) % n] - p[(i + 2) % n] * p[i + 1]; } const [X, Z] = inset(xs, zs, .7, A > 0 ? 1 : -1);
    b.parts = [...b.parts, { id: b.id, p: X.flatMap((x, i) => [x, Z[i]]), h: +h.toFixed(2), hs: 'filled in', fill: true }];
  } return tile;
}
