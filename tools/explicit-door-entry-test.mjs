import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const folder=resolve('projects/templates/open-world');
const candidate=await import(pathToFileURL(folder+'/indoors.js'));
const I={id:42,frame:1,kind:'house',f:{x:0,z:0,nx:0,nz:1},seed:1};
const rec={id:42,pts:[-2,-3,2,-3,2,0,-2,0],x0:-2,x1:2,z0:-3,z1:0};
function fake(ctor) {
 const o=Object.create(ctor.prototype);
 let entered=0, talked=0, said=0, ticks=0, charged=0;
 Object.assign(o,{asked:true,H:null,house:{tick:()=>ticks++},w:{life:{daily:{me:{nights:0},goods:{d:{clock:12}}}},walker:{x:0,y:0,z:.7},sim:{time:1},bi:{near:()=>[rec]},inStore:()=>false,tiles:new Map,groundAt:()=>0,a:{env:{p:{time:12}}},shell:{talk:()=>talked++},say:()=>said++},info:()=>I,motel:()=>null,bank:()=>null,wards:{near:()=>null},stations:{near:()=>null},warm(){},who:()=>({open:false}),log:()=>({open:0}),deeds:{selling:()=>false,owns:()=>false,offer:()=>[]},enter:()=>entered++,charge:()=>charged++});
 return {o,counts:()=>({entered,talked,said,ticks,charged})};
}
let c=fake(candidate.Indoors);
c.o.update(.016);
assert.equal(c.counts().charged,0);assert.equal(c.counts().ticks,1);
console.log('PASS: outside update ticks household but movement-driven entrance call removed');
let valid=c.o.near();assert.equal(valid.door,true);c.o.use({a:valid});assert.equal(c.counts().talked,1);assert.equal(c.counts().entered,0);
console.log('PASS: valid closed entrance requires explicit interaction and merely opens existing prompt');
c.o.who=()=>({open:true});c.o.use({a:valid});assert.equal(c.counts().entered,1);
console.log('PASS: valid open entrance enters only through explicit interaction');
c.o.w.walker.y=3;
assert.equal(c.o.near(true),null); c.o.use({a:valid});assert.equal(c.counts().entered,1);assert.equal(c.counts().said,1);
console.log('PASS: same XZ wrong-floor candidate rejected, cached prior target not acted upon');
c.o.w.walker.y=0;c.o.w.walker.z=10;c.o.use({a:valid});assert.equal(c.counts().entered,1);assert.equal(c.counts().said,2);
console.log('PASS: stale distant prompt does not trigger entry');
const [{Life},{Daily}]=await Promise.all(['life.js','daily.js'].map(x=>import(pathToFileURL(folder+'/'+x))));
const l=Object.create(Life.prototype), d=Object.create(Daily.prototype);
d.w=c.o.w;d.law={};c.o.w.indoors=c.o;l.daily=d;l.target={kind:'inside',a:valid};c.o.w.walker.z=.7;l.use();
assert.equal(c.counts().entered,2);
console.log('PASS: actual Life.use → Daily.use → Indoors.use shared input route');
for(const [file,patterns] of [['projects/templates/open-world/life.js',[/if \(!e.repeat\) this.use\(\)/]],['src/core/geo-pad.mjs',[/use=edge\(2\)/,/if\(use\)l.use\(\)/]]]){
 const f=await readFile(resolve(file),'utf8');for(const p of patterns)assert.match(f,p);
}
console.log('PASS: keyboard E and controller button 2 route to the same use call (source contract, physical controller not tested)');
// Synthetic rear approach near an accepted .4m elevation difference; front ground must not be used.
const rear=fake(candidate.Indoors), B={x:0,z:-3,nx:0,nz:-1}, rearI={...I,back:B,F:{x:0,z:-1.5,w:4,d:3,yaw:0}};
rear.o.info=()=>rearI;rear.o.w.groundAt=(x,z)=>z<-2?.4:0;
Object.assign(rear.o.w.walker,{x:0,z:-3.7,y:1.45});
assert.equal(rear.o.near(true).back,true);
Object.assign(rear.o.w.walker,{y:-1.1});
assert.notEqual(rear.o.near(true)?.door,true);
console.log('PASS: rear entrance uses its own terrain anchor on slope');
// Stand near side wall: existing wall/window hint is not automatically committed by locomotion.
const wall=fake(candidate.Indoors);wall.o.info=()=>({...I,F:{x:0,z:-1.5,w:4,d:3,yaw:0}});Object.assign(wall.o.w.walker,{x:2.4,z:-1.5,y:0});
assert.equal(wall.o.near(true).door,false);wall.o.update(.016);assert.equal(wall.counts().entered,0);assert.equal(wall.counts().talked,0);
console.log('PASS: ordinary side wall retains existing hint, no automatic interaction/entry');
const {geoPad}=await import(pathToFileURL(resolve('src/core/geo-pad.mjs')));
for(const family of ['sony','xbox']){
 const f=fake(candidate.Indoors), ll=Object.create(Life.prototype), dd=Object.create(Daily.prototype), w=f.o.w;
 dd.w=w;dd.law={};dd.l={data:{me:{nights:0}}};dd.own={g:{d:{clock:12}}};ll.daily=dd;ll.target={kind:'inside',a:f.o.near(true)};ll.ready=()=>true;ll.gyms={};
 w.indoors=f.o;w.life=ll;w.active=true;w.ready=true;w.mode='play';w.a.input={keys:new Set};w.a.ui={modalOpen:()=>false};w.shell.tv={seated:false};w.play={};
 const pad={active:true,family}, held={2:true};geoPad(w,pad,held,i=>i===2);assert.equal(f.counts().talked,1);geoPad(w,pad,held,()=>false);assert.equal(f.counts().talked,1);geoPad(w,pad,{},()=>false);assert.equal(ll.holding,false);
}
console.log('PASS: actual geoPad Sony/Xbox press/hold/release routes explicit entrance once through real Life and Daily');
const cached=fake(candidate.Indoors);const old=cached.o.near();cached.o.w.walker.z=10;assert.equal(cached.o.near(),old);cached.o.use({a:old});assert.equal(cached.counts().entered,0);assert.equal(cached.counts().talked,0);assert.equal(cached.counts().said,1);
console.log('PASS: actual 150ms cached target remains visible but explicit input revalidates and refuses stale target');
