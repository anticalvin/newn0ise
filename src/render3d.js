/* 3D Render: turns the scene into triangles and hands them to the Rust path tracer (assets/engine/trace, run in a worker).
   The Render button opens a full-screen viewer: progress, Stop, Save, Send to Effects. Nothing here touches the live viewport. */

const QUALITY = [
  ['Draft', 8, 0.5],
  ['Standard', 24, 0.8],
  ['High', 96, 1],
];

export function createRender({THREE, scene, camera, controls, S, canvas, toast, handoffPut}) {
  let overlay = null, worker = null, last = null;

  function avgColour(tex, cache) {
    /* a texture becomes a 64px copy once; triangles then read it at their centre */
    if (cache.has(tex)) return cache.get(tex);
    let out = null;
    try {
      const im = tex.image, w = im && (im.width || im.videoWidth || im.naturalWidth), h = im && (im.height || im.videoHeight || im.naturalHeight);
      if (w && h) {
        const k = Math.min(1, 96 / Math.max(w, h)), cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
        const c = document.createElement('canvas'); c.width = cw; c.height = ch;
        const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(im, 0, 0, cw, ch);
        out = {w: cw, h: ch, d: g.getImageData(0, 0, cw, ch).data, flip: tex.flipY !== false};
      }
    } catch (e) { out = null; }
    cache.set(tex, out);
    return out;
  }
  const lin = c => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  function sample(t, u, v) {
    u = u - Math.floor(u); v = v - Math.floor(v);
    const x = Math.min(t.w - 1, Math.floor(u * t.w)), y = Math.min(t.h - 1, Math.floor((t.flip ? 1 - v : v) * t.h));
    const i = (y * t.w + x) * 4;
    return [lin(t.d[i] / 255), lin(t.d[i + 1] / 255), lin(t.d[i + 2] / 255)];
  }

  /* walk the objects of the scene (not the grid, gizmos or helpers) and flatten them to world-space triangles */
  function gather(floor) {
    const pos = [], nrm = [], tmat = [], tcol = [], mats = [], matIx = new Map(), texCache = new Map();
    const matId = m => {
      if (matIx.has(m)) return matIx.get(m);
      const c = m.color || new THREE.Color(1, 1, 1);
      const em = m.emissive ? m.emissive.clone().multiplyScalar(m.emissiveIntensity ?? 1) : new THREE.Color(0, 0, 0);
      const trans = Math.max(m.transmission || 0, m.transparent && m.opacity < 0.6 ? 1 - m.opacity : 0);
      const i = mats.length / 9;
      mats.push(c.r, c.g, c.b, m.metalness ?? 0, m.roughness ?? 0.6, em.r, em.g, em.b, Math.min(1, trans));
      matIx.set(m, i);
      return i;
    };
    const v = new THREE.Vector3(), n = new THREE.Vector3();
    const nm = new THREE.Matrix3();
    let minY = Infinity;
    const box = new THREE.Box3();
    for (const o of S.objs) {
      if (!o.holder || !o.holder.visible) continue;
      o.holder.updateMatrixWorld(true);
      o.holder.traverse(mesh => {
        if (!mesh.isMesh || !mesh.visible || !mesh.geometry || mesh.userData.noRender) return;
        const g = mesh.geometry, p = g.attributes.position, nrmA = g.attributes.normal, uv = g.attributes.uv, col = g.attributes.color;
        if (!p) return;
        const idx = g.index, count = idx ? idx.count : p.count, mw = mesh.matrixWorld;
        nm.getNormalMatrix(mw);
        const mlist = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const skinned = mesh.isSkinnedMesh && mesh.getVertexPosition;
        const groups = g.groups && g.groups.length ? g.groups : [{start: 0, count, materialIndex: 0}];
        for (const grp of groups) {
          const m = mlist[grp.materialIndex] || mlist[0];
          if (!m || m.visible === false) continue;
          const mi = matId(m);
          const tex = m.map ? avgColour(m.map, texCache) : null;
          const end = Math.min(count, grp.start + grp.count);
          for (let f = grp.start; f + 2 < end; f += 3) {
            const ids = [f, f + 1, f + 2].map(k => (idx ? idx.getX(k) : k));
            let cr = 0, cg = 0, cb = 0, uu = 0, vv = 0;
            for (const id of ids) {
              if (skinned) mesh.getVertexPosition(id, v); else v.fromBufferAttribute(p, id);
              v.applyMatrix4(mw);
              pos.push(v.x, v.y, v.z); box.expandByPoint(v);
              if (nrmA) { n.fromBufferAttribute(nrmA, id).applyMatrix3(nm).normalize(); nrm.push(n.x, n.y, n.z); } else nrm.push(0, 0, 0);
              if (uv) { uu += uv.getX(id); vv += uv.getY(id); }
              if (col) { cr += lin(col.getX(id)); cg += lin(col.getY(id)); cb += lin(col.getZ(id)); }
            }
            let tc = [1, 1, 1];
            if (tex && uv) tc = sample(tex, uu / 3, vv / 3);
            if (col) tc = [tc[0] * cr / 3, tc[1] * cg / 3, tc[2] * cb / 3];
            tcol.push(tc[0], tc[1], tc[2]);
            tmat.push(mi);
          }
        }
      });
    }
    if (!tmat.length) return null;
    minY = box.min.y;
    /* a floor so objects ground and cast soft shadows */
    if (floor) {
      const y = Math.abs(minY) < 0.08 ? 0 : minY, r = Math.max(30, box.getSize(new THREE.Vector3()).length() * 8);
      const mi = mats.length / 9; mats.push(0.62, 0.62, 0.6, 0, 0.9, 0, 0, 0, 0);
      const q = [[-r, y, -r], [r, y, -r], [r, y, r], [-r, y, -r], [r, y, r], [-r, y, r]];
      for (const p of q) { pos.push(...p); nrm.push(0, 1, 0); }
      tmat.push(mi, mi); tcol.push(1, 1, 1, 1, 1, 1);
    }
    return {pos: new Float32Array(pos), nrm: new Float32Array(nrm), tmat: new Uint32Array(tmat), mats: new Float32Array(mats), tcol: new Float32Array(tcol), box};
  }

  const LOOKS = {
    Studio: {h: [0.85, 0.85, 0.86], z: [0.55, 0.6, 0.68], g: [0.35, 0.35, 0.36], k: 1.0, sun: 3.2, ev: -1.3},
    Sky: {h: [0.78, 0.86, 0.95], z: [0.2, 0.42, 0.85], g: [0.2, 0.2, 0.18], k: 1.1, sun: 4.2, ev: -1.4},
    Night: {h: [0.04, 0.045, 0.07], z: [0.01, 0.015, 0.04], g: [0.01, 0.01, 0.012], k: 1.0, sun: 0.4, ev: 0.6},
  };

  function lightsOf(look) {
    const L = LOOKS[look] || LOOKS.Studio;
    let sunDir = [0.45, 0.8, 0.4], sunCol = [L.sun, L.sun * 0.97, L.sun * 0.92];
    const pts = [];
    scene.traverse(o => {
      if (o.isDirectionalLight && o.visible && o.intensity > 0.2 && !sunDir._taken) {
        const d = o.position.clone().sub(o.target ? o.target.position : new THREE.Vector3()).normalize();
        sunDir = [d.x, d.y, d.z]; sunDir._taken = true;
        const k = Math.min(1.5, o.intensity / 1.5) * L.sun;
        sunCol = [o.color.r * k, o.color.g * k, o.color.b * k];
      } else if (o.isPointLight && o.visible) {
        const w = o.getWorldPosition(new THREE.Vector3()), k = o.intensity * 0.6;
        pts.push(w.x, w.y, w.z, o.color.r * k, o.color.g * k, o.color.b * k);
      }
    });
    if (look === 'Night') sunCol = sunCol.map(x => x * 0.25);
    return {env: new Float32Array([...L.h, ...L.z, ...L.g, L.k, ...sunDir, ...sunCol, 1.2]), lights: new Float32Array(pts)};
  }

  function open() {
    if (overlay) return;
    if (!S.objs.some(o => o.holder && o.holder.visible)) { toast('Add something to the scene, then render it.', 3500); return; }
    const settings = {q: 1, look: 'Studio', floor: true};
    overlay = document.createElement('div');
    overlay.className = 'renderview'; overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-label', 'Render');
    overlay.innerHTML = `
      <div class="rv-top"><button type="button" class="rv-btn" data-a="close" aria-label="Close render">‹ Back</button><strong>Render</strong><span class="rv-sp"></span><span class="rv-stat" role="status" aria-live="polite">Ready</span></div>
      <div class="rv-stage"><canvas class="rv-canvas" aria-label="Rendered picture"></canvas><div class="rv-empty">Pick a quality and a look, then press Render. Your scene is not changed.</div></div>
      <div class="rv-bar" aria-hidden="true"><i></i></div>
      <div class="rv-opts">
        <div class="rv-row" data-g="q"><span>Quality</span>${QUALITY.map((q, i) => `<button type="button" class="rv-chip" data-q="${i}" aria-pressed="${i === settings.q}">${q[0]}</button>`).join('')}</div>
        <div class="rv-row" data-g="look"><span>Look</span>${Object.keys(LOOKS).map(k => `<button type="button" class="rv-chip" data-look="${k}" aria-pressed="${k === settings.look}">${k}</button>`).join('')}<button type="button" class="rv-chip" data-floor="1" aria-pressed="true">Floor</button></div>
      </div>
      <div class="rv-actions"><button type="button" class="rv-btn rv-go" data-a="go">Render</button><button type="button" class="rv-btn" data-a="stop" hidden>Stop</button><button type="button" class="rv-btn" data-a="save" disabled>Save PNG</button><button type="button" class="rv-btn" data-a="fx" disabled>Send to Effects</button></div>`;
    document.body.appendChild(overlay);
    document.body.dataset.rendering = '1';
    const $ = s => overlay.querySelector(s), stat = $('.rv-stat'), bar = $('.rv-bar i'), cv = $('.rv-canvas'), empty = $('.rv-empty');
    const go = $('[data-a=go]'), stop = $('[data-a=stop]'), save = $('[data-a=save]'), fx = $('[data-a=fx]');
    const paint = (rgba, w, h) => { cv.width = w; cv.height = h; cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba), w, h), 0, 0); empty.hidden = true; };
    const finish = () => { go.hidden = false; stop.hidden = true; overlay.classList.remove('busy'); };
    const kill = () => { if (worker) { worker.terminate(); worker = null; } };
    const close = () => { kill(); document.removeEventListener('keydown', key, true); overlay.remove(); overlay = null; delete document.body.dataset.rendering; };
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
    document.addEventListener('keydown', key, true);

    overlay.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.q != null) { settings.q = +b.dataset.q; overlay.querySelectorAll('[data-q]').forEach(x => x.setAttribute('aria-pressed', x === b)); }
      else if (b.dataset.look) { settings.look = b.dataset.look; overlay.querySelectorAll('[data-look]').forEach(x => x.setAttribute('aria-pressed', x === b)); }
      else if (b.dataset.floor) { settings.floor = !settings.floor; b.setAttribute('aria-pressed', settings.floor); }
      else if (b.dataset.a === 'close') close();
      else if (b.dataset.a === 'stop') { kill(); stat.textContent = 'Stopped'; finish(); }
      else if (b.dataset.a === 'save' && last) { const a = document.createElement('a'); a.href = last; a.download = 'n0ise-render.png'; a.click(); }
      else if (b.dataset.a === 'fx' && last) { cv.toBlob(async blob => { try { await handoffPut(blob, {from: '3d'}); location.href = 'effects.html#from=3d'; } catch (err) { toast('Could not send the picture', 3500); } }, 'image/png'); }
      else if (b.dataset.a === 'go') run();
    });

    function run() {
      kill();
      const [, passes, scale] = QUALITY[settings.q];
      const aspect = Math.max(0.4, Math.min(2.5, (canvas.clientWidth || 1) / (canvas.clientHeight || 1)));
      const longSide = Math.round((matchMedia('(max-width:899px)').matches ? 720 : 1280) * scale);
      const w = aspect >= 1 ? longSide : Math.round(longSide * aspect), h = aspect >= 1 ? Math.round(longSide / aspect) : longSide;
      stat.textContent = 'Preparing the scene…'; overlay.classList.add('busy'); go.hidden = true; stop.hidden = false; save.disabled = fx.disabled = true; bar.style.width = '0%';
      requestAnimationFrame(() => setTimeout(() => {
        let sc;
        try { sc = gather(settings.floor); } catch (err) { stat.textContent = 'Could not read the scene'; finish(); toast('Render could not read the scene: ' + (err.message || err), 5000); return; }
        if (!sc) { stat.textContent = 'Nothing to render'; finish(); return; }
        camera.updateMatrixWorld(true);
        const tgt = controls.target;
        const cam = new Float32Array([camera.position.x, camera.position.y, camera.position.z, tgt.x, tgt.y, tgt.z, camera.up.x, camera.up.y, camera.up.z, camera.fov, 0, 0]);
        const {env, lights} = lightsOf(settings.look);
        const t0 = performance.now();
        try { worker = new Worker('assets/engine/traceworker.js', {type: 'module'}); } catch (err) { stat.textContent = 'This browser cannot run the renderer'; finish(); return; }
        worker.onerror = () => { stat.textContent = 'The renderer stopped unexpectedly'; finish(); kill(); };
        worker.onmessage = ({data}) => {
          if (data.type === 'progress') {
            paint(data.rgba, data.w, data.h);
            bar.style.width = Math.round(data.pass / passes * 100) + '%';
            const el = (performance.now() - t0) / 1000;
            stat.textContent = `Pass ${data.pass} of ${passes} · ${el.toFixed(0)} s`;
          } else if (data.type === 'done') {
            paint(data.rgba, data.w, data.h);
            bar.style.width = '100%';
            stat.textContent = `Done · ${data.w}×${data.h} · ${passes} passes · ${((performance.now() - t0) / 1000).toFixed(1)} s · ${data.tris.toLocaleString()} triangles`;
            last = cv.toDataURL('image/png'); save.disabled = fx.disabled = false; finish(); kill();
          } else if (data.type === 'error') { stat.textContent = 'Render failed'; toast('Render failed: ' + data.message, 6000); finish(); kill(); }
        };
        worker.postMessage({type: 'start', w, h, passes, exposure: (LOOKS[settings.look] || LOOKS.Studio).ev, scene: {pos: sc.pos, nrm: sc.nrm, tmat: sc.tmat, mats: sc.mats, tcol: sc.tcol}, env, lights, cam},
          [sc.pos.buffer, sc.nrm.buffer, sc.tmat.buffer, sc.mats.buffer, sc.tcol.buffer]);
      }, 30));
    }
  }

  return {open, gather};
}
