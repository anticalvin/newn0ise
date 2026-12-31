// The grip solver on a made-up hand and round handles: fingers touch, never sink in, and open up for a thicker handle.
import test from 'node:test'; import assert from 'node:assert/strict';
import { handFrame, cloud, seat, close, chain } from '../src/hx/hold.js';
const J = (f, j) => { if (f === 1) return [[0.030, -0.030, 0.012], [0.052, -0.058, 0.022], [0.066, -0.082, 0.028]][j - 1]; const x = 0.030 - (f - 2) * 0.021, y = -0.092 + (f === 5 ? 0.010 : 0); return [x, y - [0, 0.042, 0.068][j - 1], 0]; };
const F = handFrame(J), tip = f => { const a = J(f, 2), b = J(f, 3); return b.map((v, i) => v + (v - a[i]) * 0.8); };
const skin = []; for (let x = -0.045; x <= 0.045; x += 0.005) for (let y = -0.095; y <= -0.02; y += 0.005) skin.push([x, y, 0.014 * Math.sign(F.palm[2])]);
const rod = r => { const p = []; for (let y = -0.1; y <= 0.1; y += 0.003) for (let a = 0; a < 72; a++) p.push([Math.cos(a / 36 * Math.PI) * r, y, Math.sin(a / 36 * Math.PI) * r]); return p; };
const hold = r => { const P = rod(r), s = seat(F, P, {}, skin, 1), C = cloud(P.map(s.at)), g = close(J, F, tip, C, {}, { size: 1, at: s.at }); return { s, C, g }; };
const bend = g => g.f.reduce((a, q) => a + q[0] + q[1] + q[2], 0);
for (const r of [0.013, 0.019, 0.032]) test(`fingers rest on a ${r * 2000} mm handle without sinking in`, () => {
  const { s, g } = hold(r); assert.equal(g.f.length, 4);
  for (let f = 2; f <= 5; f++) { const P = chain(J, F, f, g.f[f - 2], { s: g.s, tip }); let near = 9;
    for (let q = 1; q < 3; q++) for (let i = 0; i <= 6; i++) { const p = P[q].map((v, k) => v + (P[q + 1][k] - v) * i / 6), d = p.map((v, k) => v - s.t[k]), h = d[0] * s.y[0] + d[1] * s.y[1] + d[2] * s.y[2], R = Math.hypot(...d.map((v, k) => v - h * s.y[k])); near = Math.min(near, R - r); }
    assert.ok(near > 0.003, `finger ${f} bone is ${(near * 1000).toFixed(1)} mm from the surface`); assert.ok(near < 0.016, `finger ${f} floats ${(near * 1000).toFixed(1)} mm off`); }
});
test('a thicker handle gives a more open hand', () => { const a = bend(hold(0.013).g), b = bend(hold(0.032).g); assert.ok(a > b + 40, `${a} vs ${b}`); });
test('angles stay inside what a finger can do', () => { for (const q of hold(0.013).g.f) { assert.ok(q[0] <= 88 && q[1] <= 104 && q[2] <= 66); } });
