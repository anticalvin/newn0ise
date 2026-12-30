// Session-local sand response for rigid ground / streamed terrain. Native SandWorld
// remains authoritative where active; this is a bounded, signed visual relief field.
import * as THREE from 'three';
const SIZE=2,RES=48,STEP=SIZE/RES,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const vs=`varying vec2 vUv;varying vec3 vPos;
#include <fog_pars_vertex>
void main(){vUv=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.);vPos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`;
const fs=`uniform sampler2D field;uniform vec3 sun;uniform vec3 tint;varying vec2 vUv;varying vec3 vPos;
#include <fog_pars_fragment>
float f(vec2 p){return texture2D(field,p).r*2.-1.;}
void main(){vec2 e=vec2(1./48.,0.);float h=f(vUv);float a=texture2D(field,vUv).g;vec2 grad=vec2(f(vUv+e)-f(vUv-e),f(vUv+e.yx)-f(vUv-e.yx));
vec3 n=normalize(vec3(-grad.x*2.4,1.,-grad.y*2.4));float l=dot(n,normalize(sun))-normalize(sun).y;
float fine=fract(sin(dot(floor(vPos.xz*150.),vec2(17.2,79.3)))*43758.5);
float bright=.54+h*.34+l*.68+(fine-.5)*.07;
float opacity=clamp(a*.28+abs(h)*.72+length(grad)*.12,0.,.82);if(opacity<.012)discard;
gl_FragColor=vec4(tint*max(.15,bright),opacity);
#include <fog_fragment>
#include <colorspace_fragment>
}`;
export class SandImprint {
 constructor(scene,{tiles=96}={}){this.scene=scene;this.max=Math.max(8,Math.min(160,tiles|0));this.tiles=new Map();this.seq=0;this.totalStamps=0;this.dirty=new Set();this.prev=new Map();this.originX=0;this.originZ=0;this.sun={value:new THREE.Vector3(.4,.65,.45)};this.tint={value:new THREE.Vector3(.73,.55,.32)};this.geometry=new THREE.PlaneGeometry(SIZE,SIZE,8,8);this.geometry.rotateX(-Math.PI/2); // uv v grows toward -Z
 }
 tile(i,j,q){const key=i+','+j;let t=this.tiles.get(key);if(t){t.use=++this.seq;return t;}
 if(this.tiles.size>=this.max){const old=[...this.tiles.values()].reduce((a,b)=>a.use<b.use?a:b);this.remove(old);}
 const cell=new Float32Array(RES*RES),coverage=new Float32Array(RES*RES),data=new Uint8Array(RES*RES*4);for(let k=0;k<cell.length;k++){data[k*4]=128;data[k*4+3]=255;}
 const tex=new THREE.DataTexture(data,RES,RES);tex.magFilter=tex.minFilter=THREE.LinearFilter;tex.generateMipmaps=false;tex.needsUpdate=true;
 const geo=this.geometry.clone(),p=geo.attributes.position;const x=i*SIZE+SIZE/2,z=j*SIZE+SIZE/2,n=q.normal||{x:0,y:1,z:0},ny=Math.max(.3,n.y),ground=q.heightAt;
 for(let k=0;k<p.count;k++){const wx=x+p.getX(k),wz=z+p.getZ(k);let y=ground?.(wx,wz);if(!Number.isFinite(y))y=q.y-(n.x*(wx-q.x)+n.z*(wz-q.z))/ny;p.setY(k,y-q.y+.016);}
 p.needsUpdate=true;geo.computeBoundingSphere();const uniforms=THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{field:{value:tex}}]);uniforms.field.value=tex;uniforms.sun=this.sun;uniforms.tint=this.tint;
 const mat=new THREE.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader:fs,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,fog:true});const mesh=new THREE.Mesh(geo,mat);mesh.name='Sand response tile';mesh.position.set(x-this.originX,q.y,z-this.originZ);mesh.renderOrder=2;this.scene.add(mesh);
 t={key,i,j,x,z,cell,coverage,data,tex,mesh,use:++this.seq};this.tiles.set(key,t);return t;
 }
 remove(t){this.tiles.delete(t.key);this.dirty.delete(t);this.scene.remove(t.mesh);t.mesh.geometry.dispose();t.mesh.material.dispose();t.tex.dispose();}
 stamp(q,tx,tz){const width=clamp(q.width||.23,.14,.4),long=.15+Math.min(.09,Math.abs(q.slip||0)*.05),side=width*.68,rad=Math.max(side,long)*1.65,strength=clamp((q.load||1)*(.15+Math.abs(q.slip||0)*.06),.03,.34);let wrote=false;
 for(let i=Math.floor((q.x-rad)/SIZE);i<=Math.floor((q.x+rad)/SIZE);i++)for(let j=Math.floor((q.z-rad)/SIZE);j<=Math.floor((q.z+rad)/SIZE);j++){
  const t=this.tile(i,j,q);const bx=i*SIZE,bz=j*SIZE;for(let x=Math.max(0,Math.floor((q.x-rad-bx)/STEP));x<Math.min(RES,Math.ceil((q.x+rad-bx)/STEP));x++)for(let z=Math.max(0,Math.floor((q.z-rad-bz)/STEP));z<Math.min(RES,Math.ceil((q.z+rad-bz)/STEP));z++){
   const dx=bx+(x+.5)*STEP-q.x,dz=bz+(z+.5)*STEP-q.z,along=(dx*tx+dz*tz)/long,across=(dx*tz-dz*tx)/side;if(Math.abs(along)>1||Math.abs(across)>1.6)continue;
   const taper=(1-along*along),groove=Math.max(0,1-across*across),ridge=Math.exp(-((Math.abs(across)-1.14)**2)/.06)*.38;const at=(RES-1-z)*RES+x,imp=(ridge-groove)*taper*strength;
   t.cell[at]=clamp(t.cell[at]+imp,-.86,.52);t.coverage[at]=clamp(t.coverage[at]+Math.abs(imp)*1.1,0,1);this.dirty.add(t);wrote=true;
  }
 }
 if(wrote)this.totalStamps++;
 }
 sample(key,q,time){if(!q||q.noMark||q.surface!=='Sand'||!q.grounded||Math.abs(q.speed)<1.1||q.wet>.68){this.prev.delete(key);return;}
 const p=this.prev.get(key);this.prev.set(key,{...q,time});if(this.prev.size>96)this.prev.delete(this.prev.keys().next().value);if(!p||time-p.time>.20)return;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d<.025||d>3.5||Math.abs(q.y-p.y)>.75)return;
 const n=Math.min(25,Math.ceil(d/.09));for(let k=1;k<=n;k++){const a=k/n;this.stamp({...q,x:p.x+dx*a,z:p.z+dz*a,y:p.y+(q.y-p.y)*a,load:(q.load||1)*Math.min(1,d/(n*.09))},dx/d,dz/d);}
 }
 tick({originX=0,originZ=0,camera,sun,light=[1,1,1]}={}){this.originX=originX;this.originZ=originZ;if(sun?.isVector3)this.sun.value.copy(sun);this.tint.value.set(.73*light[0],.55*light[1],.32*light[2]);for(const t of this.tiles.values()){t.mesh.position.x=t.x-originX;t.mesh.position.z=t.z-originZ;t.mesh.visible=!camera||Math.hypot(t.mesh.position.x-camera.position.x,t.mesh.position.z-camera.position.z)<95;}
 for(const t of this.dirty){for(let i=0;i<t.cell.length;i++){t.data[i*4]=Math.round((t.cell[i]*.5+.5)*255);t.data[i*4+1]=Math.round(t.coverage[i]*255);}t.tex.needsUpdate=true;}this.dirty.clear();}
 height(x,z){const t=this.tiles.get(Math.floor(x/SIZE)+','+Math.floor(z/SIZE));if(!t)return 0;const ix=clamp(Math.floor((x-t.i*SIZE)/STEP),0,RES-1),iz=clamp(Math.floor((z-t.j*SIZE)/STEP),0,RES-1);return t.cell[(RES-1-iz)*RES+ix]*.075;}
 clear(){for(const t of [...this.tiles.values()])this.remove(t);this.prev.clear();}
 dispose(){this.clear();this.geometry.dispose();}
}

