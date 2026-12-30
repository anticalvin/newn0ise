import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ForestKit,FOREST_PROPS} from '../projects/templates/neural-net/forest-kit.js';
test('every reused forest asset is a tracked, documented, compact CC0 model',async()=>{
 const L=JSON.parse(await readFile('assets/neural/library.json','utf8')),map=new Map(L.props.map(x=>[x.id,x]));
 assert.equal(new Set(FOREST_PROPS).size,26);
 let bytes=0;
 for(const id of FOREST_PROPS){const p=map.get(id);assert.equal(p.licence,'CC0-1.0');assert.ok(p.by&&p.page&&p.from&&p.hash);const b=await readFile('assets/neural/'+p.file);assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.length,p.bytes);bytes+=b.length;}
 assert.ok(bytes<1_700_000);console.log('licensed forest model bytes',bytes);
 // Check the native Film integration entry points without fetching the browser library.
 const proto=ForestKit.prototype;
 assert.equal(typeof proto.trees,'function');assert.equal(typeof proto.plants,'function');
});
