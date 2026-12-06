/* SDF objects in the 3D scene: a model that keeps its recipe (smooth-blended primitives) and is baked to an ordinary three.js mesh.
   It is a FORM object (src/formobj.js) whose generator reads the recipe from `data`, so it gets in-place regeneration, undo, project save/open,
   looks, physics and GLB extras for free. The panel edits the recipe: a node list, per-node controls, and a live sphere-traced preview
   (src/sdfpreview.js) while a slider moves; the mesh is baked when the edit settles (about a fifth of a second after the last change). */
import { normalize, PRIMS, OPS, LIMITS, STARTER } from './sdf/index.js';
import { sdfPreview } from './sdfpreview.js';

export const SDF_ID = 'n0ise.sdf-shape';
export const SDF_CODE = `export default function create({ geometry, data }) {
  const recipe = JSON.parse(new TextDecoder().decode(data));
  geometry.sdf(recipe);
  return geometry;
}`;
export { STARTER };
const toB64 = o => { const u = new TextEncoder().encode(JSON.stringify(o)); let s = ''; for (const c of u) s += String.fromCharCode(c); return btoa(s); };
const fromB64 = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0))));
export const isSdf = o => !!(o && o.meta && o.meta.form && o.meta.form.recipe && o.meta.form.recipe.id === SDF_ID);
export const recipeOf = o => fromB64(o.meta.form.recipe.data);
export const matsOf = rec => { const m = {}; (rec.materials || []).forEach(x => { m[x.name] = { color: x.color, roughness: x.rough != null ? x.rough : 0.55, metalness: x.metal || 0 }; }); return m; };
export const recipeFor = (sd, name) => ({ id: SDF_ID, name: name || 'SDF shape', version: '1.0.0', author: 'me', licence: 'CC0-1.0', code: SDF_CODE, schema: [], params: {}, seed: 1, animated: false, data: toB64(sd), mats: matsOf(sd), mat: null });

/* node paths: [] is the root, [0,2] is the third child of the first child */
const at = (t, p) => p.reduce((n, i) => n.children[i], t);
const NAMES = { sphere: 'Sphere', box: 'Box', roundbox: 'Rounded box', capsule: 'Capsule', cylinder: 'Cylinder', cone: 'Cone', torus: 'Torus', plane: 'Plane', union: 'Union', subtract: 'Subtract', intersect: 'Intersect' };
const DEF = { sphere: { r: 0.3 }, box: { size: [0.5, 0.5, 0.5] }, roundbox: { size: [0.5, 0.5, 0.5], r: 0.1 }, capsule: { h: 0.5, r: 0.15 }, cylinder: { r: 0.25, h: 0.6 }, cone: { r: 0.3, h: 0.6 }, torus: { R: 0.3, r: 0.1 }, plane: { n: [0, 1, 0], d: 0 } };
const FIELDS = { sphere: [['r', 'Radius', 0.02, 2, 0.01]], box: [['size', 'Size', 0.02, 3, 0.01, 3]], roundbox: [['size', 'Size', 0.04, 3, 0.01, 3], ['r', 'Corner', 0, 0.5, 0.01]], capsule: [['h', 'Length', 0, 3, 0.01], ['r', 'Radius', 0.02, 1, 0.01]], cylinder: [['r', 'Radius', 0.02, 2, 0.01], ['h', 'Height', 0.02, 3, 0.01]], cone: [['r', 'Radius', 0.02, 2, 0.01], ['h', 'Height', 0.02, 3, 0.01]], torus: [['R', 'Ring', 0.05, 2, 0.01], ['r', 'Tube', 0.01, 1, 0.01]], plane: [['d', 'Height', -2, 2, 0.01]] };

