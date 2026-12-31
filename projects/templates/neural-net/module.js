// NEURAL-NET: a shared place to be somebody else in. core.html?start=neural-net or neural-net.html. Docs: docs/NEURAL_NET.md
import { defineModule } from '../../../src/core/engine/module.js';
import { Game } from './game.js';

function createHost(app) {
  let g = null, kept = null;
  const host = {
    get active() { return !!g; }, get game() { return g; },
    start(o = {}) {
      if (g) return { ok: true, msg: 'Already running' }; const r = app.renderer, sp = new URLSearchParams(location.search); kept = { pr: r.getPixelRatio(), sh: r.shadowMap.enabled, auto: r.shadowMap.autoUpdate, clear: r.autoClear, tone: r.toneMapping, info: r.info.autoReset }; r.shadowMap.enabled = true; r.shadowMap.autoUpdate = true; r.autoClear = true; app.input?.keys?.clear?.(); app.session.enter('neural-net'); document.body.classList.add('neural-net-active', 'n0-standalone-active');
      try { g = new Game(app, host, { server: sp.get('server') || undefined, network: sp.get('network') || undefined, solo: sp.has('alone'), at: ['street', 'city'].includes(sp.get('at')) ? sp.get('at') : 'terminal', ...o }); } catch (e) { console.error(e); host.close(true); return { ok: false, msg: 'Neural-Net could not start: ' + e.message }; } return { ok: true, msg: 'Neural-Net' };
    },
    update(dt) { g && g.update(dt); }, render() { g && g.render(); },
    close(silent) { const was = g; g = null; if (was) was.dispose(); if (!kept) return; const r = app.renderer; r.shadowMap.enabled = kept.sh; r.shadowMap.autoUpdate = kept.auto; r.autoClear = kept.clear; r.setPixelRatio(kept.pr); r.setSize(innerWidth, innerHeight, false); kept = null; app.session.leave('neural-net'); document.body.classList.remove('neural-net-active', 'n0-standalone-active'); if (!silent) { if (document.body.dataset.neuralNet) location.href = 'index.html'; else app.ui.showStart(app.core.hasSave()); } },
    exec(c) {
      const op = c.cmd.slice(7); if (op === 'start') return host.start(c); if (!g) return { ok: false, msg: 'Neural-Net is not running. {"cmd":"neural.start","go":true}' };
      if (op === 'state') return { ok: true, ...g.state() }; if (op === 'stop') { host.close(); return { ok: true }; } if (op === 'enter') { g.enter(); return { ok: true }; }
      if (op === 'send') { if (!c.message || typeof c.message.k !== 'string') return { ok: false, msg: 'message needs {k, ...}: use, go, say, emote, be, party, sip, home' }; g.net.send(c.message); return { ok: true }; }
      if (op === 'look') { if (Number.isFinite(c.yaw)) g.yaw = c.yaw; if (Number.isFinite(c.pitch)) g.pitch = c.pitch; if (Number.isFinite(c.zoom)) g.zoom = Math.max(0.45, Math.min(1.9, c.zoom)); return { ok: true }; }
      if (op === 'city') { const P = g.P('city'); if (!P?.facts) return { ok: false, msg: 'The Open City is not built.' }; if (Number.isFinite(c.hour)) { P.fixed = c.hour; P.hour(true); } return { ok: true, ...P.facts() }; }
      if (op === 'place') { const room = g.net.room; if (!room) return { ok: false, msg: 'Only when playing alone: on a server the room decides where you are.' }; const p = room.players.get(g.id); if (!p || !Array.isArray(c.at)) return { ok: false, msg: 'at:[x, z]' }; p.x = g.pos.x = +c.at[0]; p.z = g.pos.z = +c.at[1]; p.seat = g.seat = null; if (Number.isFinite(c.y)) { g.pos.y = c.y; g.vel.set(0, 0, 0); } else if (g.P()?.made) g.pos.y = g.floorAt(g.sector, g.pos.x, g.pos.z); if (Number.isFinite(c.yaw)) g.face = g.yaw = c.yaw; return { ok: true }; }
      return { ok: false, msg: 'Unknown: ' + c.cmd };
    },
  };
  return host;
}
export default defineModule({
  name: 'neural-net', routes: ['neural-net'], prefix: 'neural.', capturesInput: true, keepsMode: true, expose: 'neural',
  commands: { 'neural.start': '{name?, avatar?:"human"|"shark"|"dog"|"tv", tint?, server?, solo?, go?:true} open the Neural-Net; go skips the title.', 'neural.state': 'where you are, who is there, what you carry, the bout.', 'neural.enter': 'leave the title screen.', 'neural.send': '{message:{k,...}} ask the room for something: use, go, say, emote, be, party, sip, home.', 'neural.look': '{yaw?, pitch?, zoom?} turn the camera.', 'neural.place': '{at:[x,z], yaw?} stand somewhere (playing alone only).', 'neural.city': '{hour?:0..1} what the Open City is showing; hour holds its clock for pictures.', 'neural.stop': 'leave.' },
  setup: (engine, app) => createHost(app), start: (host, route, o) => host.start(o), exec: (host, c) => host.exec(c),
  presentation: { context: 'neural-net', phase: 'pre', update: (host, dt) => host.update(dt), render: host => host.render() },
});
