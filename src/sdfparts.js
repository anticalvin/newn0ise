/* Direct manipulation for SDF shapes: click a part in the viewport to select it, drag its gizmo to move, turn or scale just that part.
   The recipe stays the source of truth; this only edits node.pos / rot / scale and tells the panel (src/sdfobj.js) something changed.
   While you drag, the mesh is re-baked at a coarse resolution so it follows the gizmo; letting go bakes at full detail. */
import { pickPart, compile, boundsOf, walkNodes } from './sdf/index.js';

export function createPartEditor(c) {
  const { THREE, TransformControls, camera, canvas, overlay, tc, controls, bump } = c;
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const ptc = new TransformControls(camera, canvas); ptc.setSize(0.7); ptc.setSpace('local');
  const helper = ptc.getHelper ? ptc.getHelper() : ptc; helper.traverse(n => { n.userData.noView = true; }); overlay.add(helper);
  const proxy = new THREE.Object3D(); proxy.name = 'sdf-part-proxy'; proxy.visible = true;
  const box = new THREE.Box3Helper(new THREE.Box3(new THREE.Vector3(-.1, -.1, -.1), new THREE.Vector3(.1, .1, .1)), 0xffffff); box.userData.noView = true;
  box.material.depthTest = false; box.material.transparent = true; box.material.opacity = 0.9; box.renderOrder = 999;
  let ctx = null;             // {o, getWork, getSel, setSel, changed, draft, final}
  let dragging = false, off = null, hiddenAll = false;

  const mOf = n => new THREE.Matrix4().compose(new THREE.Vector3(...(n.pos || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(n.rot || [0, 0, 0]).map(v => v * D2R), 'XYZ')), new THREE.Vector3(...(n.scale || [1, 1, 1])));
  const chain = (tree, path) => { const out = []; let n = tree; for (const i of path) { out.push(n); n = n.children[i]; } return { parents: out, node: n }; };
  const parentMatrix = (tree, path) => chain(tree, path).parents.reduce((m, n) => m.multiply(mOf(n)), new THREE.Matrix4());
  const nodeAt = (tree, path) => path.reduce((n, i) => n.children[i], tree);

  /* put the gizmo on the selected part, in the space the baked mesh lives in */
  function sync() {
    if (!ctx) return;
    const { o } = ctx; if (o.root && proxy.parent !== o.root) o.root.add(proxy);   // the mesh is rebuilt on every bake: follow it
    if (tc && tc.object && tc.object !== proxy) { tc.detach(); bump && bump(); }   // one set of handles at a time: the part's, not the whole shape's
    if (dragging) return;
    const work = ctx.getWork(), sel = ctx.getSel();
    let n; try { n = nodeAt(work.tree, sel); } catch (e) { return; }
    if (proxy.parent !== o.root) o.root.add(proxy);
    const W = parentMatrix(work.tree, sel).multiply(mOf(n));
    W.decompose(proxy.position, proxy.quaternion, proxy.scale); proxy.updateMatrixWorld(true);
    let b = null; try { const bare = { ...n }; delete bare.pos; delete bare.rot; delete bare.scale; delete bare.hidden; b = boundsOf({ sdf: 1, tree: bare }); } catch (e) { /* no bounds */ }
    if (b) { box.box.min.set(b[0], b[1], b[2]); box.box.max.set(b[3], b[4], b[5]); } else box.box.set(new THREE.Vector3(-.1, -.1, -.1), new THREE.Vector3(.1, .1, .1));
    if (box.parent !== proxy) proxy.add(box);
    box.visible = !hiddenAll && !(n.t === 'plane'); ptc.attach(proxy); helper.visible = !hiddenAll; bump && bump();
  }
  /* the gizmo moved: write it back into the node, relative to its parents */
  function applyDrag() {
    const work = ctx.getWork(), sel = ctx.getSel(); let n; try { n = nodeAt(work.tree, sel); } catch (e) { return; }
    proxy.updateMatrix();
    const L = parentMatrix(work.tree, sel).invert().multiply(proxy.matrix), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    L.decompose(p, q, s); const e = new THREE.Euler().setFromQuaternion(q, 'XYZ'), r3 = v => Math.round(v * 1000) / 1000;
    n.pos = [r3(p.x), r3(p.y), r3(p.z)];
    if (ptc.mode === 'rotate') n.rot = [Math.round(e.x * R2D * 10) / 10, Math.round(e.y * R2D * 10) / 10, Math.round(e.z * R2D * 10) / 10];
    if (ptc.mode === 'scale') { const k = v => Math.max(0.01, r3(v)); n.scale = [k(s.x), k(s.y), k(s.z)]; }
    ctx.draft();
  }
  ptc.addEventListener('dragging-changed', e => {
    dragging = !!e.value; controls.enabled = !e.value;
    if (e.value) off = null; else { ctx && ctx.final(); setTimeout(sync, 0); }
  });
  ptc.addEventListener('objectChange', () => { if (dragging && ctx) applyDrag(); });

  /* click a part: sphere-trace the shape in its own space, select the leaf nearest the hit */
  let downAt = null;
  const down = e => { if (ctx && tc && tc.object) { tc.detach(); bump && bump(); } downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; };
  const up = e => {
    if (!ctx || !downAt) return; const d = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y), dt = performance.now() - downAt.t; downAt = null;
    if (d > 6 || dt > 500 || ptc.dragging || e.button > 0) return;
    if (!ctx.o.root || !ctx.o.vis) return;
    const r = canvas.getBoundingClientRect(), ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1)), camera);
    ctx.o.root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(ctx.o.root.matrixWorld).invert();
    const o = ray.ray.origin.clone().applyMatrix4(inv), far = ray.ray.origin.clone().add(ray.ray.direction).applyMatrix4(inv), dir = far.sub(o), len = dir.length(); dir.divideScalar(len);
    let hit = null; try { hit = pickPart(ctx.getWork(), compile, [o.x, o.y, o.z], [dir.x, dir.y, dir.z], 60); } catch (err) { hit = null; }
    if (!hit) return;                       // empty space: let the scene deselect as usual
    window.__sdfPartPick = e.timeStamp;   // the scene's own click handler skips this event (it must not be swallowed: the orbit controls need to see it end)
    ctx.setSel(hit.path); sync();
  };
  canvas.addEventListener('pointerdown', down, true); canvas.addEventListener('pointerup', up, true);

  const api = {
    get active() { return !!ctx; }, get gizmo() { return ptc; }, proxy, sync,
    /* start editing parts of SDF object o. io: {getWork, getSel, setSel, changed(), draft(), final()} */
    attach(o, io) { ctx = { o, io, ...io }; tc && tc.detach(); ptc.setMode('translate'); sync(); },
    detach(restore, io) { if (!ctx || (io && ctx.io !== io)) return; const o = ctx.o; ctx = null; ptc.detach(); if (proxy.parent) proxy.parent.remove(proxy); helper.visible = false; controls.enabled = true; if (restore && o && tc && c.gizmoMode && c.gizmoMode()) { try { tc.attach(o.holder); tc.setMode(c.gizmoMode()); } catch (e) { /* object gone */ } } bump && bump(); },
    setHidden(on) { hiddenAll = !!on; helper.visible = !on && !!ctx; box.visible = !on; bump && bump(); },
    mode(m) { ptc.setMode(m); bump && bump(); },
    get object() { return ctx && ctx.o; }, get wholeGizmoOn() { return !!(tc && tc.object); },
  };
  return api;
}
export { walkNodes };
