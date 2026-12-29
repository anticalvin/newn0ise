// How the Neural-Net looks: ink-lined figures over painted backgrounds, the way hand-drawn television was photographed. Three parts:
//   cel()      a material whose light falls in hard steps, with the shade side turned toward a colour instead of toward black. Works with three's lights, shadows and skinning.
//   Bake       collects hundreds of small shapes into a few vertex-coloured meshes, each brushed with a vertical gradient, so a dense street is a handful of draws
//   Paint      the picture: backgrounds are simplified into brush strokes (a Kuwahara filter), figures keep clean edges, and an ink line is drawn from depth and from who is a figure.
// The alpha channel of the scene picture says which is which: 0 is a figure, 1 is background.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const C = h => new THREE.Color(h);
const noise = `float nnH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float nnN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(nnH(i),nnH(i+vec2(1,0)),f.x),mix(nnH(i+vec2(0,1)),nnH(i+vec2(1,1)),f.x),f.y);}`;
// atmosphere every surface shares: distance fades toward `far` near the ground and toward `high` further up, so depth is stacked paper, not grey fog
export const air = () => ({ nnFar: { value: C('#6b5a1e') }, nnHigh: { value: C('#b99a2c') }, nnAir: { value: new THREE.Vector3(18, 90, 0.9) }, nnShade: { value: C('#3a1c4e') }, nnTime: { value: 0 }, nnWave: { value: 0 } });

