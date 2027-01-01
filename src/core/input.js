// Input: keyboard, pointer/touch and gamepad all become the same semantic actions.
// Gamepad: same conventions as src/gamepad.js (deadzone .14, A confirm, B back, X undo, Y mode, the n0.gpcfg swap-sticks / invert-look / vibration
// settings, DualSense and Xbox labels). That module is a cursor emulator wired into Studio's orbit controls, so Core reads the pad directly instead.
// Radial deadzone + rescale, trigger hysteresis, edge-detected buttons. The pad never types into text fields.
import {CameraGesture,CAMERA_KEY,cameraInputRoute,cameraDefaultFirst} from './perspective.js';
import {blankWalkRoute,unarmedBlankRoute} from './locomotion.js';
import { sonyPad, padLabels, geoPad, clearGeoPad } from './geo-pad.mjs';
const DZ = 0.14;
let cfgAt = 0, cfgV = { swap: false, invY: false, rumble: true };
const cfg = () => { const n = performance.now(); if (n - cfgAt > 1000) { cfgAt = n; try { cfgV = { swap: false, invY: false, rumble: true, ...JSON.parse(localStorage.getItem('n0.gpcfg') || '{}') }; } catch (e) { /* keep defaults */ } } return cfgV; };
const dz = (x, y) => { const m = Math.hypot(x, y); if (m < DZ) return [0, 0]; const k = (m - DZ) / (1 - DZ) / m; return [x * k, y * k]; };

const clampZ = v => Math.max(-0.6, Math.min(0.6, v));
// The streamed world uses E to interact and Tab to switch mode. Browser focus
// navigation, editors and modal keyboard ownership must remain available.
export function streamedModeKey(e, w) {
  const t = e.target;
  return e.key === 'Tab' && !e.repeat && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey
    && !!w?.active && !!w.ready && !w.profile && !w.prompting
    && !w.play?.panel && !w.shell?.paused && !w.shell?.radioPicker && !w.shell?.computer?.opened && !w.shell?.tv?.seated
    && !w.a?.map?.el?.classList.contains('on') && !w.a?.phone?.open
    && !w.a?.ui?.modalOpen?.() && !t?.isContentEditable
    && !/^(INPUT|TEXTAREA|SELECT|BUTTON|A|IFRAME)$/.test(t?.tagName || '')
    && !t?.closest?.('[role=dialog],[data-ui-allow]');
}

