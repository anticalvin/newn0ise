// NavWalker: the navigation layer of a walking person. It is an actor's `social` brain (the same slot Civilian and Social use), so it plugs into the
// existing combat loop: the fighter brain clears the intent each step, this sets it. Layers: intent (goal) -> navigation (Detour crowd agent on the
// navmesh: routes, corners, off-mesh links, avoidance of other walkers) -> locomotion (the actor's own gait, physics and animation follow the agent;
// nothing teleports except an off-mesh link) -> interaction (closed doors on the route are opened before crossing).
// No LLM and no hidden randomness: wander goals come from the seeded stream the walker was created with.
import { LOCO } from './locomotion.js';
// analog stick magnitude that makes the actor travel at speed s (inverse of locomotion.gaitSpeed): up to half tilt walks, then blends to jog
export const magFor = (s, L = LOCO) => s <= 0.05 ? 0 : s <= L.walk ? 0.5 * s / L.walk : s <= L.jog ? 0.5 + 0.3 * (s - L.walk) / (L.jog - L.walk) : Math.min(1, 0.8 + 0.2 * (s - L.jog) / (L.run - L.jog));
const DOOR_REACH = 1.45, STATE = { idle: 'idle', walk: 'walk', door: 'door', link: 'link', flee: 'flee', lost: 'lost' };
export class NavWalker {
  constructor(svc, actor, o = {}) {
    this.svc = svc; this.actor = actor; this.mode = o.mode || 'wander'; this.pace = o.pace ?? 1.4;   // metres per second the person wants to travel (walk 1.4, jog 3)
     this.home = o.home || [actor.pos.x, actor.pos.z]; this.radius = o.radius ?? 40; this.route = (o.route || []).map(p => p.slice());
    this.routeI = 0; this.loop = o.loop !== false; this.idle = o.idle || [1.5, 6]; this.rnd = o.rnd || Math.random; this.state = STATE.idle; this.idleT = this.rnd() * 2; this.goal = null; this.agent = null; this.plan = null;
    this.mood = 'calm'; this.hostile = false; this.fleeT = 0; this.hp0 = actor.hp; this.stuckT = 0; this.lastPos = [actor.pos.x, actor.pos.z]; this.doorT = 0; this.doorId = null; this.opened = 0; this.trips = 0; this.replans = 0; this.linkN = 0; this.said = 0;
    svc.walkers.add(this);
  }
  get goalName() { return this.goal ? `${this.goal[0].toFixed(1)},${this.goal[2].toFixed(1)}` : null; }
  addressed(kind) { const L = kind === 'insult' ? ['Keep moving.', 'Not today.'] : ['Morning.', 'Hello.', 'Excuse me, I am late.']; return L[this.said++ % L.length]; }
  startle(point) { this.fleeT = 4; this.threat = point; }
  dispose() { this.svc.walkers.delete(this); this.dropAgent(); }
  dropAgent() { if (this.agent && this.svc.crowd) { try { this.svc.crowd.removeAgent(this.agent); } catch (e) { /* mesh was rebuilt */ } } this.agent = null; }
  info() { return { state: this.state, mode: this.mode, goal: this.goal && this.goal.map(v => +v.toFixed(2)), trips: this.trips, doorsOpened: this.opened, replans: this.replans, links: this.linkN, route: this.plan && this.plan.length }; }
  pickGoal() {
    const s = this.svc;
    if (this.mode === 'route' && this.route.length) { const p = this.route[this.routeI % this.route.length]; this.routeI = this.loop ? (this.routeI + 1) % this.route.length : Math.min(this.routeI + 1, this.route.length - 1); return p.length === 2 ? [p[0], this.actor.pos.y, p[1]] : p.slice(); }
    for (let i = 0; i < 24; i++) { const p = s.randomPoint(this.rnd); if (!p) return null; if (Math.hypot(p[0] - this.home[0], p[2] - this.home[1]) > this.radius) continue; if (Math.hypot(p[0] - this.actor.pos.x, p[2] - this.actor.pos.z) < 5) continue; return p; }
    return null;
  }
  setGoal(p) {
    const s = this.svc, a = this.actor, r = s.path([a.pos.x, a.pos.y, a.pos.z], p); this.plan = r.ok ? r.points : null; this.gates = r.ok ? r.doors : []; if (!r.ok) { this.goal = null; this.state = STATE.lost; this.idleT = 1; return false; }
    this.goal = r.points[r.points.length - 1]; this.state = STATE.walk; this.stuckT = 0; this.lastPos = [a.pos.x, a.pos.z]; this.trips++; s.drawPath && s.drawPath(r.points);
    if (!this.agent) this.agent = s.addAgent([a.pos.x, a.pos.y, a.pos.z], { maxSpeed: this.pace, radius: 0.36, maxAcceleration: 5 + this.pace }); if (this.agent) this.agent.requestMoveTarget({ x: this.goal[0], y: this.goal[1], z: this.goal[2] }); return true;
  }
  stop(it) { it.mx = it.mz = 0; it.run = false; }
  update(dt) {
    const a = this.actor, it = a.intent, s = this.svc; if (!a.alive) { this.dropAgent(); return; }
    if (!s.ready || !s.crowd) { this.stop(it); if (!s.building && !s.ready && s.autoBuild) s.build().catch(() => {}); return; }
    if (a.hp < this.hp0 - 0.5) { this.hp0 = a.hp; this.fleeT = 6; this.threat = this.threat || (a.app.player && a.app.player.pos); }
    if (['down', 'getup', 'hit', 'attack'].includes(a.state) || a.frozen || a.poseOverride) { this.stop(it); if (this.agent && this.agent.teleport) this.agent.teleport({ x: a.pos.x, y: a.pos.y, z: a.pos.z }); return; }
    if (this.fleeT > 0) { this.fleeT -= dt; this.mood = 'scared'; if (this.threat) { const dx = a.pos.x - this.threat.x, dz = a.pos.z - this.threat.z, d = Math.hypot(dx, dz) || 1; it.mx = dx / d; it.mz = dz / d; it.run = true; it.analog = false; } this.state = STATE.flee; if (this.fleeT <= 0) { this.mood = 'calm'; this.goal = null; this.state = STATE.idle; this.dropAgent(); } return; }
    it.run = false; it.analog = true;
    if (this.agent && !s.crowd.agents[this.agent.agentIndex]) this.agent = null;   // the crowd was rebuilt with the mesh
    if (!this.goal) {
      this.stop(it); if ((this.idleT -= dt) > 0) { this.state = STATE.idle; return; }
      const g = this.pickGoal(); if (!g || !this.setGoal(g)) this.idleT = 0.7 + this.rnd(); return;
    }
    if (!this.agent) { this.agent = s.addAgent([a.pos.x, a.pos.y, a.pos.z], { maxSpeed: this.pace, radius: 0.36, maxAcceleration: 5 + this.pace }); if (!this.agent) return; this.agent.requestMoveTarget({ x: this.goal[0], y: this.goal[1], z: this.goal[2] }); }   // the mesh was rebuilt under a walker: it rejoins the new crowd
    const ap = this.agent.position(), v = this.agent.velocity(), dxa = ap.x - a.pos.x, dza = ap.z - a.pos.z;
    // an off-mesh connection (jump, climb, drop): the crowd animates the agent across it and the person is carried with it
    if (this.agent.state() === 2) {
      this.state = STATE.link; if (!this.linking) { this.linking = true; this.linkN++; } a.pos.set(ap.x, ap.y, ap.z); a.prev.copy(a.pos); a.vel.set(0, 0, 0); a.onGround = false; if (a.app.phys && a.app.phys.ready) a.app.phys.teleport(a); return;
    }
    this.linking = false;
    if (Math.hypot(dxa, dza) > 1.4) { this.agent.teleport({ x: a.pos.x, y: a.pos.y, z: a.pos.z }); this.agent.requestMoveTarget({ x: this.goal[0], y: this.goal[1], z: this.goal[2] }); }   // the body fell behind (blocked, knocked): the agent comes back to it
    // arrival
    const gd = Math.hypot(this.goal[0] - a.pos.x, this.goal[2] - a.pos.z);
    if (gd < 0.7 || (gd < 1.4 && Math.hypot(v.x, v.z) < 0.08)) { this.goal = null; this.plan = null; this.stop(it); this.idleT = this.idle[0] + this.rnd() * (this.idle[1] - this.idle[0]); this.state = STATE.idle; this.dropAgent(); return; }
    // doors: a closed door on the way is opened first, then crossed
    const door = this.closedDoorAhead(a, dxa, dza);
    if (door) {
      this.state = STATE.door; this.stop(it); const dx = door.x - a.pos.x, dz = door.z - a.pos.z; a.yaw = Math.atan2(dx, dz); it.mx = 0; it.mz = 0;
      if ((this.doorT -= dt) <= 0) { const iw = this.iw(), de = iw && iw.entries.get(door.id); const r = iw && de && !de.st.open && !de.moving ? iw.perform(a, door.id, 'open') : null; this.doorT = 0.8; if (r && r.ok) this.opened++; }
      return;
    }
    // a door on the route is crossed on its centre line: line up one metre before it, then walk straight through (a doorway is barely wider than a person)
    const gate = this.gateTarget(a);
    if (gate) { this.state = STATE.walk; this.agent.teleport({ x: a.pos.x, y: a.pos.y, z: a.pos.z }); const gx = gate[0] - a.pos.x, gz = gate[1] - a.pos.z, gl = Math.hypot(gx, gz) || 1, m = magFor(Math.min(this.pace, 1.1, 0.4 + gl)); it.mx = gx / gl * m; it.mz = gz / gl * m; this.stuckT = 0; return; }
    // follow the agent: a point slightly ahead of it, scaled by how fast it wants to go
    const sp = Math.hypot(v.x, v.z), near = this.nearDoor(a), lead = near ? 0.04 : 0.2, tx = ap.x + v.x * lead - a.pos.x, tz = ap.z + v.z * lead - a.pos.z, d = Math.hypot(tx, tz);
    if (d < 0.04 || sp < 0.03 && d < 0.3) this.stop(it); else { const m = magFor(Math.min(this.pace * 1.15, sp + d * 2.2)); it.mx = tx / d * m; it.mz = tz / d * m; }
    this.state = STATE.walk;
    // stuck: no progress for 2.5 s while asked to move
    const moved = Math.hypot(a.pos.x - this.lastPos[0], a.pos.z - this.lastPos[1]); this.stuckT += dt; if (moved > 0.3) { this.stuckT = 0; this.lastPos = [a.pos.x, a.pos.z]; }
    if (this.stuckT > 2.5) { this.stuckT = 0; this.replans++; this.agent.teleport({ x: a.pos.x, y: a.pos.y, z: a.pos.z }); if (this.replans % 3 === 0) { this.goal = null; this.idleT = 0.2; } else this.agent.requestMoveTarget({ x: this.goal[0], y: this.goal[1], z: this.goal[2] }); }
  }
  gateTarget(a) {
    if (!this.gates || !this.gates.length) return null;
    for (const id of this.gates) {
      const d = this.svc.doors.find(x => x.id === id); if (!d || Math.abs(d.y - a.pos.y) > 1.5) continue; const nx = Math.sin(d.yaw), nz = Math.cos(d.yaw), tx = nz, tz = -nx;
      const sgn = (this.goal[0] - a.pos.x) * nx + (this.goal[2] - a.pos.z) * nz >= 0 ? 1 : -1, ax = a.pos.x - d.x, az = a.pos.z - d.z, along = (ax * nx + az * nz) * sgn, lat = ax * tx + az * tz;
      if (along > 1.1 || along < -2.6) continue;
      if (along < -1.1 && Math.abs(lat) > 0.12 || along < -1.6) return [d.x - nx * sgn * 1.0, d.z - nz * sgn * 1.0];   // line up
      return [d.x + nx * sgn * (along + 0.7), d.z + nz * sgn * (along + 0.7)];                                         // straight through the centre line
    }
    return null;
  }
  nearDoor(a) { for (const d of this.svc.doors) if (Math.abs(d.y - a.pos.y) < 1.5 && Math.hypot(d.x - a.pos.x, d.z - a.pos.z) < 2.6) return true; return false; }
  iw() { const A = this.actor.app; return A.lv && A.lv.rt ? A.lv.rt.interact : A._iw || null; }
  closedDoorAhead(a, dx, dz) {
    const iw = this.iw(); if (!iw || !this.svc.doors.length) return null; const l = Math.hypot(dx, dz) || 1;
    for (const d of this.svc.doors) {
      const e = iw.entries.get(d.id); if (!e || e.st.open || e.moving) { if (e && e.moving && Math.hypot(d.x - a.pos.x, d.z - a.pos.z) < DOOR_REACH) return d; continue; }
      const ex = d.x - a.pos.x, ez = d.z - a.pos.z, dist = Math.hypot(ex, ez); if (dist > DOOR_REACH || Math.abs(d.y - a.pos.y) > 1.5) continue; if ((ex * dx + ez * dz) / (dist * l || 1) > 0.2) return d;
    }
    return null;
  }
}
