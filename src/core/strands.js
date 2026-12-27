// The player's hair, beard and brows in the game are the same strands the Character page draws (src/hx/hair-gpu.js), not the flat cards everybody else wears.
// The builder goes on to make other people with the same objects, so what the strands grow from (skin, bones at rest, the look) is copied when your body is made.
// The cards stay on as unseen shadow casters: a strand is far thinner than a texel of the sun's shadow.
import * as THREE from 'three';
import { createGpuHair } from '../hx/hair-gpu.js';

const kindOf = n => /^(HairGroom|HairCap|StrandHair)$/.test(n.name) || n.userData.kind === 'hair' ? 'hair' : n.name === 'BeardGroom' ? 'beard' : n.userData.kind === 'eyebrows' ? 'brow' : null;
let count = 0;
export class Strands {
  static keep(h) { return { S: structuredClone(h.S), index: h.fullIndex ? h.fullIndex().slice() : null, version: ++count }; }
  constructor(app, drv, groom) {
    this.a = app; this.drv = drv; this.cards = []; let body = null; drv.group.traverse(n => { if (!n.isMesh) return; if (n.name === 'Body') body = n; const k = kindOf(n); if (k) this.cards.push({ n, k, m: n.material, ghost: null }); });
    this.body = body; if (!body?.isSkinnedMesh) return;
    const skin = [].concat(body.material)[0].skinU, S = groom.S; this.head = body.skeleton.bones.find(b => b.name === 'head');
    const H = { S, root: drv.group, body, bones: body.skeleton.bones, skeleton: body.skeleton, measure: { version: groom.version }, fullIndex: () => groom.index || body.geometry.index.array, portrait: skin ? { uniforms: skin } : null };
    this.gpu = createGpuHair({ THREE, H, scene: app.scene, game: { hide: (on, has) => this.hide(on, has) } });
    /* the game draws the world from several places (play, cutscenes, phone, photos): the scene itself says when it is about to be drawn, with every bone in place */
    const sc = app.scene, was = this.was = sc.onBeforeRender; let last = 0; this.hook = sc.onBeforeRender = (...a) => { was.apply(sc, a); const now = performance.now(); if (now - last < 3) return; const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; try { this.frame(dt); } catch (e) { console.warn('strands:', e); this.dispose(); } };
  }
  hide(on, has) { for (const c of this.cards) { const off = on && has[c.k]; if (off && !c.ghost) { c.ghost = [].concat(c.m).map(m => { const g = m.clone(); g.colorWrite = g.depthWrite = false; return g; }); if (!Array.isArray(c.m)) c.ghost = c.ghost[0]; } const want = off ? c.ghost : c.m; if (c.n.material !== want && (c.n.material === c.m || c.n.material === c.ghost)) c.n.material = want; } }
  get shown() { if (!this.gpu) return false; for (let p = this.body; p; p = p.parent) if (!p.visible) return false; const e = this.head.matrixWorld.elements; return Math.hypot(e[0], e[1], e[2]) > .2; }
  frame(dt) {
    if (!this.gpu) return; const vis = this.shown;
    if (vis) { const sun = this.a.env?.sun; this.gpu.update(dt, sun ? { key: sun } : null); }
    for (const h of [this.gpu.hair, this.gpu.beard, this.gpu.brow]) if (h) { h.m.visible = vis; h.m.updateMatrixWorld(); for (const b of h.bands) b.visible = vis; }
  }
  dispose() { if (!this.gpu) return; this.gpu.dispose(); this.gpu = null; if (this.a.scene.onBeforeRender === this.hook) this.a.scene.onBeforeRender = this.was; for (const c of this.cards) { if (c.n.material === c.ghost) c.n.material = c.m; for (const g of [].concat(c.ghost || [])) g.dispose(); } }
}
