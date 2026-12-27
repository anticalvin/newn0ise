import {gameStorage} from './game-storage.js';
// The Quay Job (projects/blackwater): a whole heist, from the phone call to the handover. The level supplies the places and people, found by tag so the district can be edited
// freely; this file supplies what happens. The order is loose on purpose: you may skip the call, walk straight in the front, or fight everybody, and the job follows what you did.
//   call > go > scout > inside > away > lose > hand > done       failing at any point offers the last checkpoint
import { inFront } from './depth.js';
import * as THREE from 'three';
import { AiDriver } from './aidriver.js';
import { styleCivilian } from './citylife.js';

const CLIENT = 'Mara', CASE_PAY = 900000, GEM_PAY = 40000, BEST = 'n0.blackwater.best';
const CALL = ['It’s Mara. Kloof Gold, top of Quay Street. They have the Blackwater diamond on show tonight.',
  'Look before you touch. The alarm box is in the alley on the right of the shop. Kill that and nobody hears a thing.',
  'The key to the case is on the desk in the back office. Without it you’ll have to smash the glass.',
  'Bring the stone to Boathouse 07 at the end of Dock Road, and don’t bring company. Take the orange car.'];
// the streets, for patrol cars finding their way: corners and the roads joining them
const NODES = [[0, 38], [-64, 38], [0, -44], [-64, -44], [0, -126], [-64, -126]], ROADS = [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 5], [4, 5]];
const HOPS = (() => { const n = NODES.length, d = NODES.map((_, i) => NODES.map((__, j) => i === j ? 0 : 1e9)); for (const [a, b] of ROADS) d[a][b] = d[b][a] = Math.hypot(NODES[a][0] - NODES[b][0], NODES[a][1] - NODES[b][1]); for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j]); return d; })();
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), money = n => 'R ' + Math.round(n).toLocaleString('en-ZA').replace(/[, ]/g, ' '), wrap = v => Math.atan2(Math.sin(v), Math.cos(v)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mmss = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');

/** Where a car at `from` should head to reach `to` by road: a corner, or the target itself once both are on the same road. */
export function roadTo(from, to) {
  const on = p => { let best = null, bd = 1e9; const all = []; for (const r of ROADS) { const [ax, az] = NODES[r[0]], [bx, bz] = NODES[r[1]], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, t = clamp((p.x - ax) * ux + (p.z - az) * uz, 0, L), d = Math.hypot(p.x - ax - ux * t, p.z - az - uz * t); if (d < bd) { bd = d; best = r; } if (d < 7) all.push(r); } return all.length ? all : [best]; };
  const A = on(from), B = on(to); if (A.some(r => B.includes(r))) return { x: to.x, z: to.z, direct: true };
  let pick = null, cost = 1e9; for (const r of A) for (const n of r) for (const q of B) for (const m of q) { const c = far(from, { x: NODES[n][0], z: NODES[n][1] }) + HOPS[n][m] + far(to, { x: NODES[m][0], z: NODES[m][1] }); if (c < cost - 0.01) { cost = c; pick = n; } }
  return { x: NODES[pick][0], z: NODES[pick][1], direct: false };
}

// A guard: walks a beat, sees in a cone, hears running and gunfire close by, and only then fights. Stands in for the ordinary NPC mind (npc.js) on the same actor.
class Guard {
  constructor(job, actor, beat, armed) { Object.assign(this, { job, actor, beat, armed, i: 0, wait: 1.5, seen: 0, on: false }); actor.hp = actor.maxHp = 2; actor.noRespawn = true; actor.brain && (actor.brain.aggro = false); }
  get hostile() { return this.on; }
  get mood() { return this.on ? 'hostile' : 'calm'; }
  addressed() { if (this.on) return 'Too late for talking.'; this.seen += 0.35; return 'We’re closed.'; }
  struck(from) { if (from?.isPlayer) this.wake(); }
  // a guard who never saw you goes down in one good hit; one who did takes a real fight
  wake() { const a = this.actor; if (this.on || !a.alive || a.hp <= 0) return; this.on = true; a.maxHp = this.armed ? 40 : 48; a.hp = Math.max(a.hp, a.maxHp * 0.85); if (a.brain) a.brain.aggro = true; if (this.armed) a.character.setGun('pistol'); this.job.spotted(this); }
  abandon() {} dispose() {}
  sees(p) { const a = this.actor, dx = p.pos.x - a.pos.x, dz = p.pos.z - a.pos.z, d = Math.hypot(dx, dz); if (d > 12 || !p.alive || p.pos.z < 47.6 && !this.job.raised) return 0;   // the street is public: nobody minds you looking in
    if (Math.abs(wrap(Math.atan2(dx, dz) - a.yaw)) > 0.95 && d > 0.9) return 0; return this.job.clear(a, p) ? 1.6 - d / 12 : 0; }
  update(dt, P) {
    const a = this.actor, it = a.intent; if (!a.alive || this.on) return; const d = far(a.pos, P.pos), look = this.sees(P), run = P.speed > 4.4 && d < 6 && P.pos.z > 47.6 && this.job.clear(a, P);
    this.seen = clamp(this.seen + (look ? look * 0.85 : run ? 0.7 : -0.25) * dt, 0, 1); if (this.seen >= 1) { this.wake(); return; }
    if (this.seen > 0.3) { it.mx = it.mz = 0; a.yaw += wrap(Math.atan2(P.pos.x - a.pos.x, P.pos.z - a.pos.z) - a.yaw) * Math.min(1, dt * 3); return; }   // something there? turns to look
    const [x, z, face] = this.beat[this.i], dx = x - a.pos.x, dz = z - a.pos.z, L = Math.hypot(dx, dz);
    if (L > 0.35) { it.mx = dx / L * 0.45; it.mz = dz / L * 0.45; it.run = false; it.analog = true; } else { a.yaw += wrap(face - a.yaw) * Math.min(1, dt * 4); if ((this.wait -= dt) < 0) { this.i = (this.i + 1) % this.beat.length; this.wait = this.beat[this.i][3] ?? 2.6; } }
  }
}

export class QuayJob {
  static create(rt) {
    const recs = [...rt.a.entities.recs.values()], role = (list, tag) => list.filter(o => rt.a.entities.recs.get(o.fromEntity)?.tags.includes(tag)), mark = tag => recs.filter(r => r.tags.includes(tag));
    const need = { security: role(rt.actors, 'security'), marksman: role(rt.actors, 'marksman'), fixer: role(rt.actors, 'fixer'), getaway: role(rt.cars, 'getaway'), patrol: role(rt.cars, 'patrol'), diamond: mark('diamond'), refuge: mark('refuge'), 'alarm-box': mark('alarm-box'), 'back-door': mark('back-door'), 'case-key': mark('case-key'), front: mark('front') };
    const gone = Object.keys(need).filter(k => !need[k].length);
    if (gone.length) { rt.a.ui.toast('The Quay Job needs something tagged: ' + gone.join(', ')); return null; }
    return new QuayJob(rt, need, mark('loot'));
  }
  constructor(rt, m, loot) {
    const a = rt.a; Object.assign(this, { rt, a, guard: m.security[0], gunner: m.marksman[0], fixer: m.fixer[0], car: m.getaway[0], patrols: m.patrol, gem: m.diamond[0], loot, end: m.refuge[0], box: m['alarm-box'][0], back: m['back-door'][0], key: m['case-key'][0], front: m.front[0] });
    Object.assign(this, { stage: 'call', t: 0, stageT: 0, cut: false, raised: false, loud: false, hasKey: false, hasGem: false, looks: new Set(), taken: 0, hits: 0, line: -1, lineT: 0, heat: 0, away: 0, caught: 0, officers: 0, shots: a.guns.arsenal.shots || 0, hidden: [], hold: 0, over: null, gunT: 1.4, lastHp: a.player.hp });
    this.guard.social = new Guard(this, this.guard, [[0.6, 50.6, Math.PI, 9], [-3.6, 53, -Math.PI / 2, 4.5], [3.6, 57.4, 0, 2.6]], false);
    this.gunner.social = new Guard(this, this.gunner, [[4.9, 62.6, Math.PI / 2, 5], [5.1, 64.7, Math.PI / 2, 5]], true);
    this.gunner.sentry = (dt, p) => { if (this.gunner.social.on) this.shoot(dt, p); else this.gunner.social.update(dt, p); };
    this.fixer.social = { hostile: false, mood: 'calm', addressed: () => this.hasGem ? 'Let me see it.' : 'Not here. Not yet.', struck() {}, abandon() {}, update: (dt, P) => { const f = this.fixer; if (far(f.pos, P.pos) < 12) f.yaw += wrap(Math.atan2(P.pos.x - f.pos.x, P.pos.z - f.pos.z) - f.yaw) * Math.min(1, dt * 3); } };
    styleCivilian(this.guard, 90210); styleCivilian(this.gunner, 5150); styleCivilian(this.fixer, 777); for (const g of [this.guard, this.gunner]) { const mt = g.character?.mats; if (mt) { mt[0].color.setHex(0x1b2230); mt[1].color.setHex(0x14161a); } }
    this.units = this.patrols.map((car, i) => { const o = { car, ai: new AiDriver(car, { skill: 0.82 - i * 0.06 }), live: false, wait: 0, out: 0, lamps: [-1, 1].map(s => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.13, 0.23), new THREE.MeshBasicMaterial({ color: s < 0 ? 0x258aff : 0xff303d })); l.position.set(0.27 * s, car.p.H - 0.75, 0); l.visible = false; car.mesh.add(l); return l; }) }; car.input.hb = 1; return o; });
    a.guns.give('pistol'); a.guns.equip(null);
    const door = rt.interact.entries.get(this.back.id); if (door) door.locked = 'Locked. The lock runs off the alarm.';
    this.places(); this.dom();
    a.phone.store.meet?.(CLIENT, 'Client');
    const r = a.quayResume; a.quayResume = null; if (r) this.resume(r); else this.go('call');
  }

  // ---- what you can do with E, and where ----
  places() {
    const at = (r, y = 1) => ({ x: r.transform.position[0], y: r.transform.position[1] + y, z: r.transform.position[2] }), b = at(this.box, 0.35), f = at(this.front, 1.4), c = at(this.gem, 0.1), k = at(this.key, 0.1);
    this.acts = [
      { id: 'look', at: f, r: 3, label: 'Look through the window', hold: 0.5, if: () => !this.looks.has('front') && !this.inside && ['go', 'scout'].includes(this.stage), do: () => { this.look('front'); this.say(CLIENT, 'One on the floor, walking a loop. One in the back, and he’s armed.'); } },
      { id: 'cut', at: { ...b, x: b.x + 0.6 }, r: 1.9, label: 'Cut the alarm', hold: 2.2, if: () => !this.cut && !this.raised, do: () => { this.look('box'); this.cut = true; const d = this.rt.interact.entries.get(this.back.id); if (d) d.locked = null; this.a.fx.play('click', 1); this.say(CLIENT, 'That’s the alarm and the back door. In and out, quietly.'); } },
      { id: 'key', at: k, r: 1.6, label: 'Take the case key', hold: 0.4, if: () => !this.hasKey && !this.hasGem, do: () => { this.hasKey = true; this.hide(this.key); this.a.fx.play('pickup', 1); } },
      { id: 'gem', at: c, r: 2.2, label: () => this.hasKey ? 'Open the case' : 'Smash the case', hold: () => this.hasKey ? 1.4 : 0.5, if: () => !this.hasGem, do: () => this.take() },
      ...this.loot.map(r => ({ id: r.id, at: at(r, 0), r: 1.5, label: 'Take the stones', hold: 0.7, if: () => !this.gotten?.has(r.id), do: () => { (this.gotten ||= new Set()).add(r.id); this.taken++; this.hide(r); this.a.fx.play('pickup', 0.8); if (!this.cut) this.alarm('The display was wired.'); } })),
      { id: 'hand', at: null, r: 2.4, label: 'Hand over the diamond', hold: 0.6, if: () => this.stage === 'hand', do: () => this.finish() },
    ];
  }
  hide(rec) { const o = this.a.entities.rt.get(rec.id)?.object; if (o) { o.visible = false; this.hidden.push(o); } }
  look(id) { this.looks.add(id); }
  take() {
    if (!this.hasKey) { this.a.fx.play('glass', 1); this.a.fx.play('glass2', 0.8); for (const g of [this.guard, this.gunner]) if (far(g.pos, this.a.player.pos) < 14) g.social.wake?.(); if (!this.cut) this.alarm('The case was wired.'); }
    this.hasGem = true; this.hide(this.gem); this.a.fx.play('pickup', 1); this.checkin = this.cut && !this.loud ? 80 : 9; if (this.cut && !this.loud) this.say(CLIENT, 'Lovely. Nobody saw a thing. They’ll miss those guards in a minute, so walk out and drive.'); this.go('away');
  }

  // ---- the law ----
  spotted(g) { if (!this.wokeAll && !this.loud) this.loud = true; if (!this.cut) this.alarm(g.armed ? 'The guard in the back hit the button.' : 'The guard hit the button.'); else this.say('', 'You’ve been seen.'); }
  alarm(why) { if (this.raised) return; this.raised = true; this.loud = true; this.say(CLIENT, why + ' Patrol’s on the way. Move.'); this.units.forEach((u, i) => { u.wait = this.cut ? 3 + i * 12 : 11 + i * 9; u.live = true; }); this.heat = 1; }
  clear(e, p) { const ph = this.a.phys, from = { x: e.pos.x, y: e.pos.y + 1.5, z: e.pos.z }, dx = p.pos.x - from.x, dy = p.pos.y + 1.2 - from.y, dz = p.pos.z - from.z, d = Math.hypot(dx, dy, dz); if (d < 0.2) return true; return !ph.world.castRay(new ph.R.Ray(from, { x: dx / d, y: dy / d, z: dz / d }), Math.max(0, d - 0.5), true, ph.R.QueryFilterFlags.EXCLUDE_KINEMATIC | ph.R.QueryFilterFlags.EXCLUDE_DYNAMIC, undefined, e.col, e.body); }
  shoot(dt, p) {
    const e = this.gunner, a = this.a; if (!e.alive || e.fall || e.state !== 'free' || !p.alive) { e.weaponPose = null; return; }
    const dir = p.pos.clone().sub(e.pos), d = dir.length(); e.intent.mx = e.intent.mz = 0; if (d < 0.1) return; dir.normalize(); e.yaw += wrap(Math.atan2(dir.x, dir.z) - e.yaw) * Math.min(1, dt * 7);
    if (d > 26 || !this.clear(e, p)) { e.weaponPose = { mode: 'idle' }; if (d > 5 && d < 26 && this.stage !== 'done') this.follow(e, p, dt); return; }
    this.gunT -= dt; e.weaponPose = { mode: 'aim', direction: dir, recoil: Math.max(0, (this.gunT - 1.6) * 5) }; if (this.gunT > 0) return; this.gunT = 1.8;
    const muzzle = e.character.muzzleWorld(new THREE.Vector3()), impact = p.pos.clone().setY(p.pos.y + 1.25), miss = p.state === 'dodge' || p.state === 'slide' || Math.abs(p.vel.x * dir.z - p.vel.z * dir.x) > 3.2 || d > 14 && this.t % 1 > 0.5;
    a.fx.play('pistol', 0.75, e.pos); a.fx.spark(muzzle.x, muzzle.y, muzzle.z, dir.x, dir.z, 6, [1, 0.8, 0.4], 5); if (miss) impact.addScaledVector(p.vel, -0.25).setX(impact.x + 0.4); a.guns.trace(muzzle, impact);
    if (!miss) p.receiveHit(e, { dmg: 9, kb: 0.6, stun: 0.11, hs: 0.02, trauma: 0.12 }, dir, { kind: 'bullet', unblockable: true, impulse: 32, point: impact, dir3: dir, zone: 'chest' });
  }
  follow(e, p) { const door = { x: 2.7, z: 60 }, inShop = q => q.z < 60, t = inShop(e.pos) === inShop(p.pos) ? p.pos : door, dx = t.x - e.pos.x, dz = t.z - e.pos.z, L = Math.hypot(dx, dz) || 1; e.intent.mx = dx / L * 0.7; e.intent.mz = dz / L * 0.7; }
  chase(dt) {
    const a = this.a, P = a.player, me = a.driving ? a.driving.cp : P.pos, hot = this.raised && !['hand', 'done'].includes(this.stage) && !this.over; let close = 1e9, on = 1e9, seen = false;
    for (const u of this.units) {
      const c = u.car, I = c.input; u.lamps.forEach((l, i) => { l.visible = u.live && hot && Math.floor(this.t * 7) % 2 === i; });
      if (!u.live || !hot || (u.wait -= dt) > 0) { I.thr = I.str = 0; I.brk = c.speed > 0.5 ? 1 : 0; I.hb = 1; continue; }
      const d = far(c.cp, me); close = Math.min(close, d); if (d < 55 && this.streetView(c.cp, me)) { seen = this.met = true; this.last = { x: me.x, z: me.z }; }
      this.last ||= { x: 1.5, z: 38 }; if (!seen && far(c.cp, this.last) < 12) this.last = { x: NODES[u.look = ((u.look ?? this.units.indexOf(u) * 3) + 1) % NODES.length][0], z: NODES[u.look][1] };   // nobody there: search the next corner
      const goal = seen ? me : this.last, g = roadTo(c.cp, goal), dx = g.x - c.cp.x, dz = g.z - c.cp.z, L = Math.hypot(dx, dz) || 1, after = g.direct ? { x: g.x + dx / L * 12, z: g.z + dz / L * 12 } : roadTo({ x: g.x, z: g.z }, goal);
      if ((u.rolled = (u.rolled || 0) + dt) < 1.5) { const off = Math.atan2(dx, dz) - c.yaw(); if (Math.cos(off) < 0.5 && L > 8 && d > 40 && !this.streetView(c.cp, me)) c.reset(c.cp.x, a.terrain.hAt(c.cp.x, c.cp.z) + 0.25, c.cp.z, Math.atan2(dx, dz)); }   // out of sight: pull away already pointing down the right road
      I.hb = 0; u.ai.drive([{ x: g.x, z: g.z, fx: dx / L, fz: dz / L }, { x: after.x, z: after.z, fx: 0, fz: 1 }], 0, dt);
      if (u.out === 1) { if (a.driving) { u.out = 2; u.wait = 3.5; } I.thr = I.str = 0; I.brk = c.speed > 0.5 ? 1 : 0; I.hb = 1; continue; }   // the driver is out on foot: the car waits, and you get a head start when you pull away
      on = Math.min(on, d); const yawTo = Math.atan2(dx, dz) - c.yaw(), err = Math.abs(Math.atan2(Math.sin(yawTo), Math.cos(yawTo))), cap = err > 0.7 ? 6 : seen ? 27 : 13;   // slow for the corner; cruise while searching
      if (u.ai.rev <= 0 && c.speed > cap) { I.thr = 0; I.brk = clamp((c.speed - cap) * 0.12, 0.15, 0.9); }
      u.still = c.speed < 1.2 && d > 30 ? (u.still || 0) + dt : 0; if (u.still > 7 && !this.streetView(c.cp, me)) this.replace(u, me);   // wedged where nobody can see it: carry on from the next junction
      const mine = a.driving ? a.driving.speed : 0, gap = 7 + Math.max(0, c.speed - mine) * 1.3; if (d < gap && u.ai.rev <= 0) { I.thr = 0; I.brk = clamp((gap - d) * 0.15, 0.15, 1); }   // alongside, not through the bumper
      if (!a.driving && d < 17 && c.speed < 3 && !u.out && P.alive) { u.out = 1; this.officers++; const yaw = c.yaw(), o = this.rt.addFoe('brawler', c.cp.x + Math.cos(yaw) * 1.8, a.terrain.hAt(c.cp.x, c.cp.z) + 0.15, c.cp.z - Math.sin(yaw) * 1.8, yaw), mt = o.character?.mats; if (mt) { mt[0].color.setHex(0x22345c); mt[1].color.setHex(0x14161a); } }
      if (this.t - (u.siren || 0) > 0.62) { u.siren = this.t; u.hi = !u.hi; const fx = a.fx; if (fx.sound && fx.audio?.state === 'running') { const r = fx.dest(c.cp, 0.5); if (r) fx.tone('triangle', u.hi ? 920 : 690, u.hi ? 940 : 670, 0.58, 0.16 * r.vol, { node: r.node }); } }
    }
    if (!hot) { this.caught = 0; return; }
    const alert = this.units.some(u => u.live && u.wait <= 0); if (alert) this.search = (this.search || 0) + dt;
    // lost: nobody has had eyes on you for a while. Held: stopped with a patrol car on you.
    this.away = alert && !seen && close > 24 && (this.met || this.search > 40) ? this.away + dt : Math.max(0, this.away - dt * 2); this.heat = clamp(1 - this.away / 6, 0, 1); if (this.away >= 6 && ['lose', 'away'].includes(this.stage) && this.hasGem) this.shook();
    const still = a.driving ? a.driving.speed < 1.6 : false; this.caught = on < 8 && still ? this.caught + dt : Math.max(0, this.caught - dt); if (this.caught > 5) this.fail('Boxed in', 'Keep moving. Don’t let them stop you.');
  }
  replace(u, me) {
    const c = u.car, n = NODES.filter(q => Math.hypot(q[0] - me.x, q[1] - me.z) > 40 && !this.streetView({ x: q[0], z: q[1] }, me) && !this.units.some(o => o !== u && Math.hypot(o.car.cp.x - q[0], o.car.cp.z - q[1]) < 12)).sort((p, q) => Math.hypot(p[0] - c.cp.x, p[1] - c.cp.z) - Math.hypot(q[0] - c.cp.x, q[1] - c.cp.z))[0]; u.still = 0; if (!n) return;
    const g = roadTo({ x: n[0], z: n[1] }, me); c.reset(n[0], this.a.terrain.hAt(n[0], n[1]) + 0.25, n[1], Math.atan2(g.x - n[0], g.z - n[1])); u.ai.rev = u.ai.stuck = 0;
  }
  streetView(from, to) { const ph = this.a.phys, dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz); if (d < 6) return true; return !ph.world.castRay(new ph.R.Ray({ x: from.x, y: 2.6, z: from.z }, { x: dx / d, y: 0, z: dz / d }), d - 3, true, ph.R.QueryFilterFlags.EXCLUDE_DYNAMIC | ph.R.QueryFilterFlags.EXCLUDE_KINEMATIC); }
  shook() { this.raised = false; this.heat = 0; this.away = 0; this.lostThem = true; for (const u of this.units) u.live = false; this.say(CLIENT, 'You’ve lost them. Come in quietly.'); if (this.stage === 'lose') this.go('away'); }

  // ---- the story ----
  get inside() { const p = this.a.player.pos; return Math.abs(p.x) < 6.9 && p.z > 48.1 && p.z < 66; }
  go(stage) { this.stage = stage; this.stageT = 0; if (stage === 'call') this.rang = false; }
  say(who, text) { this.sub.innerHTML = ''; if (who) { const b = document.createElement('b'); b.textContent = who + '  '; this.sub.append(b); } this.sub.append(text); this.subT = 2.2 + text.length * 0.055; }
  phoneCall(dt) {
    const ph = this.a.phone, host = ph.host, call = host.callState(); if (this.stageT > 1.6 && !this.rang) { this.rang = true; host.incoming(CLIENT); return; }
    if (!this.rang) return;
    if (this.line < 0) {
      if (call?.name === CLIENT && call.phase === 'incoming' && ph.open) { host.answer(); if (ph.os.pageId !== 'call') ph.os.push('call', CLIENT); }   // raising the phone is answering it
      if (call?.name === CLIENT && call.phase === 'connected') { this.line = 0; this.lineT = 0; this.say(CLIENT, CALL[0]); }
      else if (!call || call.name !== CLIENT) { ph.store.say(CLIENT, CALL.join(' ')); this.say(CLIENT, 'Not picking up? Fine. Read your messages.'); this.go('go'); }
      return;
    }
    this.lineT += dt; if (!call || call.name !== CLIENT) { if (this.line < CALL.length - 1) ph.store.say(CLIENT, CALL.slice(this.line).join(' ')); this.go('go'); return; }   // hung up early: the rest arrives as a message
    if (this.lineT > 2.2 + CALL[this.line].length * 0.05) { this.line++; this.lineT = 0; if (this.line >= CALL.length) { host.endCall(); ph.close(); this.go('go'); } else this.say(CLIENT, CALL[this.line]); }
  }
  step(dt) {
    const a = this.a, P = a.player, me = a.driving ? a.driving.cp : P.pos; this.t += dt; this.stageT += dt; if (this.over) { this.paint(); return; }
    if (P.hp < this.lastHp - 0.5) this.hits++; this.lastHp = P.hp; if (!P.alive) { this.fail('Knocked out', 'Guards who never see you go down in one hit. Come at them from behind.'); return; }
    const shots = a.guns.arsenal.shots || 0; if (shots !== this.shots) { this.shots = shots; for (const g of [this.guard, this.gunner]) if (far(g.pos, P.pos) < 24) g.social.wake?.(); }
    if (this.stage === 'call') this.phoneCall(dt);
    if (P.pos.x > 15.5 && P.pos.z < 34 && P.pos.y < 0.9 && !a.driving && !P.fall) { a.fx.play('splash', 1); P.pos.set(11.4, a.terrain.hAt(11.4, P.pos.z) + 0.2, clamp(P.pos.z, -124, 28)); P.prev.copy(P.pos); P.vel.set(0, 0, 0); a.phys.teleport(P); this.say('', 'Cold. Back on the quay.'); }
    if (this.stage !== 'call' && !this.hasGem) { if (this.inside) { if (this.stage !== 'inside') { this.saveAt('shop'); this.go('inside'); } } else if (this.stage === 'go' && far(me, { x: 0, z: 44 }) < 24) { this.saveAt('shop'); this.go('scout'); } }
    if (this.stage === 'call' && this.inside) this.go('inside');
    if (this.stage === 'away' && !this.lostThem && !this.raised && this.checkin > 0 && (this.checkin -= dt) <= 0) { this.raised = true; this.heat = 1; this.units[0].live = true; this.units[0].wait = 0; if (this.loud) { this.units[1] && (this.units[1].live = true, this.units[1].wait = 6); } this.say(CLIENT, 'Somebody noticed. There’s a patrol out looking.'); }
    if (this.stage === 'away' && this.raised && a.driving) { this.go('lose'); }
    if (['away', 'lose'].includes(this.stage) && a.driving && !this.fled) { this.fled = true; this.saveAt('escape'); }
    const e = this.end.transform.position; this.home = Math.abs(me.x - e[0]) < 7.5 && Math.abs(me.z - e[2]) < 13;
    if (this.home && this.hasGem) { if (this.raised) { if (this.stageT % 6 < dt) this.say(CLIENT, 'Not with them behind you. Lose them first.'); } else if (this.stage !== 'hand') { this.go('hand'); this.say(CLIENT, 'Shut the engine off. Let’s see it.'); } }
    this.chase(dt); if (this.over) return; this.act(dt); this.paint(); if ((this.subT -= dt) < 0) this.sub.textContent = '';
  }
  act(dt) {
    const a = this.a, P = a.player; let best = null, bd = 1e9; if (!a.driving && !a.seats.busy() && P.alive && !a.phone.open) for (const x of this.acts) { if (!x.if()) continue; const p = x.id === 'hand' ? this.fixer.pos : x.at, d = far(p, P.pos); if (d < x.r && d < bd && Math.abs(p.y - P.pos.y) < 2.4) { bd = d; best = x; } }
    if (best !== this.near) { this.near = best; this.hold = 0; } const need = best && (typeof best.hold === 'function' ? best.hold() : best.hold), down = a.input.keys.has('e') && P.state === 'free';
    if (best && down) { this.hold += dt; if (this.hold >= need) { this.hold = 0; this.near = null; best.do(); } } else this.hold = 0;
    this.prompt.style.opacity = best ? 1 : 0; if (best) { this.pText.textContent = typeof best.label === 'function' ? best.label() : best.label; this.pBar.style.transform = 'scaleX(' + clamp(this.hold / need, 0, 1) + ')'; }
  }
  goal() {
    const s = this.stage, c = this.car.cp, drive = this.a.driving === this.car, box = this.box.transform.position, e = this.end.transform.position;
    if (s === 'call') return [this.line < 0 ? 'Answer your phone  ·  O' : 'Listen to Mara'];
    if (s === 'go') return ['Go to Kloof Gold', { x: 0, y: 3, z: 47 }];
    if (s === 'scout') return this.cut ? ['Slip in through the back door  ·  F', { x: -4.3, y: 2, z: 66.4 }] : ['Cut the alarm in the alley, or walk in the front', { x: box[0], y: 2.2, z: box[2] }];
    if (s === 'inside') return this.hasKey || this.loud ? [this.hasKey ? 'Open the case' : 'Take the diamond', { x: 0, y: 2.4, z: 54.5 }] : ['Find the case key in the back office', { x: 6, y: 2, z: 63.4 }];
    if (s === 'away') return drive ? ['Drive to Boathouse 07', { x: e[0], y: 3, z: e[2] }] : [this.fled ? 'Get back in the car' : 'Get to your car', { x: c.x, y: 2.2, z: c.z }];
    if (s === 'lose') return drive || this.a.driving ? ['Lose the patrol'] : ['Get back in the car', { x: c.x, y: 2.2, z: c.z }];
    if (s === 'hand') return this.a.driving ? ['Step out  ·  F'] : ['Hand Mara the diamond  ·  E', { x: this.fixer.pos.x, y: 2.2, z: this.fixer.pos.z }];
    return [''];
  }

  // ---- checkpoints, failing and finishing ----
  saveAt(id) { if (this.cp?.id === id) return; this.cp = { id, t: this.t, cut: this.cut, loud: this.loud, raised: this.raised, hasKey: this.hasKey, looks: [...this.looks], taken: this.taken, gotten: [...(this.gotten || [])], hits: this.hits, tries: this.tries || 0, car: [this.car.cp.x, this.car.cp.z, this.car.yaw()] }; }
  resume(r) {
    const a = this.a, P = a.player; Object.assign(this, { t: r.t, cut: r.cut, loud: r.loud, hits: r.hits, tries: r.tries, looks: new Set(r.looks) }); this.cp = r; const put = (x, z, yaw) => { P.pos.set(x, a.terrain.hAt(x, z) + 0.15, z); P.prev.copy(P.pos); P.yaw = P.prevYaw = yaw; a.phys.teleport(P); a.rig.setView(yaw + Math.PI, 0.22, 5.2); a.rig.snap(); };
    if (r.cut) { const d = this.rt.interact.entries.get(this.back.id); if (d) d.locked = null; }
    if (r.id === 'shop') { this.car.reset(4, a.terrain.hAt(4, 26) + 0.12, 26, 0); put(6.6, 30, 0); this.go('scout'); }
    else { this.hasGem = true; this.fled = true; this.hide(this.gem); this.taken = r.taken; this.gotten = new Set(r.gotten); for (const l of this.loot) if (this.gotten.has(l.id)) this.hide(l); for (const g of [this.guard, this.gunner]) { g.pos.y = -30; g.hp = 0; g.state = 'dead'; } this.car.reset(3, a.terrain.hAt(3, 24) + 0.12, 24, Math.PI); put(5.6, 26, Math.PI); this.checkin = r.cut && !r.loud ? 60 : 14; this.raised = r.raised; if (r.raised) this.units.forEach((u, i) => { u.live = true; u.wait = 4 + i * 6; }); this.go('away'); }
    this.lastHp = P.hp;
  }
  fail(title, tip) { this.over = 'fail'; this.card(title, tip, [['Try again', () => this.again(this.cp)], ['Start over', () => this.again(null)]]); }
  finish() {
    this.over = 'done'; this.go('done'); this.hasGem = false; const pay = CASE_PAY + this.taken * GEM_PAY, clean = !this.loud && !this.lostThem, time = this.t, best = this.best(), rank = clean && !this.hits ? 'Ghost' : !this.loud ? 'Quiet hands' : this.hits < 4 ? 'Quick exit' : 'Loud and lucky';
    if (!best || pay > best.pay || pay === best.pay && time < best.time) try { gameStorage.setItem(BEST, JSON.stringify({ pay, time, rank })); } catch (e) { /* private mode */ }
    this.result = { pay, clean, time, rank, taken: this.taken, tries: this.tries || 0 }; this.a.fx.play('pickup', 1); this.a.events.emit('mission.complete', { mission: 'quay-job', note: rank });
    this.card(rank, null, [['Play again', () => this.again(null)], ['Stay in the city', () => this.closeCard()]], [['Paid', money(pay)], ['Time', mmss(time)], ['Extra stones', this.taken + ' of ' + this.loot.length], ['Alarm', this.loud ? 'Raised' : 'Never heard'], ['Hits taken', String(this.hits)], ...(best ? [['Best so far', money(best.pay) + '  ·  ' + mmss(best.time)]] : [])]);
  }
  best() { try { return JSON.parse(gameStorage.getItem(BEST)); } catch (e) { return null; } }
  again(cp) { const a = this.a; a.quayResume = cp ? { ...cp, tries: (cp.tries || 0) + 1 } : null; this.closeCard(); a.phone.open && a.phone.close(); if (a.driving) { a.driving.driver = null; a.driving = null; } a.lv.end(); a.lv.start(); }
  closeCard() { this.cardEl?.remove(); this.cardEl = null; removeEventListener('keydown', this.onKey, true); this.a.player.frozen = false; }

  // ---- on screen: one line of what to do, a marker for where, the prompt, what people say, and the card at the end ----
  dom() {
    const el = this.el = document.createElement('div'); el.className = 'quay'; el.innerHTML = `<style>.quay{position:fixed;inset:0;z-index:21;pointer-events:none;font:600 15px/1.35 -apple-system,system-ui,sans-serif;color:#f4f5f7}.quay .g{background:rgba(16,17,20,.62);backdrop-filter:blur(18px) saturate(1.3);-webkit-backdrop-filter:blur(18px) saturate(1.3);border:1px solid rgba(255,255,255,.16);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 12px 34px rgba(0,0,0,.3);border-radius:18px}
.quay .q-top{position:absolute;left:50%;top:calc(16px + env(safe-area-inset-top));transform:translateX(-50%);padding:11px 20px 12px;text-align:center;max-width:min(520px,72vw)}.quay .q-heat{height:3px;border-radius:2px;margin-top:8px;background:rgba(255,255,255,.18);overflow:hidden}.quay .q-heat i{display:block;height:100%;background:#fff;transform-origin:left}
.quay .q-sub{position:absolute;left:50%;bottom:calc(84px + env(safe-area-inset-bottom));transform:translateX(-50%);max-width:min(640px,84vw);text-align:center;font-size:18px;font-weight:500;text-shadow:0 1px 3px #000,0 0 12px rgba(0,0,0,.7)}.quay .q-sub b{font-weight:700}
.quay .q-ask{position:absolute;left:50%;bottom:calc(150px + env(safe-area-inset-bottom));transform:translateX(-50%);padding:10px 16px;display:flex;gap:10px;align-items:center;overflow:hidden;transition:opacity .15s;opacity:0}.quay kbd{font:700 13px/24px inherit;min-width:24px;text-align:center;border-radius:7px;background:rgba(255,255,255,.92);color:#111}.quay .q-ask i{position:absolute;left:0;right:0;bottom:0;height:3px;background:#fff;transform:scaleX(0);transform-origin:left}
.quay .q-mark{position:absolute;left:0;top:0;text-align:center;font-size:12px;font-weight:700;text-shadow:0 1px 3px #000}.quay .q-mark:before{content:"";display:block;width:12px;height:12px;margin:0 auto 5px;transform:rotate(45deg);background:#fff;border-radius:3px;box-shadow:0 1px 6px rgba(0,0,0,.6)}
.quay .q-card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(420px,88vw);padding:26px 26px 22px;pointer-events:auto;background:rgba(16,17,20,.82)}.quay h2{margin:0 0 6px;font-size:30px;line-height:1.1;letter-spacing:-.02em;font-weight:700}.quay p{margin:0 0 6px;opacity:.78;font-weight:500}.quay dl{display:grid;grid-template-columns:1fr auto;gap:9px 18px;margin:16px 0 4px;font-weight:500}.quay dt{opacity:.66}.quay dd{margin:0;font-variant-numeric:tabular-nums;font-weight:650;text-align:right}.quay .q-btns{display:flex;gap:10px;margin-top:18px}.quay button{flex:1;min-height:46px;border-radius:14px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.1);color:inherit;font:inherit;cursor:pointer}.quay button:first-child{background:#f4f5f7;color:#111}.quay button:focus-visible{outline:2px solid #fff;outline-offset:3px}</style>
<div class="q-top g" role="status" aria-live="polite"><span></span><div class="q-heat"><i></i></div></div><div class="q-mark"><span></span></div><div class="q-ask g"><kbd>E</kbd><span></span><i></i></div><div class="q-sub" aria-live="polite"></div>`;
    document.body.append(el); const $ = s => el.querySelector(s); this.banner = $('.q-top'); this.text = $('.q-top span'); this.heatEl = $('.q-heat'); this.mark = $('.q-mark'); this.sub = $('.q-sub'); this.prompt = $('.q-ask'); this.pText = $('.q-ask span'); this.pBar = $('.q-ask i'); this.subT = 0; this.v = new THREE.Vector3();
    this.onKey = e => { if (!this.cardEl) return; if (e.key === 'Enter' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); (document.activeElement?.closest?.('.q-card') ? document.activeElement : this.cardEl.querySelector('button')).click(); } };
  }
  card(title, tip, buttons, rows) {
    this.closeCard(); const c = this.cardEl = document.createElement('div'); c.className = 'q-card g'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', title); const h = document.createElement('h2'); h.textContent = title; c.append(h); if (tip) { const p = document.createElement('p'); p.textContent = tip; c.append(p); }
    if (rows) { const d = document.createElement('dl'); for (const [k, v] of rows) { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = v; d.append(a, b); } c.append(d); }
    const b = document.createElement('div'); b.className = 'q-btns'; for (const [t, f] of buttons) { const x = document.createElement('button'); x.type = 'button'; x.textContent = t; x.onclick = f; b.append(x); } c.append(b); this.el.append(c); if (document.pointerLockElement) document.exitPointerLock(); this.a.input.keys.clear(); this.a.player.frozen = true; if (this.a.driving) Object.assign(this.a.driving.input, { thr: 0, str: 0, brk: 1, hb: 1 }); addEventListener('keydown', this.onKey, true); b.firstChild.focus({ preventScroll: true });
    this.sub.textContent = ''; this.prompt.style.opacity = 0; this.mark.style.display = 'none'; this.banner.style.display = 'none';
  }
  paint() {
    if (this.cardEl) return; const a = this.a, [text, at] = this.goal(), hot = this.raised, eyes = Math.max(...[this.guard, this.gunner].map(g => g.alive && !g.social.on ? g.social.seen : 0));
    this.banner.style.display = text && !a.phone.open && !(this.stage === 'call' && a.phone.host.callState()?.phase === 'incoming' && this.stageT < 9) ? 'block' : 'none'; const line = eyes > 0.05 && !hot ? 'Someone’s looking this way' : text; if (line !== this.label) { this.label = line; this.text.textContent = line; }
    this.heatEl.style.display = hot || eyes > 0.05 ? 'block' : 'none'; this.heatEl.firstChild.style.transform = 'scaleX(' + (hot ? this.heat : eyes) + ')';
    const wp = at && { x: at.x, z: at.z, name: text }; if (this.mine === a.waypoint || !a.waypoint) this.mine = a.waypoint = wp || null;
    if (!at || a.phone.open) { this.mark.style.display = 'none'; return; }
    const v = this.v.set(at.x, at.y + a.terrain.hAt(at.x, at.z), at.z).project(a.camera), me = a.driving ? a.driving.cp : a.player.pos, d = Math.hypot(at.x - me.x, at.z - me.z), back = !inFront(v, a.camera); let x = (back ? -v.x : v.x), y = (back ? -v.y : v.y); if (back) y = -0.8; x = clamp(x, -0.92, 0.92); y = clamp(y, -0.7, 0.72);
    this.mark.style.display = d < 2.5 ? 'none' : 'block'; this.mark.style.transform = `translate(${((x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; const m = Math.round(d) + ' m'; if (m !== this.dist) { this.dist = m; this.mark.lastChild.textContent = m; }
  }
  dispose() {
    this.closeCard(); this.el.remove(); for (const o of this.hidden) o.visible = true; if (this.a.waypoint === this.mine) this.a.waypoint = null; const h = this.a.phone.host; if (h.callState()?.name === CLIENT) h.endCall(true);
    this.gunner.character.setGun(null); this.gunner.sentry = null; for (const u of this.units) for (const l of u.lamps) { l.removeFromParent(); l.material.dispose(); l.geometry.dispose(); }
  }
}
