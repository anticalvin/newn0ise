// The room's light. Every lamp was path traced on its own (tools/room-bake.mjs, engine/crates/n0-trace): what it throws, and
// everything that bounces after that. A page then only has to add them up, so any lamp can change colour or level live and the
// whole room answers with real global illumination, for one texture read per pixel.
//   maps    flat surfaces, sharp enough for contact shadows      volume  the air, for everything that moves or is small
import * as THREE from 'three';
export const LAYERS=['sky','sun','lamp','park','ceiling','rail','neon','screen','fairy','lava','tv','boards'];
/* lamps drawn live with a shadow map: only their bounce is baked */
export const LIVE=new Set(['sun','lamp','park']);
export const GRID={n:[48,24,36],lo:[-2.96,.04,-2.46],hi:[2.96,2.94,1.96],cols:6};
/* name, axis (0 x, 1 y, 2 z), facing, where the plane is, world rect on the other two axes, texels per metre, how far off the plane still counts */
export const MAPS=[
  {id:'floor',a:1,s:1,at:0,r:[-3,-2.5,3,2],k:80,tol:.03},
  {id:'ceiling',a:1,s:-1,at:3,r:[-3,-2.5,3,2],k:28,tol:.018},
  {id:'back',a:2,s:1,at:-2.5,r:[-3,0,3,3],k:64,tol:.018},
  {id:'front',a:2,s:-1,at:2,r:[-3,0,3,3],k:36,tol:.018},
  {id:'left',a:0,s:1,at:-3,r:[0,-2.5,3,2],k:56,tol:.018},
  {id:'right',a:0,s:-1,at:3,r:[0,-2.5,3,2],k:56,tol:.018},
  {id:'desk',a:1,s:1,at:.775,r:[-.95,-2.5,.95,-1.7],k:150,tol:.02},
  {id:'table',a:1,s:1,at:.652,r:[1.425,-.46,2.875,.66],k:170,tol:.32,relief:true}
];
/* where each map sits in the shared picture: shelves, tallest first */
export function layout(size=1024){
  const order=MAPS.map(m=>({m,w:Math.round((m.r[2]-m.r[0])*m.k),h:Math.round((m.r[3]-m.r[1])*m.k)})).sort((a,b)=>b.h-a.h);
  let x=2,y=2,row=0;const out={};
  for(const o of order){if(x+o.w+2>size){x=2;y+=row+4;row=0}out[o.m.id]={x,y,w:o.w,h:o.h};x+=o.w+4;row=Math.max(row,o.h)}
  if(y+row>size)throw Error('room light maps do not fit '+(y+row));return out;
}
const QUAD='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const f=v=>v<0?'('+(+v).toFixed(5)+')':(+v).toFixed(5);
export const uniforms={n0Map:{value:null},n0Air:{value:null},n0Dir:{value:null},n0Lit:{value:0},n0Refl:{value:1},n0Probe:{value:new THREE.Vector3(1,1,1)}};
/* the shader side. World position and normal in, irradiance out */
export function glsl(size=1024){
  const at=layout(size),[nx,ny,nz]=GRID.n,W=nx*GRID.cols,H=nz*Math.ceil(ny/GRID.cols),d=GRID.hi.map((h,i)=>h-GRID.lo[i]);
  const other=[['z','y'],['x','z'],['x','y']],uv=[['p.y','p.z'],['p.x','p.z'],['p.x','p.y']];void other;
  return `uniform sampler2D n0Map,n0Air,n0Dir;uniform float n0Lit,n0Refl;uniform vec3 n0Probe;
vec3 n0Slab(sampler2D t,vec2 q,float s){vec2 c=vec2(mod(s,${f(GRID.cols)}),floor(s/${f(GRID.cols)}+.001))*vec2(${f(nx)},${f(nz)});return texture2D(t,(c+q)/vec2(${f(W)},${f(H)})).rgb;}
vec3 n0AirLight(vec3 p,vec3 n){
  p+=n*.06;vec3 g=clamp((p-vec3(${GRID.lo.map(f)}))/vec3(${d.map(f)}),0.,1.)*vec3(${f(nx-1)},${f(ny-1)},${f(nz-1)});
  float s=min(floor(g.y),${f(ny-2)}),k=g.y-s;vec2 q=g.xz+.5;
  vec3 a=mix(n0Slab(n0Air,q,s),n0Slab(n0Air,q,s+1.),k),v=mix(n0Slab(n0Dir,q,s),n0Slab(n0Dir,q,s+1.),k);
  float l=max(dot(a,vec3(.2126,.7152,.0722)),1e-5);vec3 w=v/l;float m=length(w);w*=min(1.,1.6/max(m,1e-4));
  float c=dot(w,n),r=length(w)*.5;                     /* the plain first-order sum goes negative behind a strong lamp; this keeps the energy and stays above nothing */
  return a*max(mix(1.+c,(1.+c)*(1.+c)/(1.+r),.5),.03);}
vec3 n0Light(vec3 p,vec3 g,vec3 n){
  vec3 air=n0AirLight(p,n);vec4 best=vec4(0.);float w;
${MAPS.map(m=>{const r=at[m.id],ax='xyz'[m.a],[u,v]=uv[m.a],[a,b,c,e]=m.r;return `  w=${m.relief?`smoothstep(.3,.55,g.y)*step(${f(m.at-.02)},p.y)*step(p.y,${f(m.at+m.tol)})`:`smoothstep(.6,.9,g.${ax}*${f(m.s)})*step(abs(p.${ax}-${f(m.at)}),${f(m.tol)})`}*step(${f(a)},${u})*step(${u},${f(c)})*step(${f(b)},${v})*step(${v},${f(e)});
  if(w>best.a)best=vec4(texture2D(n0Map,(vec2(${f(r.x)},${f(r.y)})+clamp((vec2(${u},${v})-vec2(${f(a)},${f(b)}))/vec2(${f(c-a)},${f(e-b)}),0.,1.)*vec2(${f(r.w-1)},${f(r.h-1)})+.5)/${f(size)}).rgb,w);`}).join('\n')}
  if(best.a<=0.)return air;
  /* the map knows the light on a flat surface; the air knows where it comes from, which is what makes grain and seams read */
  vec3 rel=air/max(n0AirLight(p,g),vec3(1e-4));return mix(air,best.rgb*clamp(rel,.55,1.7),best.a);}
/* a reflection sees the walls where they are, not infinitely far away */
vec3 n0Box(vec3 r,vec3 p){vec3 q=clamp(p,vec3(-2.95,.03,-2.45),vec3(2.95,2.95,1.95)),a=(vec3(3.,3.,2.)-q)/r,b=(vec3(-3.,0.,-2.5)-q)/r,m=max(a,b);float k=min(m.x,min(m.y,m.z));return q+r*k-vec3(0.,1.35,-.4);}
`;}
let CHUNK=null;
const patched=new WeakSet(),bare=new WeakSet();
/* only the room's light was added to it: nothing in it depends on where its own origin is */
export const onlyLit=m=>bare.has(m);
/* teach one standard material to read the room's light */
export function receive(m){
  if(!m||patched.has(m)||!m.isMeshStandardMaterial)return m;patched.add(m);
  const before=m.onBeforeCompile,key=m.customProgramCacheKey?.bind(m);if(before===THREE.Material.prototype.onBeforeCompile)bare.add(m);
  m.onBeforeCompile=(s,r)=>{before&&before.call(m,s,r);if(m.userData.toy)s.fragmentShader=s.fragmentShader.replaceAll('vec3 sx=dFdx(sp),sy=dFdy(sp);','sp*='+f(m.userData.toy)+';vec3 sx=dFdx(sp),sy=dFdy(sp);');Object.assign(s.uniforms,uniforms);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 n0P;varying vec3 n0N;').replace('#include <project_vertex>',`#include <project_vertex>
{vec4 q=vec4(transformed,1.);vec3 nn=objectNormal;
#ifdef USE_INSTANCING
q=instanceMatrix*q;nn=mat3(instanceMatrix)*nn;
#endif
n0P=(modelMatrix*q).xyz;n0N=mat3(modelMatrix)*nn;}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 n0P;varying vec3 n0N;\n'+(CHUNK||=glsl()))
     .replace('#include <envmap_physical_pars_fragment>',THREE.ShaderChunk.envmap_physical_pars_fragment.replace('vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );','if(n0Lit>.5)reflectVec=n0Box(normalize(reflectVec+vec3(1e-5)),n0P);vec4 envMapColor=textureLod(envMap,envMapRotation*normalize(reflectVec),roughnessToMip(roughness));'))
     .replace('#include <lights_fragment_maps>',THREE.ShaderChunk.lights_fragment_maps.replace(/iblIrradiance \+= getIBLIrradiance\([^;]*;/,'if(n0Lit<.5)iblIrradiance+=getIBLIrradiance(geometryNormal);')+`
#if defined(RE_IndirectDiffuse)
{vec3 g=normalize(n0N)*faceDirection,wn=transformDirectionByInverseViewMatrix(normal,viewMatrix),e=n0Light(n0P,g,wn)*n0Lit${m.userData.toy?'*1.55':''};irradiance+=e;
#if defined(USE_ENVMAP)&&defined(RE_IndirectSpecular)
/* nothing reflects a bright room from inside a dark corner: scale the reflection by how lit this spot is against the spot the picture was taken from */
{float k=mix(1.,clamp(dot(e,vec3(.3,.6,.1))/max(dot(n0Probe,vec3(.3,.6,.1)),1e-4),.06,1.6),n0Lit*(.35+.65*material.roughness));radiance*=k*n0Refl;
#ifdef USE_CLEARCOAT
clearcoatRadiance*=k*n0Refl;
#endif
}
#endif
}
#endif`);
    /* how much of a mirror this is, for Core's reflection pass: it reads it from the alpha of the finished picture */
    if(m.userData.mirror)s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=1.-'+f(m.userData.mirror)+'*(1.-.7*smoothstep(.2,.75,roughnessFactor));');
  };
  m.customProgramCacheKey=()=>'n0glow'+(m.userData.mirror||'')+(m.userData.toy?'toy':'')+(key?key():'');m.needsUpdate=true;return m;
}
export function receiveAll(root,skip){root.traverse(o=>{if(!o.isMesh||o.userData.outside||skip&&skip(o))return;for(const m of [].concat(o.material))receive(m)})}
const img=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('light '+u));i.src=u});
export async function createGlow(renderer,{base='assets/room-light/'}={}){
  const meta=await (await fetch(base+'light.json')).json(),v='?v='+meta.v,n=LAYERS.length;
  const load=async(k)=>Promise.all(LAYERS.map(async l=>{if(!meta.layers[l])return null;const t=new THREE.Texture(await img(base+k+'-'+l+'.webp'+v));t.generateMipmaps=false;t.minFilter=t.magFilter=THREE.LinearFilter;t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.needsUpdate=true;return t}));
  const [maps,air,dir]=await Promise.all([load('map'),load('air'),load('dir')]),none=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);none.needsUpdate=true;
  const target=(w,h)=>new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:false});
  const W=GRID.n[0]*GRID.cols,H=GRID.n[2]*Math.ceil(GRID.n[1]/GRID.cols),rt=[target(1024,1024),target(W,H),target(W,H)];
  const w=LAYERS.map(()=>new THREE.Vector3()),want=LAYERS.map(()=>new THREE.Vector3());
  /* pictures hold a square root of light over a per-layer peak; directions hold the ratio to that light */
  const mk=(set,peak,body)=>new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{t:{value:set.map(x=>x||none)},a:{value:air.map(x=>x||none)},w:{value:w},pk:{value:LAYERS.map(l=>meta.layers[l]?.[peak]||0)}},vertexShader:QUAD,
    fragmentShader:`uniform sampler2D t[${n}];uniform vec3 w[${n}];uniform float pk[${n}];varying vec2 vUv;void main(){vec3 c=vec3(0.),q;${LAYERS.map((_,i)=>body(i)).join('')}gl_FragColor=vec4(c,1.);}`});
  const light=i=>`q=texture2D(t[${i}],vUv).rgb;c+=q*q*pk[${i}]*w[${i}];`;
  const mats=[mk(maps,'map',light),mk(air,'air',light),null];
  /* the direction pass needs both the ratio and the brightness it is a ratio of: 12 + 12 pictures, more than some phones allow at once, so it runs in two adding halves */
  const half=(from,to)=>{const ids=LAYERS.map((_,i)=>i).slice(from,to),m=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,
    uniforms:{d:{value:ids.map(i=>dir[i]||none)},a:{value:ids.map(i=>air[i]||none)},w:{value:ids.map(i=>w[i])},pk:{value:ids.map(i=>meta.layers[LAYERS[i]]?.air||0)}},vertexShader:QUAD,
    fragmentShader:`uniform sampler2D d[${ids.length}],a[${ids.length}];uniform vec3 w[${ids.length}];uniform float pk[${ids.length}];varying vec2 vUv;void main(){vec3 c=vec3(0.),q;${ids.map((_,i)=>`q=texture2D(a[${i}],vUv).rgb;c+=(texture2D(d[${i}],vUv).rgb*4.-2.0078)*dot(q*q*pk[${i}]*w[${i}],vec3(.2126,.7152,.0722));`).join('')}gl_FragColor=vec4(c,1.);}`});return m};
  const halves=[half(0,6),half(6,12)];
  const scene=new THREE.Scene(),cam=new THREE.Camera(),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mats[0]);quad.frustumCulled=false;scene.add(quad);
  uniforms.n0Map.value=rt[0].texture;uniforms.n0Air.value=rt[1].texture;uniforms.n0Dir.value=rt[2].texture;uniforms.n0Lit.value=1;
  let dirty=true;const lum=v=>v.x*.2126+v.y*.7152+v.z*.0722;
  function mix(){
    dirty=false;const old=renderer.getRenderTarget(),auto=renderer.autoClear,sm=renderer.shadowMap.enabled;renderer.shadowMap.enabled=false;renderer.autoClear=true;
    for(const k of [0,1]){quad.material=mats[k];renderer.setRenderTarget(rt[k]);renderer.render(scene,cam)}
    renderer.setRenderTarget(rt[2]);quad.material=halves[0];renderer.render(scene,cam);renderer.autoClear=false;quad.material=halves[1];renderer.render(scene,cam);
    renderer.autoClear=auto;renderer.shadowMap.enabled=sm;renderer.setRenderTarget(old);
    const p=uniforms.n0Probe.value.set(0,0,0);LAYERS.forEach((l,i)=>{const c=meta.layers[l]?.mid;if(c)p.add(new THREE.Vector3(c[0]*w[i].x,c[1]*w[i].y,c[2]*w[i].z))});
  }
  const C=new THREE.Color();
  return {meta,rt,
    /* colour as three knows it, times a level: candela for lamps, brightness of the glowing face for signs and screens */
    set(id,color,level=1){const i=LAYERS.indexOf(id);C.set(color).multiplyScalar(level);want[i].set(C.r,C.g,C.b)},
    level:id=>lum(w[LAYERS.indexOf(id)]),
    /* lamps ease like filaments. Only repaints when something really moved */
    tick(dt,snap){const k=snap?1:1-Math.exp(-dt*9);for(let i=0;i<n;i++){const d=w[i].distanceTo(want[i]);if(d<1e-6)continue;if(d<lum(want[i])*.004+1e-4||snap)w[i].copy(want[i]);else w[i].lerp(want[i],k);dirty=true}if(dirty)mix()},
    get dirty(){return dirty}};
}
