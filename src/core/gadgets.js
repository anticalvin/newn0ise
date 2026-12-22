// Gadgets: placeable pieces that already do something in Play, so a game can be made without writing a rule. Coins, keys and locked gates, bounce and boost pads, hazards,
// teleporters, checkpoints, a goal, enemy spawners and signs. Each is an ordinary prefab (a plain record, a schema for its settings) and GadgetWorld runs them in the fixed step.
// Events for rules: pickup.collected {entity, kind, amount}, gadget.bounce, gadget.boost, gadget.hazard, gadget.teleport, checkpoint.reached {order}, gate.opened, goal.reached,
// spawner.spawned, wave.cleared, actor.killed {entity}, player.killed. A level that has a goal but no mission of its own gets one made from the goal (see `mission`).
// Play state only: nothing here is written to the records, and Stop puts everything back.
import * as THREE from 'three';
import { field } from './schema.js';

const STYLES = ['spikes', 'lava', 'fire', 'electric', 'void'];
const KINDS = ['coin', 'gem', 'key', 'trophy', 'health', 'star'];
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
const glow = (c, k = 1.2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: 0.6 });
const free = (g, extra) => () => { const seen = new Set(); g.traverse(o => { if (o.isMesh && !o.userData.shared) { seen.add(o.geometry); for (const m of [].concat(o.material)) seen.add(m); } }); seen.forEach(x => { x.map && x.map.dispose(); x.dispose(); }); extra && extra(); };
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const kit = (ctx, id) => { const o = ctx.assets.instantiate(id); o.traverse(n => { n.userData.shared = true; }); return o; };
const boxAt = (g, w, h, d) => { g.updateWorldMatrix(true, false); const c = new THREE.Vector3(0, h / 2, 0).applyMatrix4(g.matrixWorld), q = new THREE.Quaternion(), s = new THREE.Vector3(); g.matrixWorld.decompose(new THREE.Vector3(), q, s); return { c: [c.x, c.y, c.z], h: [w / 2 * s.x, h / 2 * s.y, d / 2 * s.z], q: [q.x, q.y, q.z, q.w] }; };
function textBoard(text, w, h) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const x = c.getContext('2d'); x.fillStyle = '#f2efe8'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#17181a'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let size = 84, lines; for (; size > 20; size -= 6) { x.font = `600 ${size}px -apple-system,Helvetica,Arial,sans-serif`; lines = []; let line = ''; for (const word of String(text).split(/\s+/)) { const next = line ? line + ' ' + word : word; if (x.measureText(next).width > 460 && line) { lines.push(line); line = word; } else line = next; } lines.push(line); if (lines.length * size * 1.2 < c.height - 30 && lines.every(l => x.measureText(l).width <= 470)) break; }
  lines.forEach((l, i) => x.fillText(l, 256, c.height / 2 + (i - (lines.length - 1) / 2) * size * 1.2)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function registerGadgets(E) {
  const reg = (id, label, schema, build) => E.register('gadget.' + id, { label, category: 'Gadgets', components: ['model', 'trigger'], schema, build });
  reg('collect', 'Collectable', [field('kind', 'enum', { options: KINDS, default: 'coin', label: 'What' }), field('amount', 'int', { min: 1, max: 1000, default: 1, label: 'Worth' }), field('respawn', 'number', { min: 0, max: 600, default: 0, label: 'Comes back after (s, 0 = never)' })], (r, ctx) => {
    const g = new THREE.Group(), spin = new THREE.Group(), k = r.parameters.kind, id = { coin: 'toy.coin', gem: 'toy.gem', key: 'toy.key', trophy: 'sport.trophy' }[k];
    if (id) { const o = kit(ctx, id); if (k === 'gem' || k === 'trophy') o.scale.setScalar(1.5); spin.add(o); }
    else if (k === 'health') { const w = mat(0xf2f2f2), c = glow(0xc9362b, 0.5); spin.add(mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), w, 0, 0.22, 0), mesh(new THREE.BoxGeometry(0.44, 0.12, 0.3), c, 0, 0.22, 0), mesh(new THREE.BoxGeometry(0.44, 0.3, 0.12), c, 0, 0.22, 0)); }
    else { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, R = i % 2 ? 0.13 : 0.3; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * R, Math.cos(a) * R + 0.32); } s.closePath(); spin.add(mesh(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }), glow(0xe0a92e, 0.5), 0, 0, -0.04)); }
    spin.position.y = 0.45; g.add(spin); g.userData.spin = spin; return { object: g, colliders: () => [], dispose: free(g) };
  });
  reg('gate', 'Locked gate', [field('needs', 'enum', { options: ['key', 'coin', 'gem', 'star', 'trophy'], default: 'key', label: 'Opens with' }), field('count', 'int', { min: 1, max: 1000, default: 1, label: 'How many' }), field('size', 'vec3', { min: 0.2, max: 40, default: [3, 3, 0.3], label: 'Size' }), field('color', 'color', { default: '#55595f', label: 'Colour' })], r => {
    const g = new THREE.Group(), [w, h, d] = r.parameters.size, m = mat(r.parameters.color, { metalness: 0.5, roughness: 0.45 }), n = Math.max(2, Math.round(w / 0.28)); g.userData.open = false;
    for (let i = 0; i <= n; i++) g.add(mesh(new THREE.BoxGeometry(0.06, h, Math.min(d, 0.08)), m, -w / 2 + i / n * w, h / 2, 0)); for (const y of [0.12, h / 2, h - 0.12]) g.add(mesh(new THREE.BoxGeometry(w, 0.1, Math.min(d, 0.12)), m, 0, y, 0));
    g.add(mesh(new THREE.BoxGeometry(0.3, 0.36, Math.max(0.14, d * 0.6)), mat(0xc79a3b, { metalness: 0.6 }), 0, h / 2, 0));
    return { object: g, colliders: () => g.userData.open ? [] : [boxAt(g, w, h, d)], dispose: free(g) };
  });
  reg('bounce', 'Bounce pad', [field('power', 'number', { min: 3, max: 30, step: 0.5, default: 12, label: 'Power (m/s up)' })], (r, ctx) => { const g = new THREE.Group(); g.add(kit(ctx, 'toy.spring')); return { object: g, colliders: () => [], dispose: free(g) }; });
  reg('boost', 'Boost pad', [field('power', 'number', { min: 3, max: 60, step: 1, default: 16, label: 'Speed (m/s)' }), field('size', 'vec3', { min: 0.5, max: 20, default: [3, 1, 4], label: 'Size' })], r => {
    const g = new THREE.Group(), [w, , d] = r.parameters.size; g.add(mesh(new THREE.BoxGeometry(w, 0.05, d), mat(0x25282c), 0, 0.03, 0)); const a = glow(0xe8e4da, 0.8);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const b = mesh(new THREE.BoxGeometry(w * 0.42, 0.02, d * 0.09), a, s * w * 0.16, 0.065, -d * 0.28 + i * d * 0.28); b.rotation.y = s * 0.7; g.add(b); }
    return { object: g, colliders: () => [], dispose: free(g) };
  });
  reg('hazard', 'Hazard', [field('style', 'enum', { options: STYLES, default: 'spikes', label: 'Look' }), field('size', 'vec3', { min: 0.3, max: 200, default: [3, 0.6, 3], label: 'Size' }), field('damage', 'number', { min: 0, max: 1000, default: 25, label: 'Damage per hit' }), field('back', 'bool', { default: false, label: 'Send back to checkpoint' })], r => {
    const g = new THREE.Group(), [w, h, d] = r.parameters.size, s = r.parameters.style;
    if (s === 'spikes') {
      g.add(mesh(new THREE.BoxGeometry(w, 0.06, d), mat(0x55595f), 0, 0.03, 0)); const nx = Math.min(40, Math.max(1, Math.round(w / 0.35))), nz = Math.min(40, Math.max(1, Math.round(d / 0.35))), I = new THREE.InstancedMesh(new THREE.ConeGeometry(0.1, h, 6), mat(0xb7bcc2, { metalness: 0.6, roughness: 0.35 }), nx * nz), M = new THREE.Matrix4(); I.castShadow = true;
      for (let i = 0; i < nx * nz; i++) I.setMatrixAt(i, M.makeTranslation((i % nx + 0.5) / nx * w - w / 2, h / 2 + 0.05, (Math.floor(i / nx) + 0.5) / nz * d - d / 2)); g.add(I);
    } else if (s === 'void') { const m = new THREE.MeshBasicMaterial({ color: 0xc9362b, transparent: true, opacity: 0.16, depthWrite: false }), b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.y = h / 2; g.add(b); g.userData.editorOnly = true; }
    else { const c = { lava: 0xa8391a, fire: 0xff8a2e, electric: 0xbfe0ff }[s], top = mesh(new THREE.BoxGeometry(w, 0.08, d), s === 'electric' ? mat(0x2a2d31) : glow(c, 0.45), 0, 0.04, 0); top.castShadow = false; g.add(top);
      if (s !== 'lava') { const n = Math.min(60, Math.max(3, Math.round(w * d * (s === 'fire' ? 1.6 : 0.8)))), I = new THREE.InstancedMesh(s === 'fire' ? new THREE.ConeGeometry(0.14, h, 6) : new THREE.CylinderGeometry(0.02, 0.02, h, 5), glow(c, 1.4), n), M = new THREE.Matrix4(); for (let i = 0; i < n; i++) I.setMatrixAt(i, M.makeTranslation(((i * 0.618) % 1 - 0.5) * w * 0.9, h / 2, ((i * 0.7548) % 1 - 0.5) * d * 0.9)); g.add(I); } }
    return { object: g, colliders: () => [], dispose: free(g) };
  });
  reg('teleport', 'Teleporter', [field('channel', 'string', { default: 'a', label: 'Channel (pairs share one)' })], (r, ctx) => { const g = new THREE.Group(); g.add(kit(ctx, 'fantasy.portal')); return { object: g, colliders: () => [], dispose: free(g) }; });
  reg('checkpoint', 'Checkpoint', [field('order', 'int', { min: 1, max: 99, default: 1, label: 'Order' })], () => {
    const g = new THREE.Group(), post = mat(0xe9e6df), flag = glow(0x7d8288, 0.15); g.add(mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.08, 24), mat(0x55595f), 0, 0.04, 0), mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 10), post, 0.4, 1.1, 0)); const f = mesh(new THREE.BoxGeometry(0.75, 0.45, 0.03), flag, 0, 1.9, 0); g.add(f);
    return { object: g, colliders: () => [], setState: on => { flag.color.set(on ? 0x6fb57c : 0x7d8288); flag.emissive.copy(flag.color); flag.emissiveIntensity = on ? 0.8 : 0.15; }, dispose: free(g) };
  });
  reg('goal', 'Goal', [field('title', 'string', { default: 'Reach the goal', label: 'What to do' }), field('needs', 'enum', { options: ['nothing', 'coin', 'gem', 'key', 'star', 'trophy', 'enemies'], default: 'nothing', label: 'First collect or defeat' }), field('count', 'int', { min: 0, max: 1000, default: 0, label: 'How many (0 = all of them)' }), field('limit', 'number', { min: 0, max: 3600, step: 5, default: 0, label: 'Time limit (s, 0 = none)' })], (r, ctx) => {
    const g = new THREE.Group(); g.add(kit(ctx, 'toy.flag')); const ring = mesh(new THREE.TorusGeometry(1.1, 0.05, 8, 40), glow(0xe0a92e, 1), 0, 0.06, 0); ring.rotation.x = Math.PI / 2; g.add(ring); return { object: g, colliders: () => [], dispose: free(g) };
  });
  reg('spawner', 'Enemy spawner', [field('who', 'enum', { options: ['brawler', 'heavy', 'mixed'], default: 'brawler', label: 'Who' }), field('total', 'int', { min: 1, max: 60, default: 6, label: 'How many in all' }), field('alive', 'int', { min: 1, max: 6, default: 2, label: 'At once' }), field('every', 'number', { min: 0.5, max: 120, step: 0.5, default: 3, label: 'Seconds between' }), field('range', 'number', { min: 2, max: 200, default: 30, label: 'Starts when you are within (m)' })], () => {
    const g = new THREE.Group(), ring = mesh(new THREE.TorusGeometry(0.8, 0.05, 8, 32), glow(0xb5362c, 0.9), 0, 0.05, 0); ring.rotation.x = Math.PI / 2; g.add(ring, mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.03, 28), mat(0x2a2d31), 0, 0.02, 0)); return { object: g, colliders: () => [], dispose: free(g) };
  });
  reg('sign', 'Text sign', [field('text', 'string', { default: 'This way', label: 'Text' }), field('width', 'number', { min: 0.4, max: 12, step: 0.1, default: 1.8, label: 'Width (m)' })], r => {
    const g = new THREE.Group(), w = r.parameters.width, h = w * 0.5, wood = mat(0x4a3626), y = 0.9 + h / 2; for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.08, y + h / 2, 0.08), wood, s * w * 0.42, (y + h / 2) / 2, -0.06)); g.add(mesh(new THREE.BoxGeometry(w, h, 0.05), wood, 0, y, 0));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.95, h * 0.9), new THREE.MeshStandardMaterial({ map: textBoard(r.parameters.text, w, h), roughness: 0.9 })); face.position.set(0, y, 0.027); g.add(face); return { object: g, colliders: () => [boxAt(g, w, y + h / 2, 0.1)], dispose: free(g) };
  });
}

