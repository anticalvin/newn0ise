// The water near you, answering: a small wave field (96 m across, 25 cm cells) stepped on the GPU at 60 Hz. Things in the water push it down where they are and let it up where they were,
// which gives rings, bow waves and wakes without anyone drawing them. The water shader reads slope and foam from it. It sleeps when nothing has touched the water for a while.
import * as THREE from 'three';

export const CELLS = 384, CELL = .25, SIZE = CELLS * CELL, BODIES = 8, DROPS = 16;
const STEP = 1 / 60, REST = 9;
const FRAG = /* glsl */`
precision highp float; varying vec2 vUv; uniform sampler2D uF; uniform vec2 uShift, uC; uniform vec4 uNow[${BODIES}], uWas[${BODIES}], uBox[${BODIES}], uDrop[${DROPS}]; uniform int uNB, uND;
uniform sampler2D uHeight; uniform float uN, uS, uLevel; uniform vec2 uTC;
float land(vec2 p){ vec2 g=clamp(((p-uTC)/uS+.5)*uN,vec2(0.),vec2(uN)); return texelFetch(uHeight,ivec2(g+.5),0).r; }
float in1(vec2 p, vec4 o, vec4 b){ vec2 d=p-o.xy; vec2 q=abs(vec2(d.x*o.w-d.y*o.z,d.x*o.z+d.y*o.w))/b.xy; float r=length(q*q); return 1.-smoothstep(.55,1.15,r); }
void main(){
  vec2 px=vec2(1./${CELLS}.), u=vUv+uShift; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.){ gl_FragColor=vec4(0.); return; }
  vec4 s=texture2D(uF,u); vec4 l=texture2D(uF,u-vec2(px.x,0.)), r=texture2D(uF,u+vec2(px.x,0.)), d=texture2D(uF,u-vec2(0.,px.y)), t=texture2D(uF,u+vec2(0.,px.y));
  float h=s.r, v=s.g, f=s.b; v+=((l.r+r.r+d.r+t.r)*.25-h)*.32; v*=.9935; h=(h+v)*.9985; f=mix(f,(l.b+r.b+d.b+t.b)*.25,.05)*.9905;
  vec2 p=uC+(vUv-.5)*${SIZE}.;
  for(int i=0;i<${BODIES};i++){ if(i>=uNB)break; vec4 b=uBox[i]; float a=in1(p,uNow[i],b), o=in1(p,uWas[i],b); h+=(o-a)*b.z; f=max(f,o*(1.-a)*b.w); }
  for(int i=0;i<${DROPS};i++){ if(i>=uND)break; vec4 q=uDrop[i]; float k=length(p-q.xy)/q.z; if(k<1.){ float c=.5+.5*cos(k*3.14159); h-=c*q.w; if(q.w>.03) f=max(f,c*min(1.,q.w*5.)); } }
  vec2 e=min(vUv,1.-vUv); float edge=smoothstep(0.,.05,min(e.x,e.y)); if(land(p)>uLevel+.05){ h=0.; v=0.; f*=.9; }
  gl_FragColor=vec4(clamp(h,-1.2,1.2)*mix(.9,1.,edge),clamp(v,-1.,1.)*mix(.9,1.,edge),clamp(f,0.,1.),1.);
}`;
/* what the water shader needs to read it */
export const WAKE_GLSL = /* glsl */`
uniform sampler2D uWake; uniform vec2 uWakeC; uniform float uWakeOn;
vec4 n0wake(vec2 p){ if(uWakeOn<.5) return vec4(0.); vec2 u=(p-uWakeC)/${SIZE}.+.5; vec2 e=min(u,1.-u); float k=smoothstep(0.,.08,min(e.x,e.y)); if(k<=0.) return vec4(0.); float o=1./${CELLS}.;
  vec4 c=texture2D(uWake,u); return vec4(texture2D(uWake,u+vec2(o,0.)).r-texture2D(uWake,u-vec2(o,0.)).r,texture2D(uWake,u+vec2(0.,o)).r-texture2D(uWake,u-vec2(0.,o)).r,c.b,c.r)*k; }`;

