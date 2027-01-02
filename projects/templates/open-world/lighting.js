// Street lighting for the streamed world: where the lamps stand, what they look like, and the light they put on the ground.
// Three kinds, as on real roads: tall bright white masts on highways, warm sodium arms on main roads, short warm posts on streets.
import * as THREE from 'three';
import { kit } from './stalls.js';

// head: metres above the ground; arm: how far it reaches over the road; gap: metres between lamps; reach: radius of the light on the ground; power: 0..1; white: 0 warm, 1 cool white
export const LAMPS = [
  { id: 'street', head: 5.6, arm: 1.1, gap: 30, reach: 19, power: .8, white: 0 },
  { id: 'main', head: 8.4, arm: 2.3, gap: 32, reach: 27, power: 1, white: .15 },
  { id: 'highway', head: 12.6, arm: 3.1, gap: 40, reach: 40, power: 1.25, white: .8 }
];
export const lampKind = c => /^(motorway|trunk)/.test(c) ? 2 : /^(primary|secondary)/.test(c) ? 1 : 0;
/* Head positions of a lamp record [x, y, z, yaw, kind]; yaw points from the post toward the road. */
export const headOf = ([x, y, z, yaw = 0, k = 0]) => { const L = LAMPS[k]; return [x + Math.sin(yaw) * L.arm, y + L.head, z + Math.cos(yaw) * L.arm]; };

const geos = [];
export function lampGeometry(k) {
  if (geos[k]) return geos[k]; const L = LAMPS[k], b = kit(), post = k === 2 ? 0x8d9194 : k === 1 ? 0x5d6266 : 0x34383b, r = k === 2 ? .13 : k === 1 ? .095 : .07;
  b.cyl(0, .35, 0, r * 1.7, .7, post); b.cyl(0, L.head * .5, 0, r, L.head, post, 0, 8);
  const n = 4; for (let i = 0; i < n; i++) { const u = (i + .5) / n; b.box(0, L.head - .05 + .28 * Math.sin(u * 1.5), L.arm * u, r * 1.15, r * 1.15, L.arm / n + .05, post, -.12 * Math.cos(u * 1.5)); }
  b.box(0, L.head + .2, L.arm + .12, .34 + k * .06, .13, .78 + k * .12, k ? 0x9a9fa3 : 0x2b2e31); b.box(0, L.head + .125, L.arm + .12, .25 + k * .06, .03, .62 + k * .12, 0xfff3d8);
  if (!k) b.box(0, .9, 0, .2, .3, .2, 0x2b2e31);
  return geos[k] = b.done();
}
export const lampMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .35 });

/* Light on the ground from every lamp of a tile, one texel per 2 m: red holds the warm light, green the white light, blue what spills out of open shops. The tile materials read it, so a whole city is lit for one texture lookup. */
export function lampMap(...args) { const g=lampMapSteps(...args);let r;while(!(r=g.next()).done){}return r.value; }
/* Complete the identical irradiance map off to the side before publishing it. */
export function* lampMapSteps(lamps, size = 1000, shops = [], facades = []) {
  const n = 500, k = n / size, f = new Float32Array(n * n * 2), d = new Uint8Array(n * n * 4);
  let work=0;for (const l of lamps) {
    if(++work%4===0)yield;
    const L = LAMPS[l[4] || 0], [x, , z] = headOf(l), R = L.reach, i1 = Math.min(n - 1, Math.ceil((x + R) * k)), j1 = Math.min(n - 1, Math.ceil((z + R) * k));
    for (let j = Math.max(0, Math.floor((z - R) * k)); j <= j1; j++) for (let i = Math.max(0, Math.floor((x - R) * k)); i <= i1; i++) {
      const e = ((i + .5) / k - x) ** 2 + ((j + .5) / k - z) ** 2, q = e / (R * R); if (q >= 1) continue;
      const v = L.power * (1 - q) ** 2 / (1 + e / (L.head * L.head * 1.6)), p = (j * n + i) * 2; f[p] += v * (1 - L.white); f[p + 1] += v * L.white;
    }
  }
  // Wall-mounted lamps illuminate street-facing surfaces, not the entire
  // building. Their fixed nightly exterior spill is independent of shop hours.
  for(const {x,z,nx,nz,white,reach:R,power} of facades){if(++work%4===0)yield;
    for(let j=Math.max(0,Math.floor((z-R)*k));j<=Math.min(n-1,Math.ceil((z+R)*k));j++)for(let i=Math.max(0,Math.floor((x-R)*k));i<=Math.min(n-1,Math.ceil((x+R)*k));i++){const dx=(i+.5)/k-x,dz=(j+.5)/k-z,q=(dx*dx+dz*dz)/(R*R),out=dx*nx+dz*nz;if(q>=1||out<-.85)continue;const v=power*(1-q)**2*(.75+.25*Math.max(0,out)/R),p=(j*n+i)*2;f[p]+=v*(1-white);f[p+1]+=v*white;}
  }
  for (let i=0;i<n*n;i++) {
    if(i && i%4096===0)yield;
    const warm=f[i*2],white=f[i*2+1];
    // A zero irradiance produces an exact zero byte; the zero-filled map
    // already has that value, so skip the expensive exponential.
    if(warm)d[i*4]=255*(1-Math.exp(-warm*1.25));
    if(white)d[i*4+1]=255*(1-Math.exp(-white*1.25));
  }
  const t = new THREE.DataTexture(d, n, n); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; if(shops?.length)yield* shopLampMapSteps(t, shops, size); else t.needsUpdate=true; return t;
}

