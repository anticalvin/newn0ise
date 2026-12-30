// The light that a renderer drawing one surface at a time cannot know about, worked out afterwards from the finished picture and its depth:
//   lamps   up to 28 at once, each lighting whatever is around it and the air in front of it. The scene itself can only afford seven
//   shade   corners go dark, and colour bounces from a lit wall onto the floor beside it
//   shafts  the sun or the moon seen in the air wherever its shadow map says it gets through
//   shine   reflections in wet ground, marble, glass and water, from what is on screen
// All of it is drawn at half size, smoothed, and put together in paint.js. The scene's alpha says what each point is: 0 a figure, .25 lettering, .8 to 1 a surface from polished to rough.
import * as THREE from 'three';
export const LAMPS = 28;
const V3 = THREE.Vector3, FULL = 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const HEAD = `precision highp sampler2DShadow; varying vec2 v; uniform sampler2D a,da; uniform mat4 inv,vp; uniform vec3 eye; uniform vec2 px; uniform float near,far,expo,t; uniform bool rev;
float lin(float d){ return rev?near*far/(near+d*(far-near)):near*far/(far-d*(far-near)); }
float dep(vec2 u){ return textureLod(da,u,0.).r; }
vec3 world(vec2 u,float d){ if(rev)d=1.-d; vec4 p=inv*vec4(vec3(u,d)*2.-1.,1.); return p.xyz/p.w; }
vec3 normal(vec2 u,vec3 P,float d){ vec2 e=px; float l=dep(u-vec2(e.x,0.)),r=dep(u+vec2(e.x,0.)),b=dep(u-vec2(0.,e.y)),h=dep(u+vec2(0.,e.y)); vec3 X=abs(l-d)<abs(r-d)?P-world(u-vec2(e.x,0.),l):world(u+vec2(e.x,0.),r)-P, Y=abs(b-d)<abs(h-d)?P-world(u-vec2(0.,e.y),b):world(u+vec2(0.,e.y),h)-P; return normalize(cross(X,Y)+1e-9); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float hs(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
bool sky(float d){ return rev?d<=1e-6:d>=.99999; }
`;
const SHADE = HEAD + `uniform float reach; void main(){ float d=dep(v); if(sky(d)){ gl_FragColor=vec4(0.,0.,0.,1.); return; } vec3 P=world(v,d),N=normal(v,P,d); float z=lin(d); float r=clamp(reach*.5/z,.006,.22),j=ign(gl_FragCoord.xy)*6.283,o=0.; vec3 b=vec3(0.); float asp=px.y/px.x; P+=N*.004*z*.2;
  for(int i=0;i<14;i++){ float f=(float(i)+.5)/14.,g=j+float(i)*2.39996; vec2 u=v+vec2(cos(g)/asp,sin(g))*r*f; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue; float e=dep(u); if(sky(e))continue; vec3 Q=world(u,e)-P; float l=length(Q)+1e-4,c=max(0.,dot(N,Q/l)-.08); o+=c*smoothstep(reach*1.2,reach*.1,l); b+=min(textureLod(a,u,3.).rgb*expo,vec3(2.5))*c*smoothstep(reach*3.,0.,l); }
  gl_FragColor=vec4(b/14.,clamp(1.-o/14.*2.1,0.,1.)); }`;
const LAMP = HEAD + `uniform vec4 lp[${LAMPS}],lc[${LAMPS}]; uniform int n; uniform float haze,air; uniform bool sunOn; uniform sampler2DShadow sm; uniform mat4 smat; uniform vec3 sunC,sunD;
layout(location=1) out highp vec4 mist;
void main(){ float d=dep(v); bool out_=sky(d); vec3 P=world(v,d); vec3 R=P-eye; float D=length(R); R/=D; if(out_)D=min(D,90.); vec3 N=out_?vec3(0.):normal(v,P,d),sum=vec3(0.),fog=vec3(0.);
  for(int i=0;i<${LAMPS};i++){ if(i>=n)break; vec3 L=lp[i].xyz-P; float q=dot(L,L),R2=lp[i].w*lp[i].w; if(!out_&&q<R2&&lc[i].w>0.){ float f=1.-q*q/(R2*R2); float w=(dot(N,L)/sqrt(q)+.22)/1.22; sum+=lc[i].rgb*lc[i].w*max(0.,w)*f*f/(q+.12); }
    vec3 E=lp[i].xyz-eye; float b=dot(E,R),h=dot(E,E)-b*b; if(h<R2){ float s=1./sqrt(max(h,0.)+.035),f=1.-h/R2; fog+=lc[i].rgb*f*f*s*(atan((D-b)*s)+atan(b*s)); } }
  fog*=haze; if(sunOn&&air>0.){ float len=min(D,46.),st=len/14.,j=ign(gl_FragCoord.xy); float s=0.; for(int i=0;i<14;i++){ vec3 q=eye+R*st*(float(i)+j); vec4 c=smat*vec4(q,1.); s+=(c.x<0.||c.y<0.||c.x>1.||c.y>1.||c.z>1.)?1.:texture(sm,vec3(c.xy,c.z)); } float g=dot(R,sunD); fog+=sunC*(s/14.)*(1.-exp(-len*air))*(.18+.82*pow(max(0.,g*.5+.5),6.)); }
  gl_FragColor=vec4(sum,out_?999.:lin(d)); mist=vec4(fog,1.); }`;
