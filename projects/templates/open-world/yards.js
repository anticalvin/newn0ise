import * as THREE from 'three';
import { pierce } from './ground.js';
import {roadIndex} from './roads.js';
import {leafy} from './leafy.js';

const timber=0x695142, chalk=0xeee9dc, iron=0x3f494c;
const material=pierce(new THREE.MeshStandardMaterial({roughness:.86}));
const cottages=[0xc5d8cf,0xe7ad9b,0xe5cf9c,0xe9daca,0x9cbdca,0xecc3c6];
const coast=[0xf1eee5,0xe9e5d9,0xd6dedb,0xc7c2b7,0xe4e5df];

// Infer a street-facing wall from each footprint, never change the source tile.
export function frontages(tile,cape){
  const fronts=new Map(),index=roadIndex(tile);
  for(const b of tile.buildings){
    const east=tile.tx*1000+b.p[0]/10,south=tile.tz*1000+b.p[1]/10;
    const wood=cape&&east>250&&east<3100&&south>4500&&south<6400;
    const beach=cape&&south< -4800&&east>0&&east<7900;
    if(b.h>10||b.h<2.7||b.mh||(!/^(house|detached|bungalow|terrace|semidetached_house|villa|residential)$/.test(b.k)&&!(b.k==='yes'&&(wood||beach))))continue;
    const walls=[],p=b.p;
    let area=0;
    for(let i=0;i<p.length;i+=2){
      const j=(i+2)%p.length;
      area+=(p[i]*p[j+1]-p[i+1]*p[j])/200;
    }
    if(Math.abs(area)<26||Math.abs(area)>470)continue;
    let best=Infinity,front;
    for(let i=0;i<p.length;i+=2){
      const j=(i+2)%p.length,dx=(p[j]-p[i])/10,dz=(p[j+1]-p[i+1])/10;
      const len=Math.hypot(dx,dz);
      if(len<3.1)continue;
      const x=(p[i]+p[j])/20,z=(p[i+1]+p[j+1])/20;
      const nx=dz*Math.sign(area)/len,nz=-dx*Math.sign(area)/len;
      const wall={i:i/2,x,z,nx,nz,len,sign:Math.sign(area)};
      walls.push(wall);
      const distance=index.outward(x,z,nx,nz);
      if(distance<best){best=distance;front=wall;}
    }
    if(!front)continue;
    const rear=walls.filter(a=>a.nx*front.nx+a.nz*front.nz<-.82)
      .sort((a,b)=>b.len-a.len)[0];
    fronts.set(b.id,{front,rear,wood,beach,paint:(wood?cottages:beach?coast:[])[b.id%(wood?cottages.length:coast.length)]});
  }
  return {fronts,index,ways:ways(tile,index,fronts)};
}
// Every other building has a front too: the wall that looks on to the nearest street. A tower drawn in parts has one door,
// in the part that stands there. id -> {part, i, f}: which ring, which wall of it, and where the door is.
export function ways(tile,index,fronts=new Map()){
  const out=new Map(),inside=(p,x,z)=>{let on=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])on=!on;return on;};
  for(const b of tile.buildings){
    if(fronts.has(b.id)||b.deck||b.post)continue;
    const rings=b.parts?.length?b.parts.filter(q=>!(q.mh>0)).map(q=>q.p):b.mh>0?[]:[b.p];let top=Infinity,best=null;
    for(const p of rings){
      let area=0;for(let i=0;i<p.length;i+=2){const j=(i+2)%p.length;area+=(p[i]*p[j+1]-p[i+1]*p[j])/200;}if(Math.abs(area)<9)continue;
      for(let i=0;i<p.length;i+=2){
        const j=(i+2)%p.length,dx=(p[j]-p[i])/10,dz=(p[j+1]-p[i+1])/10,len=Math.hypot(dx,dz);if(len<2.4)continue;
        const s=Math.sign(area),nx=dz*s/len,nz=-dx*s/len,x=(p[i]+p[j])/20,z=(p[i+1]+p[j+1])/20;
        if(rings.length>1&&rings.some(q=>q!==p&&inside(q,(x+nx*.8)*10,(z+nz*.8)*10)))continue;
        const score=index.outward(x,z,nx,nz)-Math.min(5,len*.22);if(!(score<top))continue;top=score;
        const bays=Math.max(1,Math.round(len/2.95)),t=(Math.floor(bays/2)+.5)/bays;
        best={part:p,i:i/2,f:{x:p[i]/10+dx*t,z:p[i+1]/10+dz*t,nx,nz,yaw:Math.atan2(nx,nz),i:i/2,len}};
      }
    }
    if(best)out.set(b.id,best);
  }
  return out;
}

