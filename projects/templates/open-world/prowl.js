// The street after dark. Somebody falls in behind you and waits for you to stop looking; two crews settle something over a bag, and the bag is lying there.
// Both happen only near works yards and business streets (turf.js decides where those are, from land use), never by who lives there. Incidents runs them; stalk() and share() are pure (tools/prowl-test.mjs).
import * as THREE from 'three';
import { CREWS, toll } from './turf.js';
import { weld } from './stage.js';

export const late = hour => hour >= 19.5 || hour < 5;
/* What the one behind you does now. d: metres apart; seen: you are looking at them; pace: your speed; nerve: seconds of being looked at they can take. */
export function stalk(o, dt, { d, seen, armed }) {
  o.t = (o.t || 0) + dt; if (d > 62 || o.t > 100) return 'lost'; if (armed && d < 24) return 'scared'; if (d < 2.6) return 'ask';
  if (seen && d < 34) { o.nerve = (o.nerve ?? 5) - dt; return o.nerve <= 0 ? 'scared' : d < 6 ? 'close' : 'wait'; } return d > 16 ? 'hurry' : 'close';
}
/* what was worth a fight */
export const share = r => 1100 + Math.round(r * 32) * 50;
const pick = (l, r) => l[Math.floor(r * l.length) % l.length], ASK = ['Do not turn around. Phone, cash, quickly.', 'You walk fast. Not fast enough. Empty the pockets.', 'Easy. Nobody has to get hurt. Give it here.'];
let glowMap; const glow = () => { if (glowMap) return glowMap; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, 'rgba(255,196,120,1)'); r.addColorStop(.3, 'rgba(255,120,40,.45)'); r.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); glowMap = new THREE.CanvasTexture(c); glowMap.colorSpace = THREE.SRGBColorSpace; return glowMap; };

