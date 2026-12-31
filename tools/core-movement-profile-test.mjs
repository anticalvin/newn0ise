import test from 'node:test';import assert from 'node:assert/strict';
import {checkMovement,MOVEMENT_PRESETS,MOVEMENT_FIELDS,movementCommand,authoredMovement,playerMovement} from '../src/core/movement-profile.js';
import {TUNE,DEFAULTS} from '../src/core/tune.js';
import {gaitSpeed,walkAcceleration} from '../src/core/locomotion.js';
import {walkEye} from '../src/core/walk-view.js';import {Input} from '../src/core/input.js';
import {validatePackage,newManifest} from '../src/core/projectstore.js';

const make=()=>{const a={level:true,mode:'edit',terrain:{preset:'blank'},lv:{movement:null},geo:{active:false},aimv:{armed:()=>false},play:{playing:false},shooter:{active:false,armed:false}};a.player={app:a,isPlayer:true,state:'free',intent:{}};return a;};
test('explicit presets preserve shipped balanced values and round-trip detached versioned settings',()=>{
 assert.equal(checkMovement(null),null);
 for(const p of Object.values(MOVEMENT_PRESETS)){const q=checkMovement(JSON.parse(JSON.stringify(p)));assert.deepEqual(q,p);assert.notEqual(q,p);}
 for(const k of Object.keys(MOVEMENT_FIELDS).filter(k=>k!=='distance'))assert.equal(MOVEMENT_PRESETS.balanced[k],DEFAULTS[k]);
 for(const bad of [{...MOVEMENT_PRESETS.balanced,version:2},{...MOVEMENT_PRESETS.balanced,walk:NaN},{...MOVEMENT_PRESETS.balanced,run:1},{...MOVEMENT_PRESETS.balanced,jog:1.5,walk:2},{...MOVEMENT_PRESETS.balanced,gCut:20,gUp:24},{...MOVEMENT_PRESETS.balanced,gravity:20},[],{version:1}])assert.throws(()=>checkMovement(bad));
});
test('movement command edits only native stopped Blank, one undo entry and no rejected mutation',()=>{
 const a=make(),history=[],core={push:x=>history.push(x)};
 const r=movementCommand(a,core,{cmd:'movement.set',preset:'responsive'});assert.ok(r.ok);assert.equal(history.length,1);assert.equal(a.lv.movement.accel,42);
 r.profile.accel=1;assert.equal(a.lv.movement.accel,42);history[0].undo();assert.equal(a.lv.movement,null);history[0].redo();assert.equal(a.lv.movement.accel,42);
 assert.equal(movementCommand(a,core,{cmd:'movement.set',profile:{...a.lv.movement,run:'6'}}).ok,false);assert.equal(history.length,1);
 a.mode='explore';a.play.playing=true;assert.equal(movementCommand(a,core,{cmd:'movement.set',preset:'legacy'}).ok,false);
 a.mode='edit';a.play.playing=false;a.geo.active=true;assert.equal(movementCommand(a,core,{cmd:'movement.set',preset:'legacy'}).ok,false);
 a.geo.active=false;assert.ok(movementCommand(a,core,{cmd:'movement.set',preset:'legacy'}).ok);assert.equal(a.lv.movement,null);
});
test('native profile drives actual gait inputs; legacy, NPC, streamed, vehicle and armed owners do not inherit',()=>{
 const a=make(),p=a.player;a.mode='explore';a.lv.movement=checkMovement(MOVEMENT_PRESETS.responsive);
 assert.equal(authoredMovement(p),a.lv.movement);assert.equal(playerMovement(p),a.lv.movement);
 assert.equal(gaitSpeed({run:true},1,true,playerMovement(p)),6.6);
 assert.equal(gaitSpeed({},1,true,playerMovement(p)),4);
 assert.ok(walkAcceleration(playerMovement(p).accel,true,1,6.6,false)>walkAcceleration(DEFAULTS.accel,true,1,6.2,false));
 assert.equal(playerMovement({...p,isPlayer:false}),TUNE);
 for(const blocker of ['geo','worldGen','driving','shooter','soma']) {
 const restore=()=>{a.geo.active=false;a.worldGen=null;a.driving=null;a.shooter={active:false,armed:false};a.lv.rt=null;};restore();
 if(blocker==='geo')a.geo.active=true;if(blocker==='worldGen')a.worldGen={};if(blocker==='driving')a.driving={};if(blocker==='shooter')a.shooter={active:true,armed:true};if(blocker==='soma')a.lv.rt={soma:{}};
 assert.equal(playerMovement(p),TUNE,blocker);restore();}
 a.lv.movement=null;assert.equal(playerMovement(p),TUNE);
});
test('reduced first person profile can remove all authored camera bob and landing shake',()=>{
 const y=walkEye({}, {base:0,dt:1/60,impact:1,phase:1,speed:4,shake:0,bobScale:0});assert.equal(y,1.57);
});
test('the package preflight rejects invalid controller before replacing any project scene',()=>{
 const m=newManifest('Test'),ok={main:{format:'n0ise.core.scene',movement:MOVEMENT_PRESETS.responsive}};
 assert.equal(validatePackage(m,ok),true);assert.throws(()=>validatePackage(m,{main:{...ok.main,movement:{...MOVEMENT_PRESETS.responsive,accel:-1}}}));
});
test('focus/ownership release clears all local walking intent, pending edge and orbit pointer',()=>{
 const input=Object.assign(Object.create(Input.prototype),{app:{player:{intent:{mx:1,crouch:true},jumpBuf:.1,jumpHeld:true}},keys:new Set(['w','control']),edge:{jump:true},stick:[.8,.2],mv:{x:1,y:1,walk:true},padCrouch:true,crouchHeld:true,touchJump:true,pointers:new Map([[1,{mode:'orbit'}],[2,{mode:'grab'}]]),pinch:12});
 input.releaseWalk();assert.equal(input.keys.size,0);assert.deepEqual(input.stick,[0,0]);assert.equal(input.edge.jump,false);assert.equal(input.padCrouch,false);assert.equal(input.crouchHeld,false);assert.equal(input.touchJump,false);assert.equal(input.walkPadNeutral,true);assert.deepEqual(input.mv,{x:0,y:0,walk:false,run:false,analog:false});assert.equal(input.app.player.jumpBuf,0);assert.equal(input.app.player.intent.crouch,false);assert.equal(input.pointers.has(1),false);assert.equal(input.pointers.has(2),true);
});

test('static Neural-Net handoff does not silently strip authored movement',async()=>{const {draftFromCore}=await import('../src/core/neural-export.js');assert.throws(()=>draftFromCore({mode:'edit',lv:{movement:MOVEMENT_PRESETS.responsive}}),/cannot carry/);});
