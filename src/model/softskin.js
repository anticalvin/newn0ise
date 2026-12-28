// Static sewn soft-prop surfaces. A bounded two-dimensional membrane relaxation
// produces a normalized visual bulge, then an authored seam band and gathered
// wrinkles. No material strength, physical pressure, gas or load calculations.
// Closed height-graph skins (top/bottom) with a shared sewn rim are easy to reason
// about, inspect, export and keep free of holes. Same evaluator for page and CLI.
import { LibError, rng } from './lib.js';

const opErr = (op, reason, hint='') => { throw new LibError(op+'(): '+reason,hint); };
const clamp = (x, lo=0, hi=1) => Math.min(hi,Math.max(lo,x));
const smooth = t => {t=clamp(t);return t*t*(3-2*t);};
const TAU = 2*Math.PI, noop=()=>{};
const coord = (i,n) => i===0?-1:i===n?1:i*2===n?0:Math.sin(Math.PI*(i/n-.5));
const optNumber=(x,lo,hi)=>Number.isFinite(x)&&x>=lo&&x<=hi;

function validate(op,w,d,h,nx,nz,loop,opt) {
  const {seam,edge,gather,pleats,fullness,steps,seed,maxTris}=opt;
  if (![w,d,h].every(Number.isFinite)||w<=0||d<=0||h<=0||Math.max(w,d)>1e8||Math.min(w,d)<1e-5||h>Math.min(w,d)*1.25)
    opErr(op,'give positive visual dimensions; bulge height at most 1.25 times the smaller panel dimension.');
  if (!Number.isInteger(nx)||!Number.isInteger(nz)||nx<12||nz<12||nx>256||nz>128||nx%(loop?4:2)||nz%2)
    opErr(op,'use even subdivisions (12..256 along, 12..128 across); annular around must be divisible by 4.');
  const N=(loop?nx:nx+1)*(nz+1), cells=nx*nz, bounds=loop?2*nx:2*(nx+nz), out=4*cells+2*bounds;
  if(N>18000||out>maxTris)opErr(op,'requested grid exceeds the node or triangle budget.','Reduce along/across counts, or split a prop into separate pieces.');
  const small=Math.min(w,d);
  if(!optNumber(seam,small*.002,small*.16)||!optNumber(edge,h*.0005,h*.25)||
     !optNumber(gather,0,.22)||!optNumber(fullness,.65,1.8)||
     !Number.isInteger(pleats)||pleats<4||pleats>96||!Number.isSafeInteger(seed)||Math.abs(seed)>2147483647)
    opErr(op,'invalid seam, edge, gather (0..0.22), fullness (0.65..1.8), pleats (4..96) or signed 32-bit seed.');
  if(gather>0&&(loop?nx:2.5*Math.min(nx,nz))<6*pleats)
    opErr(op,'grid undersamples the requested gathers.','Increase angular/edge resolution or use fewer pleats; provide at least six effective samples per pleat.');
  const secondBandStep=loop?d*(1-Math.cos(TAU/nz))/2:Math.max(w*(1-Math.cos(TAU/nx))/2,d*(1-Math.cos(TAU/nz))/2);
  if(seam<secondBandStep) opErr(op,'requested seam band is too narrow for this grid.','Increase grid resolution or choose a wider seam.');
  if(!Number.isInteger(steps)||steps<32||steps>1200)opErr(op,'relaxation passes must be between 32 and 1200.');
  // Enforce a conservative resolution-independent aspect bound. This isn't a
  // real-world pressure equation: it is visual panel-coordinate relaxation.
  if(Math.max(w/d,d/w)>45)opErr(op,'this aspect ratio is outside the bounded soft-prop relaxation range.');
  return {N,cells,bounds,out};
}

