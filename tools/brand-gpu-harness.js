import * as THREE from 'three';
import {shopGlass,foregroundAtlas} from '../projects/templates/open-world/shopdepth.js';
import {spaza} from '../projects/templates/open-world/stalls.js';
import {shapes} from '../projects/templates/open-world/streetlife.js';
import {packageMaterial} from '../projects/templates/open-world/native-package-surfaces.js';
import {inShadow} from '../projects/templates/open-world/ground.js';
import {stageCanLabelMaterial} from '../projects/templates/open-world/can-brand-material.js';
import {Stage} from '../projects/templates/open-world/stage.js';
const out=document.querySelector('pre'),err=[];const old=console.error;console.error=(...a)=>{err.push(a.map(String).join(' '));old(...a);};
const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});renderer.setSize(800,400);renderer.setPixelRatio(1);renderer.setClearColor(0x151515);document.body.insertBefore(renderer.domElement,out);
const mkScene=()=>{const s=new THREE.Scene();s.add(new THREE.AmbientLight(0xffffff,1.5));const l=new THREE.DirectionalLight(0xffffff,2);l.position.set(2,3,4);s.add(l);return s;};
const room=new THREE.DataTexture(new Uint8Array([80,100,120,255]),1,1);room.needsUpdate=true;room.colorSpace=THREE.SRGBColorSpace;
const s=mkScene(),cam=new THREE.PerspectiveCamera(43,2,.01,40);cam.position.set(0,1.3,7.2);cam.lookAt(0,1.3,0);
let shopS;for(const [roomIndex,x] of [[3,-2.2],[7,2.2]]){const g=new THREE.PlaneGeometry(4,2.6);g.translate(0,1.3,0);const p=g.attributes.position,place=[],shop=[],along=[];for(let i=0;i<p.count;i++){place.push(p.getX(i)+2,p.getY(i));shop.push(4,(roomIndex%4)/4,1-(Math.floor(roomIndex/4)+1)/2,.68);along.push(1,0);}g.setAttribute('place',new THREE.Float32BufferAttribute(place,2));g.setAttribute('shop',new THREE.Float32BufferAttribute(shop,4));g.setAttribute('along',new THREE.Float32BufferAttribute(along,2));const m=shopGlass(room),before=m.onBeforeCompile;m.onBeforeCompile=(u,r)=>{before(u,r);shopS=u;};const mesh=new THREE.Mesh(g,m);mesh.position.x=x;s.add(mesh);}
const rgba=()=>{const gl=renderer.getContext(),b=new Uint8Array(800*400*4);gl.readPixels(0,0,800,400,gl.RGBA,gl.UNSIGNED_BYTE,b);return b;};
const compare=(a,b,x0,x1,y0=25,y1=375)=>{let n=0,sum=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y*800+x)*4;let d=0;for(let k=0;k<3;k++)d+=Math.abs(a[i+k]-b[i+k]);if(d>6)n++;sum+=d;}return {pixels:n,total:sum};};
// Upload individual real canvas captures so all evidence is visible, not cropped by the CDP viewport.
window.nativeBrandCaptures={};
const capture=(name)=>{const src=renderer.domElement.toDataURL('image/png');window.nativeBrandCaptures[name]=src;const h=document.createElement('h3');h.textContent=name;const i=new Image;i.src=src;i.width=800;document.body.append(h,i);};
const nativeReadback=async(name,geometry,camera,opts,instanced=false)=>{
 const sc=mkScene(),legacy=inShadow(new THREE.MeshStandardMaterial(opts)),native=inShadow(packageMaterial(new THREE.MeshStandardMaterial(opts)));
 const mesh=instanced?new THREE.InstancedMesh(geometry,legacy,1):new THREE.Mesh(geometry,legacy);
 if(instanced){mesh.setMatrixAt(0,new THREE.Matrix4());mesh.setColorAt(0,new THREE.Color(0xf0efe9));}
 sc.add(mesh);renderer.render(sc,camera);const original=rgba();
 mesh.material=native;renderer.render(sc,camera);const u=foregroundAtlas();await waitReady(()=>u.uFrontLabelsReady.value===1);
 u.uFrontLabelsReady.value=0;renderer.render(sc,camera);const fallback=rgba();capture(name+'-fallback');
 u.uFrontLabelsReady.value=1;renderer.render(sc,camera);const ready=rgba();capture(name+'-ready');
 return {fallbackVsLegacy:compare(original,fallback,0,800,0,400),readyVsFallback:compare(fallback,ready,0,800,0,400),draws:renderer.info.render.calls,triangles:renderer.info.render.triangles};
};
const waitReady=async f=>{for(let n=0;n<120;n++){if(f())return;await new Promise(r=>setTimeout(r,25));}throw Error('texture timed out');};
try{
 renderer.render(s,cam);await waitReady(()=>shopS?.uniforms.uFrontLabelsReady.value===1);shopS.uniforms.uFrontLabelsReady.value=0;renderer.render(s,cam);const before=rgba();shopS.uniforms.uFrontLabelsReady.value=1;renderer.render(s,cam);const after=rgba(),left=compare(before,after,0,400),right=compare(before,after,400,800);const shopImage=renderer.domElement.toDataURL();const im=new Image;im.src=shopImage;im.width=800;document.body.append(im);
 const can=await fetch('browser/can.json').then(r=>r.json()),g=new THREE.BufferGeometry();for(const [k,q] of Object.entries(can.attr))g.setAttribute(k,new THREE.BufferAttribute(new globalThis[q.type](q.array),q.size,q.normalized));g.setIndex(can.indices);for(const q of can.groups)g.addGroup(q.start,q.count,q.materialIndex);g.computeBoundingSphere();
 const stage=new Stage({},''),mat=stageCanLabelMaterial(stage.mat);let canS;const fn=mat.onBeforeCompile;mat.onBeforeCompile=(u,r)=>{fn(u,r);canS=u;};const cscene=mkScene(),mesh=new THREE.Mesh(g,[stage.mat,mat]);cscene.add(mesh);const cc=new THREE.PerspectiveCamera(36,2,.001,10);cc.position.set(.10,.095,.24);cc.lookAt(0,.059,0);renderer.render(cscene,cc);await waitReady(()=>canS?.uniforms.uCanWrapReady.value===1);canS.uniforms.uCanWrapReady.value=0;renderer.render(cscene,cc);const a=rgba();canS.uniforms.uCanWrapReady.value=1;renderer.render(cscene,cc);const b=rgba(),change=compare(a,b,250,550);const canImage=new Image;canImage.src=renderer.domElement.toDataURL();canImage.width=800;document.body.append(canImage);
 const packet=await fetch('browser/packet.json').then(r=>r.json()),pg=new THREE.BufferGeometry();
 for(const [k,q] of Object.entries(packet.attr))pg.setAttribute(k,new THREE.BufferAttribute(new globalThis[q.type](q.array),q.size,q.normalized));pg.setIndex(packet.indices);for(const q of packet.groups)pg.addGroup(q.start,q.count,q.materialIndex);pg.computeBoundingSphere();
 const ps=mkScene(),pm=new THREE.Mesh(pg,[stage.mat,mat]);ps.add(pm);const pc=new THREE.PerspectiveCamera(38,2,.001,10);pc.position.set(.05,.27,.18);pc.lookAt(0,.02,0);renderer.render(ps,pc);canS.uniforms.uFrontLabelsReady.value=0;renderer.render(ps,pc);const pa=rgba();canS.uniforms.uFrontLabelsReady.value=1;renderer.render(ps,pc);const pb=rgba(),packetChange=compare(pa,pb,200,600);
 // Real procedural shop geometry (camera inside, not looking through the exterior wall).
 const stallCam=new THREE.PerspectiveCamera(48,2,.015,40);stallCam.position.set(-.7,1.56,-.22);stallCam.lookAt(-.7,1.45,-1.28);
 const nativeShelf=await nativeReadback('spaza-rear',spaza(2),stallCam,{vertexColors:true,roughness:.82});
 // Actual table geometry via the same InstancedMesh path as StreetLife.lay().
 const tableCam=new THREE.PerspectiveCamera(39,2,.005,10);tableCam.position.set(.05,.84,.92);tableCam.lookAt(-.02,.55,.04);
 const nativeTable=await nativeReadback('streetlife-table',shapes().table,tableCam,{vertexColors:true,roughness:.72,side:THREE.DoubleSide},true);
 const nativePass=nativeShelf.fallbackVsLegacy.total===0&&nativeTable.fallbackVsLegacy.total===0&&nativeShelf.readyVsFallback.pixels>500&&nativeTable.readyVsFallback.pixels>50&&nativeShelf.draws===1&&nativeTable.draws===1;
 const glError=renderer.getContext().getError();
 out.textContent=JSON.stringify({shopRoom3:left,controlRoom7:right,can:change,packet:packetChange,nativeShelf,nativeTable,glError,errors:err,pass:left.pixels>500&&right.pixels===0&&change.pixels>50&&packetChange.pixels>50&&nativePass&&glError===0&&err.length===0});document.body.dataset.done='1';
}catch(e){out.textContent=JSON.stringify({error:String(e),errors:err});document.body.dataset.done='1';}
