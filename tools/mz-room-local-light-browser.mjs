import {build} from 'esbuild';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {browser} from './neural-net-play.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
const root=new URL('../',import.meta.url),world=new URL('data/world/za/',root),man=JSON.parse(await readFile(new URL('manifest.json',world)));
const paths={};
for(const [name,field] of [['house','johannesburg/t_-3_-6.json'],['office','capetown/t_-2_4.json']]){const f=await readFile(new URL(field,world)),[region,n]=field.split('/');assert.equal(createHash('sha256').update(f).digest('hex'),man.regions[region].tiles[n.slice(2,-5)].sha256);paths['/'+name+'.json']=f;}
for(const f of ['home.json','home.bin','rooms.json','rooms.bin'])paths['/'+f]=await readFile(new URL(f,world));
for(const f of ['city.webp','surfaces-color.webp','surfaces-relief.webp'])paths['/assets/world/'+f]=await readFile(new URL('assets/world/'+f,root));
const baseline=execFileSync('git',['show',(process.env.MZ_ROOM_BASE||'64c3c3b2c8fea92884988669a8ade45aa35965a6')+':projects/templates/open-world/roomlight.js'],{encoding:'utf8'});
const entry=String.raw`
import * as THREE from 'three';import { Room,Homes,lampLit } from './projects/templates/open-world/homes.js';
import {Indoors} from './projects/templates/open-world/indoors.js';import {fit,front,kindOf,areaOf,grow,floorPlan} from './projects/templates/open-world/insides.js';import {HOMES,FLATS,clear} from './projects/templates/open-world/homeplan.js';
import {Kit} from './projects/templates/open-world/stage.js';import {roomLit,tune,panes} from './projects/templates/open-world/roomlight.js';import {roomLit as oldRoomLit} from 'old-roomlight';
import {loadSurfaces} from './projects/templates/open-world/ground.js';import {Environment} from './src/core/env.js';import {makeShared} from './src/core/glsl.js';
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(640,360);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.style.margin='0';document.body.append(renderer.domElement);
const scene=new THREE.Scene(),E=new Environment(renderer,scene,makeShared()),camera=new THREE.PerspectiveCamera(62,640/360,.05,900);E.sky.material.uniforms.uCape.value=1;E.p.cloud=.12;
const kit=new Kit('/','rooms'),furn=new Kit('/','home');await Promise.all([kit.load(),furn.load(),loadSurfaces('/assets/world/surfaces-')]);const sorts={};for(const n of Object.keys(furn.m))(sorts[n.split('~')[0]]||=[]).push(n);
let active=null,me=null;
function setCamera(P,F){
 const R=P.rooms.find(r=>r.t==='living')||P.rooms[0],W=R.x1-R.x0,D=R.z1-R.z0,status=[];
 for(let a=.15;a<.85;a+=.1)for(let b=.15;b<.85;b+=.1){const x=R.x0+W*a,z=R.z0+D*b,q=clear(x,z,P.solid,.32);if(Math.hypot(q[0]-x,q[1]-z)<.01)status.push({x,z,a,b});}
 const p=status.sort((a,b)=>Math.abs(a.a-.25)+Math.abs(a.b-.25)-Math.abs(b.a-.25)-Math.abs(b.b-.25))[0]||{x:R.x0+W*.35,z:R.z0+D*.35};
 camera.position.set(p.x,1.52,p.z);camera.lookAt(R.x0+W*.85,1.15,R.z0+D*.8);return p;
}
window.create=async(kind,hour)=>{
 active?.removeFromParent();active?.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});E.set({time:hour});E.sky.position.set(0,0,0);
 if(kind==='salt'){
  const h=HOMES.durban,F=FLATS.salt,host={kit,L:{y:0},w:{origin:{x:h.x,z:h.z},indoors:{furn,furnish:()=>Promise.resolve()}},cut:()=>{},dress:Homes.prototype.dress};
  me=Homes.prototype.flat.call(host,h);active=me.group;active.position.set(0,0,0);active.rotation.y=0;
  camera.position.set(0,1.52,-.5);camera.lookAt(-2,1.2,2.6);scene.add(active);
  return {host:'salt',models:active.children.length};
 }
 const tile=await(await fetch('/'+kind+'.json')).json(),b=tile.buildings.find(b=>b.id===(kind==='house'?642334005:425295748)),p=b.p.map(v=>v/10),k=kindOf(b,Math.abs(areaOf(p))),seed=Math.abs(b.id)%1000003,F=grow(fit(p,front(p),k),k,seed),P=floorPlan(k,F,seed,0,b.h),I={id:b.id,F,h:b.h,kind:k,seed,wear:.15};
 const host={kit,furn,sorts,H:{I},w:{a:{env:E},windowNight:{seed:0}},who:()=>({home:true,asleep:false,open:true}),wear:()=>.15,model:Indoors.prototype.model};
 Indoors.prototype.wire.call(host,P,0);
 const R=Indoors.prototype.draw.call(host,P,I,F.w,F.d,0);R.finish(null,null,roomLit);active=R.g;scene.add(active);const cp=setCamera(P,F);me={R,P,F,cp};return {id:I.id,kind:k,rooms:P.rooms.length,lamps:P.lit.length,panes:panes(P).length,finishTags:[...new Set(R.g.children[0].geometry.attributes.packedFinish.array)],models:R.list.length};
};
window.draw=(kind,hour,old,view='inside')=>{
 E.set({time:hour});E.sky.position.copy(camera.position);E.sun.target.position.set(0,0,0);E.sun.position.copy(E.lightDir).multiplyScalar(180);
 if(kind==='salt'){
  const F=FLATS.salt;
  if(view==='veranda'){camera.position.set(0,1.52,3.45);camera.lookAt(1.8,1.1,4.3);}else{camera.position.set(0,1.52,-.5);camera.lookAt(-2,1.2,2.6);}
  active.traverse(o=>{if(o.isMesh&&o.material.userData.lamps){const m=old?lampLit(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72,side:THREE.DoubleSide}),F.lamps):lampLit(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72,side:THREE.DoubleSide}),F.lamps,{...F,front:2.82,window:'front'});o.material.dispose();o.material=m;}});
 }else{
  const {R,P,F,cp}=me,m=old?oldRoomLit(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72,side:THREE.DoubleSide})):roomLit(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72,side:THREE.DoubleSide}));const solid=active.children[0];solid.material.dispose();solid.material=m;tune(m,P.lit,panes(P),cp.x,1.52,cp.z,E,F.yaw,P.high);
 }
 E.sky.position.copy(camera.position);renderer.render(scene,camera);const gl=renderer.getContext(),pix=new Uint8Array(640*360*4);gl.readPixels(0,0,640,360,gl.RGBA,gl.UNSIGNED_BYTE,pix);let sum=0,dark=0,clipped=0,roi=0;for(let i=0;i<pix.length;i+=4){const l=pix[i]*.2126+pix[i+1]*.7152+pix[i+2]*.0722;sum+=l;if((i/4)%640>=100)roi+=l;dark+=l<8;clipped+=l>247;}return {mean:sum/230400,verandaROI:roi/(540*360),dark:dark/230400,clip:clipped/230400,gl:gl.getError(),triangles:renderer.info.render.triangles,calls:renderer.info.render.calls};
};
`;
const bundle=(await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false,plugins:[{name:'baseline-roomlight',setup(b){b.onResolve({filter:/^old-roomlight$/},()=>({path:'baseline',namespace:'old-room'}));b.onLoad({filter:/.*/,namespace:'old-room'},()=>({contents:baseline,loader:'js',resolveDir:resolve('projects/templates/open-world')}));}}]})).outputFiles[0].contents;
const server=createServer((q,r)=>{if(paths[q.url])return r.end(paths[q.url]);if(q.url==='/script.js')return r.setHeader('Content-type','text/javascript').end(bundle);r.setHeader('Content-type','text/html').end('<script type="module" src="/script.js"></script>');});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const out=process.argv[2]||'/tmp/mz-local-interiors';await mkdir(out,{recursive:true});const b=await browser({software:true,w:640,h:360});
try{const p=await b.page('http://127.0.0.1:'+server.address().port,'!!window.draw'),result={};for(const kind of process.env.MZ_ROOM_ONLY?[process.env.MZ_ROOM_ONLY]:['house','office','salt'])for(const hour of [14,22]){const shape=await p.eval('return await create('+JSON.stringify(kind)+','+hour+')');console.log(kind,hour,shape);assert.ok(kind==='salt'||shape.finishTags.includes(9));const old=await p.eval('return draw('+JSON.stringify(kind)+','+hour+',true)');await p.shot(out+'/'+kind+'-'+hour+'-old.jpg');const local=await p.eval('return draw('+JSON.stringify(kind)+','+hour+',false)');await p.shot(out+'/'+kind+'-'+hour+'-local.jpg');console.log(kind,hour,old,local,p.errors);for(const key of ['triangles','calls'])assert.equal(old[key],local[key]);assert.equal(local.gl,0);assert.equal(p.errors.length,0);assert.ok(local.mean>4);result[kind+'-'+hour]={shape,old,local};}
if(!process.env.MZ_ROOM_ONLY||process.env.MZ_ROOM_ONLY==='salt'){const outsideOld=await p.eval('return draw(\'salt\',22,true,\'veranda\')');await p.shot(out+'/salt-veranda-22-old.jpg');const outsideLocal=await p.eval('return draw(\'salt\',22,false,\'veranda\')');await p.shot(out+'/salt-veranda-22-local.jpg');console.log('veranda',outsideOld,outsideLocal);assert.equal(outsideOld.calls,outsideLocal.calls);assert.equal(outsideOld.triangles,outsideLocal.triangles);assert.ok(Math.abs(outsideOld.verandaROI-outsideLocal.verandaROI)<.05);result.veranda={old:outsideOld,local:outsideLocal};}
await writeFile(out+'/measurements.json',JSON.stringify(result,null,2));await p.close();}
finally{await b.close();server.close();}
