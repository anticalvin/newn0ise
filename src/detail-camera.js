/* Shared camera math for close inspection. Distances are in world units;
   a flat/needle-thin feature must remain frameable without a metre-scale floor. */
const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
export function frameDistance(radius,{fov=42,zoom=1,aspect=1,visible=1,padding=1.12}={}){
  const tan=Math.tan(clamp(fov,1,170)*Math.PI/360)/Math.max(.01,zoom);
  const half=Math.atan(tan*Math.min(clamp(visible,.4,1),Math.max(.04,aspect)));
  return Math.max(.001,Math.max(1e-7,radius)/Math.sin(half)*padding);
}
export function orbitLimits(distance,previousMax=60){
  return {minDistance:clamp(distance/16,.0005,.3),maxDistance:Math.max(60,previousMax,distance*2)};
}
export function detailClip(distance,previousFar=200){
  const near=Math.max(.0001,distance/180);
  return {near,far:Math.max(near*2,distance*60,previousFar)};
}
/* Keep the pick under the same line of sight. Aim at the actual surface, not
   the object's origin/bounding-box centre (e.g. a lamp lens on a whole van). */
export function detailPose({p,t,fov=42,zoom=1,far=200},point,span,aspect=1,visible=1){
  if(![p,t,point].every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite))||!Number.isFinite(span)||span<=0)return null;
  let dir=p.map((x,i)=>x-point[i]),len=Math.hypot(...dir);if(len<1e-7){dir=p.map((x,i)=>x-t[i]);len=Math.hypot(...dir);}if(len<1e-7)return null;
  const radius=Math.max(1e-6,Math.min(span*.10,len*.07));
  const d=Math.min(len*.82,frameDistance(radius,{fov,zoom,aspect,visible,padding:1.05}));
  if(d<.001)return null;
  return {p:point.map((x,i)=>x+dir[i]/len*d),t:point.slice(),fov,zoom,...detailClip(d,far),...orbitLimits(d),distance:d};
}
