import {interiorScales,INTERIOR_LIGHT_DEFAULT} from './interior-lighting.js';
import { FOG_DEFAULTS, fogSettings } from './atmosphere-profile.js';
import { LOOK_DEFAULTS, lookSettings, hazeDensity } from './looks.js';
import { nightSky } from './local-lights.js';
import {atmosphereState,skyLatitude} from './atmosphere-state.js';
// EnvironmentSystem: ONE state (time, cloud, wind, sea, tide) drives sun, sky, fog, lighting, water and foliage wind.
import * as THREE from 'three';
import { NOISE_GLSL, SKY_GLSL, NIGHT_GLSL } from './glsl.js';
import { clamp, smooth, lerp } from './util.js';
import { SunShadow } from './sunshadow.js';

function skyMaterial(shared, disc) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uGloom: shared.uGloom ||= { value: 0 }, uTown: shared.uTown ||= { value: 0 }, uCape: { value: 0 }, uVol: { value: 0 }, uDisc: { value: disc } },
    side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww;
#ifdef USE_REVERSED_DEPTH_BUFFER
 gl_Position.z = 0.;
#endif
}`,
    fragmentShader: NOISE_GLSL + SKY_GLSL + NIGHT_GLSL + `varying vec3 vDir; uniform float uDisc, uCape, uGloom, uVol;
      // cumulus: a slab of air marched in ten steps. The base is flat and the threshold climbs with height, so clouds dome; one tap towards the sun gives them a lit side and a dark belly.
      mat2 n0rot=mat2(.80,.60,-.60,.80); float n0cum(vec2 p, float h){ float b=n0fbm(p*.40+3.); vec2 q=n0rot*p; float puff=n0noise(q*1.55+11.)*.5+n0noise(n0rot*q*3.4)*.28+n0noise(q*7.7)*.14+n0noise(n0rot*q*16.)*.08; float d=b*.62+.38*puff; float cut=.665-.30*uCloud+.17*h*h+.05*(1.-smoothstep(0.,.08,h)); return smoothstep(cut,cut+.075,d); }
      vec4 n0cumulus(vec3 d){
        float up=d.y; if(up<.012||uCloud<.03) return vec4(0.); float nt=1.-smoothstep(-.14,-.05,uSun.y); vec3 key=uSun.y<-.05?-uSun:uSun, s=normalize(key+vec3(0.,.12,0.)); float T=1., day=smoothstep(-.06,.25,uSun.y), low=exp(-pow(uSun.y/.24,2.)); vec3 acc=vec3(0.);
        float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); vec3 sunC=mix(vec3(1.45,1.32,1.14),vec3(1.7,.72,.30),low)*(.05+.95*day)+vec3(.075,.095,.135)*nt, belly=mix(vec3(.42,.50,.63),vec3(.34,.27,.36),low)*(.08+.92*day)+mix(vec3(.012,.016,.028),vec3(.010,.013,.022)+uTown*vec3(.085,.050,.030),nt);
        float mu=max(dot(d,normalize(key)),0.);
        for(int i=0;i<10;i++){ float h=(float(i)+j)/10.; vec2 q=d.xz/(up+.055)*(1.15+h*.30)+uCloudOff*2.6; float k=n0cum(q,h); if(k<.01) continue;
          float sh=n0cum(q+s.xz*.20,min(1.,h+.22))*.8+n0cum(q+s.xz*.46,min(1.,h+.45))*.5; float lit=exp(-sh*1.75)*(.35+.65*h); float a=1.-exp(-k*.62);
          float storm=smoothstep(.6,1.,uCloud); vec3 c=belly*mix(1.,.34+.34*n0noise(q*.9+4.),storm)*(.62+.5*h)+(sunC*lit+sunC*pow(mu,10.)*.9*exp(-sh))*(1.-.86*storm); acc+=T*a*c; T*=1.-a; if(T<.03) break; }
        float far=smoothstep(.012,mix(.16,.05,smoothstep(.6,1.,uCloud)),up); return vec4(acc,1.-T)*far; }
      // Thin high ice clouds are separate from the existing kilometre-scale cumulus
      // volume; low-device cumulus uses seven stable angular samples with a
      // restrained phase offset to avoid coarse stippled painting. No extra targets.
      vec4 n0PhotoCirrus(vec3 d){
        if(d.y<.016||uCloud<.025)return vec4(0.);
        vec2 q=n0rot*(d.xz/(d.y+.16)*1.12+uCloudOff*.40);
        float swell=n0fbm(q*.58+vec2(2.7,5.4));vec2 shear=q+vec2(.55*swell,1.1*n0noise(q.yx*.48+4.3));float plume=n0fbm(vec2(shear.x*.72,shear.y*2.4)+vec2(11.,7.)),wave=n0noise(vec2(shear.x*2.2,shear.y*8.5)+plume*2.3);
        float a=smoothstep(.52,.77,plume*.82+wave*.18)*smoothstep(.28,.60,swell)*smoothstep(.02,.18,d.y)*smoothstep(.03,.33,uCloud)*(1.-smoothstep(.60,.96,uCloud))*.40;
        float day=smoothstep(-.08,.25,uSun.y),tw=exp(-pow(uSun.y/.20,2.))*smoothstep(-.13,.015,uSun.y),night=1.-smoothstep(-.14,.015,uSun.y),moon=smoothstep(0.,.35,uMoon.y)*uMoonPhase*night;
        vec3 c=vec3(.72,.84,.94)*day+vec3(.63,.33,.15)*tw+vec3(.022,.038,.066)*moon+uTown*vec3(.018,.010,.005)*night;
        return vec4(c*a,a);
      }
      vec4 n0PhotoCumulus(vec3 d){
        float up=d.y;if(up<.009||uCloud<.035)return vec4(0.);
        float day=smoothstep(-.08,.28,uSun.y),low=exp(-pow(uSun.y/.22,2.))*smoothstep(-.15,.05,uSun.y),night=1.-smoothstep(-.15,.02,uSun.y),moon=smoothstep(0.,.45,uMoon.y)*uMoonPhase*night;
        vec3 key=night>.5?uMoon:uSun,s=normalize(key+vec3(0.,.12,0.));float over=smoothstep(.58,1.,uCloud),dim=(1.-.62*over)*(1.-.45*uGloom),T=1.,m=max(dot(d,key),0.);
        vec3 sunC=(vec3(1.18,1.12,1.04)*day+vec3(.95,.47,.12)*low+vec3(.024,.039,.070)*moon)*dim;
        vec3 shade=(vec3(.27,.38,.54)*day+vec3(.095,.06,.085)*low)*(1.-.42*over)*(1.-.35*uGloom)+(vec3(.010,.013,.023)+uTown*vec3(.048,.027,.012))*night;
        vec3 acc=vec3(0.);float j=uDisc>.5?mix(.42,.58,n0noise(d.xz*92.+d.y*31.)):.5;for(int i=0;i<7;i++){
          float h=(float(i)+j)/7.;vec2 q=d.xz/(up+.06)*(1.12+h*.36)+uCloudOff*2.6;float k=n0cum(q,h);
          if(k<.01)continue;float sh=n0cum(q+s.xz*.24,min(1.,h+.23));float lit=exp(-sh*2.1)*(.30+.70*h),a=1.-exp(-k*.84);
          vec3 c=shade*(.52+.48*h)+sunC*(lit*.82+pow(m,12.)*.30*exp(-sh*1.8));acc+=T*a*c;T*=1.-a;if(T<.025)break;
        }
        return vec4(acc,1.-T)*smoothstep(.009,mix(.16,.045,over),up);
      }
      vec3 n0PhotoDome(vec3 d){
        vec3 col=n0PhotoClearSky(d);
        if(uDisc>.5&&uSun.y<-.07&&d.y>0.)col+=n0PhotoNightDetails(d);
        col=n0PhotoDisc(d,col,uDisc);
        vec4 ice=n0PhotoCirrus(d);col=col*(1.-ice.a)+ice.rgb;
        vec4 cum=uVol>.5?vec4(0.):n0PhotoCumulus(d);col=col*(1.-cum.a)+cum.rgb;
        return col*mix(1.,.58,uGloom);
      }
      void main(){ vec3 d=normalize(vDir); gl_FragColor = vec4(n0Sky(d, uCape>0.&&uSun.y<.04?0.:uDisc, 1.0-uCape), 1.0);
      if(uCape>0.&&uSkyPhoto>.5){gl_FragColor.rgb=n0PhotoDome(d);}
      else if(uCape>0.){
        float mu=max(dot(d,normalize(uSun)),0.); vec3 col=n0Cape(d,gl_FragColor.rgb);
        if(uDisc>.5) col+=vec3(1.,.86,.66)*smoothstep(.99955,.99985,mu)*34.*smoothstep(-.06,.02,uSun.y);
        float nk=1.-smoothstep(-.17,.0,uSun.y); if(nk>.001){ vec3 n=uDisc>.5?n0Night(d,-uSun):uTown*vec3(.115,.062,.030)*exp(-max(0.,d.y)*6.5); col+=n*nk*smoothstep(-.06,.0,d.y); }
        vec4 c=uVol>.5?vec4(0.):n0cumulus(d);   // clouds with volume are drawn over the sky by cloudpass.js; what is left up here is the ice, ten kilometres high
        if(uVol>.5&&d.y>.02){ vec2 q=d.xz/(d.y+.12)+uCloudOff*.5; vec2 w=n0rot*q; float veil=n0fbm(vec2(w.x*.55,w.y*2.6)+n0fbm(w*.8)*1.6), comb=n0noise(vec2(w.x*2.1,w.y*17.)+veil*5.); float a=smoothstep(.46,.82,veil*(.78+.32*comb))*smoothstep(.02,.22,d.y)*.42*smoothstep(-.12,.10,uSun.y); vec3 ice=mix(vec3(.92,.95,1.),vec3(1.25,.62,.36),exp(-pow(uSun.y/.20,2.)))*(.9+.9*pow(mu,14.)); c=vec4(ice*a,a); } col=col*(1.-c.a)+c.rgb; float ov=smoothstep(.62,1.,uCloud); gl_FragColor.rgb=mix(mix(col,vec3(dot(col,vec3(.3,.5,.2)))*vec3(.92,1.,1.08),ov*.6),col*vec3(.34,.40,.47),ov*.72)*mix(vec3(1.),vec3(.50,.52,.50),uGloom);
      }
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
}