export function cel(o = {}, sky = air()) {
  const m = new THREE.MeshLambertMaterial({ color: o.color ?? 0xffffff, map: o.map || null, vertexColors: !!o.vertex, side: o.side ?? THREE.FrontSide, emissive: o.emissive ?? 0x000000, emissiveMap: o.emissive ? o.map || null : null, transparent: !!o.transparent, opacity: o.opacity ?? 1 });
  m.userData.figure = !!o.figure;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, sky, { nnFig: { value: o.figure ? 0 : 1 }, nnBrush: { value: o.brush ?? (o.figure ? 0 : 0.16) }, nnGlow: { value: o.glow ?? 0 }, nnRim: { value: o.rim ?? 0 } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 nnP; varying vec3 nnW;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 nnq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nnnq=instanceMatrix*nnq;\n#endif\nnnP=(modelMatrix*nnq).xyz; nnW=normalize(mat3(modelMatrix)*objectNormal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 nnP; varying vec3 nnW; uniform vec3 nnFar,nnHigh,nnAir,nnShade; uniform float nnFig,nnBrush,nnGlow,nnRim,nnTime; ${noise}`)
      .replace('#include <opaque_fragment>', `
        vec3 nnAlb=max(diffuseColor.rgb,vec3(.004)), nnL=reflectedLight.directDiffuse/nnAlb*3.14159;      // light alone, without the paint under it
        float nnM=max(nnL.r,max(nnL.g,nnL.b)); vec3 nnHue=nnM>1e-4?nnL/nnM:vec3(1.);
        vec2 nnUv=nnP.xz*.9+nnP.y*vec2(.55,1.15); float nnB=(nnN(nnUv*vec2(1.3,3.1))-.5)*.6+(nnN(nnUv*vec2(7.,2.2))-.5)*.4;   // a dry brush: it frays the edge of the light and mottles the flat
        float nnE=nnM+nnB*nnBrush*1.6; float nnS=smoothstep(.2,.2+.035+nnBrush*.25,nnE)*.62+smoothstep(.78,.78+.05+nnBrush*.4,nnE)*.38;
        vec3 nnAmb=reflectedLight.indirectDiffuse/nnAlb*3.14159;
        vec3 nnDark=nnAlb*(nnAmb*.55+nnShade*.75)*(nnFig<.5?1.9:1.)+(nnFig<.5?nnAlb*.07+nnShade*.035:vec3(0.)), nnLit=nnAlb*(nnHue*1.12+nnAmb*.18);
        outgoingLight=mix(nnDark,nnLit,nnS)*(1.+nnB*nnBrush)+totalEmissiveRadiance+nnAlb*nnGlow;
        outgoingLight+=nnHue*nnRim*nnS*pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.);
        float nnD=length(vViewPosition), nnF=smoothstep(nnAir.x,nnAir.y,nnD)*nnAir.z; outgoingLight=mix(outgoingLight,mix(nnFar,nnHigh,smoothstep(0.,34.,nnP.y)),nnF*(1.-nnGlow*.45));
        #include <opaque_fragment>
        ${o.transparent ? '' : 'gl_FragColor.a=nnFig;'}`);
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
  box(w, h, d, color, o = {}) { return this.add(new THREE.BoxGeometry(w, h, d, ...(o.seg || [1, 1, 1])), color, { ...o, at: [o.at[0], o.at[1] + (o.mid ? 0 : h / 2), o.at[2]] }); }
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
const FULL = 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const LOOK_FS = `varying vec2 v; uniform sampler2D a,da,b; uniform vec2 px; uniform float near,far,paint,ink,t,mixK,mode,grainK,flash; uniform vec3 inkC,lift,gain,vigC; uniform vec2 focus; uniform float sat; uniform bool plain; ${noise}
float lin(float d){ return near*far/(far-d*(far-near)); }
vec4 at(vec2 u){ return texture2D(a,u); }
// Kuwahara: of the four corners around a point, keep the calmest. Detail becomes strokes and edges stay sharp.
vec3 brush(vec2 u,float r){ vec3 best=vec3(0.); float low=1e9; for(int q=0;q<4;q++){ vec2 d=vec2(q==0||q==2?-1.:1.,q<2?-1.:1.); vec3 m=vec3(0.),s=vec3(0.); float n=0.; for(int i=0;i<=3;i++)for(int j=0;j<=3;j++){ vec4 c=at(u+d*vec2(float(i),float(j))*px*r*.5); float w=.02+c.a; m+=min(c.rgb,vec3(3.))*w; s+=min(c.rgb,vec3(3.))*min(c.rgb,vec3(3.))*w; n+=w; } m/=n; s=abs(s/n-m*m); float e=s.r+s.g+s.b; if(e<low){low=e;best=m;} } return best; }
vec3 film(vec3 x){ x=max(x,0.); return clamp((x*(2.2*x+.12))/(x*(2.*x+.62)+.13),0.,1.); }
vec3 srgb(vec3 c){ return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); }
void main(){
  vec2 u=v;
  vec4 c=at(u); float fig=1.-clamp(c.a,0.,1.); float d0=texture2D(da,u).r, z=lin(d0);
  vec3 col=mix(brush(u,paint*(1.+.5*smoothstep(8.,60.,z))),min(c.rgb,vec3(6.)),smoothstep(.3,.7,fig));
  // ink: where depth breaks, where the surface folds, and around every figure. The nib is thicker on figures and dries out with distance.
  float w=(1.1+.35*nnN(u*vec2(90.,60.)))*mix(1.,1.45,fig); vec2 o=px*w; float zl=lin(texture2D(da,u-vec2(o.x,0.)).r),zr=lin(texture2D(da,u+vec2(o.x,0.)).r),zu=lin(texture2D(da,u+vec2(0.,o.y)).r),zd=lin(texture2D(da,u-vec2(0.,o.y)).r);
  float curv=abs(1./zl+1./zr-2./z)+abs(1./zu+1./zd-2./z), e=smoothstep(.0045,.02,curv*z*.55/(1.+z*.03)); float al=abs(at(u-vec2(o.x,0.)).a-at(u+vec2(o.x,0.)).a)+abs(at(u-vec2(0.,o.y)).a-at(u+vec2(0.,o.y)).a);
  float lineK=max(e*mix(.62,.95,fig)*(1.-smoothstep(26.,74.,z)),smoothstep(.35,.9,al)*(1.-smoothstep(30.,80.,z))); col=mix(col,inkC,clamp(lineK*ink,0.,1.));
  col=film(col*gain+lift); float l=dot(col,vec3(.3,.59,.11)); col=mix(vec3(l),col,sat); vec2 q=(v-focus)*vec2(1.05,1.); col=mix(col,col*vigC,smoothstep(.3,.86,length(q)));
  float g=nnH(v/px+floor(t*12.)*7.3)-.5, paper=nnN(v/px*.42)-.5; col+=(g*.02+paper*.009)*grainK*(1.-l*.5); col=mix(col,vec3(.96,.9,.76),flash);
  col=srgb(col);
  if(mode>.5){ // the last picture of the place you left, running down like wax in front of the place you are in
    float n=nnN(vec2(v.x*8.,2.))*.6+nnN(vec2(v.x*29.,7.))*.28, drop=pow(clamp(mixK*1.9-n,0.,1.4),1.7); vec2 m=vec2(v.x+sin(v.y*11.+t*1.7)*.02*mixK,v.y+drop*(.55+.75*v.y)); float edge=m.y+nnN(vec2(v.x*60.,1.))*.03;
    if(edge<1.&&m.y<1.){ vec3 w=texture2D(b,m).rgb; w=mix(w,w*w*1.1+inkC*.4,smoothstep(.93,1.,edge)*step(.01,mixK)); col=mix(col,w,plain?1.-mixK:1.); } }
  gl_FragColor=vec4(col,1.); }`;
export class Paint {
  constructor(renderer) {
    this.r = renderer; this.q = 1; const rt = () => { const t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); return t; };
    this.a = rt(); this.b = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }); this.s = new THREE.WebGLRenderTarget(4, 4); this.w = this.h = 0;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene();
    this.m = new THREE.ShaderMaterial({ vertexShader: FULL, fragmentShader: LOOK_FS, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { a: { value: this.a.texture }, da: { value: this.a.depthTexture }, b: { value: this.s.texture }, px: { value: new THREE.Vector2() }, near: { value: 0.1 }, far: { value: 300 }, paint: { value: 2.4 }, ink: { value: 1 }, t: { value: 0 }, mixK: { value: 0 }, mode: { value: 0 }, grainK: { value: 1 }, flash: { value: 0 }, plain: { value: false }, sat: { value: 1.08 }, focus: { value: new THREE.Vector2(0.5, 0.52) }, inkC: { value: C('#0d0612') }, lift: { value: new THREE.Vector3() }, gain: { value: new THREE.Vector3(1, 1, 1) }, vigC: { value: new THREE.Vector3(0.45, 0.34, 0.5) } } });
    this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m));
  }
  get u() { return this.m.uniforms; }
  size(w, h) { const pr = Math.min(devicePixelRatio || 1, 2), lim = Math.sqrt(1.9e6 * this.q / Math.max(1, w * h)), k = Math.min(pr, lim), W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)); if (W === this.w && H === this.h) return; this.w = W; this.h = H; this.a.setSize(W, H); this.b.setSize(W, H); this.s.setSize(W, H); this.u.px.value.set(1 / W, 1 / H); this.r.setPixelRatio(k); this.r.setSize(w, h, false); }
  grade(g) { const u = this.u; u.lift.value.set(...g.lift); u.gain.value.set(...g.gain); u.vigC.value.set(...g.vig); u.inkC.value.set(g.ink); u.sat.value = g.sat ?? 1.08; u.paint.value = g.paint ?? 2.4; }
  // keep the picture on screen now, for the melt
  still() { const r = this.r, u = this.u, m = u.mode.value; u.mode.value = 0; u.b.value = null; r.setRenderTarget(this.s); r.render(this.scene, this.cam); r.setRenderTarget(null); u.b.value = this.s.texture; u.mode.value = m; }
  // next: {scene, camera} drawn into `b`, which an open door or a television shows (see portal() in places.js)
  render(scene, camera, next) {
    const r = this.r; if (next) { r.setRenderTarget(this.b); r.clear(); r.render(next.scene, next.camera); } r.setRenderTarget(this.a); r.clear(); r.render(scene, camera);
    this.u.near.value = camera.near; this.u.far.value = camera.far; r.setRenderTarget(null); r.render(this.scene, this.cam);
  }
  dispose() { this.a.depthTexture.dispose(); this.a.dispose(); this.b.dispose(); this.s.dispose(); this.m.dispose(); }
}
