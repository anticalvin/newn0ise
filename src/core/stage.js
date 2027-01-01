// Stages and the sequence service. A stage is the adapter between a Direction sequence and one location: where performers stand, how the camera is moved, what a door or a sound does.
// `coreStage` covers Core scenes (generated city, blank, built levels): the player and placed entities, store doors, tone cues. First Light registers its own (projects/templates/first-light/stage.js).
// What each stage can do is declared in `caps`, and `capabilities` returns it per route, so nothing claims a feature a route does not have.
import * as THREE from 'three';
import { DIRECTION } from './direction.js';
import { SequencePlayer } from './sequence.js';

const CUES = { bell: [['sine', 1320, 1320, 0.5, 0.18], ['sine', 1760, 1760, 0.4, 0.1, 0.06]], till: [['square', 520, 380, 0.09, 0.07], ['sine', 880, 880, 0.2, 0.08, 0.1]], click: [['square', 900, 500, 0.04, 0.06]] };
export const CORE_CAPS = { route: 'core', camera: true, roles: ['player', 'placed entities (entity id)'], actions: ['walk', 'face', 'door.open', 'door.close (retail store entities)', 'wait'], audio: { cues: Object.keys(CUES), ambience: ['street'] }, dialogue: 'caption', handoff: 'player teleport to the end anchor', capture: 'phone viewfinder', notSupported: ['pedestrian and traffic AI performers', 'streamed South Africa route (capture works, sequences are not wired)', 'replay of traffic or physics that was not recorded'] };

const dirOf = (yaw, pitch) => new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
export function poseOfCamera(cam) { const d = cam.getWorldDirection(new THREE.Vector3()), p = cam.getWorldPosition(new THREE.Vector3()); return { pos: [p.x, p.y, p.z], yaw: Math.atan2(d.x, d.z), pitch: Math.asin(Math.max(-1, Math.min(1, d.y))), fov: cam.fov }; }
export function aimCamera(cam, c) { cam.position.set(c.pos[0], c.pos[1], c.pos[2]); cam.lookAt(cam.position.clone().add(dirOf(c.yaw, c.pitch || 0))); if (c.fov && Math.abs(cam.fov - c.fov) > 1e-3) { cam.fov = c.fov; cam.updateProjectionMatrix(); } }
export function thumbOf(renderer, w = 192) { const cv = renderer.domElement, k = w / cv.width, out = document.createElement('canvas'); out.width = w; out.height = Math.max(1, Math.round(cv.height * k)); out.getContext('2d').drawImage(cv, 0, 0, out.width, out.height); return out.toDataURL('image/jpeg', 0.6); }

