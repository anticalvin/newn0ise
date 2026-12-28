// Native continuous decorative trim with arc-length scale and roll stations.
// Closed loops use distributed parallel-transport holonomy correction, not
// coincident end caps or overlapping sweep pieces. This is visual modeling,
// not a cloth/engineering simulation or arbitrary body collision solver.
import { ShapeError } from './shapes.js';
import { add,sub,mul,dot,cross,len,norm } from './geom.js';

const EPS=1e-9,TAU=Math.PI*2,MAX_RINGS=2048,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const fail=(msg,hint)=>{throw new ShapeError('trim_path(): '+msg,hint);};
const finite=v=>Number.isFinite(v)&&Number.isFinite(Math.fround(v));
const pt=(p,n)=>Array.isArray(p)&&p.length===n&&p.every(finite);
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const cross2=(a,b)=>a[0]*b[1]-a[1]*b[0];
const angle=p=>(Math.atan2(p[1],p[0])+TAU)%TAU;
const upper=(a,x)=>{let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi)>>1;if(a[m]<=x)lo=m+1;else hi=m;}return lo;};

// Fan caps require the origin to see every outline edge. This guards simple
// convex/star-shaped trim sections while allowing rounded and asymmetric cuts.
function checkedProfile(profile){
  const P=profile?.pts;
  if(profile?.kind!=='profile'||!Array.isArray(P)||P.length<3||P.length>256||P.some(p=>!pt(p,2)))fail('profile needs 3–256 finite 2D points.');
  let Q=P.map(p=>p.slice()),area=Q.reduce((s,p,i)=>s+cross2(p,Q[(i+1)%Q.length]),0);
  if(!Number.isFinite(area)||Math.abs(area)<=EPS*EPS)fail('profile has no area.');
  if(area<0)Q.reverse();
  const rays=Q.map(angle);let total=0;
  for(let i=0;i<Q.length;i++){const j=(i+1)%Q.length,gap=(rays[j]-rays[i]+TAU)%TAU;
    if(Math.hypot(...Q[i])<=EPS||Math.hypot(Q[j][0]-Q[i][0],Q[j][1]-Q[i][1])<=EPS||!(gap>1e-9&&gap<Math.PI-1e-9))fail('profile must be an uncrossed outline visible from its origin.','Centre a convex or star-shaped profile around [0,0].');total+=gap;
  }
  if(Math.abs(total-TAU)>1e-6)fail('profile winds around its origin more than once.');return Q;
}
function checkedSections(st,closed){
  const input=st??[[0,1,1,0],[1,1,1,0]];
  if(!Array.isArray(input)||input.length<2||input.length>64)fail('sections needs 2–64 ordered stations.');
  const S=input.map((s,i)=>{if(!Array.isArray(s)||![2,3,4].includes(s.length)||!s.every(Number.isFinite)||!(s[1]>EPS)||!( (s[2]??s[1])>EPS)||Math.abs(s[3]??0)>36000)fail('station '+(i+1)+' must be [fraction,scaleX,scaleY,rollDegrees] with positive scales.');return [s[0],s[1],s[2]??s[1],s[3]??0];});
  if(S[0][0]!==0||S.at(-1)[0]!==1||S.some((s,i)=>i&&!(s[0]-S[i-1][0]>1e-9)))fail('station fractions must strictly increase from exactly 0 to 1.');
  const a=S[0],b=S.at(-1);
  if(closed&&(Math.abs(a[1]-b[1])>1e-9*Math.max(a[1],b[1])||Math.abs(a[2]-b[2])>1e-9*Math.max(a[2],b[2])||Math.abs((b[3]-a[3])/360-Math.round((b[3]-a[3])/360))>1e-9))fail('closed trim must have matching start/end scales and a whole-turn roll difference.');
  return S;
}
function sectionAt(S,s,smooth){
  const k=Math.min(S.length-2,Math.max(0,upper(S.map(p=>p[0]),s)-1)),a=S[k],b=S[k+1],t=clamp((s-a[0])/(b[0]-a[0]),0,1),u=smooth?t*t*(3-2*t):t;
  return {sx:a[1]+(b[1]-a[1])*u,sy:a[2]+(b[2]-a[2])*u,roll:a[3]+(b[3]-a[3])*t,span:b[0]-a[0],changes:a[1]!==b[1]||a[2]!==b[2]};
}
function sampledCurve(curve,closed,S,step,steps,smooth,maxRings){
  const raw=curve?.kind==='path'?curve.pts:curve;
  if(!Array.isArray(raw)||raw.length<2||raw.length>1024||raw.some(p=>!pt(p,3)))fail('curve needs path() or 2–1,024 finite 3D points.');
  const P=raw.map(p=>p.slice());
  if(closed&&len(sub(P[0],P.at(-1)))<EPS)P.pop();
  if(closed&&P.length<3)fail('a closed curve needs at least three distinct points.');
  if(closed)P.push(P[0]);
  const lengths=[0];for(let i=1;i<P.length;i++){const l=len(sub(P[i],P[i-1]));if(!(l>EPS)||!Number.isFinite(l))fail('two curve points coincide or are too close.');lengths.push(lengths.at(-1)+l);}
  const total=lengths.at(-1),eps=Math.max(EPS,total*1e-10);
  if(!finite(total))fail('curve length exceeds finite GLB precision.');
  if(lengths.slice(1).some((s,i)=>s-lengths[i]<=eps))fail('a curve interval is too small relative to the full path.','Remove redundant samples or split the trim.');
  // Define tangent frames at the authored nodes before inserting section
  // stations. Interpolate that tangent field across the original segment:
  // inserting a ring extremely close to an existing rounded-corner knot
  // must not suddenly reset its tangent to the straight segment direction.
  const seg=P.slice(1).map((p,i)=>norm(sub(p,P[i]))),N=seg.length;
  const authoredT=P.map((_,i)=>{if(!closed&&i===0)return seg[0];if(!closed&&i===N)return seg[N-1];const a=seg[(i-1+N)%N],b=seg[i%N];if(dot(a,b)<-.5)fail('curve turn is too sharp for stable trim.','Round the corner or split the trim.');return norm(add(a,b));});
  const nodes=[...lengths,...S.map(s=>s[0]*total)].sort((a,b)=>a-b),knots=[];
  for(const s of nodes)if(!knots.length||s-knots.at(-1)>eps)knots.push(s);
  knots[knots.length-1]=total;
  const D=[0];
  for(let i=0;i<knots.length-1;i++){
    const a=knots[i],b=knots[i+1],d=b-a,A=sectionAt(S,a/total,smooth),B=sectionAt(S,b/total,smooth),mid=sectionAt(S,(a+b)/2/total,smooth);
    const n=Math.max(1,step>0?Math.ceil(d/step):1,mid.changes?Math.ceil(steps*d/(total*mid.span)):1,Math.ceil(Math.abs(B.roll-A.roll)/20),closed?Math.ceil(12*d/total):1);
    if(D.length+n-(closed?1:0)>maxRings)fail('requested samples exceed the ring or triangle limit.','Increase step size or use fewer section steps/profile points.');
    for(let j=1;j<=n;j++)D.push(j===n?b:a+d*j/n);
  }
  if(closed)D.pop();
  const samples=D.map(s=>{const i=Math.min(P.length-2,Math.max(0,upper(lengths,s)-1)),f=clamp((s-lengths[i])/(lengths[i+1]-lengths[i]),0,1);return {p:mix(P[i],P[i+1],f),t:norm(mix(authoredT[i],authoredT[i+1],f))};});
  return {Q:samples.map(p=>p.p),T:samples.map(p=>p.t),D,total,eps};
}