// Solve a visual Poisson bulge on the logical panel grid. Fixed zero seam
// boundary, fixed source; periodic around annulus. Deterministic red/black SOR.
// No stiffness or physical pressure units; normalize the field before giving it
// the requested meaning in scene metres. Clock is consulted only for cancellation.
function relax(op,w,d,nx,nz,loop,steps,check) {
  const nxv=loop?nx:nx+1, size=nxv*(nz+1), field=new Float64Array(size);
  const a=(nx/w)**2,b=(nz/d)**2,m=Math.max(a,b),wx=a/m,wz=b/m,sum=2*(wx+wz),source=1/(Math.max(nx,nz)**2);
  const omega=Math.min(1.965,2/(1+Math.sin(Math.PI/Math.max(nx,nz))));
  const start=loop?0:1,end=loop?nx:nx;
  const left=(i,j)=>j*nxv+(loop?(i+nx-1)%nx:i-1);
  const right=(i,j)=>j*nxv+(loop?(i+1)%nx:i+1);
  const residual=()=>{
    let top=0;
    for(let j=1;j<nz;++j)for(let i=start;i<end;++i){
      const n=j*nxv+i, rhs=wx*(field[left(i,j)]+field[right(i,j)])+wz*(field[n-nxv]+field[n+nxv])+source;
      top=Math.max(top,Math.abs(rhs-sum*field[n])/source);
    }
    return top;
  };
  let error=Infinity;
  for(let pass=0;pass<steps;++pass) {
    if(pass%8===0)check();
    for(let color=0;color<2;++color)for(let j=1;j<nz;++j) {
      for(let i=start+((start+j+color)&1);i<end;i+=2) {
        const n=j*nxv+i,rhs=wx*(field[left(i,j)]+field[right(i,j)])+wz*(field[n-nxv]+field[n+nxv])+source;
        field[n]+=omega*(rhs/sum-field[n]);
      }
    }
    if(pass%32===31 && (error=residual())<1e-5)break;
  }
  error=residual();
  if(!Number.isFinite(error)||error>.025)
    opErr(op,'visual membrane relaxation did not converge within the pass budget.','Raise steps (up to 1200), lower resolution, or reduce the aspect ratio.');
  const peak=field.reduce((best,v)=>Math.max(best,v),0);
  if(!(peak>0)||!Number.isFinite(peak))opErr(op,'relaxation has no valid bulge.');
  for(let i=0;i<size;++i)field[i]=clamp(field[i]/peak);
  return field;
}

function outlineSegments(pos,ids) {
  const seg=[];let arc=0;
  for(let i=0;i<ids.length;++i){
    const a=ids[i]*2,b=ids[(i+1)%ids.length]*2;
    const x=pos[a],z=pos[a+1],dx=pos[b]-x,dz=pos[b+1]-z,len=Math.hypot(dx,dz);
    seg.push({x,z,dx,dz,len,len2:len*len,arc});arc+=len;
  }
  return {seg,arc};
}
function nearestSeam(x,z,seam) {
  let best=Infinity,offset=0;
  for(const s of seam.seg) {
    const dx=x-s.x,dz=z-s.z,t=clamp((dx*s.dx+dz*s.dz)/s.len2);
    const d=(dx-t*s.dx)**2+(dz-t*s.dz)**2;
    if(d<best){best=d;offset=s.arc+s.len*t;}
  }
  return [Math.sqrt(best),offset/seam.arc];
}
function makePhase(seed) {
  const r=rng(seed);return Array.from({length:5},()=>r()*TAU);
}
function skinField(base,dist,u,edgeBand,dimension,h,gather,pleats,fullness,phase) {
  // A narrow continuous bead sits within the pinned edge band; full thickness
  // grows beyond it. Seam width and bead are represented by real geometry.
  const build=Math.pow(base,fullness)*smooth((dist-edgeBand*.68)/(edgeBand*1.14));
  const ridge=Math.min(.035,edgeBand/h*.20)*Math.exp(-(((dist-edgeBand*.34)/(edgeBand*.135))**2))*smooth(dist/(edgeBand*.15));
  // Tangentially irregular, radial folds fade well before the middle so the
  // cushion remains soft rather than corrugated everywhere. They are bounded
  // art direction, not a prediction of fluid pressure or real cloth stress.
  const envelope=smooth((dist-edgeBand)/Math.max(edgeBand*.6,dimension*.008))*(1-smooth((dist-edgeBand)/(dimension*.24)));
  const phaseOffset=TAU*u*pleats+phase[0]+.95*Math.sin(TAU*3*u+phase[1])+.43*Math.sin(TAU*7*u+phase[2])+dist/dimension*13;
  const wave=.86*Math.sin(phaseOffset)+.14*Math.sin(2*phaseOffset+phase[3]);
  const variation=.6+.4*(.5+.5*Math.cos(TAU*5*u+phase[4]));
  const wrinkle=Math.min(gather*envelope,build*.72)*variation*wave;
  return Math.max(0,build+ridge+wrinkle);
}

