import test from 'node:test';import assert from 'node:assert/strict';import {StreetSkate,createStreetHull,skateRails} from '../projects/templates/open-world/skating.js';import {Goods,BAG} from '../projects/templates/open-world/goods.js';import {geoPad,owner} from '../src/core/geo-pad.mjs';
const fixture=(o={})=>{const g=new Goods(o.data||{}),keys=new Set(),pad={active:false},w={active:true,ready:true,mode:'play',regionKey:'capetown',walker:{x:100,y:0,z:200,yaw:Math.PI/2,onGround:true},a:{input:{keys,pad},player:{state:'free'},ui:{modalOpen:()=>false}},life:{daily:{goods:g},save:()=>w.saved=(w.saved||0)+1},walkGroundAt:(x,z)=>z>=200.4?.08:0,tilePending:()=>false,resolve:(x,z)=>({x,z,moved:false}),curbGrinds:()=>[],say:()=>{},...o};w.skate=new StreetSkate(w);return {w,g,keys,pad,S:w.skate};};
const at=(S,sec,hz=60)=>{for(let i=0;i<sec*hz;i++){assert.equal(S.step(1/hz),true);}};
test('starter granted once and persisted in Goods, normal bag and no duplicate/economy exploit',()=>{const {w,g,S}=fixture();assert.equal(S.startFromItems().ok,true);assert.ok(g.d.starterSkate&&g.in('bag').length===1);const id=g.in('bag')[0].id;assert.equal(S.stop().ok,true);assert.equal(S.startFromItems().ok,true);S.stop();assert.equal(g.in('bag')[0].id,id);assert.equal(w.saved,1);g.drop(id);assert.equal(S.startFromItems().ok,false);const re=fixture({data:JSON.parse(JSON.stringify(g.d))});assert.equal(re.S.startFromItems().ok,false);});
test('owned shop deck is not duplicated, inaccessible deck in home/boot is not bypassed',()=>{const {g,S}=fixture();const b=g.add('board',{by:'bought',at:'home'});assert.equal(S.startFromItems().ok,false);assert.equal(g.items.length,1);g.move(b.id,'bag');assert.equal(S.startFromItems().ok,true);assert.equal(g.items.length,1);assert.equal(g.d.starterSkate,undefined);});
test('full bag and indoor block starter grant',()=>{const {g,S,w}=fixture();for(let i=0;i<BAG;i++)g.add('ball');assert.equal(S.startFromItems().ok,false);assert.equal(g.d.starterSkate,undefined);g.drop(g.items[0].id);w.home={};assert.equal(S.startFromItems().ok,false);assert.equal(g.d.starterSkate,undefined);});
test('metre-scale movement, brake and actual shared right-stick flick, landing; no touching Room scale',()=>{const {w,S,keys,pad}=fixture();assert.ok(S.startFromItems().ok);keys.add('w');at(S,2);assert.ok(w.walker.x>103&&w.walker.x<122);keys.delete('w');pad.active=true;S.pad({},()=>false,{rx:0,ry:0});at(S,.1);S.pad({},()=>false,{rx:0,ry:.95});at(S,.35);S.pad({},()=>false,{rx:-.8,ry:-.85});at(S,1/60);S.pad({},()=>false,{rx:0,ry:0});at(S,.1);assert.equal(S.sim.P.air,true);assert.equal(S.sim.P.flip?.name,'kickflip');at(S,1.3);assert.equal(S.sim.P.air,false);assert.equal(S.sim.P.bail,0);assert.equal(w.walker.y,0);at(S,1);assert.ok(S.sim.st.score>0);S.pad({1:true},()=>false,{});at(S,1.3);assert.ok(S.sim.speed<1);assert.equal(S.stop().ok,true);assert.equal(w.walker.speed,0);});
test('shared grind engages real curb coordinate contract; stream retirement and obstacle prevent fall-through',()=>{const z=200.4,r={id:'kerb7',way:'7',name:'street kerb',pts:[[95,z,.08],[140,z,.08]],closed:false};const {w,S,keys}=fixture({curbGrinds:()=>[r]});assert.ok(S.startFromItems().ok);assert.deepEqual(skateRails([r])[0].pts[0],{x:95,y:.08,z});keys.add('w');at(S,2);keys.delete('w');keys.add(' ');at(S,.15);keys.delete(' ');let seen=false;for(let i=0;i<60;i++){if(S.sim.P.grind){seen=true;break;}S.step(1/60);}assert.ok(seen,'shared grind begins from jump beside curb');assert.equal(S.sim.P.grind.r.id,r.id);w.curbGrinds=()=>[];assert.equal(S.step(1/60),false);assert.equal(S.active,false);assert.ok(Number.isFinite(w.walker.y));});
test('unloaded and wall sweep cannot cross, explicit exit returns to walking',()=>{const {w,S,keys}=fixture();assert.ok(S.startFromItems().ok);keys.add('w');w.tilePending=x=>x>102;at(S,2);assert.ok(w.walker.x<102);assert.ok(S.active);w.tilePending=()=>false;w.resolve=(x,z)=>({x,z,moved:x>101});at(S,3);assert.ok(w.walker.x<=101);assert.ok(S.stop().ok);assert.equal(w.walker.onGround,true);});
// The ray hit uses real floor queries, not fake kerb/room height; missing tile
// must be absent even for a long diagonal landing forecast.
test('height-field cast is bounded to ready ground and returns the shallow edge',()=>{const {w}=fixture();const h=createStreetHull(w,()=>0);assert.equal(h.cast(100,1,200.5,0,-1,0,2).y,.08);w.tilePending=()=>true;h.clear();assert.equal(h.cast(100,1,200.5,0,-1,0,2),null);});

