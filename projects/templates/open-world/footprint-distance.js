// Exact planar distance between a simple footprint ring and a finite segment.
const inside=(p,x,z)=>{let c=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])c=!c;return c;};
const pointSegment = (x,z,ax,az,bx,bz) => {
  const dx=bx-ax,dz=bz-az,u=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x-ax-u*dx,z-az-u*dz);
};
function crosses(ax,az,bx,bz,cx,cz,dx,dz) {
  const a=bx-ax,b=bz-az,c=dx-cx,d=dz-cz,det=a*d-b*c;
  if (Math.abs(det)<1e-9) return false;
  const t=((cx-ax)*d-(cz-az)*c)/det,u=((cx-ax)*b-(cz-az)*a)/det;
  return t>=0&&t<=1&&u>=0&&u<=1;
}
export function ringDistance(p,ax,az,bx,bz) {
  if (inside(p,ax,az)||inside(p,bx,bz)) return 0;
  let best=Infinity;
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2) {
    const cx=p[i],cz=p[i+1],dx=p[j],dz=p[j+1];
    if(crosses(ax,az,bx,bz,cx,cz,dx,dz)) return 0;
    best=Math.min(best,pointSegment(cx,cz,ax,az,bx,bz),pointSegment(ax,az,cx,cz,dx,dz),pointSegment(bx,bz,cx,cz,dx,dz));
  }
  return best;
}
