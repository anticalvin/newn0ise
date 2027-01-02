// Original MZANZI renderer/native WebGL camera studies, not full-world
// simulation captures. Inputs are exact packed map tiles + current game
// renderer, actual shared detailed minibus/car/road/architecture/lamp assets.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {launch} from './cdp.mjs';
import assert from 'node:assert/strict';
import {execFile,execFileSync} from 'node:child_process';import {promisify} from 'node:util';
const run=promisify(execFile),blob=async p=>(await run('git',['show','HEAD:'+p],{encoding:'buffer',maxBuffer:40*1024*1024})).stdout;
const tree=new Map(execFileSync('git',['ls-tree','-r','HEAD','assets/human'],{encoding:'utf8'}).trim().split('\n').map(l=>{const [m,p]=l.split('\t');return[p,m.split(' ')[2]];}));
const pending=new Map();async function asset(p){if(!tree.has(p))throw Error('untracked asset '+p);if(!pending.has(p))pending.set(p,blob(p).then(b=>{assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),tree.get(p));return b;}));return pending.get(p);}
const out=process.env.MZ_LAUNCH_OUT||'/tmp/mz-expanded-captures';await mkdir(out,{recursive:true});
const man=JSON.parse(await blob('data/world/za/manifest.json')),files=new Map();
for(const [url,path,sha] of [['/cape.json','capetown/t_-2_4.json',man.regions.capetown.tiles['-2_4'].sha256],['/jozi.json','johannesburg/t_-3_-6.json',man.regions.johannesburg.tiles['-3_-6'].sha256],['/jozicbd.json','johannesburg/t_-1_-1.json',man.regions.johannesburg.tiles['-1_-1'].sha256],['/joziblocks.bin','johannesburg/blocks.bin',man.regions.johannesburg.blocks.sha256],['/jozihorizon.json','johannesburg/horizon.json',man.regions.johannesburg.horizon.sha256],['/durbanblocks.bin','durban/blocks.bin',man.regions.durban.blocks.sha256],['/durbanhorizon.json','durban/horizon.json',man.regions.durban.horizon.sha256],['/durban.json','durban/t_0_0.json',man.regions.durban.tiles['0_0'].sha256],['/blocks.bin','capetown/blocks.bin',man.regions.capetown.blocks.sha256],['/horizon.json','capetown/horizon.json',man.regions.capetown.horizon.sha256]]){
 const b=await blob('data/world/za/'+path);assert.equal(createHash('sha256').update(b).digest('hex'),sha);files.set(url,b);
}
for(const a of ['city.webp','surfaces-color.webp','surfaces-relief.webp'])files.set('/assets/world/'+a,await blob('assets/world/'+a));
const entry=String.raw`
import * as T from 'three';
import {createPost} from './src/core/post.js';
import {Character} from './src/core/character.js';import {BuilderChars} from './src/core/builderchars.js';import {instantiate} from './src/core/rigimport.js';import {createHuman,DEFAULT} from './src/human.js';import {MZANZI_PRESETS} from './ui/mzanzi-presets.js';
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
const camera=new T.PerspectiveCamera(46,1280/720,.1,6000),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);let scene,E,d,hf,H,materials,lamps,bulb,B,HZ,cars=[],roadSurface=[],key,base;
const add=(g,m,sh=true)=>{const mesh=new T.Mesh(g,m);mesh.receiveShadow=true;mesh.castShadow=sh;scene.add(mesh);return mesh;};
function terrainBld(){
 const data=d,roads=new Decks();
 const terrain=tileMaterial({side:T.DoubleSide,rough:1,org:{uOrg:GROUND.uOrg}}),road=tileMaterial({polygonOffset:4}),building=tileMaterial({windows:true,side:T.DoubleSide,rough:.85});materials=[terrain,road,building];materials.forEach(m=>{m.userData.u.uFade.value=1;m.userData.u.uDetail.value=1;});
 add(terrainGeometry(hf,landMask(d),2),terrain,false);
 roadSurface=[];for(const a of Object.values(roadGeometries(d,H,new Set(),roads))){const g=toGeometry(a);if(g){const m=add(g,road,false);m.updateMatrixWorld(true);roadSurface.push(m);}}
 const r=buildGeometry(d,H,null,{architecture:{maxTriangles:35000},foundationUnder:(xs,zs)=>hf.foundationUnder(xs,zs)});add(r.geometry,building);if(r.detailGeometry)add(r.detailGeometry,building);
 let gen=streetPropSteps(d,H,streetPropRoad),q;do q=gen.next();while(!q.done);lamps=q.value.lamps;
 for(const k of [0,1,2]){const rows=lamps.filter(l=>(l[4]||0)===k);if(!rows.length)continue;const m=new T.InstancedMesh(lampGeometry(k),lampMaterial,rows.length),M=new T.Matrix4();rows.forEach((l,i)=>m.setMatrixAt(i,M.makeRotationY(l[3]).setPosition(l[0],l[1],l[2])));m.castShadow=m.receiveShadow=true;scene.add(m);}
 const tex=lampMap(lamps,1000,r.shops);materials.forEach(m=>m.userData.u.uLamp.value=tex);bulb=bulbCloud(lamps,bulbMaterial());scene.add(bulb);
 return {buildings:r.count,lamps:lamps.length,triangles:r.triangles};
}
function placeCar(id,x,z,yaw,color){const car=carMesh(color||VEHICLE_CLASSES[id].color,VEHICLE_CLASSES[id].model);car.position.set(x,H(x,z)-CAR_GROUND,z);const u=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw)),v=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw)),W=car.userData.model.wheels;const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);const wy=W.map(w=>{const q=w.pivot.position,px=x+v.x*q.x+u.x*q.z,pz=z+v.z*q.x+u.z*q.z,ground=H(px,pz);ray.set(V(px,ground+2,pz),down);ray.far=3;const hit=ray.intersectObjects(roadSurface,false).find(h=>Math.abs(h.point.y-ground)<.6);return hit?.point.y??ground;});const dx=(wy[1]+wy[3]-wy[0]-wy[2])/(4*Math.abs(W[0].pivot.position.x)),dz=(wy[0]+wy[1]-wy[2]-wy[3])/(4*Math.abs(W[0].pivot.position.z));const U=u.clone().add(new T.Vector3(0,dz,0)).normalize(),R=v.clone().add(new T.Vector3(0,dx,0)).normalize(),N=new T.Vector3().crossVectors(U,R).normalize();R.crossVectors(N,U).normalize();car.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(R,N,U));car.position.y=wy.reduce((a,b)=>a+b,0)/4-CAR_GROUND+.008;car.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(car);cars.push(car);return car;}
function roadAt(id){const r=d.roads.find(r=>r.id===id);if(!r)throw Error('missing mapped road '+id);const p=r.p;let b=0,L=0;for(let i=0;i<p.length-2;i+=2){const l=Math.hypot(p[i+2]-p[i],p[i+3]-p[i+1]);if(l>L){L=l;b=i;}}const x=(p[b]+p[b+2])/20,z=(p[b+1]+p[b+3])/20,dx=(p[b+2]-p[b])/L,dz=(p[b+3]-p[b+1])/L;return{x,z,dx,dz,name:r.name,id};}
let farPack=null,post=null;
window.setup=async (region,local=false)=>{
 scene=new T.Scene();post=createPost({renderer,scene,camera});E=new Environment(renderer,scene,makeShared());E.setRegionalSky(region,true);E.sky.material.uniforms.uCape.value=1;E.p.cloud=.26;E.p.wind=.12;E.grade={hemi:.53,env:.85,sun:1.15};
 d=await(await fetch(region==='capetown'?'/cape.json':region==='durban'?'/durban.json':local?'/jozi.json':'/jozicbd.json')).json();d.region=region;hf=new HeightField(d);meetDecks(hf,d);earthworks(hf,d);H=(x,z)=>hf.at(Math.max(0,Math.min(1000,x)),Math.max(0,Math.min(1000,z)));key=region;GROUND.uOrg.value.set(d.tx*1000,d.tz*1000);cars=[];farPack=null;const result=terrainBld();{const prefix=region==='capetown'?'':region==='durban'?'durban':'jozi';const data=await(await fetch('/'+prefix+'blocks.bin')).arrayBuffer(),I=new Int16Array(data),rows=[],O={x:d.tx*1000,z:d.tz*1000};for(let i=0;i<data.byteLength/BYTES;i++){const x=I[i*8],z=I[i*8+1];if(Math.hypot(x-O.x-500,z-O.z-500)<2200&&(Math.floor(x/1000)!==d.tx||Math.floor(z/1000)!==d.tz))rows.push(i);}const sample=new Uint8Array(rows.length*BYTES);rows.forEach((i,j)=>sample.set(new Uint8Array(data,i*BYTES,BYTES),j*BYTES));const B=new Blocks(sample.buffer,null,region);B.update({origin:O,tiles:new Map()});scene.add(B.mesh);farPack=B;const h=await(await fetch('/'+prefix+'horizon.json')).json(),relief={},land={};for(const k of Object.keys(h.relief)){const [x,z]=k.split('_').map(Number);if(Math.hypot((x+.5)*1000-O.x-500,(z+.5)*1000-O.z-500)<2600){relief[k]=h.relief[k];if(h.land?.[k])land[k]=h.land[k];}}const hz=new Horizon({...h,relief,land,skyline:[]});hz.mesh.position.set(-O.x,0,-O.z);scene.add(hz.mesh);result.far=rows.length;}return result;
};
const light=(hour,target)=>{E.set({time:hour});GROUND.uNight.value=1-E.day;if(bulb){bulb.material.uniforms.uNight.value=Math.max(0,Math.min(1,(1-E.day-.5)*3));bulb.material.uniforms.uPx.value=720*1.3;}E.sky.position.copy(camera.position);E.sun.target.position.copy(target);E.sun.position.copy(target).addScaledVector(E.lightDir,180);scene.fog.density=.0008;scene.fog.color.set(hour>20?'#121b2b':'#aebfc7');E.sun.shadow.normalBias=.035;E.sun.shadow.camera.left=E.sun.shadow.camera.bottom=-48;E.sun.shadow.camera.right=E.sun.shadow.camera.top=48;E.sun.shadow.camera.far=280;E.sun.shadow.camera.updateProjectionMatrix();camera.updateMatrixWorld(true);E.envAt=0;E.update(0,camera,target);};
let humans=[],builder=null;const shared=makeShared(),templates={};
async function person(name,x,z,yaw){
 const ch=new Character(shared,{clips:false});const a={shared,character:ch,player:{character:ch,isPlayer:false,hp:100}};
 if(!builder){builder=new BuilderChars(a);builder.h=await createHuman({THREE:T,base:'/assets/human/',onTex:()=>{}});builder.h.setTier('Cinematic');}builder.a=a;
 if(!templates[name]){const look={...structuredClone(DEFAULT),...structuredClone(MZANZI_PRESETS[name]),living:false,hairLive:{on:false}};if(name==='Jules'){look.top={style:'cut_tee_crew',color:'#eee0cc'};look.bottom={style:'mindfront_male_trousers_1',color:'#232429'};}templates[name]=await builder.makeTemplate(look,'reel-'+name);}
 const drv=instantiate(templates[name],ch);ch.useModel(drv);if(!drv.rigged||Object.keys(drv.bones).length<12)throw Error('missing fitted Human');
 ch.root.position.set(x,H(x,z)+.03,z); ch.root.rotation.y=yaw;ch.root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});scene.add(ch.root);
 for(let i=0;i<45;i++) ch.update(1/60,{onGround:true,speed:.55,vf:.55,vs:0,stance:0});
 humans.push(ch);return {name,bones:Object.keys(drv.bones).length};
}
const shots={
 strand:{id:424981975,car:'sports',hour:6.65,color:'#236d82',side:-1,dist:5.3,height:.72},
 darling:{id:740507203,car:'taxi',hour:17.65,side:1,dist:7.5,height:1.12,person:'Sienna'},
 illovo:{id:18906335,car:'bakkie',hour:17.9,side:1,dist:6,height:.82},
 barry:{id:623182292,car:'karoogt',hour:7.15,side:-1,dist:7.5,height:1.15,person:'Jules'},
 durban:{id:752016956,car:'taxi',hour:18.6,side:-1,dist:6.6,height:.76},
 florida:{id:754040691,car:'citi',hour:7.35,side:1,dist:7.5,height:1.15,person:'Sienna'},
};
window.draw=async(name,variant=0,noHuman=false)=>{
 cars.forEach(c=>c.removeFromParent());cars=[];humans.forEach(c=>c.root.removeFromParent());humans=[];
 const q=shots[name],p=roadAt(q.id),{x,z,dx,dz}=p,y=H(x,z),yaw=Math.atan2(dx,dz),side=q.side;
 placeCar(q.car,x,z,yaw,q.color);
 if(name==='durban'||name==='darling') {placeCar('taxi',x-dx*13,z-dz*13,yaw);placeCar('metro',x+dx*20-dz*3,z+dz*20+dx*3,yaw);}
 const dist=q.dist+variant*2;
 camera.fov=q.person?31:42;camera.updateProjectionMatrix();camera.position.set(x+dx*dist-dz*side*3.1,y+q.height,z+dz*dist+dx*side*3.1);
 const people=[];
 if(q.person&&!noHuman){
 camera.lookAt(x,y+1.4,z);camera.updateMatrixWorld(true);
 const forward=new T.Vector3();camera.getWorldDirection(forward);forward.y=0;forward.normalize();
 const right=new T.Vector3(-forward.z,0,forward.x),near=camera.position.clone().addScaledVector(forward,2.8).addScaledVector(right,.72);
 const px=near.x,pz=near.z;
 people.push(await person(q.person,px,pz,Math.atan2(camera.position.x-px,camera.position.z-pz)+.44));
 }
 else camera.lookAt(x-dx*.8-dz*(q.car==='bakkie'?.1:1.15),y+1.05,z-dz*.8+dx*(q.car==='bakkie'?.1:1.15));
 light(q.hour,V(x,y,z));const keyLight=new T.PointLight(0xffb56c,43,14,2),edge=new T.PointLight(0x70c5ed,24,12,2);keyLight.position.copy(camera.position).add(new T.Vector3(1,2,-1));edge.position.set(x-dx*3+dz*3,y+2,z-dz*3-dx*3);scene.add(keyLight,edge);post.set({photographic:true,ao:.63,aoRadius:.8,strength:.12,threshold:1.3,radius:.55,vignette:.14,grain:.006,grade:{gain:[1.09,1.01,.91],shade:[.83,1,1.11],sat:1.10,contrast:1.13},lens:{focus:humans.length?camera.position.distanceTo(humans[0].root.position.clone().add(new T.Vector3(0,1.25,0))):camera.position.distanceTo(V(x,y+1,z)),amount:.34}});post.render();renderer.getContext().finish();scene.remove(keyLight,edge);return {location:p.name+' · '+key,road:p.id,hour:q.hour,tile:d.tx+'_'+d.tz,car:q.car,people,camera:camera.position.toArray(),triangles:renderer.info.render.triangles,draws:renderer.info.render.calls,gl:renderer.getContext().getError(),image:renderer.domElement.toDataURL('image/jpeg',.9).split(',')[1]};
};

`;
const bundle=(await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false})).outputFiles[0].contents;
const b=await launch({width:1280,height:720,args:['--disable-dev-shm-usage'],async request(q,r){if(q.url==='/shot'){r.writeHead(200,{'content-type':'text/html'});r.end('<style>body{margin:0;background:#111}</style><script type="module" src="/shot.js"></script>');return true;}if(q.url==='/shot.js'){r.writeHead(200,{'content-type':'text/javascript'});r.end(bundle);return true;}if(q.url.startsWith('/assets/human/')){try{const p=decodeURIComponent(q.url.split('?')[0]).slice(1);const b=await asset(p);r.writeHead(200,{'content-type':p.endsWith('.webp')?'image/webp':p.endsWith('.png')?'image/png':'application/octet-stream'});r.end(b);return true;}catch(e){r.writeHead(404);r.end(String(e));return true;}}if(files.has(q.url)){r.writeHead(200,{'content-type':q.url.endsWith('.webp')?'image/webp':'application/octet-stream'});r.end(files.get(q.url));return true;}return false;}});
try{
 assert.ok(await b.open('/shot','!!window.draw'),JSON.stringify(b.errors));
 const meta=[];
 for(const [region,shots] of [['capetown',['strand','darling']],['johannesburg',process.env.MZ_SUBURB?['illovo']:['barry']],['durban',['durban','florida']]]){
  if(process.env.MZ_ONLY&&!shots.some(n=>process.env.MZ_ONLY.split(',').includes(n)))continue;console.log('setup',region,await b.eval('setup('+JSON.stringify(region)+','+!!process.env.MZ_SUBURB+')',180000));
  for(const name of shots){if(process.env.MZ_ONLY&&!process.env.MZ_ONLY.split(',').includes(name))continue;const v=await b.eval('draw('+JSON.stringify(name)+',0,'+!!process.env.MZ_NO_HUMAN+')',240000);assert.ok(v.image&&v.gl===0,JSON.stringify(v).slice(0,600));const file=name+'.jpg';await writeFile(out+'/'+file,Buffer.from(v.image,'base64'));delete v.image;meta.push({file,...v});console.log(name,v);await writeFile(out+'/proof.json',JSON.stringify(meta,null,2));}
 }

 assert.deepEqual(b.errors,[]);await writeFile(out+'/proof.json',JSON.stringify(meta,null,2));
}finally{b.close();}
