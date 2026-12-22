/* Cloth: a position-based dynamics solver for sewn garment panels draped on the character's own body mesh.

   What it does (and does not): panels are triangle meshes whose vertices at a seam are welded into one particle, so the garment is a sewn
   object. Every edge keeps the length it has in the FLAT pattern (so the fabric cannot be stretched or shrunk to fit), neighbouring triangles
   resist folding by a bend stiffness taken from the fabric, gravity pulls, and the body mesh pushes the cloth out with friction. The result
   is a drape under gravity in the character's rest pose. NOT here: self-collision (cloth passing through cloth), tearing, wind, per-pose
   re-simulation (a posed garment follows the body by skinning), or a physically calibrated fabric (the numbers are tuned, not measured).
   Units: metres, seconds. Deterministic: no randomness, same input gives the same drape. */

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ---- the body as a collider: nearest-vertex plane estimate from the rest-pose body mesh ---- */
export function buildCollider(P,index,cell=.045){
  const n=P.length/3,N=new Float32Array(n*3),tri=index||null,tc=tri?tri.length/3:n/3;
  for(let t=0;t<tc;t++){const a=tri?tri[t*3]:t*3,b=tri?tri[t*3+1]:t*3+1,c=tri?tri[t*3+2]:t*3+2;
    const ux=P[b*3]-P[a*3],uy=P[b*3+1]-P[a*3+1],uz=P[b*3+2]-P[a*3+2],vx=P[c*3]-P[a*3],vy=P[c*3+1]-P[a*3+1],vz=P[c*3+2]-P[a*3+2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    for(const i of [a,b,c]){N[i*3]+=nx;N[i*3+1]+=ny;N[i*3+2]+=nz;}}
  for(let i=0;i<n;i++){const l=Math.hypot(N[i*3],N[i*3+1],N[i*3+2])||1;N[i*3]/=l;N[i*3+1]/=l;N[i*3+2]/=l;}
  /* dense uniform grid in compressed rows: far faster than a Map when the solver asks thousands of times a frame */
  let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;
  for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z;}
  /* two cells of air all round: cloth lying just outside the rearmost or frontmost skin (seat, belly) must still find it */
  x0-=cell*2;y0-=cell*2;z0-=cell*2;const GX=Math.ceil((x1-x0)/cell)+3,GY=Math.ceil((y1-y0)/cell)+3,GZ=Math.ceil((z1-z0)/cell)+3,cellOf=new Int32Array(n),start=new Int32Array(GX*GY*GZ+1);
  for(let i=0;i<n;i++){const c=((Math.floor((P[i*3]-x0)/cell)*GY+Math.floor((P[i*3+1]-y0)/cell))*GZ+Math.floor((P[i*3+2]-z0)/cell));cellOf[i]=c;start[c+1]++;}
  for(let c=0;c<start.length-1;c++)start[c+1]+=start[c];
  const fill=start.slice(0,-1),items=new Int32Array(n);for(let i=0;i<n;i++)items[fill[cellOf[i]]++]=i;
  const K=8,bi=new Int32Array(K),bd=new Float32Array(K);
  /* signed distance and outward normal at a point, from the K nearest body vertices. Returns the distance (Infinity when far from the body). */
  function query(x,y,z,out){
    let cnt=0;const cx=Math.floor((x-x0)/cell),cy=Math.floor((y-y0)/cell),cz=Math.floor((z-z0)/cell);
    if(cx<1||cy<1||cz<1||cx>=GX-1||cy>=GY-1||cz>=GZ-1)return Infinity;
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const row=((cx+a)*GY+(cy+b))*GZ+cz,s0=start[row-1],s1=start[row+2];
      for(let q=s0;q<s1;q++){const i=items[q],dx=P[i*3]-x,dy=P[i*3+1]-y,dz=P[i*3+2]-z,d2=dx*dx+dy*dy+dz*dz;
        if(cnt<K){let j=cnt++;while(j>0&&bd[j-1]>d2){bd[j]=bd[j-1];bi[j]=bi[j-1];j--;}bd[j]=d2;bi[j]=i;}
        else if(d2<bd[K-1]){let j=K-1;while(j>0&&bd[j-1]>d2){bd[j]=bd[j-1];bi[j]=bi[j-1];j--;}bd[j]=d2;bi[j]=i;}}}
    if(!cnt)return Infinity;
    let sw=0,cxs=0,cys=0,czs=0,nx=0,ny=0,nz=0;
    for(let j=0;j<cnt;j++){const i=bi[j],w=1/(bd[j]+2e-5);sw+=w;cxs+=P[i*3]*w;cys+=P[i*3+1]*w;czs+=P[i*3+2]*w;nx+=N[i*3]*w;ny+=N[i*3+1]*w;nz+=N[i*3+2]*w;}
    cxs/=sw;cys/=sw;czs/=sw;const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
    out[0]=cxs;out[1]=cys;out[2]=czs;out[3]=nx;out[4]=ny;out[5]=nz;
    return (x-cxs)*nx+(y-cys)*ny+(z-czs)*nz;
  }
  return {query,normals:N,count:n};
}

