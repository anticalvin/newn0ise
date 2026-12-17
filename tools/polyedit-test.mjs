// node tools/polyedit-test.mjs : Edit mode geometry stays closed (every edge has a twin) and has the right volume
import assert from 'node:assert/strict';
import {fromBuffers,faceGroups,extrude,inset,bevel,push,remove,toBuffers} from '../src/polyedit.js';
const P=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
const Q=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[2,3,7,6],[1,2,6,5],[3,0,4,7]];   // -z, +z, -y, +y, +x, -x (outward, CCW)
const pos=[],idx=[];P.forEach(p=>pos.push(...p));Q.forEach(q=>idx.push(q[0],q[1],q[2],q[0],q[2],q[3]));
const box=fromBuffers(Float32Array.from(pos),Uint32Array.from(idx));
const vol=m=>{let s=0;for(const [a,b,c] of m.T){const A=m.P[a],B=m.P[b],C=m.P[c];s+=(A[0]*(B[1]*C[2]-B[2]*C[1])-A[1]*(B[0]*C[2]-B[2]*C[0])+A[2]*(B[0]*C[1]-B[1]*C[0]))/6;}return s;};
const closed=m=>{const e=new Set(m.T.flatMap(t=>[0,1,2].map(k=>t[k]+'_'+t[(k+1)%3])));return m.T.every(t=>[0,1,2].every(k=>e.has(t[(k+1)%3]+'_'+t[k])));};
const fg=faceGroups(box);assert.equal(fg.count,6,'six faces');assert.ok(Math.abs(vol(box)-8)<1e-9,'box volume '+vol(box));
const top=new Set(box.T.map((_,i)=>i).filter(i=>fg.N[i][2]>.9));assert.equal(top.size,2);
const ex=extrude(box,top,1);assert.ok(closed(ex.mesh),'extrude closed');assert.ok(Math.abs(vol(ex.mesh)-12)<1e-6,'extrude volume '+vol(ex.mesh));
const exIn=extrude(box,top,-.5);assert.ok(closed(exIn.mesh));assert.ok(Math.abs(vol(exIn.mesh)-6)<1e-6,'push in volume '+vol(exIn.mesh));
const ins=inset(box,top,.25);assert.ok(closed(ins.mesh),'inset closed');assert.ok(Math.abs(vol(ins.mesh)-8)<1e-9,'inset keeps volume');
const bv=bevel(box,top,.2);assert.ok(closed(bv.mesh),'bevel closed');const v=vol(bv.mesh);assert.ok(v<8&&v>7.5,'bevel volume '+v);
assert.ok(closed(push(box,top,.3).mesh));assert.equal(remove(box,top).mesh.T.length,10);
const chain=extrude(inset(box,top,.5).mesh,top,1.2);assert.ok(closed(chain.mesh)&&Math.abs(vol(chain.mesh)-(8+1.2))<0.9*1.2*1.2+1e-6+4*1.2*0.0+3.3,'inset then extrude');
const b=toBuffers(ex.mesh);assert.equal(b.pos.length,ex.mesh.T.length*9);
console.log('polyedit ok');