export class Wake {
  constructor(terrain) {
    this.terrain = terrain; this.bodies = new Map(); this.drops = []; this.quiet = REST; this.acc = 0; this.steps = 0; this.u = { uWake: { value: null }, uWakeC: { value: new THREE.Vector2() }, uWakeOn: { value: 0 } }; this.c = new THREE.Vector2(NaN, 0); this.from = new THREE.Vector2();
  }
  make() {
    const v = () => new THREE.Vector4(0, 0, 0, 1), many = n => ({ value: Array.from({ length: n }, v) }), opt = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
    this.a = new THREE.WebGLRenderTarget(CELLS, CELLS, opt); this.b = new THREE.WebGLRenderTarget(CELLS, CELLS, opt);
    this.su = { uF: { value: null }, uShift: { value: new THREE.Vector2() }, uC: { value: this.c }, uNow: many(BODIES), uWas: many(BODIES), uBox: many(BODIES), uDrop: many(DROPS), uNB: { value: 0 }, uND: { value: 0 }, uLevel: { value: 0 }, ...this.terrain.uniforms };
    this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.su, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: FRAG, depthTest: false, depthWrite: false, toneMapped: false })); q.frustumCulled = false; this.scene.add(q);
  }
  /* something in the water this frame: half width, half length, how deep it presses, how much foam it leaves */
  body(id, x, z, yaw, hw, hl, depth, foam = 0) { let b = this.bodies.get(id); const sin = Math.sin(yaw), cos = Math.cos(yaw); if (!b) this.bodies.set(id, b = { x, z, sin, cos, px: x, pz: z, ps: sin, pc: cos, pd: 0 }); Object.assign(b, { x, z, sin, cos, hw: Math.max(.36, hw), hl: Math.max(.36, hl), depth, foam, seen: true }); }
  drop(x, z, r, s) { if (this.drops.length < 64) this.drops.push([x, z, Math.max(.3, r), s]); this.quiet = 0; }
  /* the floating origin moved */
  move(dx, dz) { this.c.x += dx; this.c.y += dz; for (const b of this.bodies.values()) { b.x += dx; b.z += dz; b.px += dx; b.pz += dz; } for (const d of this.drops) { d[0] += dx; d[1] += dz; } this.u.uWakeC.value.copy(this.c); }
  update(dt, renderer, x, z, level, rain = 0) {
    for (const [k, b] of this.bodies) if (!b.seen) this.bodies.delete(k); else { b.seen = false; if (Math.hypot(b.x - b.px, b.z - b.pz) > .004 || Math.abs(b.depth - b.pd) > .004) this.quiet = 0; }
    if (rain > .05 && this.near) this.quiet = Math.min(this.quiet, 1); this.quiet += dt; if (!renderer?.isWebGLRenderer || this.quiet > REST) { this.u.uWakeOn.value = 0; this.acc = 0; this.drops.length = 0; this.cold = true; for (const b of this.bodies.values()) Object.assign(b, { px: b.x, pz: b.z, ps: b.sin, pc: b.cos, pd: b.depth }); return; }
    if (!this.a) this.make(); this.acc = Math.min(this.acc + dt, STEP * 3); if (this.acc < STEP) return; const n = Math.floor(this.acc / STEP); this.acc -= n * STEP; const s = this.su, U = s.uShift.value, keep = renderer.getRenderTarget(), clear = renderer.autoClear; renderer.autoClear = false; s.uLevel.value = level;
    const cx = Math.round(x / CELL) * CELL, cz = Math.round(z / CELL) * CELL, jump = this.cold || !(Math.hypot(cx - this.c.x, cz - this.c.y) < SIZE * .8); this.cold = false; const live = [...this.bodies.values()].slice(0, BODIES);
    if (rain > .05) for (let i = 0; i < 1 + rain * 5; i++) this.drops.push([cx + (Math.random() - .5) * 44, cz + (Math.random() - .5) * 44, .42, .008 + Math.random() * .014]);
    for (let k = 0; k < n; k++) {
      U.set(k ? 0 : jump ? 9 : (cx - this.c.x) / SIZE, k ? 0 : jump ? 9 : (cz - this.c.y) / SIZE); if (!k) this.c.set(cx, cz); s.uNB.value = live.length; const t0 = k / n, t1 = (k + 1) / n, mix = (a, b, t) => a + (b - a) * t;
      live.forEach((b, i) => { s.uWas.value[i].set(mix(b.px, b.x, t0), mix(b.pz, b.z, t0), mix(b.ps, b.sin, t0), mix(b.pc, b.cos, t0)); s.uNow.value[i].set(mix(b.px, b.x, t1), mix(b.pz, b.z, t1), mix(b.ps, b.sin, t1), mix(b.pc, b.cos, t1)); s.uBox.value[i].set(b.hw, b.hl, b.depth, b.foam); });
      const d = this.drops.splice(0, DROPS); s.uND.value = d.length; d.forEach((q, i) => s.uDrop.value[i].set(...q)); s.uF.value = this.a.texture; renderer.setRenderTarget(this.b); renderer.render(this.scene, this.cam); [this.a, this.b] = [this.b, this.a]; this.steps++;
    }
    for (const b of live) { b.px = b.x; b.pz = b.z; b.ps = b.sin; b.pc = b.cos; b.pd = b.depth; } renderer.setRenderTarget(keep); renderer.autoClear = clear; this.u.uWake.value = this.a.texture; this.u.uWakeC.value.copy(this.c); this.u.uWakeOn.value = 1;
  }
  dispose() { this.a?.dispose(); this.b?.dispose(); }
}
