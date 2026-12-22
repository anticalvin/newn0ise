// Exercise the real simulation without a browser renderer.
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createSkate} from '../src/room/skate.js';
const ctx=new Proxy({}, {get:()=>()=>{}});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const game=createSkate(new Scene(),{});
for(const hz of [20,60,120]){
  game.reset('park');
  const advance=(seconds,input={})=>{
    for(let i=0;i<Math.round(seconds*hz);i++)game.update(1/hz,input);
  };
  const before=game.score;
  advance(.4,{jump:true});
  game.update(1/hz,{flip:true,dir:'right'});
  advance(.1);
  assert.equal(game.P.flip?.name,'heelflip');
  advance(1.5);
  assert.ok(game.score>before && !game.inAir && !game.P.bail);
  game.reset('free');
  advance(.6,{push:1});
  const speed=game.speed;
  advance(.2,{push:-1,steer:1});
  assert.ok(game.P.slide>.7 && game.speed<speed);
  console.log(hz,game.score-before,game.speed);
}
for(const hz of [20,60,120]){
  for(const mode of ['mega','free','park']){
    game.reset(mode);
    let airborne=false,top=0;
    const p=game.P;
    for(let j=0;j<hz*(mode==='mega'?6:mode==='free'?11:5);j++){
      game.update(1/hz,{push:mode==='mega'?0:1});
      top=Math.max(top,p.y);
      airborne ||= p.air;
      assert.ok(!p.bail&&Number.isFinite(p.x+p.z+p.y)&&p.y>=0,mode+' lost contact at '+j);
      if(mode==='park')assert.ok(p.y>=14.48,'fell through the table');
    }
    if(mode==='mega')assert.ok(airborne&&!p.air&&p.sp>9&&p.x>28,'short mega landing at '+hz);
    if(mode==='free')assert.ok(top>=14.48,'could not reach table at '+hz);
    if(mode==='park')assert.ok(airborne&&top>17&&Math.cos(p.h)<0,'vert return failed at '+hz);
    console.log(mode,hz,'passed');
  }
}
// Approach the floor rail on axis. An exit must not magnetize the board back to it.
game.reset('free');
Object.assign(game.P,{x:-1.42/.045,z:-.35/.045,y:1.25,air:true,airT:.45,railLock:0,vy:-2,sp:7});
game.update(1/60,{});
assert.equal(game.P.grind?.name,'floor rail');
for(let j=0;j<20;j++)game.update(1/60,{jump:true});
game.update(1/60,{});
assert.ok(game.inAir&&!game.grinding);
for(let j=0;j<16;j++)game.update(1/60,{});
assert.ok(!game.grinding);
console.log('floor rail catch and pop passed');

// Run the same SOMA rig and Rapier entry as the room. Floor contacts should
// arrest a fall at every tested display rate and resetting must release meshes.
const {ready}=await import('../src/room/skate-rapier.js');
const {skateFall}=await import('../src/room/skate-fall.js');
for(const hz of [20,60,120]){
  const root=new Scene();
  const fall=skateFall(await ready,root,{x:0,y:0,z:0,h:.4,sp:9,vy:-1},()=>0);
  for(let i=0;i<hz;i++)fall.step(1/hz);
  assert.equal(fall.skin.children.length,13);
  for(const part of fall.skin.children)assert.ok(part.position.y>=0&&part.position.y<1);
  fall.dispose();assert.equal(root.children.length,0);
}
console.log('SOMA falls passed');
