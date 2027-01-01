// The number of lights never changes while you play. three.js writes that number into every lit material's program, so one lamp more or less (a headlight hidden with its car,
// a muzzle flash put away) rebuilds all of them in the middle of a frame: a stop of up to some seconds. Spare lights with no brightness stand in for whatever is missing.
// And a light that gives nothing where a pixel is costs that pixel nothing: patchDarkLights.
import * as THREE from 'three';
const HEADROOM = 2;   /* lights that are hidden now and may come back: only so many get a place from the start */

export function patchDarkLights(chunks = THREE.ShaderChunk) {
  const src = chunks.lights_fragment_begin, call = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', lit = 'if ( dot( directLight.color, vec3( 1. ) ) > 0. ) '; let out = src, done = 0;
  for (const kind of ['POINT', 'SPOT']) { const a = out.indexOf(`#if ( NUM_${kind}_LIGHTS > 0 ) && defined( RE_Direct )`), b = out.indexOf('#pragma unroll_loop_end', a), at = a < 0 || b < 0 ? -1 : out.slice(a, b).lastIndexOf(call); if (at < 0) continue; done++; if (out.slice(0, a + at).endsWith(lit)) continue; out = out.slice(0, a + at) + lit + out.slice(a + at); }
  chunks.lights_fragment_begin = out; if (done < 2) console.warn('dark lights: this version of three has a different light loop'); return done === 2;
}
const KINDS = { PointLight: () => new THREE.PointLight(0, 0, 1), SpotLight: () => new THREE.SpotLight(0, 0, 1),
  /* a lamp that throws a shadow is counted apart. The stand-in has a tiny map, drawn once, with nothing in it */
  SpotShadow: () => { const l = new THREE.SpotLight(0, 0, .2); l.castShadow = true; l.shadow.mapSize.set(16, 16); l.shadow.camera.near = .05; l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; return l; } }, kindOf = l => l.type === 'SpotLight' && l.castShadow ? 'SpotShadow' : l.type, none = () => ({ PointLight: 0, SpotLight: 0, SpotShadow: 0 }), waiting = new Set(); let hooked = false;
function hook() { if (hooked) return; hooked = true; const add = THREE.Object3D.prototype.add; THREE.Object3D.prototype.add = function (...a) { const r = add.apply(this, a); for (const o of a) if (o?.isLight || o?.children?.length) waiting.add(o); return r; }; }
/** Is it in this scene, and is everything above it shown? 0 no, 1 hidden, 2 shown */
export function seenIn(light, scene) { let shown = light.visible; for (let p = light.parent; p; p = p.parent) { if (p === scene) return shown && scene.visible ? 2 : 1; shown &&= p.visible; } return 0; }
export class SteadyLights {
  constructor(scene) { this.scene = scene; this.known = new Set(); this.spare = { PointLight: [], SpotLight: [], SpotShadow: [] }; this.most = none(); this.key = undefined; this.raised = 0; hook(); waiting.add(scene); }
  /* once a frame, before anything is compiled or drawn. key: another place (a level, the streamed world) may start again with its own number. least: how many it is known to come to once it has loaded */
  update(key = '', least = null) {
    if (waiting.size) { for (const o of waiting) o.traverse(l => { if (KINDS[l.type] && !l.userData.spareLight) this.known.add(l); }); waiting.clear(); }
    if (key !== this.key) { this.key = key; for (const k in KINDS) this.most[k] = least?.[k] || 0; this.fresh = true; }
    const now = none(), off = none();
    for (const l of this.known) { const s = seenIn(l, this.scene); if (!s) { if (!l.parent) this.known.delete(l); continue; } (s === 2 ? now : off)[kindOf(l)]++; }
    for (const k in KINDS) {
      const want = now[k] + (this.fresh ? Math.min(HEADROOM, off[k]) : 0); if (want > this.most[k]) { this.most[k] = want; if (!this.fresh) { this.raised++; (this.log ||= []).push([Math.round(performance.now()), k, want]); } }
      const need = this.most[k] - now[k], list = this.spare[k]; while (list.length < need) { const l = KINDS[k](); l.name = 'spare light'; l.userData.spareLight = true; list.push(l); this.scene.add(l); } list.forEach((l, i) => { l.visible = i < need; });
    }
    this.fresh = false;
  }
}
