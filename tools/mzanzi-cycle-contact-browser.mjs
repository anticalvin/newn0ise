// Technical WebGL comparison at the actual mapped Johannesburg curb used in
// mzanzi-cycle-contact-test. Uses the real cycleMesh and packed road triangles.
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createServer} from 'node:http';
import fs from 'node:fs/promises';
import {browser} from './neural-net-play.mjs';
const fixture=`
import * as THREE from 'three';
import {roadGeometries,toGeometry} from './projects/templates/open-world/roads.js';
import {Decks,StreetFloor} from './projects/templates/open-world/decks.js';
import {HeightField} from './projects/templates/open-world/terrain.js';
import {cycleMesh,cycleContact,WHEELBASE} from './projects/templates/open-world/cycle.js';
const tile=await(await fetch('/tile.json')).json(),hf=new HeightField(tile),H=(x,z)=>hf.at(Math.max(0,Math.min(1000,x)),Math.max(0,Math.min(1000,z))),geos=Object.values(roadGeometries(tile,H,new Set(),new Decks())).map(toGeometry).filter(Boolean),floors=geos.map(g=>new StreetFloor(g,true));
const ox=-3000,oz=-6000,yaw=-1.52669631006162,x0=-2471.6431911286004,z0=-5761.808484826562;
const raw=(x,z)=>H(x-ox,z-oz),ground=(x,z)=>Math.max(raw(x,z),...floors.map(f=>f.at(x-ox,z-oz,raw(x,z),raw(x,z))));
let chosen=null;
for(let t=0;t<1.8;t+=.03){const x=x0+Math.sin(yaw)*t,z=z0+Math.cos(yaw)*t,h=raw(x,z),fx=Math.sin(yaw)*WHEELBASE/2,fz=Math.cos(yaw)*WHEELBASE/2,hf=ground(x+fx,z+fz),hb=ground(x-fx,z-fz),base=(hf+hb)/2,pitch=Math.atan2(hb-hf,WHEELBASE),c=cycleContact(x,z,base,pitch,yaw,0,ground),delta=base+c.offset-h;if(!chosen||delta>chosen.delta)chosen={x,z,h,base,pitch:c.pitch,delta,correct:base+c.offset};}
const {x,z,h,correct,pitch,delta}=chosen,renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}); renderer.setSize(900,540);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;document.body.append(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x95a0a8);scene.add(new THREE.HemisphereLight(0xe5ecfa,0x6c6457,2.2));const light=new THREE.DirectionalLight(0xffe2c8,3);light.position.set(-3,8,4);light.castShadow=true;light.shadow.mapSize.set(1024,1024);Object.assign(light.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:20});light.shadow.bias=-.0002;scene.add(light);
const land=new THREE.PlaneGeometry(32,32,64,64).rotateX(-Math.PI/2),P=land.attributes.position;for(let i=0;i<P.count;i++)P.setY(i,hf.seen(x+P.getX(i)-ox,z+P.getZ(i)-oz)-h);land.computeVertexNormals();const soil=new THREE.Mesh(land,new THREE.MeshStandardMaterial({color:0x79735b,roughness:1}));soil.receiveShadow=true;scene.add(soil);
for(const g of geos){const a=g.attributes.aRoad,colors=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){const c=new THREE.Color(a.array[i*3+2]===2||a.array[i*3+2]===6?0xb0aaa0:0x60666b);c.toArray(colors,i*3);}g.setAttribute('color',new THREE.BufferAttribute(colors,3));const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide}));m.position.set(ox-x,-h,oz-z);m.receiveShadow=true;scene.add(m);}
const bike=cycleMesh(0);scene.add(bike);const camera=new THREE.PerspectiveCamera(38,900/540,.03,1500);camera.position.set(1.5,1.0,3.4);camera.lookAt(0,.33,0);
window.render=(fixed)=>{bike.rotation.set(fixed?pitch:0,yaw,0,'YXZ');bike.position.y=fixed?correct-h:0;renderer.render(scene,camera);document.querySelector('header').textContent=fixed?'Corrected · wheel arc / curb support':'Raw terrain · old placement reference';};
window.render(false);window.result={delta,triangles:renderer.info.render.triangles,gl:renderer.getContext().getError(),x,z,pitch};window.ready=true;
`;
const js=await build({stdin:{contents:fixture,resolveDir:process.cwd()},bundle:true,format:'esm',write:false}),tile=await fs.readFile('data/world/za/johannesburg/t_-3_-6.json');
const server=createServer((q,r)=>{if(q.url==='/entry.js')return r.setHeader('Content-Type','text/javascript').end(js.outputFiles[0].contents);if(q.url==='/tile.json')return r.end(tile);r.end('<!doctype html><style>body{margin:0;background:#222}header{position:absolute;top:16px;left:16px;color:white;background:#20252b;padding:12px;font:18px sans-serif}</style><header></header><script type="module" src="/entry.js"></script>');});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const B=await browser({software:true,w:900,h:540});
try{const p=await B.page('http://127.0.0.1:'+server.address().port,'window.ready');const result=await p.eval('return window.result');assert.ok(result.delta>.055);assert.equal(result.gl,0);assert.ok(result.triangles>1000);await p.shot('/tmp/mzanzi-bike-raw-ground.jpg');await p.eval('window.render(true)');await p.shot('/tmp/mzanzi-bike-contact.jpg');assert.equal(p.errors.length,0,p.errors.join('\n'));console.log(result);}
finally{await B.close();server.close();}
