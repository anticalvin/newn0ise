// Weapon animation tables: ONE choreography per reload family, sampled by progress 0..1, read by the first-person viewmodel (weapons.js) and the third-person pose (weaponpose.js).
// Pure data and maths (no three, no DOM) so it runs headless and is easy to test. Heavy and readable rather than fast: each beat has a pose you can see and a sound you can hear.
//   mag      (rifle, SMG, repeater): cant the gun, hit the release, magazine drops, hand to the pouch, fresh magazine up into the well, slap, rack the bolt, settle.
//   pistol   same beats, shorter reach, slide locks back and is released.
//   pump     (shotgun): roll the gun over, load shell after shell through the bottom port, pump a round into the chamber.
//   revolver swing the cylinder out, eject, load rounds, snap it shut.
// A sample is { tilt, pitch, lift, anchor: [from, to, k] (where the support hand is), mag: {y, show, carry}, rack, cyl, shell, events: [] } with events crossed since `prev`.
import { SHELLS } from './arsenal.js';
export { SHELLS };
export const windowOf = style => style === 'revolver' ? { from: 0.36, to: 0.76 } : SHELLS;
const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, seg = (t, a, b) => sm((t - a) / (b - a));

// the support hand's path: [time, anchor] keys, blended with a smooth step between neighbours
const PATH = {
  mag: [[0, 'fore'], [0.1, 'mag'], [0.22, 'mag'], [0.36, 'pouch'], [0.46, 'pouch'], [0.58, 'mag'], [0.66, 'mag'], [0.76, 'slide'], [0.9, 'slide'], [0.97, 'fore'], [1, 'fore']],
  pistol: [[0, 'fore'], [0.1, 'mag'], [0.24, 'mag'], [0.38, 'pouch'], [0.48, 'pouch'], [0.6, 'mag'], [0.68, 'mag'], [0.76, 'slide'], [0.9, 'slide'], [0.97, 'fore'], [1, 'fore']],
  revolver: [[0, 'fore'], [0.1, 'cyl'], [0.3, 'cyl'], [0.4, 'pouch'], [0.46, 'pouch'], [0.52, 'cyl'], [0.76, 'cyl'], [0.84, 'cyl'], [0.94, 'fore'], [1, 'fore']],
  pump: [[0, 'fore'], [0.08, 'port'], [0.12, 'pouch'], [0.78, 'pouch'], [0.84, 'fore'], [1, 'fore']],   // the shell loop below overrides the hand between pouch and port
  melee: [[0, 'fore'], [1, 'fore']],
};
export const EVENTS = {
  mag: [[0.12, 'magout'], [0.4, 'grab'], [0.62, 'magin'], [0.68, 'slap'], [0.84, 'rack']],
  pistol: [[0.12, 'magout'], [0.42, 'grab'], [0.64, 'magin'], [0.7, 'slap'], [0.82, 'rack']],
  revolver: [[0.18, 'cylopen'], [0.3, 'eject'], [0.76, 'cylclose']],
  pump: [[0.9, 'pump']],   // shell sounds come from the loop (see shellEvents)
  melee: [],
};
export const DRAW_TIME = 0.42, HOLSTER_TIME = 0.26;

// how many insert beats a per-shell reload shows (the actual count is the number of shells that fit)
export function shellBeats(style, need) { return style === 'revolver' ? Math.max(1, Math.min(need, 6)) : Math.max(1, need); }