/* body + trousers (+ anything else the garment can touch) as one collision surface: concatenated positions and indices */
export function mergeMeshes(list){let nv=0,ni=0;for(const m of list){nv+=m.P.length/3;ni+=m.index?m.index.length:m.P.length/3;}
  const P=new Float32Array(nv*3),I=new Uint32Array(ni);let o=0,io=0;
  for(const m of list){P.set(m.P,o*3);const c=m.P.length/3;if(m.index){for(let i=0;i<m.index.length;i++)I[io++]=m.index[i]+o;}else for(let i=0;i<c;i++)I[io++]=i+o;o+=c;}
  return {P,index:I};}

/* ---- sewn mesh -> particles and constraints ---- */
export function buildCloth({pos,index,flat,piece},collider,opts={}){
  const nv=pos.length/3,q=opts.weld||2e-4,vmap=new Int32Array(nv),km=new Map(),rep=[];
  for(let i=0;i<nv;i++){const k=Math.round(pos[i*3]/q)+','+Math.round(pos[i*3+1]/q)+','+Math.round(pos[i*3+2]/q);let p=km.get(k);if(p===undefined){p=rep.length;km.set(k,p);rep.push(i);}vmap[i]=p;}
  const np=rep.length,x=new Float32Array(np*3),prev=new Float32Array(np*3);
  for(let p=0;p<np;p++){const v=rep[p];x[p*3]=prev[p*3]=pos[v*3];x[p*3+1]=prev[p*3+1]=pos[v*3+1];x[p*3+2]=prev[p*3+2]=pos[v*3+2];}
  /* triangles in particle ids; degenerate ones (collapsed at the neckline, or closed by a weld) are dropped */
  const tris=[],tpiece=[],tv=[];
  for(let t=0;t<index.length;t+=3){const a=vmap[index[t]],b=vmap[index[t+1]],c=vmap[index[t+2]];if(a===b||b===c||a===c)continue;tris.push(a,b,c);tpiece.push(piece[index[t]]);tv.push(index[t],index[t+1],index[t+2]);}
  const nt=tris.length/3,fd=(i,j)=>Math.hypot(flat[i*2]-flat[j*2],flat[i*2+1]-flat[j*2+1]);
  const d3=(a,b)=>Math.hypot(x[a*3]-x[b*3],x[a*3+1]-x[b*3+1],x[a*3+2]-x[b*3+2]);
  /* stretch edges: the length the edge has in the flat pattern. An edge shared by two panels (a seam) keeps the mean of the two. */
  const em=new Map(),bm=new Map(),adj=Array.from({length:np},()=>new Set()),area=new Float32Array(np);
  for(let t=0;t<nt;t++){const a=tris[t*3],b=tris[t*3+1],c=tris[t*3+2],ids=[a,b,c],vs=[tv[t*3],tv[t*3+1],tv[t*3+2]];
    const ux=x[b*3]-x[a*3],uy=x[b*3+1]-x[a*3+1],uz=x[b*3+2]-x[a*3+2],vx=x[c*3]-x[a*3],vy=x[c*3+1]-x[a*3+1],vz=x[c*3+2]-x[a*3+2];
    const ar=.5*Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);for(const p of ids)area[p]+=ar/3;
    for(let e=0;e<3;e++){const i=ids[e],j=ids[(e+1)%3],o=ids[(e+2)%3],vi=vs[e],vj=vs[(e+1)%3],vo=vs[(e+2)%3],k=i<j?i*np+j:j*np+i;
      adj[i].add(j);adj[j].add(i);
      const L=fd(vi,vj);let r=em.get(k);if(!r)em.set(k,r={a:Math.min(i,j),b:Math.max(i,j),sum:0,cnt:0});r.sum+=L;r.cnt++;
      let l=bm.get(k);if(!l)bm.set(k,l=[]);l.push({o,vo,pc:tpiece[t],vi,vj});}}
  /* Where the draft and the fitted shape disagree a lot (the armhole, where a straight pattern edge becomes an oval hole), the fitted length wins within
     lo..hi so the solver is not asked for the impossible; everywhere else the flat pattern length is the law. flatStrain reports the difference. */
  const lo=opts.lo||.8,hi=opts.hi||1.25,ea=[],eb=[],er=[],ef=[];
  for(const r of em.values()){const L=r.sum/r.cnt;if(L<1e-6)continue;const l3=d3(r.a,r.b);ea.push(r.a);eb.push(r.b);er.push(clamp(L,l3*lo,l3*hi));ef.push(L);}
  /* bend: the two vertices opposite a shared edge keep the distance they have in the fitted garment. The fitted shape is already wrapped around the
     body, so asking cloth to flatten toward its pattern would fight the body; this keeps the cut's curvature (a shape memory) and lets gravity,
     the stretch limit and the body decide the rest. */
  const ba=[],bb=[],br=[];
  for(const l of bm.values()){if(l.length!==2||l[0].o===l[1].o)continue;const L=d3(l[0].o,l[1].o);if(L<1e-6)continue;ba.push(l[0].o);bb.push(l[1].o);br.push(L);}
  const mass=new Float32Array(np);let mean=0;for(let p=0;p<np;p++){mass[p]=Math.max(area[p],1e-6);mean+=mass[p];}mean/=np;
  const w=new Float32Array(np);for(let p=0;p<np;p++)w[p]=clamp(mean/mass[p],.25,4); /* inverse mass relative to the average, kept in a sane range so thin slivers do not whip around */
  /* pinned: the shoulder line is held on the body (a garment on a hanger), so the cloth drapes from it. Particles are first pressed onto the surface. */
  const pinned=new Uint8Array(np);if(opts.pinMask){for(let v=0;v<nv;v++)if(opts.pinMask[v])pinned[vmap[v]]=1;const tmp=new Float32Array(6),th=(opts.params&&opts.params.thickness)||.008;for(let p=0;p<np;p++){if(!pinned[p])continue;const d=collider.query(x[p*3],x[p*3+1],x[p*3+2],tmp);if(d!==Infinity&&d>.001&&d<.09){const s=d-th;x[p*3]-=tmp[3]*s;x[p*3+1]-=tmp[4]*s;x[p*3+2]-=tmp[5]*s;prev[p*3]=x[p*3];prev[p*3+1]=x[p*3+1];prev[p*3+2]=x[p*3+2];}w[p]=0;}}
  if(opts.pinY!=null){const tmp=new Float32Array(6);for(let p=0;p<np;p++){if(x[p*3+1]<opts.pinY)continue;const d=collider.query(x[p*3],x[p*3+1],x[p*3+2],tmp,.09);if(d!==Infinity&&d>.001&&d<.09){const s=d-((opts.params&&opts.params.thickness)||.008);x[p*3]-=tmp[3]*s;x[p*3+1]-=tmp[4]*s;x[p*3+2]-=tmp[5]*s;prev[p*3]=x[p*3];prev[p*3+1]=x[p*3+1];prev[p*3+2]=x[p*3+2];}pinned[p]=1;w[p]=0;}}
  return new Cloth({np,pinned,vmap,rep:Int32Array.from(rep),x,prev,w,ea:Int32Array.from(ea),eb:Int32Array.from(eb),er:Float32Array.from(er),ef:Float32Array.from(ef),ba:Int32Array.from(ba),bb:Int32Array.from(bb),br:Float32Array.from(br),tris:Int32Array.from(tris),adj,nv,welded:nv-np},collider,opts);
}

