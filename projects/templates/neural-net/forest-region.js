// THE GREEN DISTANCE: deterministic, recyclable local forest coordinates. The
// real open-world Car calls this terrain/road/collision contract unchanged.
import {Car} from '../open-world/vehicle.js';

export const CHUNK=72, WINDOW=3, WIDTH=72, ROAD_HALF=5.3;
const MAX_Z=36e6; // bounded safe coordinate range, hundreds of thousands of chunks
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t;
function rand(i,j,k=0){let n=(Math.imul(i|0,0x9e3779b1)^Math.imul(j|0,0x85ebca77)^Math.imul(k|0,0xc2b2ae3d))>>>0;n^=n>>>16;n=Math.imul(n,0x7feb352d);n^=n>>>15;n=Math.imul(n,0x846ca68b);n^=n>>>16;return(n>>>0)/4294967296;}
export function forestCentre(z){return 7.0*Math.sin(z*.008)+3.7*Math.sin(z*.017+1.4)-3.7*Math.sin(1.4);}
export function forestHeading(z){return Math.atan(7*.008*Math.cos(z*.008)+3.7*.017*Math.cos(z*.017+1.4));}
export function forestGround(x,z){const d=Math.abs(x-forestCentre(z)),out=clamp((d-ROAD_HALF-1.1)/48,0,1);
 return .62+.22*Math.sin(z*.013)+.12*Math.sin(z*.034+1.2)+out*out*(1.8+.85*Math.sin(x*.17+z*.016)+.50*Math.cos(z*.052))+Math.min(d,ROAD_HALF)*-.005;}
