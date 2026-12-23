// Exercise the real simulation without a browser renderer.
import assert from 'node:assert/strict';
import {Scene,Vector3} from 'three';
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
for(const hz of [20,60,120]){
  for(const mode of ['mega','free','park']){
    game.reset(mode);
    let airborne=false,top=0;
    const p=game.P;
    for(let j=0;j<hz*(mode==='mega'?6:mode==='free'?11:5);j++){
      game.update(1/hz,{push:mode==='mega'?0:1});
      top=Math.max(top,p.y);
      airborne ||= p.air;
      assert.ok(!p.bail&&Number.isFinite(p.x+p.z+p.y)&&p.y>=0,mode+' lost contact at '+j);
      if(mode==='park')assert.ok(p.y>=14.48,'fell through the table');
    }
    if(mode==='mega')assert.ok(airborne&&!p.air&&p.sp>9&&p.x>28,'short mega landing at '+hz);
    if(mode==='free')assert.ok(top>=14.48,'could not reach table at '+hz);
    if(mode==='park')assert.ok(airborne&&top>17&&Math.cos(p.h)<0,'vert return failed at '+hz);
    console.log(mode,hz,'passed');
  }
}
// Approach the floor rail on axis. An exit must not magnetize the board back to it.
game.reset('free');
Object.assign(game.P,{x:-1.42/.045,z:-.35/.045,y:1.25,air:true,airT:.45,railLock:0,vy:-2,sp:7});
game.update(1/60,{});
assert.equal(game.P.grind?.name,'floor rail');
for(let j=0;j<20;j++)game.update(1/60,{jump:true});
game.update(1/60,{});
assert.ok(game.inAir&&!game.grinding);
for(let j=0;j<16;j++)game.update(1/60,{});
assert.ok(!game.grinding);
console.log('floor rail catch and pop passed');

// Run the same SOMA rig and Rapier entry as the room. Floor contacts should
// arrest a fall at every tested display rate and resetting must release meshes.
const {ready}=await import('../src/room/skate-rapier.js');
const {skateFall}=await import('../src/room/skate-fall.js');
for(const hz of [20,60,120]){
  const root=new Scene();
  const fall=skateFall(await ready,root,{x:0,y:0,z:0,h:.4,sp:9,vy:-1},()=>0);
  for(let i=0;i<hz;i++)fall.step(1/hz);
  assert.equal(fall.skin.children.length,13);
  for(const part of fall.skin.children)assert.ok(part.position.y>=0&&part.position.y<1);
  fall.dispose();assert.equal(root.children.length,0);
}
console.log('SOMA falls passed');

// Measure the *actual mesh*, not just the input targets of the leg solver.
// Both the sole plane and its deck-space mark should survive bending and turning.
const lean=game.sk.children[0],deck=lean.children[0],body=lean.children[1],shoes=[];
body.traverse(m=>{const p=m.geometry?.parameters;if(p?.width===.34&&p.height===.12)shoes.push(m)});
assert.equal(shoes.length,2);
const checkSole=(k,where)=>{
  game.root.updateMatrixWorld(true);
  const shoe=shoes[k],p=shoe.geometry.parameters,centre=new Vector3();
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const v=deck.worldToLocal(shoe.localToWorld(new Vector3(sx*p.width/2,-p.height/2,sz*p.depth/2)));
    assert.ok(Math.abs(v.y-.42)<.0005,where+' sole is off the grip tape: '+v.y);
    centre.addScaledVector(v,.25);
  }
  assert.ok(Math.hypot(centre.x-(k?.43:-.33),centre.z)<.0005,where+' foot slid across the board');
};
for(const hz of [20,60,120]){
  game.reset('park');
  const advance=(input)=>game.update(1/hz,input);
  for(let j=0;j<hz*.5;j++){advance({jump:true});checkSole(0,'charge');checkSole(1,'charge')}
  const start=game.P.y;
  let air=0,landed=false,hipsAtContact,deepest=Infinity;
  const pelvis=body.children[0];
  for(let j=0;j<hz*1.5;j++){
    advance({});
    if(game.inAir)air++;else if(air&&!landed){landed=true;hipsAtContact=pelvis.position.y}
    checkSole(0,'plain ollie');checkSole(1,'plain ollie');
    if(landed)deepest=Math.min(deepest,pelvis.position.y);
  }
  assert.ok(air&&landed&&game.P.y===start&&!game.P.bail);
  assert.ok(hipsAtContact-deepest>.035,'knees should load after contact, not snap to maximum at contact');
  assert.ok(pelvis.position.y-deepest>.09,'recovery from absorption');
  game.reset('free');
  for(let j=0;j<hz*.65;j++){advance({push:1,steer:.8});checkSole(1,'front shoe during push')}
  for(let j=0;j<hz*.3;j++){advance({steer:-.8});checkSole(1,'counter-carve')}
  // A bail timer can cross below zero at any render cadence. It must return to
  // a neutral state and restore contact without the player pressing Reset.
  Object.assign(game.P,{bail:.013,air:false});
  for(let j=0;j<hz;j++)advance({});
  assert.equal(game.P.bail,0);checkSole(0,'bail recovery');checkSole(1,'bail recovery');
}
console.log('Soles planted through charge, ollie, impact, push and recovery at 20/60/120 Hz');
// Start just above the middle of a downhill transition, then repeat the
// identical velocity on the flat. Record actual peak hip compression.
function drop(x,z){
  game.reset('free');const p=game.P,h=game.surface(x*.045,z*.045,2)/.045;
  Object.assign(p,{x,z,y:h+.025,h:0,vh:0,sp:10,air:true,airT:.4,railLock:1,vy:-8,spin:0,popPose:false});
  let deepest=Infinity,touched=false;
  for(let j=0;j<23;j++){
    game.update(1/120,{});
    if(!p.air){touched=true;deepest=Math.min(deepest,body.children[0].position.y)}
  }
  assert.ok(touched&&Number.isFinite(deepest));return deepest;
}
const flatHip=drop(-1.30/.045,.70/.045),rampHip=drop(-.98/.045,1.38/.045);
assert.ok(rampHip-flatHip>.04,'matching a downhill slope should need less compression than a flat impact: '+JSON.stringify([flatHip,rampHip]));
console.log('flat versus downhill hip minima:',flatHip.toFixed(3),rampHip.toFixed(3));

