// Car paint, glass and lamps for every vehicle in the streamed world: the one you drive, the traffic, and the parked rows.
// The street a panel reflects is drawn by formula: sky above, a broken skyline, dark road below. That sharp line along the flank is what makes paint read as paint; a bonnet or a roof, seen at a slant, only gets a soft wash of it.
import * as THREE from 'three';
import { GROUND, shadeFragment } from './ground.js';
export const CAR = { uCarHi: { value: new THREE.Color(.25, .45, .8) }, uCarLo: { value: new THREE.Color(.8, .86, .95) }, uCarLand: { value: new THREE.Color(.2, .18, .16) }, uCarSun: { value: new THREE.Vector3(0, 1, 0) }, uCarSunC: { value: new THREE.Color(1, 1, 1) }, uCarTown: { value: 1 }, uCarNight: { value: 0 }, uCarWet: { value: 0 } };
const lerp = (a, b, t) => a + (b - a) * t, set = (c, a, b, t, k) => c.setRGB(lerp(a[0], b[0], t) * k, lerp(a[1], b[1], t) * k, lerp(a[2], b[2], t) * k);
/* once a frame is plenty: follows the sun, the clouds, the rain and whether there are buildings about */
export function lightCars(env, wet, town, dt = 1) {
  const s = env.shared.uSun.value, d = env.day, over = Math.max(0, Math.min(1, (env.p.cloud - .5) / .45)), gold = Math.exp(-((s.y / .26) ** 2)), k = .05 + .95 * d;
  set(CAR.uCarHi.value, [.17, .36, .78], [.42, .46, .52], over, k); set(CAR.uCarLo.value, [lerp(.82, 1.25, gold), lerp(.9, .68, gold), lerp(1, .38, gold)], [.62, .65, .69], over, k); set(CAR.uCarLand.value, [.24, .21, .18], [.2, .2, .2], over, .12 + .88 * d);
  CAR.uCarSun.value.copy(env.lightDir); CAR.uCarSunC.value.copy(env.sun.color).multiplyScalar(env.sun.intensity * (1 - .9 * over)); CAR.uCarNight.value = 1 - d; CAR.uCarWet.value = wet; CAR.uCarTown.value += (town - CAR.uCarTown.value) * Math.min(1, dt);
}
const FN = `
varying vec3 vCarW, vCarO; uniform vec3 uCarHi,uCarLo,uCarLand,uCarSun,uCarSunC; uniform float uCarTown,uCarNight,uCarWet;
float carHash(float n){return fract(sin(n*91.345)*47453.5453);}
vec3 carStreet(vec3 r,float blur){
  float az=atan(r.z,r.x)*7.00282+(vCarW.x+vCarW.z*1.37)*.09, i=mod(floor(az),44.), j=mod(i+1.,44.), f=smoothstep(.5-.45*blur-.04,.5+.45*blur+.04,fract(az)), h=mix(carHash(i),carHash(j),f), top=mix(.02+.03*h,.1+.42*h,uCarTown);
  vec3 sky=mix(uCarLo,uCarHi,pow(clamp(r.y,0.,1.),.55)), land=uCarLand*mix(.55+.7*h,.8,1.-uCarTown); land+=uCarNight*uCarTown*vec3(.5,.34,.16)*step(.55,carHash(i+floor(r.y*18.)*7.))*.5*step(0.,r.y);
  vec3 c=mix(land,sky,smoothstep(top-.02-.12*blur,top+.02+.12*blur,r.y)); return mix(uCarLand*.42,c,smoothstep(-.03-.1*blur,.02+.1*blur,r.y));
}`;
/* kind: 'fleet' (one mesh: colour plus paintMask), 'paint', 'glass'. lamps: this car's lamps are on after dark. */
export function finishCar(m, kind = 'fleet', lamps = false) {
  if (m.userData.finish) return m; m.userData.finish = kind; const fleet = kind === 'fleet', before = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m);
  if (fleet) { m.roughness = .5; m.metalness = .12; }
  m.onBeforeCompile = (sh, r) => {
    before?.call(m, sh, r); Object.assign(sh.uniforms, CAR, GROUND); sh.fragmentShader = shadeFragment(sh.fragmentShader);
    sh.vertexShader = 'varying vec3 vCarW, vCarO;\n' + (fleet ? 'varying float vCarP; varying vec3 vCarC;\n' : '') + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 cw=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      cw=instanceMatrix*cw;
      #endif
      vCarW=(modelMatrix*cw).xyz; vCarO=position;${fleet ? ' vCarP=paintMask; vCarC=color.rgb;' : ''}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + (fleet ? 'varying float vCarP; varying vec3 vCarC;\n' : '') + FN)
      .replace('#include <opaque_fragment>', `{
        vec3 cn=inverseTransformDirection(normal,viewMatrix), cv=normalize(vCarW-cameraPosition), cr=reflect(cv,cn); float nv=clamp(-dot(cn,cv),0.,1.);
        ${fleet ? 'float paint=step(.5,vCarP), lum=dot(vCarC,vec3(.333)), pane=(1.-paint)*step(vCarC.r,.03)*step(vCarC.r*1.25,vCarC.b), bright=(1.-paint)*step(.3,lum)*(1.-step(vCarC.b*3.,vCarC.r));' : kind === 'glass' ? 'float paint=0., pane=1., bright=0.;' : 'float paint=1., pane=0., bright=0.;'}
        float low=${fleet ? 'smoothstep(.62,.12,vCarO.y)' : 'smoothstep(.1,-.35,vCarO.y)'}*(1.-pane)*(1.-uCarWet);
        outgoingLight=mix(outgoingLight,dot(outgoingLight,vec3(.333))*vec3(1.12,1.,.84)+uCarLand*.08,low*.38*paint);   // road dust along the sills
        outgoingLight*=mix(1.,.62+.5*nv,paint*(1.-low));   // colour lies under lacquer: full where you look straight in, deep where you look along it
        float fr=paint*(.15+.85*pow(1.-nv,4.))*(1.-.7*low)*(1.+.35*uCarWet)+pane*(.1+.9*pow(1.-nv,5.))+bright*.22; fr=min(fr,.96);
        vec3 seen=carStreet(cr,clamp(length(fwidth(cr))*2.+smoothstep(.45,.9,cn.y)*.6,0.,1.)); float sd=max(dot(cr,uCarSun),0.); seen+=uCarSunC*mtnSun*(pow(sd,900.)*7.+pow(sd,60.)*.28)*(paint+pane)*(1.-low);
        outgoingLight=outgoingLight*(1.-fr)+seen*fr;
        ${fleet && lamps ? 'float hot=(1.-paint)*step(.8,vCarC.r)*step(.8,vCarC.g)*step(.45,vCarC.b), red=(1.-paint)*step(.35,vCarC.r)*step(vCarC.g,.05); outgoingLight+=uCarNight*(hot*vec3(1.4,1.18,.92)+red*vec3(.75,.035,.02));' : ''}
        ${kind === 'glass' ? 'diffuseColor.a=max(diffuseColor.a,fr);' : ''}
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => (key ? key() : '') + 'car-5-' + kind + lamps + (before ? before.toString().length : 0); m.needsUpdate = true; return m;
}
/* the car you drive is built from many meshes: only its paint and its glass change */
export function finishOwnCar(root) { const u = root.userData, seen = new Set(); root.traverse(o => { for (const m of [].concat(o.material || [])) { if (!m || seen.has(m)) continue; seen.add(m); if (!m.isMeshPhysicalMaterial) continue; finishCar(m, m.transparent ? 'glass' : 'paint'); } }); return u; }
