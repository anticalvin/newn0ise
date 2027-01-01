import { test } from 'node:test'; import assert from 'node:assert/strict';
import { zoneAt, verdict, vital, gait } from '../projects/templates/open-world/vitals.js';
import { lean, spreadOf, glide, mark, FEEL } from '../projects/templates/open-world/aim.js';
import { ALL_WEAPON_STATS as G } from '../src/core/weapondata.js';
test('a standing body from head to foot, and nothing beside the ears', () => {
  assert.equal(zoneAt(1.62), 'head'); assert.equal(zoneAt(1.62, .25), null); assert.equal(zoneAt(1.3), 'chest'); assert.equal(zoneAt(1.3, .28), 'armL'); assert.equal(zoneAt(1.3, -.28), 'armR'); assert.equal(zoneAt(.95), 'belly'); assert.equal(zoneAt(.55, .1), 'legL'); assert.equal(zoneAt(.2, -.1), 'shinR'); assert.equal(zoneAt(1, .5), null);
});
test('head and chest are the end, whatever the gun; the rest is an injury', () => {
  for (const z of ['head', 'chest']) assert.ok(vital(z) && verdict(z, 5).end); for (const z of ['legL', 'shinR', 'armL', 'forearmR', 'belly', 'hips']) { const v = verdict(z, 30); assert.ok(!v.end && v.how, z); assert.ok(gait(v.how).k < 1); }
  assert.equal(verdict('belly', 20, { hurt: 'body' }).end, true); assert.equal(verdict('armR', 20).drop, true); assert.equal(gait('leg').run, false);
});
test('a vest takes a few rounds in the chest, and none in the head', () => { let v = verdict('chest', 20, { vest: 2 }); assert.ok(!v.end && v.vest === 1); assert.ok(verdict('chest', 20, { vest: 0 }).end); assert.ok(verdict('head', 20, { vest: 2 }).end); });
test('aiming is tighter than the hip, walking costs a little and not a lot, a shotgun stays wide', () => {
  for (const id of ['pistol', 'rifle', 'smg', 'revolver', 'shotgun']) { const D = { ...G[id], aim: 1 }, hip = spreadOf(D), walk = spreadOf(D, { speed: 1.6 }), aim = spreadOf(D, { aim: 1 }); assert.ok(aim < hip && walk < hip * 1.2, id); if (id !== 'shotgun') assert.ok(Math.tan(walk) * 12 < .42, id + ' from the hip at 12 m lands within a body: ' + (Math.tan(walk) * 12).toFixed(2)); }
});
test('a near miss leans to the person, a wide one does not, and less along the sights', () => {
  const at = { x: 0, z: 10, y0: -.6, y1: .1 }, go = (a, aim) => { const d = { x: Math.sin(a), y: 0, z: Math.cos(a) }, who = lean(d, [at], aim); return [who, Math.atan2(d.x, d.z)]; };
  let [w, a] = go(.04, 0); assert.equal(w, at); assert.ok(a < .025); [w, a] = go(.04, 1); assert.equal(w, null); assert.equal(+a.toFixed(3), .04); assert.equal(go(.1, 0)[0], null); assert.equal(lean({ x: 0, y: 0, z: -1 }, [at], 0), null, 'not behind you');
});
test('the camera glides in without a jolt and arrives', () => { const s = [0, 0]; let last = 0, most = 0; for (let i = 0; i < 40; i++) { glide(s, 1, .15, 1 / 60); assert.ok(s[0] >= last - 1e-9 && s[0] < 1.001); most = Math.max(most, s[0] - last); last = s[0]; } assert.ok(s[0] > .99); assert.ok(most < .12, 'no step bigger than 12%: ' + most); });
test('every gun has its own mark', () => { const m = Object.entries(FEEL).filter(([k]) => k !== 'ball').map(([, f]) => mark(f.mark, 12, 0, null)); assert.equal(new Set(m).size, m.length); assert.ok(mark('ring', 20, 1, 'down').includes('#ff5a4d')); });

test('the heart is a small place: the rest of the chest is a bad wound, not the end', () => { assert.equal(zoneAt(1.3, .03), 'chest'); assert.equal(zoneAt(1.3, .17), 'ribs'); assert.equal(zoneAt(1.3, -.15), 'ribs'); const v = verdict('ribs', 20); assert.ok(!v.end && v.dmg > 30); assert.ok(!vital('ribs')); });
