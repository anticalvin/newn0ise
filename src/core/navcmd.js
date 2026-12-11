// nav.* commands: build the navigation mesh from the scene, ask for routes, show it, author off-mesh links, and put people on it.
// Everything here goes through Core.exec (undoable where it edits the scene) so the editor, the MCP bridge and tests drive the same code.
import { stream } from './rng.js';
const fin = v => Number.isFinite(+v), v3 = (p, d) => Array.isArray(p) && p.length >= 3 && p.every(fin) ? p.slice(0, 3).map(Number) : d;
const bad = (code, msg, path) => ({ ok: false, code, msg, path });
export const NAV_COMMANDS = {
  'nav.build': '{agentRadius?:0.3, agentHeight?:1.7, maxClimb?:0.45, maxSlope?:48, cellSize?:0.15} → builds the navigation mesh (Recast) from the scene\'s fixed colliders and ground. Doors are gates, not walls. Returns triangles, walkable area, build ms. Async: await it.',
  'nav.status': '{} → whether a mesh exists, whether the scene changed since, the library and counts of doors, links and walkers.',
  'nav.path': '{from:[x,y,z], to:[x,y,z], draw?:true} → a route over the mesh: points, length, partial (destination unreachable), doors crossed. Errors say why (no mesh, off the mesh, sealed).',
  'nav.debug': '{on?:true} → show or hide the navigation mesh, doors (amber posts) and links (pink lines) in the viewport.',
  'nav.link': '{from:[x,y,z], to:[x,y,z], kind?:"jump"|"climb"|"drop", bidirectional?:true, id?} → places an off-mesh link entity (a jump, a ladder, a drop) that the next nav.build compiles into the mesh. Experimental: the walker is carried across it.',
  'nav.pedestrians': '{count?:8, center?:[x,z], radius?:30, seed?:7, pace?:1.4} → puts walkers on the mesh (builds it if needed). Each is an ordinary actor entity with state.nav; Play makes them wander the mesh, route around obstacles, open doors and use stairs. One undo entry.',
  'nav.assign': '{id, mode?:"wander"|"route", route?:[[x,z],...], home?:[x,z], radius?, pace?, loop?} → turns an existing actor entity into a navigation walker, or retargets it.',
  'nav.walkers': '{} → every walker in the running scene: state, goal, trips, doors opened, replans, links crossed.',
};
export function navCommand(app, core, c) {
  const S = app.nav;
  if (c.cmd === 'nav.build' || c.cmd === 'nav.pedestrians') return navAsync(app, core, c);   // wasm load + build: the caller awaits
  switch (c.cmd) {
    case 'nav.status': return S.status();
    case 'nav.debug': return S.ready ? S.debug(c.on === undefined ? !S.debugGroup : !!c.on) : bad('nav.none', 'Build navigation first: {"cmd":"nav.build"}.');
    case 'nav.path': {
      const f = v3(c.from), t = v3(c.to); if (!f) return bad('nav.invalid', 'from must be [x,y,z] numbers.', 'from'); if (!t) return bad('nav.invalid', 'to must be [x,y,z] numbers.', 'to');
      const r = S.path(f, t); if (r.ok && c.draw !== false && S.debugGroup) S.drawPath(r.points); return r;
    }
    case 'nav.link': {
      const f = v3(c.from), t = v3(c.to); if (!f || !t) return bad('nav.invalid', 'from and to must be [x,y,z] numbers.', f ? 'to' : 'from'); const kind = ['jump', 'climb', 'drop'].includes(c.kind) ? c.kind : 'jump';
      if (Math.hypot(t[0] - f[0], t[2] - f[2]) > 12 || Math.abs(t[1] - f[1]) > 8) return bad('nav.invalid', 'A link spans at most 12 m across and 8 m up or down. Use two links for a longer gap.', 'to');
      const r = core.exec({ cmd: 'entity.create', prefab: 'nav.link', id: c.id, position: f, parameters: { delta: [t[0] - f[0], t[1] - f[1], t[2] - f[2]], kind, bidirectional: c.bidirectional !== false } }); return r;
    }
    case 'nav.assign': {
      const id = String(c.id || ''), rec = app.entities.recs.get(id); if (!rec) return bad('entity.unknown', `No entity "${id}".`, 'id'); if (!rec.prefab.startsWith('actor.')) return bad('nav.invalid', 'nav.assign needs an actor entity (actor.brawler, actor.heavy).', 'id');
      const nav = { ...(rec.state.nav || {}), mode: c.mode === 'route' ? 'route' : 'wander' }; if (c.route) { if (!Array.isArray(c.route) || !c.route.every(p => Array.isArray(p) && p.length >= 2 && p.every(fin))) return bad('nav.invalid', 'route is a list of [x,z] points.', 'route'); nav.route = c.route.map(p => [+p[0], +p[1]]); }
      for (const k of ['home', 'radius', 'pace', 'loop']) if (c[k] !== undefined) nav[k] = c[k]; return core.exec({ cmd: 'entity.set', id, state: { ...rec.state, nav, patrol: rec.state.patrol } });
    }
    case 'nav.walkers': { const rt = app.lv && app.lv.rt; return { ok: true, msg: rt ? '' : 'Walkers move in Play. Start Play first (level.play).', walkers: [...S.walkers].map(w => ({ actor: w.actor.id, entity: w.actor.fromEntity, pos: [+w.actor.pos.x.toFixed(2), +w.actor.pos.y.toFixed(2), +w.actor.pos.z.toFixed(2)], ...w.info() })) }; }
  }
  return null;
}
async function navAsync(app, core, c) {
  try { return await navAsync2(app, core, c); } catch (e) { return bad('nav.load', 'Navigation could not start: ' + String(e && e.message || e) + '. It needs assets/nav.js (the Recast library); check the network or reload.'); }
}
async function navAsync2(app, core, c) {
  const S = app.nav;
  switch (c.cmd) {
    case 'nav.build': { const o = {}; for (const k of ['agentRadius', 'agentHeight', 'maxClimb', 'maxSlope', 'cellSize']) if (c[k] !== undefined) { if (!fin(c[k]) || +c[k] <= 0) return bad('nav.invalid', `${k} must be a positive number.`, k); o[k] = +c[k]; } return S.build(o); }
    case 'nav.pedestrians': {
      const n = Math.max(1, Math.min(40, Math.round(+c.count || 8))), cen = Array.isArray(c.center) && c.center.length >= 2 && c.center.every(fin) ? [+c.center[0], +c.center[1]] : [app.player ? app.player.pos.x : 0, app.player ? app.player.pos.z : 0], rad = Math.max(3, Math.min(120, +c.radius || 30));
      if (!S.ready || S.stale()) { const b = await S.build(); if (!b.ok) return b; }
      const rnd = seeded(fin(c.seed) ? +c.seed : 7), E = app.entities, made = [];
      for (let tries = 0; made.length < n && tries < n * 60; tries++) {
        const p = S.randomPoint(rnd); if (!p || Math.hypot(p[0] - cen[0], p[2] - cen[1]) > rad) continue; if (made.some(m => Math.hypot(m.transform.position[0] - p[0], m.transform.position[2] - p[2]) < 1.6)) continue;
        const kind = ['walker', 'walker', 'walker', 'jogger'][(rnd() * 4) | 0];
        made.push(E.create({ prefab: 'actor.brawler', position: [p[0], p[1], p[2]], rotation: [0, rnd() * 6.28, 0], tags: ['pedestrian', 'civilian'], state: { nav: { mode: 'wander', home: cen, radius: rad, pace: kind === 'jogger' ? 3 : +c.pace || 1.4, seed: Math.floor(rnd() * 1e6) }, look: Math.floor(rnd() * 1e6), kind } }));
      }
      if (!made.length) return bad('nav.nospace', 'No walkable ground near that point. Move center onto the mesh (nav.status shows its bounds).', 'center');
      core.push({ label: 'nav.pedestrians ' + made.length, undo: () => { for (const r of made) E.remove(r.id); }, redo: () => E.restore(made) });
      return { ok: true, msg: `${made.length} pedestrians placed. Press Play to watch them walk.`, ids: made.map(r => r.id) };
    }
  }
  return null;
}
function seeded(seed) { let x = (seed * 2654435761 + 1) >>> 0; return () => { x = (x + 0x6D2B79F5) >>> 0; let t = x; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export { seeded };
