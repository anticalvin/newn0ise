// Nobody piles up on you. Everybody who is after you has a place of their own round you, and keeps a pace from whoever is beside them on the way there.
// Two at most come in with their fists, the others wait their turn in a ring. One rule for crews, guards and police, whatever their own head (armed.js, combat.js) wants to do.
// apart(), round() and ranks() are pure (tools/crowd-test.mjs); crowd() is the thin layer over the street, run after every decision (rig.js).
const TAU = Math.PI * 2, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const GAP = .62, RING = 3.5, PRESS = 2;   // how far round you (radians) two of them stay apart, where the ones who wait stand, how many come close
/* bend the way somebody wants to go (mx, mz) away from whoever is within r metres. side (-1 or 1) settles it when one is straight in front. Standing people only step aside when it is really tight */
export function apart(x, z, mx, mz, others, r = 2, side = 1) {
  let px = 0, pz = 0; const m = Math.hypot(mx, mz); for (const o of others) {
    let dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz); if (d >= r) continue; if (d < .02) { dx = side; dz = .3; d = 1; } const k = 1 - Math.min(1, d / r); dx /= d; dz /= d; px += dx * k; pz += dz * k;
    if (m > .15 && -(dx * mx + dz * mz) / m > .7) { px += mz / m * side * k * .8; pz -= mx / m * side * k * .8; }   // right behind somebody: past them, not into their back
  }
  const p = Math.hypot(px, pz); if (p < (m > .15 ? .04 : .3)) return [mx, mz]; const X = mx + px * 1.5, Z = mz + pz * 1.5, l = Math.hypot(X, Z), top = Math.max(m, Math.min(.8, p * 1.5)); return l > top ? [X / l * top, Z / l * top] : [X, Z];
}
/* the bearings they come from, moved apart until there is room between all of them; each keeps its place in the order, so nobody crosses anybody */
export function round(list, gap = GAP) {
  const n = list.length; if (n < 2) return list.slice(); gap = Math.min(gap, TAU / n * .98); const order = list.map((a, i) => [wrap(a), i]).sort((p, q) => p[0] - q[0] || p[1] - q[1]), a = order.map(q => q[0]);
  for (let pass = 0; pass < 300; pass++) { let moved = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, d = a[j] + (j ? 0 : TAU) - a[i]; if (d >= gap - 1e-4) continue; const k = (gap - d) / 2; a[i] -= k; a[j] += k; moved += k; } if (moved < .002) break; }
  const out = []; order.forEach(([, i], k) => { out[i] = wrap(a[k]); }); return out;
}
/* who may come close: the nearest, and whoever was close already keeps the place until somebody is a good deal nearer */
export const ranks = (men, press = PRESS) => { const l = men.map((q, i) => [q.d - (q.in ? 1.2 : 0), i]).sort((p, q) => p[0] - q[0]), out = []; l.forEach(([, i], k) => { out[i] = k < press; }); return out; };

/* everybody on their feet who is after you now, looked at five times a second */
function plan(w, S, P) {
  const C = w.a.combat, men = C.actors.filter(a => !a.isPlayer && a.brain?.aggro && a.hp > 0 && !a.fall && a.state !== 'dead' && !a.housed && !a.civilian && a.team !== P.team && Math.hypot(a.pos.x - P.pos.x, a.pos.z - P.pos.z) < 90), near = men.filter(a => !a.character?.gun); S.men = men;
  const spots = round(men.map(a => Math.atan2(a.pos.x - P.pos.x, a.pos.z - P.pos.z))); men.forEach((a, i) => { a.place = spots[i]; a.placeT = w.sim.time; });
  const close = ranks(near.map(a => ({ d: Math.hypot(a.pos.x - P.pos.x, a.pos.z - P.pos.z), in: a.close }))); near.forEach((a, i) => { a.close = close[i]; }); C.turns = near.length > 3 ? 2 : 1;
}
/* where this one goes instead of straight at you: their own place, r metres from you, or closer in when a wall stands there (region metres) */
export function placeOf(w, ac, P, r) { const X = P.pos.x + w.origin.x, Z = P.pos.z + w.origin.z; if (ac.place === undefined || w.sim.time - (ac.placeT || -9) > 1) return { x: X, z: Z }; for (const k of [1, .6, .3]) { const x = X + Math.sin(ac.place) * r * k, z = Z + Math.cos(ac.place) * r * k; if (!w.bi.inside(x, z)) return { x, z }; } return { x: X, z: Z }; }
export function crowd(w, ac) {
  const P = w.a.player; if (!P || ac.isPlayer || ac.housed || ac.civilian || ac.guided || ac.fall || ac.state !== 'free') return; const S = w.crowd ||= { t: -9, men: [] }, T = w.sim.time; if (T - S.t > .2 || T < S.t) { S.t = T; plan(w, S, P); }
  const I = ac.intent, B = ac.brain, gun = ac.character?.gun, x = ac.pos.x, z = ac.pos.z;
  if (B?.aggro && !ac.sentry && !gun && ac.close === false && ac.placeT !== undefined && T - ac.placeT < 1 && B.mode !== 'attack') {   /* not your turn: a place in the ring, hands up, facing you */
    const q = placeOf(w, ac, P, RING), dx = q.x - w.origin.x - x, dz = q.z - w.origin.z - z, d = Math.hypot(dx, dz) || 1, far = Math.hypot(P.pos.x - x, P.pos.z - z); if (far < 9) { const k = Math.min(1, d * .9); I.mx = d > .35 ? dx / d * k : 0; I.mz = d > .35 ? dz / d * k : 0; I.run = d > 4; if (B.mode === 'circle') B.cd = Math.max(B.cd, .3); }
  }
  const others = []; for (const o of w.a.combat.actors) if (o !== ac && !o.isPlayer && o.hp > 0 && !o.fall && Math.abs(o.pos.x - x) < 3.4 && Math.abs(o.pos.z - z) < 3.4 && Math.abs(o.pos.y - ac.pos.y) < 1.6) others.push(o.pos); if (!others.length) return;
  const held = ac.shooter?.dug === 2, r = held ? 1.15 : gun ? 3 : 1.9, [mx, mz] = apart(x, z, I.mx, I.mz, others, r, ac.side ||= Math.random() < .5 ? -1 : 1); if ((mx !== I.mx || mz !== I.mz) && Math.hypot(I.mx, I.mz) < .15) { I.analog = true; I.walk = true; I.run = false; } I.mx = mx; I.mz = mz;
}
