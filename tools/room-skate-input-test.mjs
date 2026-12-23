import assert from 'node:assert/strict';
import {createSkateStick,analogAxis} from '../src/room/skate-input.js';
assert.equal(analogAxis(.05),0);assert.equal(analogAxis(1),1);assert.equal(analogAxis(-1),-1);
for(const hz of [20,60,120]){
  const dt=1/hz,stick=createSkateStick();
  const sample=(x,y,ground=true)=>stick.update(x,y,dt,ground);
  const hold=(x,y,t)=>{let g;for(let i=0;i<Math.ceil(t*hz);i++)g=sample(x,y);return g};
  const load=()=>{stick.reset(false);assert(hold(0,.93,.25).jump)};
  load();assert(sample(0,0).jump);let out=sample(0,-.95);assert(!out.jump&&!out.flip&&!out.cancel);
  for(let i=0;i<5;i++)assert(!sample(0,-.95).flip);
  load();sample(0,0);out=sample(-.7,-.7);assert(out.flip&&out.dir==='left');
  load();sample(0,0);out=sample(.7,-.7);assert(out.flip&&out.dir==='right');
  load();out=sample(-.95,0);assert(out.flip&&out.dir==='down');
  load();out=sample(.95,0);assert(out.flip&&out.dir==='up');
  load();sample(.65,.65);sample(.6,.25);out=sample(.25,-.9);assert(out.flip&&out.dir==='up');
  load();let canceled=false;for(let i=0;i<Math.ceil(.4*hz);i++){out=sample(0,0);canceled||=out.cancel;assert(!out.flip)}assert(canceled&&!out.jump);
  stick.reset(false);out=hold(0,.48,.55);assert(out.manual&&!out.jump);
  stick.reset(false);assert(!hold(0,-.95,.25).jump);
  load();assert(sample(0,.95,false).cancel);assert(!sample(0,.95).jump);
  sample(0,0);assert(sample(0,.95).jump);
  console.log(hz+'Hz right stick: ollie, kick/heel, varial/tre scoop, neutral cancel, manual, no false nose pop and bail lock passed');
}

// Drive the actual room physics through the same input adapter as main.js.
const {Scene}=await import('three');
const {createSkate}=await import('../src/room/skate.js');
globalThis.document={createElement:()=>({getContext:()=>new Proxy({}, {get:()=>()=>{}})})};
const game=createSkate(new Scene(),{});
for(const hz of [20,60,120]){
  game.reset('park');const dt=1/hz,stick=createSkateStick();
  const simulate=(x,y)=>{const g=stick.update(x,y,dt,!game.inAir&&!game.P.bail);if(g.cancel)game.P.jumpHeld=false;game.update(dt,g)};
  const hold=(x,y,t)=>{for(let i=0;i<Math.ceil(t*hz);i++)simulate(x,y)};
  hold(0,.95,.35);hold(0,0,.35);assert(!game.inAir&&!game.P.jumpHeld,'neutral return popped');
  hold(0,.95,.35);simulate(0,-.95);assert(game.inAir&&!game.P.flip,'pure flick should ollie, not flip');
  hold(0,0,1.3);assert(!game.inAir&&!game.P.bail);
  game.reset('park');stick.reset(false);
  hold(0,.95,.35);simulate(-.7,-.7);hold(0,0,.1);assert.equal(game.P.flip?.name,'kickflip');
  hold(0,0,1.3);assert(!game.inAir&&!game.P.bail);
  game.reset('park');stick.reset(false);
  hold(0,.95,.35);simulate(.7,-.7);hold(0,0,.1);assert.equal(game.P.flip?.name,'heelflip');
  for(const [x,name] of [[-.95,'varial kickflip'],[.95,'tre flip']]){
    game.reset('park');stick.reset(false);hold(0,.95,.35);simulate(x,0);hold(0,0,.1);assert.equal(game.P.flip?.name,name);
  }
  console.log(hz+'Hz real simulation: cancel, ollie, both diagonal flips and both combined flips passed');
}
