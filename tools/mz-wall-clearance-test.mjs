import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {boundaryIndex,intersectionArea,ribbonRows,regularizeFenceRun,foldedYardGate,YARD_GATE_BOUNDS,YARD_GATE_HALF} from '../projects/templates/open-world/boundary-fit.js';
import {layout,ribbons,Stage,weld,Kit} from '../projects/templates/open-world/stage.js';
import {make,MORE} from '../projects/templates/open-world/kitmore.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {rasterizeTile,CELL,SURF} from '../projects/templates/open-world/surface.js';
const run=g=>{let t;do t=g.next();while(!t.done);return t.value;};
const square={id:4,p:[100,100,150,100,150,150,100,150]},B=make('facebrick').b;
const kink=[[509.6666666666667,650.3333333333334],[516.6666666666666,654.3333333333334],[517.6666666666666,656.3333333333334],[524,659]];
test('isolated sub-metre private raster dogleg is regularized only after a clear chord; real corners and curved boundaries stay intact',()=>{
 const [a,b,c,d]=kink;assert.deepEqual(regularizeFenceRun(kink,()=>true,()=>true),[a,d]);
 assert.deepEqual(regularizeFenceRun(kink,()=>false,()=>true),kink);assert.deepEqual(regularizeFenceRun(kink,()=>true,()=>false),kink);
 for(const v of [[[0,0],[6,0],[6,2],[12,2]],[[0,0],[6,0],[7,2],[10,7]],[[0,0],[6,0],[6,3],[12,3]],[[0,0],[6,0],[5,0],[12,0]]])assert.deepEqual(regularizeFenceRun(v,()=>true,()=>true),v);
});
test('folded gate follows its true jamb and surviving wall axis, never fills the passage or invents a detached leaf',()=>{
 for(const direction of [-1,1]){const w={x0:direction<0?12:0,z0:0,x1:direction<0?0:12,z1:0,gaps:[[6,.78]]},g={w,x:6,z:0},yaw=direction>0?0:Math.PI;
  const bays=[[['plaster',2.6,0,0,yaw],5.2],[['plaster',9.4,0,0,yaw],5.2]],p=foldedYardGate(g,bays,(x,z)=>z>0,()=>0);assert.ok(p);assert.ok(Math.abs(Math.sin(p.yaw))<1e-9);assert.ok(Math.abs(Math.abs(p.x-g.x)-(.78+YARD_GATE_HALF))<1e-9);assert.ok(p.z>=.34);assert.ok(Math.abs(p.x-g.x)-YARD_GATE_HALF>=.78-1e-8);
  assert.equal(foldedYardGate(g,bays,()=>false,()=>0),null);assert.equal(foldedYardGate(g,bays,()=>true,()=>0,()=>false),null);assert.equal(foldedYardGate(g,bays.map(([q,l])=>[[null,...q.slice(1)],l]),()=>true,()=>0),null);
 }
});
// Match every emitted yard leaf against its own source lot, exact jamb gap,
// aligned tangent and chosen offset. Not just a fixture where yaw is zero.
function gateProof(L,I,cls){
 const candidates=new Map(),key=(x,z)=>Math.floor(x/4)+','+Math.floor(z/4);for(const l of L.land.lots)for(const g of [l.gate,l.sideGate])if(g?.w.kind&&l.kind==='home'){const w=g.w,len=Math.hypot(w.x1-w.x0,w.z1-w.z0),ux=(w.x1-w.x0)/len,uz=(w.z1-w.z0)/len,u=(g.x-w.x0)*ux+(g.z-w.z0)*uz,gap=w.gaps.find(([c])=>Math.abs(c-u)<.02);if(!gap)continue;const k=key(g.x,g.z);(candidates.get(k)||candidates.set(k,[]).get(k)).push({g,ux,uz,gap,yaw:Math.atan2(-uz,ux),l});}
 const gates=L.items.filter(q=>q[0]==='yard-gate'&&q[9]),N=L.land.N;let maxError=0;
 for(const q of gates){let match=null;const [a,b]=key(q[1],q[3]).split(',').map(Number);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const c of candidates.get((a+i)+','+(b+j))||[]){const dx=q[1]-c.g.x,dz=q[3]-c.g.z,along=dx*c.ux+dz*c.uz,off=-dx*c.uz+dz*c.ux;if(Math.abs(Math.abs(along)-(c.gap[1]+YARD_GATE_HALF))<1e-5&&[.34,.5,.68].some(n=>Math.abs(Math.abs(off)-n)<1e-5)){match=c;break;}}assert.ok(match,JSON.stringify(q));const err=Math.abs(Math.sin(q[4]-match.yaw));maxError=Math.max(maxError,err);assert.ok(err<1e-8);assert.ok(!I.hit(q,YARD_GATE_BOUNDS));for(const s of [-1,0,1]){const x=q[1]+Math.cos(q[4])*YARD_GATE_HALF*s,z=q[3]-Math.sin(q[4])*YARD_GATE_HALF*s,k=Math.floor(z)*N+Math.floor(x);assert.equal(L.land.own[k],match.l.o);assert.notEqual(L.land.hard[k],3);assert.ok(![SURF.ROAD,SURF.PATH,SURF.WATER].includes(cls(x,z)));}}
 return {gates,maxError};
}

