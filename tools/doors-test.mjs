// The entrance wall counts its floors from the street: on a slope its base is the ground at the door, not the highest ground under the building.
import assert from 'node:assert/strict';
import { buildGeometry } from '../projects/templates/open-world/buildings.js';
const H = (x, z) => 0.3 * z;                                   // a 17% slope running along z
// 30 m x 10 m building, long edges along x at z=100 and z=110; the longest edge (entrance) is the one listed first
const p = [0, 1000, 300, 1000, 300, 1100, 0, 1100];
const tile = { tx: 0, tz: 0, size: 1000, buildings: [{ id: 1, p, h: 12, k: 'yes' }], areas: [], roads: [] };
const r = buildGeometry(tile, H, () => true, {}); assert.ok(r && r.geometry, 'built');
const base = r.geometry.attributes.aBase, pos = r.geometry.attributes.position; const bases = new Set(); for (let i = 0; i < base.count; i++) bases.add(+base.getX(i).toFixed(3));
const gmax = H(0, 110), gdoor = H(15, 100);
assert.ok(bases.has(+gdoor.toFixed(3)) || [...bases].some(b => b < gmax - 1), 'the entrance wall starts below the uphill ground: ' + [...bases]);
console.log('doors ok', [...bases], { gmax, gdoor });
