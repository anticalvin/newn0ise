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
      const px=x-ax-dx*t,pz=z-az-dz*t,d=Math.hypot(px,pz);if(d>=r||d<1e-5)continue;
      x+=px/d*(r-d);z+=pz/d*(r-d);hit=true;
    }
    return hit?[x,z]:null;
  }
  add(a,start,r){
    for(let i=start;i<a.i.length;i+=3){
      const tri=a.i.slice(i,i+3).map(q=>a.p.slice(q*3,q*3+3));
      const [A,B,C]=tri, dx=B[0]-A[0],dz=B[2]-A[2],ex=C[0]-A[0],ez=C[2]-A[2],det=dx*ez-dz*ex;
      if(Math.abs(det)<1e-7)continue;
      const face={A,B,C,dx,dz,ex,ez,det,id:r.id};
      const xs=tri.map(p=>p[0]),zs=tri.map(p=>p[2]);
      for(let i=Math.floor(Math.min(...xs)/16);i<=Math.floor(Math.max(...xs)/16);i++)
        for(let j=Math.floor(Math.min(...zs)/16);j<=Math.floor(Math.max(...zs)/16);j++){
          const key=i*128+j;
          if(!this.cells.has(key))this.cells.set(key,[]);
          this.cells.get(key).push(face);
        }
    }
  }
  at(x,z,ground,last,way){
    const cell=this.cells.get(Math.floor(x/16)*128+Math.floor(z/16));
    if(!cell)return ground;
    let height=ground,score=way!=null?Infinity:Math.abs(last-ground)+.36,low=null,ys=null;
    for(const {A,B,C,dx,dz,ex,ez,det,id} of cell){
      if(way!=null&&id!==way)continue;
      const u=((x-A[0])*ez-(z-A[2])*ex)/det,v=(dx*(z-A[2])-dz*(x-A[0]))/det;
      if(u<-.001||v<-.001||u+v>1.001)continue;
      const y=A[1]+u*(B[1]-A[1])+v*(C[1]-A[1]);
      if(way==null&&y>=ground&&y-ground<1.2&&(low===null||y>low))low=y;   // nobody stands under a road this low: the ground beneath it is not a choice
      const d=way!=null?0:Math.abs(last-y);
      if(way==null)(ys||=[]).push(y);
      if(d<score){height=y;score=d;}
    }
    if(height===ground)return low!==null?low:height;
    if(ys?.length>1){ys.sort((a,b)=>a-b);for(const y of ys)if(y>height&&y-height<1.2)height=y;}   // nor between two roads: where they part, or join, the upper one carries you
    return height;
  }
}
/* The level under a wheel, from the squares around it: all = [[decks, x, z]...], each point in that square's own metres. Two roads that meet at an angle, or at the edge of a square, leave a
   sliver with no road drawn in it; whoever was up on the road there stays on it instead of dropping through. */
const REACH=[.7,1.6];
export function level(all,ground,last,way){
  const pick=(dx,dz)=>{let h=ground,s=Infinity;for(const [d,x,z] of all){const y=d.at(x+dx,z+dz,ground,last,way);if(y===ground)continue;const e=Math.abs(last-y);if(e<s){s=e;h=y;}}return way!=null||s<Math.abs(last-ground)+.36||h-ground<1.2&&h>=ground?h:ground;};
  const h=pick(0,0);if(way!=null||!(last-h>.6)||last-ground<.6)return h;
  for(const r of REACH)for(let k=0;k<8;k++){const y=pick(Math.cos(k*.7854)*r,Math.sin(k*.7854)*r);if(y!==ground&&Math.abs(y-last)<.45)return y;}
  return h;
}

// Compact triangle index for pedestrian contact. The baked grid is below the
// asphalt, and markings and pavements can have separate heights. Reuse the
// renderer's buffers, retaining only triangle offsets in the occupied cells.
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
      const x0=Math.floor(Math.min(p[a],p[b],p[c])/12),x1=Math.floor(Math.max(p[a],p[b],p[c])/12);
      const z0=Math.floor(Math.min(p[a+2],p[b+2],p[c+2])/12),z1=Math.floor(Math.max(p[a+2],p[b+2],p[c+2])/12);
      for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
        const key=x*128+z;
        if(!this.cells.has(key))this.cells.set(key,[]);
        this.cells.get(key).push(i);
      }
    }
  }
  /* base: how high the land is; low: the ground that is drawn there when no strip covers it */
  at(x,z,base,low=base){
    const cell=this.cells.get(Math.floor(x/12)*128+Math.floor(z/12));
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
