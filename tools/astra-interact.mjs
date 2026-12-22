import assert from 'node:assert/strict';
globalThis.document={baseURI:'http://localhost/'};
const {GeoWorld}=await import('../projects/templates/open-world/manager.js');
const doors=[];
const w={play:{},tour:{},home:true,street(){this.home=false},walker:{x:1,z:0},launch:{root:{}},bi:{resolve:()=>({})},groundAt:()=>0,
 car:{root:{visible:true},x:0,y:0,z:0,yaw:0,mesh:{scale:{x:1,z:1},userData:{model:{anchors:{exitD:[1,0,0],seat:[0,0,0]},setDoor:(i,on)=>doors.push([i,on])}}}},
 brawl:{holster(){}},a:{cam:{dist:4}}};
const use=()=>GeoWorld.prototype.interact.call(w);
assert.ok(use().ok && !w.home);
assert.ok(use().ok && w.driving);
assert.equal(doors.length,1);
assert.equal(use().ok,false);
w.boarding=null;
assert.ok(use().ok && !w.driving);
assert.equal(doors.length,2);
