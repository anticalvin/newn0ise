/* Strand dynamics v2: the guide solver behind the persistent groom. Successor of src/hair-groom.js stepHair (same ideas: guides only, fixed substeps,
   sphere and capsule colliders, teleport reset, NaN guard), with what that one lacked:
   - stable rest curves in head space (a curl stays a curl): global shape constraint (strong at the root, weak at the tip) and local shape constraints
     with frames transported along the strand (TressFX style local shape matching), so bending one segment rotates the rest of the curl with it;
   - inextensibility by Dynamic Follow-The-Leader (Müller et al. 2012) with its velocity correction, so fast heads never stretch strands and FTL does
     not add energy;
   - aerodynamic drag toward the sampled wind velocity (linear in relative velocity, a per-mass coefficient), wetness adds mass and reduces drag response;
   - full linear and angular inertia (Verlet in world space) with an inertia scale that carries part of the head's rigid motion into the strands;
   - friction on contact (tangential velocity damped at colliders), tie pins (ponytail, bun) held kinematically to the head.
   Short hair (below simMin) is kinematic: it follows the head exactly. Positions in metres, world space. */

export const STEP=1/120;
const qmul=(a,b,o=[0,0,0,1])=>{const [ax,ay,az,aw]=a,[bx,by,bz,bw]=b;o[0]=aw*bx+ax*bw+ay*bz-az*by;o[1]=aw*by-ax*bz+ay*bw+az*bx;o[2]=aw*bz+ax*by-ay*bx+az*bw;o[3]=aw*bw-ax*bx-ay*by-az*bz;return o;};
const qrot=(q,v,o=[0,0,0])=>{const [x,y,z,w]=q,ix=w*v[0]+y*v[2]-z*v[1],iy=w*v[1]+z*v[0]-x*v[2],iz=w*v[2]+x*v[1]-y*v[0],iw=-x*v[0]-y*v[1]-z*v[2];
  o[0]=ix*w+iw*-x+iy*-z-iz*-y;o[1]=iy*w+iw*-y+iz*-x-ix*-z;o[2]=iz*w+iw*-z+ix*-y-iy*-x;return o;};
const qinv=(q,o=[0,0,0,1])=>{o[0]=-q[0];o[1]=-q[1];o[2]=-q[2];o[3]=q[3];return o;};
/* shortest rotation taking unit a to unit b */
const qbetween=(a,b,o=[0,0,0,1])=>{const d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2];if(d<-.9999){o[0]=0;o[1]=1;o[2]=0;o[3]=0;return o;}
  o[0]=a[1]*b[2]-a[2]*b[1];o[1]=a[2]*b[0]-a[0]*b[2];o[2]=a[0]*b[1]-a[1]*b[0];o[3]=1+d;const l=Math.hypot(o[0],o[1],o[2],o[3]);o[0]/=l;o[1]/=l;o[2]/=l;o[3]/=l;return o;};

