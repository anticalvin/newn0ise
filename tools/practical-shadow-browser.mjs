// Native GPU fixture; no screenshots synthesized or post-process darkening.
// Matched scene+camera, one change: geometric visibility of the practical spot.
import {browser} from './neural-net-play.mjs';import {build} from 'esbuild';import {createServer} from 'node:http';import {mkdir,writeFile} from 'node:fs/promises';import assert from 'node:assert/strict';
const dir=process.argv[2]||'/tmp/practical-shadow';await mkdir(dir,{recursive:true});
const source=`
import * as THREE from 'three';
import {LocalLights} from './src/core/local-lights.js';
import {cel,air} from './projects/templates/neural-net/paint.js';
const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(800,500);r.setPixelRatio(1);r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.toneMapping=THREE.NeutralToneMapping;r.toneMappingExposure=1;document.body.append(r.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#15191e');scene.add(new THREE.HemisphereLight(0xaebbd5,0x302a20,.22));
const g=new THREE.Group();scene.add(g);const bank=new LocalLights(g,6);
bank.set(0,[-5,5,0],[3,0,0],{color:new THREE.Color(1,.8,.54),intensity:330,range:24,angle:.65,penumbra:.55});
const cam=new THREE.PerspectiveCamera(44,800/500,.1,80);cam.position.set(10,7,13);cam.lookAt(0,0,0);
const sky=air();sky.nnAir.value.set(90,120,0);const mats=[];
const mat=(color,metalness=0,roughness=.7)=>{const s=new THREE.MeshStandardMaterial({color,metalness,roughness}),c=cel({color,brush:0},sky);mats.push([s,c]);return s;};
const floor=mat('#aeb3ba'),stone=mat('#918575'),bronze=mat('#ad814e',.78,.25),blue=mat('#627f95',.15,.4);
const objects=[];function add(geo,m,x,y,z){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;scene.add(o);objects.push(o);return o;}
const f=add(new THREE.PlaneGeometry(24,20),floor,0,0,0);f.rotation.x=-Math.PI/2;f.castShadow=false;
add(new THREE.BoxGeometry(.22,2.9,3.2),stone,0,1.45,0);
add(new THREE.SphereGeometry(.6,32,20),bronze,3,.61,.4);add(new THREE.SphereGeometry(.6,32,20),blue,3,.61,3.7);
add(new THREE.BoxGeometry(.75,.7,.75),stone,-2,.35,-2.8);
const pts=[[2.8,.01,-.7],[2.8,.01,3.3],[-2.5,.01,0],[-3,.01,3.7],[5,.01,-.7]];
function sample(p){const v=new THREE.Vector3(...p).project(cam),x=Math.round((v.x+.5*2)*400),y=Math.round((v.y+1)*250),a=new Uint8Array(4),gl=r.getContext();gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,a);return {rgb:[...a.slice(0,3)],l:(a[0]*.2126+a[1]*.7152+a[2]*.0722)};}
window.draw=(on,style='pbr')=>{for(const o of objects){const m=mats.find(x=>x.includes(o.material));o.material=m[style==='pbr'?0:1];}
bank.shadows(cam.position,on);scene.updateMatrixWorld(true);r.render(scene,cam);r.render(scene,cam);return {style,on,pixels:pts.map(sample),draws:r.info.render.calls,triangles:r.info.render.triangles,active:bank.lights.filter(l=>l.castShadow).length,map:bank.shadow.chosen?.shadow.mapSize.x||0,renderer:r.getContext().getParameter(r.getContext().RENDERER)};};
`;
const {outputFiles}=await build({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});const s=createServer((q,r)=>q.url==='/entry.js'?r.setHeader('Content-Type','text/javascript').end(outputFiles[0].contents):r.setHeader('Content-Type','text/html').end('<!doctype html><style>body{margin:0}</style><script type="module" src="/entry.js"></script>'));await new Promise(r=>s.listen(0,'127.0.0.1',r));const b=await browser({software:true,w:800,h:500});
try{const p=await b.page('http://127.0.0.1:'+s.address().port,'typeof draw==="function"');const results=[];
for(const mode of ['pbr','cel'])for(const on of [false,true,false]){const x=await p.eval(`return draw(${on},'${mode}')`);results.push(x);await p.shot(dir+'/'+mode+'-'+(on?'occluded':'open')+'.jpg');}
for(const [base,fix,off] of [results.slice(0,3),results.slice(3,6)]){assert.equal(fix.active,1);assert.equal(fix.map,512);assert.equal(off.active,0);assert.deepEqual(off.pixels,base.pixels);assert.ok(fix.pixels[4].l<base.pixels[4].l*.72,JSON.stringify([base,fix]));assert.ok(Math.abs(fix.pixels[2].l-base.pixels[2].l)<5,JSON.stringify([base,fix]));}
assert.deepEqual(p.errors.filter(x=>!/404/.test(x)),[]);await writeFile(dir+'/measurements.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results));
}finally{await b.close();await new Promise(r=>s.close(r));}
