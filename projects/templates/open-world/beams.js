import { practicalScatter } from '../../../src/core/atmosphere-profile.js';
// Light you can see in the air: the cone under every street lamp, and the headlights and tail lights of the traffic. Thicker in rain and mist, faint on a clear night.
// One shader for all of it: an instance is a cone (apex, direction, length, radius), and the light in it is added up along the line of sight, so its edge is soft and it is brightest near the lamp.
// air() and lampsOf() are pure (tools/beams-test.mjs).
import * as THREE from 'three';
import { LAMPS, headOf } from './lighting.js';
import { bodies } from './traffic-models.js';
import { LocalLights, streetEmitter, headEmitter } from '../../../src/core/local-lights.js';
export const CARS = 40, FAR = 230;
/* how much of the light the air catches. dark, wet 0..1; haze: 1 is ordinary air (climate.fog) */
export const air = practicalScatter;
/* the cones of a tile's lamps: [apex x, y, z, length, radius, power, white] */
export const lampsOf = lamps => lamps.map(l => { const L = LAMPS[l[4] || 0]; return [...headOf(l), L.head + .15, L.head * .62, L.power, L.white]; });
const VERT = `attribute vec3 aAt, aDir, aTone; attribute vec2 aSize; varying vec3 vP, vEye, vDir, vC; varying vec2 vS; varying float vK, vIn; uniform float uFar;
  void main(){ vec3 o = (modelMatrix * vec4(aAt, 1.)).xyz, up = abs(aDir.y) > .9 ? vec3(1., 0., 0.) : vec3(0., 1., 0.), u = normalize(cross(up, aDir)), v = cross(u, aDir);
    vec3 p = (u * position.x + v * position.z) * aSize.y * 1.04 + aDir * position.y * aSize.x; float d = distance(cameraPosition, o); vK = 1. - smoothstep(uFar * .6, uFar, d); if (vK <= 0.) p = vec3(0.);
    vP = p; vEye = cameraPosition - o; vDir = aDir; vS = aSize; vC = aTone; float s = dot(vEye, aDir); vIn = s > 0. && s < aSize.x && length(vEye - aDir * s) < aSize.y * 1.04 * s / aSize.x + .06 ? 1. : 0.; gl_Position = projectionMatrix * viewMatrix * vec4(o + p, 1.); }`;
const FRAG = `varying vec3 vP, vEye, vDir, vC; varying vec2 vS; varying float vK, vIn; uniform float uAir;
  void main(){ bool within = vIn > .5; if (gl_FrontFacing == within) discard; vec3 d = normalize(vP - vEye), p = within ? vEye : vP; float along = dot(d, vDir), side = sqrt(max(1. - along * along, .0004)), run = within ? distance(vP, vEye) : min(2.4 * vS.y / side, vS.x * 1.2), sum = 0., g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
    for (int i = 0; i < 9; i++) { vec3 q = p + d * run * (float(i) + g) / 9.; float s = dot(q, vDir); if (s <= 0. || s >= vS.x || q.y < vDir.y * s - .72) continue;   /* a headlight stops at the road */ float r = length(q - vDir * s) / (vS.y * s / vS.x + .05), e = max(0., 1. - r * r); sum += e * e * (1. - s / vS.x) / (.35 + s * .55); }
    gl_FragColor = vec4(vC * sum * run / 9. * uAir * vK * .11, 1.); }`;