/* two kinds of trouble that Incidents owns: this.on.kind is 'tail' or 'clash' */
export const Prowl = {
  shady() { const m = this.w.walker; return (this.l.turf.list || []).some(s => Math.hypot(s.x - m.x, s.z - m.z) < 700);   /* measured now: the list keeps its distances from when it was drawn up */ },
  place(lo, hi, hidden) {
    const w = this.w, me = w.walker, yaw = w.a.cam.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    for (let i = 0; i < 14; i++) { const a = Math.random() * 6.283, d = lo + Math.random() * (hi - lo), x = me.x + Math.cos(a) * d, z = me.z + Math.sin(a) * d, n = w.graph.nearest(x, z, 24, true); if (!n || !n.edge.cls?.car || /motorway|trunk/.test(n.edge.c) || n.edge.r.deck || n.edge.r.bridge || n.edge.r.tunnel) continue; const p = this.l.spot(n.edge, Math.max(.12, Math.min(.88, n.t)), i % 2 ? 1 : -1, 1.6), dx = p.x - me.x, dz = p.z - me.z, L = Math.hypot(dx, dz); if (L < lo * .8 || L > hi * 1.3 || w.bi.inside(p.x, p.z) || w.tilePending(p.x, p.z) || !w.graph.clearOfRoads(p.x, p.z, .3)) continue; if (hidden && (dx * fx + dz * fz) / L > .1 && !this.behind(me, p)) continue; return p; } return null;
  },
  /* ---- somebody behind you ---- */
  follow() {
    const w = this.w; if (!this.shady() || !late(w.a.env.p.time)) return false; const p = this.place(24, 34, true); if (!p) return false; const from = this.l.foes.length; this.l.foesAt(p, 1, 'Stranger', 'street'); const men = this.l.foes.slice(from), f = men[0]; if (!f) return false;
    f.calm = true; f.hp0 = f.ac.hp; if (f.ac.brain) f.ac.brain.aggro = false; const O = this.on = { kind: 'tail', men, r: Math.random(), state: 'follow', s: {}, do: 'wait', t: 0 }, ac = f.ac;
    ac.sentry = (dt, P) => { const dx = P.pos.x - ac.pos.x, dz = P.pos.z - ac.pos.z, L = Math.hypot(dx, dz) || 1, it = ac.intent, go = O.do === 'away' ? -1 : O.do === 'wait' || O.do === 'ask' ? 0 : 1; ac.faceTarget = false; it.mx = dx / L * go; it.mz = dz / L * go; it.run = O.do === 'hurry' || O.do === 'away'; if (O.do === 'ask') ac.yaw = Math.atan2(dx, dz); };
    this.stats.tails = (this.stats.tails || 0) + 1; w.life.event = 'street:tail'; return true;
  },
  tail(dt) {
    const w = this.w, O = this.on, f = O.men[0], ac = f.ac, me = w.walker, x = ac.pos.x + w.origin.x, z = ac.pos.z + w.origin.z, dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz) || 1, yaw = w.a.cam.yaw; O.t += dt;
    if (f.out || !this.l.foes.includes(f)) { if (f.out && O.state !== 'done') { const n = 120 + Math.round(O.r * 30) * 10; this.l.daily.errands.cash(f.who.x, f.who.z, n); w.say('Something fell out of their pocket', 2600); this.stats.turned = (this.stats.turned || 0) + 1; } O.men = []; return this.end(); }
    if (O.state !== 'fight' && ac.hp < f.hp0) return this.turnOn(O.men);
    if (O.state === 'fight') { if (d > 70 || w.driving && d > 30) this.end(); return; }
    if (O.state === 'leave') { O.do = 'away'; if (d > 48 || O.t > 16) this.end(); return; }
    if (O.state === 'ask') { if (!w.play.panel) this.answer('walk'); return; }
    if (w.driving || w.home || w.walker.swimming) { if (d > 24 || O.t > 20) return this.end(); O.do = 'wait'; return; }
    const seen = (-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / d > .55 && !w.bi.inside(me.x + dx / 2, me.z + dz / 2), gun = !/^(fists|spray)$/.test(w.brawl.weapon), r = stalk(O.s, dt, { d, seen, armed: gun }); O.do = r;
    if (!O.told && d < 19) { O.told = true; w.a.hap?.(); w.shell.score?.cue?.('star'); w.say('Footsteps behind you. Look at them, or lose them', 4200); }
    if (r === 'lost') { if (O.told) w.say('You lost them', 2400); return this.end(); }
    if (r === 'scared') { O.state = 'leave'; O.t = 0; O.do = 'away'; if (O.told) w.say(gun ? 'They saw what you are holding' : 'They know you have seen them. Gone', 2800); return; }
    if (r === 'ask' && !w.play.panel) { O.state = 'ask'; O.ask = Math.max(40, Math.round(toll(this.l.daily.cash, O.r) * .7 / 10) * 10); w.a.hap?.(); w.shell.talk('Stranger', 'Behind you', pick(ASK, O.r), [['life:tail:pay', 'Hand it over', 'R ' + Math.min(O.ask, this.l.daily.cash)], ['life:tail:walk', 'Keep walking'], ['life:tail:fight', 'Hit first']], 'Stranger'); }
  },
  answer(a) {
    const w = this.w, O = this.on; if (w.play.panel) w.play.close(); if (O?.kind !== 'tail' || O.state !== 'ask') return;
    if (a === 'pay') { const n = Math.min(O.ask, this.l.daily.cash); if (n) this.l.pay(-n); O.took = n; O.state = 'leave'; O.t = 0; w.say(n ? 'R ' + n + ' gone. So are they' : 'You have nothing. They look sorry for you', 3000); return; }
    if (a === 'walk' && O.r > .55) { O.state = 'leave'; O.t = 0; w.say('They think about it. Not tonight', 2800); return; } this.turnOn(O.men);
  },
  turnOn(men) { const w = this.w, O = this.on; O.state = 'fight'; for (const f of men) { if (f.out) continue; f.calm = false; f.ac.team = 'e'; f.ac.sentry = null; if (f.ac.brain) { f.ac.brain.aggro = true; f.ac.brain.mode = 'approach'; } f.ac.target = w.a.player; } w.shell.score?.cue?.('star'); },
  /* ---- two crews and one bag ---- */
  meet() {
    const w = this.w; if (!this.shady() || !late(w.a.env.p.time)) return false; const p = this.place(42, 72, true); if (!p) return false; const r = Math.random(), i = Math.floor(r * 3), sides = [CREWS[i][0], CREWS[(i + 1) % 3][0]], ux = Math.cos(p.yaw), uz = -Math.sin(p.yaw), from = this.l.foes.length;
    sides.forEach((c, k) => this.l.foesAt({ x: p.x + ux * (k ? 4 : -4), z: p.z + uz * (k ? 4 : -4) }, 3, c, 'street')); const men = this.l.foes.slice(from); if (men.length < 4) { for (const f of men) { w.a.combat.remove(f.ac); this.l.foes.splice(this.l.foes.indexOf(f), 1); } return false; }
    const bag = new THREE.Mesh(new THREE.BoxGeometry(.62, .3, .3), new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: .8 })), y = w.pavement(p.x, p.z, w.groundAt(p.x, p.z)); bag.position.set(p.x - w.origin.x, y + .15, p.z - w.origin.z); bag.castShadow = true; this.l.group.add(bag);
    const O = this.on = { kind: 'clash', men, sides, bag, r, t: 0, state: 'wait', x: p.x, z: p.z, y };
    men.forEach((f, k) => { const ac = f.ac, side = k < men.length / 2 ? 0 : 1; f.side = side; ac.team = 'crew' + side; f.calm = true; f.hp0 = ac.hp; f.gun = null; ac.character.setGun?.(null); if (ac.brain) ac.brain.aggro = false; const was = ac.receiveHit; ac.receiveHit = (by, ...a) => { if (by?.isPlayer && this.on === O && O.state !== 'fight') O.cross = side; return was.call(ac, by, ...a); };
      ac.sentry = dt => { if (O.state !== 'on') { ac.intent.mx = ac.intent.mz = 0; ac.faceTarget = false; ac.yaw = Math.atan2(O.x - w.origin.x - ac.pos.x, O.z - w.origin.z - ac.pos.z); return; } let best = null, bd = 1e9; for (const q of men) if (q.side !== side && q.ac.alive) { const d = Math.hypot(q.ac.pos.x - ac.pos.x, q.ac.pos.z - ac.pos.z) + (q.ac.fall ? 4 : 0); if (d < bd) { bd = d; best = q.ac; } } if (!best) { ac.intent.mx = ac.intent.mz = 0; ac.faceTarget = false; return; } if (ac.brain) { ac.brain.aggro = true; ac.brain.update(dt, best); } }; });
    this.stats.clashes = (this.stats.clashes || 0) + 1; w.life.event = 'street:clash'; return true;
  },
  clash(dt) {
    const w = this.w, O = this.on, me = w.walker, d = Math.hypot(O.x - me.x, O.z - me.z), up = O.men.filter(f => !f.out && this.l.foes.includes(f)); O.t += dt;
    if (d > 150 || O.state === 'wait' && O.t > 120) return this.end(); if (O.bag.visible && d < 70) this.mark(O.x, O.y + 1.5, O.z); else if (this.dot) this.dot.visible = false;
    if (O.state === 'wait') { if (d < 46) { O.state = 'on'; O.t = 0; w.brawl.panic(O.x, O.z, 34); w.say(O.sides[0] + ' and ' + O.sides[1] + ' are settling something. There is a bag between them', 4600); w.a.hap?.(); } }
    if (O.cross !== undefined && O.state !== 'fight' && up.length) { this.turnOn(O.bag.visible ? up.filter(f => f.side === O.cross) : up); }
    else if (O.state === 'on') { const a = up.filter(f => f.side === 0).length, b = up.length - a; if (!a || !b || O.t > 70) { O.state = 'after'; O.t = 0; O.won = a > b ? 0 : 1; if (up.length) w.say('“' + O.sides[O.won] + '. Remember it.”', 3000); } }
    else if (O.state === 'after' && O.bag.visible && up.length && O.t > 9) { O.bag.visible = false; O.gone = true; w.say('They pick up the bag and walk', 2600); }
    if (O.state === 'fight' && !up.length && !O.bag.visible) { this.stats.held = (this.stats.held || 0) + 1; return this.end(); }
    if (O.gone && O.t > 14 && d > 18 || !up.length && O.t > 40 || !O.bag.visible && d > 80) this.end();
  },
  grab() { const w = this.w, O = this.on; if (O?.kind !== 'clash' || !O.bag.visible) return; O.bag.visible = false; const n = share(O.r), up = O.men.filter(f => !f.out && this.l.foes.includes(f)); this.l.pay(n); this.stats.bags = (this.stats.bags || 0) + 1; w.life.event = 'street:bag'; w.a.fx?.play?.('pickup', .9); w.a.hap?.(); w.say('R ' + n + ' in the bag' + (up.length ? '. Now they agree on something. Run' : '. Nobody left to argue'), 3800); this.l.save(); if (up.length) this.turnOn(up); else this.end(); },
};

