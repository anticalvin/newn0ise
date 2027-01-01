// node --test tools/drive-feel-test.mjs : the car answers at once, nobody stands inside it, and traffic goes round a corner like cars do
import test from 'node:test'; import assert from 'node:assert/strict';
import { Car } from '../projects/templates/open-world/vehicle.js'; import { aside } from '../projects/templates/open-world/contacts.js'; import { arc, along, cornerSpeed } from '../projects/templates/open-world/sim.js';
const world = { groundAt: () => 0, roadAt: () => ({ d: 0, edge: { cls: { w: 9 }, c: 'primary', r: {} } }), resolve: (x, z) => ({ x, z, moved: false }) };
export const answer = (C, v, dt = 1 / 60) => { const c = new C({ physicsOnly: true }); Object.assign(c, { x: 0, z: 0, y: 0, yaw: 0, speed: v }); const turn = []; for (let t = 0; t < 2; t += dt) { const y = c.yaw; c.speed = v; c.update(dt, 0, 1, false, world); turn.push((c.yaw - y) / dt); } const full = turn.at(-1); return turn.findIndex(r => r / full >= .63) * dt; };
test('the nose starts round within a quarter of a second, in town and on the highway', () => { for (const v of [8, 15, 30]) { const t = answer(Car, v); assert.ok(t > .03 && t < .27, v + ' m/s: ' + t.toFixed(3)); } });
test('the same at thirty frames a second as at sixty', () => { for (const v of [8, 15, 30]) assert.ok(Math.abs(answer(Car, v, 1 / 30) - answer(Car, v)) < .05); });
test('nobody stands inside the car, from any side, standing or moving', () => {
  for (const speed of [0, 1, 2, 6, 20, -2]) for (const yaw of [0, .7, 2.5, -1.9]) for (let x = -3; x <= 3; x += .19) for (let z = -3; z <= 3; z += .23) {
    const car = { x: 10, z: -4, yaw, speed }, a = { x: 10 + x, z: -4 + z }, m = aside(car, a); if (m) { a.x += m.x; a.z += m.z; } const f = (a.x - 10) * Math.sin(yaw) + (a.z + 4) * Math.cos(yaw), l = (a.x - 10) * Math.cos(yaw) - (a.z + 4) * Math.sin(yaw);
    assert.ok(Math.abs(f) >= 2.1 + .26 || Math.abs(l) >= .875 + .26, JSON.stringify({ speed, yaw, x, z, f, l }));
  } assert.equal(aside({ x: 0, z: 0, yaw: 0, speed: 3 }, { x: 4, z: 0 }), null);
});
/* turn, left or right, lanes three metres either side of the middle: how unevenly the path bends */
const lanes = (deg, R = 9.5, s = 1.7) => { const t = deg * Math.PI / 180, hx = Math.sin(t), hz = Math.cos(t); return [[s, -R, 0, 1], [hx * R + hz * s, hz * R - hx * s, hx, hz]]; };
test('a corner is one steady curve: no kinks, no jump in heading at either end', () => {
  for (const deg of [-110, -90, -60, -35, 35, 60, 90, 110]) { const R = 9.5, [F, T] = lanes(deg, R), P = arc(F, T, R), k = (P[2] - F[0]) * F[2] + (P[3] - F[1]) * F[3], g = (T[0] - P[4]) * T[2] + (T[1] - P[5]) * T[3]; let last = null, most = 0, turned = 0;
    for (let q = -R - 3; q <= R + 3; q += .25) { const a = along(P, q - 1.3, R), b = along(P, q + 1.3, R), y = Math.atan2(b[0] - a[0], b[1] - a[1]); if (last !== null) { const d = Math.atan2(Math.sin(y - last), Math.cos(y - last)); most = Math.max(most, Math.abs(d)); turned += d; } last = y; }
    { const X = [F[0] + F[2] * k * 1.5, F[1] + F[3] * k * 1.5], off = (X[0] - T[0]) * T[3] - (X[1] - T[1]) * T[2]; assert.ok(Math.abs(off) < .01 && g > 0, deg + ': the handles do not point at where the lanes meet, ' + off); }
    assert.ok(Math.abs(turned * 180 / Math.PI - deg) < 1, deg + ' turned ' + turned * 180 / Math.PI); assert.ok(most < Math.abs(deg) * Math.PI / 180 / 76 * 6.5, deg + ' sharpest step ' + most); }
});
test('a lane that shifts sideways is an easy S', () => { const P = arc([0, -9, 0, 1], [1.2, 9, 0, 1], 9); let most = 0, last = 0; for (let q = -12; q < 12; q += .25) { const a = along(P, q - 1.3, 9), b = along(P, q + 1.3, 9), y = Math.atan2(b[0] - a[0], b[1] - a[1]); most = Math.max(most, Math.abs(y - last)); last = y; } assert.ok(most < .02, String(most)); });
test('sharper corners are taken slower, without steps', () => { let last = 1e9; for (let c = .96; c > -1; c -= .01) { const v = cornerSpeed(c); assert.ok(v <= last + 1e-9 && v >= 4); last = v; } assert.ok(cornerSpeed(0) < 5 && cornerSpeed(.7) > 8 && cornerSpeed(1) > 50); });
