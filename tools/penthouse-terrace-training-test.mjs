import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createHash} from 'node:crypto';
import {suite} from '../projects/templates/open-world/penthouse.js';
import {TERRACE_BAG,LOFT} from '../projects/templates/open-world/suite-loft.js';
import {suiteInside} from '../projects/templates/open-world/suite-lighting.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {Walker} from '../projects/templates/open-world/walker.js';
import {Gyms} from '../projects/templates/open-world/gym.js';

test('the surveyed Cape Town safehouse terrace bag is reachable on foot, floor supported, and uses the existing free gym strike',()=>{
 const b=fs.readFileSync('data/world/za/capetown/t_-2_4.json'),manifest=JSON.parse(fs.readFileSync('data/world/za/manifest.json'));assert.equal(createHash('sha256').update(b).digest('hex'),manifest.regions.capetown.tiles['-2_4'].sha256);
 const data=JSON.parse(b),hf=new HeightField(data);let sound=0,hap=0;
 const w={tiles:new Map([['-2_4',{hf,data}]]),origin:{x:-1000,z:4000},a:{fx:{play(){sound++;}},hap(){hap++;}}};
 const h=w.home=suite(w),c=Math.cos(h.angle),s=Math.sin(h.angle),point=(u,v)=>({x:h.x+c*u+s*v,z:h.z-s*u+c*v}),local=p=>[(p.x-h.x)*c-(p.z-h.z)*s,(p.x-h.x)*s+(p.z-h.z)*c];
 w.walker=new Walker();Object.assign(w.walker,point(0,3.7),{y:h.y});
 const walk=(u,v)=>{const P=w.walker,Q=point(u,v);let i=0;for(;i<2000;i++){const dx=Q.x-P.x,dz=Q.z-P.z,d=Math.hypot(dx,dz);if(d<.08)break;const k=Math.min(1,.6+d*3);P.update(1/60,dx/d*k,dz/d*k,false,false,h);}for(let j=0;j<18;j++)P.update(1/60,0,0,false,false,h);assert.ok(Math.hypot(Q.x-P.x,Q.z-P.z)<.26,JSON.stringify({want:[u,v],at:local(P),steps:i}));};
 // Walk from the living room through the real central entrance, not a teleport to the gym stand.
 for(const [u,v] of [[0,4.25],[0,6.15],[0,9.8],[-3.4,11],[-4.15,12],[TERRACE_BAG.approachX,TERRACE_BAG.approachZ]])walk(u,v);
 const p=w.walker;assert.equal(h.isInside(p.x,p.z,p.y),false);assert.ok(Math.abs(h.groundAt(p.x,p.z,p.y)-h.y-TERRACE_BAG.floor)<.01);p.yaw=h.angle-Math.PI/2;
 const gyms=Object.assign(Object.create(Gyms.prototype),{w,l:{stalls:{near(){return null;}}}});
 assert.ok(gyms.strike(p,1));assert.equal(sound,1);assert.equal(hap,1);for(let i=0;i<30;i++)h.updateTrainingBag(1/60);
 const bag=h.group.getObjectByName('Suite training bag');assert.ok(bag);assert.ok(Math.abs(bag.rotation.x)+Math.abs(bag.rotation.z)>.002);assert.ok(bag.position.z>4.87);
 const old={...point(.05,-6.91),y:h.y,yaw:h.angle+Math.PI/2};assert.equal(gyms.strike(old,1),false);assert.equal(gyms.strike({...p,y:p.y+LOFT.height},1),false);
 assert.equal(gyms.strike({...p,yaw:p.yaw+Math.PI},1),false);
 assert.equal(h.isInside(...Object.values(point(0,0)),h.y),true);
 // Stand base is an actual rendered physical object above the terrace, not
 // a floating bracket. Footprint is covered by the same suite resolve.
 h.group.updateMatrixWorld(true);const foot=point(TERRACE_BAG.x+.55,TERRACE_BAG.postZ);
 const origin=new THREE.Vector3(foot.x-w.origin.x,h.y+TERRACE_BAG.floor+1,foot.z-w.origin.z),ray=new THREE.Raycaster(origin,new THREE.Vector3(0,-1,0),0,1.1);
 const surfaces=h.group.children.filter(o=>o.isMesh&&!o.material.transparent);
 const hits=ray.intersectObjects(surfaces);assert.ok(hits.some(a=>a.point.y>h.y+TERRACE_BAG.floor+.15&&a.point.y<h.y+TERRACE_BAG.floor+.35),'ballast visible above actual roof floor');
 const q=h.resolve(foot.x,foot.z);assert.ok(q.moved,'physical stand feet/ballast');
 console.log({roofY:h.y,approach:local(p),bag:bag.position.toArray(),turn:[bag.rotation.x,bag.rotation.z]});h.dispose();
});
test('suite spatial envelope distinguishes living, mezzanine, terrace and roof deck',()=>{
 assert.ok(suiteInside(0,0,1.65));assert.ok(suiteInside(4.5,-4.5,4.5));assert.equal(suiteInside(-4.7,6.18,1.5),false);assert.equal(suiteInside(0,13,1.5),false);assert.equal(suiteInside(7,1,1.5),false);assert.equal(suiteInside(0,0,6),false);
});
