// The edge of a harbour: a wall straight down into deep water, a stone kerb you can stand on, bollards, tyres and ladders. And rock armour along any road that runs out to sea on a mole.
// The ground itself is levelled by tools/world/quays.mjs; this draws the line where quay meets berth (sea level) over it.
import * as THREE from 'three';
import { acc, resample, tangent, carriageWidth, toGeometry } from './roads.js';
import { rockMaterial } from './ground.js';
import { Mesh, rng } from '../../../src/film/mesh.js';
import { makeRock } from '../../../src/film/kit/nature.js';

const TOP = 1.96, INLAND = 3.6, BED = -5.2, h1 = (a, b, c) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
/* the quay line of a tile as directed segments with the water on the right: [ax, az, bx, bz]. Only cells that drop from quay level to a deep berth count, so a beach has none. */
export function quayLine(hf) {
  const n = hf.n, h = hf.h, s = hf.step, out = [], L = .05; for (let j = 0; j + 1 < n; j++) for (let i = 0; i + 1 < n; i++) {
    const c = [h[j * n + i], h[j * n + i + 1], h[(j + 1) * n + i + 1], h[(j + 1) * n + i]], hi = Math.max(...c), lo = Math.min(...c); if (hi < 1.5 || lo > -3) continue; const P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], cut = [];
    for (let k = 0; k < 4; k++) { const a = c[k], b = c[(k + 1) % 4]; if ((a > L) === (b > L)) continue; const t = (L - a) / (b - a), p = P[k], q = P[(k + 1) % 4]; cut.push([(p[0] + (q[0] - p[0]) * t) * s, (p[1] + (q[1] - p[1]) * t) * s, a > L]); }
    for (let k = 0; k + 1 < cut.length; k += 2) { const from = cut[k][2] ? cut[k] : cut[k + 1], to = cut[k][2] ? cut[k + 1] : cut[k]; out.push([from[0], from[1], to[0], to[1]]); }
  } return out;
}
const quad = (a, p, c) => { const b = a.p.length / 3; for (const q of p) { a.p.push(...q); a.c.push(c, c * .985, c * .95); } a.i.push(b, b + 1, b + 2, b, b + 2, b + 3); };
const wallM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide }), iron = new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: .6, metalness: .3 }), yellow = new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: .7 }), rock = rockMaterial(); for (const m of [wallM, iron, yellow, rock]) m.userData.shared = true;
const share = g => (g.userData.shared = true, g), bollardG = share(new THREE.LatheGeometry([[0, 0], [.26, 0], [.24, .06], [.15, .12], [.14, .3], [.25, .4], [.24, .48], [0, .52]].map(p => new THREE.Vector2(...p)), 9)), tyreG = share(new THREE.TorusGeometry(.42, .16, 6, 12)), ladderG = share(new THREE.BoxGeometry(.5, 3.2, .08)), rockG=share(moleRock());
/** Film's original weathered stone silhouette, at a bounded 80 triangles.
 * Keep it inside the old unit radius, since the mapped instance placement
 * and clearance were authored against the previous dodecahedral envelope.
 * Existing film quality is unchanged; no GLB, async asset load or new draw.
 */
export function moleRock(){
  const m=new Mesh();makeRock(m,{size:1.4,material:'rock'},rng(307),1);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(m.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(m.nrm,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(m.pos.length).fill(1),3));
  g.computeBoundingBox();const mid=g.boundingBox.getCenter(new THREE.Vector3());g.translate(-mid.x,-mid.y,-mid.z);g.computeBoundingSphere();
  const sphere=g.boundingSphere,rad=sphere.radius+sphere.center.length();g.scale(1/rad,1/rad,1/rad);g.computeBoundingBox();g.computeBoundingSphere();return g;
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
function many(geo, mat, list, kind, shadow) { if (!list.length) return null; const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, y, z, rx, ry, rz, sx, sy, sz], i) => m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(sx, sy ?? sx, sz ?? sx)))); m.userData.kind = kind; m.castShadow = m.receiveShadow = !!shadow; m.computeBoundingSphere(); return m; }