export const GADGET_ITEMS = [
  ['gadget.collect', 'Coin', 'Gadgets', { kind: 'coin' }], ['gadget.collect', 'Gem', 'Gadgets', { kind: 'gem' }], ['gadget.collect', 'Key', 'Gadgets', { kind: 'key' }], ['gadget.collect', 'Star', 'Gadgets', { kind: 'star' }], ['gadget.collect', 'Trophy', 'Gadgets', { kind: 'trophy' }], ['gadget.collect', 'First aid', 'Gadgets', { kind: 'health', amount: 40, respawn: 20 }],
  ['gadget.gate', 'Locked gate', 'Gadgets', {}], ['gadget.bounce', 'Bounce pad', 'Gadgets', {}], ['gadget.boost', 'Boost pad', 'Gadgets', {}], ['gadget.hazard', 'Spikes', 'Gadgets', { style: 'spikes' }], ['gadget.hazard', 'Lava', 'Gadgets', { style: 'lava', size: [6, 0.5, 6], damage: 40 }], ['gadget.hazard', 'Fire', 'Gadgets', { style: 'fire', size: [2, 1, 2], damage: 15 }],
  ['gadget.hazard', 'Fall zone', 'Gadgets', { style: 'void', size: [20, 0.6, 20], damage: 0, back: true }], ['gadget.teleport', 'Teleporter', 'Gadgets', {}], ['gadget.checkpoint', 'Checkpoint', 'Gadgets', {}], ['gadget.goal', 'Goal', 'Gadgets', {}], ['gadget.spawner', 'Enemy spawner', 'Gadgets', {}], ['gadget.sign', 'Text sign', 'Gadgets', {}],
];

