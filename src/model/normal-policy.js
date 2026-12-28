// Optional geometry-derived corner normals. A smoothing island is an actual
// edge-connected fan around one vertex; merely touching vertices, inconsistent
// winding, boundary and non-manifold edges cannot leak smoothing across it.
import { cross, sub, len, dot, vtx, triCount } from './geom.js';
import { ShapeError } from './shapes.js';

export function withSurfaceNormals(mesh, weight='angle', crease=38, materialSeams=false) {
  if(!['angle','area','flat','legacy'].includes(weight))throw new ShapeError('surface_normals(): weight must be angle, area, flat or legacy.');
  if(!Number.isFinite(crease)||crease<0||crease>180)throw new ShapeError('surface_normals(): crease must be a finite angle from 0 to 180 degrees.');
  if(weight==='legacy') {const {normalPolicy,...m}=mesh;return m;}
  // Store a policy, not cached normals: final material IDs and transformed
  // geometry are used at render time. No topology or coordinate mutation.
  return {...mesh,normalPolicy:{weight,crease,materialSeams}};
}

export function policyNormals(mesh) {
  const {weight,crease,materialSeams}=mesh.normalPolicy,nt=triCount(mesh),nc=nt*3,nv=mesh.pos.length/3;
  const face=new Float64Array(nc),area=new Float64Array(nt),corner=new Float64Array(nc*3),island=new Int32Array(nc);
  for(let t=0;t<nt;t++) {
    const a=vtx(mesh,mesh.idx[t*3]),b=vtx(mesh,mesh.idx[t*3+1]),c=vtx(mesh,mesh.idx[t*3+2]),n=cross(sub(b,a),sub(c,a)),q=len(n);
    if(q>0&&Number.isFinite(q)){area[t]=q;face.set(n.map(v=>v/q),t*3);}
  }
  if(weight==='flat'){
    for(let i=0;i<nc;i++){const t=Math.floor(i/3);island[i]=t;corner.set(face.subarray(t*3,t*3+3),i*3);}
    return {face,corner,island};
  }

  // DSU over triangle corners, never over unrelated vertices. Edges are
  // collected before union so a later third incident triangle cannot turn a
  // non-manifold edge into an accidental smooth connection.
  for(let i=0;i<nc;i++)island[i]=i;
  const find=i=>{let r=i;while(island[r]!==r)r=island[r];while(island[i]!==r){const p=island[i];island[i]=r;i=p;}return r;};
  const join=(a,b)=>{a=find(a);b=find(b);if(a!==b)island[Math.max(a,b)]=Math.min(a,b);};
  const nxt=i=>i%3===2?i-2:i+1,pack=nc+1,edges=new Map();
  for(let i=0;i<nc;i++){
    const a=mesh.idx[i],b=mesh.idx[nxt(i)];if(a===b)continue;
    const key=Math.min(a,b)*nv+Math.max(a,b),old=edges.get(key);
    if(old===undefined)edges.set(key,i);
    else if(old>=0&&old<nc)edges.set(key,(old+1)*pack+i);
    else edges.set(key,-1);
  }
  const cos=Math.cos(crease*Math.PI/180);
  for(const val of edges.values()){
    if(val<nc)continue;const a=Math.floor(val/pack)-1,b=val%pack,t=Math.floor(a/3),u=Math.floor(b/3);
    const A=nxt(a),B=nxt(b);
    if(!area[t]||!area[u]||t===u||mesh.idx[a]!==mesh.idx[B]||mesh.idx[A]!==mesh.idx[b]||(materialSeams&&mesh.mat[t]!==mesh.mat[u]))continue;
    const d=face[t*3]*face[u*3]+face[t*3+1]*face[u*3+1]+face[t*3+2]*face[u*3+2];
    // Exactly opposite normals are never joined even at a 180° setting.
    if(d<=-1+1e-12||d+1e-12<cos)continue;
    join(a,B);join(A,b);
  }
  edges.clear();
  const accum=new Float64Array(nc*3);
  for(let i=0;i<nc;i++){
    const t=Math.floor(i/3);if(!area[t])continue;
    let w=area[t];
    if(weight==='angle'){
      const p=vtx(mesh,mesh.idx[i]),a=sub(vtx(mesh,mesh.idx[nxt(i)]),p),b=sub(vtx(mesh,mesh.idx[nxt(nxt(i))]),p);
      w=Math.atan2(len(cross(a,b)),dot(a,b));
    }
    const r=find(i)*3;for(let k=0;k<3;k++)accum[r+k]+=face[t*3+k]*w;
  }
  for(let i=0;i<nc;i++)island[i]=find(i);
  for(let i=0;i<nc;i++){
    const r=island[i];
    const x=accum[r*3],y=accum[r*3+1],z=accum[r*3+2],q=Math.hypot(x,y,z),t=Math.floor(i/3)*3;
    // Degenerate source faces are left zero (the inspection/lint still
    // catches them); cancellation in a fan falls back to its face normal.
    if(q>0&&Number.isFinite(q)&&area[t/3]&&(x*face[t]+y*face[t+1]+z*face[t+2])/q>1e-8)corner.set([x/q,y/q,z/q],i*3);
    else {island[i]=-i-1;corner.set(face.subarray(t,t+3),i*3);}
  }
  return {face,corner,island};
}
