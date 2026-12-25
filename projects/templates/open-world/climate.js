// The weather of the streamed world. Every region has its own habits: Highveld afternoons build into thunderstorms, the Cape gets wind and slow grey fronts, Durban is humid with quick showers,
// the Karoo hardly ever sees rain. forecast() is pure and seeded, so a day has the same weather for everyone and node can test it. Core's weather.js owns the falling rain, wetness and rain sound;
// this file decides when it rains and adds what a storm brings: a dark sky, lightning and thunder, spray behind cars and umbrellas on the pavement. It is invented weather, not a live report.
import { Dust } from './dust.js';
import * as THREE from 'three';
import { h1 } from './stalls.js';

export const STATES = {
  fair: { cloud: .30, rain: 0, wind: .3, haze: 1 }, fine: { cloud: .46, rain: 0, wind: .4, haze: 1 }, windy: { cloud: .36, rain: 0, wind: .95, haze: .85 }, grey: { cloud: .78, rain: 0, wind: .4, haze: 1.7 },
  shower: { cloud: .80, rain: .42, wind: .5, haze: 2.1 }, rain: { cloud: .92, rain: .7, wind: .6, haze: 2.8 }, storm: { cloud: 1, rain: 1, wind: .9, haze: 3 }
};
export const LABEL = { fair: 'Clear', fine: 'Some cloud', windy: 'Windy', grey: 'Overcast', shower: 'Showers', rain: 'Rain', storm: 'Thunderstorm' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), seedOf = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);
/* biome (identity.js trees key), whole days since the start, hour 0..24 → a STATES key. The first day is fair everywhere. */
export function forecast(biome, day, hour) {
  if (day < 1) return hour > 11 && hour < 18.5 ? 'fine' : 'fair'; const s = seedOf(biome), r = h1(day, s, 1), slot = Math.floor(hour / 3), q = h1(day * 8 + slot, s, 2);
  if (biome === 'highveld' || biome === 'bushveld') { const wet = r < (biome === 'highveld' ? .5 : .34), t0 = 14 + 2.5 * h1(day, s, 3), t1 = t0 + 1.2 + 1.8 * h1(day, s, 4); if (wet) { if (hour > t0 && hour < t1) return 'storm'; if (hour > t1 && hour < t1 + .8) return 'shower'; if (hour > t0 - 1.6 && hour < t1 + 2) return 'grey'; } return hour > 11 && hour < 19 ? 'fine' : 'fair'; }
  if (biome === 'coast') return q < .16 ? 'shower' : r < .16 && q < .5 ? 'rain' : r < .1 && hour > 16 && hour < 20 ? 'storm' : q < .45 ? 'grey' : 'fine';
  if (biome === 'karoo') return r < .07 && hour > 15 && hour < 17.5 ? 'storm' : q < .2 ? 'windy' : 'fair';
  return r < .2 ? (q < .5 ? 'rain' : q < .75 ? 'shower' : 'grey') : r < .55 ? (q < .6 ? 'windy' : 'fine') : q < .5 ? 'fair' : 'fine';   // the Cape
}

