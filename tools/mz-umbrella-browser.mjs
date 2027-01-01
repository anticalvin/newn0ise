// Native WebGL fixture using actual Sim.render, Character and Umbrellas, not a
// mapped-world playthrough. CHROME=/path node tools/mz-umbrella-browser.mjs
import {build} from 'esbuild';
import {launch} from './cdp.mjs';
import assert from 'node:assert/strict';
const entry = `
import * as THREE from 'three';
import {Character} from './src/core/character.js';
import {makeShared} from './src/core/glsl.js';
import {Sim} from './projects/templates/open-world/sim.js';
import {RoadGraph} from './projects/templates/open-world/roads.js';
import {Umbrellas,owns,colorOf} from './projects/templates/open-world/umbrellas.js';
import {mark} from './projects/templates/open-world/aim.js';
const scene=new THREE.Scene(),renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(880,600);document.body.prepend(renderer.domElement);
scene.background=new THREE.Color('#808c93');scene.add(new THREE.HemisphereLight(0xc8e3ff,0x594637,2));
const sun=new THREE.DirectionalLight(0xffe5cf,2);sun.position.set(2,5,2);scene.add(sun);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.MeshStandardMaterial({color:0x4e5357,roughness:.8}));floor.rotation.x=-Math.PI/2;scene.add(floor);
const camera=new THREE.PerspectiveCamera(46,880/600,.05,100);camera.position.set(2.2,1.85,4.8);camera.lookAt(0,1.3,0);
const sim=new Sim(new RoadGraph());scene.add(sim.group);
const ped=Array.from({length:80},(_,i)=>({id:'fixture#p'+i,seed:15+i,kind:'ped',tier:'near',x:100,z:200,yaw:0,hue:.3,speed:1.3,gaitA:.1,gaitP:0})).find(owns);
sim.actors.set(ped.id,ped);sim.fx=100;sim.fz=200;
const w={a:{scene,weather:{rain:.6}},sim,origin:{x:100,z:200},focus:()=>({x:100,z:200})};
const umbrellas=new Umbrellas(w),c=new THREE.Color(),m=new THREE.Matrix4(),v=new THREE.Vector3();
const ch=new Character(makeShared(),{clips:false});scene.add(ch.root);ch.root.visible=false;
const ac={character:ch,root:ch.root,state:'free',plain:true,carryPose:null,yaw:0,rpos:new THREE.Vector3()};ped.rig=ac;
function result(expected){umbrellas.mesh.getMatrixAt(0,m);umbrellas.mesh.getColorAt(0,c);return {count:umbrellas.mesh.count,color:c.getHex(),wanted:colorOf(ped),error:expected.distanceTo(v.setFromMatrixPosition(m)),pose:ac.carryPose};}
window.proxy=()=>{for(let i=0;i<10;i++){sim.rng(ped);umbrellas.prepare(.1);sim.render(100,200,()=>0);umbrellas.render();}
renderer.render(scene,camera);sim.parts.foreL.getMatrixAt(0,m);return result(new THREE.Vector3(0,-.285,.008).applyMatrix4(m));};
window.full=()=>{ac.plain=false;ch.root.visible=true;ch.armR.up.rotation.x=-.62;ch.armR.lo.rotation.x=-1.72;sim.render(100,200,()=>0);umbrellas.render();renderer.render(scene,camera);return result(ch.limb('handR',new THREE.Vector3()));};
window.hidden=()=>{ac.plain=true;ch.root.visible=false;sim.frame++;umbrellas.render();renderer.render(scene,camera);return umbrellas.mesh.count;};
window.marks=()=>{const host=document.createElement('aside');host.style.cssText='position:fixed;left:0;bottom:0;display:flex;gap:4px;background:#7d878b;padding:2px';for(const k of ['three','chevron','cross','brackets','ring','dot']){const t=document.createElement('div');t.style.cssText='background:'+(['three','cross','ring'].includes(k)?'#26333d':'#d6d9db');t.innerHTML=mark(k,12,.5,null);host.append(t);}document.body.append(host);return host.children.length;};
`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const b=await launch({width:880,height:600,request(q,r){if(q.url==='/fixture'){r.writeHead(200,{'content-type':'text/html'});r.end('<style>body{margin:0;overflow:hidden}</style><script type="module" src="/entry.js"></script>');return true;}if(q.url==='/entry.js'){r.writeHead(200,{'content-type':'text/javascript'});r.end(outputFiles[0].contents);return true;}}});
try{
 assert.ok(await b.open('/fixture','typeof proxy==="function"'),'fixture ready');
 const p=await b.eval('proxy()');console.log('instanced',p);assert.equal(p.count,1);assert.equal(p.color,p.wanted);assert.ok(p.error<1e-5);
 if(process.env.UMBRELLA_SHOTS)await b.shot(process.env.UMBRELLA_SHOTS+'-proxy.png');
 const f=await b.eval('full()');console.log('rig hand',f);assert.equal(f.count,1);assert.equal(f.color,p.color);assert.ok(f.error<1e-5);
 assert.equal(await b.eval('marks()'),6);if(process.env.UMBRELLA_SHOTS)await b.shot(process.env.UMBRELLA_SHOTS+'-full-hud.png');
 assert.equal(await b.eval('hidden()'),0);assert.deepEqual(b.errors,[]);console.log('PASS actual Sim draw, WebGL instancing, Character anchor and cosmetic SVG overlays');
}finally{b.close();}
