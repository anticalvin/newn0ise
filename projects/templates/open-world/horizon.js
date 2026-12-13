// A single draw for distant relief and tall silhouettes. Swap index ranges
// only when the set of fully drawn tiles changes, never during camera motion.
import * as THREE from 'three';
import {decodeHM,landColor} from './terrain.js';
export class Horizon {
  constructor({relief,skyline}){
    const pos=[],rgb=[],idx=[],color=new THREE.Color(),towers=new Map();
    this.fields=new Map();this.ranges=[];
    for(const b of skyline){
      const key=Math.floor(b[0]/1000)+'_'+Math.floor(b[1]/1000);
      if(!towers.has(key))towers.set(key,[]);
      towers.get(key).push(b);
    }
    const add=(x,y,z)=>{pos.push(x,y,z);rgb.push(color.r,color.g,color.b);};
    for(const [key,packed] of Object.entries(relief)){
      const [tx,tz]=key.split('_').map(Number), h=decodeHM(packed);
      this.fields.set(key,h);
      if(!h.some(v=>v>0)) continue;
      const base=pos.length/3,start=idx.length;
      for(let j=0;j<=12;j++)for(let i=0;i<=12;i++){
        const k=j*13+i,y=h[k]/10,slope=Math.hypot(h[k+(i<12?1:-1)]-h[k],h[k+(j<12?13:-13)]-h[k])/833;
        landColor(y,slope,'',color);
        add((tx+i/12)*1000,y-1.5,(tz+j/12)*1000);
        if(i<12&&j<12){const a=base+k;idx.push(a,a+13,a+1,a+1,a+13,a+14);}
      }
      for(const [x,z,y,height,w,d] of towers.get(key)||[]){
        const b=pos.length/3;
        color.setHex(height>60?0x9fa7ae:0xc7bbaa);
        for(const dy of [-12,height])for(const [u,v] of [[-1,-1],[-1,1],[1,1],[1,-1]])
          add(x+u*w/2,y+dy,z+v*d/2);
        for(let i=0;i<4;i++){const a=b+i,c=b+(i+1)%4;idx.push(a,c,a+4,c,c+4,a+4);}
        idx.push(b+4,b+5,b+6,b+4,b+6,b+7);
      }
      this.ranges.push({key,start,end:idx.length});
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));g.setIndex(idx);g.computeVertexNormals();
    this.indices=g.index.array.slice();
    this.mesh=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
  }
  update(w){
    this.mesh.position.set(-w.origin.x,0,-w.origin.z);
    const skip=new Set();
    for(const t of w.tiles.values())if(t.terrain&&t.mTerrain.userData.u.uFade.value>.9)skip.add(t.key);
    const stamp=[...skip].join(',');
    if(stamp===this.stamp)return;
    this.stamp=stamp;
    const g=this.mesh.geometry;
    let offset=0;
    for(const {key,start,end} of this.ranges)if(!skip.has(key)){
      g.index.array.set(this.indices.subarray(start,end),offset);offset+=end-start;
    }
    g.setDrawRange(0,offset);g.index.needsUpdate=true;
  }
  height(x,z){
    const i=Math.floor(x/1000),j=Math.floor(z/1000),h=this.fields.get(i+'_'+j);
    if(!h)return;
    const u=(x/1000-i)*12,v=(z/1000-j)*12,a=Math.min(11,Math.floor(u)),b=Math.min(11,Math.floor(v)),k=b*13+a;
    const line=q=>h[q]+(h[q+1]-h[q])*(u-a);
    return (line(k)*(1-v+b)+line(k+13)*(v-b))*.1;
  }
  dispose(){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();}
}
