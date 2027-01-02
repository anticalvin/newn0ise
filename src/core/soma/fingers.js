// Per-finger hand pose: every finger of each hand has its own curl (three joints) and spread, chasing its own target with its own spring, so a hand closes the way a hand does
// (index and thumb lead, little finger trails) and grips, fists and the relaxed hand blend into each other without a pop.
//   relaxed : loosely curled, a little more toward the little finger, thumb resting beside the index, fingers nearly together (never splayed)
//   fist    : guard / punching, thumb folded over the fingers
//   grip    : the weapon hand; the trigger finger lies along the trigger guard and squeezes on a shot (ch.trig), the other fingers wrap the grip
//   support : the off hand around the fore-end (long guns) or over the weapon hand (pistols)
// Finger indices follow MakeHuman: 1 thumb, 2 index, 3 middle, 4 ring, 5 pinky; joints 1..3 from the knuckle out. Angles are radians of curl about the hand's across axis.
const POSE = {
  tray: { c: [[0.04, 0.08, 0.05], [0.02, 0.04, 0.03], [0.02, 0.04, 0.03], [0.03, 0.05, 0.03], [0.04, 0.06, 0.04]], s: [0.03, -0.015, 0, 0.015, 0.03] },
  food: { c: [[.26,.25,.18],[.63,.70,.36],[.68,.76,.39],[.70,.78,.39],[.69,.74,.36]], s:[.02,-.02,0,.02,.04] },
  smallFood: { c: [[.30,.30,.24],[.72,.83,.46],[.78,.88,.47],[.82,.90,.50],[.82,.88,.48]], s:[0,-.01,0,.02,.04] },
  relaxed: { c: [[0.12, 0.22, 0.18], [0.28, 0.36, 0.24], [0.4, 0.46, 0.28], [0.52, 0.52, 0.32], [0.62, 0.58, 0.36]], s: [0.0, -0.02, 0, 0.03, 0.07] },
  fist:    { c: [[0.35, 0.55, 0.45], [1.25, 1.45, 0.95], [1.3, 1.5, 0.95], [1.3, 1.5, 0.95], [1.25, 1.45, 0.9]], s: [0, 0, 0, 0, 0] },
  // The MakeHuman bind fingers already have curvature. A full 210°
  // additional curl pushes the distal skin through the palm. These bounds
  // are for unarmed fitted-hand fists only; armed grip targets are unchanged.
  unarmedFist: { c: [[.18,.40,.27],[.48,.78,.18],[.48,.78,.18],[.48,.78,.18],[.48,.78,.18]], s:[-.62,0,0,0,0] },
  grip:    { c: [[0.3, 0.38, 0.3], [0.5, 0.62, 0.3], [0.95, 1.25, 0.85], [1.0, 1.3, 0.88], [1.0, 1.25, 0.85]], s: [0, 0.02, 0, 0, 0.02] },
  support: { c: [[0.22, 0.3, 0.25], [0.85, 1.05, 0.7], [0.9, 1.15, 0.75], [0.9, 1.15, 0.75], [0.85, 1.05, 0.7]], s: [0, 0, 0, 0, 0] },
  fore:    { c: [[0.28, 0.35, 0.3], [0.8, 0.95, 0.65], [0.85, 1.0, 0.7], [0.85, 1.0, 0.7], [0.8, 0.95, 0.65]], s: [0, 0, 0, 0, 0] },
  trigger: [0.22, 0.3, 0.12],   // extra curl of the index finger on a squeeze
};
const sstep = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const RATE = [15, 16, 14, 12.5, 11];   // thumb/index lead, ring and little finger trail
const mix = (a, b, t) => a + (b - a) * t;

/** Advance the hand `side` ('R' | 'L') of character `ch` by dt and return { curl: Float32Array(15) [finger*3 + joint], spread: Float32Array(5) }. */
export function fingerStep(ch, side, dt) {
  const st = (ch.fing || (ch.fing = {}))[side] || (ch.fing[side] = { curl: Float32Array.from([].concat(...POSE.relaxed.c)), spread: Float32Array.from(POSE.relaxed.s), tgtC: new Float32Array(15), tgtS: new Float32Array(5), t: Math.random() * 10 });
  const i = side === 'R' ? 0 : 1, hold = Math.max(0, Math.min(1, ch.rig ? ch.rig[i] || 0 : 0)), main = (ch.handedness === 'right') === (side === 'R'), gun = ch.gun, aim = ch.aimW || 0;
  const long = gun && /rifle|shotgun|repeater|smg/.test(ch.gunKind || '');
  const gripW = gun ? (main ? 1 : sstep(Math.min(aim, ch.supW ?? 1) * 1.4 - 0.1)) : 0, fistW = gun && main ? 0 : sstep(hold * 1.2 - 0.1) * (1 - gripW), gripP = main ? POSE.grip : long ? POSE.fore : POSE.support;
  // A flat object rests on the two open palms. Curling the relaxed fingers
  // up through its closed lid is not a grip. Only this civilian support pose
  // takes the fingers out of the ordinary animation.
  if (ch.carryGrips?.[side]?.w > .01) {
    for (let f=0; f<5; f++) { const k=1-Math.exp(-dt*24);
      for(let j=0;j<3;j++) st.curl[f*3+j] += (POSE.tray.c[f][j]-st.curl[f*3+j])*k;
      st.spread[f]+=(POSE.tray.s[f]-st.spread[f])*k;
    } return st;
  }
  // Ordinary food only, never the weapon, laptop or support-grip branches.
  if(side==='R'&&!gun&&ch.foodHold){
    const P=ch.foodHold==='tray'?POSE.tray:ch.foodHold==='small'?POSE.smallFood:POSE.food,k=1-Math.exp(-dt*18);
    for(let f=0;f<5;f++){for(let j=0;j<3;j++)st.curl[f*3+j]+=(P.c[f][j]-st.curl[f*3+j])*k;st.spread[f]+=(P.s[f]-st.spread[f])*k;}return st;
  }
  st.t += dt;
  for (let f = 0; f < 5; f++) {
    for (let j = 0; j < 3; j++) {
      let v = mix(POSE.relaxed.c[f][j], (gun?POSE.fist:POSE.unarmedFist).c[f][j], fistW); v = mix(v, gripP.c[f][j], gripW);
      if (main && gun && f === 1) v += POSE.trigger[j] * Math.min(1, ch.trig || 0) * gripW;
      // a hand at rest is never still: tiny slow drift per finger
      v += Math.sin(st.t * (0.6 + f * 0.11) + f * 1.7 + (side === 'R' ? 0 : 2)) * 0.025 * (1 - gripW - fistW);
      st.tgtC[f * 3 + j] = v;
    }
    let sp = mix(POSE.relaxed.s[f], (gun?POSE.fist:POSE.unarmedFist).s[f], fistW); sp = mix(sp, gripP.s[f], gripW); st.tgtS[f] = sp;
    const k = 1 - Math.exp(-dt * RATE[f] * (gripW + fistW > 0.5 ? 1 : 0.55));
    for (let j = 0; j < 3; j++) st.curl[f * 3 + j] += (st.tgtC[f * 3 + j] - st.curl[f * 3 + j]) * k;
    st.spread[f] += (st.tgtS[f] - st.spread[f]) * k;
  }
  return st;
}