/* guides: [{rest Float32Array(M*3) head space, pinned, length}] ; head transform per frame: {p:[x,y,z], q:[x,y,z,w]} mapping head space to world */
export function createStrandSim(M,opt={}){
  return {M,n:0,cfg:{global:.08,globalTip:.004,local:.55,damping:.02,drag:3.2,friction:.4,inertia:1,simMin:.045,iters:3,maxSteps:8,teleport:.5,margin:.003,...opt},
    P:new Float32Array(0),Q:new Float32Array(0),R:new Float32Array(0),seg:new Float32Array(0),pin:new Uint8Array(0),dyn:new Uint8Array(0),L:new Float32Array(0),
    acc:0,last:null,resets:0,nan:0,steps:0,ms:0};
}
const xf=(T,v,o)=>{qrot(T.q,v,o);o[0]+=T.p[0];o[1]+=T.p[1];o[2]+=T.p[2];return o;};
/* (re)load guide rest curves. Keeps the current simulated shape where it can (a cut resamples the moving strand instead of popping it back to rest). */
export function setGuides(sim,guides,T){
  const M=sim.M,n=guides.length,oldP=sim.P,oldN=sim.n,oldSeg=sim.seg;
  sim.n=n;sim.R=new Float32Array(n*M*3);sim.seg=new Float32Array(n);sim.pin=new Uint8Array(n);sim.dyn=new Uint8Array(n);sim.L=new Float32Array(n);
  const P=new Float32Array(n*M*3),Q=new Float32Array(n*M*3),o=[0,0,0];
  for(let g=0;g<n;g++){const G=guides[g];sim.R.set(G.rest,g*M*3);sim.seg[g]=G.length/(M-1);sim.pin[g]=Math.max(1,G.pinned);sim.L[g]=G.length;sim.dyn[g]=G.length>=sim.cfg.simMin?1:0;
    for(let k=0;k<M;k++){xf(T,[G.rest[k*3],G.rest[k*3+1],G.rest[k*3+2]],o);P.set(o,(g*M+k)*3);}
    /* keep motion: resample the old polyline at the new arc lengths (only if this guide existed and was moving) */
    if(T&&oldN===n&&oldP.length===P.length&&sim.dyn[g]&&sim.pin[g]<3){const os=oldSeg[g],ns=sim.seg[g];
      for(let k=2;k<M;k++){const s=k*ns,j=Math.min(M-2,Math.floor(s/os)),f=Math.min(1.5,(s-j*os)/os),a=(g*M+j)*3,b=a+3;for(let c=0;c<3;c++)P[(g*M+k)*3+c]=oldP[a+c]+(oldP[b+c]-oldP[a+c])*f;}}}
  Q.set(P);sim.P=P;sim.Q=Q;sim.last=T?{p:T.p.slice(),q:T.q.slice()}:null;sim.resets++;
  if(T)for(let g=0;g<n;g++)ftl(sim,g,false);
  return sim;
}
export function resetStrands(sim,T){const M=sim.M,o=[0,0,0];for(let g=0;g<sim.n;g++)for(let k=0;k<M;k++){xf(T,[sim.R[(g*M+k)*3],sim.R[(g*M+k)*3+1],sim.R[(g*M+k)*3+2]],o);sim.P.set(o,(g*M+k)*3);}
  sim.Q.set(sim.P);sim.last={p:T.p.slice(),q:T.q.slice()};sim.resets++;}

function collide(P,Q,i,col,margin,fr){
  const push=(cx,cy,cz,R)=>{const dx=P[i]-cx,dy=P[i+1]-cy,dz=P[i+2]-cz,d=Math.hypot(dx,dy,dz);if(d<R&&d>1e-9){const k=R/d,nx=dx/d,ny=dy/d,nz=dz/d;P[i]=cx+dx*k;P[i+1]=cy+dy*k;P[i+2]=cz+dz*k;
    /* friction: remove a share of the tangential velocity (Q is the previous position, so moving Q toward P damps velocity) */
    const vx=P[i]-Q[i],vy=P[i+1]-Q[i+1],vz=P[i+2]-Q[i+2],vn=vx*nx+vy*ny+vz*nz;Q[i]+=(vx-vn*nx)*fr;Q[i+1]+=(vy-vn*ny)*fr;Q[i+2]+=(vz-vn*nz)*fr;}};
  for(const s of col.spheres||[])push(s[0],s[1],s[2],s[3]+margin);
  for(const c of col.capsules||[]){const abx=c[3]-c[0],aby=c[4]-c[1],abz=c[5]-c[2],l2=abx*abx+aby*aby+abz*abz||1e-9;let t=((P[i]-c[0])*abx+(P[i+1]-c[1])*aby+(P[i+2]-c[2])*abz)/l2;t=Math.max(0,Math.min(1,t));push(c[0]+abx*t,c[1]+aby*t,c[2]+abz*t,c[6]+margin);}
  for(const e of col.ellipsoids||[]){/* [cx,cy,cz, rx,ry,rz] axis aligned in world: scale into a unit sphere, push, scale back */
    const ux=(P[i]-e[0])/e[3],uy=(P[i+1]-e[1])/e[4],uz=(P[i+2]-e[2])/e[5],d=Math.hypot(ux,uy,uz);if(d<1&&d>1e-9){P[i]=e[0]+ux/d*e[3];P[i+1]=e[1]+uy/d*e[4];P[i+2]=e[2]+uz/d*e[5];const vx=P[i]-Q[i],vy=P[i+1]-Q[i+1],vz=P[i+2]-Q[i+2];Q[i]+=vx*fr*.5;Q[i+1]+=vy*fr*.5;Q[i+2]+=vz*fr*.5;}}
}
/* Follow-The-Leader from the first free point: every segment is set to its rest length. DFTL: the correction applied to point i+1 is fed back as a
   velocity correction to point i (sDamp), which removes the artificial energy plain FTL adds. */
