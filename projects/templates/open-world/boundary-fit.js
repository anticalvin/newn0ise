// Exact tile-space clearance for invented walls, against the mapped OSM building polygons.
// Surface is a raster for broad placement, not a substitute for the final physical footprint.
// Treat touching faces as a legitimate join; remove only meaningful area penetration.
const SIZE=16, key=(i,j)=>i+','+j;
const polygon=p=>Array.isArray(p)&&p.length>=6&&p.length%2===0&&p.every(Number.isFinite)?Array.from({length:p.length/2},(_,i)=>[p[2*i]/10,p[2*i+1]/10]):null;
function clip(p,axis,value,sign){
 const o=[];for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[j],b=p[i],da=(a[axis]-value)*sign,db=(b[axis]-value)*sign;if((da>=0)!==(db>=0)){const u=da/(da-db);o.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]);}if(db>=0)o.push(b);}return o;
}
function overlapPolygon(points,x,z,yaw,b,stretch=1){
 const c=Math.cos(yaw),s=Math.sin(yaw),tol=.018,minX=b[0]*stretch+tol,maxX=b[3]*stretch-tol,minZ=b[2]+tol,maxZ=b[5]-tol;
 // Narrow wire rails may have small depth, so do not erase the test entirely.
 const a=Math.min(minX,b[0]*stretch+(b[3]-b[0])*stretch*.1),d=Math.max(maxX,b[3]*stretch-(b[3]-b[0])*stretch*.1),e=Math.min(minZ,b[2]+(b[5]-b[2])*.1),f=Math.max(maxZ,b[5]-(b[5]-b[2])*.1);
 let p=points.map(([X,Z])=>[(X-x)*c-(Z-z)*s,(X-x)*s+(Z-z)*c]);for(const [axis,value,sign] of [[0,a,1],[0,d,-1],[1,e,1],[1,f,-1]]){p=clip(p,axis,value,sign);if(p.length<3)return [];}return p;
}
const areaOf=p=>{let A=0;for(let i=0,j=p.length-1;i<p.length;j=i++)A+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return Math.abs(A)*.5;};
export function intersectionArea(points,x,z,yaw,b,stretch=1){return areaOf(overlapPolygon(points,x,z,yaw,b,stretch));}
export function boundaryIndex(tile){
 const grid=new Map();for(const b of tile.buildings||[])for(const q of [b,...(b.parts||[])]){const p=polygon(q.p);if(!p)continue;const xs=p.map(a=>a[0]),zs=p.map(a=>a[1]),a=Math.min(...xs),d=Math.max(...xs),e=Math.min(...zs),f=Math.max(...zs),r={id:b.id,p,a,d,e,f};for(let i=Math.floor(a/SIZE);i<=Math.floor(d/SIZE);i++)for(let j=Math.floor(e/SIZE);j<=Math.floor(f/SIZE);j++){const k=key(i,j);(grid.get(k)||grid.set(k,[]).get(k)).push(r);}}
 return {hit(q,b){if(!b)return null;
  // Stage.solid has a minimum .06m half-depth, even for thin mesh wire.
  // Union the actual mesh with that physical footprint; x collision is narrower.
  const center=(b[2]+b[5])*.5,half=Math.max(.06,(b[5]-b[2])*.5);
  if(half>(b[5]-b[2])*.5)b=[b[0],b[1],center-half,b[3],b[4],center+half];
  const x=q[1],z=q[3],yaw=q[4],k=q[8]||1,c=Math.cos(yaw),s=Math.sin(yaw),P=[b[0]*k,b[3]*k].flatMap(a=>[b[2],b[5]].map(d=>[x+a*c+d*s,z-a*s+d*c])),xs=P.map(a=>a[0]),zs=P.map(a=>a[1]),a=Math.min(...xs),d=Math.max(...xs),e=Math.min(...zs),f=Math.max(...zs),seen=new Set();for(let i=Math.floor(a/SIZE);i<=Math.floor(d/SIZE);i++)for(let j=Math.floor(e/SIZE);j<=Math.floor(f/SIZE);j++)for(const r of grid.get(key(i,j))||[]){if(seen.has(r)||r.a>=d||r.d<=a||r.e>=f||r.f<=e)continue;seen.add(r);const area=intersectionArea(r.p,x,z,yaw,b,k);if(area>.001)return {id:r.id,area};}return null;}};
}
// Matched to the renderer: shared miter at each corner, bounded to avoid long
// spikes on very sharp bends. Adjacent strips meet on one row, not coplanar quads.
export function ribbonRows(path,width=1){
 const P=[];for(const p of path)if(!P.length||Math.hypot(p[0]-P.at(-1)[0],p[1]-P.at(-1)[1])>=.1)P.push(p);
 const D=[];for(let i=1;i<P.length;i++){const x=P[i][0]-P[i-1][0],z=P[i][1]-P[i-1][1],l=Math.hypot(x,z);D.push({x:x/l,z:z/l,l});}
 const M=P.map((_,i)=>{const a=D[i-1]||D[i],b=D[i]||D[i-1];if(!a||!b)return null;if(a!==b&&(a.x*b.x+a.z*b.z<-.45||Math.min(a.l,b.l)<width*1.6))return null;let x=-a.z-b.z,z=a.x+b.x,n=Math.hypot(x,z);if(n<.10)return [-b.z,b.x];x/=n;z/=n;let m=Math.min(1.7,1/Math.max(.1,-x*b.z+z*b.x));const u=Math.abs(x*a.x+z*a.z),v=Math.abs(x*b.x+z*b.z);if(u>1e-6)m=Math.min(m,a.l*.42/(width*u));if(v>1e-6)m=Math.min(m,b.l*.42/(width*v));return [x*m,z*m];});
 return {P,D,M};
}

