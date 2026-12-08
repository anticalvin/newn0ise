// MMA data: the game owns rules, content and tuning; Core owns input, rig, camera, audio, persistence. Everything a designer would tweak is here and
// editable live with {"cmd":"mma.tune","path":"moves.jab.dmg","value":5}. Units: metres, seconds, one fixed 60 Hz simulation step.
export const DT = 1 / 60;
export const BTN = { SQ: 1, TR: 2, CR: 4, CI: 8, MOD: 16, GUARD: 32 };
export const BTN_NAMES = { SQ: 'Square (jab)', TR: 'Triangle (cross)', CR: 'Cross (teep)', CI: 'Circle (round kick)', MOD: 'Modifier (variations)', GUARD: 'Guard' };

// A move: anim = authored clip in Core's Character rig (src/core/character.js ACTIONS) and its length; the sim plays the clip at dur/anim.dur so the
// pose and the contact window stay locked together. start/active/dur in seconds. reach = distance from the fighter's centre to the striking point,
// r = contact sphere radius, dmg = clean damage, stam = stamina cost, stun/gstun = hit-stun / guard-stun, push = knockback speed, lunge = forward step
// spread over the start-up (bounded, never a teleport), cancel = fraction of the move after which the next buffered move may begin.
const mv = (name, anim, animDur, o) => ({ name, anim, animDur, reach: 1, r: 0.22, push: 1.2, lunge: 0.1, cancel: 0.72, level: 'high', ...o });
export const MOVES = {
  jab:      mv('Jab',        'jab',   0.34, { dur: 0.34, start: 0.11, active: 0.06, reach: 0.95, dmg: 4,  stam: 3,  stun: 0.22, gstun: 0.12, push: 0.9, lunge: 0.10 }),
  cross:    mv('Cross',      'cross', 0.40, { dur: 0.40, start: 0.12, active: 0.08, reach: 1.00, dmg: 8,  stam: 5,  stun: 0.30, gstun: 0.16, push: 1.6, lunge: 0.16 }),
  hook:     mv('Hook',       'hook',  0.50, { dur: 0.50, start: 0.18, active: 0.08, reach: 0.88, dmg: 7,  stam: 6,  stun: 0.32, gstun: 0.20, push: 1.3, lunge: 0.12, r: 0.26 }),
  overhand: mv('Overhand',   'cross', 0.40, { dur: 0.62, start: 0.28, active: 0.08, reach: 1.08, dmg: 13, stam: 9,  stun: 0.46, gstun: 0.30, push: 2.4, lunge: 0.26, breaks: 1.6 }),
  teep:     mv('Teep',       'front', 0.46, { dur: 0.46, start: 0.16, active: 0.09, reach: 1.38, dmg: 5,  stam: 5,  stun: 0.20, gstun: 0.14, push: 3.2, lunge: 0.04, level: 'mid' }),
  low:      mv('Low kick',   'round', 0.62, { dur: 0.56, start: 0.21, active: 0.09, reach: 1.22, dmg: 6,  stam: 6,  stun: 0.24, gstun: 0.16, push: 1.0, lunge: 0.10, level: 'low', slow: 0.35 }),
  round:    mv('Round kick', 'round', 0.62, { dur: 0.62, start: 0.22, active: 0.10, reach: 1.26, dmg: 10, stam: 8,  stun: 0.36, gstun: 0.24, push: 2.0, lunge: 0.14, level: 'mid' }),
  head:     mv('Head kick',  'round', 0.62, { dur: 0.80, start: 0.34, active: 0.08, reach: 1.30, dmg: 16, stam: 12, stun: 0.55, gstun: 0.34, push: 2.8, lunge: 0.16, breaks: 1.4 }),
};
// button + modifier -> move
export const MAP = { [BTN.SQ]: 'jab', [BTN.TR]: 'cross', [BTN.CR]: 'teep', [BTN.CI]: 'round', [BTN.SQ | BTN.MOD]: 'hook', [BTN.TR | BTN.MOD]: 'overhand', [BTN.CR | BTN.MOD]: 'low', [BTN.CI | BTN.MOD]: 'head' };

export const TUNING = {
  round: 120,              // seconds
  cage: 4.0,               // octagon apothem (m)
  bodyR: 0.30,             // hurt radius
  sepR: 0.66,              // min centre distance between fighters
  walk: 2.2, back: 1.7, side: 2.0, guardMove: 0.45, accel: 16, turn: 8, turnAtk: 2.5,
  buffer: 0.14,            // input buffer: a press this long before a move can begin is remembered
  hp: 100, stamina: 100, regen: 11, regenGuard: 5, regenIdleDelay: 0.35, tired: 0.2,   // below this stamina fraction moves start slower and hit softer
  tiredSlow: 1.3, tiredDmg: 0.75,
  guardUp: 0.05, guardArc: 1.31,   // seconds to raise the guard; half-angle (rad) in front that the guard covers
  chip: 0.12, guardDrain: 0.9, breakStun: 0.7,
  hitstopClean: 5, hitstopGuard: 3,   // ticks both fighters freeze for
  stagger: 10,             // a clean hit this big (dmg) or a guard break staggers: bounded stumble then recovery
  staggerTime: 0.45, ko: 0,
  startGap: 2.6,
};
export const AI = {
  easy:   { react: 0.32, aggr: 0.35, guard: 0.35, acc: 0.6, name: 'Easy' },
  normal: { react: 0.20, aggr: 0.55, guard: 0.55, acc: 0.8, name: 'Normal' },
  hard:   { react: 0.12, aggr: 0.75, guard: 0.75, acc: 0.92, name: 'Hard' },
};
export const IDS = { player: 'mma.fighter.player', rival: 'mma.fighter.rival', cage: 'mma.cage.1', scene: 'mma.scene.cage' };
export const DEFAULT_KEYS = { f: ['arrowup'], b: ['arrowdown'], l: ['arrowleft'], r: ['arrowright'] };
// action -> keyboard keys (lower case). Move is a stick: W/A/S/D. Remappable with mma.bind or the Controls panel.
export const KEYS = { up: ['w', 'arrowup'], down: ['s', 'arrowdown'], left: ['a', 'arrowleft'], right: ['d', 'arrowright'], SQ: ['u'], TR: ['i'], CR: ['j'], CI: ['k'], MOD: ['shift', 'l'], GUARD: [' ', 'o'], pause: ['escape', 'p'], rematch: ['r', 'enter'] };
// standard gamepad mapping: 0 Cross, 1 Circle, 2 Square, 3 Triangle, 4 L1, 5 R1, 6 L2, 7 R2
export const PAD = { SQ: 2, TR: 3, CR: 0, CI: 1, MOD: 5, GUARD: 4, pause: 9, rematch: 0 };
