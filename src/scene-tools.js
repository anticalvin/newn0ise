/* Scene tools for the 3D page: flat (orthographic looking) views, picking several objects to line up, space or stack them, showing one object alone, and measuring. */
export function createSceneTools({THREE, S, camera, controls, canvas, overlay, objById, holderBox, frameObj, frameAll, bump, toast, uPush, renderObjList, btn, el, host, draw, inspection}) {
  const picked = new Set(); let flat = 0, tape = null;
  const live = () => { for (const id of [...picked]) if (!objById(id)) picked.delete(id); return [...picked].map(objById); };

  /* a very long lens from far away: lines stay parallel to within a hair, and every tool that uses the camera keeps working */
  function lens(fov) { const k = Math.tan(camera.fov * Math.PI / 360) / Math.tan(fov * Math.PI / 360), d = camera.position.clone().sub(controls.target).multiplyScalar(k); camera.fov = fov; camera.position.copy(controls.target).add(d); depth(); }
  function depth() { const d = camera.position.distanceTo(controls.target); if (flat) { camera.near = Math.max(.05, d * .5); camera.far = d * 1.5 + 400; } else { camera.near = Math.max(.01, d / 200); camera.far = Math.max(200, d * 60); } camera.updateProjectionMatrix(); }
  controls.addEventListener('change', () => { if (flat && Math.abs(camera.fov - 2) < .01) depth(); });
  function setFlat(on) { on = !!on; if (on === !!flat) return on; if (on) { flat = camera.fov; lens(2); } else { const f = Math.abs(camera.fov - 2) < .01 ? flat : camera.fov; flat = 0; lens(f); } controls.update(); bump(); return on; }

  /* line up, space and stack: works on the picked objects; the first one picked stays where it is */
  function arrange(kind, axis = 'x', gap = null) {
    const l = live(); if (l.length < 2) { toast('Pick at least two objects in the list first.', 3000); return false; }
    const B = l.map(o => { o.holder.updateWorldMatrix(true, true); return holderBox(o.holder); }), put = (i, ax, v) => { const o = l[i].holder, w = o.getWorldPosition(new THREE.Vector3()); w[ax] += v; o.position.copy(o.parent ? o.parent.worldToLocal(w) : w); o.updateMatrixWorld(true); }, mid = (b, a) => (b.min[a] + b.max[a]) / 2;
    if (kind === 'low' || kind === 'middle' || kind === 'high') { const at = b => kind === 'low' ? b.min[axis] : kind === 'high' ? b.max[axis] : mid(b, axis); l.forEach((_, i) => i && put(i, axis, at(B[0]) - at(B[i]))); }
    else if (kind === 'space' || kind === 'row') { const r = l.map((_, i) => i).sort((a, b) => mid(B[a], axis) - mid(B[b], axis)), size = i => B[i].max[axis] - B[i].min[axis], from = B[r[0]].min[axis], room = B[r[r.length - 1]].max[axis] - from, g = kind === 'row' ? gap ?? 0 : (room - r.reduce((a, i) => a + size(i), 0)) / (r.length - 1); let at = from; for (const i of r) { put(i, axis, at - B[i].min[axis]); at += size(i) + g; } }
    else if (kind === 'stack') { let top = B[0].max.y; l.forEach((_, i) => { if (!i) return; put(i, 'x', mid(B[0], 'x') - mid(B[i], 'x')); put(i, 'z', mid(B[0], 'z') - mid(B[i], 'z')); put(i, 'y', top - B[i].min.y); top += B[i].max.y - B[i].min.y; }); }
    else if (kind === 'grid' || kind === 'ring') { const w = Math.max(...B.map(b => Math.max(b.max.x - b.min.x, b.max.z - b.min.z))) * 1.25, n = l.length, c = Math.ceil(Math.sqrt(n)), R = Math.max(w, w * n / (2 * Math.PI)), cx = mid(B[0], 'x'), cz = mid(B[0], 'z'); l.forEach((_, i) => { const a = i / n * Math.PI * 2, x = kind === 'grid' ? cx + i % c * w : cx - R + Math.cos(a) * R, z = kind === 'grid' ? cz + Math.floor(i / c) * w : cz + Math.sin(a) * R; put(i, 'x', x - mid(B[i], 'x')); put(i, 'z', z - mid(B[i], 'z')); }); }
    else return false; bump(); uPush && uPush(); return true;
  }

  /* Solo is an inspection view. It does not change eyes, save data or model exports. */
  function isolate(o) {
    if(inspection.object){inspection.clearObject();refresh();renderObjList();bump();toast(inspection.part?'Object solo ended. Part inspection remains.':'Scene inspection ended.');return false;}
    if(!o||!inspection.objectVisible(o)){toast('Select a visible object first.',2200);return false;}
    inspection.solo(o);frameObj(o);refresh();renderObjList();bump();
    toast('Inspecting '+o.name+' only. Project and model exports keep the full scene.',4200);return true;
  }

  /* tape: tap two points on any surface */
  const say = m => m >= 1 ? m.toFixed(3) + ' m' : m >= .01 ? (m * 100).toFixed(1) + ' cm' : (m * 1000).toFixed(2) + ' mm';
  function measure() {
    if (tape) { tape.stop(); return false; } const pts = [], ray = new THREE.Raycaster(), geo = new THREE.BufferGeometry(), line = new THREE.Line(geo, new THREE.LineBasicMaterial({color: 0xffb27a, depthTest: false})), dots = new THREE.Points(geo, new THREE.PointsMaterial({color: 0xffb27a, size: 10, sizeAttenuation: false, depthTest: false})), tag = el('div', 'tape', 'Tap two points'); line.frustumCulled = dots.frustumCulled = false; line.renderOrder = dots.renderOrder = 20; tag.setAttribute('role', 'status'); host.append(tag); overlay.add(line, dots); let down = null;
    const show = () => { geo.setFromPoints(pts); if (pts.length === 2) { const d = pts[1].clone().sub(pts[0]); tag.textContent = `${say(d.length())}   ·   across ${say(Math.hypot(d.x, d.z))}   ·   up ${say(Math.abs(d.y))}`; } else tag.textContent = pts.length ? 'Tap the second point' : 'Tap two points'; bump(); };
   
    const pd = e => { down = [e.clientX, e.clientY]; }, pu = e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; down = null; const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera); const h = ray.intersectObjects(inspection.pickables(S.objs), false)[0]; e.stopImmediatePropagation(); if (!h) { toast('Tap on an object.', 1600); return; } if (pts.length > 1) pts.length = 0; pts.push(h.point.clone()); show(); };
    canvas.addEventListener('pointerdown', pd, true); canvas.addEventListener('pointerup', pu, true); tape = {get points() { return pts.map(p => p.toArray()); }, get text() { return tag.textContent; }, stop() { canvas.removeEventListener('pointerdown', pd, true); canvas.removeEventListener('pointerup', pu, true); overlay.remove(line, dots); geo.dispose(); line.material.dispose(); dots.material.dispose(); tag.remove(); tape = null; bump(); }}; show(); return true;
  }

  /* the block under the object list */
  function panel(parent) {
    const box = el('div', 'arrange'), row = () => { const r = el('div', 'row2 wrapbtns'); box.append(r); return r; }, note = el('div', 'note', ''); let axis = 'x';
    const top = row(), more = el('div', 'arrange-more'); const b1 = btn('Pick several', '', () => { S.picking = !S.picking; if (!S.picking) picked.clear(); refresh(); renderObjList(); }), b2 = btn('Inspect only this', '', () => { isolate(objById(S.sel)); refresh(); }), b3 = btn('Measure', '', () => { measure(); refresh(); }); top.append(btn('Draw a shape', '', () => draw && draw()), b1, b2, b3);
    box.append(el('div','note','Solo is a temporary view. Scene/Selected GLB and project saves keep authored visibility; Inspection GLB exports the inspected subset.'));
    more.append(note); const ax = el('div', 'row2 wrapbtns'); ax.setAttribute('role', 'group'); ax.setAttribute('aria-label', 'Direction'); const axb = [['x', 'Left, right'], ['y', 'Up, down'], ['z', 'Front, back']].map(([k, t]) => { const b = btn(t, '', () => { axis = k; refresh(); }); b.dataset.k = k; ax.append(b); return b; }); more.append(ax);
    const acts = el('div', 'row2 wrapbtns'); for (const [k, t] of [['low', 'Line up start'], ['middle', 'Line up middle'], ['high', 'Line up end'], ['space', 'Space evenly'], ['row', 'Side by side'], ['stack', 'Stack'], ['grid', 'Grid'], ['ring', 'Ring']]) acts.append(btn(t, '', () => arrange(k, axis))); more.append(acts); box.append(more);
    refresh = () => { b1.setAttribute('aria-pressed', !!S.picking); b2.textContent = inspection.object ? 'End solo view' : 'Inspect only this'; b2.setAttribute('aria-pressed', !!inspection.object); b3.setAttribute('aria-pressed', !!tape); more.hidden = !S.picking; const n = live().length; note.textContent = n ? `${n} picked. The first one stays where it is.` : 'Tick objects in the list above.'; axb.forEach(b => b.setAttribute('aria-pressed', b.dataset.k === axis)); }; refresh(); parent.append(box);
  }
  let refresh = () => {};
  function tick(o) { const b = el('button', 'pick', picked.has(o.id) ? '✓' : ''); b.type = 'button'; b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', picked.has(o.id)); b.setAttribute('aria-label', 'Pick ' + o.name); b.addEventListener('click', () => { picked.has(o.id) ? picked.delete(o.id) : picked.add(o.id); refresh(); renderObjList(); }); return b; }
  return {picked, arrange, isolate, measure, panel, tick, setFlat, get flat() { return !!flat; }, get tape() { return tape; }, get alone() { return inspection.object?.id ?? null; }, refresh: () => refresh()};
}
