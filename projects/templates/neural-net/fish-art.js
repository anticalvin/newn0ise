// All fish face +Z with their bellies upright. Ordinary scenery uses bounded
// instances, never the physics/playable avatar rig or a flattened fishbone item.
import * as THREE from 'three';
import { cel, Bake, C } from './paint.js';
const TAU=Math.PI*2, colors=['#d1ab6a','#bd7347','#709d99','#9fa3bc'];
export const AMBIENT_SPECIES=Object.freeze(['koi','clownfish','bluetang']);
// For the old aquarium and Held Moon (which build synchronously), an authored
// finned fish. Guessed orientation never drives movement: +Z is explicitly head.
export function moonFishGeometry(palette=0){
 const b=new Bake(),base=colors[palette%colors.length],n=16;
 const section=[[-.39,.026,.055],[-.28,.068,.10],[-.12,.115,.165],[.04,.139,.19],[.23,.112,.157],[.37,.065,.10],[.46,.012,.035]];
 const p=[],uv=[],idx=[];
 for(const [z,rx,ry] of section)for(let j=0;j<n;j++){const a=j/n*TAU;p.push(Math.cos(a)*rx,Math.sin(a)*ry,z);uv.push((z+.5),j/n);}
 for(let i=0;i<section.length-1;i++)for(let j=0;j<n;j++){const a=i*n+j,c=i*n+(j+1)%n;idx.push(a,c,a+n,c,c+n,a+n);}
 idx.push(...Array.from({length:n-2},(_,j)=>[0,j+2,j+1]).flat());const end=(section.length-1)*n;idx.push(...Array.from({length:n-2},(_,j)=>[end,end+j+1,end+j+2]).flat());
 const body=new THREE.BufferGeometry();body.setAttribute('position',new THREE.Float32BufferAttribute(p,3));body.setIndex(idx);body.computeVertexNormals();
 b.add(body,base,{low:'#e2c8a0',flat:false});
 const fin=(verts,col)=>{
   const g=new THREE.BufferGeometry(),v=verts.flat();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();b.add(g,col,{low:base,flat:false});
 };
 // Tail is a two-lobed, slightly cambered fork with a real trailing edge.
 fin([[0,0,-.37],[.031,.24,-.61],[0,.047,-.54], [0,0,-.37],[0,.047,-.54],[-.031,-.21,-.60],[0,0,-.37],[-.031,-.21,-.60],[0,-.015,-.47]],base);
 fin([[0,.13,-.20],[0,.32,-.06],[0,.30,.10],[0,.13,-.20],[0,.30,.10],[0,.18,.16]],base);
 fin([[0,-.09,-.30],[0,-.24,-.21],[0,-.10,-.03]],base);
 for(const s of [-1,1]){
   fin([[s*.105,-.035,.18],[s*.205,-.17,-.05],[s*.085,-.08,-.19]],'#af926d');
   b.ball(.032,'#d8c79c',{at:[s*.096,.055,.292],scale:[.36,1,1],n:10,m:8});
   b.ball(.017,'#111e22',{at:[s*.109,.055,.301],scale:[.45,1,1],n:10,m:8});
 }
 const m=new THREE.MeshBasicMaterial(),g=b.mesh(m,{cast:false,receive:false}).geometry;m.dispose();return g;
}
export function fishMaterial(sky){
 const m=cel({vertex:true,side:THREE.DoubleSide,brush:.035,glow:.06},sky),old=m.onBeforeCompile,key=m.customProgramCacheKey;
 m.onBeforeCompile=s=>{old(s);s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float phase=0.;
   #ifdef USE_INSTANCING
   phase=instanceMatrix[3].x*.73+instanceMatrix[3].z*.47;
   #endif
   float tail=clamp((.23-transformed.z)/.88,0.,1.);
   transformed.x+=sin(nnTime*5.2+transformed.z*5.8+phase)*tail*tail*.10;`);
 // nnTime is provided by cel() to fragment stages; declare it for vertex too.
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float nnTime;');};
 m.customProgramCacheKey=()=>key()+'|fish-tail';return m;
}
// Derivative of each route, not the old arbitrary angle. Circular direction
// and aquarium turning points remain continuous and never flip backwards.
export function fishPose(f,t,mode='orbit'){
 if(mode==='lanes'){
   const d=f.dir||1,z=((f.phase*24+t*f.speed)%150+150)%150-75;
   const x=f.dir*(12+f.r*.9)+Math.sin(t*.30+f.phase)*.5,y=.6+f.y+Math.sin(t*.4+f.phase)*.3;
   return {p:[x,y,d*z],yaw:Math.atan2(Math.cos(t*.30+f.phase)*.15,d*f.speed),pitch:0};
 }
 const a=f.phase+t*f.speed,rx=f.r,rz=f.rz??rx,sign=Math.sign(f.speed)||1,z0=f.z||0,x0=f.x||0,y=f.y+Math.sin(a*1.4)*f.bob;
 return {p:[x0+Math.cos(a)*rx,y,z0+Math.sin(a)*rz],yaw:Math.atan2(-Math.sin(a)*rx*sign,Math.cos(a)*rz*sign),pitch:-Math.atan2(Math.cos(a*1.4)*f.bob*1.4*f.speed,Math.max(.01,Math.hypot(Math.sin(a)*rx*f.speed,Math.cos(a)*rz*f.speed)))};
}
export function instanceFish(scene,sky,geometry,defs,mode){
 const material=fishMaterial(sky),q=new THREE.InstancedMesh(geometry,material,defs.length),o=new THREE.Object3D();q.frustumCulled=false;q.name='upright swimming fish';scene.add(q);
 const update=(t)=>{for(const [i,f] of defs.entries()){const a=fishPose(f,t,mode);o.position.set(...a.p);o.rotation.set(a.pitch,a.yaw,.04*Math.sin(t*2.0+f.phase),'YXZ');o.scale.setScalar(f.scale);o.updateMatrix();q.setMatrixAt(i,o.matrix);}q.instanceMatrix.needsUpdate=true;};
 update(0);return {q,material,update,dispose(){q.dispose();material.dispose();}};
}
