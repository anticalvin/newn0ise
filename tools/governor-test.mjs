// Smooth on whatever it runs on (src/core/governor.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Governor, RUNGS, scaleFor, step, firstRung, typical } from '../src/core/governor.js';
const P = 2560 * 1440;
/* a machine: ms a frame from the pixels drawn, the passes and its own work */
const run = (g, sec, gpu, cpu) => { let t = 0; const seen = []; while (t < sec * 1000) { const k = scaleFor(g.rung, g.pixels), c = typeof cpu === 'function' ? cpu(g) : cpu, ms = Math.max(16.67, gpu(k * k * g.pixels / 1e6, RUNGS[g.rung].shed), c); if (g.frame(ms, c)) seen.push([g.rung, g.perf]); t += ms; } return seen; };
test('rungs only ever get lighter, and every size is a whole step', () => { for (let i = 1; i < RUNGS.length; i++) assert.ok(RUNGS[i].mpx <= RUNGS[i - 1].mpx && RUNGS[i].shed >= RUNGS[i - 1].shed); for (let r = 0; r < RUNGS.length; r++) { const s = scaleFor(r, P); assert.ok(s >= .4 && s <= 1 && Number.isInteger(s * 64) || s === .4); } });
test('a strong machine climbs to the full picture and stays there', () => { const g = new Governor({ rung: 3, pixels: P }); run(g, 60, m => m * 2, 5); assert.equal(scaleFor(g.rung, P), 1); assert.equal(RUNGS[g.rung].shed, 0); assert.equal(g.perf, 0); });
test('a weak graphics card settles at sixty and does not swing', () => { const g = new Governor({ rung: 3, pixels: P }); const s = run(g, 120, (m, shed) => 3 + m * (9 - shed * 1.5), 5); assert.ok(g.fps > 50, String(g.fps)); assert.ok(s.length < 14, JSON.stringify(s)); assert.equal(g.perf, 0); });
test('a slow processor keeps its sharp picture', () => { const g = new Governor({ rung: 3, pixels: P }); run(g, 60, m => m * 2, 34); assert.ok(g.rung <= 3); assert.ok(scaleFor(g.rung, P) >= .8); });
test('work that helps is shed when the processor is the brake', () => { const g = new Governor({ rung: 3, pixels: P }); run(g, 40, m => m * 2, q => 30 - q.perf * 5); assert.ok(g.perf >= 2); });
test('fewer pixels that buy nothing are given back', () => { const g = new Governor({ rung: 3, pixels: P }); run(g, 30, () => 33, 5); assert.equal(g.rung, 3); });
test('one long frame changes nothing', () => { const g = new Governor({ rung: 3, top: 3, pixels: P }); for (let i = 0; i < 2000; i++) assert.equal(g.frame(i % 50 ? 16.7 : 400, 6), false); });
test('small windows skip rungs that look the same', () => { const px = 1366 * 768, q = step(3, 1, px); assert.ok(RUNGS[q].shed > RUNGS[3].shed || scaleFor(q, px) < scaleFor(3, px)); assert.equal(step(0, -1, px), 0); assert.equal(step(RUNGS.length - 1, 1, px), RUNGS.length - 1); });
test('first guess', () => { assert.ok(firstRung({ gpu: 'ANGLE (Intel, Intel(R) UHD Graphics 620)' }) > firstRung({ gpu: 'Apple M2' })); assert.equal(firstRung({ saved: 7 }), 7); assert.equal(firstRung({ saved: 99, gpu: 'Apple M2' }), 3); assert.equal(firstRung({ quality: 'ultra' }), 1); });
test('typical leaves hitches out', () => assert.ok(typical([16, 16, 17, 16, 300]) < 17));
/* a machine whose processor is the limit: frames take what our own work takes, less of it at each saving level, and the size of the picture hardly matters */
function slowProcessor(g, seconds, { work = 100, save = .12, noise = 0 } = {}) { let n = 0; for (let T = 0; T < seconds * 1000;) { const c = work * (1 - save * g.perf) * (1 + noise * Math.sin(n++ * 1.7)), t = Math.ceil(c * 1.08 / 16.67) * 16.67; g.frame(t, c); T += t; } return g; }
test('a slow processor gets its work cut, not its picture', () => { const g = slowProcessor(new Governor({ rung: 4, pixels: 2e6 }), 40); assert.equal(g.perf, 3); assert.ok(g.rung <= 4, 'rung ' + g.rung); });
test('a picture made small while the place loaded is given back when the processor is the limit', () => { const g = slowProcessor(new Governor({ rung: 11, pixels: 2e6 }), 150, { noise: .1 }); assert.ok(g.rung <= 5, 'rung ' + g.rung); assert.equal(g.perf, 3); });
test('a slow graphics card still gets a smaller picture', () => { const g = new Governor({ rung: 2, pixels: 2e6 }); for (let T = 0; T < 40000;) { const t = Math.ceil((6 + 40 * scaleFor(g.rung, 2e6) ** 2) / 16.67) * 16.67; g.frame(t, 8); T += t; } assert.ok(g.rung > 5, 'rung ' + g.rung); assert.equal(g.perf, 0); });
test('waiting for the graphics card, which looks like our own work, still ends in a smooth picture', () => { for (const perfMax of [0, 3]) { const g = new Governor({ rung: 3, pixels: P, perfMax }); run(g, 90, m => 3 + m * 9, q => .95 * (3 + 9 * Math.min(RUNGS[q.rung].mpx, P / 1e6))); assert.ok(g.fps > 50, perfMax + ': ' + g.fps + ' fps at rung ' + g.rung); assert.ok(g.perf <= perfMax); } });
