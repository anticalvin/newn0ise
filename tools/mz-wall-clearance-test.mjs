import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {boundaryIndex,intersectionArea,ribbonRows} from '../projects/templates/open-world/boundary-fit.js';
import {layout,ribbons,Stage,weld,Kit} from '../projects/templates/open-world/stage.js';
import {make,MORE} from '../projects/templates/open-world/kitmore.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {rasterizeTile,CELL} from '../projects/templates/open-world/surface.js';
const run=g=>{let t;do t=g.next();while(!t.done);return t.value;};
const square={id:4,p:[100,100,150,100,150,150,100,150]},B=make('facebrick').b;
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
 let total=0;for(let i=0;i<I.length;i+=3){const a=I[i],b=I[i+1],c=I[i+2],area=((P.getX(b)-P.getX(a))*(P.getZ(c)-P.getZ(a))-(P.getZ(b)-P.getZ(a))*(P.getX(c)-P.getX(a)))/2;assert(area>0);total+=area;}assert(Math.abs(total-9*1.24)<.0002);
 for(let i=0;i<P.count;i++)assert(P.getY(i)>(P.getX(i)*.1+P.getZ(i)*.07));
 assert(ribbonRows([[0,0],[.4,0],[.4,.5]],.62).M[1]===null);assert(ribbonRows([[0,0],[2,0],[1.6,.2]],.62).M[1]===null);
});
for(const [r,k,min] of [['capetown','1_5',8000],['capetown','2_-9',4500],['johannesburg','-3_-6',7500],['durban','0_-6',14000]])test(r+' '+k+' mapped actual assembled wall bounds clear buildings, legitimate inventory retained',t=>{
 const f='data/world/za/'+r+'/t_'+k+'.json';if(!fs.existsSync(f)||!fs.existsSync('data/world/za/kit.json'))return t.skip('packed tile not checked out');
 const d=JSON.parse(fs.readFileSync(f)),kit=JSON.parse(fs.readFileSync('data/world/za/kit.json')).models,cache=new Map(),box=m=>{if(!cache.has(m))cache.set(m,kit[m]?.b||(MORE.includes(m)?make(m).b:null));return cache.get(m);};
 const H=new HeightField(d),S=rasterizeTile(d,1000),I=boundaryIndex(d),L=run(layout(d,r,(x,z)=>H.at(x,z),(x,z)=>S.g[Math.floor(z/CELL)*S.n+Math.floor(x/CELL)],()=>true,[],3700,7600,1500,[],null,box));
 const walls=L.items.filter(q=>q[7]);let checked=0,unknown=0;for(const q of walls){const b=box(q[0]);if(!b){unknown++;continue;}checked++;const hit=I.hit(q,b);assert(!hit,JSON.stringify({q,hit}));}
 assert(checked>=min,`${checked} legitimate native walls retained`);assert.equal(unknown,0);assert.equal(L.land.lots.length>0,true);console.log(JSON.stringify({r,k,checked,unknown,clipped:L.clippedWalls}));
});
