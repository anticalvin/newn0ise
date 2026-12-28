import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
const root=resolve(process.argv[2]||'.'),rel='projects/templates/open-world/';
const imported=new Set();
registerHooks({resolve(spec,ctx,next){const r=next(spec,ctx);if(r.url.startsWith('file:')){const p=fileURLToPath(r.url),k=relative(root,p);if(!k.startsWith('..')&&!k.startsWith('node_modules/'))imported.add(k);}return r;}});
const imp=p=>import(pathToFileURL(resolve(root,p)).href),noop=()=>{};
const ctx2d=new Proxy({}, {get(_,p){if(p==='measureText')return ()=>({width:150});return noop;},set:()=>true});
globalThis.document={baseURI:'https://fixture.invalid/',createElement(tag){assert.equal(tag,'canvas');return {width:0,height:0,getContext:()=>ctx2d};}};
globalThis.fetch=()=>{throw Error('No network allowed in fixture');};
const {Car}=await imp(rel+'vehicle.js'),{GeoWorld}=await imp(rel+'manager.js'),{Life}=await imp(rel+'life.js'),{BuildingIndex}=await imp(rel+'buildings.js'),{poseDoor}=await imp(rel+'boarding.js'),{boxPush}=await imp(rel+'solid.js');
const sha=p=>{const b=readFileSync(resolve(root,p));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
const rounded=x=>+x.toFixed(6);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=(c,x,z)=>({x:c.x+Math.cos(c.yaw)*x+Math.sin(c.yaw)*z,z:c.z-Math.sin(c.yaw)*x+Math.cos(c.yaw)*z});
const anchor=(c,i)=>{const [x,_,z]=c.mesh.userData.model.anchors.exitD;return point(c,(i?-x:x)*c.mesh.scale.x,z*c.mesh.scale.z-.42);};
const prop=(p)=>({c:[p.x,.8,p.z],h:[.4,.8,.4],q:[0,0,0,1],of:['synthetic-stage-fixture']});
function blockBuilding(w,p,id){const x=p.x,z=p.z,pad=.5,coords=[x-pad,z-pad,x+pad,z-pad,x+pad,z+pad,x-pad,z+pad].map(x=>Math.round(x*10));w.bi.addTile(id,{buildings:[{id,p:coords,top:3}]},0,0);}
function fixture(cls,yaw,driving=true){
 const w=Object.create(GeoWorld.prototype),l=Object.create(Life.prototype),c=new Car();c.setClass(cls);c.yaw=yaw;c.y=0;c.root.visible=true;
 const props=[];let holster=0;
 Object.assign(w,{car:c,life:l,driving,walker:{x:0,y:0,z:0,yaw,speed:0,vx:0,vy:0,vz:0},origin:{x:0,z:0},a:{cam:{dist:5},character:{root:new c.root.constructor(),update:noop}},
 ko:{down:false,rescue:{boxes:()=>[]}},indoors:{stations:{on:false}},play:{panel:null,contracts:{collider:null}},tour:{mode:null},launch:{root:{visible:false}},venues:{reach:()=>null,moor:{boxes:()=>[]}},god:false,home:null,law:null,brawl:{holster(){holster++}},bi:new BuildingIndex(),groundAt:()=>0,pylons:{push:()=>null},tileAt:()=>null,stage:{boxes:()=>props},roofs:{map:new Map()},sim:{}});
 Object.assign(l,{w,work:{car:()=>null},rides:{on:false},stalls:{boxes:()=>[]},bank:{boxes:()=>[]}});
 return {w,c,props,holster:()=>holster};
}
function moved(w,p){const q=w.resolve(p.x,p.z,.34,null);return {moved:q.moved,displacement:rounded(dist(q,p))};}
function snap(w,c,o){return {ok:o.ok,driving:w.driving,doorTargets:c.mesh.userData.model.doors.map(d=>d.target),side:w.boarding?.i??null,walkerX:rounded(w.walker.x),walkerZ:rounded(w.walker.z),message:o.msg};}
const rows=[];
for(const cls of ['sedan','hatch','suv','bakkie','van','taxi'])for(const yaw of [0,Math.PI/2,Math.PI]){
 let f=fixture(cls,yaw),a0=anchor(f.c,0),a1=anchor(f.c,1);
 const clear=[moved(f.w,a0),moved(f.w,a1)];assert.ok(clear.every(q=>!q.moved));const base=snap(f.w,f.c,f.w.interact());assert.equal(base.ok,true);assert.equal(base.side,0);
 f=fixture(cls,yaw);f.props.push(prop(a0));const near=[moved(f.w,a0),moved(f.w,a1)];assert.equal(near[0].moved,true);assert.equal(near[1].moved,false);const nearExit=snap(f.w,f.c,f.w.interact()),nearLanding=moved(f.w,f.w.walker);assert.equal(nearExit.ok,true);assert.equal(nearExit.side,0);assert.equal(nearLanding.moved,true);
 f=fixture(cls,yaw);f.props.push(prop(a0),prop(a1));const both=[moved(f.w,a0),moved(f.w,a1)];assert.ok(both.every(q=>q.moved));const bothExit=snap(f.w,f.c,f.w.interact()),bothLanding=moved(f.w,f.w.walker);assert.equal(bothExit.ok,true);assert.equal(bothExit.side,0);assert.equal(bothLanding.moved,true);
 f=fixture(cls,yaw);blockBuilding(f.w,a0,'wall-a');blockBuilding(f.w,a1,'wall-b');const bothWalls=snap(f.w,f.c,f.w.interact());assert.equal(bothWalls.ok,false);assert.equal(bothWalls.driving,true);assert.equal(bothWalls.message,'Both doors are blocked');assert.deepEqual(bothWalls.doorTargets,[0,0]);
 f=fixture(cls,yaw,false);const c=f.c,w=f.w;
 const start=point(c,-Math.abs(c.mesh.userData.model.anchors.exitD[0])-.35,c.mesh.userData.model.anchors.exitD[2]-.42+.95);Object.assign(w.walker,start);
 blockBuilding(w,a0,'near-wall');assert.equal(w.bi.resolve(start.x,start.z,.34).moved,false);
 const own=f.w.life.cars(start.x,start.z).find(b=>b.car);assert.ok(own);
 assert.equal(boxPush(start.x,start.z,.34,own,0),null);
 const entry=snap(w,c,w.interact());assert.equal(entry.ok,true);assert.equal(entry.side,1);assert.equal(entry.driving,true);
 let cross=0,visible=0,midWall=0,maxPush=0;
 for(let n=0;n<25;n++){poseDoor(w,1/60);const p=w.a.character.root.position;if(!w.a.character.root.visible)continue;visible++;const q=boxPush(p.x,p.z,.34,own,p.y);if(q){cross++;maxPush=Math.max(maxPush,dist(q,p));}if(w.bi.resolve(p.x,p.z,.34).moved)midWall++;}
 assert.equal(visible,25);assert.ok(cross>0,'pre-door approach crossed parked car on '+cls);
 rows.push({cls,yaw:rounded(yaw),driverDoor:[rounded(a0.x),rounded(a0.z)],passengerDoor:[rounded(a1.x),rounded(a1.z)],clear,base,near,nearExit,nearLanding,both,bothExit,bothLanding,bothWalls,entryApproach:{start:[rounded(start.x),rounded(start.z)],selection:entry,visibleBeforeSit:visible,ownCarColliderHits:cross,maxPush:rounded(maxPush),buildingColliderHits:midWall,holsterCalls:f.holster()}});
}
const source=[...imported].sort().map(path=>({path,blob:sha(path)}));
const summary={cases:rows.length,nearSideBlockedButSelected:rows.filter(r=>r.nearExit.side===0&&r.nearLanding.moved).length,bothPropBlockedButExited:rows.filter(r=>r.bothExit.ok&&r.bothLanding.moved).length,bothBuildingBlockedRefused:rows.filter(r=>!r.bothWalls.ok).length,approachSweepsCrossOwnCar:rows.filter(r=>r.entryApproach.ownCarColliderHits>0).length,minVisiblePreSitCollisionFrames:Math.min(...rows.map(r=>r.entryApproach.ownCarColliderHits)),maxVisiblePreSitCollisionFrames:Math.max(...rows.map(r=>r.entryApproach.ownCarColliderHits))};
console.log(JSON.stringify({schema:'mzanzi-owned-car-boarding-collision-rd/v1',source,summary,rows},null,2));
