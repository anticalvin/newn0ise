// MMA host: lets the game own the screen like Horde and First Light do. It borrows the Core renderer (no second canvas or loop), pushes the `mma` input context so the
// editor stands down, applies the quality preset, renders, and gives everything back on close.
// Commands: mma.start {level, round, seed, muted, quality}, mma.state, mma.tune {path, value}, mma.bind {action, key}, mma.level {level}, mma.rematch, mma.pause,
// mma.replay, mma.input {down|up|axis}, mma.step {n, a, b} (manual stepping for tests), mma.latency, mma.exit.
import * as THREE from 'three';
import { MmaGame } from './game.js';
import { MmaHud } from './hud.js';
import { MmaInput } from './input.js';
import { SynthAudio } from '../../../src/core/synthaudio.js';
import { BTN, TUNING, AI } from './data.js';
import { TownPlay } from './townplay.js';
import { memoryLine } from './loop.js';

const QUALITY = { low: { pr: 1, shadows: false }, med: { pr: 1.5, shadows: true }, high: { pr: 2, shadows: true } };
const detect = () => (innerWidth * innerHeight > 2e6 && !matchMedia('(pointer:coarse)').matches ? 'high' : 'med');

export function createMmaHost(app) {
  let game = null, hud = null, input = null, saved = null, audio = null, quality = 'med', town = null;
  const townFor = () => town || (town = new TownPlay(app, { onVenue: camp => { const r = host.start({ muted: false }); if (camp && r.ok) game.openCamp(); return r; } }));
  const host = {
    get active() { return !!game; }, get town() { return town; }, get townActive() { return !!(town && town.active); }, tickTown(dt) { if (town && town.active) town.update(dt); }, get game() { return game; }, get hud() { return hud; }, get input() { return input; },
    start(o = {}) {
      if (game) return { ok: true, msg: 'already running' };
      const r = app.renderer; saved = { pr: r.getPixelRatio(), tm: r.toneMapping, ex: r.toneMappingExposure, sh: r.shadowMap.enabled, st: r.shadowMap.type, ac: r.autoClear };
      document.body.classList.add('mma-active'); app.input && app.input.keys && app.input.keys.clear(); app.session && app.session.enter('mma');
      try {
        quality = o.quality || detect(); const Q = QUALITY[quality];
        r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0; r.shadowMap.enabled = Q.shadows; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setPixelRatio(Math.min(devicePixelRatio || 1, Q.pr)); r.setSize(innerWidth, innerHeight, false);
        audio = new SynthAudio({ quality, muted: !!o.muted });
        const cb = { onAction: a => host.action(a), onRebind: a => game && game.rebind(a) };
        hud = new MmaHud({ ...cb, touch: o.touch || /[?&]touch\b/.test(location.search), names: ['You', 'Rival'] });
        input = new MmaInput(r.domElement, { onPause: () => game && game.togglePause(), onRematch: () => game && game.mode === 'over' && game.rematch() }); input.mountTouch(hud.root.querySelector('.m-touch'));
        const tuning = {}; if (o.round) tuning.round = o.round; if (o.buffer != null) tuning.buffer = o.buffer;
        game = new MmaGame({ app, renderer: r, canvas: r.domElement, quality, input, hud, audio, level: AI[o.level] ? o.level : 'normal', seed: o.seed || 1, tuning, manual: !!o.manual, onRound: (seed, over) => { const t = townFor(), id = t.recordRound(seed, over); return { id, ...t.payout(id) }; }, campState: () => townFor().load().camp, onTraining: result => townFor().trainingResult(result), aspect: r.domElement.clientWidth / Math.max(1, r.domElement.clientHeight) });
        if (o.drill) { const d = game.setDrill(o.drill); if (!d.ok) throw Error(d.msg); }
        addEventListener('resize', host.resize); host.resize(); { const ls = town && town.state; const m = ls && ls.day > 1 && ls.facts.delivery ? memoryLine(ls) : null; if (m) hud.toast(m, 8000); } if (/[?&]mmadebug\b/.test(location.search) || o.debug) window.__mma = game;
        return { ok: true, quality };
      } catch (e) { console.error(e); host.close(true); app.ui.toast('MMA: ' + e.message); return { ok: false, msg: e.message }; }
    },
    action(a) {
      if (!game) return; if (a === 'camp') game.openCamp(); else if (a === 'camp-export') host.exportCamp({download:true}).then(r => hud?.toast(r.msg || 'Export ready')).catch(e => hud?.toast('Export failed: '+e.message)); else if (a === 'camp-close') game.closeCamp(); else if (a.startsWith('drill-')) game.setDrill(a === 'drill-fight' ? null : a.slice(6)); else if (a === 'opening') game.showOpening(); else if (a === 'rematch') game.rematch(); else if (a === 'replay') game.startReplay(); else if (a === 'door') host.openDoor(); else if (a === 'exit') host.close(); else if (a === 'pause') game.togglePause(); else if (a === 'resume') game.togglePause(false); else if (a === 'reset-keys') { input.resetBindings(); game.showPause(); }
    },
    exportCamp(opt = {}) {
      // The exact same bundled runtime, packaged through Core's existing self-contained player.
      // Progress remains local to the receiving player; this is not a save transfer.
      return app.projects.exportPlayer({ name: 'Marrow Street Training Camp', route: 'mma', commands: [{cmd:'mma.training',drill:'precision'}], download: opt.download !== false, returnHtml: !!opt.returnHtml });
    },
    async openDoor() { if (!game) return { ok: false }; host.close(true); await townFor().enter('venue'); return { ok: true }; },
    resize() { if (!game) return; const r = app.renderer; r.setSize(innerWidth, innerHeight, false); game.aspect = innerWidth / Math.max(1, innerHeight); game.camera.aspect = game.aspect; game.camera.updateProjectionMatrix(); },
    update(dt) {
      if (!game) return; const cv = app.renderer.domElement; game.aspect = cv.clientWidth / Math.max(1, cv.clientHeight); if (game.camera.aspect !== game.aspect) { game.camera.aspect = game.aspect; game.camera.updateProjectionMatrix(); }
      if (document.visibilityState === 'hidden' && !game.paused && game.mode === 'play') game.togglePause(true);
      game.frame(dt);
    },
    render() { const r = app.renderer; r.autoClear = true; game.camera.updateMatrixWorld(); r.render(game.scene, game.camera); game.afterRender(); },
    close(silent) {
      if (game) { removeEventListener('resize', host.resize); game.dispose(); game = null; } if (input) { input.dispose(); input = null; } if (hud) { hud.dispose(); hud = null; }
      if (audio && audio.ctx) { try { audio.ctx.close(); } catch (e) { /* closed */ } } audio = null; window.__mma = null;
      app.session && app.session.leave('mma'); document.body.classList.remove('mma-active');
      if (saved) { const r = app.renderer; r.setPixelRatio(saved.pr); r.toneMapping = saved.tm; r.toneMappingExposure = saved.ex; r.shadowMap.enabled = saved.sh; r.shadowMap.type = saved.st; r.autoClear = saved.ac; r.setSize(innerWidth, innerHeight, false); saved = null; }
      if (!silent) app.ui.showStart(app.core.hasSave());
    },
    exec(c) {
      const cmd = c.cmd;
      if (cmd === 'mma.start') return host.start(c);
      if (cmd === 'mma.town') return townFor().enter(c.at === 'home' ? 'home' : 'venue');
      if (cmd === 'mma.loop') { const t = townFor(); return { ok: true, loop: t.load(), wallet: app.save.get('wallet'), enc: t.rt.snapshot() }; }
      if (cmd === 'mma.town.act') { const t = townFor(); return t.act(c.act).then(() => ({ ok: true })); }
      if (cmd === 'mma.town.state') { const t = townFor(); return { ok: true, active: t.active, zone: t.zone && t.zone.id, place: t.state && t.state.place, car: t.carNow(), dialogue: t.rt.dialogue, wallet: app.save.get('wallet') }; }
      if (cmd === 'mma.town.choose') { townFor().choose(c.choice); return { ok: true }; }
      if (cmd === 'mma.town.use') { townFor().use(); return { ok: true }; }
      if (cmd === 'mma.town.exit') { const t = townFor(); return t.leave('exit').then(() => { t.dispose(); town = null; return { ok: true }; }); }
      if (cmd === 'mma.camp') return { ok: true, camp: townFor().load().camp };
      if (!game) return { ok: false, msg: 'MMA is not running. Start it with {"cmd":"mma.start"}.' };
      if (cmd === 'mma.loop') { const t = townFor(); return { ok: true, loop: t.load(), wallet: app.save.get('wallet'), enc: t.rt.snapshot() }; }
      if (cmd === 'mma.export') return host.exportCamp(c);
      if (cmd === 'mma.training') return game.setDrill(c.drill ?? null);
      if (cmd === 'mma.opening') {
        if (c.skip) return game.opening?.active ? game.opening.skip() : { ok: false, msg: 'No opening is playing.' };
        if (game.opening?.active) return { ok: false, msg: 'Opening is already playing.' };
        if (c.seconds != null && (!Number.isFinite(c.seconds) || c.seconds < .4 || c.seconds > 8)) return { ok: false, msg: 'Use 0.4 to 8 seconds.' };
        return game.showOpening(c.seconds) ? { ok: true, shot: game.opening.D.project() } : { ok: false, msg: 'Start before the bell, with the round unpaused.' };
      }
      if (cmd === 'mma.state') return { ok: true, state: game.snapshot() };
      if (cmd === 'mma.rematch') return game.rematch();
      if (cmd === 'mma.level') return game.setLevel(c.level);
      if (cmd === 'mma.pause') { game.togglePause(c.on); return { ok: true, paused: game.paused }; }
      if (cmd === 'mma.replay') return game.startReplay(c.frames);
      if (cmd === 'mma.latency') return { ok: true, latency: game.latency() };
      if (cmd === 'mma.bind') return input.setKey(c.action, c.key);
      if (cmd === 'mma.tune') {   // path: "T.round" | "T.buffer" | "moves.jab.dmg"
        const parts = String(c.path || '').split('.'), root = parts.shift() === 'moves' ? game.sim.moves : parts.length && game.T; let o = parts[0] === undefined ? null : root; if (!o) return { ok: false, msg: 'path starts with T. (tuning) or moves. e.g. "T.buffer" or "moves.jab.dmg"' };
        const key = parts.pop(); for (const p of parts) { o = o && o[p]; } if (!o || !(key in o) || typeof o[key] !== 'number') return { ok: false, msg: 'No numeric tuning at ' + c.path };
        o[key] = +c.value; if (o === game.T && !game.training) { if (key === 'round') game.baseRound = o[key]; if (key === 'startGap') game.baseGap = o[key]; } return { ok: true, path: c.path, value: o[key] };
      }
      if (cmd === 'mma.input') { const t = performance.now() / 1000, b = BTN[c.btn]; if (c.type === 'axis') input.c.push({ t, type: 'axis', x: c.x || 0, y: c.y || 0 }); else if (b) { input.onPress && c.type === 'down' && input.onPress(c.btn, t); input.c.push({ t, type: c.type === 'up' ? 'up' : 'down', btn: b }); } else return { ok: false, msg: 'btn is one of ' + Object.keys(BTN).join(', ') }; return { ok: true }; }
      if (cmd === 'mma.step') { const n = c.n | 0 || 1; for (let i = 0; i < n; i++) { const ia = typeof c.a === 'function' ? c.a(i) : c.a || { f: 0, s: 0, btn: 0 }, ib = typeof c.b === 'function' ? c.b(i) : c.b || { f: 0, s: 0, btn: 0 }; game.simStep(ia, ib); } game.present(1, 1 / 60); return { ok: true, state: game.snapshot() }; }
      if (cmd === 'mma.exit') { host.close(); return { ok: true }; }
      if (cmd === 'describe' || cmd === 'mma.describe') return { ok: true, commands: ['mma.start', 'mma.state', 'mma.camp', 'mma.training', 'mma.export', 'mma.tune', 'mma.bind', 'mma.level', 'mma.rematch', 'mma.pause', 'mma.replay', 'mma.latency', 'mma.input', 'mma.step', 'mma.exit'] };
      return { ok: false, msg: 'MMA is running: only mma.* commands work. Run {"cmd":"mma.describe"}.' };
    },
  };
  return host;
}
export { TUNING };
