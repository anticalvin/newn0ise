// How many people and cars are round you. The tiles hold a steady population of their own, spread over a whole square kilometre; that leaves any one street thin. This keeps the streets you can actually see at the
// number they should have for the kind of street, the hour and the shops on it, by bringing walkers and cars in where you cannot see them arrive and letting them go once they are far behind.
// The people it brings are ordinary people of the sim: they cross, run, queue, drive and can be spoken to like any other. Pure rules first: node tests them.
import { walkable } from './walkway.js';
import {trafficDemand,trafficBirthClear} from './traffic-lanes.js';
import { direction } from './roads.js';
import { pedestrianRoad } from './streetlife.js';
import {viewTest} from './lod.js';

const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* people out of doors by hour, 0 to 1: home before dawn, a rush, a full midday, an evening where there is something open */
export const footHour = (h, zone) => { const day = sm(5, 7.5, h) * (1 - sm(18.5, 22, h)), night = zone === 'centre' ? .42 : zone === 'beach' ? .25 : zone === 'kasi' ? .3 : .08, late = h > 12 ? 1 - .7 * sm(23.2, 24, h) : .3 * (1 - sm(1, 4, h)); return Math.max(day * (.82 + .18 * Math.max(sm(6.5, 7.5, h) * (1 - sm(8.5, 9.5, h)), sm(15.5, 16.5, h) * (1 - sm(17.8, 18.8, h)))), night * late, .03); };
/* cars on the road by hour: two rushes, and a road that is never quite empty */
export const roadHour = h => .14 + .62 * sm(5, 7, h) * (1 - sm(18.5, 23, h)) + .24 * Math.max(sm(6, 7, h) * (1 - sm(9, 10, h)), sm(15, 16.5, h) * (1 - sm(18, 19.5, h)));
/* walkers to a kilometre of pavement, by zone, before the pull of the shops */
const FEET = { centre: 88, kasi: 74, beach: 56, industrial: 48, rail: 30, suburb: 40, harbour: 36, under: 24 };
export const feetOn = (zone, pull, hour) => (FEET[zone] || 6) * (1 + 1.6 * (pull || 0)) * footHour(hour, zone);
/* cars to a kilometre of road, by class: what a lane carries without standing still */
const WHEELS = { motorway: 54, trunk: 50, primary: 46, secondary: 41, tertiary: 31, residential: 10, unclassified: 12, living_street: 4 };
export const wheelsOn = (cls, hour) => { const link = /_link$/.test(cls || ''), k = (cls || '').replace('_link', ''); return (WHEELS[k] || 0) * (link ? .4 : 1) * roadHour(hour); };
/* a square whose plan is still being made: the shops on the street say what kind of street it is, so nobody waits for the plan to have company */
export const guess = e => (e.pull || 0) > .3 ? 'centre' : /^(primary|secondary|tertiary|pedestrian)$/.test(e.c) ? 'kasi' : 'suburb';
export const REACH = { foot: 230, car: 330 }, MOST = { foot: 300, car: 200 };
/* the street you are on matters most: how much more, or less, a street this far off should hold */
export const nearer = d => d < 70 ? 3.1 : d < 130 ? 1.7 : .7;
/* on the move, the street you are heading into matters as much as the one you are in, and the one you have left hardly at all. ahead: -1 behind to 1 in front of the way you are going */
export const lead = (d, ahead, speed) => speed < 1.8 ? nearer(d) : ahead > .3 ? Math.max(nearer(d), 3.1 - .9 * sm(150, REACH.foot, d)) : ahead < -.25 && d > 60 ? .2 : nearer(d);
/* may somebody appear at this distance? At first, anywhere but on top of you; after that only where you are not looking, or far enough off to be small. ahead: -1 behind you to 1 in front */
export const unseen = (kind, d, ahead, first) => first ? d > (kind === 'car' ? 26 : 9) : kind === 'car' ? d > 215 || ahead < .1 && d > 95 : d > 165 || ahead < .1 && d > 45;

/* Cold population fill may happen in the covered startup, not while travelling.
   A camera-facing birth is only distant; rear-view uses the rendered camera,
   rather than the stored gameplay yaw. The margin is the same as Sim.render. */