test('controller skate owns face/triggers and right-stick, then releases on exit',()=>{const {w,S,pad}=fixture();assert.ok(S.startFromItems().ok);pad.active=true;w.brawl={canAttack:()=>true,trigger:()=>assert.fail('skate trigger must not trigger ordinary action')};assert.equal(owner(w),'skate');assert.deepEqual(geoPad(w,pad,{7:true},i=>i===7),{blocked:true});assert.equal(S.buttons.rt,pad.rt||0);geoPad(w,pad,{3:true},i=>i===3);assert.equal(S.active,false);assert.equal(owner(w),'street');});

// Real mapped geometry audit on the same generated road and heightfield path as
// MZANZI. External fixture directory is optional, but hashes are checked.
import fs from 'node:fs';import {createHash} from 'node:crypto';import {HeightField} from '../projects/templates/open-world/terrain.js';import {roadGeometries,toGeometry} from '../projects/templates/open-world/roads.js';import {Decks,StreetFloor} from '../projects/templates/open-world/decks.js';
import {CurbIndex} from '../projects/templates/open-world/curbs.js';
const map=process.env.CURB_MAP_DIR||'data/world/za',file=map+'/capetown/t_0_4.json';
test('packed Cape Town kerb geometry supplies an actual ride-and-grind contact',{skip:!fs.existsSync(file)||!fs.existsSync(map+'/manifest.json')},()=>{
  const B=fs.readFileSync(file),m=JSON.parse(fs.readFileSync(map+'/manifest.json'));assert.equal(createHash('sha256').update(B).digest('hex'),m.regions.capetown.tiles['0_4'].sha256);
  const t=JSON.parse(B),hf=new HeightField(t),H=(x,z)=>hf.at(Math.max(0,Math.min(t.size||1000,x)),Math.max(0,Math.min(t.size||1000,z))),decks=new Decks();
  const meshes=Object.values(roadGeometries(t,H,new Set(),decks)).map(toGeometry).filter(Boolean).map(geometry=>({geometry})),floors=meshes.map(x=>new StreetFloor(x.geometry,true)),curbs=new CurbIndex(meshes,0,4000,'capetown'),rails=[...new Map([...curbs.cells.values()].flatMap(x=>x.map(s=>[s.rail.id,s.rail]))).values()];
  const ground=(x,z)=>{const h=H(x,z-4000);return Math.max(h,...floors.map(f=>f.at(x,z-4000,h,h)));};
  let hit=null;
  outer: for(const r of rails)for(let j=1;j<r.pts.length;j++){
    const a=r.pts[j-1],b=r.pts[j],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
    if(l<3||Math.abs(b[2]-a[2])>.16||Math.min(a[0],b[0])<2||Math.max(a[0],b[0])>998)continue;
    const X=a[0]+dx*.2-dz/l*.20,Z=a[1]+dz*.2+dx/l*.20,Y=ground(X,Z);
    const {w,S,keys}=fixture({walker:{x:X,y:Y,z:Z,yaw:Math.atan2(dx,dz),onGround:true},walkGroundAt:ground,curbGrinds:(x,z,y,radius)=>curbs.near(x,z,y,radius).map(h=>h.rail)});
    if(!S.startFromItems().ok)continue;S.step(1/60);S.sim.P.v=[dx/l*3,0,dz/l*3];keys.add(' ');at(S,.15);keys.delete(' ');for(let n=0;n<35;n++){if(!S.step(1/60))break;if(S.sim.P.grind){hit={id:S.sim.P.grind.r.id,way:S.sim.P.grind.r.way,x:X,z:Z,y:Y};break outer;}}
  }
  assert.ok(hit,'no usable curb contact in mapped fixture');console.log('mapped Cape grind',hit);
});
test('owner wake curtain cannot grant or retain skating ownership',()=>{const {w,g,S}=fixture({waking:4});assert.equal(S.startFromItems().ok,false);assert.equal(g.items.length,0);w.waking=0;assert.ok(S.startFromItems().ok);w.waking=1;assert.equal(S.step(1/60),false);assert.equal(S.active,false);assert.equal(g.in('bag').length,1);});

