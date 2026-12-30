// Shared wheel-surface visual witness. Uses actual contact samples from the two
// existing driving controllers; never writes throttle, force or terrain state.
import * as THREE from 'three';
import { SandImprint, SandGrains } from './sand-imprint.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), lerp=(a,b,t)=>a+(b-a)*t;
const PROFILES=Object.freeze({
 Road:{dust:[.33,.34,.35],track:[.075,.068,.065],loose:0},
 Gravel:{dust:[.56,.47,.34],track:[.24,.20,.14],loose:1},
 Sand:{dust:[.76,.62,.43],track:[.40,.29,.19],loose:1.18},
 'Off-road':{dust:[.49,.40,.29],track:[.22,.18,.13],loose:.72},
 Water:{dust:[.63,.73,.77],track:[.22,.28,.30],loose:0},
});
export function wheelSurface(name){
 const s=String(name||'').toLowerCase();
 if(/water|river|sea/.test(s))return 'Water';
 if(/sand|beach|dune/.test(s))return 'Sand';
 if(/gravel|unpaved|fine_gravel|track/.test(s))return 'Gravel';
 if(/soil|dirt|grass|veld|ground|off-road|mud|forest|land/.test(s))return 'Off-road';
 return 'Road';
}
/** Per-wheel rates (not per-frame probabilities), bounded on every surface.
 * Clean tar at speed does not smoke; actual braking/slip or loose terrain does.
 */
export function wakeRates({surface='Road',speed=0,slip=0,wet=0,brake=0,load=1,grounded=true}={}){
 const kind=wheelSurface(surface),p=PROFILES[kind],v=Math.abs(speed),s=clamp(Math.abs(slip),0,2),w=clamp(wet,0,1),l=clamp(load,0,1.3),dry=Math.max(0,1-w*1.6);
 if(!grounded||l<.04||v<1.5)return{dust:0,spray:0,mark:0,kind};
 const skid=clamp(Math.max((s-.13)*1.8,brake>.65&&v>6?.55:0),0,1);
 const dust=kind==='Water'?0:p.loose?clamp((v-2)*1.30*p.loose+skid*9,0,32)*dry*l:skid>0.1?clamp(5+v*.5+skid*20,0,32)*skid*dry*l:0;
 const spray=kind==='Water'?clamp((v-1.5)*3,0,48)*l:v>4&&w>.17?clamp((v-3)*1.7*(w-.1),0,42)*l:0;
 const mark=kind==='Water'?0:kind==='Road'?skid*.62*(1-w*.35)*l:clamp((v-3)*.014+skid*.27,0,.40)*l*(1-w*.22);
 return {dust,spray,mark,kind};
}
const ids=new WeakMap();let nextId=1;
const idOf=car=>{let id=ids.get(car);if(!id){id='c'+nextId++;ids.set(car,id);}return id;};
const VERT=`
 attribute vec4 at,ink,shape;
 varying vec2 vP;varying vec4 vInk,vShape;
 #include <fog_pars_vertex>
 void main(){
  vP=position.xy;vInk=ink;vShape=shape;
  vec4 mvPosition=modelViewMatrix*vec4(at.xyz,1.);
  float c=cos(shape.x),s=sin(shape.x);
  mvPosition.xy+=mat2(c,s,-s,c)*vec2(position.x*at.w*shape.y,position.y*at.w);
  vInk.a*=smoothstep(.75,2.8,-mvPosition.z);
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
 }`;
const FRAG=`
 uniform vec3 uLight;varying vec2 vP;varying vec4 vInk,vShape;
 #include <fog_pars_fragment>
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){
  float wet=vShape.w,age=vShape.z;
  vec2 q=vP*2.8+vShape.x*6.+vec2(age*.8,-age*.3);
  float cloud=.58*n(q)+.29*n(q*2.4)+.13*n(q*5.);
  float ragged=length(vP+vec2(.12*sin(q.y),.11*cos(q.x)))+(cloud-.5)*.66;
  float soft=(1.-smoothstep(.17,1.02,ragged))*(.50+.50*cloud);
  float droplets=(1.-smoothstep(.15,.92,abs(vP.y)))*(1.-smoothstep(.25,1.,abs(vP.x)))*smoothstep(.25,.72,n(q*3.5))*.79;
  float a=mix(soft,droplets,wet)*vInk.a;if(a<.003)discard;
  vec3 rgb=vInk.rgb*uLight*mix(.72+cloud*.48,.80+cloud*.25,wet);
  gl_FragColor=vec4(rgb,a);
  #include <fog_fragment>
  #include <colorspace_fragment>
 }`;
