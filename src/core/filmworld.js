// Film worlds in Core: the same JSON scenes as "n0 film" (src/film), built live in the engine. The ground becomes Core's own height field, buildings, rocks and
// trunks become solid, the film's sky and sun take over the light, and the player, cars and people walk in it as in any level. A still of any view goes through the path tracer.
// The kit (assets/filmkit.js, the scene compiler and its wasm) loads on the first film.* command.
import * as THREE from 'three';
import { N, S } from './terrain.js';

export const FILM_COMMANDS = {
  'film.guide': '{about?} → Promise: the whole scene format on one page, or everything about one piece, place or material. Read it before film.world.',
  'film.world': '{spec:{place?,things?,ground?,time?,weather?,shots?...}, solid?:true, at?:[x,z]} → Promise: build a detailed film world here (a forest, a rainy street, mountains, a moon base) as a new level you can walk and drive in: ground, collisions, sky, sun, fog, lamps and detail levels included. Replaces the scene; undo brings the old one back. Saved with the project.',
  'film.place': '{name:"forest"|"mountains"|"coast"|"desert"|"meadow"|"harbour"|"downtown"|"rain-chase"|"moonbase"|"room", keep?:false} → Promise: open one of the ready-made places as a level. keep:true puts it around the pieces already in this level.',
  'film.edit': '{things?:[...], set?:{time?,weather?,look?,place?...}, remove?:[ids]} → Promise: change the running film world: add things to its list, replace top-level settings, remove things by id.',
  'film.shots': '{} → the shots of the film world: name, seconds, move.',
  'film.play': '{shot?:name|number} → play the camera shots (all of them, or one) in the running world. Any movement key takes the camera back.',
  'film.look': '{shot?:name|number, time?:seconds} → hold the camera on one moment of a shot. film.stop gives it back.',
  'film.stop': '{} → give the camera back to the player.',
  'film.still': '{shot?:name|number (default: the camera as it is now), time?, width?:64..3840, quality?:"draft"|"preview"|"standard"|"high"|"final", people?:true, save?:false} → Promise: a path-traced picture of the world with real light, reflections and shadows. Returns {width, height, seconds, image: a PNG data URL}. Works in every Core scene, not only film worlds.',
  'film.clear': '{} → leave the film world and go back to an empty level.',
};
/* ready-made places: the scene files in render-files/, which made the pictures in the README */
export const PLACES = [
  ['forest', 'Autumn forest', 'Trees, moss and low sun'], ['mountains', 'Snowy mountains', 'Peaks, pines and cold air'], ['coast', 'Rocky coast', 'Cliffs above the sea'], ['desert', 'Dunes', 'Sand and long shadows'], ['meadow', 'Meadow', 'Grass and flowers'], ['harbour', 'Harbour', 'Docks, boats and containers'],
  ['downtown', 'Downtown', 'City blocks and towers. Needs a strong computer'], ['rain-chase', 'Rain at night', 'A brick street, wet and neon-lit'], ['moonbase', 'Moon base', 'A landing pad, a dome and a ship'], ['room', 'Living room', 'One furnished room'],
];
const bad = (code, msg, path) => ({ ok: false, code, msg, path });