test('shallow wheel ray catches a crossed curb without accepting deep/retired ground',()=>{const {w}=fixture();const h=createStreetHull(w,()=>0);assert.equal(h.cast(100,.04,200.5,0,-1,0,.3)?.t,0);assert.equal(h.cast(100,-.5,200.5,0,-1,0,1),null);assert.equal(h.cast(100,.04,200.5,1,-.2,0,.3)?.t,0);w.tilePending=()=>true;h.clear();assert.equal(h.cast(100,.04,200.5,0,-1,0,.3),null);});

test('physical push thrust requires a planted stationary sole, recovery does not accelerate',()=>{
 const {S,keys}=fixture({walkGroundAt:()=>0});assert.ok(S.startFromItems().ok);keys.add('w');
 let contact=0,force=0,drift=0,previous=null,strokeCount=0;
 for(let i=0;i<960;i++){
   const v=S.sim.speed;assert.ok(S.step(1/240));const P=S.sim.P,F=P.pushFoot,delta=S.sim.speed-v;
   if(F?.contact){contact++;if(previous?.contact)drift=Math.max(drift,Math.hypot(F.x-previous.x,F.z-previous.z));else strokeCount++;if(delta>1e-5)force++;}
   else assert.ok(delta<1e-5,'no impulse with airborne/recovering sole');
   previous=F&&{...F};
 }
 assert.ok(strokeCount>=4&&contact>30&&force>30);assert.equal(drift,0);assert.ok(S.sim.speed>2);
 console.log('push contact', {strokeCount,contact,force,drift,speed:S.sim.speed});
});
test('support plane tolerates real-sized curb straddle and steep longitudinal grade without wheel sinking',()=>{
 const {w}=fixture({walkGroundAt:(x,z)=>.12*(x-100)+(z>200.08?.08:0)}),h=createStreetHull(w,()=>0),p=h.boardSupport([100,0,200],[0,1,0],[1,0,0],.3);
 assert.ok(p&&p.p[1]>.035);const ax=-p.n[0]/p.n[1],az=-p.n[2]/p.n[1];for(const a of [-.35,.35])for(const b of [-.112,.112])assert.ok(p.p[1]+a*ax+b*az>=w.walkGroundAt(100+a,200+b)-1e-7);
 w.tilePending=()=>true;h.clear();assert.equal(h.boardSupport([100,0,200],[0,1,0],[1,0,0],.3),null);
});
test('existing concrete barrier cap exposes a stable exact rail; steel fence remains non-grindable',()=>{
 const deck=new Decks();deck.wall([[90,200.4],[120,200.4]],[0,0],0,[.07,.82]);deck.wall([[90,199.5],[120,199.5]],[0,0],0);
 const hits=deck.grindNear(100,200,0,8);assert.equal(hits.length,1);assert.deepEqual(hits[0].rail.pts,[[90,200.4,.82],[120,200.4,.82]]);assert.equal(deck.grindNear(101,200,0,8)[0].rail.id,hits[0].rail.id);
 const {S,keys}=fixture({walkGroundAt:()=>0,curbGrinds:(x,z,y,r)=>deck.grindNear(x,z,y,r).map(q=>q.rail),resolve:(x,z,r,skip,y=0)=>({x,z,moved:!!deck.push(x,z,y,r)})});assert.ok(S.startFromItems().ok);S.step(1/60);S.sim.P.v=[3,0,0];keys.add(' ');at(S,.15);keys.delete(' ');let grind=false;for(let i=0;i<120;i++){if(!S.step(1/60))break;if(S.sim.P.grind){grind=true;break;}}assert.ok(grind,'ollie engages actual registered barrier cap');
 for(let i=0;i<8;i++)assert.ok(S.step(1/60),'no old floor-height wall push during rail slide');
 assert.equal(S.sim.P.grind?.r.name,'highway barrier');
});
test('mapped Cape barrier rail uses exact rendered concrete cap vertices and stable ID',{skip:!fs.existsSync(map+'/capetown/t_1_5.json')||!fs.existsSync(map+'/manifest.json')},()=>{
 const B=fs.readFileSync(map+'/capetown/t_1_5.json'),m=JSON.parse(fs.readFileSync(map+'/manifest.json'));assert.equal(createHash('sha256').update(B).digest('hex'),m.regions.capetown.tiles['1_5'].sha256);
 const t=JSON.parse(B),hf=new HeightField(t),D=new Decks(),H=(x,z)=>hf.at(x,z);roadGeometries(t,H,new Set(),D);
 const segments=[...new Set([...D.walls.values()].flat())].filter(s=>s.grind&&s.perch);
 let hits=0;for(const s of segments){const x=(s[0]+s[3])/2,z=(s[1]+s[4])/2,y=(s.perch[0][2]+s.perch[2][2])/2;if(!D.headroom(x,z,y+.025,y+1.65))continue;
 const rails=D.grindNear(x,z,y,.25,1000,5000,'cape');const h=rails.find(h=>h.d2<1e-8&&h.rail.name==='highway barrier');assert.ok(h);assert.ok(D.grindNear(x,z,y,.25,1000,5000,'cape').some(q=>q.rail===h.rail));hits++;
 }
 assert.ok(hits>50);console.log('mapped concrete grind-cap segments',hits,'/',segments.length);
});
test('mapped road-top samples under four wheel positions remain supported along fast real street segment',{skip:!fs.existsSync(file)||!fs.existsSync(map+'/manifest.json')},()=>{
 const B=fs.readFileSync(file),m=JSON.parse(fs.readFileSync(map+'/manifest.json'));assert.equal(createHash('sha256').update(B).digest('hex'),m.regions.capetown.tiles['0_4'].sha256);
 const t=JSON.parse(B),hf=new HeightField(t),H=(x,z)=>hf.at(x,z-4000),D=new Decks(),meshes=Object.values(roadGeometries(t,(x,z)=>hf.at(x,z),new Set(),D)).map(toGeometry).filter(Boolean),floors=meshes.map(g=>new StreetFloor(g)),ground=(x,z)=>Math.max(H(x,z),...floors.map(f=>f.at(x,z-4000,H(x,z),H(x,z))));
 const trace=t.roads.flatMap(r=>{const v=[];for(let i=0;i<r.p.length-2;i+=2){const x=r.p[i]/10,z=r.p[i+1]/10+4000,dx=(r.p[i+2]-r.p[i])/10,dz=(r.p[i+3]-r.p[i+1])/10,L=Math.hypot(dx,dz);if(L>45&&x>20&&x<980&&z>4020&&z<4980&&x+dx>20&&x+dx<980&&z+dz>4020&&z+dz<4980&&!r.deck&&!r.bridge&&!r.tunnel)v.push({x,z,dx:dx/L,dz:dz/L,L});}return v;}).sort((a,b)=>b.L-a.L)[0];assert.ok(trace);
 let ref=ground(trace.x+trace.dx*2,trace.z+trace.dz*2),worst=0,frames=0;const {w}=fixture({walkGroundAt:ground,wheelGroundAt:ground}),h=createStreetHull(w,()=>ref);
 for(let d=2;d<Math.min(trace.L-2,50);d+=15/60){const x=trace.x+trace.dx*d,z=trace.z+trace.dz*d;h.clear();const p=h.boardSupport([x,ref,z],[0,1,0],[trace.dx,0,trace.dz],.35);assert.ok(p);ref=p.p[1];const ax=-p.n[0]/p.n[1],az=-p.n[2]/p.n[1];for(const a of [-.35,.35])for(const b of [-.112,.112]){const dx=trace.dx*a-trace.dz*b,dz=trace.dz*a+trace.dx*b;worst=Math.max(worst,ground(x+dx,z+dz)-ref-ax*dx-az*dz);}frames++;}
 console.log('mapped 15m/s wheel support trace', {frames,worst});assert.ok(frames>100&&worst<.015);
});
test('same street trick intent varies with measured takeoff energy and timing, preserves identity, landing and score',()=>{
 function attempt(speed,hold,delay){
  const {S,keys}=fixture({walkGroundAt:()=>0});assert.ok(S.startFromItems().ok);S.step(1/60);S.sim.P.v=[speed,0,0];keys.add(' ');at(S,hold/60);keys.delete(' ');at(S,delay/60);assert.ok(S.sim.P.air);
  keys.add('j');S.step(1/60);keys.delete('j');const f=S.sim.P.flip,style={...S.sim.P.takeoff.style};assert.equal(f.name,'kickflip');let high=0,landed=false,trace=[];
  for(let i=0;i<150;i++){assert.ok(S.step(1/60));const P=S.sim.P;high=Math.max(high,P.p[1]);if(P.air)trace.push([P.p[1],P.flip?.t??1]);else landed=true;assert.equal(P.bail,0);}
  assert.ok(landed&&S.sim.st.score>0);return {name:f.name,roll:f.roll,yaw:f.yaw,duration:f.dur,style,high,score:S.sim.st.score,trace};
 }
 const low=attempt(3,12,4),high=attempt(7,22,7),repeat=attempt(3,12,4);
 assert.deepEqual(repeat,low,'deterministic replay; no cosmetic random');
 assert.equal(low.name,high.name);assert.equal(low.roll,high.roll);assert.equal(low.yaw,high.yaw);assert.equal(low.score,high.score);
 assert.ok(high.high>low.high+.15&&Math.abs(high.duration-low.duration)>.008&&high.style.tuck>low.style.tuck);
 console.log('same-intent distinct tricks',{low:{duration:low.duration,high:low.high,score:low.score},high:{duration:high.duration,high:high.high,score:high.score}});
});
