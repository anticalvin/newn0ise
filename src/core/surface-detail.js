// Real-time micro-surface profiles. Bounded optical detail, not geometry/displacement.
// Absolute metres for level surfaces, object metres for vehicle lacquer; never screen-space noise.
// One varying position plus local normal; no new textures, draw calls, uniforms or render targets.
export const DETAIL_PROFILES = Object.freeze({
  asphalt: Object.freeze({scale: 37, grain: .27, rough: .30, relief: .008, space: 'world', shape: 'stone'}),
  brushed: Object.freeze({scale: 36, grain: .08, rough: .18, relief: .0016, space: 'world', shape: 'brushed'}),
  lacquer: Object.freeze({scale: 115, grain: .025, rough: .10, relief: .00012, space: 'object', shape: 'flake'}),
  tyre: Object.freeze({scale: 92, grain: .12, rough: .14, relief: .0006, space: 'object', shape: 'stone'}),
  vinyl: Object.freeze({scale: 148, grain: .12, rough: .18, relief: .00042, space: 'object', shape: 'stone'}),
  upholstery: Object.freeze({scale: 205, grain: .17, rough: .12, relief: .00055, space: 'object', shape: 'weave'}),
  carAlloy: Object.freeze({scale: 110, grain: .065, rough: .13, relief: .00012, space: 'object', shape: 'brushed'}),
});
export function surfaceDetailEnabled() {
  return globalThis.document?.documentElement?.dataset.quality !== 'low';
}
// Front-lit transmission stays small; backlighting is tinted by the actual leaf and light.
// Shared approximation, not a true subsurface volume or coverage/alpha modification.
export const THIN_LEAF_GLSL = `vec3 n0LeafScatter(vec3 N, vec3 L, vec3 V, vec3 pigment, vec3 lightColor) {
  float back=max(0.,dot(-N,L)), view=pow(max(0.,dot(-L,V)),3.);
  return lightColor*pigment*vec3(1.1,1.08,.45)*min(.32,back*.12+view*.20);
}`;
const GLSL = `
varying vec3 n0DPos,n0DAxis;
float n0DH(vec2 p) { return fract(sin(dot(mod(p,1024.),vec2(127.1,311.7)))*43758.5453); }
float n0DN(vec2 p) {
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(n0DH(i),n0DH(i+vec2(1.,0.)),f.x),mix(n0DH(i+vec2(0.,1.)),n0DH(i+1.),f.x),f.y);
}
vec3 n0DPerturb(vec3 N,float h) {
  vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition);
  vec3 R=cross(Y,N),S=cross(N,X);float H=dot(X,R);
  vec3 g=sign(H)*(dFdx(h)*R+dFdy(h)*S);
  return normalize(N-g/max(abs(H),1e-7));
}`;
function number(x){return Number(x).toFixed(7);}
function install(shader,p) {
  const object = p.space==='object';
  shader.vertexShader=shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 n0DPos,n0DAxis;')
    .replace('#include <project_vertex>', `#include <project_vertex>
      vec4 n0Dp=vec4(transformed,1.);
      vec3 n0Dn=objectNormal;
      ${object ? '' : '#ifdef USE_INSTANCING\nn0Dp=instanceMatrix*n0Dp;n0Dn=mat3(instanceMatrix)*n0Dn;\n#endif\nn0Dp=modelMatrix*n0Dp;n0Dn=mat3(modelMatrix)*n0Dn;'}
      n0DPos=n0Dp.xyz;n0DAxis=n0Dn;`);
  const shape = p.shape==='stone' ? 'n0DN(n0T)*.63+n0DN(n0T*2.1+13.)*.37'
    : p.shape==='brushed' ? 'n0DN(n0T*vec2(.13,3.0))*.77+n0DN(n0T*.51+7.)*.23'
    : p.shape==='weave' ? '(.5+.22*sin(n0T.x*6.283)*sin(n0T.y*6.283)+.18*(n0DN(n0T)-.5))'
    : 'n0DN(n0T)*.72+n0DN(n0T*1.7+43.)*.28';
  const spatial = p.shape==='brushed' ? 'n0T*vec2(.13,3.)' : 'n0T*2.1';
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>', '#include <common>\n'+GLSL)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      vec3 n0A=abs(n0DAxis); vec2 n0T=(n0A.y>=max(n0A.x,n0A.z)?n0DPos.xz:n0A.x>n0A.z?n0DPos.zy:n0DPos.xy)*${number(p.scale)};
      float n0Foot=max(length(dFdx(${spatial})),length(dFdy(${spatial})));
      float n0Fade=1.-smoothstep(.22,1.05,n0Foot);
      float n0Grain=(${shape}-.5)*n0Fade;
      diffuseColor.rgb*=1.+n0Grain*${number(p.grain)};
      roughnessFactor=clamp(roughnessFactor+n0Grain*${number(p.rough)},.04,1.);
      float n0Height=n0Grain*${number(p.relief)};
    `).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=n0DPerturb(normal,n0Height);');
  // Base metallic pigment and optional base normal are separate from dielectric clearcoat.
  // Preserve authored coat normal map; the physically layered Three BRDF supplies Fresnel.
}
// Opt-in, idempotent, non-destructive composition with existing shader and cache key.
// Caller selects appropriate opaque material and quality; no arbitrary material promotion.
const installed=new WeakSet();
export function applySurfaceDetail(mat,name,{enabled=surfaceDetailEnabled()}={}) {
  const profile=DETAIL_PROFILES[name];
  if(!profile) throw Error('Unknown surface detail profile: '+name);
  if(!enabled||!mat?.isMeshStandardMaterial||mat.transparent||installed.has(mat)) return mat;
  if(name==='lacquer'&&!mat.isMeshPhysicalMaterial) return mat;
  const before=mat.onBeforeCompile, key=mat.customProgramCacheKey.bind(mat);
  mat.onBeforeCompile=(shader,renderer)=>{before?.call(mat,shader,renderer);install(shader,profile);};
  mat.customProgramCacheKey=()=>key()+'|n0-surface-v1:'+name;
  mat.userData.n0SurfaceDetail=name;installed.add(mat);
  mat.needsUpdate=true;
  return mat;
}