const project=(v,t)=>sub(v,mul(t,dot(v,t)));
function transport(u,a,b){
  const axis=cross(a,b),s=len(axis),c=clamp(dot(a,b),-1,1);
  if(c<-1+1e-8)fail('curve reverses at a frame.','Smooth the turn or remove the reversal.');
  if(s<1e-12)return norm(project(u,b));
  const k=mul(axis,1/s),v=add(add(mul(u,c),mul(cross(k,u),s)),mul(k,dot(k,u)*(1-c)));
  return norm(project(v,b));
}
const rotate=(u,t,a)=>add(mul(u,Math.cos(a)),mul(cross(t,u),Math.sin(a)));
function frames(Q,T,closed,normal){
  const n=Q.length,count=closed?n:n-1,segments=Array.from({length:count},(_,i)=>{const v=sub(Q[(i+1)%n],Q[i]),l=len(v);if(!(l>EPS))fail('sampled path interval is too short.');return {t:mul(v,1/l),l};});
  const up=normal??(Math.abs(T[0][1])<.9?[0,1,0]:[1,0,0]);
  if(!pt(up,3)||len(up)<EPS||len(project(up,T[0]))<EPS*len(up))fail('initial normal is zero or parallel to the curve.','Choose a direction perpendicular to the starting tangent.');
  const U=[norm(cross(norm(project(up,T[0])),T[0]))];
  for(let i=1;i<n;i++)U.push(transport(U[i-1],T[i-1],T[i]));
  let correction=0;
  if(closed){const end=transport(U.at(-1),T.at(-1),T[0]);correction=Math.atan2(dot(T[0],cross(end,U[0])),clamp(dot(end,U[0]),-1,1));}
  return {U,segments,correction};
}

