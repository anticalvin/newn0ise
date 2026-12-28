import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Kit} from '../projects/templates/open-world/stage.js';
import {eggs,leafyFar} from '../projects/templates/open-world/leafy.js';
import {plants} from '../projects/templates/open-world/foliage.js';
const targets=['PN28-street-amenity-planter-seat-edge','SC03-street-cafe'];
const controls=['nature.fynbos-shrub','CR01-full-black-refuse','BY16-cabbage-row-planter','V20-fever-tree','V30-cabbage-tree','DS25-coastal-low-tree-planted-seating-island'];
const json=JSON.parse(readFileSync(new URL('../data/world/za/kit.json',import.meta.url),'utf8'));
const bytes=readFileSync(new URL('../data/world/za/kit.bin',import.meta.url)); const buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
for(const name of targets)json.models['fixture-original-'+name]=json.models[name];
const oldFetch=globalThis.fetch;globalThis.fetch=async()=>({json:async()=>json,arrayBuffer:async()=>buffer});
const kit=new Kit('fixture://');await kit.load();globalThis.fetch=oldFetch;
const hash=g=>createHash('sha256').update(Buffer.from(g.p.buffer,g.p.byteOffset,g.p.byteLength)).update(Buffer.from(g.n.buffer,g.n.byteOffset,g.n.byteLength)).update(Buffer.from(g.c.buffer,g.c.byteOffset,g.c.byteLength)).update(Buffer.from(g.i.buffer,g.i.byteOffset,g.i.byteLength)).digest('hex');
test('actual packed loader adds bounded leaf cards to only the two measured far assets',()=>{
 const counts=[[280,520],[1570,1750]];
 for(let k=0;k<targets.length;k++){
  const name=targets[k],g=kit.get('fixture-original-'+name).far,a=kit.get(name).far;
  assert.deepEqual([g.i.length/3,a.i.length/3],counts[k]);
  assert.equal(hash(a),hash(leafyFar(g,name)));assert.equal(kit.get(name).far,a);
  const leaf=new Set(eggs(g).flatMap(e=>e.v));
  for(let i=0;i<g.p.length;i++)if(!leaf.has(Math.floor(i/3))){assert.equal(a.p[i],g.p[i]);assert.equal(a.c[i],g.c[i]);assert.equal(a.n[i],g.n[i]);}
  assert.deepEqual([...a.i.subarray(0,g.i.length)],[...g.i]);
  for(const x of a.p)assert(Number.isFinite(x));for(const x of a.i)assert(x<a.p.length/3);
 }
 for(const name of controls){const g=kit.get(name).far;assert.equal(leafyFar(g,name),g);}
});
test('existing procedural atlas species still have leaf UVs in both full and lite',()=>{
 for(const [name,s] of Object.entries(plants())){
  if(!s.lite||name==='granite')continue; const uv=g=>g.attributes.uv;
  assert.ok(uv(s.geo)?.count>0);assert.ok(uv(s.lite)?.count>0);
 }
});
