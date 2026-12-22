// Live-tunable constants. Every value here is read each frame/step by actor.js, camera.js, combat.js, so sliders in the Tune panel take effect instantly.
// SCHEMA drives the panel: [key, label, min, max, step]. Defaults are the shipped feel.
import { LOCO } from './locomotion.js';
export const TUNE = {
  walk: LOCO.walk, jog: LOCO.jog, run: LOCO.run, foeWalk: LOCO.foeWalk, foeRun: LOCO.foeRun, accel: 26, decel: 30, airAccel: 11, dodgeSpeed: 9.5,   // gait speeds live in locomotion.js, shared with First Light; Core starts and stops with more weight
  jump: LOCO.jump, gUp: LOCO.gUp, gCut: LOCO.gCut, gDown: LOCO.gDown, coyote: LOCO.coyote, jbuf: LOCO.jbuf,
  dmg: 1, foeDmg: 1, kb: 1, hitstop: 1, slowmo: 1, ai: 1, god: 0, timeScale: 1,
  carPower: 1, carGrip: 1, carRear: 1, carBrake: 1, carStiff: 1, carDamp: 1, carSteer: 1, carTurnIn: 2.3, carAssist: 0.35, carAbs: 1, carTc: 0.75, crashRoll: 0.35,
  camFollow: 0.09, camFollowY: 0.2, camRot: 28, camZoom: 9, fov: 58, shake: 1,
};
export const DEFAULTS = { ...TUNE };
export const SCHEMA = {
  'Locomotion': [['walk', 'Walk speed', 1, 5, 0.05], ['jog', 'Jog speed', 2, 6, 0.05], ['run', 'Sprint speed', 3, 10, 0.05], ['accel', 'Acceleration', 8, 80, 1], ['decel', 'Deceleration', 8, 80, 1], ['airAccel', 'Air control', 0, 30, 0.5], ['dodgeSpeed', 'Dodge speed', 4, 18, 0.1]],
  'Jump': [['jump', 'Jump speed', 4, 12, 0.1], ['gUp', 'Gravity (held)', 8, 40, 1], ['gCut', 'Gravity (released)', 12, 70, 1], ['gDown', 'Gravity (falling)', 12, 60, 1], ['coyote', 'Coyote time', 0, 0.3, 0.01], ['jbuf', 'Jump buffer', 0, 0.3, 0.01]],
  'Combat feel': [['dmg', 'Your damage ×', 0.2, 4, 0.05], ['foeDmg', 'Enemy damage ×', 0, 4, 0.05], ['kb', 'Knockback ×', 0, 3, 0.05], ['hitstop', 'Hit-stop ×', 0, 3, 0.05], ['slowmo', 'Parry slow-mo ×', 0, 2, 0.05]],
  'Camera': [['camFollow', 'Follow lag (s)', 0.01, 0.4, 0.01], ['camFollowY', 'Vertical lag (s)', 0.01, 0.6, 0.01], ['camRot', 'Orbit smoothing', 4, 60, 1], ['camZoom', 'Zoom smoothing', 2, 30, 0.5], ['fov', 'Field of view', 35, 90, 1], ['shake', 'Shake ×', 0, 3, 0.05]],
  'Vehicle': [['carPower', 'Engine power ×', 0.3, 3, 0.05], ['carGrip', 'Tyre grip ×', 0.3, 2, 0.05], ['carRear', 'Rear grip ×', 0.5, 1.5, 0.02], ['carBrake', 'Brake force ×', 0.3, 2, 0.05], ['carStiff', 'Suspension stiffness ×', 0.4, 2.5, 0.05], ['carDamp', 'Suspension damping ×', 0.3, 3, 0.05], ['carSteer', 'Steering angle ×', 0.5, 1.5, 0.02], ['carTurnIn', 'Steering speed', 0.8, 6, 0.1], ['carAssist', 'Stability assist', 0, 1, 0.05], ['carAbs', 'ABS (0 off, 1 on)', 0, 1, 1], ['carTc', 'Traction control', 0, 1, 0.05], ['crashRoll', 'Crash roll ×', 0, 3, 0.1]],
  'World': [['timeScale', 'Time scale', 0.1, 1.5, 0.05]],
};
