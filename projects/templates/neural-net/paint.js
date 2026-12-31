import { SPEED_GLSL,SpeedOptics } from '../../../src/core/speed-optics.js';
import { PHOTO_GLSL } from '../../../src/core/photographic.js';
import {displayRenderMode,renderPolicy,neuralLook,naturalPhotoStyle} from '../../../src/core/render-profile.js';
// How the Neural-Net looks: ink-lined figures over painted backgrounds, the way hand-drawn television was photographed. Three parts:
//   cel()      a material whose light falls in hard steps, with the shade side turned toward a colour instead of toward black. Works with three's lights, shadows and skinning.
//   Bake       collects hundreds of small shapes into a few vertex-coloured meshes, each brushed with a vertical gradient, so a dense street is a handful of draws
//   Paint      the picture: backgrounds are simplified into brush strokes (a Kuwahara filter), figures keep clean edges, and an ink line is drawn from depth and from who is a figure.
// The alpha channel of the scene picture says which is which: 0 is a figure, 1 is background. A sign or a poster asks for .25 and keeps its lettering out of the brush.
// STYLES are ways of being drawn. A style is twelve numbers, not a shader of its own, so two of them can share one picture: a new place arrives in the old one's hand and its own
// sweeps outward from where you stand (the front), and the Navigator lays the bare structure over everything (the scan).
import * as THREE from 'three';
import { Light } from './light.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const C = h => new THREE.Color(h);
const noise = `float nnH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float nnN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(nnH(i),nnH(i+vec2(1,0)),f.x),mix(nnH(i+vec2(0,1)),nnH(i+vec2(1,1)),f.x),f.y);}`;
// atmosphere every surface shares: distance fades toward `far` near the ground and toward `high` further up, so depth is stacked paper, not grey fog
export const air = () => ({ nnFar: { value: C('#6b5a1e') }, nnHigh: { value: C('#b99a2c') }, nnAir: { value: new THREE.Vector3(18, 90, 0.9) }, nnMist: { value: new THREE.Vector3(0,1,0) }, nnShade: { value: C('#3a1c4e') }, nnTime: { value: 0 }, nnWave: { value: 0 }, nnExp: { value: 1 }, nnFill: { value: C('#000000') }, nnSnap: { value: 0 }, nnWall: { value: 0 } });
// Early consoles kept corners on whole pixels. Any material can be made to do the same; nnSnap is how many steps there are down the screen, 0 for off.
export const SNAP = 'if(nnSnap>0.&&gl_Position.w>0.){ vec2 nng=nnSnap*vec2(1.6,1.); gl_Position.xy=floor(gl_Position.xy/gl_Position.w*nng+.5)/nng*gl_Position.w; }';
export function snappy(m, sky) { if (m.userData.nnSnap) return m; m.userData.nnSnap = true; const was = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => { was?.call(m, s, r); s.uniforms.nnSnap = sky.nnSnap; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float nnSnap;').replace('#include <project_vertex>', '#include <project_vertex>\n' + SNAP); }; m.customProgramCacheKey = () => key.call(m) + '|snap'; return m; }

export function cel(o = {}, sky = air()) {
  const m = new THREE.MeshLambertMaterial({ color: o.color ?? 0xffffff, map: o.map || null, vertexColors: !!o.vertex, side: o.side ?? THREE.FrontSide, emissive: o.emissive ?? 0x000000, emissiveMap: o.emissive ? o.map || null : null, transparent: !!o.transparent, opacity: o.opacity ?? 1 });
  m.userData.figure = !!o.figure;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, sky, { nnFig: { value: o.figure ? 0 : o.clean ? 0.25 : 1 }, nnBrush: { value: o.brush ?? (o.figure ? 0 : 0.16) }, nnGlow: { value: o.glow ?? 0 }, nnRim: { value: o.rim ?? 0 }, nnGloss: { value: o.gloss ?? 0 } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float nnSnap; varying vec3 nnP; varying vec3 nnW;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 nnq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nnnq=instanceMatrix*nnq;\n#endif\nnnP=(modelMatrix*nnq).xyz; nnW=normalize(mat3(modelMatrix)*objectNormal);\n' + SNAP);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 nnP; varying vec3 nnW; uniform vec3 nnFar,nnHigh,nnAir,nnMist,nnShade,nnFill; uniform float nnExp;uniform float nnWall,nnGloss,nnFig,nnBrush,nnGlow,nnRim,nnTime; ${noise}`)
      .replace('#include <opaque_fragment>', `
        float nnRel=0.; if(nnWall>0.&&nnFig>.9){ // plaster over brick: the courses show where it has come away, stains run down, and dirt climbs up
          float nnV=1.-abs(nnW.y); vec2 q=abs(nnW.y)>.7?nnP.xz:abs(nnW.x)>abs(nnW.z)?nnP.zy:nnP.xy; float big=nnN(q*.5+4.)*.6+nnN(q*1.7)*.4, small=nnN(q*vec2(6.,9.));
          if(nnV>.5){ vec2 b=q*vec2(3.4,8.6); b.x+=step(1.,mod(b.y,2.))*.5; vec2 f=fract(b); float joint=max(step(f.x,.07),step(f.y,.13)), one=nnH(floor(b)), bare=smoothstep(.5,.6,big+small*.12); nnRel=bare*(joint*-.42+(one-.5)*.4); float edge=smoothstep(.47,.5,big+small*.12)-bare; nnRel-=edge*.3*step(0.,edge); nnRel-=smoothstep(.62,.9,nnN(vec2(q.x*4.,q.y*.3)))*.26; nnRel-=smoothstep(1.2,.1,nnP.y+small*.5)*.32; }
          nnRel+=(big-.5)*.34+(small-.5)*.12; diffuseColor.rgb*=1.+nnRel*nnWall; }
        vec3 nnAlb=max(diffuseColor.rgb,vec3(.004)), nnL=reflectedLight.directDiffuse/nnAlb*3.14159*nnExp;      // light alone, without the paint under it
        float nnM=max(nnL.r,max(nnL.g,nnL.b)); vec3 nnHue=nnM>1e-4?nnL/nnM:vec3(1.);
        vec2 nnUv=nnP.xz*.9+nnP.y*vec2(.55,1.15); float nnB=(nnN(nnUv*vec2(1.3,3.1))-.5)*.6+(nnN(nnUv*vec2(7.,2.2))-.5)*.4;   // a dry brush: it frays the edge of the light and mottles the flat
        float nnE=nnM+nnB*nnBrush*1.6; float nnS=smoothstep(.2,.2+.035+nnBrush*.25,nnE)*.62+smoothstep(.78,.78+.05+nnBrush*.4,nnE)*.38;
        vec3 nnAmb=reflectedLight.indirectDiffuse/nnAlb*3.14159*nnExp+nnFill;
        vec3 nnDark=nnAlb*(nnAmb*.55+nnShade*.75)*(nnFig<.5?1.9:1.)+(nnFig<.5?nnAlb*.07+nnShade*.035:vec3(0.)), nnLit=nnAlb*(nnHue*1.12+nnAmb*.18);
        outgoingLight=mix(nnDark,nnLit,nnS)*(1.+nnB*nnBrush)+totalEmissiveRadiance+nnAlb*nnGlow;
        outgoingLight+=nnHue*nnRim*nnS*pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.);
        float nnD=length(vViewPosition), nnF=smoothstep(nnAir.x,nnAir.y,nnD)*nnAir.z; if(nnMist.x>0.){float nnLayer=1.-exp(-max(0.,nnD-5.)*nnMist.x*exp(-max(0.,nnP.y-nnMist.z)/max(.1,nnMist.y))); nnF=1.-(1.-nnF)*(1.-nnLayer);} outgoingLight=mix(outgoingLight,mix(nnFar,nnHigh,smoothstep(0.,34.,nnP.y)),nnF*(1.-nnGlow*.45)); outgoingLight/=nnExp;
        #include <opaque_fragment>
        ${o.transparent ? '' : 'gl_FragColor.a=nnFig>.9?1.-.2*nnGloss:nnFig;'}`);
  };
  m.customProgramCacheKey = () => 'nn-cel' + (o.transparent ? 't' : '');
  return m;
}
// Light you can see: wedges, halos and glows. Added over the picture, never lit and never in the depth, so ink ignores them.
export function glow(color, o = {}) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: o.side ?? THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: C(color) }, k: { value: o.k ?? 1 }, map: { value: o.map || null }, t: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){v=uv;vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*p;}',
    fragmentShader: `varying vec2 v; uniform vec3 c; uniform float k,t; void main(){ ${o.frag || 'float a=pow(1.-v.y,.0+1.2);'} gl_FragColor=vec4(c*a*k,0.); }` });
}

