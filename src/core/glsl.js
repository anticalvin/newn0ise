// Shared GLSL: noise, analytic sky, aerial-perspective fog. Every material (terrain, water, foliage,
// rocks, character) uses the SAME sky function for fog, so the horizon always matches the sky.
import * as THREE from 'three';

export const NOISE_GLSL = /* glsl */`
float n0hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n0noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(n0hash(i),n0hash(i+vec2(1,0)),f.x),mix(n0hash(i+vec2(0,1)),n0hash(i+vec2(1,1)),f.x),f.y);}
float n0fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n0noise(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}
float n0fbm5(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n0noise(p);p=p*2.07+vec2(17.1,9.2);a*=.5;}return s;}
`;

export const SKY_GLSL = /* glsl */`
/* when the world is drawn into a post-processing target three leaves tone mapping to the output pass, so the fog colour is left linear here */
#ifndef TONE_MAPPING
vec3 toneMapping(vec3 c){ return c; }
#endif
uniform vec3 uSun,uMoon; uniform float uCloud,uTown,uSkyPhoto,uMoonPhase; uniform vec2 uCloudOff;
vec3 n0Sky(vec3 d, float disc, float clouds){
  float sunh = uSun.y;
  float dayAmt = smoothstep(-0.10, 0.28, sunh);
  float duskAmt = exp(-pow(sunh/0.22, 2.0));
  float night = 1.0 - smoothstep(-0.14, 0.04, sunh);
  vec3 zen = mix(vec3(0.004,0.007,0.024), vec3(0.055,0.16,0.40), dayAmt);
  vec3 hor = mix(vec3(0.010,0.016,0.040), vec3(0.40,0.50,0.60), dayAmt);
  float mu = max(dot(d, uSun), 0.0);
  float up = clamp(d.y, 0.0, 1.0);
  vec3 col = mix(hor, zen, pow(up, 0.5));
  vec3 sunset = vec3(1.0, 0.36, 0.10);
  col += sunset * duskAmt * (pow(mu, 7.0) * 1.3 + pow(mu, 2.0) * 0.30 * (1.0 - up)) ;
  col += vec3(0.75, 0.28, 0.30) * duskAmt * 0.12 * pow(1.0 - up, 4.0);
  col += vec3(1.0, 0.80, 0.60) * pow(mu, 40.0) * 0.30 * dayAmt;
  if (disc > 0.5 && d.y > -0.02) col += vec3(1.0, 0.86, 0.66) * smoothstep(0.99955, 0.99985, mu) * 38.0 * smoothstep(-0.06, 0.02, sunh);
  col = mix(col, hor * 0.85, smoothstep(0.0, -0.14, d.y));
  if (night > 0.01 && d.y > 0.0 && disc > 0.5) {
    vec3 q = d * 230.0; vec3 id = floor(q);
    float h = fract(sin(dot(id, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    float st = step(0.9972, h) * smoothstep(0.0, 0.25, d.y);
    col += vec3(0.8, 0.86, 1.0) * st * smoothstep(0.38, 0.0, length(fract(q) - 0.5)) * night * 1.8;
    { float mm = max(dot(d, -uSun), 0.0); col += vec3(0.75, 0.82, 1.0) * smoothstep(0.9992, 0.9996, mm) * 2.6 * night; }
  }
  if (clouds > 0.5 && d.y > 0.0) {
    vec2 cp = d.xz / (d.y * 0.9 + 0.20) * 0.55 + uCloudOff;
    vec2 ray = d.xz / max(.28, d.y) * .043;
    float optical = 0.;
    float lightDepth = 0.;
    float coverage = .82 - .60 * uCloud;
    for (int i=0; i<5; i++) {
      float h = (float(i)+.5)/5.;
      vec2 uv = cp*1.85 + ray*(float(i)-2.);
      float shape = n0fbm(uv) - .47*(h-.5)*(h-.5);
      float density = smoothstep(coverage-.095,coverage+.13,shape);
      optical += density;
      lightDepth += density*smoothstep(coverage-.06,coverage+.14,n0noise(uv+uSun.xz*.23))*(1.-h);
    }
    float c = n0fbm5(cp*1.85);
    float dens = (1.-exp(-optical*.62))*smoothstep(0.,.17,uCloud);
    float c2 = n0fbm(cp*1.85 + uSun.xz * 0.16);
    float lit = clamp(0.86 + (c - c2) * 2.1 - lightDepth*.24, 0.0, 1.0);
    vec3 cl = mix(vec3(0.17, 0.19, 0.24), vec3(1.0, 0.96, 0.90), lit) * (0.10 + 0.90 * dayAmt);
    cl = mix(cl, cl * vec3(1.0, 0.52, 0.32) + vec3(0.30, 0.09, 0.02) * lit, duskAmt * 0.85);
    cl += vec3(1.,.65,.35)*pow(mu,9.)*exp(-optical*.49)*dayAmt*1.6;
    cl += vec3(0.03, 0.04, 0.07) * night;
    dens *= smoothstep(0.0, 0.16, d.y);
    col = mix(col, cl, dens * 0.93);
  }
  return col;
}
// Scene-linear optical approximation: stronger air-path haze near the horizon, broad
// Rayleigh blue, forward Mie glare, sunward twilight and the antisolar pink belt.
// Same clear radiance is used by the streamed dome, PMREM, sea and far-horizon fog.
vec3 n0PhotoClearSky(vec3 d){
 float up=clamp(d.y,0.,1.),h=uSun.y,day=smoothstep(-.07,.30,h),tw=exp(-pow((h+.035)/.17,2.))*smoothstep(-.20,.025,h),night=1.-smoothstep(-.20,-.045,h);
 float mu=dot(normalize(d),uSun),sunward=max(0.,mu),anti=max(0.,-mu),air=exp(-up*4.2),horizon=exp(-up*7.5);
 vec3 noon=mix(vec3(.063,.167,.390),vec3(.43,.56,.67),air);
 noon+=vec3(.31,.22,.12)*pow(sunward,9.)*(.4+.6*air)*day;
 vec3 blue=mix(vec3(.016,.045,.118),vec3(.10,.19,.27),exp(-up*2.6));
 vec3 belt=vec3(.17,.062,.043)*exp(-pow((up-.075)/.105,2.))*pow(anti,.65);
 vec3 warm=vec3(.91,.32,.067)*pow(sunward,2.8)*exp(-up*4.2)+vec3(.18,.095,.055)*horizon;
 vec3 dusk=blue+warm+belt;
 float m=max(0.,dot(d,uMoon)),moon=night*smoothstep(0.,.25,uMoon.y)*uMoonPhase;
 vec3 dark=mix(vec3(.004,.008,.019),vec3(.010,.017,.030),exp(-up*4.8));
 dark+=moon*vec3(.025,.040,.071)*(pow(m,7.)*.35+pow(m,65.)*.8);
 dark+=uTown*night*(vec3(.065,.031,.012)*exp(-up*7.)+vec3(.009,.007,.006)*exp(-up*1.8))*(1.+.45*uCloud);
 vec3 col=mix(dusk,noon,day);col=mix(col,dark,night);
 col+=vec3(.32,.22,.12)*pow(sunward,90.)*tw+vec3(.58,.44,.29)*pow(sunward,2500.)*day;
 return col;
}
// the clear sky of the streamed world, over the base colour: shared by the dome and by what the sea reflects
vec3 n0Cape(vec3 d, vec3 base){
  if(uSkyPhoto>.5)return n0PhotoClearSky(d);
  float y=clamp(d.y,0.,1.), day=smoothstep(-.06,.30,uSun.y), low=exp(-pow(max(0.,uSun.y+.02)/.22,2.))*smoothstep(-.20,.02,uSun.y), mu=max(dot(d,normalize(uSun)),0.);
  vec3 noon=mix(vec3(.50,.66,.80),vec3(.050,.165,.46),pow(y,.42));
  vec3 dusk=mix(vec3(1.02,.52,.17),vec3(.72,.56,.36),smoothstep(0.,.16,y)); dusk=mix(dusk,vec3(.27,.41,.47),smoothstep(.08,.34,y)); dusk=mix(dusk,vec3(.075,.17,.32),smoothstep(.28,.85,y)); dusk=mix(dusk*vec3(.66,.74,.84),dusk,.3+.7*mu);
  vec3 col=mix(base,noon,day*(1.-low)); col=mix(col,dusk,low*.9);
  return col+vec3(1.,.72,.42)*(.34*pow(mu,9.)+1.3*pow(mu,130.))*(.25+.75*low)*smoothstep(-.12,.10,uSun.y)+vec3(1.,.93,.82)*pow(mu,900.)*6.*day;
}
vec3 n0SkyFog(vec3 d){ return n0Sky(normalize(vec3(d.x, clamp(d.y, 0.0, 0.07), d.z)), 0.0, 0.0); }
`;