export class WheelWake {
 constructor(scene,{particles=360,marks=1000,seed=17}={}){
  this.scene=scene;this.maxP=clamp(Math.floor(particles),32,900);this.maxM=clamp(Math.floor(marks),64,2400);this.seed=seed>>>0||1;this.p=Array.from({length:this.maxP},()=>({l:0}));this.m=Array.from({length:this.maxM},()=>({l:0,pts:[]}));this.track=new Map();this.i=0;this.j=0;this.time=0;this.totalDust=0;this.totalSpray=0;this.totalMarks=0;
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.instanceCount=0;
  this.at=new THREE.InstancedBufferAttribute(new Float32Array(this.maxP*4),4).setUsage(THREE.DynamicDrawUsage);this.ink=new THREE.InstancedBufferAttribute(new Float32Array(this.maxP*4),4).setUsage(THREE.DynamicDrawUsage);this.shape=new THREE.InstancedBufferAttribute(new Float32Array(this.maxP*4),4).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('at',this.at);g.setAttribute('ink',this.ink);g.setAttribute('shape',this.shape);
  const uniforms=THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{uLight:{value:new THREE.Vector3(1,1,1)}}]);this.u=uniforms;
  this.cloud=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms,vertexShader:VERT,fragmentShader:FRAG,transparent:true,depthWrite:false,depthTest:true,fog:true,toneMapped:false}));this.cloud.name='Contact wake / shared wheel dust and spray';this.cloud.frustumCulled=false;this.cloud.renderOrder=5;this.cloud.visible=false;scene.add(this.cloud);
  const mg=new THREE.BufferGeometry();this.pos=new THREE.BufferAttribute(new Float32Array(this.maxM*12),3).setUsage(THREE.DynamicDrawUsage);this.col=new THREE.BufferAttribute(new Float32Array(this.maxM*16),4).setUsage(THREE.DynamicDrawUsage);this.uv=new THREE.BufferAttribute(new Float32Array(this.maxM*8),2).setUsage(THREE.DynamicDrawUsage);
  const ix=[];for(let i=0;i<this.maxM;i++)ix.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);mg.setIndex(ix);mg.setAttribute('position',this.pos);mg.setAttribute('color',this.col);mg.setAttribute('uv',this.uv);mg.setDrawRange(0,0);
  const mm=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,fog:true});
  // Own material only: lateral soft tire edges and subtle rib texture. No global renderer patch.
  mm.onBeforeCompile=s=>{s.vertexShader='varying vec2 vWake;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvWake=uv;');s.fragmentShader='varying vec2 vWake;\n'+s.fragmentShader.replace('#include <dithering_fragment>','gl_FragColor.a *= smoothstep(0.,.20,vWake.x)*(1.-smoothstep(.80,1.,vWake.x))*(.82+.18*sin(vWake.y*35.));\n#include <dithering_fragment>');};mm.customProgramCacheKey=()=> 'wheelwake-contact-ribbon-v1';
  this.marks=new THREE.Mesh(mg,mm);this.marks.name='Contact wake / surface marks';this.marks.frustumCulled=false;this.marks.renderOrder=3;this.marks.visible=false;scene.add(this.marks);this.order=[];
 }
 rnd(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
 spawn(q,kind,wet,amount){
  const p=this.p[this.i++%this.maxP],r=()=>this.rnd()-.5,sp=Math.hypot(q.vx,q.vz),nx=sp>.1?q.vx/sp:Math.sin(q.yaw||0),nz=sp>.1?q.vz/sp:Math.cos(q.yaw||0),side=(q.side||1),W=wet?1:0;
  p.x=q.x+r()*.22;p.y=q.y+(W?.09:.14);p.z=q.z+r()*.22;
  p.vx=q.vx*(W?.18:.12)-nx*(W?1.8:.32)+nz*side*(W?1.3:.68)+r()*.8;
  p.vz=q.vz*(W?.18:.12)-nz*(W?1.8:.32)-nx*side*(W?1.3:.68)+r()*.8;
  p.vy=W?.85+this.rnd()*1.12+Math.min(sp*.065,1.5):.42+this.rnd()*.80+Math.min(sp*.028,.65);
  p.T=p.l=W?.46+this.rnd()*.49:1.5+this.rnd()*1.2;p.wet=W;p.a=clamp(amount,0,.65)*(W?.70+.3*this.rnd():.75+.3*this.rnd());
  p.color=W?PROFILES.Water.dust:PROFILES[kind].dust;p.r0=W?.11+this.rnd()*.10:.24+this.rnd()*.17;p.r1=W?.35+sp*.014+this.rnd()*.13:1.25+Math.min(2.2,sp*.065)+this.rnd()*.45;p.aspect=W?1.8+this.rnd()*.9:1.05+this.rnd()*.55;p.angle=r()*(W?.65:6.28);p.turn=r()*(W?.3:.65);
  if(W)this.totalSpray++;else this.totalDust++;
 }
 mark(rec,q,rates){
  if(!rec.point){rec.point={...q};rec.distance=0;return;}
  const p=rec.point,dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);
  if(d>.3+Math.abs(q.speed||0)*.13||d>4||Math.abs(q.y-p.y)>1.1){rec.point={...q};return;}
  if(d<.15)return;
  const k=this.m[this.j++%this.maxM],nx=-dz/d,nz=dx/d,width=clamp(q.width||.23,.12,.38)*.5;
  const corner=(v,side)=>{const x=nx*width*side,z=nz*width*side,n=v.normal||{x:0,y:1,z:0};return[v.x+x,v.y+.023-(n.y>.5?(n.x*x+n.z*z)/n.y:0),v.z+z];};
  k.pts=[corner(p,-1),corner(p,1),corner(q,1),corner(q,-1)];k.l=k.T=rates.kind==='Road'?32:16;k.a=rates.mark;k.color=PROFILES[rates.kind].track;k.distance=rec.distance||0;k.length=d;rec.distance=(rec.distance||0)+d;rec.point={...q};this.totalMarks++;
 }
 sample(key,q,dt){
  dt=clamp(dt,0,.10);let rec=this.track.get(key);if(!rec){rec={d:0,w:0,point:null,seen:this.time};this.track.set(key,rec);if(this.track.size>96)this.track.delete(this.track.keys().next().value);}
  rec.seen=this.time;
  if(!q||!q.grounded||![q.x,q.y,q.z,q.vx,q.vz,q.speed].every(Number.isFinite)){rec.point=null;rec.d=rec.w=0;this.imprint?.sample(key,null,this.time);this.grains?.sample(key,null,dt);return;}
  const rates=wakeRates(q);if(rates.kind==='Sand'&&!q.noMark){if(!this.imprint){this.imprint=new SandImprint(this.scene);this.grains=new SandGrains(this.scene);}this.imprint.sample(key,{...q,surface:'Sand'},this.time);this.grains.sample(key,{...q,surface:'Sand'},dt);rec.point=null;}else{this.imprint?.sample(key,null,this.time);this.grains?.sample(key,null,dt);if(rates.mark>.014&&!q.noMark)this.mark(rec,q,rates);else rec.point=null;}
  for(const [mode,field] of [['dust','d'],['spray','w']]){
   const rate=rates[mode];if(rate<.01){rec[field]=0;continue;}rec[field]=Math.min(4,rec[field]+rate*dt);
   while(rec[field]>=1){rec[field]--;const a=mode==='spray'?clamp(.18+Math.abs(q.speed)*.010,.18,.44):clamp(.23+Math.abs(q.speed)*.012+Math.abs(q.slip||0)*.11,.22,.60);this.spawn(q,rates.kind,mode==='spray',a);}
  }
 }
 tick(dt,{originX=0,originZ=0,camera=null,wind=0,light=[1,1,1]}={}){
  dt=clamp(dt,0,.1);this.time+=dt;this.u.uLight.value.set(...light);this.order.length=0;
  const cx=(camera?.position.x||0)+originX,cy=camera?.position.y||0,cz=(camera?.position.z||0)+originZ;
  for(const p of this.p){if(p.l<=0)continue;p.l-=dt;if(p.l<=0)continue;const k=Math.exp(-(p.wet?2.0:1.15)*dt);p.vx=(p.vx-wind*.5)*k+wind*.5;p.vz*=k;p.vy=p.vy*k-(p.wet?5.0:.08)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.angle+=p.turn*dt;
   p.sort=(p.x-cx)**2+(p.y-cy)**2+(p.z-cz)**2;this.order.push(p);}
  this.order.sort((a,b)=>b.sort-a.sort);
  let n=0;for(const p of this.order){const age=1-p.l/p.T,fade=Math.min(1,age*(p.wet?18:7))*(1-age)**(p.wet?1.7:1.22),size=lerp(p.r0,p.r1,Math.sqrt(age));this.at.setXYZW(n,p.x-originX,p.y,p.z-originZ,size);this.ink.setXYZW(n,...p.color,p.a*fade);this.shape.setXYZW(n,p.angle,p.aspect,age,p.wet);n++;}
  this.imprint?.tick({originX,originZ,camera,light});this.grains?.tick(dt,{originX,originZ,wind});
  this.cloud.geometry.instanceCount=n;this.cloud.visible=n>0;if(n){this.at.needsUpdate=this.ink.needsUpdate=this.shape.needsUpdate=true;}
  let marks=0;for(const m of this.m){if(m.l<=0)continue;m.l-=dt;if(m.l<=0)continue;const alpha=m.a*Math.min(1,m.l/6);for(let v=0;v<4;v++){const p=m.pts[v],o=marks*4+v;this.pos.setXYZ(o,p[0]-originX,p[1],p[2]-originZ);this.col.setXYZW(o,...m.color,alpha);this.uv.setXY(o,v===0||v===3?0:1,m.distance+(v>=2?m.length:0));}marks++;}
  this.marks.geometry.setDrawRange(0,marks*6);this.marks.visible=marks>0;if(marks){this.pos.needsUpdate=this.col.needsUpdate=this.uv.needsUpdate=true;}
  for(const [key,r] of this.track)if(this.time-r.seen>2)this.track.delete(key);
  this.stats={particles:n,marks,tracks:this.track.size,totalDust:this.totalDust,totalSpray:this.totalSpray,totalMarks:this.totalMarks,capacity:[this.maxP,this.maxM],sandTiles:this.imprint?.tiles.size||0,sandStamps:this.imprint?.totalStamps||0,sandGrains:this.grains?.count||0,totalGrains:this.grains?.total||0};
 }
 clear(){this.imprint?.clear();this.grains?.clear();for(const p of this.p)p.l=0;for(const m of this.m)m.l=0;this.track.clear();this.cloud.visible=false;this.cloud.geometry.instanceCount=0;this.marks.visible=false;this.marks.geometry.setDrawRange(0,0);}
 dispose(){this.imprint?.dispose();this.grains?.dispose();this.scene.remove(this.cloud,this.marks);for(const m of [this.cloud,this.marks]){m.geometry.dispose();m.material.dispose();}this.track.clear();}
}
const qv=new THREE.Vector3(),rot=new THREE.Quaternion(),normal=new THREE.Vector3();
export function rapierWheelWake(wake,car,app,dt,skid){
 if(!car?.wheelDef||!car.wp||!car.body)return;
 const v=car.body.linvel(),pos=car.body.translation(),r=car.body.rotation(),wet=app.weather?.wet||0,baseName=app.levelSurface;
 rot.set(r.x,r.y,r.z,r.w);
 car.wheelDef.forEach((d,i)=>{
  const s=car.wheelState[i],o=car.wp[i],key=idOf(car)+':'+i;if(!o.c||s.lost||s.fz<1){wake.sample(key,null,dt);return;}
  qv.set(d.pos[0],d.pos[1]-o.s-(o.rad||car.p.wr),d.pos[2]).applyQuaternion(rot).add(pos);
  if(s.sand)qv.set(s.sand.px,s.sand.py,s.sand.pz);
  const actual=baseName?(baseName==='grid'?'Road':baseName):app.surface?.()?.classify(qv.x,qv.z,qv.y)||'Road';
  const surface=s.sand?'Sand':wheelSurface(actual==='wet'?'Road':actual), water=baseName==='wet'?Math.max(.7,wet):wet;
  wake.sample(key,{x:qv.x,y:qv.y,z:qv.z,vx:v.x,vz:v.z,speed:car.speed,slip:Math.max(Math.abs(s.kappa||0),Math.abs(s.alpha||0),skid*.60),brake:car.input.hb>.3&&!d.front?1:car.braking?.55:0,grounded:true,load:clamp(s.fz/Math.max(100,(car.p.mass||1400)*9.81/car.wheelDef.length),.1,1.3),wet:water,surface,width:car.p.wwidth||.23,side:d.pos[0]>=0?1:-1,normal:{x:s.normal.x,y:s.normal.y,z:s.normal.z},noMark:!!s.sand},dt);
 });
}
export function streamedWheelWake(wake,car,w,wet,dt,{traffic=false,brake=false}={}){
 if(!car)return;const yaw=car.yaw||0,hx=Math.sin(yaw),hz=Math.cos(yaw),lx=Math.cos(yaw),lz=-Math.sin(yaw),speed=car.v??car.speed??0,lat=car.lat||0;
 const actual=car.mesh?.userData?.model?.wheels?.map(q=>({x:q.rest[0]*(car.mesh.scale?.x||1),z:q.rest[2]*(car.mesh.scale?.z||1)})),wb=car.cls?.wb||2.7,track=car.bike?.05:.74;
 const wheels=actual?.length?actual:car.bike?[{x:0,z:wb/2},{x:0,z:-wb/2}]:[-1,1].flatMap(s=>[{x:s*track,z:wb/2},{x:s*track,z:-wb/2}]);
 for(let i=0;i<wheels.length;i++){
  const d=wheels[i],key=idOf(car)+':'+i;if(car.air){wake.sample(key,null,dt);continue;}
  const x=car.x+lx*d.x+hx*d.z,z=car.z+lz*d.x+hz*d.z,y=w.groundAt(x,z,car.y),gy=car.y??y;if(!Number.isFinite(y)||Math.abs(y-gy)>.88){wake.sample(key,null,dt);continue;}
  const road=w.roadAt?.(x,z),edge=road?.edge,r=edge?.r||{},on=road&&road.d<(edge.cls?.w||10)/2+.25, ground=car.terrain==='Water'?'Water':w.wakeSurfaceAt?.(x,z)||(on?edge.c==='track'?'Gravel':wheelSurface(r.surface||'Road'):wheelSurface(w.surface?.nameAt?.(x,z)||'Off-road'));
  const eps=.35,nx=(w.groundAt(x-eps,z,gy)-w.groundAt(x+eps,z,gy))/(eps*2),nz=(w.groundAt(x,z-eps,gy)-w.groundAt(x,z+eps,gy))/(eps*2);normal.set(nx,1,nz).normalize();
  wake.sample(key,{x,y,z,vx:hx*speed+lx*lat,vz:hz*speed+lz*lat,speed,slip:car.slip||0,brake:brake||car.sliding>.4?1:car.aLong<-5?.65:0,grounded:true,load:traffic?.6:1,wet,surface:ground,width:car.bike?.10:.23,side:d.x>=0?1:-1,normal:{x:normal.x,y:normal.y,z:normal.z},heightAt:(wx,wz)=>w.groundAt(wx,wz,gy)},dt);
 }
}
