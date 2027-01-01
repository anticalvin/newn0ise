// RotOS: the phone's operating system. One canvas, one draw pass, no DOM. Owns navigation (stack, home, app switcher, lock screen), gestures (drag-scroll with inertia, edge swipe back, swipe up for home
// and the switcher), keyboard and pad focus, springs, banners and the status bar. Apps are plain objects {id, title, draw(os, k, page), onOpen?, live?, key?}; they read game state through os.host / os.st.
import { Kit, W, H, THEMES, APPS, DOCK, clamp, lerp } from './kit.js';
import { hh } from './store.js';

class Spring { constructor(x = 0, k = 300, c = 34) { this.x = x; this.v = 0; this.to = x; this.k = k; this.c = c; } set(v) { this.to = v; } snap(v) { this.x = this.to = v; this.v = 0; } get moving() { return Math.abs(this.to - this.x) > 0.002 || Math.abs(this.v) > 0.02; }
  step(dt) { dt = Math.min(dt, 1 / 30); const n = Math.ceil(dt / (1 / 120)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (-this.k * (this.x - this.to) - this.c * this.v) * h; this.x += this.v * h; } if (!this.moving) this.snap(this.to); } }

export function nextFocus(items, id, dir) {
  const cur = items.find(i => i.id === id) || items[0]; if (!cur) return null; const ex = cur.neighbors && cur.neighbors[dir]; if (ex && items.some(i => i.id === ex && !i.disabled)) return ex;
  const dx = dir === 'left' ? -1 : dir === 'right' ? 1 : 0, dy = dir === 'up' ? -1 : dir === 'down' ? 1 : 0, cx = cur.x + cur.w / 2, cy = cur.y + cur.h / 2; let best = null, score = Infinity;
  for (const i of items) { if (i.id === cur.id || i.disabled) continue; const x = i.x + i.w / 2 - cx, y = i.y + i.h / 2 - cy, f = x * dx + y * dy, side = Math.abs(x * dy - y * dx); if (f <= 2) continue; const s = f + side * 2.6 + side * side / (f + 10); if (s < score) { score = s; best = i.id; } }
  return best || cur.id;
}

