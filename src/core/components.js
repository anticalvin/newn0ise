// Components: data a placed entity carries (rec.components.<name>) that the fixed step actually READS.
// Records stay plain JSON; runtime state (hp, timers, who is inside) lives in ComponentWorld and dies on Stop.
// talk and use are read by interact.js: they give any object, or any person, a prompt the player can answer with F.
// Working: health, trigger, pickup, spawner, character, weapon, ai, talk, use, motion, emitter, sound (the last three: life.js). Declared only (no system yet): vehicle, audio, script, light.
// Any entity can get or lose one of the four with `component.add` / `component.remove`, whatever its prefab.
import * as THREE from 'three';
import { field, validateParams } from './schema.js';
import { Arsenal } from './arsenal.js';
import { MOTIONS, LOOKS, HUMS } from './life.js';

export const DATA_COMPONENTS = {
  health: { label: 'Health', schema: [field('max', 'number', { min: 1, max: 100000, default: 100, label: 'Max health' }), field('regen', 'number', { min: 0, max: 1000, default: 0, label: 'Regen per second' }), field('onDeath', 'enum', { options: ['hide', 'keep'], default: 'hide', label: 'On death' })] },
  trigger: { label: 'Trigger', schema: [field('size', 'vec3', { min: 0.1, max: 200, default: [3, 2, 3], label: 'Size' }), field('who', 'enum', { options: ['player', 'any'], default: 'player', label: 'Who' }), field('once', 'bool', { default: false, label: 'Only once' })] },
  pickup: { label: 'Pickup', schema: [field('kind', 'string', { default: 'coin', label: 'Kind' }), field('amount', 'number', { min: 0, max: 100000, default: 1, label: 'Amount' }), field('radius', 'number', { min: 0.2, max: 20, default: 1.2, label: 'Radius' }), field('respawn', 'number', { min: 0, max: 3600, default: 0, label: 'Respawn seconds (0 = never)' })] },
  spawner: { label: 'Spawner', schema: [field('prefab', 'string', { default: 'prop.crate', label: 'Prefab' }), field('every', 'number', { min: 0.2, max: 3600, default: 5, label: 'Every seconds' }), field('max', 'int', { min: 1, max: 50, default: 3, label: 'Keep at most' }), field('offset', 'vec3', { min: -100, max: 100, default: [0, 1, 0], label: 'Offset' })] },
};
Object.assign(DATA_COMPONENTS, {
  // who an entity is: its team, how fast it moves (ai reads this) and what it does to the player on contact
  character: { label: 'Character', schema: [field('team', 'enum', { options: ['player', 'enemy', 'neutral'], default: 'enemy', label: 'Team' }), field('speed', 'number', { min: 0, max: 40, default: 3, label: 'Speed (m/s)' }), field('contactDamage', 'number', { min: 0, max: 10000, default: 0, label: 'Contact damage per second' }), field('contactRange', 'number', { min: 0.2, max: 10, default: 1.2, label: 'Contact range' })] },
  // an Arsenal (arsenal.js) owned by the entity: the same weapon state machine the player's views use
  weapon: { label: 'Weapon', schema: [field('weapon', 'string', { default: 'pistol', label: 'Weapon id' }), field('mags', 'number', { min: 0, max: 100, default: 4, label: 'Reserve magazines' }), field('range', 'number', { min: 1, max: 500, default: 25, label: 'Range' }), field('autofire', 'bool', { default: false, label: 'Fires at its ai target in range' })] },
  // simple behaviours, moved in the fixed step: idle, follow, flee, patrol
  ai: { label: 'AI', schema: [field('behaviour', 'enum', { options: ['idle', 'follow', 'flee', 'patrol'], default: 'follow', label: 'Behaviour' }), field('target', 'string', { default: 'player', label: 'Target (player or entity id)' }), field('sight', 'number', { min: 1, max: 500, default: 40, label: 'Sight range' }), field('stopAt', 'number', { min: 0, max: 50, default: 1.2, label: 'Stop distance' }), field('leg', 'vec3', { min: -200, max: 200, default: [6, 0, 0], label: 'Patrol leg' })] },
});
Object.assign(DATA_COMPONENTS, {
  talk: { label: 'Talk', schema: [field('conversation', 'string', { default: '', label: 'Conversation' }), field('prompt', 'string', { default: 'Talk', label: 'Prompt' }), field('reach', 'number', { min: 0.5, max: 12, step: 0.1, default: 2.4, label: 'Reach (m)' })] },
  use: { label: 'Usable', schema: [field('prompt', 'string', { default: 'Use', label: 'Prompt' }), field('reach', 'number', { min: 0.5, max: 12, step: 0.1, default: 2, label: 'Reach (m)' }), field('once', 'bool', { default: false, label: 'Only once' }), field('wait', 'number', { min: 0, max: 600, default: 0.5, label: 'Ready again after (s)' })] },
});
// bring it to life (life.js): move over and over, give off particles, make a sound
Object.assign(DATA_COMPONENTS, {
  motion: { label: 'Movement', schema: [field('kind', 'enum', { options: MOTIONS, default: 'spin', label: 'Movement' }), field('seconds', 'number', { min: 0.1, max: 600, step: 0.1, default: 3, label: 'Time (s)' }), field('axis', 'enum', { options: ['y', 'x', 'z'], default: 'y', label: 'Turns around' }), field('by', 'vec3', { min: -500, max: 500, default: [4, 0, 0], label: 'How far (m)' }), field('pause', 'number', { min: 0, max: 600, step: 0.1, default: 0.5, label: 'Wait at each end (s)' }), field('height', 'number', { min: 0, max: 100, step: 0.05, default: 0.4, label: 'Height (m)' }), field('degrees', 'number', { min: 0, max: 180, step: 1, default: 30, label: 'Swing (degrees)' }), field('radius', 'number', { min: 0, max: 200, step: 0.1, default: 3, label: 'Radius (m)' }), field('offset', 'number', { min: 0, max: 1, step: 0.05, default: 0, label: 'Start part-way (0 to 1)' }), field('on', 'bool', { default: true, label: 'On from the start' })] },
  emitter: { label: 'Particles', schema: [field('look', 'enum', { options: Object.keys(LOOKS), default: 'fire', label: 'Look' }), field('size', 'number', { min: 0.1, max: 10, step: 0.1, default: 1, label: 'Size' }), field('amount', 'number', { min: 0.1, max: 4, step: 0.1, default: 1, label: 'Amount' }), field('on', 'bool', { default: true, label: 'On from the start' })] },
  sound: { label: 'Sound', schema: [field('kind', 'enum', { options: Object.keys(HUMS), default: 'fire', label: 'Sound' }), field('volume', 'number', { min: 0, max: 1, step: 0.05, default: 0.5, label: 'Volume' }), field('reach', 'number', { min: 1, max: 300, step: 1, default: 20, label: 'Heard from (m)' }), field('on', 'bool', { default: true, label: 'On from the start' })] },
});
// the settings that matter for the kind chosen; the others are kept but not shown
const USES = { spin: ['axis', 'seconds'], slide: ['by', 'seconds', 'pause'], hover: ['height', 'seconds'], swing: ['degrees', 'axis', 'seconds'], circle: ['radius', 'seconds'] };
export const shownFields = (name, have, fields) => name === 'motion' ? fields.filter(f => ['kind', 'offset', 'on', ...(USES[have.kind] || [])].includes(f.name)) : fields;
export const isDataComponent = n => Object.prototype.hasOwnProperty.call(DATA_COMPONENTS, n);
export const validateComponent = (name, params, bad) => validateParams(DATA_COMPONENTS[name].schema, params || {}, (c, m, p) => bad(c, m.replace('parameters.', 'components.' + name + '.'), (p || '').replace('parameters.', 'components.' + name + '.')));
export const describeComponents = () => Object.fromEntries(Object.entries(DATA_COMPONENTS).map(([n, d]) => [n, { label: d.label, parameters: d.schema.map(f => ({ name: f.name, type: f.type, min: f.min, max: f.max, default: f.default, options: f.options })) }]));

