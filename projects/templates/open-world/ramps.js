import * as THREE from 'three';
/* Stunt ramps you can put on the road. A ramp is a height field over a rectangle (low end on the ground, kicker curve to a lip), so cars and people drive straight up it
   through the same groundAt() as everything else; the Car launches when the ground drops away at the lip. */
const LEN = 10, WID = 5, HGT = 2.3, MAX = 12;
export class Ramps {
  constructor(world) {
    this.world = world; this.list = []; this.group = new THREE.Group(); this.group.name = 'ramps'; world.group.add(this.group);
    const mk = (c, r = .7) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0 });
    this.mats = { top: mk(0x9a9d9f, .9), side: mk(0x74777a, .9), stripe: mk(0xf2c12e, .6) };
  }
  /* surface height (world metres) of one ramp at a point, or null when the point is off it */
  static height(r, x, z) {
    const dx = x - r.x, dz = z - r.z, c = Math.cos(r.yaw), s = Math.sin(r.yaw), along = dx * s + dz * c, side = dx * c - dz * s;
    if (along < 0 || along > LEN || Math.abs(side) > WID / 2) return null;
    const t = along / LEN;
    return r.base + HGT * (t * t * (1.6 - .6 * t)) * (1 - 0.0 * Math.abs(side));   // a gentle kicker: flat run-in, steeper at the lip
  }
  at(x, z, y) {
    let best = null;
    for (const r of this.list) { if (Math.abs(x - r.x) > LEN + 3 || Math.abs(z - r.z) > LEN + 3) continue; const h = Ramps.height(r, x, z); if (h != null && (y == null || h <= y + 1.2) && (best == null || h > best)) best = h; }
    return best;
  }
  add(x, z, yaw, base) {
    if (this.list.length >= MAX) { const old = this.list.shift(); this.group.remove(old.mesh); old.mesh.traverse(n => { if (n.geometry) n.geometry.dispose(); }); }
    const r = { x, z, yaw, base }, g = new THREE.Group(), N = 14, pos = [], idx = [];
    for (let i = 0; i <= N; i++) { const t = i / N, y = HGT * (t * t * (1.6 - .6 * t)), a = t * LEN; for (const sd of [-1, 1]) pos.push(sd * WID / 2, y, a); }
    for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const top = new THREE.BufferGeometry(); top.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); top.setIndex(idx); top.computeVertexNormals();
    g.add(new THREE.Mesh(top, this.mats.top));
    // side walls and the back face, so it reads as a solid wedge
    for (const sd of [-1, 1]) { const p = [], ix = []; for (let i = 0; i <= N; i++) { const t = i / N, y = HGT * (t * t * (1.6 - .6 * t)), a = t * LEN; p.push(sd * WID / 2, y, a, sd * WID / 2, -.2, a); } for (let i = 0; i < N; i++) { const a = i * 2; if (sd > 0) ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); else ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } const gm = new THREE.BufferGeometry(); gm.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gm.setIndex(ix); gm.computeVertexNormals(); g.add(new THREE.Mesh(gm, this.mats.side)); }
    const back = new THREE.Mesh(new THREE.PlaneGeometry(WID, HGT + .2), this.mats.side); back.position.set(0, (HGT - .2) / 2, LEN); g.add(back);
    for (let i = 1; i < 6; i++) { const t = i / 6, y = HGT * (t * t * (1.6 - .6 * t)) + .02, st = new THREE.Mesh(new THREE.BoxGeometry(WID - .3, .03, .35), this.mats.stripe); st.position.set(0, y, t * LEN); st.rotation.x = -Math.atan2(HGT * (2 * 1.6 * t - 3 * .6 * t * t), LEN); g.add(st); }
    g.position.set(x, base, z); g.rotation.y = yaw; g.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
    r.mesh = g; this.group.add(g); this.list.push(r); return r;
  }
  update(origin) { this.group.position.set(-origin.x, 0, -origin.z); }
}
