import { Rescue } from '../../../projects/templates/open-world/rescue.js';
const r=Object.create(Rescue.prototype);const barrier=(x,z)=>Math.abs(x)<.3&&Math.abs(z)<2;
let slideHits=0;Object.assign(r,{from:{x:-3,z:0},to:{x:3,z:0},roll(x,z){if(barrier(x,z))slideHits++}});
for(let i=0;i<=60;i++){r.t=i/60;r.slide(1,1/60)}
let driveHits=0,checks=0;
const v=Object.create(Rescue.prototype);Object.assign(v,{t:0,kerb:{x:0,z:30},van:{x:0,z:0,yaw:0,v:5,path:[{x:0,z:30}]},w:{resolve(){checks++;return{moved:true}},bi:{inside(){checks++;return true}}},staff(){},next(){this.done=true}});
for(let i=0;i<240&&!v.done;i++){v.t=i/60;v.drive(1/60);if(Math.abs(v.van.z-10)<.3)driveHits++}
console.log({slideHits,driveHits,collisionQueries:checks,finalVan:v.van.z});
