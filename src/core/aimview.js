// Aim and view: the ONE aim solution. Camera, reticle, character pose and the shot all read it, so they cannot disagree.
//   view   : 'tp' (third person) or 'fp' (first person). First person is a view, not a loadout: switching never equips or holsters anything.
//   state  : 'hip' | 'shoulder' | 'sight'.  Hold Aim -> shoulder (over-the-shoulder camera, upper-body pose). Double-tap Aim, or the sight key -> sight (first-person sight view).
//            Tap Aim again, the sight key, or Esc leaves sight and returns to the view you came from.
//   solve(): the gameplay aim point = where the camera's centre ray first meets level geometry (or a point `range` ahead). The reticle sits on it.
//   obstruct: 0..1 how much a nearby wall blocks the equipped item (0 = clear). The viewmodel and the third-person pose lower and fire is refused above 0.6.
//   Sensitivity is one number per state (SENS), identical for mouse, stick and touch drag; menus never see a locked cursor.
import { media, COARSE } from './media.js';
import * as THREE from 'three';
import { clamp } from './util.js';

export const SENS = { hip: 1, shoulder: 0.8, sight: 0.55 };                 // multiplies the base look rate (mouse 0.0022 rad/px)
export const BASE_SENS = 0.0022;
export const RETICLES = { pistol: 'three', repeater: 'three', revolver: 'three', rifle: 'scope', shotgun: 'circle', smg: 'circle' };   // fictional equipment profiles: compact three-mark, spread circle, scoped optical overlay
export const DOUBLE_TAP_MS = 320;
export const RETICLE_X = 0.13, RETICLE_Y = 0.02;   // third-person over-the-shoulder offset of the reticle (and the aim ray) from screen centre, in NDC: the character is never under the mark

const KEY = 'n0.keys.sight', HAND_KEY = 'n0.game.handedness';
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), dir = new THREE.Vector3();

export function reticleSvg(kind, spread = 0, ads = 0, tp = false) {
  const g = 5 + spread;
  if (kind === 'circle') return `<svg viewBox="-40 -40 80 80" width="80" height="80"><circle r="${(10 + spread * 2.2).toFixed(1)}" fill="none" stroke="#fff" stroke-width="2" opacity=".92"/><circle r="${(10 + spread * 2.2).toFixed(1)}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="3.6" opacity=".6"/><circle r="1.6" fill="#fff"/></svg>`;
  if (kind === 'scope') return `<svg viewBox="-40 -40 80 80" width="80" height="80"><path d="M0 ${-g - 12}V${-g} M${-g - 12} 0H${-g} M${g} 0H${g + 12} M0 ${g}V${g + 12}" stroke="#fff" stroke-width="2" opacity=".92"/><circle r="1.5" fill="#fff"/></svg>`;
  if (!tp) return `<svg viewBox="-40 -40 80 80" width="80" height="80"><path d="M${-g - 9} 0H${-g} M${g} 0H${g + 9} M0 ${g}V${g + 9}" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".92"/><circle r="1.5" fill="#fff"/></svg>`;   // first person: the spread-driven mark (weapons.js)
  // third person, the compact three-mark: a tick left, a tick right and one below. Relaxed at the hip (wide gap, long ticks, no dot); aiming tightens it to a small precise mark with a dot.
  const k = Math.max(0, Math.min(1, ads)), gap = 17 - 13.5 * k + spread * (1 - 0.5 * k), len = 12 - 6 * k, sw = 2.6 - 0.5 * k, dot = k > 0.35 ? `<circle r="${(1.1 + 0.7 * k).toFixed(2)}" fill="#fff" opacity="${Math.min(1, (k - 0.35) * 2).toFixed(2)}"/>` : '';
  return `<svg viewBox="-40 -40 80 80" width="80" height="80"><path d="M${(-gap - len).toFixed(1)} 0H${(-gap).toFixed(1)} M${gap.toFixed(1)} 0H${(gap + len).toFixed(1)} M0 ${gap.toFixed(1)}V${(gap + len).toFixed(1)}" stroke="#000" stroke-opacity=".35" stroke-width="${(sw + 1.4).toFixed(1)}" stroke-linecap="round"/><path d="M${(-gap - len).toFixed(1)} 0H${(-gap).toFixed(1)} M${gap.toFixed(1)} 0H${(gap + len).toFixed(1)} M0 ${gap.toFixed(1)}V${(gap + len).toFixed(1)}" stroke="#fff" stroke-width="${sw.toFixed(1)}" stroke-linecap="round" opacity=".95"/>${dot}</svg>`;
}

