// Native WebGL fixture: actual packed Cape roads/lamp records and GeoWorld's
// real publishing method. Scripted high-speed focus and look-back, not a live
// full-world drive or a physics-performance benchmark.
import {build} from 'esbuild';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {launch} from './cdp.mjs';
import assert from 'node:assert/strict';
const path='data/world/za/capetown/t_-2_4.json',raw=execFileSync('git',['show','HEAD:'+path],{maxBuffer:20*1024*1024});
assert.equal(createHash('sha1').update('blob '+raw.length+'\0').update(raw).digest('hex'),execFileSync('git',['rev-parse','HEAD:'+path],{encoding:'utf8'}).trim());
const entry=String.raw`
import * as THREE from 'three';
import {GeoWorld} from './projects/templates/open-world/manager.js';
import {streetProps,tileMaterial} from './projects/templates/open-world/buildings.js';
import {HeightField} from './projects/templates/open-world/terrain.js';
import {SurfaceMap,SURF} from './projects/templates/open-world/surface.js';
import {CLASSES} from './projects/templates/open-world/roads.js';
import {headOf,shopLampMap} from './projects/templates/open-world/lighting.js';
import {LampWindow} from './projects/templates/open-world/ground.js';
import {streetGain} from './projects/templates/open-world/beams.js';
const data=await (await fetch('/tile')).json(),ox=-2000,oz=4000,hf=new HeightField(data),height=(x,z)=>hf.at(x,z),surface=new SurfaceMap();surface.addTile('-2_4',data,ox,oz);
const street=streetProps(data,height,r=>!!CLASSES[r.c]?.car&&r.c!=='service'&&r.c!=='track',(x,z,rad)=>surface.vegetationOk(x+ox,z+oz,rad),(x,z)=>![SURF.BUILDING,SURF.WATER].includes(surface.classAt(x+ox,z+oz)));
const anchor=street.lamps.find(l=>l[0]>150&&l[0]<850&&l[2]>150&&l[2]<850),[hx,hy,hz]=headOf(anchor),yaw=anchor[3]+Math.PI/2,O={x:hx+ox,z:hz+oz};
const scene=new THREE.Scene(),group=new THREE.Group(),tile=new THREE.Group(),renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});renderer.setSize(320,240);document.body.append(renderer.domElement);scene.background=new THREE.Color('#101824');scene.add(group,new THREE.HemisphereLight('#727992','#36313b',.2));group.add(tile);tile.position.set(ox-O.x,0,oz-O.z);
const material=tileMaterial({side:THREE.DoubleSide,rough:1});material.userData.u.uFade.value=1;material.userData.u.uNight.value=1;
const car={x:O.x,z:O.z,y:anchor[1],yaw,speed:44,root:{visible:false}},t={key:'-2_4',ox,oz,tx:-2,tz:4,group:tile,street,mats:[material],glow:[],lod:'near'},w={T:1000,dark:1,group,origin:O,tiles:new Map([[t.key,t]]),focus:()=>car,car,driving:true,a:{renderer,graphicsFine:()=>false,fine:false},climate:{fog:()=>1,wet:0},sim:{actors:new Map()},nearing:()=>0};
w.lightTileSteps=GeoWorld.prototype.lightTileSteps; GeoWorld.prototype.lightTile.call(w,t,street.lamps);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(100,100).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:'#2d3034',roughness:.9}));floor.position.y=anchor[1];group.add(floor);
const block=new THREE.Mesh(new THREE.BoxGeometry(5,5,7),new THREE.MeshStandardMaterial({color:'#66676b',roughness:.82}));block.position.set(8,anchor[1]+2.5,-8);group.add(block);
const cam=new THREE.PerspectiveCamera(62,320/240,.1,210),windowMap=new LampWindow(),b=w.beams;
const raw=t.lampTex.image.data,ix=Math.min(499,Math.floor(hx/2)),iz=Math.min(499,Math.floor(hz/2)),p=(iz*500+ix)*4,rg=[raw[p],raw[p+1]];
const ids=()=>b.streetOwners.map(s=>s?street.lamps.indexOf(s.record):-1);
function render(back){const x=car.x-O.x,z=car.z-O.z,s=Math.sin(yaw),c=Math.cos(yaw),sg=back?-1:1;cam.position.set(x,anchor[1]+2,z);cam.lookAt(x+s*sg*22,anchor[1]+2,z+c*sg*22);b.eye=cam.position;b.update(320,1/60);renderer.render(scene,cam);const gl=renderer.getContext(),pixels=new Uint8Array(320*240*4);gl.readPixels(0,0,320,240,gl.RGBA,gl.UNSIGNED_BYTE,pixels);return {sum:pixels.reduce((a,v,i)=>a+(i%4===3?0:v),0),ids:ids(),count:b.local.lights.length};}
window.early=()=>{
 const t2={key:'build',ox,oz,tx:-2,tz:4,state:'building',lod:'near',data,hf,group:new THREE.Group(),mats:[material],mRoad:material,mTerrain:material,meshes:[]};
 const w2={...w,dark:1,group:new THREE.Group(),tiles:new Map([[t2.key,t2]]),surfaceOn:false,stats:{built:0},regionKey:'capetown',summit:{active:false},graph:{closed:new Set()},wilds:{riverY:()=>0,signMat:()=>new THREE.MeshBasicMaterial({color:0x40684d})},bi:{inside:()=>false},sim:{draw(){throw Error('population runs before lamps');},*filling(){throw Error('population runs before lamps');}},beams:null,bulbMat:null,buildGantries:GeoWorld.prototype.buildGantries,streetOf:GeoWorld.prototype.streetOf,streetSteps:GeoWorld.prototype.streetSteps,lightTile:GeoWorld.prototype.lightTile,lightTileSteps:GeoWorld.prototype.lightTileSteps};
 w2.group.add(t2.group);const jobs=GeoWorld.prototype.tileJobs.call(w2,t2);let ticks=0;while(!t2.lampTex&&ticks<10000){if(jobs.next().done)break;++ticks;}
 return {ticks,roads:t2.roadMeshes?.length,lamps:t2.lampPoints?.length,parksStarted:t2.street!==undefined,frontageStarted:t2.lots!==undefined,bldStarted:t2.bld!==undefined,bulbs:!!t2.bulbs?.visible,state:t2.state};
};
window.run=()=>{
 const initial={bulbs:t.bulbs.visible,posts:t.lampPosts.children.reduce((n,m)=>n+m.count,0),lamps:street.lamps.length,rg,blue:raw[p+2],groups:t.lampPosts.children.length};
 windowMap.update(w,car.x,car.z);shopLampMap(t.lampTex,[[hx,hz]],1000);const revised={rg:[raw[p],raw[p+1]],blue:raw[p+2],window:windowMap.update(w,car.x,car.z)};
 let first=999,peak=0;for(let i=0;i<120;i++){const d=-70+44*i/60;car.x=O.x+Math.sin(yaw)*d;car.z=O.z+Math.cos(yaw)*d;b.update(320,1/60);const chosen=b.streetOwners.find(s=>s?.record===anchor);if(chosen){first=Math.min(d,first);peak=Math.max(peak,streetGain(chosen));}}
 const a=render(false),back=render(true),again=render(false);
 w.dark=0; material.userData.u.uNight.value=0;t.bulbs.visible=false;w.bulbMat.uniforms.uNight.value=0;const day=render(false);return {initial,revised,first,peak,a,back,again,day,directOff:b.local.lights.every(l=>l.intensity===0),bulbsOff:!t.bulbs.visible};
};
`;
const js=(await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false})).outputFiles[0].contents;
const b=await launch({width:320,height:240,request:async(q,r)=>{if(q.url==='/tile'){r.setHeader('Content-Type','application/json').end(raw);return true;}if(q.url==='/entry.js'){r.setHeader('Content-Type','text/javascript').end(js);return true;}if(q.url==='/fixture'){r.setHeader('Content-Type','text/html').end('<script type="module" src="/entry.js"></script>');return true;}return false;}});
try{assert(await b.open('/fixture','typeof run==="function"'));const p=b;const result=await p.eval('run()');console.log(JSON.stringify(result));const early=await p.eval('early()');console.log('actual tile job prefix',JSON.stringify(early));assert(early.roads>0&&early.lamps>0&&early.bulbs&&!early.parksStarted&&!early.frontageStarted&&!early.bldStarted&&early.state==='building');
 assert(result.initial.bulbs);assert.equal(result.initial.posts,result.initial.lamps);assert(result.initial.groups<=3);assert(result.initial.rg.some(x=>x>0));assert.equal(result.initial.blue,0);
 assert.deepEqual(result.revised.rg,result.initial.rg);assert(result.revised.blue>0&&result.revised.window);assert(result.first< -25);assert(result.peak>.9);
 assert.deepEqual(result.a.ids,result.back.ids);assert.deepEqual(result.a.ids,result.again.ids);assert.equal(result.a.count,6);assert(result.a.sum>0&&result.back.sum>0);assert.equal(result.a.sum,result.again.sum);assert(result.directOff&&result.bulbsOff);assert.equal(b.errors.length,0);
 console.log('PASS authentic packed Cape lamps published early, real GPU rendering, fast approach and stable view-only turn');
}finally{b.close();}
