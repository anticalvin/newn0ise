// Local surface fairing for static decorative meshes. Unlike global relax(),
// the artist selects actual surface points, and only their connected,
// unprotected neighborhood may move. No topology edits or texture changes.
import * as G from './geom.js';
import { ShapeError } from './shapes.js';
import { buildBVH, rayFirst } from './bvh.js';
const {vtx,sub,add,mul,dot,cross,len,norm,dist}=G;
const finite=n=>Number.isFinite(n)&&Number.isFinite(Math.fround(n)),vec3=p=>Array.isArray(p)&&p.length===3&&p.every(finite),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const fail=(msg,hint)=>{throw new ShapeError('polish_region(): '+msg,hint);};

// Exact closest point on one finite triangle (including its edges/vertices).
function pointTriangle(p,a,b,c){
  const ab=sub(b,a),ac=sub(c,a),ap=sub(p,a),d1=dot(ab,ap),d2=dot(ac,ap);
  if(d1<=0&&d2<=0)return a;
  const bp=sub(p,b),d3=dot(ab,bp),d4=dot(ac,bp);if(d3>=0&&d4<=d3)return b;
  const vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0)return add(a,mul(ab,d1/(d1-d3)));
  const cp=sub(p,c),d5=dot(ab,cp),d6=dot(ac,cp);if(d6>=0&&d5<=d6)return c;
  const vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0)return add(a,mul(ac,d2/(d2-d6)));
  const va=d3*d6-d5*d4;if(va<=0&&d4-d3>=0&&d5-d6>=0)return add(b,mul(sub(c,b),(d4-d3)/(d4-d3+d5-d6)));
  const d=1/(va+vb+vc);return add(a,add(mul(ab,vb*d),mul(ac,vc*d)));
}
function boxDist(p,b){
  return Math.hypot(...p.map((v,k)=>v<b.min[k]?b.min[k]-v:v>b.max[k]?v-b.max[k]:0));
}
function nearestSeed(tree,p,N,axis,reach,check){
  let best=reach,hit=null,steps=0;const stack=[0],m=tree.m;
  while(stack.length){
    const i=stack.pop(),node=tree.nodes[i];if(boxDist(p,node)>best)continue;
    if(++steps%512===0)check?.();
    if(node.tris)for(const t of node.tris){
      if(axis&&dot(axis,N[t])<.55)continue;
      const a=[0,1,2].map(k=>vtx(m,m.idx[t*3+k])),q=pointTriangle(p,...a),d=dist(p,q);
      if(d<best||(d===best&&(hit===null||t<hit.t))){best=d;hit={t,q};}
    }else{
      const a=boxDist(p,tree.nodes[node.l]),b=boxDist(p,tree.nodes[node.r]);
      if(a<b)stack.push(node.r,node.l);else stack.push(node.l,node.r);
    }
  }
  return hit;
}