// The one-metre ownership raster can leave a single dogleg between two long,
// nearly parallel runs. This is an inferred parcel line, not mapped surveyed
// geometry. Only remove a short, sub-metre wiggle when both flanks point the
// same way and the entire replacement chord is still on safe private ground.
// Street and explicit building/side-wall geometry must never enter this pass.
export function regularizeFenceRun(points, safe, clearChord = () => true) {
 const out=points.slice(),cos8=Math.cos(8*Math.PI/180),cos30=Math.cos(Math.PI/6);
 for(let i=0;i+3<out.length;){
  const [a,b,c,d]=out.slice(i,i+4),ab=[b[0]-a[0],b[1]-a[1]],bc=[c[0]-b[0],c[1]-b[1]],cd=[d[0]-c[0],d[1]-c[1]],len=v=>Math.hypot(...v),la=len(ab),lb=len(bc),lc=len(cd),dot=(u,v)=>u[0]*v[0]+u[1]*v[1];
  if(la<5||lc<5||lb<=.1||lb>2.5||dot(ab,cd)/(la*lc)<cos8||dot(ab,bc)/(la*lb)>cos30||dot(cd,bc)/(lc*lb)>cos30){i++;continue;}
  const ref=[ab[0]/la+cd[0]/lc,ab[1]/la+cd[1]/lc];if(Math.abs(bc[0]*ref[1]-bc[1]*ref[0])/len(ref)>1.55){i++;continue;}
  const chord=[d[0]-a[0],d[1]-a[1]],L=len(chord);if(L<10){i++;continue;}
  const along=p=>dot([p[0]-a[0],p[1]-a[1]],chord)/L,off=p=>Math.abs((p[0]-a[0])*chord[1]-(p[1]-a[1])*chord[0])/L,ub=along(b),uc=along(c);
  // Never bridge a fold-back, significant setback, or real corner. Endpoints
  // remain fixed; the replaced middle is within one ownership raster cell.
  if(ub<=0||uc<=ub||uc>=L||Math.max(off(b),off(c))>1.05){i++;continue;}
  let clear=true;const n=Math.ceil(L/.5);for(let k=1;k<n;k++){const u=k/n;if(!safe(a[0]+chord[0]*u,a[1]+chord[1]*u)){clear=false;break;}}
  if(!clear||!clearChord(a,d)){i++;continue;}out.splice(i+1,2);i=Math.max(0,i-1);
 }return out;
}