// The night over the streamed world, added to the base colour by the dome only (the sea and the reflections take the plain night, so nothing sparkles on a wave).
// The Milky Way, stars in three sizes, the Southern Cross with its pointers in the south, a full moon with its seas, and the glow a town puts into the air. uTown 0..1: the brighter the town, the fewer faint stars.
export const NIGHT_GLSL = /* glsl */`
uniform mat3 uSkyBasis;
vec4 n0starHash(vec3 p){ vec4 q = fract(p.xyzx * vec4(.1031, .1030, .0973, .1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
/* one star at most in each cell of a cube's six faces; never drawn smaller than a pixel, so none of them flickers as you turn */
vec3 n0stars(vec3 d, float n, float share, float px, float t){
  vec3 a = abs(d); float f; vec2 p; if (a.x > a.y && a.x > a.z) { p = d.yz / a.x; f = d.x > 0. ? 1. : 2.; } else if (a.y > a.z) { p = d.xz / a.y; f = d.y > 0. ? 3. : 4.; } else { p = d.xy / a.z; f = d.z > 0. ? 5. : 6.; }
  p *= n; vec2 id = floor(p); vec4 h = n0starHash(vec3(id, f * 17. + n)); if (h.x > share) return vec3(0.);
  vec2 at = .22 + .56 * h.yz; float r = max(px * n * 1.05, .035), e = length(fract(p) - at) / r, mag = h.x / share; mag = .12 + .88 * pow(mag, 5.);
  vec3 tone = mix(mix(vec3(.62, .75, 1.), vec3(1., .97, .92), smoothstep(0., .6, h.w)), vec3(1., .68, .42), smoothstep(.8, 1., h.w));
  return tone * mag * exp(-e * e * 1.6) * (.8 + .2 * sin(h.w * 400. + t * (3. + 5. * h.y)));
}
vec3 n0Night(vec3 d, vec3 moon){
  float up = clamp(d.y, 0., 1.), px = max(length(fwidth(d)), .0004), clearK = smoothstep(.01, .20, up), faint = 1. - .62 * uTown; vec3 c = vec3(.004, .010, .020) * (1. - .5 * up);
  // the galaxy: a leaning band with a bright heart and dark lanes
  const vec3 G = vec3(.6188, .3593, .6986), H = vec3(-.3649, .9190, -.1494), S = vec3(-.6957, -.1625, .6997);
  float b = dot(d, G), l = dot(d, H), lane = n0fbm5(vec2(atan(dot(d, S), l) * 3.1, b * 6.2) * 1.35 + 4.), puff = n0fbm(vec2(atan(dot(d, S), l) * 6., b * 13.) + 9.), band = exp(-b * b * 24.), heart = exp(-b * b * 46. - (1. - l) * 4.5), dust = smoothstep(.44, .60, lane) * exp(-b * b * 90.);
  c += (vec3(.040, .048, .074) * band * (.25 + 1.15 * puff) * (.5 + .5 * smoothstep(-.5, .9, l)) + vec3(.115, .078, .052) * heart * (.5 + .8 * puff)) * (1. - .86 * dust) * clearK * faint;
  float t = uCloudOff.x * 130. + uCloudOff.y * 90.;
  vec3 st = n0stars(d, 17., .10, px, t) * 2.8 + n0stars(d, 43., .07, px, t) * .85 * mix(1., .55, uTown) + n0stars(d.zxy, 104., .03 + .22 * band, px, 0.) * .32 * faint * faint;
  // the Southern Cross and the two pointers, due south
  const vec3 C = vec3(.0998, .5688, .8164); vec3 R = normalize(cross(vec3(0., 1., 0.), C)), U = cross(C, R); if (dot(d, C) > .93) { vec2 q = vec2(-dot(d, R), dot(d, U)) / .0698; float rr = max(px * 1.25, .0011) / .0698;
    vec4 X = vec4(length(q - vec2(-.12, -1.55)), length(q - vec2(.25, 1.50)), length(q - vec2(-1.05, .10)), length(q - vec2(1.0, .42))); vec3 Y = vec3(length(q - vec2(.46, -.36)), length(q - vec2(-3.1, -.75)), length(q - vec2(-4.5, -1.15))); X /= rr; Y /= rr;
    st += vec3(.80, .88, 1.) * (exp(-X.x * X.x) * 5. + exp(-X.z * X.z) * 4.2 + exp(-X.w * X.w) * 2.8 + exp(-Y.x * Y.x) * .8 + exp(-Y.y * Y.y) * 4.4) + vec3(1., .72, .48) * exp(-X.y * X.y) * 4. + vec3(1., .92, .74) * exp(-Y.z * Y.z) * 5.2; }
  c += st * clearK;
  // the moon: small, soft and grey-gold, with a quiet ring of light
  vec3 M = normalize(moon); float md = dot(d, M); if (md > .6) { vec3 mr = normalize(cross(vec3(0., 1., .01), M)), mu = cross(M, mr); vec2 q = vec2(dot(d, mr), dot(d, mu)); const float R0 = .0235; float r = length(q), disc = 1. - smoothstep(R0 - px * 1.5, R0 + px * .5, r);
    float seas = smoothstep(.38, .62, n0fbm(q / R0 * 1.5 + 5.2)), rays = n0noise(q / R0 * 6.); vec3 face = vec3(1.02, .97, .86) * mix(1., .56, seas) * (.9 + .16 * rays) * (1. - .22 * smoothstep(.55, 1., r / R0)); c = mix(c, face * 1.05, disc); c += vec3(.42, .52, .72) * (exp(-r * 30.) * .13 + exp(-r * 7.) * .035) * (1. - disc); }
  // the town's light in the air, low and warm
  c += uTown * (vec3(.115, .062, .030) * exp(-up * 6.5) + vec3(.020, .013, .012) * exp(-up * 1.6));
  return c;
}
// Procedural stellar field (not a catalog): same equatorial sphere rotates through the
// fictional day. Rare bright stars, densely distributed faint stars, pixel-footprint
// attenuation and air/cloud/urban extinction. No fake fixed named constellation.
vec3 n0PhotoStars(vec3 d,float n,float share,float px,float m0,float span){
 vec3 a=abs(d);float f;vec2 p;if(a.x>a.y&&a.x>a.z){p=d.yz/a.x;f=d.x>0.?1.:2.;}else if(a.y>a.z){p=d.xz/a.y;f=d.y>0.?3.:4.;}else{p=d.xy/a.z;f=d.z>0.?5.:6.;}
 p*=n;vec2 id=floor(p);vec4 h=n0starHash(vec3(id,f*17.+n));if(h.x>share)return vec3(0.);
 vec2 at=.16+.68*h.yz;float sig=clamp(px*.78,.00042,.0038)*n,e=length(fract(p)-at)/max(.001,sig);
 float mag=m0+span*pow(h.x/max(share,.0001),.58),energy=min(2.2,3.8*exp2(-1.32877*mag)*clamp(pow(.00165/max(px,.0006),2.),.42,1.35));
 vec3 tint=mix(vec3(.78,.87,1.),vec3(1.,.94,.81),smoothstep(.4,.95,h.w));
 return tint*energy*exp(-.5*e*e);
}
vec3 n0PhotoNightDetails(vec3 d){
 float up=clamp(d.y,0.,1.),px=max(length(fwidth(d))*.72,.00045),night=1.-smoothstep(-.19,-.08,uSun.y);
 float air=smoothstep(.015,.24,up),moonK=smoothstep(0.,.35,uMoon.y)*uMoonPhase,nearMoon=max(0.,dot(d,uMoon));
 float clear=air*night*(1.-.65*smoothstep(.46,.9,uCloud)),faint=clear*(1.-.76*uTown)*(1.-.45*moonK)*(1.-.85*moonK*pow(nearMoon,18.));
 vec3 q=normalize(uSkyBasis*d);const vec3 gal=vec3(.72,.28,.635);float b=dot(q,gal),band=exp(-b*b*38.);
 float lane=n0fbm(vec2(atan(q.y,q.x)*5.,b*15.)+11.),puff=n0fbm(vec2(atan(q.y,q.x)*10.,b*31.)-6.);
 vec3 stars=n0PhotoStars(q,22.,.070,px,-.35,2.8)*clear*(1.-.48*uTown)*(1.-.5*moonK*pow(nearMoon,14.));
 stars+=n0PhotoStars(q,65.,.048,px,2.0,2.7)*faint;
 stars+=n0PhotoStars(q.zxy,136.,.016+.023*band,px,3.9,2.6)*faint;
 vec3 galaxy=vec3(.020,.025,.040)*band*(.30+.90*puff)*(1.-.80*smoothstep(.46,.67,lane))*faint;
 return stars+galaxy;
}
vec3 n0PhotoDisc(vec3 d,vec3 col,float disc){
 if(disc<.5)return col;
 float px=max(length(fwidth(d))*.70,.00035),sr=length(cross(d,uSun)),smask=dot(d,uSun)>.999?1.-smoothstep(.00465-px*.7,.00465+px*.7,sr):0.;
 col+=vec3(1.,.87,.67)*smask*18.*smoothstep(-.015,.025,uSun.y);
 if(uMoon.y<-.012||dot(d,uMoon)<.999)return col;
 vec3 mr=normalize(cross(vec3(0.,1.,.001),uMoon)),mu=cross(uMoon,mr);vec2 q=vec2(dot(d,mr),dot(d,mu));float r=length(q),R=.00455,mask=1.-smoothstep(R-px*.7,R+px*.7,r);vec2 v=q/R;
 vec3 n=normalize(-uMoon*sqrt(max(0.,1.-dot(v,v)))+mr*v.x+mu*v.y);
 float phase=max(0.,dot(n,uSun)),maria=smoothstep(.40,.68,n0fbm(v*1.65+vec2(3.8,12.))),textureK=mix(1.,.62,maria);
 vec3 face=vec3(1.20,1.13,.99)*textureK*(.035+1.15*phase);float rise=smoothstep(-.012,.055,uMoon.y);
 return mix(col,face,mask*rise);
}
`;