export function* quays(t, decks, clear) {
  const d = t.data, hf = t.hf, out = []; if (d.quay) {
    const a = acc(), top = acc(), bollards = [], tyres = [], ladders = []; let k = 0, n = 0;
    for (const [ax, az, bx, bz] of quayLine(hf)) { const L = Math.hypot(bx - ax, bz - az); if (L < .05) continue; const ux = (bx - ax) / L, uz = (bz - az) / L, wx = uz, wz = -ux, e = .12;   // w: out over the water
      const A = [ax - ux * e, az - uz * e], B = [bx + ux * e, bz + uz * e], P = (p, o, y) => [p[0] + wx * o, y, p[1] + wz * o], c = .5 + .05 * h1(Math.round(ax), Math.round(az), 1);
      quad(a, [P(A, .5, BED), P(B, .5, BED), P(B, .5, TOP), P(A, .5, TOP)], c * .82); quad(a, [P(A, .5, -1), P(B, .5, -1), P(B, .53, .55), P(A, .53, .55)], .2);   // weed and tide mark
      quad(top, [P(A, .5, TOP), P(B, .5, TOP), P(B, -.1, TOP), P(A, -.1, TOP)], .7); quad(top, [P(A, -.1, TOP - .01), P(B, -.1, TOP - .01), P(B, -INLAND, TOP - .02), P(A, -INLAND, TOP - .02)], c);
      const mx = (ax + bx) / 2, mz = (az + bz) / 2, yaw = Math.atan2(wx, wz); if (L > 3 && (!clear || clear(mx, mz))) { if (++k % 3 === 0) bollards.push([mx - wx * .35, TOP, mz - wz * .35, 0, 0, 0, 1]); if (k % 2 === 0) tyres.push([mx + wx * .68, .75, mz + wz * .68, 0, yaw, 0, 1]); if (k % 17 === 5) ladders.push([mx + ux * 1.4 + wx * .58, .4, mz + uz * 1.4 + wz * .58, 0, yaw, 0, 1]); }
      if (++n % 120 === 0) yield;
    }
    for (const [g, up] of [[a, 0], [top, 1]]) if (g.i.length) { if (up) decks?.add(g, 0, { id: 'quay' }); const m = new THREE.Mesh(toGeometry(g), wallM); m.receiveShadow = true; m.userData.kind = 'quay'; out.push(m); }
    out.push(many(bollardG, iron, bollards, 'quay', true), many(tyreG, iron, tyres, 'quay'), many(ladderG, yellow, ladders, 'quay')); yield;
  }
  const rocks = []; for (const r of d.roads) { if (!r.mole) continue; const p = []; for (let i = 0; i < r.p.length; i += 2) p.push([r.p[i] / 10, r.p[i + 1] / 10]); const l = resample(p, 5), hw = carriageWidth(r) / 2; if (l.length !== r.deck.length) continue;
    for (let i = 0; i < l.length; i++) { const [tx, tz] = tangent(l, i), y = r.deck[i] / 100; for (const side of [-1, 1]) for (let q = 0; q < 6; q++) { const R = k => h1(Math.round(l[i][0] * 10) + q, Math.round(l[i][1] * 10) * side, k), o = side * (hw + 1 + q * .85 + R(1) * .7), al = (R(2) - .5) * 5, x = l[i][0] - tz * o + tx * al, z = l[i][1] + tx * o + tz * al; if (hf.at(x, z) > y - 1.1) continue; const s = .75 + R(3) * .75; rocks.push([x, y - .75 - q * .62 - R(4) * .3, z, R(5) * 6, R(6) * 6, R(7) * 6, s, s * .8, s * 1.15]); } } }
  if (rocks.length) out.push(many(rockG, rock, rocks, 'mole', true)); return out.filter(Boolean);
}
