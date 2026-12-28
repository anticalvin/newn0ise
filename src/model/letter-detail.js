// High-detail native stroke lettering. No font or image dependencies: reuse
// the authored built-in quadratic centerlines and resolve their thick outline
// with a bounded finer signed-distance field and subcell crossing refinement.
import { LibError } from './lib.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const squareCandidate=(best,ex,ey,dx,dy,a,b)=>{if(!b)return best;const t=a/b;return t>0&&t<1?Math.min(best,Math.max(Math.abs(ex-dx*t),Math.abs(ey-dy*t))):best;};
const segDistance=(x,y,s,square=false)=>{
  if(square){
    // The square nib needs the true L-infinity distance to a segment, not
    // the L-infinity norm at its Euclidean projection. The latter changes
    // at polyline joints and caused tiny tooth marks on curved block text.
    // max(|ex-dx*t|,|ey-dy*t|) is convex piecewise-linear; its minimum lies
    // at an endpoint or a breakpoint where ex=±ey, ex=0, or ey=0.
    const ex=x-s.x,ey=y-s.y,dx=s.dx,dy=s.dy;
    let best=Math.min(Math.max(Math.abs(ex),Math.abs(ey)),Math.max(Math.abs(ex-dx),Math.abs(ey-dy)));
    best=squareCandidate(best,ex,ey,dx,dy,ex-ey,dx-dy);best=squareCandidate(best,ex,ey,dx,dy,ex+ey,dx+dy);
    best=squareCandidate(best,ex,ey,dx,dy,ex,dx);best=squareCandidate(best,ex,ey,dx,dy,ey,dy);
    return best;
  }
  const t=s.l2?clamp(((x-s.x)*s.dx+(y-s.y)*s.dy)/s.l2,0,1):0,dx=x-s.x-s.dx*t,dy=y-s.y-s.dy*t;
  return Math.hypot(dx,dy);
};
const segment=(a,b)=>({x:a[0],y:a[1],dx:b[0]-a[0],dy:b[1]-a[1],l2:(b[0]-a[0])**2+(b[1]-a[1])**2,minX:Math.min(a[0],b[0]),maxX:Math.max(a[0],b[0]),minY:Math.min(a[1],b[1]),maxY:Math.max(a[1],b[1])});
function preciseStrokes(path,error){
  const flatten=(out,a,b,c,depth=0)=>{
    // A quadratic lies within half the distance of its control point from
    // the endpoint segment. Subdivide until that bound is small, including
    // the degenerate chord where a==c.
    if(segDistance(b[0],b[1],segment(a,c))*.5<=error){out.push(c);return;}
    if(depth>=12)throw new LibError('text3d(): a quadratic stroke exceeded its subdivision limit.');
    const ab=[(a[0]+b[0])/2,(a[1]+b[1])/2],bc=[(b[0]+c[0])/2,(b[1]+c[1])/2],m=[(ab[0]+bc[0])/2,(ab[1]+bc[1])/2];
    flatten(out,a,ab,m,depth+1);flatten(out,m,bc,c,depth+1);
  };
  return path.split('|').filter(Boolean).map(st=>{
    const pts=[];st.split('~').forEach((part,i)=>{
      const nums=part.trim().split(/\s+/).map(Number);let k=0;
      if(i){flatten(pts,pts.at(-1),[nums[0],nums[1]],[nums[2],nums[3]]);k=4;}
      for(;k<nums.length;k+=2)pts.push([nums[k],nums[k+1]]);
    });return pts;
  });
}

// Closed-loop Ramer-Douglas-Peucker with true point-to-segment distances.
// Iterative worklist keeps very densely sampled curves off the call stack.
function simplify(loop,error){
  const keep=new Set([0]),L=loop.length;let far=1,dist=0;
  for(let i=1;i<L;i++){const d=Math.hypot(loop[i][0]-loop[0][0],loop[i][1]-loop[0][1]);if(d>dist){far=i;dist=d;}}
  keep.add(far);const work=[[0,far],[far,L]];
  while(work.length){const [a,b]=work.pop(),s=segment(loop[a],loop[b%L]);let d=0,mi=-1;
    for(let i=a+1;i<b;i++){const e=segDistance(...loop[i],s);if(e>d){d=e;mi=i;}}
    if(d>error&&mi>=0){keep.add(mi);work.push([a,mi],[mi,b]);}
  }
  const p=[...keep].sort((a,b)=>a-b).map(i=>loop[i]);return p.length>=3?p:loop;
}

