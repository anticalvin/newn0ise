// The last few broken panes, as the wall and shop window shaders read them: centre in scene metres and the size of the hole. glass.js fills it in.
import * as THREE from 'three';
export const N = 12;
export const CRACKS = { uCrack: { value: Array.from({ length: N }, () => new THREE.Vector4(0, -999, 0, 0)) }, uCracks: { value: 0 } };
/* x: 1 inside a hole; y: how much of a crack or a broken edge runs through here */
export const CRACK_GLSL = `
uniform vec4 uCrack[${N}]; uniform float uCracks;
float ckh(float n) { return fract(sin(n * 12.9898) * 4375.85); }
vec2 crackAt(vec3 at, vec3 along, float px) {
  vec2 o = vec2(0.);
  for (int i = 0; i < ${N}; i++) { if (float(i) >= uCracks) break; vec4 c = uCrack[i]; vec3 d = at - c.xyz; float far = dot(d, d), r = c.w; if (r <= 0. || far > r * r * 6.) continue;
    vec2 q = vec2(dot(d, along), d.y); float l = length(q), a = (atan(q.y, q.x) / 6.2831853 + .5) * 13., k = floor(a), f = a - k, s = float(i) * 17. + floor(r * 90.); float e0 = ckh(k + s), e1 = ckh(mod(k + 1., 13.) + s), edge = r * mix(.42 + .58 * e0, .42 + .58 * e1, f);
    if (l < edge) { o.x = 1.; o.y = max(o.y, 1. - smoothstep(.008, .03 + px, edge - l)); continue; }
    float run = r * (1.2 + 1.1 * e0), bend = .5 + .22 * sin(l * 9. + e0 * 40.) , w = abs(f - bend) / 13. * 6.2831853 * l, ringR = r * (1.25 + .12 * e1), rg = abs(l - ringR * (1. - .1 * abs(f - .5)));
    if (l < run) o.y = max(o.y, (1. - smoothstep(.003, .009 + px, w)) * (1. - l / run) * .9); if (e1 > .45) o.y = max(o.y, (1. - smoothstep(.002, .008 + px, rg)) * .5); }
  return o;
}
`;
