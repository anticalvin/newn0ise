// Optional post processing for Core: HDR bloom so muzzle flashes, tracers, red-dot sights and the sun glow. Off by default; the shooter turns it on.
// The composer renders the world, then optional overlay scenes (the first-person weapon, with its depth cleared so it never clips into walls), then bloom, then tone mapping.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { AmbientPass } from './ambient.js';
import { AirPass } from './airpass.js';
import { MirrorPass } from './mirrorpass.js';
import { CloudPass, cloudSampling } from './cloudpass.js';
import { LensPass } from './lenspass.js';
import { EDGE_GLSL } from './edge-finish.js';
import { SPEED_GLSL } from './speed-optics.js';
import { PHOTO_GLSL,photoExposure } from './photographic.js';
import { FILM_GLSL } from './filmcurve.js';
import { MotionPass } from './motionpass.js';
import { SunBeamPass } from './sunbeampass.js';
import { Upscale } from './upscale.js';
// Film grade: vignette and animated grain, one cheap full-screen pass between bloom and tone mapping.
const GRADE = { uniforms: { tDiffuse: { value: null }, vig: { value: 0 }, grain: { value: 0 }, time: { value: 0 }, gain: { value: new THREE.Vector3(1, 1, 1) }, shade: { value: new THREE.Vector3(1, 1, 1) }, sc: { value: new THREE.Vector2(1, 1) }, px: { value: new THREE.Vector2() }, crisp: { value: 0 }, speedCue:{value:0},edgeSafe:{value:false} }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform sampler2D tDiffuse;uniform float vig,grain,time;uniform vec3 gain,shade;uniform vec2 sc,px;uniform float crisp,speedCue;uniform bool edgeSafe;varying vec2 vUv;' + EDGE_GLSL + SPEED_GLSL + 'float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453);}void main(){vec4 c=texture2D(tDiffuse,vUv);if(crisp>0.){vec3 a=texture2D(tDiffuse,vUv+vec2(px.x,0.)).rgb,b=texture2D(tDiffuse,vUv-vec2(px.x,0.)).rgb,e=texture2D(tDiffuse,vUv+vec2(0.,px.y)).rgb,f=texture2D(tDiffuse,vUv-vec2(0.,px.y)).rgb;c.rgb=n0Detail(c.rgb,a,b,e,f,crisp,edgeSafe);}c.rgb=n0Speed(tDiffuse,vUv,c.rgb,speedCue,px);vec2 d=vUv-.5;float v=1.-vig*smoothstep(.25,.85,length(d)*1.25);c.rgb*=v;float l=dot(c.rgb,vec3(.2126,.7152,.0722));float k=smoothstep(0.,.55,l);c.rgb*=mix(shade,gain,k);c.rgb=max(vec3(0.),mix(vec3(l),c.rgb,sc.x));c.rgb=pow(c.rgb/.18+1e-5,vec3(sc.y))*.18;c.rgb+=(h(vUv*1000.)-.5)*grain;gl_FragColor=c;}' };