// A visible gate is an actual leaf folded alongside a surviving wall bay. Its
// centred mesh must not be rotated in the middle of the passage (it has no
// hinge at that point). Return null if we cannot place it without occupying the
// passage, another gap, a driveway/building or unsupported wall. The opening
// itself is independent and always remains traversable. Both wall directions
// use the same tangent calculation, including a side gate drawn backwards.
export const YARD_GATE_BOUNDS=Object.freeze([-.678,0,-.038,.678,1.35,.038]);
export const YARD_GATE_HALF=YARD_GATE_BOUNDS[3];
export function foldedYardGate(g,bays,valid,ground,clear=()=>true){
 const w=g.w,L=Math.hypot(w.x1-w.x0,w.z1-w.z0);if(L<.1)return null;
 const ux=(w.x1-w.x0)/L,uz=(w.z1-w.z0)/L,u=(g.x-w.x0)*ux+(g.z-w.z0)*uz;
 const gaps=w.gaps||[],gap=gaps.find(([c,r])=>Math.abs(c-u)<.02&&r>=YARD_GATE_HALF);if(!gap)return null;
 const span=YARD_GATE_HALF*2,intervals=bays.filter(([q])=>q[0]).map(([q,l])=>{const t=(q[1]-w.x0)*ux+(q[3]-w.z0)*uz;return[t-l/2,t+l/2];});
 const sides=[-1,1].sort((a,b)=>(b===1?L-u:u)-(a===1?L-u:u));
 for(const side of sides){const jamb=u+side*gap[1],end=jamb+side*span,lo=Math.min(jamb,end),hi=Math.max(jamb,end);if(lo<-.02||hi>L+.02||gaps.some(p=>p!==gap&&p[0]+p[1]>lo+.015&&p[0]-p[1]<hi-.015))continue;
  // Check the actual surviving placement, not merely the inferred line.
  if(![0,.25,.5,.75,1].every(f=>intervals.some(([a,b])=>{const t=jamb+side*span*f;return t>=a-.12&&t<=b+.12;})))continue;
  // Inward side is determined by valid lot ground; both sides of an internal
  // side wall can belong to the same lot. Select a deterministic valid face.
  for(const n of [-1,1])for(const inset of [.34,.5,.68]){
   const x=w.x0+ux*(jamb+side*YARD_GATE_HALF)-uz*n*inset,z=w.z0+uz*(jamb+side*YARD_GATE_HALF)+ux*n*inset;
   if(![-YARD_GATE_HALF,0,YARD_GATE_HALF].every(d=>[-.04,.04].every(e=>valid(x+ux*d-uz*e,z+uz*d+ux*e))))continue;
   const y0=ground(x-ux*YARD_GATE_HALF,z-uz*YARD_GATE_HALF),y1=ground(x+ux*YARD_GATE_HALF,z+uz*YARD_GATE_HALF);if(!Number.isFinite(y0)||!Number.isFinite(y1)||Math.abs(y0-y1)>.45)continue;
   const p={x,z,y:Math.min(y0,y1),yaw:Math.atan2(-uz*side,ux*side),jamb,end,inset};if(clear(p))return p;
  }
 }return null;
}

