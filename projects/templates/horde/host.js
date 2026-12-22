// Horde host: lets the game own the screen the way First Light does. It borrows the Core renderer (no second canvas or loop), pushes the `horde` input
// context so the editor ignores the keyboard and pointer, applies the quality preset, renders (post stack on high, plain on low), and gives everything back on close.
// Commands: horde.start {mode: horde|horde-tps}, horde.state, horde.view {view}, horde.quality {quality}, horde.restart, horde.exit.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HordeGame } from './game.js';
import { HordeHud } from './hud.js';
import { HordeInput, BINDINGS } from './input.js';
import { QUALITY, detectQuality } from './data.js';

export function createHordeHost(app) {
  let game = null, hud = null, input = null, saved = null, env = null, mode = 'horde', last = { w: 0, h: 0 };
  const host = {
    get active() { return !!game; }, get game() { return game; }, get hud() { return hud; }, get input() { return input; }, BINDINGS,
    start(id = 'horde', o = {}) {
      if (game) return { ok: true, msg: 'already running' };
      const r = app.renderer; mode = id; saved = { pr: r.getPixelRatio(), tm: r.toneMapping, ex: r.toneMappingExposure, sh: r.shadowMap.enabled, ac: r.autoClear };
      document.body.classList.add('horde-active'); app.input && app.input.keys && app.input.keys.clear(); app.session && app.session.enter('horde');
      try {
        const quality = o.quality || detectQuality(), Q = QUALITY[quality]; hud = new HordeHud(); input = new HordeInput(r.domElement, o); input.mountTouch(hud.root.querySelector('.h-touch')); input.wantLock = !hud.touch;
        r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = quality === 'high'; r.setPixelRatio(Math.min(devicePixelRatio || 1, Q.pr));
        game = new HordeGame({ renderer: r, canvas: r.domElement, quality, view: o.view || (id === 'horde-tps' ? 'third' : 'first'), rounds: o.rounds ?? (id === 'horde-tps' ? 3 : 0), hud, input, seed: o.seed, muted: o.muted, exit: () => host.close(), aspect: r.domElement.clientWidth / Math.max(1, r.domElement.clientHeight), on: (t, d) => app.events && app.events.emit('horde.' + t, d) });
        const pm = new THREE.PMREMGenerator(r); env = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); game.vm.setEnvironment(env, 0.5); game.scene.environment = env; game.scene.environmentIntensity = 0.12;
        input.onUnlock = () => { if (app.phone && app.phone.open) return; if (game && !game.paused && game.state === 'play' && !hud.touch && game.P.alive) game.togglePause(); };
        hud.setView(game.view); hud.toast(hud.touch ? 'Drag to look · left side to move' : 'Click to capture the mouse', 3000); game.audio.ambient(true);
        addEventListener('resize', host.resize); host.resize(); if (quality !== 'low' && !/[?&]hero=0/.test(location.search) && !o.noHeroes) game.loadHeroes(quality === 'high' ? 3 : 2); if (/[?&]hordedebug\b/.test(location.search)) window.__horde = game; window.__hordeGame = game;
        return { ok: true };
      } catch (e) { console.error(e); host.close(true); app.ui.toast('Horde: ' + e.message); return { ok: false, msg: e.message }; }
    },
    resize() { if (hud) hud.layout(); if (input && hud) input.wantLock = !hud.touch; },
    update(dt) {
      if (!game) return; const cv = app.renderer.domElement; game.aspect = cv.clientWidth / Math.max(1, cv.clientHeight);
      if (document.visibilityState === 'hidden' && !game.paused && game.state === 'play' && game.P.alive) game.togglePause();
      game.frame(dt);
    },
    render() {
      const r = app.renderer, g = game, Q = QUALITY[g.quality], post = app.post; g.camera.updateMatrixWorld();
      if (Q.post && post) { post.scene = g.scene; post.camera = g.camera; post.overlay = g.view === 'first' ? g.vm.scene : null; post.overlayCamera = g.vm.camera; post.strength = 0.45; post.threshold = 0.85; post.radius = 0.6; post.set({}); post.vignette = 0.42; post.grain = 0.018; post.render(); return; }
      r.autoClear = true; r.render(g.scene, g.camera); if (g.view === 'first') { r.autoClear = false; r.clearDepth(); r.render(g.vm.scene, g.vm.camera); r.autoClear = true; }
    },
    setQuality(q) { if (!game || !QUALITY[q] || q === game.quality) return { ok: false }; const view = game.view, was = mode; host.close(true); host.start(was, { quality: q, view }); return { ok: true }; },
    close(silent) {
      if (game) { removeEventListener('resize', host.resize); game.audio.ambient(false); game.dispose(); game = null; } if (input) { input.dispose(); input = null; } if (hud) { hud.dispose(); hud = null; } if (env) { env.dispose(); env = null; }
      if (app.post) { app.post.scene = null; app.post.camera = null; app.post.overlay = null; app.post.overlayCamera = null; app.post.vignette = 0; app.post.grain = 0; }
      app.session && app.session.leave('horde'); document.body.classList.remove('horde-active'); window.__hordeGame = null;
      if (saved) { const r = app.renderer; r.setPixelRatio(saved.pr); r.toneMapping = saved.tm; r.toneMappingExposure = saved.ex; r.shadowMap.enabled = saved.sh; r.autoClear = saved.ac; r.setSize(innerWidth, innerHeight, false); saved = null; }
      if (!silent) app.ui.showStart(app.core.hasSave());
    },
    exec(c) {
      const cmd = c.cmd;
      if (cmd === 'horde.start') return host.start(c.mode === 'horde-tps' ? 'horde-tps' : 'horde', c);
      if (!game) return { ok: false, msg: 'Horde is not running. Start it with {"cmd":"horde.start"}.' };
      if (cmd === 'describe' || cmd === 'horde.describe') return { ok: true, commands: ['horde.start', 'horde.state', 'horde.view', 'horde.quality', 'horde.restart', 'horde.pause', 'horde.exit'] };
      if (cmd === 'horde.state' || cmd === 'state') return { ok: true, state: game.snapshot() };
      if (cmd === 'horde.view') { game.setView(c.view === 'third' ? 'third' : c.view === 'first' ? 'first' : (game.view === 'first' ? 'third' : 'first')); return { ok: true, view: game.view }; }
      if (cmd === 'horde.quality') return host.setQuality(c.quality);
      if (cmd === 'horde.restart') { game.reset(); return { ok: true }; }
      if (cmd === 'horde.pause') { game.togglePause(); return { ok: true, paused: game.paused }; }
      if (cmd === 'horde.exit') { host.close(); return { ok: true }; }
      return { ok: false, msg: 'Horde is running: only horde.* commands work. Run {"cmd":"horde.describe"}.' };
    },
  };
  return host;
}