export function createAimView(app) {
  const V = { state: 'hip', sh: 0, sg: 0, aimHeld: false, sight: false, sightFromTp: false, obstruct: 0, blocked: false, lastDown: -1e9, key: 'KeyZ', listen: false, locked: false, spread: 0, rt: 0, rv: 0, pendX: 0, pendY: 0, _f: -1, _s: null };
  try { V.key = localStorage.getItem(KEY) || 'KeyZ'; } catch (e) { /* storage may be unavailable */ }
  V.shoulder = 1;
  V.setHandedness = hand => {
    app.player.character.setHandedness(hand);
    V.shoulder = hand === 'left' ? -1 : 1;
    try { localStorage.setItem(HAND_KEY, app.player.character.handedness); } catch { /* storage unavailable */ }
    return app.player.character.handedness;
  };
  try { V.setHandedness(localStorage.getItem(HAND_KEY)); } catch { /* storage unavailable */ }
  V.swapShoulder = () => { V.shoulder *= -1; return V.shoulder > 0 ? 'right' : 'left'; };
  const S = () => app.shooter, G = () => app.guns;
  V.setKey = code => { V.key = code; try { localStorage.setItem(KEY, code); } catch (e) { /* ignore */ } return code; };
  Object.defineProperty(V, 'view', { get: () => (S() && S().active ? 'fp' : 'tp'), enumerable: true });
  V.armed = () => S() && S().active ? !!(S().armed || S().pending) : !!(G() && G().cur);
  V.wid = () => S() && S().active ? S().wid : G() && G().cur;
  V.owner = () => (app.session.owner() === 'play' || (app.session.owner() === 'fps' && S().active)) && app.mode === 'explore' && !app.driving && !(app.ui && app.ui.modalOpen());
  V.reticle = () => RETICLES[V.wid()] || 'three';

  // ---- aim button: hold = shoulder, double-tap = sight, tap while in sight = back ----
  V.press = down => {
    if (down === V.aimHeld) return; V.aimHeld = down; if (!down) return;
    const now = performance.now();
    if (V.sight) { V.setSight(false); V.lastDown = -1e9; return; }
    if (now - V.lastDown < DOUBLE_TAP_MS && V.armed()) { V.setSight(true); V.lastDown = -1e9; return; }
    V.lastDown = now;
  };
  V.setSight = on => {
    if (on === V.sight) return; const s = S();
    if (on) { if (!V.armed()) return; V.sight = true; if (!s.active) { V.sightFromTp = true; s.enter({ keep: true }); } }
    else { V.sight = false; if (V.sightFromTp && s.active) { V.sightFromTp = false; s.exit(); } V.sightFromTp = false; }
  };
  V.toggleSight = () => V.setSight(!V.sight);

  // ---- pointer lock: armed third person steers the view with the mouse (no floating cursor); menus always get the cursor back ----
  V.canLock = () => V.owner() && V.armed() && V.view === 'tp';
  V.capture = () => { const cv = app.renderer.domElement; if (V.canLock() && document.pointerLockElement !== cv && cv.requestPointerLock) { try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* denied */ } } };
  // where the third-person reticle AND the aim ray sit: a little to the side opposite the character (the shoulder camera puts the character on the screen side away from the shoulder it sits on), a hair above centre
  // Walking: offset to the shoulder side so the mark never covers the character. Aiming (shoulder up): blends to the dead centre of the screen, where the camera now frames the character, so the mark sits on the real aim point.
  V.centerNdc = out => { const k = clamp(V.rt, 0, 1), e = 1 - k * k * (3 - 2 * k); return out.set(RETICLE_X * V.shoulder * Math.min(1, app.camera.aspect / 0.8) * e, RETICLE_Y * e); };
  V.centered = () => V.view === 'tp' && V.armed() && V.owner() && (V.locked || app.padMode || V.touch);
  V.steer = e => {   // pointermove while locked: returns true when the event was used to turn the view
    if (!V.locked || V.view !== 'tp' || !V.owner()) return false;
    if (app.gamemode && app.gamemode.wheelOn) return true;   // the weapon wheel is open: the mouse only moves the wheel
    const k = BASE_SENS * SENS[V.state], mx = clamp(e.movementX, -160, 160) * k, my = clamp(e.movementY, -160, 160) * k;   // a dropped frame or a lock-time spike never whips the view
    if (V.state === 'hip') app.rig.look(mx, my); else { V.pendX += mx; V.pendY += my; }   // aimed: the movement is eased in (V.update) so the sight glides and stops where the hand stops
    return true;
  };
  document.addEventListener('pointerlockchange', () => { V.locked = document.pointerLockElement === app.renderer.domElement; });
  addEventListener('keydown', e => {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (V.listen) { e.preventDefault(); e.stopImmediatePropagation(); if (e.code !== 'Escape') V.setKey(e.code); V.listen = false; app.ui && app.ui.toast && app.ui.toast('Sight key: ' + V.key); return; }
    if (e.repeat) return;
    if (e.code === 'KeyX' && V.canLock()) { e.preventDefault(); V.swapShoulder(); return; }
    if (e.code === V.key && (V.armed() || V.sight)) { e.preventDefault(); e.stopImmediatePropagation(); V.toggleSight(); }
    else if (e.key === 'Escape' && V.sight) { e.preventDefault(); e.stopImmediatePropagation(); V.setSight(false); }
  }, true);

  // ---- the aim solution ----
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  V.solve = (range = 220, followReticle = false) => {
    const cam = app.camera, ph = app.phys;
    cam.updateMatrixWorld();
    if (V.view === 'tp' && (followReticle || (V.armed() && V.owner()))) app.input.cursorNdc(ndc);   // the aim solution IS the reticle (offset included)
    else ndc.set(0, 0);
    ray.setFromCamera(ndc, cam);
    const o = ray.ray.origin.clone(), d = ray.ray.direction.clone();
    let t = range, hit = false, normal = null;
    if (ph && ph.ready) { const R = ph.R, h = ph.world.castRayAndGetNormal(new R.Ray({ x: o.x, y: o.y, z: o.z }, { x: d.x, y: d.y, z: d.z }), range, true, R.QueryFilterFlags.EXCLUDE_KINEMATIC, undefined, app.player && app.player.col); if (h) { t = h.timeOfImpact; hit = true; normal = h.normal; } }
    return { o, d, t, range, hit, normal, point: o.clone().addScaledVector(d, t) };
  };
  // from the shoulder along the aim direction: how much of the item's length is inside a wall
  // 0.3 m is the body radius: a wall at the item's tip reads 0, a wall at the chest reads 1
  V.probeWall = () => {
    const P = app.player, ph = app.phys, wid = V.wid(); if (!P || !ph || !ph.ready || !wid) return 0;
    const W = app.shooter && app.shooter.WEAPONS && app.shooter.WEAPONS[wid], len = (W && W.len) || 0.55;
    const s = V.solve(220, true), eye = v1.set(P.pos.x, P.pos.y + 1.42 * P.scale, P.pos.z); dir.copy(s.point).sub(eye); if (dir.lengthSq() < 0.25) dir.copy(s.d); dir.normalize();
    const R = ph.R, h = ph.world.castRay(new R.Ray({ x: eye.x, y: eye.y, z: eye.z }, { x: dir.x, y: dir.y, z: dir.z }), len + 0.25, true, R.QueryFilterFlags.EXCLUDE_DYNAMIC | R.QueryFilterFlags.EXCLUDE_KINEMATIC, undefined, P.col);
    return h ? clamp(1 - (h.timeOfImpact - 0.3) / (len * 0.9), 0, 1) : 0;
  };

  // ---- per-frame ----
  V.update = dt => {
    if (V.pendX || V.pendY) { const f = 1 - Math.exp(-dt / 0.035), dx = V.pendX * f, dy = V.pendY * f; V.pendX -= dx; V.pendY -= dy; if (Math.abs(V.pendX) < 1e-6) V.pendX = 0; if (Math.abs(V.pendY) < 1e-6) V.pendY = 0; app.rig.look(dx, dy); }
    const armed = V.armed(); if (!armed && V.sight) V.setSight(false);
    if (V.sight && !V.owner()) V.setSight(false);
    V.state = V.sight ? 'sight' : (V.aimHeld && armed && V.owner() ? 'shoulder' : 'hip');
    V.sh += ((V.state === 'shoulder' ? 1 : 0) - V.sh) * (1 - Math.exp(-12 * dt)); V.sg += ((V.state === 'sight' ? 1 : 0) - V.sg) * (1 - Math.exp(-14 * dt));
    // the reticle closes in and glides to its aim position on its own damped spring (a hair of overshoot, no snap): the mark and its placement both read V.rt
    { const tgt = Math.max(V.sh, V.sg), om = 15, ze = 0.82, h = Math.min(dt, 0.05); V.rv += (om * om * (tgt - V.rt) - 2 * ze * om * V.rv) * h; V.rt += V.rv * h; if (Math.abs(tgt - V.rt) < 1e-4 && Math.abs(V.rv) < 1e-3) { V.rt = tgt; V.rv = 0; } V.rt = clamp(V.rt, -0.02, 1.06); }
    const want = armed && V.owner() ? V.probeWall() : 0; V.obstruct += (want - V.obstruct) * (1 - Math.exp(-(want > V.obstruct ? 18 : 8) * dt)); V.blocked = V.obstruct > 0.6;
    if (app.player) app.player.aim = V.view === 'tp' && V.state === 'shoulder' && !V.blocked;
    if (app.ui && app.ui.modalOpen() && document.pointerLockElement) document.exitPointerLock();
    V.touch = media(COARSE).matches; V.updateTpReticle(dt); V.updateButton();
  };

  V.weaponPose = actor => {
    const guns = G();
    if (!guns?.cur || V.view !== 'tp' || !V.owner() || actor.state !== 'free') return null;
    const raised = actor.aim || guns.up > 0;   // aiming, or just fired: the arms stay up (they only come down once the shooting has stopped)
    const mode = V.blocked ? 'obstructed' : guns.reloadT > 0 ? 'reload' : raised ? (guns.recoil > 0 ? 'fire' : 'aim')
      : actor.speed > 3.5 ? 'run' : actor.speed > .35 ? 'walk' : 'carry';
    if (mode === 'carry' || mode === 'walk' || mode === 'run') return { mode };
    const solution = V.solve(220, true);
    const chest = actor.character.chest.getWorldPosition(new THREE.Vector3());
    const direction = solution.point.sub(chest);
    if (direction.lengthSq() < 1) direction.copy(solution.d);
    const duration = guns.arsenal.def(guns.cur)?.reload || 1;
    const rs = mode === 'reload' ? guns.reloadSample() : null;   // the choreography (weaponanim.js): the gun cants and the support hand fetches the magazine
    return { mode, direction: direction.normalize(), obstruction: V.obstruct, recoil: guns.recoil,
      reload: (rs ? rs.tilt : Math.sin(Math.PI * clamp(1 - guns.reloadT / duration, 0, 1))) * (actor.aim ? 0.35 : 1), support: rs ? rs.anchor : null };   // aiming while reloading: the gun keeps pointing where you aim, only the support hand fetches the magazine
  };

  // ---- third-person reticle and the touch aim button ----
  const ret = document.createElement('div'); ret.id = 'aimret'; ret.setAttribute('aria-hidden', 'true');
  ret.style.cssText = 'position:fixed;left:0;top:0;width:80px;height:80px;margin:-40px 0 0 -40px;pointer-events:none;z-index:6;opacity:0;transition:opacity .12s;filter:drop-shadow(0 0 1.5px #000a)';
  document.body.appendChild(ret); let retKey = '';
  V.confirmContact = knock => {
    ret.dataset.contact = knock ? 'down' : 'hit';
    const until=performance.now()+160;
    V.contactUntil=until;
  };
  V.updateTpReticle = dt => {
    if (ret.dataset.contact && performance.now()>=V.contactUntil) delete ret.dataset.contact;
    const show = V.view === 'tp' && V.armed() && V.owner() && !app.geo.active;
    if (!show) { ret.style.opacity = 0; return; }
    const spread = (V.spread = Math.max(0, V.spread - dt * 14)), ads = clamp(V.rt, 0, 1);   // blend 0 = hip, 1 = aimed: the mark tightens and sharpens as the shoulder comes up
    const kind = V.reticle(), k = kind + ':' + spread.toFixed(1) + ':' + ads.toFixed(3); if (k !== retKey) { retKey = k; ret.innerHTML = reticleSvg(kind, spread, ads, true); }
    // placement: pad / lock / touch = centre of the screen (the camera ray); legacy unlocked mouse = the cursor the shot already follows
    const n = app.input.cursorNdc(new THREE.Vector2()); let x = (n.x * 0.5 + 0.5) * innerWidth, y = (-n.y * 0.5 + 0.5) * innerHeight;
    if (V.centered()) { V.centerNdc(n); x = (n.x * 0.5 + 0.5) * innerWidth; y = (-n.y * 0.5 + 0.5) * innerHeight; }
    ret.style.transform = `translate(${x}px,${y}px) scale(var(--fl-widget-scale, 1))`; ret.style.opacity = V.blocked ? 0.28 : 0.72 + 0.23 * ads;
    if (app.guns && app.guns.cross) app.guns.cross.style.opacity = 0;   // the legacy ring is replaced
  };
  const btn = document.createElement('button'); btn.id = 'aimbtn'; btn.textContent = 'Aim'; btn.setAttribute('aria-label', 'Aim');
  btn.style.cssText = 'position:fixed;right:max(18px,env(safe-area-inset-right));bottom:calc(176px + env(safe-area-inset-bottom));z-index:7;width:64px;height:64px;min-width:44px;border-radius:50%;border:1px solid #fff4;background:rgba(20,20,22,.55);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);color:#fff;font:600 12px ui-monospace,Menlo,monospace;touch-action:none;display:none';
  document.body.appendChild(btn);
  btn.addEventListener('pointerdown', e => { e.preventDefault(); btn.setPointerCapture(e.pointerId); V.press(true); }); const up = () => V.press(false); btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up);
  const swap = document.createElement('button');
  swap.type = 'button';
  swap.setAttribute('aria-label', 'Switch camera shoulder');
  swap.textContent = 'Swap';
  swap.style.cssText = btn.style.cssText + ';bottom:calc(246px + env(safe-area-inset-bottom));width:44px;height:44px';
  swap.addEventListener('click', V.swapShoulder);
  document.body.appendChild(swap);
  V.updateButton = () => { const on = V.touch && V.armed() && V.owner() && V.view === 'tp'; swap.style.display = btn.style.display = on ? 'block' : 'none'; };
  V.dispose = () => { ret.remove(); btn.remove(); swap.remove(); };
  return V;
}
