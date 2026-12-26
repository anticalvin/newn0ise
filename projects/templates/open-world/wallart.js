// Paint and posters on buildings live as long as the building's own walls do. The street's things go when you are 430 m away; the wall stands until 1 250 m, and so does what is on it.
// Each square kilometre has its own copy of the two materials (same pictures, same program), so its art comes in softly once its walls stand and the pictures are ready.
// Names on garden walls and litter are not here: they come and go with the garden wall and the street, in graffiti.js and papers.js.
import * as THREE from 'three';

/* how strongly the art shows: nothing before the wall is there or while a picture is missing, then a short fade */
export const shown = (k, dt, wall, ready) => !ready || wall < .97 ? 0 : Math.min(1, k + dt * 1.8);
export class WallArt {
  constructor(world) { this.w = world; this.sets = new Map(); }
  /* one step a frame; does nothing where the tile already has its art */
  *hang(t, H, F) {
    if (this.sets.has(t.key)) return; const w = this.w, live = () => w.tiles.get(t.key) === t && t.lod !== 'far', S = { t, k: 0, m: [], ready: false }; this.sets.set(t.key, S); yield; if (this.sets.get(t.key) !== S) return;
    this.add(S, w.graffiti.wall(t, H)); yield; if (this.sets.get(t.key) !== S || !live()) return;
    w.papers.mats(); if (!w.papers.cells) { w.papers.load.then(() => { if (w.papers.cells && this.sets.get(t.key) === S) this.add(S, w.papers.wall(t, F)); }); return; } this.add(S, w.papers.wall(t, F));
  }
  add(S, m) { if (!m) return; m.material = m.material.clone(); m.material.opacity = 0; m.visible = false; m.userData.k = 0; S.m.push(m); S.t.group.add(m); }
  update(dt) {
    for (const S of this.sets.values()) { const wall = S.t.mBld?.userData.u.uFade.value ?? 1; for (const m of S.m) { if (m.userData.k >= 1) continue; const k = m.userData.k = shown(m.userData.k, dt, wall, m.name === 'papers' || this.w.graffiti.done); m.visible = k > 0; m.material.opacity = k; } }
  }
  drop(t) { const S = this.sets.get(t.key); if (!S) return; this.sets.delete(t.key); for (const m of S.m) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } }
  clear() { for (const S of [...this.sets.values()]) this.drop(S.t); }
}