const SHINE = HEAD + `uniform float wet; 
void main(){ gl_FragColor=vec4(0.); float d=dep(v); if(sky(d))return; float al=textureLod(a,v,0.).a; if(al<.78)return; float z=lin(d); if(z>70.)return; vec3 P=world(v,d),N=normal(v,P,d); float ro=clamp((al-.8)/.2,0.,1.),up=smoothstep(.93,.99,N.y);
  float pud=smoothstep(.42,.62,ns(P.xz*.42+3.)*.7+ns(P.xz*1.7)*.3); ro=mix(ro,min(ro,mix(.36,.05,pud)),up*wet); if(ro>.62)return; vec3 E=normalize(P-eye); vec2 w=vec2(ns(P.xz*5.+t*.25),ns(P.xz*5.+9.-t*.25))-.5; vec3 M=normalize(N+vec3(w.x,0.,w.y)*mix(.012,.09,ro)*(up+.2)); vec3 R=reflect(E,M); float cosv=max(0.,-dot(E,N)),F=mix(.055,1.,pow(1.-cosv,5.)); F=mix(F,min(1.,F*1.8+.1),wet*up*pud);
  float s=.1+z*.01,l=s*(.35+ign(gl_FragCoord.xy)*.65),was=0.; vec2 hit=vec2(-1.);
  for(int i=0;i<28;i++){ vec4 c=vp*vec4(P+N*.02+R*l,1.); if(c.w<near)break; vec2 u=c.xy/c.w*.5+.5; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)break; float g=c.w-lin(dep(u)); if(g>0.&&g<s*2.2+.12){ float lo=was,hi=l; for(int k=0;k<5;k++){ float m=(lo+hi)*.5; vec4 e=vp*vec4(P+N*.02+R*m,1.); if(e.w>lin(dep(e.xy/e.w*.5+.5)))hi=m; else lo=m; } vec4 e=vp*vec4(P+N*.02+R*hi,1.); hit=e.xy/e.w*.5+.5; l=hi; break; } was=l; s*=1.17; l+=s; }
  if(hit.x<0.)return; vec2 f=smoothstep(0.,.09,hit)*smoothstep(0.,.09,1.-hit); float k=f.x*f.y*F*(1.-smoothstep(.36,.62,ro)); vec3 c=min(textureLod(a,hit,clamp(log2(1.+ro*l*90./max(z,1.)),0.,5.)).rgb*expo,vec3(5.)); gl_FragColor=vec4(c*k,k); }`;
const BLUR = `varying vec2 v; uniform sampler2D s,g; uniform vec2 d; uniform bool keep; void main(){ float z=texture2D(g,v).a; vec4 c=texture2D(s,v)*.28; float w=.28; for(int i=1;i<=3;i++){ float k=i==1?.2:i==2?.11:.05; for(int q=-1;q<=1;q+=2){ vec2 u=v+d*float(q)*(float(i)*1.6-.4); float m=keep?k*exp(-abs(texture2D(g,u).a-z)/(.05*z+.05)):k; c+=texture2D(s,u)*m; w+=m; } } gl_FragColor=c/w; }`;
const COPY = 'varying vec2 v; uniform sampler2D a; void main(){ gl_FragColor=texture2D(a,v); }';
/** Every point light already in a scene, as lamps the air in front of them can show. */
export const lampsOf = scene => { const out = []; scene.updateMatrixWorld(true); scene.traverse(l => { if (!l.isPointLight && !l.isSpotLight) return; const p = l.getWorldPosition(new V3()), c = l.color; out.push({ p, c: [c.r * l.intensity, c.g * l.intensity, c.b * l.intensity], r: Math.min(l.distance || 14, 16), real: true, light: l, k: l.intensity }); }); return out; };

