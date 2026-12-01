// First-person Play: a project can declare `session.set {mode:'fps'}`; when Play starts, this bridge makes the placed entities work with the first-person shooter.
//   - fighters (actor.*) become shootable targets that take real damage, with a head part for headshots
//   - weapon pickups go to the shooter loadout, ammo pickups to its reserve, health to the player
//   - events for missions: weapon.hit {entity, dmg, head}, actor.killed {entity}, player.killed {}
// Runtime state only: nothing here is written to the authored records, and dispose() undoes it all.
import * as THREE from 'three';

const KILLERS = new Set(['pistol', 'rifle', 'shotgun', 'repeater']);
export function createFpsBridge(app, rt, plan) {
  const S = app.shooter, P = app.player, F = { targets: [], off: [] }, ev = (t, d) => app.events && app.events.emit(t, d);
  const hud = document.createElement('div'); hud.className = 'fps-hp'; hud.setAttribute('role', 'status');
  hud.style.cssText = 'position:fixed;left:max(14px,env(safe-area-inset-left));bottom:calc(18px + env(safe-area-inset-bottom));z-index:24;pointer-events:none;font:600 12px/1 ui-monospace,Menlo,monospace;color:#fff;display:flex;gap:8px;align-items:center;padding:8px 12px;border-radius:999px;background:rgba(20,20,22,.58);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid #fff3';
  hud.innerHTML = '<span style="opacity:.7;letter-spacing:.08em;font-size:10px">HEALTH</span><i style="display:block;width:96px;height:6px;border-radius:3px;background:#fff3;overflow:hidden"><b style="display:block;height:100%;width:100%;background:#fff"></b></i>'; document.body.appendChild(hud);
  const bar = hud.querySelector('b');
  for (const e of rt.actors) {
    const p = new THREE.Vector3(), h = new THREE.Vector3(), c = new THREE.Vector3(), tg = {
      dead: false, get alive() { return e.alive; }, r: 0.5,
      get pos() { return c.set(e.pos.x, e.pos.y + 1.0 * (e.scale || 1), e.pos.z); },
      parts() { const s = e.scale || 1; return [{ pos: h.set(e.pos.x, e.pos.y + 1.62 * s, e.pos.z), r: 0.2 * s, head: true }, { pos: p.set(e.pos.x, e.pos.y + 1.0 * s, e.pos.z), r: 0.5 * s, head: false }]; },
      onHit(info) { const dir = new THREE.Vector3().subVectors(e.pos, app.camera.position).setY(0).normalize(); e.noRespawn = true; e.receiveHit(P, { dmg: info.dmg, kb: 2.2, stun: 0.3, knock: false }, dir, {}); ev('weapon.hit', { entity: e.fromEntity, dmg: info.dmg, head: info.head, weapon: info.weapon }); if (e.brain) e.brain.aggro = true; },
    };
    e.noRespawn = true; F.targets.push({ e, tg }); S.targets.add(tg);
  }
  F.give = k => {
    if (k === 'health') { if (P.hp >= P.maxHp) return false; P.hp = Math.min(P.maxHp, P.hp + 40); app.ui.toast('+40 health'); return true; }
    if (k === 'ammo') { S.giveAmmo(1.5); app.ui.toast('Ammo'); return true; }
    if (!KILLERS.has(k)) return false; const fresh = S.give(k); app.ui.toast(fresh ? S.WEAPONS[k].name + ' picked up' : S.WEAPONS[k].name + ' ammo'); return true;
  };
  F.tick = () => {
    for (const x of F.targets) if (!x.e.alive && !x.tg.dead) { x.tg.dead = true; ev('actor.killed', { entity: x.e.fromEntity }); }
    if (!P.alive && !F.pdead) { F.pdead = true; ev('player.killed', {}); } else if (P.alive) F.pdead = false;
    bar.style.width = Math.max(0, Math.min(100, P.hp / P.maxHp * 100)) + '%';
  };
  F.dispose = () => { for (const x of F.targets) { S.targets.delete(x.tg); x.e.noRespawn = false; } hud.remove(); if (S.active) S.exit(); };
  return F;
}
