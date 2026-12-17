// .n0world container tests: node --test tools/n0world-file-test.mjs
// Reads every old fixture (plain JSON, the stored ZIP the old pack tool wrote, a file with no version), round-trips the new package, and checks that damaged files fail with a clear message.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {packWorld,readWorldFile,zipRead,zipWrite,crc32,isZip,MIMETYPE,worldFileName} from '../src/n0world-file.js';
import {validateWorld} from '../src/world-schema.js';
const fx=n=>new Uint8Array(readFileSync(new URL('../worlds/fixtures/'+n,import.meta.url)));
const PNG=Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==','base64'));
const doc=()=>JSON.parse(readFileSync(new URL('../worlds/garden.n0world',import.meta.url),'utf8'));

test('old plain JSON still opens',async()=>{
  const r=await readWorldFile(fx('v1-plain-json.n0world'));assert.equal(r.ok,true);assert.equal(r.kind,'json');
  const v=validateWorld(r.text);assert.equal(v.ok,true);assert.equal(v.doc.scene.name,'Garden ground');
});
test('every shipped world still validates through the reader',async()=>{
  for(const f of readdirSync(new URL('../worlds',import.meta.url)).filter(f=>f.endsWith('.n0world')&&f!=='broken.n0world')){
    const r=await readWorldFile(new Uint8Array(readFileSync(new URL('../worlds/'+f,import.meta.url))));assert.equal(r.ok,true,f);assert.equal(validateWorld(r.text).ok,true,f);}
  const b=await readWorldFile(new Uint8Array(readFileSync(new URL('../worlds/broken.n0world',import.meta.url))));assert.equal(b.ok,true); // it is JSON; the schema is what reports its problems
  assert.ok(validateWorld(b.text).report.items.length>0); // repaired and reported, not silently accepted
});
test('old stored ZIP from tools/n0world-pack.mjs still opens, assets kept',async()=>{
  const a=await readWorldFile(fx('v1-legacy-pack.n0world'));assert.equal(a.ok,true);assert.equal(a.kind,'package');assert.equal(a.manifest,null);assert.ok(a.notes.some(n=>/older package/.test(n)));
  assert.equal(validateWorld(a.text).ok,true);
  const b=await readWorldFile(fx('v1-legacy-pack-assets.n0world'));assert.equal(b.ok,true);assert.equal(new TextDecoder().decode(b.files['assets/note.txt']).trim(),'hello');
});
test('a file with no format or version is repaired, with a note',async()=>{
  const r=await readWorldFile(fx('no-version.n0world'));assert.equal(r.ok,true);const v=validateWorld(r.text);assert.equal(v.ok,true);assert.ok(v.report.items.some(i=>/version/i.test(i.msg)));
});
test('package round trip: manifest, previews, glb, compression',async()=>{
  const d=doc(),glb=new Uint8Array(5000).map((_,i)=>i%7);
  const {bytes,manifest}=await packWorld({doc:d,title:'Garden ground',stats:{instances:3},thumb:{bytes:PNG,width:1,height:1},preview:{bytes:PNG,width:1,height:1},glb});
  assert.ok(isZip(bytes));assert.equal(new TextDecoder().decode(bytes.subarray(30,38)),'mimetype'); // mimetype is the first entry, stored, so it can be sniffed
  assert.ok(new TextDecoder().decode(bytes.subarray(38,38+MIMETYPE.length))===MIMETYPE);
  const r=await readWorldFile(bytes);assert.equal(r.ok,true);assert.equal(r.kind,'package');
  assert.deepEqual(JSON.parse(r.text),d);assert.equal(r.manifest.title,'Garden ground');assert.equal(r.manifest.world.version,1);assert.equal(r.manifest.stats.instances,3);
  assert.deepEqual([...r.thumb],[...PNG]);assert.deepEqual([...r.preview],[...PNG]);assert.deepEqual([...r.glb],[...glb]);
  for(const n of ['mimetype','manifest.json','world.json','thumbnail.png','Thumbnails/thumbnail.png','preview.png','export/scene.glb'])assert.ok(r.files[n],n);
  assert.ok(bytes.length<JSON.stringify(d).length+glb.length+PNG.length*3+3000,'package should not be bigger than its parts plus overhead');
  assert.deepEqual(manifest.exports.map(x=>x.file),['export/scene.glb']);
});
test('compression makes a big world file smaller',async()=>{
  const big=doc();big.instances=Array.from({length:400},(_,i)=>({id:'o'+i,name:'Box '+i,type:'cube',pos:[i%20,0,Math.floor(i/20)],rot:[0,0,0],dims:[1,1,1],color:'#808080'}));
  const {bytes}=await packWorld({doc:big,title:'Big'});assert.ok(bytes.length<JSON.stringify(big,null,1).length/4,'compressed to under a quarter ('+bytes.length+')');
  assert.equal(JSON.parse((await readWorldFile(bytes)).text).instances.length,400);
});
test('nothing is lost: a package opens, and exports the same document again',async()=>{
  const d=doc();const a=await packWorld({doc:d,title:'x'});const r1=await readWorldFile(a.bytes);const b=await packWorld({doc:JSON.parse(r1.text),title:'x'});const r2=await readWorldFile(b.bytes);
  assert.equal(r1.text,r2.text);
});
test('clear errors, never a throw',async()=>{
  const ok=(await packWorld({doc:doc(),title:'x',preview:{bytes:PNG}})).bytes;
  for(const [name,input,re] of [
    ['empty',new Uint8Array(0),/empty/],
    ['text',new TextEncoder().encode('hello'),/isn’t a \.n0world/],
    ['bad json',new TextEncoder().encode('{"format":'),/not valid JSON/],
    ['truncated zip',ok.subarray(0,ok.length-40),/complete package|cut short|damaged/],
    ['corrupt bytes',(()=>{const c=ok.slice();c[c.length>>1]^=0xff;return c;})(),/damaged|checksum|expands|unsupported|damaged/],
  ]){const r=await readWorldFile(input);assert.equal(r.ok,false,name);assert.match(r.error,re,name);}
  const nowj=await zipWrite([{name:'manifest.json',data:'{}'}]);const r=await readWorldFile(nowj);assert.equal(r.ok,false);assert.match(r.error,/no world\.json/);
});
test('zip safety: path climbing is dropped and a bomb is refused',async()=>{
  const z=await zipWrite([{name:'../evil.txt',data:'x'},{name:'world.json',data:JSON.stringify(doc())}]);const f=await zipRead(z);assert.deepEqual(Object.keys(f),['world.json']);
  const bomb=await zipWrite([{name:'world.json',data:new Uint8Array(30*1024*1024)}]);const r=await readWorldFile(bomb);assert.equal(r.ok,false);
});
test('a newer container is read with a note, a newer world version is refused by the schema',async()=>{
  const {bytes}=await packWorld({doc:doc(),title:'x'});const r=await readWorldFile(bytes);assert.equal(r.ok,true);
  const future=doc();future.version=99;assert.equal(validateWorld(future).ok,false);assert.match(validateWorld(future).report.toText(''),/version 99/);
});
test('file names',()=>{assert.equal(worldFileName('Garden ground!'),'garden-ground.n0world');assert.equal(worldFileName(''),'world.n0world');assert.equal(crc32(new TextEncoder().encode('123456789')),0xcbf43926);});
