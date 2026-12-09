// Ownership: what the player owns and how they changed it. Two separate things, like everything in the living-world layer:
//   AUTHORED (DefSet 'carpart'): the catalogue a designer edits: paint, wheel and interior options. Play never writes it.
//   SAVED (Garage.snapshot): owned vehicle INSTANCES. An instance has a stable id (`own.1`, never reused, even after it is lost) that outlives the scene vehicle it is
//   bound to, plus its paint / wheels / interior choice and what it has been through. The garage place, repairs and recovery all go through the commands below, so the
//   in-world panel, the phone and a coding agent do exactly the same thing.
const clone = o => JSON.parse(JSON.stringify(o));
const num = v => typeof v === 'number' && Number.isFinite(v);
const HEX = /^#[0-9a-fA-F]{6}$/;
export const SLOTS = ['paint', 'wheels', 'interior'];
export function blankPart(id, name, src = {}) { return { id, name: name || id, rev: 1, slot: src.slot || 'paint', value: src.value || '#728b92', size: 1 }; }
export function checkPart(p) {
  const out = [], bad = (path, msg) => out.push({ path, msg });
  if (!p || typeof p.id !== 'string' || !/^[a-z0-9][a-z0-9._-]{1,47}$/.test(p.id)) bad('id', 'id is 2 to 48 characters of a-z, 0-9, dot, dash, underscore, like "paint.slate".');
  if (!p || typeof p.name !== 'string' || !p.name.trim()) bad('name', 'Give the part a name.'); if (!p) return out;
  if (!SLOTS.includes(p.slot)) bad('slot', 'slot is one of ' + SLOTS.join(', ') + '.');
  if (typeof p.value !== 'string' || !HEX.test(p.value)) bad('value', 'value is a colour like "#728b92" (paint body, rim or seat colour).');
  if (p.slot === 'wheels' && (!num(p.size) || p.size < 0.85 || p.size > 1.25)) bad('size', 'size is the wheel scale, 0.85 to 1.25.');
  return out;
}
// the garage place: where customising and repair work, and the bay a recovered car is brought back to
export const checkGarage = g => { const out = [], bad = (path, msg) => out.push({ path, msg }); if (!g || typeof g.id !== 'string') return [{ path: 'id', msg: 'The garage record keeps its id.' }]; for (const k of ['x', 'z', 'bayX', 'bayZ']) if (!num(g[k])) bad(k, k + ' must be a number (metres).'); if (!num(g.radius) || g.radius < 2 || g.radius > 40) bad('radius', 'radius is how close you and the car must be, 2 to 40 metres.'); if (!num(g.bayYaw)) bad('bayYaw', 'bayYaw is a number (radians).'); return out; };

