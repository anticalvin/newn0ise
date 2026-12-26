// Documentation diagnostic only. Run from repository root:
// node docs/improvements-and-polish/south-africa/2026-12-26-parcel-seam-probe.mjs [git ref]
// Reads exact source at ref without modifying a checkout. Not an in-game test.
// Assumes the audited module shape (no other imports in lots.js).
import {execFileSync} from 'node:child_process';
const ref=process.argv[2] || '8468d5e175b6e4c2d9990da30bec0b1d180df85c';
const read=name=>execFileSync('git',['show',ref+':projects/templates/open-world/'+name],{encoding:'utf8'});
const hash=read('stalls.js').split('\n').find(l=>l.startsWith('export const h1 ='));
const surface=read('surface.js').split('\n').find(l=>l.startsWith('export const SURF ='));
const orig=read('lots.js');if(!hash||!surface||!orig.includes("import { h1 } from './stalls.js'")||!orig.includes("import { SURF } from './surface.js'"))throw Error('Audited code shape has changed; inspect imports and update diagnostic.');
let source=orig.replace("import { h1 } from './stalls.js';",hash).replace("import { SURF } from './surface.js';",surface);
const {survey,SURF}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const h=(id,x,z=34)=>({id,k:'house',h:4,p:[x,z,x+10,z,x+10,z+9,x,z+9].map(v=>v*10)});
const cls=(x,z)=>z>20&&z<28?SURF.ROAD:z>18&&z<30?SURF.PAVEMENT:SURF.NONE;
const run=(size,buildings)=>{const g=survey({size,buildings},cls,()=>({zone:'suburb'}));let t;do t=g.next();while(!t.done);return t.value};
const A=run(100,[h(1,32),h(2,58)]),B=run(50,[h(1,32)]),C=run(50,[h(2,8)]);
const seam=(S,off)=>S.walls.filter(w=>Math.max(w.x0,w.x1)+off>=45&&Math.min(w.x0,w.x1)+off<=55).map(w=>[w.x0+off,w.z0,w.x1+off,w.z1,w.a,w.b]);
const rows=[];for(const z of [36,40,44]) {const row=(S,lo,hi)=>Array.from({length:hi-lo+1},(_,n)=>S.own[z*S.N+lo+n]);rows.push({z,whole:row(A,45,54),split:row(B,45,49).concat(row(C,0,4).map(x=>x?2:0))});}
console.log(JSON.stringify({ref,oneBlock:seam(A,0),leftTile:seam(B,0),rightTile:seam(C,50),rows},null,2));
