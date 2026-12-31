// What the big landmarks are made of. Stations, stadiums, terminals, docks and towers are built from large plain shapes in one flat colour each; up close that read as cardboard.
// built() gives any such material the same scanned plaster, brick, concrete and sheet metal as the houses round it, laid in world space so no model needs texture coordinates:
// panel joints, rain streaks, soiling and relief on the walls, screed on the roofs, and real window bays with mullions, sky and lit offices on whatever is painted glass-dark.
import { GROUND, CITY_GLSL, inShadow } from './ground.js';
const done = new WeakSet();
/* kind: 0 plaster, 1 brick, 2 concrete, 3 sheet metal, -1 chosen by colour. panel: metres between joints, across and up. glaze: dark blue-black paint is glass */
export function built(m, { kind = -1, panel = [3.6, 3.1], glaze = true, amount = 1 } = {}) {
  if (!m?.isMeshStandardMaterial || done.has(m)) return m; done.add(m); const before = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m), tag = [kind, panel.join('x'), glaze ? 1 : 0, amount].join('_'), f = v => (+v).toFixed(3);
  m.onBeforeCompile = function (s, r) {
    before?.call(m, s, r); s.uniforms.uCity = GROUND.uCity; s.uniforms.uBo = GROUND.uOrg; s.uniforms.uBn = GROUND.uNight;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
${CITY_GLSL}
uniform vec2 uBo; uniform float uBn;
float bh(vec2 p){ return fract(sin(dot(p, vec2(41.7, 289.3))) * 43758.5453); }
float bn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(bh(i), bh(i + vec2(1., 0.)), f.x), mix(bh(i + vec2(0., 1.)), bh(i + 1.), f.x), f.y); }
vec3 bGlow = vec3(0.); float bGlass = 0.;`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 bp = cameraPosition - vViewPosition * mat3(viewMatrix) + vec3(uBo.x, 0., uBo.y), bw = normalize(normal * mat3(viewMatrix)), an = abs(bw); float far = length(vViewPosition), top = step(.72, an.y);
  vec3 al = normalize(vec3(bw.z, 0., -bw.x) + vec3(1e-5, 0., 0.)); vec2 q = top > .5 ? bp.xz : vec2(dot(bp, al), bp.y); float px = max(1e-4, max(fwidth(q.x), fwidth(q.y))), near = 1. - smoothstep(.02, .22, px), mid = 1. - smoothstep(.12, .9, px);
  vec3 base = diffuseColor.rgb; float L = dot(base, vec3(.2126, .7152, .0722)), sat = max(base.r, max(base.g, base.b)) - min(base.r, min(base.g, base.b));
  bool glass = ${glaze ? 'L < .05 && base.b > base.r * 1.55 && base.b > .012 && top < .5' : 'false'};
  if (glass) { vec2 cell = q / vec2(1.5, 3.1), id = floor(cell), e = (.5 - abs(fract(cell) - .5)) * vec2(1.5, 3.1); float bar = 1. - smoothstep(.035, .055 + px, min(e.x, e.y)), room = bh(id + 3.), sill = smoothstep(.62, .66 + px, fract(cell.y)); vec3 V = normalize(bp - vec3(uBo.x, 0., uBo.y) - cameraPosition), R = reflect(V, bw); float fr = .08 + .72 * pow(1. - max(0., -dot(V, bw)), 4.);
    vec3 sky = mix(vec3(.18, .2, .2), vec3(.34, .5, .68), smoothstep(-.1, .5, R.y)) * (1. - .95 * uBn); vec3 pane = mix(vec3(.018, .026, .034), vec3(.07, .085, .09), room * .6) + sky * fr * (.75 + .25 * room); pane = mix(pane, pane * .55, sill * .4); diffuseColor.rgb = mix(pane, vec3(.12, .125, .13), bar * mid); bGlass = 1. - bar * mid; bGlow = vec3(1., .74, .42) * step(.56, bh(id + 11.)) * (.35 + .5 * room) * uBn * bGlass; }
  else { float k = ${kind >= 0 ? f(kind) : 'top > .5 ? 2. : sat > .16 ? 3. : L > .42 ? 0. : 2.'}; vec3 t = cityAt(k, q, k < .5 ? 3.1 : k < 1.5 ? 1.5 : k < 2.5 ? 3.2 : 2.6);
    float big = bn2(q * .11) * .6 + bn2(q * .47 + 9.) * .4, fine = bn2(q * 7.); vec3 c = base * mix(1., t.z, .8 * near * ${f(amount)}) * (.86 + .22 * big + .08 * (fine - .5) * near);
    vec2 e = (.5 - abs(fract(q / vec2(${f(panel[0])}, ${f(panel[1])})) - .5)) * vec2(${f(panel[0])}, ${f(panel[1])}); float joint = 1. - smoothstep(.01, .026 + px, min(e.x, e.y)); c *= 1. - .34 * joint * mid * ${f(amount)}; c *= .955 + .09 * bh(floor(q / vec2(${f(panel[0])}, ${f(panel[1])})));
    if (top < .5) { float run = bn2(vec2(q.x * 2.3, q.y * .13)) * .7 + bn2(vec2(q.x * 7.1, q.y * .24 + 3.)) * .3; c *= 1. - .3 * smoothstep(.5, .85, run) * mid * ${f(amount)}; } else c *= .9 - .22 * smoothstep(.52, .8, bn2(q * .23 + 31.));
    diffuseColor.rgb = c; vec3 rel = top > .5 ? vec3(t.x, 0., t.y) : al * t.x + vec3(0., t.y, 0.); normal = normalize(normal + (viewMatrix * vec4(rel, 0.)).xyz * .6 * near * ${f(amount)}); } }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>').replace('#include <lights_physical_fragment>', 'roughnessFactor = mix(roughnessFactor, .12, bGlass); metalnessFactor *= 1. - bGlass;\n#include <lights_physical_fragment>').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += bGlow * .0;').replace('#include <aomap_fragment>', '#include <aomap_fragment>\ntotalEmissiveRadiance += bGlow;');
  };
  m.customProgramCacheKey = () => (key ? key() : '') + '|built' + tag; m.needsUpdate = true; return inShadow(m);
}
