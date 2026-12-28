// Decorative relief thread geometry, not a garment manufacturing model.
// Actual rounded individual strands are evenly spaced along the centreline's
// arc length, each as a small smooth tube with closed hemispherical ends.
import { LibError } from './lib.js';
import { sub,add,mul,dot,cross,len,norm,lerp } from './geom.js';
const noop=()=>{},TAU=2*Math.PI;
const fail=(msg,hint='')=>{throw new LibError('stitch_line(): '+msg,hint);};
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<1e8);
function unit(v,why) {
 const l=len(v);if(!(l>1e-12)||!Number.isFinite(l))fail(why);
 return mul(v,1/l);
}
const close=(a,b,tol)=>(len(sub(a,b))<=tol);

function makeCurve(raw,closed,normal,normals) {
 const input=raw?.kind==='path'?raw.pts:raw;
 if(!Array.isArray(input)||input.length<2||input.length>2048||input.some(p=>!vec(p)))
   fail('curve must be a path() or a list of 2 to 2,048 actual [x,y,z] points.');
 let pts=input.slice(),ns;
 if(normals!==null){
   if(!Array.isArray(normals)||normals.length!==input.length||normals.some(p=>!vec(p)))
     fail('normals must supply one 3D direction per actual curve point (including rounded path() samples).');
   ns=normals.map(p=>unit(p,'each surface normal must be nonzero.'));
 }else{
   if(!vec(normal))fail('normal must be a nonzero [x,y,z] direction.');
   const n=unit(normal,'normal must be nonzero.');ns=pts.map(()=>n);
 }
 const span=pts.reduce((s,p)=>Math.max(s,len(sub(p,pts[0]))),0);
 const eps=Math.max(1e-10,span*1e-9);
 if(closed&&close(pts[0],pts.at(-1),eps)) {
   if(dot(ns[0],ns.at(-1))<.999)fail('repeated closed endpoint has a different surface normal.');
   pts.pop();ns.pop();
 }
 if(pts.length<(closed?3:2))fail('a closed curve needs at least three distinct points.');
 const nseg=closed?pts.length:pts.length-1, cum=[0], seg=[];
 for(let i=0;i<nseg;i++){
   const k=(i+1)%pts.length,d=sub(pts[k],pts[i]),l=len(d);
   if(!(l>eps))fail('duplicate or collapsed neighboring curve points.','Remove duplicate samples or use a simpler path.');
   if(dot(ns[i],ns[k])<-.01)fail('neighboring surface normals oppose each other.','Keep normals on a consistent side of the seam.');
   seg.push(mul(d,1/l));cum.push(cum.at(-1)+l);
 }
 const total=cum.at(-1);
 if(!(total>0)||!Number.isFinite(total)||total>1e8)fail('invalid curve length.');
 for(let i=1;i<seg.length;i++)if(dot(seg[i-1],seg[i])<-.94)fail('curve reverses direction at a corner.','Round the corner or split the seam.');
 if(closed&&dot(seg.at(-1),seg[0])<-.94)fail('closed curve reverses at its join.');
 const tangents=pts.map((_,i)=>{
   if(!closed&&i===0)return seg[0];
   if(!closed&&i===pts.length-1)return seg.at(-1);
   return unit(add(seg[(i+nseg-1)%nseg],seg[i%nseg]),'corner tangent reverses.');
 });
 function sample(s) {
   let d=closed?((s%total)+total)%total:Math.max(0,Math.min(total,s)),lo=0,hi=nseg;
   while(lo+1<hi){const mid=(lo+hi)>>1;if(cum[mid]<=d)lo=mid;else hi=mid;}
   const i=lo,k=(i+1)%pts.length,u=Math.max(0,Math.min(1,(d-cum[i])/(cum[i+1]-cum[i])));
   // Continuous bisector interpolation gives consistent lateral offsets across
   // rounded path samples. The base position itself stays on the authored polyline.
   const T=unit(lerp(tangents[i],tangents[k],u),'interpolated path tangent collapsed.');
   const requested=unit(lerp(ns[i],ns[k],u),'interpolated normal collapsed.');
   const S=unit(cross(T,requested),'surface normal points along the curve; supply a perpendicular direction.');
   const N=unit(cross(S,T),'surface frame collapsed.');
   return {p:lerp(pts[i],pts[k],u),N,S,T};
 }
 // Add the authored knots crossed by the dash to its regular sampling so a
 // thread never silently shortcuts a sparsely sampled curved base path.
 function parameters(from,to,steps) {
   const all=Array.from({length:steps+1},(_,j)=>({s:from+(to-from)*j/steps,k:j===0||j===steps?2:0}));
   if(closed){
     for(const v of cum.slice(0,-1))for(const shift of [-total,0,total]){const s=v+shift;if(s>from&&s<to)all.push({s,k:1});}
   }else for(const s of cum.slice(1,-1))if(s>from&&s<to)all.push({s,k:1});
   all.sort((a,b)=>a.s-b.s||b.k-a.k);
   // Avoid microscopic rings when an authored knot nearly coincides with an
   // evenly spaced arc sample. Prefer the knot, and always preserve the endpoints.
   const kept=[all[0]],tol=(to-from)/steps*.27;
   for(let i=1;i<all.length;i++){
     if(all[i].s-kept.at(-1).s>tol)kept.push(all[i]);
     else if(all[i].k>kept.at(-1).k)kept[kept.length-1]=all[i];
   }
   kept[0]={s:from,k:2};kept[kept.length-1]={s:to,k:2};
   if(kept.length>80)fail('one stitch crosses too many tiny curve samples.','Simplify the sampled curve or use shorter stitches.');
   return kept.map(v=>v.s);
 }
 return {total,sample,parameters};
}