// Ground-level public carriageways and walkways are the actual rendered road
// mesh tops, including crossing joins/sidewalk strips (not a 2 m raster).
// Ignore painted markings, guardrails, vertical sides and overhead decks.
export function* publicRouteSteps(entries,size=1000){
 const grid=new Map(),streams=[],STRIDE=2**32;let n=0,seenCount=0;
 for(const {geometry:g,dx=0,dz=0} of entries){
  const P=g?.attributes?.position?.array,I=g?.index?.array,F=g?.attributes?.aRoad?.array;if(!P||!I||!F)continue;const streamId=streams.length;streams.push({P,I,F,dx,dz});
  for(let j=0;j<I.length;j+=3){
   if(++n%4000===0)yield;
   const a=I[j]*3,b=I[j+1]*3,c=I[j+2]*3;
   if(![a,b,c].every(k=>F[k+2]<=3||F[k+2]===6))continue;
   const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],up=uz*vx-ux*vz;
   if(up<=.4*Math.hypot(uy*vz-uz*vy,up,ux*vy-uy*vx)||up<.0001)continue;
   const x0=Math.min(P[a],P[b],P[c])+dx,x1=Math.max(P[a],P[b],P[c])+dx,z0=Math.min(P[a+2],P[b+2],P[c+2])+dz,z1=Math.max(P[a+2],P[b+2],P[c+2])+dz;
   if(x1< -4||z1< -4||x0>size+4||z0>size+4)continue;
   // Retain packed triangle offsets into the already-owned GPU source, not six arrays per triangle.
   const r=streamId*STRIDE+j;seenCount++;
   for(let i=Math.floor(Math.max(-4,x0)/SIZE);i<=Math.floor(Math.min(size+4,x1)/SIZE);i++)for(let k=Math.floor(Math.max(-4,z0)/SIZE);k<=Math.floor(Math.min(size+4,z1)/SIZE);k++){const id=key(i,k);(grid.get(id)||grid.set(id,[]).get(id)).push(r);}
  }
 }
 return {count:seenCount,hit(q,b){
  if(!b)return null;const x=q[1],z=q[3],yaw=q[4],k=q[8]||1,c=Math.cos(yaw),s=Math.sin(yaw),half=Math.max(.06,(b[5]-b[2])*.5),center=(b[5]+b[2])*.5,bb=[b[0],b[1],center-half,b[3],b[4],center+half],corners=[bb[0]*k,bb[3]*k].flatMap(a=>[bb[2],bb[5]].map(d=>[x+a*c+d*s,z-a*s+d*c])),xs=corners.map(a=>a[0]),zs=corners.map(a=>a[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),visited=new Set();
  const slope=Math.abs(q[10]||0)*Math.max(Math.abs(b[0]),Math.abs(b[3]))*k,y0=q[2]+b[1]-slope-(q[11]||0)-.45,y1=q[2]+b[4]+slope+.1;
  for(let i=Math.floor(x0/SIZE);i<=Math.floor(x1/SIZE);i++)for(let j=Math.floor(z0/SIZE);j<=Math.floor(z1/SIZE);j++)for(const code of grid.get(key(i,j))||[]){
   if(visited.has(code))continue;visited.add(code);const {P,I,F,dx,dz}=streams[Math.floor(code/STRIDE)],at=code%STRIDE,a=I[at]*3,b=I[at+1]*3,d=I[at+2]*3;
   if(x1<=Math.min(P[a],P[b],P[d])+dx||x0>=Math.max(P[a],P[b],P[d])+dx||z1<=Math.min(P[a+2],P[b+2],P[d+2])+dz||z0>=Math.max(P[a+2],P[b+2],P[d+2])+dz)continue;
   const ys=[P[a+1],P[b+1],P[d+1]];if(Math.max(...ys)<y0||Math.min(...ys)>y1)continue;const r={p:[a,b,d].map(v=>[P[v]+dx,P[v+2]+dz]),ys,walk:[a,b,d].every(v=>F[v+2]===2||F[v+2]===6)};
   // A thick parallel boundary can touch the outer pavement edge while the walk remains clear. For pavers/kerbs require the wall axis itself to enter, rather than removing an entire legal fence for a grazing face. Asphalt/path strips retain full physical clearance.
   const testBounds=r.walk?[bb[0],bb[1],center-.035,bb[3],bb[4],center+.035]:bb;const overlap=overlapPolygon(r.p,x,z,yaw,testBounds,k),area=areaOf(overlap);if(area<=.004)continue;const [A,B,C]=r.p,U=[B[0]-A[0],B[1]-A[1]],V=[C[0]-A[0],C[1]-A[1]],det=U[0]*V[1]-U[1]*V[0];if(Math.abs(det)<1e-8)continue;let lo=Infinity,hi=-Infinity;for(const [p,d] of overlap){const X=x+p*c+d*s-A[0],Z=z-p*s+d*c-A[1],u=(X*V[1]-Z*V[0])/det,v=(U[0]*Z-U[1]*X)/det,Y=r.ys[0]+u*(r.ys[1]-r.ys[0])+v*(r.ys[2]-r.ys[0]);lo=Math.min(lo,Y);hi=Math.max(hi,Y);}if(hi>=y0&&lo<=y1)return {area};
  }return null;
 }};
}
export function publicRouteIndex(entries,size){const g=publicRouteSteps(entries,size);let r;do r=g.next();while(!r.done);return r.value;}
