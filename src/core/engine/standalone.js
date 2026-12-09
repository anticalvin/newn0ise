// createStandalone: the boilerplate every small self-owned game needs, so a template is one file of game code.
// It borrows the Core renderer (no second canvas or loop), owns a scene + camera, pushes its own input context so the editor stands down,
// reads keyboard and a touch stick, draws a one-line HUD and an Exit button, and hands everything back on close.
//   const host = createStandalone(app, { name, build(ctx) -> { update(dt, input), dispose?, hud?() -> string }, view })
//   ctx = { THREE, scene, camera, renderer, canvas, app, input, exit() }
//   input = { x, y (-1..1, y is forward), jump (edge), act (edge), tap: {x, y} | null (ndc of the last tap), keys: Set }
import * as THREE from 'three';

export function createStandalone(app, def) {
  let state = null;
  const host = {
    get active() { return !!state; }, get game() { return state && state.game; },
    start(opts = {}) {
      if (state) return { ok: true };
      const r = app.renderer, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(def.fov || 60, innerWidth / innerHeight, 0.1, 2000);
      const input = { x: 0, y: 0, jump: false, act: false, tap: null, keys: new Set() }, cv = r.domElement;
      const saved = { pr: r.getPixelRatio(), ex: r.toneMappingExposure, sh: r.shadowMap.enabled };
      const el = document.createElement('div'); el.className = 'n0-standalone';
      el.innerHTML = `<style>.n0-standalone{position:fixed;inset:0;z-index:30;pointer-events:none;font:600 13px/1.3 ui-monospace,Menlo,monospace;color:#fff}.n0-standalone .t{position:absolute;left:12px;top:calc(12px + env(safe-area-inset-top));padding:8px 14px;border-radius:999px;background:rgba(20,20,22,.58);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid #fff3}.n0-standalone button{pointer-events:auto;position:absolute;right:12px;top:calc(12px + env(safe-area-inset-top));min-width:44px;min-height:44px;border-radius:22px;border:1px solid #fff4;background:rgba(20,20,22,.58);color:#fff;font:inherit;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}</style><div class="t"></div><button>Exit</button>`;
      document.body.appendChild(el); const tEl = el.querySelector('.t');
      const key = (e, down) => { const k = e.key.toLowerCase(); if (down) { if (!input.keys.has(k)) { if (k === ' ') input.jump = true; if (k === 'e' || k === 'enter') input.act = true; } input.keys.add(k); if (k === 'escape') host.close(); } else input.keys.delete(k); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault(); };
      const kd = e => key(e, true), ku = e => key(e, false); addEventListener('keydown', kd); addEventListener('keyup', ku);
      // touch: drag in the left half = stick, tap = act at that point, two-finger or right-half tap = jump
      let stick = null; const ndc = e => ({ x: e.clientX / innerWidth * 2 - 1, y: -(e.clientY / innerHeight) * 2 + 1 });
      const pd = e => { if (e.target.closest('button')) return; if (e.clientX < innerWidth / 2) stick = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false }; else { input.jump = true; } input.tap = ndc(e); };
      const pm = e => { if (stick && e.pointerId === stick.id) { const dx = e.clientX - stick.x, dy = e.clientY - stick.y; if (Math.hypot(dx, dy) > 8) stick.moved = true; input.x = Math.max(-1, Math.min(1, dx / 50)); input.y = Math.max(-1, Math.min(1, -dy / 50)); } };
      const pu = e => { if (stick && e.pointerId === stick.id) { if (!stick.moved) input.act = true; stick = null; input.x = input.y = 0; } };
      cv.addEventListener('pointerdown', pd); addEventListener('pointermove', pm); addEventListener('pointerup', pu); addEventListener('pointercancel', pu);
      el.querySelector('button').onclick = () => host.close();
      app.input && app.input.keys && app.input.keys.clear(); app.session.enter(def.name); document.body.classList.add(def.name + '-active', 'n0-standalone-active');
      const ctx = { THREE, scene, camera, renderer: r, canvas: cv, app, input, exit: () => host.close() };
      state = { scene, camera, input, el, tEl, saved, kd, ku, pd, pm, pu, cv, game: null };
      try { state.game = def.build(ctx, opts); } catch (e) { console.error(e); const m = e.message; host.close(true); app.ui.toast(def.name + ': ' + m); return { ok: false, msg: m }; }
      return { ok: true };
    },
    update(dt) {
      if (!state) return; const { input, camera, game } = state, cv = app.renderer.domElement, a = cv.clientWidth / Math.max(1, cv.clientHeight);
      if (a !== camera.aspect) { camera.aspect = a; camera.updateProjectionMatrix(); }
      const k = input.keys, kx = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0), ky = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0);
      const live = { ...input, x: kx || input.x, y: ky || input.y }; game.update(Math.min(dt, 0.05), live); input.jump = input.act = false; input.tap = null;
      if (game.hud) state.tEl.textContent = game.hud();
    },
    render() { if (state) app.renderer.render(state.scene, state.camera); },
    close(silent) {
      if (!state) return; const s = state; state = null; try { s.game && s.game.dispose && s.game.dispose(); } catch (e) { console.warn(e); }
      removeEventListener('keydown', s.kd); removeEventListener('keyup', s.ku); s.cv.removeEventListener('pointerdown', s.pd); removeEventListener('pointermove', s.pm); removeEventListener('pointerup', s.pu); removeEventListener('pointercancel', s.pu);
      s.el.remove(); app.session.leave(def.name); document.body.classList.remove(def.name + '-active', 'n0-standalone-active');
      s.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); });
      const r = app.renderer; r.setPixelRatio(s.saved.pr); r.toneMappingExposure = s.saved.ex; r.shadowMap.enabled = s.saved.sh; r.setSize(innerWidth, innerHeight, false);
      if (!silent) app.ui.showStart(app.core.hasSave());
    },
    exec(c, core) { return def.exec ? def.exec(state && state.game, c, core, host) : { ok: false, msg: def.name + ' has no commands' }; },
  };
  return host;
}
