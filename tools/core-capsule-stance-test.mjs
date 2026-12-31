// Real Rapier actor capsule, not just eye-height math. Keep the native
// character controller, collision handles and stance gate while shape changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Phys,loadRapier} from '../src/core/phys.js';
import {W} from '../src/core/terrain.js';
import {CharacterMotion} from '../src/core/charmotion.js';

const DT=1/60;
const near=(a,b,tol=.006)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`);
async function fixture(slab=false){
  const app={level:true,terrain:{h:new Float32Array(W*W),hb:new Float32Array(W*W),rev:0,hAt:()=>0},boulders:{items:[]}};
  const ph=app.phys=new Phys(app);assert.equal(await ph.init(),true,ph.error);
  if(slab){ph.world.removeCollider(ph.hf,false);ph.hf=null;ph.world.createCollider(ph.R.ColliderDesc.cuboid(30,.5,30).setTranslation(0,-.5,0));}
  ph.refreshQueries();
  return {app,ph};
}
function actor(app,{x=0,y=.025,z=0,scale=1,low=false}={}){
  const a={app,pos:{x,y,z},vel:{x:0,y:0,z:0},scale,isLow:low,isPlayer:true,onGround:true,low:low?.55:0};
  a.cm=new CharacterMotion(a);app.phys.addActor(a,scale);app.phys.refreshQueries();return a;
}
function stance(a,low){if(!!a.isLow===low)return;a.isLow=low;a.app.phys.setActorLow(a,low);}
function step(a,{crouch=false,x=0,jump=0}={}){
  const p=a.app.phys,low=(crouch||a.isLow&&!a.cm.canStand())&&a.onGround;
  stance(a,low);a.vel.x=x;
  if(jump){a.vel.y=jump;a.onGround=false;}else a.vel.y=a.onGround&&a.vel.y<=0?-2:a.vel.y-(a.vel.y>0?20:32)*DT;
  p.moveActor(a,DT);p.world.timestep=DT;p.world.step();
}
const foot=a=>a.col.translation().y-a.col.halfHeight()-a.col.radius();
const info=a=>({body:a.body.handle,collider:a.col.handle,friction:a.col.friction(),groups:a.col.collisionGroups(),solver:a.col.solverGroups(),events:a.col.activeEvents(),threshold:a.col.contactForceEventThreshold(),enabled:a.col.isEnabled(),sensor:a.col.isSensor(),userData:a.col.userData});
for(const slab of [false,true])test(`crouch/release on ${slab?'static slab':'real heightfield'} retains ground, feet and same collision handles`,async()=>{
  const {app,ph}=await fixture(slab);
  try{
    for(const scale of [.7,1,1.25]){
      const a=actor(app,{scale,x:4*scale});for(let i=0;i<8;i++)step(a);
      assert.ok(a.onGround);const y=a.pos.y,original=info(a),n=ph.world.colliders.len();
      for(let cycle=0;cycle<4;cycle++)for(const crouch of [true,false])for(let i=0;i<30;i++){
        step(a,{crouch});assert.equal(a.isLow,crouch);assert.ok(a.onGround,`lost ground at ${cycle}:${i}`);
        near(a.pos.y,y,.006);near(foot(a),a.pos.y,.003);
        near(a.col.halfHeight(),(crouch?.12:.5)*scale);assert.deepEqual(info(a),original);
      }
      assert.equal(ph.world.colliders.len(),n);
      // No erroneous jump or position change on stance edge; a normal
      // airborne arc still works and lands on the original support.
      step(a,{jump:7.4});assert.ok(!a.onGround);
      let max=a.pos.y;for(let i=0;i<140;i++){step(a);max=Math.max(max,a.pos.y);}
      assert.ok(max-y>1);assert.ok(a.onGround);near(a.pos.y,y,.008);ph.removeActor(a);
    }
  }finally{ph.world.free();}
});

test('low capsule passes under overhead geometry; existing canStand blocks expansion while underneath',async()=>{
  const {app,ph}=await fixture();
  try{
    const a=actor(app,{x:-2});
    ph.addStatic(ph.R.ColliderDesc.cuboid(.8,.15,.8).setTranslation(0,1.35,0));ph.refreshQueries();
    const start=a.pos.x;
    for(let i=0;i<60;i++){
      step(a,{crouch:true,x:2});assert.ok(a.onGround);near(a.pos.y,.0201,.007);
    }
    assert.ok(a.pos.x>start+1.9&&Math.abs(a.pos.x)<.1);
    assert.equal(a.cm.canStand(),false);
    for(let i=0;i<15;i++){step(a,{crouch:false});assert.ok(a.isLow&&a.onGround);}
    for(let i=0;i<70;i++)step(a,{crouch:false,x:2});
    assert.ok(a.pos.x>1.4);assert.equal(a.cm.canStand(),true);assert.equal(a.isLow,false);near(a.pos.y,.0201,.008);
  }finally{ph.world.free();}
});

test('stance transition does not replace sensor/disabled collider, and resumed actor uses stored stance',async()=>{
 const {app,ph}=await fixture();
 try{
  const a=actor(app,{low:true,scale:.8});near(foot(a),a.pos.y);near(a.col.halfHeight(),.096);
  a.col.setSensor(true);a.col.setCollisionGroups(0);a.col.setEnabled(false);
  const old=info(a);stance(a,false);assert.deepEqual(info(a),old);near(foot(a),a.pos.y);
  stance(a,true);assert.deepEqual(info(a),old);ph.suspendActor(a);assert.equal(a.body,null);
  ph.makeActorBody(a);near(a.col.halfHeight(),.096);near(foot(a),a.pos.y);
  a.pos.x=3;a.pos.y=2;ph.teleport(a);ph.world.propagateModifiedBodyPositionsToColliders();near(foot(a),2);
 }finally{ph.world.free();}
});