// Custom fog for MeshStandardMaterial: blend toward the analytic sky colour in the view direction.
const FOG_STD = /* glsl */`
#ifdef USE_FOG
  float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
  vec3 n0wd = normalize(-vViewPosition * mat3(viewMatrix));
  vec3 n0fc = linearToOutputTexel(vec4(toneMapping(n0SkyFog(n0wd)), 1.0)).rgb;
  gl_FragColor.rgb = mix(gl_FragColor.rgb, n0fc, fogFactor);
#endif
`;
export const FOG_WATER = /* glsl */`
#ifdef USE_FOG
  float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
  vec3 n0fc = linearToOutputTexel(vec4(toneMapping(n0SkyFog(normalize(vW - cameraPosition))), 1.0)).rgb;
  gl_FragColor.rgb = mix(gl_FragColor.rgb, n0fc, fogFactor);
#endif
`;

/* the streamed world's far sea: haze turns it into the very sky above it, in whichever direction you look, so the edge of the world is never a grey bar. Call it from onBeforeCompile; `shared` is env.shared. */
export function meltIntoSky(sh, shared) {
  shared.uTown ||= { value: 0 }; for (const k of ['uSun', 'uCloud', 'uCloudOff', 'uTime', 'uTown','uMoon','uMoonPhase','uSkyPhoto']) sh.uniforms[k] = shared[k];
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE_GLSL + SKY_GLSL).replace('#include <fog_fragment>', `
#ifdef USE_FOG
  { vec3 wd = normalize(-vViewPosition * mat3(viewMatrix)), sd = normalize(vec3(wd.x, .006, wd.z)); float nk = 1. - smoothstep(-.17, .0, uSun.y), hz = max(1. - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth), smoothstep(-.012, -.0015, wd.y));
    vec3 far = n0Cape(sd, n0Sky(sd, 0., 0.)) + (vec3(.004, .010, .020) + uTown * vec3(.135, .075, .042)) * nk*(1.-uSkyPhoto);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, far, hz); }
#endif`);
}

