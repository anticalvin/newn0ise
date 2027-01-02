import {tangent} from './roads.js';
// Top triangles store [x,z,y], matching wall stations (rather than mesh XYZ).
function perchHeight(p,x,z,y){
  let best=-Infinity;for(const [i,j,k] of [[0,1,2],[1,3,2]]){const h=topTriangle(p[i],p[j],p[k],x,z);if(h!==null&&h<=y+.12&&h>best)best=h;}return best;
}
function topTriangle(a,b,c,x,z){
  const dx=b[0]-a[0],dz=b[1]-a[1],ex=c[0]-a[0],ez=c[1]-a[1],det=dx*ez-dz*ex;
  if(Math.abs(det)<1e-8)return null;
  const u=((x-a[0])*ez-(z-a[1])*ex)/det,v=(dx*(z-a[1])-dz*(x-a[0]))/det;
  if(u<-.0001||v<-.0001||u+v>1.0001)return null;
  return a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]);
}
// Bin the rendered road triangles. Last contact selects the correct level
// at a stacked crossing. Traffic can use its actual OSM way instead.
export class Decks {
  cells=new Map();
  walls=new Map();
  pavements=new Map();
  /* Barriers, parapets and gates as plan segments with a height, in 16 m cells: what a car cannot drive through. */
  wall(pts,ys,off,concrete=null,topHeight=.62){
    let last=null, lastTop=null;const grind=concrete?{pts:[],name:'highway barrier',closed:false}:null;
    for(let i=0;i<pts.length;i++){
      const [dx,dz]=tangent(pts,i),cur=[pts[i][0]-dz*off,pts[i][1]+dx*off,ys[i]];
      const top=concrete&&[-concrete[0],concrete[0]].map(o=>[cur[0]-dz*o,cur[1]+dx*o,cur[2]+concrete[1]]);
      if(last){const s=[...last,...cur];if(topHeight!==.62)s.topHeight=topHeight;if(top&&lastTop){s.perch=[lastTop[0],lastTop[1],top[0],top[1]];s.grind=grind;}for(let x=Math.floor((Math.min(s[0],s[3])-2)/16);x<=Math.floor((Math.max(s[0],s[3])+2)/16);x++)for(let z=Math.floor((Math.min(s[1],s[4])-2)/16);z<=Math.floor((Math.max(s[1],s[4])+2)/16);z++){const k=x*128+z;(this.walls.get(k)||this.walls.set(k,[]).get(k)).push(s);}}
      if(grind)grind.pts.push([cur[0],cur[1],cur[2]+concrete[1]]);last=cur;lastTop=top;
    }
  }
  // Exact drawn retaining faces. Only the exposed vertical span obstructs
  // lower-level movement. The upper pavement and the buried footing do not.
  retain(a,b){const s=[a[0],a[1],a[2],b[0],b[1],b[2]];s.retaining=[a[3],b[3]];for(let x=Math.floor((Math.min(a[0],b[0])-2)/16);x<=Math.floor((Math.max(a[0],b[0])+2)/16);x++)for(let z=Math.floor((Math.min(a[1],b[1])-2)/16);z<=Math.floor((Math.max(a[1],b[1])+2)/16);z++){const k=x*128+z;(this.walls.get(k)||this.walls.set(k,[]).get(k)).push(s);}}
  // Actual recorded concrete caps; no invented rails on steel guardrails.
  grindNear(x,z,y,radius,ox=0,oz=0,region='world'){
    const out=new Map(),seen=new Set();for(let a=Math.floor((x-radius)/16);a<=Math.floor((x+radius)/16);a++)for(let b=Math.floor((z-radius)/16);b<=Math.floor((z+radius)/16);b++)for(const s of this.walls.get(a*128+b)||[]){
      if(!s.grind||seen.has(s))continue;seen.add(s);const [ax,az,ay,bx,bz,by]=s,dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))),d2=(x-ax-dx*t)**2+(z-az-dz*t)**2,cap=s.perch[0][2]+(s.perch[2][2]-s.perch[0][2])*t;
      if(d2>radius*radius||Math.abs(y-cap)>1.25||!this.headroom(ax+dx*t,az+dz*t,cap+.025,cap+1.65))continue;const run=s.grind,key=region+':'+ox+':'+oz;let rail=run.world?.key===key?run.world.rail:null;if(!rail){const pts=run.pts.map(([x,z,h])=>[x+ox,z+oz,h]),ends=[pts[0],pts.at(-1)].map(q=>q.map(v=>Math.round(v*100)).join(',')).sort(),id=[region,'barrier',...ends].join(':');rail={pts,id,name:run.name,closed:false};run.world={key,rail};}const old=out.get(rail.id);if(!old||d2<old.d2)out.set(rail.id,{d2,rail});
    }return [...out.values()];
  }
  // Only concrete profiles register a perch. Match the two actual top
  // triangles (same tangents, width, and footing as the rendered mesh).
  barrierTop(x,z,y){
    let best=-Infinity;
    for(const s of this.walls.get(Math.floor(x/16)*128+Math.floor(z/16))||[]){
      if(!s.perch)continue;
      best=Math.max(best,perchHeight(s.perch,x,z,y));
    }
    return best;
  }
  // Find the centre of a real concrete cap in the requested direction.
  // Crossing a guardrail, parallel running or approaching an elevated deck
  // from below never fabricate a top. Only an explicit mantle asks this.
  barrierReach(x,z,y,ux,uz,reach,min,max){
    let best=null;
    for(const s of this.walls.get(Math.floor(x/16)*128+Math.floor(z/16))||[]){
      if(!s.perch)continue;
      const [ax,az,,bx,bz]=s, dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz);
      const det=ux*dz-uz*dx;if(L<.1||Math.abs(det)<L*.5)continue;
      const X=ax-x,Z=az-z,d=(X*dz-Z*dx)/det,t=(X*uz-Z*ux)/det;
      if(d<.16||d>reach||t<0||t>1||(best&&d>=best.d))continue;
      const tx=x+ux*d,tz=z+uz*d,h=perchHeight(s.perch,tx,tz,y+max);
      if(!Number.isFinite(h)||h-y<min||h-y>max)continue;
      // Both the centre and hands refer to the same drawn barrier cap.
      // Keep the target on its centreline, never on the far side of a deck.
      best={d,x:tx,y:h,z:tz,perch:s.perch};
    }
    return best;
  }
  // No landing on a barrier under another road or a low flyover.
  headroom(x,z,lo,hi){
    for(const {A,B,C} of this.cells.get(Math.floor(x/16)*128+Math.floor(z/16))||[]){
      const h=topTriangle([A[0],A[2],A[1]],[B[0],B[2],B[1]],[C[0],C[2],C[1]],x,z);
      if(h!==null&&h>lo&&h<hi)return false;
    }
    return true;
  }
  /* Push a circle at height y out of any barrier it touches. Tile-local; returns [x,z] or null. */
  push(x,z,y,r){
    const l=this.walls.get(Math.floor(x/16)*128+Math.floor(z/16));if(!l)return null;let hit=false;
    for(const s of l){
      const [ax,az,ay,bx,bz,by]=s;
      const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
      const over=y-ay-(by-ay)*t;if(s.retaining){const bottom=s.retaining[0]+(s.retaining[1]-s.retaining[0])*t,top=ay+(by-ay)*t;if(top-bottom<.75||y<bottom-.08||y>=top-.28)continue;}else if(over<-1.7||over>(s.topHeight??.62))continue;   // under the deck, or jumping over the rail
      const px=x-ax-dx*t,pz=z-az-dz*t,d=Math.hypot(px,pz);if(d>=r)continue;
      if(d<1e-5){const L=Math.hypot(dx,dz);if(L<1e-5)continue;x-=dz/L*r;z+=dx/L*r;}
      else{x+=px/d*(r-d);z+=pz/d*(r-d);}hit=true;
    }
    return hit?[x,z]:null;
  }
  add(a,start,r,track=false){
    for(let i=start;i<a.i.length;i+=3){
      const tri=a.i.slice(i,i+3).map(q=>a.p.slice(q*3,q*3+3));
      const [A,B,C]=tri, dx=B[0]-A[0],dz=B[2]-A[2],ex=C[0]-A[0],ez=C[2]-A[2],det=dx*ez-dz*ex;
      if(Math.abs(det)<1e-7)continue;
      const face={A,B,C,dx,dz,ex,ez,det,id:r.id,ids:r.ids,junction:r.junction===true};
      const index=r.pavement?this.pavements:this.cells;
      if(track)(this.tracked||=[]).push({a,i,face});
      const xs=tri.map(p=>p[0]),zs=tri.map(p=>p[2]);
      for(let i=Math.floor(Math.min(...xs)/16);i<=Math.floor(Math.max(...xs)/16);i++)
        for(let j=Math.floor(Math.min(...zs)/16);j<=Math.floor(Math.max(...zs)/16);j++){
          const key=i*128+j;
          if(!index.has(key))index.set(key,[]);
          index.get(key).push(face);
        }
    }
  }
  pavementTop(x,z,last,base){
    let top=base;for(const {A,B,C,dx,dz,ex,ez,det} of this.pavements.get(Math.floor(x/16)*128+Math.floor(z/16))||[]){const u=((x-A[0])*ez-(z-A[2])*ex)/det,v=(dx*(z-A[2])-dz*(x-A[0]))/det;if(u<-.001||v<-.001||u+v>1.001)continue;const y=A[1]+u*(B[1]-A[1])+v*(C[1]-A[1]);if(y>top&&y<=last+.50&&last-y<=1.5)top=y;}return top;
  }
  syncTracked(){
    for(const {a,i,face} of this.tracked||[]){
      face.A[1]=a.p[a.i[i]*3+1];face.B[1]=a.p[a.i[i+1]*3+1];face.C[1]=a.p[a.i[i+2]*3+1];
    }
    this.tracked=null;
  }
  at(x,z,ground,last,way,contact){
    const cell=this.cells.get(Math.floor(x/16)*128+Math.floor(z/16));
    if(!cell)return ground;
    let height=ground,score=way!=null?Infinity:Math.abs(last-ground)+.36,low=null,lowId=null,selected=null,ys=null,joints=null;
    for(const {A,B,C,dx,dz,ex,ez,det,id,ids,junction} of cell){
      if(way!=null&&id!==way&&!ids?.includes(way))continue;
      const u=((x-A[0])*ez-(z-A[2])*ex)/det,v=(dx*(z-A[2])-dz*(x-A[0]))/det;
      if(u<-.001||v<-.001||u+v>1.001)continue;
      const y=A[1]+u*(B[1]-A[1])+v*(C[1]-A[1]);
      if(way==null&&y>=ground&&y-ground<=.60&&(low===null||y>low)){low=y;lowId=id;}   // nobody stands under a road this low: the ground beneath it is not a choice
      const d=Math.abs(last-y);
      if(way==null)(ys||=[]).push(y);
      if(junction)(joints||=[]).push({y,id,ids});
      if(d<score){height=y;score=d;selected=way??id;}
    }
    if(height===ground){if(contact)contact.way=lowId;return low!==null?low:height;}
    // Connected participants share the actual junction patch. A lower
    // overlapping ribbon is not a second surface. Limit to a small grade
    // envelope; genuinely stacked roads still select their previous level.
    if(joints&&selected!=null){let best=.88,picked=null;for(const j of joints){if(j.id!==selected&&!j.ids?.includes(selected))continue;const d=Math.abs(j.y-height);if(d<best){best=d;picked=j;}}if(picked){height=picked.y;if(contact)contact.way=selected;return height;}}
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
const tileKey=(T,x,z)=>Math.floor(x/T)+'_'+Math.floor(z/T);
export function barrierSupport(tiles,T,x,z,y){
  if(!roadTileReady(tiles.get(tileKey(T,x,z))))return -Infinity;
  let high=-Infinity;
  for(const t of nearbyDeckTiles(tiles,T,x,z))if(roadTileReady(t))
    high=Math.max(high,t.decks.barrierTop(x-t.ox,z-t.oz,y));
  return high;
}
export function barrierLanding(tiles,T,x,y,z,headroom=1.9){
  if(Math.abs(barrierSupport(tiles,T,x,z,y)-y)>.045)return false;
  for(const t of nearbyDeckTiles(tiles,T,x,z))if(roadTileReady(t))
    for(const [dx,dz] of [[0,0],[.24,0],[-.24,0],[0,.24],[0,-.24]])
      if(!t.decks.headroom(x-t.ox+dx,z-t.oz+dz,y+.025,y+headroom))return false;
  return true;
}
export function barrierMantle(tiles,T,x,y,z,ux,uz,reach,min,max,headroom){
  if(!roadTileReady(tiles.get(tileKey(T,x,z))))return null;
  let best=null;
  for(const t of nearbyDeckTiles(tiles,T,x,z))if(roadTileReady(t)){
    const q=t.decks.barrierReach(x-t.ox,z-t.oz,y,ux,uz,reach,min,max);
    if(!q||(best&&q.d>=best.d))continue;
    const X=q.x+t.ox,Z=q.z+t.oz;
    if(!barrierLanding(tiles,T,X,q.y,Z,headroom))continue;
    best={type:'vault',height:q.y-y,edge:{x:X-ux*.06,y:q.y,z:Z-uz*.06},to:{x:X,y:q.y,z:Z},barrier:true,d:q.d};
  }
  return best;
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
        const A=geometry.attributes.aRoad?.array; if(!A || ![a,b,c].every(k=>walkOnly==='wheel'?[0,1,2,3,6].includes(A[k+2]):A[k+2]===2 || A[k+2]===6))continue;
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
