// A genuinely draped clock. All layers share one continuous deformation and a matching
// polar rim boundary, so no coarse cylinder cap cuts through a finer bent dial.
import * as THREE from 'three';
const TAU = Math.PI * 2;
const point = (r, angle, y) => [Math.cos(angle) * r, y, -Math.sin(angle) * r];
export function clockDeformation(radius, direction) {
  const l = Math.hypot(direction[0], direction[1]) || 1, x = direction[0] / l, z = direction[1] / l, edge = Math.max(0, direction[2] || 0);
  return ([px, y, pz]) => {
    const o = Math.max(0, px * x + pz * z - edge), k = o / radius;
    // Tangent-continuous at the support edge; compress and suspend only the overhanging part.
    const tuck = radius * 0.48 * k * k / (1 + k * 0.45);
    return [px - x * tuck, y - radius * 1.65 * k * k, pz - z * tuck];
  };
}
function mesh(pos, idx, deform, flip = false) {
  const p = pos.flatMap(deform), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const ix = flip ? idx.flatMap((a, i) => i % 3 === 0 ? [a, idx[i + 2], idx[i + 1]] : []) : idx;
  g.setIndex(ix); g.computeVertexNormals(); return g;
}
function polar(profile, deform, seg = 80, flip = false) {
  const pos = [], idx = [], rings = [];
  for (const [r, y] of profile) {
    if (r < 1e-9) { rings.push([pos.length]); pos.push([0, y, 0]); }
    else { const ring = []; for (let i = 0; i < seg; i++) { ring.push(pos.length); pos.push(point(r, TAU * i / seg, y)); } rings.push(ring); }
  }
  for (let j = 1; j < rings.length; j++) {
    const a = rings[j - 1], b = rings[j];
    for (let i = 0; i < seg; i++) { const k = (i + 1) % seg;
      if (a.length === 1) idx.push(a[0], b[i], b[k]);
      else if (b.length === 1) idx.push(a[i], b[0], a[k]);
      else idx.push(a[i], b[i], b[k], a[i], b[k], a[k]);
    }
  }
  return mesh(pos, idx, deform, flip);
}
// Each pointer is a taper with enough longitudinal sections to follow the curved dial.
// Its two thickness surfaces have distinct offsets: no co-planar hands or dial.
function pointer(radius, angle, start, end, width, y, height, deform, sections = 20) {
  const pos = [], idx = [], rotate = (u, v, h) => [Math.sin(angle) * v + Math.cos(angle) * u, h, -Math.cos(angle) * v + Math.sin(angle) * u];
  for (let i = 0; i <= sections; i++) {
    const t = i / sections, v = radius * (start + (end - start) * t), w = radius * width * (1 - 0.82 * t);
    pos.push(rotate(-w, v, y), rotate(w, v, y), rotate(w, v, y + height), rotate(-w, v, y + height));
  }
  for (let i = 0; i < sections; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + (j + 1) % 4, c = (i + 1) * 4 + (j + 1) % 4, d = (i + 1) * 4 + j; idx.push(a, b, c, a, c, d); }
  idx.push(0, 3, 2, 0, 2, 1); const e = sections * 4; idx.push(e, e + 1, e + 2, e, e + 2, e + 3);
  return mesh(pos, idx, deform, true);
}
export function softClockParts(r, drape) {
  const d = clockDeformation(r, drape), part = (name, color, geometry) => ({ name, color, geometry }), R = (x, y) => [r * x, r * y];
  const parts = [
    part('dial', '#fff4dc', polar(Array.from({length:15},(_,i)=>R(.86 * i / 14,.045)),d)),
    part('trim', '#e6b93a', polar([R(.86,.045),R(.90,.071),R(.96,.069),R(1,.037)],d)),
    part('case', '#a97934', polar([R(1,.037),R(1,-.014),R(.96,-.03),R(0,-.03)],d)),
  ];
  for(let i=0;i<12;i++)parts.push(part('marker'+i,'#17101c',pointer(r,i/12*TAU,.70,.81,.025,r*.054,r*.009,d,6)));
  parts.push(part('hour','#17101c',pointer(r,2.9,-.055,.50,.042,r*.071,r*.014,d)));
  parts.push(part('minute','#17101c',pointer(r,6.1,-.07,.72,.027,r*.095,r*.012,d)));
  parts.push(part('hub','#e6b93a',polar([R(0,.125),R(.045,.125),R(.055,.116),R(.055,.061)],d,32)));
  return parts;
}
export function softClock(b, at, r, rot, drape) {
  for (const p of softClockParts(r,drape)) { b.add(p.geometry,p.color,{at,rot,flat:false,low:p.color}); p.geometry.dispose(); }
}
