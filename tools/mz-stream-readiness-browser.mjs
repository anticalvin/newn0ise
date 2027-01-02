// Native WebGL mapped approach fixture, not a full-game or hardware-FPS claim.
// Real mapped roads, parked models, roadside instances and building shell;
// change only the streaming visibility policy at matched camera positions.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {launch} from './cdp.mjs';
const paths=new Map([['/tile','data/world/za/capetown/t_-1_4.json'],['/assets/world/brands.webp','assets/world/brands.webp'],['/assets/world/brands-extra.png','assets/world/brands-extra.png']]);
const blobs=new Map();
for(const [url,path] of paths){
 const B=execFileSync('git',['show','HEAD:'+path],{maxBuffer:40*1024*1024});
 assert.equal(createHash('sha1').update('blob '+B.length+'\0').update(B).digest('hex'),execFileSync('git',['rev-parse','HEAD:'+path],{encoding:'utf8'}).trim());
 blobs.set(url,B);
}
const entry=String.raw`
import * as T from 'three';
import {Clutter,FULL,SIMPLE,SMALL} from './projects/templates/open-world/clutter.js';
import {RoadGraph,layRoads,toGeometry} from './projects/templates/open-world/roads.js';
import {Decks} from './projects/templates/open-world/decks.js';
import {HeightField,terrainGeometry} from './projects/templates/open-world/terrain.js';
import {BuildingIndex,buildGeometry,tileMaterial} from './projects/templates/open-world/buildings.js';
import {SurfaceMap} from './projects/templates/open-world/surface.js';
import {Flora} from './projects/templates/open-world/flora.js';
import {Blocks,BYTES,detailedBuildingsVisible} from './projects/templates/open-world/skyline.js';
import {GeoWorld} from './projects/templates/open-world/manager.js';
const d=await(await fetch('/tile')).json(),ox=-1000,oz=4000,graph=new RoadGraph(),bi=new BuildingIndex(),hf=new HeightField(d),H=(x,z)=>hf.at(Math.max(0,Math.min(1000,x)),Math.max(0,Math.min(1000,z))),surface=new SurfaceMap();
graph.addTile('-1_4',d,ox,oz);bi.addTile('-1_4',d,ox,oz);surface.addTile('-1_4',d,ox,oz);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(360,230);document.body.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0xa3bdc9);scene.add(new T.HemisphereLight(0xf4f7ff,0x73614c,1.8));const sun=new T.DirectionalLight(0xffedcf,2);sun.position.set(-40,80,50);scene.add(sun);
const group=new T.Group();scene.add(group);const tile={key:'-1_4',ox,oz,props:new T.Group(),data:d,hf};group.add(tile.props);
const f={x:ox-1000,z:oz,yaw:Math.PI/2};const w={regionKey:'capetown',group,origin:{x:ox,z:oz},graph,bi,surface,surfaceOn:true,life:{stalls:{near:()=>false}},a:{env:{day:1}},flora:new Flora(),groundAt:(x,z)=>H(x-ox,z-oz),tileAt:()=>tile,focus:()=>f,driving:true,leadV:44};
const cl=new Clutter(w),S=cl.build(tile,H),c=[...S.cells.values()].filter(o=>o.cars.length>3&&o.small.length&&o.x-ox>300&&o.z-oz>250&&o.z-oz<750).sort((a,b)=>b.cars.length-a.cars.length)[0];
if(!c)throw Error('actual map fixture missing roadside cell');
const road=layRoads(d,H,graph.closed,new Decks());let rr;while(!(rr=road.next()).done){}
const rm=tileMaterial({side:T.DoubleSide,rough:1});rm.userData.u.uFade.value=1;for(const a of Object.values(rr.value)){const g=toGeometry(a);if(g)group.add(new T.Mesh(g,rm));}
const shell=buildGeometry(d,H,b=>b.h>1,{mid:true});const bm=tileMaterial({windows:true,side:T.DoubleSide});bm.userData.u.uFade.value=1;const mesh=new T.Mesh(shell.geometry,bm);group.add(mesh);
// Actual map shell stays one representation; use an exact single packed
// proxy record for the ownership transition, not a synthetic city geometry.
const b=d.buildings.find(b=>b.h>2),buf=new ArrayBuffer(BYTES),A=new Int16Array(buf),U=new Uint8Array(buf);A.set([b.p[0]/10+ox,b.p[1]/10+oz,H(b.p[0]/10,b.p[1]/10)*10,b.h*10]);U.set([20,20,0,1,160,140,120,1],8);
const blocks=new Blocks(buf),t={key:'-1_4',state:'building',lod:'mid',mBld:bm,bld:[mesh]},world=Object.assign(Object.create(GeoWorld.prototype),{origin:{x:ox,z:oz},horizon:{blocks},tiles:new Map([[t.key,t]])});scene.add(blocks.mesh);
mesh.visible=detailedBuildingsVisible(t,blocks);blocks.update(world);const pre={visible:mesh.visible,shown:blocks.shown};world.publishShell(t);const post={visible:mesh.visible,shown:blocks.shown,stillBuilding:t.state==='building'};
const camera=new T.PerspectiveCamera(58,360/230,.1,1200);
function read(){renderer.render(scene,camera);const g=renderer.getContext(),pixels=new Uint8Array(360*230*4);g.readPixels(0,0,360,230,g.RGBA,g.UNSIGNED_BYTE,pixels);return{calls:renderer.info.render.calls,tris:renderer.info.render.triangles,sample:pixels.reduce((a,v,i)=>a+(i%4===3?0:v),0),error:g.getError()};}
const snapshots=()=>c.cars.map(q=>q.slots.map(([m,i])=>{const M=new T.Matrix4();m.getMatrixAt(i,M);return M.toArray();}));
function at(dist,speed){f.x=c.x-50-dist;f.z=c.z;w.leadV=speed;for(const q of S.cells.values()){q.nearCars=false;q.full.visible=q.far.visible=q.bits.visible=false;}cl.updateCells(S,f);camera.position.set(f.x-ox,H(f.x-ox,f.z-oz)+3,f.z-oz);camera.lookAt(c.x-ox,H(c.x-ox,c.z-oz)+2,c.z-oz);camera.updateMatrixWorld();return{bits:c.bits.visible,far:c.far.visible,full:c.full.visible,records:S.cars.length,...read()};}
window.run=()=>{const mats=snapshots(),oldProxy=at(SIMPLE+60,0),aheadProxy=at(SIMPLE+60,44),oldBits=at(SMALL+95,0),aheadBits=at(SMALL+95,44),oldNear=at(FULL-20,0),aheadNear=at(FULL-20,44);return{oldProxy,aheadProxy,oldBits,aheadBits,oldNear,aheadNear,pre,post,cars:S.count.cars,treeCount:S.count.trees,small:S.count.small,cellCars:c.cars.length,exactMatrices:JSON.stringify(mats)===JSON.stringify(snapshots())};};
`;
const js=(await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false})).outputFiles[0].contents;
const B=await launch({width:360,height:230,request(q,r){
 if(blobs.has(q.url)){const content=q.url==='/tile'?'application/json':q.url.endsWith('.png')?'image/png':'image/webp';r.setHeader('Content-Type',content).end(blobs.get(q.url));return true;}
 if(q.url==='/entry.js'){r.setHeader('Content-Type','text/javascript').end(js);return true;}
 if(q.url==='/stream-fixture'){r.end('<script type="module" src="/entry.js"></script>');return true;}return false;
}});
try{
 assert.ok(await B.open('/stream-fixture','typeof run==="function"'),B.errors.join('\n'));
 const q=await B.eval('run()');console.log(JSON.stringify(q,null,2));
 assert.ok(!q.oldProxy.far&&q.aheadProxy.far&&!q.aheadProxy.full);
 assert.ok(!q.oldBits.bits&&q.aheadBits.bits);
 assert.ok(q.oldNear.full&&q.aheadNear.full&&q.exactMatrices&&q.cars>20&&q.small>20);
 assert.deepEqual(q.pre,{visible:false,shown:1});assert.deepEqual(q.post,{visible:true,shown:0,stillBuilding:true});
 for(const k of ['oldProxy','aheadProxy','oldBits','aheadBits','oldNear','aheadNear'])assert.ok(q[k].error===0&&q[k].calls>0&&q[k].sample>0);
 assert.ok(!B.errors.some(e=>/GL_INVALID|shader|WebGLProgram|TypeError/i.test(e)),B.errors.join('\n'));
 console.log('PASS actual mapped native WebGL approach; earlier proxies/roadside meshes, exact near instance transforms, one building owner');
}finally{B.close();}