function frames(center,reference,radius) {
 const f=[];
 for(let i=0;i<center.length;i++) {
   const d=i===0?sub(center[1],center[0]):i===center.length-1?sub(center[i],center[i-1]):sub(center[i+1],center[i-1]);
   const T=unit(d,'a stitch fold collapsed; round the path corner.');
   const S=unit(cross(T,reference[i]),'a stitch is too steep for its surface normal.');
   const N=unit(cross(S,T),'stitch frame collapsed.');
   if(i>0&&dot(T,f[i-1].T)<.25)fail('thread turns too sharply for a smooth rounded stitch.','Round the path, shorten stitches or reduce lateral shift/rise.');
   f.push({T,S,N});
 }
 for(let i=1;i<center.length-1;i++) {
   const ab=sub(center[i],center[i-1]),bc=sub(center[i+1],center[i]),ac=sub(center[i+1],center[i-1]);
   const crossLen=len(cross(ab,ac));
   if(crossLen>1e-20){
     const r=len(ab)*len(bc)*len(ac)/(2*crossLen);
     if(r<radius*1.25)fail('thread curvature is too tight for this radius.','Use a thinner strand, round the path, or lower the rise.');
   }
 }
 return f;
}

function roundedThread(center,reference,radius,radial,capSteps,positions,indices) {
 const f=frames(center,reference,radius),a=f[0],b=f.at(-1),p0=center[0],p1=center.at(-1),rings=[];
 const start=positions.length/3,indexStart=indices.length;positions.push(...sub(p0,mul(a.T,radius)));
 function ring(p,r,frame) {
   const first=positions.length/3;
   for(let k=0;k<radial;k++) {
     const theta=TAU*k/radial;
     positions.push(...add(p,add(mul(frame.S,r*Math.cos(theta)),mul(frame.N,r*Math.sin(theta)))));
   }
   rings.push(first);
 }
 for(let j=1;j<capSteps;j++){
   const theta=Math.PI*j/(2*capSteps);
   ring(sub(p0,mul(a.T,radius*Math.cos(theta))),radius*Math.sin(theta),a);
 }
 for(let j=0;j<center.length;j++)ring(center[j],radius,f[j]);
 for(let j=capSteps-1;j>=1;j--){
   const theta=Math.PI*j/(2*capSteps);
   ring(add(p1,mul(b.T,radius*Math.cos(theta))),radius*Math.sin(theta),b);
 }
 const end=positions.length/3;positions.push(...add(p1,mul(b.T,radius)));
 for(let i=0;i<radial;i++) {
   const j=(i+1)%radial;
   indices.push(start,rings[0]+i,rings[0]+j);
   for(let r=0;r<rings.length-1;r++){
     const u=rings[r]+i,v=rings[r]+j,c=rings[r+1]+i,d=rings[r+1]+j;
     indices.push(u,c,v,v,c,d);
   }
   indices.push(end,rings.at(-1)+j,rings.at(-1)+i);
 }
 // Verify each emitted local strand, without trying to infer collision against
 // an arbitrary external body. Translate for stable signed-volume accumulation.
 const origin=positions.slice(start*3,start*3+3);let volume=0;
 const P=i=>[positions[i*3]-origin[0],positions[i*3+1]-origin[1],positions[i*3+2]-origin[2]];
 for(let i=indexStart;i<indices.length;i+=3){
   const a=P(indices[i]),b=P(indices[i+1]),c=P(indices[i+2]);
   const area2=len(cross(sub(b,a),sub(c,a)));
   if(!Number.isFinite(area2)||area2<=radius*radius*1e-12)fail('a strand contains a collapsed triangle.','Use a thinner radius or simplify the curve.');
   volume+=dot(a,cross(b,c))/6;
 }
 if(!(volume>0)||!Number.isFinite(volume))fail('a strand has invalid signed volume.');

}

