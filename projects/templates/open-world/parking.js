// The parking level of your building: the cars you keep, each in its own numbered bay. Look at one and drive it out, or have the one at the kerb brought up. The records are the mechanic's own (garage.js), so a car kept here is there too.
import * as THREE from 'three';
import { carMesh } from '../../../src/core/vehicle.js';
import { VEHICLE_CLASSES } from '../../../src/core/vehclasses.js';
import { Room, plate } from './homes.js';
import { toWorld, toHome, clear } from './homeplan.js';

export const PLAN = { half: 9.2, front: 7.4, back: -7.4, high: 2.9, enter: [0, -6.4], up: 4.4, bays: 6 };
/* bay i: three on each side of the aisle, noses to the aisle */
export const bay = i => { const s = i % 2 ? 1 : -1; return { x: s * 6.3, z: -4.3 + Math.floor(i / 2) * 4.1, yaw: -s * Math.PI / 2, s }; };
export const SOLID = [[-3.3, -2.25, .24, .24], [3.3, -2.25, .24, .24], [-3.3, 1.85, .24, .24], [3.3, 1.85, .24, .24], [-1.1, -7.1, .06, .5], [1.1, -7.1, .06, .5]];
const STAND = 2.75;   /* how far out into the aisle you stand to look at a car */

