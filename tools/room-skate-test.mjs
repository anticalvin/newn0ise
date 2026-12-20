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