export class Input {
  constructor(app, canvas) {
    this.app = app; this.canvas = canvas; this.keys = new Set(); this.pointers = new Map(); this.ptr = { x: innerWidth / 2, y: innerHeight / 2, in: false };
    this.stick = [0, 0]; this.pad = { active: false, connected: false, prev: {}, held: {} }; this.brushDown = false; this.last = performance.now();
    this.pinch = 0; this.jumpEdge = false;
    // semantic actions: edges are latched here and consumed by the fixed 60 Hz step (take), so a tap is never lost between frames
    this.edge = { jump: false, punch: false, kick: false, dodge: false }; this.jumpHeld = false; this.touchJump=false; this.padJump=false; this.touchCrouch=false; this.padCrouch=false; this.blockHeld = false; this.padGrab = false; this.touchBlock = false; this.mv = { x: 0, y: 0, run: false, analog: false };
    const view=app.viewGesture=new CameraGesture(), route=()=>cameraInputRoute(app);
    const chosen=()=>app.ui?.say?.(view.select(cameraDefaultFirst(app))==='first'?'First person':'Third person',1300);
    const editable=e=>e.target?.isContentEditable||e.target?.closest?.('input,textarea,select,button,a,[role=dialog],[data-ui-allow]');
    addEventListener('keydown',e=>{
      if(e.code!==CAMERA_KEY||e.ctrlKey||e.metaKey||e.altKey||editable(e)||!route())return;
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat){view.suppressed.delete('key');view.sync('key',true,route(),performance.now(),cameraDefaultFirst(app));}
    },true);
    addEventListener('keyup',e=>{
      if(e.code!==CAMERA_KEY)return;
      const owned=view.held?.source==='key';
      if(owned){e.preventDefault();e.stopImmediatePropagation();}
      if(view.sync('key',false,route(),performance.now(),cameraDefaultFirst(app)))chosen();
    },true);
    this.viewPoll=(down,edge)=>{const r=route();
      if(down&&!edge&&view.held?.source!=='pad')view.suppressed.add('pad');
      if(view.sync('pad',down,r,performance.now(),cameraDefaultFirst(app)))chosen();
      return !!r;
    };
    const loseView=()=>{view.cancel();view.suppressed.add('pad');};
    addEventListener('blur',loseView);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)loseView();});
    addEventListener('gamepaddisconnected',loseView);
    app.session?.input?.onChange(()=>view.cancel());
    const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range';
    const keyboard = () => this.setPadActive(false);
    addEventListener('keydown', e => { if (!typing(e) && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) keyboard(); }, true);
    addEventListener('pointerdown', e => { if (e.isTrusted) keyboard(); }, true);
    addEventListener('keydown', e => {
      if ((app.play?.paused && !app.ui.modalOpen()) || app.engine?.capturing()) return;
      if (typing(e)) return; this.setPadActive(false);
      if (app.ui.modalOpen()) { if (e.key === 'Escape') app.ui.closeAll(); return; }   // sheets own the keyboard
      const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
      if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? app.redo() : app.undo(); return; }
      if (mod && k === 'y') { e.preventDefault(); app.redo(); return; }
      if (k==='control'&&blankWalkRoute(app.player)&&!e.metaKey&&!e.altKey){this.keys.add(k);return;}
      if (mod || e.altKey) return;
      if (k === 'tab' && app.geo?.active) { if (!window.__N0_PLAYER__ && streamedModeKey(e, app.geo)) { e.preventDefault(); app.toggleMode(); } return; }
      if (e.repeat) { if (k === ' ' || k === 'tab') e.preventDefault(); return; }
      app.fx && app.fx.unlock();
      const play = app.session.owner() === 'play';   // one owner at a time: the top of the session's input stack
      if (app.gamemode && app.gamemode.wheelOn && e.key === 'Escape') { e.preventDefault(); app.gamemode.closeWheel(false); return; }
      if (play && e.key === 'Escape' && app.mode === 'explore' && app.level) { e.preventDefault(); if (app.gamemode && app.gamemode.on) app.gamemode.pause(!app.gamemode.paused); else app.setMode('edit'); return; }   // full screen play: Esc is the pause menu, not the editor
      if (play && app.guns && !app.geo.active && !e.repeat && app.mode === 'explore' && (k === 'x' || k === 'r' || k === '1' || k === '2' || k === '3' || k === '4' || k === '5' || k === '6')) { const G = app.guns; if (k === 'x') G.equip(null); else if (k === 'r') G.reload(); else G.equip(['pistol', 'rifle', 'shotgun', 'revolver', 'smg', 'repeater'][+k - 1]); return; }
      if (play && e.key === 'Tab') { e.preventDefault(); app.combat.toggleLock(); return; }
      this.keys.add(k);
      if (play && !app.geo.active && (k === 'j' || k === 'k' || k === 'c')) { if (k === 'j') this.edge.punch = true; else if (k === 'k') this.edge.kick = true; else { this.edge.dodge = true; this.dodgeHeld = true; } return; }
      if (play && !app.geo.active && app.mode === 'explore' && app.lv && (k === 'g' || k === 'v')) { const r = app.lv.speak(k === 'g' ? 'greet' : 'insult'); if (!r.ok && r.code === 'npc.none') app.ui.toast(r.msg); return; }
      if (k === 'm' && !app.geo.active && app.fx) { app.fx.sound = !app.fx.sound; app.ui.toast(app.fx.sound ? 'Sound on' : 'Sound off'); return; }
      if (k === ' ') { e.preventDefault(); this.jumpEdge = true; this.edge.jump = true; this.jumpHeld = true; }
      else if (k === 'e' && !app.geo?.active && !app.lv.rt?.soma && !app.lv.rt?.job) app.toggleMode();
      else if (k === 'b') app.boulderAtCursor();
      else if (k === 'g' && app.mode === 'explore') { app.drop(); }
      else if (k === 't') { const I = app.lv && app.lv.rt && app.lv.rt.interact; if (I && app.mode === 'explore') { const r = I.useMove(app.player); if (r && r.msg && !r.ok) app.ui.toast(r.msg); } }
      else if (k === 'f') {
        // A streamed world can be playing over a local scene in edit mode.
        // Route once here, keeping the held key available for the cableway.
        const g = app.geo;
        if (g?.active) {
          if (!g.ready || g.prompting || e.target.isContentEditable || app.map?.el?.classList.contains('on')) return;
          if (!g.driving && g.summit?.nearCable() != null) return;
          g.say(g.interact().msg, 2200);
        } else if (app.mode === 'edit') app.editor?.focus();
        else app.interact();
      }
      else if (k === 'home' && app.mode === 'edit') app.resetCam();
      else if (k === '/') { e.preventDefault(); app.ui.toggleConsole(true); }
      else if (k === 'h') app.ui.toggleHidden();
      else if (k === 'p') app.snap();
      else if (k === '?') app.ui.showGuide();
      else if (k === '[') app.radius(-1); else if (k === ']') app.radius(1);
      else if (k >= '1' && k <= '8') app.ui.pickToolIndex(+k - 1);
      else if (k === 'escape') app.ui.closeAll();
    });
    addEventListener('keyup', e => { const k = e.key.toLowerCase(); this.keys.delete(k); if (k === ' ') this.jumpHeld = !!(this.touchJump||this.padJump); if (k === 'c') this.dodgeHeld = false; });
    addEventListener('blur', () => { if(unarmedBlankRoute(app.player))this.releaseWalk(); this.keys.clear(); this.jumpHeld = this.dodgeHeld = this.touchJump = this.padJump = false; this.setPadActive(false); this.pad.prev={}; });
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&unarmedBlankRoute(app.player))this.releaseWalk();});
    addEventListener('gamepadconnected', () => { this.pad.connected = true; app.ui.toast('Gamepad connected'); });
    addEventListener('gamepaddisconnected', () => { this.pad.connected = false; this.setPadActive(false); this.pad.prev={}; this.pad.held={}; this.padJump=false; this.padCrouch=false; this.jumpHeld=!!(this.touchJump||this.keys.has(' ')); });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    // right-drag is the camera: no browser menu (Save image...) anywhere over the game, whichever overlay is on top, except in text fields and links
    window.addEventListener('contextmenu', e => { const t = e.target; if (t && t.closest && t.closest('input,textarea,select,[contenteditable],a')) return; e.preventDefault(); }, true);
    canvas.addEventListener('wheel', e => { if (app.play?.paused || app.engine?.capturing() || (app.gamemode && app.gamemode.wheelOn)) return; e.preventDefault(); if (app.grab && app.grab.held) app.grab.adjust(e.deltaY); else { const dy = e.deltaY * (e.deltaMode === 1 ? 33 : 1) * (e.ctrlKey ? 0.009 : 0.0011); app.zoom(Math.exp(clampZ(dy)), this.cursorNdc(new app.ndcClass())); } }, { passive: false });
    // Mouse buttons are chorded: while one is held the browser sends NO pointerdown/pointerup for the others, only pointermove with a new `buttons` mask.
    // So armed third person reads aim (right) and fire (left) from the mask on every pointer event, which keeps hold-aim + click-fire repeatable.
    this.mouseMask = 0;
    this.syncMouse = e => {
      return;   // superseded by the window-level bitmask sync below (two copies fought over aim/fire and double-punched)
      if (e.pointerType !== 'mouse') return; const a = app, m = e.buttons | 0, was = this.mouseMask; this.mouseMask = m; if (m === was) return;
      const armed = a.mode === 'explore' && a.guns && a.guns.cur && a.player && a.player.alive && !a.driving && !a.geo.active && !(a.shooter && a.shooter.active) && a.session.owner() === 'play';
      if (!armed) { if (was & 3 && a.aimv.aimHeld) a.aimv.press(false); if (a.guns) a.guns.firing = false; return; }
      const aim = !!(m & 2), fire = !!(m & 1);
      if (aim !== !!(was & 2)) { if (aim) a.aimv.capture(); a.aimv.press(aim); }
      if (fire !== !!(was & 1)) { if (fire) { a.aimv.capture(); this.edge.punch = true; } a.guns.firing = fire; }
    };
    const releaseAll = () => { this.mouseMask = 0; if (app.aimv && app.aimv.aimHeld) app.aimv.press(false); if (app.guns) app.guns.firing = false; };
    addEventListener('blur', releaseAll); document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== canvas) releaseAll(); });
    canvas.addEventListener('pointerdown', e => {
      if (app.play?.paused || app.engine?.capturing() || (app.gamemode && app.gamemode.wheelOn)) return;   // the weapon wheel owns the pointer while it is open
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ } this.setPadActive(false);
      app.fx && app.fx.unlock(); this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, button: e.button, type: e.pointerType, shift: e.shiftKey, t: 0, moved: 0 });
      this.ptr.x = e.clientX; this.ptr.y = e.clientY; this.ptr.in = true; this.decide(e); this.syncMouse(e);
    });
    canvas.addEventListener('pointermove', e => {
      if (app.play?.paused || app.engine?.capturing() || (app.gamemode && app.gamemode.wheelOn)) return;
      this.syncMouse(e);
      if (app.aimv && app.aimv.steer(e)) return;   // armed third person with the mouse captured: the mouse turns the view, there is no cursor
      this.ptr.x = e.clientX; this.ptr.y = e.clientY; this.ptr.in = true; if (app.editor) app.editor.hover(e);
      const p = this.pointers.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; p.moved += Math.abs(dx) + Math.abs(dy);
      if (p.mode === 'shooter') { if (document.pointerLockElement !== this.canvas) app.shooter.look(dx, dy); return; }
      if (this.pointers.size >= 2) {
        const [a, b] = [...this.pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.pinch) app.zoom(this.pinch / d, this.cursorNdc(new app.ndcClass())); this.pinch = d; for (const q of this.pointers.values()) if (q.mode === 'grab') { app.grab.release(); q.mode = 'orbit'; } if (app.mode === 'edit') app.pan(dx * 0.5, dy * 0.5); else app.orbit(dx * 0.5, dy * 0.5); return;   // two fingers: pinch zooms, drag pans in the editor and orbits in play
      }
      if (p.mode === 'editor') { app.editor.pointerMove(e); return; }
      if (p.mode === 'orbit') app.orbit(dx, dy); else if (p.mode === 'pan') app.pan(dx, dy);
    });
    const up = e => { this.syncMouse(e); const p = this.pointers.get(e.pointerId); this.pointers.delete(e.pointerId); if (p && p.mode === 'fire' && app.guns) app.guns.firing = false; if (p && p.mode === 'aim' && app.aimv) app.aimv.press(false); this.pinch = 0; if (p && p.mode === 'brush') this.endBrush(); if (p && p.mode === 'editor') app.editor.pointerUp(e); if (p && p.deselect && p.moved < 5 && app.editor) app.editor.select([]); if (p && p.mode === 'grab') app.grab.release(); if (this.pointers.size === 0 && e.pointerType !== 'mouse') this.ptr.in = false; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    // ---- armed mouse: Aim (right) and Fire (left) come from the `buttons` bitmask, never from which pointerdown arrived ----
    // Holding the right button and then pressing the left sends NO pointerdown (only a pointermove), and once the pointer is locked the pointerup may never reach the canvas,
    // so a per-pointer state machine loses the shot and then leaves Aim stuck on. The bitmask is truth: every pointer or mouse event re-reads it, so aim-hold plus fire
    // work together, repeatedly, and a missed release heals on the next event (or on blur).
    this.mb = { l: false, r: false };
    const armedTp = () => !(app.gamemode && app.gamemode.wheelOn) && app.mode === 'explore' && app.guns && app.guns.cur && app.player && app.player.alive && !app.driving && !app.geo.active && !(app.shooter && app.shooter.active) && app.aimv && app.aimv.owner();
    const syncMouse = e => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const on = armedTp(), cv = app.renderer && app.renderer.domElement, here = !!cv && (e.target === cv || document.pointerLockElement === cv);
      const wr = !!(on && here && (e.buttons & 2)) || !!(on && this.mb.r && (e.buttons & 2)), wl = !!(on && here && (e.buttons & 1)) || !!(on && this.mb.l && (e.buttons & 1));
      if (wr !== this.mb.r) { this.mb.r = wr; if (wr) app.aimv.capture(); app.aimv.press(wr); }
      if (wl !== this.mb.l) { this.mb.l = wl; app.guns.firing = wl; if (wl) { app.aimv.capture(); this.edge.punch = true; } }
    };
    this.releaseMouse = () => { syncMouse({ pointerType: 'mouse', buttons: 0, target: null }); };
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'mousedown', 'mouseup', 'mousemove']) window.addEventListener(ev, syncMouse, true);
    window.addEventListener('blur', () => this.releaseMouse()); document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) this.releaseMouse(); });
  }
  decide(e) {
    const a = this.app, p = this.pointers.get(e.pointerId);
    if (a.shooter && a.shooter.active) { p.mode = 'shooter'; return; }
    // an armed player: the right mouse button is Aim (hold = over the shoulder, double-tap = sight view)
    if (a.mode === 'explore' && a.guns && a.guns.cur && a.player && a.player.alive && !a.driving && !a.geo.active && e.button === 2 && e.pointerType === 'mouse' && a.session.owner() === 'play') { p.mode = 'aim'; return; }   // state: syncMouse
    // an armed player: the left mouse button fires instead of punching or grabbing (holster with X to punch and grab again)
    if (a.mode === 'explore' && a.guns && a.guns.cur && a.player && a.player.alive && !a.driving && !a.geo.active && e.button === 0 && e.pointerType === 'mouse' && a.session.owner() === 'play') { p.mode = 'fire'; return; }   // state: syncMouse
    if (this.pointers.size < 2 && a.editor) { const r = a.editor.pointerDown(e); if (r === 'empty') { p.mode = e.shiftKey ? 'pan' : 'orbit'; p.deselect = !e.shiftKey; return; } if (r) { p.mode = 'editor'; return; } }   // empty space in the editor orbits like the regular 3D page (left orbit, right or shift pan, wheel zoom); a click without a drag deselects
    if (this.pointers.size >= 2) { if (a.editor) a.editor.cancel(); for (const q of this.pointers.values()) { if (q.mode === 'brush') this.endBrush(); q.mode = 'orbit'; } return; }
    const ndc = this.cursorNdc(new a.ndcClass());
    if (a.mode === 'explore') {
      if (a.geo.active || e.button === 1 || e.button === 2) { p.mode = 'orbit'; return; }
      if (e.button === 0 && a.lv && a.lv.rt && a.lv.rt.interact && a.lv.rt.interact.state(a.player).carrying) { a.lv.rt.interact.throwHeld(a.player); p.mode = 'orbit'; return; }   // carrying something: click throws it
      const hit = a.grab.pick(ndc, true); if (hit && a.grab.start(ndc, hit)) { p.mode = 'grab'; return; }   // left click on a prop grabs it
      if (e.pointerType === 'mouse') { p.mode = 'punch'; this.edge.punch = true; } else p.mode = 'orbit';   // left click punches; touch drags the camera
      return;
    }
    if (e.button === 1 || (e.button === 0 && e.shiftKey)) p.mode = 'pan';
    else if (e.button === 2) p.mode = a.editor && a.editor.active() ? 'pan' : 'orbit';
    else if (a.tool === 'grab') { const hit = a.grab.pick(ndc, false); if (hit && a.grab.start(ndc, hit)) p.mode = 'grab'; else p.mode = 'orbit'; }
    else if (a.tool === 'look') p.mode = 'orbit';
    else { p.mode = 'brush'; this.startBrush(false); }
  }
  cursorNdc(out) { if (this.app.aimv && this.app.aimv.centered()) return this.app.aimv.centerNdc(out); if (this.app.padMode && !this.pointers.size) return out.set(0, -0.05); return this.ptr.in ? out.set(this.ptr.x / innerWidth * 2 - 1, -(this.ptr.y / innerHeight) * 2 + 1) : out.set(0, -0.05); }
  take(k) { const v = this.edge[k]; this.edge[k] = false; return v; }
  clearEdges() { for (const k in this.edge) this.edge[k] = false; }
  // Losing focus or transferring Edit/Play ownership cannot carry a stale jump,
  // touch stick, crouch or held pad button into the next local walking session.
  releaseWalk(){this.keys.clear();this.clearEdges();this.stick.fill(0);Object.assign(this.mv,{x:0,y:0,run:false,walk:false,analog:false});for(const k of ['jumpEdge','jumpHeld','touchJump','padJump','dodgeHeld','crouchHeld','wasCrouch','padCrouch','touchCrouch','touchBlock','blockHeld'])this[k]=false;this.walkPadNeutral=true;const p=this.app?.player;if(p?.intent)Object.assign(p.intent,{mx:0,mz:0,run:false,walk:false,analog:false,crouch:false});if(p){p.jumpBuf=0;p.jumpHeld=false;}for(const [id,q] of this.pointers||[])if(q.mode==='orbit')this.pointers.delete(id);this.pinch=0;}
  startBrush(inv) { this.brushDown = true; this.invert = inv; this.app.brushStart(); }
  endBrush() { if (this.brushDown) { this.brushDown = false; this.app.brushEnd(); } }

  setPadActive(on) { const P=this.pad; if(P.active===on)return; P.active=on; this.app.padMode=on; this.app.ui.pad(on); if(!on)clearGeoPad(this.app.geo,P); }
  geoLabels() { return padLabels(this.pad); }
  // per-frame: returns movement + look; fires pad actions
  poll(dt) {
    const a = this.app, k = this.keys;this.padCrouch=false; let mx = 0, mz = 0, lx = 0, ly = 0, run = k.has('shift'), jump = this.jumpEdge, block = k.has('q') || this.touchBlock, analog = false, grabHeld = false; this.jumpEdge = false;
    if (k.has('w') || k.has('arrowup')) mz += 1; if (k.has('s') || k.has('arrowdown')) mz -= 1;
    if (k.has('d') || k.has('arrowright')) mx += 1; if (k.has('a') || k.has('arrowleft')) mx -= 1;
    mx += this.stick[0]; mz -= this.stick[1]; if (this.stick[0] || this.stick[1]) analog = true;
    let padApply = false, padInv = false;
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g && g.connected) : null; if (!gp && this.pad.on) { this.pad.on = null; this.pad.lost = true; this.pad.held = {}; this.pad.prev = {}; this.padJump=false; this.jumpHeld=!!(this.touchJump||k.has(' ')); clearGeoPad(a.geo, this.pad); }
    this.app.viewGesture?.tick(cameraInputRoute(a),performance.now());
    if(!gp)this.viewPoll?.(false,false);
    let handbrake=false,dive=0;
    if(this.walkPadNeutral&&(!gp||gp.axes.every(v=>Math.abs(v)<DZ)&&gp.buttons.every(v=>v.value<.3)))this.walkPadNeutral=false;
    if (gp && !(unarmedBlankRoute(a.player)&&(this.walkPadNeutral||document.hidden)) && (!a.ui.modalOpen() || a.geo?.active)) {
      const P = this.pad, b = i => gp.buttons[i] && gp.buttons[i].value, down = (i, on = 0.5, off = 0.3) => { const v = b(i); P.held[i] = P.held[i] ? v > off : v > on; return P.held[i]; };
      const C = cfg(), sw = C.swap ? 2 : 0, [lsx, lsy] = dz(gp.axes[sw] || 0, gp.axes[sw + 1] || 0), [rsx, rsy0] = dz(gp.axes[2 - sw] || 0, gp.axes[3 - sw] || 0), rsy = C.invY ? -rsy0 : rsy0;
      P.family=sonyPad(gp.id)?'sony':'standard'; P.touchpad=P.family==='sony'&&gp.buttons.length>17;
      const was = { ...P.prev }, cur = {}; for (let i = 0; i < Math.max(17,gp.buttons.length); i++) cur[i] = down(i); { const id = gp.index + ':' + gp.id; if (P.on !== id) { if (P.lost || P.on) { for (const i in cur) was[i] = cur[i]; clearGeoPad(a.geo, P); } P.on = id; P.lost = false; P.rest = undefined; } }   // plugged in again: what is still held down was pressed before, so it does nothing until it is let go
      P.prev = cur;this.padCrouch=unarmedBlankRoute(a.player)&&!!cur[1]; const trig = Math.max(b(6) || 0, b(7) || 0), squeeze = trig - (P.rest ?? trig) > .12; P.rest = Math.min(P.rest ?? trig, trig);
      if((lsx||lsy||rsx||rsy||squeeze||Object.keys(cur).some(k=>cur[k]&&!was[k]))&&!P.active) this.setPadActive(true);
      const edge = i => cur[i] && !was[i];
      const viewOwned=this.viewPoll?.(!!cur[11],edge(11));
      const combatPad = a.mode === 'explore' && !a.geo.active && !(a.shooter && a.shooter.active);
      if (lsx || lsy) analog = true;
      mx += lsx; mz -= lsy; lx += rsx * 2.6 * dt * 60 * 0.02 * 60 / 60; ly += rsy * 1.8 * dt;
      const geoOwned=!!a.geo?.active; Object.assign(P,{lx:lsx,ly:lsy,rx:rsx,ry:rsy0,lt:b(6)||0,rt:b(7)||0,dt});
      const G=geoOwned&&P.active?geoPad(a.geo,P,cur,edge,!!window.__N0_PLAYER__):null;
      if (geoOwned && !G?.editor) { if(G?.blocked){mx=mz=lx=ly=0; jump=false;}else if(G){if(G.throttle!==undefined) mz=G.throttle;run=run||G.run; jump=jump||G.jump;handbrake=G.handbrake;dive=G.dive||0;}}
      else if (combatPad) {   // A jump, X punch, Y kick, B dodge, LT block, RT grab, RB lock-on, LB use, L3 run, R3 view/back, Select edit
        run = run || cur[10]; if (edge(0)) { jump = true; this.edge.jump = true; } this.padJump=!!cur[0]; this.jumpHeld=!!(this.padJump||this.touchJump||k.has(' '));
        if (edge(2)) this.edge.punch = true; if (edge(3)) this.edge.kick = true; if (edge(1)) this.edge.dodge = true; const armedTp = a.guns && a.guns.cur && a.player && a.player.alive && !a.driving && a.session.owner() === 'play'; if (armedTp) { if (cur[6] !== !!was[6]) a.aimv.press(!!cur[6]); if (cur[7] !== !!was[7]) a.guns.firing = !!cur[7]; if (edge(7)) this.edge.punch = true; } else { block = block || cur[6]; grabHeld = cur[7]; }   // armed: LT aims (hold shoulder, double-tap sight), RT fires
        if (edge(5)) a.combat.toggleLock(); if (edge(4)) a.interact(); if (edge(11)&&!viewOwned) a.resetCam(); if (edge(8)) a.toggleMode(); if (edge(9)) (a.ui.openMenu ? a.ui.openMenu() : a.ui.showGuide());
      } else {
        run = run || cur[6] && a.mode === 'explore' || cur[10];
        if (a.mode === 'explore') { if (edge(0)) {jump=true;if(!geoOwned)this.edge.jump=true;} if(!geoOwned){this.padJump=!!cur[0];this.jumpHeld=!!(this.padJump||this.touchJump||k.has(' '));} }
        else { padApply = cur[7] || cur[0]; padInv = cur[6]; }
        if (edge(11)&&!viewOwned) a.boulderAtCursor();
        if (edge(5) && a.mode === 'explore') a.interact();
        if (edge(3) && !geoOwned) a.toggleMode(); if (edge(2)) a.undo(); if (edge(1) && a.mode === 'edit') a.setMode('explore'); if (edge(9)) (a.ui.openMenu ? a.ui.openMenu() : a.ui.showGuide());
        if (edge(4)) a.ui.cycleTool(-1); if (edge(5) && a.mode !== 'explore') a.ui.cycleTool(1);
      }
      if(!geoOwned||G?.editor) {
      if (edge(12)) a.ui.cycleGroup(-1); if (edge(13)) a.ui.cycleGroup(1);
      if (edge(14)) a.radius(-1); if (edge(15)) a.radius(1);
      if (edge(8) && !combatPad && !geoOwned) a.resetCam();
      }
      if(!G?.blocked){const eye = geoOwned && a.geo.brawl?.aiming ? .45 : 1; lx = rsx * 2.4 * dt * eye; ly = rsy * 1.6 * dt * eye; if (geoOwned && a.geo.aim?.pad && !a.geo.driving) [lx, ly] = a.geo.aim.pad(rsx, rsy, dt);}
      if (P.active) { a.padMode = true; } 
    }
    // grab with the pad reticle (RT); mouse and touch grabs start on pointer events
    if (gp && a.mode === 'explore' && !a.geo.active && !a.ui.modalOpen()) { if (grabHeld && !this.padGrab) { this.padGrab = true; a.grab.start(this.cursorNdc(new a.ndcClass())); } else if (!grabHeld && this.padGrab) { this.padGrab = false; a.grab.release(); } }
    const ml = Math.hypot(mx, mz); this.mv.x = ml > 1 ? mx / ml : mx; this.mv.y = ml > 1 ? mz / ml : mz; this.mv.run = run; this.mv.walk = !run && k.has('z'); this.mv.analog = analog && !k.size; this.blockHeld = block;
    if (a.padMode && gp && this.pad.active && !this.pointers.size) { a.padBrush(padApply, padInv); } else if (this.brushDown === false) a.padBrush(false, false);
    return { mx, mz, lx, ly, run, jump, handbrake, dive };
  }
}
