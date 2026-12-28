// Sitting down, anywhere there is a seat: the chairs, benches, crates and low walls of a street scene, and the sofas, chairs and beds of a room. You sit facing the way the seat faces, get your breath back,
// and any movement stands you up where you came from. facing() and SEAT are pure (tools/sitting-test.mjs).
import { ROOF,toWorld } from './homeplan.js';

/* furniture in a room you can sit on: [how high, how far forward of its middle] */
export const SEAT = { sofa: [.45, .08], chair: [.45, .05], bench: [.47, 0], bed: [.52, .75], single: [.5, .72], cot: [.44, 0], loo: [.43, .06] };
const POSE = .45;   /* the height the sitting pose was made for */
/* which way a seat faces: away from whatever rises behind it. verts: [x, y, z] triples round the seat in the seat's own metres; y the seat top. null: it has no back */
export function facing(verts, y) { let x = 0, z = 0, n = 0; for (let i = 0; i < verts.length; i += 3) { const h = verts[i + 1] - y, r = Math.hypot(verts[i], verts[i + 2]); if (h < .18 || h > .75 || r < .1 || r > .62) continue; x += verts[i] / r; z += verts[i + 2] / r; n++; } const L = Math.hypot(x, z); return n < 3 || L / n < .35 ? null : Math.atan2(-x / L, -z / L); }

export class Sitting {
  constructor(world) { this.w = world; this.on = null; this.t = 0; }
  /* the seat in front of you out in the street, looked for a few times a second */
  street() {
    const w = this.w, me = w.walker, now = performance.now(); if (now - (this.at || 0) < 220) return this.seen; this.at = now; this.seen = null; const t = w.tileAt(me.x, me.z), S = t && w.stage?.sets.get(t.key); if (!S || !w.stage.kit.ok) return null;
    const x = me.x + Math.sin(me.yaw) * .55 - t.ox, z = me.z + Math.cos(me.yaw) * .55 - t.oz, q = w.stage.seat(S, x, z, this.busy(t)); if (!q || Math.hypot(q.x + t.ox - me.x, q.z + t.oz - me.z) > 1.35) return null; const h = q.y - w.groundAt(q.x + t.ox, q.z + t.oz); if (h < .3 || h > .64) return null;
    return this.seen = { x: q.x + t.ox, z: q.z + t.oz, y: q.y, h, yaw: this.look(S, q) ?? Math.atan2(me.x - q.x - t.ox, me.z - q.z - t.oz) };
  }
  /* seats somebody is on already, tile metres */
  busy(t) { const out = [], w = this.w; for (const a of w.sim?.actors.values() || []) if (a.still && /sit|bench/.test(a.still.pose || '') && Math.abs(a.x - w.walker.x) < 4 && Math.abs(a.z - w.walker.z) < 4) out.push({ x: a.x - t.ox, z: a.z - t.oz }); return out; }
  look(S, q) {
    const v = []; for (const C of S.cells.values()) for (const T of C.things) { const dx = q.x - T[1], dz = q.z - T[3]; if (Math.abs(dx) > 1.6 || Math.abs(dz) > 1.6) continue; const m = this.w.stage.kit.get(T[0]); if (!m) continue; const s = Math.sin(T[4] || 0), c = Math.cos(T[4] || 0), p = m.full.p, k = T[8] || 1; if (p.length > 9e4) continue; for (let i = 0; i < p.length; i += 3) { const X = p[i] * k, Z = p[i + 2]; v.push(X * c + Z * s - dx, p[i + 1] + T[2], -X * s + Z * c - dz); } } return facing(v, q.y);
  }
  aim() { if (this.w.threat?.hot) return null; const s = this.street(); return s && { kind: 'seat', s, text: 'Sit down' }; }
  /* seats of the room you are in, as spots for indoors.js: [u, v, how close, text, id] */
  spots(P, own = false) { return P.things.flatMap((T, i) => { const q = SEAT[T.k]; if (!q || own && /bed|single/.test(T.k)) return []; const d = (T.d || .6) / 2 + .3; return [[T.x + Math.sin(T.yaw) * d, T.z + Math.cos(T.yaw) * d, T.k === 'sofa' || T.k === 'bed' ? 1 : .8, T.k === 'loo' ? 'Take a seat' : 'Sit down', 'sit:' + i]]; }); }
  room(T, H, y) { const q = SEAT[T.k]; if (!q) return false; const p = toWorld(H, T.x + Math.sin(T.yaw) * q[1], T.z + Math.cos(T.yaw) * q[1]); return this.sit({ ...p, y: y + q[0], h: q[0], yaw: H.angle + T.yaw, home: H }); }
  sit(s) {
    const w = this.w, me = w.walker; if (!s || w.driving || w.swimming || me.swimming || w.tour.mode) return false; this.on = { ...s, back: { x: me.x, z: me.z, y: me.y }, home: s.home || null }; this.t = 0; w.brawl.holster?.(); w.a.input.keys.clear(); this.go = false; w.a.cam.yaw = s.yaw + Math.PI + .5; w.a.hap?.(); this.hold(0); return true;
  }
  /* a lounger on the roof, looking out over the pool */
  lounger(H,u) { const spot=(ROOF.loungers||[]).find(q=>q[0]===u);if(!spot)return false;return this.sit({...toWorld(H,spot[0],spot[1]-.1),y:H.y+ROOF.deck+.41,h:.41,yaw:H.angle+Math.PI+(spot[2]||0),home:H}); }
  /* every frame you are down */
  hold(dt, mx = 0, mz = 0) {
    const w = this.w, s = this.on, P = w.a.player; if (!s) return; this.t += dt; if (this.t > .35 && Math.hypot(mx, mz) > .3 || s.home !== (w.home || null) || w.knocked) return this.stand();
    Object.assign(w.walker, { x: s.x, z: s.z, y: s.y - POSE, yaw: s.yaw, vx: 0, vy: 0, vz: 0, speed: 0, onGround: true, jumping: false }); if (P.hp != null) P.hp = Math.min(P.maxHp || 120, P.hp + dt * 2.5);
  }
  stand() { const s = this.on, w = this.w; if (!s) return; this.on = null; this.at = 0; if (s.home === (w.home || null) && !w.driving) Object.assign(w.walker, { ...s.back, vx: 0, vy: 0, vz: 0, speed: 0, onGround: true }); }
  /* half an hour on a chair, if you ask for it */
  wait() { const w = this.w, e = w.a.env; w.shell.fade(() => { e.set({ time: (e.p.time + .5) % 24 }); w.life.gyms.rested(.5); const P = w.a.player; P.hp = Math.min(P.maxHp || 120, P.hp + 25); w.say('Half an hour, well spent', 2600); }); }
}
