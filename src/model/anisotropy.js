// Directional PBR surface finish. Explicit tangents give the same authored local
// frame to native Three and glTF consumers, including textureless primitives.
// No generated geometry, normal-map exaggeration or changes to old materials.
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  unit=a=>{const l=Math.hypot(...a);return l>1e-20?a.map(v=>v/l):null;};
const v3=(a,i)=>[a[3*i],a[3*i+1],a[3*i+2]];
const projected=(v,n)=>{const d=dot(v,n);return unit(v.map((x,k)=>x-d*n[k]));};
export function makeSurfaceTangents(g,materials,includeCoat=false) {
  if (!g.groups.some(gr=>materials[gr.material]?.anisotropy>0 || includeCoat&&materials[gr.material]?.pattern?.coatMicro)) return null;
  // Render geometry already splits UV seams by material and dominant local face.
  // Accumulate actual texture-space triangle directions in that indexed topology.
  const N=g.positions.length/3,T=new Float64Array(N*3),B=new Float64Array(N*3),out=new Float32Array(N*4),uv=g.uvs;
  if (!uv) throw new Error('Directional PBR material requires a projected tangent frame.');
  for (const gr of g.groups) for(let i=0;i<gr.indices.length;i+=3) {
    const a=gr.indices[i],b=gr.indices[i+1],c=gr.indices[i+2],
      e1=v3(g.positions,b).map((v,k)=>v-g.positions[a*3+k]),
      e2=v3(g.positions,c).map((v,k)=>v-g.positions[a*3+k]),
      u1=uv[2*b]-uv[2*a],v1=uv[2*b+1]-uv[2*a+1],
      u2=uv[2*c]-uv[2*a],v2=uv[2*c+1]-uv[2*a+1],det=u1*v2-u2*v1;
    if(Math.abs(det)<1e-16)continue;  // untextured legacy faces have degenerate UVs
    const wt=Math.hypot(...cross(e1,e2));
    for(const j of [a,b,c])for(let k=0;k<3;k++){
      T[3*j+k]+=(e1[k]*v2-e2[k]*v1)/det*wt;
      B[3*j+k]+=(e2[k]*u1-e1[k]*u2)/det*wt;
    }
  }
  for(let i=0;i<N;i++){
    const n=unit(v3(g.normals,i))||[0,1,0],t=projected(v3(T,i),n)||projected(Math.abs(n[0])<.8?[1,0,0]:[0,1,0],n);
    const hand=dot(cross(n,t),v3(B,i))<0?-1:1;
    out.set([...t,hand],4*i);
  }
  return out;
}

// Directional GGX distribution for the same roughness/strength convention as
// KHR_materials_anisotropy / Three. The CPU still uses its own studio lighting
// and tone mapper; this is not a promise of identical rendered pixels.
export function anisotropicGGX(roughness,strength,n,t,b,h) {
  const ab=Math.max(.05,roughness)**2,at=ab+(1-ab)*strength*strength,
    d=(dot(h,t)/at)**2+(dot(h,b)/ab)**2+Math.max(0,dot(h,n))**2;
  return 1/(Math.PI*at*ab*Math.max(1e-12,d*d));
}
export function rotatedFrame(n,t,hand,angle) {
  const u=projected(t,n);if(!u)return null;
  const v=cross(n,u).map(x=>x*hand), c=Math.cos(angle), s=Math.sin(angle);
  return {t:u.map((x,k)=>x*c+v[k]*s),b:v.map((x,k)=>x*c-u[k]*s)};
}
