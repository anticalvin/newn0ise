// Native curved decorative lettering and filled artwork. Uses the same
// continuous, checked transport frames as trim_path, never a world-axis texture
// projection. Static visual geometry; the author supplies its mounting route.
import { ShapeError } from './shapes.js';
import * as G from './geom.js';
import { trimPath } from './trim-path.js';
import { buildBVH } from './bvh.js';

const EPS=1e-9, finite=x=>Number.isFinite(x)&&Number.isFinite(Math.fround(x)), fail=(msg,hint)=>{throw new ShapeError('curve_art(): '+msg,hint);};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const upper=(a,x)=>{let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi)>>1;if(a[m]<=x)lo=m+1;else hi=m;}return lo;};
const dot=G.dot,cross=G.cross,sub=G.sub,add=G.add,mul=G.mul,len=G.len,norm=G.norm,lerp=G.lerp;

// Use an origin-visible rectangular envelope to obtain the exact same frames
// and nonlocal clearance/turn checks as the native trim tool. In contrast to
// trim geometry, do not emit its walls: the real source triangles are mapped.
function curveField(curve, normal, hy, hz, check){
  const raw=curve?.kind==='path'?curve.pts:curve;
  if(!Array.isArray(raw)||raw.length<2||raw.length>1024||raw.some(p=>!Array.isArray(p)||p.length!==3||!p.every(finite)))fail('curve needs path() or 2–1,024 finite 3D points.');
  const P=raw.map(p=>p.slice()),D=[0],T=[];
  for(let i=0;i<P.length-1;i++){const d=sub(P[i+1],P[i]),s=len(d);if(!(s>EPS))fail('two curve points coincide or are too close.');D.push(D.at(-1)+s);T.push(mul(d,1/s));}
  const total=D.at(-1);
  if(!finite(total)||len(sub(P[0],P.at(-1)))<=EPS)fail('art requires an open route with distinct start and end.','Leave a gap in wrapped signage or split it into separate pieces.');
  if(!Array.isArray(normal)||normal.length!==3||!normal.every(finite)||len(normal)<=EPS||len(cross(norm(normal),T[0]))<=EPS)fail('normal must be a finite nonzero direction not parallel to the starting tangent.');
  const outline={kind:'profile',pts:[[-hy,-hz],[hy,-hz],[hy,hz],[-hy,hz]]};
  let env;
  try{env=trimPath(outline,P,{normal,maxTris:8*P.length,check});}
  catch(e){if(e instanceof ShapeError)fail('unsafe path envelope: '+e.message.replace(/^trim_path\(\): /,''),e.hint);throw e;}
  if(env.pos.length!==3*(4*P.length+2))fail('unexpected curve frame count.');
  const Y=[],Z=[];
  for(let i=0;i<P.length;i++){
    const a=G.vtx(env,i*4),b=G.vtx(env,i*4+1),c=G.vtx(env,i*4+2);
    Y.push(mul(sub(b,a),.5/hy));Z.push(mul(sub(c,b),.5/hz));
  }
  function frame(s){
    const i=Math.min(P.length-2,Math.max(0,upper(D,s)-1)),d=D[i+1]-D[i],t=clamp((s-D[i])/d,0,1);
    return {i,t,p:lerp(P[i],P[i+1],t),y:lerp(Y[i],Y[i+1],t),z:lerp(Z[i],Z[i+1],t),dy:mul(sub(Y[i+1],Y[i]),1/d),dz:mul(sub(Z[i+1],Z[i]),1/d),x:T[i]};
  }
  const affine=T.every(t=>dot(t,T[0])>1-1e-13)&&Y.every(y=>len(sub(y,Y[0]))<1e-9)&&Z.every(z=>len(sub(z,Z[0]))<1e-9);
  return {P,D,T,total,frame,affine};
}

