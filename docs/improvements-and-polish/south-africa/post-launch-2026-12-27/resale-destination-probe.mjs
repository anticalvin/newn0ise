// Synthetic geometry + native mapped resale destination chain. No network, actual player, or writes.
import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import {resolve,relative} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {registerHooks} from 'node:module';
const root=resolve(process.argv[2]||'.'),rel='projects/templates/open-world/',imported=new Set();
registerHooks({resolve(spec,ctx,next){const r=next(spec,ctx);if(r.url.startsWith('file:')){const p=fileURLToPath(r.url),k=relative(root,p);if(!k.startsWith('..')&&!k.startsWith('node_modules/'))imported.add(k);}return r;}});
const imp=p=>import(pathToFileURL(resolve(root,p)).href),noop=()=>{};
const ctx=new Proxy({measureText:s=>({width:String(s).length*7}),createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={baseURI:'https://fixture.invalid/',createElement:()=>({width:0,height:0,getContext:()=>ctx})};globalThis.fetch=()=>{throw Error('No network allowed');};
const {Places}=await imp(rel+'places.js'),{Country}=await imp(rel+'country.js'),{Resale}=await imp(rel+'resale.js'),{Daily}=await imp(rel+'daily.js'),{Life}=await imp(rel+'life.js'),{Stalls}=await imp(rel+'stalls.js'),{BuildingIndex}=await imp(rel+'buildings.js'),{RegionFrame}=await imp(rel+'georef.js'),{dub}=await imp(rel+'invented.js'),{Goods}=await imp(rel+'goods.js');
const sha=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),r6=x=>+x.toFixed(6);
function make({facade=true,civic=false,generated=false,offset=0}={}){
 const base={id:12345,k:civic?'amenity:school':'shop:second_hand',n:civic?'Cash Converters Road School':'Cash Converters',x:2100,z:5200};
 // Isolated synthetic tile: a 20 x 26m retail building, 14m from a residential road.
 const t={key:'fixture',state:'ready',ox:offset,oz:offset,data:{size:1000,roads:[{id:1,c:'residential',p:[1000,5000,9000,5000]}],buildings:facade?[{id:5,k:'retail',h:5,p:[2000,5140,2200,5140,2200,5400,2000,5400]}]:[],pois:[base],areas:[]},stations:[]};
 const bi=new BuildingIndex();bi.addTile(t.key,t.data,t.ox,t.oz);
 const P=new Places();const rendered=P.build(t,()=>0,()=>({x:210,z:500,yaw:0}),()=>true,()=>true);
 const country=new Country();country.index={};const canonical={...base,...dub(base.k,base.n),x:t.ox+210,z:t.oz+520};country.cells.set('fixture',{pois:[canonical]});
 const frame=new RegionFrame(34,260000,6240000,true),msgs=[],panels=[],calls=[];let navRun;
 const w={frame,walker:{x:offset+210,z:offset+500},driving:false,land:country,tiles:new Map([[t.key,t]]),wilds:{chunks:new Map()},a:{env:{p:{time:12}},hap:noop,map:{load:async()=>{},router:{route:async(me,p)=>({points:[[me.lon,me.lat],[frame.toLatLon(offset+210,offset+500).lon,frame.toLatLon(offset+210,offset+500).lat]]})}}},play:{record:{credits:1000},close:noop},shell:{open(html,name){panels.push({html,name});}},focus(){return this.driving?this.car:this.walker;},latLon(){const p=this.focus();return frame.toLatLon(p.x,p.z);},say:s=>msgs.push(s)};
 w.car={...w.walker};
 const life=Object.create(Life.prototype),stalls=Object.create(Stalls.prototype),daily=Object.create(Daily.prototype),goods=new Goods();
 const gen={id:'r-fixture',name:'Cash Confusers Corner',x:offset+330,z:offset+520,yaw:Math.PI,kind:'resale'};
 Object.assign(stalls,{w,tiles:new Map([[t,generated?[gen]:[]]])});
 Object.assign(life,{w,data:{me:{}},daily,stalls,haul:{nearCar:()=>false},cases:{},nav:null});Object.assign(daily,{w,l:life,tables:{},own:{g:goods}});
 life.setNav=function(p){calls.push(p);return navRun=Life.prototype.setNav.call(this,p);};
 const resale=new Resale(life);life.resale=resale;
 const coords=p=>{const q=frame.toLocal(p.lat,p.lon);return [r6(q.x),r6(q.z)];};
 async function route(){resale.way();await navRun;const nav=life.nav;return nav?{pin:coords(nav),label:nav.n,inBuilding:!!bi.inside(...coords(nav)),endOffset:r6(nav.end?.offset??0)}:null;}
 const counter=()=>daily.counter(t,2.6);
 const summary=()=>({target:counter()?.id??null,distToDoor:t.doors[0]?r6(Math.hypot(t.doors[0].x-w.walker.x,t.doors[0].z-w.walker.z)):null,nav:!!life.nav,last:msgs.at(-1)??null});
 return {w,t,base,canonical,life,stalls,daily,resale,frame,panels,msgs,gen,route,summary,counter,rendered:!!rendered,bi,calls};
}
const rows=[];
for(const offset of [0,1000,2000]){
 const f=make({offset}),door=f.t.doors[0];assert.equal(f.t.doors.length,1);assert.equal(door.id,12345);assert.match(door.n,/^Cash Confusers/);assert.equal(!!f.bi.inside(f.canonical.x,f.canonical.z),true);assert.equal(!!f.bi.inside(door.x,door.z),false);
 // Choose route, then tick at the mapped road, not at the usable counter.
 const pin=await f.route();assert.ok(pin.inBuilding);assert.equal(f.counter(),null);f.life.stepNav(.1);const roadArrival=f.summary();assert.equal(roadArrival.nav,false);assert.match(roadArrival.last,/You are there/);assert.ok(roadArrival.distToDoor>2.6);
 // Same result driving with a road endpoint less than 28 m from raw POI.
 f.w.driving=true;await f.route();f.life.stepNav(.1);const driveArrival=f.summary();assert.equal(driveArrival.nav,false);assert.match(driveArrival.last,/You are there/);f.w.driving=false;
 // Positive control: walk to real generated door and open the native resale page.
 Object.assign(f.w.walker,{x:door.x,z:door.z});assert.equal(f.counter().id,12345);assert.equal(f.daily.use({kind:'door',d:door}),true);assert.equal(f.resale.s.id,'m12345');assert.match(f.panels.at(-1).name,/^Cash Confusers/);
 // Rebase/reload fixture with no facade candidate: raw pin remains and falsely arrives; there is no door.
 const g=make({offset,facade:false,generated:true});assert.equal(g.t.doors.length,0);const missing=await g.route();assert.match(missing.label,/^Cash Confusers/);g.life.stepNav(.1);const missingArrival=g.summary();assert.equal(missingArrival.nav,false);assert.equal(missingArrival.target,null);assert.match(missingArrival.last,/You are there/);
 // Existing actual generated branch is available but farther away. Verify its native fallback route when raw POI isn't available.
 g.w.land.cells.clear();const fallback=await g.route();const front=g.stalls.front(g.gen);assert.ok(Math.hypot(fallback.pin[0]-front.x,fallback.pin[1]-front.z)<.02);assert.equal(fallback.label,g.gen.name);
 const civic=make({offset,civic:true,facade:false});assert.equal(civic.canonical.k,'amenity:school');assert.equal(civic.canonical.n,civic.base.n);const falseCivic=await civic.route();assert.match(falseCivic.label,/^Cash Confusers/);assert.equal(civic.t.doors.length,0);
 rows.push({offset,raw:{id:f.base.id,point:[f.canonical.x,f.canonical.z],name:f.canonical.n},usableDoor:{id:door.id,point:[door.x,door.z],name:door.n},pin,roadArrival,driveArrival,doorControl:{counterId:f.counter().id,shopId:f.resale.s.id,shopName:f.panels.at(-1).name},noFacade:{rendered:g.rendered,pin:missing,arrival:missingArrival,generatedFallback:fallback},civicNameControl:{rawName:civic.canonical.n,rawKind:civic.canonical.k,wrongPin:falseCivic}});
}
console.log(JSON.stringify({scope:'Actual Places.build, Country.pois, BuildingIndex, Stalls.near/front, Resale.way, Daily.counter/use, Life.setNav/stepNav; synthetic translated tiles and instrumented route endpoint (no router path quality claim), local source geometry/no GPU, no data or real player state.',rows,source:[...imported].sort().map(path=>({path,blob:sha(readFileSync(resolve(root,path)))}))},null,2));
