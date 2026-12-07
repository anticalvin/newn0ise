// Pooled combat effects, all instanced so a firefight is a handful of draw calls: ejected shells (they bounce and tink), tracers, blood and spark particles,
// and ring-buffer decals (blood splats on floor and walls, bullet holes) that reuse one geometry. Nothing allocates after construction.
import * as THREE from 'three';

const D = new THREE.Object3D(), Z = new THREE.Matrix4().makeScale(0, 0, 0), UP = new THREE.Vector3(0, 0, 1), NORM_Y = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _c = new THREE.Color();
function splatTexture(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  if (kind === 'hole') { const r = g.createRadialGradient(32, 32, 1, 32, 32, 28); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  else { g.fillStyle = '#fff'; for (let i = 0; i < 18; i++) { const a = Math.random() * 6.28, d = Math.random() * 18, r = 3 + Math.random() * 9; g.beginPath(); g.arc(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, r, 0, 7); g.fill(); } for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28; g.beginPath(); g.arc(32 + Math.cos(a) * 26, 32 + Math.sin(a) * 26, 1.5 + Math.random() * 2, 0, 7); g.fill(); } }
  const t = new THREE.CanvasTexture(c); return t;
}
export class GameFX {
  constructor(scene, opt = {}) {
    this.scene = scene; const q = opt.quality || 'high', S = q === 'low' ? 0.5 : 1; this.q = q; this.group = new THREE.Group(); this.group.name = 'gamefx'; scene.add(this.group); this.onSound = opt.onSound || (() => {});
    // shells
    this.sh = []; const nS = Math.floor(40 * S); this.shMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.9, roughness: 0.3 }), nS); this.shMesh.frustumCulled = false; this.group.add(this.shMesh);
    for (let i = 0; i < nS; i++) { this.sh.push({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), w: new THREE.Vector3(), t: 0, len: 0.03, r0: 0.005, bounced: 0 }); this.shMesh.setMatrixAt(i, Z); this.shMesh.setColorAt(i, _c.set(0xc9a24a)); }
    // tracers
    this.tr = []; const nT = 24; this.trMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, 0.9), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }), nT); this.trMesh.frustumCulled = false; this.group.add(this.trMesh);
    for (let i = 0; i < nT; i++) { this.tr.push({ t: 0, a: new THREE.Vector3(), b: new THREE.Vector3() }); this.trMesh.setMatrixAt(i, Z); }
    // particles (blood, sparks, dust)
    this.pa = []; const nP = Math.floor(120 * S); this.paMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), nP); this.paMesh.frustumCulled = false; this.group.add(this.paMesh);
    for (let i = 0; i < nP; i++) { this.pa.push({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0, life: 1, s: 0.03, g: 9, spark: false }); this.paMesh.setMatrixAt(i, Z); this.paMesh.setColorAt(i, _c.set(0x700)); }
    // decals
    const dg = new THREE.PlaneGeometry(1, 1);
    const mk = (n, kind, color) => { const m = new THREE.InstancedMesh(dg, new THREE.MeshBasicMaterial({ color, alphaMap: splatTexture(kind), transparent: true, opacity: kind === 'hole' ? 0.85 : 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), n); m.frustumCulled = false; for (let i = 0; i < n; i++) m.setMatrixAt(i, Z); m.userData.n = 0; m.userData.cap = n; this.group.add(m); return m; };
    this.blood = mk(Math.floor(72 * S), 'splat', 0x4a0606); this.holes = mk(Math.floor(56 * S), 'hole', 0x0a0a0a);
    this.counts = { decals: 0, shells: 0, particles: 0 }; this.tink = 0;
  }
  shell(pos, vel, spec) { const s = this.sh.find(x => !x.on) || this.sh[0]; s.on = true; s.p.copy(pos); s.v.copy(vel); s.w.set((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30); s.r.set(Math.random() * 6, Math.random() * 6, 0); s.t = 0; s.len = spec.len; s.r0 = spec.r; s.bounced = 0; this.shMesh.setColorAt(this.sh.indexOf(s), _c.set(spec.color)); if (this.shMesh.instanceColor) this.shMesh.instanceColor.needsUpdate = true; this.counts.shells++; }
  tracer(a, b) { const t = this.tr.find(x => x.t <= 0) || this.tr[0]; t.t = 0.07; t.a.copy(a); t.b.copy(b); }
  burst(pos, dir, n, o = {}) {
    const spark = !!o.spark; let made = 0; for (let k = 0; k < this.pa.length && made < n; k++) { const p = this.pa[k]; if (p.on) continue; made++; p.on = true; p.p.copy(pos); const sp = (o.speed || 3) * (0.4 + Math.random() * 0.9); p.v.set((Math.random() - 0.5) * (o.spread ?? 1.2), Math.random() * (o.up ?? 1) , (Math.random() - 0.5) * (o.spread ?? 1.2)).addScaledVector(dir, sp); p.life = p.t = (o.life || 0.7) * (0.5 + Math.random()); p.s = (o.size || 0.03) * (0.6 + Math.random() * 0.8); p.g = spark ? 4 : 9; p.spark = spark; this.paMesh.setColorAt(k, spark ? _c.setRGB(3, 2, 0.8) : _c.setRGB(0.28 + Math.random() * 0.14, 0.01, 0.01)); }
    if (this.paMesh.instanceColor) this.paMesh.instanceColor.needsUpdate = true; this.counts.particles += made;
  }
  decal(kind, pos, normal, size = 0.4, roll = Math.random() * 6.28) {
    const m = kind === 'hole' ? this.holes : this.blood, i = m.userData.n++ % m.userData.cap; _q.setFromUnitVectors(UP, normal); D.position.copy(pos).addScaledVector(normal, 0.012 + (i % 5) * 0.0015); D.quaternion.copy(_q); D.rotateZ(roll); D.scale.setScalar(size); D.updateMatrix(); m.setMatrixAt(i, D.matrix); m.instanceMatrix.needsUpdate = true; this.counts.decals = Math.min(this.blood.userData.n, this.blood.userData.cap) + Math.min(this.holes.userData.n, this.holes.userData.cap);
  }
  update(dt, floorY = 0, listenerAudio = null) {
    let dirtyS = false;
    for (let i = 0; i < this.sh.length; i++) {
      const s = this.sh[i]; if (!s.on) continue; s.t += dt; s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); s.r.addScaledVector(s.w, dt);
      if (s.p.y < floorY + 0.01 && s.v.y < 0) { s.p.y = floorY + 0.01; s.bounced++; if (s.bounced < 3) { s.v.y *= -0.35; s.v.x *= 0.5; s.v.z *= 0.5; s.w.multiplyScalar(0.5); if (s.bounced === 1) this.onSound('shell', s.p); } else { s.v.set(0, 0, 0); s.w.set(0, 0, 0); } }
      if (s.t > 3) { s.on = false; this.shMesh.setMatrixAt(i, Z); dirtyS = true; continue; }
      D.position.copy(s.p); D.rotation.set(s.r.x, s.r.y, s.r.z); D.scale.set(s.r0 * 2, s.r0 * 2, s.len); D.updateMatrix(); this.shMesh.setMatrixAt(i, D.matrix); dirtyS = true;
    }
    if (dirtyS) this.shMesh.instanceMatrix.needsUpdate = true;
    let dt2 = false; for (let i = 0; i < this.tr.length; i++) { const t = this.tr[i]; if (t.t <= 0) continue; t.t -= dt; if (t.t <= 0) { this.trMesh.setMatrixAt(i, Z); dt2 = true; continue; } _v.subVectors(t.b, t.a); const L = _v.length(); D.position.copy(t.a).addScaledVector(_v, 0.5); D.quaternion.setFromUnitVectors(UP, _v.normalize()); D.scale.set(0.012, 0.012, L); D.updateMatrix(); this.trMesh.setMatrixAt(i, D.matrix); dt2 = true; } if (dt2) this.trMesh.instanceMatrix.needsUpdate = true;
    let dp = false; for (let i = 0; i < this.pa.length; i++) {
      const p = this.pa[i]; if (!p.on) continue; p.t -= dt; if (p.t <= 0) { p.on = false; this.paMesh.setMatrixAt(i, Z); dp = true; continue; }
      p.v.y -= p.g * dt; p.p.addScaledVector(p.v, dt); if (p.p.y < floorY + 0.02) { if (!p.spark && p.v.y < 0 && p.t > 0.1) this.decal('splat', _v.set(p.p.x, floorY, p.p.z), NORM_Y, 0.12 + Math.random() * 0.14); p.on = false; this.paMesh.setMatrixAt(i, Z); dp = true; continue; }
      const k = p.s * (p.spark ? p.t / p.life : 1); D.position.copy(p.p); D.rotation.set(0, 0, 0); D.scale.setScalar(Math.max(0.002, k)); D.updateMatrix(); this.paMesh.setMatrixAt(i, D.matrix); dp = true;
    } if (dp) this.paMesh.instanceMatrix.needsUpdate = true;
  }
  clear() { for (const s of this.sh) s.on = false; for (const p of this.pa) p.on = false; for (const t of this.tr) t.t = 0; for (const m of [this.blood, this.holes]) { m.userData.n = 0; for (let i = 0; i < m.userData.cap; i++) m.setMatrixAt(i, Z); m.instanceMatrix.needsUpdate = true; } for (let i = 0; i < this.sh.length; i++) this.shMesh.setMatrixAt(i, Z); for (let i = 0; i < this.pa.length; i++) this.paMesh.setMatrixAt(i, Z); this.counts = { decals: 0, shells: 0, particles: 0 }; }
  dispose() { this.scene.remove(this.group); this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.alphaMap) o.material.alphaMap.dispose(); o.material.dispose(); } }); }
}
