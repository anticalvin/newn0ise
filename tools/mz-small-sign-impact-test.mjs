import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Clutter } from '../projects/templates/open-world/clutter.js';
import { Flora } from '../projects/templates/open-world/flora.js';
import { Smash } from '../projects/templates/open-world/smash.js';
globalThis.document ??= {baseURI:"http://fixture.invalid/",createElement:()=>({getContext:()=>new Proxy({}, {get:()=>()=>{}})})};
globalThis.Image ??= class {};
const H=()=>0;
function fixture(speed) {
 const t={key:'fixture',ox:1000,oz:-1000,props:new THREE.Group(),data:{size:1000,buildings:[],roads:[{id:41,c:'residential',p:[1000,5000,9000,5000]}]}};
 const w={regionKey:'capetown',group:new THREE.Group(),origin:{x:1000,z:-1000},graph:{cells:new Map()},bi:{resolve:()=>({moved:false}),inside:()=>false},life:{stalls:{near:()=>false}},a:{},surfaceOn:false,flora:new Flora(),groundAt:H,tileAt:()=>t,focus:()=>w.car,driving:true,car:null};
 w.clutter=new Clutter(w); const S=w.clutter.build(t,H);
 const q=[...S.cells.values()].flatMap(c=>c.small).find(q=>q[4]==='sign'); assert.ok(q?.[6]?.geometry.attributes.color);
 // Use actual generated model and source slot; keep unrelated furniture out of fixture sweep.
 for(const c of S.cells.values())c.small=c.small.filter(v=>v===q);
 w.car={x:t.ox+q[0],z:t.oz+q[2]-2,y:0,yaw:0,speed};
 const smash=new Smash(w);const matrix=()=>{const m=new THREE.Matrix4();q[6].getMatrixAt(q[7],m);return m;};
 return {w,S,q,smash,matrix};
}
for (const speed of [3,40]) test(`generated kerb sign tips whole at ${speed}m/s`,()=>{
 const {w,S,q,smash,matrix}=fixture(speed), before=matrix(), count=q[6].count, geo=q[6].geometry;
 smash.drive(w.car,1/60);assert.ok(q.gone);assert.deepEqual(matrix().elements,before.elements,'intact on impact frame');
 for(let i=0;i<36;i++)smash.tiltSigns(1/60);
 const after=matrix(),scale=new THREE.Vector3().setFromMatrixScale(after);assert.ok(Math.abs(scale.x-1)<1e-6&&Math.abs(scale.y-1)<1e-6&&Math.abs(scale.z-1)<1e-6);
 assert.ok(after.elements[5]<.2);assert.equal(q[6].geometry,geo);assert.equal(q[6].count,count);assert.equal(smash.d.l.length,0);assert.equal(smash.signTilts.length,0);
 assert.deepEqual(after.elements.slice(12,15),before.elements.slice(12,15));
 smash.drive(w.car,1/60);assert.equal(smash.stats.broken,1);
});