export const freshGarage = () => ({ v: 1, seq: 0, retired: [], owned: {}, bound: {}, log: [] });
export class Garage {
  // parts: DefSet of carpart; place: DefSet with one 'garage.place' record; host: {vehicles(), vehicle(sceneId), position(sceneId), facts() -> {x,z,inVehicle,vehicle}, move(sceneId, x, z, yaw), apply(sceneId, look), repair(sceneId), emit(type,data), day()}
  constructor(parts, place, host) { this.parts = parts; this.place = place; this.host = host; this.state = freshGarage(); }
  get g() { return this.place.get('garage.place'); }
  snapshot() { return clone(this.state); }
  restore(s) { this.state = freshGarage(); if (s && s.v === 1) Object.assign(this.state, clone(s)); this.applyAll(); }
  reset() { this.state = freshGarage(); this.applyAll(); }
  list() { return Object.values(this.state.owned); }
  byScene(sceneId) { const id = this.state.bound[sceneId]; return id ? this.state.owned[id] : null; }
  look(o) { const p = k => this.parts.get(o[k]); return { paint: (p('paint') || {}).value, rim: (p('wheels') || {}).value, wheelSize: (p('wheels') || {}).size || 1, interior: (p('interior') || {}).value }; }
  applyAll() { for (const sceneId of this.host.vehicles()) { const o = this.byScene(sceneId); this.host.apply(sceneId, o ? this.look(o) : null); } }
  log(entry) { this.state.log.push({ day: this.host.day(), ...entry }); while (this.state.log.length > 30) this.state.log.shift(); }
  // take ownership of a scene vehicle (the first time only: asking again returns the same instance)
  claim(sceneId, defaults = {}) {
    if (!this.host.vehicle(sceneId)) return { ok: false, code: 'garage.unknown', msg: 'No vehicle "' + sceneId + '" in this world.' };
    const have = this.byScene(sceneId); if (have) return { ok: true, id: have.id, msg: 'Already yours.', existing: true };
    const id = 'own.' + (++this.state.seq), v = this.host.vehicle(sceneId);
    const first = slot => (this.parts.list.find(p => p.slot === slot) || {}).id || null;
    this.state.owned[id] = { id, scene: sceneId, model: v.profile, name: defaults.name || v.name || v.profile, paint: defaults.paint || first('paint'), wheels: defaults.wheels || first('wheels'), interior: defaults.interior || first('interior'), claimedDay: this.host.day(), changes: 0, repairs: 0, recoveries: 0 };
    this.state.bound[sceneId] = id; this.log({ kind: 'claim', id }); this.host.apply(sceneId, this.look(this.state.owned[id])); this.host.emit('garage.claimed', { id, scene: sceneId }); return { ok: true, id, msg: 'Added to your garage.' };
  }
  release(id) { const o = this.state.owned[id]; if (!o) return { ok: false, code: 'garage.unknown', msg: 'You do not own "' + id + '".' }; delete this.state.owned[id]; delete this.state.bound[o.scene]; this.state.retired.push(id); this.host.apply(o.scene, null); this.log({ kind: 'release', id }); return { ok: true, msg: 'Removed. The id ' + id + ' is retired and will not be reused.' }; }
  // the garage must be close, and so must the car
  near(sceneId) {
    const f = this.host.facts(), g = this.g, p = this.host.position(sceneId); if (!g || !p) return 'no garage here';
    if (Math.hypot(f.x - g.x, f.z - g.z) > g.radius) return 'you are not at the garage';
    if (Math.hypot(p.x - g.x, p.z - g.z) > g.radius) return 'the car is not at the garage (use Recover)'; return null;
  }
  customize(id, change, commit = true) {
    const o = this.state.owned[id]; if (!o) return { ok: false, code: 'garage.unknown', msg: 'You do not own "' + id + '". Run garage.list.' };
    const next = { ...o }; for (const slot of SLOTS) if (change[slot] !== undefined) { const part = this.parts.get(change[slot]); if (!part) return { ok: false, code: 'garage.part', msg: 'No part "' + change[slot] + '". Run carpart.list.' }; if (part.slot !== slot) return { ok: false, code: 'garage.slot', msg: part.name + ' is a ' + part.slot + ' part, not ' + slot + '.' }; next[slot] = part.id; }
    const why = this.near(o.scene); if (why) return { ok: false, code: 'garage.far', msg: 'Cannot change it: ' + why + '.' };
    if (!commit) return { ok: true, preview: this.look(next), msg: 'Preview only.' };
    const changed = SLOTS.filter(s => next[s] !== o[s]); if (!changed.length) return { ok: true, msg: 'Nothing changed.', changed };
    o.prev = Object.fromEntries(changed.map(s => [s, o[s]])); Object.assign(o, Object.fromEntries(changed.map(s => [s, next[s]]))); o.changes++; this.log({ kind: 'customize', id, changed });
    this.host.apply(o.scene, this.look(o)); this.host.emit('garage.customized', { id, changed }); return { ok: true, changed, msg: 'Updated ' + changed.join(', ') + '.' };
  }
  revert(id) { const o = this.state.owned[id]; if (!o || !o.prev) return { ok: false, code: 'garage.nothing', msg: 'Nothing to revert.' }; const why = this.near(o.scene); if (why) return { ok: false, code: 'garage.far', msg: 'Cannot change it: ' + why + '.' }; const prev = o.prev; delete o.prev; Object.assign(o, prev); this.host.apply(o.scene, this.look(o)); this.log({ kind: 'revert', id }); return { ok: true, msg: 'Went back to the last look.' }; }
  repair(id) { const o = this.state.owned[id]; if (!o) return { ok: false, code: 'garage.unknown', msg: 'You do not own "' + id + '".' }; const why = this.near(o.scene); if (why) return { ok: false, code: 'garage.far', msg: 'Cannot repair it: ' + why + '.' }; const v = this.host.vehicle(o.scene); if (!(v.damage > 0.5)) return { ok: true, msg: 'No damage to repair.', repaired: false }; this.host.repair(o.scene); o.repairs++; this.log({ kind: 'repair', id }); this.host.emit('garage.repaired', { id }); return { ok: true, repaired: true, msg: 'Repaired.' }; }
  // bring a car back to the garage bay from anywhere. Not while you are in it, and not onto a bay that is taken by another vehicle.
  recover(id) {
    const o = this.state.owned[id]; if (!o) return { ok: false, code: 'garage.unknown', msg: 'You do not own "' + id + '".' }; const f = this.host.facts(), g = this.g;
    if (f.inVehicle === o.scene) return { ok: false, code: 'garage.occupied', msg: 'You are driving it.' };
    for (const sid of this.host.vehicles()) if (sid !== o.scene) { const p = this.host.position(sid); if (p && Math.hypot(p.x - g.bayX, p.z - g.bayZ) < 3) return { ok: false, code: 'garage.bay', msg: 'The garage bay is taken by another vehicle.' }; }
    const here = this.host.position(o.scene); if (here && Math.hypot(here.x - g.bayX, here.z - g.bayZ) < 1) return { ok: true, msg: 'Already in the garage.', recovered: false };
    this.host.move(o.scene, g.bayX, g.bayZ, g.bayYaw); o.recoveries++; this.log({ kind: 'recover', id }); this.host.emit('garage.recovered', { id }); return { ok: true, recovered: true, msg: 'Delivered to the garage.' };
  }
  view(o) { const v = this.host.vehicle(o.scene), p = this.host.position(o.scene), g = this.g, f = this.host.facts(); return { ...clone(o), look: this.look(o), damage: v ? Math.round(v.damage) : 0, at: p ? { x: +p.x.toFixed(1), z: +p.z.toFixed(1) } : null, distance: p ? Math.round(Math.hypot(p.x - f.x, p.z - f.z)) : null, inGarage: !!(p && g && Math.hypot(p.x - g.bayX, p.z - g.bayZ) < g.radius), driving: f.inVehicle === o.scene }; }
  exec(c) {
    switch (c.cmd) {
      case 'garage.list': return { ok: true, vehicles: this.list().map(o => this.view(o)), retired: [...this.state.retired] };
      case 'garage.claim': return this.claim(c.scene || c.vehicle, c.defaults);
      case 'garage.release': return this.release(c.id);
      case 'garage.customize': return this.customize(c.id, c.change || {}, c.preview ? false : true);
      case 'garage.revert': return this.revert(c.id);
      case 'garage.repair': return this.repair(c.id);
      case 'garage.recover': return this.recover(c.id);
      case 'garage.log': return { ok: true, log: this.state.log.slice(-(c.limit || 10)) };
      case 'garage.progress.reset': this.reset(); return { ok: true, msg: 'Ownership cleared. The parts catalogue is unchanged.' };
      default: return null;
    }
  }
}
