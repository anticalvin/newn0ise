// Car paint, glass and lamps for every vehicle in the streamed world: the one you drive, the traffic, and the parked rows.
// The street a panel reflects is drawn by formula: sky above, a broken skyline, dark road below. That sharp line along the flank is what makes paint read as paint; a bonnet or a roof, seen at a slant, only gets a soft wash of it.
import * as THREE from 'three';
import { GROUND, shadeFragment } from './ground.js';
import { VEHICLES } from '../../../src/core/carmodel.js';
export const CAR = { uCarHi: { value: new THREE.Color(.25, .45, .8) }, uCarLo: { value: new THREE.Color(.8, .86, .95) }, uCarLand: { value: new THREE.Color(.2, .18, .16) }, uCarSun: { value: new THREE.Vector3(0, 1, 0) }, uCarSunC: { value: new THREE.Color(1, 1, 1) }, uCarTown: { value: 1 }, uCarNight: { value: 0 }, uCarWet: { value: 0 }, uCarCube: { value: null }, uCarCubeK: { value: 0 } };
const lerp = (a, b, t) => a + (b - a) * t, set = (c, a, b, t, k) => c.setRGB(lerp(a[0], b[0], t) * k, lerp(a[1], b[1], t) * k, lerp(a[2], b[2], t) * k);
/* once a frame is plenty: follows the sun, the clouds, the rain and whether there are buildings about */
export function lightCars(env, wet, town, dt = 1) {
  const s = env.shared.uSun.value, d = env.day, over = Math.max(0, Math.min(1, (env.p.cloud - .5) / .45)), gold = Math.exp(-((s.y / .26) ** 2)), k = .05 + .95 * d;
  set(CAR.uCarHi.value, [.17, .36, .78], [.42, .46, .52], over, k); set(CAR.uCarLo.value, [lerp(.82, 1.25, gold), lerp(.9, .68, gold), lerp(1, .38, gold)], [.62, .65, .69], over, k); set(CAR.uCarLand.value, [.24, .21, .18], [.2, .2, .2], over, .12 + .88 * d);
  CAR.uCarSun.value.copy(env.lightDir); CAR.uCarSunC.value.copy(env.sun.color).multiplyScalar(env.sun.intensity * (1 - .9 * over)); CAR.uCarNight.value = 1 - d; CAR.uCarWet.value = wet; CAR.uCarTown.value += (town - CAR.uCarTown.value) * Math.min(1, dt);
}
const FN = `
varying vec3 vCarW, vCarO; uniform vec3 uCarHi,uCarLo,uCarLand,uCarSun,uCarSunC; uniform float uCarTown,uCarNight,uCarWet,uCarCubeK; uniform samplerCube uCarCube;
float carHash(float n){return fract(sin(n*91.345)*47453.5453);}
vec3 carStreet(vec3 r,float blur){
  float az=atan(r.z,r.x)*7.00282+(vCarW.x+vCarW.z*1.37)*.09, i=mod(floor(az),44.), j=mod(i+1.,44.), f=smoothstep(.5-.5*min(1.,blur*2.4)-.02,.5+.5*min(1.,blur*2.4)+.02,fract(az)), h=mix(carHash(i),carHash(j),f), top=mix(.02+.03*h,.1+.42*h,uCarTown);
  vec3 sky=mix(uCarLo,uCarHi,pow(clamp(r.y,0.,1.),.55)), land=uCarLand*mix(.55+.7*h,.8,1.-uCarTown); land+=uCarNight*uCarTown*vec3(.5,.34,.16)*step(.55,carHash(i+floor(r.y*18.)*7.))*.5*step(0.,r.y);
  vec3 c=mix(land,sky,smoothstep(top-.02-.3*blur,top+.02+.3*blur,r.y)); c=mix(uCarLand*.42,c,smoothstep(-.03-.1*blur,.02+.1*blur,r.y));
  if(uCarCubeK>.001) c=mix(c,min(textureLod(uCarCube,r,blur*4.2).rgb,vec3(6.)),uCarCubeK);   // the real street, where there is a picture of it (streetcube.js)
  return c;
}`;
// Fleet vertex colours are an authored palette, stored in linear RGB. Do
// not infer glazing from "dark and blue": black tyres, grilles and mirrors
// also satisfy that old heuristic. Keep these explicit in the one-draw fleet.
const fleetPalette = [
  [0x1a242c,0x263645], // glazing
  [0xa9adad,0xb9bdbb,0x8f989c,0xbbafa0,0xc3ccd1,0x70787c,0xc3c8c9,0xaeb5b7,0x92989c,0xc4c9ca], // alloy/chrome
  [0x121314,0x121416,0x15171a,0x15181a,0x242226,0x101112,0x14181b], // rubber/dark trim
];
const paletteTest = (name,values) => `float ${name}(vec3 c){return ${values.map(h=>{
  const v=new THREE.Color(h);return `(1.-step(.00045,length(c-vec3(${v.r.toFixed(8)},${v.g.toFixed(8)},${v.b.toFixed(8)}))))`;
}).join('+')};}`;
const PALETTE=fleetPalette.map((v,i)=>paletteTest(['fleetPane','fleetAlloy','fleetDark'][i],v)).join('\n');
// Body wear uses actual local metres, under the clearcoat.
const WEAR = `
varying vec3 vCarP3; uniform vec4 uCarBody,uCarCab; uniform float uCarAge;
float cn3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 o=vec2(0.,1.);
  #define CH(q) fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5453)
  return mix(mix(mix(CH(i),CH(i+o.yxx),f.x),mix(CH(i+o.xyx),CH(i+o.yyx),f.x),f.y),mix(mix(CH(i+o.xxy),CH(i+o.yxy),f.x),mix(CH(i+o.xyy),CH(i+o.yyy),f.x),f.y),f.z); }
/* a gap between two panels, d metres away: dark in the middle, a lit lip on one side. x: gap, y: lip */
vec2 shut(float d,float px){ float w=.0042+px*.5; return vec2(1.-smoothstep(w*.5,w,abs(d)),1.-smoothstep(w*.5,w*1.1,abs(d-w*1.25)))*min(1.,.011/w); }
/* gaps of the doors, bonnet and boot for a body of these measures */
vec2 panels(vec3 p,vec3 n,float px){
  float L=uCarBody.x,Wd=uCarBody.y,belt=uCarBody.z,R=uCarBody.w,c0=uCarCab.x,c1=uCarCab.y,wb=uCarCab.z*.5; vec2 g=vec2(0.);
  if(abs(n.x)>.55&&p.y<belt+.03){ float low=R*.95+.04,in1=step(low,p.y),front=min(c1-.02,wb-R-.1),mid=(c0+c1)*.5+.04,back=max(c0+.12,-wb+.02),arch=length(vec2(p.z+wb,p.y-R))-(R+.1);
    g=max(g,shut(p.z-front-.05*smoothstep(low,belt,p.y),px)*in1); g=max(g,shut(p.z-mid,px)*in1); if(mid-back>.55)g=max(g,shut(max(back-p.z,-arch),px)*in1*step(p.z,mid)*step(-wb-.05,p.z));
    g=max(g,shut(p.y-low,px)*step(back+.1,p.z)*step(p.z,front)); g=max(g,shut(p.y-R*1.75,px)*step(wb+R+.1,p.z)); g=max(g,shut(p.y-R*1.75,px)*step(p.z,-wb-R-.1));
    vec2 q=abs(vec2(p.z+wb-.06,p.y-belt+.16))-.075; g=max(g,shut(length(max(q,0.))+min(max(q.x,q.y),0.)-.012,px)*step(0.,p.x)); }   // filler flap
  if(n.y>.5&&p.y<belt+.06){ float rail=Wd*.5-.13; g=max(g,shut(abs(p.x)-rail,px)*step(c1,p.z)*step(p.z,L*.5-.1)); g=max(g,shut(p.z-c1-.02,px)*step(abs(p.x),rail)); g=max(g,shut(abs(p.x)-rail+.02,px)*step(p.z,c0-.02)); g=max(g,shut(p.z-c0+.05,px)*step(abs(p.x),rail)); }
  return g; }
/* how the body has aged at this spot. x: road dirt, y: dust that settled, z: rust, w: crevice shade */
vec4 aged(vec3 p,vec3 n,float age,float px){
  float R=uCarBody.w,wb=uCarCab.z*.5,near=1.-smoothstep(.02,.09,px),n1=cn3(p*vec3(3.1,4.3,2.3)+age*37.),n2=cn3(p*13.+age*11.),n3=near>0.?cn3(p*47.):.5;
  float film=smoothstep(.34+.55*age+.3*n1,.16,p.y)*(.45+.55*n2);
  float spray=0.; for(int i=0;i<2;i++){ vec2 d=vec2(p.z-(i==0?wb:-wb),p.y-R); float r=length(d),a=atan(d.y,-d.x); spray=max(spray,smoothstep(R+.62,R+.04,r)*smoothstep(-1.2,.1,a)*smoothstep(1.9,.5,a)*(.35+.9*cn3(vec3(a*9.,r*5.,age*9.)))); }
  float mud=clamp(film+spray*(.35+.75*age),0.,1.)*(.55+.45*n3),dust=smoothstep(.35,.9,n.y)*(.2+.8*n1)*(.25+.75*age)*(.7+.3*n2);
  float edge=max(smoothstep(.13,.02,abs(length(vec2(abs(p.z)-wb,p.y-R))-R-.09)),smoothstep(.16,.02,abs(p.y-R*.85))),old=smoothstep(.72,.95,age),rust=old*smoothstep(.62,.74,edge*.42+n2*.5+n3*.22);
  float shade=1.-.55*smoothstep(R+.14,R-.02,length(vec2(abs(p.z)-wb,p.y-R)))-.38*smoothstep(.4,.14,p.y)-.3*smoothstep(-.1,-.85,n.y); return vec4(mud,dust,rust,shade); }
`;
const sizes = d => d ? [[d.L, d.W, d.belt, d.wr], [d.cabin[0], d.cabin[1], d.wb, d.H]] : [[4.4, 1.76, .93, .33], [-1.15, .9, 2.66, 1.44]];
/* kind: 'fleet' (one mesh: colour plus paintMask), 'paint', 'glass'. lamps: this car's lamps are on after dark. */
export function finishCar(m, kind = 'fleet', lamps = false, dims = null, age = .42) {
  if (m.userData.finish) return m; m.userData.finish = kind; const fleet = kind === 'fleet', before = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m);
  if (fleet) { m.roughness = .5; m.metalness = .12; } const [q, r0] = sizes(dims), B = m.userData.body = { uCarBody: { value: new THREE.Vector4(...q) }, uCarCab: { value: new THREE.Vector4(...r0) }, uCarAge: { value: age } };
  m.onBeforeCompile = (sh, r) => {
    before?.call(m, sh, r); Object.assign(sh.uniforms, CAR, GROUND, B); sh.fragmentShader = shadeFragment(sh.fragmentShader);
    sh.vertexShader = 'varying vec3 vCarW, vCarO, vCarP3;\n' + (kind === 'paint' ? 'attribute vec3 aCar;\n' : '') + (fleet ? 'varying float vCarAge; ' : '') + (fleet ? 'varying float vCarP; varying vec3 vCarC; varying float vCarSurface;\n' + PALETTE + '\n' : '') + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 cw=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      cw=instanceMatrix*cw;
      #endif
      vCarW=(modelMatrix*cw).xyz; vCarO=position; vCarP3=${kind === 'paint' ? 'aCar' : 'position'};${fleet ? '\n#ifdef USE_INSTANCING_COLOR\nvCarAge=fract(dot(instanceColor.rgb,vec3(91.7,47.3,153.1)));\n#else\nvCarAge=.35;\n#endif\n' : ''}${fleet ? ' vCarP=paintMask; vCarC=color.rgb; vCarSurface=step(.5,fleetPane(color.rgb))+2.*step(.5,fleetAlloy(color.rgb))+3.*step(.5,fleetDark(color.rgb));' : ''}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + (fleet ? 'varying float vCarP; varying vec3 vCarC; varying float vCarAge; varying float vCarSurface;\n' : '') + FN + WEAR)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + (fleet ? '\nfloat fp=step(.5,vCarP),fg=(1.-step(.1,abs(vCarSurface-1.)))*(1.-fp),fa=(1.-step(.1,abs(vCarSurface-2.)))*(1.-fp),fd=(1.-step(.1,abs(vCarSurface-3.)))*(1.-fp); roughnessFactor=mix(mix(mix(mix(.68,.9,fd),.32,fa),.13,fg),.34,fp);' : ''))
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>' + (fleet ? '\nmetalnessFactor=mix(mix(mix(.045,.68,fa),.06,fg),.36,fp);' : ''))
      .replace('#include <opaque_fragment>', `{
        vec3 cn=inverseTransformDirection(normal,viewMatrix), cv=normalize(vCarW-cameraPosition), cr=reflect(cv,cn); float nv=clamp(-dot(cn,cv),0.,1.);
        ${fleet ? 'float paint=fp, pane=fg, bright=fa;' : kind === 'glass' ? 'float paint=0., pane=1., bright=0.;' : 'float paint=1., pane=0., bright=0.;'}
        vec3 cp=vCarP3,co=normalize(cross(dFdx(cp),dFdy(cp))); if(dot(normalize(cross(dFdx(vCarW),dFdy(vCarW))),cn)<0.)co=-co; float away=length(vCarW-cameraPosition),px=max(length(dFdx(cp)),length(dFdy(cp))),age=${fleet ? 'vCarAge' : 'uCarAge'};
        co.y=mix(co.y,cn.y,.9); vec4 old=(paint>.5&&away<90.)?aged(cp,co,age,px):vec4(smoothstep(.5,.1,cp.y)*.5*paint,0.,0.,1.); old.xy*=1.-uCarWet*.85; vec2 gap=(paint>.5&&away<45.)?panels(cp,co,px):vec2(0.);
        if(paint>.5){
          float lumi=dot(outgoingLight,vec3(.3,.55,.15)); vec3 soil=vec3(1.1,.93,.72),base=outgoingLight*mix(1.,mix(.56+.62*nv,.40+.74*nv,uCarCubeK),1.-old.x);   // colour lies under lacquer: full where you look straight in, deep where you look along it
          base=mix(base,base*.82+lumi*.3,smoothstep(.55,1.,age)*smoothstep(.2,.9,cn.y)*.7);   // years of sun on the roof and the bonnet
          base=mix(base,lumi*soil*.62+uCarLand*.05,old.x*.8); base=mix(base,lumi*soil*.95+uCarLand*.035,old.y*.34); base=mix(base,(lumi+.02)*vec3(1.05,.46,.19)*(.55+.7*cn3(cp*61.)),old.z);
          outgoingLight=base*old.w*(1.-.86*gap.x)+lumi*.1*gap.y; }
        float gloss=paint>.5?(1.-.88*old.x)*(1.-.45*old.y)*(1.-old.z)*(1.-gap.x)*mix(.62,1.,old.w):1.;
        if(paint+pane>.5&&away<14.){ float ok=1.-smoothstep(5.,14.,away); cn=normalize(cn+ok*(paint>.5?.011:.004)*(vec3(cn3(cp*31.),cn3(cp*31.+7.),cn3(cp*31.+19.))-.5)); cr=reflect(cv,cn); }   // lacquer is never quite flat
        // With the formula street this stays a restrained second reflection on top of the sky the BRDF already mirrors.
        // With a true picture of the street it is the lacquer's own reflection, as strong as lacquer and glass really are; the lit body always keeps a third.
        float f0=.04+.96*pow(1.-nv,5.), real=uCarCubeK;
        float fr=paint*mix(f0*.34,.085+.72*pow(1.-nv,3.4),real)*gloss*(1.+.22*uCarWet)+pane*mix(.035+.62*pow(1.-nv,5.),.10+.70*pow(1.-nv,3.4),real)+bright*mix(.08,.42,real); fr=min(fr,.68);
        vec3 seen=carStreet(cr,clamp(.16+length(fwidth(cr))*2.+smoothstep(.45,.9,cn.y)*.45+(1.-gloss)*.6,0.,1.)); float sd=max(dot(cr,uCarSun),0.); seen+=uCarSunC*mtnSun*(pow(sd,900.)*.5+pow(sd,90.)*.1)*(paint+pane)*gloss;
        if(paint>.5&&away<9.){ float fl=CH(floor(cp*520.)); outgoingLight+=uCarSunC*mtnSun*step(.985,fl)*pow(sd,6.)*.04*gloss*(1.-smoothstep(1.,3.,px*520.))*(1.-smoothstep(3.,9.,away)); } if(paint>.5) outgoingLight+=outgoingLight*uCarSunC*mtnSun*pow(sd,7.)*.11*gloss;   // flakes in the colour, close up
        outgoingLight=outgoingLight*(1.-fr)+seen*fr;
        ${fleet && lamps ? 'float hot=(1.-paint)*step(.8,vCarC.r)*step(.8,vCarC.g)*step(.45,vCarC.b), red=(1.-paint)*step(.35,vCarC.r)*step(vCarC.g,.05); outgoingLight+=uCarNight*(hot*vec3(1.4,1.18,.92)+red*vec3(.75,.035,.02));' : ''}
        ${kind === 'glass' ? 'diffuseColor.a=max(diffuseColor.a,max(fr,.5*uCarCubeK*smoothstep(1.5,2.6,away)));' : ''}
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => (key ? key() : '') + 'car-8-' + kind + lamps + (before ? before.toString().length : 0); m.needsUpdate = true; return m;
}
/* the car you drive is built from many meshes: its paint and its glass change. Every painted part learns where on the car it sits, so a door line or the dirt behind a wheel runs on from one part to the next. */
export function finishOwnCar(root, age) {
  const u = root.userData, d = u.model?.dims, seen = new Set(), placed = new Set(), inv = new THREE.Matrix4(), M = new THREE.Matrix4(), v = new THREE.Vector3(); root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert();
  root.traverse(o => { for (const m of [].concat(o.material || [])) { if (!m?.isMeshPhysicalMaterial) continue;
    if (!m.transparent && o.geometry && !placed.has(o.geometry)) { placed.add(o.geometry); const P = o.geometry.attributes.position, a = new Float32Array(P.count * 3); M.multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); a[i * 3] = v.x; a[i * 3 + 1] = v.y + .8; a[i * 3 + 2] = v.z; } o.geometry.setAttribute('aCar', new THREE.BufferAttribute(a, 3)); }
    if (seen.has(m)) continue; seen.add(m); finishCar(m, m.transparent ? 'glass' : 'paint', false, d, age); } }); return u;
}
/* the measures of a traffic body, for its door lines */
export const bodyOf = name => VEHICLES[name] || null;