export function makeShared() {
  return {
    uSun: { value: new THREE.Vector3(-1, 0.1, 0) }, uMoon:{value:new THREE.Vector3(1,.1,0)},uMoonPhase:{value:.85},uSkyPhoto:{value:0},uSkyBasis:{value:new THREE.Matrix3()},uTown:{value:0}, uCloud: { value: 0.35 }, uCloudOff: { value: new THREE.Vector2() },
    uTime: { value: 0 }, uWater: { value: 0 }, uSwash: { value: 0.35 }, uWind: { value: 0.5 },
  };
}

// Patch a MeshStandardMaterial: shared sky/fog + optional custom vertex/fragment snippets.
// hooks: vHead, vNormal (replaces beginnormal_vertex), vBegin (replaces begin_vertex), vAfter (appended after begin_vertex),
//        fHead, fColor (after color_fragment), fRough (replaces roughnessmap_fragment), fNormal (after normal_fragment_maps)
export function patchStandard(mat, shared, hooks = {}, key = 'std') {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shared, hooks.uniforms || {});
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + (hooks.vHead || ''))
      .replace('#include <beginnormal_vertex>', hooks.vNormal || '#include <beginnormal_vertex>')
      .replace('#include <begin_vertex>', (hooks.vBegin || '#include <begin_vertex>') + '\n' + (hooks.vAfter || ''));
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + NOISE_GLSL + SKY_GLSL + (hooks.fHead || ''))
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (hooks.fColor || ''))
      .replace('#include <roughnessmap_fragment>', hooks.fRough || '#include <roughnessmap_fragment>')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (hooks.fNormal || ''))
      .replace('#include <fog_fragment>', FOG_STD);
  };
  mat.customProgramCacheKey = () => 'n0_' + key;
  return mat;
}
