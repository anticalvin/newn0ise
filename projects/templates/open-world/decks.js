import {tangent} from './roads.js';
// Bin the rendered road triangles. Last contact selects the correct level
// at a stacked crossing. Traffic can use its actual OSM way instead.
export class Decks {
  cells=new Map();
  walls=new Map();
  /* Barriers, parapets and gates as plan segments with a height, in 16 m cells: what a car cannot drive through. */
  wall(pts,ys,off){
    let last=null;
    for(let i=0;i<pts.length;i++){
      const [dx,dz]=tangent(pts,i),cur=[pts[i][0]-dz*off,pts[i][1]+dx*off,ys[i]];
      if(last){const s=[...last,...cur];for(let x=Math.floor((Math.min(s[0],s[3])-2)/16);x<=Math.floor((Math.max(s[0],s[3])+2)/16);x++)for(let z=Math.floor((Math.min(s[1],s[4])-2)/16);z<=Math.floor((Math.max(s[1],s[4])+2)/16);z++){const k=x*128+z;(this.walls.get(k)||this.walls.set(k,[]).get(k)).push(s);}}
      last=cur;
    }
  }
  /* Push a circle at height y out of any barrier it touches. Tile-local; returns [x,z] or null. */
  push(x,z,y,r){
    const l=this.walls.get(Math.floor(x/16)*128+Math.floor(z/16));if(!l)return null;let hit=false;
    for(const [ax,az,ay,bx,bz,by] of l){
      const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
      const over=y-ay-(by-ay)*t;if(over<-1.7||over>.62)continue;   // under the deck, or jumping over the rail
      const px=x-ax-dx*t,pz=z-az-dz*t,d=Math.hypot(px,pz);if(d>=r)continue;
      if(d<1e-5){const L=Math.hypot(dx,dz);if(L<1e-5)continue;x-=dz/L*r;z+=dx/L*r;}
      else{x+=px/d*(r-d);z+=pz/d*(r-d);}hit=true;
    }
    return hit?[x,z]:null;
  }
  add(a,start,r){
    for(let i=start;i<a.i.length;i+=3){
      const tri=a.i.slice(i,i+3).map(q=>a.p.slice(q*3,q*3+3));
      const [A,B,C]=tri, dx=B[0]-A[0],dz=B[2]-A[2],ex=C[0]-A[0],ez=C[2]-A[2],det=dx*ez-dz*ex;
      if(Math.abs(det)<1e-7)continue;
      const face={A,B,C,dx,dz,ex,ez,det,id:r.id,ids:r.ids};
      const xs=tri.map(p=>p[0]),zs=tri.map(p=>p[2]);
      for(let i=Math.floor(Math.min(...xs)/16);i<=Math.floor(Math.max(...xs)/16);i++)
        for(let j=Math.floor(Math.min(...zs)/16);j<=Math.floor(Math.max(...zs)/16);j++){
          const key=i*128+j;
          if(!this.cells.has(key))this.cells.set(key,[]);
          this.cells.get(key).push(face);
        }
    }
  }
  at(x,z,ground,last,way,contact){
    const cell=this.cells.get(Math.floor(x/16)*128+Math.floor(z/16));
    if(!cell)return ground;
    let height=ground,score=way!=null?Infinity:Math.abs(last-ground)+.36,low=null,lowId=null,selected=null,ys=null;
    for(const {A,B,C,dx,dz,ex,ez,det,id,ids} of cell){
      if(way!=null&&id!==way&&!ids?.includes(way))continue;
      const u=((x-A[0])*ez-(z-A[2])*ex)/det,v=(dx*(z-A[2])-dz*(x-A[0]))/det;
      if(u<-.001||v<-.001||u+v>1.001)continue;
      const y=A[1]+u*(B[1]-A[1])+v*(C[1]-A[1]);
      if(way==null&&y>=ground&&y-ground<=.60&&(low===null||y>low)){low=y;lowId=id;}   // nobody stands under a road this low: the ground beneath it is not a choice
      const d=Math.abs(last-y);
      if(way==null)(ys||=[]).push(y);
      if(d<score){height=y;score=d;selected=way??id;}
    }
    if(height===ground){if(contact)contact.way=lowId;return low!==null?low:height;}
    // Only co-planar ribbon/merge overlap may choose the slightly higher
    // surface. Chaining up every overlapping deck <1.2m jumps a vehicle
    // onto neighbouring flyovers and drops it when the ramps diverge.
    if(ys?.length>1){const base=height;for(const y of ys)if(y>height&&y-base<.16)height=y;}
    if(contact)contact.way=selected;return height;
  }
}
/* The level under a wheel, from the squares around it: all = [[decks, x, z]...], each point in that square's own metres. Two roads that meet at an angle, or at the edge of a square, leave a
   sliver with no road drawn in it; whoever was up on the road there stays on it instead of dropping through. */