// Individual near-contact grains, not mass-bearing particles. Separate from the
// broad WheelWake plume; bounded and settled against a local ground plane.
const gv=`attribute float grainAge;varying float vA;varying float vTone;
#include <fog_pars_vertex>
void main(){vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;gl_PointSize=clamp(360./max(1.,-mvPosition.z)*.032,1.,4.);vA=grainAge;vTone=fract(sin(dot(position.xz,vec2(17.,91.)))*4511.);
#include <fog_vertex>
}`;
const gf=`varying float vA;varying float vTone;
#include <fog_pars_fragment>
void main(){float r=length(gl_PointCoord-.5);if(r>.5||vA<=0.)discard;gl_FragColor=vec4(mix(vec3(.45,.29,.13),vec3(.87,.66,.39),vTone),vA*(1.-smoothstep(.2,.5,r)));
#include <fog_fragment>
#include <colorspace_fragment>
}`;
export class SandGrains {
 constructor(scene,max=4096){this.scene=scene;this.max=max;this.p=Array.from({length:max},()=>({life:0}));this.head=0;this.total=0;this.count=0;this.rng=33412;this.carry=new Map();const g=new THREE.BufferGeometry();this.pos=new THREE.BufferAttribute(new Float32Array(max*3),3).setUsage(THREE.DynamicDrawUsage);this.alpha=new THREE.BufferAttribute(new Float32Array(max),1).setUsage(THREE.DynamicDrawUsage);g.setAttribute('position',this.pos);g.setAttribute('grainAge',this.alpha);g.setDrawRange(0,0);this.mesh=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:THREE.UniformsUtils.clone(THREE.UniformsLib.fog),vertexShader:gv,fragmentShader:gf,transparent:true,depthWrite:false,fog:true}));this.mesh.name='Contact sand / individual grains';this.mesh.frustumCulled=false;scene.add(this.mesh);}
 random(){this.rng=(Math.imul(this.rng,1664525)+1013904223)>>>0;return this.rng/4294967296;}
 sample(key,q,dt){if(!q||q.noMark||q.surface!=='Sand'||!q.grounded||Math.abs(q.speed)<2||q.wet>.5){this.carry.delete(key);return;}
 const rate=clamp(Math.abs(q.speed)*15+Math.abs(q.slip||0)*95,0,380)*(1-q.wet*1.6);let n=(this.carry.get(key)||0)+rate*Math.min(dt,.1),r=()=>this.random();this.carry.set(key,n%1);if(this.carry.size>96)this.carry.delete(this.carry.keys().next().value);
 for(let k=0;k<Math.floor(n);k++){const p=this.p[this.head++%this.max],a=r()*Math.PI*2,s=.5+r()*1.9;Object.assign(p,{x:q.x+(r()-.5)*.22,y:q.y+.035+r()*.04,z:q.z+(r()-.5)*.22,vx:q.vx*.15+Math.cos(a)*s,vz:q.vz*.15+Math.sin(a)*s,vy:.6+r()*1.8,ground:q.y,life:.65+r()*.67});this.total++;}
 }
 tick(dt,{originX=0,originZ=0,wind=0}={}){let n=0;dt=clamp(dt,0,.1);for(const p of this.p){if(p.life<=0)continue;p.life-=dt;if(p.life<=0)continue;p.vy-=9.81*dt;p.vx+=(wind*.25-p.vx*.85)*dt;p.vz-=p.vz*.85*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<p.ground+.02){if(p.vy<-.7){p.y=p.ground+.02;p.vy*=-.22;p.vx*=.5;p.vz*=.5;}else{p.life=0;continue;}}this.pos.setXYZ(n,p.x-originX,p.y,p.z-originZ);this.alpha.setX(n,Math.min(.9,p.life*3));n++;}this.count=n;this.mesh.geometry.setDrawRange(0,n);if(n)this.pos.needsUpdate=this.alpha.needsUpdate=true;}
 clear(){for(const p of this.p)p.life=0;this.carry.clear();this.count=0;this.mesh.geometry.setDrawRange(0,0);}
 dispose(){this.scene.remove(this.mesh);this.mesh.geometry.dispose();this.mesh.material.dispose();this.clear();}
}