export class PhoneOS {
  constructor(host, apps) {
    this.host = host; this.st = host.store; this.apps = new Map(apps.map(a => [a.id, a])); this.k = new Kit(); this.open = false; this.locked = true; this.input = 'pointer'; this.dirty = true; this.now = 0;
    this.stack = [{ id: 'home', data: null, focus: 'app-messages', scroll: 0 }]; this.recents = []; this.snaps = new Map(); this.focusRect = null; this.ptr = null; this.vy = 0; this.press = null;
    this.tr = new Spring(1); this.trDir = 1; this.trFrom = null; this.swipe = 0; this.homeDrag = 0; this.lockY = new Spring(0, 260, 30); this.sw = { on: false, x: 0, open: new Spring(0, 260, 30) }; this.banner = null; this.toastMsg = null; this.draft = ''; this.lastUse = 0; this.appOpenFrom = null;
    this.ring = new Spring(0); this.t = 0; this.homeSel = null; this.cam = { zoom: 1 };
  }
  get page() { return this.stack[this.stack.length - 1]; } get pageId() { return this.page.id; } get theme() { const s = this.st.settings(); let t = s.theme; if (t === 'auto') { const h = this.st.time(); t = h >= 19 || h < 6 ? 'dark' : 'light'; } const P = { ...THEMES[t === 'light' ? 'light' : 'dark'] }; if (s.contrast) { P.text = P.dark ? '#fff' : '#000'; P.muted = P.dark ? '#d8dce0' : '#3b3f45'; P.accent = P.dark ? '#6ba5ff' : '#0b4fb8'; } return P; }
  invalidate() { this.dirty = true; }
  // ---- lifecycle ----
  raise(id) { this.open = true; this.input = this.input === 'key' ? 'key' : 'pointer'; const idle = performance.now() - this.lastUse; if (idle > 25000 || this.fresh) { this.locked = true; this.lockY.snap(0); } this.fresh = false; this.sw.on = false; if (id && id !== 'home') { this.locked = false; this.lockY.snap(0); this.stack = [this.stack[0]]; this.push(id, null, true); } this.dirty = true; this.host.hap(8); this.host.cue('raise'); if(!this.locked&&this.host.callState?.()?.phase==='incoming'&&this.pageId!=='call')this.push('call',this.host.callState().name); }
  lower() { if (this.open) this.host.cue('lower'); this.open = false; this.lastUse = performance.now(); this.ptr = null; this.sw.on = false; if (this.pageId !== 'home') this.snap(this.pageId); this.dirty = true; }
  unlock() { if (!this.locked) return; this.locked = false; this.lockY.set(-H); this.host.hap(10); this.host.cue('unlock'); this.dirty = true; if(this.host.callState?.()?.phase==='incoming'&&this.pageId!=='call')this.push('call',this.host.callState().name); }
  // ---- navigation ----
  app(id) { return this.apps.get(id); }
  push(id, data = null, fromOutside = false) {
    const ap = this.apps.get(id); if (!ap) return; if (ap.full) { ap.full(this, data); return; } this.snap(this.pageId); this.touchRecent(id); this.sw.on = false; this.appOpenFrom = this.pageId === 'home' ? this.iconCenter(id) : null;
    this.stack.push({ id, data, focus: ap.focus ? ap.focus(this, data) : null, scroll: 0 }); this.enter(1); this.host.cue('open', .8); if (ap.onOpen) ap.onOpen(this, this.page); this.host.a.events.emit('device.app', { device: 'Phone', app: id });
  }
  back() { if (this.sw.on) { this.sw.on = false; this.dirty = true; return; } if (this.locked) return; if (this.pageId === 'home') { this.host.close(); return; } const ap = this.app(this.pageId); if (ap && ap.onBack && ap.onBack(this, this.page) === false) return; this.snap(this.pageId); this.stack.pop(); this.appOpenFrom = null; this.enter(-1); this.host.cue('back'); }
  home() { if (this.sw.on) this.sw.on = false; if (this.pageId === 'home') { this.dirty = true; return; } this.snap(this.pageId); this.stack = [this.stack[0]]; this.appOpenFrom = null; this.enter(-1); this.host.hap(6); this.host.cue('home'); }
  enter(dir) { this.trDir = dir; this.tr.snap(0); this.tr.set(1); this.focusRect = null; this.ptr = null; this.vy = 0; this.draft = ''; this.dirty = true; this.lastUse = performance.now(); }
  touchRecent(id) { this.recents = [id, ...this.recents.filter(x => x !== id)].slice(0, 6); }
  snap(id) { if (!id || id === 'home' || !this.k.g || this.sw.on || this.sw.open.x > 0.02 || this.locked) return; try { let c = this.snaps.get(id); if (!c) { c = document.createElement('canvas'); c.width = 150; c.height = 300; this.snaps.set(id, c); } c.getContext('2d').drawImage(this.k.g.canvas, 0, 0, c.width, c.height); } catch (e) { } }
  iconCenter(id) { const it = this.k.items.find(i => i.id === 'app-' + id); return it ? { x: it.x + it.w / 2, y: it.y + it.h / 2 } : null; }
  switcher(on = !this.sw.on) { if (this.locked) return; if (on) this.snap(this.pageId); this.sw.on = on; this.sw.x = 0; this.swSel = 0; this.sw.open.snap(0); this.sw.open.set(1); this.host.hap(8); this.host.cue(on ? 'cards' : 'back'); this.dirty = true; }
  toast(msg) { this.toastMsg = { msg, t: this.t }; this.dirty = true; }
  showBanner(n) { if (!this.st.settings().notifications) return; this.banner = { n, t0: this.t, y: new Spring(-70, 320, 26) }; this.banner.y.set(0); this.host.cue(n.app === 'messages' ? 'receive' : 'ding'); this.host.hap(12); this.dirty = true; }
  // ---- input: pointer in logical 360x720 ----
  hitAt(x, y) { for (let i = this.k.items.length - 1; i >= 0; i--) { const it = this.k.items[i]; if (it.disabled) continue; if (x >= it.x && x <= it.x + it.w && y >= it.y && y <= it.y + it.h && (!it.scrollable || (y >= this.k.sc.top && y <= this.k.sc.bottom))) return it; } return null; }
  pointer(kind, x, y) {
    const p = this.ptr; this.input = 'pointer'; this.lastUse = performance.now();
    if (kind === 'down') {
      if (this.banner && y < 76 && this.banner.y.x > -40) { const n = this.banner.n; this.banner = null; this.locked = false; this.openNote(n); return; }
      this.ptr = { x0: x, y0: y, x, y, t0: performance.now(), mode: null, item: this.hitAt(x, y), scroll0: this.page.scroll, lastY: y, lastT: performance.now() }; this.vy = 0; this.press = this.ptr.item ? this.ptr.item.id : null; this.dirty = true; return;
    }
    if (!p) return;
    if (kind === 'move') {
      p.x = x; p.y = y; const dx = x - p.x0, dy = y - p.y0;
      if (!p.mode && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
        const k = this.k;
        if (this.locked) p.mode = dy < 0 ? 'lockswipe' : 'none';
        else if (this.sw.on) p.mode = Math.abs(dx) > Math.abs(dy) ? 'swx' : (p.item && p.item.card ? 'swcard' : 'none');
        else if (p.item && p.item.drag) p.mode = 'drag';
        else if (p.y0 >= 684 && dy < 0) p.mode = 'homeswipe';
        else if (p.x0 < 22 && dx > 0 && Math.abs(dx) > Math.abs(dy) && this.pageId !== 'home') p.mode = 'edge';
        else if (Math.abs(dy) >= Math.abs(dx) * .8 && k.sc.max > 0 && p.y0 >= k.sc.top && p.y0 <= k.sc.bottom) p.mode = 'scroll';
        else p.mode = 'none';
        if (p.mode !== 'none' && p.mode !== 'drag') this.press = null;
      }
      const now = performance.now();
      if (p.mode === 'scroll') { const s = clamp(p.scroll0 - dy, -40, this.k.sc.max + 40); this.page.scroll = s; const dt = Math.max(1, now - p.lastT); this.vy = this.vy * .6 + (-(y - p.lastY) / dt * 1000) * .4; p.lastY = y; p.lastT = now; }
      else if (p.mode === 'drag') { p.item.drag(x, y); const q = Math.round(x / 14); if (q !== p.notch) { if (p.notch != null) this.host.cue('detent'); p.notch = q; } }
      else if (p.mode === 'edge') this.swipe = clamp(dx, 0, W);
      else if (p.mode === 'homeswipe') this.homeDrag = clamp(-dy, 0, 400);
      else if (p.mode === 'lockswipe') this.lockY.snap(clamp(dy, -H, 0));
      else if (p.mode === 'swx') { this.sw.x = clamp(this.sw.x + (x - (p.lx ?? p.x0)), -(Math.max(0, this.recents.length - 1)) * 162, 0); p.lx = x; }
      this.dirty = true; return;
    }
    // up / cancel
    this.ptr = null; this.press = null; const m = p.mode, dy = y - p.y0, dx = x - p.x0, dt = performance.now() - p.t0; this.dirty = true;
    if (kind === 'cancel') { this.swipe = 0; this.homeDrag = 0; if (this.locked) this.lockY.set(0); return; }
    if (m === 'scroll') { const s = this.page.scroll; if (s < 0 || s > this.k.sc.max) this.vy = 0; if (Math.abs(this.vy) < 40) this.vy = 0; return; }
    if (m === 'drag') return;
    if (m === 'edge') { const go = this.swipe > 90 || dx / Math.max(1, dt) > .5; this.swipe = 0; if (go) this.back(); return; }
    if (m === 'homeswipe') { const d = this.homeDrag; this.homeDrag = 0; if (d > 230 && dt > 260) this.switcher(true); else if (d > 50) this.home(); return; }
    if (m === 'lockswipe') { if (-dy > 110 || -dy / Math.max(1, dt) > .6) this.unlock(); else this.lockY.set(0); return; }
    if (m === 'swcard') { if (dy < -70) { this.closeRecent(p.item.rid); } return; }
    if (m) return;
    // a tap
    if (this.locked) { if (p.item && p.item.lockfn) { p.item.lockfn(); return; } if (y > 560) this.unlock(); else this.host.hap(4); return; }
    const it = p.item || this.hitAt(x, y); if (it) { this.page.focus = it.id; this.host.hap(6); this.use(it, x, y); this.dirty = true; }
  }
  // one way in for every press, so every press answers: switches say on or off, things with their own sound keep it, and pages that open play their own
  use(it, x, y) { const n = this.cues; const q = it.cue || (it.toggle !== undefined ? (it.toggle ? 'off' : 'on') : it.danger && it.id !== 'end' ? 'bin' : null); if (q) this.host.cue(q); if (it.tap && x != null) it.tap(x, y); else if (it.fn) it.fn(); if (!q && this.cues === n) this.host.cue('tick'); }
  hover(x, y) { if (this.ptr || this.locked || this.sw.on || !this.k.g) return; const it = this.hitAt(x, y); if (!it || it.nofocus || it.id === this.page.focus || this.pageId !== 'home') return; this.page.focus = it.id; this.dirty = true; if (it.id.startsWith('app-')) this.host.cue('move', .6); }
  // a page or a list under the finger ticks past like a wheel
  detents() { const n = Math.round(this.page.scroll / 52); if (this.notch != null && n !== this.notch && this.notchOf === this.page && this.t - (this.notchT || 0) > 0.035) { this.host.cue('detent', .8); this.notchT = this.t; } this.notch = n; this.notchOf = this.page; }
  wheel(dy) { if (this.locked || this.sw.on) return; this.vy = 0; this.page.scroll = clamp(this.page.scroll + dy * .8, 0, this.k.sc.max); this.dirty = true; }
  closeRecent(id) { this.recents = this.recents.filter(x => x !== id); this.snaps.delete(id); this.stack = this.stack.filter(s => s.id !== id || s.id === 'home'); if (!this.stack.length) this.stack = [{ id: 'home', data: null, focus: 'app-messages', scroll: 0 }]; if (!this.recents.length) this.sw.on = false; this.host.hap(6); this.host.cue('close'); }
  openNote(n) { this.stack = [this.stack[0]]; const ap = n.app; if (ap === 'messages' && n.data) { this.push('messages'); this.push('thread', n.data); } else if (ap === 'calls' && this.host.callState?.()?.phase === 'incoming' && this.host.callState().name === n.data) this.push('call',n.data); else if (ap === 'contacts' && n.data) { this.push('contacts'); this.push('contact', n.data); } else if (this.apps.has(ap)) this.push(ap, n.data); else this.push('reminders'); this.st.readNotes(n.data); }
  // ---- keyboard / pad: semantic actions ----
  action(a) {
    this.input = 'key'; this.lastUse = performance.now(); this.dirty = true;
    if (this.locked) { if (a === 'confirm' || a === 'up') this.unlock(); else if (a === 'back') this.host.close(); return; }
    if(this.pageId==='call'&&this.host.callState?.()?.phase==='incoming'){if(a==='confirm'){this.host.answer();return;}if(a==='back'){this.host.endCall(true);return;}}
    if (this.sw.on) { const n = this.recents.length; if (a === 'left') this.swSel = clamp((this.swSel ?? 0) - 1, 0, n - 1); else if (a === 'right') this.swSel = clamp((this.swSel ?? 0) + 1, 0, n - 1); else if (a === 'confirm') { const id = this.recents[this.swSel ?? 0]; this.sw.on = false; if (id) { this.stack = [this.stack[0]]; this.push(id); } } else if (a === 'back' || a === 'switcher') this.sw.on = false; else if (a === 'home') this.home(); this.sw.x = -(this.swSel ?? 0) * 162; return; }
    if (['up', 'down', 'left', 'right'].includes(a)) { const ap = this.app(this.pageId); if (ap && ap.nav && ap.nav(this, a)) return; this.ensure(); const id = nextFocus(this.k.items.filter(i => i.id !== 'homebar'), this.page.focus, a); if (id && id !== this.page.focus) { this.page.focus = id; this.follow(); this.host.cue('move'); this.host.hap(3); } return; }
    if (a === 'back') { this.back(); return; } if (a === 'home') { this.home(); return; } if (a === 'switcher') { this.switcher(); return; }
    if (a === 'confirm') { this.ensure(); const it = this.k.items.find(i => i.id === this.page.focus); if (it && !it.disabled) { this.host.hap(6); this.use(it); } return; }
    const ap = this.app(this.pageId); if (ap && ap.act) ap.act(this, a);
  }
  sendMessage(text) { text = String(text || '').trim(); if (!text || this.pageId !== 'thread') return; this.host.send(this.page.data, text); this.draft = ''; this.page.stick = true; this.host.cue('send'); this.host.hap(8); this.dirty = true; }
  ensure() { if (this.dirty && this.k.g) this.draw(this.k.g, this.now, true); }
  follow() { const it = this.k.items.find(i => i.id === this.page.focus); if (!it || !it.scrollable) return; const { top, bottom, max } = this.k.sc; if (it.y < top + 6) this.page.scroll = clamp(this.page.scroll + it.y - top - 6, 0, max); else if (it.y + it.h > bottom - 6) this.page.scroll = clamp(this.page.scroll + it.y + it.h - bottom + 6, 0, max); }
  // printable keys feed the draft on pages that take text; returns true when consumed
  type(e) { const ap = this.app(this.pageId); if (!ap || !ap.text || this.locked) return false; if (e.key === 'Backspace') { if (this.draft) this.host.cue('erase'); this.draft = this.draft.slice(0, -1); this.dirty = true; return true; } if (e.key === 'Enter') { ap.text(this, this.draft); return true; } if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && this.draft.length < 140) { this.draft += e.key; this.host.cue('key'); this.dirty = true; return true; } return false; }
  // ---- per-frame ----
  get live() { if (!this.open) return false; const ap = this.app(this.pageId); return this.dirty || this.tr.moving || this.lockY.moving || this.sw.open.moving || this.ring.moving || !!this.banner || !!this.toastMsg || Math.abs(this.vy) > 4 || this.swipe > 0 || this.homeDrag > 0 || !!this.focusMoving || this.locked || (ap && ap.live && ap.live(this)); }
  update(dt) {
    this.t += dt; this.detents(); this.tr.step(dt); this.lockY.step(dt); this.sw.open.set(this.sw.on ? 1 : 0); if (this.sw.on || this.sw.open.moving) this.sw.open.step(dt);
    if (this.banner) { this.banner.y.step(dt); if (this.t - this.banner.t0 > 3.8 && this.banner.y.to === 0) this.banner.y.set(-80); if (this.banner.y.to < 0 && this.banner.y.x < -78) this.banner = null; this.dirty = true; }
    if (this.toastMsg && this.t - this.toastMsg.t > 2.2) { this.toastMsg = null; this.dirty = true; }
    if (this.vy && !this.ptr) { const k = this.k.sc; this.page.scroll += this.vy * dt; this.vy *= Math.exp(-dt * 3.4); if (this.page.scroll < 0) { this.page.scroll = lerp(this.page.scroll, 0, Math.min(1, dt * 14)); this.vy *= .5; } else if (this.page.scroll > k.max) { this.page.scroll = lerp(this.page.scroll, k.max, Math.min(1, dt * 14)); this.vy *= .5; } if (Math.abs(this.vy) < 4) { this.vy = 0; this.page.scroll = clamp(this.page.scroll, 0, k.max); } this.dirty = true; }
    else if (!this.ptr && (this.page.scroll < 0 || this.page.scroll > this.k.sc.max + 0.5)) { this.page.scroll = lerp(this.page.scroll, clamp(this.page.scroll, 0, this.k.sc.max), Math.min(1, dt * 14)); this.dirty = true; }
    if (Math.abs(this.page.scroll) < 0.05) this.page.scroll = 0;
    if (!this.ptr && this.swipe > 0) { this.swipe = Math.max(0, this.swipe - dt * 1200); this.dirty = true; }
    if (this.locked && !this.ptr) this.lockY.set(0);
  }
  // ---- drawing ----
  draw(g, now, force = false) {
    this.now = now; const k = this.k, P = this.theme, st = this.st, S = st.settings(); this.dirty = false; g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, W, H); g.save();
    k.begin(g, P, { large: S.large, scroll: this.page.scroll }); const motion = S.motion && !force;
    const lockOn = this.locked || (this.lockY.moving && this.lockY.x < -1);
    if (this.locked) { this.drawHome(g, k, P, S, true); g.restore(); this.drawLock(g, k, P, S); this.drawOverlays(g, k, P, S); g.restore(); return; }
    // page transform: slides and fades in on push, scales out of the icon from home, follows the finger on the edge swipe and the swipe-up
    const t = this.tr.x, id = this.pageId; g.save();
    if (motion && t < 0.999) { const o = this.appOpenFrom; if (this.trDir > 0 && o) { const s = lerp(.55, 1, t); g.translate(o.x, o.y); g.scale(s, s); g.translate(-o.x, -o.y); } else g.translate((1 - t) * 36 * this.trDir, 0); g.globalAlpha = clamp(.15 + t * 1.1, 0, 1); }
    if (this.homeDrag > 0) { const s = 1 - this.homeDrag / 1400; g.translate(W / 2, H); g.scale(s, s); g.translate(-W / 2, -H); g.translate(0, -this.homeDrag * .25); }
    if (this.swipe > 0) { g.translate(this.swipe * .85, 0); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 18; }
    if (id === 'home') this.drawHome(g, k, P, S, false); else this.drawApp(g, k, P, S, id);
    g.restore();
    this.drawFocus(g, k, P, S, motion);
    if (lockOn) this.drawLock(g, k, P, S);
    this.drawOverlays(g, k, P, S);
    if (this.sw.on || this.sw.open.x > .01) this.drawSwitcher(g, k, P, S);
    g.restore();
  }
  drawApp(g, k, P, S, id) {
    const ap = this.app(id); k.rect(0, 0, W, H, P.bg); if (!ap) { this.back(); return; }
    if (!ap.noHeader) k.header(typeof ap.title === 'function' ? ap.title(this, this.page) : (ap.title || ap.name || id), () => this.back());
    ap.draw(this, k, this.page); this.statusBar(g, k, P, false); this.homebar(k, P, false);
  }
  homebar(k, P, light) { k.rect(121, 704, 118, 4, light ? 'rgba(255,255,255,.75)' : P.muted, 2); k.hit('homebar', 'Home', 90, 686, 180, 30, () => this.home(), { nofocus: true }); }
  statusBar(g, k, P, light) {
    const st = this.st, col = light ? '#fff' : P.text, tm = st.time(), b = this.host.battery(), sig = this.host.signal();
    k.text(hh(tm), 24, 22, 15, col, 700); k.rect(W / 2 - 44, 10, 88, 25, '#000', 12.5); k.circle(W / 2 + 28, 22.5, 4, '#10151c'); k.circle(W / 2 + 28, 22.5, 1.6, '#1d2b3d');
    for (let i = 0; i < 4; i++) k.rect(278 + i * 4.6, 26 - i * 3, 2.8, 4 + i * 3, i < sig ? col : (light ? 'rgba(255,255,255,.35)' : P.border), 1);
    if (sig === 0) k.text('No service', 270, 22, 10, col, 600, 'right');
    const lv = clamp(b / 100, 0, 1), low = b <= 15, bx = 315; g.strokeStyle = light ? 'rgba(255,255,255,.55)' : P.muted; g.lineWidth = 1; k.rr(bx, 16.5, 24, 12, 3.5); g.stroke(); k.rect(bx + 2, 18.5, 20 * lv, 8, low ? P.red : this.host.charging() ? P.green : col, 2); k.rect(bx + 25, 20.5, 1.8, 4, light ? 'rgba(255,255,255,.55)' : P.muted, 1);
  }
  // ---- home ----
  drawHome(g, k, P, S, behindLock) {
    const st = this.st; k.wallpaper(S.wall); const dim = g.createLinearGradient(0, 0, 0, H); dim.addColorStop(0, 'rgba(21,44,57,.19)'); dim.addColorStop(1, 'rgba(20,41,55,.33)'); k.rect(0, 0, W, H, dim); this.statusBar(g, k, P, true);
    // the time, the weather and the place, large enough to read at arm's length
    const w = this.host.weather(), G = this.host.world(), wp = st.waypoint(), mu = this.host.music, nn = st.unreadNotes(), pane = 'rgba(22,32,50,.46)';
    k.text(hh(st.time()), 24, 82, 50, '#fff', 300); k.glyph(w.icon, 322, 72, 25, '#fff', 1.8); k.text(w.label, 336, 100, 12.5, 'rgba(255,255,255,.88)', 600, 'right'); k.text(this.fitW(k, G ? this.host.placeName() : 'Home', 200, 13.5, 600), 26, 118, 13.5, 'rgba(255,255,255,.9)', 600);
    // two panes: what matters now, and your money
    const y0 = 140, big = 196; k.glass(18, y0, big, 92, 20, pane); k.glass(224, y0, 118, 92, 20, pane); const head = (id, title) => { k.appIcon(id, 40, y0 + 24, 12); k.text(title, 60, y0 + 24, 13, '#fff', 680); };
    if (wp) { const d = this.host.distTo(wp); head('map', 'On the way'); k.text(this.fitW(k, wp.name || 'Pin', 166, 15, 650), 32, y0 + 52, 15, '#fff', 650); k.text(d == null ? '' : fmtDist(d), 32, y0 + 73, 12.5, '#bfe0ff', 600); k.hit('widget-a', 'Maps', 18, y0, big, 92, () => this.push('map')); }
    else if (mu.on) { head('music', 'Pulse'); k.text(this.fitW(k, mu.name, 120, 14, 650), 32, y0 + 52, 14, '#fff', 650); this.eq(k, 32, y0 + 80, 84, mu, 14); k.hit('np-open', 'Pulse', 18, y0, big - 56, 92, () => this.push('music')); k.glyph('pause', 186, y0 + 58, 22, '#fff', 2.4); k.hit('np-toggle', 'Pause', 162, y0 + 34, 50, 52, () => { mu.pause(); this.dirty = true; }); }
    else { const near = this.host.around().find(q => q.job); if (near && !nn) { head('nearby', 'Work nearby'); k.text(this.fitW(k, near.name, 166, 15, 650), 32, y0 + 52, 15, '#fff', 650); k.text(near.sub + ' · ' + fmtDist(near.dist), 32, y0 + 73, 12.5, 'rgba(255,255,255,.82)', 600); k.hit('widget-a', 'Nearby', 18, y0, big, 92, () => this.push('nearby')); } else { head('reminders', 'Reminders'); k.text(nn ? nn + ' new' : 'All caught up', 32, y0 + 60, 17, '#fff', 650); k.hit('widget-a', 'Reminders', 18, y0, big, 92, () => this.push('reminders')); } }
    k.appIcon('wallet', 246, y0 + 24, 12); k.text('Vault', 266, y0 + 24, 13, '#fff', 680); k.text(this.fitW(k, this.host.cash(this.host.money()), 94, 18, 680), 238, y0 + 60, 18, '#fff', 680); k.hit('widget-b', 'Vault', 224, y0, 118, 92, () => this.push('wallet'));
    // every app by name; the four most used sit on a shelf of glass at the bottom
    k.glass(14, 596, 332, 86, 28, 'rgba(22,32,50,.42)'); const icon = (a, x, y, named) => { const pr = this.press === 'app-' + a.id ? .88 : 1; g.save(); g.translate(x, y); g.scale(pr, pr); g.translate(-x, -y); g.shadowColor = 'rgba(10,20,34,.28)'; g.shadowBlur = 10; g.shadowOffsetY = 3; k.appIcon(a.id, x, y, 29); g.restore(); this.badge(k, a.id, x + 21, y - 21); if (named) k.text(this.fitW(k, a.name, 82, 11.5, 600), x, y + 43, 11.5, '#fff', 600, 'center'); k.hit('app-' + a.id, a.name, x - 39, y - 36, 78, 84, () => this.push(a.id)); };
    APPS.filter(a => !DOCK.includes(a.id)).forEach((a, i) => icon(a, 54 + (i % 4) * 84, 282 + Math.floor(i / 4) * 98, true)); DOCK.forEach((id, i) => icon(APPS.find(a => a.id === id), 54 + i * 84, 639, false));
    this.homebar(k, P, true);
  }
  fitW(k, s, w, size, weight) { return k.fit(s, w, size, weight); }
  badge(k, id, x, y) { const n = id === 'messages' ? this.st.unread() : id === 'reminders' ? this.st.unreadNotes() : 0; if (!n) return; k.circle(x, y, 9, '#ff3b30'); k.text(n > 9 ? '9+' : n, x, y + .5, 11, '#fff', 750, 'center'); }
  eq(k, x, y, w, mu, n = 28) { const t = this.t * 5; for (let i = 0; i < n; i++) { const h = 3 + (mu.on ? Math.abs(Math.sin(t + i * .7)) * 16 * (.4 + .6 * Math.abs(Math.sin(i * .31))) : 0); k.rect(x + i * (w / n), y - h, 4, h, 'rgba(255,255,255,.55)', 2); } this.dirty = true; }
  // ---- lock ----
  drawLock(g, k, P, S) {
    const y = this.lockY.x, st = this.st, fade = clamp(1 + y / 380, 0, 1); g.save(); g.translate(0, y); g.globalAlpha = fade; k.wallpaper(S.wall); k.rect(0, 0, W, H, 'rgba(8,16,28,.28)'); this.statusBar(g, k, P, true);
    const w = this.host.weather(); k.glyph('lock', W / 2, 78, 16, 'rgba(255,255,255,.85)', 2); k.text(w.label + ' · ' + w.sub, W / 2, 102, 14, 'rgba(255,255,255,.85)', 600, 'center'); k.text(hh(st.time()), W / 2, 168, 86, '#fff', 200, 'center');
    const ns = st.notes().filter(n => !n.read).slice(-3).reverse(); let ny = 250; if (!ns.length) k.text('No new notifications', W / 2, 270, 14, 'rgba(255,255,255,.6)', 500, 'center');
    for (const n of ns) { k.glass(16, ny, 328, 66, 18, 'rgba(24,32,48,.55)'); k.appIcon(n.app === 'thread' ? 'messages' : APPS.some(a => a.id === n.app) ? n.app : 'reminders', 42, ny + 24, 13); k.text(this.fitW(k, n.title, 210, 13, 700), 64, ny + 20, 13, '#fff', 700); k.text(hh(n.t), 330, ny + 20, 11, 'rgba(255,255,255,.6)', 500, 'right'); k.text(this.fitW(k, n.text, 270, 13, 500), 30, ny + 46, 13, 'rgba(255,255,255,.88)', 500); k.hit('lock-n-' + n.id, n.title, 16, ny, 328, 66, () => { }, { lockfn: () => { this.locked = false; this.lockY.snap(0); this.openNote(n); this.dirty = true; } }); ny += 74; }
    k.glass(34, 624, 48, 48, 24, 'rgba(24,32,48,.5)'); k.glyph('calls', 58, 648, 20, '#fff', 2); k.hit('lock-phone', 'Phone', 34, 624, 48, 48, () => { }, { lockfn: () => { this.unlock(); if(this.host.callState?.()?.phase!=='incoming')setTimeout(() => this.push('calls'), 0); } });
    k.glass(278, 624, 48, 48, 24, 'rgba(24,32,48,.5)'); k.glyph('camera', 302, 648, 20, '#fff', 2); k.hit('lock-cam', 'Camera', 278, 624, 48, 48, () => { }, { lockfn: () => { this.locked = false; this.lockY.snap(0); this.push('camera'); this.dirty = true; } });
    const pulse = .55 + .45 * Math.sin(this.t * 2.6); k.text(this.host.a.input?.pad?.active ? 'Press '+(this.host.a.input.pad.family==='sony'?'×':'X')+' to unlock' : 'Swipe up to unlock', W / 2, 640, 13, `rgba(255,255,255,${pulse * .8})`, 600, 'center'); k.rect(121, 704, 118, 4, 'rgba(255,255,255,.75)', 2); this.dirty = true; g.restore();
  }
  // ---- app switcher ----
  drawSwitcher(g, k, P, S) {
    const o = clamp(this.sw.open.x, 0, 1); g.save(); g.globalAlpha = o; k.rect(0, 0, W, H, P.dark ? 'rgba(6,9,13,.97)' : 'rgba(236,238,243,.97)'); k.text('Recent', W / 2, 74, 17, P.text, 700, 'center'); k.items.length = 0;
    const ids = this.recents; if (!ids.length) k.text('No recent apps', W / 2, H / 2, 16, P.muted, 500, 'center'); const sel = this.swSel ?? 0;
    ids.forEach((id, i) => { const cx = W / 2 + i * 162 + this.sw.x, sc = 1 - Math.abs((cx - W / 2) / 420) * .15, cw = 150 * 1.1 * sc, ch = 300 * 1.1 * sc, cy = 360 + (1 - o) * 80; if (cx < -120 || cx > W + 120) return; const a = APPS.find(q => q.id === id), x = cx - cw / 2, y = cy - ch / 2;
      g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 22; k.rect(x, y, cw, ch, P.cardSolid, 22); g.restore(); const sn = this.snaps.get(id); g.save(); k.rr(x, y, cw, ch, 22); g.clip(); if (sn) g.drawImage(sn, x, y, cw, ch); else { k.rect(x, y, cw, ch, P.bg); k.appIcon(id, cx, cy, 30); } g.restore(); g.strokeStyle = this.input === 'key' && i === sel ? P.accent : P.border; g.lineWidth = this.input === 'key' && i === sel ? 2.5 : 1; k.rr(x + .5, y + .5, cw - 1, ch - 1, 22); g.stroke();
      k.appIcon(id, x + 18, y - 22, 12); k.text(a ? a.name : id, x + 36, y - 22, 13, P.text, 650); k.hit('card-' + id, a ? a.name : id, x, y, cw, ch, () => { this.sw.on = false; this.stack = [this.stack[0]]; this.push(id); }, { card: true, rid: id }); });
    k.text('Swipe a card up to close it', W / 2, 650, 12, P.muted, 500, 'center'); k.hit('sw-home', 'Home', 90, 686, 180, 30, () => { this.sw.on = false; this.home(); }); k.rect(121, 704, 118, 4, P.muted, 2); g.restore();
  }
  drawFocus(g, k, P, S, motion) {
    let prev = this.page.focus; if (this.locked || this.sw.on) return; const items = k.items.filter(i => !i.disabled && !i.nofocus && i.id !== 'back');
    if (!items.some(i => i.id === prev)) { this.page.focus = prev = (items[0] || { id: 'back' }).id; }
    const f = k.items.find(i => i.id === prev); const home = this.pageId === 'home', icon = home && f && f.id.startsWith('app-'); if (!f || (this.input !== 'key' && !icon)) { this.focusMoving = false; return; }
    const r = icon ? 35 : home ? 22 : 12, goal = icon ? { x: f.x + 4, y: f.y + 1, w: 70, h: 70 } : { x: f.x - 2, y: f.y - 2, w: f.w + 4, h: f.h + 4 };
    if (!this.focusRect || !S.motion) this.focusRect = { ...goal }; else for (const q of ['x', 'y', 'w', 'h']) this.focusRect[q] = lerp(this.focusRect[q], goal[q], .38);
    const fr = this.focusRect; this.focusMoving = Object.keys(goal).some(q => Math.abs(fr[q] - goal[q]) > .5); g.save(); if (f.scrollable) { g.beginPath(); g.rect(0, k.sc.top, W, k.sc.bottom - k.sc.top); g.clip(); } g.strokeStyle = home ? '#fff' : P.accent; g.lineWidth = 2.6; k.rr(fr.x, fr.y, fr.w, fr.h, r); g.stroke(); g.restore();
  }
  drawOverlays(g, k, P, S) {
    if (this.banner) { const b = this.banner, y = 8 + b.y.x; k.glass(10, y, 340, 62, 22, P.dark ? 'rgba(30,36,46,.92)' : 'rgba(255,255,255,.94)'); const n = b.n; k.appIcon(n.app === 'thread' ? 'messages' : APPS.some(a => a.id === n.app) ? n.app : 'reminders', 38, y + 31, 15); k.text(this.fitW(k, n.title, 230, 13, 700), 62, y + 22, 13, P.text, 700); k.text(this.fitW(k, n.text, 270, 12.5, 500), 62, y + 42, 12.5, P.muted, 500); }
    if (this.toastMsg) { const w = Math.max(120, k.measure(this.toastMsg.msg, 13, 650) + 36); k.glass((W - w) / 2, 640, w, 36, 18, P.dark ? 'rgba(40,46,56,.92)' : 'rgba(30,34,40,.88)'); k.text(this.toastMsg.msg, W / 2, 658, 13, '#fff', 650, 'center'); }
  }
}
export const fmtDist = d => d < 950 ? Math.round(d / 5) * 5 + ' m' : (d / 1000).toFixed(1) + ' km';
