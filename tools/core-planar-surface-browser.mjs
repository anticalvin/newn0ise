// Actual reflected camera in Chromium, independent of screen-space reflection.
import {browser} from './neural-net-play.mjs';import {build} from 'esbuild';import {createServer} from 'node:http';import assert from 'node:assert/strict';
const entry=`
import * as THREE from 'three';import {planarSurface} from './src/core/planar-surface.js';import {carMesh} from './src/core/vehicle.js';
const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(800,520);r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1;document.body.append(r.domElement);
const s=new THREE.Scene();s.background=new THREE.Color('#182532');s.add(new THREE.HemisphereLight('#cbdce9','#8f6243',3.5));const sun=new THREE.DirectionalLight('#ffc080',3);sun.position.set(0,7,5);s.add(sun);
function box(w,h,d,x,y,z,color,glow){let m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,emissive:glow?color:0,emissiveIntensity:glow?2:0,roughness:.56}));m.position.set(x,y+h*.5,z);s.add(m);return m}
box(14,.16,10,0,-.18,0,'#313945');box(14,2,.3,0,0,-4.7,'#23313b');box(.18,2,.4,-4,0,-4,'#ffad55',true);box(.18,2,.4,4,0,-4,'#55baff',true);box(2,.18,.1,0,1.5,-4.45,'#ffc077',true);
const car=carMesh(0x256fad,'sedan');car.position.set(0,.86,-2);s.add(car);
const surface=planarSurface(r,{width:9,depth:6,tint:'#8b98a4'});surface.root.position.set(0,.006,1);s.add(surface.root);
const c=new THREE.PerspectiveCamera(52,800/520,.1,80);c.position.set(2.8,2.8,7.5);c.lookAt(0,.6,-1);
window.capture=on=>{surface.setEnabled(on);r.render(s,c);const gl=r.getContext();return {active:surface.active,target:surface.target,renders:surface.renderCount,error:gl.getError()};};
window.controls=()=>{const alternate=planarSurface(r,{width:2,depth:2});const blocked=!alternate.active;surface.setEnabled(false);const acquired=alternate.setEnabled(true);alternate.dispose();surface.dispose();return {blocked,acquired};};
`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const srv=createServer((q,r)=>{if(q.url==='/entry.js'){r.setHeader('Content-Type','text/javascript');r.end(outputFiles[0].contents)}else{r.setHeader('Content-Type','text/html');r.end('<style>body{margin:0;background:black}</style><script type="module" src="entry.js"></script>')}});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const b=await browser({software:true,w:800,h:520});
try{const p=await b.page('http://127.0.0.1:'+srv.address().port,'typeof capture==="function"');
 const off=await p.eval('return capture(false)');assert.equal(off.active,false);await p.shot('/tmp/core-planar-off.jpg');
 const on=await p.eval('return capture(true)');assert.equal(on.active,true);assert.ok(on.renders>0);assert.equal(on.error,0);await p.shot('/tmp/core-planar-on.jpg');
 assert.deepEqual(await p.eval('return controls()'),{blocked:true,acquired:true});assert.ok(!p.errors.length,p.errors.join('\n'));console.log('PASS true planar reflected-camera render, bounded slot, matte fallback, release',on);
}finally{await b.close();srv.close();}