class Cloth{
  constructor(d,collider,opts){Object.assign(this,d);this.collider=collider;
    this.p={gravity:9.81,damping:.985,stretch:.95,bend:.2,friction:.6,thickness:.004,iterations:10,...opts.params};
    this.plane=new Float32Array(this.np*6);this.has=new Uint8Array(this.np);this.contact=new Uint8Array(this.np);this.tmp=new Float32Array(6);this.frames=0;this.energy=Infinity;}
  setParams(o){Object.assign(this.p,o);}
  /* nearest body plane for every particle (cached for a few iterations: the cloth moves a few millimetres per pass) */
  refreshPlanes(){const {np,x,plane,has,tmp,collider}=this;for(let i=0;i<np;i++){const d=collider.query(x[i*3],x[i*3+1],x[i*3+2],tmp);if(d===Infinity){has[i]=0;continue;}has[i]=1;for(let k=0;k<6;k++)plane[i*6+k]=tmp[k];}}
  collide(){const {np,x,plane,has,contact,p,w}=this,th=p.thickness;
    for(let i=0;i<np;i++){contact[i]=0;if(!has[i]||w[i]===0)continue;const o=i*6,nx=plane[o+3],ny=plane[o+4],nz=plane[o+5];
      const d=(x[i*3]-plane[o])*nx+(x[i*3+1]-plane[o+1])*ny+(x[i*3+2]-plane[o+2])*nz;
      if(d<th){const s=th-d;x[i*3]+=nx*s;x[i*3+1]+=ny*s;x[i*3+2]+=nz*s;contact[i]=1;}}}
  step(dt=1/60){
    const {np,x,prev,w,ea,eb,er,ba,bb,br,p,plane,contact}=this,g=p.gravity*dt*dt,damp=p.damping;
    for(let i=0;i<np;i++){const j=i*3;if(w[i]===0){prev[j]=x[j];prev[j+1]=x[j+1];prev[j+2]=x[j+2];continue;}const vx=(x[j]-prev[j])*damp,vy=(x[j+1]-prev[j+1])*damp,vz=(x[j+2]-prev[j+2])*damp;prev[j]=x[j];prev[j+1]=x[j+1];prev[j+2]=x[j+2];x[j]+=vx;x[j+1]+=vy-g;x[j+2]+=vz;}
    this.refreshPlanes();
    const ks=p.stretch,kb=p.bend,it=p.iterations;
    for(let k=0;k<it;k++){
      for(let e=0;e<ea.length;e++){const a=ea[e]*3,b=eb[e]*3,dx=x[b]-x[a],dy=x[b+1]-x[a+1],dz=x[b+2]-x[a+2],l=Math.hypot(dx,dy,dz);if(l<1e-9)continue;
        const wa=w[ea[e]],wb=w[eb[e]],ws=wa+wb;if(ws===0)continue;const s=ks*(l-er[e])/(l*ws);
        x[a]+=dx*s*wa;x[a+1]+=dy*s*wa;x[a+2]+=dz*s*wa;x[b]-=dx*s*wb;x[b+1]-=dy*s*wb;x[b+2]-=dz*s*wb;}
      for(let e=0;e<ba.length;e++){const a=ba[e]*3,b=bb[e]*3,dx=x[b]-x[a],dy=x[b+1]-x[a+1],dz=x[b+2]-x[a+2],l=Math.hypot(dx,dy,dz);if(l<1e-9)continue;
        const wa=w[ba[e]],wb=w[bb[e]],ws=wa+wb;if(ws===0)continue;const s=kb*(l-br[e])/(l*ws);
        x[a]+=dx*s*wa;x[a+1]+=dy*s*wa;x[a+2]+=dz*s*wa;x[b]-=dx*s*wb;x[b+1]-=dy*s*wb;x[b+2]-=dz*s*wb;}
      if(k===it>>1)this.refreshPlanes();
      this.collide();
    }
    /* strain limiting: a few hard passes so cloth hanging from the shoulders is not rubbery. Fabric stretches a few percent, not a quarter. */
    const lim=1+(p.maxStretch||.03);
    for(let k=0;k<(p.limitPasses||6);k++){for(let e=0;e<ea.length;e++){const a=ea[e]*3,b=eb[e]*3,dx=x[b]-x[a],dy=x[b+1]-x[a+1],dz=x[b+2]-x[a+2],l=Math.hypot(dx,dy,dz),mx=er[e]*lim;if(l<=mx)continue;
        const wa=w[ea[e]],wb=w[eb[e]],ws=wa+wb;if(ws===0)continue;const s=(l-mx)/(l*ws);
        x[a]+=dx*s*wa;x[a+1]+=dy*s*wa;x[a+2]+=dz*s*wa;x[b]-=dx*s*wb;x[b+1]-=dy*s*wb;x[b+2]-=dz*s*wb;}
      this.collide();}
    /* friction: take tangential velocity away from particles resting on the body */
    const mu=p.friction;
    for(let i=0;i<np;i++){if(!contact[i])continue;const j=i*3,o=i*6,nx=plane[o+3],ny=plane[o+4],nz=plane[o+5],vx=x[j]-prev[j],vy=x[j+1]-prev[j+1],vz=x[j+2]-prev[j+2],vn=vx*nx+vy*ny+vz*nz;
      const tx=vx-vn*nx,ty=vy-vn*ny,tz=vz-vn*nz,f=1-mu,nn=Math.min(vn,0);
      prev[j]=x[j]-(tx*f+nx*nn);prev[j+1]=x[j+1]-(ty*f+ny*nn);prev[j+2]=x[j+2]-(tz*f+nz*nn);}
    this.frames++;
    let m=0;for(let i=0;i<np;i++){const j=i*3,d=Math.hypot(x[j]-prev[j],x[j+1]-prev[j+1],x[j+2]-prev[j+2]);if(d>m)m=d;}this.energy=m;return m;
  }
  /* settled when nothing moves more than 0.05 mm per frame */
  get settled(){return this.energy<5e-5&&this.frames>20;}
  /* write particle positions back to the mesh vertices (welded copies get the same position) */
  write(out){const {vmap,x,nv}=this;for(let v=0;v<nv;v++){const p=vmap[v]*3;out[v*3]=x[p];out[v*3+1]=x[p+1];out[v*3+2]=x[p+2];}}
  /* posed particles -> bind-space vertex positions through the inverse skin matrix of each vertex (16 floats per vertex, column-major). Showing these
     on the skinned mesh reproduces the posed cloth exactly in that pose. Also returns bind-space particle positions for the normals. */
  writeBind(out,Minv,xb){const {vmap,x,nv,rep,np}=this;
    for(let v=0;v<nv;v++){const p=vmap[v]*3,X=x[p],Y=x[p+1],Z=x[p+2],m=v*16;
      out[v*3]=Minv[m]*X+Minv[m+4]*Y+Minv[m+8]*Z+Minv[m+12];out[v*3+1]=Minv[m+1]*X+Minv[m+5]*Y+Minv[m+9]*Z+Minv[m+13];out[v*3+2]=Minv[m+2]*X+Minv[m+6]*Y+Minv[m+10]*Z+Minv[m+14];}
    if(xb)for(let q=0;q<np;q++){const v=rep[q];xb[q*3]=out[v*3];xb[q*3+1]=out[v*3+1];xb[q*3+2]=out[v*3+2];}}
  /* smooth normals on the welded mesh, copied to every vertex: the seams shade as one surface */
  normals(out,xs){const {vmap,tris,np,nv}=this,x=xs||this.x,N=new Float32Array(np*3);
    for(let t=0;t<tris.length;t+=3){const a=tris[t]*3,b=tris[t+1]*3,c=tris[t+2]*3,ux=x[b]-x[a],uy=x[b+1]-x[a+1],uz=x[b+2]-x[a+2],vx=x[c]-x[a],vy=x[c+1]-x[a+1],vz=x[c+2]-x[a+2];
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const q of [a,b,c]){N[q]+=nx;N[q+1]+=ny;N[q+2]+=nz;}}
    for(let p=0;p<np;p++){const l=Math.hypot(N[p*3],N[p*3+1],N[p*3+2])||1;N[p*3]/=l;N[p*3+1]/=l;N[p*3+2]/=l;}
    for(let v=0;v<nv;v++){const p=vmap[v]*3;out[v*3]=N[p];out[v*3+1]=N[p+1];out[v*3+2]=N[p+2];}}
  /* numbers the tests and the panel report */
  metrics(){const {np,x,ea,eb,er,plane,has,tmp,collider}=this;let maxStrain=0,sumStrain=0,flatMax=0,flatSum=0,over=0,cnt=0;
    for(let e=0;e<ea.length;e++){const a=ea[e]*3,b=eb[e]*3,l=Math.hypot(x[b]-x[a],x[b+1]-x[a+1],x[b+2]-x[a+2]),s=Math.abs(l/er[e]-1);if(er[e]<.004||(this.pinned[ea[e]]&&this.pinned[eb[e]]))continue;sumStrain+=s;if(s>.5)over++;cnt++;if(s>maxStrain)maxStrain=s;const f=Math.abs(l/this.ef[e]-1);flatSum+=f;if(f>flatMax)flatMax=f;}
    let minGap=Infinity,inside=0,nan=0;
    for(let i=0;i<np;i++){if(!Number.isFinite(x[i*3]+x[i*3+1]+x[i*3+2])){nan++;continue;}const d=collider.query(x[i*3],x[i*3+1],x[i*3+2],tmp);if(d===Infinity)continue;if(d<minGap)minGap=d;if(d<0)inside++;}
    return {particles:np,welded:this.welded,stretchEdges:ea.length,bendEdges:this.ba.length,maxStrain,meanStrain:sumStrain/Math.max(1,cnt),over50:over/Math.max(1,cnt),flatMeanStrain:flatSum/Math.max(1,ea.length),flatMaxStrain:flatMax,minGap,inside,nan,frames:this.frames,motion:this.energy};}
}

