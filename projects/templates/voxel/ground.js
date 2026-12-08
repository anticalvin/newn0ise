// Diggable ground for Core's Blank level. The Blank level's flat grid floor stays exactly as it looks; turning this on swaps the area around the camera (or player) for SDF voxel ground
// that wears the same grid, and the Land tools start working on it: Lower digs, Raise builds, Ctrl-Z undoes a stroke. Edits are commands (ground.*) on the one undo stack and ride along in
// .n0level.json. The flat floor mesh keeps covering everything outside the voxel area, with a square hole cut where the voxel ground is.
import * as THREE from 'three';
import { defineModule } from '../../../src/core/engine/module.js';
import { gridTexture } from '../../../src/core/levelkit.js';
import { VoxelTerrain, OPS, SHAPES } from './world.js';

const RADIUS = 4, HOLE = 2;   // chunks: the voxel ring, and the half-width of the hole in the flat floor (inside the ring so no corner is left empty)
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

// the floor with a square hole: four rectangles, uv = metres so the grid matches the voxel ground
function frameGeo(x0, x1, z0, z1, L = 124) {
  const rects = [[-L, L, -L, z0], [-L, L, z1, L], [-L, x0, z0, z1], [x1, L, z0, z1]], pos = [], uv = [], idx = [];
  for (const [ax, bx, az, bz] of rects) { if (bx - ax < 1e-3 || bz - az < 1e-3) continue; const o = pos.length / 3; pos.push(ax, 0, az, bx, 0, az, bx, 0, bz, ax, 0, bz); uv.push(ax, az, bx, az, bx, bz, ax, bz); idx.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx); return g;
}

