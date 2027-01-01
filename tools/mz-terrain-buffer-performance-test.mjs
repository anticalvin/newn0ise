import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {HeightField,mountainDetail,landMask,terrainGeometry} from '../projects/templates/open-world/terrain.js';
import {buildDrive} from './n1-drive-fixture.mjs';
import {roadTileReady} from '../projects/templates/open-world/decks.js';
import {leadPoints} from '../projects/templates/open-world/lead.js';
const prior=[
 ['-1_4',1,1,false,'46ed23d386cc45903f73deee6c18eea2780ca126698211d7f8e1adb743299b38'],
 ['-2_4',1,1,false,'8a79280bb5a7ce6d7ec72d55af1c7221e01b60ae25fc16dee8af42a3fd9d0c1d'],
 ['0_4',3,1,false,'79ca75979579e0cc177e691dffa2a501627f4113eee57402fe6f104fdc09c90a'],
 ['1_4',8,1,false,'0bfe6e9d0aeaf136e47dd88cbe5c88d825efb4f071e17acaa64bd1cd562985e7'],
 ['1_5',1,1,false,'7dbf11785d816bb6ea68ada297e2768f5ece025df8cdbff727fc6322dceeaf5f'],
 ['2_6',1,2,true,'d111bfaf1623dee07148bfa7d36f165d975b64213987133b0832584fd56f0caa'],
 ['3_3',1,1,false,'ea5b8fc33345f068f2762c945c0c97d2881e618c6e5ea2c99ea0fbb67e228062'],
 ['4_3',1,1,false,'4b651e2695ed14dbeb8455212fbd23a04a6e56c259c52187bc169880c5d11a3e'],
 ['-3_2',1,2,true,'30d473083356ff04447b066bcc2f47b45571241c94a5c19bae6b4b83832e71e2'],
 ['-3_2',3,2,true,'9e881f82b4c708821a8edf47c120df4157f23d76136871494605364b9f46e149'],
 ['-5_6',1,2,true,'2f3118924247928ac6fdba61044670e7487843c3e3d6e4a8c988c26490fe44e2'],
 ['-5_6',3,2,true,'8a7e42bc24c92c7ce7d0fa557bd2b70a10854073eec1b831e0646d74380838d9'],
 ['-5_6',8,1,true,'117568756776ff750032e5b5c5010211ca6ce841a91a54cff5983ad149d76ef5']
];
const load=k=>JSON.parse(readFileSync(new URL('../data/world/za/capetown/t_'+k+'.json',import.meta.url)));
const paved=(x,z)=>Math.sin(x*.02+z*.031)>.75?.46:0;
const digest=(geo,hf)=>{const h=createHash('sha256');for(const k of ['position','color','normal'])h.update(Buffer.from(geo.attributes[k].array.buffer));h.update(Buffer.from(geo.index.array.buffer));if(hf.drawn){h.update(Buffer.from(hf.drawn.h.buffer));h.update(Buffer.from(hf.drawn.flip.buffer));}return h.digest('hex');};
for(const [k,stride,sub,detail,expected]of prior)test('exact #763 terrain and collision bytes '+k+' '+stride+':'+sub,()=>{
 const d=load(k),hf=new HeightField(d);
 if(detail)hf.enableDetail(d.tx*1000,d.tz*1000,mountainDetail());else hf.metro=true;
 if(k==='-5_6')assert.ok(hf.det,'actual mapped mountain detail');
 let calls=0;const at=hf.at.bind(hf);hf.at=(...a)=>{calls++;return at(...a);};
 const geo=terrainGeometry(hf,landMask(d),stride,paved,sub);
 assert.equal(digest(geo,hf),expected);
 if(k==='-5_6'&&stride===3)assert.equal(calls,37505,'removed only identical centre height samples');
 geo.dispose();
});
test('wide terrain buffers retain Uint32 indices, exact drawn floor and no unwritten slots',()=>{
 const n=129,hf=new HeightField({grid:n-1,size:1000,heights:Array.from({length:n*n},(_,i)=>(i*19%81)*.07)});
 const g=terrainGeometry(hf,Array(n*n).fill(''),1,null,2);
 assert.ok(g.index.array instanceof Uint32Array);assert.equal(g.index.count/3,256*256*2+256*8);
 assert.ok(g.index.array.every(i=>i<g.attributes.position.count));assert.equal(g.index.array.reduce((m,v)=>Math.max(m,v),0),g.attributes.position.count-1);
 for(let k=0;k<hf.drawn.h.length;k+=71)assert.equal(g.attributes.position.getY(k),hf.drawn.h[k]);
 g.dispose();
});
test('actual N1 drive with rendered terrain: equal predictive fetches and jobs prioritize physical road readiness',async()=>{
 const previous=globalThis.document;globalThis.document={baseURI:'http://localhost/'};
 let GeoWorld;try{({GeoWorld}=await import('../projects/templates/open-world/manager.js'));}finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
 const q=buildDrive([load('3_3'),load('4_3')],{geo:true}),trace=[];
 for(let i=0;i<60*55&&!q.done();i++){q.step(1/60);if(i%6===0)trace.push({x:q.C.x,z:q.C.z,yaw:q.C.yaw,speed:q.C.speed});}
 const stats=q.stats();assert.ok(stats.done&&stats.travel>300);assert.equal(stats.air,0);assert.equal(stats.collisions,0);
 const keys=[{key:'4_3',tx:4,tz:3},{key:'3_3',tx:3,tz:3}];
 const world=Object.assign(Object.create(GeoWorld.prototype),{T:1000,tiles:new Map(),tileList:keys,region:{tiles:{}},land:{on:false},wilds:{update(){}},tour:{mode:null},driving:true,stats:{cancelled:0}});
 function points(f){world.car=f;world.leadV=f.speed;world.lead=leadPoints(f.x,f.z,f.yaw,f.speed);}
 const both=trace.find(f=>{if(f.x>=4000)return false;points({...f,speed:44});return keys.every(t=>world.nearing(t)===0);});
 assert.ok(both,'actual mapped road approaches seam before arrival');
 points({...both,speed:44});let order=[];
 world.startLoad=t=>{order.push(t.key);world.tiles.set(t.key,{...t,state:'loading',abort:{abort(){}}});};
 world.stream(false);assert.deepEqual(order,['3_3','4_3'],'equal predicted candidates request physically nearer tile first');
 const lead=world.lead.at(-1);world.car={...both,speed:44,yaw:both.yaw+Math.PI/2};world.stream(false);
 assert.ok(Math.hypot(world.lead.at(-1).x-lead.x,world.lead.at(-1).z-lead.z)>100);
 assert.equal(world.tiles.size,2);assert.equal(order.length,2,'turn keeps already requested nearby tiles without duplicate fetch');
 // Reverse the same physical forward heading from a real sample just over the seam.
 let reverse=trace.find(f=>{if(f.x<=4000)return false;points({...f,speed:-44});return keys.every(t=>world.nearing(t)===0);});
 assert.ok(reverse);order=[];world.tiles.clear();points({...reverse,speed:-44});world.stream(false);assert.deepEqual(order,['4_3','3_3']);
 // Predicted ties in actual scheduler: missing road/deck mesh always wins.
 points({...both,speed:44});world.tiles.clear();order=[];
 const add=(k,ready)=>{const tile=q.tiles.get(k),t={key:k,tx:tile.d.tx,tz:tile.d.tz,hf:tile.hf,terrain:tile.g,decks:tile.decks,roadMeshes:ready?[]:null,mRoad:{userData:{u:{uFade:{value:1}}}}};t.jobs=(function*(){order.push(k);t.jobs=null;})();world.tiles.set(k,t);assert.equal(roadTileReady(t),ready);};
 add('3_3',true);add('4_3',false);world.runJobs(100);assert.deepEqual(order,['4_3','3_3'],'next road is built before current post-road work');
 world.tiles.clear();order=[];add('4_3',false);add('3_3',false);world.runJobs(100);assert.deepEqual(order,['3_3','4_3'],'nearest missing road beats arbitrary insertion order');
 // No claim that road readiness means the entire street furniture job completed.
 assert.ok(q.tiles.get('4_3').g);assert.ok(stats.maxDrop<.07&&stats.maxPenetration<.11);
});