export function coreStage(app) {
  const st = { route: 'core', caps: CORE_CAPS, cam: null, said: [], doors: {}, ambience: null, unsupported: [], noise: null,
    bound: bind => bind === 'player' ? (app.player && { player: true }) : (() => { try { return app.entities.get(bind) && { id: bind }; } catch (e) { return null; } })(),
    canBind: bind => !!st.bound(bind),
    poses(binds) { const out = {}; for (const [r, b] of Object.entries(binds)) { if (b === 'player' && app.player) out[r] = { pos: [app.player.pos.x, app.player.pos.y, app.player.pos.z], yaw: app.player.yaw || 0 }; else if (b) { try { const e = app.entities.get(b); out[r] = { pos: e.transform.position.slice(), yaw: (e.transform.rotation || [0, 0, 0])[1] || 0 }; } catch (e) { /* not placed here */ } } } return out; },
    place(role, bind, pos, yaw) { if (bind === 'player' && app.player) { const g = app.player.groundAt ? app.player.groundAt(pos[0], pos[2]) : pos[1]; app.player.pos.set(pos[0], Math.max(g, pos[1] - 1.6 > g ? pos[1] - 1.6 : g), pos[2]); app.player.yaw = yaw; app.player.vel && app.player.vel.set(0, 0, 0); app.phys && app.phys.teleport && app.phys.teleport(app.player); } else if (bind) { try { app.entities.set(bind, { position: [pos[0], pos[1], pos[2]], rotation: [0, yaw, 0] }); } catch (e) { if (!st.unsupported.includes(bind)) st.unsupported.push(bind); } } },
    camera(c) { st.cam = c; },
    entities: () => { try { return [{ id: 'player', prefab: 'player', pos: app.player ? [app.player.pos.x, app.player.pos.y, app.player.pos.z] : null }, ...app.entities.list().map(e => ({ id: e.id, prefab: e.prefab, pos: e.position }))]; } catch (e) { return []; } },
    playerPos: () => app.player ? [app.player.pos.x, app.player.pos.z] : null, idle: () => app.mode === 'explore' && app.session.owner() === 'play' && !app.cinematic,
    effect(e, o) {
      if (e.kind === 'door') { st.doors[e.target] = e.open; const r = window.n0 && window.n0.exec({ cmd: 'store.door', id: e.target, open: e.open }); if (r && !r.ok && !st.unsupported.includes(e.target)) st.unsupported.push(e.target); }
      else if (e.kind === 'audio') { if (e.mode === 'ambience') { st.ambience = e.audio; st.setAmbience(e.audio, e.vol); } else if (o.live) st.cue(e.audio, e.vol); }
      else if (e.kind === 'dialogue') { if (!st.said.includes(e.id)) st.said.push(e.id); if (o.live && app.sequence) app.sequence.caption(e.role, e.text); }
    },
    cue(id, vol = 1) { const fx = app.fx, c = fx && fx.audio; if (!c || c.state !== 'running') return; for (const [ty, a, b, d, m, delay] of CUES[id] || CUES.click) fx.tone(ty, a, b, d, m * vol, { delay: delay || 0 }); },
    setAmbience(id, vol = 1) { const fx = app.fx, c = fx && fx.audio; if (st.noise) { try { st.noise.stop(); } catch (e) { /* already stopped */ } st.noise = null; } if (!id || !c || c.state !== 'running') return; const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.5; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 0.4; g.gain.value = 0.05 * vol; s.connect(f); f.connect(g); g.connect(fx.out || c.destination); s.start(); st.noise = s; },
    begin() { app.cinematic = true; st.said = st.said || []; },
    end() { app.cinematic = false; st.cam = null; app.rig && app.rig.snap && app.rig.snap(); },
    control(c) { st.place(c.role, c.bind, c.pos, c.yaw); if (c.bind === 'player' && app.rig) { app.rig.snap && app.rig.snap(); } },
    applyCamera(camera) { if (st.cam) aimCamera(camera, st.cam); },
    cameraPose: () => poseOfCamera(app.camera), thumb: () => thumbOf(app.renderer),
    outcome() { const p = app.player; return { route: 'core', doors: { ...st.doors }, ambience: st.ambience, said: [...st.said], player: p ? [Math.round(p.pos.x * 100) / 100, Math.round(p.pos.z * 100) / 100] : null, unsupported: [...st.unsupported] }; },
  };
  return st;
}