const PLURAL = { coin: 'coins', gem: 'gems', key: 'keys', star: 'stars', trophy: 'trophies', enemies: 'enemies' };
const L = new THREE.Vector3();
export class GadgetWorld {
  constructor(app, rt) {
    this.a = app; this.rt = rt; this.t = 0; this.items = []; this.bag = {}; this.foes = new Map(); this.killed = 0; this.off = false; this.pdead = false; this.cool = new Map(); this.spawnWas = app.spawn; this.cp = 0; const E = app.entities;
    for (const r of E.recs.values()) if (r.prefab.startsWith('gadget.')) { const o = E.rt.get(r.id).object; this.items.push({ r, o, p: r.parameters, k: r.prefab.slice(7), on: true, back: 0, made: 0, live: [], next: 0 }); if (o.userData.editorOnly) o.visible = false; }
    this.fresh = false; for (const e of rt.actors) if (!e.dummy) this.foes.set(e, e.fromEntity);
    this.goals = this.items.filter(i => i.k === 'goal'); this.mission();
  }
  emit(t, d) { this.a.events.emit(t, d); }
  // how many of a kind the level holds; enemies are the hostile ones placed plus everything the spawners will send
  total(kind) { if (kind === 'enemies') return this.items.filter(i => i.k === 'spawner').reduce((n, i) => n + i.p.total, 0) + [...this.foes.values()].filter(id => { const r = this.a.entities.recs.get(id); return r && r.tags.some(t => t === 'enemy' || t === 'hostile'); }).length; return this.items.filter(i => i.k === 'collect' && i.p.kind === kind).reduce((n, i) => n + i.p.amount, 0); }
  have(kind) { return kind === 'enemies' ? this.killed : this.bag[kind] || 0; }
  need(g) { return g.p.needs === 'nothing' ? 0 : g.p.count || this.total(g.p.needs); }
  // a goal with no mission in the level makes its own: the title, the counter and the clock
  mission() {
    const g = this.goals[0], R = this.rt.rules; if (!g || !R || R.missions.length) return; const n = this.need(g);
    this.m = R.addMission({ id: 'goal', title: this.a.name && !/^(untitled|blank level)$/i.test(this.a.name) ? this.a.name : 'Your game', limit: g.p.limit, rules: [{ when: { event: 'goal.reached' }, then: [{ done: 'goal' }, { complete: 'You did it' }] }, ...(g.p.limit ? [] : [])] });
    if (n) this.m.obj.set('count', { text: '', done: false }); this.m.obj.set('goal', { text: g.p.title, done: false }); this.counter();
  }
  counter() { const g = this.goals[0], o = this.m && this.m.obj.get('count'); if (!o) return; const n = this.need(g), h = Math.min(n, this.have(g.p.needs)), k = g.p.needs; o.text = (k === 'enemies' ? 'Defeat the enemies' : 'Collect the ' + PLURAL[k]) + ` · ${h} of ${n}`; o.done = h >= n; }
  actors() { const A = this.a; return [A.player, ...this.rt.actors.filter(x => x.alive)]; }
  inside(it, p, w, h, d, low = -0.15) { it.o.updateWorldMatrix(true, false); L.copy(p); it.o.worldToLocal(L); return Math.abs(L.x) <= w / 2 && Math.abs(L.z) <= d / 2 && L.y >= low && L.y <= h; }
  ready(key, wait) { if ((this.cool.get(key) || 0) > this.t) return false; this.cool.set(key, this.t + wait); return true; }
  sendBack(P) { const s = this.a.spawn, c = this.a.driving; if (c) { c.reset(s[0], (s[3] || 0) + 0.2, s[1], s[2]); return; } P.pos.set(s[0], s[3] ?? this.a.terrain.hAt(s[0], s[1]), s[1]); P.prev.copy(P.pos); P.vel.set(0, 0, 0); P.yaw = P.prevYaw = s[2]; this.a.phys.teleport(P); this.a.rig.snap(); }
  tick(dt) {
    this.t += dt; const A = this.a, P = A.player, car = A.driving, alive = P.alive, at = car ? car.cp : P.pos;
    for (const it of this.items) {
      const s = it.o.userData.spin; if (s) { s.rotation.y += dt * 1.9; s.position.y = 0.45 + Math.sin(this.t * 2.4 + it.o.position.x) * 0.06; }
      if (it.k === 'collect') {
        if (!it.on) { if (it.back && this.t > it.back) { it.on = true; it.o.visible = true; } continue; } if (!alive) continue;
        const q = it.o.position; if (Math.hypot(at.x - q.x, at.z - q.z) > (car ? 2 : 0.95) || Math.abs(at.y + 0.8 - (q.y + 0.6)) > 1.5) continue;
        if (it.p.kind === 'health') { if (P.hp >= P.maxHp) continue; P.hp = Math.min(P.maxHp, P.hp + it.p.amount); } else this.bag[it.p.kind] = (this.bag[it.p.kind] || 0) + it.p.amount;
        it.on = false; it.back = it.p.respawn ? this.t + it.p.respawn : 0; it.o.visible = false; A.fx.play('pickup', 0.9); A.fx.ring(q.x, q.y + 0.6, q.z, 0.9, 0xffe9b0); this.emit('pickup.collected', { entity: it.r.id, kind: it.p.kind, amount: it.p.amount }); this.counter();
      } else if (it.k === 'gate') {
        if (it.o.userData.open || !alive) continue; const [w, h] = it.p.size; if (!this.inside(it, at, w + 1.2, h + 1, car ? 7 : 2.6, -1)) continue;
        if ((this.bag[it.p.needs] || 0) >= it.p.count) { it.o.userData.open = true; it.o.visible = false; A.refreshColliders && A.refreshColliders(); A.fx.play('pickup', 1); A.ui.toast('Gate open'); this.emit('gate.opened', { entity: it.r.id }); }
        else if (this.ready(it.r.id, 4)) A.ui.toast(it.p.count > 1 ? `You need ${it.p.count} ${PLURAL[it.p.needs]}. You have ${this.bag[it.p.needs] || 0}.` : `Locked. Find a ${it.p.needs}.`);
      } else if (it.k === 'bounce') {
        for (const a of this.actors()) if (a.alive && !(a === P && car) && a.vel.y <= 0.5 && this.inside(it, a.pos, 1.25, 0.6, 1.25) && this.ready(it.r.id + a.id, 0.25)) { if (a.cm && a.cm.endSlide && a.state === 'slide') a.cm.endSlide(); a.vel.y = it.p.power; a.onGround = false; a.coyote = 0; if (a === P) { A.fx.play('jump', 1); A.rig.kick && A.rig.kick(0.2); } this.emit('gadget.bounce', { entity: it.r.id, actor: a.id }); }
      } else if (it.k === 'boost') {
        const [w, , d] = it.p.size; if (!alive || !this.inside(it, at, w, 1.6, d, -0.6) || !this.ready(it.r.id, 0.4)) continue; const e = it.o.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1, fx = e[8] / l, fz = e[10] / l;
        if (car) { const v = car.body.linvel(), s = Math.max(it.p.power, v.x * fx + v.z * fz); car.body.setLinvel({ x: fx * s, y: v.y, z: fz * s }, true); } else { P.vel.x = fx * it.p.power; P.vel.z = fz * it.p.power; if (P.onGround) { P.vel.y = 2; P.onGround = false; } } this.emit('gadget.boost', { entity: it.r.id });
      } else if (it.k === 'hazard') {
        const [w, h, d] = it.p.size; for (const a of this.actors()) { if (!a.alive || !this.inside(it, a === P ? at : a.pos, w, h, d, -1) || !this.ready(it.r.id + a.id, it.p.back ? 0.1 : 0.7)) continue;
          this.emit('gadget.hazard', { entity: it.r.id, actor: a === P ? 'player' : a.id }); if (it.p.damage) { if (a === P) this.rt.comp.hurt('player', it.p.damage, it.r.id); else a.receiveHit(P, { dmg: it.p.damage, kb: 1.5, stun: 0.3, knock: false }, new THREE.Vector3(0, 0, 1), {}); }
          if (it.p.back && a === P && P.alive) this.sendBack(P); else if (a === P && P.alive && !car) { P.vel.y = 5; P.onGround = false; } }
      } else if (it.k === 'teleport') {
        if (!alive || !this.inside(it, at, car ? 3 : 1.7, 3, car ? 3 : 0.9, -0.4) || !this.ready('tp' + it.p.channel, 1.5)) continue; const all = this.items.filter(x => x.k === 'teleport' && x.p.channel === it.p.channel), to = all[(all.indexOf(it) + 1) % all.length]; if (to === it) { A.ui.toast('This teleporter needs a partner on the same channel.'); continue; }
        const y = to.r.transform.rotation[1], q = to.o.position, x = q.x + Math.sin(y) * 1.3, z = q.z + Math.cos(y) * 1.3; if (car) car.reset(x + Math.sin(y) * 3, q.y, z + Math.cos(y) * 3, y); else { P.pos.set(x, q.y + 0.18, z); P.prev.copy(P.pos); P.yaw = P.prevYaw = y; A.phys.teleport(P); } A.rig.setView(y + Math.PI, A.rig.pitch ?? 0.2, A.rig.dist ?? 5); A.rig.snap(); A.fx.play('pickup', 0.7); this.emit('gadget.teleport', { entity: it.r.id, to: to.r.id });
      } else if (it.k === 'checkpoint') {
        if (!alive || it.p.order <= this.cp || !this.inside(it, at, car ? 6 : 2.4, 3, car ? 6 : 2.4, -0.4)) continue; this.cp = it.p.order; const y = it.r.transform.rotation[1], q = it.o.position; A.spawn = [q.x, q.z, y, q.y + 0.1];
        for (const c of this.items) if (c.k === 'checkpoint') { const rt = A.entities.rt.get(c.r.id); rt.setState && rt.setState(c.p.order <= this.cp); } A.ui.toast('Checkpoint'); A.fx.play('pickup', 0.8); this.emit('checkpoint.reached', { entity: it.r.id, order: it.p.order });
      } else if (it.k === 'goal') {
        if (!alive || it.done || !this.inside(it, at, car ? 6 : 2.6, 4, car ? 6 : 2.6, -0.5)) continue; const n = this.need(it), h = this.have(it.p.needs); if (h < n) { if (this.ready(it.r.id, 4)) A.ui.toast(`Not yet: ${h} of ${n} ${PLURAL[it.p.needs]}.`); continue; }
        it.done = true; A.fx.play('pickup', 1); this.emit('goal.reached', { entity: it.r.id }); if (!this.rt.rules.missions.length) A.ui.toast('You did it');
      } else if (it.k === 'spawner') this.spawner(it, at, alive);
    }
    // fighters that went down, in third person too (first person reports its own)
    if (!this.rt.fps) for (const [e, id] of this.foes) if (!e.alive && !e.gone) { e.gone = true; this.down(id); }
    if (!this.rt.fps) { if (!alive && !this.pdead) { this.pdead = true; this.emit('player.killed', {}); } else if (alive) this.pdead = false; }
    if (this.rt.fps) for (const [e] of this.foes) if (!e.alive && !e.gone) { e.gone = true; this.killed++; this.counter(); }
  }
  down(id) { this.killed++; this.emit('actor.killed', { entity: id }); this.counter(); }
  spawner(it, at, alive) {
    const q = it.o.position; it.live = it.live.filter(e => e.alive); if (it.made >= it.p.total) { if (!it.live.length && !it.done) { it.done = true; this.emit('wave.cleared', { entity: it.r.id }); } return; }
    if (!alive || this.t < it.next || it.live.length >= it.p.alive || Math.hypot(at.x - q.x, at.z - q.z) > it.p.range) return;
    const kind = it.p.who === 'mixed' ? (it.made % 4 === 3 ? 'heavy' : 'brawler') : it.p.who, e = this.rt.addFoe(kind, q.x, q.y, q.z, Math.atan2(at.x - q.x, at.z - q.z)); e.fromEntity = it.r.id; it.made++; it.live.push(e); it.next = this.t + it.p.every; this.foes.set(e, it.r.id); this.emit('spawner.spawned', { entity: it.r.id, actor: e.id });
  }
  dispose() {
    for (const it of this.items) { it.o.visible = true; it.o.userData.open = false; const s = it.o.userData.spin; if (s) { s.rotation.y = 0; s.position.y = 0.45; } const rt = this.a.entities.rt.get(it.r.id); it.k === 'checkpoint' && rt && rt.setState && rt.setState(false); }
  }
}
