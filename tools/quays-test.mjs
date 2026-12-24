// Harbour edges: the wall stands where quay drops to deep water, with the water side out, and a beach has none.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { quayLine } from '../projects/templates/open-world/quays.js';
const field = f => { const n = 20, h = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = f(i, j); return { n, h, step: 10 }; };
test('a straight quay is one unbroken line with the water on the right', () => { const l = quayLine(field(i => i < 10 ? 1.92 : -5)); assert.equal(l.length, 19); let len = 0; for (const [ax, az, bx, bz] of l) { len += Math.hypot(bx - ax, bz - az); assert.ok((bz - az) / Math.hypot(bx - ax, bz - az) > .99); } assert.ok(Math.abs(len - 190) < .1); });
test('a beach has no quay wall', () => { assert.equal(quayLine(field(i => 5 - i * .6)).length, 0); });
test('every road that runs out over a harbour stands above the sea', () => { let n = 0; for (const r of ['capetown', 'durban']) for (const f of fs.readdirSync(`data/world/za/${r}`)) { if (!/^t_/.test(f)) continue; for (const w of JSON.parse(fs.readFileSync(`data/world/za/${r}/${f}`)).roads) { if (!w.mole) continue; n++; assert.ok(Math.min(...w.deck) > 30, `${w.id} at ${Math.min(...w.deck)} cm`); } } assert.ok(n >= 15); });
