/* Living hair: a shape-preserving secondary-motion layer over an AUTHORED hair asset.
   The fitted hairstyle mesh stays exactly what it is (silhouette, hairline, UVs, textures, materials, fit). We only add a few guide chains
   (spring bones, in the VRM style) under the head bone and re-weight the free-hanging part of the mesh onto them, so the GPU skinning that already
   moves the hair with the head also carries the secondary motion. At rest every chain bone coincides with the head, so a stationary head looks
   identical to Living Hair off.

   Chain model: pinned root, Verlet integration in world space, segment-length and bend constraints, rest-shape recovery toward where the head
   would carry the node (so the original shape is always the attractor), damping, gravity measured RELATIVE to the rest hang, inertia from the
   head motion, a max displacement clamp, and head / neck / shoulder / chest collision proxies. Ideas follow the public spring-bone literature
   (three-vrm, MIT; position based dynamics, Mueller et al.). No third-party code is included. */
import * as THREE from 'three';

export const DEFAULT_PARAMS={strategy:'auto',d0:.012,d1:.045,dCluster:.022,nodeLen:.042,maxNodes:8,maxChains:7,stiffness:.5,damping:.9,gravity:.3,maxDisp:.09,collide:true,pad:.006,shoulder:true};
export const QUALITY={Low:{on:false},Medium:{nodes:5,chains:5,iter:1,sub:1},High:{nodes:8,chains:7,iter:2,sub:2},Cinematic:{nodes:8,chains:7,iter:3,sub:2}};
const FIXED=1/60;
const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_c=new THREE.Vector3(),_m=new THREE.Matrix4(),_m2=new THREE.Matrix4(),_q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_s=new THREE.Vector3(1,1,1);
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};

/* ---------------- analysis: what is free-hanging, how to chain it. Pure data in, plain object out (also used by tools/prep-hair-live.mjs) ---------------- */
function bodyHeadPoints(H){
  const g=H.body.geometry,P=g.attributes.position.array,I=g.attributes.skinIndex.array,W=g.attributes.skinWeight.array,names=H.bones.map(b=>b.name);
  const head=names.indexOf('head'),out=[],byBone=new Map();
  for(let v=0;v<g.attributes.position.count;v++){
    let best=-1,bw=0;for(let j=0;j<4;j++)if(W[v*4+j]>bw){bw=W[v*4+j];best=I[v*4+j];}
    if(best<0)continue;(byBone.get(best)||byBone.set(best,[]).get(best)).push(v);
    let hw=0;for(let j=0;j<4;j++)if(I[v*4+j]===head)hw+=W[v*4+j];
    if(hw>.5)out.push(v);
  }
  return {P,head,verts:out,byBone,names};
}
function restPos(H,name,out){const i=H.bones.findIndex(b=>b.name===name);if(i<0)return null;_m.copy(H.skeleton.boneInverses[i]).invert();return out.setFromMatrixPosition(_m);}
function percentile(a,p){if(!a.length)return 0;a=[...a].sort((x,y)=>x-y);return a[Math.min(a.length-1,Math.floor(p*a.length))];}
function segDist(p,a,b){_c.subVectors(b,a);const l2=_c.lengthSq()||1e-9;const t=Math.min(1,Math.max(0,_b.subVectors(p,a).dot(_c)/l2));return _b.copy(a).addScaledVector(_c,t).distanceTo(p);}

/* collision proxies, derived from the body so they follow stature, weight and sex: head sphere, neck / shoulders / upper-back capsules (bind space) */
export function buildColliders(H,params){
  const B=bodyHeadPoints(H),P=B.P,pad=params.pad,res={sphere:null,caps:[]};
  const eyeL=restPos(H,'eye.L',new THREE.Vector3()),eyeR=restPos(H,'eye.R',new THREE.Vector3());if(!eyeL||!eyeR)return res;
  const eyeY=(eyeL.y+eyeR.y)/2,cen=new THREE.Vector3(),pts=[];
  for(const v of B.verts)if(P[v*3+1]>eyeY-.015)pts.push(v);
  for(const v of pts)cen.add(_a.set(P[v*3],P[v*3+1],P[v*3+2]));cen.multiplyScalar(1/Math.max(1,pts.length));
  const dist=pts.map(v=>_a.set(P[v*3],P[v*3+1],P[v*3+2]).distanceTo(cen));
  res.sphere={bone:B.head,c:cen,r:Math.min(percentile(dist,.88),.13)+pad};
  const boneIdx=n=>B.names.indexOf(n);
  const cap=(bn,an,bnn,maxR,minR)=>{const bi=boneIdx(bn),A=restPos(H,an,new THREE.Vector3()),Bp=restPos(H,bnn,new THREE.Vector3());if(bi<0||!A||!Bp)return;
    const vs=B.byBone.get(bi)||[];const d=vs.map(v=>segDist(_a.set(P[v*3],P[v*3+1],P[v*3+2]),A,Bp));const r=Math.min(maxR,Math.max(minR,percentile(d,.75)))+pad;
    res.caps.push({bone:bi,a:A,b:Bp,r});};
  cap('neck01','neck01','head',.075,.045);
  if(params.shoulder){for(const s of ['L','R']){cap('clavicle.'+s,'clavicle.'+s,'upperarm01.'+s,.085,.04);cap('upperarm01.'+s,'upperarm01.'+s,'lowerarm01.'+s,.07,.04);}
    cap('spine03','spine03','spine05',.17,.09);}
  return res;
}