/* ---- skin weights: average each particle's weights with its neighbours so a joint bends the cloth smoothly (no candy-wrapper pinch) ---- */
export function smoothSkin(cloth,sidx,swt,passes=2,mix=.5){
  const {np,vmap,adj,nv}=cloth;
  /* per particle weight maps from one of its vertices (welded vertices carry the same weights after the transfer) */
  let W=new Array(np);for(let v=nv-1;v>=0;v--){const m=new Map();for(let j=0;j<4;j++)if(swt[v*4+j]>0)m.set(sidx[v*4+j],swt[v*4+j]);W[vmap[v]]=m;}
  for(let it=0;it<passes;it++){const nxt=new Array(np);
    for(let p=0;p<np;p++){const acc=new Map(),own=W[p];for(const [k,v] of own)acc.set(k,v*(1-mix));const nb=[...adj[p]];
      for(const q of nb)for(const [k,v] of W[q])acc.set(k,(acc.get(k)||0)+v*mix/nb.length);
      const top=[...acc].sort((a,b)=>b[1]-a[1]).slice(0,4),t=top.reduce((s,e)=>s+e[1],0)||1;nxt[p]=new Map(top.map(([k,v])=>[k,v/t]));}
    W=nxt;}
  for(let v=0;v<nv;v++){const e=[...W[vmap[v]]];for(let j=0;j<4;j++){sidx[v*4+j]=e[j]?e[j][0]:0;swt[v*4+j]=e[j]?e[j][1]:0;}}
}

/* run n frames at once (tests, and the panel's "Settle now") */
export function settle(cloth,maxFrames=400){let f=0;while(f<maxFrames&&!cloth.settled){cloth.step();f++;}return f;}
export {clamp};
