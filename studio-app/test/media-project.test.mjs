import test from 'node:test';
import assert from 'node:assert/strict';
import {packStudioMedia,readStudioMedia,videoGroups,PORTABLE_LIMIT} from '../media-project.mjs';
import {zipRead,zipWrite} from '../../src/n0world-file.js';
const layout={format:'n0ise-studio',version:2,activeArtboard:'a',layers:[{type:'video',id:'clip1',videoId:'src1',start:0,dur:1,trim:0,name:'Source'},{type:'video',id:'clip2',videoId:'src1',start:1,dur:1,trim:1},{type:'video',id:'camera',videoId:'live:cam'}],artboards:[{id:'a',layers:[]},{id:'b',layers:[{type:'video',id:'clip3',videoId:'src1'},{type:'video',id:'clip4',videoId:'src2'}]}]};
const asBlob=(n=3)=>new Blob([new Uint8Array(n).fill(42)],{type:'video/webm'});
test('portable archive deduplicates shared clips and inactive artboards, excludes live streams',async()=>{
 const queried=[],packed=await packStudioMedia(layout,id=>{queried.push(id);return asBlob(id==='src1'?3:2);});
 assert.deepEqual(queried,['src1','src2']);
 assert.equal(videoGroups(layout).get('src1').length,3);
 const out=await readStudioMedia(packed,x=>x);assert.deepEqual(out.doc,layout);
 assert.deepEqual([...out.blobs.keys()],['src1','src2']);
 assert.deepEqual(new Uint8Array(await out.blobs.get('src1').arrayBuffer()),new Uint8Array([42,42,42]));
});
test('layout-only documents keep the previous format; missing file or oversized media cannot silently save',async()=>{
 assert.equal(await packStudioMedia({layers:[{type:'video',videoId:'live:cam'}]},()=>assert.fail()),null);
 await assert.rejects(packStudioMedia(layout,()=>undefined),/Missing video source/);
 // A File-like reader must never allocate its oversized payload.
 await assert.rejects(packStudioMedia(layout,()=>({size:PORTABLE_LIMIT,arrayBuffer:()=>assert.fail()})),/exceeds 64 MB/);
});
test('malformed source package is rejected before the document is handed back',async()=>{
 const packed=await packStudioMedia(layout,()=>asBlob());
 const entries=await zipRead(await packed.arrayBuffer()),manifest=JSON.parse(new TextDecoder().decode(entries['manifest.json']));
 manifest.sources.pop();
 entries['manifest.json']=new TextEncoder().encode(JSON.stringify(manifest));
 const corrupt=new Blob([await zipWrite(Object.entries(entries).map(([name,data])=>({name,data})),{compress:false})]);
 await assert.rejects(readStudioMedia(corrupt,x=>x),/missing video sources/);
 await assert.rejects(readStudioMedia(new Blob(['Not a zip']),x=>x),/Invalid/);
});

test('conflicting per-clip fingerprints cannot silently package one shared source',async()=>{
 const project=structuredClone(layout),data=new Uint8Array([42,42,42]);
 const good=[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(n=>n.toString(16).padStart(2,'0')).join('');
 project.layers[0].videoHash=good;
 project.layers[1].videoHash='0'.repeat(64);
 await assert.rejects(packStudioMedia(project,()=>asBlob()),/Conflicting source metadata/);
 const valid=await packStudioMedia(layout,()=>asBlob()),files=await zipRead(await valid.arrayBuffer());
 files['project.n0studio.json']=new TextEncoder().encode(JSON.stringify(project));
 const corrupt=new Blob([await zipWrite(Object.entries(files).map(([name,data])=>({name,data})),{compress:false})]);
 await assert.rejects(readStudioMedia(corrupt,x=>x),/Conflicting source metadata/);
 project.layers[0].videoHash=project.layers[1].videoHash='0'.repeat(64);
 await assert.rejects(packStudioMedia(project,()=>asBlob()),/fingerprint does not match/);
});
