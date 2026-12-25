// Dust and sand thrown up on loose ground: behind your car on gravel, sand and veld, behind other cars on dirt roads, and under spinning or sliding tyres on tar.
// One pool of soft puffs in one draw call. They take the colour of the ground they came from and the light of the hour, spread, drift with the wind and settle.
import * as THREE from 'three';
const N = 260, GROUND = { Sand: [.90, .84, .72], Gravel: [.76, .68, .57], 'Off-road': [.70, .63, .52], Road: [.70, .70, .71], Water: [.82, .88, .90] };
/* how much a car raises: [puffs per second, opacity]. Pure, so node can test it. */
export function raise(ground, speed, slip, wet) {
  const v = Math.abs(speed), dry = Math.max(0, 1 - wet * 1.6); if (ground === 'Road') return slip > .22 && v > 6 ? [26 + 34 * Math.min(1, slip * 2), (.12 + .3 * Math.min(1, slip * 1.6)) * dry] : [0, 0];
  if (ground === 'Water') return v > 1.2 ? [Math.min(60, 12 + v * 7), Math.min(.5, .16 + v * .05)] : [0, 0];
  if (v < 3) return [0, 0]; const k = ground === 'Sand' ? 1.15 : ground === 'Gravel' ? 1 : .75; return [Math.min(70, v * 3.2 * k + slip * 40), Math.min(.6, .2 + v * .024) * k * dry];
}
export class Dust {
  constructor(world) { this.w = world; this.P = Array.from({ length: N }, () => ({ l: 0 })); this.i = 0; this.owed = 0; this.seed = 1; }
  make() {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = N;
    this.at = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.ink = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.turn = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); g.setAttribute('at', this.at); g.setAttribute('ink', this.ink); g.setAttribute('turn', this.turn);
    this.U = { uLight: { value: new THREE.Vector3(1, 1, 1) } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.U, vertexShader: `attribute vec4 at, ink; attribute float turn; varying vec2 vP; varying vec4 vInk; varying float vS;
      void main(){ vP = position.xy; vInk = ink; vS = turn; vec4 p = modelViewMatrix * vec4(at.xyz, 1.); float c = cos(turn), s = sin(turn); p.xy += mat2(c, s, -s, c) * position.xy * at.w; vInk.a *= smoothstep(.6, 3., -p.z); gl_Position = projectionMatrix * p; }`, fragmentShader: `uniform vec3 uLight; varying vec2 vP; varying vec4 vInk; varying float vS;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
      void main(){ vec2 q = vP * 1.7 + vS * 7.; float c = n(q) * .6 + n(q * 2.3) * .4, a = smoothstep(1., .15, length(vP) + (c - .5) * .7) * vInk.a; if (a < .004) discard; gl_FragColor = vec4(vInk.rgb * uLight * (.82 + .3 * c), a); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.w.a.scene.add(this.mesh);
  }
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  puff(x, y, z, yaw, v, W, back, ground, a) {
    const p = this.P[this.i = (this.i + 1) % N], s = this.rnd() > .5 ? 1 : -1, c = Math.cos(yaw), q = Math.sin(yaw), r = () => this.rnd() - .5;
    p.x = x + c * W * s - q * back + r() * .3; p.z = z - q * W * s - c * back + r() * .3; p.y = y + .15; p.vx = q * v * .16 + c * s * .7 + r() * 1.1; p.vz = c * v * .16 - q * s * .7 + r() * 1.1; p.vy = .5 + this.rnd() * .7 + Math.min(.9, Math.abs(v) * .03);
    p.T = p.l = 1.5 + this.rnd() * 1.6; p.a = a * (.6 + this.rnd() * .6); p.g = GROUND[ground] || GROUND['Off-road']; if (ground === 'Water') { p.T = p.l = .5 + this.rnd() * .5; p.vy += 1.4; } p.r0 = .3 + this.rnd() * .25; p.r1 = 1.6 + Math.min(2.6, Math.abs(v) * .1) + this.rnd(); p.o = this.rnd() * 6.28; p.t = r() * .7;
  }
  update(dt) {
    const w = this.w, wet = w.a.weather.wet || 0, c = w.car; let live = 0;
    if (w.driving && c && !c.air) { const g = c.terrain || 'Road', [rate, a] = raise(g, c.speed, c.slip || 0, wet); this.owed = Math.min(6, this.owed + rate * dt); while (this.owed >= 1) { this.owed--; if (a > .01) this.puff(c.x, c.y, c.z, c.yaw, c.speed, c.bike ? .05 : .72, c.bike ? .7 : 1.35, g, a); } }
    if (wet < .5) { let n = 0; for (const o of w.sim.actors.values()) { if (o.kind !== 'car' || o.tier === 'far' || n > 5) continue; const v = o.v ?? o.speed ?? 0, r = o.edge?.r; if (v < 4 || !r || !(r.c === 'track' || r.dirt || /gravel|unpaved|dirt|ground|sand/.test(r.surface || ''))) continue; n++; if (this.rnd() < v * 1.6 * dt) this.puff(o.x, o.y ?? w.groundAt(o.x, o.z), o.z, o.yaw, v, .7, 1.7, 'Gravel', .26 * (1 - wet)); } }
    for (const p of this.P) if (p.l > 0) live++; if (!live && !this.mesh) return; if (!this.mesh) this.make(); this.mesh.visible = live > 0; if (!live) return;
    const e = w.a.env, d = e.day, up = e.shared.uSun.value.y, gold = Math.exp(-((up / .24) ** 2)) * d, L = this.U.uLight.value.set(.05 + .82 * d + .35 * gold, .055 + .8 * d + .06 * gold, .075 + .78 * d - .18 * gold), blow = (e.p.wind || 0) * 1.6, ox = w.origin.x, oz = w.origin.z; void L;
    this.P.forEach((p, i) => { if (p.l <= 0) { this.ink.setW(i, 0); this.at.setW(i, 0); return; } p.l -= dt; const u = 1 - Math.max(0, p.l) / p.T, k = Math.exp(-1.5 * dt); p.vx = (p.vx - blow) * k + blow; p.vz *= k; p.vy = p.vy * k - (p.g === GROUND.Water ? 7 : .04) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.o += p.t * dt;
      this.at.setXYZW(i, p.x - ox, p.y, p.z - oz, p.r0 + (p.r1 - p.r0) * Math.sqrt(u)); this.ink.setXYZW(i, ...p.g, p.a * Math.min(1, u * 9) * (1 - u) ** 1.4); this.turn.setX(i, p.o); });
    this.at.needsUpdate = this.ink.needsUpdate = this.turn.needsUpdate = true;
  }
  leave() { if (this.mesh) { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh = null; } for (const p of this.P) p.l = 0; }
}