// Directional, conforming subdivision: only split actual artwork edges whose
// X span is too long. Adjacent triangles share each edge/plane cut ID, so even
// very thin SVG relief stays closed and its original colored regions survive.
function sliceX(m,step,limit,check){
  const box=G.bbox(m),width=box.size[0],N=Math.ceil(width/step-1e-12),pos=Array.from(m.pos),idx=[],mat=[],verts=new Map();
  const stations=[box.min[0]],xs=Array.from({length:m.pos.length/3},(_,i)=>m.pos[i*3]).sort((a,b)=>a-b);
  // Avoid almost coincident station/vertex cuts (their tiny slivers disappear
  // in float32). Snap a nearby plane to the exact original X coordinate.
  const snap=width*2e-7;
  for(let j=1;j<N;j++){
    const x=box.min[0]+width*j/N,i=upper(xs,x),a=xs[Math.max(i-1,0)],b=xs[Math.min(i,xs.length-1)],near=Math.abs(x-a)<=Math.abs(x-b)?a:b;
    stations.push(Math.abs(near-x)<snap?near:x);
  }
  stations.push(box.max[0]);
  const vx=i=>m.pos[i*3];
  const cut=(a,b,j)=>{
    if(a>b)[a,b]=[b,a];
    const key=a+','+b+','+j;let id=verts.get(key);if(id!==undefined)return id;
    const x=stations[j],t=(x-vx(a))/(vx(b)-vx(a));
    id=pos.length/3;pos.push(x,m.pos[a*3+1]+(m.pos[b*3+1]-m.pos[a*3+1])*t,m.pos[a*3+2]+(m.pos[b*3+2]-m.pos[a*3+2])*t);verts.set(key,id);return id;
  };
  for(let t=0;t<G.triCount(m);t++){
    const v=[0,1,2].map(k=>m.idx[t*3+k]),q=v.map(vx),lo=Math.min(...q),hi=Math.max(...q),first=Math.max(0,Math.min(N-1,upper(stations,lo)-1));
    // A triangle perpendicular to the route, or entirely inside one slab,
    // stays exactly as authored. Crossed triangles are clipped only in X.
    if(lo===hi||hi<=stations[first+1]){idx.push(...v);mat.push(m.mat[t]);}
    else for(let j=first;j<N&&stations[j]<hi;j++){
      const l=stations[j],h=stations[j+1],poly=[];
      for(let k=0;k<3;k++){
        const a=v[k],b=v[(k+1)%3],x=vx(a),y=vx(b);
        if(x>=l&&x<=h)poly.push(a);
        const cuts=x<y?[j,j+1]:[j+1,j];
        for(const k of cuts)if(stations[k]>Math.min(x,y)&&stations[k]<Math.max(x,y))poly.push(cut(a,b,k));
      }
      for(let k=1;k+1<poly.length;k++){idx.push(poly[0],poly[k],poly[k+1]);mat.push(m.mat[t]);}
      if(mat.length>limit)fail('artwork subdivision exceeds the bounded triangle budget.','Use coarser detail or separate the artwork.');
    }
    if(mat.length>limit)fail('artwork subdivision exceeds the bounded triangle budget.');
    if(t%1024===0)check?.();
  }
  return {pos:Float64Array.from(pos),idx:Uint32Array.from(idx),mat:Uint16Array.from(mat)};
}

// Dense glyphs already have many short contour edges. Midpoint refinement
// splits only long X spans, avoiding a global plane grazing a tiny stroke.
// A broad, low-density decorative band can choose efficient slab cuts instead.
function splitX(m,step,limit,check){
  let pos=Array.from(m.pos),idx=Array.from(m.idx),mat=Array.from(m.mat);
  for(let pass=0;pass<12;pass++){
    const nv=pos.length/3,mid=new Map(),I=[],M=[];let any=false;
    const half=(a,b)=>{const k=Math.min(a,b)*nv+Math.max(a,b);let v=mid.get(k);if(v==null){v=pos.length/3;for(let j=0;j<3;j++)pos.push((pos[a*3+j]+pos[b*3+j])*.5);mid.set(k,v);}return v;};
    const d2=(a,b)=>[0,1,2].reduce((n,k)=>n+(pos[a*3+k]-pos[b*3+k])**2,0);
    for(let t=0;t<mat.length;t++){
      const v=idx.slice(t*3,t*3+3),l=v.map((a,k)=>Math.abs(pos[a*3]-pos[v[(k+1)%3]*3])>step*(1+1e-12)),n=l.filter(Boolean).length,put=(a,b,c)=>{I.push(a,b,c);M.push(mat[t]);};
      if(!n)put(...v);
      else if(n===3){any=true;const a=half(v[0],v[1]),b=half(v[1],v[2]),c=half(v[2],v[0]);put(v[0],a,c);put(a,v[1],b);put(c,b,v[2]);put(a,b,c);}
      else if(n===1){any=true;const k=l.indexOf(true),a=v[k],b=v[(k+1)%3],c=v[(k+2)%3],h=half(a,b);put(a,h,c);put(h,b,c);}
      else{any=true;const k=l.indexOf(false),a=v[k],b=v[(k+1)%3],c=v[(k+2)%3],p=half(b,c),q=half(c,a);if(d2(a,p)<=d2(b,q)){put(a,b,p);put(a,p,q);}else{put(a,b,q);put(b,p,q);}put(q,p,c);}
      if(M.length>limit)fail('artwork subdivision exceeds the bounded triangle budget.','Use coarser detail or separate the artwork.');
      if(t%1024===0)check?.();
    }
    idx=I;mat=M;
    if(!any)return {pos:Float64Array.from(pos),idx:Uint32Array.from(idx),mat:Uint16Array.from(mat)};
  }
  fail('subdivision did not reach the requested X spacing.');
}

