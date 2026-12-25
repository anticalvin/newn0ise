// What a falling body does with itself. Nothing here is an animation: every joint has the reach of a real one, and every muscle lets go in its own time, so the same shot never ends the same way twice.
// The limits themselves (REACH) are set on the joints in rig.js. Before, the hips, back, neck and shoulders had none and all strength went after a sixth of a second: people folded up into a ball of arms and legs.
// Joint angles are rotation vectors of the child in its parent's frame, radians. The body faces +z, +x is its left: a hip or a shoulder swung forward is negative x, a knee bent is positive x.
import * as THREE from 'three';

const flip = b => [[b[0][0], b[0][1]], [-b[1][1], -b[1][0]], [-b[2][1], -b[2][0]]];
const HIP = [[-1.45, .3], [-.5, .5], [-.12, .7]], ARM = [[-2.5, .7], [-.9, .9], [-.1, 1.9]];
/** the joints with a hard stop (set in rig.js). A shoulder with one flings the arm about, so it gets a soft stop below; arms are light enough for that. */
export const STOPS = {};
/** how far each joint goes: [x, y, z] as [low, high] */
export const REACH = {
  torso: [[-.35, .7], [-.55, .55], [-.4, .4]], head: [[-.55, .65], [-.9, .9], [-.45, .45]],
  thighL: HIP, thighR: flip(HIP), upperArmL: ARM, upperArmR: flip(ARM), footL: [[-.4, .75], [-.25, .25], [-.25, .25]], footR: [[-.4, .75], [-.25, .25], [-.25, .25]],
  shinL: [[0, 2.2], [-.1, .1], [-.1, .1]], shinR: [[0, 2.2], [-.1, .1], [-.1, .1]], forearmL: [[-2.3, .05], [-.1, .1], [-.1, .1]], forearmR: [[-2.3, .05], [-.1, .1], [-.1, .1]],
};
for (const k of Object.keys(REACH)) if (!k.startsWith('upperArm')) STOPS[k] = REACH[k];
const PULL = { hip: 60, knee: 34, ankle: 3, spine: 40, neck: 4, shoulder: 6, elbow: 3 };   // what a slack body still does towards lying loose, N·m: enough to unfold it, never enough to lift it
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), rel = new THREE.Quaternion(), ax = new THREE.Vector3(), ay = new THREE.Vector3(), tq = new THREE.Vector3();
/* a rotation as three angles, the way Rapier measures a joint against its limits */
export function angles(q, out) { const s = q.w < 0 ? -2 : 2; return out.set(s * Math.asin(clamp(q.x, -1, 1)), s * Math.asin(clamp(q.y, -1, 1)), s * Math.asin(clamp(q.z, -1, 1))); }

/** how this one goes down, decided once when it starts: how long each part keeps its strength (s), and the loose way it will come to lie. `part` is what was hit. */
export function plan(rnd, { dead = false, part = '' } = {}) {
  const u = (a, b) => a + (b - a) * rnd(), out = dead && part === 'head', hold = {}, lie = {}, first = rnd() < .5 ? 'L' : 'R';
  const len = out ? [.02, .1] : dead ? [.06, .5] : [.12, .6];
  hold.torso = u(...len); hold.head = u(...len) * .7;
  for (const s of ['L', 'R']) {
    const o = s === 'L' ? 1 : -1, leg = u(...len) * (s === first ? .45 : 1), arm = u(...len) * 1.3;
    hold['thigh' + s] = leg; hold['shin' + s] = leg * u(.5, 1); hold['foot' + s] = leg; hold['upperArm' + s] = arm; hold['forearm' + s] = arm * u(.6, 1.3);
    const bent = rnd() < .4 ? u(.5, 1.25) : u(.03, .4); lie['thigh' + s] = [-bent * u(.5, .95), u(-.25, .35) * o, u(.06, .42) * o]; lie['shin' + s] = [bent, 0, 0]; lie['foot' + s] = [u(.2, .6), 0, 0];
    const wide = rnd() < .3 ? u(1, 1.75) : u(.18, .9); lie['upperArm' + s] = [u(-.7, .35), u(-.5, .5), wide * o]; lie['forearm' + s] = [-u(.1, 1.25), 0, 0];
  }
  lie.torso = [u(-.12, .22), u(-.35, .35), u(-.2, .2)]; lie.head = [u(-.25, .35), u(-.7, .7), u(-.3, .3)];
  /* the leg that was hit gives first; a hand goes to a wound in the body, sometimes */
  const leg = /^(thigh|shin|foot)([LR])$/.exec(part); if (leg) { for (const p of ['thigh', 'shin', 'foot']) hold[p + leg[2]] = .02; }
  if (/torso|pelvis/.test(part) && !out && rnd() < .65) { const s = rnd() < .5 ? 'L' : 'R', o = s === 'L' ? 1 : -1; lie['upperArm' + s] = [-.45, -.75 * o, .05 * o]; lie['forearm' + s] = [-1.75, 0, 0]; hold['upperArm' + s] = hold['forearm' + s] = .05; }
  return { hold, lie };
}