// Batch by neighbourhood for frustum culling. Sample clearance at the corners and centre of
// each strip so irregular plots lose depth instead of fencing off pavements.
export function yards(t,H,bi){
  const {fronts,index}=t.lots,parts=[],occupied=new Set();
  for(const [id,lot] of fronts){
    const {wood,beach}=lot;
    for(const face of [lot.front]){   // what is behind the house is laid out by lots.js and yardkit.js
      if(!face)continue;
      const {x,z,nx,nz,len}=face;
      const half=Math.min(len*.45,beach?6:4.3);
      const point=(a,d)=>[x+a*nz+nx*d,z-a*nx+nz*d];
      const ground=H(x,z),keys=[];
      let depth=0;
      for(let d=.6;d<=(wood?2.5:5);d+=.6){
        let clear=true;
        for(let a=-half;a<=half+.01;a+=half/3){
          const [u,v]=point(a,d),key=Math.round(u)*1024+Math.round(v);
          if(u<.5||u>999.5||v<.5||v>999.5||occupied.has(key)||index.cover(u,v,1.95)||
            Math.abs(H(u,v)-ground)>.45||bi.inside(t.ox+u,t.oz+v)){clear=false;break;}
          keys.push(key);
        }
        if(!clear)break;
        depth=d;
      }
      if(depth<1.1)continue;
      for(const key of keys)occupied.add(key);
      const box=(a,d,y,w,h,l,color,shape='box')=>{
        const [u,v]=point(a,d);
        parts.push([u,H(u,v)+y,v,Math.atan2(nx,nz),w,h,l,color,shape]);
      };
      const bays=Math.max(1,Math.round(len/2.95)),door=bays%2?0:face.sign*len/(2*bays);
      const roof=wood?[0x4a6866,0x975244,0x586373][id%3]:iron;
      const porch=Math.min(depth-.12,wood?1.52:1.1);
      // The floor of the porch is laid on the ground with the paths (stage.js), so it follows a slope.
      (t.stoeps||=[]).push({p:[point(0,.02),point(0,porch)],w:half,tone:5});
      box(0,porch/2,2.55,half*2,.13,porch,roof);
      box(0,porch,2.43,half*2,.14,.13,chalk);
      for(const s of [-1,1]){
        box(s*(half-.14),porch-.12,1.22,.115,2.5,.115,chalk);
        if(wood)box(s*(half-.14),porch-.12,2.27,.25,.24,.23,chalk);
      }
      if(wood){
        // Timber brackets and a narrow fretwork valance under the fascia.
        for(let a=-half+.17;a<half;a+=.34)box(a,porch,2.32,.085,.18,.1,chalk);
      }
      if(half>2.6 && depth>1.62){
        for(const side of [-1,1]){
          const a=side*(half-.52);
          box(a,porch-.25,.23,.44,.42,.44,id%3?0x995331:0xcfc8ba,'pot');
          box(a,porch-.25,.68,.62,.66,.62,id%2?0x53724b:0x67763e,'leaves');
        }
      }
    }
  }
  if(!parts.length)return;
  const cells=new Map();
  for(const part of parts){
    const key=part[8]+Math.floor(part[0]/160)+','+Math.floor(part[2]/160);
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(part);
  }
  for(const batch of cells.values())addBatch(t,batch);
}
/* one metre across: a box, a flower pot, or a plant with leaves on it (leafy.js), in greys that the colour of each one is laid over */
const SHAPES=new Map();
function shapeOf(k){let g=SHAPES.get(k);if(!g)SHAPES.set(k,g=makeShape(k));return g;}
function makeShape(k){
  if(k==='pot')return new THREE.CylinderGeometry(.5,.37,1,12);
  if(k!=='leaves'&&k!=='leaves-far')return new THREE.BoxGeometry();
  const s=new THREE.SphereGeometry(.4,8,6),n=s.attributes.position.count,c=new Uint16Array(n*3);
  for(let i=0;i<n;i++){c[i*3]=20000;c[i*3+1]=40000;c[i*3+2]=20000;}
  const q=leafy({p:s.attributes.position.array,n:s.attributes.normal.array,c,i:s.index.array},'porch',k==='leaves-far'?{perEgg:26,total:26}:null),g=new THREE.BufferGeometry(),v=new Float32Array(q.c.length);
  for(let i=0;i<v.length;i+=3)v[i]=v[i+1]=v[i+2]=Math.min(1.3,q.c[i+1]/40000);
  g.setAttribute('position',new THREE.BufferAttribute(q.p,3));g.setAttribute('normal',new THREE.BufferAttribute(q.n,3));g.setAttribute('color',new THREE.BufferAttribute(v,3));g.setIndex(new THREE.BufferAttribute(q.i,1));return g;
}
const leaves=pierce(new THREE.MeshStandardMaterial({roughness:.86,vertexColors:true,side:THREE.DoubleSide}));
function addBatch(t,parts){
  const mesh=new THREE.InstancedMesh(shapeOf(parts[0][8]),parts[0][8]==='leaves'?leaves:material,parts.length);
  const m=new THREE.Matrix4(),scale=new THREE.Vector3(),color=new THREE.Color();
  parts.forEach(([x,y,z,yaw,w,h,l,c],i)=>{
    mesh.setMatrixAt(i,m.makeRotationY(yaw).scale(scale.set(w,h,l)).setPosition(x,y,z));
    mesh.setColorAt(i,color.setHex(c));
  });
  mesh.name='yards';mesh.userData.shared=true;mesh.castShadow=mesh.receiveShadow=true;t.props.add(mesh);if(parts[0][8]==='leaves'){let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const p of parts){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[2]);z1=Math.max(z1,p[2]);}mesh.userData.plants=[x0,z0,x1,z1];(t.porch||=[]).push(mesh);}
}
/* A pot plant has hundreds of leaves, and a street has hundreds of pots. Every leaf is drawn on the porches round you; further off a handful of bigger ones, without a shadow, looks the same. x, z: where you are, in the square's own metres */
export function tendPorches(t,x,z){for(const m of t.porch||[]){const [a,b,c,d]=m.userData.plants,far=Math.hypot(Math.max(a-x,0,x-c),Math.max(b-z,0,z-d))>(m.userData.far?38:46);if(far===!!m.userData.far&&m.userData.far!==undefined)continue;m.userData.far=far;m.geometry=shapeOf(far?'leaves-far':'leaves');m.castShadow=!far;}}