function bakeSkin(op,{pos,dist,arc,field,nx,nz,loop,w,d,h,opt},check) {
  const nxv=loop?nx:nx+1,n=nxv*(nz+1), top=new Float64Array(n),bottom=new Float64Array(n);
  const phaseA=makePhase(opt.seed),phaseB=makePhase(opt.seed^0x45C58D2D),dimension=Math.min(w,d),{seam,edge,gather,pleats,fullness}=opt;
  let maxTop=0,maxBottom=0;
  for(let i=0;i<n;++i){
    if(i%1024===0)check();
    if(field[i]===0) {top[i]=0;bottom[i]=0;continue;}
    top[i]=skinField(field[i],dist[i],arc[i],seam,dimension,h,gather,pleats,fullness,phaseA);
    bottom[i]=skinField(field[i],dist[i],arc[i],seam,dimension,h,gather,pleats,fullness,phaseB);
    maxTop=Math.max(maxTop,top[i]);maxBottom=Math.max(maxBottom,bottom[i]);
  }
  if(!(maxTop>0&&maxBottom>0))opErr(op,'soft surface has no raised interior.');
  const P=new Float64Array(n*6),I=[],edges=new Map();
  for(let i=0;i<n;++i){
    const x=pos[i*2],z=pos[i*2+1],y=edge/2+(h-edge)/2*top[i]/maxTop,yy=-edge/2-(h-edge)/2*bottom[i]/maxBottom;
    if(!Number.isFinite(x+z+y+yy)||y<=yy)opErr(op,'surface bake has an invalid thickness.');
    P.set([x,y,z],i*3); P.set([x,yy,z],(n+i)*3);
  }
  const key=(a,b)=>a*n+b;
  function edgeOf(a,b){if(edges.has(key(b,a)))edges.delete(key(b,a));else edges.set(key(a,b),[a,b]);}
  function tri(a,b,c){
    // Top always faces +Y. Reject a zero projected area; the two skins are
    // graphs over precisely the same planar tessellation with positive separation.
    // This construction (not repair/welding) makes the seam closed.
    const abx=pos[b*2]-pos[a*2],abz=pos[b*2+1]-pos[a*2+1],acx=pos[c*2]-pos[a*2],acz=pos[c*2+1]-pos[a*2+1];
    const signed=abz*acx-abx*acz;
    if(!Number.isFinite(signed)||signed===0)opErr(op,'panel tessellation contains a collapsed projected triangle.');
    if(signed<0)[b,c]=[c,b];
    I.push(a,b,c,n+a,n+c,n+b);
    edgeOf(a,b);edgeOf(b,c);edgeOf(c,a);
  }
  for(let j=0;j<nz;++j){
    check();
    for(let i=0;i<nx;++i){
      const a=j*nxv+i,b=j*nxv+(loop?(i+1)%nx:i+1),c=a+nxv,e=b+nxv;
      if((i+j)%2===0){tri(a,b,c);tri(b,e,c);}else{tri(a,b,e);tri(a,e,c);}
    }
  }
  const expected=loop?2*nx:2*(nx+nz);
  if(edges.size!==expected)opErr(op,'unexpected seam edge count; mesh was not emitted.');
  for(const [a,b] of edges.values())I.push(b,a,n+a,b,n+a,n+b);
  return {pos:P,idx:Uint32Array.from(I),mat:new Uint16Array(I.length/3)};
}
function defaults(w,d,h,input) {
  const mn=Math.min(w,d);
  return {gather:.075,pleats:24,fullness:1,steps:500,seed:0,check:noop,maxTris:400000,
    ...input,seam:input.seam??mn*.035,edge:input.edge??Math.min(h*.04,mn*.004)};
}