// Topological barriers are pinned, not merely low weights. A path that
// touches a single shared boundary/crease/material vertex may not leak
// through it to the other face fan.
function topology(m,crease,seams,axis,check){
  const nv=m.pos.length/3,nt=G.triCount(m),N=[],S=new Float64Array(m.pos.length),incident=Array.from({length:nv},()=>[]),locked=new Uint8Array(nv),edges=new Map(),other=new Int32Array(m.idx.length).fill(-1);
  const key=(a,b)=>Math.min(a,b)*nv+Math.max(a,b),neighbors=Array.from({length:nv},()=>[]),cs=Math.cos(crease*Math.PI/180);
  for(let t=0;t<nt;t++){
    const I=[m.idx[t*3],m.idx[t*3+1],m.idx[t*3+2]],p=I.map(v=>vtx(m,v)),raw=cross(sub(p[1],p[0]),sub(p[2],p[0])),area2=len(raw);
    if(!(area2>0&&Number.isFinite(area2)))fail('input has a collapsed or invalid triangle.');
    N.push(mul(raw,1/area2));
    for(let k=0;k<3;k++){
      const a=I[k],b=I[(k+1)%3],c=p[(k+2)%3],j=key(a,b);
      incident[a].push(t);for(let i=0;i<3;i++)S[a*3+i]+=raw[i];
      const ab=sub(p[k],c),bb=sub(p[(k+1)%3],c),cot=dot(ab,bb)/area2;
      if(!Number.isFinite(cot))fail('input triangle conditioning exceeds finite fairing weights.');
      const e=edges.get(j);
      if(!e)edges.set(j,{a,b,faces:[{t,k}],w:cot});
      else{
        if(e.faces.length!==1||a!==e.b||b!==e.a)fail('input has a nonmanifold or inconsistently wound edge.','Repair the topology before fairing.');
        e.faces.push({t,k});e.w+=cot;
      }
    }
    if(t%1024===0)check?.();
  }
  let edgeWork=0;for(const e of edges.values()){
    if(++edgeWork%1024===0)check?.();
    const {a,b,faces,w}=e;const L=dist(vtx(m,a),vtx(m,b));if(!(L>0))fail('input has a zero-length edge.');
    let barrier=faces.length!==2;
    if(!barrier){
      const [u,v]=faces;other[u.t*3+u.k]=v.t;other[v.t*3+v.k]=u.t;
      barrier=dot(N[u.t],N[v.t])<cs-1e-12||(seams&&m.mat[u.t]!==m.mat[v.t]);
    }
    if(barrier)locked[a]=locked[b]=1;
    const weight=clamp(w,0,1e6);neighbors[a].push({v:b,L,w:weight});neighbors[b].push({v:a,L,w:weight});
  }
  // Catch a vertex-only weld between otherwise separate sheets; two disjoint
  // incident triangle fans must never become a shortcut for this brush.
  for(let v=0;v<nv;v++){
    if(locked[v]||!incident[v].length)continue;
    const seen=new Set(),st=[incident[v][0]];
    while(st.length){const t=st.pop();if(seen.has(t))continue;seen.add(t);let k=0;while(k<2&&m.idx[t*3+k]!==v)k++;
      for(const j of [k,(k+2)%3]){const q=other[t*3+j];if(q>=0&&!seen.has(q))st.push(q);}
    }
    if(seen.size!==incident[v].length)locked[v]=1;
  }
  const directions=[];
  for(let v=0;v<nv;v++){
    const n=norm([S[v*3],S[v*3+1],S[v*3+2]]);
    if(len(n)<.99||axis&&dot(axis,n)<.35||!incident[v].length)locked[v]=1;
    // Positive cotangent weights mitigate irregular mesh density. Degenerate
    // all-zero cotangent neighborhoods fall back to finite inverse lengths.
    const ns=neighbors[v],sum=ns.reduce((s,q)=>s+q.w,0),W=sum>1e-12?sum:ns.reduce((s,q)=>s+1/q.L,0);
    for(const q of ns)q.w=W>0?(sum>1e-12?q.w:1/q.L)/W:0;
    directions.push(axis||n);
    if(v%1024===0)check?.();
  }
  return {N,neighbors,locked,directions};
}
function distanceMask(mesh,seeds,neighbors,locked,radius,check){
  const n=neighbors.length,d=new Float64Array(n).fill(Infinity),heap=[];
  function insert(v,x){
    if(x>=d[v]||x>=radius||locked[v])return;
    d[v]=x;let i=heap.length;heap.push({v,x});
    while(i){const j=(i-1)>>1;if(heap[j].x<=x)break;heap[i]=heap[j];i=j;}heap[i]={v,x};
  }
  function pop(){
    const h=heap[0],last=heap.pop();if(heap.length){let i=0;for(;;){let j=i*2+1;if(j>=heap.length)break;if(j+1<heap.length&&heap[j+1].x<heap[j].x)j++;if(heap[j].x>=last.x)break;heap[i]=heap[j];i=j;}heap[i]=last;}return h;
  }
  for(const {t,q} of seeds)for(let k=0;k<3;k++){const v=mesh.idx[t*3+k];insert(v,dist(q,vtx(mesh,v)));}
  const list=[];let steps=0;
  while(heap.length){
    const {v,x}=pop();if(x!==d[v])continue;
    list.push(v);for(const e of neighbors[v])insert(e.v,x+e.L);
    if(++steps%1024===0)check?.();
  }
  return list.map(v=>({v,weight:(1-(d[v]/radius)**2)**2}));
}