function ftl(sim,g,dftl=true,sd=.9){const M=sim.M,P=sim.P,Q=sim.Q,s=sim.seg[g],b0=g*M*3;let px=0,py=0,pz=0;
  for(let k=Math.max(2,sim.pin[g]);k<M;k++){const a=b0+(k-1)*3,b=b0+k*3,dx=P[b]-P[a],dy=P[b+1]-P[a+1],dz=P[b+2]-P[a+2],d=Math.hypot(dx,dy,dz)||1e-9,e=s/d,nx=P[a]+dx*e,ny=P[a+1]+dy*e,nz=P[a+2]+dz*e;
    const cx=nx-P[b],cy=ny-P[b+1],cz=nz-P[b+2];P[b]=nx;P[b+1]=ny;P[b+2]=nz;
    if(dftl&&k>=2&&k-1>=sim.pin[g]){Q[a]+=cx*sd;Q[a+1]+=cy*sd;Q[a+2]+=cz*sd;}}}

/* advance by dt. T: head transform; col: colliders; wind(x,y,z,out) -> m/s; opt.gravity [x,y,z]; opt.wet 0..1 */
export function stepStrands(sim,T,col,dt,{wind=null,gravity=[0,-9.81,0],wet=0,now=()=>0}={}){
  const t0=now(),{M,n,cfg,P,Q,R}=sim;
  if(!sim.last){resetStrands(sim,T);return sim;}
  if(Math.hypot(T.p[0]-sim.last.p[0],T.p[1]-sim.last.p[1],T.p[2]-sim.last.p[2])>cfg.teleport){resetStrands(sim,T);return sim;}
  sim.acc+=Math.min(dt,.1);let steps=Math.floor(sim.acc/STEP);if(steps>cfg.maxSteps){steps=cfg.maxSteps;sim.acc=0;}else sim.acc-=steps*STEP;
  if(!steps)return sim;
  /* head motion over this frame, split into substeps by interpolation (slerp-lite: normalized lerp is enough at 120 Hz) */
  const L0=sim.last,qd=[0,0,0,1],qi=[0,0,0,1],o=[0,0,0],o2=[0,0,0],wv=[0,0,0],F=[0,0,0,1],Fi=[0,0,0,1],dq=[0,0,0,1],tmp=[0,0,0],d=[0,0,0],rv=[0,0,0];
  const h=STEP,h2=h*h,damp=1-cfg.damping,mass=1+wet*.8,dragK=1-Math.exp(-cfg.drag/mass*h);
  for(let s=1;s<=steps;s++){const f=s/steps,Ts={p:[L0.p[0]+(T.p[0]-L0.p[0])*f,L0.p[1]+(T.p[1]-L0.p[1])*f,L0.p[2]+(T.p[2]-L0.p[2])*f],q:[0,0,0,0]};
    const sg=(L0.q[0]*T.q[0]+L0.q[1]*T.q[1]+L0.q[2]*T.q[2]+L0.q[3]*T.q[3])<0?-1:1;for(let c=0;c<4;c++)Ts.q[c]=L0.q[c]+(T.q[c]*sg-L0.q[c])*f;const ql=Math.hypot(...Ts.q);for(let c=0;c<4;c++)Ts.q[c]/=ql;
    const Tp=s===1?L0:sim._prev;
    for(let g=0;g<n;g++){const b0=g*M*3,pin=sim.pin[g];
      if(!sim.dyn[g]){for(let k=0;k<M;k++){xf(Ts,[R[b0+k*3],R[b0+k*3+1],R[b0+k*3+2]],o);const i=b0+k*3;Q[i]=P[i];Q[i+1]=P[i+1];Q[i+2]=P[i+2];P[i]=o[0];P[i+1]=o[1];P[i+2]=o[2];}continue;}
      /* inertia scale < 1 carries part of the head's rigid motion into the free points (TressFX-style), which calms violent spins without faking motion */
      if(cfg.inertia<1&&Tp){qmul(Ts.q,qinv(Tp.q,qi),qd);for(let k=pin;k<M;k++){const i=b0+k*3;for(let c=0;c<3;c++){tmp[c]=P[i+c]-Tp.p[c];}qrot(qd,tmp,o);for(let c=0;c<3;c++){const m=o[c]+Ts.p[c]-P[i+c];P[i+c]+=m*(1-cfg.inertia);Q[i+c]+=m*(1-cfg.inertia);}}}
      for(let k=0;k<M;k++){const i=b0+k*3;
        if(k<Math.max(2,pin)){xf(Ts,[R[i],R[i+1],R[i+2]],o);Q[i]=P[i];Q[i+1]=P[i+1];Q[i+2]=P[i+2];P[i]=o[0];P[i+1]=o[1];P[i+2]=o[2];continue;}
        if(wind)wind(P[i],P[i+1],P[i+2],wv);else wv[0]=wv[1]=wv[2]=0;
        for(let c=0;c<3;c++){const v=(P[i+c]-Q[i+c])*damp,vel=v/h;Q[i+c]=P[i+c];P[i+c]+=v+gravity[c]*h2+(wv[c]-vel)*dragK*h;}}
      for(let it=0;it<cfg.iters;it++){
        /* global shape: pull toward the rest curve placed by the head, strongest at the root */
        for(let k=Math.max(2,pin);k<M;k++){const i=b0+k*3,w=cfg.global+(cfg.globalTip-cfg.global)*(k/(M-1));xf(Ts,[R[i],R[i+1],R[i+2]],o);for(let c=0;c<3;c++)P[i+c]+=(o[c]-P[i+c])*w;}
        /* local shape: frame F starts as the head rotation and is transported down the strand by the minimal rotation between rest and current segment */
        F[0]=Ts.q[0];F[1]=Ts.q[1];F[2]=Ts.q[2];F[3]=Ts.q[3];
        for(let k=0;k<M-1;k++){const a=b0+k*3,b=a+3;rv[0]=R[b]-R[a];rv[1]=R[b+1]-R[a+1];rv[2]=R[b+2]-R[a+2];
          if(k+1>=Math.max(2,pin)){qrot(F,rv,o);const wa=k>=Math.max(2,pin)?.5:0,wb=1-wa;for(let c=0;c<3;c++){const e=(P[a+c]+o[c]-P[b+c])*cfg.local;P[b+c]+=e*wb;P[a+c]-=e*wa;}}
          d[0]=P[b]-P[a];d[1]=P[b+1]-P[a+1];d[2]=P[b+2]-P[a+2];const dl=Math.hypot(d[0],d[1],d[2])||1,rl=Math.hypot(rv[0],rv[1],rv[2])||1;for(let c=0;c<3;c++){d[c]/=dl;rv[c]/=rl;}
          qrot(qinv(F,Fi),d,o2);qbetween(rv,o2,dq);qmul(F,dq,F);const fl=Math.hypot(...F);for(let c=0;c<4;c++)F[c]/=fl;}
        for(let k=Math.max(2,pin);k<M;k++)collide(P,Q,b0+k*3,col,cfg.margin,cfg.friction);
      }
      for(let k=Math.max(2,pin);k<M;k++)collide(P,Q,b0+k*3,col,cfg.margin,cfg.friction);ftl(sim,g,true);
    }
    sim._prev=Ts;
  }
  sim.steps+=steps;sim.last={p:T.p.slice(),q:T.q.slice()};
  for(let i=0;i<P.length;i+=31)if(!isFinite(P[i])){sim.nan++;resetStrands(sim,T);break;}
  sim.ms=now()-t0;return sim;
}

