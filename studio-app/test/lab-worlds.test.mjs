import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {GENERATORS,createDefinition,generateGeometry,geometryBounds} from '../../src/vector-generator.js';
test('every Lab sketch parses and has its own name in the menu',() => {
  const box={window:{}};vm.createContext(box);
  for (const f of ['more','worlds']) vm.runInContext(readFileSync(new URL(`../../src/lab-sketches-${f}.js`,import.meta.url),'utf8'),box);
  const s=box.window.labMoreSketches,keys=s.groups.flatMap(g => [...g[1]]);
  assert.equal(new Set(keys).size,keys.length);
  for (const k of keys) { assert.ok(s.labels[k],k); assert.doesNotThrow(() => new Function(s.presets[k]),k); }
});
test('every vector generator draws finite lines inside its frame, at both ends of every control',() => {
  for (const [id,{parameters}] of Object.entries(GENERATORS)) {
    const at=(k,v) => { const d=createDefinition(id); if (k) d.parameters[k]=v; const paths=generateGeometry(d); for (const p of paths) for (const a of p.points) assert.ok(a.every(Number.isFinite),`${id} ${k}=${v}`); return paths; };
    assert.ok(at().length,id);
    for (const [k,s] of Object.entries(parameters)) for (const v of s.options || [s.min,s.max]) at(k,v);
  }
  for (const id of ['marks','sacred','gears','guilloche','voronoi','labyrinth','blocks','circuit']) { const b=geometryBounds(generateGeometry(createDefinition(id)),1); assert.ok(Math.max(-b.left,b.right,-b.top,b.bottom) < 230,id); }
});
