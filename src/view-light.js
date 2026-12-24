/* The light of the 3D view, measured, so a render can start from the same light: what surrounds the scene as two small pictures (a sharp one for
   reflections, a soft one for matte surfaces), the sun, the other parallel lights and the plain background. */

const dirOf = (x, y, w, h) => { const a = ((x + .5) / w - .5) * Math.PI * 2, b = (y + .5) / h * Math.PI, s = Math.sin(b); return [Math.cos(a) * s, Math.cos(b), Math.sin(a) * s]; };

/* six square views from the middle, looked up by direction */
function around(THREE, renderer, scene, size) {
  const rt = new THREE.WebGLRenderTarget(size, size, {type: THREE.FloatType}), cam = new THREE.PerspectiveCamera(90, 1, .1, 10), faces = [], old = renderer.getRenderTarget(), tone = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  for (const [d, up] of [[[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, 1]], [[0, 0, 1], [0, 1, 0]], [[0, 0, -1], [0, 1, 0]]]) {
    cam.up.set(...up); cam.lookAt(...d); cam.updateMatrixWorld(true); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
    const px = new Float32Array(size * size * 4); renderer.readRenderTargetPixels(rt, 0, 0, size, size, px);
    faces.push({px, m: new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)});
  }
  renderer.setRenderTarget(old); renderer.toneMapping = tone; rt.dispose(); const v = new THREE.Vector3();
  return d => { const a = d.map(Math.abs), i = a[0] >= a[1] && a[0] >= a[2] ? (d[0] > 0 ? 0 : 1) : a[1] >= a[2] ? (d[1] > 0 ? 2 : 3) : d[2] > 0 ? 4 : 5; v.set(...d).applyMatrix4(faces[i].m); const x = Math.min(size - 1, Math.max(0, (v.x * .5 + .5) * size | 0)), y = Math.min(size - 1, Math.max(0, (v.y * .5 + .5) * size | 0)), k = (y * size + x) * 4; return faces[i].px.subarray(k, k + 3); };
}

/* a wide soft lobe over the sharp picture: matte bounces read this, so small bright lamps never turn into speckles */
export function soften(src, w, h, sw, sh, power = 6) {
  const out = new Float32Array(sw * sh * 3), dirs = [], area = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { dirs.push(dirOf(x, y, w, h)); area.push(Math.sin((y + .5) / h * Math.PI)); }
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
    const d = dirOf(x, y, sw, sh); let n = 0; const c = [0, 0, 0];
    for (let i = 0; i < dirs.length; i++) { const q = dirs[i], k = d[0] * q[0] + d[1] * q[1] + d[2] * q[2]; if (k <= 0) continue; const e = k ** power * area[i]; n += e; for (let j = 0; j < 3; j++) c[j] += src[i * 3 + j] * e; }
    for (let j = 0; j < 3; j++) out[(y * sw + x) * 3 + j] = c[j] / n;
  }
  return out;
}

/* the light that the neutral curve turns into this colour, so a flat background comes out as picked */
export function before(c) { let p = Math.max(...c); if (p > .76) { const n = Math.min(p, .995), q = .0576 / (1 - n) - .24 + .76; c = c.map(x => x * q / p); p = q; } const m = Math.min(...c), x = m < .04 ? Math.sqrt(m / 6.25) : m + .04; return c.map(v => v + x - m); }

/* extra: {hemi, env} what the view adds on top of the scene's own light (its Clear / Bright setting) */
export function viewLight({THREE, renderer, scene, background, extra = {hemi: 0, env: 0}, W = 96, H = 48}) {
  const sharp = new Float32Array(W * H * 3), hemis = []; let first = true;
  scene.traverseVisible(o => { if (o.isHemisphereLight) { hemis.push([o.color, o.groundColor, o.intensity + (first ? extra.hemi : 0)]); first = false; } else if (o.isAmbientLight) hemis.push([o.color, o.color, o.intensity]); });
  if (scene.environment) {
    const s = new THREE.Scene(); s.background = scene.environment; s.backgroundIntensity = (scene.environmentIntensity ?? 1) + extra.env; if (scene.environmentRotation) s.backgroundRotation.copy(scene.environmentRotation);
    const look = around(THREE, renderer, s, 64);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = look(dirOf(x, y, W, H)); for (let j = 0; j < 3; j++) sharp[(y * W + x) * 3 + j] = Number.isFinite(c[j]) ? Math.max(0, c[j]) : 0; }
  }
  /* the fill lights only touch matte surfaces in the view, so they go into the soft picture and mirrors stay clean */
  const sw = 32, sh = 16, small = new Float32Array(48 * 24 * 3); for (let y = 0; y < 24; y++) for (let x = 0; x < 48; x++) for (let j = 0; j < 3; j++) small[(y * 48 + x) * 3 + j] = (sharp[(y * 2 * W + x * 2) * 3 + j] + sharp[(y * 2 * W + x * 2 + 1) * 3 + j] + sharp[((y * 2 + 1) * W + x * 2) * 3 + j] + sharp[((y * 2 + 1) * W + x * 2 + 1) * 3 + j]) / 4;
  const soft = soften(small, 48, 24, sw, sh);
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) { const up = dirOf(x, y, sw, sh)[1]; for (const [a, b, k] of hemis) ['r', 'g', 'b'].forEach((c, j) => { soft[(y * sw + x) * 3 + j] += Math.max(0, (a[c] + b[c]) / 2 + 1.5 * up * (a[c] - b[c]) / 2) * k / Math.PI; }); }
  return {map: {w: W, h: H, sharp, sw, sh, soft}, plain: before(new THREE.Color(background).toArray())};
}
