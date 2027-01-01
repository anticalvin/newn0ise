import test from 'node:test';import assert from 'node:assert/strict';
import {fixture,frame,head} from './mz-ko-fixture.mjs';
import {physicalBodyOwns,SETTLE} from '../projects/templates/open-world/ko.js';
test('KO uses actual down pose even when previous frame says standing and a stale activity poser holds upright',()=>{
 const x=fixture(),{p,w}=x;let poses=0;
 p.character.poser=c=>{poses++;c.body.position.set(0,.96,0);c.body.rotation.set(0,0,0);};p.poseOverride={act:'sit',t:1,hold:true};p.state='dead';p.hp=0;
 frame(x,60);assert.equal(w.ko.down,true);assert.equal(w.knocked,false,'previous frame bit is deliberately stale');assert.equal(physicalBodyOwns(w,p),true);assert.equal(poses,0);assert.equal(p.poseOverride,null);assert.ok(head(p)<.65,'actual head must be near the ground: '+head(p));assert.ok(p.character.body.position.y<.40);assert.equal(p.state,'dead');
 w.ko.t=SETTLE+.01;assert.equal(w.ko.wake(),true);frame(x,280);assert.equal(w.ko.down,false);assert.equal(p.state,'free');assert.ok(p.hp>=72);assert.equal(physicalBodyOwns(w,p),false);
 p.render(1,1/60);for(let i=0;i<30;i++)p.render(1,1/60);assert.ok(head(p)>1.3,'normal standing returns');
});
test('KO after health depletion starts once and keeps no standing pose; ambulance flat/hidden ownership remains exclusive',()=>{
 const x=fixture(),{p,w}=x;p.hp=0;p.hurtT=10;p.character.poser=()=>assert.fail('stale standing poser ran');frame(x,60);assert.ok(w.ko.down);assert.equal(w.ko.rescue.stats.out,1);assert.ok(head(p)<.65);
 const pose=()=>{};w.ko.rescue.flat=true;p.character.poser=pose;assert.equal(physicalBodyOwns(w,p),false);x.r.step(1/60);assert.equal(p.character.poser,pose);
 w.ko.rescue.flat=false;w.ko.rescue.hidden=true;assert.equal(physicalBodyOwns(w,p),false);
});

test('existing Rapier/SOMA physical fall remains owned through knockout and recovers with the original collider',async()=>{
 const {default:R}=await import('@dimforge/rapier3d-compat');await R.init();
 const {startPhysicalFall,tickPhysicalFall}=await import('../src/core/soma/fall.js');
 const x=fixture(),{a,p,w}=x,world=new R.World({x:0,y:-9.81,z:0});
 world.timestep=1/120;world.createCollider(R.ColliderDesc.cuboid(20,.5,20).setTranslation(0,-.5,0));
 const col=world.createCollider(R.ColliderDesc.capsule(.45,.25).setTranslation(0,.7,0));
 p.col=col;Object.assign(a.phys,{R,world,ready:true,falls:new Set(),pre:[],refreshQueries(){}});
 w.groundAt=()=>0;a.phys.groundAt=()=>0;
 p.render(1,1/60);assert.equal(startPhysicalFall(p,{x:0,z:1},3),true);const existing=p.fall;
 p.hp=0;w.ko.fell();assert.equal(p.fall,existing);assert.equal(existing.dead,true);assert.equal(p.state,'dead');assert.equal(col.isEnabled(),false);
 let maxHead=0;for(let i=0;i<330;i++){
  for(const f of a.phys.pre)f(1/120);world.step();tickPhysicalFall(p,1/120);p.render(1,1/120);if(i>240)maxHead=Math.max(maxHead,head(p));
 }
 assert.ok(maxHead<.85,'physical body head near floor '+maxHead);assert.equal(p.fall,existing);
 w.ko.rise();assert.equal(existing.dead,false);assert.equal(w.ko.down,false);
 for(let i=0;i<720&&p.fall;i++){for(const f of a.phys.pre)f(1/120);world.step();tickPhysicalFall(p,1/120);p.render(1,1/120);}
 assert.equal(p.fall,null);assert.equal(col.isEnabled(),true);assert.equal(a.phys.falls.size,0);assert.equal(a.phys.pre.length,0);assert.equal(p.state,'getup');world.free();
});
