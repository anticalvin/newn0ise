// Sun through a window, seen in the air of the room: one leaning box of light for every pane the sun reaches in the room you are in, with dust turning over in it.
// The eye's line is cut to the room and to the box, then added up along the way. The inset back face depth-tests conservatively against opaque room geometry: a partially hidden shaft may disappear, but cannot paint over a foreground wall/person. facing() is pure (tools/rooms-look-test.mjs).
import * as THREE from 'three';
export const SHAFTS = 5;
/* the panes that let sun into the room at (x, z), strongest first. to: towards the sun, in the room's own axes */
export const facing = (panes, to, x, z, y = 0) => panes.filter(p => { const r = p.r; return x > r[0] - .1 && x < r[1] + .1 && z > r[2] - .1 && z < r[3] + .1 && Math.abs(p.y - y) < 1.9 && to.y > .02 && p.nx * to.x + p.nz * to.z < -.06; }).sort((a, b) => a.nx * to.x + a.nz * to.z - b.nx * to.x - b.nz * to.z).slice(0, SHAFTS);
const VERT = 'varying vec3 vP, vE; uniform mat4 inv; uniform vec3 lo, hi; void main(){ vP = mix(lo + vec3(.008), hi - vec3(.008), position + .5); vE = (inv * vec4(cameraPosition, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.); }';
const FRAG = `varying vec3 vP, vE; uniform vec3 at, inward, to, tone, lo, hi; uniform vec2 half2; uniform float clock;
  float h(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
  void main(){ vec3 d = normalize(vP - vE); vec3 s = vec3(d.x < 0. ? -1. : 1., d.y < 0. ? -1. : 1., d.z < 0. ? -1. : 1.) * max(abs(d), vec3(1e-4)); vec3 a = (lo - vE) / s, b = (hi - vE) / s, l = min(a, b), m = max(a, b); float t0 = max(0., max(l.x, max(l.y, l.z))), t1 = min(m.x, min(m.y, m.z));
    /* the same again in the axes of the beam: across the pane, up it, and along the light */
    vec3 T = vec3(inward.z, 0., -inward.x), D = -to; float q = dot(D, inward); vec3 e = vE - at; float se = dot(e, inward) / q, sd = dot(s, inward) / q; vec3 E = vec3(dot(e - D * se, T), e.y - D.y * se, se), S = vec3(dot(s - D * sd, T), s.y - D.y * sd, sd); S = mix(S, vec3(1e-4), vec3(lessThan(abs(S), vec3(1e-4))));
    vec3 k = vec3(half2, 0.), a2 = (vec3(-k.xy, 0.) - E) / S, b2 = (vec3(k.xy, 9.) - E) / S, l2 = min(a2, b2), m2 = max(a2, b2); t0 = max(t0, max(l2.x, max(l2.y, l2.z))); t1 = min(t1, min(m2.x, min(m2.y, m2.z))); if (t1 <= t0) discard;
    float sum = 0., j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); for (int i = 0; i < 10; i++) { float t = t0 + (t1 - t0) * (float(i) + j) / 10.; vec3 B = E + S * t, p = vE + s * t; vec2 g = smoothstep(vec2(0.), vec2(.02 + .05 * B.z), half2 - abs(B.xy)); float bar = smoothstep(.02, .05 + .02 * B.z, abs(B.x)); float dust = n(p * 2.6 + vec3(clock * .06, -clock * .04, 0.)) * .8 + n(p * 7. - vec3(0., clock * .09, clock * .05)) * .5; sum += g.x * g.y * bar * (.45 + dust) * exp(-B.z * .22); }
    gl_FragColor = vec4(tone * sum / 10. * (t1 - t0) * (.6 + .9 * pow(max(0., dot(d, to)), 3.)), 1.); }`;
export class Shafts {
  constructor() { this.g = new THREE.Group(); this.g.name = 'sun in the air'; this.t = 0; this.shown = 0; const box = new THREE.BoxGeometry(1, 1, 1), V = () => ({ value: new THREE.Vector3() }); this.inv = { value: new THREE.Matrix4() }; this.clock = { value: 0 };
    this.list = Array.from({ length: SHAFTS }, () => { const m = new THREE.Mesh(box, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { at: V(), inward: V(), to: V(), tone: V(), lo: V(), hi: V(), half2: { value: new THREE.Vector2() }, clock: this.clock, inv: this.inv }, vertexShader: VERT, fragmentShader: FRAG })); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; this.g.add(m); return m; }); }
  /* group: the room; u, y, v: where you are in it; room: the uniforms of its light (roomlight.js) */
  update(dt, group, panes, u, y, v, room, high) {
    if (this.g.parent !== group) {this.off();group.add(this.g);} group.updateMatrixWorld(); this.inv.value.copy(group.matrixWorld).invert(); this.clock.value += dt; if ((this.t -= dt) > 0) return; this.t = .2; const to = room.uSunTo.value, sun = room.uSunIn.value, on = sun.x > .5 ? facing(panes, to, u, v, y) : []; this.shown = on.length;
    this.list.forEach((m, i) => { const p = on[i]; m.visible = !!p; if (!p) return; const U = m.material.uniforms, base = Math.floor((p.y + .1) / room.uStorey.value.y) * room.uStorey.value.y; U.at.value.set(p.x, p.y, p.z); U.inward.value.set(p.nx, 0, p.nz); U.to.value.copy(to); U.half2.value.set(p.w, p.h); U.lo.value.set(p.r[0], base, p.r[2]); U.hi.value.set(p.r[1], base + high, p.r[3]); U.tone.value.copy(sun).multiplyScalar(.11); });
  }
  off() { this.g.removeFromParent();this.t=0;this.shown=0;for(const m of this.list)m.visible=false; }
}