// Crossing check on the actual float32 mesh, normalized to the model size.
// Shrink triangles by 1e-5 about their centroids so legitimate shared vertices
// and edges do not count as interior intersections. This detects proper crossing
// and coplanar area overlap, not tangency or mathematically exact tiny contact.
function selfCrossing(mesh,check){
  const box=G.bbox(mesh),span=Math.max(...box.size);
  if(!(span>0))return true;
  const P=Float64Array.from(mesh.pos,(v,i)=>(Math.fround(v)-box.center[i%3])/span);
  const m={...mesh,pos:P},tree=buildBVH(m),nodes=tree.nodes;
  const ts=Array.from({length:tree.nt},(_,t)=>{
    const v=[0,1,2].map(k=>G.vtx(m,m.idx[t*3+k])),c=mul(add(add(v[0],v[1]),v[2]),1/3),p=v.map(a=>lerp(a,c,1e-5));
    return {p,n:norm(cross(sub(p[1],p[0]),sub(p[2],p[0]))),e:p.map((a,i)=>norm(sub(p[(i+1)%3],a))),min:[0,1,2].map(k=>Math.min(...p.map(v=>v[k]))),max:[0,1,2].map(k=>Math.max(...p.map(v=>v[k])))};
  });
  const eps=2e-14,ov=(a,b)=>!a.min.some((v,k)=>v>b.max[k]+eps||b.min[k]>a.max[k]+eps),interval=(a,n)=>{const v=a.map(p=>dot(p,n));return [Math.min(...v),Math.max(...v)];};
  function crosses(a,b){
    if(!ov(a,b))return false;
    // Separating-axis test for 3D triangles. Additional in-plane edge axes
    // cover exactly/nearly coplanar triangles without unstable line division.
    const sep=n=>{
      const l=len(n);if(l<1e-12)return false;const axis=mul(n,1/l),A=interval(a.p,axis),B=interval(b.p,axis);
      return A[1]<B[0]-eps||B[1]<A[0]-eps;
    };
    if(sep(a.n)||sep(b.n))return false;
    for(const e of a.e)if(sep(cross(a.n,e)))return false;
    for(const e of b.e)if(sep(cross(b.n,e)))return false;
    for(const x of a.e)for(const y of b.e)if(sep(cross(x,y)))return false;
    return true;
  }
  const todo=[[0,0]];let work=0,walk=0;
  while(todo.length){
    const [i,j]=todo.pop(),a=nodes[i],b=nodes[j];if(!ov(a,b))continue;
    if(++walk%4096===0)check?.();
    if(a.tris&&b.tris){
      for(const s of a.tris)for(const t of b.tris){
        if(s===t||(i===j&&s>t))continue;
        if(++work>2500000)fail('intersection review exceeds its bounded pair budget.','Split the graphic into separate parts.');
        const shared=[0,1,2].filter(k=>[0,1,2].some(j=>m.idx[s*3+k]===m.idx[t*3+j])).length;
        // Shared-edge faces can meet away from the common edge only if
        // coplanar and folded back. Consistent mesh winding and matching
        // face normals exclude that case.
        if(shared>=2&&dot(ts[s].n,ts[t].n)>-1+1e-9)continue;
        if(crosses(ts[s],ts[t]))return true;
      }
    }else if(i===j)todo.push([a.l,a.l],[a.l,a.r],[a.r,a.r]);
    else if(a.tris)todo.push([i,b.l],[i,b.r]);else if(b.tris)todo.push([a.l,j],[a.r,j]);else todo.push([a.l,b.l],[a.l,b.r],[a.r,b.l],[a.r,b.r]);
  }
  return false;
}

