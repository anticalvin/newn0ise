// Exact tile-space clearance for invented walls, against the mapped OSM building polygons.
// Surface is a raster for broad placement, not a substitute for the final physical footprint.
// Treat touching faces as a legitimate join; remove only meaningful area penetration.
const SIZE=16, key=(i,j)=>i+','+j;
const polygon=p=>Array.isArray(p)&&p.length>=6&&p.length%2===0&&p.every(Number.isFinite)?Array.from({length:p.length/2},(_,i)=>[p[2*i]/10,p[2*i+1]/10]):null;
function clip(p,axis,value,sign){
 const o=[];for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[j],b=p[i],da=(a[axis]-value)*sign,db=(b[axis]-value)*sign;if((da>=0)!==(db>=0)){const u=da/(da-db);o.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]);}if(db>=0)o.push(b);}return o;
}
export function intersectionArea(points,x,z,yaw,b,stretch=1){
 const c=Math.cos(yaw),s=Math.sin(yaw),tol=.018,minX=b[0]*stretch+tol,maxX=b[3]*stretch-tol,minZ=b[2]+tol,maxZ=b[5]-tol;
 // Narrow wire rails may have small depth, so do not erase the test entirely.
 const a=Math.min(minX,b[0]*stretch+(b[3]-b[0])*stretch*.1),d=Math.max(maxX,b[3]*stretch-(b[3]-b[0])*stretch*.1),e=Math.min(minZ,b[2]+(b[5]-b[2])*.1),f=Math.max(maxZ,b[5]-(b[5]-b[2])*.1);
 let p=points.map(([X,Z])=>[(X-x)*c-(Z-z)*s,(X-x)*s+(Z-z)*c]);for(const [axis,value,sign] of [[0,a,1],[0,d,-1],[1,e,1],[1,f,-1]]){p=clip(p,axis,value,sign);if(p.length<3)return 0;}let A=0;for(let i=0,j=p.length-1;i<p.length;j=i++)A+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return Math.abs(A)*.5;
}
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
