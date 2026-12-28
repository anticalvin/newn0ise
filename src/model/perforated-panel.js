// Direct indexed decorative perforated sheet. One planar annulus per cell,
// triangulated as four sectors; shared row boundaries are split only where
// needed, including staggered T-junctions. No Boolean cutter approximations.
import { ShapeError, ear } from './shapes.js';

const TAU=2*Math.PI,MIN=1e-7,A_EPS=1e-10;
const fail=(msg,hint)=>{throw new ShapeError('perforated_panel(): '+msg,hint);};
const finite=v=>Number.isFinite(v)&&Number.isFinite(Math.fround(v));
const cross2=(a,b)=>a[0]*b[1]-a[1]*b[0];
const orient2=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const angle=p=>(Math.atan2(p[1],p[0])+TAU)%TAU;
const angleDist=(a,b)=>Math.min(Math.abs(a-b),TAU-Math.abs(a-b));
const lower=(a,x)=>{let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi)>>1;if(a[m]<x)lo=m+1;else hi=m;}return lo;};
const upper=(a,x)=>{let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi)>>1;if(a[m]<=x)lo=m+1;else hi=m;}return lo;};
const positive=(v,label)=>{if(!finite(v)||v<=MIN)fail(label+' must be greater than '+MIN+'.');};
function checkedHole(hole){
  const raw=hole?.pts;if(hole?.kind!=='profile'||!Array.isArray(raw)||raw.length<3||raw.length>256||raw.some(p=>!Array.isArray(p)||p.length!==2||!p.every(finite)))fail('hole needs a 2D profile of 3–256 finite points.');
  let P=raw.map(p=>p.slice());const area=P.reduce((s,p,i)=>s+cross2(p,P[(i+1)%P.length]),0);if(!Number.isFinite(area)||Math.abs(area)<=MIN*MIN)fail('hole outline is flat or collapsed.');if(area<0)P.reverse();
  let rays=P.map(angle),total=0;
  for(let i=0;i<P.length;i++){const j=(i+1)%P.length,gap=(rays[j]-rays[i]+TAU)%TAU;if(Math.hypot(...P[i])<=MIN||Math.hypot(P[i][0]-P[j][0],P[i][1]-P[j][1])<=MIN||!(gap>A_EPS&&gap<Math.PI-A_EPS))fail('hole must be an uncrossed outline visible from its origin.','Use a centered circle(), ellipse(), rrect() or star-shaped poly().');total+=gap;}
  if(Math.abs(total-TAU)>1e-6)fail('hole winds around its origin more than once.');
  const pivot=rays.indexOf(Math.min(...rays));P=P.slice(pivot).concat(P.slice(0,pivot));rays=P.map(angle);
  return {P,rays};
}
function rayPoint(H,a){
  const i=upper(H.rays,a),n=H.P.length,A=H.P[(i+n-1)%n],B=H.P[i%n],edge=[B[0]-A[0],B[1]-A[1]],ray=[Math.cos(a),Math.sin(a)],r=cross2(A,edge)/cross2(ray,edge);
  if(!(r>MIN)||!Number.isFinite(r))fail('hole ray does not reach its outline.');return [r*ray[0],r*ray[1]];
}

// A nearby existing hole vertex can serve as a sector boundary instead of
// creating a tiny collinear edge at the exact corner ray. Only take that
// shortcut when the segment from the outer corner is visibly unobstructed by
// the original outline. It changes triangulation, not the opening polygon.
function visibleFrom(c,v,i,P,eps){
  const n=P.length,prev=(i+n-1)%n,next=(i+1)%n;
  if(Math.abs(orient2(c,v,P[prev]))<=eps||Math.abs(orient2(c,v,P[next]))<=eps)return false;
  for(let k=0;k<n;k++){
    const j=(k+1)%n;if(k===i||j===i)continue;const a=P[k],b=P[j];
    const o=orient2(c,v,a),p=orient2(c,v,b),q=orient2(a,b,c),r=orient2(a,b,v);
    if((o>eps&&p>eps)||(o<-eps&&p<-eps)||(q>eps&&r>eps)||(q<-eps&&r<-eps))continue;
    if(Math.max(c[0],v[0])<Math.min(a[0],b[0])||Math.max(a[0],b[0])<Math.min(c[0],v[0])||Math.max(c[1],v[1])<Math.min(a[1],b[1])||Math.max(a[1],b[1])<Math.min(c[1],v[1]))continue;
    return false;
  }
  return true;
}