/* One pixel that is not a number is enough to turn the whole picture black: every pass that blurs carries it further. Such a pixel takes the mean of its sound neighbours instead, before any pass sees it. */
const SOUND = 'bool broken(vec4 c){ return any(isnan(c)) || any(isinf(c)); } vec4 sound(sampler2D t, vec2 uv){ vec4 c = texture2D(t, uv); if (!broken(c)) return c; vec2 px = 1. / vec2(textureSize(t, 0)); vec4 s = vec4(0.); for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) { vec4 q = texture2D(t, uv + vec2(i, j) * px); if (!broken(q)) s += vec4(q.rgb, 1.); } return vec4(s.rgb / max(1., s.a), 1.); }\n';
const PHOTO_OUT={uniforms:{tDiffuse:{value:null},exposure:{value:1},film:{value:0}},vertexShader:GRADE.vertexShader,fragmentShader:`uniform sampler2D tDiffuse;uniform float exposure,film;varying vec2 vUv;
${PHOTO_GLSL}${FILM_GLSL}
void main(){vec4 c=texture2D(tDiffuse,vUv);gl_FragColor=sRGBTransferOETF(vec4(film>0.?mix(n0Photo(c.rgb*exposure),n0Film(c.rgb*exposure),film):n0Photo(c.rgb*exposure),c.a));
}`};
export function createPost(app) {
  const { renderer, scene, camera } = app; const P = { on: false, strength: 0.55, threshold: 0.92, radius: 0.5, overlay: null, scene: null, camera: null, overlayCamera: null, vignette: 0, grain: 0, grade: null, ao: 0, air: null, mirror: 0, clouds: null, lens: null, sun: null, bounce: 0, crisp: 0, aoRadius: 1.1, samples: 4, photographic:false, film:0, motion:null, beam:null, speedCue:0,edgeSafe:false,scale:1,frames:0 }; let up = null, comp = null, bloom = null, ovPass = null, mainPass = null, aoPass = null, airPass = null, mirrorPass = null, cloudPass = null, lensPass = null, motionPass = null, beamPass = null, gradePass = null, outputPass = null, photoPass=null, w = 0, h = 0, hdr = null, world = null, copy = null;
  /* the world is drawn at `scale` of the screen; the last step brings it up to the screen's own size (upscale.js) */
  const buf = new THREE.Vector2(), sizes = () => { const s = renderer.getDrawingBufferSize(buf), k = Math.max(.3, Math.min(1, P.scale || 1)); return [Math.max(1, Math.round(s.x * k)), Math.max(1, Math.round(s.y * k))]; };
  function build() {
    [w, h] = sizes(); up = new Upscale();
    /* the world is drawn into a target of its own, with smooth edges and its depth. The passes then work on plain buffers: writing a pass back into the target that holds the depth wiped it for the pass after */
    world = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType) }); hdr = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }); comp = new EffectComposer(renderer, hdr); copy = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { tDiffuse: { value: world.texture } }, vertexShader: GRADE.vertexShader, fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; ' + SOUND + 'void main(){ gl_FragColor = sound(tDiffuse, vUv); }' })); comp.setPixelRatio(1); comp.setSize(w, h); comp.renderToScreen = false;
    mainPass = new RenderPass(scene, camera); comp.addPass(mainPass); { const draw = mainPass.render; mainPass.render = function (r, write, read, ...o) { aoPass.depth = airPass.depth = mirrorPass.depth = cloudPass.depth = lensPass.depth = motionPass.depth = beamPass.depth = world.depthTexture; draw.call(this, r, write, world, ...o); r.setRenderTarget(read); copy.render(r); }; }
    aoPass = new AmbientPass(); aoPass.enabled = false; comp.addPass(aoPass); mirrorPass = new MirrorPass(); mirrorPass.enabled = false; comp.addPass(mirrorPass); cloudPass = new CloudPass(); cloudPass.enabled = false; comp.addPass(cloudPass); airPass = new AirPass(); airPass.enabled = false; comp.addPass(airPass); beamPass = new SunBeamPass(); beamPass.enabled = false; comp.addPass(beamPass); lensPass = new LensPass(); lensPass.enabled = false; comp.addPass(lensPass); motionPass = new MotionPass(); motionPass.enabled = false; comp.addPass(motionPass); ovPass = new RenderPass(new THREE.Scene(), camera); ovPass.clear = false; ovPass.clearDepth = true; ovPass.enabled = false; comp.addPass(ovPass);
    bloom = new UnrealBloomPass(new THREE.Vector2(w, h), P.strength, P.radius, P.threshold); { const m = bloom.materialHighPassFilter; m.uniforms.n0PhotoBloomOn={value:0};m.uniforms.n0PhotoExposure={value:1};m.fragmentShader = m.fragmentShader.replace('void main()', SOUND + PHOTO_GLSL + '\nuniform float n0PhotoBloomOn,n0PhotoExposure;\nvoid main()').replace('texture2D( tDiffuse, vUv )', 'min( sound( tDiffuse, vUv ), vec4( 5. ) )').replace('gl_FragColor = mix( outputColor, texel, alpha );','gl_FragColor = n0PhotoBloomOn>.5?vec4(n0PhotoBloom(sound(tDiffuse,vUv).rgb*n0PhotoExposure,max(1.15,luminosityThreshold))/n0PhotoExposure,1.):mix( outputColor, texel, alpha );')   /* one blinding spot may glow, it may not wash out the picture */
; m.needsUpdate = true; } comp.addPass(bloom); gradePass = new ShaderPass(GRADE); gradePass.enabled = false; comp.addPass(gradePass); outputPass=new OutputPass();comp.addPass(outputPass);photoPass=new ShaderPass(PHOTO_OUT);photoPass.material.toneMapped=false;photoPass.enabled=false;comp.addPass(photoPass);
  }
  // Retarget the composer at another scene and camera (a game that owns its own scene); P.scene = null returns to the editor's.
  P.set = o => { Object.assign(P, o); if (bloom) { bloom.strength = P.strength; bloom.radius = P.radius; bloom.threshold = P.threshold; } };
  P.render = () => {
    if (!comp) build(); const [sw, sh] = sizes();
    const cloud = cloudSampling(P.cloudScale || 2, Math.min(sw / Math.max(1, buf.x), sh / Math.max(1, buf.y)), P.photographic && !!P.clouds);
    const cloudChanged = cloudPass.scale !== cloud.scale || cloudPass.filter !== cloud.filter;
    cloudPass.scale = cloud.scale; cloudPass.filter = cloud.filter; cloudPass.stablePhase=!!P.photographic;
    if (sw !== w || sh !== h) { w = sw; h = sh; comp.setSize(w, h); world.setSize(w, h); bloom.resolution.set(w, h); }
    else if (cloudChanged) cloudPass.setSize(w, h);
    { const ms=Math.min(renderer.capabilities.maxSamples||4,Math.max(0,P.samples|0));if(world.samples!==ms){world.dispose();world.samples=ms;} }
    { const n = P.overlay ? 4 : 0; for (const t of [comp.renderTarget1, comp.renderTarget2]) if (t.samples !== n) { t.dispose(); t.samples = n; } }   // hands drawn over the picture need smooth edges of their own
    mainPass.scene = P.scene || scene; mainPass.camera = aoPass.camera = P.camera || camera; aoPass.enabled = P.ao > 0; aoPass.amount = P.ao; aoPass.radius = P.aoRadius; aoPass.bounce = P.bounce; aoPass.sun = P.sun; lensPass.camera = P.camera || camera; lensPass.lens = P.lens; lensPass.enabled = !!P.lens && P.lens.amount > .02; motionPass.camera = beamPass.camera = P.camera || camera; motionPass.motion = P.motion; if (motionPass.enabled && !P.motion) motionPass.forget(); motionPass.enabled = !!P.motion; beamPass.beam = P.beam; beamPass.enabled = !!P.beam && P.beam.density > 0 && !!beamPass.map(); mirrorPass.camera = airPass.camera = cloudPass.camera = mainPass.camera; cloudPass.sky = P.clouds; cloudPass.enabled = !!P.clouds; mirrorPass.amount = P.mirror; mirrorPass.enabled = P.mirror > .01; airPass.air = P.air; airPass.enabled = !!P.air && P.air.density > 0; ovPass.scene = P.overlay || ovPass.scene; ovPass.camera = P.overlayCamera || P.camera || camera; ovPass.enabled = !!P.overlay;
    bloom.enabled=P.strength>0; const lk = P.scene ? null : P.look; gradePass.enabled = !!lk || P.edgeSafe && w < buf.x || P.vignette > 0 || P.grain > 0 || !!P.grade || P.crisp > 0 || P.speedCue>.001; gradePass.uniforms.speedCue.value=P.speedCue;gradePass.uniforms.edgeSafe.value=!!P.edgeSafe; gradePass.uniforms.crisp.value = P.crisp > 0 || P.edgeSafe ? Math.min(.34, P.crisp + .3 * (1 - w / Math.max(1, buf.x))) : 0;   /* fewer pixels, a little more bite before they are spread out */ gradePass.uniforms.px.value.set(1 / w, 1 / h); { const g = P.grade, u = gradePass.uniforms; u.gain.value.fromArray(g?.gain || [1, 1, 1]); u.shade.value.fromArray(g?.shade || [1, 1, 1]); u.sc.value.set(g?.sat ?? 1, g?.contrast ?? 1); if (lk) { for (const v of [u.gain.value, u.shade.value]) { v.x *= lk.gain[0]; v.y *= lk.gain[1]; v.z *= lk.gain[2]; } u.sc.value.x *= lk.sat; u.sc.value.y *= lk.contrast; } } gradePass.uniforms.vig.value = Math.max(P.vignette, lk?.edges || 0); gradePass.uniforms.grain.value = P.grain; gradePass.uniforms.time.value = (gradePass.uniforms.time.value + 0.37) % 100; outputPass.enabled=!P.photographic;photoPass.enabled=!!P.photographic;const ex=photoExposure(renderer.toneMappingExposure);photoPass.uniforms.exposure.value=ex;photoPass.uniforms.film.value=P.film||0;bloom.materialHighPassFilter.uniforms.n0PhotoBloomOn.value=P.photographic?1:0;bloom.materialHighPassFilter.uniforms.n0PhotoExposure.value=ex;comp.render();up.render(renderer,comp.readBuffer.texture,w,h,w===buf.x&&h===buf.y);P.frames++;
  };
  // draw one frame with other settings, for a level that has not chosen a look (P itself stays as it was)
  P.renderWith = (o,options={}) => { const kept={},tone=renderer.toneMapping;for (const k in o) { kept[k] = P[k]; P[k] = o[k]; } if(options.toneMapping!=null)renderer.toneMapping=options.toneMapping;if (comp) P.set({}); try { P.render(); } finally { for (const k in o) P[k] = kept[k];renderer.toneMapping=tone;if (bloom) P.set({}); } };
  /* what the world is drawn into: shaders are built ahead of time for this and not for the screen (warm.js) */
  Object.defineProperty(P, 'target', { get: () => { if (!comp) build(); return world; } });
  Object.defineProperty(P, 'passes', { get: () => comp });   // for tools that look into a pass
  P.dispose = () => { if (comp) { comp.dispose(); aoPass.dispose(); airPass.dispose(); mirrorPass.dispose(); cloudPass.dispose(); lensPass.dispose(); motionPass.dispose(); beamPass.dispose();bloom.dispose();gradePass.dispose();outputPass.dispose();photoPass.dispose(); up.dispose(); world.depthTexture.dispose(); world.dispose(); copy.material.dispose(); copy.dispose(); comp = null; } };
  return P;
}