export function coneGeometry() { const g = new THREE.InstancedBufferGeometry(), c = new THREE.CylinderGeometry(1, .02, 1, 14, 1).translate(0, .5, 0); g.index = c.index; g.setAttribute('position', c.attributes.position); return g; }
export const beamMaterial = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending, uniforms: { uAir: { value: 0 }, uFar: { value: FAR } }, vertexShader: VERT, fragmentShader: FRAG });
const attr = (g, name, n, size, dyn) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size); if (dyn) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a.array; };
const WARM = [1, .66, .33], COOL = [.86, .93, 1], HEAD = [1, .95, .84];
export function lampBeams(lamps, material) {
  const list = lampsOf(lamps), n = list.length, g = coneGeometry(), A = attr(g, 'aAt', n, 3), D = attr(g, 'aDir', n, 3), S = attr(g, 'aSize', n, 2), C = attr(g, 'aTone', n, 3), box = new THREE.Box3(), v = new THREE.Vector3();
  list.forEach(([x, y, z, len, r, power, white], i) => { A.set([x, y, z], i * 3); D.set([0, -1, 0], i * 3); S.set([len, r], i * 2); C.set(WARM.map((k, j) => (k + (COOL[j] - k) * white) * power), i * 3); box.expandByPoint(v.set(x, y, z)); });
  g.instanceCount = n; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 14; const m = new THREE.Mesh(g, material); m.renderOrder = 4; m.visible = false; m.name = 'lamp light in the air'; return m;
}
/* where the lamps of a vehicle sit: [half length, half the gap between them, height]; bodies: [name, width, height, length] */
export const lampsAt = vc => { const [, w, h, l] = bodies[vc] || bodies.sedan; return [l / 2 - .06, w / 2 - .24, Math.min(.95, .42 + h * .17)]; };
// Keep the real light budget fixed. Rank coming lamps before the car enters
// their range, but never tie a street lamp's identity to camera direction.
// Existing owners receive an eight-metre hysteresis advantage and retain
// their physical slot; a new owner eases in while the baked pool is present.
const smooth = x => { x=Math.max(0,Math.min(1,x));return x*x*(3-2*x); };
export const STREET_SCAN=90;
export function streetSlots(candidates,previous,count,focus,speed,yaw,dt) {
  const travel=Math.max(-34,Math.min(34,(Number(speed)||0)*.8)),sx=Math.sin(yaw||0)*travel,sz=Math.cos(yaw||0)*travel;
  const old=previous.filter(Boolean),same=(a,b)=>a?.t===b?.t&&a?.record===b?.record;
  const ranked=candidates.map(c=>{
    const distance=Math.hypot(c.x-focus.x,c.z-focus.z),future=Math.hypot(c.x-focus.x-sx,c.z-focus.z-sz),L=LAMPS[c.record[4]||0],incumbent=old.some(a=>same(a,c));
    return {c,distance,score:Math.min(distance,future+8)-(distance<L.head*2.25+4?8:0)-(incumbent?8:0)};
  }).filter(r=>r.distance<STREET_SCAN).sort((a,b)=>a.score-b.score||a.distance-b.distance).slice(0,count);
  const slots=Array(3).fill(null),chosen=new Set();
  const live=(r,prior)=>({...r.c,distance:r.distance,age:Math.min(1,(prior?.age||0)+Math.min(.10,Math.max(0,dt)))});
  for(let i=0;i<count;i++){const r=ranked.find(q=>same(previous[i],q.c));if(r){slots[i]=live(r,previous[i]);chosen.add(r);}}
  for(const r of ranked)if(!chosen.has(r)){const i=slots.findIndex((s,j)=>j<count&&!s);if(i>=0)slots[i]=live(r,null);}
  return slots;
}
export const streetGain = slot => smooth(slot.age/.22)*(1-smooth((slot.distance-34)/34));
export class Beams {
  constructor(world) {
    this.w = world; this.mat = beamMaterial(); this.shown = 0; this.g = new THREE.Group(); this.g.name = 'traffic lights at night'; const g = coneGeometry(); this.at = attr(g, 'aAt', CARS * 2+2, 3, true); this.dir = attr(g, 'aDir', CARS * 2+2, 3, true); const S = attr(g, 'aSize', CARS * 2+2, 2), C = attr(g, 'aTone', CARS * 2+2, 3); for (let i = 0; i < CARS * 2+2; i++) { S.set([15, 2.7], i * 2); C.set(HEAD.map(k => k * .9), i * 3); } this.cones = new THREE.Mesh(g, this.mat);
    const p = new THREE.BufferGeometry(); p.setAttribute('position', new THREE.BufferAttribute(this.pp = new Float32Array(CARS * 12), 3).setUsage(THREE.DynamicDrawUsage)); p.setAttribute('tone', new THREE.BufferAttribute(this.pt = new Float32Array(CARS * 16), 4).setUsage(THREE.DynamicDrawUsage));
    this.dots = new THREE.Points(p, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uNight: { value: 0 }, uPx: { value: 900 } }, vertexShader: 'attribute vec4 tone; varying vec3 vC; uniform float uPx; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; float s = uPx * .42 * abs(tone.w) / max(1., -p.z); gl_PointSize = clamp(s, 2., min(34., max(2., uPx * .020))); vC = tone.rgb * clamp(s / 2., .4, 1.); }', fragmentShader: 'varying vec3 vC; uniform float uNight; void main(){ float a = 1. - smoothstep(0., 1., length(gl_PointCoord - .5) * 2.); gl_FragColor = vec4(vC * (a * a * .08 + pow(a, 10.) * .94) * uNight, 1.); }' }));
    /* what the headlights put on the road: one soft long patch in front of each car */
    const q = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.pools = new THREE.InstancedMesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, blending: THREE.AdditiveBlending, uniforms: { uNight: this.dots.material.uniforms.uNight }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vUv; uniform float uNight; void main(){ float s = clamp(vUv.y, 0., 1.), x = abs(vUv.x - .5) * 2.; float w = mix(.32, 1., s), a = pow(max(0., 1. - x / w), 1.4) * smoothstep(0., .14, s) * pow(1. - s, 1.6); gl_FragColor = vec4(vec3(1., .94, .82) * a * .075 * uNight, 1.); }' }), CARS);
    for (const o of [this.cones, this.dots, this.pools]) { o.frustumCulled = false; o.renderOrder = 4; this.g.add(o); } this.g.visible = false; world.group.add(this.g); this.m = new THREE.Matrix4(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.p = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(5.6, 1, 15); this.near = []; this.physical=new THREE.Group();this.physical.name="Streamed physical lights";world.group.add(this.physical);this.local = new LocalLights(this.physical,6); this.streetPool=[]; this.streetRefresh=0;
  }
  lamps(t, lamps) { const m = lampBeams(lamps, this.mat); t.group.add(m); return m; }
  // All candidates are the actual generated light heads and live traffic relative
  // to the world origin. No real lights on far scenery; the baked map remains its LOD.
  localLights(night,traffic,dt=1/60){
    const w=this.w,O=w.origin,f=w.focus(),fine=!!w.a.graphicsFine?.()&&!!w.a.fine;
    const cx=f.x,cz=f.z,near=this.streetPool;
    if(this.streetRevision!==w.lampRevision||--this.streetRefresh<=0||Math.hypot(cx-(this.streetX??Infinity),cz-(this.streetZ??Infinity))>6){this.streetRevision=w.lampRevision;this.streetRefresh=8;this.streetX=cx;this.streetZ=cz;near.length=0;
      for(const t of w.tiles.values()){
        const records=t.lampPoints||t.street?.lamps;if(!records||t.group?.visible===false)continue;const ox=t.ox||0,oz=t.oz||0;
        if(Number.isFinite(w.T)&&(cx<ox-STREET_SCAN||cx>ox+w.T+STREET_SCAN||cz<oz-STREET_SCAN||cz>oz+w.T+STREET_SCAN))continue;
        for(const record of records){const [hx,hy,hz]=headOf(record),x=hx+ox,z=hz+oz,d=(x-cx)**2+(z-cz)**2;if(d<(STREET_SCAN+7)**2)near.push({x,y:hy,z,record,t});}
      }
    }
    const valid=near.filter(c=>c.t.group?.visible!==false&&(c.t.key==null||w.tiles.get(c.t.key)===c.t));
    const speed=w.driving?w.car?.speed||0:0,yaw=w.driving?w.car?.yaw:f.yaw;
    this.streetOwners=streetSlots(valid,this.streetOwners||[],fine?3:2,f,speed,yaw,dt);
    for(let i=0;i<3;i++){const a=this.streetOwners[i];if(!a){this.local.off(i);continue;}const L=LAMPS[a.record[4]||0],x=a.x-O.x,z=a.z-O.z;
      this.local.set(i,[x,a.y-.03,z],[x,a.y-L.head,z],streetEmitter(L.head,L.power,L.white),night*streetGain(a));}
    // Player beam follows the actual car heading + slope, including a stopped car.
    const car=w.car;let own=false;if(w.driving&&car?.root?.visible&&!car.off&&Number.isFinite(car.y)){
      const B=lampsAt(car.clsId),s=Math.sin(car.yaw),c=Math.cos(car.yaw),slope=Math.tan(car.pitch||0),x=car.x-O.x,z=car.z-O.z;
      const model=car.mesh?.userData?.model;car.mesh?.updateWorldMatrix(true,false);
      for(let i=0;i<2;i++){const side=(i?1:-1)*B[1],hx=x+s*B[0]+c*side,hz=z+c*B[0]-s*side,y=car.y+B[2]+slope*B[0];const anchor=model?.anchors?.[i===0?'headL':'headR'];
        if(anchor){const p=car.mesh.localToWorld(new THREE.Vector3(...anchor)),d=new THREE.Vector3(0,-.065,1).transformDirection(car.mesh.matrixWorld);p.addScaledVector(d,.10);this.local.set(3+i,p.toArray(),p.clone().addScaledVector(d,17).toArray(),headEmitter({player:true}),night);}
        else this.local.set(3+i,[hx,y,hz],[hx+s*17,y+17*(slope-.065),hz+c*17],headEmitter({player:true}),night);}own=true;
    }
    if(!own){this.local.off(3);this.local.off(4);}
    // A single direct low beam for the nearest oncoming/nearby active traffic;
    // remaining traffic uses the bounded optical dots/pools. Not another game light per actor.
    const a=traffic[0];if(a&&a.lampD<2500){const B=lampsAt(a.vc),g=a.lampG,s=Math.sin(a.yaw),c=Math.cos(a.yaw),x=a.x-O.x+s*B[0],z=a.z-O.z+c*B[0],y=(g?.y||0)+B[2]+(g?.t||0)*B[0];this.local.set(5,[x,y,z],[x+s*16,y+16*((g?.t||0)-.065),z+c*16],headEmitter(),night*(1-Math.max(0,Math.min(1,(Math.sqrt(a.lampD)-32)/18))));}else this.local.off(5);
    this.local.shadows({x:cx-O.x,y:(f.y??w.car?.y??0)+1.6,z:cz-O.z},fine&&night>.15);
  }
  update(px,dt=1/60) {
    const w = this.w, night = Math.min(1, Math.max(0, (w.dark - .5) * 3)), k = air(w.dark, w.climate.fog(), w.climate.wet || 0), on = night > .02 && !w.home && !w.indoors?.H && !w.storeActive && !w.god?.high; this.mat.uniforms.uAir.value = k; const volume = on && !!w.a.graphicsFine?.() && !!w.a.fine; for (const t of w.tiles.values()) if (t.beams) t.beams.visible = volume; this.cones.visible = volume; this.g.visible = on; const own=w.car;own?.mesh?.userData?.model?.setLamps(on&&w.driving&&!own.off,!!(w.driving&&own.aLong<-2),own.speed<-.5); if (!on) { this.local.off(); this.streetOwners=[];this.streetRefresh=0;return; }
    const U = this.dots.material.uniforms; U.uNight.value = night; U.uPx.value = px; const f = w.focus(), O = w.origin, L = this.near; L.length = 0;
    for (const a of w.sim.actors.values()) { if (a.kind !== 'car' || a.gone || a.dead || a.still || a.tier === 'far' || !a.x && !a.z) continue; const d = (a.x - f.x) ** 2 + (a.z - f.z) ** 2; if (d < 62500) { a.lampD = d; L.push(a); } } L.sort((a, b) => a.lampD - b.lampD); const n = this.shown = Math.min(CARS, L.length);
    for (let i = 0; i < n; i++) {
      const a = L[i], B = a.lampAt ||= lampsAt(a.vc), g = a.lampG ||= { x: 1e9, z: 0, y: 0, t: 0 }; if (Math.abs(a.x - g.x) + Math.abs(a.z - g.z) > .7) { const c = Math.sin(a.yaw), e = Math.cos(a.yaw), h = (x, z) => w.actorFloor(x, z, a); g.y = h(a.x, a.z); g.t = (h(a.x + c * 6, a.z + e * 6) - g.y) / 6; if (!Number.isFinite(g.y)) g.y = 0; if (!Number.isFinite(g.t) || Math.abs(g.t) > .4) g.t = 0; g.x = a.x; g.z = a.z; }
      const s = Math.sin(a.yaw), c = Math.cos(a.yaw), x = a.x - O.x, z = a.z - O.z, slow = a.v < 1 || a.stop, dy = g.t - .035, len = Math.hypot(1, dy);
      for (const e of [0, 1]) { const o = (e ? 1 : -1) * B[1], j = i * 2 + e, hx = x + s * B[0] + c * o, hz = z + c * B[0] - s * o; this.at.set([hx, g.y + B[2] + g.t * B[0], hz], j * 3); this.dir.set([s / len, dy / len, c / len], j * 3); this.pp.set([hx + s * .06, g.y + B[2] + g.t * B[0], hz + c * .06, x - s * (B[0] + .06) + c * o, g.y + B[2] + .12 - g.t * B[0], z - c * (B[0] + .06) - s * o], j * 6);
        const front = Math.max(0, ((this.eye?.x ?? 0) - hx) * s + ((this.eye?.z ?? 0) - hz) * c) > 0 ? 1 : 0, r = slow ? 1.05 : .48; this.pt.set([front, front * .95, front * .86, .62, (1 - front) * r, (1 - front) * r * .07, (1 - front) * r * .04, slow ? .46 : .34], j * 8); }
      this.e.set(Math.atan(g.t), a.yaw + Math.PI, 0); this.q.setFromEuler(this.e); this.p.set(x + s * (B[0] + 7.4), g.y + .07 + g.t * (B[0] + 7.4), z + c * (B[0] + 7.4)); this.pools.setMatrixAt(i, this.m.compose(this.p, this.q, this.s));
    }
    this.localLights(night,L,dt); const G = this.cones.geometry; let count=n*2; if(volume&&w.driving){for(const i of [3,4]){const light=this.local.lights[i];if(light.intensity<=0)continue;this.at.set(light.position.toArray(),count*3);this.dir.set(new THREE.Vector3().subVectors(light.target.position,light.position).normalize().toArray(),count*3);count++;}} G.instanceCount = count; G.attributes.aAt.needsUpdate = G.attributes.aDir.needsUpdate = true; const P = this.dots.geometry; P.setDrawRange(0, n * 4); P.attributes.position.needsUpdate = P.attributes.tone.needsUpdate = true; this.pools.count = n; this.pools.instanceMatrix.needsUpdate = true;
  }
}