/* where a crew spends its nights: a fire in a drum and something to sit on, from what is lying about */
const KIT = [['firedrum', 0, .1], ['RL24-patched-stoep-settee', 1.75, .55, -.5], ['RL16-patched-vinyl-armchair', -1.6, .5, .7], ['07-used-tyre-stack', -2.7, .3], ['BY44-weathered-picnic-crate-seat', .75, -.95, 2.6], ['sa-stacked-crates', 2.9, .4, .2], ['speaker', -3.4, .5, .25]];
export class Haunts {
  constructor(world) { this.w = world; this.map = new Map(); this.t = 0; this.T = 0; }
  want(list) {
    const w = this.w, K = w.stage?.kit; if (!K?.ok) return; const keep = new Set(); for (const s of list) { if (s.d > 260) continue; keep.add(s.id); if (!this.map.has(s.id)) { this.map.set(s.id, this.build(s, K)); break; } }
    for (const [id, h] of this.map) if (!keep.has(id)) this.drop(id, h);
  }
  build(s, K) {
    const w = this.w, sn = Math.sin(s.yaw), c = Math.cos(s.yaw), items = [], boxes = []; for (const [name, a, b, yaw = 0] of KIT) { const m = K.get(name); if (!m) continue; const x = s.x + a * c - b * sn, z = s.z - a * sn - b * c, r = Math.max(m.b[3], m.b[5]) * .8; if (w.bi.inside(x, z) || [[r, 0], [-r, 0], [0, r], [0, -r]].some(([u, v]) => w.bi.inside(x + u, z + v)) || !w.graph.clearOfRoads(x, z, r) || (w.stage.boxes(x, z, 3) || []).some(o => Math.hypot(o.c[0] - x, o.c[2] - z) < r + Math.max(o.h[0], o.h[2]))) continue; const y = w.pavement(x, z, w.groundAt(x, z)), q = [name, x, y, z, s.yaw + yaw, 0xffffff]; items.push(q); const h = (m.b[4] - m.b[1]) / 2; boxes.push({ c: [x, y + h, z], h: [(m.b[3] - m.b[0]) / 2, h, (m.b[5] - m.b[2]) / 2], q: [0, Math.sin(q[4] / 2), 0, Math.cos(q[4] / 2)], of: q }); }
    if (!items.length) return { n: 0 }; const W = weld(K, items, false, s.x, s.z), g = new THREE.Mesh(W.g, w.stage.mat); g.position.set(s.x - w.origin.x, 0, s.z - w.origin.z); g.castShadow = g.receiveShadow = true; g.name = 'haunt'; g.userData.shared = true; const at = { x: s.x, z: s.z }, h = { n: items.length, mesh: g, boxes, at }; const d = items.find(q => q[0] === 'firedrum');
    if (d) { h.fire = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); h.fire.position.set(d[1] - s.x, d[2] + 1.05, d[3] - s.z); h.pool = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 6.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glow(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .25, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); h.pool.position.set(d[1] - s.x, d[2] + .04, d[3] - s.z); g.add(h.fire, h.pool); }
    w.life.group.add(g); return h;
  }
  boxes(x, z, r = 9) { const out = []; for (const h of this.map.values()) if (h.at && Math.hypot(h.at.x - x, h.at.z - z) < r + 5) out.push(...h.boxes.filter(o => Math.hypot(o.c[0] - x, o.c[2] - z) < r)); return out; }
  update(dt) { this.T += dt; const w = this.w, dark = w.dark || 0; for (const h of this.map.values()) { if (!h.mesh) continue; h.mesh.position.set(h.at.x - w.origin.x, 0, h.at.z - w.origin.z); if (h.fire) { const k = .82 + .12 * Math.sin(this.T * 11) + .08 * Math.sin(this.T * 23.7); h.fire.scale.setScalar((.9 + dark * .8) * k); h.fire.material.opacity = .45 + dark * .5; h.pool.material.opacity = dark * .34 * k; } } }
  drop(id, h) { this.map.delete(id); if (!h.mesh) return; h.mesh.removeFromParent(); h.mesh.geometry.dispose(); if (h.fire) { h.fire.material.dispose(); h.pool.geometry.dispose(); h.pool.material.dispose(); } }
  clear() { for (const [id, h] of [...this.map]) this.drop(id, h); }
}
