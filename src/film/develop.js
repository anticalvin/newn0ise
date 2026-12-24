/* The renderer's finish as one GPU pass, so a live view has the colours the finished picture will have: exposure, white balance, tone curve,
   saturation, contrast, split colours, corners and cinema bars, in the same order as engine/crates/n0-trace/src/post.rs.
   Glow, grain, sharpening and fringe are left to the finished picture. */

const FRAG = `
varying vec2 vUv; uniform sampler2D map; uniform float ev, contrast, saturation, temp, green, vignette, bars, aspect; uniform int tone; uniform vec3 shadows, highlights;
const vec3 LUM = vec3(.2126, .7152, .0722);
vec3 toS(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-7)), vec3(1. / 2.4)) - .055, step(vec3(.0031308), c)); }
vec3 aces(vec3 c) { return clamp(c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14), 0., 1.); }
vec3 agxC(vec3 x) { x = clamp((log2(max(x, vec3(1e-10))) + 12.47393) / 16.5, 0., 1.); vec3 a = x * x, b = a * a; return 15.5 * b * a - 40.14 * b * x + 31.96 * b - 6.868 * a * x + .4298 * a + .1191 * x - .00232; }
vec3 agx(vec3 c) {
  c = mat3(.6274, .0691, .0164, .3293, .9195, .0880, .0433, .0113, .8956) * c;
  c = mat3(.8566272, .137319, .1118982, .09512124, .761242, .07679942, .04825161, .10143904, .8113024) * c;
  c = mat3(1.1271006, -.14132976, -.14132976, -.11060664, 1.1578237, -.11060664, -.01649394, -.01649394, 1.2519364) * agxC(c);
  c = pow(max(c, 0.), vec3(2.2)); return clamp(mat3(1.6605, -.1246, -.0182, -.5876, 1.1329, -.1006, -.0728, -.0083, 1.1187) * c, 0., 1.);
}
vec3 neutral(vec3 c) { float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < .76) return c; float n = 1. - .0576 / (p + .24 - .76); c *= n / p; return mix(c, vec3(n), 1. - 1. / (.15 * (p - n) + 1.)); }
void main() {
  vec2 q = vUv * 2. - 1.; float r2 = dot(q, q) * .5, bar = bars > 0. ? max(0., 1. - aspect / bars) : 0.;
  if (abs(q.y) > 1. - bar) { gl_FragColor = vec4(0., 0., 0., 1.); return; }
  vec3 c = max(texture2D(map, vUv).rgb, 0.) * ev * vec3(1. + temp * .22, 1. + green * .12, 1. - temp * .26) * (1. - vignette * r2 * min(r2, 1.));
  c = tone == 1 ? agx(c) : tone == 2 ? clamp(c, 0., 1.) : tone == 3 ? neutral(c) : aces(c);
  c = mix(vec3(dot(c, LUM)), c, saturation); c = (toS(max(c, 0.)) - .5) * contrast + .5;
  float l = clamp(dot(c, LUM), 0., 1.); c += shadows * (1. - l) * (1. - l) + highlights * l * l;
  gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
}`;

/* render(scene, camera, exposure, grade): `grade` is what gradeArray returns; its first two numbers (exposure, key) are already in `exposure` */
export function createDevelop({THREE, renderer, samples = 4}) {
  const rt = new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples}), size = new THREE.Vector2(), u = {map: {value: rt.texture}, ev: {value: 1}, contrast: {value: 1}, saturation: {value: 1}, temp: {value: 0}, green: {value: 0}, vignette: {value: 0}, bars: {value: 0}, aspect: {value: 1}, tone: {value: 1}, shadows: {value: new THREE.Vector3()}, highlights: {value: new THREE.Vector3()}};
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({uniforms: u, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FRAG, depthTest: false, depthWrite: false, toneMapped: false})), cam = new THREE.Camera(), sc = new THREE.Scene(); quad.frustumCulled = false; sc.add(quad);
  return {
    render(scene, camera, exposure, g) {
      renderer.getDrawingBufferSize(size); if (rt.width !== size.x || rt.height !== size.y) rt.setSize(size.x, size.y);
      u.ev.value = exposure; u.vignette.value = g[4]; u.contrast.value = g[6]; u.saturation.value = g[7]; u.temp.value = g[8]; u.green.value = g[9]; u.tone.value = g[10]; u.bars.value = g[12]; u.aspect.value = size.x / size.y; u.shadows.value.set(g[13], g[14], g[15]); u.highlights.value.set(g[16], g[17], g[18]);
      const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(old); const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.render(sc, cam); renderer.shadowMap.autoUpdate = auto;
    },
    dispose() { rt.dispose(); quad.geometry.dispose(); quad.material.dispose(); }
  };
}