export function createSdfObjects(c) {
  const { F, el, btn, sec, sliderRow, chipRow, toast, selectObj, parts, getS } = c;
  const X = { parts };
  /* add a new SDF object (a recipe, or the starter) */
  X.make = async (rec, { name, pos } = {}) => {
    let sd; try { sd = normalize(rec || STARTER); } catch (e) { toast('That SDF recipe isn’t valid: ' + e.message, 5000); return null; }
    const o = await F.make(recipeFor(sd, name), { origin: 'local', name: name || 'SDF shape', pos });
    if (o && selectObj) selectObj(o.id);
    return o;
  };
  /* replace the recipe of an existing SDF object (bakes in place, keeps id, transform, looks, physics) */
  X.setRecipe = async (o, rec, { push = true } = {}) => {
    const sd = normalize(rec), f = o.meta.form;
    if (sd.materials) f.recipe.mats = { ...matsOf(sd), ...f.recipe.mats };
    return F.regen(o, { data: toB64(sd) }, { push });
  };
  X.isSdf = isSdf; X.recipeOf = recipeOf;
  X.panel = (parent, o) => {
    const s = sec(parent, 'SDF shape', 'blend and bake');
    let work; try { work = recipeOf(o); } catch (e) { s.appendChild(el('div', 'note', 'This shape’s recipe can’t be read.')); return s; }
    let sel = [], lock = true, bakeT = 0, busy = false;
    const pv = sdfPreview(); pv.mount(s);
    const info = el('div', 'note'); s.appendChild(info);
    const listEl = el('div', 'olist'); listEl.style.margin = '4px 0 8px'; s.appendChild(listEl);
    const editEl = el('div'); s.appendChild(editEl);
    const addEl = el('div', 'chips'); s.appendChild(addEl);
    const setEl = el('div'); s.appendChild(setEl);
    const count = n => 1 + (n.children ? n.children.reduce((a, k) => a + count(k), 0) : 0);
    const preview = () => { try { if (count(work.tree) > 150) throw new Error('Too detailed for the live preview (' + count(work.tree) + ' parts). The baked shape is shown instead.'); pv.set(work); info.textContent = count(work.tree) + ' of ' + LIMITS.nodes + ' nodes · ' + (work.res || 48) + ' detail'; } catch (e) { info.textContent = e.message; } };
    const bake = () => { clearTimeout(bakeT); bakeT = setTimeout(async () => { if (busy) { bake(); return; } busy = true; try { await X.setRecipe(o, work); } catch (e) { toast('Couldn’t bake: ' + (e.message || e), 5000); } busy = false; }, 220); };
    const changed = (rebuild) => { preview(); bake(); if (rebuild) { renderList(); renderEdit(); } if (parts && parts.object === o) parts.sync(); };
    const selected = () => { try { return at(work.tree, sel); } catch (e) { sel = []; return work.tree; } };

    function renderList() {
      listEl.innerHTML = '';
      const row = (n, path, depth) => {
        const b = el('button', 'btn' + (JSON.stringify(path) === JSON.stringify(sel) ? ' pri' : ''), '');
        b.style.cssText = 'display:block;width:100%;text-align:left;min-height:44px;padding-left:' + (10 + depth * 16) + 'px;opacity:' + (n.hidden ? 0.45 : 1);
        b.textContent = (n.name || NAMES[n.t]) + (n.children ? ' · ' + (n.k ? 'blend ' + n.k.toFixed(2) : 'hard') : '') + (n.hidden ? ' (hidden)' : '');
        b.addEventListener('click', () => { sel = path; renderList(); renderEdit(); });
        listEl.appendChild(b);
        if (n.children) n.children.forEach((k, i) => row(k, path.concat(i), depth + 1));
      };
      row(work.tree, [], 0);
    }
    const slider = (parentEl, label, get, set, min, max, step) => sliderRow(parentEl, label, get, v => { set(v); changed(false); }, min, max, step);
    function renderEdit() {
      editEl.innerHTML = ''; const n = selected(), isRoot = sel.length === 0;
      const box = sec(editEl, NAMES[n.t], n.children ? n.children.length + ' parts' : '');
      if (n.children) {
        chipRow(box, OPS.map(k => [k, NAMES[k]]), v => n.t === v, v => { n.t = v; changed(true); });
        slider(box, 'Blend', () => n.k || 0, v => { n.k = Math.max(0, v); }, 0, 1.2, 0.01);
      } else (FIELDS[n.t] || []).forEach(([k, label, lo, hi, st, vec]) => {
        if (vec) ['X', 'Y', 'Z'].forEach((a, i) => slider(box, label + ' ' + a, () => n[k][i], v => { n[k][i] = v; }, lo, hi, st));
        else slider(box, label, () => n[k], v => { n[k] = v; }, lo, hi, st);
      });
      const xf = sec(editEl, 'Place', '');
      ['X', 'Y', 'Z'].forEach((a, i) => slider(xf, 'Move ' + a, () => (n.pos || [0, 0, 0])[i], v => { n.pos = n.pos || [0, 0, 0]; n.pos[i] = v; }, -3, 3, 0.01));
      ['X', 'Y', 'Z'].forEach((a, i) => slider(xf, 'Turn ' + a, () => (n.rot || [0, 0, 0])[i], v => { n.rot = n.rot || [0, 0, 0]; n.rot[i] = v; }, -180, 180, 1));
      const sc = n.scale || [1, 1, 1];
      chipRow(xf, [['lock', 'Lock proportions']], () => lock, () => { lock = !lock; renderEdit(); });
      if (lock) slider(xf, 'Scale', () => sc[0], v => { n.scale = [v, v, v]; }, 0.1, 4, 0.01);
      else ['X', 'Y', 'Z'].forEach((a, i) => slider(xf, 'Scale ' + a, () => (n.scale || [1, 1, 1])[i], v => { n.scale = n.scale || [1, 1, 1]; n.scale[i] = v; }, 0.1, 4, 0.01));
      const md = sec(editEl, 'Shape tools', '');
      chipRow(md, ['x', 'y', 'z'].map(a => [a, 'Mirror ' + a.toUpperCase()]), v => (n.mirror || '').includes(v), v => { const m = new Set((n.mirror || '').split('')); m.has(v) ? m.delete(v) : m.add(v); n.mirror = [...m].sort().join('') || undefined; changed(false); });
      slider(md, 'Hollow', () => n.shell || 0, v => { n.shell = v > 0.002 ? v : undefined; }, 0, 0.5, 0.005);
      slider(md, 'Twist', () => n.twist || 0, v => { n.twist = Math.abs(v) > 0.5 ? v : undefined; }, -360, 360, 1);
      slider(md, 'Bend', () => n.bend || 0, v => { n.bend = Math.abs(v) > 0.5 ? v : undefined; }, -180, 180, 1);
      slider(md, 'Roughness', () => (n.noise ? n.noise.amp : 0), v => { n.noise = v > 0.001 ? { amp: v, freq: n.noise ? n.noise.freq : 5, seed: n.noise ? n.noise.seed : 1 } : undefined; }, 0, 0.15, 0.002);
      if (n.noise) slider(md, 'Roughness size', () => n.noise.freq, v => { n.noise.freq = v; }, 1, 30, 0.5);
      const mats = work.materials || [{ name: 'surface', color: '#b9b4ac' }];
      if (mats.length > 1 || n.mat) chipRow(md, mats.map((m, i) => [String(i), m.name]), v => (n.mat || 0) === +v, v => { n.mat = +v; changed(false); });
      if (parts && parts.object === o) parts.sync();
      const act = el('div', 'chips');
      act.append(
        btn(n.hidden ? 'Show' : 'Hide', '', () => { n.hidden = n.hidden ? undefined : true; changed(true); }),
        btn('Duplicate', '', () => { if (isRoot) return; const p = at(work.tree, sel.slice(0, -1)); const cp = JSON.parse(JSON.stringify(n)); if (cp.pos) cp.pos = cp.pos.map((v, i) => i === 0 ? v + 0.15 : v); p.children.splice(sel[sel.length - 1] + 1, 0, cp); sel = sel.slice(0, -1).concat(sel[sel.length - 1] + 1); changed(true); }),
        btn('Move up', '', () => { if (isRoot) return; const p = at(work.tree, sel.slice(0, -1)), i = sel[sel.length - 1]; if (i > 0) { [p.children[i - 1], p.children[i]] = [p.children[i], p.children[i - 1]]; sel = sel.slice(0, -1).concat(i - 1); changed(true); } }),
        btn('Move down', '', () => { if (isRoot) return; const p = at(work.tree, sel.slice(0, -1)), i = sel[sel.length - 1]; if (i < p.children.length - 1) { [p.children[i + 1], p.children[i]] = [p.children[i], p.children[i + 1]]; sel = sel.slice(0, -1).concat(i + 1); changed(true); } }),
        btn('Delete', '', () => {
          if (isRoot) { toast('The first node can’t be deleted. Add shapes to it instead.'); return; }
          const p = at(work.tree, sel.slice(0, -1)); p.children.splice(sel[sel.length - 1], 1);
          if (!p.children.length && sel.length > 1) { const gp = at(work.tree, sel.slice(0, -2)); gp.children.splice(sel[sel.length - 2], 1); sel = sel.slice(0, -2); } else sel = sel.slice(0, -1);
          changed(true);
        }));
      editEl.appendChild(act);
    }
    /* add a shape: into the selected operation, or by wrapping the selected node in a new one */
    let addOp = 'union';
    chipRow(s, OPS.map(k => [k, NAMES[k]]), v => addOp === v, v => { addOp = v; });
    PRIMS.forEach(k => addEl.appendChild(btn('+ ' + NAMES[k], '', () => {
      if (count(work.tree) >= LIMITS.nodes) { toast('That’s the most nodes a shape can have (' + LIMITS.nodes + ').'); return; }
      const cur = selected(), nn = { t: k, ...JSON.parse(JSON.stringify(DEF[k])), pos: [0, k === 'plane' ? 0 : 0.4, 0] }; if (!cur.children && cur.pos && k !== 'plane') { const w = Math.max(...(cur.size || [(cur.r || 0.3) * 2, 0, 0]), (cur.r || 0) * 2, 0.2); nn.pos = [cur.pos[0] + w * 0.5 + 0.25, cur.pos[1], cur.pos[2]]; }
      if (cur.children && cur.t === addOp) { cur.children.push(nn); sel = sel.concat(cur.children.length - 1); }
      else { const wrap = { t: addOp, k: addOp === 'union' ? 0.2 : 0.05, children: [JSON.parse(JSON.stringify(cur)), nn] }; if (sel.length === 0) { work.tree = wrap; sel = [1]; } else { const p = at(work.tree, sel.slice(0, -1)); p.children[sel[sel.length - 1]] = wrap; sel = sel.concat(1); } }
      changed(true);
    })));
    sliderRow(setEl, 'Detail', () => work.res || 48, v => { work.res = Math.round(v); changed(false); }, LIMITS.minRes, 128, 1);
    sliderRow(setEl, 'Crease angle', () => work.crease == null ? 40 : work.crease, v => { work.crease = Math.round(v); changed(false); }, 0, 180, 1);
    chipRow(setEl, [['x', 'Sharp edges'], ['y', 'Smooth surface']], v => (v === 'x') === ((work.crease == null ? 40 : work.crease) < 180), v => { work.crease = v === 'x' ? 40 : 180; changed(false); });
    setEl.appendChild(el('div', 'note', 'Edits show live in the preview, then the mesh is baked a moment after you stop. The recipe is saved with the project, so you can keep editing later. Sharp edges are kept as creases; smooth surface blends the normals.'));
    /* ---- edit parts right in the viewport: click a part, drag its gizmo; Delete, D and H act on the selected part ---- */
    if (parts) {
      let partsOn = true, draftT = 0, lastDraft = 0, drafting = false;
      const draftBake = async () => { if (drafting) return; drafting = true; try { await X.setRecipe(o, { ...work, res: Math.min(work.res || 48, 26) }, { push: false }); } catch (e) { /* the final bake reports errors */ } drafting = false; parts.sync(); };
      const io = {
        getWork: () => work, getSel: () => sel,
        setSel: pth => { sel = pth; renderList(); renderEdit(); },
        draft: () => { preview(); const now = performance.now(); clearTimeout(draftT); if (now - lastDraft > 110) { lastDraft = now; draftBake(); } else draftT = setTimeout(() => { lastDraft = performance.now(); draftBake(); }, 110); },
        final: () => { clearTimeout(draftT); clearTimeout(bakeT); changed(true); }
      };
      const bar = el('div', 'chips');
      const modeChips = () => { bar.innerHTML = ''; chipRow(bar, [['parts', 'Edit parts in the scene'], ['whole', 'Move whole shape']], v => (v === 'parts') === partsOn, v => { partsOn = v === 'parts'; if (partsOn) parts.attach(o, io); else parts.detach(true, io); modeChips(); }); };
      s.insertBefore(bar, listEl); modeChips();
      s.insertBefore(el('div', 'note', 'Tap a part in the scene to pick it. Drag the arrows to move it; the Rotate and Scale buttons below change what the handles do. Delete removes it, D copies it, H hides it.'), listEl);
      parts.attach(o, io);
      let lastG = null;
      const iv = setInterval(() => {
        if (!s.isConnected) { clearInterval(iv); removeEventListener('keydown', key, true); parts.detach(true, io); return; }
        if (parts.object !== o) { if (partsOn && !parts.object) parts.attach(o, io); else return; }
        if (partsOn) { const g = getS && getS().gizmo; if (g !== lastG) { lastG = g; if (g === 'translate' || g === 'rotate' || g === 'scale') parts.mode(g); } if (parts.object === o) parts.sync(); }
      }, 160);
      const key = e => {
        if (!s.isConnected || !partsOn || e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
        const mod = e.metaKey || e.ctrlKey; let did = true;
        if ((e.key === 'Delete' || e.key === 'Backspace') && sel.length) { const pth = sel.slice(0, -1), i = sel[sel.length - 1], pn = at(work.tree, pth); pn.children.splice(i, 1); if (!pn.children.length && pth.length) { const gp = at(work.tree, pth.slice(0, -1)); gp.children.splice(pth[pth.length - 1], 1); sel = pth.slice(0, -1); } else sel = pth; }
        else if (e.key === 'Escape' && sel.length) sel = [];
        else if ((e.key === 'd' || e.key === 'D') && sel.length) { const pn = at(work.tree, sel.slice(0, -1)), i = sel[sel.length - 1], cp = JSON.parse(JSON.stringify(pn.children[i])); cp.pos = (cp.pos || [0, 0, 0]).map((v, k) => k === 0 ? v + 0.15 : v); pn.children.splice(i + 1, 0, cp); sel = sel.slice(0, -1).concat(i + 1); }
        else if ((e.key === 'h' || e.key === 'H') && !mod && sel.length) { const n = selected(); n.hidden = n.hidden ? undefined : true; }
        else did = false;
        if (did) { e.preventDefault(); e.stopImmediatePropagation(); changed(true); parts.sync(); }
      };
      addEventListener('keydown', key, true);
    }
    renderList(); renderEdit(); preview();
    return s;
  };
  return X;
}
