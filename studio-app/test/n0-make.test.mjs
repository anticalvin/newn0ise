/* the agent recipe format (tools/design/make.mjs): search, defaults and messages an agent can act on. No browser. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {find,library,plan} from '../../tools/design/make.mjs';
import {AGENT_TOOLS} from '../../tools/design/mcp.mjs';
const no = (steps,re,more = {}) => assert.throws(() => plan({steps,...more}),e => e.design === true && re.test(e.message));
test('the library reads the same sketches, effects and parts as the site',() => {
  const L = library(); assert.ok(L.sketches.size > 300); assert.ok(L.effects.size > 200); assert.ok(L.models.size > 20);
  for (const s of L.sketches.values()) assert.match(s.code,/draw/);
  assert.equal(find('newsprint',{kind:'effect'})[0].id,'newsprint'); assert.ok(find('zzzz').length === 0);
});
test('a recipe is filled in and every step reads the one before it',() => {
  const p = plan({size:'1:1',seconds:2,steps:[{id:'a',sketch:'flow'},{id:'b',model:'gear',look:'chrome'},{id:'c',stack:['a','b']},{effect:['newsprint',{id:'grain',strength:40}]}]});
  assert.deepEqual([p.width,p.height,p.fps],[1080,1080,24]); assert.equal(p.steps[3].on,'c'); assert.equal(p.steps[3].id,'effect4'); assert.ok(p.steps[1].cutout); assert.ok(!p.steps[2].cutout);
});
test('mistakes say what to do',() => {
  no([{effect:'newsprint'}],/needs a picture/); no([{sketch:'flo'}],/Did you mean flow/); no([{sketch:'flow'},{effect:'newsprnt'}],/Did you mean newsprint/);
  no([{sketch:'flow'},{effect:'newsprint',params:{nope:1}}],/It has cell/); no([{sketch:'flow'},{effect:'newsprint',params:{cell:9999}}],/from/);
  no([{model:'box(1,1,1) | bevl(0.1)'}],/Did you mean "bevel"/); no([{id:'a',sketch:'flow'},{id:'a',sketch:'flow'}],/used twice/);
  no([{stack:['later']}],/no earlier step/); no([{picture:'x.png'}],/was not given/); no([{sketch:'flow',model:'gear'}],/exactly one/);
  no([{sketch:'flow'}],/600 frames/,{seconds:20,fps:60}); no([{sketch:'flow'}],/even whole numbers/,{size:[101,100]});
});
test('chat agents see the recipe tool',() => assert.ok(AGENT_TOOLS.some(t => t.name === 'n0ise_make' && t.annotations.readOnlyHint)));
test('a scene step checks every object, modifier and moving setting',() => {
  const scene = [{make:'text',name:'word',params:{text:'RAW'},modify:['twist',{t:'bend',angle:40}],animate:{'1.angle':[0,90,'loop'],depth:[.1,1]}},{shape:'cube',size:[1,2,1],name:'bit',hidden:true},{scatter:{on:'word',item:'bit',count:9}}];
  const s = plan({steps:[{scene}]}).steps[0]; assert.equal(s.objects.length,3); assert.deepEqual(s.objects[0].modify.map(m => m.t),['twist','bend']); assert.equal(s.objects[0].modify[1].p.angle,40); assert.equal(s.objects[0].animate.length,2); assert.equal(s.turns,0); assert.ok(s.cutout);
  no([{scene:[{make:'txt'}]}],/no shape "txt"/); no([{scene:[{shape:'cube',modify:['bnd']}]}],/no modifier "bnd"/); no([{scene:[{shape:'cube',modify:[{t:'bend',angel:4}]}]}],/no setting "angel"/);
  no([{scene:[{shape:'cube',modify:[{t:'bend',angle:1e6}]}]}],/angle must be a number from/); no([{scene:[{shape:'cube',animate:{'0.angle':[0,1]}}]}],/does not match/); no([{scene:[{scatter:{on:'a',item:'b'}}]}],/earlier object/);
  no([{scene:[{shape:'cube',colour:'#fff'}]}],/"colour" is not a setting/); no([{scene:[{make:'path'}]}],/points/); no([{scene:[{make:'constructor'}]}],/no shape/); no([{scene:[]}],/1 to 40/);
});