export function sample(style, rt, opt = {}) {
  rt = Math.min(1, Math.max(0, rt)); const prev = opt.prev == null ? rt : opt.prev, st = PATH[style] ? style : 'mag';
  const out = { tilt: 0, pitch: 0, lift: 0, anchor: ['fore', 'fore', 0], mag: { y: 0, show: true, carry: 0 }, rack: 0, cyl: 0, shell: 0, shells: 0, events: [] };
  // ---- the pose of the gun ----
  const pose = (inA, inB, outA, outB, tilt, pitch, lift) => { const k = seg(rt, inA, inB) * (1 - seg(rt, outA, outB)); out.tilt = tilt * k; out.pitch = pitch * k; out.lift = lift * k; };
  if (st === 'mag') pose(0, 0.12, 0.88, 1, 0.55, 0.16, 0.035);
  else if (st === 'pistol') pose(0, 0.1, 0.88, 1, 0.45, 0.2, 0.05);
  else if (st === 'pump') pose(0, 0.12, 0.8, 0.9, 0.85, 0.32, 0.05);
  else if (st === 'revolver') pose(0, 0.12, 0.88, 1, 0.7, 0.3, 0.04);
  // ---- the support hand ----
  const P = PATH[st]; let i = 0; while (i < P.length - 2 && rt > P[i + 1][0]) i++;
  out.anchor = [P[i][1], P[i + 1][1], seg(rt, P[i][0], P[i + 1][0])];
  // ---- magazine ----
  if (st === 'mag' || st === 'pistol') {
    const drop = seg(rt, 0.14, 0.3), carry = seg(rt, 0.4, 0.46) * (1 - seg(rt, 0.46, 0.6)), up = seg(rt, 0.5, 0.62);
    out.mag.show = !(rt > 0.3 && rt < 0.4);
    if (rt < 0.4) out.mag.y = -0.42 * drop * drop; else out.mag.y = 0;
    out.mag.carry = rt >= 0.4 && rt < 0.62 ? 1 - up : 0;   // 1: the magazine is in the support hand (positioned by the viewmodel), 0: seated
    if (rt >= 0.4 && rt < 0.62) out.mag.show = true;
    void carry;
    // the bolt or slide: racks back and forward, or on a pistol stays locked open until the hand releases it
    const r = seg(rt, 0.78, 0.84) * (1 - seg(rt, 0.84, 0.9)); out.rack = r;
  } else if (st === 'pump') {
    const w = windowOf('pump'), T = (rt - w.from) / (w.to - w.from), n = opt.need || 4;
    if (T > 0 && T < 1) { const f = T * n, k = f - Math.floor(f); out.shell = Math.floor(f); out.anchor = ['pouch', 'port', seg(k, 0.35, 0.8)]; }
    out.shells = rt >= w.to ? n : rt <= w.from ? 0 : Math.floor((rt - w.from) / (w.to - w.from) * n + 1e-6);
    const pk = seg(rt, 0.86, 0.92) * (1 - seg(rt, 0.92, 0.98)); out.rack = pk;   // the pump slides back, then forward
  } else if (st === 'revolver') {
    out.cyl = seg(rt, 0.14, 0.24) * (1 - seg(rt, 0.7, 0.78));
    const w = windowOf('revolver'), T = (rt - w.from) / (w.to - w.from), n = opt.need || 6; if (T > 0 && T < 1) { const f = T * n, k = f - Math.floor(f); out.shell = Math.floor(f); out.anchor = ['pouch', 'cyl', seg(k, 0.3, 0.7)]; }
    out.shells = rt >= w.to ? n : rt <= w.from ? 0 : Math.floor((rt - w.from) / (w.to - w.from) * n + 1e-6);
  }
  // ---- events crossed this step (forward only) ----
  if (rt > prev) {
    for (const [t, name] of EVENTS[st] || []) if (prev < t && rt >= t) out.events.push(name);
    if (st === 'pump' || st === 'revolver') { const W = windowOf(st), n = opt.need || (st === 'pump' ? 4 : 6), b = x => x <= W.from ? 0 : x >= W.to ? n : Math.floor((x - W.from) / (W.to - W.from) * n + 1e-6); for (let k = b(prev) + 1; k <= b(rt); k++) out.events.push('shell'); }
  }
  return out;
}

// draw: 0 = holstered (down and rolled away) .. 1 = up. holster is the same curve run backwards.
export function drawPose(u) { const k = 1 - sm(u); return { y: -0.26 * k, z: 0.06 * k, pitch: -0.7 * k, yaw: 0.35 * k, roll: -0.25 * k }; }

// recoil: a damped spring pair (back along the barrel, pitch up) with the weapon's own weight. step(state, dt) advances it; kick(state, k) adds an impulse.
export function recoilState() { return { z: 0, vz: 0, p: 0, vp: 0, r: 0, vr: 0 }; }
export function recoilKick(s, k, heavy = 1) { s.vz += 0.55 * k * heavy; s.vp += 2.2 * k * heavy; s.vr += (k * 0.5) * 0.6; }
export function recoilStep(s, dt) {
  dt = Math.min(dt, 0.05); const sub = Math.max(1, Math.ceil(dt / 0.008)), h = dt / sub;
  for (let i = 0; i < sub; i++) { s.vz += (-s.z * 380 - s.vz * 26) * h; s.z += s.vz * h; s.vp += (-s.p * 210 - s.vp * 19) * h; s.p += s.vp * h; s.vr += (-s.r * 160 - s.vr * 17) * h; s.r += s.vr * h; }
  return s;
}
