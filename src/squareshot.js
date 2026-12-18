/* Square shot: a circle-safe, transparent PNG of the selected object, rendered on its own (not the screen).
   The guide shows exactly what is saved: the centred square of the viewport with the circle that fits inside it. Keep the subject inside the
   circle and it survives a round crop. The paper disc is never part of the model or the picture; the background is transparent unless you ask for one.
   The picture is drawn into its own render target at the size you pick, so the live view is not resized, helpers and the sky are left out, and the
   Surface shader (Dither and the others) is drawn in the same pass, with its grain scaled so the dots look like the preview. */
export function createSquareShot(c) {
  const {THREE, renderer, scene, camera, canvas, controls, S, toast, viewH, hide, targetOf} = c;
  const opt = {size: 1024, transparent: true, guide: false};
  let guideEl = null;

  /* vertical field of view that makes the picture the same square the guide shows */
  const cropFov = () => { const W = canvas.clientWidth || 1, H = canvas.clientHeight || 1; return 2 * Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.min(1, W / H)) * 180 / Math.PI; };
  function drawGuide() {
    if (!guideEl) { guideEl = document.createElement('div'); guideEl.setAttribute('aria-hidden', 'true'); guideEl.style.cssText = 'position:absolute;pointer-events:none;z-index:5;box-sizing:border-box'; const ring = document.createElement('div'); ring.style.cssText = 'position:absolute;inset:0;border-radius:50%;border:1.5px solid rgba(255,255,255,.85);box-shadow:0 0 0 1px rgba(0,0,0,.45)'; guideEl.style.border = '1px dashed rgba(255,255,255,.5)'; guideEl.appendChild(ring); (canvas.parentElement || document.body).appendChild(guideEl); }
    const r = canvas.getBoundingClientRect(), p = (canvas.parentElement || document.body).getBoundingClientRect(), side = Math.min(r.width, r.height);
    guideEl.style.display = opt.guide ? 'block' : 'none';
    guideEl.style.width = guideEl.style.height = side + 'px'; guideEl.style.left = (r.left - p.left + (r.width - side) / 2) + 'px'; guideEl.style.top = (r.top - p.top + (r.height - side) / 2) + 'px';
  }
  const boxOf = o => new THREE.Box3().setFromObject(o.holder || o.root || o);
  /* move the camera along its current view direction until the object fits inside the circle; angle and target direction stay */
  function fit(o) {
    o = o || targetOf(); if (!o) { toast('Select an object first.', 3000); return false; }
    const b = boxOf(o); if (b.isEmpty()) { toast('That object has nothing to frame yet.', 3000); return false; }
    const sph = b.getBoundingSphere(new THREE.Sphere()), dir = camera.position.clone().sub(controls.target).normalize();
    const dist = sph.radius / Math.sin(cropFov() * Math.PI / 360) / 0.94;
    controls.target.copy(sph.center); camera.position.copy(sph.center).addScaledVector(dir, dist); controls.update(); drawGuide(); return true;
  }
  async function shoot(o = {}) {
    const size = Math.max(64, Math.min(4096, o.size || opt.size)), transparent = o.transparent == null ? opt.transparent : o.transparent;
    if (!renderer) throw new Error('Square shot needs WebGL 2, which this browser cannot start. Save the model as GLB or a project instead.');
    const keep = {fov: camera.fov, asp: camera.aspect, col: renderer.getClearColor(new THREE.Color()).clone(), alpha: renderer.getClearAlpha(), bg: scene.background, fog: scene.fog, rt: renderer.getRenderTarget()};
    const grain = [], k = size / Math.max(1, viewH() || canvas.height || size);
    for (const ob of S.objs) if (ob.surfU && ob.surf && ob.surf.m) { grain.push([ob, ob.surfU.uSS.value]); ob.surfU.uSS.value = ob.surf.sc * k; }
    const restoreHelpers = hide(), rt = new THREE.WebGLRenderTarget(size, size, {type: THREE.UnsignedByteType, format: THREE.RGBAFormat, colorSpace: THREE.SRGBColorSpace, depthBuffer: true, samples: 4});
    let px;
    try {
      camera.aspect = 1; camera.fov = cropFov(); camera.updateProjectionMatrix(); scene.background = null; scene.fog = null;
      renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera);
      px = new Uint8Array(size * size * 4); renderer.readRenderTargetPixels(rt, 0, 0, size, size, px);
    } finally {
      renderer.setRenderTarget(keep.rt); renderer.setClearColor(keep.col, keep.alpha); camera.fov = keep.fov; camera.aspect = keep.asp; camera.updateProjectionMatrix(); scene.background = keep.bg; scene.fog = keep.fog;
      rt.dispose(); restoreHelpers(); for (const [ob, v] of grain) ob.surfU.uSS.value = v;
    }
    /* the target is premultiplied at the edges: undo it, and flip, since GL rows start at the bottom */
    const out = new Uint8ClampedArray(size * size * 4);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const s = ((size - 1 - y) * size + x) * 4, d = (y * size + x) * 4, a = px[s + 3];
      if (a) { const f = 255 / a; out[d] = Math.min(255, px[s] * f); out[d + 1] = Math.min(255, px[s + 1] * f); out[d + 2] = Math.min(255, px[s + 2] * f); out[d + 3] = a; }
    }
    const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d');
    if (!transparent) { g.fillStyle = S.bg || '#000'; g.fillRect(0, 0, size, size); const t = document.createElement('canvas'); t.width = t.height = size; t.getContext('2d').putImageData(new ImageData(out, size, size), 0, 0); g.drawImage(t, 0, 0); }
    else g.putImageData(new ImageData(out, size, size), 0, 0);
    const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
    const at = (x, y) => out[(y * size + x) * 4 + 3];
    return {blob, size, transparent, corners: [at(0, 0), at(size - 1, 0), at(0, size - 1), at(size - 1, size - 1)], center: at(size >> 1, size >> 1)};
  }
  function panel(root, {el, sec, chipRow, btn}) {
    const s = sec(root, 'Square picture', ''); const hint = el('div', 'hint');
    hint.textContent = 'A transparent PNG of the selected object. The guide shows the square that is saved and the circle that fits in it. The paper disc is not part of the model.'; s.appendChild(hint);
    if (!renderer) { const n = el('div', 'hint'); n.textContent = 'Not available here: this browser cannot start WebGL 2. The model can still be saved as GLB or as a project.'; n.setAttribute('role', 'status'); s.appendChild(n); return; }
    chipRow(s, [[512, '512'], [1024, '1024'], [2048, '2048']], v => opt.size === v, v => { opt.size = v; });
    chipRow(s, [[true, 'Transparent'], [false, 'With background']], v => opt.transparent === v, v => { opt.transparent = v; });
    const r = el('div', 'row');
    const gb = btn('Show circle guide', '', () => { opt.guide = !opt.guide; gb.textContent = opt.guide ? 'Hide circle guide' : 'Show circle guide'; gb.setAttribute('aria-pressed', opt.guide); drawGuide(); });
    gb.setAttribute('aria-pressed', 'false'); r.appendChild(gb);
    r.appendChild(btn('Fit to circle', '', () => { opt.guide = true; gb.textContent = 'Hide circle guide'; gb.setAttribute('aria-pressed', 'true'); drawGuide(); fit(); }));
    s.appendChild(r);
    const r2 = el('div', 'row'), st = el('div', 'hint'); st.setAttribute('role', 'status');
    r2.appendChild(btn('Save PNG', 'pri', async () => {
      try { st.textContent = 'Drawing…'; const res = await shoot(); const a = document.createElement('a'); a.href = URL.createObjectURL(res.blob); a.download = 'n0ise-square.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); st.textContent = res.size + '×' + res.size + (res.transparent ? ', transparent background' : ', with background') + '.'; toast('Saved ' + res.size + '×' + res.size + ' PNG', 2500); }
      catch (e) { st.textContent = String(e.message || e); toast(st.textContent, 6000); }
    })); s.appendChild(r2); s.appendChild(st);
    addEventListener('resize', () => { if (opt.guide) drawGuide(); });
  }
  return {opt, fit, shoot, drawGuide, panel, cropFov};
}
