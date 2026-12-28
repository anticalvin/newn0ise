// Official release-browser smoke: real WebGL shader compile + per-pixel readback with original packed geometry.
import fs from 'node:fs';import assert from 'node:assert/strict';import {build} from 'esbuild';
import {launch} from './cdp.mjs';
import {Kit,weld} from '../projects/templates/open-world/stage.js';
import {CAN_MODEL_ID,PACKET_MODEL_ID} from '../projects/templates/open-world/can-brand-material.js';
const json=JSON.parse(fs.readFileSync(new URL('../data/world/za/kit.json',import.meta.url)));
const bytes=fs.readFileSync(new URL('../data/world/za/kit.bin',import.meta.url));const oldFetch=globalThis.fetch;let K;
try{globalThis.fetch=async()=>({json:()=>json,arrayBuffer:()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)});K=new Kit('fixture:');await K.load();}finally{globalThis.fetch=oldFetch;}
function fixture(id){
 const g=weld(K,[[id,0,0,0,0,0xffffff]],false,0,0,true).g;
 return JSON.stringify({attr:Object.fromEntries(Object.entries(g.attributes).map(([n,a])=>[n,{array:Array.from(a.array),size:a.itemSize,normalized:a.normalized,type:a.array.constructor.name}])),indices:[...g.index.array],groups:g.groups});
}
const files={'/brand-qa.html':['text/html','<!doctype html><html><body style="background:#222;color:white;margin:0"><pre>running</pre><script type="module" src="/brand-qa.js"></script></body></html>'],'/browser/can.json':['application/json',fixture(CAN_MODEL_ID)],'/browser/packet.json':['application/json',fixture(PACKET_MODEL_ID)]};
const compiled=await build({entryPoints:[new URL('./brand-gpu-harness.js',import.meta.url).pathname],bundle:true,write:false,format:'esm',platform:'browser'});files['/brand-qa.js']=['text/javascript',compiled.outputFiles[0].contents];
const b=await launch({width:1000,height:1350,request:(q,r)=>{const f=files[q.url];if(!f)return false;r.writeHead(200,{'content-type':f[0]});r.end(f[1]);return true;}});
try{await b.open('/brand-qa.html',"document.body.dataset.done==='1'");const text=await b.eval("document.querySelector('pre').textContent");const result=JSON.parse(text);console.log(JSON.stringify(result));fs.mkdirSync('tools/out/brand',{recursive:true});await b.shot('tools/out/brand/qa.png');const captures=await b.eval('window.nativeBrandCaptures||{}');for(const [name,data] of Object.entries(captures)){assert.match(name,/^(spaza-rear|streetlife-table)-(fallback|ready)$/);assert.match(data,/^data:image\/png;base64,/);fs.writeFileSync('tools/out/brand/'+name+'.png',Buffer.from(data.split(',')[1],'base64'));}assert.equal(result.pass,true,JSON.stringify(result));assert.equal(b.errors.length,0,b.errors.join('\n'));}finally{b.close();}
