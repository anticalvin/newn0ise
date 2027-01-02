// Clear actual generated crown geometry from occupied buildings without
// treating every overhanging tree as a collision. Road corridors are tested
// against uncut source segments, including those in adjacent chunks.
const species=new Set(['pine','tallpine','youngpine','silver','milkwood','jacaranda','thorn','gum','oak','palm','banana','flatcrown','mango']);
const cache=new WeakMap();
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function hull(points){points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const half=seq=>{const out=[];for(const p of seq){while(out.length>=2&&cross(out.at(-2),out.at(-1),p)<=0)out.pop();out.push(p);}return out.slice(0,-1);};return [...half(points),...half(points.slice().reverse())];}
function canopy(geometry){
 let q=cache.get(geometry);if(q)return q;const p=geometry.attributes.position,s=geometry.attributes.aSway,points=[];let y0=Infinity,y1=-Infinity,r=0;
 for(let i=0;i<p.count;i++){if(!(s.getX(i)>.01))continue;const x=p.getX(i),z=p.getZ(i),y=p.getY(i);points.push([x,z]);y0=Math.min(y0,y);y1=Math.max(y1,y);r=Math.max(r,Math.hypot(x,z));}
 q={p:hull(points),y0,y1,r};cache.set(geometry,q);return q;
}
const on=(a,b,c)=>Math.abs(cross(a,b,c))<1e-7&&c[0]>=Math.min(a[0],b[0])-1e-7&&c[0]<=Math.max(a[0],b[0])+1e-7&&c[1]>=Math.min(a[1],b[1])-1e-7&&c[1]<=Math.max(a[1],b[1])+1e-7;
function meets(a,b,c,d){const x=cross(a,b,c),y=cross(a,b,d),u=cross(c,d,a),v=cross(c,d,b);return x*y<0&&u*v<0||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);}
function inside(p,q){let won=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if(on(a,b,q))return true;if((a[1]>q[1])!==(b[1]>q[1])&&q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])won=!won;}return won;}
function intersects(a,b){if(!a.length||!b.length)return false;if(inside(a,b[0])||inside(b,a[0]))return true;for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++)if(meets(a[i],a[(i+1)%a.length],b[j],b[(j+1)%b.length]))return true;return false;}
const ring=p=>Array.from({length:p.length/2},(_,i)=>[p[2*i],p[2*i+1]]);
function top(rec,p,height){const b=rec.b;if(!Number.isFinite(b?.h))return Infinity;let hi=-Infinity;for(let i=0;i<p.length;i++){const a=p[i],z=p[(i+1)%p.length],n=Math.max(1,Math.ceil(Math.hypot(z[0]-a[0],z[1]-a[1])/4));for(let k=0;k<n;k++){const h=height(a[0]+(z[0]-a[0])*k/n,a[1]+(z[1]-a[1])*k/n);if(Number.isFinite(h))hi=Math.max(hi,h);}}return (Number.isFinite(b.gy)?b.gy:Number.isFinite(hi)?hi:Infinity)+Math.max(b.h,...(b.parts||[]).map(q=>q.h||0))+(b.rh||(/gabled|hipped/.test(b.rs||'')?.8:0));}
export function crownRadius(sp,geometry){return species.has(sp)&&geometry?canopy(geometry).r:0;}
export function canopyClear(index,height,sp,geometry,x,y,z,sx,sy,sz,yaw){
 if(!index?.near||!species.has(sp)||!geometry)return true;const q=canopy(geometry),r=q.r*Math.max(sx,sz),records=index.near(x,z,r+.2);if(!records.size||q.p.length<3)return true;
 const c=Math.cos(yaw),s=Math.sin(yaw),p=q.p.map(([u,v])=>[x+c*u*sx+s*v*sz,z-s*u*sx+c*v*sz]),bottom=y+q.y0*sy;
 for(const rec of records){if(x+r<rec.x0||x-r>rec.x1||z+r<rec.z0||z-r>rec.z1)continue;const b=ring(rec.pts);if(!intersects(p,b))continue;if(bottom<=top(rec,b,height)+.25)return false;}
 return true;
}
// Spatially indexed, actual lane-width road segments; callers retain the
// existing stone radius and margin. This does not add barriers/colliders.
export function roadEnvelope(segments,cell=64,bounds=[-Infinity,-Infinity,Infinity,Infinity]){
 const buckets=new Map(),maxHalf=segments.reduce((r,s)=>Math.max(r,s[4]/2),0);
 for(const s of segments){const [x,z,u,v]=s;for(let i=Math.floor(Math.max(bounds[0],Math.min(x,u))/cell);i<=Math.floor(Math.min(bounds[2],Math.max(x,u))/cell);i++)for(let j=Math.floor(Math.max(bounds[1],Math.min(z,v))/cell);j<=Math.floor(Math.min(bounds[3],Math.max(z,v))/cell);j++){const key=i+','+j;(buckets.get(key)||buckets.set(key,[]).get(key)).push(s);}}
 return (x,z,pad=0)=>{const r=maxHalf+pad,seen=new Set();for(let i=Math.floor((x-r)/cell);i<=Math.floor((x+r)/cell);i++)for(let j=Math.floor((z-r)/cell);j<=Math.floor((z+r)/cell);j++)for(const a of buckets.get(i+','+j)||[]){if(seen.has(a))continue;seen.add(a);const [u,v,p,q,w]=a,dx=p-u,dz=q-v,t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)));if(Math.hypot(x-u-dx*t,z-v-dz*t)<w/2+pad)return true;}return false;};
}

// Foliage roots belong to the visible near terrain, not the higher bilinear
// driving/DEM surface. Wait until road pressing publishes the final mesh.
export const grassGroundReady=t=>!!(t?.land&&t.terrain&&t.hf?.drawn&&!t.grassGroundPending);
export function grassSupport(world,x,z){const t=world.tileAt(x,z);return grassGroundReady(t)?t.hf.seen(x-t.ox,z-t.oz):world.heightAt(x,z);}
export function grassRoadClear(world,x,z,r){return !world.surfaceOn||!world.tileAt(x,z)?.data||world.graph.clearOfRoads(x,z,r);}
