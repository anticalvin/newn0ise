// Headless regression for the native writer and reader. Use their actual source with
// small scene-service fixtures, not an alternative JSON encoder, renderer or mock ZIP.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';
const src=fs.readFileSync(process.env.N0_3D_SOURCE||new URL('../src/studio3d.js',import.meta.url),'utf8');
const section=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const make=()=>{
  const S={objs:[],mask:{}},pos=new THREE.Vector3(),PRIMS={Cylinder:()=>new THREE.CylinderGeometry()};
  let id=0;
  const registerObject=(name,root,kind,{meta})=>{const holder=new THREE.Group();holder.add(root);const o={name,id:++id,root,kind,meta,holder,vis:true};S.objs.push(o);return o;};
  const noop=()=>{};
  const c={THREE,S,PRIMS,registerObject,uPush:noop,setTimeout:noop,Blob,TextEncoder,TextDecoder,Uint8Array,Uint32Array,DataView,ArrayBuffer,
    removeObj:id=>{S.objs=S.objs.filter(o=>o.id!==id);},objById:id=>S.objs.find(o=>o.id===id),
    MS:null,scene:new THREE.Scene(),SKY:{},LIGHTO:{},GROUNDO:{},camera:{position:pos},controls:{target:pos,update:noop},apprOf:o=>o.ap,apprPut:(o,a)=>{o.ap=a;},
    LGT:{state:()=>null},applyView:noop,renderObjList:noop,refreshInspector:noop,bump:noop,toast:noop,console};
  vm.createContext(c);
  vm.runInContext([section('function addPrimitive(k){','\n}'),'}',
    section('const crcT=', 'const PSKIP'),section('async function projectFiles(){','/* ---------- send the selected mesh'),section('async function loadProject(u8){','window.__bvhBench')].join('\n'),c);
  return c;
};
test('renamed originals and copies survive native save/reopen; display names are not constructors',async()=>{
  const c=make();
  for(const [name,x,colour] of [['Column',1,0x123456],['Column copy',4,0x654321],['Sphere',8,0x112233]]){
    const o=c.addPrimitive('Cylinder');o.name=name;o.holder.position.x=x;o.root.material.color.setHex(colour);
  }
  const {files,skipped}=await c.projectFiles();assert.equal(skipped.length,0);
  const d=make();await d.loadProject(new Uint8Array(await c.zipStore(files).arrayBuffer()));
  assert.deepEqual(d.S.objs.map(o=>[o.name,o.holder.position.x,o.root.geometry.type,o.root.material.color.getHex()]),[['Column',1,'CylinderGeometry',0x123456],['Column copy',4,'CylinderGeometry',0x654321],['Sphere',8,'CylinderGeometry',0x112233]]);
});
test('legacy native items without a primitive field reopen by their original primitive name',async()=>{
  const c=make();c.addPrimitive('Cylinder');const {files}=await c.projectFiles();const doc=JSON.parse(new TextDecoder().decode(files['project.json']));delete doc.items[0].primitive;files['project.json']=new TextEncoder().encode(JSON.stringify(doc));
  const d=make();await d.loadProject(new Uint8Array(await c.zipStore(files).arrayBuffer()));assert.equal(d.S.objs[0].root.geometry.type,'CylinderGeometry');
});