const HAZE_LOW = new THREE.Color(0xa08a80), HAZE_NIGHT = new THREE.Color(0x0e1218);
export class Environment {
  constructor(renderer, scene, shared) {
    this.renderer = renderer; this.scene = scene; this.shared = shared;
    this.p = { time: 17.4, cloud: 0.38, wind: 0.55, windAng: 0, sea: 0.55, tide: 0.0, interiorLight:INTERIOR_LIGHT_DEFAULT, ...FOG_DEFAULTS, ...LOOK_DEFAULTS };
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    const sc = this.sun.shadow.camera; sc.left = -80; sc.right = 80; sc.top = 80; sc.bottom = -80; sc.near = 20; sc.far = 520;
    this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0003; this.sun.shadow.normalBias = 0.25;
    scene.add(this.sun, this.sun.target); this.shadow = new SunShadow(this.sun, scene);
    this.hemi = new THREE.HemisphereLight(0xbcd0ff, 0x6b5a48, 0.3); scene.add(this.hemi);
    scene.fog = new THREE.FogExp2(0x9aa5ad, 0.0011);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), skyMaterial(shared, 1));
    this.sky.scale.setScalar(4000); this.sky.renderOrder = 100; this.sky.frustumCulled = false; scene.add(this.sky);
    this.envScene = new THREE.Scene(); this.envDome=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),skyMaterial(shared,0));this.envScene.add(this.envDome);this.skyPhoto=false;this.skyLat=-30;
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.envDirty = true; this.envAt = 0; this.cloudT = 0;
    this.sunCol = new THREE.Color(); this.lightDir = new THREE.Vector3(); this.day = 1;
    this.set({});
  }
  setRegionalSky(region,enabled){const lat=skyLatitude(region),on=!!enabled;if(this.skyPhoto===on&&this.skyLat===lat)return;this.skyPhoto=on;this.skyLat=lat;this.set({});}
  set(ch,{clock=false}={}) {
    this.continuousSun=clock;
    Object.assign(this.p, ch); Object.assign(this.p, fogSettings(this.p), lookSettings(this.p)); if ('rain' in ch) this.onRain?.(this.p.rain);
    const p = this.p, a = (p.time - 6) / 12 * Math.PI;
    const photo=!!(this.skyPhoto&&this.sky.material.uniforms.uCape.value),state=photo?atmosphereState(p.time,this.skyLat):null;
    const sun=state?new THREE.Vector3(...state.sun):new THREE.Vector3(Math.cos(a),Math.sin(a)*.9,-.22*Math.sin(a)).normalize();
    this.shared.uSkyPhoto.value=photo?1:0;this.envDome.material.uniforms.uCape.value=photo?1:0;
    if(state){this.shared.uMoon.value.fromArray(state.moon);this.shared.uMoonPhase.value=state.phase;this.shared.uSkyBasis.value.set(...state.basis);}
    this.shared.uSun.value.copy(sun); this.shared.uCloud.value = p.cloud; this.shared.uWind.value = p.wind;
    const e = sun.y; this.day = smooth(-0.08, 0.22, e);
    const warm = 1 - smooth(0.0, 0.5, e);
    this.sunCol.setRGB(1, lerp(0.95, 0.46, Math.pow(warm, 1.1)), lerp(0.88, 0.16, Math.pow(warm, 1.1)));
    const moon=photo?e<-.035:e<.06;
    if (moon) { if(photo)this.lightDir.copy(this.shared.uMoon.value);else this.lightDir.copy(sun).negate(); this.sun.color.setRGB(0.55, 0.65, 1.0); this.sun.intensity = 1.05 * smooth(0.06, -0.25, e); }
    else { this.lightDir.copy(sun); this.sun.color.copy(this.sunCol); this.sun.intensity = 3.4 * smooth(-0.02, 0.2, e) + 0.0; }
    this.hemi.intensity = 0.82 + 0.03 * this.day; this.hemi.color.setRGB(0.62 + 0.1 * this.day, 0.74 + 0.06 * this.day, 1.0); this.scene.environmentIntensity = 0.12 + .32 * (1-this.day) + 0.7 * this.day * (1 - 0.4 * p.cloud);
    if (!this.grade && !this.sky.material.uniforms.uCape.value) { const k = this.day * (1 - .7 * p.cloud); this.hemi.intensity *= 1 - .42 * k; this.scene.environmentIntensity *= 1 - .12 * k; this.sun.intensity *= 1 + .3 * k; this.hemi.color.lerp(new THREE.Color(1, .96, .9), .45 * k); }   // one strong sun and less fill, so forms and shadows read
    if (this.sky.material.uniforms.uCape.value) {
      // the streamed world is lit like a photograph: one strong sun, little fill, so shade is shade. The fill is the sky's blue by day and goes cool as the sun warms.
      const golden = Math.exp(-((e / .34) ** 2)) * smooth(-.1, .1, e), day = this.day, over = smooth(.55, 1, p.cloud);
      this.hemi.intensity = lerp(.46, 1.4 + .45 * golden + .42 * over, Math.max(day, .6 * golden)); this.hemi.color.setRGB(lerp(.62, .60, day), lerp(.74, .76, day), 1); this.hemi.color.lerp(new THREE.Color(1, .94, .86), .75 * day); this.hemi.groundColor.setRGB(1.02, .82, .60);   // sunlit ground throws warm light back up
      this.scene.environmentIntensity = lerp(.27, .56 + .16 * golden + .1 * over, day);
      if (moon) { this.sun.color.setRGB(.60, .72, 1); this.sun.intensity = .46 * smooth(.06, -.25, e) * (1 - .75 * over)*(photo?smooth(0,.28,this.shared.uMoon.value.y)*this.shared.uMoonPhase.value:1); }
      else { this.sun.color.setRGB(1, lerp(.93, .58, golden), lerp(.80, .27, golden)); this.sun.intensity = lerp(5.6, 6.2, golden) * smooth(-.02, .16, e) * (1 - .82 * over); }
      // MZANZI exterior: genuine dark intervals between luminaires, with readable moon/sky.
      if (!this.inner && (!this.nightInterior||this.suiteLocal)) { const n = nightSky(day); this.hemi.intensity *= n.hemi; this.scene.environmentIntensity *= n.env; if (moon) this.sun.intensity *= n.moon; }
    }
    { const g = this.gloom || 0; this.shared.uGloom.value = g; if (g) { const k = 1 - .45 * g * this.day; this.hemi.intensity *= k; this.scene.environmentIntensity *= k; } }   // a thunderstorm overhead: the weather sets it (0..1), it is not part of a saved sky
    if (!this.fogHeld) this.scene.fog.density = (0.0009 + 0.0007 * p.cloud + 0.0009 * Math.max(0, p.sea - 0.9)) * p.fogAmount + hazeDensity(p.haze);   // the streamed world keeps its own, far thinner haze: this one, for a single frame twice a second, was the strobing over the city
    if (!this.fogHeld) { const c = this.scene.fog.color.setHex(0x9aa5ad); if (p.haze > 0) { c.lerp(HAZE_LOW, .55 * warm * this.day).lerp(HAZE_NIGHT, 1 - this.day); } }   // authored haze takes the light of the hour, or it would shine at night
    const gr = this.grade; if (gr) { this.hemi.intensity *= gr.hemi; this.scene.environmentIntensity *= gr.env; this.sun.intensity *= gr.sun; }   // per-world grade: a city is lit with a little less fill so façades and ground keep their shadows
    if (this.inner) this.hemi.intensity = Math.max(this.hemi.intensity, this.inner); else if (this.glow) this.hemi.intensity += this.glow * (1 - this.day);   // inside a room its lamps light the people in it   // town light bounced off the sky and the streets: nights you can still see in
    // Deliberate authored interior profile. Does not change the streamed city or the
    // separate Film/Neural-Net lighting. Zero is the previous exterior exactly.
    if(!this.sky.material.uniforms.uCape.value&&this.p.interiorLight>0){const L=interiorScales(this.p.interiorLight);this.hemi.intensity*=L.hemi;this.scene.environmentIntensity*=L.environment;this.sun.intensity*=L.sun;}
    // Ordinary simulation clocks can move every frame. Schedule the
    // reflection environment promptly and at the same two-second order
    // of cadence as before; do not push its deadline away forever.
    // Edits, weather and all other hosts retain their ordinary debounce.
    if(!clock){this.envDirty=true;this.envAt=performance.now()+200;}
    else if(!this.envDirty){this.envDirty=true;this.envAt=performance.now()+2000;}
  }
  update(dt, cam, focus) {
    this.cloudT += dt;
    const sp = 0.004 + 0.02 * this.p.wind;
    this.shared.uCloudOff.value.x += dt * sp * Math.cos(this.p.windAng);
    this.shared.uCloudOff.value.y += dt * sp * Math.sin(this.p.windAng);
    this.sky.position.copy(cam.position);
    this.shadow.update(focus, this.lightDir, cam, this.continuousSun);
    if (this.envDirty && performance.now() > this.envAt) {
      this.envDirty = false;
      const rt = this.pmrem.fromScene(this.envScene, 0.04);
      if (this.envRT) this.envRT.dispose();
      this.envRT = rt; this.scene.environment = rt.texture;
    }
  }
}