/* distance-to-head field: a 0.8 cm voxel grid around the head, filled by a chamfer pass from the head-surface samples. Cheap lookups for hundreds of thousands of points. */
export function headField(H){
  const B=bodyHeadPoints(H),P=B.P,cell=.008;
  let mnx=1e9,mny=1e9,mnz=1e9,mxx=-1e9,mxy=-1e9,mxz=-1e9;
  for(const v of B.verts){const x=P[v*3],y=P[v*3+1],z=P[v*3+2];mnx=Math.min(mnx,x);mxx=Math.max(mxx,x);mny=Math.min(mny,y);mxy=Math.max(mxy,y);mnz=Math.min(mnz,z);mxz=Math.max(mxz,z);}
  const x0=mnx-.3,y0=mny-.85,z0=mnz-.3,nx=Math.ceil((mxx+.3-x0)/cell)+1,ny=Math.ceil((mxy+.25-y0)/cell)+1,nz=Math.ceil((mxz+.3-z0)/cell)+1,N=nx*ny*nz;
  const D=new Float32Array(N).fill(1e3),id=(i,j,k)=>(k*ny+j)*nx+i;
  for(const v of B.verts){const i=Math.round((P[v*3]-x0)/cell),j=Math.round((P[v*3+1]-y0)/cell),k=Math.round((P[v*3+2]-z0)/cell);D[id(i,j,k)]=0;}
  const w1=1,w2=1.414,w3=1.732,fwd=[],bwd=[];
  for(let dk=-1;dk<=1;dk++)for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj&&!dk)continue;const w=[0,w1,w2,w3][Math.abs(di)+Math.abs(dj)+Math.abs(dk)]*cell,o=[di,dj,dk,w];((dk<0||(dk===0&&(dj<0||(dj===0&&di<0))))?fwd:bwd).push(o);}
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let m=D[id(i,j,k)];for(const [di,dj,dk,w] of fwd){const a=i+di,b=j+dj,c=k+dk;if(a<0||b<0||c<0||a>=nx||b>=ny||c>=nz)continue;const t=D[id(a,b,c)]+w;if(t<m)m=t;}D[id(i,j,k)]=m;}
  for(let k=nz-1;k>=0;k--)for(let j=ny-1;j>=0;j--)for(let i=nx-1;i>=0;i--){let m=D[id(i,j,k)];for(const [di,dj,dk,w] of bwd){const a=i+di,b=j+dj,c=k+dk;if(a<0||b<0||c<0||a>=nx||b>=ny||c>=nz)continue;const t=D[id(a,b,c)]+w;if(t<m)m=t;}D[id(i,j,k)]=m;}
  const at=(i,j,k)=>D[id(Math.min(nx-1,Math.max(0,i)),Math.min(ny-1,Math.max(0,j)),Math.min(nz-1,Math.max(0,k)))];
  return {sample(x,y,z){const fx=(x-x0)/cell,fy=(y-y0)/cell,fz=(z-z0)/cell,i=Math.floor(fx),j=Math.floor(fy),k=Math.floor(fz),u=fx-i,v=fy-j,w=fz-k;
    const c00=at(i,j,k)*(1-u)+at(i+1,j,k)*u,c10=at(i,j+1,k)*(1-u)+at(i+1,j+1,k)*u,c01=at(i,j,k+1)*(1-u)+at(i+1,j,k+1)*u,c11=at(i,j+1,k+1)*(1-u)+at(i+1,j+1,k+1)*u;
    const r=(c00*(1-v)+c10*v)*(1-w)+(c01*(1-v)+c11*v)*w;return Math.max(0,r-.003);}};
}
function fieldDistances(F,pos,n){const d=new Float32Array(n);for(let i=0;i<n;i++)d[i]=F.sample(pos[i*3],pos[i*3+1],pos[i*3+2]);return d;}