// Four annular sectors share straight radial boundaries. Each outer edge is
// represented once before triangulation; a later fan split incorporates row
// boundary T-junction points without multiplying hole-side subdivisions.
function cellTemplate(H,x0,x1,y0,y1){
  const C=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],rings=H.P.map((p,i)=>({p,a:H.rays[i],corners:[],source:i})),size=Math.max(x1-x0,y1-y0),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  for(let i=0;i<4;i++){
    const a=angle(C[i]);let entry=rings.find(r=>angleDist(r.a,a)<A_EPS);
    if(!entry){
      const hit=rayPoint(H,a),n=H.P.length,k=upper(H.rays,a);
      for(const j of [(k+n-1)%n,k%n].sort((a,b)=>dist(H.P[a],hit)-dist(H.P[b],hit))){
        const p=H.P[j],local=Math.min(dist(p,H.P[(j+n-1)%n]),dist(p,H.P[(j+1)%n]));
        if(dist(p,hit)<local*.18&&visibleFrom(C[i],p,j,H.P,size*size*1e-13)){entry=rings.find(r=>r.source===j);break;}
      }
      if(!entry){entry={p:hit,a,corners:[]};rings.push(entry);}
    }entry.corners.push(i);
  }
  rings.sort((a,b)=>a.a-b.a);const m=rings.length,at=Array(4);rings.forEach((r,i)=>r.corners.forEach(c=>at[c]=i));
  const points=[...C,...rings.map(r=>r.p)],scale=Math.max(x1-x0,y1-y0),normed=points.map(p=>p.map(v=>v/scale));
  const sectors=[];let arcEdges=0;
  for(let side=0;side<4;side++){
    const next=(side+1)%4,a=at[side],b=at[next],arc=[a];for(let j=a;j!==b;){j=(j+1)%m;arc.push(j);if(arc.length>m)fail('sector wraps the hole unexpectedly.');}arcEdges+=arc.length-1;
    const ids=[side,next,...arc.reverse().map(j=>j+4)],poly=ids.map(i=>normed[i]);
    const want=poly.reduce((s,p,i)=>s+cross2(p,poly[(i+1)%poly.length]),0),raw=ear(poly),tris=raw.map(t=>t.map(i=>ids[i]));
    let sum=0,third=-1,borderTri=-1;
    for(let k=0;k<tris.length;k++){
      const t=tris[k],ar=orient2(normed[t[0]],normed[t[1]],normed[t[2]]);if(!(ar>0))fail('sector triangulation collapses; opening is too close to the cell boundary.','Reduce the hole size or use a less extreme aspect ratio.');sum+=ar;
      if(t.includes(side)&&t.includes(next)){if(borderTri>=0)fail('sector has a duplicate outer edge.');borderTri=k;third=t.find(x=>x!==side&&x!==next);}
    }
    if(tris.length!==ids.length-2||borderTri<0||Math.abs(sum-want)>1e-10*Math.max(1,want))fail('sector triangulation could not preserve the outline.','Try a simpler hole profile.');
    // Confirm every boundary segment is present exactly once, every inner
    // diagonal twice. This also catches an invalid triangulator fallback.
    const edges=new Map(),ek=(x,y)=>Math.min(x,y)+':'+Math.max(x,y);
    for(const t of tris)for(let j=0;j<3;j++){const k=ek(t[j],t[(j+1)%3]);edges.set(k,(edges.get(k)||0)+1);}
    const border=new Set(ids.map((x,i)=>ek(x,ids[(i+1)%ids.length])));
    if([...edges].some(([k,c])=>c!==(border.has(k)?1:2))||[...border].some(k=>edges.get(k)!==1))fail('sector triangulation lost an outline edge.');
    sectors.push({tris:tris.filter((_,i)=>i!==borderTri),third});
  }
  if(arcEdges!==m)fail('sector boundaries do not go around the hole exactly once.');
  return {hole:rings.map(r=>r.p),sectors};
}

function axisCheck(a,label){for(let i=1;i<a.length;i++)if(!(Math.fround(a[i])>Math.fround(a[i-1])))fail(label+' collapses at GLB precision.');return a;}
function rowGrid(w,innerW,px,cols,odd){
  const n=odd?cols-1:cols,lo=-innerW/2,centers=Array.from({length:n},(_,i)=>lo+px*(i+(odd?1:.5)));
  const X=[-w/2,...Array.from({length:n-1},(_,i)=>lo+px*(i+(odd?1.5:1))),w/2];return {n,centers,X:axisCheck(X,'cell boundary')};
}
const between=(a,x0,x1)=>a.slice(lower(a,x0),upper(a,x1));

