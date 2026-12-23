// Actual Chromium/WebGL fixture for the physical paper surface. No CDN, no
// real user images; the same helper is called by world.js.
import assert from 'node:assert/strict';
import {launch} from './cdp.mjs';
const html=`<!doctype html><html><head><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script></head><body style="margin:0;background:#222"><script type="module">
import * as THREE from 'three';
import {mountPoster,mountWallFlyers,mountRightWallPosters} from '/src/room/poster-surface.js';
const scene=new THREE.Scene();scene.background=new THREE.Color(0x302923);
const wall=new THREE.Mesh(new THREE.PlaneGeometry(4.5,3),new THREE.MeshStandardMaterial({color:0x927968,roughness:.95}));wall.position.set(-3,1.5,-.25);wall.rotation.y=Math.PI/2;scene.add(wall);
const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d');g.fillStyle='#c53d29';g.fillRect(0,0,128,128);
const p=mountPoster(scene,{pos:[-2.991,1.15,.4],w:.65,h:.65,ry:Math.PI/2},c,0);
const flyers=mountWallFlyers(scene,{mobile:true});
const a=new THREE.AmbientLight(0xffffff,2.3);scene.add(a);
const l=new THREE.DirectionalLight(0xfff3d2,2.5);l.position.set(.5,3,1);scene.add(l);
const r=new THREE.WebGLRenderer({preserveDrawingBuffer:true,antialias:true});r.setSize(900,640);document.body.append(r.domElement);
const camera=new THREE.PerspectiveCamera(44,900/640,.01,50);camera.position.set(.2,1.65,0);camera.lookAt(-3,1.65,-.65);
function render(){r.render(scene,camera);}
function px(){
  const v=p.mesh.position.clone().project(camera);const x=Math.floor((v.x+1)*450),y=Math.floor((v.y+1)*320);
  const gl=r.getContext(),out=new Uint8Array(4);gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,out);return Array.from(out);
}
render();
const red=px();g.fillStyle='#2875d1';g.fillRect(0,0,128,128);p.tex.needsUpdate=true;render();
const blue=px();g.fillStyle='#c53d29';g.fillRect(0,0,128,128);p.tex.needsUpdate=true;render();
const ray=new THREE.Raycaster(camera.position,camera.position.clone().sub(p.mesh.position).negate().normalize());
const hits=ray.intersectObject(p.mesh,true);
const rightWall=wall.clone();rightWall.position.x=3;rightWall.rotation.y=-Math.PI/2;scene.add(rightWall);
const gallery=mountRightWallPosters(scene);
window.posterProof={red,blue,count:flyers.length,pick:hits[0]?.object.userData.idx,wallMapIndependent:p.mesh.material.map!==wall.material.map,posterBump:p.mesh.material.bumpMap,
 right:{count:gallery.length,uniqueMaps:new Set(gallery.map(p=>p.tex)).size,distinctArt:new Set(gallery.map(p=>p.canvas.toDataURL())).size,bumpFree:gallery.every(p=>p.mesh.material.bumpMap===null),notInteractive:gallery.every(p=>p.mesh.userData.action===undefined)}};
window.showRight=()=>{camera.position.set(-2.8,1.55,-.25);camera.lookAt(3,1.55,-.25);render();};
</script></body></html>`;
const b=await launch({width:900,height:640,request:(req,res)=>{if(req.url!=='/poster-test')return false;res.writeHead(200,{'content-type':'text/html'});res.end(html);return true}});
try{
 const page=await b.open('/poster-test','!!window.posterProof');assert.ok(page,JSON.stringify(b.errors));
 const result=await b.eval('posterProof');console.log(result);
 assert.equal(result.count,8);assert.equal(result.pick,0);assert.equal(result.wallMapIndependent,true);assert.equal(result.posterBump,null);
 assert.ok(result.red[0]>result.red[2]+50);assert.ok(result.blue[2]>result.blue[0]+50);
 assert.deepEqual(result.right,{count:15,uniqueMaps:15,distinctArt:15,bumpFree:true,notInteractive:true});
 if(process.env.POSTER_SHOT)await b.shot(process.env.POSTER_SHOT);
 if(process.env.RIGHT_POSTER_SHOT){await b.eval('showRight()');await b.shot(process.env.RIGHT_POSTER_SHOT);}
 console.log('PASS actual WebGL rendered independent paper sheets, clickable editable poster canvas changed red to blue');
}finally{await b.close();}
