// Source-method fixtures only. No renderer, physics engine, browser, network or game writes.
// node crowd-probe.mjs /path/to/newn0ise [--pinned]
// --pinned reads already available Git blobs verified on #567 and its merge. Without it,
// use the named checkout's actual files to compare after a fix. Review when method signatures change.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
const repo = resolve(process.argv[2] || '.'), pinned = process.argv.includes('--pinned');
const blob = {sim:'b2ca26e45a829d73e40cc5ef1e5ab119452e9064',streetlife:'3c18731082b58fad81819c3633d9cb9c5ccd8a3a',habits:'97079a7dd05e807b628dea3c857d104d9cf5034f',shifts:'cc368592b2cd8bde01f9ca2a50bbc781a23888e5'};
function source(n) {
  return pinned ? execFileSync('git',['-C',repo,'cat-file','blob',blob[n]],{encoding:'utf8'}) :
    readFileSync(resolve(repo,'projects/templates/open-world',n+'.js'),'utf8');
}
function cut(s,a,b) {
  const i=s.indexOf(a), j=s.indexOf(b,i+a.length);
  if(i<0||j<0) throw Error('Source method moved: '+a);
  return s.slice(i,j);
}
function bind(s, ctx={}, sym) {
  return Function(...Object.keys(ctx),'"use strict";\n'+s.replace(/^export /gm,'')+'\nreturn '+sym+';')(...Object.values(ctx));
}
const sim=source('sim'), street=source('streetlife'), habits=source('habits'), shifts=source('shifts');
const {decide,step}=bind(habits,{},'({decide,step})');
const {updateShift}=bind(shifts,{},'({updateShift})');
const Sim=bind(sim.slice(sim.indexOf('export class Sim')), {NEAR:155, MEDIUM:820, updateShift, cellOf:(i,j)=>i+','+j}, 'Sim');
const {tread,reach}=bind(cut(sim,'export function tread','export class Sim')+'\n'+cut(sim,'export function reach','const BASE'),{},'({tread,reach})');
const nearestStreetWalk=bind(cut(street,'export function pedestrianRoad','const AT'),{laneInfo:()=>({sidewalk:'mapped'})},'nearestStreetWalk');
const crowd=bind('const X={'+cut(street,'  crowd(f) {','  near() {')+'};',{nearestStreetWalk,h1:()=>.5},'X.crowd');
const out={};
{
  // A parked object occupies x=12..14 between the pavement at x=10 and the virtual taxi door at x=16.
  // Same dry/clearance callback for taxi and shop; block exists BEFORE either approach starts.
  function trial(taxi, blocked) {
    const a={kind:'ped',x:10,z:10,yaw:0,speed:1.35}, calls={dry:0,around:0};
    const inside=(x,z)=>blocked && x>=12 && x<=14 && Math.abs(z-10)<.6;
    const dry=(x,z)=>{calls.dry++;return !inside(x,z);};
    const admitted=decide(a,.2,taxi?[]:[{x:16,z:10,yaw:0}],taxi?[{x:14.5,z:10,yaw:0,hail:30}]:[],0,8,[],dry);
    let intersectingSamples=0, arrived=false;
    for(let i=1;admitted && i<=360;i++) {
      const T=i/60;step(a,1/60,T);
      Sim.prototype.place.call({time:T,around(){calls.around++;},edgeOf(){return null;}},a);
      if(inside(a.x,a.z))intersectingSamples++;
      if(a.inside>T){arrived=true;break;}
    }
    return {admitted,dryQueries:calls.dry,intersectingSamples,arrived};
  }
  out.approach={taxiBlocked:trial(true,true),shopBlocked:trial(false,true),taxiClear:trial(true,false)};
}
{
  // Compare the identical available ground footpath if it arrives before vs. after the first activation attempt.
  const valid={c:'living_street',cls:{car:true},r:{},a:{x:0,z:1,k:'groundA'},b:{x:10,z:1,k:'groundB'}};
  const invalid={c:'primary',cls:{car:true},r:{foot:'no',deck:5,bridge:'yes'},a:{x:0,z:1,k:'deckA'},b:{x:10,z:1,k:'deckB'}};
  const make=()=>{const p={id:'tile#market_0',x:4,z:2,seed:1,pose:'stand',kind:'queue',from:4,to:21,yaw:0},actors=new Map();
    const g={cells:new Map(),nearest(){return this.fallback;}};
    const S={t:{key:'tile',ox:-500,oz:-500},cast:[p]};
    return {p,actors,g,world:{sets:new Map([['tile',S]]),w:{sim:{actors,maxActors:20,time:0},graph:g}}};
  };
  const at={x:0,z:0};
  const early=make();crowd.call(early.world,at);
  const markedGoneAfterFirstPass=!!early.p.gone;
  early.g.cells.set('0,0',[valid]);crowd.call(early.world,at);
  const ready=make();ready.g.cells.set('0,0',[valid]);crowd.call(ready.world,at);
  const bridge=make();bridge.g.cells.set('0,0',[invalid]);bridge.g.fallback={edge:invalid,t:.4};crowd.call(bridge.world,at);
  // A cast member can leave an anchor (Sim.leave). Retirement evaluates the seat location, not the member.
  function actorAtCamera(rigged){
    const e=make();e.g.cells.set('0,0',[valid]);crowd.call(e.world,at);
    const a=e.actors.get(e.p.id);a.still=null;a.x=454;a.z=2;a.tag='known commuter';
    if(rigged)a.rig={marker:'held'};
    crowd.call(e.world,{x:454,z:2});
    const retainedWhileBesideCamera=e.actors.get(e.p.id)===a;
    crowd.call(e.world,at);
    return {retainedWhileBesideCamera,sameRecordWhenAnchorReturns:e.actors.get(e.p.id)===a,
      sameContinuityMarker:e.actors.get(e.p.id)?.tag==='known commuter'};
  }
  out.castOwnership={unrigged:actorAtCamera(false),rigged:actorAtCamera(true)};
  out.streamRetry={markedGoneAfterFirstPass,afterValidGraph:early.actors.size,validGraphFromStart:ready.actors.size,
    forbiddenFallbackAnchor:bridge.actors.get(bridge.p.id)?.ak??null};
}
{
  // Source load produces an ordinary actor with no panic property. Hold every other variable constant.
  function schedule(panicValue) {
    const world={graph:{byTile:new Map()},signals:{},stats:{},time:10,events:{list:[],tick(){}},actors:new Map(),
      scheduled:true,hour:2,lx:0,lz:0,sight:()=>false,rng:()=>1,advance:()=>true,place:()=>true,space(){},contacts(){}};
    Sim.prototype.load.call(world,[{id:'tile#p1',k:'ped',ak:'a',bk:'b',t:.5,d:1,s:1.2,r:1,h:.5}]);
    const a=[...world.actors.values()][0];Object.assign(a,{x:120,z:1,px:120,pz:1,okA:'a',okB:'b',tier:'near'});
    if(panicValue!==undefined) a.panic=panicValue;
    Sim.prototype.update.call(world,1/60,0,0);
    return {shift:a.shift,tier:a.tier,nearCount:world.stats.near};
  }
  out.workday={noPanicProperty:schedule(undefined),zero:schedule(0),activePanic:schedule(25)};
}
{
  // reach() is pure and the render path counts distance bins BEFORE the frustum is evaluated.
  // Simulate the existing render predicate (not GPU draw counts): 600 in view below 200m, 40 in view 200..219m.
  function budget(addOffscreen){
    const sample=[...Array.from({length:600},()=>({d:180,seen:true})),...Array.from({length:40},()=>({d:204,seen:true}))];
    if(addOffscreen)sample.push({d:182,seen:false});
    const bins=new Uint16Array(48);
    for(const a of sample)bins[Math.min(47,Math.floor(a.d/20))]++;
    const cutAt=reach(bins,640);
    return {distanceCut:Number.isFinite(cutAt)?cutAt:null,visibleEligible:sample.filter(a=>a.d<cutAt&&a.seen).length};
  }
  out.visibility={before:budget(false),oneMoreBehindCamera:budget(true)};
}
{
  // Existing displacement-driven gait is a positive control; mirroring the render caller's last-sample update.
  const a={seed:7};let x=0;const take=(t)=>{tread(a,x,10,t);a.dx=x;a.dz=10;};
  for(let i=0;i<120;i++){take(i/60);x+=.023;}
  const t=2;take(t);const p=a.gaitP;
  for(let j=1;j<=120;j++)take(t+j/60);
  out.gaitControl={phaseChangeWhenStationary:+(a.gaitP-p).toFixed(6),amplitudeAfterTwoSeconds:+a.gaitA.toFixed(6)};
}
console.log(JSON.stringify(out,null,2));