// Spacing is on the supplied centreline, before optional parallel-row offset.
// For open curves we center the evenly spaced run inside its endpoints; closed
// curves use equal spacing across the join with no duplicate start stitch.
export function stitchLine(curve,pitch,length,radius,{
 rise=radius*1.5,lift=radius,normal=[0,1,0],normals=null,closed=false,rows=1,rowGap=radius*5,lateral=0,
 arcSteps=8,radial=10,capSteps=3,maxTris=400000,check=noop
}={}) {
 if(![pitch,length,radius,rise,lift,rowGap,lateral].every(Number.isFinite)||radius<1e-9||length<=0||pitch<=0||
    radius>length*.22||length+2*radius>pitch*.96||rise<0||rise>length*.35||lift<0)
   fail('invalid relief dimensions: positive pitch/length/radius, radius ≤22% length, length plus caps must leave a gap, rise 0..35% length, nonnegative lift.');
 if(!Number.isInteger(rows)||rows<1||rows>4||rowGap<0||(rows>1&&rowGap<2.5*radius))
   fail('use one to four rows; multiple rows need positive separation of at least 2.5 strand radii.');
 if(!Number.isInteger(arcSteps)||arcSteps<4||arcSteps>32||!Number.isInteger(radial)||radial<6||radial>24||
    !Number.isInteger(capSteps)||capSteps<2||capSteps>6)
   fail('sampling limits: arc_steps 4..32, radial 6..24, cap_steps 2..6.');
 if(typeof closed!=='boolean')fail('closed must be true or false.');
 const c=makeCurve(curve,closed,normal,normals),L=c.total;
 if(Math.abs(lateral)+(rows-1)*rowGap/2>L*.3)fail('lateral row displacement is too large relative to the seam.');
 if(L<length+2*radius)fail('curve is shorter than one rounded stitch.');
 const n=closed?Math.floor(L/pitch):Math.floor((L-length-2*radius)/pitch)+1;
 if(n<(closed?2:1))fail('closed seam needs at least two stitches at this pitch.');
 const gap=closed?L/n:pitch,first=closed?gap/2:(L-(n-1)*gap)/2;
 if(n*rows>1800||n*rows*2*radial*(arcSteps+1+2*(capSteps-1))>maxTris)
   fail('stitch count exceeds the node or triangle budget.','Increase pitch, lower thread sampling, or split the seam.');
 const P=[],I=[];
 for(let row=0;row<rows;row++) {
   const offset=lateral+(row-(rows-1)/2)*rowGap;
   for(let i=0;i<n;i++){
     if(i%32===0)check();
     const s=first+i*gap,from=s-length/2,to=s+length/2,params=c.parameters(from,to,arcSteps);
     const center=[],reference=[];
     const cost=2*radial*(params.length+2*(capSteps-1));
     if(I.length/3+cost>maxTris)fail('additional sampled corners exceed the triangle budget.');
     for(const d of params){
       const q=c.sample(d),t=(d-from)/length,y=lift+rise*Math.sin(Math.PI*t)**2;
       center.push(add(q.p,add(mul(q.S,offset),mul(q.N,y))));
       reference.push(q.N);
     }
     roundedThread(center,reference,radius,radial,capSteps,P,I);
   }
 }
 return {pos:Float64Array.from(P),idx:Uint32Array.from(I),mat:new Uint16Array(I.length/3)};
}
