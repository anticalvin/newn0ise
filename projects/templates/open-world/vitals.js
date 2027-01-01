// What a shot means for the body it lands in. The head and the heart end it there and then ('chest' is the heart, 'ribs' the rest of the chest). Anywhere else is an injury: they go down, or limp, or drop what they hold, and they are still alive.
// Pure (tools/vitals-test.mjs). Heights are metres above the feet of somebody standing, for a person 1.75 m tall; `side` is metres to their left of the middle.
export function zoneAt(h, side = 0, tall = 1.75) {
  const y = h / tall, a = Math.abs(side), s = side >= 0 ? 'L' : 'R';
  if (y > .845) return a < .19 ? 'head' : null; if (y > .6) return a < .2 ? (side > -.07 && side < .13 && y > .66 && y < .81 ? 'chest' : 'ribs') : a < .36 ? 'arm' + s : null;
  if (y > .5) return a < .21 ? 'belly' : a < .37 ? 'forearm' + s : null; if (y > .42) return a < .23 ? 'hips' : a < .37 ? 'forearm' + s : null;
  return a < .28 && y > -.05 ? (y > .24 ? 'leg' : 'shin') + s : null;
}
/* parts of the articulated body (soma/rig.js) as the same zones, for somebody who is already falling or lying down */
export const PART = { head: 'head', torso: 'chest', pelvis: 'hips', upperArmL: 'armL', upperArmR: 'armR', forearmL: 'forearmL', forearmR: 'forearmR', thighL: 'legL', thighR: 'legR', shinL: 'shinL', shinR: 'shinR', footL: 'shinL', footR: 'shinR' };
export const vital = z => z === 'head' || z === 'chest';
/* what happens: end | the way they are hurt (leg, arm, body) with how long they stay down and what it costs. A vest takes `vest` rounds in the chest before one goes through. */
export function verdict(zone, dmg, { hurt = null, vest = 0, rnd = Math.random } = {}) {
  if (!zone) return null; if (zone === 'head') return { end: true, dmg: 999 };
  if (zone === 'chest') return vest > 0 ? { end: false, vest: vest - 1, how: null, fell: .35, down: 1, dmg: dmg * .2 } : { end: true, dmg: 999 };
  if (zone === 'ribs') return vest > 0 ? { end: false, vest: vest - 1, how: null, fell: .3, down: 1, dmg: dmg * .2 } : { end: false, how: 'body', fell: hurt === 'body' ? .8 : .34, down: 4 + rnd() * 6, dmg: dmg * 2.1 };   // not the heart: it knocks them about, and two or three of them are enough
  if (/^(leg|shin)/.test(zone)) return { end: false, how: 'leg', fell: hurt === 'leg' ? 1 : .86, down: 2.5 + rnd() * 5, dmg: dmg * .55 };
  if (/^(arm|forearm)/.test(zone)) return { end: false, how: 'arm', fell: .12 + dmg / 240, down: 1.5 + rnd() * 2, dmg: dmg * .45, drop: true };
  return { end: hurt === 'body', how: 'body', fell: 1, down: 12 + rnd() * 16, dmg: dmg * 1.15 };   // the belly and the hips: down for a good while. A second one there is the last.
}
/* how somebody walks afterwards: share of their own speed, and how much they rock from side to side */
export const gait = how => how === 'leg' ? { k: .42, rock: .5, run: false } : how === 'body' ? { k: .34, rock: .22, run: false } : how === 'arm' ? { k: .9, rock: 0, run: true } : { k: 1, rock: 0, run: true };