// the service: one per app, owns the active player, the on-screen skip button and captions, and which stage is current
export function createSequenceService(app) {
  const stages = new Map(), ui = { bars: null, skip: null, cap: null, t: 0 }; let player = null, last = null;
  const el = (tag, css, html) => { const n = document.createElement(tag); n.style.cssText = css; if (html) n.innerHTML = html; return n; };
  const mount = () => {
    ui.bars = el('div', 'position:fixed;inset:0;z-index:10003;pointer-events:none;background:linear-gradient(#000 0 7%,transparent 7% 93%,#000 93% 100%)');
    ui.cap = el('div', 'position:fixed;left:50%;bottom:calc(10% + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:10004;max-width:min(560px,86vw);text-align:center;color:#fff;font:500 17px/1.35 system-ui,sans-serif;text-shadow:0 1px 3px #000;pointer-events:none');
    ui.skip = el('button', 'position:fixed;right:max(16px,env(safe-area-inset-right));bottom:calc(16px + env(safe-area-inset-bottom));z-index:10005;min-width:88px;min-height:44px;border-radius:14px;border:1px solid rgba(255,255,255,.3);background:rgba(18,18,20,.62);backdrop-filter:blur(12px);color:#f4efe6;font:600 14px system-ui;cursor:pointer', 'Skip'); ui.skip.id = 'seq-skip'; ui.skip.setAttribute('aria-label', 'Skip sequence'); ui.skip.onclick = () => S.skip();
    document.body.append(ui.bars, ui.cap, ui.skip); ui.skip.focus({ preventScroll: true });
  };
  const unmount = () => { for (const k of ['bars', 'skip', 'cap']) if (ui[k]) { ui[k].remove(); ui[k] = null; } };
  const key = e => { if (!S.active) return; if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && film.skip !== false) S.skip(); } };
  let prompt = null, fired = false;
  const hidePrompt = () => { if (prompt) { prompt.remove(); prompt = null; } };
  const watch = () => { const T = DIRECTION.trigger, st = S.stage(); if (S.active || !T || !st || !st.playerPos || (T.once && fired) || !DIRECTION.shots.length || DIRECTION.check().length || !st.idle()) return hidePrompt(); const p = st.playerPos(); if (!p || Math.hypot(p[0] - T.at[0], p[1] - T.at[1]) > T.radius) return hidePrompt();
    if (!prompt) { prompt = el('button', 'position:fixed;left:50%;bottom:calc(120px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:10001;min-height:44px;min-width:120px;padding:0 18px;border-radius:14px;border:1px solid rgba(255,255,255,.3);background:rgba(18,18,20,.66);backdrop-filter:blur(12px);color:#f4efe6;font:600 15px system-ui;cursor:pointer', ''); prompt.id = 'seq-prompt'; prompt.onclick = () => S.trigger(); document.body.appendChild(prompt); } prompt.textContent = T.label + ' · ' + T.key.toUpperCase(); };
  setInterval(watch, 200);
  const key2 = e => { const T = DIRECTION.trigger; if (!prompt || !T || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target && e.target.tagName)) return; if (e.key.toLowerCase() === T.key) { e.preventDefault(); e.stopImmediatePropagation(); S.trigger(); } };
  addEventListener('keydown', key2, true);
  addEventListener('keydown', key, true);
  let cur = null, film = {};   // the location and options of what is playing now
  const S = {
    stages, get active() { return !!player && player.active; }, get player() { return player; },
    useStage(name, st) { stages.set(name, st); }, dropStage(name) { if (stages.get(name) && S.active) S.stop(); stages.delete(name); },
    stage() { return stages.get('first-light') || stages.get('core'); }, route() { const s = S.stage(); return s ? s.route : 'core' }, canBind(id) { const s = S.stage(); return !!(s && s.canBind && s.canBind(id)); },
    // return to a still's bookmark: the player stands where the camera was, facing the same way
    goto(m) { const st = S.stage(); if (!st) return { ok: false, msg: 'No scene is running.' }; if (S.active) return { ok: false, msg: 'A sequence is playing.' }; st.control({ role: 'player', bind: 'player', pos: [m.pos[0], m.pos[1] - 1.5, m.pos[2]], yaw: m.yaw }); return { ok: true, msg: 'Standing at the bookmark.' }; },
    capabilities() { return Object.fromEntries([...stages.entries()].map(([k, s]) => [k, s.caps])); },
    caption(role, text) { if (!ui.cap) return; const who = DIRECTION.roles[role] ? DIRECTION.roles[role].label : role; ui.cap.textContent = who + ': ' + text; clearTimeout(ui.t); ui.t = setTimeout(() => { if (ui.cap) ui.cap.textContent = ''; }, 2800); },
    say(who, text, secs) { if (!ui.cap) return; ui.cap.textContent = who ? who + ': ' + text : text; clearTimeout(ui.t); ui.t = setTimeout(() => { if (ui.cap) ui.cap.textContent = ''; }, secs * 1000); },
    dark(k) { if (!ui.dark) { if (k <= 0) return; ui.dark = el('div', 'position:fixed;inset:0;z-index:10002;pointer-events:none;background:#000'); document.body.append(ui.dark); } ui.dark.style.opacity = k; if (k <= 0) { ui.dark.remove(); ui.dark = null; } },
    get film() { return S.active ? film.id || null : null; }, preview: null,   // preview: a view the cutscene editor holds on screen
    play(o = {}) { if (S.active) return { ok: false, code: 'sequence.busy', msg: 'A sequence is already playing.' }; const st = o.stage || S.stage(); if (!st) return { ok: false, code: 'sequence.nostage', msg: 'No location is running. Start a scene first.' };
      if (app.mode !== 'explore' && st.route === 'core') return { ok: false, code: 'sequence.idle', msg: 'Press Play first: a sequence plays in the running world.' };
      cur = st; film = o;
      player = new SequencePlayer(o.D || DIRECTION, st, { onEnd: how => { S.dark(0); unmount(); app.session.leave('sequence'); last = { how, dropped: player.dropped, log: player.log, outcome: st.outcome() }; app.events && app.events.emit(o.id ? 'cutscene.end' : 'sequence.end', { how, ...(o.id ? { cutscene: o.id } : {}) }); o.onEnd?.(how); } });
      const r = player.start(); if (!r.ok) { player = null; return r; } S._last = 0; app.session.enter('sequence'); mount(); if (o.skip === false) ui.skip.hidden = true; if (o.bars === false) ui.bars.hidden = true; app.events && app.events.emit(o.id ? 'cutscene.start' : 'sequence.start', o.id ? { cutscene: o.id } : {}); return r; },
    trigger() { hidePrompt(); fired = true; return S.play(); },
    skip() { if (!S.active) return { ok: false, code: 'sequence.idle', msg: 'Nothing is playing.' }; return player.skip(); },
    stop() { if (!S.active) return { ok: true, msg: 'Nothing is playing.' }; player.stop(); S.dark(0); unmount(); app.session.leave('sequence'); return { ok: true, msg: 'Stopped.' }; },
    // time is the frame time, but never less than the wall clock up to a quarter second, so a slow machine (or software GL) still plays the sequence in about its real length
    tick(dt) { if (app.play?.paused) { S._last = 0; return 0; } const now = performance.now(), real = Math.min(0.25, (now - (S._last || now)) / 1000); S._last = now; return Math.max(dt, real); },
    update(dt) { if (S.active) player.update(S.tick(dt)); else S._last = 0; },
    apply(camera, dt) { if (!S.active) { if (S.preview) aimCamera(camera, S.preview); return; } player.update(S.tick(dt)); if (!S.active) return; const st = cur; if (st && st.applyCamera) st.applyCamera(camera); },
    state() { const st = S.stage(); return { ok: true, msg: '', active: S.active, t: player ? Math.round(player.t * 100) / 100 : 0, duration: player && player.plan ? player.plan.duration : 0, route: S.route(), last, outcome: st ? st.outcome() : null }; },
    // a small rendered still of a frame (for previews): moves the camera for one render, then puts it back
    async renderFrame(f) { const st = S.stage(); if (!st || !f.camera || !app.renderer) return null; const cam = st.camera3 ? st.camera3() : app.camera, keep = poseOfCamera(cam), fov = cam.fov; aimCamera(cam, f.camera); app.renderer.render(st.scene3 ? st.scene3() : app.scene, cam); const url = thumbOf(app.renderer, 320); aimCamera(cam, keep); cam.fov = fov; cam.updateProjectionMatrix(); return url; },
    dispose() { removeEventListener('keydown', key, true); removeEventListener('keydown', key2, true); hidePrompt(); unmount(); },
  };
  S.useStage('core', coreStage(app));
  return S;
}
