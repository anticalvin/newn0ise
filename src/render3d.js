/* 3D Render: hands the scene to the Rust path tracer (assets/engine/trace, run in workers) and shows a full-screen viewer.
   Size, light and quality need a new render; everything under Finish is developed again from the same light in a moment.
   The scene is read by render-scene.js; films made with src/film use the same viewer. Nothing here touches the live viewport. */

import {gatherScene} from './render-scene.js';
import {viewLight} from './view-light.js';
import {sky, grade, gradeArray, LOOKS as FINISHES} from './film/sky.js';

/* name, passes, share of the size, noise a tile may keep before it stops, bounces */
export const QUALITY = [
  ['Draft', 12, 0.5, 0.06, 4],
  ['Standard', 40, 1, 0.03, 6],
  ['High', 140, 1, 0.014, 8],
  ['Best', 600, 1, 0.006, 10],
];
const SIZES = [['1K', 1080], ['2K', 2048], ['4K', 3840]];

// Grain is a Look finish, not a side effect of reaching a higher sample count.
export function renderPost(post, {glow = true, grain = false} = {}) {
  return {...post, bloom: glow ? post.bloom : 0, grain: grain ? post.grain : 0};
}

/* a light is the sky, the sun and how bright the picture comes out; time and weather use the same sky as films */
export const LIGHTS = {
  'As in view': {view: true, ev: 0, post: {tone: 3, bloom: 0.3, vignette: 0, grain: 0.3, contrast: 1, saturation: 1}},
  Studio: {h: [0.3, 0.31, 0.35], z: [0.06, 0.07, 0.11], g: [0.03, 0.03, 0.035], k: 0.8, sun: 5.6, sunCol: [1.0, 0.93, 0.84], ev: -1.0, post: {bloom: 0.3, vignette: 0.4, grain: 0.15, contrast: 1.1, saturation: 1.08}},
  Jewelry: {h: [0.17,0.2,0.27], z: [0.12,0.17,0.25], g: [0.025,0.03,0.06], k: 0.7, sun: 0.2, ev: -0.65, post: {bloom: 0.25, vignette: 0.3, contrast: 1.08, saturation: 1.04}},
  Soft: {h: [0.9, 0.9, 0.92], z: [1.25, 1.25, 1.28], g: [0.4, 0.4, 0.41], k: 1, sun: 0.9, sunCol: [1, 0.98, 0.95], ev: -1.15, post: {bloom: 0.1, vignette: 0.1, grain: 0.1, contrast: 1.06, saturation: 1.05}},
  Sky: {h: [0.78, 0.86, 0.95], z: [0.2, 0.42, 0.85], g: [0.2, 0.2, 0.18], k: 1.1, sun: 4.2, ev: -1.4, post: {bloom: 0.3, vignette: 0.2, grain: 0.1, contrast: 1.05, saturation: 1.1}},
  Day: {time: 'morning', weather: 'fair'},
  'Golden hour': {time: 'golden hour', weather: 'fair'},
  Sunset: {h: [1.0, 0.55, 0.3], z: [0.22, 0.25, 0.5], g: [0.12, 0.09, 0.08], k: 0.9, sun: 5.0, ev: -1.5, sunDir: [0.8, 0.22, 0.45], sunCol: [1.0, 0.55, 0.28], post: {bloom: 0.5, vignette: 0.35, grain: 0.25, contrast: 1.08, saturation: 1.12}},
  Overcast: {time: 'noon', weather: 'overcast'},
  Dusk: {time: 'blue hour', weather: 'cloudy'},
  Night: {h: [0.04, 0.045, 0.07], z: [0.01, 0.015, 0.04], g: [0.01, 0.01, 0.012], k: 1.0, sun: 0.4, ev: 0.6, sunCol: [0.55, 0.65, 1.0], post: {bloom: 0.6, vignette: 0.4, grain: 0.3, contrast: 1.06, saturation: 1.0}},
  Starlight: {time: 'night', weather: 'clear'},
};
// Three finite emitters relative to the camera. Scaling radiance with
// distance squared keeps the rig consistent from jewellery to architecture.
export function jewelryRig(THREE, box, eye, existing = []) {
  const {center,radius:r} = box.getBoundingSphere(new THREE.Sphere());
  const front = eye.clone().sub(center).normalize();
  const right = new THREE.Vector3(0,1,0).cross(front);
  if (right.lengthSq() < 1e-8) right.set(1,0,0);
  right.normalize();
  const up = front.clone().cross(right);
  const lights = Array.from(existing);
  const lamp = (x,y,z,size,color) => {
    const p = center.clone().addScaledVector(right,r*x).addScaledVector(up,r*y).addScaledVector(front,r*z);
    lights.push(...p.toArray(), ...color.map(c=>c*r*r), 0,-1,0,-2,-2,size*r);
  };
  lamp(-1.6,1.9,1.4,0.85,[24,20,16]);
  lamp(1.6,2.1,-1.9,0.72,[12,22,38]);
  lamp(1.9,0.2,1.5,0.32,[8,5,3]);
  return new Float32Array(lights);
}
const LOOKS = LIGHTS;
const title = s => s[0].toUpperCase() + s.slice(1);

