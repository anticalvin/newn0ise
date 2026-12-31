import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createServer} from 'node:http';
import {browser} from './neural-net-play.mjs';
const code=`
import * as THREE from 'three';import {clipWallArt} from './projects/templates/open-world/wallart.js';
const r=new THREE.WebGLRenderer({preserveDrawingBuffer:true,antialias:false});r.setSize(240,160);document.body.append(r.domElement);
const s=new THREE.Scene();s.background=new THREE.Color(0x213040);s.add(new THREE.AmbientLight(0xffffff,3));
const c=new THREE.OrthographicCamera(-3,3,2,-2,.1,40);c.position.set(0,1,10);c.lookAt(0,1,0);
const hole={uHole:{value:new THREE.Vector4(0,0,0,0)},uHoleYaw:{value:0},uHoleY:{value:new THREE.Vector2(.2,1.8)}};
const m=new THREE.Mesh(new THREE.PlaneGeometry(5,2.5),clipWallArt(new THREE.MeshStandardMaterial({color:0xe76737,roughness:.9,side:THREE.DoubleSide}),hole));m.position.set(0,1,0);s.add(m);
window.draw=(active,origin)=>{m.position.x=origin;c.position.x=origin;c.lookAt(origin,1,0);hole.uHole.value.set(origin,0,active?1.1:0,active?0.5:0);r.render(s,c);const gl=r.getContext(),get=(x,y)=>{const b=new Uint8Array(4);gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b);return [...b]};return {center:get(120,80),outside:get(38,80),above:get(120,120),error:gl.getError()};};
`;
const {outputFiles}=await build({stdin:{contents:code,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const server=createServer((q,r)=>{if(q.url==='/entry.js')return r.setHeader('Content-Type','text/javascript').end(outputFiles[0].contents);r.setHeader('Content-Type','text/html').end('<script type="module" src="/entry.js"></script>');});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const B=await browser({software:true,w:240,h:160});
try{const p=await B.page('http://127.0.0.1:'+server.address().port,'typeof draw==="function"');const a=await p.eval('return draw(false,0)'),z=await p.eval('return draw(true,0)'),x=await p.eval('return draw(true,-1000)'),b=await p.eval('return draw(false,-1000)');console.log({a,z,x,b});assert.equal(a.error,0);assert.equal(z.error,0);assert.equal(x.error,0);assert.notDeepEqual(a.center,z.center);assert.deepEqual(a.outside,z.outside);assert.deepEqual(a.above,z.above);assert.deepEqual(z,x);assert.deepEqual(a,b);assert.ok(!p.errors.some(e=>/shader|GL_INVALID|WebGLProgram/i.test(e)),p.errors.join('\n'));console.log('PASS native decal cutaway, unaffected exterior, exact floating-origin and reset');}finally{await B.close();server.close();}
