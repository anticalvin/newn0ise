// Things in the air: dry leaves and scraps of paper on the wind, and dust that lights up in the sun. All of it is moved by the graphics card: a box of them goes with you and wraps round, so nothing is made or thrown away.
// Each one asks the sun's shadow map whether it is in the light, and a car that goes by throws them up.
import * as THREE from 'three';
export const LEAVES = 190, MOTES = 620, LEAF_BOX = [38, 5.2, 38], MOTE_BOX = [20, 7, 20];
export const wrapOffset = (v, box) => ((v % box) + box) % box;   // where the floating origin stands in the repeating box: a new origin moves nothing
const COMMON = `uniform float uT; uniform vec3 uEye, uBox, uWindV; uniform vec2 uOff; uniform float uFloor; uniform mat4 uToSun; uniform highp sampler2DShadow tSun; uniform vec4 uCar; uniform vec2 uCarDir;
  float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
  float sunAt(vec3 p){ vec4 q = uToSun * vec4(p, 1.); q.xyz /= q.w; vec2 e = abs(q.xy - .5); return max(e.x, e.y) < .49 ? textureLod(tSun, q.xyz, 0.) : 1.; }
  vec3 wrapped(vec3 s, vec3 go){ vec3 c = vec3(uEye.x, 0., uEye.z), p; p.xz = mod(s.xz * uBox.xz + go.xz - uOff - c.xz, uBox.xz) - uBox.xz * .5 + c.xz; p.y = uFloor + mod(s.y * uBox.y + go.y, uBox.y); return p; }`;
