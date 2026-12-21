// Keep the itinerary in lon/lat across UTM changes. Project only the nearby
// bends into the current frame, and measure progress on segments, not nodes.
export function itinerary(points,name){
  const remaining=new Float64Array(points.length);
  for(let i=points.length-2;i>=0;i--){
    const [x,y]=points[i],[u,v]=points[i+1];
    remaining[i]=remaining[i+1]+Math.hypot((x-u)*111320*Math.cos(y*Math.PI/180),(y-v)*110900);
  }
  return {points,name,remaining};
}

export function locate(route,lon,lat){
  const {points,remaining}=route, scale=111320*Math.cos(lat*Math.PI/180);
  let distance=Infinity, index=0, t=0;
  for(let i=0;i<points.length-1;i++){
    const a=points[i], b=points[i+1];
    const x=(a[0]-lon)*scale,z=(lat-a[1])*110900;
    const dx=(b[0]-a[0])*scale,dz=(a[1]-b[1])*110900;
    const f=Math.max(0,Math.min(1,-(x*dx+z*dz)/(dx*dx+dz*dz||1)));
    const d=(x+dx*f)**2+(z+dz*f)**2;
    if(d<distance){distance=d;index=i;t=f;}
  }
  const a=points[index],b=points[index+1];
  return {index,distance:Math.sqrt(distance),remaining:remaining[index]*(1-t)+remaining[index+1]*t,
    point:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]};
}

// Clip projected road segments to a single national chunk. Adjacent chunks
// share an endpoint even when a single OSM segment spans several kilometres.
export function clipRoad(a,b,size){
  let lo=0,hi=1;
  for(let k=0;k<2;k++){
    const d=b[k]-a[k];
    if(!d){if(a[k]<0||a[k]>=size)return null;continue;}
    const p=-a[k]/d,q=(size-a[k])/d;
    lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q));
    if(lo>=hi)return null;
  }
  const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  return [at(lo),at(hi)];
}
