// Church towers. Which buildings are churches, and where they stand, is mapped (OpenStreetMap); nobody mapped what most of them look like, so the towers are designed, not surveyed.
// Three kinds: a white country tower with a spire, a square stone tower, and an open bell arch. Cathedrals, landmarks and buildings with mapped parts are left alone.
import * as THREE from 'three';
import { h1, kit } from './stalls.js';

const T = 1000, WHITE = 0xf6f3ea;
/* the towers of one square: [x, z, yaw (out of the front wall), width, height the shaft must clear, kind, colour]. road(x, z): metres to the nearest street, or null. */
export function plan(d, inside, road = () => null, skip = () => false) {
  const out = []; for (const b of d.buildings || []) {
    if (!/^(church|chapel)$/.test(b.k) || b.mh || b.parts?.length || skip(b.id)) continue; const id = b.id % 1000003; if (h1(id, 251) > .8) continue;
    const p = b.p, n = p.length / 2; let L = 0, ux = 1, uz = 0, A = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = (p[j * 2] - p[i * 2]) / 10, dz = (p[j * 2 + 1] - p[i * 2 + 1]) / 10, l = Math.hypot(dx, dz); A += (p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]) / 200; if (l > L) { L = l; ux = dx / l; uz = dz / l; } } A = Math.abs(A); if (A < 80 || A > 1400) continue;
    let a0 = 1e9, a1 = -1e9, c0 = 1e9, c1 = -1e9; for (let i = 0; i < n; i++) { const x = p[i * 2] / 10, z = p[i * 2 + 1] / 10, a = x * ux + z * uz, c = z * ux - x * uz; a0 = Math.min(a0, a); a1 = Math.max(a1, a); c0 = Math.min(c0, c); c1 = Math.max(c1, c); }
    if (a1 - a0 < c1 - c0) { [ux, uz] = [-uz, ux]; [a0, a1, c0, c1] = [c0, c1, -a1, -a0]; } const wide = c1 - c0; if (wide < 6) continue; const w = Math.max(2.6, Math.min(5, wide * .32)), c = (c0 + c1) / 2, ends = [];
    for (const s of [-1, 1]) { const a = (s > 0 ? a1 : a0) - s * (w / 2 - .5), x = a * ux - c * uz, z = a * uz + c * ux; if (x < 1 || z < 1 || x > T - 1 || z > T - 1 || inside(x, z) !== b.id || inside(x + s * ux * (w / 2 + 1), z + s * uz * (w / 2 + 1)) != null) continue; const r = road(x + s * ux * 6, z + s * uz * 6); ends.push([r ?? 60 + h1(id, 257, s), x, z, Math.atan2(s * ux, s * uz)]); }
    if (!ends.length) continue; ends.sort((q, r) => q[0] - r[0]); const e = ends[0], q = h1(id, 263), kind = w < 3 ? 2 : d.country ? (q < .72 ? 0 : q < .84 ? 1 : 2) : q < .42 ? 1 : q < .8 ? 0 : 2; out.push([e[1], e[2], e[3], w, b.h + 3.6, kind, b.col || null]);
  } return out;
}
/* modelled 4 m wide with the shaft 11 m high, front to +z */
function model(kind) {
  const k = kit(), slate = 0x50585f, dark = 0x2b2f33, cross = (y, h, c) => { k.box(0, y + h / 2, 0, .13, h, .13, c); k.box(0, y + h * .68, 0, h * .52, .13, .13, c); }, cone = (y, r, h) => { const g = new THREE.CylinderGeometry(.02, r, h, 4, 1, true).rotateY(Math.PI / 4).translate(0, y + h / 2, 0).toNonIndexed(); g.computeVertexNormals(); k.add(g, slate); };
  const door = () => { k.box(0, 1.3, 2.02, 1.5, 2.7, .08, 0x5a3b28); k.box(0, 2.78, 2.03, 1.9, .22, .14, 0xd9d3c4); k.box(0, .1, 2.6, 2.6, .24, 1.3, 0x9a948a); };
  if (kind === 2) { door(); k.box(0, 4.5, 0, 4, 13, 4, 0xffffff); k.box(0, 11.1, 0, 4.3, .3, 4.3, 0xffffff); for (const s of [-1, 1]) k.box(s * 1.35, 13, 0, .75, 3.6, 1.1, 0xffffff); k.box(0, 15, 0, 3.6, .6, 1.2, 0xffffff); k.box(0, 15.5, 0, 2.2, .5, 1.1, 0xffffff); k.cyl(0, 13.5, 0, .42, .8, 0x9a7b3e); k.cyl(0, 13.05, 0, .55, .14, 0x9a7b3e); k.box(0, 14.3, 0, .1, .9, .1, dark); cross(15.7, 1.7, dark); return k.done(); }
  door(); k.box(0, 4.5, 0, 4, 13, 4, 0xffffff); k.box(0, 11.1, 0, 4.4, .32, 4.4, 0xffffff); k.box(0, 6.6, 2.02, .8, 2.2, .06, dark); for (const s of [-1, 1]) k.box(s * 2.02, 7.2, 0, .06, 2, .7, dark);
  k.box(0, 12.9, 0, 3.6, 3.4, 3.6, 0xffffff); for (const [x, z] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { k.box(x * 1.8, 12.9, z * 1.8, x ? .08 : 1.3, 2.1, z ? .08 : 1.3, dark); for (let i = 0; i < 5; i++) k.box(x * 1.83, 12.1 + i * .4, z * 1.83, x ? .1 : 1.3, .1, z ? .1 : 1.3, 0xcfc9ba); }
  k.box(0, 14.75, 0, 4.1, .3, 4.1, 0xffffff);
  if (kind === 0) { cone(14.85, 2.85, 6.6); cross(21.2, 1.7, dark); } else { for (const x of [-1.6, 0, 1.6]) for (const z of [-1.6, 0, 1.6]) if (x || z) k.box(x, 15.3, z, .85, .9, .85, 0xffffff); cone(14.9, 1.9, 1.7); cross(16.5, 1.5, dark); }
  return k.done();
}
const G = [], geo = k => G[k] ||= model(k);
export class Steeples {
  constructor(world) { this.w = world; this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, side: THREE.DoubleSide }); }
  build(t, H) {
    const w = this.w, l = plan(t.data, (x, z) => w.bi.inside(x + t.ox, z + t.oz)?.id ?? null, (x, z) => w.graph?.nearest?.(x + t.ox, z + t.oz, 40, true)?.d ?? null, id => !!w.landmarks?.has?.(id)); t.steeples = l.length; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
    for (let k = 0; k < 3; k++) { const q = l.filter(o => o[5] === k); if (!q.length) continue; const m = new THREE.InstancedMesh(geo(k), this.mat, q.length); m.name = 'steeples'; m.userData.shared = true; m.castShadow = m.receiveShadow = true;
      q.forEach(([x, z, yaw, wd, up, , col], i) => { m.setMatrixAt(i, M.compose(V.set(x, H(x, z), z), Q.setFromAxisAngle(Y, yaw), S.set(wd / 4, Math.max(.75, up / 11), wd / 4))); m.setColorAt(i, C.set(k === 1 ? 0xcbb795 : col || WHITE)); }); m.computeBoundingSphere(); t.props.add(m); }
  }
}