// ---------- shapes ----------
const M4 = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
const box0 = new Map(); function chamfer(w, h, d, e) {   // 44 triangles: six faces, twelve edges, eight corners
  const k = [w, h, d, e].join(); if (box0.has(k)) return box0.get(k); const H = [w / 2, h / 2, d / 2], P = [], tri = (a, b, c) => { const n = [0, 1, 2].map(i => { const j = (i + 1) % 3, l = (i + 2) % 3; return (b[j] - a[j]) * (c[l] - a[l]) - (b[l] - a[l]) * (c[j] - a[j]); }), out = n[0] * (a[0] + b[0] + c[0]) + n[1] * (a[1] + b[1] + c[1]) + n[2] * (a[2] + b[2] + c[2]) > 0; P.push(...a, ...(out ? [...b, ...c] : [...c, ...b])); }, at = (x, s) => [0, 1, 2].map(i => s[i] * (H[i] - (i === x ? 0 : e))), S = [-1, 1];
  for (let x = 0; x < 3; x++) for (const s of S) { const v = (a, b) => { const q = [0, 0, 0]; q[x] = s; q[(x + 1) % 3] = a; q[(x + 2) % 3] = b; return at(x, q); }; tri(v(-1, -1), v(1, -1), v(1, 1)); tri(v(-1, -1), v(1, 1), v(-1, 1)); }
  for (let z = 0; z < 3; z++) { const x = (z + 1) % 3, y = (z + 2) % 3; for (const a of S) for (const b of S) { const v = (f, c) => { const q = [0, 0, 0]; q[x] = a; q[y] = b; q[z] = c; return at(f, q); }; tri(v(x, -1), v(y, -1), v(y, 1)); tri(v(x, -1), v(y, 1), v(x, 1)); } } for (const a of S) for (const b of S) for (const c of S) tri(at(0, [a, b, c]), at(1, [a, b, c]), at(2, [a, b, c]));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length), 3)); box0.set(k, g); return g;
}
export class Bake {
  constructor() { this.parts = []; this.tris = 0; }
  // at [x,y,z], rot [x,y,z], scale number|[x,y,z]; color at the top, `low` at the bottom of the shape; bend(v) moves points in world space after placing
  add(geo, color, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const s = o.scale ?? 1; g.applyMatrix4(M4.compose(V.set(...(o.at || [0, 0, 0])), Q.setFromEuler(E.set(...(o.rot || [0, 0, 0]))), typeof s === 'number' ? S.setScalar(s) : S.set(...s)));
    const p = g.attributes.position; if (o.bend) { const v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); o.bend(v); p.setXYZ(i, v.x, v.y, v.z); } }
    if (o.flat !== false || o.bend) g.computeVertexNormals(); g.computeBoundingBox(); const b = g.boundingBox, h = Math.max(1e-4, b.max.y - b.min.y), hi = C(color), lo = C(o.low ?? color); if (o.low === undefined) lo.multiplyScalar(0.72);
    const col = new Float32Array(p.count * 3), c = new THREE.Color(); for (let i = 0; i < p.count; i++) { c.lerpColors(lo, hi, (p.getY(i) - b.min.y) / h); col.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); this.parts.push(g); this.tris += p.count / 3; return this;
  }
  // edges are taken off every box big enough to show it: light catches a softened edge, and nothing built by hand has a perfect one
  box(w, h, d, color, o = {}) { const m = Math.min(w, h, d), e = o.edge ?? (o.seg || m < 0.05 ? 0 : Math.min(0.06, m * 0.16)); return this.add(e ? chamfer(w, h, d, e) : new THREE.BoxGeometry(w, h, d, ...(o.seg || [1, 1, 1])), color, { ...o, at: [o.at[0], o.at[1] + (o.mid ? 0 : h / 2), o.at[2]] }); }
  cyl(r0, r1, h, color, o = {}) { return this.add(new THREE.CylinderGeometry(r0, r1, h, o.n || 14, o.rings || 1, !!o.open, o.from || 0, o.arc || Math.PI * 2), color, { ...o, flat: o.flat ?? false, at: [o.at[0], o.at[1] + (o.mid ? 0 : h / 2), o.at[2]] }); }
  ball(r, color, o = {}) { return this.add(new THREE.SphereGeometry(r, o.n || 16, o.m || 10), color, { flat: false, ...o }); }
  // a bent tube through points: crutches, cables, legs, branches
  tube(pts, r, color, o = {}) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); const g = new THREE.TubeGeometry(c, o.seg || 16, 1, o.n || 7, false), p = g.attributes.position, n = o.n || 7, seg = o.seg || 16, m = new THREE.Vector3(), v = new THREE.Vector3(); for (let i = 0; i <= seg; i++) { const t = i / seg, k = typeof r === 'function' ? r(t) : r; c.getPointAt(t, m); for (let j = 0; j <= n; j++) { const a = i * (n + 1) + j; v.fromBufferAttribute(p, a).sub(m).multiplyScalar(k).add(m); p.setXYZ(a, v.x, v.y, v.z); } } return this.add(g, color, { flat: false, ...o }); }
  lathe(pts, color, o = {}) { return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), o.n || 20), color, { flat: false, ...o }); }
  shape(pts, depth, color, o = {}) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); return this.add(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 8 }), color, o); }
  mesh(mat, o = {}) { if (!this.parts.length) return new THREE.Group(); const g = mergeGeometries(this.parts, false); for (const p of this.parts) p.dispose(); this.parts.length = 0; const m = new THREE.Mesh(g, mat); m.castShadow = o.cast ?? true; m.receiveShadow = o.receive ?? true; return m; }
}
export const rand = seed => { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

// ---------- the picture ----------
// a: brush (stroke radius), ink, rows (0 or lines down the screen), levels (0 or steps per colour)   b: hatch, dots, wire, sway   c: saturation, bloom, contact shade, one colour
const st = (brush, ink, rows, levels, hatch, dots, wire, sway, sat, bloom, ao, mono) => ({ a: [brush, ink, rows, levels], b: [hatch, dots, wire, sway], c: [sat, bloom, ao, mono] });
export const STYLES = {
  painted: st(0.5, 1, 0, 0, 0, 0, 0, 0, 1.12, 0.42, 0.75, -0.4),      // animation cels over a painted background
  gouache: st(1.5, 0.45, 0, 0, 0, 0, 0, 0, 1.16, 0.45, 0.8, 0),
  'web-terminal': st(0, 0.12, 360, 48, 0, 0, 0, 0, 0.72, 0.12, 0.95, 0.65), // restrained CRT palette
  'web-liminal': st(0, 0.12, 270, 28, 0, 0, 0, 0, 0.92, 0.10, 0.88, 0), // early CGI / stable raster
  'web-dream': st(0.45, 0.38, 320, 32, 0, 0.52, 0, 0, 0.90, 0.14, 0.85, 0.18), // printed memory
  cel: st(0, 0.92, 0, 0, 0, 0, 0, 0, 1.16, 0.3, 0.7, -0.85),       // clean cel shading at full sharpness: flat steps of light, one ink line, no brush
  architectural: st(0, 0, 0, 0, 0, 0, 0, 0, 1, 0.12, 0.95, 0), // neutral optical finish; no brush or water-view sway
  photo: st(0, 0, 0, 0, 0, 0, 0, 0, 1, 0.8, 1, 0),                 // what Core draws, left alone
  film: st(0.9, 0, 0, 0, 0, 0, 0, 0, 0.86, 1.1, 1, 0),
  console: st(0, 0, 240, 32, 0, 0, 0, 0, 1.12, 0, 0, 0),           // 1998
  console2: st(0, 0, 480, 64, 0, 0, 0, 0, 0.96, 0.25, 0.85, 0),   // authored early-2000s: readable texture, grounded contact shade
  handheld: st(0, 0.5, 150, 4, 0, 0, 0, 0, 0.2, 0, 0.6, 0.85),
  etching: st(0.8, 0.8, 0, 0, 1, 0, 0, 0, 0.5, 0.15, 1, 0.94),     // copper plate, one ink
  print: st(1.2, 0.8, 0, 0, 0, 1, 0, 0, 1.2, 0.2, 0.8, 0),         // newsprint dots
  deep: st(1.4, 0.25, 0, 0, 0, 0, 0, 1, 1.05, 1.1, 0.8, 0),        // seen through water
  memory: st(3.2, 0, 0, 0, 0, 0, 0, 0.12, 0.14, 1.3, 0.7, 0.55),
  under: st(0, 0, 0, 0, 0, 0, 0.42, 0, 1.1, 0.7, 0.8, 0),           // the same, with the lights still on
  source: st(0, 0, 0, 0, 0, 0, 1, 0, 1, 0.4, 0, 0),                // the structure underneath
};
const webMode=name=>name==='web-terminal'?1:name==='web-liminal'?2:name==='web-dream'?3:0;
const FULL = 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const LOOK_FS = `varying vec2 v; uniform sampler2D a,da,b,bl,bw,gS,gL,gM,gR; uniform vec4 lk; uniform vec2 px; uniform float near,far,ink,t,mixK,mode,grainK,flash,expo,flip; uniform vec3 inkC,paperC,lift,gain,vigC; uniform vec2 focus,photoK,webK; uniform float sat,brushK,bloomK,wideK,motionK; uniform bool plain,rev; uniform vec4 A0,A1,A2,B0,B1,B2,front,scan; uniform mat4 inv; ${noise}
${PHOTO_GLSL}
float lin(float d){ return rev?near*far/(near+d*(far-near)):near*far/(far-d*(far-near)); }   // Core draws with reversed depth where it can
vec4 at(vec2 u){ return texture2D(a,u); }
// Kuwahara: of the four corners around a point, keep the calmest. Detail becomes strokes and edges stay sharp.
vec3 brush(vec2 u,float r,float photo){ vec3 best=vec3(0.); float low=1e9; for(int q=0;q<4;q++){ vec2 d=vec2(q==0||q==2?-1.:1.,q<2?-1.:1.); vec3 m=vec3(0.),s=vec3(0.); float n=0.; for(int i=0;i<=3;i++)for(int j=0;j<=3;j++){ vec4 c=at(u+d*vec2(float(i),float(j))*px*r*.5); float w=.02+c.a; vec3 k=min(c.rgb*expo,vec3(mix(3.,64.,photo))); m+=k*w; s+=k*k*w; n+=w; } m/=n; s=abs(s/n-m*m); float e=s.r+s.g+s.b; if(e<low){low=e;best=m;} } return best; }
vec3 film(vec3 x){ x=max(x,0.); float m=max(x.r,max(x.g,x.b)); x=mix(x,x*(1.+m*.04)/(1.+max(m-1.2,0.)*.42),.8); return clamp((x*(2.2*x+.12))/(x*(2.*x+.62)+.13),0.,1.); }
vec3 srgb(vec3 c){ return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); }
vec3 world(vec2 u,float d){ if(rev)d=1.-d; vec4 p=inv*vec4(vec3(u,d)*2.-1.,1.); return p.xyz/p.w; }
// The lamps and the corner shade are worked out at half size. Each point takes them from whichever of the four nearest is at its own depth, so light never spills over an edge in steps.
vec3 nnMist;
vec4 nnUp(vec2 u,float z,out vec3 lamp){ nnMist=vec3(0.); vec2 r=.5/px,g=u*r-.5,i=floor(g),f=g-i; vec4 sh=vec4(0.),lm=vec4(0.); float w=0.; for(int k=0;k<4;k++){ vec2 o=vec2(k==1||k==3?1.:0.,k>1?1.:0.),q=(i+o+.5)/r; vec4 L=texture2D(gL,q); float d=abs(min(L.a,far)-z)/(.015*z+.02),m=(mix(1.-f.x,f.x,o.x)*mix(1.-f.y,f.y,o.y)+.02)/(1.+d*d*d*d); sh+=texture2D(gS,q)*m; lm+=L*m; nnMist+=texture2D(gM,q).rgb*m; w+=m; } if(w<1e-5){ nnMist=texture2D(gM,u).rgb; lamp=texture2D(gL,u).rgb; return texture2D(gS,u); } lamp=lm.rgb/w; nnMist/=w; return sh/w; }
float bayer(vec2 p){ p=mod(floor(p),4.); vec2 q=mod(p,2.),h=floor(p*.5); float a=q.x*2.+q.y*3.-q.x*q.y*4.,b=h.x*2.+h.y*3.-h.x*h.y*4.; return (a*4.+b+.5)/16.-.5; }
float ruled(float x,float w){ float f=abs(fract(x)-.5)*2.; float aa=clamp(fwidth(x)*.65,.045,.30); return smoothstep(w-aa,w+.24+aa,1.-f); }
float hatch(vec2 pix,vec2 dr,float tone){float s1=dot(pix,dr)/5.2,s2=dot(pix,vec2(dr.y,-dr.x))/5.2,s3=(pix.x+pix.y)/4.1;return max(ruled(s1,mix(.02,1.05,clamp(tone*1.06,0.,1.))),max(ruled(s2,mix(.1,1.05,clamp(tone*1.7,0.,1.))),ruled(s3,mix(.2,1.05,clamp(tone*3.,0.,1.)))));}
void main(){
  vec2 u=v; float ds=texture2D(da,v).r; vec3 P=world(v,ds); vec3 Px=dFdx(P),Py=dFdy(P),N=normalize(cross(Px,Py)+1e-9); float far1=min(distance(P,front.xyz),far*.9)+(nnN(v*9.)-.5)*3.;
  float k=step(far1,front.w), photo=mix(photoK.x,photoK.y,k), web=mix(webK.x,webK.y,k), rim=(1.-smoothstep(0.,1.6,abs(far1-front.w)))*step(.01,front.w)*step(front.w,far*.88); vec4 p0=mix(A0,B0,k),p1=mix(A1,B1,k),p2=mix(A2,B2,k); if(web>.5)p0.z=min(p0.z,max(2.,floor(1./px.y)));
  float sd=min(distance(P,scan.xyz),far*.9), sc=step(sd,scan.w), srim=(1.-smoothstep(0.,1.2,abs(sd-scan.w)))*step(.01,scan.w);
  if(p1.w>0.) u+=vec2(sin(v.y*17.+t*1.3)+sin(v.y*41.-t*2.1)*.4,cos(v.x*13.+t*1.1))*.0022*p1.w*motionK;
  float asp=px.y/px.x; if(p0.z>1.){ vec2 g=vec2(max(1.,floor(p0.z*asp)),p0.z); u=(floor(u*g)+.5)/g; }
  vec4 c=at(u); float fig=1.-clamp(c.a*1.25,0.,1.); float d0=texture2D(da,u).r, z=lin(d0);
  vec3 raw=min(c.rgb*expo,vec3(mix(6.,64.,photo))), col=raw; float br=p0.x*brushK; if(br>.05) col=mix(brush(u,br*(1.+.5*smoothstep(8.,60.,z)),photo),raw,smoothstep(.3,.7,fig));
  // contact shade: corners and the undersides of things, from depth alone
  if(p2.z>0.&&z<70.&&lk.x<=0.){ float r=clamp(.55/z,.004,.09),o=0.; for(int i=0;i<8;i++){ float g=float(i)*2.399+nnH(floor(v/px))*6.28; vec2 q=vec2(cos(g)/asp,sin(g))*r*(.25+float(i)*.107); vec3 Q=world(u+q,texture2D(da,u+q).r)-P; float l=length(Q)+1e-4; o+=max(0.,dot(N,Q/l)-.12)*(1.-smoothstep(.1,1.3,l)); } col*=1.-clamp(o*.2*p2.z,0.,.72)*(1.-fig*.6); }
  if(lk.x>0.){ // what light.js worked out: shade and bounce, lamps, reflections, then the air in front of it all
    vec3 ck=col/max(max(col.r,max(col.g,col.b)),1e-3), alb=mix(vec3(.42),ck*.62,.72)*(.55+.45*smoothstep(0.,.25,max(col.r,max(col.g,col.b)))); vec3 lmp; vec4 sh=nnUp(u,z,lmp); float o=mix(1.,sh.a,lk.x*(1.-fig*.45)); col*=mix(vec3(o),pow(vec3(o),vec3(.82,1.,.9)),.6); if(photo>.5){vec3 bounce=sh.rgb*2.2*lk.y*alb;col+=n0BoundBounce(bounce,col)+lmp*.3183*lk.z*mix(.5,1.,o)*(1.-fig*.35)*alb;}else{col+=(sh.rgb*2.2*lk.y+lmp*.3183*lk.z*mix(.5,1.,o)*(1.-fig*.35))*alb;} vec4 re=texture2D(gR,u)*lk.w*(1.-fig); col=col*(1.-re.a*.85)+re.rgb; }
  // ink: where depth breaks, where the surface folds, and around every figure. The nib is thicker on figures and dries out with distance.
  float w=(1.1+.35*nnN(u*vec2(90.,60.)))*mix(1.,1.45,fig); vec2 o=px*w; float zl=lin(texture2D(da,u-vec2(o.x,0.)).r),zr=lin(texture2D(da,u+vec2(o.x,0.)).r),zu=lin(texture2D(da,u+vec2(0.,o.y)).r),zd=lin(texture2D(da,u-vec2(0.,o.y)).r);
  float curv=abs(1./zl+1./zr-2./z)+abs(1./zu+1./zd-2./z), e=smoothstep(.0045,.02,curv*z*.55/(1.+z*.03)); float al=abs(at(u-vec2(o.x,0.)).a-at(u+vec2(o.x,0.)).a)+abs(at(u-vec2(0.,o.y)).a-at(u+vec2(0.,o.y)).a);
  float edge=max(e*mix(.62,.95,fig)*(1.-smoothstep(26.,74.,z)),smoothstep(.35,.9,al)*(1.-smoothstep(30.,80.,z))); col=mix(col,inkC,clamp(edge*ink*p0.y,0.,1.));
  if(lk.x>0.) col+=nnMist*(1.-fig*.5); col+=(texture2D(bl,u).rgb*.36+texture2D(bw,u).rgb*.5*wideK*mix(1.,.55,photo))*p2.y*bloomK; col=photo>.5?n0Photo(col*gain+lift):film(col*gain+lift); float l=dot(col,vec3(.3,.59,.11)); col=mix(vec3(l),col,sat*p2.x); vec2 q=(v-focus)*vec2(1.05,1.); col=mix(col,col*vigC,smoothstep(.3,.86,length(q)));
  vec2 pix=v/px*min(900.*px.y,1.); // physical-pixel floor avoids subpixel screen patterns on smaller render targets
  if(p1.x>0.){ // an engraver has one tone and changes the distance between lines; which way they run follows the surface
    float tone=sqrt(max(l,0.)); vec3 n=pow(abs(N),vec3(3.)); n/=max(n.x+n.y+n.z,1e-4); float h=n.x*hatch(pix,vec2(.85,.55),tone)+n.y*hatch(pix,vec2(.18,1.),tone)+n.z*hatch(pix,vec2(-.75,.62),tone); col=mix(col,mix(vec3(1.),inkC*1.4,h*.92),p1.x); l=dot(col,vec3(.3,.59,.11)); }
  if(p1.y>0.){ mat2 r=mat2(.966,.259,-.259,.966); vec2 g=r*pix/5.; vec2 f=fract(g)-.5; float dt=sqrt(max(0.,1.-l))*.68; col=mix(col,mix(mix(col*1.5,paperC,.45),col*.55,(1.-smoothstep(dt-clamp(length(fwidth(g))*.55,.045,.25),dt+clamp(length(fwidth(g))*.55,.045,.25),length(f)))),p1.y*.85); }
  if(p2.w<0.){ float L=max(l,1e-4),s=sqrt(L)*5.2,fw=clamp(fwidth(s),.02,.4),b=floor(s)+smoothstep(.5-fw,.5+fw,fract(s)); float T=(b/5.2)*(b/5.2); vec3 toon=col*clamp(T/L,.45,1.9); col=mix(col,mix(vec3(dot(toon,vec3(.3,.59,.11))),toon,1.12),-p2.w*(1.-smoothstep(.75,1.,L))); }   // a cel has only so many paints for one colour
  if(p2.w>0.){ float s=max(raw.r-max(raw.g,raw.b)*3.2,0.); vec3 duo=mix(inkC,paperC,smoothstep(.02,.92,l)); duo=mix(duo,vec3(.62,.05,.03),smoothstep(.05,.28,s)); col=mix(col,duo,p2.w); }   // red survives: it is the only colour a plate printer keeps on the bench
  float wire=max(p1.z,sc); if(wire>0.){ vec3 g=abs(fract(P-.5)-.5)/max(fwidth(P),1e-4), n=abs(N); float ln=min(min(n.x>.6?9.:g.x,n.y>.6?9.:g.y),n.z>.6?9.:g.z), grid=(1.-smoothstep(.4,1.5,ln))*(1.-smoothstep(24.,110.,z)); float ed=max(edge,e*.8); vec3 paper=mix(vec3(.02,.034,.08),vec3(.035,.07,.14),n.y)*(1.+fig*2.); vec3 lines=mix(vec3(.25,.6,.75),vec3(.95,.78,.38),fig); if(z>far*.97){grid=0.;ed=0.;paper=vec3(.008,.012,.03);} col=mix(col,film(paper+lines*(ed*2.4+grid*.8)),wire); }
  col=mix(col,vec3(1.,.93,.75),max(rim*.75,srim*.6));
  float stable=clamp(p1.x+p1.y,0.,1.); float laterConsole=step(360.,p0.z); stable=max(stable,max(laterConsole,step(.5,web))); float gr=mix(nnH(v/px+floor(t*12.)*7.3*motionK),nnH(floor(v/px)),max(stable,1.-motionK))-.5, pp=nnN(v/px*.42)-.5; col+=(gr*.02+pp*.009)*grainK*(1.-l*.5)*mix(1.,.14,max(laterConsole,step(.5,web))); col=mix(col,vec3(.96,.9,.76),flash); col=srgb(clamp(col,0.,1.));
  if(p0.w>1.&&wire<.5){ vec2 g=p0.z>1.?floor(v*vec2(floor(p0.z*asp),p0.z)):floor(v/px); col=floor(col*p0.w+bayer(g)+.5)/p0.w; }
  // Subtle static phosphor row only when two physical pixels can resolve a source row.
  if(web>.5&&web<1.5&&p0.z*2.<=1./px.y) col*=mix(.94,1.,step(.5,mod(floor(v.y*p0.z*2.),2.)));
  if(mode>.5){ // the last picture of the place you left, running down like wax in front of the place you are in
    float n=nnN(vec2(v.x*8.,2.))*.6+nnN(vec2(v.x*29.,7.))*.28, drop=pow(clamp(mixK*1.9-n,0.,1.4),1.7); vec2 m=vec2(v.x+sin(v.y*11.+t*1.7)*.02*mixK,v.y+drop*(.55+.75*v.y)); float ed=m.y+nnN(vec2(v.x*60.,1.))*.03;
    if(ed<1.&&m.y<1.){ vec3 w=texture2D(b,m).rgb; w=mix(w,w*w*1.1+inkC*.4,smoothstep(.93,1.,ed)*step(.01,mixK)); col=mix(col,w,plain?1.-mixK:1.); } }
  gl_FragColor=vec4(col,1.); }`;
const BRIGHT = `varying vec2 v; uniform sampler2D a; uniform float expo,photo; ${PHOTO_GLSL} void main(){ vec3 c=min(texture2D(a,v).rgb*expo,vec3(9.)); float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(photo>.5?n0PhotoBloom(texture2D(a,v).rgb*expo,1.25):c*smoothstep(.85,2.2,l),1.); }`;
const BLUR = 'varying vec2 v; uniform sampler2D a; uniform vec2 d; void main(){ vec3 c=texture2D(a,v).rgb*.227; c+=(texture2D(a,v+d*1.385).rgb+texture2D(a,v-d*1.385).rgb)*.316; c+=(texture2D(a,v+d*3.231).rgb+texture2D(a,v-d*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }';
const four = n => ({ value: new THREE.Vector4(...n) });
export class Paint {
  constructor(renderer) {
    this.r = renderer; this.speedOptics=new SpeedOptics();this.speedInput=null; this.pi = new THREE.Matrix4(); this.q = 1; this.fine = true; const rt = () => { const t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, renderer.capabilities.reversedDepthBuffer ? THREE.FloatType : THREE.UnsignedIntType) }); return t; }, small = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    this.a = rt(); this.b = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }); this.s = new THREE.WebGLRenderTarget(4, 4); this.g0 = small(); this.g1 = small(); this.w0 = small(); this.w1 = small(); this.light = new Light(renderer); this.lit = null; this.w = this.h = 0; this.style = 'painted'; this.photoStyles={A:'painted',B:'painted'}; this.renderProfile=displayRenderMode();this.coarseMedia=globalThis.matchMedia?.('(pointer: coarse)');this.reducedMedia=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'); const P = STYLES.painted;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene(); const mat = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: FULL, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, uniforms });
    this.m = mat(LOOK_FS, { a: { value: this.a.texture }, da: { value: this.a.depthTexture }, b: { value: this.s.texture }, bl: { value: this.g0.texture }, bw: { value: this.w0.texture }, gS: { value: null }, gL: { value: null }, gM: { value: null }, gR: { value: null }, lk: { value: new THREE.Vector4() }, px: { value: new THREE.Vector2() }, near: { value: 0.1 }, far: { value: 300 }, brushK: { value: 1 }, bloomK:{value:1},wideK:{value:1},motionK:{value:1},photoK:{value:new THREE.Vector2()}, webK:{value:new THREE.Vector2()}, ink: { value: 1 }, t: { value: 0 }, mixK: { value: 0 }, mode: { value: 0 }, grainK: { value: 1 }, flash: { value: 0 }, plain: { value: false }, sat: { value: 1 }, expo: { value: 1 }, focus: { value: new THREE.Vector2(0.5, 0.52) }, inkC: { value: C('#0d0612') }, paperC: { value: C('#f2e6c8') }, lift: { value: new THREE.Vector3() }, gain: { value: new THREE.Vector3(1, 1, 1) }, vigC: { value: new THREE.Vector3(0.45, 0.34, 0.5) },
      A0: four(P.a), A1: four(P.b), A2: four(P.c), B0: four(P.a), B1: four(P.b), B2: four(P.c), rev: { value: false }, front: four([0, 0, 0, 0]), scan: four([0, 0, 0, 0]), inv: { value: new THREE.Matrix4() } });
    this.bright = mat(BRIGHT, { a: { value: this.a.texture }, expo: { value: 1 }, photo:{value:0} }); this.blur = mat(BLUR, { a: { value: null }, d: { value: new THREE.Vector2() } }); this.speedMat=mat(`uniform sampler2D src;uniform float amt;uniform vec2 pixel;varying vec2 v;${SPEED_GLSL}void main(){vec4 c=texture2D(src,v);gl_FragColor=vec4(n0Speed(src,v,c.rgb,amt,pixel),c.a);}`,{src:{value:null},amt:{value:0},pixel:{value:new THREE.Vector2()}});this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m); this.scene.add(this.quad);
  }
  get u() { return this.m.uniforms; }
  size(w, h) { const pr = Math.min(devicePixelRatio || 1, 2), lim = Math.sqrt((this.budget || 1.9e6) * this.q / Math.max(1, w * h)), k = Math.min(pr, lim), W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)); if (W === this.w && H === this.h) return; this.w = W; this.h = H; this.speedRT?.setSize(W,H); this.a.setSize(W, H); this.b.setSize(W, H); this.s.setSize(W, H); this.g0.setSize(W >> 2, H >> 2); this.g1.setSize(W >> 2, H >> 2); this.w0.setSize(Math.max(2, W >> 4), Math.max(2, H >> 4)); this.w1.setSize(Math.max(2, W >> 4), Math.max(2, H >> 4)); this.light.size(W, H); this.u.px.value.set(1 / W, 1 / H); this.r.setPixelRatio(k); this.r.setSize(w, h, false); }
  grade(g) { const u = this.u; u.lift.value.set(...g.lift); u.gain.value.set(...g.gain); u.vigC.value.set(...g.vig); u.inkC.value.set(g.ink); u.paperC.value.set(g.paper || '#f2e6c8'); u.sat.value = (g.sat ?? 1.08) / 1.08; u.brushK.value = (g.paint ?? 2.4) / 2.4; u.expo.value = g.expo ?? 1; this.set(this.hand || g.style || 'painted'); }
  put(k, name) { this.photoStyles[k]=name;const s = STYLES[name] || STYLES.painted, u = this.u; u[k + 0].value.set(...s.a); u[k + 1].value.set(...s.b); u[k + 2].value.set(...s.c); }
  set(name) { this.style = name; this.put('A', name); this.put('B', name); this.u.front.value.w = 0; this.sweep = null; }
  // the hand of another place, replaced from a point outward
  arrive(from, at, seconds = 3.2) { if (!STYLES[from] || from === this.style || (this.reducedMedia?.matches&&(webMode(from)||webMode(this.style)))) return; this.put('A', from); this.put('B', this.style); this.u.front.value.set(at.x, at.y, at.z, 0.01); this.sweep = { t: 0, d: seconds }; }
  // show the bare structure of where you stand, from a point outward, until the next place is ready
  strip(at) { this.put('B', 'source'); this.u.front.value.set(at.x, at.y, at.z, 0.01); this.sweep = { t: 0, d: 5, hold: true }; }
  step(dt) { const s = this.sweep, u = this.u; if (s) { s.t += dt; const k = s.t / s.d; u.front.value.w = 0.01 + 3 * k + 400 * k ** 4; if (k >= 1 && !s.hold) this.set(this.style); } }
  // Warm the optional shader when entering the driving scene, not at the speed threshold.
  warmSpeed(){if(this.speedWarm||!this.r.compileAsync||this.coarseMedia?.matches||this.reducedMedia?.matches||this.renderProfile==='legacy')return;this.speedWarm=true;const s=new THREE.Scene();s.add(new THREE.Mesh(this.quad.geometry,this.speedMat));this.r.compileAsync(s,this.cam).catch(()=>{this.speedWarm=false;});}
  // keep the picture on screen now, for the melt
  still() { const r = this.r, u = this.u, m = u.mode.value; u.mode.value = 0; u.b.value = null; this.quad.material = this.m; r.setRenderTarget(this.s); r.render(this.scene, this.cam); r.setRenderTarget(null); u.b.value = this.s.texture; u.mode.value = m; }
  // next: {scene, camera} drawn into `b`, which an open door or a television shows (see portal() in places.js)
  render(scene, camera, next) {
    const r = this.r, u = this.u, q = this.quad, policy=renderPolicy({route:'neural-net',mode:this.renderProfile,fine:this.fine,mobile:!!this.coarseMedia?.matches||this.w<500,reduced:!!this.reducedMedia?.matches}),finish=neuralLook(this.lit,this.style,policy), pass = (m, to) => { q.material = m; r.setRenderTarget(to); r.render(this.scene, this.cam); }; if (next) { r.setRenderTarget(this.b); r.clear(); r.render(next.scene, next.camera); } r.setRenderTarget(this.a); r.clear(); r.render(scene, camera);
    u.bloomK.value=finish.bloom;u.wideK.value=finish.wide;u.motionK.value=finish.motion;u.webK.value.set(webMode(this.photoStyles.A),webMode(this.photoStyles.B));u.photoK.value.set(!policy.legacy&&naturalPhotoStyle(this.photoStyles.A)?1:0,!policy.legacy&&naturalPhotoStyle(this.photoStyles.B)?1:0);
    if (u.A2.value.y + u.B2.value.y > 0) { this.bright.uniforms.expo.value = u.expo.value;this.bright.uniforms.photo.value=Math.max(u.photoK.value.x,u.photoK.value.y); pass(this.bright, this.g0); const B = this.blur.uniforms, W = this.g0.width, H = this.g0.height; for (const s of [1, 2.4]) { B.a.value = this.g0.texture; B.d.value.set(s / W, 0); pass(this.blur, this.g1); B.a.value = this.g1.texture; B.d.value.set(0, s / H); pass(this.blur, this.g0); } const w = this.w0.width, h = this.w0.height; let src = this.g0.texture; for (const s of finish.wide?[1,1.8,3]:[]) { B.a.value = src; B.d.value.set(s / w, 0); pass(this.blur, this.w1); B.a.value = this.w1.texture; B.d.value.set(0, s / h); pass(this.blur, this.w0); src = this.w0.texture; } }
    u.near.value = camera.near; u.far.value = camera.far; u.rev.value = !!r.capabilities.reversedDepthBuffer; { const h = Math.tan(camera.fov * Math.PI / 360) * camera.near / camera.zoom, w = h * camera.aspect; u.inv.value.multiplyMatrices(camera.matrixWorld, this.pi.makePerspective(-w, w, h, -h, camera.near, camera.far).invert()); } const o = finish.lit, L = this.light; if (o && finish.lighting) { L.run(this.a, camera, { ...o, inv: u.inv.value, expo: u.expo.value, t: u.t.value }); const x = L.out; u.gS.value = x.shade; u.gL.value = x.lamp; u.gM.value = x.mist; u.gR.value = x.shine; u.lk.value.set(o.ao ?? 1, o.bounce ?? 1, o.lampK ?? 1, o.shine ? 1 : 0); } else u.lk.value.set(0, 0, 0, 0); const cue=this.speedOptics.sample({...this.speedInput,policy,blocked:this.q<.75||next||u.mode.value>.01||!!this.speedInput?.blocked});if(cue>.001){if(!this.speedRT)this.speedRT=new THREE.WebGLRenderTarget(this.w,this.h,{depthBuffer:false});pass(this.m,this.speedRT);const z=this.speedMat.uniforms;z.src.value=this.speedRT.texture;z.amt.value=cue;z.pixel.value.set(1/this.w,1/this.h);pass(this.speedMat,null);}else {if(this.speedRT&&(!this.speedInput||!policy.full||policy.reduced||policy.legacy||this.q<.75)){this.speedRT.dispose();this.speedRT=null;this.speedMat.uniforms.src.value=null;}pass(this.m,null);}
  }
  dispose() { this.speedRT?.dispose();this.speedMat.dispose();this.light.dispose(); this.w0.dispose(); this.w1.dispose(); this.a.depthTexture.dispose(); for (const t of [this.a, this.b, this.s, this.g0, this.g1]) t.dispose(); for (const m of [this.m, this.bright, this.blur]) m.dispose(); this.quad.geometry.dispose(); }
}