export function createFilm(app) {
  const { scene, renderer, phys, terrain, env } = app; let kit = null;
  const F = { spec: null, film: null, live: null, air: null, view: null, busy: false }; let cols = [], keep = null, exposure = 1, want = 1, at = 0, clock = 0, tracing = null, slow = .016, tuned = 0, base = 1;
  const load = () => kit ||= (globalThis.n0THREE = THREE, import(/* @vite-ignore */ new URL('./filmkit.js', import.meta.url).href)).then(async K => ({ K, wasm: await K.engine() })).catch(e => { kit = null; throw e; });
  const shotOf = (film, s) => { if (s == null) return film.shots[0]; const q = film.shots.find((x, i) => x.name === s || i + 1 === +s); if (!q) throw Object.assign(Error(`There is no shot "${s}". Shots: ${film.shots.map(x => x.name).join(', ')}.`), { code: 'film.shot', path: 'shot' }); return q; };

  /* ground as Core's height field, and everything you can bump into as triangles near walking height */
  function solids(film) {
    const W = N + 1; for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) terrain.h[j * W + i] = film.groundY((i / N - .5) * S, (j / N - .5) * S);
    terrain.dirtyH = true; terrain.rev++; terrain.flush(); if (!phys.ready) return; phys.buildHeightfield();
    const R = phys.R, M = film.mats, half = S / 2 - 4, pos = []; let tris = 0; const flush = () => { if (!pos.length) return; const v = new Float32Array(pos), ix = new Uint32Array(v.length / 3).map((_, i) => i); cols.push(phys.addStatic(R.ColliderDesc.trimesh(v, ix).setFriction(.85))); pos.length = 0; };
    for (const c of film.copies) {
      if (c.rays !== undefined && !(c.rays & 1)) continue;   // a stand-in that only throws a shadow or a reflection
      const q = film.meshes[c.mesh], P = q.pos, all = c.m.length / 12; let lo = 1e9, hi = -1e9, wide = 0; for (let i = 0; i < P.length; i += 3) { lo = Math.min(lo, P[i + 1]); hi = Math.max(hi, P[i + 1]); wide = Math.max(wide, Math.abs(P[i]), Math.abs(P[i + 2])); }
      if (hi - lo < .25 && all > 1 || wide > 700) continue;   // paper, moss and the land itself
      const list = []; for (let t = 0; t < q.mat.length; t++) { const m = q.mat[t] * 32; if (M[m + 26] > 0 || M[m + 11] === 15) continue; const o = t * 9, ys = Math.min(P[o + 1], P[o + 4], P[o + 7]), ax = P[o + 3] - P[o], ay = P[o + 4] - P[o + 1], az = P[o + 5] - P[o + 2], bx = P[o + 6] - P[o], by = P[o + 7] - P[o + 1], bz = P[o + 8] - P[o + 2], area = Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) / 2; if (area > .4 || (ys < lo + 3.2 && area > .0015)) list.push(t); }
      if (!list.length || list.length * all > 2.4e5 && all > 60) continue;
      for (let k = 0; k < all; k++) { const m = c.m, o = k * 12, x = m[o + 9], z = m[o + 11]; if (Math.abs(x) > half + wide || Math.abs(z) > half + wide || tris > 5e5) continue; for (const t of list) { for (let v = 0; v < 9; v += 3) { const a = P[t * 9 + v], b = P[t * 9 + v + 1], d = P[t * 9 + v + 2]; pos.push(m[o] * a + m[o + 3] * b + m[o + 6] * d + x, m[o + 1] * a + m[o + 4] * b + m[o + 7] * d + m[o + 10], m[o + 2] * a + m[o + 5] * b + m[o + 8] * d + z); } } tris += list.length; if (pos.length > 9e5) flush(); }
    }
    flush();
  }
  function free() { for (const c of cols) phys.removeStatic(c); cols = []; F.live?.dispose(); F.air?.dispose(); F.live = F.air = null; F.view = null; }
  /* Core's own sky, sun and tone step aside while a film world is up, and come back after it */
  function take() { if (keep) return; const p = app.post; keep = { tone: renderer.toneMapping, ev: renderer.toneMappingExposure, vis: [env.sky, env.sun, env.hemi].map(o => o.visible), floor: scene.children.filter(o => o.name === 'level-floor' || o.name === 'level-void'), post: { on: p.on, ao: p.ao, strength: p.strength, threshold: p.threshold, radius: p.radius }, far: app.camera.far }; env.sky.visible = env.sun.visible = env.hemi.visible = false; keep.floor.forEach(o => { o.visible = false; }); renderer.toneMapping = THREE.NeutralToneMapping; p.set({ ao: .75, strength: .22, threshold: 1.1, radius: .6 }); p.on = app.quality !== 'low'; app.camera.far = 6000; app.camera.updateProjectionMatrix(); }
  function give() { if (!keep) return; [env.sky, env.sun, env.hemi].forEach((o, i) => { o.visible = keep.vis[i]; }); renderer.toneMapping = keep.tone; renderer.toneMappingExposure = keep.ev; const { on, ...p } = keep.post; app.post.set(p); app.post.on = on; keep.floor.forEach(o => { o.visible = true; }); keep = null; env.set({}); }
  const hush = () => { env.envDirty = false; };

  async function build(spec, { solid = true, place = true, start } = {}) {
    const { K, wasm } = await load(), film = K.compile(spec); free(); if (!app.level) app.newScene('blank'); take(); env.p.time = typeof spec.time === 'number' ? spec.time : K.TIMES[spec.time] ?? 12; F.spec = spec; F.film = film; F.solid = solid;
    const phone = app.quality === 'low' || app.quality === 'med'; F.live = K.buildWorld({ THREE, film, bake: wasm.bake, colors: wasm.colors, size: phone ? 256 : 512, maxCopies: phone ? 16000 : 60000, lights: phone ? 5 : 8, detail: phone ? 2 : 1.4, anisotropy: 8, practicalShadows: !phone }); base = F.live.detail; slow = .016; tuned = performance.now() + 2500; F.live.group.name = 'film-world'; scene.add(F.live.group);
    F.air = K.buildSky({ THREE, renderer, scene, film, skyMap: wasm.sky, shadow: 55 }); if (!scene.fog) scene.fog = new THREE.FogExp2(0x000000, 0); hush(); if (solid) solids(film); at = 0; exposure = 0; want = F.air.exposure; clock = 0;
    if (place) { const c = film.shots[0]?.camera(0) || { pos: [0, 2, 8], tgt: [0, 1, 0] }, lim = S / 2 - 8, k = (v, d) => Math.max(-lim, Math.min(lim, Number.isFinite(v) ? v : d)), x = k(start?.[0], (c.pos[0] + c.tgt[0]) / 2), z = k(start?.[1], (c.pos[2] + c.tgt[2]) / 2), yaw = Math.atan2(c.tgt[0] - c.pos[0], c.tgt[2] - c.pos[2]), spot = open(x, z, c.pos[1]); app.spawn = app.levelSpawn = [...spot.slice(0, 2), yaw, spot[2] + .05]; app.player.yaw = yaw; app.teleport(spot[0], spot[1]); app.player.pos.y = spot[2] + .05; app.player.prev?.copy(app.player.pos); phys.teleport(app.player); app.cam.yaw = yaw + Math.PI; app.rig?.snap(); }
    return film;
  }
  /* the nearest spot where a person fits */
  const open = (x, z, eye) => {
    const R = phys.R, gy = F.film.groundY(x, z); if (!phys.ready) return [x, z, gy]; phys.world.step?.(); const F2 = R.QueryFilterFlags.EXCLUDE_DYNAMIC | R.QueryFilterFlags.EXCLUDE_KINEMATIC;
    const free = (px, y, pz) => !phys.world.intersectionWithShape({ x: px, y: y + 1.25, z: pz }, { x: 0, y: 0, z: 0, w: 1 }, new R.Capsule(.6, .42), F2);
    const sea = (F.film.sea ?? -Infinity) + .15; for (let r = 0; r < 60; r += 1.2) for (let a = 0; a < (r ? 10 : 1); a++) { const px = x + Math.cos(a * .628) * r, pz = z + Math.sin(a * .628) * r, g = F.film.groundY(px, pz), top = phys.groundAt(px, pz, Math.max(eye, g + .5), Math.max(eye - g, .5) + .4), y = Math.max(g, top ?? g);   // the highest floor below the camera: a quay, a deck, a landing pad
      if (y > sea && free(px, y, pz)) return [px, pz, y]; }
    return [x, z, gy]; };

  Object.assign(F, {
    places: PLACES,
    async place(name, keep = false) {
      const p = PLACES.find(x => x[0] === name); if (!p) return bad('film.place', 'Pick one of: ' + PLACES.map(x => x[0]).join(', '), 'name'); app.ui?.toast?.('Building ' + p[1].toLowerCase() + '…', 4000);
      let spec; try { const r = await fetch('render-files/' + name + '.json'); if (!r.ok) throw Error(r.status); spec = await r.json(); } catch (e) { return bad('film.load', 'Could not load ' + p[1] + '. Check your connection and try again.'); }
      const r = await app.core.exec({ cmd: 'film.world', spec: { ...spec, name: p[1] }, keep }); if (!r.ok) app.ui?.toast?.(r.msg, 6000); else { app.ui?.brand?.(); app.setMode(keep ? 'edit' : 'explore'); app.ui?.say?.(p[1] + ': walk around, or press E to build here.', 8000); } return r;
    },
    async run(c, core) {
      if (c.cmd === 'film.shots') return F.film ? { ok: true, shots: F.film.shots.map(s => ({ name: s.name, seconds: s.seconds, start: s.start })) } : bad('film.none', 'Build a world first: {"cmd":"film.world","spec":{"place":"forest"}}.');
      if (c.cmd === 'film.place') return F.place(c.name, !!c.keep);
      if (c.cmd === 'film.stop') { F.view = null; at = 0; return { ok: true, msg: 'Camera back to the player' }; }
      if (c.cmd === 'film.clear') { if (!F.film) return { ok: true, msg: 'There is no film world' }; return core.exec({ cmd: 'scene.new', preset: 'blank' }); }
      if (F.busy) return bad('film.busy', 'A film command is still running. Wait for it to finish.');
      F.busy = true; try {
        if (c.cmd === 'film.guide') { const { K } = await load(); return { ok: true, text: c.about ? K.filmList(String(c.about)) : K.filmGuide() }; }
        if (c.cmd === 'film.world' || c.cmd === 'film.edit') {
          const { K } = await load(); let spec = c.cmd === 'film.world' ? c.spec : null;
          if (c.cmd === 'film.edit') { if (!F.spec) return bad('film.none', 'There is no film world to change. Use film.world first.'); spec = { ...structuredClone(F.spec), ...(c.set || {}) }; const gone = new Set(c.remove || []); spec.things = [...(spec.things || []).filter(t => !gone.has(t.id)), ...(c.things || [])]; }
          if (!spec || typeof spec !== 'object') return bad('film.spec', 'spec is a scene, such as {"place":"forest","time":"golden hour"}. Read film.guide.', 'spec'); K.compile(spec);   // a mistake is found before anything is replaced
          const old = F.spec, keepIt = c.cmd === 'film.world' && c.keep && !!app.level, edit = c.cmd === 'film.edit' || keepIt, before = !edit && app.snapshot(); if (app.ui?.startOpen) app.ui.hideStart(); core.muted = true; let film; try { if (!edit) app.newScene('blank'); core.muted = true; film = await build(spec, { solid: c.solid !== false, place: !edit, start: c.at }); app.name = spec.name || app.name; } finally { core.muted = false; }
          if (edit) core.push({ label: keepIt ? 'place' : 'film.edit', undo: () => { if (old) build(old, { place: false }); else F.clearKept(); }, redo: () => { build(spec, { place: false }); } }); else core.push({ label: 'film.world', undo: () => { F.leave(); app.restoreScene(before); }, redo: () => { core.muted = true; try { app.newScene('blank'); } finally { core.muted = false; } build(spec); } });
          return { ok: true, msg: `${spec.name || 'World'}: ${film.counts.triangles.toLocaleString()} triangles, ${film.counts.copies.toLocaleString()} copies`, ...film.counts, shots: film.shots.map(s => s.name), warnings: film.warnings };
        }
        if (c.cmd === 'film.play' || c.cmd === 'film.look') { if (!F.film) return bad('film.none', 'Build a world first with film.world.'); const s = c.shot == null && c.cmd === 'film.play' ? null : shotOf(F.film, c.shot), i = s ? F.film.shots.indexOf(s) : 0; F.view = { i, end: s ? i : F.film.shots.length - 1, t: Math.max(0, +c.time || 0), hold: c.cmd === 'film.look' }; at = 0; exposure = 0; return { ok: true, msg: F.film.shots[i].name }; }
        if (c.cmd === 'film.still') return await still(c);
        return bad('film.unknown', 'Unknown film command');
      } catch (e) { return bad(e.code && typeof e.code === 'string' ? e.code : 'film.invalid', e.message || String(e), e.path); } finally { F.busy = false; }
    },
    /* the camera of a playing shot. Called after every other camera */
    camera(cam, dt, inp) {
      const v = F.view; if (!v || !F.film) return; if (!v.hold && inp && (Math.abs(inp.mx) + Math.abs(inp.mz) > .3)) { F.view = null; at = 0; return; } const s = F.film.shots[v.i]; if (!v.hold) v.t += dt; if (v.t >= s.seconds && !v.hold) { if (v.i >= v.end) { F.view = null; at = 0; return; } v.i++; v.t = 0; at = 0; exposure = 0; }
      const q = F.film.shots[v.i], p = q.camera(Math.min(v.t, q.seconds)); cam.position.set(...p.pos); cam.up.set(...p.up); cam.lookAt(...p.tgt); cam.up.set(0, 1, 0); const a = F.film.size[0] / F.film.size[1], f = cam.aspect < a ? 2 * Math.atan(Math.tan(p.fov * Math.PI / 360) * a / cam.aspect) * 180 / Math.PI : p.fov; if (Math.abs(cam.fov - f) > .001) { cam.fov = f; cam.updateProjectionMatrix(); } clock = q.start + v.t;
    },
    /* once a frame, right before the picture is drawn */
    frame(dt, cam) {
      if (!F.live) return; hush(); const now0 = performance.now(); if (!F.view) clock += dt; if (F.film.moving) F.live.at(clock % Math.max(1, F.film.shots.at(-1).start + F.film.shots.at(-1).seconds)); slow += (dt - slow) * .03; if (now0 - tuned > 1500 && F.live) { const k = F.live.detail; tuned = now0; if (slow > .024 && k < 3) F.live.detail = Math.min(3, k * 1.25); else if (slow < .0175 && k > base) F.live.detail = Math.max(base, k / 1.12); }   /* fewer leaves far away before anything else gets worse */ F.live.practicalShadows = app.quality === 'high' || app.quality === 'ultra'; F.live.update(cam, renderer.domElement.height); const d = new THREE.Vector3(); cam.getWorldDirection(d); F.air.aim(d.multiplyScalar(30).add(cam.position));
      const now = performance.now(); if (now - at > 1200) { at = now; load().then(({ K }) => { if (!F.live) return; const w = K.meter({ THREE, renderer, scene, camera: cam, key: F.film.sky.key }) * 1.12; if (Number.isFinite(w)) want = w * 2 ** (F.view ? F.film.shots[F.view.i].exposure || 0 : 0); if (!exposure) exposure = want; }); }
      exposure = exposure ? exposure + (want - exposure) * Math.min(1, dt * 2.5) : 0; renderer.toneMappingExposure = exposure || want; const e = renderer.toneMappingExposure; app.post.set({ threshold: 1.5 / e, strength: Math.min(.09, .12 / Math.max(.1, e)) });   // glow follows the exposure, so a night does not wash out
    },
    /* take the place away and keep the pieces standing on the empty level */
    clearKept() { F.leave(); if (app.level) { terrain.generate(terrain.seed || 101, 'blank'); terrain.flush(); if (phys.ready) phys.buildHeightfield(); env.set({}); } },
    leave() { app.levelSpawn = null; free(); F.spec = F.film = null; give(); },
    restore(spec) { if (spec && typeof spec === 'object') return build(spec, { place: false }).then(() => { if (app.spawn) { app.teleport(app.player.pos.x, app.player.pos.z); } }).catch(e => { F.leave(); app.ui?.toast('The film world did not open: ' + e.message, 5000); }); }
  });

  /* a path-traced picture: the film world at full detail plus whatever else stands in the scene */
  async function still(c) {
    const { K, wasm } = await load(), cam = app.camera, hour = env.p.time, now = !F.film ? K.compile({ things: [{ shape: 'box', size: [.01, .01, .01], at: [0, -50, 0] }], ground: false, time: hour, weather: env.p.cloud > .75 ? 'overcast' : env.p.cloud > .45 ? 'cloudy' : 'fair' }) : F.film; tracing?.abort(); tracing = new AbortController();
    const hidden = []; const hide = o => { if (o && o.visible) { hidden.push(o); o.visible = false; } }; hide(F.live?.group); scene.traverse(o => { if (o.isMesh && (o === env.sky || o === terrain.mesh && app.level || o.material?.isShaderMaterial || o.name === 'level-void' || o.userData.noTrace)) hide(o); }); let extra = null;
    if (c.people !== false || !F.film) try { cam.updateMatrixWorld(true); extra = K.gatherScene({ THREE, S: { objs: [{ holder: scene, root: scene, vis: true, meta: {} }] }, camera: cam }, { floor: false, matte: true, maxTexture: 1024, textureBytes: 3e8, maxSplit: 4e5 }); } finally { hidden.forEach(o => { o.visible = true; }); } else hidden.forEach(o => { o.visible = true; });
    const own = c.shot != null, s = own ? shotOf(now, c.shot) : F.view && F.film ? now.shots[F.view.i] : now.shots[0], d = new THREE.Vector3(); cam.getWorldDirection(d); const job = K.filmJob(now, { shot: s, time: own ? Math.min(s.seconds, Number.isFinite(+c.time) && c.time != null ? +c.time : s.seconds * .5) : F.view ? F.view.t : 0, extra, cam: own || F.view ? null : { pos: cam.position.toArray(), tgt: cam.position.clone().addScaledVector(d, 10).toArray(), up: [0, 1, 0], fov: cam.fov, aperture: 0 } });
    const width = Math.max(64, Math.min(3840, +c.width || 1280)), aspect = own || F.view ? now.size[0] / now.size[1] : cam.aspect, r = await K.trace(job, { width, height: Math.round(width / aspect), quality: c.quality || 'preview', worker: new URL('./engine/traceworker.js', import.meta.url), signal: tracing.signal, threads: undefined, onProgress: p => { F.progress = p; } });
    const cv = document.createElement('canvas'); cv.width = r.w; cv.height = r.h; cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(r.rgba.buffer), r.w, r.h), 0, 0); const image = cv.toDataURL('image/png'); if (c.save) { const a = document.createElement('a'); a.href = image; a.download = (app.name || 'core') + '-still.png'; a.click(); }
    return { ok: true, msg: `${r.w}×${r.h} in ${r.seconds.toFixed(0)} s`, width: r.w, height: r.h, passes: r.passes, seconds: +r.seconds.toFixed(1), image };
  }
  return F;
}