function preciseContour(F,W,H,x0,y0,cell,field){
  const next=new Map(),points=new Map(),at=(i,j)=>F[j*W+i],id=(i,j,v)=>(j*W+i)*2+v;
  const crossing=(i,j,v)=>{
    const key=id(i,j,v);if(points.has(key))return key;
    const a=x0+i*cell,b=y0+j*cell,isNegative=at(i,j)<0;let lo=0,hi=cell;
    // Resolve the actual stroke field, not a linearly interpolated grid value.
    for(let k=0;k<15;k++){const t=(lo+hi)/2,inside=field(a+(v?0:t),b+(v?t:0))<0;if(inside===isNegative)lo=t;else hi=t;}
    const t=(lo+hi)/2;points.set(key,[a+(v?0:t),b+(v?t:0)]);return key;
  };
  const link=(f,t)=>{if(next.has(f))throw new LibError('text3d(): detailed outline has an ambiguous duplicated edge.');next.set(f,t);};
  for(let j=0;j<H-1;j++)for(let i=0;i<W-1;i++){
    const a=at(i,j)<0,b=at(i+1,j)<0,c=at(i+1,j+1)<0,d=at(i,j+1)<0;if(a===b&&b===c&&c===d)continue;
    const B=()=>crossing(i,j,0),R=()=>crossing(i+1,j,1),T=()=>crossing(i,j+1,0),L=()=>crossing(i,j,1),code=(a?1:0)|(b?2:0)|(c?4:0)|(d?8:0);
    const middle=()=>field(x0+(i+.5)*cell,y0+(j+.5)*cell)<0;
    switch(code){
      case 1:link(B(),L());break;case 2:link(R(),B());break;case 3:link(R(),L());break;case 4:link(T(),R());break;
      case 5:if(middle()){link(B(),R());link(T(),L());}else{link(B(),L());link(T(),R());}break;
      case 6:link(T(),B());break;case 7:link(T(),L());break;case 8:link(L(),T());break;case 9:link(B(),T());break;
      case 10:if(middle()){link(R(),T());link(L(),B());}else{link(R(),B());link(L(),T());}break;
      case 11:link(R(),T());break;case 12:link(L(),R());break;case 13:link(B(),R());break;case 14:link(L(),B());break;
    }
  }
  const out=[];
  while(next.size){const first=next.keys().next().value,loop=[];let k=first;
    while(next.has(k)){loop.push(points.get(k));const n=next.get(k);next.delete(k);k=n;}
    if(k!==first||loop.length<3)throw new LibError('text3d(): detailed outline did not close.','Try a different weight or use quality=1.');
    out.push(loop);
  }
  return out;
}

const CACHE=new Map();let cachePoints=0;
export function detailedGlyphLoops(ch,path,w,square,quality){
  const key=JSON.stringify([ch,path,w,square,quality]);if(CACHE.has(key))return CACHE.get(key);
  const r=w/2,cell=Math.min(.16,Math.max(.07,r/3))/quality,curveError=cell*.012,st=preciseStrokes(path,curveError),all=st.flat(),segs=st.flatMap(s=>s.slice(1).map((b,i)=>segment(s[i],b)));
  if(!segs.length||segs.length>1024)throw new LibError('text3d(): detailed stroke count is outside its limit.');
  const pad=r+cell*2,x0=Math.min(...all.map(p=>p[0]))-r-2.37*cell,y0=Math.min(...all.map(p=>p[1]))-r-2.61*cell,x1=Math.max(...all.map(p=>p[0]))+pad,y1=Math.max(...all.map(p=>p[1]))+pad,W=Math.ceil((x1-x0)/cell)+1,H=Math.ceil((y1-y0)/cell)+1;
  if(W*H>250000)throw new LibError('text3d(): detailed glyph exceeds the bounded contour grid.','Lower quality or increase weight.');
  const field=(x,y)=>{
    let d=Infinity;
    for(const s of segs){if(Math.max(s.minX-x,x-s.maxX,s.minY-y,y-s.maxY)>d)continue;d=Math.min(d,segDistance(x,y,s,square));}
    return d-r||1e-10;
  };
  // Narrow-band raster: positive outside this padded neighborhood. O(stroke
  // support area) rather than testing every curve segment against every grid
  // cell. The sign is exact for the sampled polyline's stroke union.
  const F=new Float64Array(W*H).fill(cell*2);
  for(const s of segs){
    const ia=clamp(Math.floor((s.minX-pad-x0)/cell),0,W-1),ib=clamp(Math.ceil((s.maxX+pad-x0)/cell),0,W-1),ja=clamp(Math.floor((s.minY-pad-y0)/cell),0,H-1),jb=clamp(Math.ceil((s.maxY+pad-y0)/cell),0,H-1);
    for(let j=ja;j<=jb;j++)for(let i=ia;i<=ib;i++){
      const d=segDistance(x0+i*cell,y0+j*cell,s,square)-r||1e-10,idx=j*W+i;if(d<F[idx])F[idx]=d;
    }
  }
  const loops=preciseContour(F,W,H,x0,y0,cell,field).map(loop=>simplify(loop,cell*.03)),points=loops.reduce((sum,l)=>sum+l.length,0);
  if(!loops.length||points>6000)throw new LibError('text3d(): detailed outline exceeds its vertex limit.','Use fewer curves or a lower quality.');
  CACHE.set(key,loops);cachePoints+=points;
  while(CACHE.size>160||cachePoints>100000){const old=CACHE.keys().next().value;cachePoints-=CACHE.get(old).reduce((sum,l)=>sum+l.length,0);CACHE.delete(old);}
  return loops;
}
