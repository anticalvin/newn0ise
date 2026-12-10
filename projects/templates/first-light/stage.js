// First Light as a Direction stage: the player, the pedestrians (by id, e.g. ped.shopkeeper), the Market door, the radio-free street ambience and bell cue.
// Everything here SETS state (a door is open, a ped stands here, the street ambience is on) so a played sequence and a skipped one leave the same world.
import { ground } from './simulation.js';
import { poseOfCamera, aimCamera, thumbOf } from '../../../src/core/stage.js';
export const FL_CAPS = { route: 'first-light', camera: true, roles: ['player', 'ped.* (by id, e.g. ped.shopkeeper, ped.regular)'], actions: ['walk', 'face', 'door.open', 'door.close', 'wait'], doors: ['house.door', 'house.garage', 'store.door'], audio: { cues: ['bell', 'till', 'click'], ambience: ['street'] }, dialogue: 'caption', handoff: 'player placed at the end anchor, camera behind', capture: 'viewfinder overlay (V)', notSupported: ['vehicles as performers', 'traffic or ambient crowd replay', 'a performer other than the player or a listed ped'] };
export function createFirstLightStage(game, app) {
  const s = game.session, last = new Map(), placed = new Set(), CUES = { bell: [[1320, .18, .5], [1760, .1, .4, .06]], till: [[520, .08, .12], [880, .08, .2, .1]], click: [[900, .06, .05]] };
  const find = b => b === 'player' ? { o: s.player, ped: false } : (p => p ? { o: p, ped: true } : null)(s.peds.find(q => q.id === b));
  const st = {
    route: 'first-light', caps: FL_CAPS, cam: null, said: [], doors: {}, amb: null, unsupported: [],
    canBind: b => !!find(b),
    poses(binds) { const out = {}; for (const [r, b] of Object.entries(binds)) { const f = b && find(b); if (f) out[r] = { pos: [f.o.x, f.o.y == null ? ground(f.o.x, f.o.z) : f.o.y, f.o.z], yaw: f.o.yaw || 0 }; } return out; },
    place(role, bind, pos, yaw) { const f = bind && find(bind); if (!f) { if (bind && !st.unsupported.includes(bind)) st.unsupported.push(bind); return; } const o = f.o, now = performance.now(), prev = last.get(bind), moved = Math.hypot(pos[0] - o.x, pos[2] - o.z), dt = prev ? Math.max(1 / 120, (now - prev) / 1000) : 1 / 60; last.set(bind, now);
      o.x = pos[0]; o.z = pos[2]; o.yaw = yaw; o.speed = Math.min(2.2, moved / dt); o.phase = (o.phase || 0) + moved * 1.6; if (f.ped) { o.hold = true; o.goal = null; delete o.holdT; placed.add(bind); } else { o.y = ground(o.x, o.z); o.vx = o.vz = o.vy = 0; o.grounded = true; placed.add('player'); } },
    entities: () => [{ id: 'player', prefab: 'player', pos: [s.player.x, ground(s.player.x, s.player.z), s.player.z] }, ...s.peds.map(p => ({ id: p.id, prefab: 'pedestrian', pos: [Math.round(p.x * 100) / 100, ground(p.x, p.z), Math.round(p.z * 100) / 100] })), ...Object.values(s.objects).filter(o => o.kind === 'door' || o.kind === 'garage').map(o => ({ id: o.id, prefab: o.kind, pos: [o.x, ground(o.x, o.z), o.z], open: !!o.state.open }))],
    camera(c) { st.cam = c; },
    playerPos: () => [s.player.x, s.player.z], idle: () => !game.modal && !game.seq && !s.inVehicle && !game.closed,
    effect(e, o) {
      if (e.kind === 'door') { const ob = s.objects[e.target]; if (!ob) { if (!st.unsupported.includes(e.target)) st.unsupported.push(e.target); return; } st.doors[e.target] = e.open; if (!!ob.state.open !== e.open) { ob.state.open = e.open; s.syncDoors(); s.bus.emit('door.changed', { entity: ob.id, open: e.open }); } }
      else if (e.kind === 'audio') { if (e.mode === 'ambience') { st.amb = e.audio; game.audio.amb = e.audio; } else if (o.live) st.cue(e.audio, e.vol); }
      else if (e.kind === 'dialogue') { if (!st.said.includes(e.id)) st.said.push(e.id); if (o.live) { app.sequence.caption(e.role, e.text); } }
    },
    cue(id, vol = 1) { const a = game.audio; if (!a || !a.ctx) return; for (const [f, g, d, delay] of CUES[id] || CUES.click) setTimeout(() => a.tone(f, g * vol, d, 'sine'), (delay || 0) * 1000); },
    begin() { game.seq = st; game.input && game.input.keys.clear(); },
    end() { game.seq = null; st.cam = null; for (const id of placed) { const f = find(id); if (f && f.ped) { f.o.route = [[f.o.x, f.o.z], [f.o.x, f.o.z]]; f.o.cursor = 0; f.o.hold = false; } } placed.clear(); last.clear(); },
    control(c) { st.place(c.role, c.bind, c.pos, c.yaw); if (c.bind === 'player') { if (game.input) game.input.yaw = c.yaw + Math.PI; game.cameraTarget && game.cameraTarget.set(s.player.x, s.player.y + 1.43, s.player.z); } },
    applyCamera(camera) { if (st.cam) aimCamera(camera, st.cam); },
    cameraPose: () => poseOfCamera(game.camera), thumb: () => thumbOf(app.renderer), camera3: () => game.camera, scene3: () => game.scene,
    outcome() { return { route: 'first-light', doors: Object.fromEntries(Object.entries(s.objects).filter(([, o]) => o.kind === 'door' || o.kind === 'garage').map(([k, o]) => [k, !!o.state.open])), keeper: (p => p ? [Math.round(p.x * 100) / 100, Math.round(p.z * 100) / 100] : null)(s.peds.find(q => q.id === 'ped.shopkeeper')), player: [Math.round(s.player.x * 100) / 100, Math.round(s.player.z * 100) / 100], ambience: st.amb, said: [...st.said], mission: s.mission.state, inventory: [...s.inventory], unsupported: [...st.unsupported] }; },
  };
  return st;
}
