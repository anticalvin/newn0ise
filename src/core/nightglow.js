import * as THREE from 'three';
// Night glow: at dusk every lit window, lamp head, shop sign and screen near you gets a soft additive halo, so streets and facades feel alive without adding real lights
// (a forward renderer cannot afford them). Sources are collected once from the world's boxes (citycull.js); each frame-quarter the nearest few hundred are written into
// one THREE.Points object, a single draw call. Strength follows the lightpool's night factor.
const COL = { lamp: [1, 0.72, 0.38, 4.2], windowlit: [1, 0.8, 0.45, 2.4], signAmber: [1, 0.68, 0.2, 3.2], signRed: [1, 0.25, 0.2, 3.2], signGreen: [0.3, 1, 0.5, 3.2], signBlue: [0.35, 0.55, 1, 3.2], signCream: [1, 0.93, 0.78, 3.0], screen: [0.4, 0.65, 1, 2.4] };
export const GLOW_MATS = new Set(Object.keys(COL));
export function glowColor(name, h) {   // h: a hash in 0..1 so neighbouring windows differ: most warm, a few cool TV-blue, some dark (nobody home)
  const c = COL[name]; if (!c) return null; if (name === 'windowlit') { if (h < 0.28) return null; if (h > 0.86) return [0.5, 0.7, 1, c[3]]; return [c[0], c[1] * (0.85 + h * 0.2), c[2] * (0.7 + h * 0.5), c[3] * (0.8 + h * 0.5)]; } return c;
}
export class NightGlow {
  constructor(app, sources, max = 650) {
    this.a = app; this.src = sources; this.max = max; this.t = 0;
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3); this.siz = new Float32Array(max);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); g.setAttribute('size', new THREE.BufferAttribute(this.siz, 1)); g.setDrawRange(0, 0);
    this.u = { uScale: { value: 400 }, uK: { value: 0 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: 'attribute float size; attribute vec3 color; varying vec3 vC; uniform float uScale; void main(){ vC=color; vec4 mv=modelViewMatrix*vec4(position,1.); mv.z+=0.9; gl_PointSize=clamp(size*uScale/max(-mv.z,0.5),0.,96.); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying vec3 vC; uniform float uK; void main(){ vec2 d=gl_PointCoord-.5; float r=length(d)*2.; float a=pow(max(0.,1.-r),2.2)*uK; if(a<.003) discard; gl_FragColor=vec4(vC*a,1.); }' });
    this.points = new THREE.Points(g, m); this.points.frustumCulled = false; this.points.renderOrder = 5; app.scene.add(this.points); this.g = g;
  }
  tick(dt) {
    const A = this.a, night = A.lightpool ? A.lightpool.night : 0; this.u.uK.value = Math.min(1, night * 1.15); this.points.visible = night > 0.02; if (!this.points.visible) return;
    const cam = A.camera, r = A.renderer, tf = Math.tan(cam.fov * Math.PI / 360); this.u.uScale.value = Math.abs(r.domElement.height / (2 * (tf || 0.7)));
    this.t -= dt; if (this.t > 0) return; this.t = 0.25;
    const c = cam.position, R2 = 70 * 70; let n = 0; const S = this.src;
    for (let i = 0; i < S.length && n < this.max; i += 1) { const s = S[i], dx = s.x - c.x, dz = s.z - c.z; if (dx * dx + dz * dz > R2) continue; const o = n * 3; this.pos[o] = s.x; this.pos[o + 1] = s.y; this.pos[o + 2] = s.z; this.col[o] = s.r; this.col[o + 1] = s.g; this.col[o + 2] = s.b; this.siz[n] = s.s; n++; }
    this.g.setDrawRange(0, n); for (const k of ['position', 'color', 'size']) this.g.attributes[k].needsUpdate = true;
  }
  dispose() { this.points.removeFromParent(); this.g.dispose(); this.points.material.dispose(); }
}
