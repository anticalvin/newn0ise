import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {installLooksAnalog} from '../../src/looks-analog.js';
import {extendProfiles,PROFILE_GROUPS} from '../../src/profiles-more.js';
import {RENDERERS,RENDER_GROUPS} from '../../src/profiles-hardware.js';
const read=f => readFileSync(new URL('../../'+f,import.meta.url),'utf8');
const looks=[];installLooksAnalog({SS:'',defineModule:d => looks.push(d)});
test('analog looks: every control is used and none is unknown',() => {
  assert.ok(looks.length >= 8);
  for (const l of looks) {
    for (const p of l.params) assert.ok(l.frag.includes('u_'+p.k),`${l.id}.${p.k} does nothing`);
    for (const [,k] of l.frag.matchAll(/\bu_([a-zA-Z]\w*)/g)) assert.ok(l.params.some(p => p.k === k),`${l.id} reads an unknown control ${k}`);
  }
});
test('rendering profiles only set controls their effect has',() => {
  for (const [id,name,sub,v,g] of RENDERERS) {
    assert.ok(name && sub && RENDER_GROUPS.includes(g),name);
    const l=looks.find(l => l.id === id);if (!l || typeof v === 'string') continue;
    for (const [k,x] of Object.entries(v)) {const p=l.params.find(p => p.k === k);assert.ok(p,`${name}: ${id} has no control ${k}`);assert.ok(p.t === 'c' ? x < p.opts.length : x >= p.min && x <= p.max,`${name}: ${k} is out of range`);}
  }
  assert.equal(new Set(RENDERERS.map(r => r[0]+JSON.stringify(r[3]))).size,RENDERERS.length);
});
test('only one hardware profile has dust and scratches, and none has block glitches',() => {
  const src=read('src/engine.js'),CTL={},add=t => (tab,g,k,l,...a) => CTL[k]=t === 'r' ? {t,min:a[0],max:a[1],d:a[2],step:a[3]||1} : {t,d:a.at(-1)};
  const defs=src.split('\n').filter(l => /^[RCB]\('/.test(l)).join('\n');
  new Function('R','C','B','PALS',defs)(add('r'),add('c'),add('b'),[]);
  const from=src.indexOf('const PROFILES=['),PROFILES=new Function(src.slice(from,src.indexOf('\n];',from)+3)+'return PROFILES')();
  extendProfiles(PROFILES,CTL);
  assert.equal(new Set(PROFILES.map(p => p[0])).size,PROFILES.length,'two profiles share an id');
  for (const p of PROFILES) for (const k in p[2]) assert.ok(CTL[k] || ['txt','custom','pal'].includes(k),`${p[0]} sets an unknown control ${k}`);
  for (const p of PROFILES) assert.ok(PROFILE_GROUPS.includes(p[3]||'Classic'),p[0]);
  assert.deepEqual(PROFILES.filter(p => p[2].dust || p[2].scr || p[2].smud).map(p => p[0]),['damaged']);
  assert.deepEqual(PROFILES.filter(p => p[2].gblock).map(p => p[0]),[]);
});