const _p = new THREE.Vector3(), _l = new THREE.Vector3();
export class ComponentWorld {
  constructor(app) { this.a = app; this.t = 0; this.hp = new Map(); this.inside = new Set(); this.fired = new Set(); this.gone = new Map(); this.spawn = new Map(); this.spawned = []; this.vars = {}; this.off = []; this.arms = new Map(); this.home = new Map(); this.build(); }
  get E() { return this.a.entities; }
  build() { this.hp.clear(); this.E.recs.forEach(r => { if (r.components.health) this.hp.set(r.id, r.components.health.max); }); }
  // the weapon table both player views use (weapondef.js); an entity's weapon component picks one by id
  defOf(k) { const W = this.a.shooter && this.a.shooter.WEAPONS && this.a.shooter.WEAPONS[k]; return W ? { mag: W.mag, reserve: W.reserve, reload: W.reload, cooldown: 1 / W.rate, auto: W.auto, name: W.name, dmg: W.dmg, pellets: W.pellets || 1 } : null; }
  arsenal(id) {
    let A = this.arms.get(id); if (A) return A; const rec = this.E.recs.get(id), c = rec && rec.components.weapon; if (!c) return null;
    const d = this.defOf(c.weapon); if (!d) return null; A = new Arsenal(k => this.defOf(k), (t, e) => this.emit(t, e), id); A.give(c.weapon); A.cd = 0; A.ammo[c.weapon].reserve = Math.round(d.mag * c.mags); this.arms.set(id, A); return A;
  }
  // fire an entity's weapon. With a target (entity id or "player") in range, the hit lands: damage = weapon damage x pellets. Returns {ok, result, hit?}.
  fire(id, target) {
    const rec = this.E.recs.get(id), c = rec && rec.components.weapon; if (!c) return { ok: false, code: 'component.missing', msg: `"${id}" has no weapon component. Add one with {"cmd":"component.add","id":"${id}","component":"weapon"}` };
    const A = this.arsenal(id); if (!A) return { ok: false, code: 'weapon.unknown', msg: `Unknown weapon "${c.weapon}". Run {"cmd":"weapon.list"} for the ids.` };
    const r = A.fire(); if (r !== 'fired') return { ok: true, result: r };
    const d = this.defOf(c.weapon), at = target && this.pos(target); let hit = false;
    if (at && this.pos(id).distanceTo(at) <= c.range) { hit = true; this.hurt(target, d.dmg * d.pellets, id); }
    return { ok: true, result: 'fired', hit, mag: A.state.mag };
  }
  pos(ref) { if (ref === 'player') return this.a.player ? new THREE.Vector3(this.a.player.pos.x, this.a.player.pos.y + 0.9, this.a.player.pos.z) : null; const o = this.obj(ref); return o ? o.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.9, 0)) : null; }
  // damage to the player or an entity with health
  hurt(ref, n, by) {
    if (ref === 'player') { const P = this.a.player; if (!P || !P.alive) return; P.hp = Math.max(0, P.hp - n); P.hurtT = 2.5; this.a.fx && this.a.fx.play && this.a.fx.play('hurt', 0.8); P.checkDeath && P.checkDeath(); this.emit('player.hurt', { amount: n, by, hp: P.hp }); }
    else if (this.E.recs.get(ref) && this.E.recs.get(ref).components.health) this.damage(ref, n);
  }
  obj(id) { const rt = this.E.rt.get(id); return rt && rt.object; }
  emit(type, d) { this.a.events && this.a.events.emit(type, d); }
  actors() { const A = this.a, out = []; if (A.player && A.player.alive !== false) out.push(['player', A.player.pos]); if (A.combat) for (const x of A.combat.actors) if (x && x !== A.player && x.alive !== false) out.push([x.id, x.pos]); return out; }
  // damage or heal an entity that has a health component. Returns {ok, hp, dead}.
  damage(id, amount) {
    const rec = this.E.recs.get(id), h = rec && rec.components.health; if (!h) return { ok: false, code: 'component.missing', msg: `"${id}" has no health component. Add one with {"cmd":"component.add","id":"${id}","component":"health"}` };
    if (!this.hp.has(id)) this.hp.set(id, h.max); const was = this.hp.get(id); if (was <= 0) return { ok: true, hp: 0, dead: true };
    const hp = Math.max(0, Math.min(h.max, was - amount)); this.hp.set(id, hp);
    this.emit(amount >= 0 ? 'health.damaged' : 'health.healed', { entity: id, amount: Math.abs(amount), hp });
    if (hp <= 0) { this.emit('entity.died', { entity: id }); if (h.onDeath !== 'keep') this.hide(id, true); }
    return { ok: true, hp, dead: hp <= 0 };
  }
  hide(id, on) { const o = this.obj(id); if (o) { if (on) { if (!this.gone.has(id)) this.gone.set(id, o.visible); o.visible = false; } else { o.visible = this.gone.get(id) ?? true; this.gone.delete(id); } } }
  tick(dt) {
    this.t += dt; const who = this.actors();
    this.E.recs.forEach((r, id) => {
      const c = r.components; if (!(c.health || c.trigger || c.pickup || c.spawner || c.ai || c.character)) return; const o = this.obj(id); if (!o) return; o.getWorldPosition(_p);
      if (c.health) { const h = this.hp.get(id); if (h === undefined) this.hp.set(id, c.health.max); else if (c.health.regen && h > 0 && h < c.health.max) this.hp.set(id, Math.min(c.health.max, h + c.health.regen * dt)); }
      if (c.trigger && !(c.trigger.once && this.fired.has(id))) {
        o.updateMatrixWorld(true); const [w, hh, d] = c.trigger.size;
        for (const [who2, pos] of who) {
          if (c.trigger.who === 'player' && who2 !== 'player') continue; _l.copy(pos); o.worldToLocal(_l); const k = id + '|' + who2, inn = Math.abs(_l.x) <= w / 2 && Math.abs(_l.z) <= d / 2 && _l.y >= -0.1 && _l.y <= hh;
          if (inn && !this.inside.has(k)) { this.inside.add(k); this.fired.add(id); this.emit('trigger.enter', { entity: id, actor: who2 }); } else if (!inn && this.inside.has(k)) { this.inside.delete(k); this.emit('trigger.exit', { entity: id, actor: who2 }); }
        }
      }
      if (c.pickup) {
        const back = this.gone.has(id) && this.pickBack && this.pickBack.get(id);
        if (this.gone.has(id)) { if (back && this.t >= back) { this.hide(id, false); this.pickBack.delete(id); } }
        else { const pl = who.find(w => w[0] === 'player'); if (pl && Math.hypot(pl[1].x - _p.x, pl[1].z - _p.z) <= c.pickup.radius && Math.abs(pl[1].y + 0.8 - _p.y) < 2.2) this.collect(id, c.pickup); }
      }
      if (c.spawner) this.runSpawner(id, c.spawner);
      if (c.ai && !(c.health && this.hp.get(id) <= 0)) this.runAi(id, c, o, dt, who);
      if (c.character && c.character.contactDamage > 0 && !(c.health && this.hp.get(id) <= 0)) { const pl = who.find(w => w[0] === 'player'); if (pl && Math.hypot(pl[1].x - _p.x, pl[1].z - _p.z) <= c.character.contactRange) this.hurt('player', c.character.contactDamage * dt, id); }
    });
    this.arms.forEach(A => A.step(dt));
  }
  runAi(id, c, o, dt, who) {
    const a = c.ai, sp = (c.character ? c.character.speed : 3); let h = this.home.get(id); if (!h) this.home.set(id, h = { x: o.position.x, y: o.position.y, z: o.position.z, dy: o.position.y - this.a.terrain.hAt(o.position.x, o.position.z), t: 0 });
    let tx = null, tz = null, dir = 1; const tp = a.behaviour === 'patrol' ? null : this.pos(a.target);
    if (a.behaviour === 'patrol') { h.t += dt * sp / Math.max(1, Math.hypot(a.leg[0], a.leg[2])); const ph = Math.abs(((h.t % 2) + 2) % 2 - 1); tx = h.x + a.leg[0] * (1 - ph); tz = h.z + a.leg[2] * (1 - ph); }
    else if (tp && a.behaviour !== 'idle' && tp.distanceTo(o.getWorldPosition(new THREE.Vector3())) <= a.sight) { tx = tp.x; tz = tp.z; dir = a.behaviour === 'flee' ? -1 : 1; }
    if (tx !== null) {
      const dx = (tx - o.position.x) * dir, dz = (tz - o.position.z) * dir, dist = Math.hypot(dx, dz);
      if (a.behaviour === 'patrol') { o.position.x = tx; o.position.z = tz; } else if (dist > (dir > 0 ? a.stopAt : 0)) { const s = Math.min(sp * dt, dir > 0 ? dist - a.stopAt : sp * dt); o.position.x += dx / dist * s; o.position.z += dz / dist * s; }
      if (dist > 0.01) o.rotation.y = Math.atan2(dx, dz);
      o.position.y = this.a.terrain.hAt(o.position.x, o.position.z) + h.dy;
    }
    if (c.weapon && c.weapon.autofire && tp && a.behaviour !== 'patrol') this.fire(id, a.target);
  }
  collect(id, p) {
    if (p.kind === 'health' && this.a.player) { const P = this.a.player; P.hp = Math.min(P.maxHp, P.hp + p.amount); } else this.vars[p.kind] = (this.vars[p.kind] || 0) + p.amount;
    this.emit('pickup.collected', { entity: id, kind: p.kind, amount: p.amount }); this.hide(id, true);
    if (p.respawn > 0) { this.pickBack = this.pickBack || new Map(); this.pickBack.set(id, this.t + p.respawn); }
  }
  runSpawner(id, s) {
    let st = this.spawn.get(id); if (!st) this.spawn.set(id, st = { at: this.t + s.every });
    this.spawned = this.spawned.filter(x => this.E.recs.has(x.id)); const mine = this.spawned.filter(x => x.from === id);
    if (this.t < st.at || mine.length >= s.max) return; st.at = this.t + s.every;
    const o = this.obj(id), p = o.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(...s.offset)); let r;
    try { r = this.E.create({ prefab: s.prefab, position: [p.x, p.y, p.z], tags: ['spawned'] }); } catch (e) { st.at = Infinity; this.emit('spawner.failed', { entity: id, msg: e.message }); return; }
    this.spawned.push({ id: r.id, from: id }); this.emit('spawner.spawned', { entity: id, spawned: r.id });
  }
  snapshot() { return { hp: Object.fromEntries(this.hp), vars: { ...this.vars }, spawned: this.spawned.length, weapons: Object.fromEntries([...this.arms].map(([k, A]) => [k, A.snapshot()])) }; }
  dispose() { for (const x of this.spawned) if (this.E.recs.has(x.id)) this.E.remove(x.id); this.spawned = []; for (const id of [...this.gone.keys()]) this.hide(id, false); this.home.forEach((h, id) => { const o = this.obj(id); if (o) o.position.set(h.x, h.y, h.z); }); this.home.clear(); this.arms.clear(); this.hp.clear(); this.inside.clear(); }
}
