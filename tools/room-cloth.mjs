// Drops a duvet on the bed and hangs the curtains: a small position-based cloth solver, run once. node tools/room-cloth.mjs -> assets/room-surf/cloth.bin
// File: for each piece u16 columns, u16 rows, then x y z as i16 millimetres/10 (piece's own origin). Pieces: duvet, throw, curtain.
import fs from 'node:fs';
let seed=7;const rnd=()=>((seed=Math.imul(seed^seed>>>15,2246822519)+0x9e3779b9>>>0)/2**32);
const noise=(x,y)=>Math.sin(x*3.1+y*1.7+1.3)*.5+Math.sin(x*7.3-y*5.1)*.3+Math.sin(x*13.7+y*11.3+2)*.2;
function drape({w,d,nx,nz,loose,start,solid,pin,steps=900,g=-6,drag=.985,rub=.55,bend=.25}){
  const n=nx*nz,p=new Float64Array(n*3),q=new Float64Array(n*3),rx=w*loose/(nx-1),rz=d*loose/(nz-1),links=[];
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i;start(i/(nx-1),j/(nz-1),k*3,p);
    const L=(a,b,r,s)=>{if(a<nx&&a>=0&&b<nz)links.push([k,b*nx+a,r,s])};
    L(i+1,j,rx,1);L(i,j+1,rz,1);L(i+1,j+1,Math.hypot(rx,rz),.4);L(i-1,j+1,Math.hypot(rx,rz),.4);L(i+3,j,rx*3,bend);L(i,j+3,rz*3,bend)}
  q.set(p);const dt=1/90,out=[0,0,0];
  for(let s=0;s<steps;s++){
    for(let k=0;k<n*3;k+=3){const vx=(p[k]-q[k])*drag,vy=(p[k+1]-q[k+1])*drag,vz=(p[k+2]-q[k+2])*drag;q[k]=p[k];q[k+1]=p[k+1];q[k+2]=p[k+2];p[k]+=vx;p[k+1]+=vy+g*dt*dt;p[k+2]+=vz}
    for(let it=0;it<14;it++){
      for(const [a,b,r,st] of links){const A=a*3,B=b*3,x=p[B]-p[A],y=p[B+1]-p[A+1],z=p[B+2]-p[A+2],l=Math.hypot(x,y,z)||1e-9;if(st<1&&st!==.4&&l>r)continue;const c=(l-r)/l*.5*st;p[A]+=x*c;p[A+1]+=y*c;p[A+2]+=z*c;p[B]-=x*c;p[B+1]-=y*c;p[B+2]-=z*c}
      if(pin)pin(p,nx,nz);
    }
    for(let k=0;k<n*3;k+=3){out[0]=p[k];out[1]=p[k+1];out[2]=p[k+2];if(solid(out)){p[k]=out[0];p[k+1]=out[1];p[k+2]=out[2];q[k]+=(p[k]-q[k])*rub;q[k+1]=p[k+1];q[k+2]+=(p[k+2]-q[k+2])*rub}}
  }
  return {nx,nz,p};
}
const T=.012; // how thick the cloth is taken to be
const bed=(o,pil=[])=>{let hit=false;for(const [x,y,z,a,b,c] of pil){const dx=(o[0]-x)/(a+T),dy=(o[1]-y)/(b+T),dz=(o[2]-z)/(c+T),l=Math.hypot(dx,dy,dz);if(l<1&&l>0){o[0]=x+dx/l*(a+T);o[1]=y+dy/l*(b+T);o[2]=z+dz/l*(c+T);hit=true}}
  const hx=.51,hz=.965,top=.46;if(Math.abs(o[0])<hx+T&&Math.abs(o[2])<hz+T&&o[1]<top+T){const up=top+T-o[1],sx=hx+T-Math.abs(o[0]),sz=hz+T-Math.abs(o[2]);if(up<=sx&&up<=sz)o[1]=top+T;else if(sx<sz)o[0]=Math.sign(o[0])*(hx+T);else o[2]=Math.sign(o[2])*(hz+T);hit=true}
  if(o[0]<-.545){o[0]=-.545;hit=true}if(o[1]<T){o[1]=T;hit=true}return hit};
const lump=[[.05,.44,-.42,.17,.13,.5],[-.16,.44,.1,.14,.11,.22],[.2,.43,-.75,.2,.1,.15]];   // someone just got up
const duvet=drape({w:1.42,d:1.42,nx:84,nz:84,loose:1.1,steps:700,start:(u,v,k,p)=>{const x=(u-.5)*1.36+.06,z=(v-.5)*1.36-.3;p[k]=x+.012*noise(z*5,x*4);p[k+1]=.74+.05*noise(x*4,z*4)+.012*rnd();p[k+2]=z+.03*noise(x*4,z*3)},solid:o=>bed(o,lump)});
const thr=drape({w:.62,d:1.25,nx:44,nz:88,loose:1.06,steps:500,start:(u,v,k,p)=>{const x=(v-.5)*1.2+.16,z=(u-.5)*.55-.66+.06*Math.sin(v*5);p[k]=x;p[k+1]=.86+.03*noise(x*6,z*6)+.01*rnd();p[k+2]=z},
  solid:(()=>{const D=duvet,cell=new Map(),key=(a,b)=>Math.round(a/.03)*1000+Math.round(b/.03);for(let i=0;i<D.nx*D.nz;i++){const a=D.p[i*3],b=D.p[i*3+2],y=D.p[i*3+1];for(let q=-1;q<2;q++)for(let r=-1;r<2;r++){const k=key(a+q*.03,b+r*.03);if(!(cell.get(k)>=y))cell.set(k,y)}}
    return o=>{const h=cell.get(key(o[0],o[2]));let hit=bed(o,lump);if(h!==undefined&&o[1]<h+T&&h-o[1]<.12){o[1]=h+T;hit=true}return hit}})()});
/* a curtain gathered on rings: fullness 2.1, settled under its own weight, open to one side */
const rings=11,W=.44,HC=2.02,curtain=drape({w:.92,d:HC,nx:110,nz:70,loose:1,steps:420,g:-9,drag:.97,rub:.5,bend:.5,start:(u,v,k,p)=>{p[k]=u*W+.004*rnd();p[k+1]=-v*HC;p[k+2]=.042*Math.sin(u*rings*Math.PI*2)*(1-.15*v)+.006*rnd()},
  pin:(p,nx)=>{for(let i=0;i<nx;i++){const u=i/(nx-1);p[i*3]=u*W;p[i*3+1]=0;p[i*3+2]=.036*Math.sin(u*rings*Math.PI*2)}},solid:o=>{if(o[2]<-.07){o[2]=-.07;return true}return false}});
const parts=[];for(const c of [duvet,thr,curtain]){const b=Buffer.alloc(4+c.p.length*2);b.writeUInt16LE(c.nx,0);b.writeUInt16LE(c.nz,2);c.p.forEach((v,i)=>b.writeInt16LE(Math.round(v*1e4),4+i*2));parts.push(b);
  let y0=9,y1=-9;for(let i=1;i<c.p.length;i+=3){y0=Math.min(y0,c.p[i]);y1=Math.max(y1,c.p[i])}console.log(c.nx,c.nz,y0.toFixed(3),y1.toFixed(3))}
fs.writeFileSync('assets/room-surf/cloth.bin',Buffer.concat(parts));
