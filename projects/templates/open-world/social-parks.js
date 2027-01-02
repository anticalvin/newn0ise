// Original fictional skate facilities on verified mapped park land. No claim
// that these are real skateparks. The mesh and wheel/walker contacts use the
// same metre-scale triangulated surface, including entry banks and bowl.
import * as THREE from 'three';
import {SURF} from './surface.js';
export const PARKS=Object.freeze({
 capetown:{tile:'1_5',area:1565150548,x:72,z:549,name:'Cape Bowl',rx:5.4,rz:4.2,rise:1.35,accent:0x2c777b},
 johannesburg:{tile:'0_-2',area:26513017,x:791,z:367,name:'Highveld Flow',rx:5.8,rz:3.8,rise:1.2,accent:0xa86b39},
 durban:{tile:'1_-1',area:70562699,x:50,z:320,name:'Coast Banks',rx:4.9,rz:4.4,rise:1.05,accent:0x34785d}
});
const W=11,D=9,STEP=.25,N=88,M=72,smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
function inside(p,x,z){let yes=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){const a=p[i]/10,b=p[i+1]/10,c=p[j]/10,d=p[j+1]/10;if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)yes=!yes;}return yes;}
export function parkSite(region,key,data,H,cls){
 const s=PARKS[region];if(!s||s.tile!==key)return null;const area=data.areas?.find(a=>a.k==='park'&&a.id===s.area);if(!area)return null;
 let lo=Infinity,hi=-Infinity;
 for(let i=-W-1;i<=W+1;i++)for(let j=-D-1;j<=D+1;j++){
  const x=s.x+i,z=s.z+j;if(!inside(area.p,x,z)||cls(x,z)!==SURF.GREEN)return null;
  const y=H(x,z);if(!Number.isFinite(y)||y<2.5)return null;lo=Math.min(lo,y);hi=Math.max(hi,y);
 }
 return hi-lo<2.8?{...s,lo,hi}:null;
}
export function buildSocialPark(s,H,ox=0,oz=0){
 // Build a genuinely level riding basin above the surveyed ground, blending
 // the long perimeter banks back to the original grade. No terrain hole.
 const gx=0,gz=0,mid=H(s.x,s.z);
 let residual=0;for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const x=-W+i*STEP,z=-D+j*STEP;residual=Math.max(residual,H(s.x+x,s.z+z)-mid-gx*x-gz*z);}
 const h=[],pos=[],col=[],ind=[],accent=new THREE.Color(s.accent),base=new THREE.Color(),paint=new THREE.Color(),world=(x,z)=>[x+s.x,z+s.z];
 const level=(x,z)=>{const r=Math.hypot(x/s.rx,z/s.rz),inner=smooth((r-.43)/.57),outer=1-smooth((r-1.06)/.53),lip=s.rise*inner*outer,edge=smooth(Math.min(W-Math.abs(x),D-Math.abs(z))/3.2),a=H(s.x+x,s.z+z),flat=mid+gx*x+gz*z+residual+.06;return a+(flat-a)*edge+lip*edge+.025;};
 for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const x=-W+i*STEP,z=-D+j*STEP,y=level(x,z),r=Math.hypot(x/s.rx,z/s.rz),k=.95+.05*Math.sin(i*41.9+j*17.3);h.push(y);pos.push(x+s.x,y,z+s.z);base.setHex(r<.92?0x999593:0xb5b0a6).multiplyScalar(k);if(Math.abs(r-1.02)<.035)base.lerp(accent,.88);if(Math.abs(x)>W-.42||Math.abs(z)>D-.42)base.lerp(accent,.8);col.push(base.r,base.g,base.b);}
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;ind.push(a,c,b,b,c,d);}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geometry.setIndex(ind);geometry.computeVertexNormals();geometry.computeBoundingSphere();
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.91,metalness:.025,side:THREE.DoubleSide}),mesh=new THREE.Mesh(geometry,material);mesh.name=s.name+' concrete bowl';mesh.receiveShadow=true;
 const sample=(X,Z)=>{const x=X-ox-s.x,z=Z-oz-s.z;if(x< -W||x>W||z< -D||z>D)return null;const fx=Math.min(N-1e-7,(x+W)/STEP),fz=Math.min(M-1e-7,(z+D)/STEP),i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,a=j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;let dx,dz,y;if(u+v<=1){dx=(h[b]-h[a])/STEP;dz=(h[c]-h[a])/STEP;y=h[a]+u*(h[b]-h[a])+v*(h[c]-h[a]);}else{dx=(h[d]-h[c])/STEP;dz=(h[d]-h[b])/STEP;y=h[d]+(1-u)*(h[c]-h[d])+(1-v)*(h[b]-h[d]);}const n=Math.hypot(dx,1,dz);return {y,normal:[-dx/n,1/n,-dz/n]};};
 // Coping arcs use actual sampled surface heights; non-solid grind geometry
 // shares the existing Room grind system. A gap at each end preserves entry.
 const railMat=new THREE.MeshStandardMaterial({color:0x636a70,roughness:.44,metalness:.72}),rails=[],meshes=[mesh],mats=[material,railMat];
 for(let r=0;r<2;r++){const pts=[],vec=[];for(let i=0;i<=28;i++){const a=(r*Math.PI+.24)+i*(Math.PI-.48)/28,x=s.x+s.rx*Math.cos(a),z=s.z+s.rz*Math.sin(a),y=sample(x+ox,z+oz).y+.055;pts.push([x+ox,z+oz,y]);vec.push(new THREE.Vector3(x,y,z));}const pipe=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vec),56,.045,8,false),railMat);pipe.name=s.name+' coping';pipe.castShadow=pipe.receiveShadow=true;meshes.push(pipe);rails.push({id:s.name+':coping:'+r,name:s.name+' coping',coping:true,pts});}
 // The perimeter meets terrain; small skirts hide any triangulated terrain gap.
 const sp=[],si=[];for(const path of [[[-W,-D],[W,-D]],[[W,-D],[W,D]],[[W,D],[-W,D]],[[-W,D],[-W,-D]]]){const [a,b]=path,L=Math.hypot(b[0]-a[0],b[1]-a[1]),count=Math.ceil(L/STEP);let prior=-1;for(let i=0;i<=count;i++){const t=i/count,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,y=sample(x+s.x+ox,z+s.z+oz)?.y??level(x,z),k=sp.length/3;sp.push(x+s.x,y,z+s.z,x+s.x,y-1.2,z+s.z);if(prior>=0)si.push(prior,prior+1,k,k,prior+1,k+1);prior=k;}}
 const skirtG=new THREE.BufferGeometry();skirtG.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));skirtG.setIndex(si);skirtG.computeVertexNormals();const skirtM=new THREE.MeshStandardMaterial({color:0x6c6862,roughness:.95,side:THREE.DoubleSide}),skirt=new THREE.Mesh(skirtG,skirtM);meshes.push(skirt);mats.push(skirtM);
 return {spec:s,meshes,mats,sample,rails,near(x,z,y,radius){return rails.filter(r=>r.pts.some(p=>Math.hypot(p[0]-x,p[1]-z)<=radius&&Math.abs(p[2]-y)<3));}};
}
export const PARK_HALF=[W,D];