/* k-means on (x,z) columns of the free hair, deterministic: farthest-point seeding from the lowest x */
function cluster(pts,K){
  const n=pts.length;if(n<=K)return pts.map((_,i)=>i);
  const cen=[];let first=0;for(let i=1;i<n;i++)if(pts[i][0]<pts[first][0])first=i;cen.push(pts[first].slice());
  while(cen.length<K){let bi=0,bd=-1;for(let i=0;i<n;i++){let md=1e9;for(const c of cen)md=Math.min(md,(pts[i][0]-c[0])**2+(pts[i][1]-c[1])**2+(pts[i][2]-c[2])**2);if(md>bd){bd=md;bi=i;}}cen.push(pts[bi].slice());}
  const lab=new Int32Array(n);
  for(let it=0;it<8;it++){
    for(let i=0;i<n;i++){let b=0,bd=1e9;for(let k=0;k<K;k++){const c=cen[k],e=(pts[i][0]-c[0])**2+(pts[i][1]-c[1])**2+(pts[i][2]-c[2])**2;if(e<bd){bd=e;b=k;}}lab[i]=b;}
    const sum=cen.map(()=>[0,0,0,0]);for(let i=0;i<n;i++){const s=sum[lab[i]];s[0]+=pts[i][0];s[1]+=pts[i][1];s[2]+=pts[i][2];s[3]++;}
    for(let k=0;k<K;k++)if(sum[k][3]){cen[k]=[sum[k][0]/sum[k][3],sum[k][1]/sum[k][3],sum[k][2]/sum[k][3]];}
  }
  return Array.from(lab);
}

