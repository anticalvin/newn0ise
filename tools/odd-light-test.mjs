/* Impossible light through the film layer: foreign shadows and reflections, clocks, late mirrors, print, and that none of it leaks into ordinary films or exported files. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile, bundle} from '../src/film/film.js';
import {filmGLB, parseGLB} from '../src/film/glb.js';
import {load, copies} from '../src/film/load.js';
import {ALL, CAMERA, MIRROR, SHADOW, seen} from '../src/film/odd.js';
import {filmGuide} from './film/guide.mjs';
import {initSync, Tracer} from '../assets/engine/trace/n0trace.js';
initSync({module: readFileSync(new URL('../assets/engine/trace/n0trace_bg.wasm', import.meta.url))});
const rays = f => f.copies.map(c => c.rays ?? ALL), W = 48, H = 48;
/* straight down on a white floor under a high sun */
const top = (more, time = 0) => { const f = compile({ground: {material: 'plaster'}, time: 'noon', weather: 'clear', size: [W, H], things: [{id: 'b', shape: 'box', size: [.4, .4, .4], at: [0, 1, 0], ...more.thing}], shots: [{at: [0, 9, .01], look: [0, 0, 0], lens: 40}], ...more.film}), t = new Tracer(W, H), b = bundle(f); load(t, b); if (f.moving) copies(t, b.copies, f.at(time)); t.set_weather(0, 0, 0, 0); t.set_camera(f.camArray(f.shots[0].camera(0))); t.render(24); const d = t.band_data(0, H), s = Tracer.band_stride(), o = new Float32Array(W * H); for (let i = 0; i < o.length; i++) o[i] = (d[i * s] + d[i * s + 1] + d[i * s + 2]) / 72; t.free(); return o; };
const apart = (a, b) => a.reduce((n, v, i) => n + Math.abs(v - b[i]), 0) / a.length, mean = a => a.reduce((x, y) => x + y) / a.length;

test('an ordinary film carries nothing new', () => { const f = compile({things: [{kit: 'car', move: {to: [0, 9]}}, {kit: 'chair', at: [3, 0]}]}), b = bundle(f); assert.ok(f.copies.concat(f.at(1, .02).copies).every(c => !('rays' in c) && !('spin' in c))); assert.ok(!('print' in b) && !('timeMap' in b) && !('odd' in f.at(1, .02))); });
test('a shadow is split from its body and stands on the same spot at the same size', () => {
  const f = compile({ground: 'none', things: [{shape: 'box', size: [1, 2, 1], at: [3, 4], shadow: {shape: 'sphere'}}]}), [body, ghost] = f.copies; assert.deepEqual([body.rays & 15, ghost.rays & 15], [ALL - SHADOW, SHADOW]); assert.equal(body.rays >> 4, ghost.rays >> 4);
  const P = f.meshes[ghost.mesh].pos, m = ghost.m; let lo = 9, hi = -9, x = 0; for (let i = 0; i < P.length; i += 3) { const y = m[1] * P[i] + m[4] * P[i + 1] + m[7] * P[i + 2] + m[10]; lo = Math.min(lo, y); hi = Math.max(hi, y); x += (m[0] * P[i] + m[9]) / (P.length / 3); } assert.ok(Math.abs(lo) < 1e-3 && Math.abs(hi - 2) < 1e-3 && Math.abs(x - 3) < .05, `${lo} ${hi} ${x}`); });
test('no shadow, no reflection, and one thing with both', () => { assert.deepEqual(rays(compile({ground: 'none', things: [{shape: 'box', shadow: false, mirror: 'none'}]})).map(r => r & 15), [ALL - SHADOW - MIRROR]); assert.equal(rays(compile({ground: 'none', things: [{shape: 'box', shadow: 'cone', mirror: 'torus'}]})).length, 3); });
test('every copy in a row is its own group', () => { const f = compile({ground: 'none', things: [{shape: 'box', row: {count: 3}, shadow: 'cone'}]}); assert.equal(new Set(rays(f).map(r => r >> 4)).size, 3); });
test('the foreign shadow lands in the picture, and the eye never sees its owner', () => { const own = top({thing: {}}), none = top({thing: {shadow: false}}), big = top({thing: {shadow: {shape: 'box', size: [3, .05, 3], scale: 1}}}); assert.ok(mean(own) < mean(none)); assert.ok(mean(big) < mean(own) * .97, `${mean(big)} ${mean(own)}`); });
test('stand-ins stay out of GLB files', () => { const n = o => parseGLB(filmGLB(compile({ground: 'none', things: [{shape: 'box', ...o}]})).bytes).prims.length; assert.equal(n({shadow: 'torus', mirror: 'cone'}), n({})); assert.ok(seen({}) && seen({rays: CAMERA}) && !seen({rays: SHADOW})); });
test('a clock bends what turns and leaves what stands', () => { const c = {clock: {by: 'rows', seconds: 1}}, spin = {thing: {size: [4, .4, 1.2], spin: 720}}, still = {thing: {size: [4, .4, 1.2]}}; assert.ok(apart(top(spin), top({...spin, film: c})) > .02); assert.ok(apart(top(still), top({...still, film: c})) < 1e-6); assert.match(compile({...c, things: [{shape: 'box'}]}).warnings.join(), /move/); });
test('early shadows leave the body where it is', () => { const go = {thing: {move: {to: [8, 0], speed: 2}}}, a = top(go, 1), b = top({...go, film: {light: {early: 1}}}, 1); assert.ok(apart(a, b) > .004); const o = compile({light: {late: .5}, things: [{shape: 'box', bob: {}}]}).at(1, .02).odd; assert.ok(Math.abs(o.delay[0] + .5) < 1e-6 && o.delay[1] === 0); });
test('a painted picture sets the time', () => { const rgba = new Uint8Array(16).map((_, i) => i < 8 || i % 4 === 3 ? 255 : 0), f = compile({clock: {picture: 'when'}, pictures: {when: {}}, things: [{shape: 'box', spin: 9}]}, {picture: () => ({w: 2, h: 2, rgba})}); assert.deepEqual([...bundle(f).timeMap.d].map(v => Math.round(v)), [1, 1, 0, 0]); assert.throws(() => compile({clock: {picture: 'x'}, things: []}), /no picture "x"/); });
test('printed light keeps the brightness of the picture', () => { const a = top({thing: {}}), b = top({thing: {}, film: {light: {print: .5}}}); assert.ok(Math.abs(mean(a) / mean(b) - 1) < .06, `${mean(a)} ${mean(b)}`); assert.ok(apart(a, b) > .05); });
test('mistakes are explained', () => { for (const [s, say] of [[{things: [{shape: 'box', shadow: 'hors'}]}, /shadow: there is no/], [{things: [{shape: 'box', mirror: {kit: 'oak', spin: 4}}]}, /follows its body/], [{clock: {by: 'row'}}, /rows/], [{light: {prnt: 1}}, /print/]]) assert.throws(() => compile(s), say); assert.match(filmGuide(), /IMPOSSIBLE LIGHT/); });
