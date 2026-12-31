import { SCHEMA, DEFAULTS } from './tune.js';

export const fields = [...SCHEMA.Locomotion, ...SCHEMA.Jump];
export const styles = {
  Balanced: {},
  Parkour: { jog:4.6, run:8.4, accel:46, decel:52, airAccel:19, jump:8.6, coyote:.16, jbuf:.18 },
  Tactical: { walk:1.35, jog:2.8, run:5.4, accel:21, decel:37, airAccel:5, jump:6, dodgeSpeed:7 },
  Arcade: { jog:5, run:10, accel:72, decel:76, airAccel:28, jump:10, gDown:38, dodgeSpeed:14 },
  Lunar: { jog:3, run:6, accel:16, decel:13, airAccel:6, jump:7, gUp:9, gCut:16, gDown:13 }
};

// Materialize every field so local Tune preferences cannot alter an authored profile.
export function movement(value) {
  return Object.fromEntries(fields.map(([key,,min,max]) => [key,
    Number.isFinite(value?.[key]) ? Math.min(max, Math.max(min,value[key])) : DEFAULTS[key]
  ]));
}