/* ---- followers: every drawn strand is a follicle of the groom. Each is bound once to its three nearest guides (inverse distance weights over the
   reference roots); it starts exactly at its own root and takes the guides' displacement at the same arc length, so followers never cross the scalp and
   never collapse into the guide. Clump pulls toward the nearest guide toward the tip. Natural coil and wave are added around the interpolated strand. ---- */
export function bindFollowers(F,guideIdx,count){
  const n=Math.min(count,F.N),nb=new Int32Array(n*3),w=new Float32Array(n*3),G=guideIdx;
  for(let i=0;i<n;i++){const x=F.ref[i*3],y=F.ref[i*3+1],z=F.ref[i*3+2],best=[[1e9,0],[1e9,0],[1e9,0]];
    for(let j=0;j<G.length;j++){const g=G[j],d=(F.ref[g*3]-x)**2+(F.ref[g*3+1]-y)**2+(F.ref[g*3+2]-z)**2;if(d<best[2][0]){best[2]=[d,j];best.sort((a,b)=>a[0]-b[0]);}}
    let ws=0;for(let k=0;k<3;k++){const ww=1/(Math.sqrt(best[k][0])+.004)**2;w[i*3+k]=ww;ws+=ww;nb[i*3+k]=best[k][1];}for(let k=0;k<3;k++)w[i*3+k]/=ws;}
  return {n,nb,w};
}
/* sample guide g at arc length s (extrapolating past its tip along the last segment) */
function sampleGuide(sim,g,s,o){const M=sim.M,sg=sim.seg[g]||1e-6,P=sim.P,b0=g*M*3;let k=Math.floor(s/sg);let f;if(k>=M-1){k=M-2;f=1;}else f=s/sg-k;
  const a=b0+k*3,b=a+3;o[0]=P[a]+(P[b]-P[a])*f;o[1]=P[a+1]+(P[b+1]-P[a+1])*f;o[2]=P[a+2]+(P[b+2]-P[a+2])*f;return o;}