export function carBirthGate(w,f,first) {
 const initial=first&&!w.driving;
 const c=w.a.cam, lx=-Math.sin(c.yaw),lz=-Math.cos(c.yaw),camera=w.a.camera,
       see=camera?.isCamera&&w.origin ? viewTest(camera) : null;
 return p=>{
   if(w.tilePending?.(p.x,p.z))return false;
   const dx=p.x-f.x,dz=p.z-f.z,d=Math.hypot(dx,dz),ahead=(dx*lx+dz*lz)/(d||1);
   if(initial)return d>26;
   if(d<=95)return false;
   return d>215 || (see?!see(p.x-w.origin.x,camera.position.y-1,p.z-w.origin.z,d):ahead<.1);
 };
}
/* After a shot or a fight nobody new comes walking into it. How much of the usual crowd a street may be topped up to, by seconds since the last trouble: none at first, all of it two minutes on */
export const nerve = since => sm(35, 130, since);
export const FRIGHT = 120;   // metres: trouble further off than this empties no street here
export class Flow {
  constructor(world) { this.w = world; this.n = 0; this.ids = new Set(); this.t = 0; this.stats = { feet: 0, wheels: 0, wantFeet: 0, wantWheels: 0 }; this.on = true; }
  clear() { const A = this.sim?.actors; if (A) for (const id of this.ids) { const a = A.get(id); if (a && !a.rig) A.delete(id); } this.ids.clear(); this.sim = null; this.last = null; }
  /* the streets within reach, each with the number it should carry */
  streets(f, hour, go = { x: 0, z: 0, v: 0 }) {
    const w = this.w, G = w.graph, foot = [], car = [], seen = new Set(), R = REACH.car, at = (x, z) => { const t = w.tileAt(x, z); if (!t || t.state !== 'ready') return null; const p = w.stage?.sets.get(t.key)?.L.at; return p ? p(x - t.ox, z - t.oz)?.zone ?? 'open' : w.region ? '' : 'open'; };
    for (let i = Math.floor((f.x - R) / 128); i <= Math.floor((f.x + R) / 128); i++) for (let j = Math.floor((f.z - R) / 128); j <= Math.floor((f.z + R) / 128); j++) for (const e of G.cells.get(i + ',' + j) || []) {
      if (seen.has(e)) continue; seen.add(e); if (e.len < 6 || G.closed.has(e.way)) continue; const x = (e.a.x + e.b.x) / 2, z = (e.a.z + e.b.z) / 2, d = Math.hypot(x - f.x, z - f.z); if (d > R) continue;
      if (e.cls.car && e.len > 18 && e.c !== 'service' && e.c !== 'track') { const ahead=d>1?((x-f.x)*go.x+(z-f.z)*go.z)/d:0,forward=go.v>8&&ahead>.35?1.12:1;const n = trafficDemand(e,wheelsOn(e.c,hour)) * e.len / 1000 * (direction(e.r) ? .8 : 1) * (d < 150 ? 1.5 : 1)*forward; if (n > 0) car.push([e, n, d]); }
      if (d < REACH.foot && pedestrianRoad(e) && !(e.r.deck || e.r.tunnel === 'yes')) { const known = at(x, z), zone = known === '' ? guess(e) : known; if (zone && walkable(G, e)) foot.push([e, feetOn(zone, e.pull, hour) * e.len / 1000 * (e.cls.car ? 1 : .6) * lead(d, d > 1 ? ((x - f.x) * go.x + (z - f.z) * go.z) / d : 0, go.v), d]); }
    }
    return { foot, car };
  }
  update(dt) {
    const w = this.w, sim = w.sim; if (sim !== this.sim) { this.ids.clear(); this.sim = sim; this.last = null; this.first = 14; } if (!this.on || !sim || w.profile || w.home || !w.ready || !w.region && !w.land) return; if ((this.t -= dt) > 0) return; this.t = .3;
    const f = w.focus(), hour = w.a.env.p.time, A = sim.actors; if (this.last && Math.hypot(f.x - this.last.x, f.z - this.last.z) > 260) { this.first = 14; this.net = null; this.go = null; } const go = this.go ||= { x: 0, z: 0, v: 0, X: 0, Z: 0 };
    if (this.last && sim.time > this.lastT) { const q = sim.time - this.lastT, k = Math.min(1, q / 1.2); go.X += ((f.x - this.last.x) / q - go.X) * k; go.Z += ((f.z - this.last.z) / q - go.Z) * k; go.v = Math.hypot(go.X, go.Z); if (go.v > .1) { go.x = go.X / go.v; go.z = go.Z / go.v; } } this.last = { x: f.x, z: f.z }; this.lastT = sim.time;
    if (!this.net || Math.hypot(this.net.x - f.x, this.net.z - f.z) > 45 || Math.abs(this.net.h - hour) > .4 || sim.time - this.net.at > 9 || this.first > 0 || go.v > 1.8 && this.net.gx * go.x + this.net.gz * go.z < .7) { const s = this.streets(f, hour, go), sum = l => l.reduce((a, q) => a + q[1], 0); this.net = { ...s, gx: go.x, gz: go.z, x: f.x, z: f.z, h: hour, at: sim.time, F: Math.min(MOST.foot, sum(s.foot)), C: Math.min(MOST.car, sum(s.car)) }; }
    const E = sim.events.list; for (const e of E) if ((e.kind === 'shot' || e.kind === 'fight') && Math.hypot(e.x - f.x, e.z - f.z) < FRIGHT) this.scare = Math.max(this.scare ?? -999, sim.time - (sim.events.t - e.t0)); if (w.police?.stars > 1) this.scare = sim.time; const brave = nerve(sim.time - (this.scare ?? -999)); this.stats.brave = brave;
    const N = this.net, cars = [],obstacles=[]; let feet = 0; for (const a of A.values()) { if (a.gone || a.still || !a.x && !a.z || a.tier === 'far') continue; const d = Math.abs(a.x - f.x) + Math.abs(a.z - f.z); if (a.kind === 'car') { if (d < REACH.car * 1.35){obstacles.push(a);if(!a.kerb&&!a.loose&&!(a.wreck>sim.time))cars.push(a);} } else if (d < REACH.foot * 1.3) feet++; }
    /* the ones left behind go; and when the street empties for the night, so do the ones out of sight */ const calm = feet > N.F * 1.35 + 6;
    const c = w.a.cam, lx = -Math.sin(c.yaw), lz = -Math.cos(c.yaw); for (const id of this.ids) { const a = A.get(id); if (!a) { this.ids.delete(id); continue; } if (a.rig || a.loose || a.keep) continue; const d = Math.hypot(a.x - f.x, a.z - f.z); if (a.panic > sim.time) { if (a.kind === 'ped' && a.x && d > 70 && ((a.x - f.x) * lx + (a.z - f.z) * lz < 0 || d > 150)) { A.delete(id); this.ids.delete(id); } continue; }   /* they got away */ if (a.x && (d > (a.kind === 'car' ? REACH.car + 190 : REACH.foot + 110) || calm && a.kind === 'ped' && d > 150 && a.hue < .12 || go.v > 1.8 && a.kind === 'ped' && d > 115 && ((a.x - f.x) * go.x + (a.z - f.z) * go.z) / d < -.25 && (a.x - f.x) * lx + (a.z - f.z) * lz < 0)) { A.delete(id); this.ids.delete(id); } }
    const first = this.first > 0; if (first) this.first--; const each = first ? 60 : 9, carCan=carBirthGate(w,f,first);
    const draw = l => { let s = 0; for (const q of l) s += q[1]; let r = Math.random() * s; for (const q of l) if ((r -= q[1]) <= 0) return q[0]; return l.at(-1)?.[0]; };
    const spot = (e, t) => ({ x: e.a.x + (e.b.x - e.a.x) * t, z: e.a.z + (e.b.z - e.a.z) * t }), can = (kind, p) => { const dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz); return unseen(kind, d, (dx * lx + dz * lz) / (d || 1), first); };
    let made = 0; const most = N.F * brave; for (let k = 0; k < each * 4 && feet < most && made < each && N.foot.length && A.size < sim.maxActors + 300; k++) { const e = draw(N.foot), t = Math.random(); if (!can('ped', spot(e, t))) continue; const near = Math.hypot(e.b.x - f.x, e.b.z - f.z) < Math.hypot(e.a.x - f.x, e.a.z - f.z) ? 1 : -1, a = this.add('ped', e, t, first ? Math.random() > .5 ? 1 : -1 : Math.random() < .72 ? near : -near); feet++; made++; if (Math.random() < .3) { const b = this.add('ped', e, t, a.dir); b.buddy = a.id; b.by = .66; b.speed = a.speed; feet++; if (Math.random() < .28) { const c2 = this.add('ped', e, t, a.dir); c2.buddy = a.id; c2.by = -.66; c2.speed = a.speed; feet++; } } }
    made = 0; let wheels = cars.length; for (let k = 0; k < each * 4 && wheels < N.C && made < each && N.car.length && A.size < sim.maxActors + 300; k++) { const e = draw(N.car), t = Math.random(), p = spot(e, t), come = Math.hypot(e.b.x - f.x, e.b.z - f.z) < Math.hypot(e.a.x - f.x, e.a.z - f.z) ? 1 : -1, dir = direction(e.r) || (first ? Math.random() > .5 ? 1 : -1 : Math.random() < .75 ? come : -come); if (!carCan(p))continue; const a=this.add('car',e,t,dir,false);if(!sim.place(a)||!carCan(a)||obstacles.some(b=>!trafficBirthClear(a,b)))continue;a.px=a.x;a.pz=a.z;a.pyaw=a.yaw;A.set(a.id,a);this.ids.add(a.id);obstacles.push(a);cars.push(a);wheels++;made++; }
    Object.assign(this.stats, { feet, wheels, wantFeet: Math.round(N.F), wantWheels: Math.round(N.C) });
  }
  add(kind, e, t, dir,commit=true) { const s = this.sim, id = 'flow#' + (kind === 'car' ? 'c' : 'p') + this.n++, r = Math.random(), a = { id, kind, ak: e.a.k, bk: e.b.k, t, dir, speed: kind === 'car' ? .8 + r * .4 : 1.05 + r * .55, seed: Math.floor(Math.random() * 2 ** 31), x: 0, z: 0, px: 0, pz: 0, yaw: 0, tier: 'far', last: s.time, acc: 0, hue: Math.random(), tile: e.tile, fresh: true, flow: true, born: s.time }; if(commit){s.actors.set(id,a);this.ids.add(id);}return a; }
}
