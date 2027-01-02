// Procedural humanoid with a layered animator: (1) distance-phased locomotion (feet plant, no sliding), idle breathing, lean into turns and
// acceleration, fight stance, air and landing poses; (2) action overlays (punches, kicks, hits, block, dodge roll, knockdown, get-up) authored as
// keyframes; (3) every bone is critically damped, so motion never pops. Bone convention: character faces +z, its RIGHT side is -x.
// Limb rotation.x: negative swings a hanging limb FORWARD. Right arm abducts with -z, left with +z. Torso +y twist turns toward the left.
import { STRIKES } from './moves.js';
import { isLongGrip, poseWeapon } from './weaponpose.js';
import { mannequin } from './soma/mannequin.js';
import { armsAvoidTorso, reachTo } from './soma/limbs.js';
import { blockWalkArms } from './soma/walk-arms.js';
import { Gait, gaitAt, solveBlock, setBlockPelvis, BLOCK_LEG } from './soma/gait.js';
import { Sway } from './soma/sway.js';
import * as THREE from 'three';
import { patchStandard } from './glsl.js';
import { NaturalMotion } from './motion.js';
import { stream } from './rng.js';
import { ClipLoco } from './clipanim.js';
// the shared clip library (clipanim.js), loaded once by main.js; until it arrives, or when a character turns clips off, the procedural gait below runs unchanged
// Actions that a real clip plays instead of the hand-keyed pose (clip names from the baked Quaternius library). Combat strikes stay hand-keyed: their timing is the hit window.
//   sit: the enter clip, then the seated idle loop. hitF: the chest hit reaction, stretched to the action's length.
const ACTION_CLIPS = { sit: { enter: 'Sitting_Enter', loop: 'Sitting_Idle_Loop' }, hitF: { once: 'Hit_Chest', len: 0.4 } };
function actionClip(act, t, lib, out) {
  const d = ACTION_CLIPS[act]; if (!d || !lib) return null; out.fill(0);
  if (d.loop) { const en = d.enter && lib.clips[d.enter]; if (en && t < en.dur) lib.add(d.enter, t, 1, out); else if (lib.has(d.loop)) lib.add(d.loop, t - (en ? en.dur : 0), 1, out); else return null; return out; }
  if (d.once && lib.has(d.once)) { lib.add(d.once, t * lib.clips[d.once].dur / d.len, 1, out); return out; }
  return null;
}
let CLIPS = null; export const setClipLib = l => { CLIPS = l; }; export const clipLib = () => CLIPS;
let PROC = false; export const setProceduralGait = on => { PROC = !!on; }; export const proceduralGait = () => PROC;   // A/B switch: the old procedural gait for every character
const RND = stream('core/character');
let PROC_GAIT_OFF = false; export const setPlannerGait = on => { PROC_GAIT_OFF = !on; };   // A/B switch for the foot planner (soma/gait.js)

