// The law of the street: what counts as a crime, who saw it, and what happens when you take someone's car.
// Pure rules are exported and tested in node; Law is the thin layer that owns the angry drivers and the wanted-stars readout.
//   - a crime counts in full only when someone could see it (a person or driver within WITNESS_R of the spot, or an officer); an unseen one still counts a little
//   - stealing a car pulls the driver out; they chase you on foot, shouting, for CHASE_S seconds or until you are CHASE_LOSE metres ahead, then give up and walk off
//   - punching people, shooting, running people down and killing raise heat (police.js turns heat into stars and units); a stolen car is a matter of who saw it and phoned (wanted.js)
import * as THREE from 'three';
import { board } from './boarding.js';
import { Theft } from './theft.js';
import { VEHICLE_CLASSES, pickClass } from '../../../src/core/vehclasses.js';

export const WITNESS_R = 55, UNSEEN = 0.25, CHASE_S = 16, CHASE_LOSE = 34, GRAB_R = 3.8, FLEE_S = 7;
export const THEFT = 1.1;                                   // heat for taking a car in front of someone: one star, two with a fight on top
export const witnessed = (list, x, z, r = WITNESS_R) => list.some(p => Math.hypot(p.x - x, p.z - z) < r);
export const heatFor = (base, seen) => base * (seen ? 1 : UNSEEN);
/** state of one angry driver: chase, then give up, then leave. Returns the new state name for time t (seconds since the grab) and distance d to the player. */
export function driverState(t, d, hurt) { if (t > CHASE_S + FLEE_S) return 'gone'; if (t > CHASE_S || d > CHASE_LOSE) return 'giveup'; return hurt ? 'chase' : 'chase'; }
export function nearestCar(actors, x, z, r = GRAB_R) {
  let best = null, bd = r;
  for (const a of actors) { if (a.kind !== 'car' || a.tier !== 'near' || a.gone || a.wreck > 0) continue; const d = Math.hypot(a.x - x, a.z - z); if (d < bd) { bd = d; best = a; } }
  return best;
}

export class Law {
  constructor(world) { this.w = world; this.drivers = []; this.stats = { jacked: 0, gaveUp: 0 }; this.el = null; this.last = -1; this.theft = new Theft(this); }
  /** people who could see a crime at (x,z): near pedestrians, near traffic cars (their drivers), officers */
  witnesses() {
    const w = this.w, out = [];
    for (const a of w.sim.actors.values()) if (a.tier === 'near' && !a.dead && !a.gone && (a.kind === 'ped' || a.kind === 'car')) out.push(a);
    if (w.police) for (const o of w.police.officers) if (o.alive) out.push({ x: o.ac.pos.x + w.origin.x, z: o.ac.pos.z + w.origin.z });
    for (const d of this.drivers) out.push({ x: d.ac.pos.x + w.origin.x, z: d.ac.pos.z + w.origin.z });
    return out;
  }
  seen(x, z) { return witnessed(this.witnesses(), x, z); }
  /** F beside someone's car: pull them out and drive off. Returns a message when it happened. */
  carjack() {
    const w = this.w; if (w.driving || w.home || w.god || !w.region) return null;
    const a = nearestCar([...w.sim.actors.values()], w.walker.x, w.walker.z); if (!a) return null;
    const id = VEHICLE_CLASSES[a.vc] ? a.vc : pickClass(0.1), c = w.car, hx = Math.sin(a.yaw), hz = Math.cos(a.yaw);
    const x = a.x, z = a.z, yaw = a.yaw, tint = w.sim.look(a);
    a.gone = true; a.v = 0;                                      // the traffic car leaves the simulation (its id stays, so reloading the tile never brings it back)
    c.setClass(id); if (tint && tint.color) c.bodyMat.color.setHSL(...tint.color); else c.setHue(a.hue || 0.1);
    c.x = x; c.z = z; c.yaw = yaw; c.speed = 0; c.steer = 0; c.y = w.groundAt(x, z); c.root.visible = true; w.stuck = 0;
    w.nearK = null; board(w, true); w.driving = true; w.brawl.holster(); w.a.cam.dist = Math.min(8, Math.max(w.a.cam.dist, 6.4));
    if (String(a.id).startsWith('job#')) { this.stats.given = (this.stats.given || 0) + 1; return { ok: true, msg: 'The keys are in it' }; }   /* the car that comes with a job is yours to take */
    this.spawnDriver(x - Math.cos(yaw) * 2.0, z + Math.sin(yaw) * 2.0, yaw, a);
    w.sim.events.emit('theft', x, z, { strength: this.seen(x, z) ? 1 : UNSEEN, radius: 45, ttl: 20, by: 'player', car: true }); w.police?.bulletin.theft(x, z, this.drivers.at(-1)?.ac);
    w.sim.events.emit('fight', x, z, { strength: 0.6, radius: 40, ttl: 12, by: null });   // bystanders panic, the player is not charged for it twice
    this.stats.jacked++; try { navigator.vibrate && navigator.vibrate([25, 30, 25]); } catch {}
    return { ok: true, msg: 'You took the car · the driver is coming after you' };
  }
  spawnDriver(x, z, yaw, a) {
    const w = this.w, ox = w.origin.x, oz = w.origin.z, r = (Math.abs(parseInt(String(a.id).replace(/\D/g, '').slice(0, 6) || '1')) % 5);
    const pal = [{ jacket: 0x6b7f5e, pants: 0x2a2f3a }, { jacket: 0x9a4b3a, pants: 0x1e2024 }, { jacket: 0x3d5a80, pants: 0x2c2c30 }, { jacket: 0xb8a15a, pants: 0x23303f }, { jacket: 0x7a7a7a, pants: 0x3a4a5e }][r];
    const ac = w.a.combat.add('brawler', x - ox, z - oz, yaw, { palette: { ...pal, skin: [0xb98363, 0x8d5a3c, 0xd9a67e, 0x6a4129, 0xf1c8a5][r], hair: 0x15110d, trim: 0x111111 } });
    ac.noRespawn = true; ac.name = 'driver'; ac.driver = true; if (ac.brain) { ac.brain.aggro = true; ac.brain.mode = 'approach'; }
    this.drivers.push({ ac, t: 0, state: 'chase' });
  }
  update(dt) {
    this.theft.update(dt);
    const w = this.w, me = w.driving ? w.car : w.walker;
    for (const d of [...this.drivers]) {
      d.t += dt; const dx = d.ac.pos.x + w.origin.x - me.x, dz = d.ac.pos.z + w.origin.z - me.z, st = driverState(d.t, Math.hypot(dx, dz));
      if (st === 'chase' && d.ac.brain) d.ac.brain.aggro = true;
      if (st === 'giveup' && d.state === 'chase') { d.state = 'giveup'; if (d.ac.brain) { d.ac.brain.aggro = false; d.ac.brain.mode = 'idle'; d.ac.brain.update = () => {}; d.ac.faceTarget = false; } this.stats.gaveUp++; w.say('The driver gives up', 2200); }
      if (st === 'giveup' && d.ac.intent) { const k = Math.hypot(dx, dz) || 1; d.ac.intent.mx = dx / k; d.ac.intent.mz = dz / k; d.ac.intent.run = true; }   // walks (runs) off, away from you
      if (st === 'gone' || d.ac.state === 'dead' && d.t > 8) { w.a.combat.remove(d.ac); this.drivers.splice(this.drivers.indexOf(d), 1); }
    }
  }
  dispose() { this.theft.dispose(); for (const d of this.drivers) try { this.w.a.combat.remove(d.ac); } catch {} this.drivers.length = 0; }
}