export const chunkAt=z=>Math.floor(z/CHUNK);
export function forestChunk(index){
 if(!Number.isSafeInteger(index)||Math.abs(index)>MAX_Z/CHUNK+WINDOW+2)throw Error('Forest coordinate out of bounds');
 const start=index*CHUNK,trees=[],plants=[],stones=[],props=[];
 // Jittered cells prevent repeating rows; only the actual clear strip is reserved.
 // Species and height variation are functions of absolute coordinates, not approach order.
 for(let ix=-15;ix<=15;ix++)for(let iz=0;iz<17;iz++){
  const tag=ix*19+iz,x=ix*4.65+(rand(index,tag,1)-.5)*3.9,z=start+(iz+.5)*CHUNK/17+(rand(index,tag,2)-.5)*3.3;
  const gap= Math.abs(x-forestCentre(z));if(gap<9.0||Math.abs(x)>WIDTH-2)continue;
  const density=.78+.16*Math.sin(index*.71+ix*.14);if(rand(index,tag,3)>density)continue;
  const species=rand(index,tag,4)<.70?0:rand(index,tag,5)<.7?1:2,h=7.8+rand(index,tag,6)*9.5,rad=.21+rand(index,tag,7)*.26;
  trees.push({x,z,y:forestGround(x,z),h,rad,species,crown:1.65+rand(index,tag,8)*1.8,yaw:rand(index,tag,9)*Math.PI*2,tint:rand(index,tag,10)});
 }
 for(let j=0;j<110;j++){
  const z=start+rand(index,j,11)*CHUNK,s=rand(index,j,12)<.5?-1:1,x=forestCentre(z)+s*(5.8+rand(index,j,13)*37);
  const d=Math.abs(x-forestCentre(z));if(d<6.1||d<9.2&&Math.abs(z%24)<2.4)continue;
  plants.push({x,z,y:forestGround(x,z),scale:.55+rand(index,j,14)*1.35,yaw:rand(index,j,15)*Math.PI*2,tint:rand(index,j,16)});
 }
 for(let j=0;j<13;j++){
  const z=start+rand(index,j,17)*CHUNK,s=rand(index,j,18)<.5?-1:1,x=forestCentre(z)+s*(11.5+rand(index,j,19)*38),r=.35+rand(index,j,20)*.63;
  stones.push({x,z,y:forestGround(x,z),r,yaw:rand(index,j,21)*Math.PI*2});
 }
 // Mixed fern/grass colonies and occasional discarded logs, signs and rest
 // benches. Sparse longitudinal beats break up the plantation rhythm. Solid
 // roadside props use the very same bounded collision bin as the trees.
 for(let j=0;j<64;j++){
  const z=start+rand(index,j,31)*CHUNK,s=rand(index,j,32)<.5?-1:1,x=forestCentre(z)+s*(9.5+rand(index,j,33)*23);
  plants.push({x,z,y:forestGround(x,z),scale:.42+rand(index,j,34)*.95,yaw:rand(index,j,35)*Math.PI*2,tint:rand(index,j,36)});
 }
 for(let j=0;j<130;j++){
  const z=start+rand(index,j,51)*CHUNK,s=rand(index,j,52)<.5?-1:1,x=forestCentre(z)+s*(8.2+rand(index,j,53)*2.2);
  plants.push({x,z,y:forestGround(x,z),scale:.55+rand(index,j,54)*.72,yaw:rand(index,j,55)*Math.PI*2,tint:rand(index,j,56),verge:true});
 }
 const kinds=['treestump','woodlog','tree_dead_medium','tree_dead_large','bench','sign_1'];
 for(let j=0;j<9;j++){
  const z=start+5+rand(index,j,41)*(CHUNK-10),s=rand(index,j,42)<.5?-1:1,x=forestCentre(z)+s*(10.2+rand(index,j,43)*9),id=kinds[Math.floor(rand(index,j,44)*kinds.length)];
  const r=id==='woodlog'?1.4:id==='bench'?.85:id==='sign_1'?.38:id.startsWith('tree_dead')?.65:.55;
  if([...trees,...stones,...props].some(t=>Math.hypot(t.x-x,t.z-z)<(t.rad||t.r)+r+1.1))continue;
  props.push({id,x,z,y:forestGround(x,z),r,yaw:forestHeading(z)+s*Math.PI/2,tint:rand(index,j,45)});
 }
 const bins=new Map();for(const t of [...trees,...stones,...props]){const k=Math.floor(t.x/6)+','+Math.floor((t.z-start)/6);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(t);}
 return {index,start,trees,plants,stones,props,bins};
}
export class ForestRegion {
 constructor(){this.cache=new Map();this.generated=0;this.impacts=0;this.boost=.72;this.gripMul=.96;this.surface={nameAt:()=> 'forest'};this.roadEdge={cls:{w:ROAD_HALF*2},c:'road',r:{surface:'asphalt'}};}
 chunk(index){let a=this.cache.get(index);if(a){this.cache.delete(index);this.cache.set(index,a);return a;}a=forestChunk(index);this.cache.set(index,a);this.generated++;while(this.cache.size>WINDOW*2+5)this.cache.delete(this.cache.keys().next().value);return a;}
 groundAt(x,z){return forestGround(x,z);}
 roadAt(x,z){return {d:Math.abs(x-forestCentre(z)),edge:this.roadEdge};}
 onImpact(){this.impacts++;}
 resolve(x,z,rad){
  const ox=x,oz=z; x=clamp(x,-WIDTH+rad,WIDTH-rad);z=clamp(z,-MAX_Z+rad,MAX_Z-rad);
  for(let pass=0;pass<2;pass++){
   const idx=chunkAt(z);
   for(let i=idx-1;i<=idx+1;i++){const a=this.chunk(i),gx=Math.floor(x/6),gz=Math.floor((z-a.start)/6);for(let j=gx-1;j<=gx+1;j++)for(let k=gz-1;k<=gz+1;k++)for(const t of a.bins.get(j+','+k)||[]){
    if(Math.abs(t.z-z)>rad+(t.rad||t.r)+.1||Math.abs(t.x-x)>rad+(t.rad||t.r)+.1)continue;
    const rr=rad+(t.rad||t.r),dx=x-t.x,dz=z-t.z,dist=Math.hypot(dx,dz);if(dist>=rr)continue;
    if(dist<1e-7){x+=rr;continue;}x=t.x+dx/dist*(rr+.001);z=t.z+dz/dist*(rr+.001);
   }}
  }
  x=clamp(x,-WIDTH+rad,WIDTH-rad);z=clamp(z,-MAX_Z+rad,MAX_Z-rad);return{x,z,moved:Math.abs(x-ox)+Math.abs(z-oz)>1e-5};
 }
 safeDoor(x,z,yaw){
  const centre=forestCentre(z),d=x-centre;if(Math.abs(d)>13)return null;
  // Clear shoulder reserved from tree/stone generation; never a door inside a tree.
  const side=d<-.4?-1:d>.4?1:Math.sin(yaw)>.1?-1:1, dz=Math.cos(yaw)>=0?2.7:-2.7, qz=z+dz,qx=forestCentre(qz)+side*7.25;
  if(Math.hypot(qx-x,qz-z)>13||this.resolve(qx,qz,.95).moved)return null;
  return{x:qx,z:qz,y:this.groundAt(qx,qz),yaw:Math.atan2(x-qx,z-qz)};
 }
}
export function validForestSnapshot(s){return s?.version===1&&[s.x,s.z,s.yaw,s.distance].every(Number.isFinite)&&Math.abs(s.x)<WIDTH&&Math.abs(s.z)<MAX_Z&&s.distance>=0;}
export class ForestJourney {
 constructor({car=new Car({physicsOnly:true}),snapshot=null}={}){
  this.region=new ForestRegion();this.car=car;this.distance=0;this.still=0;this.door=null;this.acc=0;
  // Physics-only and visual tests use the exact same class/profile as open-world.
  if(car.root)car.setHue(.49);
  if(validForestSnapshot(snapshot)){this.car.x=snapshot.x;this.car.z=snapshot.z;this.car.yaw=snapshot.yaw;this.distance=snapshot.distance;}
  else{this.car.x=forestCentre(0);this.car.z=0;this.car.yaw=forestHeading(0);}
  this.car.y=this.region.groundAt(this.car.x,this.car.z);this.car.speed=0;this.car.lat=0;this.car.rest((x,z)=>this.region.groundAt(x,z));
 }
 tick(dt,throttle=0,steer=0,brake=false){
  // Same open-world Car.update, substepped at 60Hz. No replacement driving logic.
  const c=this.car,w=this.region;this.acc+=clamp(dt,0,.12);let steps=0;
  while(this.acc>=1/60&&steps++<8){this.acc-=1/60;const x=c.x,z=c.z;c.update(1/60,clamp(throttle,-1,1),clamp(steer,-1,1),!!brake,w);
   this.distance+=Math.hypot(c.x-x,c.z-z);
   if(Math.abs(c.speed)<.25&&Math.abs(c.lat)<.20&&!c.air&&Math.abs(throttle)<.045&&this.distance>=18){this.still+=1/60;if(this.still>1.35&&!this.door)this.door=w.safeDoor(c.x,c.z,c.yaw);if(this.door){c.speed=0;c.lat=0;c.vy=0;}}
   else {this.still=0;this.door=null;}
  }
  if(Math.abs(throttle)>.045||Math.abs(c.speed)>.45||Math.abs(c.lat)>.35){this.door=null;this.still=0;}
 }
 snapshot(){const c=this.car;return{version:1,x:c.x,z:c.z,yaw:c.yaw,distance:this.distance};}
 canEnter(){const c=this.car,d=this.door;return !!d&&this.still>1.35&&Math.abs(c.speed)<.25&&Math.abs(c.lat)<.20&&!c.air&&Math.hypot(c.x-d.x,c.z-d.z)<13;}
 recover(){const c=this.car;c.x=forestCentre(c.z);c.y=this.region.groundAt(c.x,c.z);c.yaw=forestHeading(c.z);c.speed=0;c.lat=0;c.air=false;c.vy=0;c.spin=0;c.steer=0;c.strIn=0;c.rest((x,z)=>this.region.groundAt(x,z));this.door=null;this.still=0;}
}