const B = ['body', 'bpos', 'hips', 'spine', 'chest', 'head', 'uaR', 'laR', 'uaL', 'laL', 'thR', 'shR', 'ftR', 'thL', 'shL', 'ftL'];
const BI = Object.fromEntries(B.map((n, i) => [n, i]));
const HIDDEN_MAT = new THREE.MeshBasicMaterial({ visible: false });
export const CHAR_HEIGHT = 1.7, VIS = CHAR_HEIGHT / 1.951;
const TAU = Math.PI * 2, wrap = a => a - TAU * Math.round(a / TAU);
const sstep = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- keyframed actions (partial poses; unspecified bones stay on the locomotion pose) ----------
// a boxer's guard: elbows down by the ribs, the rear fist at the chin, the lead fist a hand's length further out. The twist on the upper arm brings the fists in front of the face, not the elbows out.
const GUARD = { uaR: [-0.42, 0.55, -0.1], laR: [-2.25, 0, 0], uaL: [-0.5, 0.2, 0.1], laL: [-1.95, 0, 0] };
const mk = (dur, keys, o = {}) => ({ dur, keys, fadeIn: 0.04, fadeOut: 0.12, snap: 0.045, ...o });
export const ACTIONS = {
  jab: mk(0.34, [[0, {}], [0.06, { uaL: [-0.7, 0, 0.1], laL: [-2.1, 0, 0], chest: [0, 0.15, 0], hips: [0, 0.1, 0] }],
    [0.11, { uaL: [-1.52, 0, 0.04], laL: [-0.08, 0, 0], chest: [0.05, -0.38, 0], hips: [0, -0.14, 0], spine: [0.2, 0, 0], thL: [-0.6, 0, 0.1], shL: [0.4, 0, 0], thR: [0.4, 0, -0.1], shR: [0.6, 0, 0], bpos: [0, -0.04, 0.1], head: [0.05, 0.2, 0] }],
    [0.2, { uaL: [-1.52, 0, 0.04], laL: [-0.08, 0, 0], chest: [0.05, -0.38, 0], hips: [0, -0.14, 0], bpos: [0, -0.04, 0.12] }], [0.34, {}]]),
  cross: mk(0.4, [[0, {}], [0.08, { uaR: [-0.4, 0, -0.1], laR: [-2.2, 0, 0], chest: [0, -0.5, 0], hips: [0, -0.4, 0], thL: [-0.5, 0, 0.1], thR: [0.3, 0, 0] }],
    [0.13, { uaR: [-1.55, 0, -0.05], laR: [-0.05, 0, 0], chest: [0.08, 0.62, 0], hips: [0, 0.52, 0], spine: [0.25, 0, 0], thR: [-0.2, 0, -0.1], shR: [0.7, 0, 0], thL: [-0.55, 0, 0.1], shL: [0.4, 0, 0], bpos: [0, -0.07, 0.16], head: [0.05, -0.3, 0] }],
    [0.22, { uaR: [-1.55, 0, -0.05], laR: [-0.05, 0, 0], chest: [0.08, 0.62, 0], hips: [0, 0.52, 0], bpos: [0, -0.07, 0.18] }], [0.4, {}]]),
  hook: mk(0.5, [[0, {}], [0.1, { uaL: [-0.35, 0.2, 1.1], laL: [-1.6, 0, 0], chest: [0, 0.75, 0], hips: [0, 0.5, 0], spine: [0.1, 0, 0.1], bpos: [0, -0.1, -0.05] }],
    [0.19, { uaL: [-0.5, -0.45, 1.45], laL: [-1.5, 0, 0], chest: [0.1, -1.0, 0], hips: [0, -0.6, 0], spine: [0.22, 0, -0.1], thL: [-0.6, 0, 0.1], thR: [0.45, 0, 0], shL: [0.4, 0, 0], shR: [0.65, 0, 0], bpos: [0, -0.1, 0.14], head: [0.05, 0.5, 0] }],
    [0.28, { uaL: [-0.5, -0.45, 1.45], laL: [-1.5, 0, 0], chest: [0.1, -1.0, 0], hips: [0, -0.6, 0], bpos: [0, -0.1, 0.16] }], [0.5, {}]], { snap: 0.05 }),
  front: mk(0.46, [[0, {}], [0.1, { thL: [-0.95, 0, 0], shL: [1.75, 0, 0], thR: [0.2, 0, 0], shR: [0.4, 0, 0], spine: [-0.1, 0, 0], bpos: [0, -0.05, 0], ...GUARD }],
    [0.16, { thL: [-1.55, 0, 0.03], shL: [0.05, 0, 0], ftL: [-0.5, 0, 0], thR: [0.15, 0, 0], shR: [0.35, 0, 0], spine: [-0.28, 0, 0], hips: [-0.12, 0, 0], bpos: [0, -0.04, 0.12], ...GUARD }],
    [0.25, { thL: [-1.55, 0, 0.03], shL: [0.05, 0, 0], ftL: [-0.5, 0, 0], spine: [-0.28, 0, 0], hips: [-0.12, 0, 0], thR: [0.15, 0, 0], shR: [0.35, 0, 0], bpos: [0, -0.04, 0.14], ...GUARD }], [0.46, {}]], { snap: 0.032 }),
  round: mk(0.62, [[0, {}], [0.12, { hips: [0, -0.55, 0], chest: [0, 0.35, 0], thR: [-0.35, 0, -0.1], shR: [1.9, 0, 0], thL: [0.1, 0, 0.1], shL: [0.4, 0, 0], uaL: [-0.4, 0, 0.9], uaR: [-0.5, 0, -1.1], laL: [-0.5, 0, 0], laR: [-0.5, 0, 0], bpos: [0, -0.05, 0] }],
    [0.22, { hips: [0, 1.15, 0], chest: [0, -0.2, 0], spine: [0, 0, 0.18], thR: [-1.35, 0, -1.35], shR: [0.1, 0, 0], ftR: [-0.3, 0, 0], thL: [0.2, 0, 0.1], shL: [0.35, 0, 0], uaL: [-0.4, 0, 0.9], uaR: [-0.5, 0, -1.1], laL: [-0.5, 0, 0], laR: [-0.5, 0, 0], bpos: [0, -0.04, 0.05], head: [0, -0.6, 0] }],
    [0.32, { hips: [0, 1.15, 0], chest: [0, -0.2, 0], spine: [0, 0, 0.18], thR: [-1.35, 0, -1.35], shR: [0.1, 0, 0], thL: [0.2, 0, 0.1], shL: [0.35, 0, 0], uaL: [-0.4, 0, 0.9], uaR: [-0.5, 0, -1.1] }], [0.62, {}]], { snap: 0.03 }),
  airkick: mk(0.5, [[0, {}], [0.08, { thL: [-1.25, 0, 0], shL: [0.15, 0, 0], thR: [0.35, 0, -0.1], shR: [1.5, 0, 0], spine: [0.22, 0, 0], uaL: [-0.4, 0, 0.7], uaR: [-0.4, 0, -0.7], laL: [-0.8, 0, 0], laR: [-0.8, 0, 0] }], [0.4, { thL: [-1.25, 0, 0], shL: [0.15, 0, 0], thR: [0.35, 0, -0.1], shR: [1.5, 0, 0], spine: [0.22, 0, 0] }], [0.5, {}]]),
  block: mk(0.3, [[0, {}], [0.08, { uaR: [-0.92, 0.5, -0.06], laR: [-2.12, 0, 0], uaL: [-1.0, -0.1, 0.06], laL: [-2.0, 0, 0], spine: [0.14, 0, 0], head: [0.24, 0.4, 0], bpos: [0, -0.07, 0] }], [0.3, {}]], { hold: true, fadeOut: 0.08 }),
  blockHit: mk(0.2, [[0, {}], [0.04, { spine: [-0.14, 0, 0], chest: [-0.08, 0, 0], head: [-0.15, 0, 0], bpos: [0, -0.14, -0.1] }], [0.2, {}]], { fadeIn: 0.02 }),
  hitF: mk(0.4, [[0, {}], [0.06, { body: [-0.22, 0, 0], spine: [-0.32, 0, 0], chest: [-0.2, 0, 0], head: [-0.65, 0, 0], uaR: [-0.35, 0, -0.9], uaL: [-0.35, 0, 0.9], laR: [-0.8, 0, 0], laL: [-0.8, 0, 0], bpos: [0, -0.04, -0.14] }], [0.2, { body: [-0.1, 0, 0], spine: [-0.14, 0, 0], head: [-0.25, 0, 0], bpos: [0, -0.05, -0.08] }], [0.4, {}]], { snap: 0.035, fadeOut: 0.16 }),
  hitB: mk(0.4, [[0, {}], [0.06, { body: [0.26, 0, 0], spine: [0.35, 0, 0], chest: [0.2, 0, 0], head: [0.5, 0, 0], uaR: [0.3, 0, -0.9], uaL: [0.3, 0, 0.9], bpos: [0, -0.04, 0.14] }], [0.4, {}]], { snap: 0.035 }),
  hitL: mk(0.4, [[0, {}], [0.06, { body: [-0.08, 0, 0.28], spine: [0, 0.2, 0.3], chest: [0, 0.35, 0], head: [-0.2, -0.7, 0.2], uaR: [-0.5, 0, -1.0], uaL: [-0.3, 0, 0.5], bpos: [0, -0.05, 0] }], [0.4, {}]], { snap: 0.035 }),
  hitR: mk(0.4, [[0, {}], [0.06, { body: [-0.08, 0, -0.28], spine: [0, -0.2, -0.3], chest: [0, -0.35, 0], head: [-0.2, 0.7, -0.2], uaL: [-0.5, 0, 1.0], uaR: [-0.3, 0, -0.5], bpos: [0, -0.05, 0] }], [0.4, {}]], { snap: 0.035 }),
  hitHeavy: mk(0.55, [[0, {}], [0.07, { body: [-0.5, 0, 0], spine: [-0.5, 0, 0], chest: [-0.3, 0, 0], head: [-0.85, 0, 0], uaR: [-0.1, 0, -1.3], uaL: [-0.1, 0, 1.3], laR: [-0.6, 0, 0], laL: [-0.6, 0, 0], thR: [0.3, 0, 0], thL: [-0.3, 0, 0], bpos: [0, -0.14, -0.22] }], [0.3, { body: [-0.22, 0, 0], spine: [-0.2, 0, 0], head: [-0.3, 0, 0], bpos: [0, -0.12, -0.1] }], [0.55, {}]], { snap: 0.04, fadeOut: 0.2 }),
  down: mk(0.5, [[0, {}], [0.16, { body: [-0.8, 0, 0], bpos: [0, -0.3, -0.18], spine: [-0.2, 0, 0], head: [-0.5, 0, 0], uaR: [0.2, 0, -1.2], uaL: [0.2, 0, 1.2], thR: [-0.4, 0, -0.2], thL: [-0.2, 0, 0.2], shR: [0.6, 0, 0], shL: [0.4, 0, 0] }],
    [0.42, { body: [-1.52, 0, 0], bpos: [0, -0.73, -0.1], spine: [0, 0, 0], chest: [0, 0, 0], head: [-0.15, 0.3, 0], uaR: [0.1, 0, -0.9], uaL: [0.1, 0, 0.9], laR: [-0.2, 0, 0], laL: [-0.2, 0, 0], thR: [-0.1, 0, -0.3], thL: [0, 0, 0.35], shR: [0.1, 0, 0], shL: [0.15, 0, 0], hips: [0, 0, 0] }]], { hold: true, snap: 0.07, fadeIn: 0.03 }),
  getup: mk(0.75, [[0, { body: [-1.52, 0, 0], bpos: [0, -0.73, -0.1], head: [-0.15, 0, 0], uaR: [0.1, 0, -0.9], uaL: [0.1, 0, 0.9], thR: [-0.1, 0, -0.3], thL: [0, 0, 0.35] }],
    [0.28, { body: [-0.55, 0, 0], bpos: [0, -0.5, -0.2], spine: [0.7, 0, 0], head: [-0.2, 0, 0], thR: [-1.2, 0, 0], shR: [1.9, 0, 0], thL: [-0.4, 0, 0], shL: [1.2, 0, 0], uaR: [-0.6, 0, -0.5], uaL: [-0.6, 0, 0.5] }],
    [0.55, { body: [0, 0, 0], bpos: [0, -0.3, 0], spine: [0.5, 0, 0], thR: [-0.7, 0, 0], shR: [1.3, 0, 0], thL: [0.2, 0, 0], shL: [0.9, 0, 0], ...GUARD }], [0.75, {}]], { snap: 0.06, fadeIn: 0.0, fadeOut: 0.14 }),
  // held poses (hold: true): used by the interaction system. sit = pelvis down to seat height, thighs level, shins down, hands on the thighs; carry1 = one cup held at the right hip, carry2 = a parcel hugged at the chest
  sit: mk(0.3, [[0, {}], [0.3, { bpos: [0, -0.4, 0.03], hips: [0, 0, 0], spine: [0.05, 0, 0], head: [-0.03, 0, 0], thR: [-1.5, 0, -0.06], thL: [-1.5, 0, 0.06], shR: [1.5, 0, 0], shL: [1.5, 0, 0], ftR: [0.05, 0, 0], ftL: [0.05, 0, 0], uaR: [-0.45, 0, -0.1], laR: [-1.25, 0, 0], uaL: [-0.45, 0, 0.1], laL: [-1.25, 0, 0] }]], { hold: true, snap: 0.07, fadeIn: 0.1 }),
  phone: mk(0.25, [[0, {}], [0.25, { uaR: [-1.15, 0, -0.28], laR: [-1.55, 0.18, 0], spine: [0.03, 0, 0], head: [0.12, 0, 0] }]], { hold: true, fadeIn: 0.15 }),   // right arm raised, holding a phone in front of the chest
  // food at the mouth and back (open-world/daily.js): the hand comes up, the head goes down to meet it, a drink tips the head back instead
  foodCarry: mk(.25,[[0,{}],[.25,{uaR:[-.15,0,-.14],laR:[-.38,0,0]}]],{hold:true,fadeIn:.18}),
  foodTray: mk(.25,[[0,{}],[.25,{uaR:[-.28,0,-.24],laR:[-.92,0,0]}]],{hold:true,fadeIn:.18}),
  eat: mk(1.15, [[0, { uaR: [-0.15, 0, -0.14], laR: [-0.38, 0, 0] }], [0.34, { uaR: [-0.66, 0.1, 0.06], laR: [-1.98, 0.25, 0], head: [0.2, 0, 0], spine: [0.04, 0, 0] }], [0.62, { uaR: [-0.64, 0.1, 0.06], laR: [-1.94, 0.25, 0], head: [0.1, 0, 0], spine: [0.03, 0, 0] }], [1.15, { uaR: [-0.15, 0, -0.14], laR: [-0.38, 0, 0] }]], { fadeIn: 0.1 }),
  drink: mk(1.15, [[0, { uaR: [-0.15, 0, -0.14], laR: [-0.38, 0, 0] }], [0.34, { uaR: [-0.7, 0.1, 0.06], laR: [-1.96, 0.25, 0], head: [-0.16, 0, 0], spine: [-0.03, 0, 0] }], [0.74, { uaR: [-0.8, 0.1, 0.06], laR: [-1.98, 0.25, 0], head: [-0.26, 0, 0], spine: [-0.05, 0, 0] }], [1.15, { uaR: [-0.15, 0, -0.14], laR: [-0.38, 0, 0] }]], { fadeIn: 0.1 }),
  brolly: mk(0.3, [[0, {}], [0.3, { uaR: [-0.62, 0.1, -0.06], laR: [-1.72, 0.1, 0] }]], { hold: true, fadeIn: 0.25 }),   // an umbrella: the hand in front of the shoulder
  carry1: mk(0.2, [[0, {}], [0.2, { uaR: [-0.55, 0, -0.14], laR: [-1.45, 0, 0], spine: [0.02, 0, 0] }]], { hold: true, fadeIn: 0.12 }),
  getupFront: mk(.75, [
    [0, { body: [1.43, 0, 0], bpos: [0, -.72, 0], uaR: [-2.3, 0, -.2], uaL: [-2.3, 0, .2], laR: [-1.25, 0, 0], laL: [-1.25, 0, 0] }],
    [.25, { body: [.72, 0, 0], bpos: [0, -.55, 0], thR: [-1.18, 0, 0], thL: [-1.18, 0, 0], shR: [1.78, 0, 0], shL: [1.78, 0, 0], uaR: [-.8, 0, -.27], uaL: [-.8, 0, .27] }],
    [.52, { body: [.22, 0, 0], bpos: [0, -.19, 0], thR: [-.36, 0, 0], thL: [-.42, 0, 0], shR: [.56, 0, 0], shL: [.56, 0, 0] }],
    [.75, {}],
  ], { snap: .06, fadeIn: .045 }),
  carry2: mk(0.2, [[0, {}], [0.2, { uaR: [-0.95, 0, -0.1], laR: [-1.2, 0.35, 0], uaL: [-0.95, 0, 0.1], laL: [-1.2, -0.35, 0], spine: [-0.04, 0, 0] }]], { hold: true, fadeIn: 0.12 }),
  // a shoulder roll along the floor: down on the hands, over the back with the knees in, up on the feet
  dodge: mk(0.5, [[0, {}], [0.07, { body: [0.9, 0, 0], bpos: [0, -0.36, 0.08], spine: [0.7, 0, 0], head: [0.55, 0, 0], thR: [-1.5, 0, 0], shR: [2.0, 0, 0], thL: [-1.2, 0, 0], shL: [1.9, 0, 0], uaR: [-1.9, 0, -0.2], uaL: [-1.9, 0, 0.2], laR: [-0.7, 0, 0], laL: [-0.7, 0, 0] }],
    [0.16, { body: [2.9, 0, 0.12], bpos: [0, -0.4, 0.1], spine: [0.9, 0, 0], head: [0.8, 0, 0], thR: [-1.95, 0, 0], shR: [2.35, 0, 0], thL: [-1.85, 0, 0], shL: [2.35, 0, 0], uaR: [-1.2, 0, -0.2], uaL: [-1.2, 0, 0.2], laR: [-1.9, 0, 0], laL: [-1.9, 0, 0] }],
    [0.26, { body: [4.7, 0, 0.06], bpos: [0, -0.79, 0.1], spine: [0.85, 0, 0], head: [0.7, 0, 0], thR: [-1.95, 0, 0], shR: [2.35, 0, 0], thL: [-1.85, 0, 0], shL: [2.35, 0, 0], uaR: [-1.0, 0, -0.2], uaL: [-1.0, 0, 0.2], laR: [-1.9, 0, 0], laL: [-1.9, 0, 0] }],
    [0.38, { body: [TAU - 0.25, 0, 0], bpos: [0, -0.58, 0.1], spine: [0.7, 0, 0], head: [0.3, 0, 0], thR: [-1.6, 0, 0], shR: [2.3, 0, 0], thL: [-1.3, 0, 0], shL: [2.2, 0, 0], uaR: [-0.8, 0, -0.3], uaL: [-0.8, 0, 0.3], laR: [-1.2, 0, 0], laL: [-1.2, 0, 0] }], [0.5, { body: [TAU, 0, 0], bpos: [0, -0.12, 0.05] }]], { snap: 0.024, fadeIn: 0.02, fadeOut: 0.1 }),
  // ---- more strikes (moves.js picks them; the other-handed versions are mirrored below) ----
  uppercut: mk(0.52, [[0, {}], [0.1, { uaR: [0.25, 0, -0.18], laR: [-1.75, 0, 0], chest: [0.12, -0.5, 0], hips: [0, -0.35, 0], spine: [0.34, 0, 0], bpos: [0, -0.19, 0.02], thL: [-0.65, 0, 0.1], shL: [0.85, 0, 0], thR: [0.1, 0, -0.1], shR: [0.8, 0, 0] }],
    [0.2, { uaR: [-1.32, 0.12, 0.08], laR: [-1.72, 0, 0], chest: [-0.12, 0.66, 0], hips: [0, 0.5, 0], spine: [-0.04, 0, 0], bpos: [0, 0.01, 0.15], thL: [-0.3, 0, 0.08], shL: [0.25, 0, 0], thR: [0.22, 0, -0.06], shR: [0.35, 0, 0], ftR: [0.5, 0, 0], head: [-0.05, -0.3, 0] }],
    [0.3, { uaR: [-1.62, 0.12, 0.08], laR: [-1.9, 0, 0], chest: [-0.14, 0.7, 0], hips: [0, 0.5, 0], bpos: [0, 0.01, 0.15] }], [0.52, {}]], { snap: 0.05 }),
  body: mk(0.42, [[0, {}], [0.08, { uaL: [0.05, 0, 0.55], laL: [-1.7, 0, 0], chest: [0, 0.45, 0], hips: [0, 0.3, 0], spine: [0.3, 0, 0.16], bpos: [0.03, -0.2, 0.02], thL: [-0.8, 0, 0.12], shL: [1.1, 0, 0], thR: [-0.1, 0, -0.12], shR: [0.95, 0, 0] }],
    [0.15, { uaL: [-0.78, -0.3, 0.42], laL: [-1.02, 0, 0], chest: [0.1, -0.75, 0], hips: [0, -0.42, 0], spine: [0.42, 0, 0.1], bpos: [0.03, -0.22, 0.14], thL: [-0.85, 0, 0.12], shL: [1.05, 0, 0], thR: [0.2, 0, -0.12], shR: [0.95, 0, 0], head: [-0.25, 0.4, 0] }],
    [0.23, { uaL: [-0.78, -0.3, 0.42], laL: [-1.02, 0, 0], chest: [0.1, -0.78, 0], hips: [0, -0.42, 0], spine: [0.42, 0, 0.1], bpos: [0.03, -0.22, 0.15] }], [0.42, {}]]),
  overhand: mk(0.56, [[0, {}], [0.13, { uaR: [-0.9, 0, -1.25], laR: [-1.9, 0, 0], chest: [-0.05, -0.62, 0], hips: [0, -0.4, 0], spine: [-0.05, 0, -0.12], bpos: [0, -0.05, -0.05], uaL: [-1.0, 0, 0.15], laL: [-1.7, 0, 0] }],
    [0.22, { uaR: [-1.95, 0.25, -0.22], laR: [-0.3, 0, 0], chest: [0.2, 0.82, 0], hips: [0, 0.6, 0], spine: [0.42, 0, 0.14], bpos: [-0.04, -0.14, 0.22], thL: [-0.8, 0, 0.1], shL: [0.75, 0, 0], thR: [0.35, 0, -0.1], shR: [0.6, 0, 0], ftR: [0.45, 0, 0], head: [-0.05, -0.45, 0] }],
    [0.32, { uaR: [-1.4, 0.35, -0.1], laR: [-0.3, 0, 0], chest: [0.24, 0.95, 0], hips: [0, 0.62, 0], spine: [0.46, 0, 0.14], bpos: [-0.04, -0.17, 0.23] }], [0.56, {}]], { snap: 0.05, fadeOut: 0.17 }),
  elbow: mk(0.38, [[0, {}], [0.07, { uaR: [-0.7, 0, -0.9], laR: [-2.4, 0, 0], chest: [0, -0.42, 0], hips: [0, -0.28, 0], uaL: [-1.1, 0, 0.1], laL: [-1.6, 0, 0] }],
    [0.13, { uaR: [-1.5, 0.55, -0.35], laR: [-2.5, 0, 0], chest: [0.08, 0.95, 0], hips: [0, 0.55, 0], spine: [0.24, 0, 0], bpos: [0, -0.06, 0.17], thR: [-0.1, 0, -0.08], shR: [0.55, 0, 0], head: [0, -0.5, 0] }],
    [0.21, { uaR: [-1.5, 0.75, -0.25], laR: [-2.5, 0, 0], chest: [0.08, 1.1, 0], hips: [0, 0.6, 0], bpos: [0, -0.06, 0.18] }], [0.38, {}]]),
  backfist: mk(0.46, [[0, {}], [0.1, { uaR: [-1.15, 0.7, 0.2], laR: [-2.0, 0, 0], chest: [0.06, 0.35, 0], hips: [0, 0.1, 0], bpos: [0, -0.06, 0.02] }],
    [0.18, { uaR: [-0.42, 0, -1.42], laR: [-0.12, 0, 0], chest: [0, 0.95, 0], hips: [0, 0.68, 0], spine: [0.05, 0, -0.08], bpos: [0, -0.05, 0.14], thR: [-0.5, 0, -0.1], shR: [0.5, 0, 0], thL: [0.3, 0, 0.1], shL: [0.5, 0, 0], head: [0, -0.75, 0] }],
    [0.26, { uaR: [-0.3, 0, -1.5], laR: [-0.12, 0, 0], chest: [0, 0.8, 0], hips: [0, 0.6, 0], bpos: [0, -0.05, 0.14] }], [0.46, {}]]),
  lowkick: mk(0.46, [[0, {}], [0.1, { hips: [0, -0.45, 0], chest: [0, 0.3, 0], thR: [0.15, 0, -0.18], shR: [1.25, 0, 0], thL: [-0.15, 0, 0.08], shL: [0.45, 0, 0], bpos: [0, -0.07, 0.02], ...GUARD }],
    [0.17, { hips: [0, 0.95, 0], chest: [0, -0.45, 0], spine: [0.02, 0, 0.16], thR: [-0.75, 0, -0.8], shR: [0.12, 0, 0], ftR: [0.35, 0, 0], thL: [0.05, 0, 0.06], shL: [0.45, 0, 0], bpos: [0, -0.08, 0.08], uaR: [0.4, 0, -0.55], laR: [-0.7, 0, 0], uaL: [-1.1, 0, 0.2], laL: [-2.0, 0, 0], head: [0, -0.4, 0] }],
    [0.26, { hips: [0, 1.15, 0], chest: [0, -0.45, 0], thR: [-0.7, 0, -0.7], shR: [0.2, 0, 0], thL: [0.05, 0, 0.06], shL: [0.45, 0, 0], bpos: [0, -0.08, 0.08] }], [0.46, {}]], { snap: 0.03 }),
  knee: mk(0.44, [[0, {}], [0.08, { thR: [0.35, 0, -0.05], shR: [0.7, 0, 0], uaR: [-1.75, 0, 0.1], laR: [-0.7, 0, 0], uaL: [-1.75, 0, -0.1], laL: [-0.7, 0, 0], bpos: [0, -0.07, 0] }],
    [0.16, { thR: [-1.85, 0, 0], shR: [2.15, 0, 0], ftR: [0.6, 0, 0], thL: [0.14, 0, 0.04], shL: [0.12, 0, 0], ftL: [0.35, 0, 0], hips: [-0.22, 0.3, 0], spine: [0.05, 0, 0], bpos: [0, 0.04, 0.2], uaR: [-0.95, 0, 0.05], laR: [-1.35, 0, 0], uaL: [-0.95, 0, -0.05], laL: [-1.35, 0, 0] }],
    [0.24, { thR: [-1.85, 0, 0], shR: [2.15, 0, 0], thL: [0.14, 0, 0.04], shL: [0.12, 0, 0], hips: [-0.22, 0.3, 0], bpos: [0, 0.03, 0.2] }], [0.44, {}]], { snap: 0.032 }),
  side: mk(0.58, [[0, {}], [0.14, { hips: [0, -0.8, 0], chest: [0, 0.35, 0], thL: [-1.25, 0, 0.4], shL: [2.05, 0, 0], thR: [0.05, 0, -0.05], shR: [0.4, 0, 0], bpos: [0, -0.06, 0], head: [0, 0.4, 0], ...GUARD }],
    [0.22, { hips: [0, -1.3, 0], spine: [0, 0, -0.42], chest: [0, 0.45, -0.12], thL: [-0.2, 0, 1.45], shL: [0.05, 0, 0], ftL: [-0.35, 0, 0], thR: [0.05, 0, 0.1], shR: [0.25, 0, 0], bpos: [0, -0.04, 0.12], head: [0, 0.75, 0.2], uaL: [-0.3, 0, 0.5], laL: [-1.2, 0, 0], uaR: [-1.0, 0, -0.2], laR: [-2.0, 0, 0] }],
    [0.31, { hips: [0, -1.3, 0], spine: [0, 0, -0.42], chest: [0, 0.45, -0.12], thL: [-0.2, 0, 1.45], shL: [0.05, 0, 0], thR: [0.05, 0, 0.1], shR: [0.25, 0, 0], bpos: [0, -0.04, 0.14], head: [0, 0.75, 0.2] }], [0.58, {}]], { snap: 0.03, fadeOut: 0.18 }),
  divepunch: mk(0.62, [[0, {}], [0.12, { uaR: [0.1, 0, -0.9], laR: [-2.1, 0, 0], uaL: [-1.2, 0, 0.35], laL: [-0.8, 0, 0], chest: [0, -0.7, 0], hips: [0, -0.4, 0], thR: [-0.9, 0, -0.1], shR: [1.6, 0, 0], thL: [0.4, 0, 0.05], shL: [0.7, 0, 0] }],
    [0.24, { body: [0.2, 0, 0], uaR: [-1.72, 0.1, -0.06], laR: [-0.05, 0, 0], uaL: [0.2, 0, 0.6], laL: [-1.4, 0, 0], chest: [0.12, 0.75, 0], hips: [0, 0.5, 0], spine: [0.3, 0, 0], thR: [0.45, 0, -0.1], shR: [1.0, 0, 0], thL: [-0.85, 0, 0.08], shL: [0.9, 0, 0], head: [-0.25, -0.35, 0] }],
    [0.38, { body: [0.16, 0, 0], uaR: [-1.5, 0.1, -0.06], laR: [-0.1, 0, 0], chest: [0.12, 0.8, 0], hips: [0, 0.5, 0], spine: [0.36, 0, 0], thR: [0.3, 0, -0.1], shR: [0.9, 0, 0], thL: [-0.8, 0, 0.08], shL: [1.0, 0, 0], bpos: [0, -0.16, 0.05] }], [0.62, {}]], { fadeOut: 0.2 }),
  flyknee: mk(0.6, [[0, {}], [0.1, { thR: [0.3, 0, 0], shR: [1.1, 0, 0], thL: [-0.8, 0, 0.05], shL: [1.2, 0, 0], uaR: [-1.3, 0, -0.3], laR: [-0.8, 0, 0], uaL: [-1.3, 0, 0.3], laL: [-0.8, 0, 0] }],
    [0.2, { thR: [-1.95, 0, 0], shR: [2.2, 0, 0], thL: [0.5, 0, 0.05], shL: [1.0, 0, 0], hips: [-0.2, 0.25, 0], spine: [0.1, 0, 0], uaR: [0.1, 0, -0.4], laR: [-1.3, 0, 0], uaL: [-0.8, 0, 0.2], laL: [-1.8, 0, 0], bpos: [0, 0.02, 0.1] }],
    [0.36, { thR: [-1.7, 0, 0], shR: [2.0, 0, 0], thL: [0.35, 0, 0.05], shL: [0.8, 0, 0], hips: [-0.15, 0.2, 0] }], [0.6, {}]], { fadeOut: 0.2 }),
  stomp: mk(0.56, [[0, {}], [0.15, { thR: [-1.6, 0, -0.05], shR: [1.75, 0, 0], thL: [0, 0, 0.04], shL: [0.15, 0, 0], spine: [0.12, 0, 0], uaR: [-0.3, 0, -0.7], uaL: [-0.3, 0, 0.7], laR: [-1.0, 0, 0], laL: [-1.0, 0, 0], bpos: [0, 0.01, 0], head: [0.4, 0, 0] }],
    [0.23, { thR: [-0.75, 0, -0.03], shR: [0.35, 0, 0], thL: [-0.1, 0, 0.04], shL: [0.65, 0, 0], spine: [0.2, 0, 0], bpos: [0, -0.1, 0.12], uaR: [0.2, 0, -0.4], uaL: [0.2, 0, 0.4], laR: [-1.0, 0, 0], laL: [-1.0, 0, 0], head: [0.4, 0, 0] }],
    [0.33, { thR: [-0.75, 0, -0.03], shR: [0.45, 0, 0], thL: [-0.1, 0, 0.04], shL: [0.7, 0, 0], spine: [0.2, 0, 0], bpos: [0, -0.1, 0.12], head: [0.4, 0, 0] }], [0.56, {}]]),
  // ---- movement ----
  slide: mk(0.2, [[0, {}], [0.1, { body: [-0.45, 0, 0], bpos: [0, -0.36, 0], thL: [-1.05, 0, 0.08], shL: [0.5, 0, 0], thR: [-1.1, 0, -0.1], shR: [1.7, 0, 0], spine: [0.35, 0, 0], uaR: [0.3, 0, -0.8], uaL: [-0.4, 0, 0.7] }],
    [0.2, { body: [-0.92, 0.12, 0], bpos: [0, -0.68, -0.05], hips: [0, 0, 0], thL: [-0.62, 0, 0.06], shL: [0.12, 0, 0], ftL: [-0.3, 0, 0], thR: [-1.3, 0, -0.42], shR: [2.0, 0, 0], ftR: [0.4, 0, 0], spine: [0.42, 0, 0], chest: [0.18, 0, 0], head: [0.3, -0.1, 0], uaR: [0.78, 0, -0.5], laR: [-0.25, 0, 0], uaL: [-0.55, 0, 0.75], laL: [-0.7, 0, 0] }]], { hold: true, snap: 0.05, fadeOut: 0.14 }),
  vault: mk(0.6, [[0, {}], [0.12, { uaL: [-1.05, 0, 0.12], laL: [-0.15, 0, 0], uaR: [-0.3, 0, -0.6], laR: [-0.9, 0, 0], spine: [0.42, 0, 0], thR: [-1.3, 0, -0.1], shR: [1.5, 0, 0], thL: [0.3, 0, 0.05], shL: [0.6, 0, 0] }],
    [0.3, { body: [0.1, 0, 0.3], uaL: [-0.35, 0, 0.3], laL: [-0.05, 0, 0], uaR: [-0.5, 0, -1.1], laR: [-0.6, 0, 0], spine: [0.3, 0, 0.1], thR: [-1.65, 0, -0.35], shR: [1.1, 0, 0], thL: [-1.5, 0, -0.2], shL: [1.75, 0, 0], head: [-0.15, 0, -0.2] }],
    [0.46, { uaL: [0.5, 0, 0.4], laL: [-0.5, 0, 0], uaR: [-0.6, 0, -0.7], laR: [-0.8, 0, 0], spine: [0.22, 0, 0], thR: [-0.9, 0, -0.05], shR: [0.5, 0, 0], thL: [-0.6, 0, 0.05], shL: [1.3, 0, 0] }], [0.6, {}]], { hold: true, snap: 0.05, fadeIn: 0.03 }),
  climb: mk(0.6, [[0, {}], [0.06, { uaR: [-2.75, 0, -0.12], laR: [-0.2, 0, 0], uaL: [-2.75, 0, 0.12], laL: [-0.2, 0, 0], head: [-0.4, 0, 0], thR: [-0.4, 0, 0], shR: [0.8, 0, 0], thL: [0.1, 0, 0], shL: [0.5, 0, 0] }],
    [0.24, { uaR: [-1.7, 0, -0.3], laR: [-1.9, 0, 0], uaL: [-1.7, 0, 0.3], laL: [-1.9, 0, 0], spine: [0.15, 0, 0], thR: [-1.25, 0, -0.1], shR: [1.6, 0, 0], thL: [-0.1, 0, 0], shL: [0.9, 0, 0], ftR: [-0.4, 0, 0] }],
    [0.4, { uaR: [0.15, 0, -0.35], laR: [-0.75, 0, 0], uaL: [0.15, 0, 0.35], laL: [-0.75, 0, 0], spine: [0.62, 0, 0], thL: [-1.75, 0, 0.15], shL: [2.0, 0, 0], thR: [0.1, 0, 0], shR: [0.8, 0, 0], bpos: [0, -0.18, 0], head: [-0.3, 0, 0] }],
    [0.6, { spine: [0.15, 0, 0], thL: [-0.5, 0, 0.05], shL: [0.7, 0, 0], thR: [0, 0, 0], shR: [0.2, 0, 0], bpos: [0, -0.06, 0], uaR: [0.05, 0, -0.1], laR: [-0.3, 0, 0], uaL: [0.05, 0, 0.1], laL: [-0.3, 0, 0] }]], { hold: true, snap: 0.05, fadeIn: 0.03, fadeOut: 0.18 }),
  // ---- reactions by where it landed ----
  hitBody: mk(0.5, [[0, {}], [0.07, { spine: [0.62, 0, 0], chest: [0.3, 0, 0], head: [0.35, 0, 0], hips: [-0.2, 0, 0], uaR: [-0.6, 0, 0.12], laR: [-1.75, 0, 0], uaL: [-0.6, 0, -0.12], laL: [-1.75, 0, 0], bpos: [0, -0.1, -0.2], thR: [-0.35, 0, 0], thL: [-0.35, 0, 0], shR: [0.6, 0, 0], shL: [0.6, 0, 0] }], [0.28, { spine: [0.42, 0, 0], chest: [0.2, 0, 0], uaR: [-0.6, 0, 0.12], laR: [-1.75, 0, 0], bpos: [0, -0.09, -0.12] }], [0.5, {}]], { snap: 0.035, fadeOut: 0.18 }),
  hitUp: mk(0.5, [[0, {}], [0.06, { body: [-0.2, 0, 0], spine: [-0.4, 0, 0], chest: [-0.25, 0.1, 0], head: [-0.95, 0.15, 0], uaR: [-0.2, 0, -0.7], uaL: [-0.2, 0, 0.8], laR: [-0.4, 0, 0], laL: [-0.5, 0, 0], bpos: [0, 0.05, -0.12] }], [0.24, { spine: [-0.16, 0, 0], head: [-0.4, 0.1, 0], bpos: [0, -0.06, -0.1] }], [0.5, {}]], { snap: 0.03, fadeOut: 0.18 }),
  hitLegL: mk(0.46, [[0, {}], [0.07, { thL: [0.15, 0, -0.1], shL: [1.05, 0, 0], thR: [-0.4, 0, -0.12], shR: [0.75, 0, 0], body: [0, 0, 0.14], spine: [0.3, 0.15, 0.12], bpos: [0.04, -0.19, 0], uaR: [-0.3, 0, -0.8], uaL: [-0.4, 0, 0.35], head: [0.25, 0, 0] }], [0.25, { shL: [0.6, 0, 0], shR: [0.45, 0, 0], spine: [0.18, 0, 0.05], bpos: [0.02, -0.1, 0] }], [0.46, {}]], { snap: 0.035, fadeOut: 0.16 }),
};
// the other-handed version of a pose: left and right limbs swap, turns and tilts change sign
{ const swap = n => /^(ua|la|th|sh|ft)[RL]$/.test(n) ? n.slice(0, 2) + (n[2] === 'R' ? 'L' : 'R') : n, mirror = a => ({ ...a, keys: a.keys.map(([t, p]) => [t, Object.fromEntries(Object.entries(p).map(([n, v]) => [swap(n), n === 'bpos' ? [-v[0], v[1], v[2]] : [v[0], -v[1], -v[2]]]))]) });
  for (const [n, d] of Object.entries(STRIKES)) if (d.anim === n && !ACTIONS[n] && ACTIONS[n.slice(0, -1)]) ACTIONS[n] = mirror(ACTIONS[n.slice(0, -1)]);
  ACTIONS.hitLegR = mirror(ACTIONS.hitLegL); }
