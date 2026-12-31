import test from 'node:test';
import assert from 'node:assert/strict';
import {GAMES,specsOf} from '../src/core/kits.js';
import {MOVEMENT_PRESETS,checkMovement} from '../src/core/movement-profile.js';

test('Skyline is the peer authored nonweapon course with standard entities and exact Parkour values',()=>{
 const start=GAMES.find(g=>g[0]==='skyline-run');assert.ok(start);
 assert.equal(start[4].movement,'parkour');
 const e=specsOf('skyline-run');
 assert.equal(e.length,98);assert.equal(e.filter(x=>x.prefab==='spawn.player').length,1);
 assert.equal(e.filter(x=>x.prefab==='gadget.collect'&&x.parameters.kind==='coin').length,21);
 const goal=e.find(x=>x.prefab==='gadget.goal');
 assert.equal(goal.parameters.needs,'coin');assert.equal(goal.parameters.count,12);assert.equal(goal.parameters.limit,75);
 assert.equal(e.filter(x=>x.prefab==='gadget.checkpoint').length,1);
 const profile=checkMovement(MOVEMENT_PRESETS.parkour);
 for(const [k,v] of Object.entries({jog:4.6,run:8.4,accel:46,decel:52,airAccel:19,jump:8.6,coyote:.16,jbuf:.18}))assert.equal(profile[k],v);
 assert.equal(profile.version,1);
});
