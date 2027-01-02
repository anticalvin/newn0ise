import {crowdStride,crowdLegPose} from './crowd-gait.js';
import {TrafficOccupants} from './vehicle-occupants.js';
// Living-world simulation in three tiers. Actors are persistent records {id, kind, edge keys, t, dir, speed}; their identity never depends on what is loaded.
//  near   (< 160 m)  stepped every frame, cars keep distance to the car ahead
//  medium (< 650 m)  stepped at 4 Hz and interpolated between steps
//  far    (beyond / tile unloaded)  not stepped at all; when they come back into range they are fast-forwarded along the graph with their own seeded turns
// So nothing teleports, nothing duplicates, and the cost scales with what you can see.
import { byCircle, circleOf, gapOnCircle, round } from './circles.js';
import { lie, turn } from './stand.js';
import { gait } from './vitals.js';
import { WORN, tagOf } from './looks.js';
import { pick as pickBody, colours } from './faces.js';
import { fold } from './seats.js';
import {updateShift,towardHub} from './shifts.js';
import { away } from './wits.js';
import { decide, jogs, poseOf, step as errand } from './habits.js';
import { aside,impact,respond,sweptPedImpact,yieldToCar} from './contacts.js';
import { bodies,fleetModel } from './traffic-models.js';
import * as THREE from 'three';
import { inShadow } from './ground.js';
import { VEHICLE_CLASSES } from '../../../src/core/vehclasses.js';
import { UnderCars } from './under.js';
import { VEHICLES } from '../../../src/core/carmodel.js';
import { media, COARSE } from '../../../src/core/media.js';
import { viewTest } from './lod.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Signals } from '../../../src/core/city/signals.js';
import { WorldEvents } from '../../../src/core/city/events.js';
import { pickClass, TRAFFIC_LOOK } from '../../../src/core/vehclasses.js';

import { awake, pedestrianRoad as onFoot } from './streetlife.js';
import { walkable, stroll, stand, crossOver, gapInTraffic, giveWay, berth, stub, shoulder, turned, skirt } from './walkway.js';
/* people who are doing something on the spot. body moves the whole figure; limbs gives leg and knee, leg and knee, arm and elbow, arm and elbow */
const bounce = (k, turn) => (t, a, m, r) => { const T = t * 6.2 + a.seed % 11; m.multiply(r.makeTranslation(Math.sin(T / 2) * k * .8, Math.abs(Math.sin(T)) * k - .03, 0)); if (turn) m.multiply(r.makeRotationY(Math.sin(T / 4) * turn)); };
/* how high the seat under a sitting person is, above the floor they were put on. Plastic chairs, stools and picnic benches are all about .46 */
export const seatOf = (a, y) => a.still?.seat != null ? a.still.seat - y : .46;
export const LIVELY = {
  talk: { rate: 2.3, body: bounce(.007, .07), limbs: (t, h) => { const w = Math.max(0, Math.sin(t * .37 + h * 9)), s = Math.sin(t * 1.9) * .22 * w; return [0, .03, 0, .05, h > .5 ? -.35 * w - s : -.06, h > .5 ? 1.15 * w + .15 : .2, h > .5 ? -.08 : -.4 * w + s, h > .5 ? .25 : 1.2 * w + .15]; } },
  dance: { rate: 6.2, body: bounce(.06, .55), limbs: (t, h) => { const s = Math.sin(t), c = Math.cos(t / 2); return [-.34 - .26 * s, .6 + .3 * s, -.34 + .26 * s, .6 - .3 * s, h > .5 ? -1.5 + .6 * c : -.5 + .5 * s, 1.2 + .4 * s, h > .3 ? -.6 - .5 * s : -2.4 + .4 * c, 1.1 - .4 * s]; } },
  clap: { rate: 6.2, body: bounce(.018), limbs: t => { const s = Math.abs(Math.sin(t)) * .18; return [0, .04, 0, .04, -.75 - s, 1.05, -.75 - s, 1.05]; } },
  play: { rate: 9.3, body: bounce(.014), limbs: t => [-.06, .1, .06, .1, -.5 + .16 * Math.sin(t), 1.25 + .35 * Math.sin(t), -.5 - .16 * Math.sin(t), 1.25 - .35 * Math.sin(t)] },
  sing: { rate: 3.1, body: bounce(.012, .12), limbs: t => [0, .03, 0, .03, -.25 - .2 * Math.max(0, Math.sin(t)), .9, -.25 - .2 * Math.max(0, Math.sin(t)), .9] },
  work: { rate: 3.6, body: (t, a, m, r) => m.multiply(r.makeRotationX(.2 + .1 * Math.sin(t * 3.6 + a.seed % 11))), limbs: t => [.1, .2, -.35, .4, -.9 + .5 * Math.sin(t), .5, -.8 + .5 * Math.sin(t), .6] },
  train: { rate: 2.6, body: (t, a, m, r) => m.multiply(r.makeTranslation(0, -.17 + .15 * Math.cos(t * 2.6), 0)), limbs: t => { const d = .5 - .5 * Math.cos(t); return [-.75 * d, 1.45 * d, -.75 * d, 1.45 * d, -1.5 * d - .1, .1, -1.5 * d - .1, .1]; } },
  cheer: { rate: 5, body: bounce(.05), limbs: (t, h) => [0, .08, 0, .08, h > .4 ? -2.7 + .25 * Math.sin(t) : -.2, .4, -2.6 - .25 * Math.sin(t), .5] },
  hands: { rate: 9, body: (t, a, m, r) => m.multiply(r.makeRotationX(-.05)), limbs: t => { const s = Math.sin(t) * .02; return [.04, .06, -.08, .12, -2.2 + s, .8, -2.2 - s, .8]; } },
  cower: { rate: 11, body: (t, a, m, r) => { m.multiply(r.makeTranslation(0, -.5 + Math.sin(t * 11) * .004, 0)); m.multiply(r.makeRotationX(.42)); }, limbs: t => { const s = Math.sin(t) * .02; return [-1.75, 2.1, -1.4, 2.1, -2.35 + s, 1.95, -2.35 - s, 1.95]; } },
  film: { rate: 1.1, body: (t, a, m, r) => m.multiply(r.makeRotationX(-.07 + .015 * Math.sin(t))), limbs: t => [0, .03, 0, .05, -1.28 + .03 * Math.sin(t), .72, -1.42 + .03 * Math.sin(t), .5] },
  point: { rate: 1.6, body: (t, a, m, r) => m.multiply(r.makeRotationX(-.06)), limbs: (t, h) => { const s = Math.max(0, Math.sin(t * .7 + h * 9)); return [0, .04, 0, .04, -.9 * (1 - s), 1.9 * (1 - s) + .2, -.3 - 1.75 * s, .12 + .5 * (1 - s)]; } }
};
/* how much of the traffic a kind of road carries */
const BUSY = { motorway: 1, trunk: 1, primary: .9, secondary: .7, tertiary: .45 }, busy = e => BUSY[(e.c || '').replace('_link', '')] || .14;
export { onFoot as pedestrianRoad };
export const NEAR = 155, MEDIUM = 820;
import {trafficLaneCount,trafficLaneIndex,trafficLaneOffset} from './traffic-lanes.js';
import { direction,carriageWidth,laneWidth,bayWidth,laneInfo,parkingOffset } from './roads.js';
import { StopRule, StopSigns, lineAt } from './stops.js';
import { RoadKit } from './roadkit.js';
const lin = v => ((v / 255 + .055) / 1.055) ** 2.4, rgb = h => [lin(h >> 16 & 255), lin(h >> 8 & 255), lin(h & 255)];   // the renderer's linear light, not the screen's numbers
/* swim tops and board shorts */
const SWIM = [0x1f6f8b, 0xd8572a, 0x1e2024, 0xe8b93a, 0x23324a, 0xc23b4e, 0x2f8f6a, 0xf1ece0, 0x7a3f8a, 0x2c6fb0];
const SHIRTS = [0xe8e4da, 0x1e2024, 0x23324a, 0x5d6b78, 0x7e2a25, 0x34503d, 0xb98a34, 0x8b8f92, 0x3f5f80, 0x2a2c30, 0xc9bda4, 0x9c4a2c, 0x54406a, 0xd4d9dc, 0x1f4f55, 0xa83a34];
/* several shapes as one, each a shade of the colour the person gives it */
const shade = (...list) => mergeGeometries(list.map(([g, v]) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(v), 3)); return g; }));
const SKIN = [0xf1c8a5, 0xd9a67e, 0xb97a57, 0x9a6544, 0x8d5a3c, 0x7a4c32, 0x6a4129, 0x6a4129, 0x5a3624, 0x4a2c1c].map(rgb), HAIR = [0x171210, 0x2a1b10, 0x5a3a1f, 0xb9a070, 0x8a8a8a, 0x0e0c0b].map(rgb), TROUSERS = [0x23303f, 0x2c2c30, 0x6a5d44, 0x3a4a5e, 0x1c1c1e, 0x57616b].map(rgb);
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };

/* the 14 m cells traffic is kept in, as whole numbers: making a string for each look was most of the cost of a busy road */
export const cellOf = (i, j) => (i + 1048576) * 2097152 + j + 1048576, cellAt = (x, z) => cellOf(Math.floor(x / 14), Math.floor(z / 14));
/* the cells a driver watches: all round, and on along the heading to about 70 m. The same list is used again for the next driver. */
const WATCH = []; function ahead(a, hx, hz) { WATCH.length = 0; const cx = Math.floor(a.x / 14), cz = Math.floor(a.z / 14); for (let dx = -1; dx < 2; dx++) for (let dz = -1; dz < 2; dz++) WATCH.push(cellOf(cx + dx, cz + dz)); for (let d = 21; d <= 70; d += 7) for (let o = -3; o < 4; o += 6) { const k = cellAt(a.x + hx * d + hz * o, a.z + hz * d - hx * o); if (!WATCH.includes(k)) WATCH.push(k); } return WATCH; }
/* metres from a car's bumper to a walker in its path, or null when they are behind it, on the pavement or too far off to matter */
export function seesWalker(car, p, hx, hz) { const rx = p.x - car.x, rz = p.z - car.z, fwd = rx * hx + rz * hz; return fwd > 1.5 && fwd < 64 && Math.abs(rx * hz - rz * hx) < 1.55 ? Math.max(0, fwd - 2.9) : null; }
/* Only so many people and cars can be drawn, so the nearest come first: how far out to draw each kind. bins: how many stand in each 20 m ring. */
export function reach(bins, cap) { let n = 0; for (let i = 0; i < bins.length; i++) if ((n += bins[i]) > cap) return i * 20; return Infinity; }
const BASE = new THREE.Matrix4(), TMP = new THREE.Matrix4(), ROT = new THREE.Matrix4();
/* colours from the start: given later, the material needs another shader in the middle of a drive */
const tinted = m => { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3).fill(1), 3); return m; };
/* metres left of the middle of the road that a car drives */
export const carSide = r => { const w = laneWidth(r), n = laneInfo(r).lanes, p = n >= 3 ? parkingOffset(r) : null; return Math.min(w * .5 * (1 - 1 / Math.max(1, n)), p != null ? p - 2 : 99); };
/* how fast a careful driver takes a corner; c is the cosine of the angle. No steps: a slightly sharper bend is taken slightly slower */
export const cornerSpeed = c => c > .97 ? 99 : 4.4 + 9.5 * Math.max(0, c) ** 1.6 + (c > .9 ? (c - .9) * 120 : 0);
/* the curve between two lanes, each [x, z, heading x, heading z], as four control points. Round a corner it goes in a little deep, as drivers do, and keeps clear of whoever waits at the line; where the lanes run side by side it is an easy S */
export function arc(F, T, R) {
  const x = F[2] * T[3] - F[3] * T[2]; let h = Math.hypot(T[0] - F[0], T[1] - F[1]) * .4, g = h;
  if (Math.abs(x) > .12) { const k = ((T[0] - F[0]) * T[3] - (T[1] - F[1]) * T[2]) / x, m = ((T[1] - F[1]) * F[2] - (T[0] - F[0]) * F[3]) / x; if (k > 0 && m > 0 && k < R * 3.2 && m < R * 3.2) { h = k * 2 / 3; g = m * 2 / 3; } }
  return [F[0], F[1], F[0] + F[2] * h, F[1] + F[3] * h, T[0] - T[2] * g, T[1] - T[3] * g, T[0], T[1], F[2], F[3], T[2], T[3]];
}
/* where that path is, q metres past the corner (before it: negative); straight on beyond both its ends */
export function along(P, q, R) {
  if (q <= -R) return [P[0] + P[8] * (q + R), P[1] + P[9] * (q + R)]; if (q >= R) return [P[6] + P[10] * (q - R), P[7] + P[11] * (q - R)];
  const u = .5 + q / R * .5, v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u; return [a * P[0] + b * P[2] + c * P[4] + d * P[6], a * P[1] + b * P[3] + c * P[5] + d * P[7]];
}
/* somebody who was hurt goes slowly, cannot run on a bad leg, and gets over it after a while */
function hurtPace(a, T) { if (a.healT < T) { a.injured = null; return 1; } const g = gait(a.injured); return a.panic > T && !g.run ? g.k * .75 : g.k; }
/* did they hear it themselves? age: seconds since the bang; here: seconds they have been in the street */
export const heard = (age, here) => age < 2.5 && here > age;
/* The legs of somebody drawn as a light figure turn by the ground they really covered since the last picture, never by the clock: whoever is held up stands still, and no foot slides or jumps.
   Keeps gaitP (where in the stride, radians), gaitV (smoothed metres a second) and gaitA (how far the legs swing, radians) on the person. */