// per-bone track tables: [bone][keyIndex] = [x,y,z] or null
for (const a of Object.values(ACTIONS)) { a.tracks = {}; for (const [, pose] of a.keys) for (const b of Object.keys(pose)) a.tracks[b] = true; for (const b of Object.keys(a.tracks)) a.tracks[b] = a.keys.map(k => k[1][b] || null); }

export class Character {
  // which foot carries the weight right now, -1 left to 1 right: a strike off the planted foot is a heavier one (moves.js)
  plantNow() { return this.gait && this.gait.live && Number.isFinite(this.gait.sn) ? Math.max(-1, Math.min(1, this.gait.sn)) : Math.sin(this.ph || 0); }
  constructor(shared, o = {}) {
    const mat = (hex, r = 0.7) => patchStandard(new THREE.MeshStandardMaterial({ color: hex, roughness: r }), shared, {}, 'char');
    const jacket = mat(o.jacket ?? 0xd9d2c6, 0.8), pants = mat(o.pants ?? 0x232427, 0.85), skin = mat(o.skin ?? 0x9a6a50, 0.7), hair = mat(o.hair ?? 0x14110f, 0.9), shoe = mat(o.shoe ?? 0x0d0d0f, 0.6), trim = mat(o.trim ?? 0x3a3a3c, 0.7);
    this.handedness = o.handedness === 'left' ? 'left' : 'right';
    this.mats = [jacket, pants, skin, hair, shoe, trim]; this.flash = 0;
    const cap = (r, l, m, sx = 1, sz = 1) => { const x = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 12), m); x.castShadow = true; x.scale.set(sx, 1, sz); return x; };
    const grp = (parent, x, y, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
    this.root = new THREE.Group(); this.scale = o.scale || 1; this.root.scale.setScalar(this.scale * VIS);   // VIS: the blocks stand 1.95 m; the physics capsule and the real-world table say a person is 1.7 m
    this.body = grp(this.root, 0, 0.96); this.hips = grp(this.body, 0, 0);
    const pelvis = cap(0.15, 0.06, pants, 1.2, 0.8); pelvis.position.y = 0.02; this.hips.add(pelvis);
    this.spine = grp(this.hips, 0, 0.08); const waist = cap(0.145, 0.1, jacket, 1.15, 0.78); waist.position.y = 0.1; this.spine.add(waist);
    this.chest = grp(this.spine, 0, 0.22); const ch = cap(0.17, 0.12, jacket, 1.25, 0.8); ch.position.y = 0.13; this.chest.add(ch);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 14), trim); belt.position.y = -0.03; belt.scale.set(1.15, 1, 0.78); this.spine.add(belt);
    const neck = cap(0.045, 0.05, skin); neck.position.y = 0.38; this.chest.add(neck);
    this.headG = grp(this.chest, 0, 0.5); const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 22, 16), skin); head.scale.set(1, 1.08, 1.02); head.castShadow = true; this.headG.add(head);
    const hr = new THREE.Mesh(new THREE.SphereGeometry(0.123, 22, 14, 0, TAU, 0, Math.PI * 0.56), hair); hr.position.y = 0.012; hr.rotation.x = -0.28; this.headG.add(hr);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), skin); nose.position.set(0, -0.005, 0.115); this.headG.add(nose);
    const limb = (parent, x, y, m, r, l, r2, l2, end) => {
      const up = grp(parent, x, y), a = cap(r, l, m); a.position.y = -(l / 2 + r); up.add(a);
      const lo = grp(up, 0, -(l + 2 * r)), b = cap(r2, l2, m); b.position.y = -(l2 / 2 + r2); lo.add(b); let e = null;
      if (end === 'hand') { e = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), skin); e.position.y = -(l2 + 2 * r2) - 0.03; e.castShadow = true; lo.add(e); }
      if (end === 'foot') { e = grp(lo, 0, -(l2 + 2 * r2) - 0.02); const f = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.27), shoe); f.position.set(0, -0.005, 0.07); f.castShadow = true; e.add(f); }
      return { up, lo, end: e };
    };
    const arm = (s, n) => limb(this.chest, s * 0.215, 0.37, jacket, 0.055, 0.22, 0.05, 0.22, 'hand'), leg = s => limb(this.hips, s * 0.09, -0.01, pants, 0.085, 0.30, 0.07, 0.30, 'foot');
    this.armR = arm(-1); this.armL = arm(1); this.legR = leg(-1); this.legL = leg(1);
    this.nodes = [this.body, this.body, this.hips, this.spine, this.chest, this.headG, this.armR.up, this.armR.lo, this.armL.up, this.armL.lo, this.legR.up, this.legR.lo, this.legR.end, this.legL.up, this.legL.lo, this.legL.end];
    const n = B.length * 3; this.cur = new Float32Array(n); this.vel = new Float32Array(n); this.tgt = new Float32Array(n); this.loco = new Float32Array(n);
    this.ph = 0; this.t = RND() * 10; this.stepN = 0; this.airW = 0; this.stW = 0; this.blW = 0; this.lastAct = null; this.onStep = null; this.actW = 0;
    this.useClips = o.clips !== false; this.cl = null;
    this.gait = null; this.gaitW = 0; this.gaitLegW = 0; this.legGeom = BLOCK_LEG;
    this.motion = o.motion === false ? null : new NaturalMotion(o.motion || (this.scale > 1.1 ? 'heavy' : 'default'));
  }
  // an imported model (rigimport.js) replaces the block figure's look: the blocks are hidden but keep animating, and the model's bones copy them every frame
  useModel(drv) {
    this.clearModel(); const imported = o => { for (let p = o; p; p = p.parent) if (p.userData && p.userData.imported) return true; return false; };
    this.model = drv; this.legGeom = drv.legGeom || BLOCK_LEG; if (this.gait) this.gait.reset(); this.root.traverse(o => {
      if (!o.isMesh || o.parent?.userData.equipment || imported(o) || this.gun?.getObjectById(o.id)) return;
      // the weapon hand is itself a mesh and the gun hangs off it: hiding it would hide the gun, so it only stops drawing (an invisible material) and keeps its children
      if (this.gun && o.getObjectById(this.gun.id)) { o.userData.hiddenMat = o.material; o.material = HIDDEN_MAT; return; }
      o.userData.hiddenByModel = o.visible; o.visible = false;
    });
    if (drv.group.parent !== this.root) this.root.add(drv.group); this.modelFlash = drv.flash || []; drv.sync();
  }
  // the weapon hand (a mesh) must keep its gun visible while a skinned model is worn: it only stops drawing
  keepGunHandVisible() { if (!this.model) return; const e = this.weaponHand().end; if (e.isMesh && e.userData.hiddenByModel !== undefined) { e.visible = e.userData.hiddenByModel; delete e.userData.hiddenByModel; e.userData.hiddenMat = e.material; e.material = HIDDEN_MAT; } }
  setInspection(on) {
    this.restoreSurface?.();
    this.restoreSurface = on ? mannequin(this.model) : null;
    return !!this.restoreSurface;
  }
  clearModel() { this.setInspection(false); if (!this.model) return; this.model.dispose(); this.model = null; this.legGeom = BLOCK_LEG; if (this.gait) this.gait.reset(); this.modelFlash = []; this.root.traverse(o => { if (o.isMesh && o.userData.hiddenByModel !== undefined) { o.visible = o.userData.hiddenByModel; delete o.userData.hiddenByModel; } if (o.isMesh && o.userData.hiddenMat) { o.material = o.userData.hiddenMat; delete o.userData.hiddenMat; } }); }
  // drop the smoothed pose and restart from the current target (used when a non-finite value got in)
  reset() { this.cur.set(this.tgt.some(v => !Number.isFinite(v)) ? this.loco.map(v => Number.isFinite(v) ? v : 0) : this.tgt); this.vel.fill(0); this.ph = Number.isFinite(this.ph) ? this.ph : 0; this.airW = this.stW = this.blW = this.actW = 0; this.t = Number.isFinite(this.t) ? this.t : 0; }
  // hit flash: a short red tint. (It used to be a white emissive, which turned the figure into a white silhouette that vanished against the light level floor.)
  setFlash(f) { this.flash = f; f = Math.min(0.55, f); for (const m of this.mats) { m.emissive.setRGB(f * 0.8, f * 0.07, f * 0.04); } for (const x of this.modelFlash || []) x.m.emissive.copy(x.e).add(new THREE.Color(f * 0.8, f * 0.07, f * 0.04)); }
  setGun(kind) {
    if (this.gun && this.gunKind === kind) return;
    if (this.gun) {
      this.gun.removeFromParent();
      for (const child of this.gun.children) if (child.userData.standin) child.geometry.dispose();
      this.gunMaterial.dispose();
      this.gun = null;
    }
    this.gunKind = kind; this.gunRig = null; this.gunMount = null;
    this.aimW = 0;
    if (!kind) return;
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x1d1f22, roughness: 0.5, metalness: 0.6 }), L = kind === 'shotgun' ? .7 : isLongGrip(kind) ? .62 : .26;
    this.gunMaterial = m;
    this.muzzle = new THREE.Vector3(0, -L + 0.05, 0);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.055, L, 0.075), m); body.position.y = -L / 2 + 0.05; g.add(body); body.userData.standin = true;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.13, 0.06), m); grip.position.set(0, 0.0, 0.06); grip.rotation.x = 0.25; g.add(grip); grip.userData.standin = true;
    g.rotation.x = 0; g.position.set(0, -0.02, 0.0); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); this.weaponHand().end.add(g); this.gun = g; this.keepGunHandVisible();
  }
  weaponHand() { return this.handedness === 'left' ? this.armL : this.armR; }
  setHandedness(hand) {
    this.handedness = hand === 'left' ? 'left' : 'right';
    if (this.gun) { this.weaponHand().end.add(this.gun); this.keepGunHandVisible(); }
  }
  muzzleWorld(out) { return this.gun.localToWorld(out.copy(this.muzzle)); }
  // Hold a real weapon model (gunmodels.js): normalised with the barrel on -Z, up +Y and the grip at the origin. The hand mount points down local -Y, so the model is turned
  // -90 degrees about X (barrel -> -Y, up -> -Z, the same frame the stand-in used) and its grip sits in the palm. `gunRig` keeps the anchors for the support hand.
  setGunRig(rig) {
    if (!this.gun || !rig) return; for (const c of [...this.gun.children]) { if (c.userData.standin) c.geometry.dispose(); this.gun.remove(c); }
    const mount = new THREE.Group(); mount.rotation.x = -Math.PI / 2; mount.position.set(0, -0.028, 0.004); mount.add(rig.group); mount.traverse(n => { if (n.isMesh) n.castShadow = true; }); this.gun.add(mount);
    const m = rig.parts.muzzle.position; this.muzzle.set(m.x, m.z + mount.position.y, -m.y + mount.position.z); this.gunRig = rig; this.gunMount = mount;
  }
  // Replace the primitive stand-in with a catalog model (the same asset the first-person view uses). `o` is an instantiated model, forward = +z natively; `len` is the target length in metres.
  setGunModel(o, len, flip = 1) {
    if (!this.gun) return; for (const c of [...this.gun.children]) { if (c.userData.standin) c.geometry.dispose(); this.gun.remove(c); }
    const b = new THREE.Box3().setFromObject(o), sz = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = len / Math.max(sz.x, sz.y, sz.z, 1e-3), m = new THREE.Group();
    o.position.sub(c); m.add(o); m.scale.setScalar(k); m.rotation.x = flip * Math.PI / 2; m.position.y = -len * 0.42; m.traverse(n => { if (n.isMesh) n.castShadow = true; }); this.gun.add(m); this.muzzle.set(0, m.position.y - sz.z * k / 2, 0);
  }
  // shared hit/contact response. lx: toward the character's left(+), lz: forward(+), both in its body frame
  push(lx, lz, str, part) { if (this.motion) this.motion.kick(this.vel, BI, lx, lz, str, part); }
  limb(name, out) { const o = { handL: this.armL.end, handR: this.armR.end, footL: this.legL.end, footR: this.legR.end, chest: this.chest, head: this.headG }[name]; return o.getWorldPosition(out); }
  // s: {speed, vf, vs, onGround, vy, depth, leanF, leanR, stance, act, actT, actHold, blocking, landT}
  update(dt, s, onGround, depth, vy) {
    // the geographic world still calls update(dt, speed, onGround, depth, vy)
    if (typeof s === 'number') s = { speed: s, vf: s, vs: 0, onGround: onGround !== false, vy: vy || 0, depth: depth || 0, leanF: 0, leanR: 0, stance: 0, act: null, actT: 0, actHold: false, blocking: false, landT: 0 };
    if (!(dt > 0)) dt = 0; else if (dt > 0.25) dt = 0.25;
    for (const k of ['speed', 'vf', 'vs', 'vy', 'depth', 'leanF', 'leanR', 'stance', 'landT', 'actT']) if (!Number.isFinite(s[k])) s = { ...s, [k]: 0 };
    const gaitOn = s.act !== 'dodge' && !!(s.ground && !PROC_GAIT_OFF && s.onGround && !s.riding && s.depth < 1.3 && !s.swim && this.gaitEnabled !== false);
    this.gaitW += ((gaitOn ? 1 : 0) - this.gaitW) * Math.min(1, dt * 12); if (!gaitOn && this.gait) this.gait.reset();
    const gl = this.gaitLegW;   // 1 while the planner owns the legs: clip legs, bob and big torso twist step aside
    this.dtLast = dt; this.t += dt; const L = this.loco, set = (b, x = 0, y = 0, z = 0) => { const i = BI[b] * 3; L[i] = x; L[i + 1] = y; L[i + 2] = z; };
    const clipOn = !!(CLIPS && !PROC && this.useClips && CLIPS.has('Walk_Loop')); let cev = null;
    if (clipOn) { const cl = this.cl || (this.cl = new ClipLoco(CLIPS, { phase: RND() })); cev = cl.update(dt, { speed: s.speed, vf: s.vf, onGround: s.onGround, depth: s.depth, crouch: s.crouch, clock: gaitOn && this.gait ? this.gait.clock : null }); }
    const sp = s.speed, k = Math.min(1, sp / 1.7), rn = sstep((sp - 1.9) / 3.6), stepLen = 0.46 + 0.19 * Math.min(sp, 6.4);   // stride grows with speed: ~0.75 m at a walk, ~1.15 m jogging, ~1.6 m sprinting, so feet do not skate
    const prevPh = this.ph; if (clipOn) this.ph = this.cl.p * Math.PI * 2; else if (s.onGround && sp > 0.15) this.ph += sp * dt / stepLen * Math.PI;
    const sn = Math.sin(this.ph), cs = Math.cos(this.ph), fw = sp > 0.1 ? s.vf / sp : 1, sd = sp > 0.1 ? s.vs / sp : 0;
    const sdir = Math.sign(fw) || 1, amp = (0.5 + 0.38 * rn) * k;
    this.airW += ((s.onGround ? 0 : 1) - this.airW) * Math.min(1, dt * 14); this.stW += (s.stance - this.stW) * Math.min(1, dt * 8);
    if (clipOn) { for (const e of cev) if (s.onGround && this.onStep && !gaitOn) this.onStep(e.side, sp); } else { const nowStep = Math.floor(this.ph / Math.PI); if (nowStep !== this.stepN && !gaitOn) { const side = nowStep % 2 === 0 ? -1 : 1; this.stepN = nowStep; if (s.onGround && this.onStep) this.onStep(side, sp); } }
    // ---- locomotion ----
    const idle = 1 - k, br = Math.sin(this.t * 1.7), sway = Math.sin(this.t * 0.6);
    const bob = -(0.5 - 0.5 * Math.cos(this.ph * 2)) * 0.05 * k * (1 + rn) * (1 - gl);
    const lean = Math.max(-0.1, Math.min(0.24, 0.015 * k + rn * 0.17 + s.leanF * 0.08)) - (s.depth > 0.6 ? 0.05 : 0);   // a capped forward lean: upright at a walk, driving forward at a sprint
    const sway1 = gl > 0.01 && this.gait ? this.gait.sway * gl : 0;   // the weight travels over the standing foot, the pelvis drops a touch on the free side
    set('bpos', sway1 * 0.03 * k, bob - s.landT * 0.2 - Math.min(0.12, s.depth * 0.06) + br * 0.004 * idle, 0);
    set('body', 0, 0, s.leanR * 0.3 + sway * 0.008 * idle);
    // torso counter-motion is small: the pelvis turns a few degrees with the stride and the shoulders answer the other way, the head stays calm
    const snT = gl > 0.01 && this.gait ? this.gait.sn * fw : sn * fw;
    set('hips', 0.0, -snT * (0.07 + 0.05 * rn) * k + sway * 0.03 * idle, sway1 * (0.06 - .025 * rn) * k);
    set('spine', lean + s.landT * 0.12 + br * 0.008 * idle, snT * 0.05 * k, 0);
    set('chest', br * 0.018 * idle, snT * (0.15 + 0.09 * rn) * k, -sway1 * (0.035 + .02 * rn) * k);
    set('head', -lean * 0.9 + Math.sin(this.t * 0.9) * 0.02 * idle, -snT * 0.07 * k + Math.sin(this.t * 0.45) * 0.08 * idle, 0);
    // ---- legs: hip swings the thigh, the knee folds only while the leg swings forward (that is what lifts the foot off the ground), the ankle keeps the foot level ----
    const swing = sn * amp * (Math.abs(fw) > 0.2 ? Math.sign(fw) : 1) * Math.max(0.35, Math.abs(fw)), side = sn * amp * 0.9 * sd, dirS = Math.sign(fw || 1);
    const gait = (c, sg) => {   // c: this leg's cos(phase) already signed for travel direction; sg: +1 right leg, -1 left
      const psi = this.ph + (sg > 0 ? 0 : Math.PI), u = Math.max(0, -dirS * Math.cos(psi + 0.35));   // 0..1 across the forward swing, peak a little before mid-swing
      const lift = Math.pow(u, 1.15), kneeK = (0.95 + 0.8 * rn) * k;
      const th = sg * swing - lift * (0.2 + 0.25 * rn) * k;                   // extra hip flexion during the swing: the thigh comes up, then the foot lands ahead
      const sh = 0.1 * k + lift * kneeK + Math.max(0, dirS * Math.sin(psi)) * 0.12 * k;   // soft knee in stance, big fold in swing
      return [th, sh, -(th + sh) * 0.85 + lift * 0.18 * k];                 // ankle: shin + thigh pitch cancelled so the sole stays near level; toes up as the leg lands
    };
    const gR = gait(cs, 1), gL = gait(cs, -1);
    set('thR', gR[0] + 0.02 - s.landT * 0.3, 0, side * 0.7 - 0.03); set('thL', gL[0] + 0.02 - s.landT * 0.3, 0, side * 0.7 + 0.03);
    set('shR', gR[1] + s.landT * 0.4, 0, 0); set('shL', gL[1] + s.landT * 0.4, 0, 0);
    set('ftR', gR[2] * 0.8, 0, 0); set('ftL', gL[2] * 0.8, 0, 0);
    // the shoulders themselves: each rolls forward with its own arm and drops as it goes back, and both rise a little with a breath, a run or a hard landing (rigimport.js moves the collarbones by it)
    { const u = this.shrug || (this.shrug = { R: [0, 0], L: [0, 0] }), drv = gl > 0.01 && this.gait ? (this.gait.armDrive ?? this.gait.sn) : sn * dirS, e = Math.min(1, dt * 13); for (const [n, sg] of [['R', 1], ['L', -1]]) { u[n][0] += (drv * sg * (.1 + .09 * rn) * k - u[n][0]) * e; u[n][1] += (.05 * rn + br * .02 * idle + Math.abs(drv) * .03 * k + s.landT * -.12 - u[n][1]) * e; } }
    // ---- arms: two weights hanging from a shoulder that is carried about (soma/sway.js). Blocking and the fight stance are laid over them further down. A gun in the hand hangs with its arm
    //      until the aim takes it (weaponpose.js) ----
    const hold = [0, 1].map(i => s.blocking || s.stance > 0.2 || this.gun && isLongGrip(this.gunKind) && (this.aimW || 0) > .5 ? 1 : 0); this.rig = this.rig || [0, 0]; for (let i = 0; i < 2; i++) this.rig[i] += (hold[i] - this.rig[i]) * Math.min(1, dt * 9);
    const hang = s.onGround && !s.crouch && !s.riding && !s.swim ? 1 : 0; this.hangW = (this.hangW ?? 1) + (hang - (this.hangW ?? 1)) * Math.min(1, dt * 10);
    { const S = this.sway || (this.sway = new Sway(RND() * 1000)), gun = this.gun ? this.handedness === 'left' ? 1 : 0 : -1, walks = gl > 0.01 && this.gait ? this.gait.walking : sp > .25, pitch = L[0] + L[BI.hips * 3] + L[BI.spine * 3] + L[BI.chest * 3], roll = L[2] + L[BI.hips * 3 + 2] + L[BI.spine * 3 + 2] + L[BI.chest * 3 + 2];
      /* the stride clock: 0 when the left foot is furthest ahead, which is when the right arm is */
      const clock = !walks ? null : gl > 0.01 && this.gait ? this.gait.phase + .44 : this.ph / (Math.PI * 2) - .25, rate = gl > 0.01 && this.gait ? gaitAt(Math.max(.3, sp)).cad / 2 : sp / stepLen / 2;
      const A2 = S.step(dt, { vf: s.vf, vs: s.vs, yaw: this.root.rotation.y, twist: snT * (.13 + .08 * rn) * k, lift: (gl > 0.01 && this.gait ? this.gait.hipY : this.root.position.y), air: this.airW, load: gun < 0 ? null : gun ? [0, isLongGrip(this.gunKind) ? 1 : .45] : [isLongGrip(this.gunKind) ? 1 : .45, 0] }, clock, rate);
      for (let i = 0; i < 2; i++) { const a = A2[i], sg = i ? 1 : -1, nm = i ? 'L' : 'R'; set('ua' + nm, a.x - pitch, sg * -.1 * Math.max(0, -a.x), sg * a.o - roll * .8); set('la' + nm, -a.e, sg * -.12, 0); } }
    // ---- clips: the real animation replaces the procedural gait pose; the procedural arms stay only where a hand is busy (gun, guard) ----
    if (clipOn) {
      const C = this.cl.pose, w = this.cl.w; this.clipState = w;
      for (let b = 1; b < B.length; b++) {
        const i = b * 3, arm = b >= 6 && b <= 9, hand = arm ? (b <= 7 ? this.rig[0] : this.rig[1]) : 0, kw = 1 - hand;
        // Builder limbs have different bind axes. Keep procedural sagittal
        // swing dominant and attenuate imported sideways rotations in gait.
        const gait = this.model && s.onGround && !s.crouch && !s.act && b >= 6 ? k : 0;
        for (let q = 0; q < 3; q++) {
          const blend = kw * (arm ? 1 - this.hangW : 1) * (1 - gait * (q ? .9 : arm ? .8 : .55)) * (b >= 10 ? 1 - gl : 1 - 0.65 * gl);   // arms that hang are nobody's clip
          L[i + q] = lerp(L[i + q], C[i + q], blend);
        }
      }
      const bp = BI.bpos * 3; L[bp] = lerp(L[bp], sway1 * 0.022 * k, gl); L[bp + 2] *= 1 - gl; L[BI.hips * 3 + 1] = lerp(L[BI.hips * 3 + 1], -snT * (0.07 + 0.05 * rn) * k, gl);   // over planned feet the pelvis stays on its own line: a clip's offset would pull the hips off the feet
      L[bp + 1] = (C[bp + 1] * (s.crouch ? 1 : 1 - gl)) - s.landT * 0.2 - Math.min(0.12, s.depth * 0.06);
      L[BI.spine * 3] += s.leanF * 0.07 + s.landT * 0.12 * (1 - w.land);
    }
    // a hop is a hop: arms and knees go half as far as the clip throws them
    if (clipOn && !s.onGround && !s.act && !s.riding && !s.swim && s.vy > -7) for (const [n, f] of [['uaR', .5], ['uaL', .5], ['thR', .72], ['thL', .72], ['shR', .8], ['shL', .8]]) { const i = BI[n] * 3; L[i] *= f; L[i + 1] *= f; L[i + 2] *= f; }
    // fight stance (arms up, knees soft, bouncing) blends over the walk
    const st = this.stW;
    if (st > 0.001) {
      const bn = Math.sin(this.t * 7.5) * 0.012, add = (b, ax, ay, az, w = st) => { const i = BI[b] * 3; L[i] += ax * w; L[i + 1] += ay * w; L[i + 2] += az * w; }, mix = (b, x, y, z, w = st) => { const i = BI[b] * 3; L[i] = lerp(L[i], x, w); L[i + 1] = lerp(L[i + 1], y, w); L[i + 2] = lerp(L[i + 2], z, w); };
      add('bpos', 0, -0.045 + bn * (1 - k), 0); const sw = Math.sin(this.t * 2.1) * (1 - k); add('spine', 0.03, 0, sw * .025); add('hips', 0, -0.42, 0); add('chest', 0.05, -0.12 + sw * .03, 0); add('head', 0.07, 0.5, 0); add('bpos', sw * .018, 0, 0);
      if (gl < 0.5) { add('thL', -0.32 * (1 - k * 0.6), 0, 0.08); add('thR', 0.2 * (1 - k * 0.6), 0, -0.08); add('shL', 0.45, 0, 0); add('shR', 0.5, 0, 0); }
      const gb = Math.sin(this.t * 7.5 + .8) * .03 + Math.sin(this.t * 3.1) * .03; mix('uaR', GUARD.uaR[0] + gb * .6, GUARD.uaR[1], GUARD.uaR[2], st); mix('laR', GUARD.laR[0] - gb, 0, 0, st); mix('uaL', GUARD.uaL[0] - gb, GUARD.uaL[1], GUARD.uaL[2], st); mix('laL', GUARD.laL[0] + gb * 1.6, 0, 0, st);   // the hands are never still
    }
    // air
    if (this.airW > 0.001 && !clipOn) {
      const w = this.airW, up = s.vy > 0 ? 1 : 0, mix = (b, x, y, z) => { const i = BI[b] * 3; L[i] = lerp(L[i], x, w); L[i + 1] = lerp(L[i + 1], y, w); L[i + 2] = lerp(L[i + 2], z, w); };
      mix('thR', up ? -0.5 : -0.22, 0, -0.08); mix('shR', up ? .8 : 0.4, 0, 0); mix('thL', up ? 0.15 : -0.45, 0, 0.12); mix('shL', up ? 0.5 : 0.35, 0, 0);
      mix('uaR', -0.3, 0, -0.28); mix('uaL', -0.1, 0, 0.28); mix('laR', -0.6, 0, 0); mix('laL', -0.6, 0, 0); mix('spine', up ? 0.1 : 0.04, 0, 0);
      L[BI.bpos * 3 + 1] += (up ? 0.0 : 0.02) * w;
    }
    if (!s.onGround && !s.act && !s.riding && !s.swim) {
      const add = (bone,x,y,z) => { const i=BI[bone]*3; L[i]+=x; L[i+1]+=y; L[i+2]+=z; };
      const fall = Math.min(1, Math.max(0, (-s.vy - 2) / 10));
      add('spine', fall * .18, 0, 0);
      add('thR', -.32 * fall, 0, -.12 * fall);
      add('thL', -.24 * fall, 0, .12 * fall);
      add('shR', .46 * fall, 0, 0); add('shL', .38 * fall, 0, 0);
      if (!this.gun) for (const side of ['R','L']) add('ua'+side, -.25*fall, 0, (side==='R' ? -1 : 1)*fall*.24);
    }
    if (s.riding) {
      const bend=.38+.32*s.landT+(s.crouch ? .38 : 0);
      set('hips',0,1.18,0); set('chest',.09,-.78,s.leanR*.25);
      for (const side of ['L','R']) {
        const sign=side==='L'?1:-1;
        set('th'+side,-bend/2+sign*.09,0,sign*.08);
        set('sh'+side,bend,0,0);
        set('ft'+side,-bend/2-sign*.09,0,-sign*.08);
        set('ua'+side,-.14,0,sign*(.48+.4*Math.abs(s.leanR)));
      }
    }
    // block (smooth hold)
    this.blW += ((s.blocking ? 1 : 0) - this.blW) * Math.min(1, dt * 18);
    // ---- action overlay ----
    const A = s.act ? ACTIONS[s.act] : null; let wEnv = 0; this.actClip = null; const T = this.tgt; T.set(L);
    if (A) {
      const t = s.actT, hold = A.hold || s.actHold, ahead = STRIKES[s.act] && !hold ? Math.min(0.065, t * 0.9) : 0;   // a strike's pose is read slightly ahead, by the lag of the smoothing below: the fist and foot are out when the hit window opens, not after it
      const tt = hold ? Math.min(t, A.keys[A.keys.length - 1][0]) : Math.min(t + ahead, A.dur);
      wEnv = sstep(t / A.fadeIn); if (!hold) wEnv *= 1 - sstep((t - (A.dur - A.fadeOut)) / A.fadeOut);
      let i = 0; const ks = A.keys; while (i < ks.length - 2 && tt > ks[i + 1][0]) i++;
      const t0 = ks[i][0], t1 = ks[i + 1][0], u = t1 > t0 ? sstep((tt - t0) / (t1 - t0)) : 1;
      const AC = clipOn ? actionClip(s.act, t, CLIPS, this.clp || (this.clp = new Float32Array(48))) : null;
      if (AC) { this.actClip = s.act; for (let k = 0; k < 48; k++) T[k] = lerp(L[k], AC[k], wEnv); }   // a real clip drives the whole body for this action (sit, front hit reaction)
      else for (const b in A.tracks) { const tr = A.tracks[b], bi = BI[b] * 3, c = tr[i], d = tr[i + 1], n = b === 'bpos' ? 3 : 3;
        for (let q = 0; q < n; q++) { const lv = L[bi + q], v0 = c ? c[q] : lv, v1 = d ? d[q] : lv, v = lerp(v0, v1, u); T[bi + q] = lerp(lv, v, wEnv); } }
      this.actW = wEnv;
    } else this.actW += (0 - this.actW) * Math.min(1, dt * 12);
    // block pose over everything except strong actions
    if (this.blW > 0.001) { const bw = this.blW * (1 - wEnv * 0.9), BL = ACTIONS.block.keys[1][1]; for (const b in BL) { const bi = BI[b] * 3; for (let q = 0; q < 3; q++) T[bi + q] = lerp(T[bi + q], BL[b][q], bw); } }
    const strike = s.act && STRIKES[s.act];
    if (this.reach != null && strike && strike.limb.startsWith('hand')) {
      const side = strike.side;
      const load = wEnv * Math.sin(Math.PI * Math.min(1, s.actT / A.dur));
      const elbow = BI['la' + side] * 3;
      T[elbow] = Math.min(0, T[elbow] + load * (.23 * this.reach + .07 * this.plant));
      T[BI.chest * 3 + 1] += load * (.10 * this.plant + (side === 'R' ? -.09 : .09) * this.reach);
      T[BI.spine * 3] += load * .07 * this.reach;
    }
    // this swing's own character (moves.js vary): how far the hips turn, how much the body leans in, where the limb travels, and the height it is aimed at
    if (strike && this.style) {
      const y = this.style, w = wEnv, sd = strike.side === 'R' ? 1 : -1, foot = strike.limb.startsWith('foot');
      T[BI.hips * 3 + 1] = lerp(T[BI.hips * 3 + 1], T[BI.hips * 3 + 1] * y.hip, w); T[BI.chest * 3 + 1] = lerp(T[BI.chest * 3 + 1], T[BI.chest * 3 + 1] * (2 - y.hip), w * .6);
      T[BI.spine * 3] += y.lean * w; T[BI.bpos * 3 + 1] += y.dip * w; T[BI.head * 3 + 1] += y.head * w;
      const limb = BI[(foot ? 'th' : 'ua') + strike.side] * 3; T[limb] += (y.arm * (foot ? .6 : 1) - (y.pitch || 0)) * w; T[limb + 2] += -sd * y.wide * w * (foot ? .5 : 1);
    }
    if (this.pickup && this.pickup.age < .42 && (s.act === 'carry1' || s.act === 'carry2')) {
      const w=Math.sin(this.pickup.age/.42*Math.PI);
      T[BI.chest*3+1]+=this.pickup.side*.32*w;
      T[BI.spine*3]+=Math.min(.32,Math.max(0,1-this.pickup.height)*.32)*w;
      T[BI.laR*3]+=.35*w;
    }
    if (s.onGround && !s.act && !s.riding) {
      const roll = 1 - .48 * k * (1 - rn);
      T[3] *= roll;
      for (const name of ['body','hips','spine','chest']) T[BI[name]*3+2] *= roll;
    }
    if (s.swim) {   // front crawl with the shoulders rolling into each reach and a breath every other stroke; standing in deep water you scull and tread; under it, both arms sweep and the legs follow
      const reach = Math.min(1, sp / 1.5), down = Math.min(1, (s.dive || 0) * 1.6), W = s.swim, set = (bone, axis, v) => { const i = BI[bone] * 3 + axis; T[i] = lerp(T[i], v, W); }, S = Math.sin, C = Math.cos;
      this.strokeT = (this.strokeT || 0) + dt * (down > .5 ? 2.6 + sp * .6 : sp > 2 ? 5.4 : 2.6 + sp * .8); const p = this.strokeT, pull = .5 + .5 * S(p), glide = pull * pull;
      for (const [k, g] of [['R', 1], ['L', -1]]) {
        const q = p + (g < 0 ? Math.PI : 0), crawl = [-.55 - reach * (.85 + 1.3 * S(q)), -g * (.5 + .55 * Math.max(0, C(q)) + .12 * reach), -.3 - .95 * Math.max(0, C(q)) - .25 * Math.max(0, -C(q))], tread = [-.75 + .14 * S(p * 1.3), -g * (.75 + .38 * C(p * 1.3)), -.7 - .2 * S(p * 1.3)], under = [-.35 - 2.5 * glide, -g * (.22 + .95 * Math.max(0, -C(p)) * (1 - glide * .6)), -.2 - .7 * Math.max(0, C(p))];
        const at = n => lerp(lerp(tread[n], crawl[n], reach), under[n], down); set('ua' + k, 0, at(0)); set('ua' + k, 2, at(1)); set('la' + k, 0, at(2));
        const f = p * 3 + (g < 0 ? Math.PI : 0), egg = p * 1.7 + (g < 0 ? Math.PI : 0), kick = lerp(lerp(-.55 + .3 * S(egg), .24 * S(f), reach), .32 * S(p + 1) - .1, down), knee = lerp(lerp(.95 + .5 * C(egg), .22 + .24 * Math.max(0, C(f)), reach), .35 + .4 * Math.max(0, C(p + 1)), down); set('th' + k, 0, kick); set('th' + k, 2, -g * lerp(.28, .04, Math.max(reach, down))); set('sh' + k, 0, knee);
      }
      const roll = reach * (1 - down); set('chest', 1, roll * .34 * S(p)); set('hips', 1, roll * .16 * S(p - .4)); set('spine', 0, .05 * S(p * 2) * down); const air = Math.max(0, S(p * .5 - .6)) ** 6 * roll; set('head', 1, -air * .95); T[BI.head * 3] -= .7 * W * lerp(1, .45, down);
    }
    // ---- natural motion: balance, inertia, stumble (shared by player and NPCs) ----
    if (this.motion) { if (s.prof) this.motion.profile(s.prof); this.motion.apply(dt, s, T, BI, this.vel, this.actW); }
    // ---- upright posture: whatever the layers above summed up, the trunk never folds past a natural range outside an authored action (strike, fall, get-up, sit) ----
    { const free = 1 - wEnv, cap = (b, lo, hi) => { const i = BI[b] * 3, v = T[i]; T[i] = lerp(Math.max(lo, Math.min(hi, v)), v, 1 - free); };
      if (free > 0.001) { cap('spine', -0.14, 0.16); cap('chest', -0.12, 0.12); cap('hips', -0.12, 0.12); cap('head', -0.3, 0.3); } }
    // ---- critically damped smoothing, then pose the bones ----
    const stT = A ? lerp(0.085, A.snap, wEnv) : lerp(0.085, 0.06, this.blW);
    /* a swinging arm has its own weight already: smoothing it again made it late and stiff. What is posed (a strike, a guard) keeps the old smoothing */
    const posed = Math.max(wEnv, this.blW, Math.min(1, st * 2), 1 - this.hangW, this.actW); this.posedA = Math.max(posed, (this.posedA || 0) * Math.exp(-dt * 7)); const stA = lerp(.022, stT, this.posedA), omA = 2 / stA, xA = omA * dt, exA = 1 / (1 + xA + 0.48 * xA * xA + 0.235 * xA * xA * xA);
    const om = 2 / stT, x = om * dt, ex = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), cur = this.cur, vel = this.vel;
    for (let i = 0; i < T.length; i++) {
      const bone = (i / 3) | 0, arm = bone >= 6 && bone <= 9, O = arm ? omA : om, E = arm ? exA : ex; let ch = cur[i] - T[i]; if (bone !== 1) ch = wrap(ch); const tp = (vel[i] + O * ch) * dt; vel[i] = (vel[i] - O * tp) * E; cur[i] = T[i] + (ch + tp) * E;
    }
    for (let i = 0; i < T.length; i++) if (!(Number.isFinite(cur[i]) && Number.isFinite(vel[i]))) { this.reset(); break; }   // never keep a NaN pose: it would stay NaN forever (bones, matrices, culling) and the figure would vanish
    const N = this.nodes; for (let b = 0; b < B.length; b++) { const i = b * 3; if (b === 0) this.body.rotation.set(cur[i], cur[i + 1], cur[i + 2]); else if (b === 1) this.body.position.set(cur[i + 0], 0.96 + cur[i + 1], cur[i + 2]); else N[b].rotation.set(cur[i], cur[i + 1], cur[i + 2]); }
    // ---- procedural gait: the planner owns the legs while the character walks, stands or turns on the ground (soma/gait.js) ----
    this.gaitLegW = 0;
    if (gaitOn) {
      const rs = this.root.scale.x, GM = this.legGeom, G = { L1: GM.L1 * rs, L2: GM.L2 * rs, ankle: GM.ankle * rs, hipX: GM.hipX * rs, hipY: GM.hipY * rs }, gt = this.gait || (this.gait = new Gait());
      if (!gt.onStep) gt.onStep = (side, sp) => { if (this.onStep) this.onStep(side, sp); };
      const legAct = A && (A.tracks.thL || A.tracks.thR || A.tracks.shL || A.tracks.shR) ? wEnv : 0, wLeg = this.gaitW * (1 - legAct);
      this.root.updateMatrixWorld(true);
      const hsE = GM.hipY / BLOCK_LEG.hipY, extra = Math.max(0, -cur[BI.bpos * 3 + 1] + (this.model ? 0 : 0)) * hsE * rs;
      if (legAct > 0.4) gt.reset();
      // The planner already supplies the stride. Only carry authored squash into its pelvis target.
      const drop = s.speed > .25 && !s.crouch && !s.act ? Math.min(extra, s.landT * .2 * rs) : extra;
      gt.update(this, dt, s, G, s.ground, this.root.position.y + GM.hipY * rs, drop);
      { const y = this.body.position.y; setBlockPelvis(this, gt.hipY); if (/^getup/.test(s.act || '')) this.body.position.y = y + (this.body.position.y - y) * wLeg; }   /* somebody on the ground is not standing yet: lifting their hips to walking height at once threw them into the air */ solveBlock(this, gt, G, wLeg); this.gaitLegW = wLeg;
      for (let b = 10; b < 16; b++) { const n = N[b], i = b * 3; cur[i] = n.rotation.x; cur[i + 1] = n.rotation.y; cur[i + 2] = n.rotation.z; vel[i] = vel[i + 1] = vel[i + 2] = 0; }
    } else if (this.gait) this.gait.live = false;
    // ---- an authored pose bends the knees, which lifts the feet: put the lowest one (or, sliding, the hip) back on the floor ----
    { const on = s.onGround && A && !A.air && (STRIKES[s.act] && !STRIKES[s.act].air || /^(hit|slide|dodge)/.test(s.act)) ? wEnv : 0; let want = 0;
      if (on > 0.01) {
        const rs = this.root.scale.x, y0 = this.root.position.y, ey = o => { o.updateWorldMatrix(true, false); return o.matrixWorld.elements[13] - y0; }, ank = (this.legGeom ? this.legGeom.ankle : 0.09) * rs;
        want = Math.min(ey(this.legR.end), ey(this.legL.end)) - ank; if (s.act === 'slide') want = Math.min(want, ey(this.hips) - 0.13 * rs); if (s.act === 'dodge') want = Math.max(-0.45, Math.min(0.9, Math.min(want, ey(this.hips) - 0.14 * rs, ey(this.chest) - 0.13 * rs, ey(this.headG) - 0.13 * rs) + (this.model ? 0.12 : 0))) / rs;   // a roll goes over whatever part of you is lowest
        else want = Math.max(-0.2, Math.min(0.45, want)) * on / rs;
      }
      this.plantY = (this.plantY || 0) + (want - (this.plantY || 0)) * Math.min(1, dt * (s.act === 'dodge' ? 75 : 30)); if (Math.abs(this.plantY) > 1e-4) this.body.position.y -= this.plantY; }
    poseWeapon(this, dt, s);
    // behind a wheel: back against the seat, chin level, feet out to the pedals. Everything else about sitting stays as it was
    if (s.drive) { const k = s.drive.w ?? 1, to = (o, x, y = 0, z = 0) => { o.rotation.x += (x - o.rotation.x) * k; o.rotation.y += (y - o.rotation.y) * k; o.rotation.z += (z - o.rotation.z) * k; }, lean = s.drive.lean || 0; to(this.body, 0); to(this.hips, -.16); to(this.spine, -.05, 0, lean * .5); to(this.chest, .03, 0, lean * .5); to(this.headG, .16, s.drive.look || 0, -lean * .6);
      for (const [L, z] of [[this.legR, -.05], [this.legL, .05]]) { to(L.up, -1.3, 0, z); to(L.lo, .98); to(L.end, .22); } }
    // hands on a ledge, a wall or a rail: s.hands = { w, R, L } in scene metres
    { const h = s.hands, hw = h ? h.w : 0; this.carryGrips = !this.gun && h?.carry || null; this.foodHold=!this.gun&&s.foodHold||null; this.foodTrayW=(this.foodTrayW||0)+((this.foodHold==='tray'?1:0)-(this.foodTrayW||0))*(1-Math.exp(-dt*14)); this.handW = h ? hw : (this.handW || 0) * Math.exp(-14 * dt); if (h && !this.gun) { if (h.R) reachTo(this, this.armR, h.R, hw); if (h.L) reachTo(this, this.armL, h.L, hw); } }
    // Preserve the original relaxed source pose (including its endpoint check).
    // Only a deep crossing is corrected after the final pose; a fitted rig
    // does it once on its actual bones, never twice on source and target.
    this.freeArmSwing=!!(s.onGround&&!s.riding&&!s.swim&&!s.crouch&&!s.drive&&!s.act&&!s.blocking&&!this.gun&&!this.poser&&s.depth<.6&&s.stance<.05&&this.actW<.02&&this.handW<.02&&(s.hands?.w||0)<.02&&!this.carryGrips);
    if (!this.gun || (this.aimW || 0) < 0.002) armsAvoidTorso(this);
    void prevPh;
    /* looking at somebody without turning the body: the head goes first and the chest follows a little */
    { const g = this.glance || 0; if (g || this.glanceW) { this.glanceW = (this.glanceW || 0) + (g - (this.glanceW || 0)) * Math.min(1, dt * 6); if (!g && Math.abs(this.glanceW) < .004) this.glanceW = 0; if (!this.poser) { this.headG.rotation.y += this.glanceW * .75; this.chest.rotation.y += this.glanceW * .22; } } }
    if (this.poser) { this.gaitLegW = 0; if (this.gait) this.gait.live = false; this.poser(this, dt); }   // sitting, dancing, working: somebody else holds the limbs (the streamed world's rig.js)
    if(this.freeArmSwing&&!this.model?.rigged){
      const guard=this.walkArmClearance||(this.walkArmClearance=blockWalkArms(this));guard.prepare();
      guard.apply(this.armR,this.root,-1);guard.apply(this.armL,this.root,1);
    }
    if (this.model&&!s.deferModelSync) this.model.sync();
  }
}