/* writes m points per follower into out (world). roots: Float32Array of follower roots (world). type: HAIR_TYPES entry. Returns the number of drawn strands. */
export function followerPoints(sim,B,F,lengths,roots,out,m,{type,clump=.3,wet=0,head=null,thick=null}={}){
  const g0=[0,0,0],gs=[0,0,0],p=[0,0,0],t=[0,0,0],nn=[0,0,0],bb=[0,0,0];let w=0,drawn=0;
  const coil=type?type.coil*(1-wet*.45):0,pitch=type?type.pitch*(1+wet*.6):1,wave=type?type.wave*(1-wet*.5):0,wl=type?type.waveLen:1,shrink=type?type.shrink*(1-wet*.5):0;
  for(let i=0;i<B.n;i++){const L=lengths[i];if(L<.0003){continue;}
    const Le=L*(1-shrink*.5),ph=F.trait[i*4+3],cl=Math.min(.95,clump+wet*.5);let primary=0,pw=0;for(let k=0;k<3;k++)if(B.w[i*3+k]>pw){pw=B.w[i*3+k];primary=k;}
    const j0=B.nb[i*3],j1=B.nb[i*3+1],j2=B.nb[i*3+2],w0=B.w[i*3],w1=B.w[i*3+1],w2=B.w[i*3+2],Pp=sim.P,r0=j0*sim.M*3,r1=j1*sim.M*3,r2=j2*sim.M*3,pr=primary===0?r0:primary===1?r1:r2,pj=primary===0?j0:primary===1?j1:j2;
    for(let k=0;k<m;k++){const s=Le*k/(m-1);p[0]=roots[i*3];p[1]=roots[i*3+1];p[2]=roots[i*3+2];
      sampleGuide(sim,j0,s,gs);let ax=(gs[0]-Pp[r0])*w0,ay=(gs[1]-Pp[r0+1])*w0,az=(gs[2]-Pp[r0+2])*w0;let px=0,py=0,pz=0;if(pj===j0){px=gs[0]-Pp[r0];py=gs[1]-Pp[r0+1];pz=gs[2]-Pp[r0+2];}
      sampleGuide(sim,j1,s,gs);ax+=(gs[0]-Pp[r1])*w1;ay+=(gs[1]-Pp[r1+1])*w1;az+=(gs[2]-Pp[r1+2])*w1;if(pj===j1&&pj!==j0){px=gs[0]-Pp[r1];py=gs[1]-Pp[r1+1];pz=gs[2]-Pp[r1+2];}
      sampleGuide(sim,j2,s,gs);ax+=(gs[0]-Pp[r2])*w2;ay+=(gs[1]-Pp[r2+1])*w2;az+=(gs[2]-Pp[r2+2])*w2;if(pj===j2&&pj!==j0&&pj!==j1){px=gs[0]-Pp[r2];py=gs[1]-Pp[r2+1];pz=gs[2]-Pp[r2+2];}
      const c=cl*(k/(m-1));p[0]+=ax+(px-ax)*c;p[1]+=ay+(py-ay)*c;p[2]+=az+(pz-az)*c;
      out[(w+k)*3]=p[0];out[(w+k)*3+1]=p[1];out[(w+k)*3+2]=p[2];}
    /* fine natural shape around the interpolated strand: a coil (curly, coily) or a planar wave (wavy), growing in from the root */
    if(coil||wave)for(let k=1;k<m;k++){const a=(w+k-1)*3,b=(w+k)*3;t[0]=out[b]-out[a];t[1]=out[b+1]-out[a+1];t[2]=out[b+2]-out[a+2];const tl=Math.hypot(...t);
      // Short or pinned guides can collapse neighbouring samples onto the tie.
      // A coincident segment has no normal for the coil displacement.
      if(tl<1e-8)continue;
      for(let c=0;c<3;c++)t[c]/=tl;
      nn[0]=t[2];nn[1]=0;nn[2]=-t[0];let nl=Math.hypot(...nn);if(nl<.1){nn[0]=0;nn[1]=t[2];nn[2]=-t[1];nl=Math.hypot(...nn);}for(let c=0;c<3;c++)nn[c]/=nl;
      bb[0]=t[1]*nn[2]-t[2]*nn[1];bb[1]=t[2]*nn[0]-t[0]*nn[2];bb[2]=t[0]*nn[1]-t[1]*nn[0];
      const s=Le*k/(m-1),ramp=Math.min(1,s/.012),th=s/pitch*6.2832+ph,cr=coil*ramp,wv=wave?Math.sin(s/wl*6.2832+ph*2)*wave*.5*ramp:0;
      for(let c=0;c<3;c++)out[b+c]+=(nn[c]*Math.cos(th)+bb[c]*Math.sin(th))*cr+nn[c]*wv;}
    /* keep followers out of the skull */
    if(head)for(let k=1;k<m;k++){const b=(w+k)*3,dx=out[b]-head[0],dy=out[b+1]-head[1],dz=out[b+2]-head[2],dd=Math.hypot(dx,dy,dz),R=head[3];if(dd<R&&dd>1e-9){const e=R/dd;out[b]=head[0]+dx*e;out[b+1]=head[1]+dy*e;out[b+2]=head[2]+dz*e;}}
    if(thick)thick[drawn]=i;
    w+=m;drawn++;}
  return drawn;
}
