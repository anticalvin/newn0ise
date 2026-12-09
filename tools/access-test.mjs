// Accessibility settings and timing help, headless against the real First Light Session.
import {test} from 'node:test';import assert from 'node:assert/strict';
import {makeDistrict,MISSION} from '../projects/templates/first-light/district.js';
import {Session,ground} from '../projects/templates/first-light/simulation.js';
import {newSet} from '../projects/templates/first-light/encounters.js';
import {makeLiving} from '../projects/templates/first-light/living.js';
import {makeWorld} from '../projects/templates/first-light/world.js';
import {Access,checkAccess,DEFAULT_ACCESS} from '../src/core/access.js';
const mem=()=>{let v=null;return{get:()=>v?JSON.parse(v):null,put:d=>{v=JSON.stringify(d)}}};
const mk=(access=new Access())=>{const s=new Session(makeDistrict(),MISSION,null,{encounters:newSet(),living:makeLiving(true),world:makeWorld(true),access});s.peds=s.peds.filter(p=>p.temp);return s};
const at=(s,x,z)=>Object.assign(s.player,{x,z,y:ground(x,z),vx:0,vz:0,vy:0,grounded:true});
const run=(s,sec)=>{for(let i=0;i<Math.round(sec*60);i++)s.step(1/60,{})};

test('settings validate with plain messages and nothing half-applies',()=>{
  const a=new Access();assert.deepEqual(checkAccess(DEFAULT_ACCESS),[]);
  for(const [k,v,re] of [['textScale',3,/0\.9 to 1\.8/],['assist',2,/0 to 1/],['highContrast','yes',/true or false/],['actKey','f',/already do something/],['reduceMotion','x',/true, false, or null/]]){const r=a.set(k,v);assert.equal(r.ok,false,k);assert.match(r.msg,re);}
  assert.deepEqual(a.value,DEFAULT_ACCESS);assert.equal(a.set('nope',1).ok,false);assert.equal(a.exec({cmd:'access.set',settings:{textScale:1.4,assist:2}}).ok,false);assert.equal(a.value.textScale,1.4,'settings are applied in order and stop at the first bad one');
});
test('settings are the player\'s: saved under their own key, survive a new game and are not in the save file',()=>{
  const store=mem(),a=new Access(store);a.set('highContrast',true);a.set('assist',.5);assert.equal(new Access(store).value.assist,.5);
  const s=mk(a);s.reset();assert.equal(s.access.value.highContrast,true,'a new game keeps them');assert.equal(JSON.stringify(s.snapshot()).includes('highContrast'),false);
  a.reset();assert.deepEqual(new Access(store).value,DEFAULT_ACCESS);assert.equal(new Access({get:()=>({v:1,textScale:99}),put(){}}).value.textScale,1,'a corrupt stored value falls back to the default');
});
test('timing help makes a sloppy press count and is recorded; the reward is the same',()=>{
  const press=(assist,offset)=>{const a=new Access();a.set('assist',assist);const s=mk(a);at(s,12,29.4);run(s,1);assert.ok(s.interact().ok);const r=s.activities.run;for(const m of r.state.marks){while(s.activities.phase==='running'&&r.state.t<m.at+offset)s.step(1/60,{});if(s.activities.phase!=='running')break;s.activities.input('act');}run(s,4);return s.activities.result;};
  const off=press(0,.5),on=press(1,.5);assert.ok(off.score<=1,'0.5 s late is outside the 0.3 s window: '+off.score);assert.equal(on.score,10,'with full help the same timing is clean');assert.equal(on.assist,1);assert.equal(off.assist,0);
  const s=mk();assert.deepEqual(s.activities.exec({cmd:'activity.rulesets'}).rulesets.map(r=>r.name),['rhythm','pace','meter']);
});
test('timing help widens every shipped ruleset and never changes authored data',()=>{
  const a=new Access();a.set('assist',1);const s=mk(a),before=JSON.stringify(s.living.activities.doc);
  at(s,32,28.6);run(s,1);s.interact();assert.ok(s.activities.run.state.p.band>.22&&s.activities.run.state.p.speed<1.1,'pool meter is bigger and slower');s.activities.input('cancel');
  at(s,16,29.4);run(s,1);s.interact();assert.ok(s.activities.run.state.p.tolerance>.35);s.activities.input('cancel');assert.equal(JSON.stringify(s.living.activities.doc),before);
});
test('commands: an agent or assistive tool can read and set the same settings',()=>{
  const a=new Access(),g=a.exec({cmd:'access.get'});assert.ok(g.ok&&g.help.assist);assert.ok(a.exec({cmd:'access.set',path:'captions',value:false}).ok);assert.equal(a.value.captions,false);assert.ok(a.exec({cmd:'access.reset'}).ok);assert.equal(a.value.captions,true);
});
