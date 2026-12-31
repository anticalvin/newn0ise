// 3D side of the shared asset: a stone panel object whose height you drag while the Rust displacement kernel (in a worker) reshapes it.
// The object is an ordinary 3D object (orbit, move, looks all work); its `meta.shared` holds the source id and the published revision.
// "Publish update" writes a new revision to the registry (registry.js); Core and Studio compare their own copy against it.
import { PANEL, heightMap, panelMesh } from './panel.js';
import { createDisplacer } from './displace.js';
import * as reg from './registry.js';

export function createShared(c) {
  const { THREE, registerObject, el, btn, sec, sliderRow, toast, bump, selectObj, refreshInspector, objById, getS } = c;
  const X = { displacer: createDisplacer(), maps: new Map(), base: panelMesh(), perf: [] };
  const mapFor = seed => { if (!X.maps.has(seed)) X.maps.set(seed, heightMap(seed, PANEL.mapN)); return X.maps.get(seed); };
  const albedo = seed => { // the stone colour map: the height map tinted warm grey, with a little grain. It is what carries across as a texture.
    const n = PANEL.mapN, m = mapFor(seed), cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'), im = g.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const t = m[i], k = 0.34 + 0.5 * Math.pow(t, 0.8), grain = ((i * 2654435761 >>> 0) % 255) / 255 * 0.06; im.data[i * 4] = Math.min(255, (k + grain) * 236); im.data[i * 4 + 1] = Math.min(255, (k + grain) * 228); im.data[i * 4 + 2] = Math.min(255, (k + grain) * 214); im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0); return cv;
  };
  const inputs = seed => ({ ...X.base, map: mapFor(seed), w: PANEL.mapN, h: PANEL.mapN });
  const apply = (o, r) => { const g = o.root.geometry; g.attributes.position.array.set(r.pos); g.attributes.normal.array.set(r.nor); g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; g.computeBoundingSphere(); g.computeBoundingBox(); bump(); };

  /** Reshape one panel to `height` metres. A newer call makes this one stale; stale results are dropped, never applied. */
  X.setHeight = async (o, height) => {
    const s = o.meta.shared; s.params.height = height; const t0 = performance.now();
    const r = await X.displacer.run(inputs(s.params.seed), height);
    if (r.stale) return { stale: true };
    if (s.params.height !== height) return { stale: true };
    apply(o, r); s.perf = { via: r.via, ms: +(performance.now() - t0).toFixed(1), computeMs: +(X.displacer.last.computeMs || 0).toFixed(1) }; X.perf.push(s.perf);
    if (s.onChange) s.onChange(); return { via: r.via, ms: s.perf.ms };
  };

  /** Make a panel. `rec` (a registry record) reopens an existing source with its id, revision and parameters. */
  X.add = async ({ rec = null, height, seed } = {}) => {
    const params = rec ? { ...rec.params } : { height: height != null ? height : PANEL.heightDefault, seed: seed != null ? seed : PANEL.seedDefault };
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(X.base.pos.length), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(X.base.pos.length), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(X.base.uv.slice(), 2)); geo.setIndex(new THREE.BufferAttribute(X.base.idx.slice(), 1));
    const tex = new THREE.CanvasTexture(albedo(params.seed)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const mat = new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, roughness: 0.88, metalness: 0 }), mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true;
    const id = rec ? rec.id : reg.newId(PANEL.kind);
    const o = registerObject(rec ? rec.name : 'Stone panel', mesh, 'shared', { fit: false, meta: { noAuto: true, shared: { id, kind: PANEL.kind, params, published: rec ? { rev: rec.rev, height: params.height, seed: params.seed } : null, perf: null } } });
    await X.setHeight(o, params.height); getS().needFrame = true; selectObj(o.id); refreshInspector(); return o;
  };

  const dirty = s => !s.published || s.published.height !== s.params.height || s.published.seed !== s.params.seed;
  /** Write the current panel as the next revision (only when something changed since the last one). */
  X.publish = async (o, { force = false } = {}) => {
    const s = o.meta.shared; if (!force && !dirty(s)) return null;
    const g = o.root.geometry, snap = reg.encodeSnapshot({ pos: g.attributes.position.array, nor: g.attributes.normal.array, uv: g.attributes.uv.array, idx: g.index.array, name: o.name, id: s.id, material: { color: '#ffffff', roughness: 0.88, metalness: 0, map: albedo(s.params.seed).toDataURL('image/jpeg', 0.86), mapFlipY: true } });
    const rec = await reg.publish({ id: s.id, name: o.name, kind: s.kind, params: { ...s.params }, snapshot: snap, expect: s.published ? s.published.rev : undefined });
    s.published = { rev: rec.rev, height: s.params.height, seed: s.params.seed }; refreshInspector(true); return rec;
  };
  X.record = async o => (await X.publish(o)) || (await reg.read(o.meta.shared.id));

  X.panel = (parent, o) => {
    const s = o.meta.shared, box = sec(parent, 'Shared asset', s.id), state = el('div', 'note');
    const paint = () => { const p = s.published; state.textContent = (p ? 'Revision ' + p.rev + (dirty(s) ? ', with unpublished changes.' : ', published.') : 'Not published yet.') + (s.perf ? ' Last reshape ' + s.perf.ms + ' ms (' + (s.perf.via === 'worker' ? 'Rust worker' : 'JavaScript') + ').' : ''); };
    sliderRow(box, 'Height', () => s.params.height, v => { X.setHeight(o, v); }, 0, PANEL.heightMax, 0.005, v => (v * 100).toFixed(1) + ' cm');
    s.onChange = paint; paint(); box.appendChild(state);
    const row = el('div', 'chips');
    row.append(btn('Publish update', 'pri', async () => { try { const r = await X.publish(o); toast(r ? 'Published revision ' + r.rev + '. Core and Studio can update.' : 'Nothing changed since the last revision.'); paint(); } catch (e) { toast('Could not publish: ' + e.message, 5000); } }),
      btn('Use in Core', '', async () => { try { await X.publish(o); location.href = 'core.html?start=blank#asset=' + s.id; } catch (e) { toast('Could not hand it to Core: ' + e.message, 5000); } }),
      btn('Send to Studio', '', async () => { try { const r = await c.sendToStudio(o); toast('Sending to Studio…'); location.href = 'studio-app.html#from=3d'; void r; } catch (e) { toast(String(e.message || e), 5000); } }));
    box.appendChild(row);
    for (const n of reg.NOTES[s.kind] || []) box.appendChild(el('div', 'note', 'Not carried over: ' + n));
    if (X.displacer.error) box.appendChild(el('div', 'note', 'The Rust worker is off (' + X.displacer.error + ') so the height runs in JavaScript instead.'));
  };

  /** Hash: #asset=new makes a panel, #asset=<id> reopens a source from the registry. */
  X.boot = async () => {
    const m = /[#&]asset=([\w-]+)/.exec(location.hash); if (!m) return;
    history.replaceState(null, '', location.pathname + location.search);
    if (m[1] === 'new') { await X.add(); return; }
    const rec = await reg.read(m[1]);
    if (!rec) { toast('That asset is not in this browser. It was made somewhere else, or was removed.', 6000); return; }
    await X.add({ rec });
  };
  return X;
}
