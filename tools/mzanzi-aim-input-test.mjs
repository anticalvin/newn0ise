// Test only the input ownership for an existing in-game camera mode. No
// weapon behavior, combat target or simulation is part of this fixture.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Aim } from '../projects/templates/open-world/aim.js';

function fixture(mode = 'hold') {
  const canvas = { tagName: 'CANVAS' };
  globalThis.document = { pointerLockElement: null };
  const actions = [];
  const brawl = { weapon: 'virtual-equipment', gunOut: true, canAttack: () => true,
    aiming: false, held: false, guard: false, trigger() { actions.push(this.aiming); } };
  const world = { active: true, ready: true, mode: 'play', walker: { swimming: false },
    shell: { ui: { aimClick: mode } }, eyes: { on: false }, brawl,
    a: { canvas, input: { pad: {active:false} }, cam: { yaw:0, pitch:0 } } };
  const aim = new Aim(world); aim.raise=()=>{};
  const key = (extra = {}) => {
    const event = { key:'i', preventDefault() { this.prevented=true; }, stopImmediatePropagation() {}, ...extra };
    aim.key(event);
    return !!event.prevented;
  };
  const mouse = (buttons, type='pointermove', extra={}) => aim.buttons({
    type, pointerType:'mouse', buttons, button:buttons===2?2:0, target:canvas, ...extra
  });
  return { aim, world, brawl, actions, mouse, key };
}

test('one keyboard press latches the existing camera mode while independent left taps remain possible', () => {
  const { aim, key, mouse, brawl, actions } = fixture();
  assert.equal(key(), true);
  assert.equal(brawl.aiming, true);
  key({repeat:true});
  for(let i=0;i<3;i++){ mouse(1,'pointerdown');mouse(0,'pointerup'); }
  assert.deepEqual(actions,[true,true,true]);
  assert.equal(aim.latched,true);
  assert.equal(brawl.held,false);
  key();
  assert.equal(brawl.aiming,false);
});

test('default mouse hold and sequential right-click toggle both retain independent press/release semantics', () => {
  const hold=fixture();
  hold.mouse(2,'pointerdown');assert.equal(hold.brawl.aiming,true);
  hold.mouse(3);hold.mouse(2);
  assert.deepEqual(hold.actions,[true]);
  hold.mouse(0,'pointerup');assert.equal(hold.brawl.aiming,false);
  const toggle=fixture('toggle');
  toggle.mouse(2,'pointerdown');toggle.mouse(2,'mousedown');toggle.mouse(0,'pointerup');
  assert.equal(toggle.brawl.aiming,true);
  toggle.mouse(1,'pointerdown');toggle.mouse(0,'pointerup');
  assert.deepEqual(toggle.actions,[true]);
  toggle.mouse(2,'pointerdown');toggle.mouse(0,'pointerup');
  assert.equal(toggle.brawl.aiming,false);
});

test('latch is cleared by owner loss, pointer cancel, equipment reset and blocked context, not by a left tap', () => {
  const { aim, key, mouse, brawl, world }=fixture('toggle');
  key();mouse(1,'pointerdown');aim.drop();
  assert.equal(brawl.aiming,false);assert.equal(brawl.held,false);
  key();mouse(0,'pointercancel');assert.equal(brawl.aiming,false);
  key();world.shell.paused=true;aim.update(.01);
  assert.equal(aim.latched,false);assert.equal(brawl.aiming,false);
  assert.equal(key(),false);world.shell.paused=false;
  key();aim.clearLatch();assert.equal(brawl.aiming,false);
  key();world.driving=true;brawl.canAttack=()=>false;aim.update(.01);
  assert.equal(brawl.aiming,false);
});

test('text entry, modified shortcuts, modal ownership, existing sight and touch/controller modes remain independent', () => {
  const { aim, key, mouse, brawl, world }=fixture();
  for(const extra of [{target:{tagName:'INPUT'}},{target:{isContentEditable:true}},{ctrlKey:true},{altKey:true}]) assert.equal(key(extra),false);
  world.play={panel:'modal'};assert.equal(key(),false);world.play.panel=null;
  world.eyes.on=true;assert.equal(key(),false);world.eyes.on=false;
  mouse(2,'pointerdown',{pointerType:'touch'});assert.equal(brawl.aiming,false);
  key();world.a.input.pad.active=true;brawl.aiming=true;aim.update(.01);
  assert.equal(aim.latched,false);assert.equal(brawl.aiming,true);
  aim.drop();brawl.aiming=false;world.a.input.pad.active=false;
  brawl.weapon='fists';brawl.gunOut=false;assert.equal(key(),false);
  mouse(2,'pointermove');assert.equal(brawl.guard,true);mouse(0);assert.equal(brawl.guard,false);
});
