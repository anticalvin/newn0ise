// Isolated actual Three renderer proof, inert geometric held artwork only.
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {launch} from './cdp.mjs';
const src=`
import * as THREE from 'three';
import {Eyes} from './projects/templates/open-world/eyes.js';
import {Aim} from './projects/templates/open-world/aim.js';
import {softPointMap} from './projects/templates/open-world/soft-point.js';
const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});renderer.setSize(256,256);document.body.prepend(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,1,.05,100),root=new THREE.Group(),hold=new THREE.Group(),art=new THREE.Group();root.add(hold);hold.add(art);root.position.y=1.6;scene.add(root);art.add(new THREE.Mesh(new THREE.TorusGeometry(.025,.004,8,24),new THREE.MeshBasicMaterial({color:0x40ff77})));
const a={cam:{yaw:0,pitch:0},viewGesture:{choice:'first',back:false,select(){return this.choice;}},character:{root,gunMount:hold,gunRig:{group:art,look:[0,0,0]}}}, B={weapon:'virtual-item',gunOut:true,canAttack:()=>true,aiming:true,held:false,arsenal:{reloading:false},down:{open:0}},w={a,active:true,ready:true,mode:'play',walker:{x:0,z:0,y:0,speed:0},shell:{},brawl:B,origin:{x:0,z:0}};a.geo=w;
const eyes=w.eyes=new Eyes(w),aim=new Aim(w),el=document.querySelector('#hud');aim.out[0]=1;
window.renderView=(frames)=>{for(let i=0;i<frames;i++){eyes.update(1/60);eyes.look(camera,new THREE.Vector3());const yes=eyes.place(camera);aim.draw(el,null,camera.fov,yes?eyes.k:0);}renderer.render(scene,camera);const p=art.getWorldPosition(new THREE.Vector3()).project(camera);return {k:eyes.k,opacity:+el.style.opacity,hidden:el.hidden,art:[p.x,p.y],actualAim:B.aiming}};
window.release=()=>{B.aiming=false;};
window.particle=()=>{const s=new THREE.Scene(),c=new THREE.PerspectiveCamera(60,1,.1,100);c.position.z=3;
 const p=new THREE.Points(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3()]),new THREE.PointsMaterial({size:1,transparent:true,depthWrite:false,color:0xffffff}));s.add(p);const gl=renderer.getContext(),pixel=(x,y)=>{const a=new Uint8Array(4);gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,a);return a[0];};renderer.render(s,c);const old=[0,10,15,18,20,22,25,30].map(i=>pixel(128+i,128+i));p.material.map=softPointMap();p.material.needsUpdate=true;renderer.render(s,c);return {old,next:[0,10,15,18,20,22,25,30].map(i=>pixel(128+i,128+i))};};
window.ready=true;`;
const js=(await build({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,format:'esm',write:false})).outputFiles[0].contents;
const b=await launch({width:320,height:320,args:['--disk-cache-size=1048576'],request(q,r){
 if(q.url==='/fixture'){r.writeHead(200,{'content-type':'text/html'});r.end('<style>body{margin:0;background:#000}#hud{position:absolute;top:128px;left:128px;transform:translate(-50%,-50%)}</style><div id=hud></div><script type=module src=/fixture.js></script>');return true;}
 if(q.url==='/fixture.js'){r.writeHead(200,{'content-type':'text/javascript'});r.end(js);return true;}return false;
}});
try{
 assert.equal(await b.open('/fixture','!!window.ready'),true);
 const pre=await b.eval('renderView(3)'),post=await b.eval('renderView(40)');
 assert.ok(pre.opacity>0&&pre.opacity<1);assert.equal(post.hidden,true);assert.equal(post.opacity,0);assert.ok(Math.hypot(...post.art)<.00001);assert.equal(post.actualAim,true);
 await b.eval('release()');const restore=await b.eval('renderView(40)');assert.equal(restore.hidden,false);assert.equal(restore.opacity,1);assert.equal(restore.actualAim,false);
 const particles=await b.eval('particle()');console.log({particles});assert.ok(particles.old[0]>200&&particles.next[0]>200);assert.ok(particles.old.some((n,i)=>n>200&&particles.next[i]<5));
 console.log({pre,post,restore,particles});assert.deepEqual(b.errors,[]);
}finally{b.close();}