export function parking(homes) {
  const w = homes.w, L = homes.L, G = w.life.garages, P = PLAN, y = L.y + P.up, o = toWorld(L, 0, -3.6), angle = L.angle, R = new Room(homes.kit, L.name + ' parking'), B = (...a) => R.box(...a), W = P.half * 2, D = P.front - P.back, wall = 0xb9b5ab, band = 0x2f5550;
  B(0, -.06, 0, W, .12, D, 0x6d6e6c); B(0, P.high + .06, 0, W, .12, D, 0x9b9890); for (const s of [-1, 1]) { B(s * (P.half + .06), P.high / 2, 0, .12, P.high, D, wall); B(s * (P.half - .005), .55, 0, .012, 1.1, D, band); B(0, P.high / 2, s * (P.front + .06), W, P.high, .12, wall); }
  /* the way out: a roller door with a painted arrow in front of it. The lift is opposite. */
  B(0, 1.2, P.front - .04, 3.6, 2.4, .06, 0x7d8386); for (let i = 0; i < 11; i++) B(0, .12 + i * .22, P.front - .08, 3.56, .03, .03, 0x5e6467); B(0, .008, 3.4, .18, .012, 2.6, 0xe9e6da); for (const s of [-1, 1]) B(s * .32, .008, 4.4, .16, .012, .9, 0xe9e6da, false, -s * .75);
  B(0, 1.15, P.back + .04, 1.5, 2.3, .06, 0x8f989b); B(0, 1.15, P.back + .08, .02, 2.24, .02, 0x4c5356); for (const s of [-1, 1]) B(s * 1.1, 1.3, P.back + .3, .12, 2.6, .6, 0x4a4f52); B(0, 2.52, P.back + .3, 2.3, .3, .6, 0x4a4f52); B(0, 2.5, P.back + .61, .5, .12, .02, 0xffe2ad, true);
  for (const [x, z] of SOLID.slice(0, 4)) { B(x, P.high / 2, z, .44, P.high, .44, 0xa8a49a); B(x, .6, z, .46, 1.2, .46, 0xd8a928); B(x, .6, z, .47, .3, .47, 0x24272a); } for (const z of [-5, -.2, 4.6]) { B(0, P.high - .25, z, .1, .1, D / 3, 0x7b7f80); for (const s of [-1, 1]) { B(s * 5.2, P.high - .1, z, .16, .07, 2.6, 0xf4f8ff, true); B(s * 5.2, P.high - .05, z, .26, .06, 2.7, 0xd6d8d6); } }
  for (let i = 0; i <= 3; i++) for (const s of [-1, 1]) B(s * 6.5, .008, -6.35 + i * 4.1, 5, .012, .1, 0xe9e6da); for (let i = 0; i < P.bays; i++) { const q = bay(i); B(q.s * 8.75, .07, q.z, .18, .14, 1.8, 0xd8a928); }
  R.finish([[-5.2, 2.6, -5, 1.2], [5.2, 2.6, -5, 1.2], [-5.2, 2.6, -.2, 1.2], [5.2, 2.6, -.2, 1.2], [-5.2, 2.6, 4.6, 1.2], [5.2, 2.6, 4.6, 1.2], [0, 2.3, P.back + 1, .7], [0, 2.6, 2, .8]]);
  const cars = new THREE.Group(), owned = new Set(); R.g.add(cars);
  const me = { x: o.x, z: o.z, y, angle, name: 'Parking', small: true, parking: true, group: R.g, enter: P.enter, face: 0, spots: [], groundAt: () => y + .01, dispose: () => { empty(); R.dispose(); } };
  const empty = () => { cars.clear(); for (const m of owned) { m.map?.dispose(); m.dispose?.(); } owned.clear(); };
  me.fill = () => {
    empty(); const K = G.kept; me.spots = [[0, P.back + 1, 1.2, 'Take the lift', 'lift']]; me.cars = [];
    for (let i = 0; i < P.bays; i++) {
      const q = bay(i), r = K[i], tag = plate(String(i + 1), .5, .34, '#f4f2ec', '#2f5550'); tag.position.set(q.s * (P.half - .03), 1.75, q.z); tag.rotation.y = q.yaw; cars.add(tag); owned.add(tag.material);
      if (r) { const C = VEHICLE_CLASSES[r.cls], m = carMesh('#' + r.colour.toString(16).padStart(6, '0'), C.model); m.scale.set(...C.scale); m.position.set(q.x, .8 * C.scale[1] + .06, q.z); m.rotation.y = q.yaw; m.userData.paint?.color?.setHex(r.colour); m.traverse(n => { if (!n.isMesh) return; const lit = l => { const c = l.clone(); if (c.emissive && c.color && !(c.emissiveIntensity > 1)) { c.emissive.copy(c.color).multiplyScalar(.16); c.emissiveIntensity = 1; } owned.add(c); return c; }; n.material = Array.isArray(n.material) ? n.material.map(lit) : lit(n.material); }); cars.add(m); me.cars.push([q.x, q.z, 2.15, 1.05]); me.spots.push([q.s * (6.3 - STAND), q.z, 1.7, 'Drive the ' + C.name + (r.hp < 100 ? ' · needs work' : ''), 'park:' + i]); }
    }
    const i = K.length; if (i < P.bays && !G.lent) { const q = bay(i); me.spots.push([q.s * (6.3 - STAND), q.z, 1.7, 'Park the ' + w.car.cls.name + ' here', 'park:in']); }
  };
  me.resolve = (X, Z) => { let [u, v] = toHome(me, X, Z); [u, v] = clear(u, v, [...SOLID, ...me.cars], .28); u = Math.max(-P.half + .3, Math.min(P.half - .3, u)); v = Math.max(P.back + .35, Math.min(P.front - .35, v)); const p = toWorld(me, u, v); return { ...p, moved: Math.hypot(p.x - X, p.z - Z) > 1e-4 }; };
  me.use = id => {
    const v = id.slice(5); if (v === 'in') { const c = w.car; if (Math.hypot(c.x - L.x, c.z - L.z) > 160) return w.say('Your car is not outside. Bring it to the front door first', 3200); const t = G.store(); w.life.save(); w.a.fx?.play?.('heavy', .5); me.fill(); return w.say(t, 3600); }
    const had = w.car.cls.name, lent = G.lent, near = Math.hypot(w.car.x - L.x, w.car.z - L.z) < 160; if (!near && !lent) return w.say('Leave the ' + had + ' at the front door first, it takes this bay', 3400); if (!G.kept[+v]) return; const said = G.take(+v); homes.drive(said);
  };
  homes.cut({ x: o.x, z: o.z }, angle, [0, 0, P.half + .3, P.front + .3], y - .2, y + P.high + .2); R.g.position.set(o.x - w.origin.x, y, o.z - w.origin.z); R.g.rotation.y = angle; me.fill(); return me;
}
