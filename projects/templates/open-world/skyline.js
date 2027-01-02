// The city beyond the streamed tiles: every building with real volume as one turned box in its own wall and roof colour, drawn in a single instanced call.
// 16 bytes each, written by tools/world/blocks.mjs, sorted by tile: x, z (m), ground (dm), height (dm) as int16; width, depth (half metres), turn (1/255 of half a turn), kind; wall rgb, roof (index).
// A tile whose own buildings are on screen is left out; the list is only rebuilt when that set changes.
import * as THREE from 'three';
import {makeForeshoreCrown,hasForeshoreRecord} from './foreshore-crown.js';
import {NIGHT_OCCUPANCY_GLSL} from './night-cycle.js';
import { PHOTO_SURFACE } from '../../../src/core/photographic.js';
import { GROUND, AIR, FIELD_GLSL, gateSun } from './ground.js';
export const BYTES = 16, ROOFS = [0x8a5a44, 0x9a4f38, 0x6e6f70, 0x8d8b86, 0xb4b1a8, 0x5b5f63, 0xa39a88, 0x7a6a58], KINDS = { house: 0, block: 1, tower: 2, shed: 3 };
/* a box with a ridge that stays flat unless the building is a house: `position.y` 0..1 is the wall, 2 marks the ridge */
function box() {
  const q = [], face = (...v) => { for (const i of [0, 1, 2, 0, 2, 3]) q.push(...v[i]); }, tri = (...v) => { for (const p of v) q.push(...p); }, h = .5;
  face([-h, 0, h], [h, 0, h], [h, 1, h], [-h, 1, h]); face([h, 0, -h], [-h, 0, -h], [-h, 1, -h], [h, 1, -h]); face([h, 0, h], [h, 0, -h], [h, 1, -h], [h, 1, h]); face([-h, 0, -h], [-h, 0, h], [-h, 1, h], [-h, 1, -h]);
  face([-h, 1, h], [h, 1, h], [h, 2, 0], [-h, 2, 0]); face([h, 1, -h], [-h, 1, -h], [-h, 2, 0], [h, 2, 0]); tri([h, 1, h], [h, 1, -h], [h, 2, 0]); tri([-h, 1, -h], [-h, 1, h], [-h, 2, 0]);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.computeVertexNormals(); return g;
}
// Only replace a packed proxy with the complete, opaque detailed mesh. Keep
// partial construction hidden in proxy-covered tiles, not in unmapped tiles.
export const detailedBuildingsVisible = (t, blocks) =>
  t.lod !== 'far' && (!blocks?.tileKeys.has(t.key)||(!!t.lod&&(t.shellReady||t.state==='ready')));