export class Limp {
  constructor(rig, opts = {}) { this.rig = rig; this.t = 0; this.idle = 0; this.dead = !!opts.dead; Object.assign(this, plan(opts.rnd || Math.random, opts)); }
  /* every physics step. A body that has come to rest is left alone, so it can sleep. */
  step(dt) {
    const { rig } = this; this.t += dt; let v = 0; for (const b of Object.values(rig.parts)) { const l = b.linvel(); v = Math.max(v, Math.abs(l.x) + Math.abs(l.y) + Math.abs(l.z)); }
    this.idle = v < .35 && this.t > 1 ? this.idle + dt : 0; if (this.idle > .5) return;
    for (const { a, b, key } of rig.joints) {
      const A = rig.parts[a], B = rig.parts[b], ra = A.rotation(), rb = B.rotation(), I = rig.inertia(a, b);
      qa.set(ra.x, ra.y, ra.z, ra.w); qb.set(rb.x, rb.y, rb.z, rb.w); angles(rel.copy(qa).invert().multiply(qb), ax);
      const L = this.lie[b], slack = clamp((this.t - this.hold[b]) / .25, 0, 1), kp = .05 * I / (dt * dt), wa = A.angvel(), wb = B.angvel(); let kd = (.03 + .07 * slack) * I / dt;
      tq.set(L[0] - ax.x, L[1] - ax.y, L[2] - ax.z).multiplyScalar(kp).applyQuaternion(qa); const m = tq.length(), top = PULL[key] * slack; if (m > top) tq.multiplyScalar(top / m);
      if (key === 'shoulder') { const R = REACH[b]; ay.set(clamp(ax.x, ...R[0]) - ax.x, clamp(ax.y, ...R[1]) - ax.y, clamp(ax.z, ...R[2]) - ax.z); if (ay.lengthSq() > 1e-6) { ay.multiplyScalar(.2 * I / (dt * dt)).clampLength(0, 45); tq.add(ay.applyQuaternion(qa)); kd = Math.max(kd, .35 * I / dt); } }
      tq.x -= kd * (wb.x - wa.x); tq.y -= kd * (wb.y - wa.y); tq.z -= kd * (wb.z - wa.z); tq.multiplyScalar(dt);
      B.applyTorqueImpulse(tq, true); A.applyTorqueImpulse(tq.negate(), true);
    }
  }
  /* somebody hurt but awake does not lie still: now and then a knee comes up, a hand goes to the wound, the head turns */
  stir(dt, rnd = Math.random) {
    if ((this.wait = (this.wait ?? .4) - dt) > 0) return; this.wait = .7 + rnd() * 2.4; this.idle = 0; const s = rnd() < .5 ? 'L' : 'R', o = s === 'L' ? 1 : -1, what = rnd();
    if (what < .4) { const b = .2 + rnd() * 1.1; this.lie['thigh' + s] = [-b * .8, 0, (.1 + rnd() * .25) * o]; this.lie['shin' + s] = [b, 0, 0]; } else if (what < .7) { this.lie['upperArm' + s] = [-.2 - rnd() * .6, -.6 * o * rnd(), (.05 + rnd() * .7) * o]; this.lie['forearm' + s] = [-.4 - rnd() * 1.4, 0, 0]; } else this.lie.head = [rnd() * .5 - .2, rnd() * 1.4 - .7, rnd() * .4 - .2];
  }
  /* what is left of a part's strength, 1..0: the pose it had when it was hit is held by this much */
  strength(b) { return 1 - clamp((this.t - this.hold[b] * .5) / Math.max(.02, this.hold[b]), 0, 1); }
}
