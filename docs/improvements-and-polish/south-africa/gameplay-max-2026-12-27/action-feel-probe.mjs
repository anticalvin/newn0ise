#!/usr/bin/env node
// Source-method diagnostic for the trusted local anticalvin/newn0ise checkout. No browser, network, writes or npm dependencies.
// node action-feel-probe.mjs /path/to/newn0ise [--expect-fixed]
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const args = process.argv.slice(2), root = args.find(x => !x.startsWith('--')) || '.';
const read = p => readFileSync(path.resolve(root, p), 'utf8');
const world = n => read('projects/templates/open-world/' + n + '.js');
const between = (s,a,b) => {
  const i = s.indexOf(a), j = s.indexOf(b, i + a.length);
  if (i < 0 || j < 0) throw Error('Snapshot method moved; realign the diagnostic with: ' + a);
  return s.slice(i,j);
};
const bare = s => s.replace(/^export /gm,'');
const actor = read('src/core/actor.js'), brawl = world('brawl'), climb = world('climb');
const source = [
  between(actor,'const fin =','const TAU'),
  'class Actor {' + actor.split('\n').find(s => s.startsWith('  get alive()')) + '\n' +
    between(actor, '  receiveHit(', '  stun(t)') + '}',
  'class Brawl {' +
    between(brawl,'  *targets()', '  /* everybody') +
    between(brawl,'  target(r,','  /* where a lunge') +
    between(brawl,'  guarding()', '  /* a person in the rigged') +
    between(brawl,'  update(dt)', '  /* the character state') + '}',
  'const vary=()=>({anim:"fixture",hit:[.01]});', // Appearance only; action outcome method intact.
  'const Takedown=(()=>{' + bare(world('takedown').slice(world('takedown').indexOf('const wrap ='))) + ';return Takedown;})();',
  bare(between(climb,'const clamp =','// A sill needs')),
  bare(between(climb,'export class Roofs','/* hands and feet on the wall.')),
  'const THREE={Vector3:class{set(){return this}}};', // Only the camera look-at call needs a vector.
  bare(world('talkcam').split('\n').filter(s => !s.startsWith('import ')).join('\n')),
  'globalThis.methods = {Actor, Brawl, Takedown, Roofs, TalkCam, frame};'
];
const context = vm.createContext({});
vm.runInContext(source.join('\n'), context, {timeout:1500});
const {Actor,Brawl,Takedown,Roofs,TalkCam,frame} = context.methods;
const noop = () => {};
const res = {};

// Feed Brawl.update an already-resolved outcome: isolates the reaction that should or shouldn't play.
function contact(result) {
  const sparks=[], sounds=[], walker={x:0,y:9,z:0,yaw:0};
  const target={kind:'ped',tier:'near',x:0,z:1,rig:{pos:{y:9},state:'free'}};
  const w={origin:{x:0,z:0}, sim:{time:1,actors:new Map([[1,target]])}, walker,
    a:{camera:{position:{x:0,y:0},userData:{}},fx:{play:n=>sounds.push(n)}},
    heightAt:()=>0,actorFloor:()=>9};
  const b=Object.assign(Object.create(Brawl.prototype),{
    w,weapon:'fists',arsenal:{step:noop},down:{update:noop},listen:noop,flash:{intensity:0},
    act:'fixture',actT:0,move:{hit:[.001],reach:2,trauma:.2,hs:.05,snd:'punch',dur:.5},
    stats:{hits:0},pickups:[],stepEffects:noop,spark:(x,y,z)=>sparks.push({x,y,z}),panic:noop,punched:()=>result
  });
  b.update(1/60);
  return {hits:b.stats.hits,sounds,sparks,shake:b.w.a.camera.userData.shake||0,hitStop:b.stop||0};
}
res.ignored=contact('ignore');res.confirmed=contact('hit');

// Invoke real Core resolution for a recently recovered actor; bypass only target discovery/animation setup.
const ac=Object.assign(Object.create(Actor.prototype),{state:'free',inv:.4,hp:100,yaw:0,pos:{y:0}});
const who={x:0,z:1,dead:false},foe={ac,who,calm:true};
let core; const receive=ac.receiveHit;
ac.receiveHit=function(...args){return core=receive.apply(this,args)};
const worldState={walker:{x:0,y:0,z:0},sim:{time:3},life:{foes:[foe]},
  a:{player:{},hap:noop,slowmo:noop},say:noop};
