import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {place} from '../projects/templates/neural-net/places.js';
import {SECTORS} from '../projects/templates/neural-net/data.js';

// No image quality assertions against this dummy canvas: the real renderer dossier
// supplies those. This makes the exact native geometry and scene contracts testable.
const context=new Proxy({measureText:s=>({width:String(s).length*12}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})}, {get:(q,k)=>q[k]??(()=>{})});
globalThis.document={createElement:()=>({width:1,height:1,getContext:()=>context})};
const scenes=new Map();
const load=id=>{if(!scenes.has(id)){const p=place(id);p.scene.updateMatrixWorld(true);scenes.set(id,p);}return scenes.get(id);};

test('flagship local profiles are bounded, actual portal positions and district things remain linked',()=>{
 for(const id of ['street','bar']){
   const P=load(id),S=SECTORS[id];assert.equal(P.grade.style,'console2');
   assert.ok(P.lit.wet<.3&&P.lit.haze<=.003&&P.lit.glow<=.65);
   for(const [name,p] of Object.entries(P.portals)){
     const l=S.links[name];assert.ok(l&&Math.abs(p.w-l.w)<1e-8&&Math.abs(p.h-l.h)<1e-8);
     assert.ok(Math.hypot(p.center.x-l.at[0],p.center.z-l.at[1])<=.061);
     assert.ok(Math.abs(p.center.y-((l.y||0)+l.h/2))<1e-6);
     assert.equal(p.leaves.length,l.kind==='door'?2:0);
   }
   assert.equal(Object.keys(P.portals).length,Object.values(S.links).filter(l=>id==='bar'||l.kind==='door').length);
   let n=0,uv=0;
   P.scene.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,a=g.attributes.position;if(!a)return;assert.ok(a.array.every(Number.isFinite));n+=(g.index?.count??a.count)/3;if(o.material.map&&g.attributes.uv)uv++;});
   assert.ok(n<1_200_000,id+' native geometry budget '+n);assert.ok(uv>=4,id+' UV-authored surfaces '+uv);
   console.log(id,n,'scene triangles;',uv,'material-mapped meshes');
 }
 assert.notEqual(load('garden').grade.style,'console2','the held moon should not be regraded through global defaults');
});

test('the four sculpted bar stools still support actual synchronized seat heights',()=>{
 const P=load('bar'),ray=new THREE.Raycaster(),S=SECTORS.bar;
 for(const id of ['s0','s1','s2','s3']){
   const T=S.things[id], [x,z]=T.at;
   // A ray through the central pad, below the canopy and above the published seat.
   ray.set(new THREE.Vector3(x,1.05,z),new THREE.Vector3(0,-1,0));ray.far=1.1;
   const hits=ray.intersectObject(P.scene,true);
   assert.ok(hits.some(h=>Math.abs(h.point.y-T.seat[0])<.026),id+' pad is not at the interaction anchor: '+hits.slice(0,4).map(h=>h.point.y));
 }
});