const SECTOR = 4;   // km: the city is cut into squares, so the part behind you is not drawn, and a street that loads only rewrites its own square
export class Blocks {
  constructor(buffer, floorUnder = null, region = null) {
    this.i16 = new Int16Array(buffer); this.u8 = new Uint8Array(buffer); const n = this.count = buffer.byteLength / BYTES; this.ranges = [];
    let key = '', at = 0; for (let i = 0; i < n; i++) { const k = Math.floor(this.i16[i * 8] / 1000) + '_' + Math.floor(this.i16[i * 8 + 1] / 1000); if (k !== key) { if (key) this.ranges.push([key, at, i]); key = k; at = i; } } if (key) this.ranges.push([key, at, n]);
    // One byte per record, reusing the otherwise unused tint alpha in
    // the GPU instance. Only the buried foundation moves, never the roof
    // or packed altitude. Bounds include the same depth.
    this.depths = new Uint8Array(n).fill(16);
    if (floorUnder) {
      const A=this.i16,B=this.u8;
      for(let i=0;i<n;i++) {
        const q=i*8,r=i*16, theta=B[r+10]/255*Math.PI, c=Math.abs(Math.cos(theta)), sn=Math.abs(Math.sin(theta)), w=B[r+8]/4,d=B[r+9]/4;
        const floor=floorUnder(A[q],A[q+1],w*c+d*sn,w*sn+d*c);
        if(Number.isFinite(floor)) this.depths[i]=Math.min(255,Math.max(16,Math.ceil(A[q+2]/10-floor+.5)));
      }
    }
    this.mesh = new THREE.Group(); this.mesh.name = 'distant city'; if(region==='capetown'&&hasForeshoreRecord(this.i16,this.u8)){ this.foreshore=makeForeshoreCrown();this.mesh.add(this.foreshore); } this.mat = skylineMaterial(); this.lampMat = lampPoints(); const by = new Map();
    for (const r of this.ranges) { const [x, z] = r[0].split('_').map(Number), k = Math.floor(x / SECTOR) + '_' + Math.floor(z / SECTOR); if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
    this.tileKeys = new Set(this.ranges.map(r => r[0])); this.sectors = [...by.values()].map(ranges => this.sector(ranges)); this.stamp = ''; this.tally();
  }
  sector(ranges) {
    const n = ranges.reduce((a, r) => a + r[2] - r[1], 0), g = box(), s = { ranges, stamp: null, pos: new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), size: new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), tint: new THREE.InstancedBufferAttribute(new Uint8Array(n * 4), 4, true), lp: new THREE.BufferAttribute(new Float32Array(n * 3), 3) };
    g.setAttribute('iPos', s.pos); g.setAttribute('iSize', s.size); g.setAttribute('iTint', s.tint); g.instanceCount = 0;
    // after dark: one street lamp by each building, a point of light that never gets smaller than a pixel or two
    s.lamps = new THREE.BufferGeometry(); s.lamps.setAttribute('position', s.lp); s.points = new THREE.Points(s.lamps, this.lampMat); s.points.visible = false; s.points.name = 'distant street lights';
    const A = this.i16, b = new THREE.Box3(), v = new THREE.Vector3(); for (const [, from, to] of ranges) for (let i = from; i < to; i++) { const q = i * 8; b.expandByPoint(v.set(A[q], A[q + 2] / 10 - this.depths[i], A[q + 1])); v.y += this.depths[i] + Math.max(12, A[q + 3] / 10 * 1.3 + 40); b.expandByPoint(v); } b.expandByVector(v.set(130, 0, 130));
    g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); s.lamps.boundingSphere = g.boundingSphere.clone();
    s.mesh = new THREE.Mesh(g, this.mat); s.mesh.name = 'distant city part'; s.mesh.receiveShadow = true; s.mesh.add(s.points); this.mesh.add(s.mesh); this.fill(s, new Set()); return s;
  }
  fill(s, skip) {
    const P = s.pos.array, S = s.size.array, T = s.tint.array, L = s.lp.array, A = this.i16, B = this.u8; let k = 0;
    for (const [key, a, b] of s.ranges) if (!skip.has(key)) for (let i = a; i < b; i++, k++) { const q = i * 8, r = i * 16, o = k * 4; P[o] = A[q]; P[o + 1] = A[q + 2] / 10; P[o + 2] = A[q + 1]; P[o + 3] = A[q + 3] / 10; S[o] = B[r + 8] / 2; S[o + 1] = B[r + 9] / 2; S[o + 2] = B[r + 10] / 255 * Math.PI; S[o + 3] = B[r + 11] * 8 + B[r + 15]; T[o] = B[r + 12]; T[o + 1] = B[r + 13]; T[o + 2] = B[r + 14]; T[o + 3] = this.depths[i]; const c = Math.cos(S[o + 2]), sn = Math.sin(S[o + 2]), off = (i & 1 ? 1 : -1) * (S[o + 1] / 2 + 5); L[k * 3] = P[o] - sn * off; L[k * 3 + 1] = P[o + 1] + 7.5; L[k * 3 + 2] = P[o + 2] + c * off; }
    s.shown = k; for (const a of [s.pos, s.size, s.tint, s.lp]) a.needsUpdate = true; s.mesh.geometry.instanceCount = k; s.lamps.setDrawRange(0, k); s.mesh.visible = k > 0;
  }
  tally() { this.shown = this.sectors.reduce((a, s) => a + s.shown, 0); }
  update(w) {
    this.mesh.position.set(-w.origin.x, 0, -w.origin.z); this.foreshore?.userData.setNight(GROUND.uNight.value); const night = GROUND.uNight.value > .35; if (night !== this.night) { this.night = night; for (const s of this.sectors) s.points.visible = night; }
    const skip = new Set(); for (const t of w.tiles.values()) if ((t.shellReady||t.state === 'ready') && t.lod && t.lod !== 'far' && t.mBld?.userData.u.uFade.value >= .999) skip.add(t.key); const all = [...skip].sort().join(); if (all === this.stamp) return; this.stamp = all;
    for (const s of this.sectors) { const cut = s.ranges.filter(r => skip.has(r[0])).map(r => r[0]).join(); if (cut === (s.stamp || '')) continue; s.stamp = cut; this.fill(s, skip); } this.tally();
  }
  dispose() { this.mesh.removeFromParent(); this.foreshore?.traverse(o=>{o.geometry?.dispose();o.material?.dispose();}); for (const s of this.sectors) { s.mesh.geometry.dispose(); s.lamps.dispose(); } this.mat.dispose(); this.lampMat.dispose(); }
}
function lampPoints() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uNight: GROUND.uNight }, vertexShader: `uniform float uNight; varying vec3 vC;
    void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); float d = -mv.z, r = fract(sin(position.x * 12.9898 + position.z * 78.233) * 43758.5453); vC = mix(vec3(1., .47, .13), vec3(.8, .88, 1.), step(.84, r)) * (.35 + .6 * fract(r * 7.)) * smoothstep(.35, .8, uNight) * mix(1., .16, smoothstep(1500., 9000., d)); gl_PointSize = clamp(5200. / d, 1.7, 7.); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC * (1. - smoothstep(.2, 1., r)), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
}
// Same linear pigments, dielectric response and per-fragment sun as streamed
// buildings; the legacy packed record remains 16 bytes, no new per-building
// texture, instance, light or shadow caster. Normals are corrected for the
// exact rotated box (and variable house ridge), including shadow normal bias.
export function skylineMaterial() {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness:.85, metalness:.02 }); m.customProgramCacheKey = () => 'geo-blocks-physical-3';
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, GROUND, { uPhoto: PHOTO_SURFACE, uRoof: { value: ROOFS.map(c => new THREE.Color(c)) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iPos, iSize, iTint; varying vec3 vP, vT, vN; varying vec2 vWall; flat varying float vTop, vRoof, vKind, vSeed;')
      .replace('#include <beginnormal_vertex>', `
        float kindN=floor(iSize.w/8.), ridgeN=kindN<.5?iSize.y*.28:0., cN=cos(iSize.z),sN=sin(iSize.z);
        vec3 nLocal=normal.y>.1?normalize(vec3(0.,1.,sign(normal.z)*ridgeN/max(iSize.y*.5,.01))):normal;
        vec3 objectNormal=vec3(nLocal.x*cN-nLocal.z*sN,nLocal.y,nLocal.x*sN+nLocal.z*cN);
        vN=objectNormal;`)
      .replace('#include <begin_vertex>', `
        float kind = floor(iSize.w / 8.), ridge = kind < .5 ? iSize.y * .28 : 0.; float c = cos(iSize.z), s = sin(iSize.z);
        vec3 transformed = vec3(position.x * iSize.x, position.y < .5 ? -iTint.a*255. : iPos.w + (position.y > 1.5 ? ridge : 0.), position.z * iSize.y);
        // Face-relative distance, not screen derivatives across world origin.
        vWall=vec2(abs(normal.x)>.5?(position.z+.5)*iSize.y:(position.x+.5)*iSize.x,transformed.y);
        transformed.xz = vec2(transformed.x * c - transformed.z * s, transformed.x * s + transformed.z * c); transformed += vec3(iPos.x, iPos.y, iPos.z);
        vP = transformed; vT = iTint.rgb * iTint.rgb; vTop = iPos.w; vRoof = iSize.w - kind * 8.; vKind = kind; vSeed = fract(sin(iPos.x * 12.9898 + iPos.z * 78.233) * 43758.5453);`);
    sh.fragmentShader = gateSun(sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; uniform float uPhoto; uniform vec3 uRoof[8]; varying vec3 vP,vT,vN; varying vec2 vWall; flat varying float vTop,vRoof,vKind,vSeed; float lit=0.,glass=0.; vec3 lightTint=vec3(1.,.62,.27);\nfloat bh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n' + FIELD_GLSL + NIGHT_OCCUPANCY_GLSL)
      .replace('#include <color_fragment>', `
        { vec3 n=normalize(vN); vec3 col=vT;
          if(n.y>.5){
            vec2 q=vP.xz*.18, fw=fwidth(q);
            float keep=1.-smoothstep(.3,1.,max(fw.x,fw.y));
            col=uRoof[int(vRoof+.5)]*(.94+.12*vSeed)*mix(1.,.84+.32*cn2(q+vSeed*91.),keep);
          }
          else{ float u=vWall.x,y=vWall.y,rows=max(1.,floor(vTop/3.25+.5)),H=max(.4,vTop/rows);
            vec2 q=vec2(u/2.95,y/H),fw=max(fwidth(q),vec2(.0001)),id=floor(q),f=fract(q);
            float fade=smoothstep(.35,1.1,max(fw.x,fw.y)),hw=vKind>2.5?.12:vKind<.5?.20:vKind>1.5?.43:.30,lo=vKind>1.5&&vKind<2.5?.12:.27,hi=vKind>1.5&&vKind<2.5?.90:.74;
            float face=bh(vec2(floor(atan(n.x,n.z)*1.3),vSeed*71.)), aperture=(1.-smoothstep(hw-fw.x*.5,hw+fw.x*.5,abs(f.x-.5)))*smoothstep(lo-fw.y*.5,lo+fw.y*.5,f.y)*(1.-smoothstep(hi-fw.y*.5,hi+fw.y*.5,f.y));
            aperture*=step(vKind>2.5?.55:.10,bh(id+vSeed*91.+face*29.))*step(0.,y)*step(.3,vTop-y);
            float share=2.*hw*(hi-lo)*(vKind>2.5?.45:.9);
            vec2 qb=vec2(u/9.3+vSeed*3.,y/(3.*H)),fb=fwidth(qb),ib=floor(qb),gb=abs(fract(qb)-.5);float lost=smoothstep(.3,.95,max(fb.x,fb.y)),tall=smoothstep(9.,20.,vTop)*(1.-step(2.5,vKind)),pick=bh(ib+vSeed*53.);
            float band=(1.-smoothstep(.27,.27+max(.001,fb.y),gb.y))*mix(1.-smoothstep(.36,.36+max(.001,fb.x),gb.x),1.,step(.5,face));
            float cover=clamp(mix(aperture,mix(share,mix(share*band*(.65+.7*pick),share,lost),tall),fade),0.,1.);
            vec3 pane=mix(vec3(.055,.075,.095),vec3(.20,.28,.35),vKind>1.5&&vKind<2.5?.8:.4)*(1.-.75*uNight);
            col=mix(col,pane,cover*.82);
            // Meter-scale weathering remains legible after fine brick detail
            // is subpixel. Fade with actual derivatives, not distance alone.
            vec2 masonry=vec2(u*.19,y*.13)+vSeed*67.;
            float materialKeep=1.-smoothstep(.35,1.,max(fwidth(masonry.x),fwidth(masonry.y)));
            col*=mix(1.,.84+.28*cn2(masonry),materialKeep*(1.-cover));
            col*=.95+.08*face; col*=mix(.72,1.,smoothstep(0.,max(.9,min(2.2,vTop*.10)),y));
            col*=1.-.18*smoothstep(.45,1.,1.-abs(vTop-y-.9)/.9)*(1.-lost); col*=1.-.5*uNight;
            glass=cover*.5;
            float on=step(vKind<.5?.72:.58,n0NightRoll(bh(id*1.7+vSeed*37.+face*19.),floor(vSeed*1021.)+id.x*17.+id.y*31.+floor(face*31.),0.)),onb=step(.52,n0NightRoll(bh(ib*2.3+vSeed*19.),floor(vSeed*1021.)+ib.x*51.+ib.y*73.,1.))*(.45+.55*pick);
            // Blend occupancy before an individual pane drops below a pixel.
            // Different tenants retain warm/cool tones; do not make an entire
            // tower a single cold luminaire.
            float occupancyFade=smoothstep(.17,.65,max(fw.x,fw.y));
            lit=uNight*mix(aperture*mix(on,.32,occupancyFade)*.67,mix(share*.18,mix(share*band*onb*.55,share*.18,lost),tall),fade);
            float warm=mix(bh(id+vSeed*79.+face*17.),bh(ib+vSeed*43.),occupancyFade);
            lightTint=mix(vec3(1.,.62,.27),vec3(.78,.9,1.),smoothstep(.68,.88,warm)); }
          diffuseColor.rgb=col; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,mix(.07,.18,uPhoto),glass);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=max(metalnessFactor,glass*.24*(1.-uPhoto));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=lit*.95*lightTint;')
      .replace('#include <fog_fragment>', AIR.replace('vP.y','max(0.,vWall.y)')), 'vP'); };
  return m;
}
