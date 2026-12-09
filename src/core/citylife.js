import { stream } from './rng.js';
const RND = stream('core/citylife');
// City life: a light civilian brain for biome-built cities. Civilians stroll between sidewalk points, sometimes jog, stop and idle,
// glance at people (motion layer), scatter from gunfire and violence, and fight back once pushed too far. Plugs into combat.js through
// `actor.social` (combat skips fighting while `hostile` is false and calls update(dt, player) every frame), so no second AI loop exists.
const R = (a, b) => a + RND() * (b - a);

export class Civilian {
  constructor(app, actor, walk, opt = {}) { this.a = app; this.actor = actor; this.walk = walk; this.goal = null; this.need = {}; this.idleT = R(0, 3); this.fleeT = 0; this.anger = 0; this.hp0 = actor.hp; this.mood = 'calm'; this.role = opt.role || 'civilian'; this.runner = RND() < 0.15; }
  get hostile() { return this.mood === 'hostile'; }
  addressed(kind) {
    if (kind === 'insult') { this.anger += .5; return 'Keep moving.'; }
    return this.mood === 'calm' ? 'Hey. Good to see you.' : 'Give me some space.';
  }
  startle(point) {
    this.threat = point.clone();
    this.fleeT = Math.max(this.fleeT, 4);
  }
  update(dt, P) {
    const a = this.actor, it = a.intent; if (!a.alive) return;
    // reactions: hurt → anger; nearby gunfire or a hit makes people scatter
    if (a.hp < this.hp0 - 0.5) { this.anger += (this.hp0 - a.hp) / 25; this.hp0 = a.hp; this.fleeT = 6; }
    const shots = this.a.guns?.arsenal.shots || 0; if (shots !== this.shots0) { if (this.shots0 != null && P && a.pos.distanceTo(P.pos) < 30) this.fleeT = Math.max(this.fleeT, this.role === 'police' ? 0 : 5); this.shots0 = shots; }
    // squatters are territorial and spoiling for it: anyone who comes close gets attacked, no warning; they calm down again once the intruder is well away
    if (this.role === 'homeless' && P && P.alive) { const dd = Math.hypot(a.pos.x - P.pos.x, a.pos.z - P.pos.z); if (dd < 12) { this.mood = 'hostile'; this.fleeT = 0; } else if (dd > 26 && this.mood === 'hostile') { this.mood = 'calm'; this.anger = 0; } }
    if (this.role === 'police' && this.fleeT > 0) { this.mood = 'hostile'; this.fleeT = 0; }
    if (this.role === 'homeless' && this.fleeT > 0) this.fleeT = 0;   // they never run from a fight
    if (this.anger > 1 && this.role !== 'civilian') this.mood = 'hostile'; else if (this.anger > 1.6) this.mood = 'hostile';
    if (this.hostile) return;
    if (this.fleeT > 0 && P) { this.fleeT -= dt; const point = this.threat || P.pos; const dx = a.pos.x - point.x, dz = a.pos.z - point.z, d = Math.hypot(dx, dz) || 1; it.mx = dx / d; it.mz = dz / d; it.run = true; return; }
    this.threat = null;
    // routine: walk to a sidewalk point, linger, pick another
    if (!this.goal) { if ((this.idleT -= dt) > 0) { it.mx = it.mz = 0; return; } this.goal = this.walk[(RND() * this.walk.length) | 0]; this.jog = this.runner && RND() < 0.6; }
    const dx = this.goal[0] - a.pos.x, dz = this.goal[1] - a.pos.z, d = Math.hypot(dx, dz);
    if (d < 1.5) { this.goal = null; this.idleT = R(1.5, 7); it.mx = it.mz = 0; return; }
    const m = this.jog ? 0.8 : 0.4; it.mx = dx / d * m; it.mz = dz / d * m; it.run = !!this.jog; it.analog = true;
  }
}

// Birds: a few flocks that circle and drift over a world. One InstancedMesh, cheap enough to leave on.
export function addBirds(app, THREE, n = 36) {
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.18, -0.32, 0, -0.06, 0, 0.02, -0.08, 0, 0, 0.18, 0.32, 0, -0.06, 0, 0.02, -0.08], 3)); geo.computeVertexNormals();
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0x1c1c1e, side: THREE.DoubleSide }), n); mesh.frustumCulled = false; app.scene.add(mesh);
  const b = Array.from({ length: n }, (_, i) => ({ f: i % 4, r: R(18, 60), a: R(0, 6.28), h: R(22, 40), s: R(0.25, 0.45) * (RND() < 0.5 ? 1 : -1), ph: R(0, 6.28) })), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler();
  const centres = [[0, 0], [60, -40], [-50, 50], [30, 70]]; let t = 0;
  const tick = dt => { t += dt; for (let i = 0; i < n; i++) { const o = b[i], c = centres[o.f]; o.a += o.s * dt; const fl = Math.sin(t * 9 + o.ph); P.set(c[0] + Math.cos(o.a) * o.r + Math.cos(t * 0.05 + o.f) * 20, o.h + Math.sin(t * 0.7 + o.ph) * 2, c[1] + Math.sin(o.a) * o.r); E.set(0, -o.a - (o.s > 0 ? 0 : Math.PI), fl * 0.5); Q.setFromEuler(E); S.set(1, 1, 1); M.compose(P, Q, S); mesh.setMatrixAt(i, M); } mesh.instanceMatrix.needsUpdate = true; };
  return { mesh, tick, dispose() { app.scene.remove(mesh); geo.dispose(); mesh.material.dispose(); } };
}
