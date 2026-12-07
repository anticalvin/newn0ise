// Optional post processing for Core: HDR bloom so muzzle flashes, tracers, red-dot sights and the sun glow. Off by default; the shooter turns it on.
// The composer renders the world, then optional overlay scenes (the first-person weapon, with its depth cleared so it never clips into walls), then bloom, then tone mapping.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
// Film grade: vignette and animated grain, one cheap full-screen pass between bloom and tone mapping.
const GRADE = { uniforms: { tDiffuse: { value: null }, vig: { value: 0 }, grain: { value: 0 }, time: { value: 0 } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform sampler2D tDiffuse;uniform float vig,grain,time;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453);}void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 d=vUv-.5;float v=1.-vig*smoothstep(.25,.85,length(d)*1.25);c.rgb*=v;c.rgb+=(h(vUv*1000.)-.5)*grain;gl_FragColor=c;}' };

export function createPost(app) {
  const { renderer, scene, camera } = app; const P = { on: false, strength: 0.55, threshold: 0.92, radius: 0.5, overlay: null, scene: null, camera: null, overlayCamera: null, vignette: 0, grain: 0 }; let comp = null, bloom = null, ovPass = null, mainPass = null, gradePass = null, w = 0, h = 0, hdr = null;
  function build() {
    const size = renderer.getDrawingBufferSize(new THREE.Vector2()); w = size.x; h = size.y;
    hdr = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }); comp = new EffectComposer(renderer, hdr); comp.setPixelRatio(1); comp.setSize(w, h);
    mainPass = new RenderPass(scene, camera); comp.addPass(mainPass); ovPass = new RenderPass(new THREE.Scene(), camera); ovPass.clear = false; ovPass.clearDepth = true; ovPass.enabled = false; comp.addPass(ovPass);
    bloom = new UnrealBloomPass(new THREE.Vector2(w, h), P.strength, P.radius, P.threshold); comp.addPass(bloom); gradePass = new ShaderPass(GRADE); gradePass.enabled = false; comp.addPass(gradePass); comp.addPass(new OutputPass());
  }
  // Retarget the composer at another scene and camera (a game that owns its own scene); P.scene = null returns to the editor's.
  P.set = o => { Object.assign(P, o); if (bloom) { bloom.strength = P.strength; bloom.radius = P.radius; bloom.threshold = P.threshold; } };
  P.render = () => {
    if (!comp) build(); const s = renderer.getDrawingBufferSize(new THREE.Vector2()); if (s.x !== w || s.y !== h) { w = s.x; h = s.y; comp.setSize(w, h); bloom.resolution.set(w, h); }
    mainPass.scene = P.scene || scene; mainPass.camera = P.camera || camera; ovPass.scene = P.overlay || ovPass.scene; ovPass.camera = P.overlayCamera || P.camera || camera; ovPass.enabled = !!P.overlay;
    gradePass.enabled = P.vignette > 0 || P.grain > 0; gradePass.uniforms.vig.value = P.vignette; gradePass.uniforms.grain.value = P.grain; gradePass.uniforms.time.value = (gradePass.uniforms.time.value + 0.37) % 100; comp.render();
  };
  P.dispose = () => { if (comp) { comp.dispose(); hdr.dispose(); comp = null; } };
  return P;
}