export class Climate {
  constructor(world) { this.w = world; this.on = true; this.forced = null; this.days = 0; this.lastH = null; this.now = { ...STATES.fine }; this.state = 'fine'; this.t = 0; this.next = 6; this.flash = 0; this.held = false; this.wet = 0; this.calm = matchMedia?.('(prefers-reduced-motion: reduce)').matches; }
  biome() { return this.w.look?.trees || 'cape'; }
  set(state) { if (state === 'auto') { this.forced = null; this.held = false; return true; } if (!STATES[state]) return false; this.forced = state; this.held = false; this.quick = 5; return true; }
  get storm() { return this.now.rain > .82 ? clamp((this.now.rain - .82) / .12, 0, 1) : 0; }
  update(dt) {
    const w = this.w, a = w.a, E = a.env, hour = E.p.time; if (this.lastH != null && hour < this.lastH - 12) this.days++; this.lastH = hour;
    const own = w.summit.ownsSky || w.ranger.ownsSky; if (own) { this.last = null; } else {
      // someone set the sky by hand (a command, a level): leave it alone until told otherwise
      if (this.last != null && (Math.abs(E.p.cloud - this.last) > .02 || Math.abs(a.weather.target - this.lastRain) > .02)) this.held = true;
      this.state = this.forced || (this.on ? forecast(this.biome(), this.days, hour) : 'fine'); const S = STATES[this.state], N = this.now, k = 1 - Math.exp(-dt * (this.quick > 0 ? 1.2 : w.dayRate ? .035 : .06)); if (this.quick > 0) this.quick -= dt; for (const q in N) N[q] += (S[q] - N[q]) * k;
      if ((this.t += dt) > .5 && !this.held) { this.t = 0; const rain = N.rain > .06 ? Math.round(N.rain * 50) / 50 : 0; if (Math.abs(E.p.cloud - N.cloud) > .012 || Math.abs(E.p.wind - N.wind) > .03 || this.last == null) E.set({ cloud: N.cloud, wind: N.wind }); a.weather.set(rain); this.last = E.p.cloud; this.lastRain = rain; this.darken(clamp((N.rain - .6) / .35, 0, 1)); }
    }
    if ((own || this.held) && E.gloom) this.darken(0);
    if (!w.a.camera) return; a.weather.update(dt, a.camera);   // Core's own loop does not step the weather while this world runs
    const wet = this.wet = a.weather.wet; w.gripMul = 1 - .26 * wet; if (this.quick > 0 && a.weather.target > .3) a.weather.wet = Math.min(1, a.weather.wet + dt * .25);
    WET.uWet.value = wet; WET.uRain.value = a.weather.rain; WET.uClock.value = (WET.uClock.value + dt) % 1000;
    this.lightning(dt); this.spray(dt); (this.dust ||= new Dust(w)).update(dt); this.umbrellas(dt);
  }
  /* a storm takes the light out of the day, and the town answers by switching its lamps on */
  darken(g) { const E = this.w.a.env; if (Math.abs(g - (E.gloom || 0)) < .03 && (g || !E.gloom)) return; E.gloom = g; E.set({}); this.w.nightfall(); }
  fog() { return this.held || this.w.summit.ownsSky || this.w.ranger.ownsSky ? 1 : this.now.haze; }
  // ---------- lightning: a bolt a few kilometres off, a soft flash, and thunder when the sound gets here ----------
  lightning(dt) {
    const a = this.w.a, s = this.storm; if (this.bolt) { this.life -= dt; const k = Math.max(0, this.life / .28); this.bolt.material.opacity = k * (this.life > .16 || this.life < .1 ? 1 : .35); if (this.life <= 0) this.bolt.visible = false; }
    if (this.flash > 0) { this.flash = Math.max(0, this.flash - dt * 3.2); a.env.hemi.intensity = this.hemi + this.flash * (this.calm ? .25 : 1.5); if (!this.flash) a.env.hemi.intensity = this.hemi; }
    if (s < .3 || this.flash > 0) return; if ((this.next -= dt) > 0) return; this.next = 5 + Math.random() * 11 / s; const c = a.camera, yaw = Math.random() * 6.283, far = 900 + Math.random() * 2300; this.strike(c.position.x + Math.sin(yaw) * far, c.position.z + Math.cos(yaw) * far, far); this.hemi = a.env.hemi.intensity; this.flash = clamp(1.3 - far / 3600, .35, 1); setTimeout(() => this.thunder(far), Math.min(9000, far / 343 * 1000));
  }
  strike(x, z, far) {
    const p = [], seg = (x0, y0, z0, x1, y1, z1, r) => { const dx = this.w.a.camera.position.z - z0, dz = x0 - this.w.a.camera.position.x, l = Math.hypot(dx, dz) || 1, ox = dx / l * r, oz = dz / l * r; p.push(x0 - ox, y0, z0 - oz, x0 + ox, y0, z0 + oz, x1 + ox, y1, z1 + oz, x0 - ox, y0, z0 - oz, x1 + ox, y1, z1 + oz, x1 - ox, y1, z1 - oz); }, w = far * .0022;
    const run = (X, Y, Z, end, r, deep) => { while (Y > end) { const nx = X + (Math.random() - .5) * 90, ny = Y - 28 - Math.random() * 46, nz = Z + (Math.random() - .5) * 90; seg(X, Y, Z, nx, ny, nz, r); X = nx; Y = ny; Z = nz; if (deep && Math.random() < .2) run(X, Y, Z, Math.max(end, Y - 240), r * .4, 0); } }; const k = this.w.walker, low = this.w.groundAt(k.x, k.z); run(x, low + 1000, z, low - 60, w, 1);   // from the ground you stand on: the Highveld is 1700 m up
    if (!this.bolt) { this.bolt = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xdfe6ff, transparent: true, side: THREE.DoubleSide, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); this.bolt.frustumCulled = false; this.bolt.renderOrder = 120; this.w.a.scene.add(this.bolt); } this.bolt.geometry.dispose(); this.bolt.geometry = new THREE.BufferGeometry(); this.bolt.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); this.bolt.visible = true; this.life = .28;
  }
  thunder(far) {
    const fx = this.w.a.fx, c = fx?.audio; if (!c || c.state !== 'running' || !this.w.active) return; const T = 4.5 + far / 900, n = Math.floor(c.sampleRate * T), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let v = 0; const near = clamp(1.25 - far / 2600, .15, 1), rolls = [0, .35 + Math.random() * .4, 1.1 + Math.random(), 2.2 + Math.random()];
    for (let i = 0; i < n; i++) { const t = i / c.sampleRate; let e = 0; for (const [k, r] of rolls.entries()) if (t > r) e += Math.exp(-(t - r) * (1.1 + k * .15)) * (1 - Math.exp(-(t - r) * (k ? 9 : 60 * near))) / (1 + k * .5); v += (Math.random() * 2 - 1 - v) * .055; d[i] = (v * 4.2 + (t < .22 ? (Math.random() * 2 - 1) * .35 * near * Math.exp(-t * 16) : 0)) * e; }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = 180 + 1500 * near * near; g.gain.value = .22 + .4 * near; s.connect(f); f.connect(g); g.connect(fx.out); s.start(); s.onended = () => { g.disconnect(); f.disconnect(); };
  }
  // ---------- water thrown up by tyres ----------
  spray(dt) {
    const w = this.w, N = 220; if (this.wet < .12 && !this.mist) return; if (!this.mist) { const g = new THREE.BufferGeometry(); this.P = Array.from({ length: N }, () => ({ l: 0 })); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('k', new THREE.BufferAttribute(new Float32Array(N * 2), 2)); this.mistU = { uPx: { value: 700 }, uDay: { value: 1 } }; this.mist = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.mistU, vertexShader: 'attribute vec2 k; uniform float uPx; varying float vA; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vA = k.x; gl_Position = projectionMatrix * p; gl_PointSize = clamp(uPx * k.y / max(.5, -p.z), 0., 170.); }', fragmentShader: 'uniform float uDay; varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.16 + .56 * uDay), smoothstep(1., .1, d) * vA); }' })); this.mist.frustumCulled = false; w.a.scene.add(this.mist); this.i = 0; }
    const ox = w.origin.x, oz = w.origin.z, emit = (x, y, z, yaw, v, W, L) => { for (const s of [-1, 1]) { const p = this.P[this.i = (this.i + 1) % N], c = Math.cos(yaw), q = Math.sin(yaw); p.x = x + c * W * s - q * L; p.z = z - q * W * s - c * L; p.y = y + .15; p.vx = q * v * .35 + (Math.random() - .5) * 1.3 + c * s * .8; p.vz = c * v * .35 + (Math.random() - .5) * 1.3 - q * s * .8; p.vy = .8 + Math.min(2.4, v * .09); p.l = p.T = .55 + Math.random() * .4; p.a = Math.min(.3, v * .012) * this.wet; } };
    if (this.wet > .12) { const c = w.car; if (w.driving && Math.abs(c.speed) > 5) emit(c.x, c.y, c.z, c.yaw, Math.abs(c.speed), .72, 1.5); let n = 0; for (const a of w.sim.actors.values()) if (a.kind === 'car' && a.tier === 'near' && (a.v ?? a.speed ?? 0) > 5 && n++ < 6 && Math.random() < .5) emit(a.x, w.groundAt(a.x, a.z), a.z, a.yaw, Math.min(16, a.v ?? a.speed), .72, 1.7); }
    const P = this.mist.geometry.attributes.position, K = this.mist.geometry.attributes.k; let live = 0; this.P.forEach((p, i) => { if (p.l > 0) { p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= 3.2 * dt; live++; const u = Math.max(0, p.l / p.T); P.setXYZ(i, p.x - ox, p.y, p.z - oz); K.setXY(i, p.a * u, .5 + 1.5 * (1 - u)); } else K.setXY(i, 0, 0); }); P.needsUpdate = K.needsUpdate = true; this.mist.visible = live > 0; this.mistU.uDay.value = w.a.env.day; this.mistU.uPx.value = w.a.renderer.domElement.height;
  }
  // ---------- umbrellas ----------
  umbrellas() {
    const w = this.w, up = clamp((w.a.weather.rain - .12) * 5, 0, 1); if (up <= 0) { if (this.brolly) this.brolly.visible = false; return; }
    if (!this.brolly) { const n = 8, p = [], ix = [], R = .56; p.push(0, .24, 0); for (let i = 0; i < n; i++) { const a = i / n * 6.283; p.push(Math.sin(a) * R * .6, .17, Math.cos(a) * R * .6); } for (let i = 0; i < n; i++) { const a = i / n * 6.283; p.push(Math.sin(a) * R, 0, Math.cos(a) * R); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; ix.push(0, 1 + i, 1 + j, 1 + i, 1 + n + i, 1 + n + j, 1 + i, 1 + n + j, 1 + j); } const s = p.length / 3; p.push(-.012, -1.12, 0, .012, -1.12, 0, .012, .28, 0, -.012, .28, 0); ix.push(s, s + 1, s + 2, s, s + 2, s + 3); const g0 = new THREE.BufferGeometry(); g0.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g0.setIndex(ix); const g = g0.toNonIndexed(); g.computeVertexNormals(); this.brolly = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .5 }), 70); this.brolly.frustumCulled = false; this.brolly.castShadow = true; w.a.scene.add(this.brolly); this.M = new THREE.Matrix4(); this.C = new THREE.Color(); }
    let n = 0; const f = w.focus(), INK = [0x1b1d20, 0x1b1d20, 0x23324a, 0x7e2320, 0x2f5a44, 0xd9b23c, 0x6b6e72]; for (const a of w.sim.actors.values()) { if (n >= 70) break; if (a.kind !== 'ped' || a.dead || a.tier === 'far' || Math.abs(a.x - f.x) > 90 || Math.abs(a.z - f.z) > 90) continue; const r = (a.seed % 997) / 997; if (r > .62) continue; const y = (a.y ?? w.groundAt(a.x, a.z)) + (a.still?.pose === 'sit' ? 1.52 : 1.98); this.M.makeRotationY(a.yaw).scale(new THREE.Vector3(up, 1, up)).setPosition(a.x - w.origin.x + Math.cos(a.yaw) * .25 + Math.sin(a.yaw) * .05, y, a.z - w.origin.z - Math.sin(a.yaw) * .25 + Math.cos(a.yaw) * .05); this.brolly.setMatrixAt(n, this.M); this.brolly.setColorAt(n++, this.C.setHex(INK[a.seed % 7])); }
    this.brolly.count = n; this.brolly.visible = n > 0; this.brolly.instanceMatrix.needsUpdate = true; if (this.brolly.instanceColor) this.brolly.instanceColor.needsUpdate = true;
  }
  leave() { const a = this.w.a; this.dust?.leave(); if (this.w.flair) { this.w.flair.leave(); this.w.flair = null; } a.weather.set(0); a.weather.wet = 0; WET.uWet.value = WET.uRain.value = 0; this.w.gripMul = 1; for (const k of ['bolt', 'mist', 'brolly']) if (this[k]) { this[k].removeFromParent(); this[k].geometry.dispose(); this[k].material.dispose(); this[k] = null; } }
}
/* shared by every road, ground and wall material (buildings.js) */
export const WET = { uWet: { value: 0 }, uRain: { value: 0 }, uClock: { value: 0 } };
/* after the roughness is known: film of water, puddles in the hollows, rings where drops land, and street lamps drawn out in the reflection */
export const wetSurface = `
  if(uWet>.01){
    float flatUp=smoothstep(.72,.97,vWN.y);
    if(flatUp>.0){
      vec2 wp=vLocal.xz; float low=texture2D(uGrain,wp*.0105,1.6).r*.72+texture2D(uGrain,wp*.036+.3,1.2).r*.28;
      float dist=length(vWP-cameraPosition), soft=.03+.10*smoothstep(12.,80.,dist); float pool=smoothstep(.585-.10*uWet-soft,.605-.10*uWet+soft,low)*(1.-.45*smoothstep(30.,140.,dist))*flatUp*smoothstep(.25,.8,uWet)*WETHARD;
      float film=uWet*flatUp*WETHARD;
      diffuseColor.rgb*=1.-.46*film-.18*pool;
      roughnessFactor=mix(mix(roughnessFactor,.34,film),.045,pool);
      wetPool=pool; wetFilm=film;
    } else diffuseColor.rgb*=1.-.18*uWet;
  }
`;
export const wetNormal = `
  if(wetPool>.01){
    vec3 flatN=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); vec2 dr=vec2(0.);
    if(uRain>.05){ float nearR=1.-smoothstep(10.,34.,length(vWP-cameraPosition)); for(int i=0;i<2;i++){ vec2 q=vLocal.xz*(i==0?2.6:3.7)+float(i)*17.3, c=floor(q), o=fract(q)-.5; float h=fract(sin(dot(c,vec2(12.98,78.23)))*43758.5), t=fract(uClock*1.15+h), r=length(o+vec2(h-.5,fract(h*7.)-.5)*.4)+1e-4; dr+=o/r*sin((r-t*.5)*46.)*exp(-abs(r-t*.5)*26.)*(1.-t)*uRain*nearR; } }
    normal=normalize(mix(normal,normalize(flatN+(viewMatrix*vec4(dr.x,0.,dr.y,0.)).xyz*.42),wetPool));
  }
`;
export const wetLamps = `
  if(uNight>.01 && wetFilm>.01){
    vec3 rv=reflect(normalize(vWP-cameraPosition),normalize(vec3(0.,1.,0.)+(texture2D(uGrain,vLocal.xz*1.7).r-.5)*vec3(.05,0.,.05)*(1.-wetPool))); float fr=.05+.95*pow(1.-clamp(rv.y,0.,1.),4.); vec3 hitL=vec3(0.); vec2 run=rv.xz/max(rv.y,.045); float far=length(run), lod=clamp(log2(max(1.,far*.45)),0.,2.);
    // the reflected ray crosses shop windows, then street lamps (5.6 to 8.4 m), then highway masts (12.6 m): samples close enough together to smear each lamp into one streak, not a row of copies
    float up=5.1; for(int i=0;i<6;i++){ hitL.r+=smoothstep(.40,.72,textureLod(uLamp,(vLocal.xz+run*up)/1000.,lod).r)*.42; up*=1.13; }
    hitL.g=smoothstep(.40,.74,textureLod(uLamp,(vLocal.xz+run*11.8)/1000.,lod).g)+smoothstep(.40,.74,textureLod(uLamp,(vLocal.xz+run*13.4)/1000.,lod).g); hitL.b=textureLod(uLamp,(vLocal.xz+run*1.3)/1000.,lod).b+textureLod(uLamp,(vLocal.xz+run*2.2)/1000.,lod).b;
    totalEmissiveRadiance+=(vec3(1.,.60,.26)*hitL.r+vec3(.84,.92,1.)*hitL.g+vec3(1.,.74,.44)*hitL.b)*1.7*fr*uNight*mix(.6*wetFilm,1.,wetPool);
  }
`;