// Every loaded square whose rendered ribbons or barriers can reach this
// position, including diagonally adjacent tile corners.
export function nearbyDeckTiles(tiles,T,x,z,reach=16){
  const out=[];for(let i=Math.floor((x-reach)/T);i<=Math.floor((x+reach)/T);i++)for(let j=Math.floor((z-reach)/T);j<=Math.floor((z+reach)/T);j++){const t=tiles.get(i+'_'+j);if(t?.decks&&t.roadMeshes)out.push(t);}return out;
}
export function roadTileReady(t){
  return !!(t?.hf&&t.terrain&&t.decks&&Array.isArray(t.roadMeshes)&&t.mRoad?.userData?.u?.uFade?.value>=.96);
}
const REACH=[.7,1.6];
export function level(all,ground,last,way,prefer=null,contact=null){
  const pick=(dx,dz,id=way)=>{
    let h=ground,s=Infinity,k=null;
    for(const [d,x,z] of all){const hit=contact||prefer!=null?{}:null;const y=d.at(x+dx,z+dz,ground,last,id,hit);if(y===ground&&hit?.way==null)continue;const e=Math.abs(last-y);if(e<s){s=e;h=y;k=hit?hit.way:true;}}
    if(id!=null||s<Math.abs(last-ground)+.36||h-ground<.60&&h>=ground)return {h,k};
    return {h:ground,k:null};
  };
  // A car may remember its last actual deck triangle, not a map-lane
  // centreline. It still steers freely and releases the hint as soon as the
  // direct face is gone or no longer physically within reach.
  const choose=p=>{
    // At a genuinely same-height fork, the road the driver is actually
    // steering along may become the new contact. It must have a direct
    // triangle under the car; road metadata alone cannot offer support.
    const v=contact?.candidate;if(way==null&&v!=null&&v!==p.k){const q=pick(0,0,v);if(q.k!=null&&Math.abs(q.h-p.h)<=.26&&Math.abs(q.h-last)<=.75)p=q;}
    if(contact)contact.way=p.k;return p.h;
  };
  if(way==null&&prefer!=null){const p=pick(0,0,prefer);if(p.k!=null&&Math.abs(last-p.h)<=.95)return choose(p);}
  const p=pick(0,0);if(way!=null||!(last-p.h>.6)||last-ground<.6)return choose(p);
  for(const r of REACH)for(let k=0;k<8;k++){const q=pick(Math.cos(k*.7854)*r,Math.sin(k*.7854)*r);if(q.k!=null&&Math.abs(q.h-last)<.45){if(contact)contact.way=p.k;return q.h;}}
  if(contact)contact.way=p.k;return p.h;
}

// Compact triangle index for pedestrian contact. The baked grid is below the
// asphalt, and markings and pavements can have separate heights. Reuse the
// renderer's buffers, retaining only triangle offsets in the occupied cells.
const SQ=6;   /* metres: every step of everybody asks here, so a square holds few triangles */
export class StreetFloor {
  constructor(geometry, walkOnly = false){
    this.xyz=geometry.attributes.position.array;
    this.indices=geometry.index.array;
    this.cells=new Map();
    const p=this.xyz,I=this.indices;
    for(let i=0;i<I.length;i+=3){
      const a=3*I[i],b=3*I[i+1],c=3*I[i+2];
      if (walkOnly) {
        const A=geometry.attributes.aRoad?.array; if(!A || ![a,b,c].every(k=>A[k+2]===2 || A[k+2]===6))continue;
        const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,L=Math.hypot(nx,ny,nz);
        if(!L || Math.abs(ny)/L<=.8)continue;
      }
      const x0=Math.floor(Math.min(p[a],p[b],p[c])/SQ),x1=Math.floor(Math.max(p[a],p[b],p[c])/SQ);
      const z0=Math.floor(Math.min(p[a+2],p[b+2],p[c+2])/SQ),z1=Math.floor(Math.max(p[a+2],p[b+2],p[c+2])/SQ);
      for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
        const key=x*1024+z;
        if(!this.cells.has(key))this.cells.set(key,[]);
        this.cells.get(key).push(i);
      }
    }
  }
  /* base: how high the land is; low: the ground that is drawn there when no strip covers it */
  at(x,z,base,low=base){
    const cell=this.cells.get(Math.floor(x/SQ)*1024+Math.floor(z/SQ));
    if(!cell)return low;
    const p=this.xyz,I=this.indices;
    let h=low;
    for(const i of cell){
      const a=3*I[i],b=3*I[i+1],c=3*I[i+2];
      const bx=p[b]-p[a],bz=p[b+2]-p[a+2],cx=p[c]-p[a],cz=p[c+2]-p[a+2];
      const det=bx*cz-bz*cx;
      if(Math.abs(det)<1e-6)continue;
      const u=((x-p[a])*cz-(z-p[a+2])*cx)/det,v=(bx*(z-p[a+2])-bz*(x-p[a]))/det;
      if(u<0||v<0||u+v>1)continue;
      const y=p[a+1]*(1-u-v)+p[b+1]*u+p[c+1]*v;
      if(y>h&&y<=base+.32)h=y;
    }
    return h;
  }
}
