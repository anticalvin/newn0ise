// Native Chromium proof of the mapped directional/local lighting regression.
// The fixture has a positive XZ footprint ring (Salt River Road ID 738374392).
// Reconstruct the old fixed-index wall winding by reversing just those
// ordinary wall triangles; keep the production shader, vertices, normals,
// materials, camera, exposure and actual point light identical.
import {build} from 'esbuild';
import {createServer} from 'node:http';
import fs from 'node:fs/promises';
import {resolve} from 'node:path';
import {browser} from './neural-net-play.mjs';
import assert from 'node:assert/strict';
const output=resolve(process.argv[2]||'/tmp/mz-wall-light');await fs.mkdir(output,{recursive:true});
const entry=`
import * as THREE from 'three';
import {buildGeometry,tileMaterial} from './projects/templates/open-world/buildings.js';
import {HeightField} from './projects/templates/open-world/terrain.js';
const data=await(await fetch('/tile.json')).json();data.region='capetown';const hf=new HeightField(data);
const b=data.buildings.find(b=>b.id===738374392),ge=buildGeometry({...data,buildings:[b]},(x,z)=>hf.at(x,z),null,{mid:true}).geometry;
const P=ge.attributes.position,F=ge.attributes.aFacade;
const old=ge.clone(),I=old.index.array,N=ge.attributes.normal;let reversed=0;
for(let i=0;i<I.length;i+=3){
  const [a,b,c]=I.subarray(i,i+3);if(![a,b,c].every(j=>F.getZ(j)>0))continue;
  const A=new THREE.Vector3().fromBufferAttribute(P,a),B=new THREE.Vector3().fromBufferAttribute(P,b).sub(A),C=new THREE.Vector3().fromBufferAttribute(P,c).sub(A);
  if(B.cross(C).dot(new THREE.Vector3().fromBufferAttribute(N,a))<=0)throw Error('Current wall winding already disagrees with its normal');
  [I[i+1],I[i+2]]=[I[i+2],I[i+1]];reversed++;
}
if(!reversed)throw Error('Mapped wall geometry is missing');old.index.needsUpdate=true;
const render=new THREE.WebGLRenderer({preserveDrawingBuffer:true,antialias:false});render.setSize(640,440);document.body.append(render.domElement);
render.outputColorSpace=THREE.SRGBColorSpace;render.toneMapping=THREE.NoToneMapping;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(48,640/440,.1,100);scene.background=new THREE.Color(0x000000);
const mat=tileMaterial({windows:true,side:THREE.DoubleSide,rough:.85});mat.userData.u.uFade.value=1;mat.userData.u.uDetail.value=0;
const mesh=new THREE.Mesh(ge,mat);scene.add(mesh);scene.add(new THREE.AmbientLight(0xffffff,.07));
const ps=[];for(let i=0;i<b.p.length;i+=2)ps.push([b.p[i]/10,b.p[i+1]/10]);let area=0,long=0,f=null;for(let i=0;i<ps.length;i++){let a=ps[i],d=ps[(i+1)%ps.length],dx=d[0]-a[0],dz=d[1]-a[1],L=Math.hypot(dx,dz);area+=a[0]*d[1]-d[0]*a[1];if(L>long){long=L;f={x:(a[0]+d[0])/2,z:(a[1]+d[1])/2,dx:dx/L,dz:dz/L};}}
if(area<=0)throw Error('Recorded baseline requires this positive-winding mapped footprint');f.nx=Math.sign(area)*f.dz;f.nz=-Math.sign(area)*f.dx;const y=Math.max(...ps.map(p=>hf.at(...p)))+3.6;camera.position.set(f.x+f.nx*10,y,f.z+f.nz*10);camera.lookAt(f.x,y,f.z);
const light=new THREE.PointLight(0xffffff,250,30,2);light.position.set(f.x+f.nx*5,y+1,f.z+f.nz*5);scene.add(light);
window.draw=(before,on)=>{mesh.geometry=before?old:ge;light.intensity=on?250:0;render.render(scene,camera);const GL=render.getContext(),d=new Uint8Array(120*120*4);GL.readPixels(260,160,120,120,GL.RGBA,GL.UNSIGNED_BYTE,d);let sum=0;for(let i=0;i<d.length;i+=4)sum+=(d[i]+d[i+1]+d[i+2])/3;return {mean:sum/(120*120),error:GL.getError(),id:b.id,area,reversed};};
`;
const js=(await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false})).outputFiles[0].contents;
const d=await fs.readFile('data/world/za/capetown/t_1_5.json');const srv=createServer((q,r)=>{if(q.url==='/tile.json')return r.end(d);if(q.url==='/entry.js')return r.setHeader('Content-Type','text/javascript').end(js);return r.setHeader('Content-Type','text/html').end('<body style="margin:0"><script type="module" src="/entry.js"></script>');});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const B=await browser({software:true,w:640,h:440});try{const p=await B.page('http://127.0.0.1:'+srv.address().port,'typeof draw==="function"');const result={};for(const before of [true,false])for(const on of [false,true]){const name=(before?'before':'after')+(on?'-lit':'-dark');result[name]=await p.eval('return draw('+before+','+on+')');await p.shot(resolve(output,name+'.jpg'));}console.log(result,p.errors);await fs.writeFile(resolve(output,'measurements.json'),JSON.stringify(result,null,2));assert.ok(!p.errors.length);for(const q of Object.values(result)){assert.equal(q.error,0);assert.equal(q.id,738374392);assert.ok(q.reversed>0);}assert.ok(Math.abs(result['before-lit'].mean-result['before-dark'].mean)<2,'Reconstructed old face must reject the front-facing point light');assert.ok(result['after-lit'].mean-result['after-dark'].mean>15);assert.ok(result['after-lit'].mean-result['after-dark'].mean>result['before-lit'].mean-result['before-dark'].mean+15);}finally{await B.close();srv.close();}
