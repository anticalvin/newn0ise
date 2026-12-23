import * as THREE from 'three';
import { inShadow } from './ground.js';
import {roadIndex} from './roads.js';

const timber=0x695142, chalk=0xeee9dc, iron=0x3f494c;
const material=inShadow(new THREE.MeshStandardMaterial({roughness:.86}));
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
  return {fronts,index};
}

// Batch by neighbourhood for frustum culling. Sample clearance at the corners and centre of
// each strip so irregular plots lose depth instead of fencing off pavements.
export function yards(t,H,bi){
  const {fronts,index}=t.lots,parts=[],occupied=new Set();
  for(const [id,lot] of fronts){
    const {wood,beach}=lot;
    for(const face of [lot.front,lot.rear]){
      if(!face)continue;
      const rear=face===lot.rear,{x,z,nx,nz,len}=face;
      const half=Math.min(len*.45,beach?6:4.3);
      const point=(a,d)=>[x+a*nz+nx*d,z-a*nx+nz*d];
      const ground=H(x,z),keys=[];
      let depth=0;
      for(let d=.6;d<=(rear?5.4:wood?2.5:5);d+=.6){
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
      if(depth<(rear?2.3:1.1))continue;
      for(const key of keys)occupied.add(key);
      const box=(a,d,y,w,h,l,color)=>{
        const [u,v]=point(a,d);
        parts.push([u,H(u,v)+y,v,Math.atan2(nx,nz),w,h,l,color]);
      };
      const lawn=id%2?0x788650:0x859657;
      for(let d=.3;d<depth;d+=.6)box(0,d,-.11,half*2,.27,.61,rear&&d<1.3?0xb59d82:lawn);
      if(rear){
        box(0,depth,.48,half*2,1.19,.14,timber);
        for(const s of [-1,1]){
          box(s*half,depth/2,.43,.12,1.13,depth,timber);
          box(s*(half-.42),depth-.52,.38,.76,.82,.78,0x465f38);
        }
        if(half>2){
          box(0,1,.68,1.62,.09,.74,0xaa865e);
          for(const s of [-1,1])box(.64*s,1,.32,.11,.7,.56,timber);
        }
        continue;
      }
      const bays=Math.max(1,Math.round(len/2.95)),door=bays%2?0:face.sign*len/(2*bays);
      const roof=wood?[0x4a6866,0x975244,0x586373][id%3]:iron;
      const porch=Math.min(depth-.12,wood?1.52:1.1);
      box(0,porch/2,.025,half*2,.17,porch,0xb2a694);
      box(0,porch/2,2.55,half*2,.13,porch,roof);
      box(0,porch,2.43,half*2,.14,.13,chalk);
      for(const s of [-1,1]){
        box(s*(half-.14),porch-.12,1.22,.115,2.5,.115,chalk);
        if(wood)box(s*(half-.14),porch-.12,2.27,.25,.24,.23,chalk);
        if(depth<1.7)continue;
        const span=half-s*door-.72;
        if(span<.3)continue;
        const mid=door+s*(.72+span/2);
        box(mid,depth,.28,span,.76,.18,beach?chalk:lot.paint||chalk);
        box(mid,depth,.71,span,.12,.22,wood?iron:chalk);
        if(beach && span>1.3){
          for(let row=0;row<4;row++)box(mid,depth,.81+row*.107,span,.08,.05,timber);
        }
        box(door+s*.79,depth,.47,.22,1.14,.24,chalk);
        if(depth>2.7)box(mid,depth-.5,.4,span,.78,.65,0x526840);
      }
      if(wood){
        // Timber brackets and a narrow fretwork valance under the fascia.
        for(let a=-half+.17;a<half;a+=.34)box(a,porch,2.32,.085,.18,.1,chalk);
      }
      if(beach && depth>2.3){
        for(const side of [-1,1]){
          box(side*(half-.15),depth/2,.35,.15,.84,depth,chalk);
          box(side*(half-.15),depth,.6,.3,1.33,.31,chalk);
          box(side*(half-.15),depth,1.31,.34,.08,.34,iron);
        }
      }
      // Stepped pavers follow the verge up to the pavement.
      for(let d=porch+.31;d<12;d+=.62){
        const [u,v]=point(door,d);
        if(u<1||u>999||v<1||v>999||index.cover(u,v,2.05)||
          bi.inside(t.ox+u,t.oz+v)||Math.abs(H(u,v)-ground)>1)break;
        box(door,d,-.05,1.17,.24,.59,0xbeb7aa);
      }
      if(half>2.6 && depth>1.62){
        for(const side of [-1,1]){
          const a=side*(half-.52);
          box(a,porch-.25,.31,.42,.42,.42,0x995331);
          box(a,porch-.25,.65,.48,.38,.48,id%2?0x53724b:0x67763e);
        }
      }
    }
  }
  if(!parts.length)return;
  const cells=new Map();
  for(const part of parts){
    const key=Math.floor(part[0]/160)+','+Math.floor(part[2]/160);
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(part);
  }
  for(const batch of cells.values())addBatch(t,batch);
}
function addBatch(t,parts){
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),material,parts.length);
  const m=new THREE.Matrix4(),scale=new THREE.Vector3(),color=new THREE.Color();
  parts.forEach(([x,y,z,yaw,w,h,l,c],i)=>{
    mesh.setMatrixAt(i,m.makeRotationY(yaw).scale(scale.set(w,h,l)).setPosition(x,y,z));
    mesh.setColorAt(i,color.setHex(c));
  });
  mesh.name='yards';mesh.castShadow=mesh.receiveShadow=true;t.props.add(mesh);
}
