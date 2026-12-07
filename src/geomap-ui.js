/* Map sheet for the 3D page: pick a place (search or tap a small map), choose a size, build it as real scene objects, send it to Core.
   Data and geometry live in geomap.js. This file is the sheet, the small slippy map, the three objects and the hand-off. See docs/MAP.md. */
import {loadArea, buildMap, geocode, gridElevation, isAbort, CREDIT, RADII, LAYERS, project} from './geomap.js';
import {put as handoffPut} from './handoff.js';

const TILE = 256, MIN_Z = 3, MAX_Z = 18;
const worldPx = (lat, lon, z) => { const n = 2 ** z * TILE, s = Math.sin(lat * Math.PI / 180); return [(lon + 180) / 360 * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n]; };
const fromPx = (x, y, z) => { const n = 2 ** z * TILE, lon = x / n * 360 - 180, t = Math.PI * (1 - 2 * y / n); return [Math.atan(Math.sinh(t)) * 180 / Math.PI, lon]; };
const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const fmtLL = (la, lo) => Math.abs(la).toFixed(4) + (la < 0 ? ' S' : ' N') + ', ' + Math.abs(lo).toFixed(4) + (lo < 0 ? ' W' : ' E');

/* a minimal slippy map: OpenStreetMap raster tiles in plain img elements, drag to pan, tap to drop the pin, +/- to zoom */
function miniMap(root, {onPick, getRadius}) {
  root.classList.add('gm-map'); root.tabIndex = 0; root.setAttribute('role', 'application'); root.setAttribute('aria-label', 'Map. Drag to move, tap to place the pin.');
  const layer = h('div', 'gm-tiles'), box = h('div', 'gm-box'), pinEl = h('div', 'gm-pin'), att = h('div', 'gm-att', '© OpenStreetMap contributors');
  const zoomCol = h('div', 'gm-zoom'), zin = h('button', '', '+'), zout = h('button', '', '−'); zin.type = zout.type = 'button'; zin.setAttribute('aria-label', 'Zoom in'); zout.setAttribute('aria-label', 'Zoom out'); zoomCol.append(zin, zout);
  root.append(layer, box, pinEl, att, zoomCol);
  const st = {lat: 48.8566, lon: 2.3522, z: 13, pin: null}, tiles = new Map();
  const size = () => [root.clientWidth || 300, root.clientHeight || 240];
  function paint() {
    const [w, hh] = size(), [cx, cy] = worldPx(st.lat, st.lon, st.z), x0 = cx - w / 2, y0 = cy - hh / 2, n = 2 ** st.z, want = new Set();
    for (let ty = Math.floor(y0 / TILE); ty <= Math.floor((y0 + hh) / TILE); ty++) for (let tx = Math.floor(x0 / TILE); tx <= Math.floor((x0 + w) / TILE); tx++) {
      if (ty < 0 || ty >= n) continue; const wx = ((tx % n) + n) % n, key = st.z + '/' + wx + '/' + ty + '@' + tx; want.add(key);
      let im = tiles.get(key); if (!im) { im = new Image(); im.alt = ''; im.draggable = false; im.decoding = 'async'; im.src = `https://tile.openstreetmap.org/${st.z}/${wx}/${ty}.png`; im.onerror = () => { im.style.visibility = 'hidden'; }; layer.appendChild(im); tiles.set(key, im); }
      im.style.transform = `translate(${Math.round(tx * TILE - x0)}px,${Math.round(ty * TILE - y0)}px)`;
    }
    for (const [k, im] of tiles) if (!want.has(k)) { im.remove(); tiles.delete(k); }
    if (st.pin) {
      const [px, py] = worldPx(st.pin.lat, st.pin.lon, st.z), mpp = 156543.03 * Math.cos(st.pin.lat * Math.PI / 180) / 2 ** st.z, side = 2 * getRadius() / mpp / (TILE / 256);
      pinEl.hidden = box.hidden = false; pinEl.style.transform = `translate(${px - x0}px,${py - y0}px)`; box.style.cssText = `width:${side}px;height:${side}px;transform:translate(${px - x0 - side / 2}px,${py - y0 - side / 2}px)`;
    } else pinEl.hidden = box.hidden = true;
  }
  let drag = null;
  root.addEventListener('pointerdown', e => { if (e.target.closest('.gm-zoom')) return; root.setPointerCapture(e.pointerId); const [cx, cy] = worldPx(st.lat, st.lon, st.z); drag = {x: e.clientX, y: e.clientY, cx, cy, moved: false}; });
  root.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true; if (drag.moved) { [st.lat, st.lon] = fromPx(drag.cx - dx, drag.cy - dy, st.z); paint(); } });
  const end = e => { if (!drag) return; const d = drag; drag = null; if (!d.moved && e.type === 'pointerup') { const r = root.getBoundingClientRect(), [w, hh] = size(), [cx, cy] = worldPx(st.lat, st.lon, st.z), [la, lo] = fromPx(cx + (e.clientX - r.left - w / 2), cy + (e.clientY - r.top - hh / 2), st.z); api.pin(la, lo, false); onPick(la, lo); } };
  root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
  root.addEventListener('wheel', e => { e.preventDefault(); api.zoom(e.deltaY < 0 ? 1 : -1); }, {passive: false});
  zin.addEventListener('click', () => api.zoom(1)); zout.addEventListener('click', () => api.zoom(-1));
  const api = {
    zoom(d) { st.z = Math.max(MIN_Z, Math.min(MAX_Z, st.z + d)); for (const im of tiles.values()) im.remove(); tiles.clear(); paint(); },
    pin(la, lo, center = true) { st.pin = {lat: la, lon: lo}; if (center) { st.lat = la; st.lon = lo; if (st.z < 14) st.z = 14; for (const im of tiles.values()) im.remove(); tiles.clear(); } paint(); },
    paint, get pinned() { return st.pin; },
  };
  new ResizeObserver(paint).observe(root); paint();
  return api;
}

