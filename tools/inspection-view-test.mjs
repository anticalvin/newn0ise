import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {createInspectionView} from '../src/inspection-view.js';
import {createSceneTools} from '../src/scene-tools.js';
import {createSceneDoc} from '../src/scenedoc.js';

function fixture(){
 const scene=new THREE.Scene(),obj=(id,name)=>{const holder=new THREE.Group(),root=new THREE.Group();holder.name=name;root.name=name+' root';holder.add(root);scene.add(holder);return {id,name,vis:true,holder,root};};
 const a=obj(1,'Van'),b=obj(2,'Wheel'),hidden=obj(3,'Authored hidden');
 const part=(root,name,z)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(.1,.1,.02),new THREE.MeshStandardMaterial({color:0xaabbcc}));mesh.name=name;mesh.position.z=z;root.add(mesh);return mesh;};
 const skin=part(a.root,'Panel',.2),cage=new THREE.Group();cage.name='Cage';a.root.add(cage);
 const bar=part(cage,'Cage bar',.1),bar2=part(cage,'Cage bar 2',0),marker=part(a.root,'Hidden marker',.3);marker.visible=false;
 part(b.root,'Tyre',.4);part(hidden.root,'Hidden object part',.5);hidden.vis=false;hidden.holder.visible=false;
 scene.updateMatrixWorld(true);
 return {scene,objects:[a,b,hidden],a,b,hidden,skin,cage,bar,bar2,marker};
}
const visibleMeshes=scene=>{const out=[];scene.traverseVisible(n=>{if(n.isMesh)out.push(n.name);});return out;};
const authored=f=>f.objects.map(o=>({vis:o.vis,nodes:(()=>{const out=[];o.holder.traverse(n=>out.push([n.name,n.visible]));return out;})()}));
test('whole object and part solo hide only render branches and restore every authored eye',()=>{
 const f=fixture(),view=createInspectionView(),before=authored(f),all=visibleMeshes(f.scene);
 assert.deepEqual(all,['Panel','Cage bar','Cage bar 2','Tyre']);
 assert.equal(view.solo(f.a),true);
 assert.deepEqual(view.withView(f.objects,()=>visibleMeshes(f.scene)),['Panel','Cage bar','Cage bar 2']);
 assert.deepEqual(authored(f),before);
 assert.equal(view.soloPart(f.a,f.bar),true);
 assert.deepEqual(view.withView(f.objects,()=>visibleMeshes(f.scene)),['Cage bar']);
 assert.deepEqual(authored(f),before);
 // Nest one render helper inside another. Its pop cannot reveal the other roots.
 view.withView(f.objects,()=>{view.withView(f.objects,()=>assert.deepEqual(visibleMeshes(f.scene),['Cage bar']));assert.deepEqual(visibleMeshes(f.scene),['Cage bar']);});
 assert.deepEqual(authored(f),before);
 // Still restore flags after a GPU/renderer exception.
 assert.throws(()=>view.withView(f.objects,()=>{throw Error('GPU fixture');}),/GPU fixture/);
 assert.deepEqual(authored(f),before);
 assert.equal(view.clearObject(),true);assert.deepEqual(view.withView(f.objects,()=>visibleMeshes(f.scene)),['Cage bar','Tyre']);
 assert.equal(view.clearPart(),true);assert.deepEqual(view.withView(f.objects,()=>visibleMeshes(f.scene)),all);
});
test('real ray hits inspectable mesh, never an authored hidden or temporarily hidden surface',()=>{
 const f=fixture(),scope=createInspectionView(),ray=new THREE.Raycaster(new THREE.Vector3(0,0,1),new THREE.Vector3(0,0,-1));
 const hit=()=>ray.intersectObjects(scope.pickables(f.objects),false)[0].object.name;
 assert.equal(hit(),'Tyre');
 scope.solo(f.a);assert.equal(hit(),'Panel');
 scope.soloPart(f.a,f.bar);assert.equal(hit(),'Cage bar');
 assert.equal(scope.nodeVisible(f.a,f.marker),false);
 scope.clear();assert.equal(hit(),'Tyre');
});
test('selection, authored hide, missing part and deleted object never leave a blank stale inspection',()=>{
 const f=fixture(),scope=createInspectionView();
 assert.equal(scope.solo(f.hidden),false);assert.equal(scope.soloPart(f.a,f.marker),false);
 scope.solo(f.a);scope.soloPart(f.a,f.bar);
 scope.selection(f.b);assert.equal(scope.active,false);
 scope.solo(f.a);scope.soloPart(f.a,f.bar);f.bar.removeFromParent();
 assert.equal(scope.prune(f.objects),true);assert.equal(scope.part,null);assert.equal(scope.object,f.a);
 f.a.vis=false;f.a.holder.visible=false;scope.prune(f.objects);assert.equal(scope.active,false);
 scope.solo(f.b);f.objects.splice(1,1);scope.prune(f.objects);assert.equal(scope.active,false);
});
test('the actual scene tools solo action no longer mutates native visibility or undo snapshots',()=>{
 const f=fixture(),S={objs:f.objects,sel:f.a.id},inspection=createInspectionView(),before=authored(f);
 const doc=createSceneDoc({S,SURF:{},MAT:{}}),native=doc.snapScene();
 const tools=createSceneTools({THREE,S,controls:{addEventListener(){}},objById:id=>S.objs.find(o=>o.id===id),
   frameObj(){},bump(){},toast(){},renderObjList(){},inspection});
 assert.equal(tools.isolate(f.a),true);assert.equal(tools.alone,f.a.id);
 assert.deepEqual(authored(f),before);assert.deepEqual(doc.snapScene(),native);
 assert.deepEqual(inspection.withView(f.objects,()=>visibleMeshes(f.scene)),['Panel','Cage bar','Cage bar 2']);
 assert.equal(tools.isolate(f.a),false);assert.deepEqual(doc.snapScene(),native);
});
test('real full-scene GLB byte output unchanged while inspecting; deliberate eye state stays respected',async()=>{
 const f=fixture(),scope=createInspectionView();
 const old=globalThis.FileReader;
 globalThis.FileReader=class{
   readAsArrayBuffer(blob){blob.arrayBuffer().then(v=>{this.result=v;this.onloadend?.();});}
 };
 try{
   async function exportScene(){
     const group=new THREE.Group();for(const o of f.objects.filter(o=>o.vis))group.add(o.holder.clone(true));
     return Buffer.from(await new GLTFExporter().parseAsync(group,{binary:true,onlyVisible:true}));
   }
   const before=await exportScene();
   scope.solo(f.a);scope.soloPart(f.a,f.bar);
   assert.deepEqual(scope.withView(f.objects,()=>visibleMeshes(f.scene)),['Cage bar']);
   const during=await exportScene();assert.deepEqual(during,before,'full geometry export must not omit hidden-in-preview parts');
   const len=before.readUInt32LE(12),json=JSON.parse(before.toString('utf8',20,20+len)),names=json.nodes.map(n=>n.name);
   for(const n of ['Panel','Cage bar','Cage bar 2','Tyre'])assert.ok(names.includes(n),n);
   for(const n of ['Hidden marker','Hidden object part'])assert.ok(!names.includes(n),n);
   // The explicit inspection-only copy is a different, deliberate export.
   const subset=new THREE.Group();scope.withView(f.objects,()=>subset.add(f.a.holder.clone(true)));
   const out=Buffer.from(await new GLTFExporter().parseAsync(subset,{binary:true,onlyVisible:true}));
   const slice=JSON.parse(out.toString('utf8',20,20+out.readUInt32LE(12))).nodes.map(n=>n.name);
   assert.ok(slice.includes('Cage bar'));assert.ok(!slice.includes('Panel')&&!slice.includes('Cage bar 2')&&!slice.includes('Tyre'));
   assert.deepEqual(await exportScene(),before);
   scope.clear();assert.deepEqual(await exportScene(),before);
 }finally{if(old===undefined)delete globalThis.FileReader;else globalThis.FileReader=old;}
});