// Closest points of two finite line segments (not infinite lines). Return
// both fractions so a dense adjacent neighborhood can be distinguished from
// another part of the curve returning close to itself.
function segmentDistance(a,b,c,d){
  const p=sub(b,a),q=sub(d,c),r=sub(a,c),A=dot(p,p),B=dot(p,q),C=dot(p,r),E=dot(q,q),F=dot(q,r),den=A*E-B*B;
  let s=den>1e-14*A*E?clamp((B*F-C*E)/den,0,1):0,t=(B*s+F)/E;
  if(t<0){t=0;s=clamp(-C/A,0,1);}else if(t>1){t=1;s=clamp((B-C)/A,0,1);}
  return {d:len(sub(add(a,mul(p,s)),add(c,mul(q,t)))),s,t};
}
function clearanceCheck(Q,D,total,segments,radii,closed,clearance,eps,check){
  const n=Q.length,N=segments.length,boxes=segments.map((v,i)=>{const j=(i+1)%n,r=Math.max(radii[i],radii[j]);return {r,min:Q[i].map((p,k)=>Math.min(p,Q[j][k])-r),max:Q[i].map((p,k)=>Math.max(p,Q[j][k])+r)};});
  for(let i=0;i<N;i++){
    if(i%32===0)check?.();
    for(let j=i+2;j<N;j++){
      if(closed&&i===0&&j===N-1)continue;
      if(boxes[i].min.some((v,k)=>v>boxes[j].max[k]+clearance+eps||boxes[j].min[k]>boxes[i].max[k]+clearance+eps))continue;
      const m=segmentDistance(Q[i],Q[(i+1)%n],Q[j],Q[(j+1)%n]),radiusSum=boxes[i].r+boxes[j].r,limit=radiusSum+clearance;
      let gap=Math.abs(D[i]+m.s*segments[i].l-D[j]-m.t*segments[j].l);if(closed)gap=Math.min(gap,total-gap);
      // Distance along a straight/locally progressing run is not clearance
      // to a distinct return of the path, even if a user asks for a large
      // optional margin. A dangerous nonlocal approach has a materially
      // longer along-curve gap than its spatial closest distance.
      if(m.d<=eps||(m.d<limit&&gap>Math.max(radiusSum,m.d)*1.25))fail('nonlocal curve segments '+(i+1)+' and '+(j+1)+' are too close for the trim profile.','Increase path clearance or reduce the section width.');
    }
  }
}

