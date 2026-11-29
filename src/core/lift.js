// Lift controller: one runtime object that `call` and `ride` affordances (interactx.js) talk to. The cabin is a child group of the lift entity that slides between stops;
// doors are leaves at each landing. The safe floor transition: while the cabin moves, the rider is held to the cabin floor (frozen and carried), so they can never fall
// through the shaft or be left behind, and the landing doors are solid unless the cabin is there with its doors fully open. Stops are heights in the entity's local space.
// Sequence: close doors -> move (eased) -> open doors -> release the rider. Events: interaction.called / rode, then lift.arrived.
import * as THREE from 'three';

const V = new THREE.Vector3(), ease = t => t * t * (3 - 2 * t);
export class Lift {
  constructor({ cabin, doors, stops, names, speed = 1.7 }) {
    this.cabin = cabin; this.doors = doors; this.stops = stops; this.names = names; this.speed = speed; this.y = stops[0]; this.cur = 0; this.to = 0; this.phase = 'idle'; this.t = 0; this.rider = null; this.off = new THREE.Vector3(); this.door = stops.map((_, i) => i === 0 ? 1 : 0); this.from = 0; this.dist = 0;
    this.apply();
  }
  at() { return this.phase === 'idle' ? this.cur : -1; }
  busy() { return this.phase !== 'idle'; }
  doorsOpen(i = this.cur) { return this.phase === 'idle' && this.door[i] > 0.95; }
  next() { return (this.cur + 1) % this.stops.length; }
  name(i) { return this.names[i] || 'Level ' + i; }
  nextName() { return this.name(this.next()); }
  // is this actor standing inside the cabin (local xz and near the cabin floor)?
  inside(actor) { this.cabin.updateMatrixWorld(true); V.set(actor.pos.x, actor.pos.y, actor.pos.z); this.cabin.worldToLocal(V); return Math.abs(V.x) < 1.0 && Math.abs(V.z) < 1.0 && V.y > -0.4 && V.y < 0.6; }
  board(w, actor) { this.cabin.updateMatrixWorld(true); V.set(actor.pos.x, actor.pos.y, actor.pos.z); this.cabin.worldToLocal(V); this.off.copy(V); this.rider = actor; actor.frozen = true; actor.vel && actor.vel.set(0, 0, 0); }
  send(stop, actor) { if (this.phase !== 'idle') return; this.to = stop; if (stop === this.cur) { this.phase = 'opening'; this.t = 0; return; } this.rider = actor || this.rider; this.phase = 'closing'; this.t = 0; }
  apply() { this.cabin.position.y = this.y; this.doors.forEach(d => { const k = this.door[d.stop]; d.left.position.x = -d.w / 4 - k * d.w * 0.26; d.right.position.x = d.w / 4 + k * d.w * 0.26; }); }
  tick(w, e, dt) {
    const A = w.a;
    if (this.phase === 'closing') { this.t += dt / 0.7; this.door[this.cur] = 1 - ease(Math.min(1, this.t)); if (this.t >= 1) { this.door[this.cur] = 0; this.phase = 'moving'; this.t = 0; this.from = this.y; this.dist = Math.abs(this.stops[this.to] - this.y); w.refresh(); A.refreshColliders && A.refreshColliders(); } }
    else if (this.phase === 'moving') {
      this.t += dt * this.speed / Math.max(0.5, this.dist); const k = ease(Math.min(1, this.t)); this.y = this.from + (this.stops[this.to] - this.from) * k;
      if (this.rider) { this.cabin.updateMatrixWorld(true); this.cabin.localToWorld(V.copy(this.off)); this.rider.pos.copy(V); this.rider.prev.copy(V); this.rider.vel && this.rider.vel.set(0, 0, 0); if (A.phys && A.phys.ready) A.phys.teleport(this.rider); }
      if (this.t >= 1) { this.y = this.stops[this.to]; this.cur = this.to; this.phase = 'opening'; this.t = 0; }
    }
    else if (this.phase === 'opening') {
      this.t += dt / 0.7; this.door[this.cur] = ease(Math.min(1, this.t));
      if (this.t >= 1) { this.door[this.cur] = 1; this.phase = 'idle'; e.moving = false; e.by = null; const r = this.rider; this.rider = null; if (r) { r.frozen = false; r.vel && r.vel.set(0, 0, 0); } w.refresh(); A.refreshColliders && A.refreshColliders(); /* the cabin floor must be solid under the rider's feet at once, not next microtask */ w.a.events.emit('lift.arrived', { entity: e.id, stop: this.cur, name: this.name(this.cur), actor: r ? r.id : null }); }
    }
    this.apply();
  }
  reset() { this.release(); this.y = this.stops[0]; this.cur = this.to = 0; this.phase = 'idle'; this.t = 0; this.door = this.stops.map((_, i) => i === 0 ? 1 : 0); this.apply(); }
  release() { if (this.rider) { this.rider.frozen = false; this.rider = null; } }
}
