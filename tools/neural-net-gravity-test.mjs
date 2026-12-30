import test from 'node:test';
import assert from 'node:assert/strict';
import {locomotionLaw,horizontal,vertical,pressJump,landingImpact,TERMINAL_SPEED} from '../projects/templates/neural-net/locomotion.js';
const near=(a,b,e=.0001)=>assert.ok(Math.abs(a-b)<=e,`${a} != ${b}`);
const flight=(g,hz,jump=4.6)=>{let y=0,v=jump,max=0,t=0;const dt=1/hz,law=locomotionLaw({g});do{const f=vertical(v,law.gravity,dt);v=f.v;y+=f.dy;t+=dt;max=Math.max(max,y);}while(y>0&&t<50);return {max,t};};
test('low, earthlike game and high gravity differ at 30, 60 and 120Hz',()=>{
 for(const hz of [30,60,120]){
  const a=flight(.18,hz),b=flight(1,hz),c=flight(1.7,hz);
  assert.ok(a.max>b.max*5&&a.t>b.t*5);assert.ok(c.max<b.max*.6&&c.t<b.t*.65);
  near(a.max,4.6**2/(2*13.5*.18),.001);near(b.max,4.6**2/27,.003);
  console.log(hz,a,b,c);
 }
});
test('horizontal acceleration, braking and low-g inertia are bounded and timestep independent',()=>{
 const simulate=(g,hz)=>{const l=locomotionLaw({g}),v={x:0,z:0};let x=0;for(let i=0;i<hz;i++)x+=horizontal(v,1,0,5.6*l.speed,l,false,false,1/hz).x;const peak=v.x;for(let i=0;i<hz;i++)x+=horizontal(v,0,0,5.6*l.speed,l,false,false,1/hz).x;return{x,peak,stop:v.x};};
 for(const g of [.18,1,1.7]){const a=simulate(g,30),b=simulate(g,120);near(a.x,b.x);near(a.peak,b.peak);near(a.stop,b.stop);}
 const l=locomotionLaw({g:1}),v={x:0,z:0};horizontal(v,1,0,5.6,l,false,false,.1);near(v.x,.85);horizontal(v,0,0,5.6,l,false,false,.1);near(v.x,0);
 const air={x:5,z:0};horizontal(air,0,0,5.6,l,true,false,.1);assert.ok(air.x>4.9);
});
test('finite terminal, variable weight, swim unaffected by gravity, jump edge and bounded landing',()=>{
 let v=0,y=0;for(let i=0;i<300;i++){const f=vertical(v,locomotionLaw({g:3}).gravity,1/30);v=f.v;y+=f.dy;}near(v,-TERMINAL_SPEED);assert.ok(Number.isFinite(y));
 const a={x:0,z:0},b={x:0,z:0};horizontal(a,1,0,3,locomotionLaw({g:.18}),true,true,.1);horizontal(b,1,0,3,locomotionLaw({g:1.7}),false,true,.1);near(a.x,b.x);
 assert.ok(locomotionLaw({g:1},.45).gravity<locomotionLaw({g:1},1).gravity);
 assert.ok(Number.isFinite(locomotionLaw({g:NaN},Infinity).gravity));
 const s={};assert.equal(pressJump(s,true,false),true);assert.equal(pressJump(s,true,false),false);assert.equal(pressJump(s,false,false),false);assert.equal(pressJump(s,true,true),false);assert.equal(pressJump(s,true,false),false);assert.ok(landingImpact(-20).shake>landingImpact(-4).shake);assert.ok(landingImpact(-1000).shake<=.1);
});
import {Game} from '../projects/templates/neural-net/game.js';
import {Vector3} from 'three';
import {floorAt,AVATARS} from '../projects/templates/neural-net/data.js';
import {resolve} from '../projects/templates/neural-net/worlds.js';
function fixture(sector='street',avatar='human'){
 const g=Object.create(Game.prototype);
 const sounds=[];Object.assign(g,{sector,world:{gravity:1},me:{avatar},pos:new Vector3(-1.2,0,27),vel:new Vector3(),face:0,yaw:0,keys:new Set(),hud:{},opt:{calm:false},time:0,air:false,airT:0,shake:0,sound:{play:(...x)=>sounds.push(x)},wet:()=>false,stick:()=>({x:0,y:0}),ripple(){},net:{send(){}}});g.sounds=sounds;return g;
}
test('actual ordinary street Game.walk applies gravity, held jump once and impact feedback',()=>{
 for(const hz of [30,60,120]) {
  const one=(factor,calm=false)=>{const g=fixture();g.opt.calm=calm;g.world.gravity=factor;g.keys.add(' ');let high=0,t=0,land=0;for(let i=0;i<hz*10;i++){g.walk(1/hz);high=Math.max(high,g.pos.y);if(i&& !g.air&&!land)land=t;t+=1/hz;}assert.ok(land>0);assert.equal(g.sounds.length,2);assert.equal(g.pos.y,floorAt('street',g.pos.x,g.pos.z));return {high,land,shake:g.shake};};
  const a=one(.18),b=one(1),c=one(1.7),relaxed=one(1,true);
  assert.ok(a.high>b.high*5&&a.land>b.land*5);assert.ok(c.high<b.high*.61&&c.land<b.land*.67);assert.equal(relaxed.shake,0);
 }
});
test('actual Game.roam law in forward, reversed-ground and swimming fixtures',()=>{
 const run=(sector,gravity,up,hz,avatar='human')=>{
  const g=fixture(sector,avatar);g.world.gravity=gravity;g.flip=up<0?1:0;const ground=up>0?0:60;g.pos.y=ground;g.keys.add(' ');const w=resolve(sector),P={w,size(){},step(p,d,u){assert.equal(u,up);p.x+=d.x;p.y+=d.y;p.z+=d.z;if((p.y-ground)*up<=0){p.y=ground;return true;}return false;}};
  let high=0,land=0;for(let i=0;i<hz*12;i++){g.time+=1/hz;g.roam(1/hz,P);high=Math.max(high,(g.pos.y-ground)*up); if(i>1&&!g.air&&!land)land=g.time;}
  return {high,land,g};
 };
 for(const hz of [30,60,120]){const m=run('moon',1,1,hz),over=run('over',1,-1,hz),norm=run('railway',1,1,hz);assert.ok(m.high>norm.high*5);assert.ok(over.high>3&&over.high<15);assert.ok(over.land>1);assert.ok(norm.land<1);}
 const s=run('railway',1,1,60,'shark');assert.equal(s.g.air,false);assert.ok(s.high>0);assert.equal(s.g.sounds.length,0);
});
import {STREET_INTERIORS,streetInteriorAt} from '../projects/templates/neural-net/street-interiors.js';
test('actual walk with inertia still traverses and returns through every existing Sulphur storefront door',()=>{
 for(const hz of [30,60,120])for(const d of STREET_INTERIORS){
  const g=fixture();const x=d.side*7.1,z=d.doorZ;g.pos.set(x,.16,z);
  const walk=(tx,tz)=>{
   g.stick=()=>{const dx=tx-g.pos.x,dz=tz-g.pos.z,r=Math.hypot(dx,dz);const k=r<.3?0:Math.min(1,r/1.2);return{x:r?-k*dx/r:0,y:r?k*dz/r:0};};
   for(let i=0;i<hz*9;i++)g.walk(1/hz);
   assert.ok(Math.hypot(g.pos.x-tx,g.pos.z-tz)<.5,JSON.stringify([d.name,hz,g.pos.x,g.pos.z,tx,tz]));};
  walk(d.side*11.4,z);assert.equal(streetInteriorAt(g.pos.x,g.pos.z)?.id,d.id);
  walk(x,z);assert.equal(streetInteriorAt(g.pos.x,g.pos.z),undefined);
 }
});
