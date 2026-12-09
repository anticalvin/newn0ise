// Distance culling for a built city. Every building, kerb detail and prop is its own group of instanced meshes (a draw call per material), so a 5x5-block city is
// thousands of calls. Anything whose footprint is wholly beyond `far` metres of the camera is hidden; the colliders stay, so nothing falls through. Runs a few times a second.
export class CityCull {
  constructor(app, far = 85) { this.a = app; this.far = far; this.n = 0; this.items = null; this.hid = 0; const sun = app.env && app.env.sun; this.sun = sun; if (sun) { const c = sun.shadow.camera; this.sc = c.right; c.left = -52; c.right = 52; c.top = 52; c.bottom = -52; c.updateProjectionMatrix(); } }   // the shadow map follows you: a tighter box means fewer casters drawn twice and crisper shadows
  /* eslint-disable */
  gather() { this.items = []; for (const [id, rt] of this.a.entities.rt) { const r = this.a.entities.recs.get(id); if (!r || !rt.object || !/^district\./.test(r.prefab)) continue; const p = r.transform.position, s = r.parameters && r.parameters.size, rad = s ? Math.hypot(s[0], s[2]) / 2 + 2 : 8; this.items.push({ o: rt.object, x: p[0], z: p[2], rad }); } }
  tick() {
    if (++this.n % 10 !== 1) return; if (!this.items) this.gather();
    const c = this.a.camera.position, f = this.far; let hid = 0;
    for (const it of this.items) { const d = Math.hypot(it.x - c.x, it.z - c.z) - it.rad, v = d < f; if (it.o.visible !== v) it.o.visible = v; if (!v) hid++; }
    // loose physical props (bins, bollards, benches...) live in the scene as dyn: objects, one per prop: same rule, by where they are now
    for (const o of this.a.scene.children) { if (!o.name || o.name.charCodeAt(0) !== 100 || !o.name.startsWith('dyn:')) continue; const v = Math.hypot(o.position.x - c.x, o.position.z - c.z) < f * 0.8; if (o.visible !== v) o.visible = v; if (!v) hid++; }
    this.hid = hid;
  }
  dispose() { if (this.sun && this.sc) { const c = this.sun.shadow.camera; c.left = -this.sc; c.right = this.sc; c.top = this.sc; c.bottom = -this.sc; c.updateProjectionMatrix(); } if (this.items) for (const it of this.items) it.o.visible = true; for (const o of this.a.scene.children) if (o.name && o.name.startsWith('dyn:')) o.visible = true; this.items = null; }
}