export function trimPath(profile,curve,{sections,closed=false,step=0,steps=8,smooth=true,normal=null,clearance=0,maxTris=400000,check}={}){
  if(!finite(step)||step<0||!finite(clearance)||clearance<0)fail('step and clearance must be finite non-negative model distances.');
  if(!Number.isInteger(steps)||steps<1||steps>64)fail('steps must be from 1 to 64.');
  const P=checkedProfile(profile),S=checkedSections(sections,closed),m=P.length,maxRings=Math.min(MAX_RINGS,Math.floor(maxTris/(2*m)));
  const {Q,T,D,total,eps}=sampledCurve(curve,closed,S,step,steps,smooth,maxRings),n=Q.length;
  if(n<(closed?3:2)||2*m*n>maxTris)fail('trim exceeds the triangle budget.');
  const {U,segments,correction}=frames(Q,T,closed,normal),pos=[],radii=[],idx=[];
  for(let i=0;i<n;i++){
    const s=D[i]/total,{sx,sy,roll}=sectionAt(S,s,smooth),u=rotate(U[i],T[i],roll*Math.PI/180+correction*s),v=cross(T[i],u);
    let radius=0;for(const [x,y] of P){const offset=add(mul(u,x*sx),mul(v,y*sy)),p=add(Q[i],offset);if(!p.every(finite))fail('sampled coordinates exceed finite GLB precision.');radius=Math.max(radius,len(offset));pos.push(...p);}radii.push(radius);
  }
  clearanceCheck(Q,D,total,segments,radii,closed,clearance,eps,check);
  const vtx=i=>pos.slice(i*3,i*3+3);
  for(let i=0;i<segments.length;i++){
    const k=(i+1)%n,d=segments[i];
    for(let j=0;j<m;j++)if(dot(sub(vtx(k*m+j),Q[i]),T[i])<=eps||dot(sub(vtx(i*m+j),Q[k]),T[k])>=-eps)fail('neighboring section rings overlap at curve interval '+(i+1)+'.','Use a smaller trim, smoother path bend, or less densely sampled sharp corner.');
    for(let j=0;j<m;j++){
      const a=i*m+j,b=i*m+(j+1)%m,c=k*m+(j+1)%m,e=k*m+j;
      for(const ids of [[a,b,c],[a,c,e]]){
        const [A,B,C]=ids.map(vtx),face=cross(sub(B,A),sub(C,A)),center=mul(add(add(A,B),C),1/3),onCurve=add(Q[i],mul(d.t,clamp(dot(sub(center,Q[i]),d.t),0,d.l)));
        if(!(dot(face,sub(center,onCurve))>0))fail('profile folds inside out at curve interval '+(i+1)+'.','Use smaller scale/roll changes or increase the curve radius.');
        idx.push(...ids);
      }
    }
    if(i%64===0)check?.();
  }
  if(!closed){const a=pos.length/3,b=a+1,last=(n-1)*m;pos.push(...Q[0],...Q.at(-1));for(let j=0;j<m;j++){const k=(j+1)%m;idx.push(a,k,j,b,last+j,last+k);}}
  // Verify the actual indexed triangles survive local float32 conversion.
  const f=Float32Array.from(pos);for(let i=0;i<idx.length;i+=3){const [a,b,c]=idx.slice(i,i+3).map(v=>[f[v*3],f[v*3+1],f[v*3+2]]);if(!(len(cross(sub(b,a),sub(c,a)))>0))fail('detail collapses at GLB precision.','Use local coordinates or a coarser/larger trim.');}
  return {pos:Float64Array.from(pos),idx:Uint32Array.from(idx),mat:new Uint16Array(idx.length/3)};
}
