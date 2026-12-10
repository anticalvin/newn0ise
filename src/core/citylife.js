import { stream } from './rng.js';
const RND = stream('core/citylife');
// City life: a light civilian brain for biome-built cities. Civilians stroll between sidewalk points, sometimes jog, stop and idle,
// glance at people (motion layer), scatter from gunfire and violence, and fight back once pushed too far. Plugs into combat.js through
// `actor.social` (combat skips fighting while `hostile` is false and calls update(dt, player) every frame), so no second AI loop exists.
const R = (a, b) => a + RND() * (b - a);

// People in a city are not all alike: some commute, some jog, some stand about, some hurry. `kind` shapes the routine; `look` seeds clothes, skin, hair and build.
const JACKETS = [0x2b3445, 0x7a2e2e, 0xd9d2c6, 0x3f5d4a, 0xc9a24a, 0x5b4a7a, 0x1f1f23, 0xe08a3c, 0x7f9bb3, 0xb85a7a, 0x4a4036, 0xf0e8d8], PANTS = [0x1c1e22, 0x2b3445, 0x4a4036, 0x6b7a8f, 0x232b22, 0x8a8478], SKINS = [0xf1c9a5, 0xd9a47c, 0xb5805f, 0x8a5a3c, 0x6b4430, 0x4a2f20], HAIRS = [0x14110f, 0x3a2a1c, 0x6b4a2a, 0xb8923a, 0x8a8a8a, 0x5a1f1a];
export function styleCivilian(actor, look, kind) {
  const m = actor.character && actor.character.mats; if (!m) return; const r = n => { look = (look * 1103515245 + 12345) >>> 0; return (look >>> 8) % n; };
  const work = kind === 'worker', sport = kind === 'jogger';
  m[0].color.setHex(work ? 0xe8a21a : sport ? [0xe84a3a, 0x2f7ad9, 0x38b36a, 0xf2f2f2][r(4)] : JACKETS[r(JACKETS.length)]);
  m[1].color.setHex(sport ? 0x14161a : PANTS[r(PANTS.length)]); m[2].color.setHex(SKINS[r(SKINS.length)]); m[3].color.setHex(HAIRS[r(HAIRS.length)]);
  const s = kind === 'kid' ? 0.72 : 0.92 + r(14) / 100; actor.root.scale.setScalar(s); actor.scaleVis = s;
}
// people who work in a building stand at their counter, turn to face you when you come in, and answer when you speak to them (G)
const STAFF = {
  shop: ['Hi there. Let me know if you need anything.', 'Everything on the shelves is priced. Pay at the till.', 'We close when it gets quiet.'],
  restaurant: ['Welcome in. Sit anywhere you like.', 'Today the snapper is good. The coffee is better.', 'Kitchen is open late tonight.'],
  cafe: ['Morning. What can I get started for you?', 'Flat white is the usual. Sit by the window.', 'We have fresh pastries until they run out.'],
  salon: ['Welcome. Do you have an appointment?', 'Take a seat on the sofa, we will be with you shortly.', 'A trim, a cut or a full change?'],
  office: ['Reception. Who are you here to see?', 'Third floor is empty at the moment, to be honest.', 'Please sign in at the desk.'],
};
export class Civilian {
  constructor(app, actor, walk, opt = {}) { this.a = app; this.actor = actor; this.walk = walk; this.goal = null; this.need = {}; this.idleT = R(0, 3); this.fleeT = 0; this.anger = 0; this.hp0 = actor.hp; this.mood = 'calm'; this.role = opt.role || 'civilian'; this.place = opt.place; this.kind = opt.kind || 'walker'; this.runner = this.kind === 'jogger'; this.idleMul = this.kind === 'loiterer' ? 6 : this.kind === 'jogger' ? 0.2 : 1; this.pace = this.kind === 'hurried' ? 0.62 : this.kind === 'loiterer' ? 0.3 : 0.4; this.runner = RND() < 0.15; }
  get hostile() { return this.mood === 'hostile'; }
  addressed(kind) {
    if (this.kind === 'staff') { if (kind === 'insult') { this.anger += .3; return 'Please. Not in here.'; } const L = STAFF[this.place] || STAFF.shop; this.said = ((this.said ?? -1) + 1) % L.length; return L[this.said]; }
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
    if (this.kind === 'staff') { it.mx = it.mz = 0; if (P && P.alive) { const px = P.pos.x - a.pos.x, pz = P.pos.z - a.pos.z; if (px * px + pz * pz < 49) { const want = Math.atan2(px, pz); let dy = want - a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); a.yaw += dy * Math.min(1, dt * 5); } } return; }
    // routine: walk to a sidewalk point, linger, pick another
    if (!this.goal) { if ((this.idleT -= dt) > 0) { it.mx = it.mz = 0; return; } this.goal = this.walk[(RND() * this.walk.length) | 0]; this.jog = this.runner; }
    const dx = this.goal[0] - a.pos.x, dz = this.goal[1] - a.pos.z, d = Math.hypot(dx, dz);
    if (d < 1.5) { this.goal = null; this.idleT = R(1.5, 7) * this.idleMul; it.mx = it.mz = 0; return; }
    const m = this.jog ? 0.8 : this.pace; it.mx = dx / d * m; it.mz = dz / d * m; it.run = !!this.jog; it.analog = true;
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
