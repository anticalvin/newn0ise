import assert from 'node:assert/strict';
import test from 'node:test';
import { Combat } from '../src/core/combat.js';
import { Actor } from '../src/core/actor.js';
import { Brawl } from '../projects/templates/open-world/brawl.js';
import { Aim } from '../projects/templates/open-world/aim.js';

const noop = () => {};
function exchange(result, time) {
  const app = { fx: { play: noop, spark: noop, ring: noop }, slowmo: noop,
    rig: { addTrauma: noop }, ui: { flash: noop }, boulders: { items: [] } };
  const fighter = team => ({ team, alive:true, isPlayer: !team, pos:{x:0,y:0,z:team},
    yaw:team*Math.PI, scale:1, hitSet:new Set(), comboN:0,
    character:{limb:()=>({x:0,y:1,z:0})}, atk:{reach:2,dmg:10,kb:2,trauma:.1,hs:.05} });
  const p = fighter(0), foe = fighter(1), hits = [];
  const c = Object.assign(Object.create(Combat.prototype), { a:app, actors:[p,foe], t:1, combo:{} });
  p.state = result === 'parry' ? 'free' : 'dodge';
  p.stateT = time;
  p.receiveHit = () => result;
  foe.receiveHit = (_,atk,dir,opt) => { hits.push([atk.dmg, !!opt.knock]); return 'hit'; };
  c.strike(foe);
  return { c, p, hits };
}
test('a parry or precise dodge earns just one counter', () => {
  for (const result of ['parry','ignore']) {
    const {c,p,hits} = exchange(result,.1);
    c.strike(p);
    p.hitSet.clear();
    c.strike(p);
    assert.deepEqual(hits, [[16.5,true],[10,false]]);
  }
});
test('late dodges and expired windows give normal damage', () => {
  for (const time of [.1,.25]) {
    const {c,p,hits} = exchange('ignore',time);
    if (time === .1) c.t += 1.1;
    c.strike(p);
    assert.deepEqual(hits, [[10,false]]);
  }
});
test('dodge follow-up survives until the recovery frame', () => {
  for(const stateT of [.05,.32,.48]) {
    const p = {alive:true,state:'dodge',stateT};
    assert.ok(Actor.prototype.tryAttack.call(p,'k'));
    assert.ok(p.queuedT + stateT > .5);
  }
});
test('Mzanzi punch buffer leaves weapon cycling callable', () => {
  const b = Object.assign(Object.create(Brawl.prototype),{act:'jab',actT:.14,move:{hit:[.2],cancel:.3}});
  b.punch();
  assert.equal(b.queuedStrike,true);
  assert.equal(typeof b.next,'function');
});
test('Mzanzi cues appear over iron sights only when needed', () => {
  const el = {}, arsenal = {state:{mag:1}}, brawl = {weapon:'pistol',canAttack:()=>true,arsenal,recoil:0,down:{open:0}};
  const a = Object.assign(Object.create(Aim.prototype),{w:{brawl,walker:{speed:0},eyes:{k:1}},in:[1],out:[1],hitT:0});
  globalThis.innerHeight = 600;
  const draw = () => a.draw(el,{mag:12,spread:.01,steady:1},65);
  draw(); assert.ok(el.hidden,'the rounds are at the edge of the screen');
  arsenal.reloading = true; arsenal.reloadProgress = .5; draw(); assert.ok(!el.hidden); assert.match(el.innerHTML,/width="22"/); assert.doesNotMatch(el.innerHTML,/<text/); arsenal.reloading = false;
  arsenal.state.mag = 10; draw(); assert.ok(el.hidden);
  arsenal.state = null; brawl.weapon='fists'; brawl.down.open=.4; draw();
  assert.ok(!el.hidden); assert.doesNotMatch(el.innerHTML,/<text/);
  delete globalThis.innerHeight;
});