// Static local geometry polish. Protected topology and original coordinates
// are immutable; positive and optional compensation steps are constrained to
// each vertex's original normal (or one explicit facing/movement axis).
export function polishRegion(mesh,points,radius,{rounds=12,strength=.8,maxMove=null,crease=45,materialSeams=true,direction=null,preserve=true,maxTris=400000,check}={}){
  const nt=G.triCount(mesh),nv=mesh.pos.length/3;
  if(!nt||!Number.isInteger(nt)||!Number.isInteger(nv)||mesh.mat.length!==nt||mesh.idx.some(i=>!Number.isInteger(i)||i<0||i>=nv)||nt>Math.min(maxTris,120000)||!mesh.pos.every(finite))fail('provide a finite nonempty mesh within the 120,000-triangle limit.','Split a very dense model into independently editable parts.');
  if(!Array.isArray(points)||points.length<1||points.length>64||points.some(p=>!vec3(p)))fail('give 1–64 actual surface points [x,y,z].');
  if(!finite(radius)||radius<=0||!Number.isInteger(rounds)||rounds<1||rounds>48||!Number.isFinite(strength)||strength<=0||strength>1||!Number.isFinite(crease)||crease<1||crease>179)fail('radius must be positive, rounds 1–48, strength (0,1], crease 1–179 degrees.');
  const cap=maxMove??radius*.12;if(!finite(cap)||cap<=0||cap>radius*.5)fail('max_move must be positive and at most half the radius.');
  let axis=null;if(direction!==null){if(!vec3(direction)||len(direction)<1e-12)fail('direction must be a nonzero finite XYZ vector.');axis=norm(direction);}
  const original=mesh.pos,box=G.bbox(mesh),span=Math.max(...box.size,1e-12),eps=Math.max(1e-12,span*1e-9);
  if(radius<span*1e-7||cap<span*1e-9)fail('brush detail is too small at this model scale.','Use local coordinates and a usable brush size.');
  const T=topology(mesh,crease,materialSeams,axis,check),bvh=buildBVH(mesh),seeds=[];
  for(const p of points){
    check?.();const seed=nearestSeed(bvh,p,T.N,axis,Math.min(radius*.25,span*.25),check);
    if(!seed)fail('a brush point has no nearby, suitably facing surface.','Place brush points directly on the surface; check direction or choose a larger radius.');
    seeds.push(seed);
  }
  const active=distanceMask(mesh,seeds,T.neighbors,T.locked,radius,check);
  if(!active.length)fail('brush has no movable connected vertices.','Refine the surface first, move off the protected rim or increase radius.');
  const passes=rounds*(preserve?2:1),work=active.reduce((s,q)=>s+T.neighbors[q.v].length,0)*passes;
  if(work>24000000)fail('brush iteration work exceeds its bounded budget.','Use fewer rounds, a smaller brush or a simpler sculpt patch.');
  let pos=Float64Array.from(original);
  for(let r=0;r<passes;r++){
    check?.();const coef=(preserve&&r%2?-.53:.5)*strength,out=Float64Array.from(pos);
    for(const {v,weight} of active){
      const ns=T.neighbors[v],n=T.directions[v],i=v*3,x=[pos[i],pos[i+1],pos[i+2]],avg=[0,0,0];
      for(const q of ns){avg[0]+=q.w*pos[q.v*3];avg[1]+=q.w*pos[q.v*3+1];avg[2]+=q.w*pos[q.v*3+2];}
      const step=coef*weight*dot(sub(avg,x),n),goal=add(x,mul(n,step)),start=vtx(mesh,v),d=sub(goal,start),l=len(d);
      out.set(l>cap?add(start,mul(d,cap/l)):goal,i);
    }
    pos=out;
  }
  const result={...mesh,pos},moved=new Uint8Array(nv),q32=Float32Array.from(pos),q0=new Float32Array(original),read=(a,i)=>Array.from(a.subarray(i*3,i*3+3));
  let probeWork=0;
  const probe=(p,q)=>{
    const delta=sub(q,p),d=len(delta);if(!(d>eps*.01))return;
    const ray=mul(delta,1/d),pad=Math.min(d*.05,eps*4),start=add(p,mul(ray,pad));
    if(rayFirst(bvh,start,ray,Math.max(0,d-pad)))fail('fairing travel reaches an opposing surface.','Use fewer rounds or reduce max_move.');
    if(++probeWork%512===0)check?.();
  };
  let nMoved=0;
  for(const {v} of active){
    const p=vtx(mesh,v),q=vtx(result,v),delta=sub(q,p),d=len(delta);
    if(!(d>eps*.01)){pos.set(p,v*3);q32.set(q0.subarray(v*3,v*3+3),v*3);continue;}
    if(!q.every(finite)||d>cap+eps)fail('motion exceeds the finite displacement limit.');
    moved[v]=1;nMoved++;
    // Probe actual vertex movement against the old skin, including nearby
    // separate components. Edge midpoints and triangle interiors follow below.
    probe(p,q);
  }
  if(!nMoved)return mesh;
  const sampledEdges=new Set();
  for(let t=0;t<nt;t++){
    const I=[0,1,2].map(k=>mesh.idx[t*3+k]);if(!I.some(i=>moved[i]))continue;
    const a=G.triNormal(mesh,t,false),b=G.triNormal(result,t,false),[p,q,r]=I.map(i=>read(q32,i)),b32=cross(sub(q,p),sub(r,p));
    if(!(len(b)>0&&len(b32)>0&&dot(a,b)>.05*len(a)*len(b)&&dot(a,b32)>.05*len(a)*len(b32))||!b32.every(Number.isFinite))fail('fairing would fold or collapse an actual triangle at GLB precision.','Use fewer rounds or reduce max_move; refine uneven triangles.');
    // Also probe the actual triangle centre and each changing edge midpoint.
    // Point-wise coverage is stronger than a vertex-only ray guard but still
    // not a full continuous triangle-triangle collision solver.
    const source=I.map(v=>vtx(mesh,v)),target=I.map(v=>vtx(result,v));
    const center=P=>mul(add(add(P[0],P[1]),P[2]),1/3);
    probe(center(source),center(target));
    for(let k=0;k<3;k++){const j=(k+1)%3,u=I[k],v=I[j],key=Math.min(u,v)*nv+Math.max(u,v);if(sampledEdges.has(key)||(!moved[u]&&!moved[v]))continue;sampledEdges.add(key);probe(mul(add(source[k],source[j]),.5),mul(add(target[k],target[j]),.5));}
    if(t%1024===0)check?.();
  }
  // idx, mat, protected vertices and every untouched triangle stay identical.
  return result;
}
