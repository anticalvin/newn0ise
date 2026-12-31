// The light inside a building. The sun and the sky of the street do not reach through walls, so a room works out its own: daylight that falls in at each window, with the patch of sun it throws on the floor,
// lamps that light the room they hang in and little else, and corners that are darker than the middle of a wall. Whose lamps are on depends on who is at home and what time it is.
import * as THREE from 'three';
import {nightRoll} from './night-cycle.js';
import { h1 } from './stalls.js';
export const LAMPS = 8, PANES = 10;
const v4 = n => Array.from({ length: n }, () => new THREE.Vector4());

/* rooms of a drawn-up floor: [x0, x1, z0, z1], or null for a point in no room */
export const rectAt = (rooms, x, z) => { const r = rooms.find(q => x > q.x0 - .02 && x < q.x1 + .02 && z > q.z0 - .02 && z < q.z1 + .02); return r ? [r.x0, r.x1, r.z0, r.z1, r.t] : null; };
/* every window of a floor: where its middle is, how wide and high, and which way in is */
export function panes(P, y = 0) {
  const out = [], plain = P.kind !== 'house' && P.kind !== 'flats'; for (const w of P.walls) for (const h of w.holes) if (h.k === 'window') { const x = w.along ? w.ax + h.at : w.ax, z = w.along ? w.az : w.az + h.at, lo = plain ? .85 : .95, hi = Math.min(P.high - .25, 2.12); for (const s of [1, -1]) { const nx = w.along ? 0 : s, nz = w.along ? s : 0, r = rectAt(P.rooms, x + nx * .35, z + nz * .35); if (r) { out.push({ x, y: y + (lo + hi) / 2, z, w: h.w / 2 - .06, h: (hi - lo) / 2 - .04, nx, nz, r }); break; } } } return out;
}
/* is the lamp of this room on? 0 off, up to 1. seed: of the building; p: who is in (insides.js dweller) */
export function lampOn(t, i, seed, hour, p, kind, sunny, nightEpoch=0) {
  const dark = hour < 6.4 || hour > 18, legacy = h1(seed % 1000003, i, 701), r=dark?nightRoll(legacy,(seed%1000003)+i*37,nightEpoch,2):legacy; if (kind === 'hospital') return t === 'ward' ? dark ? .42 : .75 : .95; if (t === 'lobby') return dark ? .85 : .8; if (t === 'corridor') return dark ? .85 : .7; if (kind === 'bank' || kind === 'shop' || kind === 'office' || kind === 'shed') return p.open ? .85 : r > .7 ? .4 : 0;
  if (!dark) return sunny ? 0 : /bath|hall/.test(t) ? .5 : .6; if (!p.home) return t === 'hall' || r > .86 ? .4 : 0; if (p.asleep) return t === 'hall' ? .28 : t === 'bath' && r > .6 ? .4 : 0; return /living|open|one|motel|landing/.test(t) ? .95 : t === 'kitchen' ? .9 : t === 'hall' ? .55 : r > .55 ? .7 : 0;
}

