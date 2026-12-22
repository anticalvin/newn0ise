// node --test tools/core-lantern-relay-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {lanternRelay} from '../examples/core/lantern-relay/build.mjs';
import {exportZip, importZip} from '../src/core/projectstore.js';
import {RuleWorld, checkRules} from '../src/core/rules.js';
import {createProjects} from '../src/core/projects.js';

test('portable Third person project keeps both editable scenes, zones and the non-first start scene', async () => {
  const input=await lanternRelay(), output=importZip(await exportZip(input));
  assert.equal(output.manifest.startScene.scene,'quay');assert.deepEqual(Object.keys(output.scenes).sort(),['lantern','quay']);
  for(const [id,s] of Object.entries(output.scenes)){
    assert.deepEqual(s,input.scenes[id]);
    assert.equal(new Set(s.entities.map(r=>r.id)).size,s.entities.length);
    for(const e of s.entities) assert.equal(e.transform.position.length,3);
    assert(s.entities.find(r=>r.prefab==='spawn.player'));
  }
  assert(output.scenes.quay.entities.find(e=>e.prefab==='build.platform'));
});
test('real rules interpreter rejects out-of-order finishes, then completes the two-stage relay', async () => {
  const {scenes}=await lanternRelay();
  for (const s of Object.values(scenes)){
    const rec=s.entities.find(e=>e.prefab==='logic.mission'),rules=JSON.parse(rec.parameters.rules);
    assert.deepEqual(checkRules(rules),[]);
    const zones=s.entities.filter(e=>e.prefab==='logic.zone').map(z=>z.parameters.zone);
    assert(zones.length>=2);let listen;
    const events={on:(_,fn)=>{listen=fn;return ()=>{};},emit:(type,fields)=>listen?.({type,...fields})};
    const app={entities:{recs:new Map([[rec.id,rec]])},events,player:{id:'avatar'}};
    const rw=new RuleWorld(app,{});
    const status=()=>rw.snapshot()[0],enter=(zone,actor='avatar')=>events.emit('zone.enter',{zone,actor});
    assert.equal(status().status,'active');enter(zones.at(-1));assert.equal(status().status,'active');
    enter(zones[0],'other');assert.deepEqual(status().flags,{});
    for(const zone of zones) enter(zone);
    assert.equal(status().status,'complete');assert(status().objectives.every(o=>o.done));assert.equal(status().objectives.length,zones.length);
  }
});
test('single scene remains supported, explicit project id is not mixed with an open scene and bad scope is rejected', async () => {
  const scene={format:'n0ise.core.scene',name:'untitled'};
  let serializations=0;
  const P=createProjects({core:{serialize:async()=>{++serializations;return scene;}}});
  P.exportPlayer=async x=>x;
  P.exportProjectPlayer=async(id,opt)=>({id,opt});
  assert.deepEqual((await P.exportOpenPlayer({})).scene,scene);
  P.current={id:'stored',scene:'editor',name:'Stored'};
  assert.deepEqual((await P.exportOpenPlayer({scope:'scene'})).scene,scene);
  assert.deepEqual(await P.exportOpenPlayer({id:'other',name:'Other'}),{id:'other',opt:{name:'Other'}});
  await assert.rejects(P.exportOpenPlayer({scope:'alll'}),/scope/);
  await assert.rejects(P.exportOpenPlayer({scope:'scene',id:'other'}),/not both/);
  assert.equal(serializations,2);
});
