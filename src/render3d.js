/* 3D Render: turns the scene into triangles and hands them to the Rust path tracer (assets/engine/trace, run in a worker).
   The Render button opens a full-screen viewer: progress, Stop, Save, Send to Effects. Nothing here touches the live viewport. */

import {bakeFn} from './matbake.js';
import {surfBakeFn} from './surfbake.js';

const QUALITY = [
  ['Draft', 10, 0.5],
  ['Standard', 48, 0.85],
  ['High', 200, 1],
];

// Grain is a Look finish, not a side effect of reaching a higher sample count.
export function renderPost(post, {glow = true, grain = false} = {}) {
  return {...post, bloom: glow ? post.bloom : 0, grain: grain ? post.grain : 0};
}

export function createRender({THREE, scene, camera, controls, S, canvas, toast, handoffPut}) {
  let overlay = null, workers = [], last = null;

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
      const i = mats.length / 12;
      mats.push(c.r, c.g, c.b, m.metalness ?? 0, m.roughness ?? 0.6, em.r, em.g, em.b, Math.min(1, trans), m.clearcoat || 0, m.ior || 1.5, 0);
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
      const bake = bakeFn(o.mat), sbAll = surfBakeFn(o.surf), cp = [camera.position.x, camera.position.y, camera.position.z];
      const ob = (bake || sbAll) ? new THREE.Box3().setFromObject(o.holder) : null, oc = ob ? ob.getCenter(new THREE.Vector3()) : null, oh = ob ? Math.max(1e-6, ob.getSize(new THREE.Vector3()).length() / 1.73 / 2) : 1;
      const variants = new Map();
      const variant = (mi, r) => {
        const metal = r.metal != null ? Math.round(r.metal * 4) / 4 : null, rough = r.rough != null ? Math.round(r.rough * 4) / 4 : null, glow = r.glow ? Math.min(3, Math.round(r.glow[0] + r.glow[1] + r.glow[2])) : 0, alpha = r.alpha != null && r.alpha > 0 && r.alpha < 0.6 ? 1 : 0;
        if (metal == null && rough == null && !glow && !alpha) return mi;
        const key = mi + '|' + metal + '|' + rough + '|' + glow + '|' + alpha;
        if (variants.has(key)) return variants.get(key);
        const row = mats.slice(mi * 12, mi * 12 + 12), id = mats.length / 12;
        if (metal != null) row[3] = metal; if (rough != null) row[4] = Math.max(0.03, rough);
        if (glow) { row[5] = r.glow[0] * 3; row[6] = r.glow[1] * 3; row[7] = r.glow[2] * 3; }
        if (alpha) { row[8] = 1; row[4] = 0.04; }
        mats.push(...row); variants.set(key, id); return id;
      };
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
          /* a look chosen for some parts only (Surface shader, Applies to) is kept to those parts here too */
          const sb = sbAll && (!o.surf.parts || !o.surf.parts.length || !mesh.userData.modelPart || o.surf.parts.includes(mesh.userData.modelPart)) ? sbAll : null;
          const tex = m.map ? avgColour(m.map, texCache) : null;
          const end = Math.min(count, grp.start + grp.count);
          for (let f = grp.start; f + 2 < end; f += 3) {
            const ids = [f, f + 1, f + 2].map(k => (idx ? idx.getX(k) : k));
            /* one corner = [x,y,z, nx,ny,nz, u,v, r,g,b] in world space */
            const C = ids.map(id => {
              if (skinned) mesh.getVertexPosition(id, v); else v.fromBufferAttribute(p, id);
              v.applyMatrix4(mw); box.expandByPoint(v);
              if (nrmA) n.fromBufferAttribute(nrmA, id).applyMatrix3(nm).normalize(); else n.set(0, 0, 0);
              return [v.x, v.y, v.z, n.x, n.y, n.z, uv ? uv.getX(id) : 0, uv ? uv.getY(id) : 0, col ? lin(col.getX(id)) : 1, col ? lin(col.getY(id)) : 1, col ? lin(col.getZ(id)) : 1];
            });
            const emit = T => {
              let tmi = mi;
              const base = mlist[0] && mlist[0].color ? [mlist[0].color.r, mlist[0].color.g, mlist[0].color.b] : [1, 1, 1];
              const cx = (T[0][0] + T[1][0] + T[2][0]) / 3, cy = (T[0][1] + T[1][1] + T[2][1]) / 3, cz = (T[0][2] + T[1][2] + T[2][2]) / 3;
              const P0 = [(cx - oc?.x) / oh, (cy - oc?.y) / oh, (cz - oc?.z) / oh];
              const frOf = c => { const nl = Math.hypot(c[3], c[4], c[5]) || 1, vx = cp[0] - c[0], vy = cp[1] - c[1], vz = cp[2] - c[2], vl = Math.hypot(vx, vy, vz) || 1; return Math.pow(1 - Math.min(1, Math.abs((c[3] * vx + c[4] * vy + c[5] * vz) / (nl * vl))), 2); };
              let rv = bake ? bake(P0[0], P0[1], P0[2], frOf([cx, cy, cz, T[0][3] + T[1][3] + T[2][3], T[0][4] + T[1][4] + T[2][4], T[0][5] + T[1][5] + T[2][5]])) : {};
              const tint = (c, mi2) => {
                let tc = [1, 1, 1];
                if (bake) { const r = bake((c[0] - oc.x) / oh, (c[1] - oc.y) / oh, (c[2] - oc.z) / oh, frOf(c)); if (r.col) tc = [0, 1, 2].map(k => Math.min(40, r.col[k] / Math.max(0.02, base[k]))); }
                if (tex && uv) tc = sample(tex, c[6], c[7]);
                if (col) tc = [tc[0] * c[8], tc[1] * c[9], tc[2] * c[10]];
                return tc;
              };
              /* the surface shader look: the colour as lit goes in, the look comes out, and it is divided by the same light so the tracer lights it once */
              const surfOf = (c, tc, mi2) => {
                const row = mats.slice(mi2 * 12, mi2 * 12 + 3), nl = Math.hypot(c[3], c[4], c[5]) || 1, N = [c[3] / nl, c[4] / nl, c[5] / nl];
                const shade = 0.4 + 0.6 * Math.max(0, N[0] * 0.42 + N[1] * 0.78 + N[2] * 0.46);
                const A = [0, 1, 2].map(k => row[k] * tc[k]);
                const V = [cp[0] - c[0], cp[1] - c[1], cp[2] - c[2]], vl = Math.hypot(...V) || 1;
                const r = sb(A.map(k => k * shade), N, V.map(k => k / vl), [(c[0] - oc.x) / oh, (c[1] - oc.y) / oh, (c[2] - oc.z) / oh]);
                return r;
              };
              if (sb) {
                const rc = surfOf([cx, cy, cz, (T[0][3] + T[1][3] + T[2][3]), (T[0][4] + T[1][4] + T[2][4]), (T[0][5] + T[1][5] + T[2][5])], tint(T[0]), mi);
                if (rc.drop) return;
                if (rc.glow) rv = {...rv, glow: rc.glow};
              }
              if (bake || (sb && rv.glow)) tmi = variant(mi, rv);
              pos.push(...[].concat(...T.map(c => [c[0], c[1], c[2]]))); nrm.push(...[].concat(...T.map(c => [c[3], c[4], c[5]])));
              for (const c of T) {
                let tc = tint(c, tmi);
                if (sb) {
                  const r = surfOf(c, tc, tmi);
                  if (r.col) {
                    const nl = Math.hypot(c[3], c[4], c[5]) || 1, shade = 0.4 + 0.6 * Math.max(0, (c[3] * 0.42 + c[4] * 0.78 + c[5] * 0.46) / nl), row = mats.slice(tmi * 12, tmi * 12 + 3);
                    tc = [0, 1, 2].map(k => Math.min(40, r.col[k] / shade / Math.max(0.02, row[k])));
                  }
                }
                tcol.push(tc[0], tc[1], tc[2]);
              }
              tmat.push(tmi);
            };
            /* a procedural material is read once per triangle, so large triangles are split until the pattern resolves */
            const split = (T, depth) => {
              if (!(bake || sb) || depth > 7 || tmat.length > 220000) return emit(T);
              const e = [0, 1, 2].map(k => Math.hypot(T[k][0] - T[(k + 1) % 3][0], T[k][1] - T[(k + 1) % 3][1], T[k][2] - T[(k + 1) % 3][2]));
              const L = Math.max(...e);
              if (L < oh * (sb ? 0.04 : 0.05)) return emit(T);
              const k = e.indexOf(L), A = T[k], B = T[(k + 1) % 3], Cc = T[(k + 2) % 3], Mx = A.map((x, i) => (x + B[i]) / 2);
              const nl = Math.hypot(Mx[3], Mx[4], Mx[5]) || 1; Mx[3] /= nl; Mx[4] /= nl; Mx[5] /= nl;
              split([A, Mx, Cc], depth + 1); split([Mx, B, Cc], depth + 1);
            };
            split(C, 0);
          }
        }
      });
    }
    if (!tmat.length) return null;
    minY = box.min.y;
    /* a floor so objects ground and cast soft shadows */
    if (floor) {
      const y = Math.abs(minY) < 0.08 ? 0 : minY, r = Math.max(30, box.getSize(new THREE.Vector3()).length() * 8);
      const mi = mats.length / 12; mats.push(0.3, 0.3, 0.3, 0, 0.5, 0, 0, 0, 0, 0.35, 1.5, 0);
      const q = [[-r, y, -r], [r, y, -r], [r, y, r], [-r, y, -r], [r, y, r], [-r, y, r]];
      for (const p of q) { pos.push(...p); nrm.push(0, 1, 0); }
      tmat.push(mi, mi); for (let k = 0; k < 18; k++) tcol.push(1);
    }
    return {pos: new Float32Array(pos), nrm: new Float32Array(nrm), tmat: new Uint32Array(tmat), mats: new Float32Array(mats), tcol: new Float32Array(tcol), box};
  }

  /* a look is the light and the finishing: sky colours, sun, exposure, then glow, vignette, grain, contrast, colour */
  const LOOKS = {
    Studio: {h: [0.3, 0.31, 0.35], z: [0.06, 0.07, 0.11], g: [0.03, 0.03, 0.035], k: 0.8, sun: 5.6, sunCol: [1.0, 0.93, 0.84], ev: -1.0, post: {bloom: 0.3, vignette: 0.4, grain: 0.15, contrast: 1.1, saturation: 1.08}},
    Sky: {h: [0.78, 0.86, 0.95], z: [0.2, 0.42, 0.85], g: [0.2, 0.2, 0.18], k: 1.1, sun: 4.2, ev: -1.4, post: {bloom: 0.3, vignette: 0.2, grain: 0.1, contrast: 1.05, saturation: 1.1}},
    Sunset: {h: [1.0, 0.55, 0.3], z: [0.22, 0.25, 0.5], g: [0.12, 0.09, 0.08], k: 0.9, sun: 5.0, ev: -1.5, sunDir: [0.8, 0.22, 0.45], sunCol: [1.0, 0.55, 0.28], post: {bloom: 0.5, vignette: 0.35, grain: 0.25, contrast: 1.08, saturation: 1.12}},
    Night: {h: [0.04, 0.045, 0.07], z: [0.01, 0.015, 0.04], g: [0.01, 0.01, 0.012], k: 1.0, sun: 0.4, ev: 0.6, sunCol: [0.55, 0.65, 1.0], post: {bloom: 0.6, vignette: 0.4, grain: 0.3, contrast: 1.06, saturation: 1.0}},
  };

  function lightsOf(look) {
    let L = LOOKS[look] || LOOKS.Studio;
    let sunDir = L.sunDir || [0.45, 0.8, 0.4], sunCol = L.sunCol ? L.sunCol.map(x => x * L.sun) : [L.sun, L.sun * 0.97, L.sun * 0.92];
    const pts = [], amb = [0, 0, 0], ambG = [0, 0, 0], wp = new THREE.Vector3(), wq = new THREE.Quaternion(), ax = new THREE.Vector3(), tg = new THREE.Vector3();
    const addPt = (pos, rad, axis, cosO, cosI, r) => { if (pts.length < 24 * 12) pts.push(pos.x, pos.y, pos.z, rad[0], rad[1], rad[2], axis.x, axis.y, axis.z, cosO, cosI, r); };
    scene.traverse(o => {
      if (!o.visible || !o.isLight) return;
      const lt = o.userData.lt, k = o.intensity * 0.6, col = [o.color.r, o.color.g, o.color.b];
      if (o.isDirectionalLight && !lt) {
        if (!L.sunDir && o.intensity > 0.2 && !sunDir._taken) {
          const d = o.position.clone().sub(o.target ? o.target.position : new THREE.Vector3()).normalize();
          sunDir = [d.x, d.y, d.z]; sunDir._taken = true;
          const kk = Math.min(1.5, o.intensity / 1.5) * L.sun;
          sunCol = [o.color.r * kk, o.color.g * kk, o.color.b * kk];
        }
      } else if (o.isDirectionalLight) {
        /* a sun you added: far away and bright, so it lights like a parallel beam */
        o.getWorldPosition(wp); tg.copy(o.target.position); const d = wp.clone().sub(tg).normalize(), D = 60, e = o.intensity / 1.5 * L.sun * D * D;
        addPt(tg.clone().addScaledVector(d, D), [col[0] * e, col[1] * e, col[2] * e], d.clone().negate(), -2, -2, 0);
      } else if (o.isSpotLight) {
        o.getWorldPosition(wp); ax.copy(o.target.position).sub(wp).normalize();
        addPt(wp, col.map(c => c * k), ax, Math.cos(o.angle), Math.cos(o.angle * (1 - o.penumbra * 0.9)), (o.userData.size || 0.15));
      } else if (o.isPointLight) {
        o.getWorldPosition(wp); addPt(wp, col.map(c => c * k), ax.set(0, -1, 0), -2, -2, (o.userData.size || 0.15));
      } else if (o.isRectAreaLight) {
        o.getWorldPosition(wp); o.getWorldQuaternion(wq); ax.set(0, 0, -1).applyQuaternion(wq);
        const e = o.intensity * o.width * o.height * 0.9;
        addPt(wp, col.map(c => c * e), ax, 0, 0.7, Math.max(o.width, o.height) * 0.4);
      } else if (o.isHemisphereLight && lt === 'amb') {
        for (let i = 0; i < 3; i++) { amb[i] += [o.color.r, o.color.g, o.color.b][i] * o.intensity * 0.12; ambG[i] += [o.groundColor.r, o.groundColor.g, o.groundColor.b][i] * o.intensity * 0.12; }
      }
    });
    L = {...L, h: L.h.map((x, i) => x + amb[i]), z: L.z.map((x, i) => x + amb[i]), g: L.g.map((x, i) => x + ambG[i])};
    if (look === 'Night') sunCol = sunCol.map(x => x * 0.25);
    return {env: new Float32Array([...L.h, ...L.z, ...L.g, L.k, ...sunDir, ...sunCol, 1.2]), lights: new Float32Array(pts)};
  }

  function open(opts = {}) {
    if (overlay) return;
    if (!S.objs.some(o => o.holder && o.holder.visible)) { toast('Add something to the scene, then render it.', 3500); return; }
    const settings = {q: 1, look: 'Studio', floor: true, dof: false, glow: true, grain: false, aspect: 'view', frame: true, shot: opts.shot || null};
    if (settings.shot) { settings.frame = false; settings.aspect = 'shot'; }
    overlay = document.createElement('div');
    overlay.className = 'renderview'; overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-label', 'Render');
    overlay.innerHTML = `
      <div class="rv-top"><button type="button" class="rv-btn" data-a="close" aria-label="Close render">‹ Back</button><strong>Render</strong><span class="rv-sp"></span><span class="rv-stat" role="status" aria-live="polite">Ready</span></div>
      <div class="rv-stage"><canvas class="rv-canvas" aria-label="Rendered picture"></canvas><div class="rv-empty">Pick a quality and a look, then press Render. Film grain is optional. Your scene is not changed.</div></div>
      <div class="rv-bar" aria-hidden="true"><i></i></div>
      <div class="rv-opts">
        <div class="rv-row" data-g="q"><span>Quality</span>${QUALITY.map((q, i) => `<button type="button" class="rv-chip" data-q="${i}" aria-pressed="${i === settings.q}">${q[0]}</button>`).join('')}</div>
        <div class="rv-row" data-g="look"><span>Look</span>${Object.keys(LOOKS).map(k => `<button type="button" class="rv-chip" data-look="${k}" aria-pressed="${k === settings.look}">${k}</button>`).join('')}<button type="button" class="rv-chip" data-floor="1" aria-pressed="true">Floor</button><button type="button" class="rv-chip" data-dof="1" aria-pressed="false">Focus blur</button><button type="button" class="rv-chip" data-glow="1" aria-pressed="true">Glow</button><button type="button" class="rv-chip" data-grain="1" aria-pressed="false" title="Add film grain to the next render">Film grain</button></div>
        <div class="rv-row" data-g="shape"><span>Shape</span>${['view', '1:1', '4:5', '16:9', '9:16'].map(a => `<button type="button" class="rv-chip" data-aspect="${a}" aria-pressed="${a === settings.aspect}">${a === 'view' ? 'View' : a}</button>`).join('')}<button type="button" class="rv-chip" data-frame="1" aria-pressed="true">Auto-frame</button></div>
      </div>
      <div class="rv-actions"><button type="button" class="rv-btn rv-go" data-a="go">Render</button><button type="button" class="rv-btn" data-a="stop" hidden>Stop</button><button type="button" class="rv-btn" data-a="save" disabled>Save PNG</button><button type="button" class="rv-btn" data-a="fx" disabled>Send to Effects</button></div>`;
    document.body.appendChild(overlay);
    document.body.dataset.rendering = '1';
    const $ = s => overlay.querySelector(s), stat = $('.rv-stat'), bar = $('.rv-bar i'), cv = $('.rv-canvas'), empty = $('.rv-empty');
    const go = $('[data-a=go]'), stop = $('[data-a=stop]'), save = $('[data-a=save]'), fx = $('[data-a=fx]');
    const paint = (rgba, w, h) => { cv.width = w; cv.height = h; cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba), w, h), 0, 0); empty.hidden = true; };
    const finish = () => { go.hidden = false; stop.hidden = true; overlay.classList.remove('busy'); };
    const kill = () => { for (const w of workers) w.terminate(); workers = []; };
    const close = () => { kill(); document.removeEventListener('keydown', key, true); overlay.remove(); overlay = null; delete document.body.dataset.rendering; };
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
    document.addEventListener('keydown', key, true);

    overlay.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.q != null) { settings.q = +b.dataset.q; overlay.querySelectorAll('[data-q]').forEach(x => x.setAttribute('aria-pressed', x === b)); }
      else if (b.dataset.look) { settings.look = b.dataset.look; overlay.querySelectorAll('[data-look]').forEach(x => x.setAttribute('aria-pressed', x === b)); }
      else if (b.dataset.aspect) { settings.aspect = b.dataset.aspect; overlay.querySelectorAll('[data-aspect]').forEach(x => x.setAttribute('aria-pressed', x === b)); }
      else if (b.dataset.frame) { settings.frame = !settings.frame; b.setAttribute('aria-pressed', settings.frame); }
      else if (b.dataset.floor) { settings.floor = !settings.floor; b.setAttribute('aria-pressed', settings.floor); }
      else if (b.dataset.dof) { settings.dof = !settings.dof; b.setAttribute('aria-pressed', settings.dof); }
      else if (b.dataset.glow) { settings.glow = !settings.glow; b.setAttribute('aria-pressed', settings.glow); }
      else if (b.dataset.grain) { settings.grain = !settings.grain; b.setAttribute('aria-pressed', settings.grain); }
      else if (b.dataset.a === 'close') close();
      else if (b.dataset.a === 'stop') { kill(); stat.textContent = 'Stopped'; finish(); }
      else if (b.dataset.a === 'save' && last) { const a = document.createElement('a'); a.href = last; a.download = 'n0ise-render.png'; a.click(); }
      else if (b.dataset.a === 'fx' && last) { cv.toBlob(async blob => { try { await handoffPut(blob, {from: '3d'}); location.href = 'effects.html#from=3d'; } catch (err) { toast('Could not send the picture', 3500); } }, 'image/png'); }
      else if (b.dataset.a === 'go') run();
    });
    if (settings.shot) { overlay.querySelectorAll('[data-aspect],[data-frame]').forEach(x => { x.disabled = true; x.setAttribute('aria-pressed', 'false'); }); setTimeout(run, 60); }

    function run() {
      kill();
      const [, passes, scale] = QUALITY[settings.q];
      const asp = settings.shot ? settings.shot.aspect : {'1:1': 1, '4:5': 0.8, '16:9': 16 / 9, '9:16': 9 / 16}[settings.aspect], aspect = asp || Math.max(0.4, Math.min(2.5, (canvas.clientWidth || 1) / (canvas.clientHeight || 1)));
      const longSide = Math.round((matchMedia('(max-width:899px)').matches ? 720 : 1280) * scale);
      const w = aspect >= 1 ? longSide : Math.round(longSide * aspect), h = aspect >= 1 ? Math.round(longSide / aspect) : longSide;
      stat.textContent = 'Preparing the scene…'; overlay.classList.add('busy'); go.hidden = true; stop.hidden = false; save.disabled = fx.disabled = true; bar.style.width = '0%';
      requestAnimationFrame(() => setTimeout(() => {
        let sc;
        try { sc = gather(settings.floor); } catch (err) { stat.textContent = 'Could not read the scene'; finish(); toast('Render could not read the scene: ' + (err.message || err), 5000); return; }
        if (!sc) { stat.textContent = 'Nothing to render'; finish(); return; }
        camera.updateMatrixWorld(true);
        let tgt = controls.target.clone(), cpos = camera.position.clone();
        if (settings.frame && sc.box && !sc.box.isEmpty()) {
          /* keep the view direction, but fit the scene to the picture so the subject fills it */
          const bs = sc.box.getBoundingSphere(new THREE.Sphere()), vf = camera.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * aspect);
          const fit = bs.radius / Math.sin(Math.min(vf, hf) / 2) * 1.12, dir = cpos.clone().sub(tgt).normalize();
          tgt.copy(bs.center); cpos.copy(bs.center).addScaledVector(dir, fit);
        }
        if (settings.shot) { const d = new THREE.Vector3(); camera.getWorldDirection(d); tgt.copy(cpos).addScaledVector(d, settings.shot.focus); }
        const cam = new Float32Array([cpos.x, cpos.y, cpos.z, tgt.x, tgt.y, tgt.z, camera.up.x, camera.up.y, camera.up.z, settings.shot ? settings.shot.fov : camera.fov, 0, 0]);
        const {env, lights} = lightsOf(settings.look);
        const t0 = performance.now();
        const cores = navigator.hardwareConcurrency || 4, phone = matchMedia('(max-width:899px)').matches;
        const N = Math.max(1, Math.min(phone ? 4 : 8, cores - 1));
        const dist = cpos.distanceTo(tgt), cam2 = cam.slice();
        if (settings.shot) { if (settings.shot.aperture > 0) { cam2[10] = settings.shot.aperture; cam2[11] = settings.shot.focus; } } else if (settings.dof) { cam2[10] = dist * 0.011; cam2[11] = dist; }
        const L = LOOKS[settings.look] || LOOKS.Studio, post = renderPost(L.post, settings);
        cv.width = w; cv.height = h;
        const g2 = cv.getContext('2d'); g2.fillStyle = '#101011'; g2.fillRect(0, 0, w, h); empty.hidden = true;
        const chunks = Array.from({length: N}, () => []);
        for (let y = 0, i = 0; y < h; y += 16, i++) chunks[i % N].push([y, Math.min(h, y + 16)]);
        const passAt = new Array(N).fill(0), raws = [];
        let pending = N;
        const fail = msg => { stat.textContent = msg; finish(); kill(); };
        try {
          for (let id = 0; id < N; id++) {
            const wk = new Worker('assets/engine/traceworker.js', {type: 'module'});
            workers.push(wk);
            wk.onerror = () => fail('The renderer stopped unexpectedly');
            wk.onmessage = ({data}) => {
              if (data.type === 'progress') {
                for (const p of data.parts) g2.putImageData(new ImageData(new Uint8ClampedArray(p.rgba.buffer), w, p.rgba.length / 4 / w), 0, p.y0);
                passAt[data.id] = data.pass;
                const mp = Math.min(...passAt);
                bar.style.width = Math.round(mp / passes * 100) + '%';
                stat.textContent = `Pass ${mp} of ${passes} · ${((performance.now() - t0) / 1000).toFixed(0)} s · ${N} thread${N > 1 ? 's' : ''}`;
              } else if (data.type === 'raw') {
                raws.push(...data.parts);
                if (--pending === 0) { stat.textContent = 'Finishing, denoise and glow…'; workers[0].postMessage({type: 'finish', parts: raws, post, exposure: L.ev}, raws.map(r => r.data.buffer)); }
              } else if (data.type === 'done') {
                paint(data.rgba, data.w, data.h);
                bar.style.width = '100%';
                stat.textContent = `Done · ${data.w}×${data.h} · ${passes} passes · ${((performance.now() - t0) / 1000).toFixed(1)} s · ${N} thread${N > 1 ? 's' : ''} · ${data.tris.toLocaleString()} triangles`;
                last = cv.toDataURL('image/png'); save.disabled = fx.disabled = false; finish(); kill();
              } else if (data.type === 'error') { toast('Render failed: ' + data.message, 6000); fail('Render failed'); }
            };
            wk.postMessage({type: 'start', id, w, h, passes, chunks: chunks[id], exposure: L.ev, scene: {pos: sc.pos, nrm: sc.nrm, tmat: sc.tmat, mats: sc.mats, tcol: sc.tcol}, env, lights, cam: cam2});
          }
        } catch (err) { fail('This browser cannot run the renderer'); }
      }, 30));
    }
  }

  return {open, gather};
}