/* Analyse a fitted hair mesh. Returns {strategy, reliable, metrics, chains:[{r:[[x,y,z]..],verts:..}], weights} or a static verdict with the reason. */
export function analyse(H,mesh,params){
  const g=mesh.geometry,pos=g.attributes.position.array,n=g.attributes.position.count;
  const F=headField(H),d=fieldDistances(F,pos,n),p=params,metrics={vertices:n};
  const free=[];let maxD=0;for(let i=0;i<n;i++){maxD=Math.max(maxD,d[i]);if(d[i]>p.dCluster)free.push(i);}
  metrics.maxDist=+maxD.toFixed(3);metrics.freeFraction=+(free.length/n).toFixed(3);
  if(p.strategy==='static')return {strategy:'static',reliable:true,reason:'configured static',metrics};
  if(maxD<.05||free.length<n*.04)return {strategy:'static',reliable:true,reason:'short hair stays on the scalp',metrics};
  /* K columns from the lateral extent of the free hair */
  let minx=1e9,maxx=-1e9,minz=1e9,maxz=-1e9;for(const i of free){if(d[i]<.05)continue;minx=Math.min(minx,pos[i*3]);maxx=Math.max(maxx,pos[i*3]);minz=Math.min(minz,pos[i*3+2]);maxz=Math.max(maxz,pos[i*3+2]);}
  const width=Math.max(maxx-minx,maxz-minz);
  const K=Math.max(1,Math.min(p.maxChains,Math.round(width/.06)));
  const pts=free.map(i=>[pos[i*3],pos[i*3+1]*.35,pos[i*3+2]]);
  const lab=cluster(pts,K),chains=[],vChain=new Int32Array(n).fill(-1);
  for(let k=0;k<K;k++){
    const mem=[];for(let j=0;j<free.length;j++)if(lab[j]===k)mem.push(free[j]);if(mem.length<8)continue;
    let dmin=1e9,dmax=0;for(const i of mem){dmin=Math.min(dmin,d[i]);dmax=Math.max(dmax,d[i]);}
    const len=dmax-dmin;if(len<.03)continue;
    const N=Math.max(3,Math.min(p.maxNodes,Math.round(len/p.nodeLen)+1));
    const acc=Array.from({length:N},()=>[0,0,0,0]);
    for(const i of mem){const t=(d[i]-dmin)/len*(N-1),a=Math.floor(t),f=t-a;for(const [nd,w] of [[a,1-f],[Math.min(N-1,a+1),f]]){const s=acc[nd];s[0]+=pos[i*3]*w;s[1]+=pos[i*3+1]*w;s[2]+=pos[i*3+2]*w;s[3]+=w;}}
    const r=[];for(let q=0;q<N;q++){const s=acc[q];if(s[3]>1e-6)r.push([s[0]/s[3],s[1]/s[3],s[2]/s[3]]);else r.push(null);}
    for(let q=0;q<N;q++)if(!r[q]){let lo=q-1,hi=q+1;while(lo>=0&&!r[lo])lo--;while(hi<N&&!r[hi])hi++;
      if(lo>=0&&hi<N){const f=(q-lo)/(hi-lo);r[q]=r[lo].map((x,c)=>x+(r[hi][c]-x)*f);}else if(lo>=0)r[q]=r[lo].slice();else r[q]=r[hi].slice();}
    /* what the authored skin does at each joint: average original bone weights of the vertices around it (the lock's rest-follow transform) */
    const gI=g.attributes.skinIndex,gW=g.attributes.skinWeight,nw=Array.from({length:N},()=>new Map());
    for(const i of mem){const t=(d[i]-dmin)/len*(N-1),a=Math.min(N-1,Math.max(0,Math.floor(t))),f=Math.min(1,Math.max(0,t-a));
      for(const [nd,wt] of [[a,1-f],[Math.min(N-1,a+1),f]]){if(wt<=0)continue;for(let k=0;k<4;k++){const w=[gW.getX(i),gW.getY(i),gW.getZ(i),gW.getW(i)][k];if(w>0){const b=[gI.getX(i),gI.getY(i),gI.getZ(i),gI.getW(i)][k];nw[nd].set(b,(nw[nd].get(b)||0)+w*wt);}}}}
    const nwl=nw.map(m=>{let tot=0;for(const w of m.values())tot+=w;return tot>0?[...m].filter(([,w])=>w/tot>.02).map(([b,w])=>[b,w/tot]):null;});
    for(let q=0;q<N;q++)if(!nwl[q]){let k=q;while(k>=0&&!nwl[k])k--;if(k<0){k=q;while(k<N&&!nwl[k])k++;}nwl[q]=nwl[k];}
    for(const l of nwl){let tot=0;for(const [,w] of l)tot+=w;for(const e of l)e[1]/=tot;}
    chains.push({r,dmin,dmax,N,members:mem,nw:nwl});
    for(const i of mem)vChain[i]=chains.length-1;
  }
  if(chains.length)for(let i=0;i<n;i++){if(vChain[i]>=0||d[i]<=p.d0)continue;let b=-1,bd=1e9;chains.forEach((c,k)=>{const q=c.r[0],e=(q[0]-pos[i*3])**2+(q[1]-pos[i*3+1])**2*.3+(q[2]-pos[i*3+2])**2;if(e<bd){bd=e;b=k;}});vChain[i]=b;}
  if(!chains.length)return {strategy:'static',reliable:true,reason:'no free-hanging chains found',metrics};
  /* reliability: every chain must run roughly downhill from its root (a hanging lock), and the root has to sit near the scalp */
  let bad=0;for(const c of chains){const up=c.r[c.N-1][1]-c.r[0][1];if(up>.02)bad++;}
  metrics.chains=chains.length;metrics.upwardChains=bad;
  const reliable=bad<=Math.floor(chains.length*.34);
  return {strategy:p.strategy==='auto'?(chains.length<=2?'structured':'skinned'):p.strategy,reliable,reason:reliable?'ok':'chains do not hang from the scalp',metrics,chains,d,vChain,field:F};
}