/* The numbers that develop a picture: the light's own finish, or a named film look, plus what the person set. */
export function finishOf(light, {finish = 'light', glow = false, grain = false, exposure = 0, sharpen = 0.35, seed = 77, bars = 0} = {}, key = 0, ev = 0) {
  const L = LIGHTS[light] || {}, own = finish === 'light' ? (L.post ? {...grade('natural'), tone: 0, ...L.post} : grade('natural')) : grade(finish);
  const g = {...renderPost({...own, grain: own.grain || 0.3}, {glow, grain}), sharpen, exposure};
  if (!glow) g.streak = 0;
  return gradeArray(g, {ev, key, seed, bars});
}

/* Glow, grain and the rest are remembered, so what is off stays off */
const KEEP = ['glow', 'grain', 'sharpen', 'look', 'floor', 'finish'];
const recall = kind => { try { return JSON.parse(localStorage.getItem('n0.render.' + kind)) || {}; } catch (e) { return {}; } };
const remember = (kind, s) => { try { localStorage.setItem('n0.render.' + kind, JSON.stringify(Object.fromEntries(KEEP.map(k => [k, s[k]])))); } catch (e) { /* private window */ } };

export function createRender({THREE, scene, camera, controls, S, canvas, toast, handoffPut, renderer, viewFill}) {
  let overlay = null, workers = [], shown = null;
  const phone = () => typeof matchMedia !== 'undefined' && matchMedia('(max-width:899px)').matches;
  const gather = (floor, matte, floorColor) => gatherScene({THREE, S, camera}, {floor, matte, floorColor, maxTexture: phone() ? 1024 : 2048, textureBytes: phone() ? 40e6 : 160e6, maxSplit: phone() ? 160000 : 400000});

  function lightsOf(look) {
    let L = LOOKS[look] || LOOKS.Studio; const view = L.view;
    if (view) L = {...L, sun: 1, h: [0, 0, 0], z: [0, 0, 0], g: [0, 0, 0], k: 1};
    let sunDir = L.sunDir || [0.45, 0.8, 0.4], power = L.sun || 4, sunCol = L.sunCol ? L.sunCol.map(x => x * power) : [power, power * 0.97, power * 0.92];
    const pts = [], amb = [0, 0, 0], ambG = [0, 0, 0], wp = new THREE.Vector3(), wq = new THREE.Quaternion(), ax = new THREE.Vector3(), tg = new THREE.Vector3();
    const addPt = (pos, rad, axis, cosO, cosI, r) => { if (pts.length < 512 * 12) pts.push(pos.x, pos.y, pos.z, rad[0], rad[1], rad[2], axis.x, axis.y, axis.z, cosO, cosI, r); };
    scene.traverse(o => {
      if (!o.visible || !o.isLight) return;
      const lt = o.userData.lt, k = o.intensity * (view ? 1 : 0.6), col = [o.color.r, o.color.g, o.color.b];
      if (o.isDirectionalLight && !lt) {
        if (!L.sunDir && o.intensity > 0.2 && !sunDir._taken) {
          const d = o.position.clone().sub(o.target ? o.target.position : new THREE.Vector3()).normalize();
          sunDir = [d.x, d.y, d.z]; sunDir._taken = true;
          const kk = view ? o.intensity : Math.min(1.5, o.intensity / 1.5) * power;
          sunCol = [o.color.r * kk, o.color.g * kk, o.color.b * kk];
        } else if (view && o.intensity > 0) { const d = o.position.clone().sub(o.target ? o.target.position : new THREE.Vector3()).normalize(), e = o.intensity * 3600; addPt(d.clone().multiplyScalar(60), col.map(c => c * e), d.clone().negate(), -2, -2, 0); }
      } else if (o.isDirectionalLight) {
        /* a sun you added: far away and bright, so it lights like a parallel beam */
        o.getWorldPosition(wp); tg.copy(o.target.position); const d = wp.clone().sub(tg).normalize(), D = 60, e = (view ? o.intensity : o.intensity / 1.5 * power) * D * D;
        addPt(tg.clone().addScaledVector(d, D), [col[0] * e, col[1] * e, col[2] * e], d.clone().negate(), -2, -2, 0);
      } else if (o.isSpotLight) {
        o.getWorldPosition(wp); ax.copy(o.target.position).sub(wp).normalize();
        addPt(wp, col.map(c => c * k), ax, Math.cos(o.angle), Math.cos(o.angle * (1 - o.penumbra * 0.9)), (o.userData.size || 0.15));
      } else if (o.isPointLight) {
        o.getWorldPosition(wp); addPt(wp, col.map(c => c * k), ax.set(0, -1, 0), -2, -2, (o.userData.size || 0.15));
      } else if (o.isRectAreaLight) {
        o.getWorldPosition(wp); o.getWorldQuaternion(wq); ax.set(0, 0, -1).applyQuaternion(wq);
        const e = o.intensity * o.width * o.height * (view ? 1 : 0.9);
        addPt(wp, col.map(c => c * e), ax, 0, 0.7, Math.max(o.width, o.height) * 0.4);
      } else if (o.isHemisphereLight && lt === 'amb') {
        for (let i = 0; i < 3; i++) { amb[i] += [o.color.r, o.color.g, o.color.b][i] * o.intensity * 0.12; ambG[i] += [o.groundColor.r, o.groundColor.g, o.groundColor.b][i] * o.intensity * 0.12; }
      }
    });
    if (view) { const v = viewLight({THREE, renderer, scene, background: S.bg, extra: viewFill?.()}); return {env: new Float32Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 1, ...sunDir, ...(sunDir._taken ? sunCol : [0, 0, 0]), 1.2, ...v.plain]), envMap: v.map, key: 0, lights: new Float32Array(pts)}; }
    if (L.time) { /* a real sky; the lamps you placed keep their strength */
      const k = sky({time: L.time, weather: L.weather || 'fair', stars: L.stars});
      return {sky: new Float32Array(k.sky), fog: new Float32Array(k.fog), wet: k.wet, lit: k.lit, key: k.key, lights: new Float32Array(pts)};
    }
    L = {...L, h: L.h.map((x, i) => x + amb[i]), z: L.z.map((x, i) => x + amb[i]), g: L.g.map((x, i) => x + ambG[i])};
    if (look === 'Night') sunCol = sunCol.map(x => x * 0.25);
    return {env: new Float32Array([...L.h, ...L.z, ...L.g, L.k, ...sunDir, ...sunCol, 1.2]), key: 0, lights: new Float32Array(pts)};
  }

  /* film: {name, bundle, shots:[{name, cam(aspect) , ...}]} from src/film-page.js renders a film instead of the scene */
  function open(opts = {}) {
    if (overlay) return;
    const film = opts.film || null;
    if (!film && !S.objs.some(o => o.holder && o.holder.visible)) { toast('Add something to the scene, then render it.', 3500); return; }
    const settings = {q: 1, size: 0, look: 'As in view', floor: true, dof: false, aperture: 1.1, focus: 100, denoise: true, print: 0, glow: !!film, grain: false, cut: false, finish: film ? 'film' : 'light', exposure: 0, sharpen: 0.35, aspect: 'view', frame: true, shot: opts.shot || null}, kind = film ? 'film' : 'scene';
    { const r = recall(kind); for (const k of KEEP) if (typeof r[k] === typeof settings[k]) settings[k] = r[k]; if (!LIGHTS[settings.look]) settings.look = 'As in view'; if (settings.finish !== 'light' && settings.finish !== 'film' && !FINISHES[settings.finish]) settings.finish = film ? 'film' : 'light'; }
    if (settings.shot) { settings.frame = false; settings.aspect = 'shot'; }
    const before = document.activeElement, chip = (attr, val, label, on, more = '') => `<button type="button" class="rv-chip" data-${attr}="${val}" aria-pressed="${!!on}"${more}>${label}</button>`;
    const sizes = SIZES.filter(s => !phone() || s[1] <= 2048);
    overlay = document.createElement('div');
    overlay.className = 'renderview'; overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true'); overlay.setAttribute('aria-label', 'Render');
    overlay.innerHTML = `
      <div class="rv-top"><button type="button" class="rv-btn" data-a="close" aria-label="Close render">‹ Back</button><strong>Render</strong><span class="rv-sp"></span><span class="rv-stat" role="status" aria-live="polite">Ready</span></div>
      <div class="rv-stage"><canvas class="rv-canvas" aria-label="Rendered picture"></canvas><div class="rv-empty">Pick a quality and a light, then press Render. You can change the finish afterwards without rendering again.</div></div>
      <div class="rv-bar" aria-hidden="true"><i></i></div>
      <div class="rv-tabs" role="group" aria-label="Render settings">${[['picture', 'Picture'], ...(film ? [] : [['light', 'Light']]), ['finish', 'Finish']].map(([k, l], i) => `<button type="button" class="rv-tab" data-tab="${k}" aria-pressed="${i === 0}">${l}</button>`).join('')}</div>
      <div class="rv-opts" data-page="picture">
        <div class="rv-row" data-g="q"><span>Quality</span>${QUALITY.map((q, i) => chip('q', i, q[0], i === settings.q)).join('')}</div>
        <div class="rv-row" data-g="size"><span>Size</span>${sizes.map((s, i) => chip('size', i, s[0], i === settings.size, ` title="${s[1]} pixels on the long side"`)).join('')}</div>
        ${film ? '' : `<div class="rv-row" data-g="shape"><span>Shape</span>${['view', '1:1', '4:5', '16:9', '9:16'].map(a => chip('aspect', a, a === 'view' ? 'View' : a, a === settings.aspect)).join('')}${chip('frame', 1, 'Auto-frame', true)}</div>`}
      </div>
      ${film ? '' : `<div class="rv-opts" data-page="light" hidden>
        <div class="rv-row" data-g="look"><span>Light</span>${Object.keys(LIGHTS).map(k => chip('look', k, k, k === settings.look)).join('')}</div>
        <div class="rv-row"><span>Scene</span>${chip('floor', 1, 'Floor', settings.floor)}${chip('dof', 1, 'Focus blur', false)}${chip('cut', 1, 'No background', false, ' title="Saves a PNG with a transparent background"')}</div>
        <div class="rv-row"><span>Print</span>${[[0, 'Off'], [0.6, 'Fine'], [1.2, 'Medium'], [2.6, 'Bold']].map(([v, l]) => chip('print', v, l, v === settings.print, ' title="Sunlight lands as print dots. Needs a light with a sun, such as Studio, Sunset or Day"')).join('')}</div>
      ${settings.shot ? '' : `<div data-lens hidden>
          <label class="rv-row rv-slide"><span>Aperture %</span><input type="range" min="0.1" max="5" step="0.1" value="1.1" data-s="aperture"><output>1.1</output></label>
          <label class="rv-row rv-slide"><span>Focus %</span><input type="range" min="30" max="180" value="100" data-s="focus"><output>100</output></label>
        </div>`}
      </div>`}
      <div class="rv-opts" data-page="finish" hidden>
        <div class="rv-row" data-g="finish"><span>Film</span>${chip('finish', film ? 'film' : 'light', film ? 'Shot' : 'From light', settings.finish === (film ? 'film' : 'light'))}${Object.keys(FINISHES).map(k => chip('finish', k, title(k), k === settings.finish, ` title="${FINISHES[k].about}"`)).join('')}</div>
        <div class="rv-row"><span>Extras</span>${chip('denoise', 1, 'Denoise', settings.denoise)}${chip('glow', 1, 'Glow', settings.glow, ' title="Light bleeds around very bright parts"')}${chip('grain', 1, 'Film grain', settings.grain, ' title="Add film grain"')}</div>
        <label class="rv-row rv-slide"><span>Exposure</span><input type="range" min="-3" max="3" step="0.1" value="0" data-s="exposure"><output>0</output></label>
        <label class="rv-row rv-slide"><span>Sharpen</span><input type="range" min="0" max="1" step="0.05" value="${settings.sharpen}" data-s="sharpen"><output>${settings.sharpen}</output></label>
      </div>
      <div class="rv-actions"><button type="button" class="rv-btn rv-go" data-a="go">Render</button><button type="button" class="rv-btn" data-a="stop" hidden>Stop</button><button type="button" class="rv-btn" data-a="save" disabled>Save PNG</button><button type="button" class="rv-btn" data-a="fx" disabled>Send to Effects</button></div>`;
    document.body.appendChild(overlay);
    document.body.dataset.rendering = '1';
    const $ = s => overlay.querySelector(s), stat = $('.rv-stat'), bar = $('.rv-bar i'), cv = $('.rv-canvas'), empty = $('.rv-empty');
    const go = $('[data-a=go]'), stop = $('[data-a=stop]'), save = $('[data-a=save]'), fx = $('[data-a=fx]');
    let made = null, timer = 0, developing = false, again = false;
    const kill = keep => { for (const w of workers) if (w !== keep) w.terminate(); workers = keep ? [keep] : []; };
    const finish = () => { go.hidden = false; go.textContent = made ? 'Render again' : 'Render'; stop.hidden = true; overlay.classList.remove('busy'); };
    const fail = msg => { kill(); made = null; stat.textContent = msg; finish(); };
    const close = () => { kill(); clearTimeout(timer); document.removeEventListener('keydown', key, true); overlay.remove(); overlay = null; shown = null; delete document.body.dataset.rendering; before?.focus?.(); opts.onClose?.(); };
    const key = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === 'Tab') { const f = [...overlay.querySelectorAll('button:not([disabled]):not([hidden]),input')].filter(x => x.offsetParent), a = f[0], z = f.at(-1); if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    };
    document.addEventListener('keydown', key, true);

    /* the finish is developed from the light that is already there */
    const looks = ev => film && settings.finish === 'film' ? film.grade(made?.shot || film.shot, {...settings, ev}) : finishOf(film ? '' : made?.look || settings.look, settings, 0, ev);
    const develop = parts => {
      if (!made) return;
      if (developing) { again = true; return; } developing = true;
      made.worker.postMessage({type: 'develop', denoise: settings.denoise, grade: looks(made.ev), cut: settings.cut && !film, ...(parts || {})}, parts ? parts.parts.map(p => p.data.buffer) : []);
    };
    /* works at any moment: while rendering it changes the live picture, while the picture is being cleaned it is applied right after */
    const changed = () => { remember(kind, settings); clearTimeout(timer); timer = setTimeout(() => { if (made) develop(); else for (const w of workers) w.postMessage({type: 'finish', grade: looks(0)}); }, 60); };
    const pick = (b, name, val) => { settings[name] = val; overlay.querySelectorAll(`[data-${name}]`).forEach(x => x.setAttribute('aria-pressed', x === b)); remember(kind, settings); };
    const flip = (b, name) => { settings[name] = !settings[name]; b.setAttribute('aria-pressed', settings[name]); remember(kind, settings); };
    const stale = () => { if (made?.ready) stat.textContent = 'Press Render again to use this'; };

    overlay.addEventListener('input', e => { const s = e.target.dataset.s; if (!s) return; settings[s] = +e.target.value; e.target.nextElementSibling.textContent = e.target.value; if (s === 'aperture' || s === 'focus') stale(); else changed(); });
    overlay.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.tab) { overlay.querySelectorAll('[data-tab]').forEach(x => x.setAttribute('aria-pressed', x === b)); overlay.querySelectorAll('[data-page]').forEach(x => { x.hidden = x.dataset.page !== d.tab; }); }
      else if (d.q != null) { pick(b, 'q', +d.q); stale(); }
      else if (d.size != null) { pick(b, 'size', +d.size); stale(); }
      else if (d.look) { pick(b, 'look', d.look); stale(); }
      else if (d.aspect) { pick(b, 'aspect', d.aspect); stale(); }
      else if (d.print != null) { pick(b, 'print', +d.print); stale(); }
      else if (d.finish) { pick(b, 'finish', d.finish); changed(); }
      else if (d.frame) { flip(b, 'frame'); stale(); }
      else if (d.floor) { flip(b, 'floor'); stale(); }
      else if (d.dof) { flip(b, 'dof'); if ($('[data-lens]')) $('[data-lens]').hidden = !settings.dof; stale(); }
      else if (d.cut) { flip(b, 'cut'); if (settings.cut && settings.floor) { const f = $('[data-floor]'); flip(f, 'floor'); stale(); } changed(); }
      else if (d.denoise) { flip(b, 'denoise'); changed(); }
      else if (d.glow) { flip(b, 'glow'); changed(); }
      else if (d.grain) { flip(b, 'grain'); changed(); }
      else if (d.a === 'close') close();
      else if (d.a === 'stop') { kill(); made = null; stat.textContent = 'Stopped'; finish(); }
      else if (d.a === 'save' && shown) cv.toBlob(blob => { if (!blob) { toast('The picture could not be saved. Try a smaller size.', 4500); return; } const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = `${film ? film.name.replace(/[^\w-]+/g, '-') : 'n0ise-render'}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 20000); }, 'image/png');
      else if (d.a === 'fx' && shown) { cv.toBlob(async blob => { try { await handoffPut(blob, {from: '3d'}); location.href = 'effects.html#from=3d'; } catch (err) { toast('Could not send the picture', 3500); } }, 'image/png'); }
      else if (d.a === 'go') run();
    });
    if (settings.shot || film) { overlay.querySelectorAll('[data-aspect],[data-frame]').forEach(x => { x.disabled = true; x.setAttribute('aria-pressed', 'false'); }); setTimeout(() => overlay && run(), 60); }
    go.focus({preventScroll: true});

    /* what to draw: the scene as it stands, or one moment of a film */
    function prepare(aspect) {
      if (film) return film.job(aspect);
      const sc = gather(settings.floor, !!LIGHTS[settings.look].time, LIGHTS[settings.look].view ? new THREE.Color(S.bg).toArray() : null); if (!sc) return null;
      camera.updateMatrixWorld(true);
      let tgt = controls.target.clone(), cpos = camera.position.clone();
      if (settings.frame && sc.box && !sc.box.isEmpty()) {
        /* keep the view direction, but fit the scene to the picture so the subject fills it */
        const bs = sc.box.getBoundingSphere(new THREE.Sphere()), vf = camera.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * aspect);
        const fit = bs.radius / Math.sin(Math.min(vf, hf) / 2) * 1.12, dir = cpos.clone().sub(tgt).normalize();
        tgt.copy(bs.center); cpos.copy(bs.center).addScaledVector(dir, fit);
      }
      const shot = settings.shot; if (shot) { const d = new THREE.Vector3(); camera.getWorldDirection(d); tgt.copy(cpos).addScaledVector(d, shot.focus); }
      const dist = cpos.distanceTo(tgt), blur = shot ? (shot.aperture > 0 ? [shot.aperture, shot.focus] : [0, 0]) : settings.dof ? [dist * settings.aperture / 100, dist * settings.focus / 100] : [0, 0];
      const {key, ...light} = lightsOf(settings.look), {box, triangles, ...parts} = sc;
      if (settings.look === 'Jewelry') light.lights = jewelryRig(THREE, box, cpos, light.lights);
      /* dots are a share of the scene's size, so they look the same on a ring and on a house */
      if (settings.print) light.print = box.getBoundingSphere(new THREE.Sphere()).radius * settings.print * .03;
      return {bundle: {...parts, ...light}, cam: new Float32Array([...cpos.toArray(), ...tgt.toArray(), ...camera.up.toArray(), shot ? shot.fov : camera.fov, ...blur]), key, ev: LIGHTS[settings.look].ev || 0, look: settings.look, triangles};
    }

    function run() {
      kill(); made = null; shown = null; developing = again = false;
      const [, passes, scale, stopAt, bounces] = QUALITY[settings.q];
      const asp = film ? film.aspect : settings.shot ? settings.shot.aspect : {'1:1': 1, '4:5': 0.8, '16:9': 16 / 9, '9:16': 9 / 16}[settings.aspect], aspect = asp || Math.max(0.4, Math.min(2.5, (canvas.clientWidth || 1) / (canvas.clientHeight || 1)));
      const long = Math.round(sizes[settings.size][1] * scale), w = aspect >= 1 ? long : Math.round(long * aspect), h = aspect >= 1 ? Math.round(long / aspect) : long;
      stat.textContent = 'Preparing the scene…'; overlay.classList.add('busy'); go.hidden = true; stop.hidden = false; save.disabled = fx.disabled = true; bar.style.width = '0%';
      requestAnimationFrame(() => setTimeout(() => {
        if (!overlay || stop.hidden) return;
        let job; try { job = prepare(aspect); } catch (err) { fail('Could not read the scene'); toast('Render could not read the scene: ' + (err.message || err), 5000); return; }
        if (!job) { fail('Nothing to render'); return; }
        const t0 = performance.now(), cores = navigator.hardwareConcurrency || 4, bytes = job.bundle.meshes.reduce((a, m) => a + m.pos.byteLength * 6, 0) + job.bundle.textures.reduce((a, x) => a + x.rgba.length, 0);
        /* every thread holds the scene, so heavy scenes use fewer of them */
        const N = Math.max(1, Math.min(phone() ? 4 : 12, cores - 1 || 1, Math.floor((phone() ? 5e8 : 3e9) / Math.max(1, bytes)) || 1));
        const rows = Array.from({length: N}, () => []); for (let y = 0, i = 0; y < h; y += 8, i++) rows[i % N].push(y, Math.min(h, y + 8));
        cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.fillStyle = '#101011'; g.fillRect(0, 0, w, h); empty.hidden = true;
        const at = new Array(N).fill(0), calm = new Array(N).fill(0), evs = [], raws = []; let left = N, evNow = 0, least = Infinity, spent = '', facts = '';
        const count = `${N} thread${N > 1 ? 's' : ''}`;
        try {
          for (let id = 0; id < N; id++) {
            const wk = new Worker('assets/engine/traceworker.js', {type: 'module'}); workers.push(wk);
            wk.onerror = () => { if (workers.includes(wk)) { fail('The renderer stopped'); toast('The renderer stopped. Try Draft, a smaller size, or fewer objects.', 6000); } };
            wk.onmessage = ({data: m}) => {
              if (!workers.includes(wk)) return;
              if (m.type === 'meter') { evs.push(m.ev); if (evs.length === N) { const ev = evNow = evs.reduce((a, b) => a + b) / N + (job.ev || 0); for (const x of workers) x.postMessage({type: 'exposure', ev}); } }
              else if (m.type === 'progress') {
                for (const p of m.parts) g.putImageData(new ImageData(new Uint8ClampedArray(p.rgba.buffer), w, p.rgba.length / 4 / w), 0, p.y0);
                at[m.id] = Math.max(m.pass / passes, m.calm); calm[m.id] = m.calm; const done = at.reduce((a, b) => a + b) / N;
                bar.style.width = Math.round(done * 100) + '%'; stat.textContent = `${Math.round(done * 100)}% · ${((performance.now() - t0) / 1000).toFixed(0)} s · ${count}`;
              } else if (m.type === 'raw') {
                raws.push(...m.parts); least = Math.min(least, m.passes); if (--left) return;
                stat.textContent = 'Cleaning and finishing…'; spent = `${((performance.now() - t0) / 1000).toFixed(1)} s`; facts = `${count}, ${Math.round(job.triangles || 0).toLocaleString()} triangles, ${least} passes`;
                kill(workers[0]); made = {worker: workers[0], look: job.look, ev: evNow, shot: job.shot, ready: false};
                develop({parts: raws, passes: least, w, h, fog: job.bundle.fog});
              } else if (m.type === 'done') {
                developing = false; cv.width = m.w; cv.height = m.h; g.putImageData(new ImageData(new Uint8ClampedArray(m.rgba.buffer), m.w, m.h), 0, 0);
                if (!made.ready) { made.ready = true; bar.style.width = '100%'; stat.textContent = `Done · ${m.w}×${m.h} · ${spent}`; stat.title = facts; save.disabled = fx.disabled = false; finish(); }
                shown = true; if (again) { again = false; develop(); }
              } else if (m.type === 'error') { fail('Render failed'); toast('Render failed: ' + m.message, 6000); }
            };
            wk.postMessage({type: 'start', id, w, h, passes, bounces, stop: stopAt, clamp: job.clamp || 0, rows: new Uint32Array(rows[id]), bundle: job.bundle, moving: job.moving, cam: job.cam, camMove: job.camMove, time: job.time, key: job.key, grade: looks(0)});
          }
        } catch (err) { fail('This browser cannot run the renderer'); }
      }, 30));
    }
  }

  return {open, gather};
}