const uniforms = box => ({ uT: { value: 0 }, uEye: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(...box) }, uWindV: { value: new THREE.Vector3() }, uOff: { value: new THREE.Vector2() }, uFloor: { value: 0 }, uToSun: { value: new THREE.Matrix4() }, tSun: { value: null }, uCar: { value: new THREE.Vector4() }, uCarDir: { value: new THREE.Vector2() }, uSunC: { value: new THREE.Color() }, uSkyC: { value: new THREE.Color() }, uSunD: { value: new THREE.Vector3(0, 1, 0) }, uK: { value: 0 } });
export class Drift {
  constructor(w) { this.w = w; this.go = new THREE.Vector3(); this.t = 0; }
  make() {
    const seeds = (n, m) => { const a = new Float32Array(n * 4); let s = m; for (let i = 0; i < a.length; i++) { s = (s * 16807) % 2147483647; a[i] = s / 2147483647; } return a; };
    { const g = new THREE.InstancedBufferGeometry(), P = new THREE.PlaneGeometry(1, .56, 2, 1), p = P.attributes.position; for (let i = 0; i < p.count; i++) { p.setZ(i, Math.abs(p.getX(i)) * .34); if (Math.abs(p.getX(i)) > .4) p.setY(i, p.getY(i) * .22); } g.index = P.index; g.setAttribute('position', p); g.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds(LEAVES, 77), 4)); g.instanceCount = LEAVES;
      const U = this.uLeaf = uniforms(LEAF_BOX); this.leaves = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: COMMON + `attribute vec4 seed; varying vec3 vC; uniform vec3 uSunC, uSkyC, uSunD; uniform float uK;
        void main(){
          float a = h1(seed.w * 91.), fall = .32 + .5 * seed.w, paper = step(.93, seed.w); vec3 p = wrapped(seed.xyz, vec3(uWindV.x, 0., uWindV.z) * (.55 + .7 * a) - vec3(0., uT * fall, 0.)); float up = p.y - uFloor, rest = smoothstep(.5, .0, up);
          p.xz += vec2(sin(uT * (1.1 + a) + seed.x * 40.), cos(uT * (.9 + a) + seed.z * 40.)) * .32 * (1. - rest);
          vec2 d = p.xz - uCar.xy; float along = dot(d, -uCarDir), side = abs(dot(d, vec2(uCarDir.y, -uCarDir.x))), push = uCar.w * exp(-side * side * .22) * smoothstep(-2.5, 1.5, along) * exp(-max(along, 0.) * .13); p.y += push * (.5 + 1.7 * a); p.xz += normalize(d + .001) * push * .9;
          float s = (.045 + .05 * a) * (1. + paper * 1.1), q = uT * (1.6 + 3. * a) * (1. - .9 * rest * (1. - push)) + seed.y * 30.; vec3 v = position * s; float c1 = cos(q), s1 = sin(q), c2 = cos(q * .7 + a * 6.), s2 = sin(q * .7 + a * 6.); v.yz = mat2(c1, s1, -s1, c1) * v.yz; v.xy = mat2(c2, s2, -s2, c2) * v.xy; vec3 n = vec3(0., 0., 1.); n.yz = mat2(c1, s1, -s1, c1) * n.yz; n.xy = mat2(c2, s2, -s2, c2) * n.xy;
          vec3 col = mix(mix(vec3(.30, .17, .05), vec3(.42, .29, .08), a), vec3(.16, .20, .05), step(.72, h1(seed.x * 53.))); col = mix(col, vec3(.72, .70, .64), paper); float l = dot(n, uSunD), lit = sunAt(p + vec3(0., .03, 0.));
          vC = col * (uSkyC + uSunC * lit * (max(l, 0.) * .32 + max(-l, 0.) * .24)); p.y += .02; gl_Position = projectionMatrix * viewMatrix * vec4(p + v * step(distance(p.xz, uEye.xz), uBox.x * .5), 1.);
        }`, fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.); }' })); this.leaves.name = 'leaves on the wind'; }
    { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(seeds(MOTES, 4211), 4));
      const U = this.uMote = { ...uniforms(MOTE_BOX), uPx: { value: 1 } }; this.motes = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: COMMON + `attribute vec4 seed; varying vec3 vC; uniform vec3 uSunC, uSunD; uniform float uK, uPx;
        void main(){
          vec3 p = wrapped(seed.xyz, vec3(uWindV.x, 0., uWindV.z) * .35 + vec3(0., uT * (seed.w - .35) * .16, 0.)); p += vec3(sin(uT * .5 + seed.x * 50.), sin(uT * .37 + seed.y * 50.), cos(uT * .43 + seed.z * 50.)) * .22;
          vec3 v = p - uEye; float d = length(v), mu = max(dot(v / d, uSunD), 0.), fade = smoothstep(.7, 2., d) * smoothstep(uBox.x * .5, uBox.x * .3, d); vec4 m = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = clamp((.008 + .012 * seed.w) * uPx / max(.3, -m.z), 1., 7.);
          vC = uSunC * uK * fade * sunAt(p) * (.05 + .95 * pow(mu, 3.)) * (.4 + .6 * seed.w);
        }`, fragmentShader: 'varying vec3 vC; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC * (1. - smoothstep(.2, 1., r)), 1.); }' })); this.motes.name = 'dust in the sun'; this.motes.renderOrder = 40; }
    for (const m of [this.leaves, this.motes]) { m.frustumCulled = false; m.visible = false; this.w.group.add(m); }
  }
  update(dt, on) {
    const w = this.w, a = w.a, sun = a.env.sun, map = sun.shadow.map?.depthTexture; if (!on || !map || map.compareFunction == null) { if (this.leaves) this.leaves.visible = this.motes.visible = false; return; } if (!this.leaves) this.make();
    const e = a.camera.position, f = w.focus(), g = w.groundAt(f.x, f.z), c = w.car, B = w.beam, wind = a.env.p.wind, ang = a.env.p.windAng || 0, wet = Math.min(1, a.weather.wet || 0); this.t = (this.t + dt) % 3600; const sp = (.4 + 3.2 * wind) * dt; this.go.x += Math.cos(ang) * sp; this.go.z += Math.sin(ang) * sp;
    if (Number.isFinite(g)) this.floor = this.floor === undefined || Math.abs(g - this.floor) > 4 ? g : this.floor + (g - this.floor) * Math.min(1, dt * 8); const fast = w.driving ? Math.min(1, Math.abs(c.speed) / 20) : 0;
    for (const [U, box] of [[this.uLeaf, LEAF_BOX], [this.uMote, MOTE_BOX]]) {
      U.uT.value = this.t; U.uEye.value.copy(e); U.uFloor.value = this.floor ?? 0; U.uWindV.value.set(wrapOffset(this.go.x, box[0] * 1000), 0, wrapOffset(this.go.z, box[2] * 1000)); U.uOff.value.set(wrapOffset(w.origin.x, box[0]), wrapOffset(w.origin.z, box[2])); U.uToSun.value.copy(sun.shadow.matrix); U.tSun.value = map; U.uCar.value.set(c.x - w.origin.x, c.z - w.origin.z, 0, fast); U.uCarDir.value.set(Math.sin(c.yaw), Math.cos(c.yaw)); U.uSunD.value.copy(a.env.lightDir); U.uSunC.value.copy(sun.color).multiplyScalar(sun.intensity); const k = a.env.day; U.uSkyC.value.setRGB(.05 + .42 * k, .06 + .46 * k, .08 + .52 * k);
    }
    this.uMote.uPx.value = a.renderer.domElement.height * (a.post?.scale || 1) / (2 * Math.tan(a.camera.fov * Math.PI / 360)); this.uMote.uK.value = B && a.post?.beam ? Math.min(1, B.density * 170) * .55 : 0;
    this.leaves.geometry.instanceCount = Math.round(LEAVES * (1 - .85 * wet) * (.35 + .65 * Math.min(1, wind * 1.6))); this.leaves.visible = true; this.motes.visible = this.uMote.uK.value > .02;
  }
  dispose() { for (const m of [this.leaves, this.motes]) if (m) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } this.leaves = this.motes = null; }
}
