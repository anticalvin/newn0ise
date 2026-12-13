// Distance culling for a built city. Every building, kerb detail and prop is its own group of instanced meshes (a draw call per material), so a 5x5-block city is
// thousands of calls. Anything whose footprint is wholly beyond `far` metres of the camera is hidden; the colliders stay, so nothing falls through. Runs a few times a second.
import * as THREE from 'three';
import { NightGlow, GLOW_MATS, glowColor } from './nightglow.js';
import { skipSubtree, isSkipped } from './subtreeskip.js';
import { createCityWorld } from './stream/cityprovider.js';
const CELL = 48;
// Streaming for a built city. Every building is its own set of instanced meshes (a draw call per material per building), thousands of calls in all. On play, every
// `boxes:*` instanced mesh in the world is merged into one InstancedMesh per (48 m cell, material, shadow flags): the same boxes, a fraction of the calls, and whole
// cells are culled by distance and by the camera frustum. The originals stay in the scene (hidden) so entities, colliders and saving are untouched; stop restores them.
function batchWorld(app) {
  const groups = new Map(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), root = new THREE.Group(); root.name = 'citybatch'; const src = [];
  app.entities.group.updateMatrixWorld(true);
  app.entities.group.traverse(o => {
    if (!o.isInstancedMesh || !o.name.startsWith('boxes:') || !o.visible) return;
    for (let p = o.parent; p; p = p.parent) if (p.visible === false) return;
    src.push(o); const n = o.count;
    for (let i = 0; i < n; i++) {
      o.getMatrixAt(i, M); M2.multiplyMatrices(o.matrixWorld, M); const e = M2.elements, cx = Math.floor(e[12] / CELL), cz = Math.floor(e[14] / CELL), key = cx + ',' + cz + '|' + o.material.uuid + '|' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0);
      let g = groups.get(key); if (!g) groups.set(key, g = { mesh: o, list: [] }); g.list.push(M2.clone());
    }
  });
  const glows = []; for (const o of src) { const mn = o.name.slice(6); if (!GLOW_MATS.has(mn)) continue; const n = o.count; for (let i = 0; i < n; i++) { o.getMatrixAt(i, M); M2.multiplyMatrices(o.matrixWorld, M); const e = M2.elements, h = Math.abs(Math.sin(e[12] * 12.9898 + e[13] * 78.233 + e[14] * 37.719) * 43758.5453) % 1, c = glowColor(mn, h); if (c) glows.push({ x: e[12], y: e[13], z: e[14], r: c[0], g: c[1], b: c[2], s: c[3] }); } }
  const chunks = [];
  for (const g of groups.values()) {
    const im = new THREE.InstancedMesh(g.mesh.geometry, g.mesh.material, g.list.length); g.list.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.computeBoundingBox();
    im.castShadow = g.mesh.castShadow; im.receiveShadow = g.mesh.receiveShadow; im.name = 'chunk:' + g.mesh.name; im.matrixAutoUpdate = false; root.add(im); chunks.push({ im, c: im.boundingSphere.center, r: im.boundingSphere.radius });
  }
  src.forEach(o => { o.visible = false; });
  app.scene.add(root); root.updateMatrixWorld(true); root.matrixWorldAutoUpdate = false; skipSubtree(root, true);   // the merged chunks never move: three skips all ~1000 of them each frame
  return { root, src, chunks, glows };
}

export class CityCull {
  constructor(app, far = 85) { this.a = app; this.far = far; this.n = 0; this.items = null; this.hid = 0; const sun = app.env && app.env.sun; this.sun = sun; if (sun) { const c = sun.shadow.camera; this.sc = c.right; c.left = -52; c.right = 52; c.top = 52; c.bottom = -52; c.updateProjectionMatrix(); } }   // the shadow map follows you: a tighter box means fewer casters drawn twice and crisper shadows
  /* eslint-disable */
  gather() { try { this.batch = batchWorld(this.a); } catch (e) { this.batch = null; console.warn('city batching skipped: ' + e.message); } if (this.batch && this.batch.glows.length) this.glow = new NightGlow(this.a, this.batch.glows); this.items = []; for (const [id, rt] of this.a.entities.rt) { const r = this.a.entities.recs.get(id); if (!r || !rt.object || !/^district\./.test(r.prefab)) continue; const p = r.transform.position, s = r.parameters && r.parameters.size, rad = s ? Math.hypot(s[0], s[2]) / 2 + 2 : 8; this.items.push({ o: rt.object, x: p[0], z: p[2], rad }); }
    // compile every material's program now (one pause while the city starts) instead of piecemeal as new things come into view during play (50-250 ms each time)
    try { const S = this.a.streaming; if (S && this.batch && this.a.cityPlan) { this.ext = createCityWorld(this.a, this); S.attach(this.ext); } } catch (e) { this.ext = null; console.warn('city streaming skipped: ' + e.message); }
    try { this.a.renderer.compile(this.a.scene, this.a.camera); } catch (e) { /* the first frames compile them instead */ }
    // Streets, blocks and props never move in play. Three walks every node of the scene each frame to refresh matrices (tens of thousands here); freezing these roots skips their whole subtrees.
    this.a.entities.group.updateMatrixWorld(true); this.frozen = []; for (const it of this.items) { if (!isSkipped(it.o)) { skipSubtree(it.o, true); this.frozen.push(it.o); } } }
  tick() {
    if (this.glow) this.glow.tick(1 / 60);
    if (++this.n % 10 !== 1) return; if (!this.items) this.gather();
    const c = this.a.camera.position, f = this.far; let hid = 0;
    if (this.batch) { if (!this.ext) for (const k of this.batch.chunks) {   // with `ext` set, streaming (stream/cityprovider.js) culls the chunks and fades them against the far impostors
     const v = Math.hypot(k.c.x - c.x, k.c.z - c.z) - k.r < f; if (k.im.visible !== v) k.im.visible = v; if (!v) hid++; } }
    else for (const it of this.items) { const d = Math.hypot(it.x - c.x, it.z - c.z) - it.rad, v = d < f; if (it.o.visible !== v) it.o.visible = v; if (!v) hid++; }
    // loose physical props (bins, bollards, benches...) live in the scene as dyn: objects, one per prop: same rule, by where they are now
    for (const o of this.a.scene.children) { if (!o.name || o.name.charCodeAt(0) !== 100 || !o.name.startsWith('dyn:')) continue; const v = Math.hypot(o.position.x - c.x, o.position.z - c.z) < f * 0.8; if (o.visible !== v) o.visible = v; if (!v) hid++; }
    this.hid = hid;
  }
  dispose() { if (this.ext) { try { this.a.streaming.detach(); } catch (e) { /* already gone */ } this.ext = null; this.a.streaming && this.a.streaming.attachGeneric('world'); } if (this.frozen) { for (const o of this.frozen) skipSubtree(o, false); this.frozen = null; } if (this.glow) { this.glow.dispose(); this.glow = null; } if (this.batch) { this.batch.root.removeFromParent(); this.batch.chunks.forEach(k => k.im.dispose()); this.batch.src.forEach(o => { o.visible = true; }); this.batch = null; } if (this.sun && this.sc) { const c = this.sun.shadow.camera; c.left = -this.sc; c.right = this.sc; c.top = this.sc; c.bottom = -this.sc; c.updateProjectionMatrix(); } if (this.items) for (const it of this.items) it.o.visible = true; for (const o of this.a.scene.children) if (o.name && o.name.startsWith('dyn:')) o.visible = true; this.items = null; }
}
