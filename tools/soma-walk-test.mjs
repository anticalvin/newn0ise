// The SOMA stride planner, headless: even steps, a leg that never over-stretches, feet that stay where they were put, no pelvis bounce, a stop that gathers the feet.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Vector3 } from 'three';
import { Gait, BLOCK_LEG, footAnkle, gaitAt } from '../src/core/soma/gait.js';

const K = 0.871, G = Object.fromEntries(Object.entries(BLOCK_LEG).map(([k, v]) => [k, v * K])), LEG = G.L1 + G.L2, ank = new Vector3();
function walk({ hz = 60, seconds = 5, speed = () => 3.6, yaw = () => 0, ground = () => 0, from = 1.2 }) {
  const root = new Group(), gait = new Gait(), steps = [], hips = [], prev = [null, null]; let v = 0, t = 0, reach = 0, slip = 0, flight = 0, n = 0;
  gait.onStep = side => steps.push([t, side]);
  for (let i = 0; i < seconds * hz; i++) {
    const dt = 1 / hz; t += dt; const want = speed(t); v += Math.sign(want - v) * Math.min(Math.abs(want - v), 26 * dt); const y = root.rotation.y = yaw(t);
    root.position.x += Math.sin(y) * v * dt; root.position.z += Math.cos(y) * v * dt; root.position.y = ground(root.position.x, root.position.z);
    gait.update({ root, hips: root }, dt, { vf: v, vs: 0 }, G, ground, root.position.y + G.hipY);
    if (t < from) continue; n++; hips.push(gait.hipY); if (gait.f.every(f => f.mode === 1)) flight++;
    gait.f.forEach((f, k) => { if (f.mode !== 0) { prev[k] = null; return; } const s = k ? 1 : -1; footAnkle(f, G.ankle, ank);
      reach = Math.max(reach, Math.hypot(ank.x - root.position.x - Math.cos(y) * s * G.hipX, ank.y - gait.hipY, ank.z - root.position.z + Math.sin(y) * s * G.hipX) / LEG);
      if (prev[k]) slip = Math.max(slip, Math.hypot(f.p.x - prev[k][0], f.p.z - prev[k][1]) * hz); prev[k] = [f.p.x, f.p.z]; });
  }
  const late = steps.filter(s => s[0] > from), gaps = late.slice(1).map((s, i) => s[0] - late[i][0]), mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  return { gait, root, reach, slip, flight: flight / n, bob: Math.max(...hips) - Math.min(...hips), uneven: Math.sqrt(gaps.reduce((a, b) => a + (b - mean) ** 2, 0) / gaps.length) / mean, cadence: 1 / mean, alternates: late.every((s, i) => !i || s[1] !== late[i - 1][1]), hips };
}
for (const hz of [30, 60, 120]) for (const [name, sp, bob] of [['walk', 1.7, 0.045], ['jog', 3.6, 0.045], ['sprint', 6.2, 0.05]])
  test(`${name} at ${hz} Hz: even alternating steps, no bounce, no over-reach`, () => {
    const r = walk({ hz, speed: () => sp });
    assert.ok(r.alternates, 'feet must alternate'); assert.ok(r.uneven < 0.07, 'step timing varies ' + r.uneven.toFixed(3)); assert.ok(r.bob < bob, 'pelvis travel ' + r.bob.toFixed(3));
    assert.ok(r.reach < 1.01, 'leg stretched to ' + r.reach.toFixed(3)); assert.ok(r.cadence > 1.8 && r.cadence < 3.8, 'cadence ' + r.cadence.toFixed(2));
    if (name === 'walk') assert.equal(r.flight, 0, 'a walk always has a foot down');
  });
test('speeding up never raises the time on the ground, and cadence only climbs', () => { let c = 0, d = 1; for (let v = 0.5; v < 7; v += 0.1) { const g = gaitAt(v); assert.ok(g.cad >= c - 1e-6 && g.duty <= d + 1e-6, 'at ' + v.toFixed(1)); c = g.cad; d = g.duty; } });
test('hard turns and speed changes keep the legs attached', () => {
  for (const o of [{ yaw: t => t * 2 }, { yaw: t => Math.sin(t * 3) * 1.4 }, { yaw: t => Math.floor(t) * Math.PI * 0.75, speed: () => 6.2 }, { speed: t => t % 2 < 1 ? 1.7 : 6.2 }]) { const r = walk(o); assert.ok(r.reach < 1.03, 'leg stretched to ' + r.reach.toFixed(3)); }
});
test('stairs are climbed without a jolt', () => {
  const r = walk({ speed: () => 1.7, ground: (x, z) => Math.max(0, Math.min(12, Math.floor(z / 0.3))) * 0.17 }); let worst = 0; for (let i = 1; i < r.hips.length; i++) worst = Math.max(worst, Math.abs(r.hips[i] - r.hips[i - 1]) * 60);
  assert.ok(worst < 2.6, 'pelvis moved at ' + worst.toFixed(2) + ' m/s');
});
test('a stop from a sprint gathers both feet under the hips and stays tall', () => {
  const r = walk({ seconds: 3.4, speed: t => t < 2 ? 6.2 : 0, from: 3 }); assert.ok(r.bob < 0.02, 'still settling ' + r.bob.toFixed(3));
  for (const f of r.gait.f) { assert.equal(f.mode, 0); assert.ok(Math.hypot(f.p.x - r.root.position.x, f.p.z - r.root.position.z) < 0.28); } assert.ok(r.gait.hipY > (LEG + G.ankle) * 0.95);
});
test('a respawn or teleport takes the feet along', () => {
  const r = walk({ seconds: 2, speed: () => 3.6 }), { gait, root } = r;
  for (const [x, y, z] of [[7, 0, -9], [7, 5, -9], [8, 5, -9.4]]) {
    root.position.set(x, y, z); gait.update({ root, hips: root }, 1 / 60, { vf: 0, vs: 0 }, G, () => y, y + G.hipY);
    for (const f of gait.f) assert.ok(Math.hypot(f.p.x - x, f.p.z - z) < 0.3 && Math.abs(f.p.y - y) < 0.05, 'a foot stayed behind');
  }
});
test('ground that rises or drops under a standing figure takes the planted feet with it', () => {
  for (const by of [1.7, 0.4, -0.4]) { let y = 0; const r = walk({ seconds: 1, speed: () => 0 }), { gait, root } = r; root.position.set(0, 0, 0); const step = () => gait.update({ root, hips: root }, 1 / 60, { vf: 0, vs: 0 }, G, () => y, y + G.hipY); for (let i = 0; i < 60; i++) step(); const tall = gait.hipY - y;
    y = by; root.position.y = by; for (let i = 0; i < 60; i++) step(); for (const f of gait.f) assert.ok(Math.abs(f.p.y - by) < 0.06, 'a foot stayed at ' + f.p.y.toFixed(2)); assert.ok(Math.abs(gait.hipY - by - tall) < 0.04, 'the hips sank to ' + (gait.hipY - by).toFixed(2)); }
});