export function tread(a, x, z, T) {
  const dt = T - (a.gaitT ?? T); a.gaitT = T; const far = a.dx === undefined ? 0 : Math.hypot(x - a.dx, z - a.dz), jump = far > Math.max(.6, dt * 9); if (a.gaitP === undefined) a.gaitP = (a.seed || 0) % 628 / 100; if (!(dt > 0)) return a; if(jump||dt>.5){a.gaitV=a.gaitA=0;return a;}const v=far/dt; a.gaitV = (a.gaitV || 0) + (v - (a.gaitV || 0)) * Math.min(1, dt * 7);
  const g = a.gaitV; a.gaitA = g < .12 ? 0 : Math.min(.95, .62 * Math.sqrt(Math.min(1, (g - .12) / 1.1)) + Math.max(0, g - 1.6) * .11); if (jump || !a.gaitA) return a;
  const step=crowdStride(g);a.gaitStride=step.length;a.gaitDuty=step.duty;a.gaitRun=step.run;a.gaitP=(a.gaitP+far/step.length*Math.PI*2)%(Math.PI*2);return a;
}

export class Sim {
  constructor(graph) { this.graph = graph; this.beside = []; this.signals = new Signals(3.2); this.signals.skip = n => byCircle(this.graph, n); this.stops = new StopRule(this.signals); this.events = new WorldEvents(); this.stats0 = { redRuns: 0 }; this.actors = new Map(); this.time = 0; this.maxActors = 700; this.stats = { near: 0, medium: 0, far: 0, cars: 0, peds: 0 };
    const mk = (geo, mat, n = 320) => { const m = tinted(new THREE.InstancedMesh(geo, mat, n)); m.count = 0; m.frustumCulled = false; m.castShadow = true; return m; };
    this.fleet=Object.fromEntries(Object.keys(bodies).map(id=>{
      const {geometry,material}=fleetModel(id,true);
      return [id,mk(geometry,material)];
    }));
    // Keep a class-specific silhouette at distance, with fewer vertices and no shadow.
    for (const id of Object.keys(bodies)) { const {geometry,material}=fleetModel(id,true,true,this.fleet[id].geometry); const b=this.fleet['far:'+id]=mk(geometry,material); b.castShadow=false; }
    this.cars=this.fleet.sedan;this.waiting=[];
    // people are small articulated figures: head, hair, torso, two arms and two legs, each its own instanced mesh so limbs can swing. Skin, hair, shirt and trousers vary per person.
    const limbGeo = (r, l) => shade([new THREE.CapsuleGeometry(r, l - r, 2, 7).translate(0, -l / 2, 0), 1]), shinGeo = () => shade([new THREE.CapsuleGeometry(0.062, 0.33, 2, 8).translate(0, -0.19, 0), 1], [new THREE.CapsuleGeometry(.045, .15, 3, 8).rotateX(Math.PI / 2).scale(1, .9, 1).translate(0, -.385, .05), .16], [new THREE.BoxGeometry(.088, .02, .25).translate(0, -.418, .05), 2.2]), std = () => inShadow(new THREE.MeshStandardMaterial({ roughness: 0.78, vertexColors: true })), fore = () => shade([new THREE.CapsuleGeometry(.036, .19, 2, 7).translate(0, -.12, 0), 1], [new THREE.SphereGeometry(.042, 7, 6).scale(.7, 1.35, .95).translate(0, -.285, .008), 1]);
    const P = this.parts = {
      head: mk(shade([new THREE.SphereGeometry(0.1, 12, 10).scale(.84, 1.2, .98).translate(0, 1.63, 0.004), 1], [new THREE.SphereGeometry(0.055, 8, 6).scale(1, .8, 1).translate(0, 1.55, .035), 1], [new THREE.ConeGeometry(.016, .045, 5).rotateX(-.35).translate(0, 1.622, .103), .95], [new THREE.CylinderGeometry(.05, .062, .13, 9).translate(0, 1.5, -.008), .9], [new THREE.BoxGeometry(.105, .014, .012).translate(0, 1.655, .092), .22], [new THREE.BoxGeometry(.05, .009, .01).translate(0, 1.575, .088), .55]), std(), 640),
      hair: mk(new THREE.SphereGeometry(0.108, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52).scale(.88, 1.2, 1.02).rotateX(-.36).translate(0, 1.642, -0.012), std(), 640),
      torso: mk(shade([new THREE.LatheGeometry([[0, .84], [.165, .85], [.172, .92], [.158, 1.06], [.178, 1.24], [.205, 1.36], [.2, 1.42], [.13, 1.475], [.07, 1.5], [0, 1.5]].map(p => new THREE.Vector2(...p)), 14).scale(1, 1, .62), 1], [new THREE.CapsuleGeometry(.062, .3, 3, 8).rotateZ(Math.PI / 2).translate(0, 1.4, -.005), 1]), std(), 640),
      armL: mk(limbGeo(0.055, 0.3), std(), 640), armR: mk(limbGeo(0.055, 0.3), std(), 640), foreL: mk(fore(), std(), 640), foreR: mk(fore(), std(), 640),
      legL: mk(limbGeo(0.086, 0.48), std(), 640), legR: mk(limbGeo(0.086, 0.48), std(), 640), shinL: mk(shinGeo(), std(), 640), shinR: mk(shinGeo(), std(), 640)
    };
    for (const m of Object.values(P)) m.castShadow = false; P.torso.castShadow = true;
    this.peds = P.torso;
    // the same people from 60 m off, where a head is a few pixels
    const f = (g, v = 1) => shade([g, v]), tube = (r, l) => f(new THREE.CylinderGeometry(r, r * .8, l, 5, 1).translate(0, -l / 2, 0));
    this.slim = { head: mk(f(new THREE.IcosahedronGeometry(.105, 1).scale(.84, 1.25, .98).translate(0, 1.625, 0)), P.head.material, 640), hair: mk(f(new THREE.SphereGeometry(.112, 7, 4, 0, Math.PI * 2, 0, Math.PI * .52).scale(.88, 1.2, 1.02).rotateX(-.36).translate(0, 1.642, -.012)), P.hair.material, 640),
      torso: mk(f(new THREE.LatheGeometry([[0, .84], [.17, .86], [.16, 1.06], [.21, 1.38], [.13, 1.475], [0, 1.5]].map(p => new THREE.Vector2(...p)), 8).scale(1, 1, .62)), P.torso.material, 640) };
    for (const k of ['armL', 'armR']) this.slim[k] = mk(tube(.055, .3), P[k].material, 640); for (const k of ['foreL', 'foreR']) this.slim[k] = mk(tube(.046, .33), P[k].material, 640);
    for (const k of ['legL', 'legR']) this.slim[k] = mk(tube(.086, .46), P[k].material, 640); for (const k of ['shinL', 'shinR']) this.slim[k] = mk(shade([new THREE.CylinderGeometry(.062, .05, .4, 5, 1).translate(0, -.2, 0), 1], [new THREE.BoxGeometry(.09, .07, .24).translate(0, -.395, .05), .16]), P[k].material, 640);
    for (const k in this.slim) this.slim[k].castShadow = k === 'torso';
    // signal lamps: a pole and a lit head per approach at signalised junctions near the player (colour = the live state)
    this.poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.09, 3.6, 6).translate(0, 1.8, 0), new THREE.MeshStandardMaterial({ color: 0x55585c, roughness: 0.7, metalness: 0.4 }), 220);
    this.cases = new THREE.InstancedMesh(new THREE.BoxGeometry(.42,1.1,.28).translate(0,3.75,0),new THREE.MeshStandardMaterial({color:0x23242a}),220);
    this.heads = tinted(new THREE.InstancedMesh(new THREE.CircleGeometry(.135,10).translate(0,0,.15), new THREE.MeshBasicMaterial({ color: 0xffffff }), 220));
    for (const m of [this.poles, this.cases, this.heads]) { m.count = 0; m.frustumCulled = false; }
    this.group = new THREE.Group(); this.group.add(...Object.values(this.fleet), this.poles, this.cases, this.heads, ...Object.values(P), ...Object.values(this.slim)); this.stopSigns = new StopSigns(this.group, this.graph, this.stops, this.signals); this.kit = new RoadKit(this.group, this.graph, this.stops);
  }
  /* deterministic population for a freshly loaded tile; ids like "3_-2#c4", so reloading never duplicates */
  /* how much a street draws people, 0 to 1: the real shops, cafés, ranks and sights within 45 m of its middle */
  draw(tk, places) {
    const G = new Map(), C = 45; for (const p of places) { const k = Math.floor(p[0] / C) + ',' + Math.floor(p[1] / C); (G.get(k) || G.set(k, []).get(k)).push(p); }
    for (const e of this.graph.byTile.get(tk) || []) { const x = (e.a.x + e.b.x) / 2, z = (e.a.z + e.b.z) / 2, i = Math.floor(x / C), j = Math.floor(z / C); let n = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const p of G.get((i + a) + ',' + (j + b)) || []) if (Math.hypot(p[0] - x, p[1] - z) < C) n++; e.pull = Math.min(1, n / 8) ** 1.5; }
  }
  populate(...a) { for (const _ of this.filling(...a)); }
  /* the same a few at a time, for the loader */
  *filling(tk, density = 1, focus=null, carCan=null) {
    const edges = this.graph.byTile.get(tk) || [], drive = edges.filter(e => e.cls.car && e.len > 12 && e.c !== 'service'), walk = edges.filter(e => e.len > 8 && onFoot(e));
    let km = 0; for (const e of drive) km += e.len;
    const cap = this.caps || { car: 14, ped: 18 }, nc = Math.min(cap.car, Math.floor(km / 260 * density)), np = Math.min(cap.ped, Math.floor(walk.length / 14 * density));
    const put = (kind, i, pool) => {
      const id = tk + '#' + kind + i; if (this.actors.has(id) || this.actors.size >= this.maxActors || !pool.length) return;
      let r = hash(id), e = pool[Math.floor(r * pool.length) % pool.length]; if (kind === 'p') for (let g = 1; g < 6 && hash(id + 'w' + g) > .04 + (e.pull || 0); g++) e = pool[Math.floor(hash(id + 'q' + g) * pool.length)]; if (kind === 'p') for (let g = 1; g < 9 && !walkable(this.graph, e); g++) e = pool[Math.floor(hash(id + 'v' + g) * pool.length)]; if (kind !== 'p') for (let g = 1; g < 7 && hash(id + 'w' + g) > busy(e) * Math.min(1, e.len / 110); g++) e = pool[Math.floor(hash(id + 'q' + g) * pool.length)];
      const a = { id, kind: kind === 'c' ? 'car' : 'ped', ak: e.a.k, bk: e.b.k, t: hash(id + 't'), dir: (kind==='c'&&direction(e.r)) || (hash(id+'d')>.5 ? 1 : -1), speed: kind === 'car' ? 0.75 + hash(id + 's') * 0.5 : 1.1 + hash(id + 's') * 0.5, seed: Math.floor(r * 2 ** 31), x: 0, z: 0, px: 0, pz: 0, yaw: 0, tier: 'far', last: this.time, acc: 0, hue: hash(id + 'c'), tile: tk, fresh: true };
      if(kind==='c'&&carCan){if(!this.place(a)||!carCan(a))return;a.px=a.x;a.pz=a.z;a.pyaw=a.yaw;}
      this.actors.set(id,a);
    };
    // Reserve a few of the normal population slots for streets around the
    // arrival point, before the first simulation tick. Keep stable tile IDs.
    const nearby=focus ? walk.filter(e=>{
      const d=Math.hypot((e.a.x+e.b.x)*.5-focus.x,(e.a.z+e.b.z)*.5-focus.z);
      return d>12 && d<56 && e.len<65;
    }):[];
    for(let i=0;i<np;i++){
      const local=i<Math.min(this.scheduled?11:5,nearby.length);
      put('p',i,local?[nearby[i]]:walk); if (i % 12 === 11) yield;
    }
    for(let i=0;i<nc;i++){ put('c',i,drive); if (i % 24 === 23) yield; }
  }
  edgeOf(a) {
    const A = this.graph.nodes.get(a.ak); if (!A) return null;
    // Actors ask for their current edge several times per simulated step.
    // Keep this outside serializable actor state, and verify live membership
    // so streamed removal/replacement can never leave a stale road reference.
    const cache=this.edgeCache ||= new WeakMap(),c=cache.get(a);
    if(c&&c.ak===a.ak&&c.bk===a.bk&&A.edges.has(c.e))return c.e;
    for (const e of A.edges) if ((e.a.k === a.ak && e.b.k === a.bk) || (e.b.k === a.ak && e.a.k === a.bk)) {cache.set(a,{ak:a.ak,bk:a.bk,e});return e;}
    cache.delete(a);return null;
  }
  rng(a) { a.seed = (Math.imul(a.seed, 1664525) + 1013904223) >>> 0; return a.seed / 4294967296; }
  /* advance along the graph by dt seconds; false if the actor's edge is not loaded (it stays frozen) */
  advance(a, dt) {
    if (a.loose) return true; // a wreck's physical body owns position; don't advance its old lane
    if (a.still) { if (a.panic > this.time && !a.still.stay) this.leave(a); else return true; }
    if (a.trip && errand(a, dt, this.time, this.open ||= (x, z) => !(this.carsNear?.(x, z) || []).some(c => { const u = x - c[0], v = z - c[1], n = Math.sin(c[2]), k = Math.cos(c[2]); return Math.abs(u * k - v * n) < c[4] + .12 && Math.abs(u * n + v * k) < c[3] + .12; }))) return true;
    if (a.buddy) { if (this.with(a)) return true; a.buddy = null; }
    let e = this.edgeOf(a); if (!e) return false;
    const T = this.time, react = (a.down > T || a.stopT > T || a.gawk > T && !a.leg?.go) ? 0 : a.panic > T ? a.kind === 'ped' ? 2.1 + (a.hue * 353) % 1 * 1.1 : 2.7 : 1, v = a.kind === 'car' ? this.carSpeed(a, e, dt) : a.speed * (a.panic>T?1:(jogs(a.hue,this.hour??12)&&!a.buddy?2.15:(a.pace??1)*(this.rain>.25?1.35:1))) * react * (a.injured ? hurtPace(a, T) : 1) * (a.slow ? 0.0 : a.rig && a.lag > .9 ? Math.max(0, 1.6 - a.lag) : 1) * (a.kind === 'ped' ? this.lanePace(a, e, dt) : 1);   // knocked down or stopped by a shot: still; panic: run; car speed has momentum (carSpeed)
    if (a.kind === 'ped') {
      if (e.cls.car && !a.leg && !(a.panic > T) && (a.tier === 'near' || a.tier === 'medium') && this.rng(a) < dt / 70) crossOver(this.graph, a, e);   // over the road now and then: a shop, a bus, a friend
      return stroll(this.graph, a, e, v, dt, (node, from) => { let opts = [...node.edges].filter(o => o !== from && onFoot(o) && !this.graph.closed.has(o.way) && walkable(this.graph, o)); const real = opts.filter(o => !stub(o, node)); if (real.length) opts = real; return opts.length ? towardHub(a, opts, node) || this.wander(a, opts) : null; }, leg => this.mayCross(a, leg), () => this.rng(a));
    }
    if (!a.nx && (a.tier === 'near' || a.tier === 'medium')) { const to = a.dir > 0 ? a.bk : a.ak, room = (a.dir > 0 ? 1 - a.t : a.t) * e.len; if (room < 42) { const node = this.graph.nodes.get(to), pick = node && this.turn(a, e, node, to); a.nx = pick && pick !== e ? { e: pick, at: to } : null; if (a.nx) this.plan(a); } }
    let dist = v * dt;
    for (let guard = 0; dist > 0 && guard < 8; guard++) {
      const L = e.len, fwd = a.ak === e.a.k ? 1 : -1;            // t grows from ak toward bk
      const room = a.dir > 0 ? (1 - a.t) * L : a.t * L;
      if (dist < room) { a.t += (a.dir > 0 ? dist : -dist) / L; dist = 0; break; }
      dist -= room;
      const node = a.dir > 0 ? this.graph.nodes.get(a.bk) : this.graph.nodes.get(a.ak);
      if (!node) return false;
      const here = a.dir > 0 ? a.bk : a.ak, pick = a.nx?.at === here && !this.graph.closed.has(a.nx.e.way) ? a.nx.e : this.turn(a, e, node, here); a.nx = a.nx?.e === pick && a.nx.then || null;
      if(pick===e && a.kind==='car' && direction(e.r)){a.t=a.dir>0?1:0;a.v=0;break;}
      if (pick === e) { a.dir = -a.dir; a.t = a.dir > 0 ? 0 : 1; continue; }
      a.pv = { e, at: here }; a.ak = pick.a.k === here ? pick.a.k : pick.b.k; a.bk = a.ak === pick.a.k ? pick.b.k : pick.a.k; a.dir = 1; a.t = 0; e = pick; void fwd;
    }
    return true;
  }
  /* where a driver goes at a junction */
  turn(a, e, node, here) {
    const opts = [...node.edges].filter(o => o !== e && o.cls.car && !this.graph.closed.has(o.way) && (!direction(o.r)||direction(o.r)===(o.a.k===here?1:-1)));
    if (opts.length > 1 && circleOf(this.graph, e)) { const out = opts.filter(o => !circleOf(this.graph, o)); if (out.length) return this.rng(a) < .5 ? out[Math.floor(this.rng(a) * out.length)] : opts.find(o => o.ring) || out[0]; }   // off the circle at this street, or on to the next
    // Prefer the continuation of a numbered route at exits. A way can span an entire city block: at ordinary junctions let drivers turn instead of funnelling almost all the cars onto a handful of streets.
    const continuation = e.r.ref && opts.find(o=>o.way===e.way || (o.r.ref===e.r.ref && o.c===e.c));
    return towardHub(a,opts,node) || (continuation && this.rng(a)<.84 ? continuation : opts.length ? this.wander(a, opts) : e);
  }
  /* the way a car takes over a junction, as a few points: used to see whether two of them would meet */
  over(from, to, at, actor=null) {
    const R = Math.min(9, from.len * .42, to.len * .42), k = from.a.k === at ? from.b.k : from.a.k, out = []; for (const s of [R + 3, R]) { const p = this.lane(from, k, from.len - Math.min(s, from.len),0,actor); if (!p) return null; out.push(p); } const F = out[1], T = this.lane(to, at, R,0,actor), X = this.lane(to, at, Math.min(to.len, R + 3),0,actor); if (!T || !X) return null;
    const P = arc(F, T, R); for (let i = 1; i < 8; i++) out.push(along(P, (i / 4 - 1) * R, R)); out.push(T, X); return out;
  }
  /* The circle this driver is on or coming to: the pace it is taken at, and a stop at its edge until there is a gap in what goes round. Looked for across the short pieces of street in front of it. */
  circle(a, e, B) {
    const on = circleOf(this.graph, e); if (on) return Math.sqrt(2.4 * on.r); let d = (a.dir > 0 ? 1 - a.t : a.t) * e.len, n = a.nx, R = null; for (; n && d < 60; n = n.then) { if ((R = circleOf(this.graph, n.e))) break; d += n.e.len; } if (!R || !n) return 99;
    const N = this.graph.nodes.get(n.at), slow = Math.sqrt(2.4 * R.r + 2 * B * Math.max(0, d - 6)), line = 5.6 + this.long(a) / 2; if (!N || d < line - .9 || d > line + 4 + (a.v || 0) ** 2 / (2 * B)) return slow;
    const l = [], c = Math.ceil((R.r + 6) / 14), i0 = Math.floor(R.x / 14), j0 = Math.floor(R.z / 14); for (let i = -c; i <= c; i++) for (let j = -c; j <= c; j++) for (const b of this.cells?.get(cellOf(i0 + i, j0 + j)) || []) {
      const E = b !== a && this.edgeOf(b); if (!E) continue; if (E.ring !== R) { if (b.v > .5 && Math.hypot(b.x - N.x, b.z - N.z) < 5 && b.pv?.e.ring !== R) return Math.min(slow, Math.sqrt(2 * B * Math.max(0, d - line))); continue; }   /* somebody is just going in here */
      let off; for (let q = b.nx; q; q = q.then) if (q.e.ring !== R) { const M = this.graph.nodes.get(q.at); if (M) off = round(R, b.x, b.z, M.x, M.z); break; } l.push({ x: b.x, z: b.z, v: b.v, long: this.long(b), off }); }
    if (gapOnCircle(R, N, this.long(a), l, (a.stuck || 0) > 9)) return slow; a.held = this.time; return Math.min(slow, Math.sqrt(2 * B * Math.max(0, d - line)));
  }
  /* Right of way. A junction belongs to whoever got there first; anybody whose way does not meet theirs may go at the same time. True when this car may drive on. */
  claim(a, e, room) {
    const T = this.time, box = (this.boxes ||= []); if (this.swept !== T) { this.swept = T; for (let i = box.length - 1; i >= 0; i--) { const b = box[i], o = b.a, here = this.edgeOf(o), out = here === b.to && o.pv?.at === b.last; if (o.gone || o.tier !== 'near' || !this.actors.has(o.id) || T - b.t > 40 || !here || (out ? o.t * b.to.len > b.R + this.long(o) / 2 + 1 : !b.ways.has(here))) box.splice(i, 1); } }
    if (e.ring || a.nx.e.ring) return true;   /* a circle has its own rule: circle() */
    if (box.some(b => b.a === a && b.ways.has(a.nx.e))) return true;
    let from = e, n = a.nx, P = [], arms = 0; const ways = new Set([e]); for (; n; n = n.then) { const p = this.over(from, n.e, n.at,a); if (!p) break; P.push(...p); ways.add(n.e); let k = 0; for (const o of this.graph.nodes.get(n.at)?.edges || []) if (o.cls.car) k++; arms = Math.max(arms, k); from = n.e; if (!n.then) break; } if (!P.length || arms < 3) return true; const to = from, last = n?.at ?? a.nx.at, sure = e.len < 17 ? 99 : a.stuck || 0;   /* already between two halves: out of it, not a stop in the middle */
    /* do not drive into a junction you cannot leave */
    if (sure < 14) { const far = to.a.k === last ? to.b.k : to.a.k, need = 9 + this.long(a), q = this.lane(to, last, Math.min(to.len, need),0,a); if (q) for (let k = 0; k < 9; k++) for (const b of this.cells?.get(cellOf(Math.floor(q[0] / 14) + k % 3 - 1, Math.floor(q[1] / 14) + Math.floor(k / 3) - 1)) || []) if (b !== a && (b.v || 0) < 1 && b.ak === last && b.bk === far && b.t * to.len < need + this.long(b) / 2) return false; }
    if (sure < 9) for (const b of box) { if (b.a === a || b.from === e&&trafficLaneIndex(a,e)===trafficLaneIndex(b.a,e) || Math.abs(b.P[0][0] - P[0][0]) > 70 || Math.abs(b.P[0][1] - P[0][1]) > 70) continue; if (this.actorFloor && Math.abs(this.actorFloor(a) - this.actorFloor(b.a)) > 2.5) continue; for (const p of P) for (const q of b.P) if ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 < 5.8) return false; }
    box.push({ a, last, from: e, to, ways, P, t: T, R: Math.min(9, to.len * .42) }); return true;
  }
  /* junctions a few metres apart, as where a street meets both halves of a dual road, are one junction to a driver: the way across all of them is chosen before the first */
  plan(a) {
    let n = a.nx; const way = (e, from) => { const A = this.graph.nodes.get(from), B = this.graph.nodes.get(e.a.k === from ? e.b.k : e.a.k); return A && B ? Math.atan2(B.x - A.x, B.z - A.z) : 0; }, was = way(this.edgeOf(a), a.dir > 0 ? a.ak : a.bk);
    for (let i = 0; i < 8 && n.e.len < 17; i++) { const at = n.e.a.k === n.at ? n.e.b.k : n.e.a.k, node = this.graph.nodes.get(at); let q = null; for (let k = 0; k < 5 && node; k++) { q = this.turn(a, n.e, node, at); if (!q || circleOf(this.graph, q) || circleOf(this.graph, n.e) || Math.cos(way(q, at) - was) > -.4) break; } /* not straight back where it came from */ if (!q || q === n.e) return; n = n.then = { e: q, at }; }
  }
  /* something that is not going to move soon: that is what a driver pulls out round. A queue is not. */
  standing(b) { const T = this.time; return b.wreck > T || b.stopT > T + 1 || b.hail > T || !!b.loose || b.kerb || b.down > T; }
  /* how sharp the corner is between two streets at a node, as the cosine: 1 straight on, 0 a square corner */
  bend(e, o, at) { const n = this.graph.nodes.get(at), p = this.graph.nodes.get(e.a.k === at ? e.b.k : e.a.k), q = this.graph.nodes.get(o.a.k === at ? o.b.k : o.a.k); if (!n || !p || !q) return 1; const ax = n.x - p.x, az = n.z - p.z, bx = q.x - n.x, bz = q.z - n.z; return (ax * bx + az * bz) / ((Math.hypot(ax, az) * Math.hypot(bx, bz)) || 1); }
  /* How far left of the line of a street its cars drive, d metres along it. Where a street with a middle island narrows to one road, both halves come to the same point: a one-way half is driven down its middle, so those leaving met those arriving head on. The last metres of it lean over to the side its cars keep on the road ahead. */
  carLane(e, d, L, actor=null) {
    const s = carSide(e.r) - trafficLaneOffset(actor,e), dir = direction(e.r); if (!dir || e.ring) return s; const first = dir > 0 ? e.a : e.b, last = dir > 0 ? e.b : e.a, key = first.edges.size * 32 + last.edges.size;
    if (e.meetK !== key) { e.meetK = key; const at = n => { const o = n === e.a ? e.b : e.a, ux = (o.x - n.x) / e.len, uz = (o.z - n.z) / e.len; let twin = false, road = null; for (const q of n.edges) { if (q === e || !q.cls.car) continue; const m = q.a === n ? q.b : q.a, k = ((m.x - n.x) * ux + (m.z - n.z) * uz) / q.len; if (direction(q.r)) { if (k > .5 && (q.a === n ? 1 : -1) * direction(q.r) !== (e.a === n ? 1 : -1) * dir) twin = true; } else if (k < -.5) road = q; } return twin && road ? carSide(road.r) : null; }; e.meet = [at(first), at(last)]; }
    const [p, q] = e.meet, R = Math.min(20, L * .7); let out = s; if (p !== null && d < R) out += (p - s) * (1 - d / R); if (q !== null && L - d < R) out += (q - s) * (1 - (L - d) / R); return out;
  }
  /* a point in the driving lane, d metres along a street from one end: [x, z, heading x, heading z]. Null when that street's end has been unloaded behind the traffic */
  lane(e, from, d, dodge = 0, actor=null) { const A = this.graph.nodes.get(from), B = this.graph.nodes.get(e.a.k === from ? e.b.k : e.a.k), L = A && B ? Math.hypot(B.x - A.x, B.z - A.z) || 1 : 0; if (!L) return null; const hx = (B.x - A.x) / L, hz = (B.z - A.z) / L, s = this.carLane(e, d, L,actor) - dodge; return [A.x + hx * d + hz * s, A.z + hz * d - hx * s, hx, hz]; }
  /* Round the corner as a car goes round it: both axles follow an arc laid between the two lanes, and the body points from the back one to the front one, so the nose turns in first and the tail cuts the corner after it. */
  corner(a, e) {
    const room = (a.dir > 0 ? 1 - a.t : a.t) * e.len, gone = e.len - room, off = a.pv && gone < 20 && (a.dir > 0 ? a.ak : a.bk) === a.pv.at && !(a.nx && room < gone), on = !off && a.nx && room < 20; if (!on && !off) return false;
    const from = on ? e : a.pv.e, to = on ? a.nx.e : e, at = on ? a.nx.at : a.pv.at, J = on ? a.nx : a.pv, c = J.c ??= this.bend(from, to, at), plain = J.plain ??= c > .8 && this.graph.nodes.get(at)?.edges.size === 2, R = Math.min(plain ? 14 : 9, from.len * .42, to.len * .42), half = this.long(a) * .29, q = on ? -room : gone; if (R < 1 || Math.abs(q) >= R + half) return false;
    const key = from.a.k === at ? from.b.k : from.a.k, dodge = a.dodge || 0, F = this.lane(from, key, from.len - R, dodge,a), T = this.lane(to, at, R, dodge,a); if (!F || !T) return false;
    const P = arc(F, T, R), A = along(P, q - half, R), B = along(P, q + half, R), dx = B[0] - A[0], dz = B[1] - A[1]; if (dx * dx + dz * dz < .01) return false;
    a.x = (A[0] + B[0]) / 2 + (a.ox || 0); a.z = (A[1] + B[1]) / 2 + (a.oz || 0); a.yaw = Math.atan2(dx, dz) + (a.twist || 0); a.turning = Math.abs(q) < Math.min(R, 9); return true;
  }
  /* two friends walk side by side: one leads, the other keeps to their shoulder until something frightens either of them */
  /* a place of their own on the pavement; those further off only keep to their side */
  lanePace(a, e, dt) {
    if (a.tier !== 'near' && a.tier !== 'medium') return 1; const near = this.beside; near.length = 0; if (a.tier === 'near' && this.feet && !(a.panic > this.time)) { const i = Math.floor(a.x / 4), j = Math.floor(a.z / 4); for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) { const l = this.feet.get(cellOf(i + p, j + q)); if (l) for (const b of l) near.push(b); } }
    const T = this.time, still = a.gawk > T || a.down > T || a.stopT > T || a.leg?.road && !a.leg.go; return giveWay(a, berth(e), near, dt, still ? 0 : 1);
  }
  with(a) { const L = this.actors.get(a.buddy); if (!L || L.gone || L.dead || L.still || a.panic > this.time || L.panic > this.time || a.down > this.time || L.tier === 'far' || !L.x) return null; a.ak = L.ak; a.bk = L.bk; a.t = L.t; a.dir = L.dir; a.wside = L.wside; a.leg = L.leg ? { ...L.leg } : null; a.wx = L.wx; a.wz = L.wz; a.gawk = L.gawk; a.face = L.face; return L; }
  /* at the kerb: wait for a gap, up to a dozen seconds, then hold a hand up and go. People running from something do not look. */
  mayCross(a, leg) {
    const T = this.time; if (a.panic > T || a.tier !== 'near') return true; leg.since ??= T; if (leg.wet ??= !this.graph.clearOfRoads(leg.x, leg.z, -.5)) return true; /* the corner they came to is itself in a road: no waiting there */ if (leg.look > T) return false; leg.look = T + .4; if (T - leg.since > 12) return true;
    const cars = this.obs ? [{ x: this.obs.x, z: this.obs.z, yaw: this.obs.yaw || 0, v: Math.abs(this.obs.speed || 0) }] : []; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) for (const c of this.cells?.get(cellOf(Math.floor(leg.mx / 14) + i, Math.floor(leg.mz / 14) + j)) || []) cars.push(c); return gapInTraffic(leg, cars, a.speed);
  }
  /* on foot, the busier of two turns: that is how a high street stays full */
  wander(a, opts) { if (a.kind === 'ped' && a.panic > this.time && a.dread && opts.length > 1) { const g = this.graph.nodes, at = opts[0].a.k === opts[1].a.k || opts[0].a.k === opts[1].b.k ? opts[0].a.k : opts[0].b.k, i = away(a.dread, a, opts.map(o => g.get(o.a.k === at ? o.b.k : o.a.k) || a)); if (i >= 0) return opts[i]; } const p = opts[Math.floor(this.rng(a) * opts.length)]; const q = opts[Math.floor(this.rng(a) * opts.length)]; return a.kind !== 'ped' ? busy(q) > busy(p) ? q : p : (q.pull || 0) > (p.pull || 0) ? q : p; }
  /* Car speed with momentum. Target = the slowest of: the road's pace, the car ahead (IDM-style safe speed from the measured gap), a red or late-amber signal (the speed from which it can still stop at the line), and an active crash or hazard nearby (crawl past). Then accelerate at 2 m/s2 or brake at up to 6. */
  carSpeed(a, e, dt) {
    const T = this.time;
    if (a.down > T || a.wreck > T) { a.v = 0; return 0; } if (a.stopT > T) return a.v = Math.max(0, (a.v || 0) - 9 * dt);
    const panic = a.panic > T, L = this.look(a), base = Math.min(e.cls.speed * (panic ? 1.6 : 1), 24) * a.speed * L.speed;
    if (a.v === undefined) a.v = base;
    let vt = base, halt = false; const B = 3.2;
    const node = this.graph.nodes.get(a.dir > 0 ? a.bk : a.ak);
    if (node && !panic) {
      const st = this.signals.state(node, e, T);
      if (st && st !== 'green') {
        const dn = (a.dir > 0 ? 1 - a.t : a.t) * e.len, ds = dn - lineAt(node, e) - (this.signals.info(node).back.get(e) || 0) - this.long(a) / 2 - .35, canStop = a.v * a.v / (2 * B) < ds;
        if (ds > -0.5 && (st === 'red' || canStop)) { vt = Math.min(vt, Math.sqrt(2 * B * Math.max(0, ds))); a.redHold = T; }
      } else if (!st) { const p = this.stops.pace(a, e, node, T, B, this.long(a) / 2); if (p < 99) { halt = true; vt = Math.min(vt, p); if (p < 1) a.redHold = T; } }
    }
    if (a.gap !== undefined) { vt = Math.min(vt, Math.sqrt((a.vl || 0) ** 2 + 2 * B * Math.max(0, a.gap - 1.5))); const des = 2 + a.v * 1.3; if (a.gap < des) vt = Math.min(vt, Math.max(0, (a.vl || 0) + (a.gap - 2) / 1.3)); }
    if (!panic && a.tier === 'near') vt = Math.min(vt, this.circle(a, e, B));
    if (a.nx && !panic && !halt && a.tier === 'near') { const room = (a.dir > 0 ? 1 - a.t : a.t) * e.len, line = Math.min(9, e.len * .42) + this.long(a) / 2 + .6; if (room < line + 5 + a.v * a.v / (2 * B) && !(a.redHold > T - .1) && !this.claim(a, e, room)) { a.held = T; vt = Math.min(vt, Math.sqrt(2 * B * Math.max(0, room - line))); } }
    if (a.nx && !panic) { const room = (a.dir > 0 ? 1 - a.t : a.t) * e.len; a.nx.c ??= this.bend(e, a.nx.e, a.nx.at); vt = Math.min(vt, Math.sqrt(cornerSpeed(a.nx.c) ** 2 + 2 * 2.4 * Math.max(0, room - 6))); } else if (a.pv && !panic && (a.dir > 0 ? a.t : 1 - a.t) * e.len < 7) { a.pv.c ??= this.bend(a.pv.e, e, a.pv.at); vt = Math.min(vt, cornerSpeed(a.pv.c)); }   // brake for the corner, then pull away out of it
    if (a.vc === 'taxi' && !panic && a.tier === 'near') { if (!(a.hail > T) && !(a.rest > T) && a.v > 3 && e.len * Math.min(a.t, 1 - a.t) > 14 && !/^(motorway|trunk)/.test(e.c) && this.rng(a) < dt / 26) { a.hail = T + 5 + this.rng(a) * 5; a.rest = T + 40; } if (a.hail > T) vt = 0; }   // minibus taxis stop where somebody puts a hand up
    if (!panic && a.tier === 'near' && this.kit?.humps.length) { const o = a.dir > 0 ? e.b : e.a, L = Math.hypot(o.x - a.x, o.z - a.z) || 1; vt = Math.min(vt, this.kit.pace(a.x, a.z, (o.x - a.x) / L, (o.z - a.z) / L)); }   // slow for a speed hump
    if (a.dodge > .3) vt = Math.min(vt, 5);   // easing round a parked car
    if (a.yield !== undefined && !panic && !((a.stuck || 0) > 4)) vt = Math.min(vt, Math.sqrt(2 * B * Math.max(0, a.yield)));
    const ev = this.events.near(a.x, a.z, ['crash', 'hazard']); if (ev && ev.d > 3) vt = Math.min(vt, Math.max(2, base * (1 - 0.85 * ev.level)));
    a.stuck = (a.v < 0.3 && vt < 0.3 && ((a.gap !== undefined && a.gap < 4) || a.yield !== undefined || a.held > T - .2) && !(a.redHold > T - 0.5) && !(a.queue > T - .5)) ? (a.stuck || 0) + dt : Math.min(0, a.stuck || 0);   // held up by someone who is not at a red light: update() lets it go after a few seconds
    const dv = vt - a.v; a.v = Math.max(0, a.v + (dv > 0 ? Math.min(dv, 2 * L.acc * dt) : Math.max(dv, (a.held > T - .1 || a.gap < 4 ? -9.5 : -6) * dt)));
    return a.v;
  }
  /* the class of a traffic car is a pure function of its id, so it survives saves and streaming without being stored */
  /* bumper to bumper, so a minibus keeps a minibus's distance */
  long(a) { return bodies[this.look(a).body || a.vc]?.[3] ?? 4.46; }
  look(a) { return TRAFFIC_LOOK[a.vc || (a.vc = pickClass(hash(a.id + 'v')))]; }
  /* A pedestrian notices an event once, and remembers which one (a.mem), so it reacts a single time and then resumes: shots and fights send people running, a crash makes them stop and look. */
  notice(a, T) {
    const ev = this.events.near(a.x, a.z, ['crash', 'shot', 'fight']); if (!ev || a.mem === ev.e.id) return; a.mem = ev.e.id;
    if (ev.e.kind !== 'crash' && !heard(this.events.t - ev.e.t0, this.time - (a.born ?? -99))) return;   // it was over before they came: no reason to run
    if (ev.e.kind !== 'crash' && this.scared) { if (!(a.panic > T)) this.scared(a, ev); return; }   // the world decides who runs, who drops and who only looks (wits.js)
    if (ev.e.kind === 'shot' && ev.d > 55 && !a.still && this.rng(a) < .45) { a.gawk = T + 1.5 + this.rng(a) * 3; a.face = Math.atan2(ev.e.x - a.x, ev.e.z - a.z); return; }   // further off some only stop and look
    if (ev.e.kind === 'crash') { if (ev.d < 35) { a.gawk = T + 4 + this.rng(a) * 7; a.face = Math.atan2(ev.e.x - a.x, ev.e.z - a.z); } }
    else { if (a.trip?.kind === 'fear') return; a.panic = Math.max(a.panic || 0, T + 8 + this.rng(a) * 6); a.dread = { x: ev.e.x, z: ev.e.z }; this.flee(a); }
  }
  /* turn round on this street if the trouble is ahead */
  flee(a) { const e = a.dread && a.kind === 'ped' && !a.still && !a.trip && this.edgeOf(a); if (!e) return; const A = this.graph.nodes.get(a.ak), B = this.graph.nodes.get(a.bk); if (!A || !B) return; const i = away(a.dread, a, [A, B]); if (i >= 0 && a.dir !== (i ? 1 : -1)) { a.dir = i ? 1 : -1; if (a.leg) a.leg = null; } }
  trafficHits(me, brawl) {
    const T = this.time; let out = null, peds = null;
    for (const c of this.actors.values()) {
      if (c.kind !== 'car' || c.gone || c.tier !== 'near' || !(c.v > 2.5) || c.wreck > T || c.stopT > T) continue;
      if(me && !out && impact(c,me)>=6.5 && (!this.actorFloor||Math.abs(this.actorFloor(c)-me.y)<1.65)){
        out={car:c,sp:c.v};c.stopT=T+1.6;c.v=0;
        this.events.emit('hazard',c.x,c.z,{strength:.8,radius:35,ttl:12});continue;
      }
      if (!peds) peds = [...this.actors.values()].filter(p => p.kind === 'ped' && p.tier === 'near' && !p.dead);
      for (const p of peds) {
        if(Math.abs(p.x-c.x)>14||Math.abs(p.z-c.z)>14||p.hitT>T || p.down>T || p.gone)continue;
        const sp=impact(c,p,this.origin);
        if(sp<2.5 || (this.actorFloor && Math.abs(this.actorFloor(c)-this.actorFloor(p))>1.65))continue;
        respond(p,sp,c.yaw,T,brawl,'traffic');c.stopT=T+1.2;c.v=0;
        this.events.emit('crash', p.x, p.z, { strength: Math.min(1, 0.4 + sp / 20), radius: 45, ttl: 30, by: 'traffic' });break;
      }
    }
    return out;
  }
  /* Nobody on their feet is ever inside your car, at any speed: whoever it reaches is moved to the nearest side of it, and steps back from a slow one. */
  part(car) {
    const T = this.time; for (const a of [...this.actors.values(), ...(this.others?.() || [])]) {
      if (a.kind === 'car' || a.gone || a.tier !== 'near' || a.dead || a.down > T) continue;
      const rp=this.origin&&a.rig?.pos,rx=rp?rp.x+this.origin.x:a.x,rz=rp?rp.z+this.origin.z:a.z;if(Math.abs(rx-car.x)>12||Math.abs(rz-car.z)>12)continue;
      const ambient=this.actors.get(a.id)===a, seated=/^(sit|bench|ground|lie)$/.test(a.still?.pose||'');
      const m=aside(car,a,this.origin);
      if(!m||Math.hypot(m.x,m.z)<1e-5){
        if(ambient&&!seated){const q=yieldToCar(car,a,this.origin);if(q&&(!this.actorFloor||Math.abs(this.actorFloor(a)-car.y)<=1.65))this.walkClear(a,q,T);}
        continue;
      }
      if(this.actorFloor&&Math.abs(this.actorFloor(a)-car.y)>1.65)continue;
      // An overlap must be cleared; the anticipatory/follow-through movement
      // uses ordinary locomotion rather than repeatedly dragging the render root.
      a.x+=m.x;a.z+=m.z;a.ox=(a.ox||0)+m.x;a.oz=(a.oz||0)+m.z;
      if(a.rig?.pos){const r=a.rig;r.pos.x+=m.x;r.pos.z+=m.z;for(const v of [r.prev,r.rpos,r.root?.position])if(v&&v!==r.pos){v.x+=m.x;v.z+=m.z;}r.app?.phys?.teleport(r);}
      if(ambient&&!seated&&Math.abs(car.speed)>.5){const L=Math.hypot(m.x,m.z);if(L>1e-5){delete a.carStep;this.walkClear(a,{x:m.x*.28/L,z:m.z*.28/L},T);}}
      if(m.ahead&&Math.abs(car.speed)>.6){a.stopT=Math.max(a.stopT||0,T+.35);if(Math.abs(car.speed)<6.5)car.speed*=.97;}

    }
  }
  walkClear(a,q,T){
    const L=Math.hypot(q.x,q.z);if(L<.015)return;
    if(!a.carStep||a.carStep.until<T||Math.hypot(a.carStep.x-(a.ox||0),a.carStep.z-(a.oz||0))<.02){const k=Math.min(1,.75/L);a.carStep={x:(a.ox||0)+q.x*k,z:(a.oz||0)+q.z*k,until:T+1.1};}
    a.carStep.until=Math.max(a.carStep.until,T+.45);
  }
  /* The player's vehicle hits traffic and pedestrians. Returns what it hit so the caller can add noise or damage. Wreck duration and pedestrian response depend on closing speed. */
  hitByVehicle(car, brawl) {
    const T = this.time, sweep=car.pedSweep;car.pedSweep=null; const sp = Math.max(Math.abs(car.speed),Math.abs(sweep?.speed||0)), out = { cars: 0, peds: 0 }; if (sp < 2.5) { this.part(car); return out; }
    const hx = Math.sin(car.yaw), hz = Math.cos(car.yaw);
    for (const a of [...this.actors.values(), ...(this.others?.() || [])]) {   /* guards, crews and officers can be run down like anybody */
      if (a.gone || a.tier !== 'near' || a.dead || (a.hitT || 0) > T || a.kind === 'car' && this.crash) continue;
      const force=a.kind==='car'?impact(car,a,this.origin):sweptPedImpact(car,a,this.origin,sweep);
      if(force<2.5 || a.down>T)continue;
      if(this.actorFloor && Math.abs(this.actorFloor(a)-car.y)>1.65)continue;
      a.hitT=T+1.5;
      if(a.kind==='car'){
        a.stopT=T+.55;
        if(force<7){car.speed*=.95;continue;}
        a.wreck=T+Math.min(30,force);a.v=0;
        const push=Math.min(force*.25,4)*Math.sign(car.speed);
        a.vx=hx*push;a.vz=hz*push;out.cars++;
        this.events.emit('hazard',a.x,a.z,{strength:1,radius:40,ttl:12});
      }else{
        if(force>=6.5)this.promoteImpact?.(a);
        respond(a,force,car.yaw+((sweep?.speed??car.speed)<0?Math.PI:0),T,brawl);
        if(force<6.5)continue;
        out.peds++;
      }
      this.events.emit('crash',a.x,a.z,{strength:Math.min(1,force/15),radius:45,ttl:30,by:'player'});
      car.speed *= a.kind === 'car' ? (car.cls ? car.cls.mass / (car.cls.mass + 840) : 0.6) : 0.85;   // a heavier vehicle keeps more of its speed
    }
    this.part(car); return out;
  }
  /* someone with a place of their own (streetlife.js) stays there; fright sends them off along the nearest street, from where they stood */
  leave(a) { const s = a.still; a.still = null; const x = a.x, z = a.z; a.ox = a.oz = 0; if (!this.place(a)) { a.still = s; return; } a.ox = x - a.x; a.oz = z - a.z; this.place(a); }
  /* round the cars that stand on the pavement, and yours */
  around(a, yaw) {
    if (!this.carsNear || a.tier === 'far') return; const k = a.carK ||= { x: 1e9, z: 0, t: 0, l: [] }; if (Math.abs(k.x - a.x) + Math.abs(k.z - a.z) > 2.5 || this.time - k.t > 4) { k.x = a.x; k.z = a.z; k.t = this.time; k.l = this.carsNear(a.x, a.z); }
    const P = this.parked; let l = P && Math.abs(P.x - a.x) + Math.abs(P.z - a.z) < 9 ? [...k.l, [P.x, P.z, P.yaw, 2.3, .95]] : k.l;
    if (a.tier === 'near' && this.cells) { const i0 = Math.floor(a.x / 14), j0 = Math.floor(a.z / 14); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const c of this.cells.get(cellOf(i0 + i, j0 + j)) || []) if ((c.v || 0) < 1.2 && Math.abs(c.x - a.x) < 6 && Math.abs(c.z - a.z) < 6) { if (l === k.l) l = [...l]; l.push([c.x, c.z, c.yaw, this.long(c) / 2, .92]); } } if (!l.length) return;   /* and traffic that stands */ const hx = Math.sin(yaw), hz = Math.cos(yaw), q = skirt(a.x, a.z, hx, hz, l, this.graph.wall); if (q) { a.x += hz * q; a.z -= hx * q; }
  }
  place(a) {
    if (a.loose) { a.x = a.loose.x; a.z = a.loose.z; a.yaw = a.loose.yaw; return true; }   // struck: it goes where the crash sent it (crash.js)
    if (a.still) { if(/^(sit|bench|ground|lie)$/.test(a.still.pose)&&!(a.panic>this.time||a.down>this.time||a.dead)){a.ox=a.oz=a.vx=a.vz=0;} a.x = a.still.x + (a.ox || 0); a.z = a.still.z + (a.oz || 0); a.yaw = a.greet > this.time && !/sit|lie|ground|bench/.test(a.still.pose) ? a.still.face : a.still.yaw; return true; }
    if (a.trip) { a.x = a.trip.x + (a.ox || 0); a.z = a.trip.z + (a.oz || 0); a.yaw = a.trip.yaw + (a.twist || 0); return true; }
    const e = this.edgeOf(a); if (!e) return false;
    const A = this.graph.nodes.get(a.ak), B = this.graph.nodes.get(a.bk); if (!A || !B) return false;
    if (a.kind === 'ped') { const p = stand(this.graph, a, e); if (!p) return false; if (a.buddy) { shoulder(a, p.yaw, this.time); p.x += a.bx; p.z += a.bz; } a.x = p.x + (a.ox || 0) + (a.wx || 0); a.z = p.z + (a.oz || 0) + (a.wz || 0); this.around(a, p.yaw); a.yaw = turned(a, a.gawk > this.time && a.face !== undefined ? a.face : p.yaw, this.time) + (a.twist || 0); return true; }
    const dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz) || 1, hx = dx / L * a.dir, hz = dz / L * a.dir;
    if (a.kind === 'car') { this.look(a); const round = !a.kerb && !!(a.nx || a.pv) && this.corner(a, e); a.bends = round && a.turning; if (round) return true; }
    const width=carriageWidth(e.r);
    const side=a.kerb?width/2+a.kerb:a.kind==='car'?this.carLane(e,(a.dir>0?a.t:1-a.t)*L,L,a)-(a.dodge||0):(e.cls.car?width/2+(bayWidth(e.r)||parkingOffset(e.r)==null?.95:1.42):.3);   // drive on the left, as in South Africa; walk on the pavement
    const lx = hz, lz = -hx;                                                                  // left of the heading (x east, z south)
    a.x = A.x + dx * a.t + lx * side * (a.kind === 'car' ? 1 : -1) + (a.ox || 0); a.z = A.z + dz * a.t + lz * side * (a.kind === 'car' ? 1 : -1) + (a.oz || 0);   // ox / oz: knock-back from brawl.js
    a.yaw = Math.atan2(hx, hz) + (a.twist || 0); if (a.gawk > this.time && a.face !== undefined) a.yaw = a.face; return true;
  }
  /* knock-back: velocity slides the person off their path, drag stops it, and once they are up the offset eases back so they rejoin the pavement */
  shove(a, dt) {
    if(a.kind==='ped'&&!a.dead&&!(a.down>this.time)){
      if(a.contactWalk>this.time&&(a.vx||a.vz)){this.walkClear(a,{x:(a.vx||0)*.22,z:(a.vz||0)*.22},this.time);a.vx=a.vz=0;}
      const q=a.carStep;if(q&&q.until>=this.time){const x=q.x-(a.ox||0),z=q.z-(a.oz||0),d=Math.hypot(x,z),f=Math.min(1,1.65*dt/(d||1));a.ox=(a.ox||0)+x*f;a.oz=(a.oz||0)+z*f;return;}
      if(q)delete a.carStep;
    }else if(a.carStep)delete a.carStep;
    const k = Math.exp(-6 * dt); a.ox = (a.ox || 0) + (a.vx || 0) * dt; a.oz = (a.oz || 0) + (a.vz || 0) * dt; a.vx = (a.vx || 0) * k; a.vz = (a.vz || 0) * k;
    if (Math.abs(a.vx) < 0.05 && Math.abs(a.vz) < 0.05) a.vx = a.vz = 0;
    if (!(a.down > this.time) && !a.vx && !a.vz) { const far = Math.hypot(a.ox, a.oz), r = a.kind === 'ped' ? Math.max(0, 1 - Math.min(.9 * far, a.panic > this.time ? 2.2 : .8) * dt / (far || 1)) : Math.exp(-0.9 * dt); a.ox *= r; a.oz *= r;   /* a person walks back to their line; they used to glide back at up to 6 m/s */ if (a.twist) { a.twist *= r; if (Math.abs(a.twist) < .01) a.twist = 0; } if (Math.abs(a.ox) < 0.01) a.ox = 0; if (Math.abs(a.oz) < 0.01) a.oz = 0; }
    const m = Math.hypot(a.ox, a.oz); const most = a.kind === 'ped' ? 16 : 7; if (m > most) { a.ox *= most / m; a.oz *= most / m; }
  }
  update(dt, fx, fz, camera=null) { this.signals.rev = this.graph.byTile.size;
    this.fx = fx; this.fz = fz; this.time += dt; this.events.tick(dt); const S = this.stats; S.near = S.medium = S.far = S.cars = S.peds = 0;
    const cells = new Map(), feet = new Map(), over = [], taxis = [],freshView=camera?viewTest(camera):null,freshSeen=(a,d)=>freshView?freshView(a.x-(this.origin?.x||0),camera.position.y-1,a.z-(this.origin?.z||0),d):!!this.sight?.(a.x,a.z,d);
    /* somebody far off is looked at twice a second, not every frame: that is what lets a whole city be out there. A jump of yours wakes them all. */
    const jump = Math.hypot(fx - (this.lx ?? 1e9), fz - (this.lz ?? 1e9)) > 60; if (jump) this.landed = this.time; /* people come and go where you are not looking: only while a place is being filled for the first time may they appear in front of you */ const watched = (a, d) => d < 190 && this.time - (this.landed || 0) > 4 && !!this.sight?.(a.x, a.z, d); this.lx = fx; this.lz = fz;
    for (const a of this.actors.values()) {
      if (a.inside > this.time) { a.tier = 'far'; S.far++; continue; } if (a.gone) continue; if (a.nap > this.time && a.tier === 'far' && !jump) { S.far++; continue; }
      // Stored procedural actors from older sessions may have been assigned to a
      // motorway ramp. Leave those coordinates unrendered; do not teleport them.
      if(a.kind==='ped'&&!a.still&&(a.okA!==a.ak||a.okB!==a.bk)){const route=this.edgeOf(a);if(route&&!(onFoot(route)&&walkable(this.graph,route))){a.tier='far';S.far++;continue;}if(route){a.okA=a.ak;a.okB=a.bk;}}   // looked up once for each street they walk, not every frame
      const d = Math.hypot(a.x - fx, a.z - fz), live = a.x !== 0 || a.z !== 0;
      let tier = !live ? 'unknown' : d < NEAR ? 'near' : d < MEDIUM ? 'medium' : 'far';
      if (!live) { if (this.place(a)) {
        const dist=Math.hypot(a.x-fx,a.z-fz);
        tier=dist<NEAR?'near':dist<MEDIUM?'medium':'far';
        a.px=a.x; a.pz=a.z; a.pyaw=a.yaw; a.last=this.time;
      } else { S.far++; continue; } }
      // Newly generated ambient pedestrians have stable identities and route
      // reservations, but no visual owner yet. Do not materialize a new person
      // in the current view as a tile finishes loading or a scripted event
      // temporarily competes for frame time. Existing people are untouched.
      if(a.kind==='ped'&&a.fresh&&tier!=='far'){
        const dist=Math.hypot(a.x-fx,a.z-fz),ready=!this.populationReady||this.populationReady(a.x,a.z);
        if(!ready||!this.admissionOpen&&dist<190&&freshSeen(a,dist)){a.tier='far';a.last=this.time;S.far++;continue;}
        a.fresh=false;a.px=a.x;a.pz=a.z;a.pyaw=a.yaw;a.frozenAt=0;
      }
      if (a.still && !a.rig && tier !== 'far') { const up = awake(a.still.from, a.still.to, this.hour ?? 12); if (up ? a.tier === 'far' && a.met && watched(a, d) : d > 50 && !(a.tier !== 'far' && watched(a, d))) tier = 'far'; if (!up && tier === 'far') a.met = true; }
      if(this.scheduled&&a.kind==='ped'&&!a.flow&&!a.still&&tier!=='far'){
        const minute=Math.floor((this.hour??12)*60);
        if(a.minute!==minute){a.minute=minute;updateShift(a,this.hour??12);}
        if(a.shift==='home'&&!(a.panic>this.time)&&!a.rig&&d>80&&!(a.tier!=='far'&&watched(a,d)))tier='far';
      }
      if (tier === 'far') { if(a.tier!=='far'||!a.frozenAt)a.frozenAt=this.time; a.tier='far';a.last=this.time;a.nap=this.time+.4+a.hue*.25; S.far++; continue; }
      if (a.tier === 'far' && a.frozenAt && this.edgeOf(a)) { const skip = Math.min(150, this.time - a.frozenAt); for (let s = 0; s < skip; s += 2) this.advance(a, Math.min(2,skip-s)); this.place(a); a.frozenAt = 0; a.px = a.x; a.pz = a.z; a.pyaw=a.yaw; }
      a.tier = tier;
      if (a.kind === 'ped' && (tier === 'near' || tier === 'medium') && this.events.list.length) this.notice(a, this.time);
      if (a.kind === 'ped' && tier === 'near' && !a.still && !a.trip && this.rng(a) < dt / 9) decide(a, this.rng(a), this.doors?.(a.x, a.z), this.waiting, this.time, this.hour ?? 12, this.actors.values(), this.dry ||= (x, z) => this.graph.clearOfRoads(x, z, -.1) && !(this.carsNear?.(x, z) || []).some(c => { const u = x - c[0], v = z - c[1], n = Math.sin(c[2]), k = Math.cos(c[2]); return Math.abs(u * k - v * n) < c[4] + .2 && Math.abs(u * n + v * k) < c[3] + .2; }), this.open);
      if (tier === 'near') { a.slow = false; if (a.kind === 'car' && a.hail > this.time && a.v < .3) taxis.push(a); if (a.kind === 'car') { const k = cellAt(a.x, a.z); (cells.get(k) || cells.set(k, []).get(k)).push(a); }
        if (a.vx || a.vz || a.ox || a.oz || a.carStep) this.shove(a, dt);
        this.advance(a, dt); this.place(a); a.px = a.x; a.pz = a.z; a.pyaw=a.yaw; a.acc = 0; S.near++; }
      else { a.gap = a.far?.[0]; a.vl = a.far?.[1]; a.acc += dt; // retain fractional 4Hz clock; do not hold one extra frame at a floating-point boundary
        for(let ticks=0;a.acc+1e-8>=.25&&ticks<4;ticks++){a.px=a.x;a.pz=a.z;a.pyaw=a.yaw;const step=ticks===3&&a.acc>.5?a.acc:.25;this.advance(a,step);this.place(a);a.acc=Math.max(0,a.acc-step);} S.medium++; }
      if (a.kind === 'car') S.cars++; else { S.peds++; if (tier === 'near' && !a.gone) { const k = cellOf(Math.floor(a.x / 4), Math.floor(a.z / 4)); (feet.get(k) || feet.set(k, []).get(k)).push(a); } if (tier === 'near' && a.leg?.road && a.leg.go) over.push(a); }
    }
    this.cells = cells; this.feet = feet; this.waiting = taxis; if ((this.spaced ||= 0) < this.time) { this.spaced = this.time + .25; this.space(); }
    this.contacts(cells);
    for (const p of over) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const a of cells.get(cellOf(Math.floor(p.x / 14) + i, Math.floor(p.z / 14) + j)) || []) { if (a.panic > this.time) continue; const gap = seesWalker(a, p, Math.sin(a.yaw), Math.cos(a.yaw)); if (gap !== null) a.yield = Math.min(a.yield ?? 99, Math.max(0, gap - 1.2)); }   // drivers stop for people crossing
    // keep distance (exactly stacked cars, e.g. a merge at a junction, are separated by letting the larger id yield): a near car stops if another car is within 7 m in front of it
    for (const list of cells.values()) for (const a of list) {
      const hx = Math.sin(a.yaw), hz = Math.cos(a.yaw); a.gap = undefined; let lead = null;  if (a.skip && (a.skipT < this.time || a.skip.gone)) a.skip = null; if (a.v < .3 && a.ahead && !a.skip) { let q = a.ahead, least = true, n = 0; while (q && q !== a && n++ < 9) { if (q.id < a.id || q.v > .3) least = false; q = q.ahead; } if (q === a && least) { a.skip = a.ahead; a.skipT = this.time + 5; } }   /* each waiting for the next, all the way round: one of them goes */
      if (a.stuck > 5 && a.ahead && this.standing(a.ahead)) { a.free = this.time + 12; a.stuck = 0; a.pass = a.ahead; } if (a.pass && (!(a.free > this.time) || a.pass.gone)) a.pass = null; a.ahead = null; if (a.far && a.far[2] !== a.pass && a.far[2] !== a.skip) { a.far[0] = Math.min(a.far[0], a.far[0] + ((a.far[2].v || 0) - (a.v || 0)) * dt); a.gap = Math.max(-1, a.far[0]); a.vl = a.far[2].v || 0; lead = a.ahead = a.far[2]; } this.goRound(a, hx, hz, dt);
      if (this.obs) { const b = this.obs, rx = b.x - a.x, rz = b.z - a.z, d = Math.hypot(rx, rz), fwd = rx * hx + rz * hz; if (fwd > 0 && Math.abs(rx * hz - rz * hx) < 2.4 && fwd / (d || 1) > 0.8 && d < 30) { a.gap = d - 4.4; a.vl = Math.max(0, b.speed || 0); } }   // the player's vehicle is a leader too
      if (this.foot) { const gap = seesWalker(a, this.foot, hx, hz); if (gap !== null && !(this.actorFloor && Math.abs(this.actorFloor(a) - this.foot.y) > 1.65)) { a.yield = Math.min(a.yield ?? 99, Math.max(0, gap - 1.5)); if (a.gap === undefined || gap < a.gap) { a.gap = gap; a.vl = 0; } } }   // and so are you on foot: a driver stops for someone in the lane, though not in no distance at all; a frightened one comes faster and needs more of it
      for (const k of ahead(a, hx, hz)) { const o = cells.get(k); if (o) for (const b of o) { if (b === a) continue; const same = Math.sin(b.yaw) * hx + Math.cos(b.yaw) * hz; if (same < -.2 || same < .5 && (a.bends || b.bends) && (b.v || 0) > .4) continue; const rx = b.x - a.x, rz = b.z - a.z, d = Math.hypot(rx, rz), fwd = rx * hx + rz * hz, lat = Math.abs(rx * hz - rz * hx); if ((d < 1 ? a.id > b.id : fwd > 0 && lat < 2.4 && fwd / d > 0.8) && d < 70) { const gap = d - (this.long(a) + this.long(b)) / 2; if (b === a.skip || b === a.pass && Math.abs(a.dodge || 0) > 1.6) continue; if (a.gap === undefined || gap < a.gap) { a.gap = gap; a.vl = b.v || 0; lead = a.ahead = b; } } } }
      if (lead && a.gap < 5 && (lead.redHold > this.time - .5 || lead.queue > this.time - .5 || lead.held > this.time - .5)) a.queue = this.time;   // waiting behind someone at a red light is not being stuck; two cars blocking each other is, and after seven seconds one of them goes
    }
  }
  /* further out nobody looks round; a driver there keeps off the car in front on the same street, which is enough for them not to arrive on top of each other */
  space() {
    const on = this.lanes ||= new Map(); on.clear(); for (const a of this.actors.values()) { if (a.kind !== 'car' || a.gone || a.kerb || a.loose || a.tier !== 'medium' && a.tier !== 'near') continue; const e=this.edgeOf(a);const k=(a.dir > 0 ? a.ak + '>' + a.bk : a.bk + '>' + a.ak)+'#'+trafficLaneIndex(a,e); (on.get(k) || on.set(k, []).get(k)).push(a); a.far = null; }
    const go = a => a.dir > 0 ? a.t : 1 - a.t; for (const l of on.values()) l.sort((a, b) => go(a) - go(b));
    for (const l of on.values()) { const e = this.edgeOf(l[0]); if (e) for (let i = 0; i < l.length; i++) { const a = l[i]; let b = l[i + 1], d = b && (go(b) - go(a)) * e.len; if (!b) { let n = a.nx, room = (1 - go(a)) * e.len; for (; n && room < 70; n = n.then) { const f = n.e.a.k === n.at ? n.e.b.k : n.e.a.k, q = on.get(n.at + '>' + f+'#'+trafficLaneIndex(a,n.e))?.[0]; if (q && q !== a) { b = q; d = room + go(q) * n.e.len; break; } room += n.e.len; } } if (b) a.far = [d - (this.long(a) + this.long(b)) / 2, b.v || 0, b]; } }
  }
  /* the car you left at the kerb (or in the lane): drivers pull out round it and back in. `parked` is null while you drive it, then it is a leader like any other. */
  /* a.pass: the car that has blocked this one for seven seconds; they pull out round that too, slowly */
  goRound(a, hx, hz, dt) {
    let want = 0, snap = false;
    if(trafficLaneCount(this.edgeOf(a))>1){a.dodge=(a.dodge||0)*Math.exp(-3*dt);return;} // mapped freeway lanes already allow naturally faster passing; hold lane, use safe leader braking
    for (const b of [this.parked, a.pass]) if (b) { const rx = b.x - a.x, rz = b.z - a.z, fwd = rx * hx + rz * hz, left = rx * hz - rz * hx + -(a.dodge || 0); if (fwd > -7 && fwd < 20 && Math.abs(left) < 2.7 && !(this.actorFloor && Math.abs(this.actorFloor(a) - b.y) > 1.65)) { want = Math.max(want, Math.min(4.4, 2.7 - left)); snap = Math.abs(fwd) < 6 && !a.dodge && b === this.parked; } }
    if (!want && a.hail > this.time && !(this.carsNear?.(a.x, a.z) || []).length) want = -.95;
    const d = want - (a.dodge || 0); a.dodge = snap ? want : Math.abs(d) < .01 ? want : (a.dodge || 0) + Math.sign(d) * Math.min(Math.abs(d), 1.7 * dt);
  }
  /* cars that cross paths: the later id gives way, and bodies that still meet push each other apart. A slow touch is a pause; a hard one leaves both standing with the crash other drivers slow for. */
  contacts(cells) {
    const T = this.time; for (const a of this.actors.values()) if (a.kind === 'car') a.yield = undefined;
    for (const list of cells.values()) { const cx = Math.floor(list[0].x / 14), cz = Math.floor(list[0].z / 14); for (const a of list) for (let dx = -1; dx < 2; dx++) for (let dz = -1; dz < 2; dz++) for (const b of cells.get(cellOf(cx + dx, cz + dz)) || []) {
      if (a.id >= b.id || a.kerb || b.kerb) continue; const rx = b.x - a.x, rz = b.z - a.z, d2 = rx * rx + rz * rz; if (d2 > 260) continue; const cos = Math.cos(a.yaw - b.yaw);
      const ea=this.edgeOf(a),eb=this.edgeOf(b),rings=!!(ea?.ring||eb?.ring||a.nx?.e.ring||b.nx?.e.ring);let crossing=null;
      if(!rings&&Math.abs(cos)<.8&&a.v>1&&b.v>1){const ax=Math.sin(a.yaw),az=Math.cos(a.yaw),bx=Math.sin(b.yaw),bz=Math.cos(b.yaw),det=ax*bz-az*bx,ta=(rx*bz-rz*bx)/det/a.v,tb=(rx*az-rz*ax)/det/b.v;if(ta>-.4&&tb>.2&&Math.abs(ta-tb)<1.1&&ta<2.5)crossing=tb*b.v-4.5;}
      const force=d2>36||a.hitC>T||b.hitC>T||a.wreck>T||b.wreck>T?0:Math.max(impact(a,b),0);
      // Geometry and timing can reject most neighbors before consulting the
      // expensive mapped/deck height. Keep that gate for every actual response.
      if(crossing===null&&force<1.2||this.actorFloor&&Math.abs(this.actorFloor(a)-this.actorFloor(b))>1.65)continue;
      if(crossing!==null)b.yield=Math.min(b.yield??99,crossing);
      if(force<1.2)continue;a.hitC=b.hitC=T+3;
      const hard = a.panic > T || b.panic > T ? 5.5 : rings ? 14 : 10;   // a calm driver brakes in time for most of it
      if (force < hard && cos > 0.8) continue;   // same lane: the following distance sorts it out
      if (force < hard) { b.stopT = Math.max(b.stopT || 0, T + 1.1); continue; } const n = Math.sqrt(d2) || 1, p = Math.min(3.2, force * 0.22), av = a.v, bv = b.v; a.vx = -rx / n * p; a.vz = -rz / n * p; b.vx = rx / n * p; b.vz = rz / n * p; a.wreck = b.wreck = T + 9 + this.rng(a) * 9; a.v = b.v = 0; if (this.crash) { a.v = av; b.v = bv; if (this.crash.pair(a, b)) a.vx = a.vz = b.vx = b.vz = 0; a.v = b.v = 0; } this.stats0.pileups = (this.stats0.pileups || 0) + 1; this.events.emit('crash', b.x, b.z, { strength: Math.min(1, force / 15), radius: 45, ttl: 20, by: 'traffic' });
    } }
  }
  /* write instances in scene space (origin subtracted). height(x,z) -> metres. */
  /* a car on a hill leans with it. The hill under it is looked at again once it has moved on, and it leans over smoothly */
  lean(a, x, z, height, q, yaw=a.yaw) {
    const g = a.hill ||= { x: 1e9, z: 0, gx: 0, gz: 0, tx: 0, tz: 0, n: 0 }; if (Math.abs(g.x - x) + Math.abs(g.z - z) > .8) { const far = Math.abs(g.x - x) + Math.abs(g.z - z) > 12, p = lie((X, Z) => height(X, Z, a), x, z, yaw), s = Math.sin(yaw), c = Math.cos(yaw); g.x = x; g.z = z; g.tx = s * p.f + c * p.r; g.tz = c * p.f - s * p.r; if (far) { g.gx = g.tx; g.gz = g.tz; } }
    g.gx += (g.tx - g.gx) * .16; g.gz += (g.tz - g.gz) * .16; this.lies(a, q, yaw);
  }
  /* the way a car lies on its road right now: for what is fixed to it (lamps, a livery) */
  lies(a, q, yaw=this.visualPose(a).yaw) { const g = a.hill, s = Math.sin(yaw), c = Math.cos(yaw); return q.fromArray(turn(yaw, g ? g.gx * s + g.gz * c : 0, g ? g.gx * c - g.gz * s : 0)); }
  // All visible pieces of medium traffic share one sample interval, including yaw.
  // Recover shortest signed angular travel across the ±PI seam without modifying the physics pose.
  visualPose(a) {
    if(a.tier!=='medium'||a.loose)return {x:a.x,z:a.z,yaw:a.yaw};
    const k=Math.min(1,Math.max(0,a.acc/.25)),d=Number.isFinite(a.pyaw)?Math.atan2(Math.sin(a.yaw-a.pyaw),Math.cos(a.yaw-a.pyaw)):0;
    return {x:Number.isFinite(a.px)?a.px+(a.x-a.px)*k:a.x,z:Number.isFinite(a.pz)?a.pz+(a.z-a.pz)*k:a.z,yaw:Number.isFinite(a.pyaw)?a.pyaw+d*k:a.yaw};
  }
  /* the ground under somebody in the crowd: asked again when they have moved as far as you could notice from here, or after a second, not for everybody in every frame */
  floorFor(a, x, z, away, height) { const k = a.under ||= { x: NaN, z: NaN, y: 0, t: -1 }, near = a.kind === 'car' ? away < 110 ? 0 : .8 : away < 22 ? .03 : away < 60 ? .2 : .7; if (!(Math.abs(k.x - x) <= near && Math.abs(k.z - z) <= near && this.time < k.t)) { k.y = height(x, z, a); k.x = x; k.z = z; k.t = this.time + .7 + a.hue * .5; } return k.y; }
  hitRoadSigns(sweep) { return this.stopSigns.falls.hit(sweep,this.time)+this.kit.falls.hit(sweep,this.time); }
  render(ox, oz, height, camera = null) {
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
    let nc=0,np=0,ns=0;this.frame=(this.frame||0)+1;const seen=viewTest(camera);this.sight=(x,z,d)=>seen(x-ox,camera?camera.position.y-1:0,z-oz,d);
    for(const batch of Object.values(this.fleet))batch.count=0; const X=this.extras; if(X){X.tick();X.begin();}
    const occupancy=this.occupancy ||= new TrafficOccupants(this.group,media(COARSE).matches?2:4);
    const ring = { car: new Uint16Array(48), ped: new Uint16Array(48) }, drawn = a => !(a.gone || a.loose || a.tier === 'far' || a.tier === 'unknown' || (a.x === 0 && a.z === 0)), far = a => a.away;   /* how far off, worked out once a frame for those who are drawn at all */ const cast = this.cast ||= []; cast.length = 0; const moving = this.moving ||= []; moving.length = 0; const eye = camera ? camera.position.y - 1 : 0; for (const a of this.actors.values()) if (drawn(a)) { a.away = Math.hypot(a.x - this.fx, a.z - this.fz); a.insight = seen(a.x - ox, eye, a.z - oz, a.away); cast.push(a); } /* only what the camera can see counts against the budget: somebody behind you takes nobody's place */
    for (const a of cast) if (a.insight && (!a.rig || a.rig.plain)) ring[a.kind === 'car' ? 'car' : 'ped'][Math.min(47, Math.floor(far(a) / 20))]++; const cut = { car: reach(ring.car, 320), ped: reach(ring.ped, 640) };
    // A still-visible detailed car keeps its actual body through a fast pass. Do not swap it for a different exterior merely because another actor became closer.
    occupancy.begin(cast.filter(a=>a.kind==='car'&&!a.loose&&far(a)<(occupancy.live.has(a.id)?64:32)&&a.insight).sort((a,b)=>Number(occupancy.live.has(b.id))-Number(occupancy.live.has(a.id))||far(a)-far(b)||String(a.id).localeCompare(String(b.id))).map(a=>a.id));
    const under = this.under ||= new UnderCars(this.group); under.begin(); this.mine?.(under);   /* yours first: there are only so many */
    /* nearest first: the last band only gets the places that are left, always for the same people */
    for (const last of cut.car < Infinity || cut.ped < Infinity ? [false, true] : [false]) for (const a of cast) {
      const away = far(a), edge = cut[a.kind === 'car' ? 'car' : 'ped']; if (away > 60 && !a.insight || (last ? away < edge || away >= edge + 20 : away >= edge)) continue;
      const R = a.rig?.plain ? a.rig : null; if(a.kind!=='car'&&(a.rig&&!R||np+ns>=640))continue; let x = a.x, z = a.z,visualYaw=a.yaw; if (R) { x = R.rpos.x + ox; z = R.rpos.z + oz; visualYaw=R.ryaw??a.yaw; } else if (a.tier === 'medium') { const pose=this.visualPose(a);x=pose.x;z=pose.z;visualYaw=pose.yaw; }
      p.set(x - ox, this.floorFor(a, x, z, away, height) + (a.kind === 'car' ? 0.02 : 0), z - oz); if (!seen(p.x, p.y, p.z, away)) continue; if (a.kind === 'car' && away < 110) this.lean(a, x, z, height, q, visualYaw); else q.setFromAxisAngle(up, visualYaw); const LK = a.kind === 'car' ? this.look(a) : null; M.compose(p,q,s.setScalar(1)); // person() mutates s; never inherit a pedestrian's stature
      if(LK){
        if(a.loose)continue;
        if(nc++>=320)continue;
        const color=a.vc==='taxi'?c.setHex(0xf3eee1):LK.color?c.setHSL(...LK.color):c.setHSL(a.hue,a.hue>.6?.05:.45,a.hue>.6?.55:.4);
        if(away<90){const D=VEHICLES[VEHICLE_CLASSES[a.vc]?.model]||VEHICLES.saloon;under.add(p,q,D.W,D.L,away);if(away<70&&Math.abs(a.v||0)>.5){const h=(D.H||1.5)*.5;moving.push({key:a.id,d:away,m:M.clone(),c:[0,h+.05,0],h:[D.W*.5+.16,h,D.L*.5+.14]});}}
        if(occupancy.use(a,p,q,color))continue;
        // Hysteresis belongs to the stable actor, not the recycled instance slot.
        a.distantCar = a.distantCar ? away > 100 : away > 120;
        const batch=this.fleet[(a.distantCar?'far:':'')+a.vc] || this.fleet.sedan;
        batch.setMatrixAt(batch.count,M);
        batch.setColorAt(batch.count++,color);
      }
      else { if (a.rig && !R || np + ns >= 640) continue; tread(a, x, z, this.time); a.dx = x; a.dy = p.y; a.dz = z; a.drawn = this.frame; const B = X && this.bodyOf(a), lot = B ? X.slot(B.i, away) : null; if (lot) { this.person(0, x - ox, p.y, z - oz, a, M, q, p, s, up, c, { lot, i: B.i },visualYaw); continue; } const slim = away > 60; this.person(slim ? ns++ : np++, x - ox, p.y, z - oz, a, M, q, p, s, up, c, slim ? this.slim : this.parts,visualYaw); }
    }
    under.end(); occupancy.end(); X?.done(); for (const m of Object.values(this.parts)) m.count = np; for (const m of Object.values(this.slim)) m.count = ns; this.renderLamps(ox, oz, height); this.stopSigns.update(this.time, this.fx, this.fz, ox, oz, height); this.kit.update(this.time, this.fx, this.fz, ox, oz, height);
    for (const m of [...Object.values(this.fleet), ...Object.values(this.parts), ...Object.values(this.slim)]) { m.visible = m.count > 0; if (!m.visible) continue; for (const [at, n] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) if (at) { at.clearUpdateRanges(); at.addUpdateRange(0, m.count * n); at.needsUpdate = true; } }
  }
  renderLamps(ox, oz, height) {
    const T = this.time; if (this.lampT === undefined || T - this.lampT > 2 || this.lampN !== this.graph.nodes.size) {
      this.lampT = T; this.lampN = this.graph.nodes.size; this.lampList = []; this.sites=new Map();
      for (const n of this.graph.nodes.values()) { if (n.edges.size < 3 || Math.abs(n.x - this.fx) > 230 || Math.abs(n.z - this.fz) > 230) continue; if (this.signals.info(n).on) this.lampList.push(n); }
    }
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
    let n = 0;
    for (const node of this.lampList) for (const ap of this.signals.approaches(node)) {
      if (n >= 220) break; const e = ap.edge; if (/^(motorway|trunk_link)/.test(e.c) || e.r.deck || (e.r.bridge && e.r.bridge!=='no') || (e.r.tunnel && e.r.tunnel!=='no')) continue; const o = e.a === node ? e.b : e.a, L = Math.hypot(o.x - node.x, o.z - node.z) || 1, ux = (o.x - node.x) / L, uz = (o.z - node.z) / L;
      const key=node.k+'|'+o.k;
      if(!this.sites.has(key)){
        let site=null;
        for(const extra of [0,1,2,4]){
          const off=carriageWidth(e.r)/2+.68+Math.min(1,extra),along=ap.half+1.5+extra;
          const x=node.x+ux*along-uz*off,z=node.z+uz*along+ux*off;
          if(this.graph.clearOfRoads(x,z,.35)){site={x,z};break;}
        }
        this.sites.set(key,site);
      }
      const site=this.sites.get(key);if(!site)continue;
      const {x,z}=site;
      p.set(x-ox,height(x,z),z-oz);q.setFromAxisAngle(up,Math.atan2(ux,uz));
      M.compose(p,q,s);this.poles.setMatrixAt(n,M);this.cases.setMatrixAt(n,M);
      const st=this.signals.state(node,e,T);
      p.y+=st==='green'?3.41:st==='amber'?3.75:4.09;
      this.heads.setMatrixAt(n,M.compose(p,q,s));
      this.heads.setColorAt(n, c.set(st === 'green' ? 0x39d46a : st === 'amber' ? 0xffb020 : 0xff3b30)); n++;
    }
    this.cases.instanceMatrix.needsUpdate=true; this.cases.count=this.poles.count = this.heads.count = n; this.poles.instanceMatrix.needsUpdate = this.heads.instanceMatrix.needsUpdate = true; if (this.heads.instanceColor) this.heads.instanceColor.needsUpdate = true;
  }
  person(i, x, y, z, a, M, q, p, s, up, c, P = this.parts,yaw=a.yaw) {
    const movingToSpot=!!((a.carStep||a.rig?.plain&&a.rig.guided&&!a.rig.spot)&&a.gaitV>.12);
    const ph = a.gaitP || 0, amp = a.still&&!movingToSpot || a.down > this.time ? 0 : a.gaitA || 0, sw = Math.sin(ph) * amp, bob = Math.abs(Math.cos(ph)) * .04 * amp, h = (n) => (a.traits ||= {})[n] ??= hash(a.id + n);
    const base = BASE.compose(p.set(x, y + bob, z), q.setFromAxisAngle(up, yaw), s.setScalar(P.lot ? this.extras.sets[P.i].tall : .93 + .13 * h('z'))), tmp = TMP, rot = ROT;
    if (a.down > this.time) { const k = Math.min(1, (this.time - (a.downAt || 0)) / 0.35), get = Math.max(0, Math.min(1, (a.down - this.time) / 0.6)), f = Math.min(k, get) * Math.PI / 2 * (a.fallDir || 1); base.multiply(rot.makeTranslation(0, 0.12 * Math.min(k, get), 0)).multiply(tmp.makeRotationX(f)); }   // knocked down (brawl.js): fall flat, lie, get up
    const up1 = !(a.down > this.time), pose = up1&&!movingToSpot ? poseOf(a) : null, beach = !!a.still?.beach, lie = pose === 'lie', ground = pose === 'ground', catching = pose === 'catch', live = LIVELY[pose]; if (live) live.body(this.time, a, base, rot); if (lie) base.multiply(rot.makeTranslation(0, .13, 0)).multiply(tmp.makeRotationX(-Math.PI / 2)); if (ground) base.multiply(rot.makeTranslation(0, -.76, 0));
    const sit = pose === 'sit' || pose === 'bench', brolly = a.brolly > .02, hold = pose === 'phone' || pose === 'hold'; const F = sit ? fold(seatOf(a, y), .43, .45) : null; if (sit) base.multiply(rot.makeTranslation(0, F.hip - .88, 0));
    const limb = (m, ox, oy, ang) => { tmp.makeTranslation(ox, oy, 0); rot.makeRotationX(ang); m.setMatrixAt(i, M.multiplyMatrices(base, tmp).multiply(rot)); };
    const E = P.lot && this.extras.now,walking=amp>=.02&&a.gaitStride&&!ground&&!lie&&!catching&&!live&&!sit;
    let feet=null;if(walking){const scale=P.lot?this.extras.sets[P.i].tall:.93+.13*h('z'),G=P.lot?this.extras.sets[P.i].legMotion:undefined,step={speed:a.gaitV,length:a.gaitStride,duty:a.gaitDuty,run:a.gaitRun};feet=crowdLegPose(ph/(2*Math.PI),step,scale,G);base.multiply(rot.makeTranslation(0,-feet.drop-bob/scale,0));}
    if (!E) { P.head.setMatrixAt(i, base); P.torso.setMatrixAt(i, base); const v = h('w'), f = v < .2 ? .92 : v < .45 ? 1.17 : 1; tmp.makeTranslation(0, 1.642 * (1 - f), 0); rot.makeScale(f, f, f); P.hair.setMatrixAt(i, M.multiplyMatrices(base, tmp).multiply(rot)); }   // cropped, full or in between
    const arm = (up, lo, ox, ang, bend) => { if (E) { const j = ox < 0 ? 1 : 0; E.up[j] = ang; E.low[j] = .1 - bend; return; } limb(up, ox, 1.42, ang); tmp.makeTranslation(ox, 1.42 - Math.cos(ang) * .27, -Math.sin(ang) * .27); rot.makeRotationX(ang - bend); lo.setMatrixAt(i, M.multiplyMatrices(base, tmp).multiply(rot)); };
    const leg = (th, sh, ox, ang, bend) => { if (E) { const j = ox < 0 ? 3 : 2; E.up[j] = ang; E.low[j] = bend; return; } limb(th, ox, 0.88, ang); tmp.makeTranslation(ox, 0.88 - Math.cos(ang) * 0.43, -Math.sin(ang) * 0.43); rot.makeRotationX(ang + bend); sh.setMatrixAt(i, M.multiplyMatrices(base, tmp).multiply(rot)); }, still = amp < .02, bent = Math.min(1, amp / .6), st = a.still ? Math.sin(this.time * 0.7 + a.seed % 7) * 0.03 : 0;
    if (ground) { leg(P.legL, P.shinL, -.12, -1.95, .85); leg(P.legR, P.shinR, .12, -1.75, .55); arm(P.armL, P.foreL, -.225, .55 + st, .1); arm(P.armR, P.foreR, .225, -.75 - st, .5); }
    else if (lie) { leg(P.legL, P.shinL, -.1, a.hue > .5 ? -.75 : -.02, a.hue > .5 ? 1.45 : .04); leg(P.legR, P.shinR, .1, -.02, .04); arm(P.armL, P.foreL, -.25, .06, .1); arm(P.armR, P.foreR, .25, a.hue > .3 ? .06 : -2.7, a.hue > .3 ? .1 : 1.2); }
    else if (catching) { const w = Math.sin(this.time * 3.3 + a.seed % 7) * .16; leg(P.legL, P.shinL, -.14, -.16, .28); leg(P.legR, P.shinR, .14, .1, .22); arm(P.armL, P.foreL, -.23, -.75 + w, .95); arm(P.armR, P.foreR, .23, -.75 + w, .95); }
    else if (live) { const T = this.time * live.rate + a.seed % 11, [l, lb, r, rb, la, le, ra, re] = live.limbs(T, a.hue); leg(P.legL, P.shinL, -.12, l, lb); leg(P.legR, P.shinR, .12, r, rb); arm(P.armL, P.foreL, -.23, brolly ? -.45 : la, brolly ? 1.75 : le); arm(P.armR, P.foreR, .23, ra, re); }
    else if (sit) { leg(P.legL, P.shinL, -0.12, F.leg, F.shin); leg(P.legR, P.shinR, 0.12, F.leg, F.shin); arm(P.armL, P.foreL, -0.225, -0.5 + st, .75); arm(P.armR, P.foreR, 0.225, -0.5 - st, .75); }
    else { let swing=sw;
      if(feet){ // solved contact angles, same existing instance matrices and shaders
        leg(P.legL,P.shinL,-.095,feet.left.up,feet.left.bend);leg(P.legR,P.shinR,.095,feet.right.up,feet.right.bend);swing=feet.arm*amp;
      }else{leg(P.legL,P.shinL,-.095,0,.03);leg(P.legR,P.shinR,.095,0,.03);}
      arm(P.armL,P.foreL,-.23,brolly?-.45:-swing*.75+st,brolly?1.75:.16+.3*bent);arm(P.armR,P.foreR,.23,hold?-.45:swing*.75-st,hold?1.75:.16+.3*bent);
    }
    if (brolly) {
      const palm = a.brollyHand ||= new THREE.Vector3();
      const sampled = E && this.extras.palmAt(palm, P.i, E.up[1], E.low[1], base);
      if (!E) {
        // The visible right proxy forearm is at negative X (like Character's
        // full right arm). Sample its rendered hand center, not a guessed yaw offset.
        P.foreL.getMatrixAt(i, M); palm.set(0, -.285, .008).applyMatrix4(M);
      }
      if (!E || sampled) a.brollyFrame = this.frame;
    }
    if (E) return this.extras.put(P.lot, P.i, a, base, E.up, E.low);
    const body = this.bodyOf(a); if (body) {
      const C = a.paint ||= Object.fromEntries(Object.entries(colours(body, a.id)).map(([k, v]) => [k, new THREE.Color(v)])); P.head.setColorAt(i, C.skin); P.foreL.setColorAt(i, C.skin); P.foreR.setColorAt(i, C.skin); P.hair.setColorAt(i, C.hair);
      P.torso.setColorAt(i, C.top); P.armL.setColorAt(i, C.top); P.armR.setColorAt(i, C.top); P.legL.setColorAt(i, C.leg); P.legR.setColorAt(i, C.leg); P.shinL.setColorAt(i, C.shin); P.shinR.setColorAt(i, C.shin); return;
    }
    const sk = SKIN[Math.floor(h('k') * SKIN.length)], hr = HAIR[Math.floor(h('h') * HAIR.length)], tone = 0.9 + h('l') * 0.2;
    P.head.setColorAt(i, c.setRGB(sk[0] * tone, sk[1] * tone, sk[2] * tone)); P.foreL.setColorAt(i, c); P.foreR.setColorAt(i, c); if (beach) { P.armL.setColorAt(i, c); P.armR.setColorAt(i, c); P.shinL.setColorAt(i, c); P.shinR.setColorAt(i, c); } P.hair.setColorAt(i, c.setRGB(hr[0], hr[1], hr[2]));
    const rough = a.still?.kind === 'rough'; P.torso.setColorAt(i, c.setHex(rough ? WORN.jacket[Math.floor(h('s') * 5)] : SHIRTS[Math.floor(h('s') * SHIRTS.length)]).multiplyScalar(.8 + h('v') * .3)); if (beach) { P.torso.setColorAt(i, c.setHex(SWIM[Math.floor(h('s') * SWIM.length)])); P.legL.setColorAt(i, c.setHex(SWIM[Math.floor(h('t') * SWIM.length)])); P.legR.setColorAt(i, c); return; } P.armL.setColorAt(i, c); P.armR.setColorAt(i, c);
    const tr = TROUSERS[Math.floor(h('t') * TROUSERS.length)]; P.legL.setColorAt(i, c.setRGB(tr[0], tr[1], tr[2])); P.legR.setColorAt(i, c); P.shinL.setColorAt(i, c); P.shinR.setColorAt(i, c);
  }
  /* who this is, decided once and kept (faces.js). Nothing without the wardrobe: node, and people in swimwear, who never get the full body. */
  bodyOf(a) { const L = this.bodies; if (!L || a.still?.beach) return null; if (a.face0 === undefined) { a.face0 = pickBody(L, a.id, tagOf(a.still), this.usedBodies ||= new Map()); a.paint = null; } return L[a.face0]; }
  palette(a) { const b = this.bodyOf(a); if (!b) return null; const c = colours(b, a.id), n = h => parseInt(h.slice(1), 16); return { jacket: n(c.top), pants: n(c.leg), skin: n(c.skin), hair: n(b.hair), trim: n(c.shoe) }; }
  serialize() { return [...this.actors.values()].filter(a => !a.id.startsWith('home#')).map(a => ({ id: a.id, k: a.kind, ak: a.ak, bk: a.bk, t: +a.t.toFixed(4), d: a.dir, s: +a.speed.toFixed(3), r: a.seed, h: +a.hue.toFixed(3), ...(a.purse ? { p: 1 } : 0), ...(a.hp > 0 && a.hp < 100 ? { hp: Math.round(a.hp) } : 0) })); }
  load(list) { for (const a of list || []) this.actors.set(a.id, { id: a.id, kind: a.k, ak: a.ak, bk: a.bk, t: a.t, dir: a.d, speed: a.s, seed: a.r, hue: a.h, x: 0, z: 0, px: 0, pz: 0, yaw: 0, tier: 'far', last: 0, acc: 0, tile: a.id.split('#')[0], ...(a.p ? { purse: true } : 0), ...(a.hp ? { hp: a.hp } : 0) }); }   // whose wallet you already have stays without one
  inspect() { return { ...this.stats, total: this.actors.size, sample: [...this.actors.values()].slice(0, 5).map(a => ({ id: a.id, kind: a.kind, shift:a.shift, tier: a.tier, edge: a.ak + '>' + a.bk })) }; }
  dispose() { this.under?.dispose(); this.occupancy?.dispose(); for (const m of [this.poles, this.cases, this.heads]) { m.geometry.dispose(); m.material.dispose(); } for (const m of [...Object.values(this.fleet),...Object.values(this.parts),...Object.values(this.slim)]) { m.geometry.dispose(); m.material.dispose(); } }
}