/* what a thing is made of, told from its colour and which way it faces: planks and grain, plaster, tile and grout, carpet. Drawn, not photographed: nothing to download, sharp at any distance, and gone before it can shimmer */
const SURFACE = `float rh(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float rn3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); vec2 e=vec2(0.,1.); return mix(mix(mix(rh(i),rh(i+e.yxx),f.x),mix(rh(i+e.xyx),rh(i+e.yyx),f.x),f.y),mix(mix(rh(i+e.xxy),rh(i+e.yxy),f.x),mix(rh(i+e.xyy),rh(i+e.yyy),f.x),f.y),f.z); }
void made(inout vec3 c, inout vec3 n, vec3 p, float y, float far, out float gloss){
  float hi=max(c.r,max(c.g,c.b)), lo=min(c.r,min(c.g,c.b)), sat=(hi-lo)/max(hi,.001), wood=smoothstep(.62,.42,c.b/max(c.g,.001))*smoothstep(.86,.68,c.g/max(c.r,.001))*smoothstep(.28,.4,c.g/max(c.r,.001))*step(c.r,.72);
  bool ground=n.y>.9&&y<.045, up=abs(n.y)<.5; float close=1.-smoothstep(3.5,9.,far); gloss=0.;
  vec3 q=n.y>.5||n.y<-.5?p.zyx:abs(n.x)>.5?p.zxy:p.xzy;   /* x across the grain, z along it */
  if(!ground&&up) q=vec3(abs(n.x)>.5?p.z:p.x,abs(n.x)>.5?p.x:p.z,p.y);
  if(wood>.02){ float board=ground?floor(q.x/.142):0., t=rh(vec3(board,3.,7.)), ends=ground?floor((q.z+t*3.1)/1.55):0.; t=rh(vec3(board,ends,5.)); vec3 g=vec3(q.x*9.+t*31.,q.y*9.,q.z*.7+t*17.); float ring=rn3(g+rn3(g*.6)*1.6), fine=rn3(vec3(q.x*150.,q.y*150.,q.z*5.+t*9.));
    float v=(ring-.5)*.42+(fine-.5)*.26*close; if(ground){ float e=abs(fract(q.x/.142)-.5), z=abs(fract((q.z+rh(vec3(board,3.,7.))*3.1)/1.55)-.5); v+=(t-.5)*.34; v-=.55*close*max(smoothstep(.482,.496,e),smoothstep(.4982,.4994,z)); gloss=.5+.25*fine; n=normalize(n+vec3(fine-.5,0.,ring-.5)*.035*close); } else gloss=.22; c*=1.+v*wood; gloss*=wood; }
  else if(ground){ if(sat>.42){ float k=rn3(p*vec3(95.,1.,95.)); c*=1.+(k-.5)*.5*close+(rn3(p*3.)-.5)*.16; } else { float k=rn3(p*vec3(2.3,1.,2.3)), s=rn3(p*vec3(46.,1.,46.)); c*=1.+(k-.5)*.12+(s-.5)*.14*close; gloss=.95-.2*k; } }
  else if(up&&far<14.){ float a=rn3(p*1.7), b=rn3(p*vec3(21.,21.,21.)), d=rn3(p*vec3(88.,88.,88.)); c*=1.+(a-.5)*.1+(b-.5)*.05*close+(d-.5)*.09*close; n=normalize(n+(vec3(rn3(p*33.+7.),rn3(p*33.+19.),rn3(p*33.+41.))-.5)*.07*close); }
}`;
export function roomLit(m) {
  const U = m.userData.room = { uLampAt: { value: v4(LAMPS) }, uLampR: { value: v4(LAMPS) }, uLampC: { value: Array.from({ length: LAMPS }, () => new THREE.Vector3(1, .8, .58)) }, uPane: { value: v4(PANES) }, uPaneN: { value: v4(PANES) }, uPaneR: { value: v4(PANES) }, uSkyIn: { value: new THREE.Vector3() }, uSunIn: { value: new THREE.Vector3() }, uSunTo: { value: new THREE.Vector3(0, 1, 0) }, uStorey: { value: new THREE.Vector2(2.6, 2.8) }, uTorch: { value: new THREE.Vector4() }, uTorchD: { value: new THREE.Vector3(0, 0, 1) } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRoom; varying vec3 vRoomN; varying vec3 vRoomE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoom=position; vRoomN=normal; vRoomE=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRoom; varying vec3 vRoomN; varying vec3 vRoomE; uniform vec4 uLampAt[${LAMPS}]; uniform vec4 uLampR[${LAMPS}]; uniform vec3 uLampC[${LAMPS}]; uniform vec4 uPane[${PANES}]; uniform vec4 uPaneN[${PANES}]; uniform vec4 uPaneR[${PANES}]; uniform vec3 uSkyIn, uSunIn, uSunTo; uniform vec2 uStorey; uniform vec4 uTorch; uniform vec3 uTorchD;
float inRoom(vec4 r, vec2 p){ vec2 a=step(vec2(r.x,r.z)-.09,p)*step(p,vec2(r.y,r.w)+.09); return a.x*a.y; }
${SURFACE}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ vec3 rn=normalize(vRoomN); if(!gl_FrontFacing) rn=-rn; vec3 flatN=rn, P=vRoom+rn*.02; float fl=floor((P.y+.1)/uStorey.y), y=P.y-fl*uStorey.y; vec3 L=vec3(.012,.012,.014)+uSkyIn*.075; float ao=1.; vec3 roomV=normalize(vRoomE-P); float gloss=0.; vec3 shine=vec3(0.); float eyeD=distance(vRoomE,P); made(diffuseColor.rgb,rn,P,y,eyeD,gloss); vec3 RR=reflect(-roomV,rn); float fres=.045+.6*pow(1.-max(dot(rn,roomV),0.),5.);
  for(int i=0;i<${LAMPS};i++){ vec4 a=uLampAt[i]; if(uLampR[i].y<=uLampR[i].x) continue; float same=step(abs(floor((a.y+.1)/uStorey.y)-fl),.5), in1=inRoom(uLampR[i],P.xz)*same; vec3 d=a.xyz-P; float q=dot(d,d);
    if(in1>.5){ vec2 e=min(P.xz-uLampR[i].xz,uLampR[i].yw-P.xz); vec3 k=vec3(e.x,min(y,uStorey.x-y),e.y)+abs(flatN)*9.; vec3 s=smoothstep(vec3(-.12),vec3(.62),k); ao=min(ao,.42+.58*s.x*s.y*s.z+.0); }
    float up=max(dot(rn,d/sqrt(q+.01)),0.); if(gloss>0.&&in1>.5&&a.w>0.){ float c=dot(d,RR); vec3 m=d-RR*c; float w=.05+.05*c*(1.2-gloss); if(c>0.) shine+=uLampC[i]*a.w*exp(-dot(m,m)/(w*w+.02))*2.2; } L+=uLampC[i]*a.w*(in1>.5?(up*1.25+.13)/(1.+q*.34):(up*.3+.02)*same/(1.+q*.5)); }
  for(int i=0;i<${PANES};i++){ vec4 a=uPane[i], n=uPaneN[i]; if(a.w<=0.) continue; float same=step(abs(floor((a.y+.1)/uStorey.y)-fl),.5); vec3 N=vec3(n.x,0.,n.y), d=a.xyz-P; float q=dot(d,d), in1=inRoom(uPaneR[i],P.xz)*same; vec3 dn=d/sqrt(q+.02); float face=max(-dot(dn,N),0.), area=a.w*n.z*4.;
    L+=uSkyIn*area*face*(max(dot(rn,dn),0.)*1.2+.22)/(1.+q*.62)*(in1>.5?1.:.16*same);
    if(gloss>0.&&in1>.5){ float c=dot(d,N)/min(dot(RR,N),-1e-3); if(dot(RR,N)<-.02&&c>0.){ vec3 h=RR*c-d; float al=abs(h.x*N.z-h.z*N.x), bl=.03+.07*c*(1.15-gloss); shine+=(uSkyIn*1.5+uSunIn*.12)*(1.-smoothstep(a.w-bl,a.w+bl,al))*(1.-smoothstep(n.z-bl,n.z+bl,abs(h.y)))*smoothstep(0.,.03+bl*.4,al); } }
    float s=dot(uSunTo,N); if(in1>.5&&s<-.03&&dot(rn,uSunTo)>0.){ float t=dot(d,N)/s; vec3 h=P+uSunTo*t-a.xyz; float al=abs(h.x*N.z-h.z*N.x); if(t>0.){ float w=(1.-smoothstep(a.w-.16,a.w-.12,al))*(1.-smoothstep(n.z-.03,n.z,abs(h.y)))*smoothstep(.022,.034,al); L+=uSunIn*w*dot(rn,uSunTo); } } }
  if(uTorch.w>0.){ vec3 d=uTorch.xyz-P; float q=dot(d,d); vec3 n=d/sqrt(q+.001); float c=dot(-n,uTorchD); L+=vec3(1.,.95,.83)*uTorch.w*(smoothstep(.87,.975,c)*2.1+smoothstep(.6,.93,c)*.22)*(max(dot(rn,n),0.)*.85+.15)/(1.+q*.13); }
  totalEmissiveRadiance+=diffuseColor.rgb*L*ao+shine*fres*gloss*ao; }`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
reflectedLight.directDiffuse=vec3(0.); reflectedLight.indirectDiffuse=vec3(0.); reflectedLight.directSpecular=vec3(0.); reflectedLight.indirectSpecular*=.12;`);
  }; m.customProgramCacheKey = () => 'room-light-4'; return m;
}
/* the lamps and windows nearest to you, and the sky as it is now. lamps: [x, y, z, strength, rect, colour] */
/* how high a ceiling is and how far apart the floors are. A lobby, a bank or a shop is taller than one storey and stands alone: its lamps must not count as the floor above's */
export const storeys = (high, rise = 2.8) => high > rise - .1 ? [high, high + .4] : [2.6, rise];
export function tune(m, lamps, windows, u, y, v, env, yaw, high = 2.6) {
  const U = m.userData.room; if (!U) return; U.uStorey.value.set(...storeys(high)); const near = (l, f) => l.map(q => [f(q), q]).sort((a, b) => a[0] - b[0]), A = near(lamps, q => { const r = q[4]; return (r && u > r[0] && u < r[1] && v > r[2] && v < r[3] ? -20 : 0) + Math.hypot(q[0] - u, (q[1] - y) * 1.6, q[2] - v); }), B = near(windows, q => (u > q.r[0] && u < q.r[1] && v > q.r[2] && v < q.r[3] ? -20 : 0) + Math.hypot(q.x - u, (q.y - y) * 1.6, q.z - v));
  for (let i = 0; i < LAMPS; i++) { const q = A[i]?.[1]; if (q) { U.uLampAt.value[i].set(q[0], q[1], q[2], q[3]); q[4] ? U.uLampR.value[i].set(q[4][0], q[4][1], q[4][2], q[4][3]) : U.uLampR.value[i].set(0, 0, 0, 0); if (q[5]) U.uLampC.value[i].set(...q[5]); } else { U.uLampAt.value[i].set(0, 0, 0, 0); U.uLampR.value[i].set(0, 0, 0, 0); } }
  for (let i = 0; i < PANES; i++) { const q = B[i]?.[1]; if (q) { U.uPane.value[i].set(q.x, q.y, q.z, q.w); U.uPaneN.value[i].set(q.nx, q.nz, q.h, 0); U.uPaneR.value[i].set(...q.r.slice(0, 4)); } else U.uPane.value[i].set(0, 0, 0, 0); }
  const day = env.day ?? 1, c = Math.cos(yaw), s = Math.sin(yaw), d = env.lightDir, over = env.p?.cloud ?? .3, k = env.sun; U.uSkyIn.value.set(.86, .92, 1).multiplyScalar(.05 + .95 * day); const f = Math.min(1, k.intensity / 5) * (day > .3 ? 2.3 : .16) * (1 - .6 * over); U.uSunIn.value.set(k.color.r * f, k.color.g * f, k.color.b * f); U.uSunTo.value.set(d.x * c - d.z * s, d.y, d.x * s + d.z * c);
}

/* how bright it is for a person who stands here: the lamps of the same room and a little of the rooms beside it, and your torch */
export const fill = (lamps, u, y, v, torch) => { let k = .16; for (const [x, h, z, a, r] of lamps) { if (!(a > 0) || Math.abs(h - y) > 2.2) continue; const own = r && u > r[0] && u < r[1] && v > r[2] && v < r[3], d2 = (x - u) ** 2 + (z - v) ** 2; k += a * (own ? 2.2 / (1 + d2 * .05) : .7 / (1 + d2 * .3)); } return Math.min(2.6, k + (torch ? .9 : 0)); };