test('actual asymmetric facebrick bounds at turned/stretched location detect corners; a legal straight face join is not rejected',()=>{
 const I=boundaryIndex({buildings:[square]});
 assert(I.hit(['facebrick',9.8,0,9.8,-.7,0,-1,1,.7],B));assert(!I.hit(['facebrick',12.5,0,9.6,0,0,-1,1,1],B));assert(!I.hit(['facebrick',8,0,12,Math.PI/2,0,-1,1,.7],B));
 const native=new Kit(''),q=['facebrick',12.5,0,9.6,0,0xffffff,-1,1,1];
 const W=weld(native,[q],false,0,0).g;W.computeBoundingBox();assert(Math.abs(W.boundingBox.max.z-(q[3]+B[5]))<1e-5);
 const tile={t:{ox:0,oz:0},L:{items:[q]},cells:new Map(),boxes:new Map(),rooms:[],floors:new Map()};Stage.prototype.solid.call({w:{heightAt:()=>0,pavement:()=>0},kit:native},tile);assert.equal([...tile.boxes.values()].flat().length,1);
 const collider=[...tile.boxes.values()].flat()[0];assert.equal(collider.of,q);assert(collider.c[2]+collider.h[2]<10);
 assert.equal(intersectionArea([[10,10],[15,10],[15,15],[10,15]],12.5,9.6,0,B),0);
});
test('90 degree native ribbon has one shared join row, no inverted or duplicate overlapping triangles at the corner',()=>{
 const s={p:[[0,0],[4,0],[4,5]],w:.62,tone:0},g=ribbons([s],(x,z)=>x*.1+z*.07),P=g.attributes.position,I=g.index.array,m=3;
 const end=7*m,begin=end+m;for(let e=0;e<m;e++)assert.deepEqual([P.getX(end+e),P.getY(end+e),P.getZ(end+e)],[P.getX(begin+e),P.getY(begin+e),P.getZ(begin+e)]);
 let total=0;for(let i=0;i<I.length;i+=3){const a=I[i],b=I[i+1],c=I[i+2],area=((P.getX(b)-P.getX(a))*(P.getZ(c)-P.getZ(a))-(P.getZ(b)-P.getZ(a))*(P.getX(c)-P.getX(a)))/2;assert(area<0,'triangle front faces upward');total-=area;}assert(Math.abs(total-9*1.24)<.0002);
 for(let i=0;i<P.count;i++)assert(P.getY(i)>(P.getX(i)*.1+P.getZ(i)*.07));
 assert(ribbonRows([[0,0],[.4,0],[.4,.5]],.62).M[1]===null);assert(ribbonRows([[0,0],[2,0],[1.6,.2]],.62).M[1]===null);
});
for(const [r,k,min] of [['capetown','1_5',8000],['capetown','2_-9',4500],['johannesburg','-3_-6',7500],['durban','0_-6',14000]])test(r+' '+k+' mapped actual assembled wall bounds clear buildings, legitimate inventory retained',t=>{
 const f='data/world/za/'+r+'/t_'+k+'.json';if(!fs.existsSync(f)||!fs.existsSync('data/world/za/kit.json'))return t.skip('packed tile not checked out');
 const d=JSON.parse(fs.readFileSync(f)),kit=JSON.parse(fs.readFileSync('data/world/za/kit.json')).models,cache=new Map(),box=m=>{if(!cache.has(m))cache.set(m,kit[m]?.b||(MORE.includes(m)?make(m).b:null));return cache.get(m);};
 const H=new HeightField(d),S=rasterizeTile(d,1000),I=boundaryIndex(d),cls=(x,z)=>S.g[Math.floor(z/CELL)*S.n+Math.floor(x/CELL)],L=run(layout(d,r,(x,z)=>H.at(x,z),cls,()=>true,[],3700,7600,1500,[],null,box));
 const walls=L.items.filter(q=>q[7]);let checked=0,unknown=0;for(const q of walls){const b=box(q[0]);if(!b){unknown++;continue;}checked++;const hit=I.hit(q,b);assert(!hit,JSON.stringify({q,hit}));}
 assert(checked>=min,`${checked} legitimate native walls retained`);assert.equal(unknown,0);assert.equal(L.land.lots.length>0,true);const {gates,maxError}=gateProof(L,I,cls);assert.ok(gates.length>50,`${gates.length} safe gate leaves retained`);
 if(r==='capetown'&&k==='1_5'){
  const [a,,,d]=kink,fix=L.land.walls.find(w=>Math.hypot(w.x0-a[0],w.z0-a[1])<1e-6&&Math.hypot(w.x1-d[0],w.z1-d[1])<1e-6&&w.kind==='plaster');assert.ok(fix,'actual former 34° middle plaster bay is now one source chord');
  const yaw=Math.atan2(a[1]-d[1],d[0]-a[0]),dx=Math.cos(yaw),dz=-Math.sin(yaw),reg=walls.filter(q=>q[0]==='plaster'&&Math.abs((q[1]-a[0])*dz-(q[3]-a[1])*dx)<1e-5&&(q[1]-a[0])*dx+(q[3]-a[1])*dz>=0&&(q[1]-a[0])*dx+(q[3]-a[1])*dz<=fix.L);assert.ok(reg.length>=3);for(const q of reg)assert.ok(Math.abs(Math.sin(q[4]-yaw))<1e-8);
  if(fs.existsSync('data/world/za/kit.bin')){const bytes=fs.readFileSync('data/world/za/kit.bin'),K=new Kit('');K.unpack(JSON.parse(fs.readFileSync('data/world/za/kit.json')),bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));assert.deepEqual(K.get('yard-gate').b,YARD_GATE_BOUNDS);for(const q of [reg[1],gates[0]]){const basis=[Math.cos(q[4]),-Math.sin(q[4])],normal=[Math.sin(q[4]),Math.cos(q[4])];for(const far of [false,true]){const G=weld(K,[q],far,0,0).g,P=G.attributes.position;let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;for(let i=0;i<P.count;i++){const x=P.getX(i)-q[1],z=P.getZ(i)-q[3],u=x*basis[0]+z*basis[1],v=x*normal[0]+z*normal[1];minX=Math.min(minX,u);maxX=Math.max(maxX,u);minZ=Math.min(minZ,v);maxZ=Math.max(maxZ,v);}assert.ok(maxX-minX>1&&maxZ-minZ<.35,JSON.stringify({q,far,width:maxX-minX,depth:maxZ-minZ}));G.dispose();}const t={t:{ox:0,oz:0},L:{items:[q]},cells:new Map(),boxes:new Map(),rooms:[],floors:new Map()};Stage.prototype.solid.call({w:{heightAt:()=>0,pavement:()=>0},kit:K},t);const boxes=[...t.boxes.values()].flat();if(q[7]){assert.equal(boxes.length,1);assert.ok(Math.abs(Math.sin(2*Math.atan2(boxes[0].q[1],boxes[0].q[3])-q[4]))<1e-8);}else assert.equal(boxes.length,0,'open soft leaf must not block the route');}}
 }
 console.log(JSON.stringify({r,k,checked,unknown,clipped:L.clippedWalls,alignedGates:gates.length,maxAngleErrorRadians:Math.asin(maxError)}));
});