export function perforatedPanel(w,h,cols,rows,hole,depth,{border=0,stagger=false,maxTris=400000,check}={}){
  positive(w,'width');positive(h,'height');positive(depth,'depth');
  if(!Number.isInteger(cols)||!Number.isInteger(rows)||cols<1||cols>256||rows<1||rows>256)fail('cols and rows must be from 1 to 256.');
  if(stagger&&cols<2)fail('staggered panels need at least two columns.');
  if(!finite(border)||border<0||2*border>=Math.min(w,h))fail('border must be non-negative and leave space for the opening field.');
  const H=checkedHole(hole),innerW=w-2*border,innerH=h-2*border,px=innerW/cols,py=innerH/rows;
  for(const [x,y] of H.P)if(!(Math.abs(x)<px/2-MIN&&Math.abs(y)<py/2-MIN))fail('hole profile is too large for its cell; adjacent openings need solid web between them.','Use fewer rows/columns, a smaller hole or a thinner border.');
  const count=cols*rows-(stagger?Math.floor(rows/2):0);
  if(count*(4*H.P.length+8)>maxTris)fail('requested holes exceed the triangle budget.','Use fewer openings/profile points.');
  const even=rowGrid(w,innerW,px,cols,false),odd=stagger?rowGrid(w,innerW,px,cols,true):even,grid=Array.from({length:rows},(_,r)=>stagger&&r%2?odd:even),Y=axisCheck([-h/2,...Array.from({length:rows-1},(_,i)=>-innerH/2+(i+1)*py),h/2],'row boundary'),seams=[];
  for(let r=0;r<=rows;r++)seams.push(axisCheck([...new Set([...(grid[r-1]?.X??[]),...(grid[r]?.X??[])])].sort((a,b)=>a-b),'staggered seam'));
  const cache=new Map(),cells=[];let expected=0;
  for(let r=0;r<rows;r++){
    const g=grid[r],o=g===odd&&stagger&&r%2,cy=-innerH/2+(r+.5)*py;
    for(let c=0;c<g.n;c++){
      const first=c===0,last=c===g.n-1,key=[o,first,last,r===0,r===rows-1].join(','),cx=g.centers[c];
      if(!cache.has(key))cache.set(key,cellTemplate(H,-px*(o&&first?1:.5)-(first?border:0),px*(o&&last?1:.5)+(last?border:0),-py/2-(r===0?border:0),py/2+(r===rows-1?border:0)));
      const t=cache.get(key),x0=g.X[c],x1=g.X[c+1],y0=Y[r],y1=Y[r+1],bottom=between(seams[r],x0,x1),top=between(seams[r+1],x0,x1).reverse();
      if(bottom.length<2||top.length<2)fail('staggered cell seam is missing its endpoints.');
      expected+=4*t.hole.length+8+2*(bottom.length+top.length-4)+2*((r===0?bottom.length-1:0)+(r===rows-1?top.length-1:0)+(first?1:0)+(last?1:0));
      if(expected>maxTris)fail('requested detail needs more than '+maxTris+' triangles.','Lower the hole/profile count.');
      cells.push({t,cx,cy,x0,x1,y0,y1,bottom,top,first,last,bottomEdge:r===0,topEdge:r===rows-1});
    }
    check?.();
  }
  const pos=[],idx=[],shared=new Map(),pair=(x,y)=>{const i=pos.length/3;pos.push(x,y,depth/2,x,y,-depth/2);return [i,i+1];},outer=(x,y)=>{const k=x+','+y;if(!shared.has(k))shared.set(k,pair(x,y));return shared.get(k);};
  const skin=(a,b,c)=>idx.push(a[0],b[0],c[0],a[1],c[1],b[1]),outside=(a,b)=>idx.push(a[0],a[1],b[1],a[0],b[1],b[0]),inside=(a,b)=>idx.push(a[0],b[0],b[1],a[0],b[1],a[1]);
  for(let i=0;i<cells.length;i++){
    const c=cells[i],corners=[outer(c.x0,c.y0),outer(c.x1,c.y0),outer(c.x1,c.y1),outer(c.x0,c.y1)],rings=c.t.hole.map(p=>pair(c.cx+p[0],c.cy+p[1])),all=[...corners,...rings],sides=[c.bottom.map(x=>outer(x,c.y0)),[corners[1],corners[2]],c.top.map(x=>outer(x,c.y1)),[corners[3],corners[0]]];
    for(let s=0;s<4;s++){
      const {tris,third}=c.t.sectors[s],edge=sides[s];for(const t of tris)skin(...t.map(j=>all[j]));
      for(let j=0;j<edge.length-1;j++){skin(edge[j],edge[j+1],all[third]);if([c.bottomEdge,c.last,c.topEdge,c.first][s])outside(edge[j],edge[j+1]);}
    }
    for(let j=0;j<rings.length;j++)inside(rings[j],rings[(j+1)%rings.length]);if(i%64===0)check?.();
  }
  if(idx.length/3!==expected)fail('panel triangle count does not match its bounded topology.');
  const f=Float32Array.from(pos);
  for(let i=0;i<idx.length;i+=3){const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3,u=[f[b]-f[a],f[b+1]-f[a+1],f[b+2]-f[a+2]],v=[f[c]-f[a],f[c+1]-f[a+1],f[c+2]-f[a+2]],z=u[0]*v[1]-u[1]*v[0];if(!(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],z)>0)||(u[2]===0&&v[2]===0&&!(z*f[a+2]>0)))fail('an opening or web collapses at GLB precision.','Use smaller local coordinates or fewer profile points.');}
  return {pos:Float64Array.from(pos),idx:Uint32Array.from(idx),mat:new Uint16Array(idx.length/3)};
}
