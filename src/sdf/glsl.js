/* GLSL generator: the same recipe as GLSL ES 3.00 source, for sphere-traced live preview and as a shader chunk.
   glslMap(recipe, name) -> source of `float name(vec3 p)` and `float name_mat(vec3 p)` plus the helper functions it needs.
   previewShaders(recipe) -> {vert, frag, radius, materials}: a full-screen sphere tracer for an editing preview.
   shaderChunk(recipe, name) -> the same map as a chunk to paste into a three.js material (see patchStandard in src/core/glsl.js).
   The noise uses the same integer hash as the CPU, so the preview and the baked mesh agree to within float precision. */
import { normalize, boundsOf, eulerMatrix, stripHidden, PRIMS } from './eval.js';

const f = v => { const s = (+v).toFixed(6); return s.includes('.') ? s : s + '.0'; };
const v3 = a => `vec3(${f(a[0])},${f(a[1])},${f(a[2])})`;

export const HELPERS = `
float n0smin(float a,float b,float k){ if(k<=0.0) return min(a,b); float h=max(k-abs(a-b),0.0)/k; return min(a,b)-h*h*k*0.25; }
float n0smax(float a,float b,float k){ if(k<=0.0) return max(a,b); float h=max(k-abs(a-b),0.0)/k; return max(a,b)+h*h*k*0.25; }
float n0hash(ivec3 q,uint seed){ uint h=uint(q.x)*73856093u ^ uint(q.y)*19349663u ^ uint(q.z)*83492791u ^ seed*668265263u; h=(h^(h>>13))*1274126177u; h^=h>>16; return float(h)/4294967295.0*2.0-1.0; }
float n0noise(vec3 p,uint seed){ vec3 i=floor(p),fr=p-i; vec3 u=fr*fr*fr*(fr*(fr*6.0-15.0)+10.0); ivec3 q=ivec3(i);
  float a=mix(mix(n0hash(q,seed),n0hash(q+ivec3(1,0,0),seed),u.x),mix(n0hash(q+ivec3(0,1,0),seed),n0hash(q+ivec3(1,1,0),seed),u.x),u.y);
  float b=mix(mix(n0hash(q+ivec3(0,0,1),seed),n0hash(q+ivec3(1,0,1),seed),u.x),mix(n0hash(q+ivec3(0,1,1),seed),n0hash(q+ivec3(1,1,1),seed),u.x),u.y);
  return mix(a,b,u.z); }
float n0sdBox(vec3 p,vec3 b){ vec3 q=abs(p)-b; return length(max(q,0.0))+min(max(q.x,max(q.y,q.z)),0.0); }
float n0sdCone(vec3 p,float r,float h){ float px=length(p.xz),py=p.y+h*0.5; vec2 l=vec2(-r,h); float t=clamp(dot(vec2(px-r,py),l)/dot(l,l),0.0,1.0); vec2 e=vec2(r,0.0)+l*t-vec2(px,py); float d=length(e);
  bool inside=py>=0.0&&py<=h&&px<=r*(1.0-py/h); return inside?-min(d,py):d; }
`;

/* emit the code for one node. Returns the name of the float variable that holds its distance. */
function emit(n, p, st) {
  const id = st.n++, d = 'd' + id, m = 'm' + id, q = 'p' + id;
  const lines = st.lines;
  let hasXf = n.pos || n.rot || n.scale || n.mirror || n.twist || n.bend;
  lines.push(`vec3 ${q}=${p};`);
  if (n.mirror) for (const ch of ['x', 'y', 'z']) if (n.mirror.includes(ch)) lines.push(`${q}.${ch}=abs(${q}.${ch});`);
  if (n.pos) lines.push(`${q}-=${v3(n.pos)};`);
  if (n.rot) { const M = eulerMatrix(n.rot[0], n.rot[1], n.rot[2]); /* world->local is the transpose; GLSL mat3 is column-major, so the row-major matrix as written IS the transpose */
    lines.push(`${q}=mat3(${M.map(f).join(',')})*${q};`); }
  if (n.scale) lines.push(`${q}/=${v3(n.scale)};`);
  if (n.twist) lines.push(`{float a=${f(n.twist * Math.PI / 180)}*${q}.y,c=cos(a),s=sin(a);${q}.xz=vec2(c*${q}.x-s*${q}.z,s*${q}.x+c*${q}.z);}`);
  if (n.bend) lines.push(`{float a=${f(n.bend * Math.PI / 180)}*${q}.x,c=cos(a),s=sin(a);${q}.xy=vec2(c*${q}.x-s*${q}.y,s*${q}.x+c*${q}.y);}`);
  lines.push(`float ${d}; float ${m}=${f(n.mat || 0)};`);
  if (PRIMS.includes(n.t)) {
    switch (n.t) {
      case 'sphere': lines.push(`${d}=length(${q})-${f(n.r)};`); break;
      case 'box': lines.push(`${d}=n0sdBox(${q},${v3(n.size.map(x => x / 2))});`); break;
      case 'roundbox': { const r = n.r, b = n.size.map(x => Math.max(0, x / 2 - r)); lines.push(`${d}=n0sdBox(${q},${v3(b)})-${f(r)};`); break; }
      case 'capsule': lines.push(`${d}=length(vec3(${q}.x,${q}.y-clamp(${q}.y,${f(-n.h / 2)},${f(n.h / 2)}),${q}.z))-${f(n.r)};`); break;
      case 'cylinder': lines.push(`{vec2 w=vec2(length(${q}.xz)-${f(n.r)},abs(${q}.y)-${f(n.h / 2)});${d}=min(max(w.x,w.y),0.0)+length(max(w,0.0));}`); break;
      case 'cone': lines.push(`${d}=n0sdCone(${q},${f(n.r)},${f(n.h)});`); break;
      case 'torus': lines.push(`{vec2 w=vec2(length(${q}.xz)-${f(n.R)},${q}.y);${d}=length(w)-${f(n.r)};}`); break;
      case 'plane': lines.push(`${d}=dot(${q},${v3(n.n)})-${f(n.d)};`); break;
    }
  } else {
    const kids = n.children.map(c => emit(c, q, st));
    lines.push(`${d}=${kids[0].d};${m}=${kids[0].m};`);
    for (let i = 1; i < kids.length; i++) {
      const e = kids[i].d, me = kids[i].m;
      if (n.t === 'union') lines.push(`if(${e}<${d})${m}=${me}; ${d}=n0smin(${d},${e},${f(n.k)});`);
      else if (n.t === 'subtract') lines.push(`if(-${e}>${d})${m}=${me}; ${d}=n0smax(${d},-${e},${f(n.k)});`);
      else lines.push(`if(${e}>${d})${m}=${me}; ${d}=n0smax(${d},${e},${f(n.k)});`);
    }
    if (n.mat != null) lines.push(`${m}=${f(n.mat)};`);
  }
  if (n.scale) lines.push(`${d}*=${f(Math.min(...n.scale))};`);
  if (n.shell) lines.push(`${d}=abs(${d})-${f(n.shell / 2)};`);
  if (n.noise) lines.push(`${d}+=${f(n.noise.amp)}*n0noise(${p}*${f(n.noise.freq)},${n.noise.seed >>> 0}u);`);
  return { d, m };
}

