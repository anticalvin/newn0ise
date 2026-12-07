// Components: data a placed entity carries (rec.components.<name>) that the fixed step actually READS.
// Records stay plain JSON; runtime state (hp, timers, who is inside) lives in ComponentWorld and dies on Stop.
// Working: health, trigger, pickup, spawner. Declared only (no system yet): character, weapon, vehicle, ai, audio, emitter, script, light.
// Any entity can get or lose one of the four with `component.add` / `component.remove`, whatever its prefab.
import * as THREE from 'three';
import { field, validateParams } from './schema.js';

export const DATA_COMPONENTS = {
  health: { label: 'Health', schema: [field('max', 'number', { min: 1, max: 100000, default: 100, label: 'Max health' }), field('regen', 'number', { min: 0, max: 1000, default: 0, label: 'Regen per second' }), field('onDeath', 'enum', { options: ['hide', 'keep'], default: 'hide', label: 'On death' })] },
  trigger: { label: 'Trigger', schema: [field('size', 'vec3', { min: 0.1, max: 200, default: [3, 2, 3], label: 'Size' }), field('who', 'enum', { options: ['player', 'any'], default: 'player', label: 'Who' }), field('once', 'bool', { default: false, label: 'Only once' })] },
  pickup: { label: 'Pickup', schema: [field('kind', 'string', { default: 'coin', label: 'Kind' }), field('amount', 'number', { min: 0, max: 100000, default: 1, label: 'Amount' }), field('radius', 'number', { min: 0.2, max: 20, default: 1.2, label: 'Radius' }), field('respawn', 'number', { min: 0, max: 3600, default: 0, label: 'Respawn seconds (0 = never)' })] },
  spawner: { label: 'Spawner', schema: [field('prefab', 'string', { default: 'prop.crate', label: 'Prefab' }), field('every', 'number', { min: 0.2, max: 3600, default: 5, label: 'Every seconds' }), field('max', 'int', { min: 1, max: 50, default: 3, label: 'Keep at most' }), field('offset', 'vec3', { min: -100, max: 100, default: [0, 1, 0], label: 'Offset' })] },
};
export const isDataComponent = n => Object.prototype.hasOwnProperty.call(DATA_COMPONENTS, n);
export const validateComponent = (name, params, bad) => validateParams(DATA_COMPONENTS[name].schema, params || {}, (c, m, p) => bad(c, m.replace('parameters.', 'components.' + name + '.'), (p || '').replace('parameters.', 'components.' + name + '.')));
export const describeComponents = () => Object.fromEntries(Object.entries(DATA_COMPONENTS).map(([n, d]) => [n, { label: d.label, parameters: d.schema.map(f => ({ name: f.name, type: f.type, min: f.min, max: f.max, default: f.default, options: f.options })) }]));

const _p = new THREE.Vector3(), _l = new THREE.Vector3();
export class ComponentWorld {
  constructor(app) { this.a = app; this.t = 0; this.hp = new Map(); this.inside = new Set(); this.fired = new Set(); this.gone = new Map(); this.spawn = new Map(); this.spawned = []; this.vars = {}; this.off = []; this.build(); }
  get E() { return this.a.entities; }
  build() { this.hp.clear(); this.E.recs.forEach(r => { if (r.components.health) this.hp.set(r.id, r.components.health.max); }); }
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
      const c = r.components; if (!(c.health || c.trigger || c.pickup || c.spawner)) return; const o = this.obj(id); if (!o) return; o.getWorldPosition(_p);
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
    });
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
  snapshot() { return { hp: Object.fromEntries(this.hp), vars: { ...this.vars }, spawned: this.spawned.length }; }
  dispose() { for (const x of this.spawned) if (this.E.recs.has(x.id)) this.E.remove(x.id); this.spawned = []; for (const id of [...this.gone.keys()]) this.hide(id, false); this.hp.clear(); this.inside.clear(); }
}
