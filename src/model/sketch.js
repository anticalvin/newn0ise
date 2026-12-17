// Node-only: run a p5 3D sketch headlessly (p5lite) inside a vm context with a time limit, then check the meshes it made exactly like a pipe script.
// Not exported from index.js on purpose: the browser never loads this (Lab runs the real p5 in a sandboxed iframe).
//   const c = checkSketch(code, {frames, seed, render, svg})   -> same shape as check(), plus c.sketch {ok, logs, meshes:[{name, triangles}]}, c.script, c.meshes
import vm from 'node:vm';
import { runSketch } from './p5lite.js';
import { evaluateMeshes, scriptForMeshes } from './p5bridge.js';
import { check } from './agent.js';

export const looksLikeSketch = (text, file = '') => /\.(js|mjs|p5)$/i.test(file) ? true : /\bfunction\s+(setup|draw)\s*\(/.test(text) && !/^\s*[A-Za-z_]\w*\s*=\s*\w+\(/m.test(text.split('\n').filter(l => !l.trim().startsWith('#')).join('\n').slice(0, 200));
const LIMIT = 8000;   // ms for each of: loading the sketch, setup(), and every draw()
export function runSketchNode(code, o = {}) {
  let ctx = null;
  const runner = (c, scope) => { ctx = vm.createContext(scope); return vm.runInContext(c, ctx, { timeout: LIMIT, filename: 'sketch.js' }); };
  const invoke = fn => { ctx.__call = fn; return vm.runInContext('__call()', ctx, { timeout: LIMIT, filename: 'sketch.js' }); };
  return runSketch(code, { ...o, runner, invoke });
}

export function checkSketch(code, o = {}) {
  const t0 = Date.now(), run = runSketchNode(code, o), lines = String(code).split('\n');
  const sketch = { ok: run.ok, logs: run.logs, hasSetup: run.hasSetup, hasDraw: run.hasDraw, meshes: run.payloads.map(p => ({ name: p.name, triangles: p.indices.length / 3, color: p.color })) };
  const fail = (message, hint, line = 0, code = 'SKETCH') => ({ ok: false, clean: false, errors: [{ line, col: 1, code, message, hint, snippet: line && lines[line - 1] != null ? `${line} | ${lines[line - 1]}` : '' }], findings: [{ level: 'error', code, line, message, fix: hint }], summary: `sketch error${line ? ' at line ' + line : ''}: ${message}`, report: [], sketch, script: '', meshes: {}, ms: Date.now() - t0 });
  if (!run.ok) return fail(run.error.message, 'Fix the line named. The headless runner supports the 3D half of p5 (transforms, box/sphere/cylinder/cone/torus/ellipsoid/plane, beginShape, buildGeometry, p5.Geometry, random/noise); see docs/MODELING_AGENT.md.', run.error.line);
  if (!run.payloads.length) return fail('The sketch drew nothing and published nothing.', 'Draw 3D shapes in setup() or draw() (box, sphere, beginShape…), or call publishMesh("name", geometry). Use createCanvas(w, h, WEBGL).', 0, 'EMPTY');
  const { script, meshes } = scriptForMeshes(run.payloads), c = check(script, { ...o, meshes });
  return { ...c, sketch, script, meshes, ms: Date.now() - t0 };
}
export { evaluateMeshes };
