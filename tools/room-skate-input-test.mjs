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

// The same input adapter as main.js, driving the real physics on the real level.
const {buildPark,createHull}=await import('../src/room/ride/park.js'),{createSim}=await import('../src/room/ride/sim.js');
const park=buildPark(),hull=createHull(park.tris);
for(const hz of [20,60,120]){
  const dt=1/hz;let sim,stick;const fresh=()=>{sim=createSim(park,hull,{});sim.reset('free');sim.P.v=sim.P.f.map(x=>x*5);stick=createSkateStick();stick.reset(false)};
  const simulate=(x,y)=>{const g=stick.update(x,y,dt,!sim.P.air&&!sim.P.bail);if(g.cancel&&!g.jump)sim.P.hold=false;sim.update(dt,{...g,steer:0,push:0})},hold=(x,y,t)=>{for(let i=0;i<Math.ceil(t*hz);i++)simulate(x,y)};
  fresh();hold(0,.95,.35);hold(0,0,.35);assert(!sim.P.air&&!sim.P.hold,'neutral return popped');
  hold(0,.95,.35);simulate(0,-.95);hold(0,0,.05);assert(sim.P.air&&!sim.P.flip,'pure flick should ollie, not flip');hold(0,0,1.3);assert(!sim.P.air&&!sim.P.bail);
  for(const [x,y,name] of [[-.7,-.7,'kickflip'],[.7,-.7,'heelflip'],[-.95,0,'pop shuvit'],[.95,0,'tre flip']]){fresh();hold(0,.95,.35);simulate(x,y);hold(0,0,.1);assert.equal(sim.P.flip?.name,name);hold(0,0,1.2);assert(!sim.P.air&&!sim.P.bail,name+' lands')}
  console.log(hz+'Hz real simulation: cancel, ollie, both diagonal flips and both scoops passed');
}