export function createMapSheet(ctx) {
  const {THREE, registerObject, removeObj, selectObj, frameBox, S, toast} = ctx;
  let panel = null, built = null, ac = null, last = null;
  const state = {radius: 500, pick: null, name: ''};
  const ui = {};

  const mats = {
    terrain: () => new THREE.MeshStandardMaterial({color: LAYERS[0][2], roughness: .95}),
    buildings: () => new THREE.MeshStandardMaterial({color: LAYERS[1][2], roughness: .8}),
    roads: () => new THREE.MeshStandardMaterial({color: LAYERS[2][2], roughness: .9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}),
    water: () => new THREE.MeshStandardMaterial({color: LAYERS[3][2], roughness: .15, metalness: .1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}),
    green: () => new THREE.MeshStandardMaterial({color: LAYERS[4][2], roughness: .95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1}),
  };
  function geometryOf(l) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(l.positions, 3));
    if (l.indices) { g.setIndex(new THREE.BufferAttribute(l.indices, 1)); g.computeVertexNormals(); } else g.setAttribute('normal', new THREE.BufferAttribute(l.normals, 3));
    g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  }
  /* the layers as scene objects: each its own object, so they can be selected, hidden, recoloured and moved on their own */
  function addToScene(map) {
    for (const o of S.objs.filter(o => o.meta && o.meta.geomap).map(o => o.id)) removeObj(o);
    const objs = [];
    for (const [id, name] of LAYERS) {
      const l = map.layers[id]; if (!l || !l.positions.length) continue;
      const mesh = new THREE.Mesh(geometryOf(l), mats[id]()); mesh.name = name; mesh.castShadow = id === 'buildings'; mesh.receiveShadow = true;
      // the mesh itself is the root and the object is flagged customGeo, so the project save stores its geometry and a reopened project brings the map back
      objs.push(registerObject('Map · ' + name.toLowerCase(), mesh, 'mesh', {fit: false, meta: {noAuto: true, customGeo: true, asset: 'boolean', op: 'map', from: id, geomap: {layer: id, origin: map.origin}}}));
    }
    if (objs[0]) selectObj(objs[0].id); S.needFrame = false;
    const box = new THREE.Box3(); objs.forEach(o => box.union(new THREE.Box3().setFromObject(o.holder))); if (!box.isEmpty()) frameBox(box);
    return objs;
  }
  async function glbOf(map, id, name) {
    const {GLTFExporter} = await import('three/addons/exporters/GLTFExporter.js');
    const mesh = new THREE.Mesh(geometryOf(map.layers[id]), mats[id]()); mesh.name = name; const g = new THREE.Group(); g.name = name; g.add(mesh);
    const buf = await new GLTFExporter().parseAsync(g, {binary: true}); const b = map.layers[id].positions; let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9, mny = 1e9;
    for (let i = 0; i < b.length; i += 3) { mnx = Math.min(mnx, b[i]); mxx = Math.max(mxx, b[i]); mny = Math.min(mny, b[i + 1]); mnz = Math.min(mnz, b[i + 2]); mxz = Math.max(mxz, b[i + 2]); }
    mesh.geometry.dispose();
    return {id, name, blob: new Blob([buf], {type: 'model/gltf-binary'}), pivot: [(mnx + mxx) / 2, mny, (mnz + mxz) / 2], color: LAYERS.find(x => x[0] === id)[2]};
  }
  /* Studio -> Core: one GLB per layer in the hand-off store; Core imports each as an asset and places it at its own pivot so the layers line up */
  async function openInCore() {
    if (!built) return;
    setBusy('Packing for Core');
    try {
      const layers = []; for (const [id, name] of LAYERS) if (built.layers[id] && built.layers[id].positions.length) layers.push(await glbOf(built, id, name));
      await handoffPut(new Blob(['map']), {from: 'map', name: state.name || 'Map', origin: built.origin, stats: built.stats, layers}, 'geomap');
      location.href = 'core.html?start=blank&from=map';
    } catch (e) { setBusy(''); toast('Could not hand the map to Core: ' + (e.message || e), 6000); }
  }

  function setBusy(msg, frac) { ui.prog.hidden = !msg; ui.progLabel.textContent = msg || ''; ui.bar.style.width = Math.round((frac || 0) * 100) + '%'; ui.cancel.hidden = !msg || msg === 'Packing for Core'; ui.build.disabled = ui.sample.disabled = !!msg; }
  function showError(msg, retry) { ui.err.hidden = !msg; ui.errText.textContent = msg || ''; ui.retry.hidden = !retry; ui.retry.onclick = retry || null; }
  function showResult(map) {
    built = map; const s = map.stats, parts = [];
    for (const k of ['buildings', 'roads', 'water', 'green']) parts.push(`${s.shown[k]} ${k === 'green' ? 'green areas' : k}`);
    ui.done.hidden = false; ui.doneText.textContent = `Built: ${parts.join(', ')}. ${s.relief ? 'Terrain relief ' + s.relief + ' m.' : 'Flat ground.'}`;
    ui.notes.textContent = map.notes.join(' '); ui.notes.hidden = !map.notes.length;
  }
  async function run(data, name) {
    showError(''); ui.done.hidden = true; ac = new AbortController(); state.name = name || state.name;
    try {
      setBusy('Starting', 0);
      const area = data.osm ? data : await loadArea({...data, signal: ac.signal, onProgress: (m, f) => setBusy(m, f * .4)});
      const map = await buildMap(area, {signal: ac.signal, onProgress: (m, f) => setBusy(m, .4 + f * .6)});
      setBusy('Adding to the scene', 1); await new Promise(r => setTimeout(r, 0));
      addToScene(map); showResult(map); setBusy(''); toast('Map added. Each layer is its own object.');
      return map;
    } catch (e) {
      setBusy('');
      if (isAbort(e)) { toast('Map cancelled'); return null; }
      showError((e.message || 'Something went wrong') + '. Check your connection, then try again.', () => run(data, name));
      return null;
    } finally { ac = null; }
  }
  async function buildHere() {
    if (!state.pick) { ui.pickHint.hidden = false; return; }
    last = {lat: state.pick.lat, lon: state.pick.lon, radius: state.radius};
    return run(last, ui.q.value.trim() || fmtLL(last.lat, last.lon));
  }
  async function buildSample() {
    setBusy('Loading the sample', 0);
    try {
      const j = await (await fetch('data/geomap-sample.json')).json();
      return run({lat: j.lat, lon: j.lon, radius: j.radius, osm: j.osm, elev: gridElevation(j.elev, j.radius), warnings: []}, j.name);
    } catch (e) { setBusy(''); showError('Could not load the sample. Check your connection, then try again.', buildSample); }
  }
  async function search() {
    const q = ui.q.value.trim(); if (!q) return; ui.results.textContent = ''; showError('');
    ui.search.disabled = true;
    try {
      const r = await geocode(q);
      if (!r.length) { ui.results.appendChild(h('p', 'gm-note', 'No place found. Try a city or a street name.')); return; }
      for (const x of r) { const b = h('button', 'gm-res', x.name); b.type = 'button'; b.onclick = () => { ui.results.textContent = ''; ui.q.value = x.name.split(',').slice(0, 2).join(','); pick(x.lat, x.lon, true); }; ui.results.appendChild(b); }
    } catch (e) { showError(e.message + '. Check your connection, then try again.', search); } finally { ui.search.disabled = false; }
  }
  function pick(la, lo, center) { state.pick = {lat: la, lon: lo}; ui.pickHint.hidden = true; ui.coords.textContent = fmtLL(la, lo); if (center) ui.map.pin(la, lo, true); else ui.map.paint(); }

  function build() {
    const p = window.n0ui.panel('n0-map', 'Map', 'grid'); panel = p; const b = p.body; b.classList.add('gm');
    b.appendChild(h('p', 'gm-lead', 'Pick a place and a size. Terrain, buildings, roads, water and green areas become scene objects you can edit.'));
    const row = h('div', 'gm-row'); ui.q = h('input', 'gm-in'); ui.q.type = 'search'; ui.q.placeholder = 'Search a place'; ui.q.setAttribute('aria-label', 'Search a place'); ui.q.enterKeyHint = 'search';
    ui.q.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') search(); }); ui.search = h('button', 'gm-btn', 'Search'); ui.search.type = 'button'; ui.search.onclick = search; row.append(ui.q, ui.search); b.appendChild(row);
    ui.results = h('div', 'gm-results'); b.appendChild(ui.results);
    const mapEl = h('div'); b.appendChild(mapEl); ui.map = miniMap(mapEl, {onPick: (la, lo) => pick(la, lo, false), getRadius: () => state.radius});
    ui.coords = h('div', 'gm-coords', 'Tap the map to place the pin.'); b.appendChild(ui.coords);
    ui.pickHint = h('p', 'gm-note gm-warn', 'Search or tap the map first.'); ui.pickHint.hidden = true; b.appendChild(ui.pickHint);
    const sz = h('div', 'gm-seg'); sz.setAttribute('role', 'group'); sz.setAttribute('aria-label', 'Size');
    const labels = {250: 'Small · 250 m', 500: 'Medium · 500 m', 1000: 'Large · 1 km'};
    for (const r of RADII) { const x = h('button', '', labels[r]); x.type = 'button'; x.setAttribute('aria-pressed', r === state.radius); x.onclick = () => { state.radius = r; sz.querySelectorAll('button').forEach(y => y.setAttribute('aria-pressed', y === x)); ui.map.paint(); }; sz.appendChild(x); }
    b.appendChild(sz); b.appendChild(h('p', 'gm-note', 'Radius around the pin. Large builds more and takes longer, and on a phone it can be slow.'));
    const act = h('div', 'gm-row'); ui.build = h('button', 'gm-btn gm-pri', 'Build map'); ui.build.type = 'button'; ui.build.onclick = buildHere; ui.sample = h('button', 'gm-btn', 'Try the sample'); ui.sample.type = 'button'; ui.sample.onclick = buildSample; act.append(ui.build, ui.sample); b.appendChild(act);
    ui.prog = h('div', 'gm-prog'); ui.prog.hidden = true; ui.prog.setAttribute('role', 'status'); ui.progLabel = h('span'); const tr = h('div', 'gm-track'); ui.bar = h('div', 'gm-bar'); tr.appendChild(ui.bar);
    ui.cancel = h('button', 'gm-btn', 'Cancel'); ui.cancel.type = 'button'; ui.cancel.onclick = () => { if (ac) ac.abort(); }; ui.prog.append(ui.progLabel, tr, ui.cancel); b.appendChild(ui.prog);
    ui.err = h('div', 'gm-err'); ui.err.hidden = true; ui.err.setAttribute('role', 'alert'); ui.errText = h('span'); ui.retry = h('button', 'gm-btn', 'Try again'); ui.retry.type = 'button'; ui.err.append(ui.errText, ui.retry); b.appendChild(ui.err);
    ui.done = h('div', 'gm-done'); ui.done.hidden = true; ui.doneText = h('p', 'gm-note'); ui.notes = h('p', 'gm-note'); const dr = h('div', 'gm-row'); ui.core = h('button', 'gm-btn gm-pri', 'Open in Core'); ui.core.type = 'button'; ui.core.onclick = openInCore; dr.appendChild(ui.core); ui.done.append(ui.doneText, ui.notes, dr); b.appendChild(ui.done);
    const cr = h('p', 'gm-credit'); cr.append(CREDIT + ' ', Object.assign(h('a', '', 'Licence and sources'), {href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener'})); b.appendChild(cr);
  }
  return {
    open() { if (!panel) build(); panel.open(); setTimeout(() => ui.map.paint(), 50); },
    get built() { return built; }, objects: () => S.objs.filter(o => o.meta && o.meta.geomap).map(o => o.name), named: () => S.objs.filter(o => /^Map · /.test(o.name)).length, buildSample, build: run, project,
  };
}