/* Building-detail workers can finish after a tile's road lamps. Rebuild just
   their blue channel; the already-installed street irradiance never turns off. */
export function shopLampMap(...args) { const g=shopLampMapSteps(...args);let r;while(!(r=g.next()).done){}return r.value; }
export function* shopLampMapSteps(tex, shops = [], size = 1000) {
  const { data:d,width:n }=tex.image,k=n/size,s=new Float32Array(n*n),blue=new Uint8Array(n*n);
  let work=0;
  for (const [x,z] of shops) {if(++work%32===0)yield;for (let j=Math.max(0,Math.floor((z-6)*k));j<=Math.min(n-1,Math.ceil((z+6)*k));j++) for(let i=Math.max(0,Math.floor((x-6)*k));i<=Math.min(n-1,Math.ceil((x+6)*k));i++){
    const q=(((i+.5)/k-x)**2+((j+.5)/k-z)**2)/36;if(q<1)s[j*n+i]+=.5*(1-q)**3;
  }}
  for(let i=0;i<n*n;i++){if(i && i%4096===0)yield;if(s[i])blue[i]=255*(1-Math.exp(-s[i]));}
  // Keep the previous blue channel visible throughout the job. This final
  // inexpensive copy and one version bump publish all pixels together.
  for(let i=0;i<n*n;i++)d[i*4+2]=blue[i];tex.needsUpdate=true;return tex;
}

/* Fires and standing lamps, put into the light map of a tile afterwards. list: [x, z, reach, power] in tile metres */
export const HEARTHS = { firedrum: [6.5, .75, .95], 'NIGHT19-caged-floor-lantern-large': [8, .85, 1.35], '13-pleated-floor-lamp': [6.5, .8, 1.3], 'EV02-blockday-outdoor-street-stage': [11, 1, 2.6] };
export function hearths(tex, list, size = 1000) {
  const { data: d, width: n } = tex.image, k = n / size; for (const [x, z, R, v] of list) for (let j = Math.max(0, Math.floor((z - R) * k)); j <= Math.min(n - 1, Math.ceil((z + R) * k)); j++) for (let i = Math.max(0, Math.floor((x - R) * k)); i <= Math.min(n - 1, Math.ceil((x + R) * k)); i++) { const q = (((i + .5) / k - x) ** 2 + ((j + .5) / k - z) ** 2) / (R * R); if (q >= 1) continue; const p = (j * n + i) * 4; d[p] = 255 - (255 - d[p]) * (1 - v * (1 - q) ** 2); } tex.needsUpdate = true; return tex;
}
/* The bulbs: optical glow only, independent of the ground-light map. Retain a tiny distant point, but limit close-up glare and peak radiance before bloom (including on direct-render tiers). */
export function bulbCloud(lamps, material) {
  const pos = new Float32Array(lamps.length * 3), tone = new Float32Array(lamps.length * 2);
  lamps.forEach((l, i) => { pos.set(headOf(l), i * 3); tone[i * 2] = LAMPS[l[4] || 0].white; tone[i * 2 + 1] = 1 + (l[4] || 0) * .55; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('tone', new THREE.BufferAttribute(tone, 2)); return new THREE.Points(g, material);
}
export const bulbMaterial = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uNight: { value: 0 }, uPx: { value: 900 } },
  vertexShader: 'uniform float uPx; attribute vec2 tone; varying float vK; varying vec3 vC; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; float s = uPx * .45 * tone.y / max(1., -p.z); vK = clamp(s / 2.2, .6, 1.) * exp(p.z * .0002); vC = mix(vec3(1., .68, .34), vec3(.92, .95, 1.), tone.x); gl_PointSize = clamp(s, 2.2, min(42., max(2.2, uPx * .025))); }',
  fragmentShader: 'uniform float uNight; varying float vK; varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = 1. - smoothstep(0., 1., d); gl_FragColor = vec4(vC * (a * a * .08 + pow(a, 11.) * .94) * uNight * vK, 1.); }' });
