// Small things people do on foot: stop for a friend coming the other way, take a call, into a shop and out again, a look in the window, onto a minibus taxi that stopped for them, a jog before work, a quick step in the rain.
// Pure enough for node to test: it only moves the plain record of a person in the simulation. The body (rig.js) follows the record.
import { conversation } from './conversation-label.js';
export const WALK = 1.35;
/* does this person run for exercise at this hour? One in fifteen, early or late in the day */
export const jogs = (hue, hour) => (hue * 977) % 1 < .066 && (hour >= 5.2 && hour < 9 || hour >= 16.8 && hour < 19.6);
/* the nearest door worth going to from here: near, and not straight behind a wall of traffic (the same side of the street, so within a few metres) */
export function doorFor(doors, x, z, most = 9) { let b = null, bd = most; for (const d of doors || []) { const q = Math.hypot(d.x - x, d.z - z); if (q < bd && q > 1.2) { bd = q; b = d; } } return b; }
/* start one: kind 'shop' (go in, stay, come out), 'window' (stop and look) or 'ride' (get on and leave) */
export function set(a, kind, x, z, T, stay, yaw = null) { const X = a.x - (a.ox || 0), Z = a.z - (a.oz || 0); a.trip = { kind, x: X, z: Z, hx: X, hz: Z, tx: x, tz: z, yaw: a.yaw, look: yaw, go: 1, stay, t0: T }; a.pace = 1; }
const free = (a, T) => !(a.still || a.trip || a.buddy || a.leg || a.rig?.foe || a.dead || a.panic > T || a.down > T || a.stopT > T || a.gawk > T || a.busyTill > T);
/* two people who know each other: they walk up to one another, talk for as long, and each goes on the way they were going */
export function meet(a, b, T, stay) {
  const talk = conversation(a, b, T), dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, mx = a.x + dx / 2, mz = a.z + dz / 2, way = Math.atan2(dx, dz), end = T + d / 2 / WALK + stay;
  set(a, 'talk', mx - ux * .48, mz - uz * .48, T, stay, way); set(b, 'talk', mx + ux * .48, mz + uz * .48, T, stay, way + Math.PI); for (const [p, q] of [[a, b], [b, a]]) { p.trip.end = end; p.trip.pose = 'talk'; p.trip.with = q; p.trip.conversation = talk; p.busyTill = end + 80; }
}
/* how somebody holds themselves while they stand somewhere on purpose */
export const poseOf = a => a.still?.pose ?? (a.trip?.go === 0 ? a.trip.pose : undefined);
/* one step. True while they are busy with it. A fright ends it and they go back to the pavement at a run. */
export function step(a, dt, T, open = null) {
  const q = a.trip; if (!q) return false; const scared = a.panic > T || a.down > T; if (scared && q.go === 1) { q.go = -1; } if (a.down > T || a.stopT > T || a.gawk > T) return true;
  if (q.with && q.go >= 0 && q.with.trip?.with !== a) q.go = -1;   // the other one had to go
  if (q.go === 0) { if (T < q.until && !scared) return true; q.go = -1; if (q.kind === 'ride') { a.trip = null; return false; } }
  const V = (q.go > 0 || !scared) && (q.go > 0 ? q.via : q.back)?.[0], X = V ? V[0] : q.go > 0 ? q.tx : q.hx, Z = V ? V[1] : q.go > 0 ? q.tz : q.hz, dx = X - q.x, dz = Z - q.z, d = Math.hypot(dx, dz), v = (a.speed || WALK) * (scared ? 2.7 : 1) * dt;
  if (V && d <= v + .25) { (q.go > 0 ? q.via : q.back).shift(); if (q.go > 0) (q.was ||= []).unshift(V); return true; }   /* round a corner on the way: a gate, the back of a car */
  if (d <= v + .05) { q.x = X; q.z = Z; if (q.go < 0 || q.kind === 'step') { a.trip = null; return false; } q.go = 0; q.back = q.was; q.until = q.end ?? T + q.stay; if (q.kind === 'shop' || q.kind === 'ride' || q.kind === 'home') a.inside = q.until; if (q.look !== null) q.yaw = q.look; return true; }
  if (open && open(q.x, q.z) && !open(q.x + dx / d * Math.min(d, .45), q.z + dz / d * Math.min(d, .45))) { q.held = (q.held || 0) + dt; if (q.go > 0 && q.held > 5) { q.go = -1; q.held = 0; q.back = q.was; } if (q.go > 0 || q.held < 25) return true; }   /* something was parked in the way: they wait for it, then think again. Nobody walks through a car */
  q.x += dx / d * v; q.z += dz / d * v; let turn = Math.atan2(dx, dz) - q.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); q.yaw += turn * Math.min(1, dt * 7); return true;
}
/* a straight walk that stays off the road and out of parked cars. dry(x, z): may somebody stand here? */
export const way = (dry, ax, az, bx, bz) => { const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / .5)); for (let i = 1; i <= n; i++) if (!dry(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false; return true; };
/* what somebody on the pavement decides to do now, if anything. doors: near ones; taxis: standing at the kerb with room; dry: see way() */
export function decide(a, r, doors, taxis, T, hour, folk, dry = () => true, gap = null) {
  if (a.still || a.trip || a.buddy || a.leg || a.panic > T || a.shift === 'transit' && r > .5 || a.busyTill > T) return false;
  for (const c of taxis || []) { const side = Math.cos(c.yaw), px = c.x + side * 1.5, pz = c.z - Math.sin(c.yaw) * 1.5; if (Math.hypot(px - a.x, pz - a.z) < 8.5 && c.hail - T > 3 && (!gap || way(gap, a.x, a.z, px, pz))) { set(a, 'ride', px, pz, T, 90 + r * 60); a.busyTill = T + 260; return true; } }
  if (r > .4 && r < .66 && folk) { let b = null, bd = 8; for (const o of folk) { if (o === a || o.kind !== 'ped' || !free(o, T) || Math.cos(o.yaw - a.yaw) > .2) continue; const d = Math.hypot(o.x - a.x, o.z - a.z); if (d > 1.6 && d < bd) { bd = d; b = o; } } if (!b || !way(dry, a.x, a.z, b.x, b.z)) return false; /* nobody stops for a chat in the road */ meet(a, b, T, 9 + (r - .4) * 110); return true; }
  if (r > .9) { if (!dry(a.x, a.z)) return false; set(a, 'call', a.x, a.z, T, 6 + (r - .9) * 160, a.yaw + (r > .95 ? .5 : -.5)); a.trip.pose = 'phone'; a.busyTill = T + 140; return true; }
  if (r > .4) return false; const d = doorFor(doors, a.x, a.z); if (!d || !way(dry, a.x, a.z, a.x + (d.x - a.x) * .8, a.z + (d.z - a.z) * .8)) return false; const open = hour >= 7 && hour < 21; if (!open) return false;
  if (r < .26) set(a, 'shop', d.x, d.z, T, 12 + r * 160); else set(a, 'window', a.x + (d.x - a.x) * .55, a.z + (d.z - a.z) * .55, T, 4 + r * 14, d.yaw + Math.PI); a.busyTill = T + 90 + r * 200; return true;
}