const td=new Takedown({w:worldState,weapon:'fists'}); td.mark=()=>foe;
res.outcome={accepted:td.quiet(),core,coreHp:ac.hp,coreState:ac.state,streetDead:who.dead,successes:td.stats.quiet};

// Same tile, record and final coordinates. Only the first request's streaming state differs.
const vertices=[];
function quad(a,b,c,d){vertices.push(...a,...b,...c,...a,...c,...d)}
quad([0,0,0],[8,0,0],[8,6,0],[0,6,0]);quad([0,0,6],[8,0,6],[8,6,6],[0,6,6]);
quad([0,0,0],[0,0,6],[0,6,6],[0,6,0]);quad([8,0,0],[8,0,6],[8,6,6],[8,6,0]);
quad([0,6,0],[8,6,0],[8,6,6],[0,6,6]);
const tile={ox:0,oz:0,jobs:1,bld:[{geometry:{attributes:{position:{array:Float32Array.from(vertices)}},
  index:{array:Uint16Array.from({length:vertices.length/3},(_,i)=>i)}}}]};
const rec={id:'fixture',tile:'cell',x0:0,x1:8,z0:0,z1:6,pts:[0,0,8,0,8,6,0,6]};
const stream={tiles:new Map([['cell',tile]]),walker:{x:4,z:-.5,y:0,onGround:false},heightAt:()=>0,bi:{near:()=>[rec]}};
const cache=new Roofs(stream), pending=cache.get(rec)===null;tile.jobs=0;
for(let i=0;i<180;i++)cache.update(1/60);
const retained=cache.get(rec),fresh=new Roofs(stream).get(rec);
res.facade={pending,stillNull:!retained,frames:180,freshTriangles:fresh?.n,height:fresh?.floor(4,3,10)};

// Block only the three authored camera locations, not either person; clear composition is a positive control.
function classes(){const s=new Set();return{contains:k=>s.has(k),toggle:(k,on)=>on?s.add(k):s.delete(k)}}
function shot(distance,blocked){
  const p={x:0,y:0,z:0},q={x:0,y:0,z:distance},positions=[0,1,2].map(i=>frame(p,q,i).from);
  const inside=(x,z)=>blocked&&positions.some(f=>Math.hypot(x-f.x,z-f.z)<.15);
  const bars={classList:classes()},shell={el:{classList:classes()},$:{bars,talk:{classList:classes()}}};
  const w={origin:{x:0,z:0},play:{panel:'talk'},walker:{...p},bi:{inside},shell,
    a:{character:{root:{rotation:{}}}},life:{beacon:{visible:true}},heightAt:()=>0};
  const cam={position:{x:0,y:1.65,z:0,set(x,y,z){Object.assign(this,{x,y,z})}},
    fov:65,lookAt:noop,updateProjectionMatrix:noop};
  const tc=new TalkCam(w);context.document={body:{classList:classes()}};
  tc.shot({ac:{pos:q,state:'free',character:{root:{rotation:{}}}}});
  const claimed=tc.place(cam,1/60);
  return {claimed,bars:bars.classList.contains('on'),inside:inside(cam.position.x,cam.position.z),fov:cam.fov};
}
res.clear=shot(2,false);res.blocked=shot(2,true);res.close=shot(.3,false);
console.log(JSON.stringify(res,null,2));
if(args.includes('--expect-fixed')){
  assert.equal(res.outcome.core,'ignore');assert.equal(res.outcome.coreHp,100);
  assert.equal(res.outcome.streetDead,false);assert.equal(res.outcome.successes,0);
  assert.equal(res.ignored.hits,0);assert.ok(!res.ignored.sounds.includes('punch'));
  assert.equal(res.ignored.sparks.length,0);assert.equal(res.ignored.shake,0);assert.equal(res.ignored.hitStop,0);
  assert.equal(res.confirmed.hits,1);assert.ok(res.confirmed.sparks.some(s=>s.y>=9&&s.y<=11));
  assert.equal(res.facade.stillNull,false);assert.equal(res.facade.height,6);
  assert.equal(res.clear.claimed,true);assert.ok(!res.blocked.claimed||!res.blocked.inside);
  assert.ok(res.close.claimed||!res.close.bars);
}
