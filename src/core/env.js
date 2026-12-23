// EnvironmentSystem: ONE state (time, cloud, wind, sea, tide) drives sun, sky, fog, lighting, water and foliage wind.
import * as THREE from 'three';
import { NOISE_GLSL, SKY_GLSL } from './glsl.js';
import { clamp, smooth, lerp } from './util.js';

function skyMaterial(shared, disc) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uCape: { value: 0 }, uDisc: { value: disc } },
    side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
    fragmentShader: NOISE_GLSL + SKY_GLSL + `varying vec3 vDir; uniform float uDisc, uCape;
      // cumulus: a slab of air marched in ten steps. The base is flat and the threshold climbs with height, so clouds dome; one tap towards the sun gives them a lit side and a dark belly.
      mat2 n0rot=mat2(.80,.60,-.60,.80); float n0cum(vec2 p, float h){ float b=n0fbm(p*.40+3.); vec2 q=n0rot*p; float puff=n0noise(q*1.55+11.)*.5+n0noise(n0rot*q*3.4)*.28+n0noise(q*7.7)*.14+n0noise(n0rot*q*16.)*.08; float d=b*.62+.38*puff; float cut=.665-.30*uCloud+.17*h*h+.05*(1.-smoothstep(0.,.08,h)); return smoothstep(cut,cut+.075,d); }
      vec4 n0cumulus(vec3 d){
        float up=d.y; if(up<.012||uCloud<.03) return vec4(0.); vec3 s=normalize(uSun+vec3(0.,.12,0.)); float T=1., day=smoothstep(-.06,.25,uSun.y), low=exp(-pow(uSun.y/.24,2.)); vec3 acc=vec3(0.);
        float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); vec3 sunC=mix(vec3(1.45,1.32,1.14),vec3(1.7,.72,.30),low)*(.05+.95*day), belly=mix(vec3(.42,.50,.63),vec3(.34,.27,.36),low)*(.08+.92*day)+vec3(.012,.016,.028);
        float mu=max(dot(d,normalize(uSun)),0.);
        for(int i=0;i<10;i++){ float h=(float(i)+j)/10.; vec2 q=d.xz/(up+.055)*(1.15+h*.30)+uCloudOff*2.6; float k=n0cum(q,h); if(k<.01) continue;
          float sh=n0cum(q+s.xz*.20,min(1.,h+.22))*.8+n0cum(q+s.xz*.46,min(1.,h+.45))*.5; float lit=exp(-sh*1.75)*(.35+.65*h); float a=1.-exp(-k*.62);
          float storm=smoothstep(.6,1.,uCloud); vec3 c=belly*mix(1.,.34+.34*n0noise(q*.9+4.),storm)*(.62+.5*h)+(sunC*lit+sunC*pow(mu,10.)*.9*exp(-sh))*(1.-.86*storm); acc+=T*a*c; T*=1.-a; if(T<.03) break; }
        float far=smoothstep(.012,mix(.16,.05,smoothstep(.6,1.,uCloud)),up); return vec4(acc,1.-T)*far; }
      void main(){ vec3 d=normalize(vDir); gl_FragColor = vec4(n0Sky(d, uDisc, 1.0-uCape), 1.0);
      if(uCape>0.){
        float y=clamp(d.y,0.,1.), day=smoothstep(-.06,.30,uSun.y), low=exp(-pow(max(0.,uSun.y+.02)/.22,2.))*smoothstep(-.20,.02,uSun.y), mu=max(dot(d,normalize(uSun)),0.);
        vec3 noon=mix(vec3(.50,.66,.80),vec3(.050,.165,.46),pow(y,.42));
        vec3 dusk=mix(vec3(1.02,.52,.17),vec3(.72,.56,.36),smoothstep(0.,.16,y)); dusk=mix(dusk,vec3(.27,.41,.47),smoothstep(.08,.34,y)); dusk=mix(dusk,vec3(.075,.17,.32),smoothstep(.28,.85,y)); dusk=mix(dusk*vec3(.66,.74,.84),dusk,.3+.7*mu);
        vec3 col=mix(gl_FragColor.rgb,noon,day*(1.-low)); col=mix(col,dusk,low*.9);
        col+=vec3(1.,.72,.42)*(.34*pow(mu,9.)+1.3*pow(mu,130.))*(.25+.75*low)*smoothstep(-.12,.10,uSun.y)+vec3(1.,.93,.82)*pow(mu,900.)*6.*day;
        if(uDisc>.5) col+=vec3(1.,.86,.66)*smoothstep(.99955,.99985,mu)*34.*smoothstep(-.06,.02,uSun.y);
        vec4 c=n0cumulus(d); col=col*(1.-c.a)+c.rgb; float ov=smoothstep(.62,1.,uCloud); gl_FragColor.rgb=mix(mix(col,vec3(dot(col,vec3(.3,.5,.2)))*vec3(.92,1.,1.08),ov*.6),col*vec3(.34,.40,.47),ov*.72);
      }
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
}

export class Environment {
  constructor(renderer, scene, shared) {
    this.renderer = renderer; this.scene = scene; this.shared = shared;
    this.p = { time: 17.4, cloud: 0.38, wind: 0.55, windAng: 0, sea: 0.55, tide: 0.0 };
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    const sc = this.sun.shadow.camera; sc.left = -80; sc.right = 80; sc.top = 80; sc.bottom = -80; sc.near = 20; sc.far = 520;
    this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0003; this.sun.shadow.normalBias = 0.25;
    scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xbcd0ff, 0x6b5a48, 0.3); scene.add(this.hemi);
    scene.fog = new THREE.FogExp2(0x9aa5ad, 0.0011);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), skyMaterial(shared, 1));
    this.sky.scale.setScalar(4000); this.sky.renderOrder = 100; this.sky.frustumCulled = false; scene.add(this.sky);
    this.envScene = new THREE.Scene(); this.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), skyMaterial(shared, 0)));
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.envDirty = true; this.envAt = 0; this.cloudT = 0;
    this.sunCol = new THREE.Color(); this.lightDir = new THREE.Vector3(); this.day = 1;
    this.set({});
  }
  set(ch) {
    Object.assign(this.p, ch);
    const p = this.p, a = (p.time - 6) / 12 * Math.PI;
    const sun = new THREE.Vector3(Math.cos(a), Math.sin(a) * 0.9, -0.22 * Math.sin(a)).normalize();
    this.shared.uSun.value.copy(sun); this.shared.uCloud.value = p.cloud; this.shared.uWind.value = p.wind;
    const e = sun.y; this.day = smooth(-0.08, 0.22, e);
    const warm = 1 - smooth(0.0, 0.5, e);
    this.sunCol.setRGB(1, lerp(0.95, 0.46, Math.pow(warm, 1.1)), lerp(0.88, 0.16, Math.pow(warm, 1.1)));
    const moon = e < 0.06;
    if (moon) { this.lightDir.copy(sun).negate(); this.sun.color.setRGB(0.55, 0.65, 1.0); this.sun.intensity = 1.05 * smooth(0.06, -0.25, e); }
    else { this.lightDir.copy(sun); this.sun.color.copy(this.sunCol); this.sun.intensity = 3.4 * smooth(-0.02, 0.2, e) + 0.0; }
    this.hemi.intensity = 0.82 + 0.03 * this.day; this.hemi.color.setRGB(0.62 + 0.1 * this.day, 0.74 + 0.06 * this.day, 1.0); this.scene.environmentIntensity = 0.12 + .32 * (1-this.day) + 0.7 * this.day * (1 - 0.4 * p.cloud);
    if (this.sky.material.uniforms.uCape.value) {
      // the streamed world is lit like a photograph: one strong sun, little fill, so shade is shade. The fill is the sky's blue by day and goes cool as the sun warms.
      const golden = Math.exp(-((e / .26) ** 2)) * smooth(-.1, .1, e), day = this.day, over = smooth(.55, 1, p.cloud);
      this.hemi.intensity = lerp(.62, .80 + .16 * golden + .35 * over, day); this.hemi.color.setRGB(lerp(.62, .60, day), lerp(.74, .76, day), 1); this.hemi.color.lerp(new THREE.Color(1, .94, .86), .6 * day); this.hemi.groundColor.setRGB(.74, .62, .48);
      this.scene.environmentIntensity = lerp(.34, .52 + .12 * golden, day);
      if (!moon) { this.sun.color.setRGB(1, lerp(.93, .56, golden), lerp(.80, .25, golden)); this.sun.intensity = lerp(5.4, 5.0, golden) * smooth(-.02, .16, e) * (1 - .82 * over); }
    }
    this.scene.fog.density = 0.0009 + 0.0007 * p.cloud + 0.0009 * Math.max(0, p.sea - 0.9);
    const gr = this.grade; if (gr) { this.hemi.intensity *= gr.hemi; this.scene.environmentIntensity *= gr.env; this.sun.intensity *= gr.sun; }   // per-world grade: a city is lit with a little less fill so façades and ground keep their shadows
    if (this.glow) this.hemi.intensity += this.glow * (1 - this.day);   // town light bounced off the sky and the streets: nights you can still see in
    this.envDirty = true; this.envAt = performance.now() + 200;
  }
  update(dt, cam, focus) {
    this.cloudT += dt;
    const sp = 0.004 + 0.02 * this.p.wind;
    this.shared.uCloudOff.value.x += dt * sp * Math.cos(this.p.windAng);
    this.shared.uCloudOff.value.y += dt * sp * Math.sin(this.p.windAng);
    this.sky.position.copy(cam.position);
    this.sun.position.copy(focus).addScaledVector(this.lightDir, 200); this.sun.target.position.copy(focus);
    if (this.envDirty && performance.now() > this.envAt) {
      this.envDirty = false;
      const rt = this.pmrem.fromScene(this.envScene, 0.04);
      if (this.envRT) this.envRT.dispose();
      this.envRT = rt; this.scene.environment = rt.texture;
    }
  }
}