// Charge/release pumping is an actual downhill energy transfer, not a
// free horizontal boost. Compare matched inputs on the flat and transition.
for(const hz of [20,60,120]){
  function pumpRun(on,ramp){
    game.reset('free');const p=game.P;
    const x=(ramp?-1.05:-1.30)/.045,z=(ramp?1.38:.70)/.045;
    Object.assign(p,{x,z,y:game.surface(x*.045,z*.045,2)/.045,h:0,vh:0,travel:0,sp:5});
    for(let j=0;j<Math.round(hz*.24);j++)game.update(1/hz,{pump:on});
    const charged=p.crouch;
    for(let j=0;j<Math.round(hz*.05);j++)game.update(1/hz,{});
    assert.ok(!p.air&&!p.bail);
    return {speed:p.sp,gain:p.pumped,charged};
  }
  const flat=pumpRun(true,false),flatControl=pumpRun(false,false);
  assert.equal(flat.gain,0);assert.ok(Math.abs(flat.speed-flatControl.speed)<.001);
  const bank=pumpRun(true,true),bankControl=pumpRun(false,true);
  assert.ok(bank.charged>.6&&bank.gain>.4&&bank.speed>bankControl.speed+.4,JSON.stringify({bank,bankControl}));
  // One released input produces one transfer, no recurring boost.
  game.update(1/hz,{});
  assert.equal(game.P.pumpCharge,0);assert.equal(game.P.pumpHeld,false);
  game.reset('park');
  for(let j=0;j<Math.round(hz*.38);j++)game.update(1/hz,{jump:true});
  game.update(1/hz,{flip:true,dir:'right'});
  for(let j=0;j<Math.round(hz*.40);j++)game.update(1/hz,{});
  assert.equal(game.P.flip?.name,'heelflip');assert.equal(game.P.flip?.done,1);
  game.update(1/hz,{flip:true,dir:'left'});
  assert.equal(game.P.flip?.name,'kickflip');
  for(let j=0;j<Math.round(hz*1.4);j++)game.update(1/hz,{});
  assert.ok(!game.P.bail&&!game.inAir);
  console.log('timed pump and chained flip',hz,'downhill delta', (bank.speed-bankControl.speed).toFixed(2));
}

// Landing obliquely into a bank must preserve cross-slope motion instead of
// teleporting the heading to the steepest descent.
game.reset('free');
{
  const p=game.P,x=-1.05/.045,z=1.38/.045,h=game.surface(x*.045,z*.045,2)/.045;
  Object.assign(p,{x,z,y:h+.025,h:.68,vh:.68,travel:.68,sp:7,air:true,airT:.4,railLock:1,vy:-8,spin:0});
  for(let j=0;j<12&&p.air;j++)game.update(1/120,{});
  assert.ok(!p.air&&!p.bail);
  assert.ok(p.h>.25&&p.h<.8,'diagonal bank landing snapped heading: '+p.h);
  console.log('oblique bank landing heading',p.h.toFixed(3));
}

// Cause a real sideways landing, not a fabricated timer. Physical rider
// falls while the board coasts separately, then remounts without a reset.
await game.prepare();
for(const hz of [20,60,120]){
  game.reset('park');const p=game.P;
  Object.assign(p,{x:p.x+1,z:p.z-2,y:p.y+.12,h:Math.PI/2,vh:0,travel:0,sp:7,air:true,airT:.5,railLock:2,vy:-6});
  const startX=p.x,stages=new Set(),cam=new Vector3(),board=new Vector3();
  let distance=0,coast=0;
  for(let j=0;j<hz*7;j++){
    game.update(1/hz,{});
    if(p.recovery)stages.add(p.recovery);
    game.cameraTarget(cam);game.sk.getWorldPosition(board);
    if(p.recovery==='fall'){
      distance=Math.max(distance,Math.hypot(cam.x-board.x,cam.z-board.z));
      coast=Math.max(coast,p.x-startX);
    }
    if(stages.has('mount')&&!p.bail)break;
  }
  assert.deepEqual([...stages],['fall','rise','walk','mount']);
  assert.ok(distance>.01&&coast>.25,JSON.stringify({distance,coast}));
  assert.equal(p.bail,0);assert.equal(p.recovery,null);assert.equal(game.inAir,false);
  checkSole(0,'remount');checkSole(1,'remount');
  console.log('physical bail and staged remount',hz,'separation',distance.toFixed(3),'coast',coast.toFixed(2));
}
