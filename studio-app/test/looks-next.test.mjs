import test from 'node:test';
import assert from 'node:assert/strict';
import {installLooksNext} from '../../src/looks-next.js';
import {readFileSync} from 'node:fs';
const looks=[];installLooksNext({SS:'',defineModule:d => looks.push(d)});
const source=readFileSync(new URL('../effect-catalog.js',import.meta.url),'utf8');
const catalog=new Function(source+';return StudioEffectCatalog')();
test('every new look has a distinct id, a description and usable controls',() => {
  assert.ok(looks.length >= 48);
  assert.equal(new Set(looks.map(l => l.id)).size,looks.length);
  assert.equal(new Set(looks.map(l => l.frag.slice(l.frag.lastIndexOf('vec4 fx(')))).size,looks.length,'no two looks share a shader');
  for (const l of looks) {
    assert.ok(l.description.length > 20 && l.tags,l.id);
    assert.ok(l.params.length >= 3 && l.params.some(p => p.hero),l.id);
    assert.equal(new Set(l.params.map(p => p.k)).size,l.params.length,l.id+' repeats a control');
    for (const p of l.params) {
      assert.ok(l.frag.includes('u_'+p.k),`${l.id}.${p.k} does nothing`);
      if (p.t === 'c') assert.ok(p.def >= 0 && p.def < p.opts.length,l.id);
      else if (p.t === 'color') assert.match(p.def,/^#[0-9a-f]{6}$/);
      else if (p.t !== 'b') assert.ok(p.min < p.max && p.def >= p.min && p.def <= p.max,`${l.id}.${p.k}`);
    }
    for (const [,k] of l.frag.matchAll(/\bu_([a-zA-Z]\w*)/g)) assert.ok(l.params.some(p => p.k === k),`${l.id} reads an unknown control ${k}`);
  }
});
test('every new look also reaches Studio and the agent catalogue',() => {
  for (const l of looks) assert.ok(catalog.some(c => c.id === l.id),l.id);
  assert.equal(new Set(catalog.map(c => c.id)).size,catalog.length);
});
