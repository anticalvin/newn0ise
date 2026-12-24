import test from 'node:test';
import assert from 'node:assert/strict';
import {installLooksFilm} from '../../src/looks-film.js';
import {readFileSync} from 'node:fs';
const looks=[];installLooksFilm({SS:'',defineModule:d => looks.push(d)});
const catalog=new Function(readFileSync(new URL('../effect-catalog.js',import.meta.url),'utf8')+';return StudioEffectCatalog')();
test('screens, lenses and weather: every control works and every look reaches Studio',() => {
  assert.ok(looks.length >= 16);
  assert.equal(new Set(catalog.map(c => c.id)).size,catalog.length);
  for (const l of looks) {
    assert.ok(l.description.length > 20 && l.params.length >= 3 && l.params.some(p => p.hero),l.id);
    for (const p of l.params) assert.ok(l.frag.includes('u_'+p.k),`${l.id}.${p.k} does nothing`);
    for (const [,k] of l.frag.matchAll(/\bu_([a-zA-Z]\w*)/g)) assert.ok(l.params.some(p => p.k === k),`${l.id} reads an unknown control ${k}`);
    assert.ok(catalog.some(c => c.id === l.id),l.id);
  }
});
