import test from 'node:test';
import assert from 'node:assert/strict';
import { suite, suiteReady } from '../projects/templates/open-world/penthouse.js';
const fakeWorld = () => ({tiles:new Map([['-2_4',{hf:{at:()=>10},data:{buildings:[{id:1125233758,parts:[{id:1420022504,h:100,p:[0,0,100,100]}]}]}}]]),origin:{x:20,z:-10}});
test('surveyed suite has reachable side galleries, door apertures, interaction anchors and independent TV',()=>{
  const w=fakeWorld();assert(suiteReady(w));const s=suite(w);
  try {
    assert.equal(s.y,110.4);assert.equal(s.group.position.x,s.x-20);assert.equal(s.group.position.z,s.z+10);
    const c=Math.cos(s.angle),q=Math.sin(s.angle);
    function resolve(u,v){const a=s.resolve(s.x+c*u+q*v,s.z-q*u+c*v);return [(a.x-s.x)*c-(a.z-s.z)*q,(a.x-s.x)*q+(a.z-s.z)*c];}
    const distance=(u,v,x,z)=>Math.hypot(u-x,v-z);
    let todo=[[0,-6.75]], reached=new Set([todo[0].join(',')]);
    for(let i=0;i<todo.length;i++){
      const [u,v]=todo[i];
      for(const [dx,dz] of [[.25,0],[-.25,0],[0,.25],[0,-.25]]){
        const x=u+dx,z=v+dz,k=x+','+z;if(reached.has(k))continue;
        const a=resolve(x,z);if(distance(a[0],a[1],x,z)>.016)continue;
        reached.add(k);todo.push([x,z]);
      }
    }
    const spots=[['bed',5.27,-3.3],['fridge',-5,-6.2],['wardrobe',2.9,-6.6],['shelf',3.05,1.25],['desk',5.45,2.2],['music',.4,2.2],['view',0,7],['lift',0,-6.9],['left gallery',-7.5,-6.5],['right gallery',7.5,-6.5],['couch approach',-2.85,1.0],['basin',4.5,-.2],['shower',5.0,-1.2],['braai',6,5.6]];
    for(const [name,x,z] of spots) assert(Math.min(...todo.map(([u,v])=>distance(u,v,x,z)))<.21,name+' reachable');
    for(const [u,v] of [[-9,3],[9,3],[7.5,-9]]) {const [x,z]=resolve(u,v);assert(Math.abs(x)<=7.981&&Math.abs(z)<=7.511,'bounded roof');}
    {const [x,z]=resolve(0,9);assert(distance(x,z,0,9)<.02,'the terrace gate opens onto the roof garden');const [a,b]=resolve(30,40);assert(Math.abs(a)<=9.5&&b<=18.5,'bounded roof garden');}
    for(const x of [-6.6,6.6])assert(distance(...resolve(x,0),x,0)>.35,'side glass blocks walking');
    assert(distance(...resolve(0,4.87),0,4.87)<.016,'front opening is unblocked');
    assert(s.tvScreen.isMesh && s.tvScreen.material===s.tvMaterial);
    assert.deepEqual(s.couchSeat,{x:-3.86,z:1.30,y:.47,yaw:Math.PI/2});
  } finally { s.dispose(); }
});
test('suite readiness requires surveyed roof part',()=>{const w=fakeWorld();w.tiles.get('-2_4').data.buildings[0].parts=[];assert(!suiteReady(w));assert.equal(suite(w),null);});
