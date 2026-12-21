import assert from 'node:assert/strict';
import { PerspectiveCamera } from 'three';
import { MmaGame } from './game.js';
import { createSim } from './sim.js';
import { CageCamera } from './camera.js';
import { FixedStepper, Controller } from './clock.js';

// Real presentation/frame/tick, real sim, input clock, and perspective camera.
// Only GPU mesh drawing, HUD, and sound are omitted.
for (const aspect of [390/844,16/9]) {
 const run = skip => {
  const g=Object.create(MmaGame.prototype), camera=new PerspectiveCamera(36,aspect,.1,80), sim=createSim({seed:17});
  Object.assign(g,{sim,camera,cam:new CageCamera(camera),aspect,mode:'ready',arena:{floorY:.25,fadePanels(){}},input:{c:new Controller(), releaseAll(){}},stepper:new FixedStepper(()=>{}),rec:[],pend:[],chars:[{},{}],pose(){},sparks(){},handle(){},frameN:0});
  const athlete=sim.a;
  g.present(1,0);const readyCamera=camera.position.clone();
  assert.ok(g.showOpening(1.2));assert.ok(camera.position.distanceTo(readyCamera)>1);
  g.input.c.push({t:0,type:'down',btn:1});
  g.frame(.08);if(skip)g.showOpening();else while(g.opening.active)g.frame(.1);
  assert.equal(g.opening.active,false);assert.equal(g.mode,'ready');assert.equal(sim.tick,0);assert.equal(camera.position.distanceTo(readyCamera),0);
  assert.equal(g.input.c.q.length,0);assert.equal(sim.a,athlete);
  g.input.c.push({t:g.t0,type:'axis',x:1,y:0});g.tick(1/60);
  assert.equal(g.mode,'play');assert.equal(sim.a,athlete);return [sim.tick,sim.phase,sim.a.x,camera.position.toArray()];
 };
 assert.deepEqual(run(false),run(true));console.log('complete = skip; same athlete, camera and first input',aspect);
}
