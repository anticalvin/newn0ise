// The road mesh of a small made-up junction: every surface says what it is made of, so the shader can dress it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { roadGeometries, toGeometry, FINISH } from '../projects/templates/open-world/roads.js';

const road = (id, c, p, more = {}) => ({ id, c, p, ...more });
const tile = (more = {}) => ({ roads: [
  road(1, 'primary', [0, 5000, 5000, 5000], { lanes: '4' }), road(2, 'primary', [5000, 5000, 10000, 5000], { lanes: '4' }),
  road(3, 'residential', [5000, 5000, 5000, 10000]), road(4, 'residential', [5000, 0, 5000, 5000], more) ], buildings: [], ends: [] });
const kinds = g => { const a = g.attributes.aRoad, n = {}; for (let i = 0; i < a.count; i++) n[a.getZ(i)] = (n[a.getZ(i)] || 0) + 1; return n; };

test('tar, pavement and paint are each marked, and every number is finite', () => {
  const out = roadGeometries(tile(), () => 10, new Set());
  for (const k of ['major', 'minor']) { const g = toGeometry(out[k]); assert.ok(g, k); assert.equal(g.attributes.aRoad.count, g.attributes.position.count);
    for (const n of ['position', 'aRoad', 'color']) assert.ok(g.attributes[n].array.every(Number.isFinite), k + ' ' + n);
    const n = kinds(g); assert.ok(n[FINISH.tar] && n[FINISH.paint] && n[FINISH.paver], k + ' ' + JSON.stringify(n)); }
});
test('a dirt road is gravel', () => { const n = kinds(toGeometry(roadGeometries(tile({ dirt: true }), () => 10, new Set()).minor)); assert.ok(n[FINISH.gravel]); });
test('every triangle of paint and tar faces up', () => {
  const g = toGeometry(roadGeometries(tile(), () => 10, new Set()).minor), p = g.attributes.position, k = g.attributes.aRoad, i = g.index.array; let down = 0;
  for (let t = 0; t < i.length; t += 3) { const [a, b, c] = [i[t], i[t + 1], i[t + 2]]; if (k.getZ(a) !== FINISH.paint && k.getZ(a) !== FINISH.paver) continue; const y = (p.getZ(b) - p.getZ(a)) * (p.getX(c) - p.getX(a)) - (p.getX(b) - p.getX(a)) * (p.getZ(c) - p.getZ(a)); if (y < -1e-6) down++; }
  assert.equal(down, 0);
});
