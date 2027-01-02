// Original MZANZI renderer/native WebGL camera studies, not full-world
// simulation captures. Inputs are exact packed map tiles + current game
// renderer, actual shared detailed minibus/car/road/architecture/lamp assets.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {launch} from './cdp.mjs';
import assert from 'node:assert/strict';
const out=process.env.MZ_LAUNCH_OUT||'/tmp/mz-launch-captures';await mkdir(out,{recursive:true});
const man=JSON.parse(await readFile('data/world/za/manifest.json','utf8')),files=new Map();
for(const [url,path,sha] of [['/cape.json','capetown/t_-2_4.json',man.regions.capetown.tiles['-2_4'].sha256],['/jozi.json','johannesburg/t_-3_-6.json',man.regions.johannesburg.tiles['-3_-6'].sha256],['/blocks.bin','capetown/blocks.bin',man.regions.capetown.blocks.sha256],['/horizon.json','capetown/horizon.json',man.regions.capetown.horizon.sha256]]){
 const b=await readFile('data/world/za/'+path);assert.equal(createHash('sha256').update(b).digest('hex'),sha);files.set(url,b);
}
for(const a of ['city.webp','surfaces-color.webp','surfaces-relief.webp'])files.set('/assets/world/'+a,await readFile('assets/world/'+a));
const entry=String.raw`
import * as T from 'three';
import {Environment} from './src/core/env.js';
import {makeShared} from './src/core/glsl.js';
import {installFilm,FILM} from './src/core/filmtone.js';
import {PHOTO_SURFACE} from './src/core/photographic.js';
import {carMesh,GROUND as CAR_GROUND} from './src/core/carmodel.js';
import {VEHICLE_CLASSES} from './src/core/vehclasses.js';
import {buildGeometry,tileMaterial,streetPropSteps,streetPropRoad} from './projects/templates/open-world/buildings.js';
import {HeightField,landMask,terrainGeometry} from './projects/templates/open-world/terrain.js';
import {roadGeometries,toGeometry,meetDecks,earthworks} from './projects/templates/open-world/roads.js';
import {Decks} from './projects/templates/open-world/decks.js';
import {GROUND,loadSurfaces,SunField} from './projects/templates/open-world/ground.js';
import {lampGeometry,lampMaterial,lampMap,bulbCloud,bulbMaterial} from './projects/templates/open-world/lighting.js';
import {Blocks,BYTES} from './projects/templates/open-world/skyline.js';
import {Horizon} from './projects/templates/open-world/horizon.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(1280,720);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;installFilm();renderer.toneMapping=FILM;renderer.toneMappingExposure=1.1;document.body.append(renderer.domElement);
if(!await loadSurfaces('/assets/world/surfaces-'))throw Error('native texture atlases unavailable');PHOTO_SURFACE.value=1;
const camera=new T.PerspectiveCamera(46,1280/720,.1,6000),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);let scene,E,d,hf,H,materials,lamps,bulb,B,HZ,cars=[],key,base;
const add=(g,m,sh=true)=>{const mesh=new T.Mesh(g,m);mesh.receiveShadow=true;mesh.castShadow=sh;scene.add(mesh);return mesh;};
function terrainBld(){
 const data=d,roads=new Decks();
 const terrain=tileMaterial({side:T.DoubleSide,rough:1,org:{uOrg:GROUND.uOrg}}),road=tileMaterial({polygonOffset:4}),building=tileMaterial({windows:true,side:T.DoubleSide,rough:.85});materials=[terrain,road,building];materials.forEach(m=>{m.userData.u.uFade.value=1;m.userData.u.uDetail.value=1;});
 add(terrainGeometry(hf,landMask(d),2),terrain,false);
 for(const a of Object.values(roadGeometries(d,H,new Set(),roads))){const g=toGeometry(a);if(g)add(g,road,false);}
 const r=buildGeometry(d,H,null,{architecture:{maxTriangles:35000},foundationUnder:(xs,zs)=>hf.foundationUnder(xs,zs)});add(r.geometry,building);if(r.detailGeometry)add(r.detailGeometry,building);
 let gen=streetPropSteps(d,H,streetPropRoad),q;do q=gen.next();while(!q.done);lamps=q.value.lamps;
 for(const k of [0,1,2]){const rows=lamps.filter(l=>(l[4]||0)===k);if(!rows.length)continue;const m=new T.InstancedMesh(lampGeometry(k),lampMaterial,rows.length),M=new T.Matrix4();rows.forEach((l,i)=>m.setMatrixAt(i,M.makeRotationY(l[3]).setPosition(l[0],l[1],l[2])));m.castShadow=m.receiveShadow=true;scene.add(m);}
 const tex=lampMap(lamps,1000,r.shops);materials.forEach(m=>m.userData.u.uLamp.value=tex);bulb=bulbCloud(lamps,bulbMaterial());scene.add(bulb);
 return {buildings:r.count,lamps:lamps.length,triangles:r.triangles};
}
function placeCar(id,x,z,yaw,color){const car=carMesh(color||VEHICLE_CLASSES[id].color,VEHICLE_CLASSES[id].model);car.position.set(x,H(x,z)-CAR_GROUND+.06,z);car.rotation.y=yaw;car.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(car);cars.push(car);return car;}
function roadAt(id){const r=d.roads.find(r=>r.id===id);if(!r)throw Error('missing mapped road '+id);const p=r.p;let b=0,L=0;for(let i=0;i<p.length-2;i+=2){const l=Math.hypot(p[i+2]-p[i],p[i+3]-p[i+1]);if(l>L){L=l;b=i;}}const x=(p[b]+p[b+2])/20,z=(p[b+1]+p[b+3])/20,dx=(p[b+2]-p[b])/L,dz=(p[b+3]-p[b+1])/L;return{x,z,dx,dz,name:r.name,id};}
let farPack=null;
window.setup=async region=>{
 scene=new T.Scene();E=new Environment(renderer,scene,makeShared());E.setRegionalSky(region,true);E.sky.material.uniforms.uCape.value=1;E.p.cloud=.17;E.p.wind=.12;
 d=await(await fetch(region==='capetown'?'/cape.json':'/jozi.json')).json();d.region=region;hf=new HeightField(d);meetDecks(hf,d);earthworks(hf,d);H=(x,z)=>hf.at(Math.max(0,Math.min(1000,x)),Math.max(0,Math.min(1000,z)));key=region;GROUND.uOrg.value.set(d.tx*1000,d.tz*1000);cars=[];farPack=null;const result=terrainBld();if(region==='capetown'){const data=await(await fetch('/blocks.bin')).arrayBuffer(),I=new Int16Array(data),rows=[],O={x:d.tx*1000,z:d.tz*1000};for(let i=0;i<data.byteLength/BYTES;i++){const x=I[i*8],z=I[i*8+1];if(Math.hypot(x-O.x-500,z-O.z-500)<2200&&(Math.floor(x/1000)!==d.tx||Math.floor(z/1000)!==d.tz))rows.push(i);}const sample=new Uint8Array(rows.length*BYTES);rows.forEach((i,j)=>sample.set(new Uint8Array(data,i*BYTES,BYTES),j*BYTES));const B=new Blocks(sample.buffer,null,region);B.update({origin:O,tiles:new Map()});scene.add(B.mesh);farPack=B;const h=await(await fetch('/horizon.json')).json(),relief={},land={};for(const k of Object.keys(h.relief)){const [x,z]=k.split('_').map(Number);if(Math.hypot((x+.5)*1000-O.x-500,(z+.5)*1000-O.z-500)<2600){relief[k]=h.relief[k];if(h.land?.[k])land[k]=h.land[k];}}const hz=new Horizon({...h,relief,land,skyline:[]});hz.mesh.position.set(-O.x,0,-O.z);scene.add(hz.mesh);result.far=rows.length;}return result;
};
const light=(hour,target)=>{E.set({time:hour});GROUND.uNight.value=1-E.day;if(bulb){bulb.material.uniforms.uNight.value=Math.max(0,Math.min(1,(1-E.day-.5)*3));bulb.material.uniforms.uPx.value=720*1.3;}E.sky.position.copy(camera.position);E.sun.target.position.copy(target);E.sun.position.copy(target).addScaledVector(E.lightDir,180);scene.fog.density=.0008;scene.fog.color.set(hour>20?'#121b2b':'#aebfc7');E.sun.shadow.camera.left=E.sun.shadow.camera.bottom=-48;E.sun.shadow.camera.right=E.sun.shadow.camera.top=48;E.sun.shadow.camera.far=280;E.sun.shadow.camera.updateProjectionMatrix();camera.updateMatrixWorld(true);E.envAt=0;E.update(0,camera,target);};
window.draw=(name,variant=0)=>{
 cars.forEach(c=>c.removeFromParent());cars=[];
 let info;
 if(name==='skyline'){
   const x=550,z=410,y=H(x,z);camera.position.set(x-400,y+210,z+430);camera.lookAt(x+100,y+28,z-60);light(16.8,V(x,y,z));info={location:'Cape Town CBD',hour:16.8,tile:'-2_4',camera:camera.position.toArray()};
 }else {
  const p=roadAt(name==='taxi'?134294081:name==='night'?62324144:18906335),{x,z,dx,dz}=p,y=H(x,z),yaw=Math.atan2(dx,dz);
  const type=name==='taxi'?'taxi':name==='night'?'sedan':'bakkie',hour=name==='night'?21.3:name==='taxi'?17.3:13.2;
  const taxi=placeCar(type,x,z,yaw,name==='night'?'#ae4130':undefined);
  if(name==='night'){const ml=taxi.userData.model?.lights;if(ml?.hlM)ml.hlM.emissiveIntensity=2.2;if(ml?.tlM)ml.tlM.emissiveIntensity=1.2;placeCar('taxi',x-dx*21,z-dz*21,yaw);placeCar('metro',x+dx*26-dz*2.4,z+dz*26+dx*2.4,yaw);}
  const side=variant%2===0?1:-1,dist=variant<2?6.8:9.5,high=name==='night'?1.7:1.5;
  camera.fov=name==='night'?52:46;camera.updateProjectionMatrix();camera.position.set(x+dx*dist-dz*side*2.9,y+high,z+dz*dist+dx*side*2.9);camera.lookAt(x-dx*1.3,y+1.15,z-dz*1.3);light(hour,V(x,y,z));
  info={location:key==='capetown'?(p.name||'Cape Town CBD'):'Johannesburg',road:p.id,hour,tile:key==='capetown'?'-2_4':'-3_-6',car:type,camera:camera.position.toArray()};
 }
 renderer.render(scene,camera);renderer.getContext().finish();return {...info,triangles:renderer.info.render.triangles,draws:renderer.info.render.calls,gl:renderer.getContext().getError(),image:renderer.domElement.toDataURL('image/jpeg',.92).split(',')[1]};
};
`;
const bundle=(await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false})).outputFiles[0].contents;
const b=await launch({width:1280,height:720,args:['--disable-dev-shm-usage'],request(q,r){if(q.url==='/shot'){r.writeHead(200,{'content-type':'text/html'});r.end('<style>body{margin:0;background:#111}</style><script type="module" src="/shot.js"></script>');return true;}if(q.url==='/shot.js'){r.writeHead(200,{'content-type':'text/javascript'});r.end(bundle);return true;}if(files.has(q.url)){r.writeHead(200,{'content-type':q.url.endsWith('.webp')?'image/webp':'application/octet-stream'});r.end(files.get(q.url));return true;}return false;}});
try{
 assert.ok(await b.open('/shot','!!window.draw'),JSON.stringify(b.errors));
 console.log('setup Cape',await b.eval('setup("capetown")',180000));
 const meta=[];
 for(const [name,n] of [['taxi',0],['night',0],['skyline',0]]){const v=await b.eval('draw('+JSON.stringify(name)+','+n+')',180000);assert.ok(v.image&&v.gl===0,JSON.stringify(v).slice(0,600));const file=name+'-'+n+'.jpg';await writeFile(out+'/'+file,Buffer.from(v.image,'base64'));delete v.image;meta.push({file,...v});console.log(name,n,v);}
 console.log('setup Jozi',await b.eval('setup("johannesburg")',180000));
 for(const n of [0]){const v=await b.eval('draw("jozi",'+n+')',180000);assert.ok(v.image&&v.gl===0,JSON.stringify(v).slice(0,600));const file='jozi-'+n+'.jpg';await writeFile(out+'/'+file,Buffer.from(v.image,'base64'));delete v.image;meta.push({file,...v});console.log('jozi',n,v);}
 assert.deepEqual(b.errors,[]);await writeFile(out+'/proof.json',JSON.stringify(meta,null,2));
}finally{b.close();}
