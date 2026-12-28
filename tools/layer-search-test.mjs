import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {createLayerBaselines} from '../src/scenekit.js';
import {layerRecords,searchLayers,visibleLayerRecords,LAYER_SEARCH_PAGE,bindLayerActivation} from '../src/layer-search.js';
const group=(name,parent)=>{const n=new THREE.Group();n.name=name;parent?.add(n);return n;};
const mesh=(name,parent,materialName)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({name:materialName}));m.name=name;parent.add(m);return m;};
test('queries find nested descendant and named surface even when visibility or hierarchy would hide it',()=>{
 const root=group('Scene'),body=group('Cab',root),bone=new THREE.Bone();body.add(bone);
 const door=group('Rear Door',body),trim=group('Trím',door),metal=mesh('Café_Panel',trim,'Brushed-steel');
 trim.visible=false;const records=layerRecords(root,'Detailed Vehicle');
 assert.deepEqual(records.map(r=>r.path),['','0','0.1','0.1.0','0.1.0.0']);
 assert.equal(records[0].name,'Detailed Vehicle');
 assert.equal(searchLayers(records,'cafe panel steel rear').rows[0].n,metal);
 assert.equal(searchLayers(records,'#0.1.0.0').rows[0].n,metal);
 assert.equal(searchLayers(records,'missing').total,0);
 assert.equal(trim.visible,false);assert.deepEqual(metal.userData,{});
 assert.equal(searchLayers(records,'TRIM').total,2);
});
test('duplicate names disambiguate by structural path, real material names preferred over view overrides',()=>{
 const root=group('root'),left=group('Left',root),right=group('Right',root);
 const a=mesh('Bracket',left,'Gold'),b=mesh('Bracket',right,'Silver');
 b.userData._mat=new THREE.MeshStandardMaterial({name:'Anodized Aluminium'});
 const r=layerRecords(root,'Thing'),hit=searchLayers(r,'bracket');
 assert.equal(hit.total,2);assert.deepEqual(hit.rows.map(x=>x.path),['0.0','1.0']);
 assert.equal(searchLayers(r,'right anodized').rows[0].n,b);
 assert.equal(searchLayers(r,'#0.0').rows[0].n,a);
 assert.equal(searchLayers(r,'silver').total,0);
 assert.equal(searchLayers(r,'#').rows[0].n,root);
});
test('bounded, deterministic pagination includes all matches without duplicate paths',()=>{
 const root=group('Assembly');
 for(let i=0;i<623;i++){const n=group('seam '+String(i).padStart(3,'0'),root);n.visible=i%3===0;}
 const r=layerRecords(root,'Assembly'),first=searchLayers(r,'seam',0,1000);
 assert.equal(first.total,623);assert.equal(first.rows.length,LAYER_SEARCH_PAGE);assert.equal(first.pages,13);
 const paths=[];for(let i=0;i<first.pages;i++)paths.push(...searchLayers(r,'seam',i).rows.map(x=>x.path));
 assert.equal(paths.length,623);assert.equal(new Set(paths).size,623);
 const last=searchLayers(r,'seam',999);assert.equal(last.page,12);assert.equal(last.rows.length,47);
 assert.equal(last.last,623);assert.equal(searchLayers(r,'seam',-42).page,0);
 assert.equal(root.children.filter(x=>x.visible).length,208);
 const folded=new Set(),open=new Set(['']);
 assert.equal(visibleLayerRecords(r,folded).length,1);
 assert.equal(visibleLayerRecords(r,open).length,624);
 assert.equal(searchLayers(visibleLayerRecords(r,open),'').rows.length,48);
 assert.equal(searchLayers(r,'seam').total,623,'search bypasses collapsed ordinary tree');
});

test('actual layer selection reset-snapshot helper leaves scene and GLB unchanged; baseline survives edits',async()=>{
 const root=group('Assembly'),part=mesh('Seam',root,'Steel');part.position.set(.2,.4,.8);
 const old=globalThis.FileReader;
 globalThis.FileReader=class{readAsArrayBuffer(blob){blob.arrayBuffer().then(v=>{this.result=v;this.onloadend?.();});}};
 try{
  const exportScene=async()=>Buffer.from(await new GLTFExporter().parseAsync(root.clone(true),{binary:true,onlyVisible:true}));
  const native=JSON.stringify(root.toJSON()),before=await exportScene();
  const b=createLayerBaselines(THREE);
  const n=b.node(part),m=b.material(part.material);
  assert.deepEqual(n.p,[.2,.4,.8]);assert.equal(n.name,'Seam');
  assert.equal(JSON.stringify(root.toJSON()),native);
  assert.deepEqual(await exportScene(),before,'opening a part must not add reset data as GLB extras');
  part.name='Changed';part.position.x=1;part.material.roughness=.9;
  assert.equal(b.node(part).name,'Seam');assert.equal(b.nodePeek(part),n);
  assert.equal(b.material(part.material),m);assert.equal(b.materialPeek(part.material),m);
  part.name=n.name;part.position.fromArray(n.p);part.material.roughness=m.r;
  assert.deepEqual(await exportScene(),before,'restore baseline gives identical geometry/material GLB bytes');
 }finally{if(old===undefined)delete globalThis.FileReader;else globalThis.FileReader=old;}
});

test('focused layer result activates once on Enter or Space despite editor keyboard shortcuts',()=>{
 const handlers={},button={addEventListener(type,fn){handlers[type]=fn;}};
 let count=0;bindLayerActivation(button,()=>{count++;});
 const evt=(type,key,repeat=false)=>{const e={key,repeat,prevented:false,stopped:false,preventDefault(){this.prevented=true;},stopPropagation(){this.stopped=true;}};handlers[type](e);return e;};
 const enter=evt('keydown','Enter');
 assert.equal(count,1);assert.equal(enter.prevented,true);assert.equal(enter.stopped,true);
 assert.equal(evt('keydown','Enter',true).prevented,true);assert.equal(count,1);
 assert.equal(evt('keyup','Enter').prevented,true);assert.equal(count,1);
 assert.equal(evt('keydown',' ').stopped,true);assert.equal(count,2);
 assert.equal(evt('keyup',' ').stopped,true);assert.equal(count,2);
 assert.equal(evt('keydown','Tab').prevented,false);assert.equal(count,2);
 handlers.click({});assert.equal(count,3,'mouse/touch/assistive click still works');
});
