import {gameStorage} from './game-storage.js';
// LEVIATHAN's on-screen layer on top of the shared geo world: a heading-up minimap (Core's own drawMap, as the race HUD and phone map use), and the optional street run
// (K): a route, a pale beam at the next checkpoint, a clock line in the minimap, a best time kept on this device. Styling reuses the shared glass tokens; no new visual style.
import * as THREE from 'three';
import { drawMap } from './minimap.js';
import { planRun } from './city/streetrun.js';

const BEST = 'n0ise.leviathan.best';
const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

export class LeviathanUI {
  constructor(geo) {
    this.g = geo; this.run = null; this.t = 0; this.seed = 1; this.size = 150;
    if (!document.getElementById('lev-css')) { const st = document.createElement('style'); st.id = 'lev-css'; st.textContent = `
#lev-map{position:fixed;z-index:24;left:max(14px,env(safe-area-inset-left));top:calc(64px + env(safe-area-inset-top));width:150px;height:150px;border-radius:50%;pointer-events:none;background:rgba(18,18,20,.45);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.18);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 6px 22px rgba(0,0,0,.28)}
#lev-run{position:fixed;z-index:24;left:max(14px,env(safe-area-inset-left));top:calc(222px + env(safe-area-inset-top));padding:9px 13px;border-radius:14px;font:600 12px/1.35 system-ui,sans-serif;color:#f4efe6;letter-spacing:.02em;pointer-events:none;background:rgba(18,18,20,.5);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.16);box-shadow:inset 0 1px 0 rgba(255,255,255,.22);display:none}
#lev-heat{position:fixed;z-index:24;left:max(14px,env(safe-area-inset-left));top:calc(264px + env(safe-area-inset-top));padding:7px 12px;border-radius:14px;font:700 13px/1 system-ui,sans-serif;letter-spacing:.06em;color:#dfe8ff;pointer-events:none;background:rgba(16,22,40,.6);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(110,150,255,.4);box-shadow:inset 0 1px 0 rgba(255,255,255,.2)}
#lev-run small{font-weight:500;opacity:.7}
@media (max-width:640px){#lev-map{width:104px;height:104px;top:calc(56px + env(safe-area-inset-top))}#lev-run{top:calc(168px + env(safe-area-inset-top))}}` ; document.head.appendChild(st); }
    this.cv = document.createElement('canvas'); this.cv.id = 'lev-map'; this.cv.width = this.cv.height = this.size * 2; this.cv.setAttribute('aria-label', 'Minimap'); document.body.appendChild(this.cv);
    this.panel = document.createElement('div'); this.panel.id = 'lev-run'; document.body.appendChild(this.panel);
    this.heatEl = document.createElement('div'); this.heatEl.id = 'lev-heat'; this.heatEl.style.display = 'none'; document.body.appendChild(this.heatEl); this.stars = 0;
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 90, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xf1e7cf, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, fog: true })); this.beam.visible = false; this.beam.frustumCulled = false; geo.group.add(this.beam);
    this.onKey = e => { if (!geo.active || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '')) return; if (e.key.toLowerCase() === 'k') { e.preventDefault(); this.toggleRun(); } };
    window.addEventListener('keydown', this.onKey);
    this.best = (() => { try { return JSON.parse(gameStorage.getItem(BEST) || 'null'); } catch { return null; } })();
  }
  toggleRun() {
    const g = this.g; if (this.run && !this.run.done && !this.run.cancelled) { this.run.cancel(); this.run = null; this.beam.visible = false; this.panel.style.display = 'none'; g.say('Street run ended', 2500); return; }
    const from = g.driving ? { x: g.car.x, z: g.car.z } : { x: g.walker.x, z: g.walker.z };
    const run = planRun(g.graph, from, this.seed++ + Math.floor(from.x));
    if (!run) { g.say('No route found here. Drive to a busier street and press K again.', 4000); return; }
    this.run = run; g.say('Street run · ' + (run.length / 1000).toFixed(1) + ' km · par ' + fmt(run.par) + ' · K to stop', 5000);
  }
  update(dt) {
    const g = this.g, pos = g.driving ? { x: g.car.x, z: g.car.z } : { x: g.walker.x, z: g.walker.z };
    const r = this.run; if (r && !r.cancelled) {
      for (const e of r.update(pos, dt)) {
        if (e.type === 'checkpoint' && !r.done) g.say('Checkpoint ' + (e.index + 1) + '/' + r.cp.length + ' · ' + fmt(e.split), 1800);
        if (e.type === 'finish') { const prev = this.best && this.best.len && Math.abs(this.best.len - r.length) < 1 ? this.best : null, better = !prev || e.time < prev.time; if (better) { this.best = { time: e.time, len: r.length }; try { gameStorage.setItem(BEST, JSON.stringify(this.best)); } catch {} }
          g.say('Finished ' + fmt(e.time) + ' · ' + (e.delta <= 0 ? fmt(-e.delta) + ' under par' : fmt(e.delta) + ' over par') + (better && prev ? ' · new best' : ''), 7000); this.beam.visible = false; }
      }
      const T = r.target; if (T) { this.beam.visible = true; this.beam.position.set(T.x - g.origin.x, g.heightAt(T.x, T.z) + 45, T.z - g.origin.z); }
      this.panel.style.display = 'block'; this.panel.innerHTML = r.done ? 'Run finished · <small>K to start another</small>' : `${fmt(r.t)} <small>· checkpoint ${r.next + 1}/${r.cp.length} · par ${fmt(r.par)}</small>`;
    }
    const po = g.police, st = po ? po.stars : 0; if (st !== this.stars) { this.stars = st; this.heatEl.style.display = st ? 'block' : 'none'; this.heatEl.textContent = '\u2605'.repeat(st) + '  Wanted'; }
    this.t += dt; if (this.t < 0.1) return; this.t = 0; this.drawMap(pos);
  }
  drawMap(pos) {
    const g = this.g, cam = g.a.camera, f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), heading = Math.atan2(f.x, f.z), roads = [], dots = [], cells = g.graph.cells, R = 150;
    const cx = Math.floor(pos.x / 128), cz = Math.floor(pos.z / 128), seen = new Set();
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const c = cells.get((cx + i) + ',' + (cz + j)); if (!c) continue; for (const e of c) { if (seen.has(e) || !e.cls.car) continue; seen.add(e); roads.push([e.a.x, e.a.z, e.b.x, e.b.z, Math.max(2, e.cls.w * 0.55)]); } }
    for (const a of g.sim.actors.values()) { if (a.kind !== 'car' || a.tier === 'far' || Math.abs(a.x - pos.x) > R || Math.abs(a.z - pos.z) > R) continue; dots.push({ x: a.x, z: a.z, c: a.vc === 'taxi' ? '#e8c34a' : 'rgba(255,255,255,.55)', r: 2.4 }); }
    if (g.store) dots.push({ x: g.store.cx, z: g.store.cz, c: '#f0b86a', r: 4.2 });
    const po = g.police; if (po) { for (const s of po.stations) if (Math.abs(s.x - pos.x) < 400 && Math.abs(s.z - pos.z) < 400) dots.push({ x: s.x, z: s.z, c: '#5b8cff', r: 5 }); for (const q of po.units) dots.push({ x: q.x, z: q.z, c: Math.floor(po.flash * 6) % 2 ? '#ff4a4a' : '#5b8cff', r: 3.6 }); }
    const r = this.run, route = r && !r.done && !r.cancelled ? r.route.map(p => [p.x, p.z]) : null; if (r && r.target && !r.cancelled) dots.push({ x: r.target.x, z: r.target.z, c: '#f0b86a', r: 5 });
    dots.push({ x: pos.x, z: pos.z, c: '#ffffff', r: 4 });
    const ctx = this.cv.getContext('2d'); ctx.setTransform(2, 0, 0, 2, 0, 0); drawMap(ctx, this.size, { center: [pos.x, pos.z], heading, scale: 0.55, roads, dots, route });
  }
  dispose() { window.removeEventListener('keydown', this.onKey); this.cv.remove(); this.panel.remove(); this.heatEl.remove(); this.g.group.remove(this.beam); this.beam.geometry.dispose(); this.beam.material.dispose(); }
}
