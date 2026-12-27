// The last step from light to screen, like film stock: mid greys stay where they are, shade keeps its detail, and a highlight rolls off slowly and loses its colour last.
// It takes the place of three's empty CustomToneMapping, so both the full picture and the plain one use it. FILM is a renderer.toneMapping value.
import * as THREE from 'three';
export const FILM = THREE.CustomToneMapping;
/* one channel of the curve, for the tests: straight through the middle, a soft toe below .22 and a long shoulder above .53 */
export function curve(x) { const m = .22, a = 1.04, c = 1.26, l0 = (1 - m) * .4 / a, S0 = m + l0, S1 = m + a * l0, C = a / (1 - S1), sm = (p, q, v) => { const t = Math.max(0, Math.min(1, (v - p) / (q - p))); return t * t * (3 - 2 * t); }, w0 = 1 - sm(0, m, x), w2 = x >= S0 ? 1 : 0; return m * Math.pow(Math.max(x, 0) / m, c) * w0 + (m + a * (x - m)) * (1 - w0 - w2) + (1 - (1 - S1) * Math.exp(-C * (x - S0))) * w2; }
const GLSL = `vec3 n0film(vec3 x){ const float m=.22, a=1.04, c=1.26; float l0=(1.-m)*.4/a, S0=m+l0, S1=m+a*l0, C=a/(1.-S1); vec3 w0=1.-smoothstep(0.,m,x), w2=step(S0,x);
  return m*pow(max(x,vec3(1e-6))/m,vec3(c))*w0+(m+a*(x-m))*(1.-w0-w2)+(1.-(1.-S1)*exp(-C*(max(x,vec3(S0))-S0)))*w2; }
vec3 CustomToneMapping( vec3 color ) { color=max(color,vec3(0.))*toneMappingExposure; float p=max(color.r,max(color.g,color.b)); vec3 each=n0film(color), whole=color/max(p,1e-5)*n0film(vec3(p));
  whole=mix(whole,vec3(max(whole.r,max(whole.g,whole.b))),smoothstep(1.2,9.,p)*.85); return clamp(mix(each,whole,.4),0.,1.); }`;
export function installFilm(chunks = THREE.ShaderChunk) { const k = 'tonemapping_pars_fragment', was = 'vec3 CustomToneMapping( vec3 color ) { return color; }'; if (chunks[k].includes('n0film')) return true; if (!chunks[k].includes(was)) return false; chunks[k] = chunks[k].replace(was, GLSL); return true; }
