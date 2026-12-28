// Shop windows with a room behind them: the glass finds, for every pixel, where your line of sight meets the walls, floor and ceiling of a room, a display right behind the glass and an aisle further in. No models, one draw call.
import * as THREE from 'three';
import { CRACKS, CRACK_GLSL } from './cracks.js';
import { loadShelfAtlas } from './package-art.js';

/* One shared texture/uniform pair, with the old colour path unchanged until ready. */
let shelfUniforms;
export function foregroundAtlas() {
  if(shelfUniforms)return shelfUniforms;
  const tex=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);tex.colorSpace=THREE.SRGBColorSpace;tex.needsUpdate=true;
  shelfUniforms={uFrontLabels:{value:tex},uFrontLabelsReady:{value:0}};
  loadShelfAtlas(image=>{const art=new THREE.Texture(image);art.colorSpace=THREE.SRGBColorSpace;art.anisotropy=4;art.needsUpdate=true;shelfUniforms.uFrontLabels.value=art;shelfUniforms.uFrontLabelsReady.value=1;tex.dispose();});
  return shelfUniforms;
}
export const DEEP = 3.4, TALL = 3.06;
/* attributes of one pane: place holds [metres from the left of the shop, metres above its floor], shop [its width, its cell in the painted rooms across and down, a number of its own], along the direction of the front */
export function shopGlass(map) {
  const m = new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveIntensity: .36, roughness: .1, metalness: 0, side: THREE.DoubleSide });
  const front=foregroundAtlas();
  m.onBeforeCompile = s => { Object.assign(s.uniforms, CRACKS, front);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 place; attribute vec4 shop; attribute vec2 along; varying vec2 vPlace; varying vec4 vShop; varying vec2 vAlong; varying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = place; vShop = shop; vAlong = along; vAt = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vPlace; varying vec4 vShop; varying vec2 vAlong; varying vec3 vAt;${CRACK_GLSL}`).replace('#include <map_pars_fragment>', `#include <map_pars_fragment>
uniform sampler2D uFrontLabels; uniform float uFrontLabelsReady;
vec2 labelUV(float id,vec2 f){vec2 off=vec2(mod(id,4.)*256.,floor(id/4.)*256.)+vec2(21.5,6.5);return vec2((off.x+212.*clamp(f.x,0.,1.))/1024.,1.-(off.y+243.*(1.-clamp(f.y,0.,1.)))/2048.);}
float sh(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 shopRoom() {
  vec3 T = vec3(vAlong.x, 0., vAlong.y), In = vec3(vAlong.y, 0., -vAlong.x), V = normalize(vAt - cameraPosition); float into = dot(V, In); if (into < 0.) { In = -In; into = -into; } into = max(into, .04);
  vec3 d = vec3(dot(V, T), V.y, into), o = vec3(vPlace, 0.); float W = vShop.x, D = ${DEEP.toFixed(1)}, H = ${TALL.toFixed(2)}, k = floor(vShop.y * 4. + .1) + 4. * step(vShop.z, .25), sd = vShop.w; vec2 cell = vShop.yz, px = vec2(dFdx(vPlace.x), dFdy(vPlace.y)) * vec2(.25 / 9., .46 / H);
  float tx = d.x > 0. ? (W - o.x) / d.x : -o.x / min(d.x, -1e-4), ty = d.y > 0. ? (H - o.y) / d.y : -o.y / min(d.y, -1e-4), tz = D / d.z, t = min(tz, min(tx, ty)); vec3 p = o + d * t, c; float sf = min(1., 9. / max(W, 9.));
  #define ROOM(u, v) textureGrad(map, cell + vec2(clamp(u, .01, .99) * .25, .02 + clamp(v, .0, .98) * .46), vec2(px.x, 0.), vec2(0., px.y)).rgb
  float off = fract(sd * 7.3) * max(0., 1. - W / 9.);
  if (t == tz) c = ROOM(off + p.x / 9. * sf, p.y / H); else if (t == tx) c = ROOM(fract(sd * 3.1 + p.z / 9.), p.y / H) * .72;
  else if (d.y > 0.) { c = vec3(.80, .79, .75) * .62; vec2 q = vec2(fract(p.x / 1.9 + sd), fract(p.z / 1.15)); if (abs(q.x - .5) < .3 && abs(q.y - .5) < .07) c = vec3(2.1, 2., 1.8); }
  else { vec2 q = floor(p.xz / .45); c = ROOM(.5, .03) * (1.05 + .25 * mod(q.x + q.y, 2.)); }
  c *= mix(1., .62, clamp(p.z / D, 0., 1.)) * mix(.72, 1., smoothstep(0., .35, min(p.x, W - p.x)));
  /* goods standing up in front of all that: an aisle in the middle of the room, then the display behind the glass */
  // Atlas row is bottom-origin; the legacy room shading k uses its own historical convention.
  float labelRoom = floor(vShop.y*4.+.1)+4.*(1.-step(.25,vShop.z));
  float bare = step(.5, k) * (1. - step(1.5, k)) + step(4.5, k) * (1. - step(6.5, k));   /* somewhere you sit or are helped: tables and counters, nothing for sale in the window */
  float shelf = step(2.5, k) * (1. - step(4.5, k) * step(k, 6.5));
  for (int i = 0; i < 2; i++) { float z = i == 0 ? 1.75 : .42, base = i == 0 ? (shelf > .5 ? .35 : .8) : (shelf > .5 ? .5 : .62), top = i == 0 ? (shelf > .5 ? 1.25 : .3) : .36; if (bare > .5) { if (i == 1) continue; base = .76; top = 0.; } float s = z / d.z; if (s > t) continue; vec3 q = o + d * s; if (q.x < .12 || q.x > W - .12) continue; float gap = i == 0 ? step(.24, fract(q.x / 3.1 + sd)) : step(.16, fract(q.x / 2.3 + sd * 2.)); if (gap < .5) continue;
    float wide = i == 0 ? .17 : .23, n = floor(q.x / wide), lane = floor((q.y - base) / .42), r = sh(vec2(n, sd * 91. + float(i) * 7. + max(lane, 0.))); float dark = i == 0 ? .74 : 1.;
    if (q.y < base) { c = (i == 0 ? vec3(.30, .27, .24) : mix(vec3(.42, .31, .21), vec3(.80, .78, .73), step(.5, fract(sd * 5.)))) * dark * (.72 + .28 * smoothstep(0., base, q.y)); c *= 1. - .3 * step(base - .05, q.y) * step(q.y, base - .035); }
    else if (q.y < base + top) { float inl = fract((q.y - base) / .42) * .42, h = .16 + r * .2, e = abs(fract(q.x / wide) - .5); if (inl < h && e < .44 - .1 * step(.7, r) * step(h * .7, inl)) { vec3 g = ROOM(.04 + .92 * sh(vec2(n * 1.7, r)), .3 + .5 * r); g = mix(g, vec3(sh(vec2(r, n)), sh(vec2(n, r + 2.)), sh(vec2(r + 5., n))), .22); bool labeled = labelRoom == 3. && uFrontLabelsReady > .5; if(labeled) {float id=mod(n*13.+lane*23.+float(i)*3.+floor(sd*100.),28.), edge=.44-.1*step(.7,r)*step(h*.7,inl);vec2 f=vec2(.5+(fract(q.x/wide)-.5)/(2.*edge),inl/h);vec2 uv=labelUV(id,f);vec2 sx=vec2(px.x*36./max(.1,wide)*.207,0.),sy=vec2(0.,px.y*6.65/max(.1,h)*.1185);g=textureGrad(uFrontLabels,uv,sx,sy).rgb;} c = g * dark * (.8 + .4 * (inl / h)) * (1. - .35 * smoothstep(.3, .44, e)); if (!labeled && inl > h * .35 && inl < h * .62 && e < .32) c = mix(c, vec3(.92, .9, .84) * dark, .55 * step(.35, r)); } else if (i == 0 && shelf > .5 && inl > .385) c = vec3(.2, .19, .18); } }
  /* the street in the glass, more of it the flatter you look */
  float f = pow(1. - clamp(d.z, 0., 1.), 3.); if (uCracks > .5) { vec2 ck = crackAt(vAt, vec3(vAlong.x, 0., vAlong.y), length(px) * 4.); f *= 1. - ck.x; c = mix(c, vec3(.72, .80, .82), ck.y * .7); } c = mix(c, vec3(.50, .58, .66) * .8, .06 + .5 * f); return c;
}`).replace('#include <map_fragment>', 'vec3 shopC = shopRoom(); diffuseColor.rgb = shopC * .55;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= shopC;');
  };
  m.customProgramCacheKey = () => 'shop-room-3-front-labels-28'; return m;
}
