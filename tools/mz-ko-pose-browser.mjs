// Native WebGL proof of the real fallback KO pose and normal recovery in an
// original flat-floor fixture, not a full mapped-world session.
import {build} from 'esbuild';import {launch} from './cdp.mjs';import assert from 'node:assert/strict';
const entry=`
import * as THREE from 'three';
import {fixture,frame,head} from './tools/mz-ko-fixture.mjs';
const x=fixture(),{a,p,w}=x;const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(900,550);document.body.append(r.domElement);a.scene.background=new THREE.Color('#6a7d8e');a.scene.add(new THREE.HemisphereLight(0xf5e9d2,0x3c4847,2));const sun=new THREE.DirectionalLight(0xffe3be,2);sun.position.set(4,7,3);a.scene.add(sun);const ground=new THREE.Mesh(new THREE.PlaneGeometry(20,20),new THREE.MeshStandardMaterial({color:0x6d7479}));ground.rotation.x=-Math.PI/2;a.scene.add(ground);const camera=new THREE.PerspectiveCamera(38,900/550,.05,40);camera.position.set(3.7,2.65,4.2);camera.lookAt(0,.7,0);
const paint=()=>r.render(a.scene,camera);p.render(1,1/60);paint();
window.knock=()=>{p.character.poser=c=>{c.body.position.set(0,.96,0);c.body.rotation.set(0,0,0);};p.poseOverride={act:'sit',t:1,hold:true};p.state='dead';p.hp=0;frame(x,60);paint();return {head:head(p),body:p.character.body.position.y,down:w.ko.down,state:p.state};};
window.wake=()=>{w.ko.t=1.2;w.ko.wake();frame(x,280);for(let i=0;i<30;i++)p.render(1,1/60);paint();return {head:head(p),down:w.ko.down,state:p.state};};`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
const b=await launch({width:900,height:550,request(q,r){if(q.url==='/fixture'){r.writeHead(200,{'content-type':'text/html'});r.end('<style>body{margin:0;overflow:hidden}</style><script type="module" src="/entry.js"></script>');return true;}if(q.url==='/entry.js'){r.writeHead(200,{'content-type':'text/javascript'});r.end(outputFiles[0].contents);return true;}}});
try{assert.ok(await b.open('/fixture','typeof knock==="function"'));let d=await b.eval('knock()');console.log('down',d);assert.equal(d.down,true);assert.ok(d.head<.65);if(process.env.KO_SHOTS)await b.shot(process.env.KO_SHOTS+'-down.png');d=await b.eval('wake()');console.log('recovered',d);assert.equal(d.down,false);assert.equal(d.state,'free');assert.ok(d.head>1.3);if(process.env.KO_SHOTS)await b.shot(process.env.KO_SHOTS+'-recovered.png');assert.deepEqual(b.errors,[]);console.log('PASS actual native WebGL character down and recovered');}finally{b.close();}
