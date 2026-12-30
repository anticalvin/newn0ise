// Shared, bounded metre-based road geometry. No dependencies on renderer or live simulation:
// the editor mesh, semantic mask, lane anchors and collider use the exact same sampled path.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), finite=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b, hypot=Math.hypot;
export const ROAD_DEFAULTS=Object.freeze({shape:'loop',length:100,radius:40,width:8,shoulder:.7,dashed:true,points:'[]',closed:false});
const fail=m=>{throw Error(m);};
const P=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function controls(p){
 const L=p.length,r=p.radius,s=p.shape;
 if(s==='straight')return {closed:false,points:[[0,-L/2],[0,L/2]]};
 if(s==='bend')return {closed:false,points:[[-r,0],[-r*.92,r*.39],[-r*.71,r*.71],[-r*.39,r*.92],[0,r],[L/2,r]]};
 if(s==='loop')return {closed:true,points:Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return [Math.sin(a)*r,Math.cos(a)*r*1.23]})};
 if(s!=='custom')fail('Choose a road shape.');
 if(typeof p.points!=='string'||p.points.length>2000)fail('Custom road point list is too large.');let q;try{q=JSON.parse(p.points||'[]');}catch{fail('Custom points must be JSON [[x,z],...].');}
 if(!Array.isArray(q)||q.length<(p.closed?3:2)||q.length>16||q.some(v=>!Array.isArray(v)||v.length!==2||!v.every(x=>finite(x,-110,110))))fail('Custom roads need 2–16 bounded [x,z] points (closed needs 3).');
 return {closed:!!p.closed,points:q};
}
const spline=(a,b,c,d,t)=>[0,1].map(i=>.5*((2*b[i])+(-a[i]+c[i])*t+(2*a[i]-5*b[i]+4*c[i]-d[i])*t*t+(-a[i]+3*b[i]-3*c[i]+d[i])*t*t*t));
export function roadGeometry(parameters={}){
 const p={...ROAD_DEFAULTS,...parameters};
 if(!finite(p.length,12,180)||!finite(p.radius,12,75)||!finite(p.width,4,14)||!finite(p.shoulder,0,2))fail('Road dimensions are outside the supported range.');
 const half=p.width/2+p.shoulder,{closed,points}=controls(p),N=points.length,n=closed?N:N-1;
 const at=i=>closed?points[(i+N*4)%N]:points[clamp(i,0,N-1)];
 let coarse=[];
 for(let i=0;i<n;i++){
  const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2),len=hypot(c[0]-b[0],c[1]-b[1]);
  if(len<Math.max(half*.8,2))fail('Road control points are too close together.');
  const m=Math.max(3,Math.ceil(len/.6));for(let k=0;k<m;k++)coarse.push(p.shape==='straight'?P(b,c,k/m):spline(a,b,c,d,k/m));
 }
 coarse.push(closed?[...coarse[0]]:[...points[N-1]]);
 let lengths=[0];for(let i=1;i<coarse.length;i++)lengths.push(lengths[i-1]+hypot(coarse[i][0]-coarse[i-1][0],coarse[i][1]-coarse[i-1][1]));
 const distance=lengths.at(-1);if(!finite(distance,12,620))fail('Road is too short or too long (12–620 m).');
 const steps=Math.ceil(distance/2),samples=[];let cursor=0;
 for(let i=0;i<=steps;i++){const s=distance*i/steps;while(cursor+1<lengths.length-1&&lengths[cursor+1]<s)cursor++;const t=(s-lengths[cursor])/Math.max(1e-7,lengths[cursor+1]-lengths[cursor]),q=P(coarse[cursor],coarse[cursor+1],clamp(t,0,1));samples.push({x:q[0],z:q[1],s});}
 for(let i=0;i<samples.length;i++){const a=samples[i?i-1:closed?samples.length-2:0],b=samples[i===steps?closed?1:steps:i+1],dx=b.x-a.x,dz=b.z-a.z,l=hypot(dx,dz);if(l<1e-6)fail('Road tangent is invalid.');Object.assign(samples[i],{tx:dx/l,tz:dz/l,nx:-dz/l,nz:dx/l});}
 if(closed)Object.assign(samples[steps],{...samples[0],s:distance});
 // Reject local folds in the road strip: every adjacent pair must retain forward progress on both edges.
 for(let i=0;i<steps;i++){const a=samples[i],b=samples[i+1],dx=b.x-a.x,dz=b.z-a.z;for(const u of [-half,half])if((dx+u*(b.nx-a.nx))*dx+(dz+u*(b.nz-a.nz))*dz<.18*(dx*dx+dz*dz))fail('This bend is too tight for the chosen carriageway and shoulder width.');}
 // Crossing centre lines require a separately authored junction. Do not generate overlapping colliders.
 const side=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
 for(let i=0;i<steps;i++)for(let j=i+2;j<steps;j++){if(closed&&i===0&&j===steps-1)continue;const a=samples[i],b=samples[i+1],c=samples[j],d=samples[j+1];if(side(a,b,c)*side(a,b,d)<-1e-6&&side(c,d,a)*side(c,d,b)<-1e-6)fail('A custom road crosses itself; use separate roads and a junction.');}
 return {samples,distance,closed,width:p.width,shoulder:p.shoulder,half,dashed:!!p.dashed,steps};
}
export function roadAt(path,distance,offset=0){const s=path.closed?((distance%path.distance)+path.distance)%path.distance:clamp(distance,0,path.distance),k=Math.min(path.steps-1,Math.floor(s/path.distance*path.steps)),a=path.samples[k],b=path.samples[k+1],t=(s-a.s)/Math.max(.001,b.s-a.s),x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,tx=a.tx+(b.tx-a.tx)*t,tz=a.tz+(b.tz-a.tz)*t,L=hypot(tx,tz)||1;return {x:x-tz/L*offset,z:z+tx/L*offset,yaw:Math.atan2(tx,tz),tx:tx/L,tz:tz/L};}
export const roadEdge=(q,u,y=.06)=>[q.x+q.nx*u,y,q.z+q.nz*u];
