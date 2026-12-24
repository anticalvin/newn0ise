/* n0 film: every place and kit piece builds, mistakes are explained, moving things move, and a scene survives the trip to GLB and to pixels. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile, bundle, gradeOf, KIT, PLACES, MOVES, MATERIALS} from '../src/film/film.js';
import {filmGLB, parseGLB} from '../src/film/glb.js';
import {outlines} from '../src/film/text.js';
import {load, copies} from '../src/film/load.js';
import {filmGuide, filmList} from './film/guide.mjs';
import {readPNG} from './film/env.mjs';
import {png} from './film/render.mjs';
import {initSync, Tracer} from '../assets/engine/trace/n0trace.js';
const sane = f => { assert.equal(f.mats.length % 32, 0); assert.ok(f.mats.every(Number.isFinite), 'materials'); for (const m of f.meshes) { assert.equal(m.pos.length, m.mat.length * 9); assert.ok(m.pos.every(Number.isFinite), 'positions'); assert.ok(m.nrm.every(Number.isFinite), 'normals'); assert.ok(m.mat.every(i => i < f.mats.length / 32)); } for (const c of f.copies) assert.ok(c.m.every(Number.isFinite), 'copies'); for (const s of f.shots) for (const t of [0, s.seconds / 2, s.seconds]) assert.ok(f.camArray(s.camera(t)).every(Number.isFinite), `${s.name} camera`); };
for (const p of Object.keys(PLACES)) test(`place ${p} builds with its own shots`, () => { const f = compile({place: p}); sane(f); assert.ok(f.shots.length >= 1); });
test('every kit piece builds', () => { for (const k of Object.keys(KIT)) { const f = compile({things: [{kit: k}]}); sane(f); assert.ok(f.counts.triangles > 2, k); } });
test('every camera move is finite and starts above the ground', () => { const f = compile({ground: 'hills', things: [{id: 'a', kit: 'person', move: {to: [0, 8], speed: 1.4}}], shots: MOVES.map(m => ({on: 'a', move: m, seconds: 2}))}); sane(f); for (const s of f.shots) { const c = s.camera(1); assert.ok(c.pos[1] >= f.groundY(c.pos[0], c.pos[2]), s.move); } });
test('mistakes are explained with a suggestion', () => { for (const [spec, say] of [[{things: [{kit: 'oka'}]}, /oak/], [{thing: []}, /things/], [{shots: [{on: 'bob'}]}, /nothing called "bob"/], [{place: 'streat'}, /street/], [{things: [{kit: 'car', model: 'sprots'}]}, /sports/], [{things: [{shape: 'box', material: 'concret'}]}, /concrete/], [{shots: [{move: 'pusch'}]}, /push/]]) assert.throws(() => compile(spec), say); });
test('moving things move and stay out of the still copies', () => { const f = compile({things: [{id: 'car', kit: 'car', move: {to: [0, 40], speed: 10}}], shots: [{on: 'car', move: 'follow', seconds: 3}]}); const z = t => f.at(t).copies[0].m[11]; assert.ok(z(2) - z(1) > 5); assert.ok(f.shots[0].camera(2).tgt[2] - f.shots[0].camera(1).tgt[2] > 5); });
test('the guide names every place, kit piece and material', () => { const g = filmGuide(); for (const k of [...Object.keys(PLACES), ...Object.keys(KIT), ...Object.keys(MATERIALS)]) assert.ok(g.includes(k), k); assert.match(filmList('car'), /model/); });
test('a scene keeps its triangles and cameras as GLB', () => { const f = compile({things: [{kit: 'crate', row: {count: 5}}], shots: [{}, {frame: 'close'}]}), g = filmGLB(f), q = parseGLB(g.bytes); const n = q.prims.reduce((s, p) => s + p.pos.length / 9, 0); assert.equal(n, f.counts.triangles); assert.equal(g.left, 0); });
test('letters keep their holes', () => { const w = 60, a = new Uint8Array(w * w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const d = Math.hypot(x - 30, y - 30); a[y * w + x] = d < 25 && d > 12 ? 255 : 0; } assert.equal(outlines(a, w, w).length, 2); });
test('PNG out and in', () => { const px = new Uint8Array(12 * 7 * 4).map((_, i) => i % 4 === 3 ? 255 : (i * 37) % 256), r = readPNG(png(px, 12, 7)); assert.deepEqual([r.w, r.h], [12, 7]); assert.deepEqual([...r.rgba], [...px]); });
test('a film draws: lit, in focus on its subject, and a moving frame differs', () => {
  initSync({module: readFileSync(new URL('../assets/engine/trace/n0trace_bg.wasm', import.meta.url))});
  const f = compile({place: 'studio', things: [{id: 'b', shape: 'box', size: [1, 1, 1], material: 'redplastic', move: {to: [2, 0], speed: 1}}], shots: [{on: 'b', frame: 'full', seconds: 2}]}), s = f.shots[0], t = new Tracer(64, 36); load(t, bundle(f));
  const at = time => { copies(t, bundle(f).copies, f.at(time)); t.set_camera(f.camArray(s.camera(0))); t.render(12); return t.grade(true, new Float32Array(gradeOf(f, s, t.auto_exposure(f.sky.key)))); }, a = at(0), b = at(1.5), mid = (18 * 64 + 32) * 4; t.free();
  assert.ok(a[mid] > a[mid + 1] * 1.6 && a[mid] > 60, `red box in the middle: ${a.slice(mid, mid + 3)}`); assert.ok(a.reduce((n, v, i) => n + Math.abs(v - b[i]), 0) / a.length > 3);
});