/* ---------------- runtime ---------------- */
export function createLivingHair({H}){
  const headIdx=H.bones.findIndex(b=>b.name==='head'),headBone=H.bones[headIdx];
  let st=null,verdict=null; // analysis + chains + bones; targets bound onto it
  const gUp=new THREE.Vector3(0,-1,0);

  function unbind(t){
    const g=t.mesh.geometry;if(g){g.setAttribute('skinIndex',t.origIdx);g.setAttribute('skinWeight',t.origW);}
    t.mesh.bind(t.origSkel,new THREE.Matrix4());if(t.mesh.userData)delete t.mesh.userData.hairLiveOrig;t.skel.dispose&&t.skel.dispose();
  }
  function detach(){
    if(!st)return;for(const t of st.targets.values())unbind(t);
    for(const b of st.chainBones)if(b.parent)b.parent.remove(b);
    st=null;
  }
  /* re-weight a mesh: free vertices take (1-s) of their original skin and s of the two chain bones around their position along the lock */
  function bindMesh(mesh){
    const g=mesh.geometry,n=g.attributes.position.count,pos=g.attributes.position.array,A=st.A,p=st.p,origIdx=g.attributes.skinIndex,origW=g.attributes.skinWeight;
    const idx=new Uint16Array(n*4),wts=new Float32Array(n*4);let dyn=0;const ch=st.chains;
    for(let v=0;v<n;v++){
      const x=pos[v*3],y=pos[v*3+1],z=pos[v*3+2],d=A.field.sample(x,y,z),s=smooth(p.d0,p.d1,d);
      let o=[origIdx.getX(v),origIdx.getY(v),origIdx.getZ(v),origIdx.getW(v)],w=[origW.getX(v),origW.getY(v),origW.getZ(v),origW.getW(v)];
      if(s<=.002){for(let j=0;j<4;j++){idx[v*4+j]=o[j];wts[v*4+j]=w[j];}continue;}
      /* two nearest locks by HORIZONTAL distance to the lock's axis at this height, blended, so neighbouring locks never tear apart */
      let bA=-1,dA=1e9,bB=-1,dB=1e9;
      for(let k=0;k<ch.length;k++){const R=ch[k].r;let h=1e9;
        for(let i=0;i<R.length-1;i++){const y0=R[i].y,y1=R[i+1].y;if((y-y0)*(y-y1)<=0||i===0&&y>y0||i===R.length-2&&y<y1){const f=Math.min(1,Math.max(0,(y-y0)/((y1-y0)||1e-6)));h=Math.min(h,Math.hypot(x-(R[i].x+(R[i+1].x-R[i].x)*f),z-(R[i].z+(R[i+1].z-R[i].z)*f)));}}
        if(h>=1e9)h=Math.hypot(x-R[0].x,z-R[0].z)+Math.abs(y-R[0].y);
        if(h<dA){bB=bA;dB=dA;bA=k;dA=h;}else if(h<dB){bB=k;dB=h;}}
      const lam=bB<0?0:Math.min(.5,(1/((dB+.012)**2))/((1/((dA+.012)**2))+(1/((dB+.012)**2))));
      dyn++;
      const para=(c,d)=>{const t=Math.min(c.N-1.0001,Math.max(0,(d-c.dmin)/(c.dmax-c.dmin)*(c.N-1))),a=Math.floor(t);return [a,t-a];};
      const cA=A.chains[bA],ccA=ch[bA],[a1,f1]=para(cA,d);
      /* the authored skin keeps its strongest influences; the lock bones (which already follow the authored skin) take the rest */
      let i0=0;for(let j=1;j<4;j++)if(w[j]>w[i0])i0=j;
      if(s<=.5){let i1=-1;for(let j=0;j<4;j++)if(j!==i0&&(i1<0||w[j]>w[i1]))i1=j;const tw=Math.max(1e-6,w[i0]+w[i1]);
        idx[v*4]=o[i0];wts[v*4]=w[i0]/tw*(1-s);idx[v*4+1]=o[i1];wts[v*4+1]=w[i1]/tw*(1-s);
        idx[v*4+2]=ccA.first+a1;wts[v*4+2]=s*(1-f1);idx[v*4+3]=ccA.first+a1+1;wts[v*4+3]=s*f1;}
      else{
        idx[v*4]=o[i0];wts[v*4]=(1-s);
        idx[v*4+1]=ccA.first+a1;wts[v*4+1]=s*(1-lam)*(1-f1);idx[v*4+2]=ccA.first+a1+1;wts[v*4+2]=s*(1-lam)*f1;
        if(lam>0){const cB=A.chains[bB],ccB=ch[bB],[a2,f2]=para(cB,d);idx[v*4+3]=ccB.first+a2+(f2>.5?1:0);wts[v*4+3]=s*lam;}else{idx[v*4+3]=ccA.first+a1;wts[v*4+3]=0;}}
    }
    const skel=new THREE.Skeleton([...H.skeleton.bones,...st.chainBones],st.inv);
    mesh.userData.hairLiveOrig={index:origIdx,weight:origW};
    g.setAttribute('skinIndex',new THREE.BufferAttribute(idx,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(wts,4));
    mesh.bind(skel,new THREE.Matrix4());
    st.targets.set(mesh,{mesh,origIdx,origW,origSkel:H.skeleton,skel,dyn:+(dyn/n).toFixed(3)});
  }
  /* analyse the authored (card) mesh once per fit; returns the verdict. Targets are the meshes that are actually drawn. */
  function build(cards,params){
    detach();const p={...DEFAULT_PARAMS,...params};
    if(!cards||!cards.isSkinnedMesh)return verdict={strategy:'static',reason:'no hair mesh',active:false};
    const A=analyse(H,cards,p);
    if(A.strategy==='static'||!A.reliable)return verdict={strategy:'static',reason:A.reason,reliable:A.reliable,metrics:A.metrics,active:false};
    const baseBones=H.skeleton.bones,Nb=baseBones.length,inv=H.skeleton.boneInverses.map(m=>m.clone());
    const chains=[],chainBones=[];let bi=Nb;
    for(const c of A.chains){
      const nodes=c.r.map(r=>new THREE.Vector3(r[0],r[1],r[2]));
      const ch={N:c.N,r:nodes,nw:c.nw,B:nodes.map(()=>new THREE.Matrix4()),first:bi,L:[],dir:[],x:nodes.map(v=>v.clone()),xp:nodes.map(v=>v.clone()),goal:nodes.map(v=>v.clone()),nb:[]};
      for(let i=0;i<c.N;i++){const bone=new THREE.Bone();bone.name='hairlive.'+chains.length+'.'+i;bone.matrixAutoUpdate=false;headBone.add(bone);chainBones.push(bone);inv.push(new THREE.Matrix4().makeTranslation(-nodes[i].x,-nodes[i].y,-nodes[i].z));bi++;}
      for(let i=0;i<c.N;i++){ch.L.push(i<c.N-1?nodes[i].distanceTo(nodes[i+1]):ch.L[i-1]||.04);
        ch.dir.push(i<c.N-1?_a.subVectors(nodes[i+1],nodes[i]).normalize().clone():ch.dir[i-1].clone());}
      chains.push(ch);
    }
    chains.forEach((c,i)=>{c.nb=chains.map((o,j)=>({j,d:c.r[Math.floor(c.N/2)].distanceTo(o.r[Math.floor(o.N/2)])})).filter(o=>o.j!==i).sort((a,b)=>a.d-b.d).slice(0,2).map(o=>o.j);});
    const g=cards.geometry;
    st={nb:Nb,cards,A,chains,chainBones,inv,targets:new Map(),p,cols:p.collide?buildColliders(H,p):{sphere:null,caps:[]},invHead:H.skeleton.boneInverses[headIdx].clone(),invRef:H.skeleton.boneInverses[0],posVer:g.attributes.position.version,
      acc:0,t:0,primed:false,lastHead:new THREE.Matrix4(),info:{strategy:A.strategy,chains:chains.length,nodes:chainBones.length,dynamicFraction:0,reliable:true,metrics:A.metrics}};
    return verdict={...st.info,active:true};
  }
  /* keep the bound set equal to the drawn set */
  function targets(list){
    if(!st)return;
    for(const [m,t] of [...st.targets])if(!list.includes(m)||!m.parent){if(m.geometry)unbind(t);st.targets.delete(m);}
    for(const m of list)if(!st.targets.has(m))bindMesh(m);
    let dyn=0;for(const t of st.targets.values())dyn=Math.max(dyn,t.dyn);st.info.dynamicFraction=dyn;
  }
  const Xh=new THREE.Matrix4(),Xq=new THREE.Quaternion(),hInv=new THREE.Matrix4(),hW=new THREE.Matrix4();
  function snap(){for(const c of st.chains)for(let i=0;i<c.N;i++){c.x[i].copy(c.goal[i]);c.xp[i].copy(c.goal[i]);}st.primed=true;}
  function needsRebuild(cards){return !st||st.cards!==cards||!cards.parent||st.invRef!==H.skeleton.boneInverses[0]||st.posVer!==cards.geometry.attributes.position.version;}
  /* Push a joint out of the body proxies. The authored shape is the reference: a joint may never be closer to a proxy than its own goal is
     (the proxies are rough, so at rest they must not move anything), but it is kept out of the part of them the goal respects. */
  function collide(x,g,cols){
    if(cols.sphere){const s=cols.sphere;_m2.multiplyMatrices(H.skeleton.bones[s.bone].matrixWorld,H.skeleton.boneInverses[s.bone]);_a.copy(s.c).applyMatrix4(_m2);
      const rg=_b.subVectors(g,_a).length(),r=Math.min(s.r,rg);_b.subVectors(x,_a);const l=_b.length();if(l<r&&l>1e-6)x.copy(_a).addScaledVector(_b,r/l);}
    for(const c of cols.caps){_m2.multiplyMatrices(H.skeleton.bones[c.bone].matrixWorld,H.skeleton.boneInverses[c.bone]);
      const A=_a.copy(c.a).applyMatrix4(_m2),B=_b.copy(c.b).applyMatrix4(_m2),ab=_c.subVectors(B,A),l2=ab.lengthSq()||1e-9;
      const tg=Math.min(1,Math.max(0,g.clone().sub(A).dot(ab)/l2)),rg=A.clone().addScaledVector(ab,tg).distanceTo(g),r=Math.min(c.r,rg);
      const t=Math.min(1,Math.max(0,x.clone().sub(A).dot(ab)/l2)),q=A.clone().addScaledVector(ab,t),dv=x.clone().sub(q),dl=dv.length();
      if(dl<r&&dl>1e-6)x.copy(q).addScaledVector(dv,r/dl);}
  }
  /* one fixed step. u = {stiffness, damping, gravity, wind:[x,y,z] m/s² } */
  function sub(u){
    const {chains,cols,p}=st,dt2=FIXED*FIXED;
    const stiff=u.stiffness,k0=.02+.4*stiff*stiff;
    const keep=Math.min(.985,Math.max(.6,p.damping-.12*(1-stiff)*.5));
    /* gravity relative to the rest hang: zero when the head is upright, the change in 'down' when it tilts */
    _a.copy(gUp).sub(_b.copy(gUp).applyQuaternion(Xq));
    const G=_a.clone().multiplyScalar(9.8*u.gravity*p.gravity);
    for(const ch of chains){
      ch.x[0].copy(ch.goal[0]);ch.xp[0].copy(ch.goal[0]);
      for(let i=1;i<ch.N;i++){
        const t=i/(ch.N-1),x=ch.x[i],xp=ch.xp[i];
        const vx=(x.x-xp.x)*keep,vy=(x.y-xp.y)*keep,vz=(x.z-xp.z)*keep;xp.copy(x);
        const m=.5+.5*t;
        x.set(x.x+vx+(G.x+u.wind[0]*m)*dt2,x.y+vy+(G.y+u.wind[1]*m)*dt2,x.z+vz+(G.z+u.wind[2]*m)*dt2);
        const kk=Math.min(.6,k0*(1.5-t*1.1));x.lerp(ch.goal[i],kk);
      }
      for(let it=0;it<u.iter;it++){
        for(let i=1;i<ch.N;i++){const a=ch.x[i-1],b=ch.x[i];_b.subVectors(b,a);const l=_b.length()||1e-6;_b.multiplyScalar((l-ch.L[i-1])/l);if(i-1===0)b.sub(_b);else{a.addScaledVector(_b,.35);b.addScaledVector(_b,-.65);}}
        for(let i=2;i<ch.N;i++){const a=ch.x[i-2],b=ch.x[i],rest=ch.r[i].distanceTo(ch.r[i-2]);_b.subVectors(b,a);const l=_b.length()||1e-6;if(l<rest*.82)b.addScaledVector(_b,(rest*.82-l)/l*.5);}
        ch.x[0].copy(ch.goal[0]);
      }
      for(let i=1;i<ch.N;i++){const t=i/(ch.N-1),lim=p.maxDisp*u.reach*(.25+.75*t);_b.subVectors(ch.x[i],ch.goal[i]);const l=_b.length();if(l>lim)ch.x[i].copy(ch.goal[i]).addScaledVector(_b,lim/l);
        if(cols.sphere||cols.caps.length)collide(ch.x[i],ch.goal[i],cols);}
    }
    /* lateral coherence: neighbouring locks share part of their displacement so the sheet does not tear */
    if(chains.length>1)for(const ch of chains)for(let i=1;i<ch.N;i++){_b.set(0,0,0);let c=0;for(const j of ch.nb){const o=chains[j];if(i<o.N){_c.subVectors(o.x[i],o.goal[i]);_b.add(_c);c++;}}
      if(c){_b.multiplyScalar(1/c);_c.subVectors(ch.x[i],ch.goal[i]);ch.x[i].addScaledVector(_c.sub(_b),-.5);}}
  }
  /* write the bone matrices from node positions + segment directions */
  const _m3=new THREE.Matrix4(),_m4=new THREE.Matrix4(),_T=new THREE.Matrix4();
  /* the authored skin transform at each joint of each lock, and where it carries the joint (the goal the sim relaxes toward) */
  function bases(){
    const bones=H.skeleton.bones,inv=H.skeleton.boneInverses,tmp=_m3;
    for(const ch of st.chains)for(let q=0;q<ch.N;q++){
      const B=ch.B[q],e=B.elements;e.fill(0);
      for(const [b,w] of ch.nw[q]){tmp.multiplyMatrices(bones[b].matrixWorld,inv[b]);const t=tmp.elements;for(let i=0;i<16;i++)e[i]+=t[i]*w;}
      ch.goal[q].copy(ch.r[q]).applyMatrix4(B);
    }
  }
  /* bone matrices: T_q = (move to the simulated position, swing about the goal) * authored skin transform; bone world = T_q * translate(rest). At rest T_q IS the authored skin. */
  function pose(intensity){
    const {chains,chainBones}=st;hInv.copy(headBone.matrixWorld).invert();
    for(const ch of chains){
      for(let i=0;i<ch.N;i++){
        const g=ch.goal[i],x=_a.copy(g).lerp(ch.x[i],intensity);
        const nx=i<ch.N-1?i+1:i,pv=i<ch.N-1?i:i-1;
        const cur=_b.copy(ch.goal[nx]).lerp(ch.x[nx],intensity).sub(_c.copy(ch.goal[pv]).lerp(ch.x[pv],intensity)).normalize();
        const rest=_c.copy(ch.dir[pv]).transformDirection(ch.B[pv]);
        _q2.setFromUnitVectors(rest,cur);
        _m4.makeRotationFromQuaternion(_q2);
        _T.makeTranslation(-g.x,-g.y,-g.z);_m4.multiply(_T);
        _T.makeTranslation(x.x,x.y,x.z);_m4.premultiply(_T);          /* D = T(x) R T(-g) */
        _m4.multiply(ch.B[i]);                                         /* D * B */
        _T.makeTranslation(ch.r[i].x,ch.r[i].y,ch.r[i].z);_m4.multiply(_T);
        const bone=chainBones[ch.first-st.nb+i];
        bone.matrixWorld.copy(_m4);bone.matrix.multiplyMatrices(hInv,_m4);
      }
    }
  }
  /* u: {dt, intensity, stiffness, wind, quality} ; call once per frame after the pose is final */
  function update(u){
    if(!st)return false;
    headBone.updateWorldMatrix(true,false);
    Xh.multiplyMatrices(headBone.matrixWorld,st.invHead);Xq.setFromRotationMatrix(Xh);
    bases();
    const dt=u.dt;
    if(!st.primed||dt>.25||dt<=0){snap();st.lastHead.copy(Xh);}
    else{ // pose jump: the head frame moved or turned further than a step of motion can explain
      _a.setFromMatrixPosition(Xh).sub(_b.setFromMatrixPosition(st.lastHead));_q.setFromRotationMatrix(st.lastHead);
      if(_a.length()>.25||2*Math.acos(Math.min(1,Math.abs(_q.dot(Xq))))>1.2){snap();}
      st.lastHead.copy(Xh);}
    const Q=QUALITY[u.quality]||QUALITY.High;
    st.acc+=Math.min(dt,.05);let steps=0;
    const wind=u.wind||0,tt=(st.t+=dt),wv=[0,0,0];
    while(st.acc>=FIXED&&steps<4){st.acc-=FIXED;steps++;
      const gust=wind*(7+4*Math.sin(tt*1.7)+2.5*Math.sin(tt*4.3+1));wv[0]=gust*.9;wv[1]=gust*.1*Math.sin(tt*2.1);wv[2]=-gust*.35;
      sub({stiffness:u.stiffness??.5,gravity:1,wind:wv,iter:Q.iter||2,reach:u.reach??1});}
    if(st.acc>FIXED*4)st.acc=0;
    pose(Math.max(0,Math.min(1.5,u.intensity??1)));
    return true;
  }
  return {build,targets,detach,update,reset(){if(st)st.primed=false;},needsRebuild,get state(){return st;},get info(){return st?st.info:null;},get verdict(){return verdict;},get active(){return !!st;}};
}
