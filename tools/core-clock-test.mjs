import test from 'node:test';
import assert from 'node:assert/strict';
import {gameplayClock,advanceGameplay,FIXED,FixedStepper,LEGACY_CLOCK_BUDGET} from '../src/core/engine/clock.js';

for(const fps of [15,20,24,30,60,144])test('local preview: 10s at '+fps+' FPS',()=>{
 let calls=0;const clock=gameplayClock(()=>calls++);
 for(let i=0;i<10*fps;i++)advanceGameplay(clock,1/fps,Math.min(.05,1/fps),1,true);
 assert.equal(calls,600);assert.equal(clock.dropped,0);
 assert.equal(clock.advance(0).steps,0);assert.equal(clock.advance(.5).steps,4);
 assert.equal(clock.dropped,26);
});
test('other engine owners retain exact former credit and dropped-tick budget',()=>{
 for(const fps of [10,15,20,30,60,144]){
  const old=new FixedStepper(()=>{},LEGACY_CLOCK_BUDGET),current=gameplayClock(()=>{});
  for(let i=0;i<100;i++){
   const dt=Math.min(.05,1/fps),a=old.advance(dt),b=advanceGameplay(current,1/fps,dt,1,false);assert.deepEqual(a,b);
  }
  assert.equal(current.steps,old.steps);assert.equal(current.dropped,old.dropped);
 }
});
test('pause/single-step/resume consume fixed ticks without catching up paused wall time',()=>{
 const clock=gameplayClock(()=>{});
 // Partial accumulated credit survives a pause; it never adds a second tick.
 advanceGameplay(clock,FIXED/2,FIXED/2,1,true);
 for(let i=0;i<120;i++)assert.equal(advanceGameplay(clock,.5,.05,0,true).steps,0);
 assert.equal(clock.advance(FIXED).steps,1);
 assert.equal(clock.advance(FIXED).steps,1);
 assert.equal(clock.dropped,0);assert.equal(clock.steps,2);
 assert.equal(advanceGameplay(clock,1/15,.05,1,true).steps,4);
 assert.equal(clock.steps,6);assert.equal(clock.dropped,0);
});