export class Light {
  constructor(r) {
    this.r = r; this.on = true; this.w = this.h = 0; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.scene.add(this.quad);
    const half = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o }); this.copy = half({ generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.shade = half(); this.lamp = half({ count: 2 }); this.shine = half(); this.tmp = half(); this.tmp2 = half();
    const u = this.u = { a: { value: this.copy.texture }, da: { value: null }, inv: { value: new THREE.Matrix4() }, vp: { value: new THREE.Matrix4() }, eye: { value: new V3() }, px: { value: new THREE.Vector2() }, near: { value: 0.1 }, far: { value: 300 }, expo: { value: 1 }, t: { value: 0 }, rev: { value: false } }, mat = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: FULL, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, uniforms });
    const list = () => Array.from({ length: LAMPS }, () => new THREE.Vector4()); this.mShade = mat(SHADE, { ...u, reach: { value: 0.9 } }); this.mLamp = mat(LAMP, { ...u, lp: { value: list() }, lc: { value: list() }, n: { value: 0 }, haze: { value: 0.02 }, air: { value: 0 }, sunOn: { value: false }, sm: { value: null }, smat: { value: new THREE.Matrix4() }, sunC: { value: new V3() }, sunD: { value: new V3(0, 1, 0) } }); this.mShine = mat(SHINE, { ...u, wet: { value: 0 } }); this.mBlur = mat(BLUR, { s: { value: null }, g: { value: this.lamp.texture }, d: { value: new THREE.Vector2() }, keep: { value: true } }); this.mCopy = mat(COPY, { a: { value: null } });
    this.live = []; this.pvp = new THREE.Matrix4();
  }
  get out() { return { shade: this.shade.texture, lamp: this.lamp.textures[0], mist: this.lamp.textures[1], shine: this.shine.texture }; }
  size(w, h) { w = Math.max(4, w >> 1); h = Math.max(4, h >> 1); if (w === this.w && h === this.h) return; this.w = w; this.h = h; for (const t of [this.copy, this.shade, this.lamp, this.shine, this.tmp, this.tmp2]) t.setSize(w, h); this.u.px.value.set(1 / w, 1 / h); }
  // The nearest strong lamps get a slot. One that loses its slot fades first, so nothing switches while you look at it
  choose(all, eye, dir, dt) {
    const L = this.live; for (const l of all) { const x = l.p.x - eye.x, y = l.p.y - eye.y, z = l.p.z - eye.z, d2 = x * x + y * y + z * z, ahead = x * dir.x + y * dir.y + z * dir.z > -l.r; l.s = ahead && d2 < 6400 ? Math.max(l.c[0], l.c[1], l.c[2]) / (d2 + 30) : 0; } const want = new Set([...all].filter(l => l.s > 0).sort((a, b) => b.s - a.s).slice(0, LAMPS - 4)); for (const l of want) if (!L.includes(l) && L.length < LAMPS) { l.on = l.on || 0; L.push(l); }
    const e = 1 - Math.exp(-dt * 5); for (let i = L.length - 1; i >= 0; i--) { const l = L[i], go = want.has(l) ? 1 : 0; l.on += (go - l.on) * e; if (!all.includes(l) || (!go && l.on < 0.02)) { l.on = 0; L.splice(i, 1); } } return L;
  }
  run(target, camera, o) {
    const r = this.r, u = this.u, q = this.quad, pass = (m, to) => { q.material = m; r.setRenderTarget(to); r.render(this.scene, this.cam); }; u.da.value = target.depthTexture; u.inv.value.copy(o.inv); u.vp.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); u.eye.value.setFromMatrixPosition(camera.matrixWorld); u.near.value = camera.near; u.far.value = camera.far; u.rev.value = !!r.capabilities.reversedDepthBuffer; u.expo.value = o.expo; u.t.value = o.t;
    const auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; this.mCopy.uniforms.a.value = target.texture; pass(this.mCopy, this.copy); const m = this.mLamp.uniforms, dir = camera.getWorldDirection(this.dir ||= new V3()), L = this.choose(o.lamps || [], u.eye.value, dir, o.dt || 0.016); m.n.value = L.length;
    L.forEach((l, i) => { const k = l.on * (l.light ? l.light.intensity / (l.k || 1) : 1) * o.expo; m.lp.value[i].set(l.p.x, l.p.y, l.p.z, l.r); const top = Math.max(l.c[0], l.c[1], l.c[2]) * k, q = k / (1 + top / 14); m.lc.value[i].set(l.c[0] * q, l.c[1] * q, l.c[2] * q, l.real ? 0 : 1); }); m.haze.value = o.haze ?? 0.02;
    const s = o.sun, map = s?.castShadow && s.shadow.map; m.sunOn.value = !!map && (o.air ?? 0) > 0; m.air.value = o.air ?? 0; if (m.sunOn.value) { m.sm.value = map.depthTexture || map.texture; m.smat.value.copy(s.shadow.matrix); const k = s.intensity * o.expo * 0.5; m.sunC.value.set(s.color.r * k, s.color.g * k, s.color.b * k); m.sunD.value.copy(s.position).sub(s.target.position).normalize(); }
    pass(this.mLamp, this.lamp); pass(this.mShade, this.shade); const B = this.mBlur.uniforms; for (const [x, y] of [[1, 0], [0, 1]]) { B.s.value = this.shade.texture; B.d.value.set(x / this.w, y / this.h); pass(this.mBlur, this.tmp); const k = this.shade; this.shade = this.tmp; this.tmp = k; } if (o.shine) { this.mShine.uniforms.wet.value = o.wet || 0; pass(this.mShine, this.shine); for (const [x, y] of [[0.5, 1.6], [-0.7, 1]]) { B.s.value = this.shine.texture; B.d.value.set(x / this.w, y / this.h); pass(this.mBlur, this.tmp2); const k = this.shine; this.shine = this.tmp2; this.tmp2 = k; } } r.shadowMap.autoUpdate = auto;
  }
  dispose() { for (const t of [this.copy, this.shade, this.lamp, this.shine, this.tmp, this.tmp2]) t.dispose(); for (const m of [this.mShade, this.mLamp, this.mShine, this.mBlur, this.mCopy]) m.dispose(); this.quad.geometry.dispose(); }
}