// world-space grid on the voxel surface (triplanar, one cell per metre): the same texture and colour as the flat floor
function gridMaterial(mat) {
  const tex = gridTexture().clone(); tex.needsUpdate = true; mat.vertexColors = false; mat.color.set(0x8b9199); mat.map = tex; mat.roughness = 0.95;
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 gWP; varying vec3 gWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngWP = (modelMatrix * vec4(position, 1.0)).xyz; gWN = normalize(mat3(modelMatrix) * normal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 gWP; varying vec3 gWN;').replace('#include <map_fragment>', `
      vec3 gb = pow(abs(normalize(gWN)), vec3(6.0)); gb /= (gb.x + gb.y + gb.z);
      vec4 gc = texture2D(map, gWP.zy) * gb.x + texture2D(map, gWP.xz) * gb.y + texture2D(map, gWP.xy) * gb.z;
      diffuseColor *= gc;`);
  };
  mat.customProgramCacheKey = () => 'n0-voxel-grid'; mat.needsUpdate = true; return tex;
}

function setup(engine, app) {
  const H = { active: false, T: null, floor: null, floorGeo: null, tex: null, hole: [NaN, NaN], t: 0, stroke: null, edits: 0 };
  const focus = () => { const p = app.mode === 'explore' && app.player ? app.player.pos : app.cam && app.cam.target; return p ? { x: p.x, y: 0, z: p.z } : { x: 0, y: 0, z: 0 }; };
  const reframe = () => {
    const T = H.T, f = H.T.focus, cs = T.cs, x0 = (f[0] - HOLE) * cs, x1 = (f[0] + HOLE + 1) * cs, z0 = (f[2] - HOLE) * cs, z1 = (f[2] + HOLE + 1) * cs; if (H.hole[0] === f[0] && H.hole[1] === f[2]) return; H.hole = [f[0], f[2]];
    const old = H.floor.geometry; H.floor.geometry = frameGeo(x0, x1, z0, z1); if (old !== H.floorGeo) old.dispose();
  };
  // the Core TerrainService view of this ground (app.ground answers with it while the ground is on)
  H.service = { name: 'voxel', heightAt: (x, z) => { const y = H.T && H.T.heightAt(x, z); return y === null || y === undefined ? 0 : y; }, normalAt: (x, z) => { const e = 0.5, f = H.service.heightAt, dx = f(x + e, z) - f(x - e, z), dz = f(x, z + e) - f(x, z - e), l = Math.hypot(dx, 2 * e, dz); return [-dx / l, 2 * e / l, -dz / l]; }, materialAt: () => 'floor' };
  H.region = () => { const f = H.T.focus, cs = H.T.cs; return { x0: (f[0] - HOLE) * cs, x1: (f[0] + HOLE + 1) * cs, z0: (f[2] - HOLE) * cs, z1: (f[2] + HOLE + 1) * cs }; };
  H.inside = (x, z) => { const r = H.region(); return x > r.x0 + 0.5 && x < r.x1 - 0.5 && z > r.z0 + 0.5 && z < r.z1 - 0.5; };
  H.enable = () => {
    if (H.active) return { ok: true };
    if (!app.level) return { ok: false, msg: 'Diggable ground works in the Blank level. Open Create, then Blank level, and try again.' };
    const P = app.phys; if (!P.ready) return { ok: false, msg: 'Physics is still starting. Try again in a second.' };
    const floor = app.scene.getObjectByName('level-floor'); if (!floor) return { ok: false, msg: 'The Blank level floor is missing, so there is nothing to dig.' };
    try {
      const T = H.T = new VoxelTerrain({ scene: app.scene, R: P.R, physics: P.world, seed: 7, amp: 0, radius: RADIUS, far: false, useWorker: false }); H.tex = gridMaterial(T.mat);
      T.group.traverse(o => { o.receiveShadow = true; }); H.floor = floor; H.floorGeo = floor.geometry; H.void = app.scene.getObjectByName('level-void'); if (H.void) { H.voidY = H.void.position.y; H.void.position.y = -40; }   // the dark plane under the floor would hide any dig deeper than 40 cm H.hole = [NaN, NaN];
      P.noHf = true; if (P.hf) { P.world.removeCollider(P.hf, false); P.hf = null; }
      const f = focus(); T.focus = [Math.floor(f.x / T.cs), 0, Math.floor(f.z / T.cs)]; T.flush(); reframe(); H.active = true; app.voxelGround = H; return { ok: true };
    } catch (e) { return { ok: false, msg: 'Diggable ground could not start: ' + e.message }; }
  };
  H.disable = () => {
    if (!H.active) return { ok: true }; const P = app.phys; H.active = false; H.T.dispose(); H.T = null; H.tex && H.tex.dispose();
    if (H.floor) { const g = H.floor.geometry; H.floor.geometry = H.floorGeo; if (g !== H.floorGeo) g.dispose(); } if (H.void) H.void.position.y = H.voidY; P.noHf = false; P.buildHeightfield(); app.voxelGround = null; H.stroke = null; return { ok: true };
  };
  H.update = dt => { if (!H.active) return; const f = focus(); H.T.update({ x: f.x, y: 0, z: f.z }); reframe(); };
  H.ray = ray => { if (!H.active) return null; const hit = H.T.raycast(ray.origin, ray.direction, 160); if (!hit) return null; const p = hit.point; return p; };
  // one brush application; returns false when it is outside the editable square or changes nothing
  H.apply = (op, shape, args) => {
    if (!H.active) return { ok: false, msg: 'Diggable ground is off. Turn it on in the Level kit tab, or run ground.enable.' };
    const a = args.a; if (!H.inside(a[0], a[2])) return { ok: false, msg: 'That spot is outside the editable ground square. Move the camera or player closer to it.' };
    const r = H.T.brush(op, shape, args); if (!r.n) return { ok: false, msg: 'Nothing changed: the brush missed the ground or it is already like that.' }; return { ok: true, r };
  };
  H.commit = (label, undo, redo) => { app.core.push({ label, undo, redo }); H.edits++; app.ui && app.ui.updHist && app.ui.updHist(); };
  H.cmd = (label, op, shape, args) => { const x = H.apply(op, shape, args); if (!x.ok) return x; H.commit(label, x.r.undo, x.r.redo); return { ok: true, changed: x.r.n }; };
  // Land tools while holding the mouse or finger down: a stroke of several brushes is one undo entry
  H.strokeTick = (tool, hit, invert, dt) => {
    H.t += dt; if (H.t < 0.09) return; H.t = 0; const op = (tool === 'lower') !== !!invert ? OPS.dig : OPS.add, r = Math.max(0.8, Math.min(4, app.R * 0.3));
    const x = H.apply(op, SHAPES.sphere, { a: [hit.x, hit.y, hit.z], r, k: 0.5, mat: 1 }); if (!x.ok) return; (H.stroke ||= { undo: [], redo: [], op }).undo.unshift(x.r.undo); H.stroke.redo.push(x.r.redo);
  };
  H.strokeEnd = () => { const s = H.stroke; H.stroke = null; if (!s) return; H.commit(s.op === OPS.dig ? 'Dig' : 'Build', () => s.undo.forEach(f => f()), () => s.redo.forEach(f => f())); };
  H.save = () => H.active ? b64(H.T.save()) : null;
  H.load = data => { if (!H.active) { const r = H.enable(); if (!r.ok) return r; } try { H.T.load(unb64(String(data))); H.T.flush(); return { ok: true }; } catch (e) { return { ok: false, msg: 'The ground data could not be read: ' + e.message }; } };
  return H;
}

const V = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite);
function exec(H, c) {
  switch (c.cmd) {
    case 'ground.enable': return H.enable();
    case 'ground.disable': return H.disable();
    case 'ground.state': return { ok: true, active: H.active, edited: H.active ? H.T.v.edited_count() : 0, chunks: H.active ? H.T.chunks.size : 0, colliders: H.active ? [...H.T.chunks.values()].filter(x => x.collider).length : 0, region: H.active ? H.region() : null, edits: H.edits };
    case 'ground.dig': case 'ground.add': { if (!V(c.at)) return { ok: false, msg: '"at" must be [x, y, z] in metres' }; const r = Math.max(0.3, Math.min(8, +c.r || 1.8)); return H.cmd(c.cmd === 'ground.dig' ? 'Dig' : 'Build', c.cmd === 'ground.dig' ? OPS.dig : OPS.add, c.to ? SHAPES.capsule : SHAPES.sphere, { a: c.at, b: V(c.to) ? c.to : c.at, r, k: 0.5, mat: 1 }); }
    case 'ground.tunnel': { if (!V(c.from) || !V(c.to)) return { ok: false, msg: '"from" and "to" must be [x, y, z]' }; return H.cmd('Dig', OPS.dig, SHAPES.capsule, { a: c.from, b: c.to, r: Math.max(0.5, Math.min(6, +c.r || 1.8)), k: 0.3 }); }
    case 'ground.height': { if (!H.active) return { ok: false, msg: 'Diggable ground is off.' }; return { ok: true, y: H.T.heightAt(+c.x || 0, +c.z || 0) }; }
    case 'ground.flush': return H.active ? { ok: true, meshed: H.T.flush() } : { ok: false, msg: 'Diggable ground is off.' };
    case 'ground.save': { const d = H.save(); return d ? { ok: true, data: d } : { ok: false, msg: 'Diggable ground is off, so there is nothing to save.' }; }
    case 'ground.load': return H.load(c.data);
    default: return { ok: false, msg: 'Unknown ground command. Try ground.enable, ground.disable, ground.dig, ground.add, ground.tunnel, ground.state.' };
  }
}

export default defineModule({
  name: 'ground', routes: [], claims: c => c.cmd.startsWith('ground.'), setup, exec: (H, c) => exec(H, c), tick: (H, dt) => H.update(dt),
  commands: { 'ground.enable': 'turn the Blank level floor into diggable voxel ground (same grid look)', 'ground.disable': 'back to the flat floor', 'ground.dig': '{at:[x,y,z], r?, to?} carve; undoable', 'ground.add': '{at, r?, to?} add ground; undoable', 'ground.tunnel': '{from, to, r?} cut a tunnel; undoable', 'ground.height': '{x, z}', 'ground.state': 'active, edited chunks, colliders, editable square', 'ground.save': 'sparse edits as base64', 'ground.load': '{data}', 'ground.flush': 'mesh everything pending now' },
});
