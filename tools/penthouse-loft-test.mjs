import assert from 'node:assert/strict';
import * as THREE from 'three';
import {suite} from '../projects/templates/open-world/penthouse.js';
import {LOFT,TERRACE_BAG,loftSupport,loftResolve,stairHeight} from '../projects/templates/open-world/suite-loft.js';
import {Walker} from '../projects/templates/open-world/walker.js';
const w={tiles:new Map([['-2_4',{hf:{at:()=>0},data:{buildings:[{id:1125233758,parts:[{id:1420022504,p:[1,2,3,4,5,6],h:100}]}]}}]]),origin:{x:-1000,z:4000}};
const h=suite(w); const s=Math.sin(h.angle),c=Math.cos(h.angle);
const world=(u,v)=>({x:h.x+c*u+s*v,z:h.z-s*u+c*v});
const local=({x,z})=>[(x-h.x)*c-(z-h.z)*s,(x-h.x)*s+(z-h.z)*c];
function snap(u,v,y=0){w.walker=new Walker();Object.assign(w.walker,world(u,v),{y:h.y+y});}
function walk(uu,vv,yGoal,limit=1400,dt=1/60){
  const q=world(uu,vv),p=w.walker;let max=0,steps=0;
  for(;steps<limit;steps++){
    const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);
    if(d<.07){for(let k=0;k<18;k++)p.update(dt,0,0,false,false,h);break;}
    const k=Math.min(1,.6+d*3);
    p.update(dt,dx/d*k,dz/d*k,false,false,h);
    max=Math.max(max,p.y-h.y);
  }
  const [a,b]=local(p);
  console.log('walk',uu,vv,'actual',a.toFixed(3),b.toFixed(3),'Y',(p.y-h.y).toFixed(3),'steps',steps,'max',max.toFixed(3));
  assert.ok(Math.hypot(a-uu,b-vv)<.25,'failed to reach '+uu+','+vv);
  if(yGoal!=null)assert.ok(Math.abs(p.y-h.y-yGoal)<.13,'wrong floor');
}
for(const dt of [1/30,1/60,1/120]){
  const aim=(u,v,y)=>walk(u,v,y,3000,dt);
  snap(.96,-1.95);
  aim(.96,-6.63,LOFT.height);
  aim(.96,-7.14,LOFT.height);
  aim(3.2,-7.14,LOFT.height);
  aim(3.2,-3.13,LOFT.height);
  // Rail cannot be crossed even when asking to jump toward the drop.
  const p=w.walker,T=world(1,-3.13);
  for(let i=0;i<120;i++){
    const dx=T.x-p.x,dz=T.z-p.z,d=Math.hypot(dx,dz);
    p.update(dt,dx/d,dz/d,false,i===3,h);
  }
  const [u,v]=local(p);assert.ok(u>=2.47&&Math.abs(v+3.13)<.20 && p.y>=h.y+LOFT.height-.04,'loft edge should stay guarded');
  aim(3.2,-3.13,LOFT.height);
  aim(3.2,-7.14,LOFT.height);
  aim(.96,-7.14,LOFT.height);
  aim(.96,-2.03,0);
}
assert.equal(loftSupport(4.2,-4.5,0),null);
assert.equal(loftSupport(.96,-6.30,0),null);
assert.equal(loftSupport(4.2,-4.5,LOFT.height),LOFT.height);
snap(TERRACE_BAG.approachX,TERRACE_BAG.approachZ,TERRACE_BAG.floor);
w.walker.yaw=h.angle-Math.PI/2;
assert.equal(h.trainingBagStrike(w.walker),true);
for(let i=0;i<30;i++)h.updateTrainingBag(1/60);
const bag=h.group.getObjectByName('Suite training bag');
assert.ok(Math.abs(bag.rotation.z)>.001);
w.walker.y=h.y+LOFT.height;assert.equal(h.trainingBagStrike(w.walker),false);
console.log('bag and traverse PASS');
h.dispose();
