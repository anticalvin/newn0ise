// Small errands people run on foot: into a shop and out again, a look in the window, onto a minibus taxi that stopped for them, a jog before work, a quick step in the rain.
// Pure enough for node to test: it only moves the plain record of a person in the simulation. The body (rig.js) follows the record.
export const WALK = 1.35;
/* does this person run for exercise at this hour? One in fifteen, early or late in the day */
export const jogs = (hue, hour) => (hue * 977) % 1 < .066 && (hour >= 5.2 && hour < 9 || hour >= 16.8 && hour < 19.6);
/* the nearest door worth going to from here: near, and not straight behind a wall of traffic (the same side of the street, so within a few metres) */
export function doorFor(doors, x, z, most = 9) { let b = null, bd = most; for (const d of doors || []) { const q = Math.hypot(d.x - x, d.z - z); if (q < bd && q > 1.2) { bd = q; b = d; } } return b; }
/* start one: kind 'shop' (go in, stay, come out), 'window' (stop and look) or 'ride' (get on and leave) */
export function set(a, kind, x, z, T, stay, yaw = null) { a.trip = { kind, x: a.x, z: a.z, hx: a.x, hz: a.z, tx: x, tz: z, yaw: a.yaw, look: yaw, go: 1, stay, t0: T }; a.pace = 1; }
/* one step. True while they are busy with it. A fright ends it and they go back to the pavement at a run. */
export function step(a, dt, T) {
  const q = a.trip; if (!q) return false; const scared = a.panic > T || a.down > T; if (scared && q.go === 1) { q.go = -1; } if (a.down > T || a.stopT > T || a.gawk > T) return true;
  if (q.go === 0) { if (T < q.until && !scared) return true; q.go = -1; if (q.kind === 'ride') { a.trip = null; return false; } }
  const X = q.go > 0 ? q.tx : q.hx, Z = q.go > 0 ? q.tz : q.hz, dx = X - q.x, dz = Z - q.z, d = Math.hypot(dx, dz), v = (a.speed || WALK) * (scared ? 2.7 : 1) * dt;
  if (d <= v + .05) { q.x = X; q.z = Z; if (q.go < 0) { a.trip = null; return false; } q.go = 0; q.until = T + q.stay; if (q.kind !== 'window') a.inside = q.until; if (q.look !== null) q.yaw = q.look; return true; }
  q.x += dx / d * v; q.z += dz / d * v; let turn = Math.atan2(dx, dz) - q.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); q.yaw += turn * Math.min(1, dt * 7); return true;
}
/* what somebody on the pavement decides to do now, if anything. doors: near ones; taxis: standing at the kerb with room */
export function decide(a, r, doors, taxis, T, hour) {
  if (a.still || a.trip || a.buddy || a.leg || a.panic > T || a.shift === 'transit' && r > .5 || a.busyTill > T) return false;
  for (const c of taxis || []) { const side = Math.cos(c.yaw), px = c.x + side * 1.5, pz = c.z - Math.sin(c.yaw) * 1.5; if (Math.hypot(px - a.x, pz - a.z) < 8.5 && c.hail - T > 3) { set(a, 'ride', px, pz, T, 90 + r * 60); a.busyTill = T + 260; return true; } }
  if (r > .4) return false; const d = doorFor(doors, a.x, a.z); if (!d) return false; const open = hour >= 7 && hour < 21; if (!open) return false;
  if (r < .26) set(a, 'shop', d.x, d.z, T, 12 + r * 160); else set(a, 'window', a.x + (d.x - a.x) * .55, a.z + (d.z - a.z) * .55, T, 4 + r * 14, d.yaw + Math.PI); a.busyTill = T + 90 + r * 200; return true;
}