export function curveArt(art,curve,{along=null,offset=0,lift=0,normal=[0,0,1],detail=0,sampling="auto",maxTris=400000,check}={}){
  if((along!==null&&!finite(along))||!finite(offset)||!finite(lift)||!finite(detail)||detail<0)fail('along, offset, lift and detail must be finite; detail cannot be negative.');
  if(!["auto","adaptive","slices"].includes(sampling))fail("sampling should be auto, adaptive or slices.");
  const A=G.bbox(art),limit=Math.min(maxTris,65000),width=A.size[0],height=A.size[1],depth=A.size[2];
  if(!G.triCount(art)||G.triCount(art)>limit||!art.pos.every(finite))fail('provide a finite closed graphic within the triangle budget.');
  if(!A.size.every(x=>x>1e-7&&finite(x)))fail('artwork must have width, height and positive thickness in its XY plane.');
  const own=G.analyze(art);if(!own.watertight||own.inverted)fail('artwork must be a closed outward solid.');
  const hy=Math.max(Math.abs(offset-height/2),Math.abs(offset+height/2),1e-6),hz=Math.max(Math.abs(lift),Math.abs(lift+depth),1e-6);
  const F=curveField(curve,normal,hy,hz,check),center=along??F.total/2,start=center-width/2,end=center+width/2;
  if(start<-EPS||end>F.total+EPS)fail('artwork width falls beyond the open curve.','Lengthen the route, scale the graphic, or change along.');
  const step=Math.min(detail||width/48,width);
  if(step<width/512)fail('requested detail is finer than the 512-step width limit.','Use larger detail or separate the artwork.');
  const local=p=>[center+p[0]-A.center[0],p[1]-A.center[1]+offset,p[2]-A.min[2]+lift];
  const transform=p=>{const [s,y,z]=local(p),f=F.frame(s);return add(f.p,add(mul(f.y,y),mul(f.z,z)));};
  const jac=(s,y,z)=>{const f=F.frame(s);return [add(f.x,add(mul(f.dy,y),mul(f.dz,z))),f.y,f.z];};
  // Reject an envelope that folds or pinches across the artwork's complete
  // cross-section. Each linear station interval gets corner and interior tests.
  for(let i=0;i<F.D.length-1;i++){
    const a=Math.max(start,F.D[i]),b=Math.min(end,F.D[i+1]);if(b<=a)continue;
    for(const u of [.000001,.25,.5,.75,.999999])for(const y of [offset-height/2,offset+height/2])for(const z of [lift,lift+depth]){
      const J=jac(a+(b-a)*u,y,z);if(!(dot(J[0],cross(J[1],J[2]))>.15))fail('path bends too sharply for the artwork cross-section.','Use a smaller graphic or smoother/less tightly curved route.');
    }
  }
  const build=(style)=>{
  const m=F.affine?art:(style==="slices"?sliceX:splitX)(art,step,limit,check),pos=new Float64Array(m.pos.length);
  for(let i=0;i<m.pos.length;i+=3)pos.set(transform(m.pos.subarray(i,i+3)),i);
  const out={pos,idx:Uint32Array.from(m.idx),mat:Uint16Array.from(m.mat)},p32=Float32Array.from(pos),pv=i=>Array.from(p32.subarray(3*i,3*i+3)),tol=Math.max(1e-8,step*.14);
  for(let t=0;t<G.triCount(m);t++){
    const ids=[0,1,2].map(k=>m.idx[t*3+k]),a=ids.map(i=>G.vtx(m,i)),b=ids.map(pv),N=cross(sub(b[1],b[0]),sub(b[2],b[0]));
    if(!b.flat().every(finite)||!(len(N)>0))fail('graphic triangle collapses at GLB precision.','Use local coordinates or a thicker graphic.');
    const c=mul(add(add(a[0],a[1]),a[2]),1/3),J=jac(...local(c)),jv=e=>add(add(mul(J[0],e[0]),mul(J[1],e[1])),mul(J[2],e[2]));
    if(!(dot(N,cross(jv(sub(a[1],a[0])),jv(sub(a[2],a[0]))))>0))fail('a mapped triangle folds at the requested detail.','Use finer detail or smoother path sampling.');
    if(!F.affine){
      for(let k=0;k<3;k++){const j=(k+1)%3;if(len(sub(transform(lerp(a[k],a[j],.5)),lerp(b[k],b[j],.5)))>tol)fail('the art crosses too much curvature between samples.','Decrease detail or improve curve sampling.');}
      if(len(sub(transform(c),mul(add(add(b[0],b[1]),b[2]),1/3)))>tol)fail('the art crosses too much curvature inside a sample.','Decrease detail or improve curve sampling.');
    }
    if(t%1024===0)check?.();
  }
  const done=G.analyze(out);if(!done.watertight||done.inverted||done.components!==own.components||done.genus!==own.genus)fail('mapped graphic is not a closed outward solid with its original topology.');
  if(selfCrossing(out,check))fail('artwork has intersecting triangle interiors after wrapping.','Keep artwork layers disjoint; use a smoother, more open path.');
  return out;
  };
  if(sampling!=="auto")return build(sampling);
  // Broad, sparse art is much cheaper as slabs. Fine glyph contours prefer
  // adaptive edge splits. For an unstable discretization, retry exactly once
  // with the other sampler; it must pass every geometry and collision guard.
  const first=G.triCount(art)<256&&width/step>16?"slices":"adaptive";
  try{return build(first);}catch(e){
    if(!(e instanceof ShapeError)||F.affine||!/folds at|between samples|inside a sample|subdivision exceeds|review exceeds/.test(e.message))throw e;
    return build(first==="adaptive"?"slices":"adaptive");
  }
}
