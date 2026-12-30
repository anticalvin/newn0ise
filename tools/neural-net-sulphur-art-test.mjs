import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {place} from '../projects/templates/neural-net/places.js';
import {SECTORS,collide} from '../projects/templates/neural-net/data.js';
import {STREET_INTERIORS} from '../projects/templates/neural-net/street-interiors.js';
import {decodeAfterLine} from '../projects/templates/neural-net/afterline-film.js';
import {STREET_REPLACEMENTS,streetAssetArt} from '../projects/templates/neural-net/street-art.js';
import {air} from '../projects/templates/neural-net/paint.js';
const ctx=new Proxy({measureText:s=>({width:String(s).length*12}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(q,k)=>q[k]??(()=>{})});globalThis.document={createElement:()=>({width:1,height:1,getContext:()=>ctx})};
const load=async id=>{const b=await readFile(new URL('../assets/neural/after-line/glb/'+id+'.glb',import.meta.url));return decodeAfterLine(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));};
const fallback=()=>({'news-kiosk':new THREE.Group(),'repair-planter':new THREE.Group()});
test('new original asset instances use exact existing kiosk and bin footprints, not new navigation blockers',async()=>{
 const P={scene:new THREE.Scene(),sky:air()},f=fallback(),a=streetAssetArt(P,f,load);await a.ready;assert.deepEqual(a.stats,{loaded:2,triangles:10252,failed:0});assert.ok(Object.values(f).every(x=>!x.visible));P.scene.updateMatrixWorld(true);
 const original=SECTORS.street.solid;assert.ok(original.some(s=>s[0]==='b'&&s[1]===7.7&&s[2]===-12.4&&s[3]===.75&&s[4]===1.25));assert.ok(original.some(s=>s[0]==='c'&&s[1]===7.2&&s[2]===9.6&&s[3]===.42));
 const groups=P.scene.children[0].children;for(const [i,q] of STREET_REPLACEMENTS.entries()){const m=groups.find(m=>m.name===q.name);assert.ok(m,q.name);assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));const bounds=new THREE.Box3().setFromObject(m);assert.ok(Math.abs(bounds.min.y-.16)<.001);if(q.name==='repair-planter'){const p=m.geometry.attributes.position,v=new THREE.Vector3();let radius=0;for(let j=0;j<p.count;j++){v.fromBufferAttribute(p,j).applyMatrix4(m.matrixWorld);if(v.y<.16+.31)radius=Math.max(radius,Math.hypot(v.x-q.at[0],v.z-q.at[2]));}assert.ok(radius<=.42+.015,'pot intersects sidewalk '+radius);}}
 a.dispose();assert.equal(P.scene.children.length,0);
});
test('failed or delayed assets cannot delete fallback or attach after scene disposal',async()=>{
 const f=fallback(),P={scene:new THREE.Scene(),sky:air()},a=streetAssetArt(P,f,async()=>{throw Error('fixture unavailable');});await a.ready;assert.ok(Object.values(f).every(x=>x.visible));assert.equal(a.stats.failed,2);a.dispose();
 let resolve;const promise=new Promise(r=>resolve=r),b=streetAssetArt(P,f,()=>promise);b.dispose();resolve(await load(STREET_REPLACEMENTS[0].id));await b.ready;assert.equal(P.scene.children.length,0);assert.ok(Object.values(f).every(x=>x.visible));
});
test('real source scene preserves all physical shop thresholds, overhead and gameplay anchors',async()=>{
 const old=globalThis.fetch;globalThis.fetch=async url=>{const b=await readFile(new URL('../assets/neural/after-line/glb/'+String(url).split('/').at(-1),import.meta.url));return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};};
 let P;try{P=place('street');await P.streetArt.ready;}finally{globalThis.fetch=old;}
 P.scene.updateMatrixWorld(true);assert.equal(P.streetArt.stats.loaded,2);
 const ray=new THREE.Raycaster(),mesh=[];P.scene.traverse(o=>{if(o.isMesh&&o.visible)mesh.push(o);});
 for(const d of STREET_INTERIORS){ray.set(new THREE.Vector3(d.side*7.05,1.6,d.doorZ),new THREE.Vector3(d.side,0,0));ray.far=2.25;const hits=ray.intersectObjects(mesh,false);assert.ok(hits.length===0,'visible break in '+d.name+' threshold: '+hits.slice(0,3).map(h=>h.distance));}
 for(const z of [26,18.6,8,-8,-20,-30]){const p={x:0,z};collide('street',p,.32);assert.ok(Math.hypot(p.x,p.z-z)<1e-8);}
 const portal=SECTORS.street.links.bar;assert.ok(Math.abs(P.portals.bar.center.z-portal.at[1])<.01);assert.ok(Object.keys(P.things).includes('coil-order'));
 const wall=P.scene.getObjectByName('charlies-circular-reveal');assert.ok(wall);
 for(const z of [-.9,7.3]){ray.set(new THREE.Vector3(6,2.05,z),new THREE.Vector3(1,0,0));ray.far=4;assert.equal(ray.intersectObject(wall,false).length,0,'circle must be open');ray.set(new THREE.Vector3(6,2.05,z+1.48),new THREE.Vector3(1,0,0));assert.ok(ray.intersectObject(wall,false).length>0,'opaque wall outside circular aperture');}
 let tris=0,uv=0;P.scene.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position;assert.ok(p.array.every(Number.isFinite));tris+=(g.index?.count??p.count)/3;if(o.material.map&&g.attributes.uv)uv++;});assert.ok(tris<340000,'budget '+tris);assert.ok(uv>=30,'material-resolved meshes '+uv);console.log('Sulphur exact scene',tris,'triangles;',uv,'mapped surfaces');
 P.streetArt.dispose();
});