export function glslMap(recipe, name = 'n0map') {
  const rec = normalize(recipe), st = { n: 0, lines: [] }, vis = stripHidden(rec.tree);
  const r = vis ? emit(vis, 'p', st) : { d: '1000000.0', m: '0.0' };
  return `${HELPERS}
float ${name}_mat(vec3 p){ ${st.lines.join('\n  ')}\n  return ${r.m}; }
float ${name}(vec3 p){ ${st.lines.join('\n  ')}\n  return ${r.d}; }`;
}
/* the chunk for a three.js material: n0map(p), n0map_mat(p) and a normal helper */
export function shaderChunk(recipe, name = 'n0map') {
  return glslMap(recipe, name) + `\nvec3 ${name}_normal(vec3 p){ vec2 e=vec2(0.001,0.0); return normalize(vec3(${name}(p+e.xyy)-${name}(p-e.xyy),${name}(p+e.yxy)-${name}(p-e.yxy),${name}(p+e.yyx)-${name}(p-e.yyx))); }`;
}

export function previewShaders(recipe) {
  const rec = normalize(recipe), b = boundsOf(rec) || [-1, -1, -1, 1, 1, 1];
  const c = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], radius = Math.max(0.05, Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2);
  const vert = `#version 300 es\nin vec2 a;out vec2 uv;void main(){uv=a;gl_Position=vec4(a,0.0,1.0);}`;
  const frag = `#version 300 es
precision highp float;precision highp int;in vec2 uv;out vec4 o;
uniform vec2 uRes;uniform vec3 uEye;uniform vec3 uCenter;uniform vec3 uCols[16];uniform float uDark;
${glslMap(rec, 'n0map')}
vec3 nrm(vec3 p){ vec2 e=vec2(0.0008*${f(radius)},0.0); return normalize(vec3(n0map(p+e.xyy)-n0map(p-e.xyy),n0map(p+e.yxy)-n0map(p-e.yxy),n0map(p+e.yyx)-n0map(p-e.yyx))); }
void main(){
  vec3 fw=normalize(uCenter-uEye),rt=normalize(cross(fw,vec3(0.0,1.0,0.0))),up=cross(rt,fw);
  vec2 q=uv*vec2(uRes.x/uRes.y,1.0);
  vec3 rd=normalize(fw*1.6+rt*q.x+up*q.y),ro=uEye;
  float t=0.0,hit=0.0; float R=${f(radius * 3)};
  for(int i=0;i<110;i++){ float d=n0map(ro+rd*t); if(d<0.0006*${f(radius)}){hit=1.0;break;} t+=d*0.9; if(t>R*3.0)break; }
  vec3 bg=vec3(uDark>0.5?0.0:1.0);
  if(hit<0.5){o=vec4(bg,1.0);return;}
  vec3 p=ro+rd*t,n=nrm(p); int mi=int(clamp(n0map_mat(p)+0.5,0.0,15.0));
  vec3 base=uCols[mi]; vec3 L=normalize(vec3(0.5,0.8,0.35));
  float dif=max(dot(n,L),0.0),rim=pow(1.0-max(dot(n,-rd),0.0),3.0),amb=0.28+0.18*n.y;
  vec3 col=base*(amb+dif*0.8)+rim*0.12; o=vec4(col,1.0);
}`;
  return { vert, frag, radius, center: c };
}