// A rounded-square or elliptical-ish sewn cushion, centred in the X/Z plane.
// Rounding warps the planar grid continuously with positive Jacobian (max .45).
export function softPanel(w,d,h,input={}) {
  const {nx=64,nz=64,rounding=.32}=input, op='soft_panel',opt=defaults(w,d,h,input),{check}=opt;
  validate(op,w,d,h,nx,nz,false,opt);
  if(!optNumber(rounding,0,.45))opErr(op,'rounding must be between 0 and 0.45.');
  const nxv=nx+1,n=nxv*(nz+1), pos=new Float64Array(n*2),dist=new Float64Array(n),arc=new Float64Array(n),boundary=[];
  for(let j=0;j<=nz;++j)for(let i=0;i<=nx;++i){
    const a=j*nxv+i,u=coord(i,nx),v=coord(j,nz);
    pos[a*2]=w/2*u*Math.sqrt(1-rounding*v*v);pos[a*2+1]=d/2*v*Math.sqrt(1-rounding*u*u);
  }
  // The exact piecewise-linear perimeter of the actual mesh, measured in scene units.
  for(let i=0;i<nx;++i)boundary.push(i);
  for(let j=0;j<nz;++j)boundary.push(j*nxv+nx);
  for(let i=nx;i>0;--i)boundary.push(nz*nxv+i);
  for(let j=nz;j>0;--j)boundary.push(j*nxv);
  const band=outlineSegments(pos,boundary);
  for(let i=0;i<n;++i){
    if(i%256===0)check();const x=pos[i*2],z=pos[i*2+1];
    [dist[i]]=nearestSeam(x,z,band);
    // Continuous periodic polar coordinate for gathers. Nearest-edge arclength
    // jumps across an equidistant corner diagonal; using it as a phase produced
    // an unwanted jagged crease there. Distance still uses the actual perimeter.
    arc[i]=Math.atan2(z/d,x/w)/TAU;
  }
  const field=relax(op,w,d,nx,nz,false,opt.steps,check);
  return bakeSkin(op,{pos,dist,arc,field,nx,nz,loop:false,w,d,h,opt},check);
}

// Annular version, sewn independently round both rims: the central opening is
// actually empty geometry, not transparency or a disk with a dark material.
export function softRing(outer,inner,h,input={}) {
  const op='soft_ring',{around:nx=160,across:nz=48}=input,d=outer-inner,circ=TAU*(outer+inner)/2;
  if(!Number.isFinite(outer)||!Number.isFinite(inner)||inner<=0||outer<=inner||inner<.03*outer)
    opErr(op,'outer and inner are radii: require outer > inner > 0 and an inner radius at least 3% of outer.');
  const opt=defaults(d,d,h,{pleats:20,...input}),{check}=opt;
  // Visual pressure weights follow mean circumferential length and radial width.
  // Validation uses radial width as the smaller thickness-relevant dimension.
  validate(op,circ,d,h,nx,nz,true,opt);
  const n=nx*(nz+1),pos=new Float64Array(n*2),dist=new Float64Array(n),arc=new Float64Array(n);
  for(let j=0;j<=nz;++j){
    const r=inner+d*(coord(j,nz)+1)/2, innerBand=(r-inner)<(outer-r);
    for(let i=0;i<nx;++i){
      const a=j*nx+i,theta=TAU*i/nx;
      pos[2*a]=r*Math.cos(theta);pos[2*a+1]=r*Math.sin(theta);
      dist[a]=Math.min(r-inner,outer-r);arc[a]=i/nx+(innerBand?.37:0);
    }
  }
  const field=relax(op,circ,d,nx,nz,true,opt.steps,check);
  return bakeSkin(op,{pos,dist,arc,field,nx,nz,loop:true,w:circ,d,h,opt},check);
}
