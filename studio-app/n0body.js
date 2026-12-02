'use strict';
/* N0BODY: n0ise's pixel companion ("specimen 003"). Ported from the standalone n0body.html, same drawing, no assets, no network.
   Every specimen is a registry entry in N0body.specimens ({label, moods, effects, render}); n0body is the first.

     const body = N0body.create({canvas, size: 36, crop: [22,14,116,116]});
     body.setMood('CURIOUS'); body.poke(); body.setOptions({effect:'HALFTONE', reverse:true}); body.pause(); body.resume(); body.destroy();
     body.react('save')            // host events: layer, near, gesture, save, export, idle, deselect, delete, undo, redo, warning, motion

   It renders at 160x160 internally and scales that to the canvas with smoothing when the window is small.
   One shared rAF ticker serves every instance and stops when none is active.
   An instance is active only while: not paused, the tab is visible, the canvas is on screen, and neither Calm mode nor reduced motion is set
   (in those cases it draws one frame on every change). */
const N0body = (() => {
  const N = 160;
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const noise = (x, y, z = 0) => { let n = Math.imul(x + z * 31, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const reducedQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

  /* ---------- specimen 003: n0body ---------- */
  const MOODS = ['IDLE', 'CURIOUS', 'FOCUS', 'DREAM', 'EXCITED', 'SLEEP', 'SHY', 'DISSOLVE', 'GLITCH'];
  const EFFECTS = ['DITHER', 'HALFTONE', 'STIPPLE', 'WOODCUT', 'SOLID'];

  /* draws one frame of the creature into ctx (160x160). S = {mood, effect, t, hit, lookX, lookY, grain, flow, depth, crt, reverse}; m/mctx is a scratch canvas */
  function renderN0body(ctx, S, m, mctx) {
    const { mood, effect, t, hit, lookX, lookY } = S;
    const ink = S.reverse ? '#eae6da' : '#302033', paper = S.reverse ? '#171419' : '#f8f4e9';
    const g = S.grain / 100, f = S.flow / 100, d = S.depth / 100;
    const energy = mood === 'EXCITED' ? 1.8 : mood === 'SLEEP' ? .3 : mood === 'FOCUS' ? .45 : 1;
    const phase = t * (.65 + f * 2) * energy;
    const cx = 80 + Math.sin(phase * .7) * 3 * f + lookX * 2, cy = 68 + Math.sin(phase) * 3 * energy - 6 * hit;
    const squash = 1 + .035 * Math.sin(phase * 1.2) + hit * .08;
    const lower = u => { const envelope = Math.sin(Math.PI * u) ** .65; return 28 + envelope * (11 + 9 * Math.cos(u * 7 * Math.PI - phase * 1.4) + 5 * Math.sin(u * 3 * Math.PI + phase)); };
    /* a single non-self-intersecting outline: dome, right flank, travelling hem, left flank */
    mctx.clearRect(0, 0, N, N); mctx.save(); mctx.translate(cx, cy); mctx.scale(squash, 1 / squash); mctx.fillStyle = '#fff'; mctx.beginPath();
    mctx.moveTo(-42, 22); mctx.bezierCurveTo(-36, 13, -39, -9, -32, -24); mctx.bezierCurveTo(-23, -43, -6, -48, 10, -45); mctx.bezierCurveTo(32, -42, 40, -24, 40, -3);
    mctx.bezierCurveTo(40, 10, 42, 17, 45, 22); mctx.quadraticCurveTo(48, 28, 43, 28);
    for (let i = 0; i <= 90; i++) { const u = i / 90; mctx.lineTo(43 - 86 * u, lower(u)); }
    mctx.quadraticCurveTo(-48, 28, -42, 22); mctx.closePath(); mctx.fill(); mctx.restore();
    const data = mctx.getImageData(0, 0, N, N).data;
    const inside = (x, y) => x >= 0 && y >= 0 && x < N && y < N && data[(y * N + x) * 4 + 3] > 127;

    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = paper; ctx.fillRect(0, 0, N, N); ctx.fillStyle = ink;
    /* ambient halo and grounded halftone shadow, both binary ink */
    for (let y = 15; y < 144; y++) for (let x = 15; x < 145; x++) {
      if (inside(x, y)) continue;
      const r = ((x - 80) / 63) ** 2 + ((y - 71) / 64) ** 2;
      if (y % 3 === 0 && x % 3 === 0 && r < 1 && noise(x, y) < .15 * (1 - r)) ctx.fillRect(x, y, 1, 1);
      const s = ((x - 80) / 32) ** 2 + ((y - 137) / 5) ** 2;
      if (s < 1 && noise(x, y) < .8 * (1 - s)) ctx.fillRect(x, y, 1, 1);
    }
    for (let y = 10; y < 130; y++) for (let x = 20; x < 140; x++) {
      if (!inside(x, y)) continue;
      const edge = !inside(x - 2, y) || !inside(x + 2, y) || !inside(x, y - 2) || !inside(x, y + 2);
      const u = clamp((43 - (x - cx) / squash) / 86), hem = cy + lower(u) / squash, near = clamp(1 - (hem - y) / 30), side = clamp((Math.abs(x - cx) - 25) / 18);
      const shade = clamp(near ** 1.55 * (.78 + d * .2) + side ** 2 * .32 + g * .035);
      let threshold = (B[(y & 3) * 4 + (x & 3)] + .5) / 16;
      if (effect === 'HALFTONE') { const xx = ((x + 2 * y) % 5) - 2, yy = ((2 * x - y + 500) % 5) - 2; threshold = (xx * xx + yy * yy) / 9 + .025; }
      else if (effect === 'STIPPLE') threshold = noise(x, y);
      else if (effect === 'WOODCUT') threshold = ((x + y * 2) % 7) / 7;
      else if (effect === 'SOLID') threshold = 2;
      let on = edge || shade > threshold;
      if (mood === 'DISSOLVE' && y > cy + 15 && !edge && noise(x, y, Math.floor(t * 5)) < near * .4) on = false;
      if (on) ctx.fillRect(x, y, 1, 1);
    }
    const eye = (x, y, rx, ry, third) => {
      let blink = 1; const b = (t + (third ? 1.2 : 0)) % 5.4;
      if (b > 5.05 && b < 5.35) blink = Math.max(.13, Math.abs(b - 5.2) / .15);
      if (mood === 'SLEEP') blink = third ? .22 : .12;
      if (mood === 'DREAM') blink *= .65;
      if (mood === 'SHY') blink *= .75;
      if (mood === 'FOCUS' && third) ry *= 1.23;
      ry = Math.max(1, ry * blink); x = Math.round(x); y = Math.round(y); ctx.fillStyle = ink;
      for (let j = -Math.ceil(ry); j <= ry; j++) for (let i = -rx; i <= rx; i++) if ((Math.abs(i) / rx) ** 3 + (Math.abs(j) / ry) ** 3 <= 1) ctx.fillRect(x + i, y + j, 1, 1);
      if (ry < 3) return;
      const a = x + Math.round(lookX * (third ? 1 : 2)), b2 = y + Math.round(lookY * 2) - 1; ctx.fillStyle = paper;
      for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (Math.abs(i) + Math.abs(j) * .85 <= 1.5 || i === 0 || (j === 0 && Math.abs(i) <= 3)) ctx.fillRect(a + i, b2 + j, 1, 1);
    };
    eye(cx - 15, cy - 8, 7, 11, false); eye(cx + 15, cy - 8, 7, 11, false); eye(cx, cy - 27, 6, 8, true);
    ctx.fillStyle = ink;
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) ctx.fillRect(Math.round(cx + side * 24 + i - 2), Math.round(cy + 7 + (i % 2) * 2), 1, 1);
    /* detached grains and quiet sparkle accents */
    for (let i = 0; i < 35; i++) {
      const x = Math.floor(cx - 53 + noise(i, 6) * 106), y = Math.floor(cy + 20 + noise(i, 7) * 43 + (mood === 'DISSOLVE' ? t * 8 % 12 : Math.sin(phase + i) * 3));
      if (!inside(x, y) && noise(i, 9) < g * .6 + hit * .3 + (mood === 'DISSOLVE' ? .25 : 0)) ctx.fillRect(x, y, 1 + (i % 9 === 0), 1);
    }
    for (const [x, y, k] of [[36, 32, 3], [132, 61, 2], [29, 107, 2]]) {
      if (mood === 'SLEEP') continue;
      const z = Math.round(k + Math.sin(phase * 1.5 + x) * .6);
      ctx.fillRect(x - z, y, z * 2 + 1, 1); ctx.fillRect(x, y - z, 1, z * 2 + 1);
    }
    if (mood === 'GLITCH' || hit > .5) {
      const copy = ctx.getImageData(0, 0, N, N);
      for (let i = 0; i < 4; i++) { const y = 35 + Math.floor(noise(i, Math.floor(t * 8)) * 75), shift = Math.round((noise(i, 3, Math.floor(t * 8)) - .5) * 10); ctx.putImageData(copy, shift, 0, 0, y, N, 2); }
    }
    if (S.crt) {
      ctx.fillStyle = 'rgba(0,0,0,.13)'; for (let y = 0; y < N; y += 2) ctx.fillRect(0, y, N, 1);
      const v = ctx.createRadialGradient(80, 80, 48, 80, 80, 110); v.addColorStop(0, 'transparent'); v.addColorStop(1, 'rgba(0,0,0,.32)'); ctx.fillStyle = v; ctx.fillRect(0, 0, N, N);
    }
  }

  const specimens = {
    n0body: { label: 'specimen 003', moods: MOODS, effects: EFFECTS, render: renderN0body }
  };

  /* ---------- shared ticker, visibility ---------- */
  const live = new Set();
  let raf = 0, docHidden = typeof document !== 'undefined' && document.hidden, totalFrames = 0, listening = false, lastMs = 0;
  const loop = now => {
    raf = 0;
    let any = false;
    for (const b of live) any = b._tick(now) || any;
    if (live.size) raf = requestAnimationFrame(loop);
  };
  const kick = () => { if (!raf && live.size) raf = requestAnimationFrame(loop); };
  function recheck() { for (const b of all) b._sync(); }
  const all = new Set();
  const onVisibility = () => { docHidden = document.hidden; recheck(); };
  const onPointer = e => { for (const b of live) b._pointer(e); };
  function listen(on) {
    if (on === listening) return;
    listening = on;
    if (on) window.addEventListener('pointermove', onPointer, { passive: true });
    else window.removeEventListener('pointermove', onPointer);
  }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility);
  reducedQuery?.addEventListener?.('change', recheck);

  /* ---------- instance ---------- */
  const TRANSIENT = new Set(['CURIOUS', 'FOCUS', 'EXCITED', 'SHY', 'DISSOLVE', 'GLITCH']);
  const CAPTIONS = { layer: 'New layer. Nice.', select: 'Looking at that one.', tool: 'Switching tools.', gesture: 'Watching you work.', colour: 'Ooh, colour.', transform: 'Moving things around.', save: 'Saved. Breathe.', export: 'Exported. Off it goes.', deselect: 'Nothing selected.', delete: 'Gone.', undo: 'Rewinding.', redo: 'Fast forward.', warning: 'Something looks off.', motion: 'Dreaming in motion.', 'motion-stop': 'Motion stopped.', near: 'Hello.', idle: 'Zzz.', graph: 'Wiring things up.', path: 'Careful curves.' };
  const REACTIONS = { select: 'CURIOUS', tool: 'FOCUS', colour: 'EXCITED', transform: 'FOCUS', graph: 'FOCUS', path: 'FOCUS', layer: 'CURIOUS', near: 'CURIOUS', gesture: 'FOCUS', save: 'EXCITED', export: 'EXCITED', deselect: 'SHY', delete: 'DISSOLVE', undo: 'GLITCH', redo: 'GLITCH', warning: 'GLITCH', motion: 'DREAM' };
  const DEFAULTS = { effect: 'DITHER', grain: 45, flow: 45, depth: 65, crt: false, reverse: false, calm: false, reacts: true };

  function create(cfg) {
    const spec = specimens[cfg.specimen || 'n0body'];
    if (!spec) throw new Error('Unknown specimen: ' + cfg.specimen);
    const canvas = cfg.canvas, size = cfg.size || 160, dpr = Math.min(3, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
    const crop = cfg.crop || [0, 0, N, N];
    const fps = cfg.fps || (size < 100 ? 12 : 25);
    let px = Math.max(1, Math.round(size * dpr));
    canvas.width = canvas.height = px;
    const out = canvas.getContext('2d');
    const buf = document.createElement('canvas'); buf.width = buf.height = N;
    const bx = buf.getContext('2d', { willReadFrequently: true });
    const mask = document.createElement('canvas'); mask.width = mask.height = N;
    const mx = mask.getContext('2d', { willReadFrequently: true });
    const S = { mood: 'IDLE', effect: DEFAULTS.effect, t: 0, hit: 0, lookX: 0, lookY: 0, grain: DEFAULTS.grain, flow: DEFAULTS.flow, depth: DEFAULTS.depth, crt: false, reverse: false };
    const o = { calm: false, reacts: true };
    let paused = false, inView = true, last = 0, targetX = 0, targetY = 0, manual = false, lastReact = 0, lastActivity = performance.now(), revert = 0, destroyed = false, frames = 0, motionOn = false, io = null;
    const smooth = !cfg.crisp && size < 150;
    /* crisp: the 160px pixel art is scaled up by a whole number with no smoothing, so every dot stays sharp; the browser only ever shrinks it slightly. Refit when the element changes size. */
    function fit() {
      if (!cfg.crisp) return;
      const r = canvas.getBoundingClientRect(); if (!r.width) return;
      const n = crop[2] * Math.max(1, Math.ceil(r.width * dpr / crop[2]));
      if (canvas.width !== n) { canvas.width = canvas.height = n; px = n; if (!destroyed) draw(); }
    }

    function blit() {
      out.imageSmoothingEnabled = smooth; out.imageSmoothingQuality = 'high';
      out.clearRect(0, 0, px, px);
      out.drawImage(buf, crop[0], crop[1], crop[2], crop[3], 0, 0, px, px);
    }
    function draw() {
      const t0 = performance.now();
      spec.render(bx, S, mask, mx);
      blit();
      lastMs = performance.now() - t0; frames++; totalFrames++;
    }
    const reduced = () => !cfg.ignoreReduced && !!reducedQuery?.matches;
    const calm = () => o.calm || reduced();
    const active = () => !destroyed && !paused && !docHidden && inView && !calm();
    function sync() {
      const on = active();
      if (on) { live.add(api); last = performance.now(); kick(); } else live.delete(api);
      listen([...all].some(b => live.has(b)));
    }
    function still() { if (!destroyed && (calm() || paused) && !docHidden) draw(); }   /* calm or paused: one frame per change */

    function tick(now) {
      if (!active()) return false;
      if (now - last < 1000 / fps) return true;
      const dt = Math.min(.065, (now - last) / 1000); last = now;
      S.t += dt; S.hit *= Math.exp(-dt * 3);
      S.lookX += (targetX - S.lookX) * .17; S.lookY += (targetY - S.lookY) * .17;
      if (!manual && o.reacts && S.mood !== 'SLEEP' && now - lastActivity > 90000) setMoodInternal('SLEEP', false);
      draw();
      return true;
    }
    function pointer(e) {
      const r = canvas.getBoundingClientRect(); if (!r.width) return;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      targetX = clamp((e.clientX - cx) / (innerWidth / 2), -1, 1); targetY = clamp((e.clientY - cy) / (innerHeight / 2), -1, 1);
      if (Math.hypot(e.clientX - cx, e.clientY - cy) < r.width * 2.2) react('near');
      if (S.mood === 'SLEEP' && !manual && o.reacts) wake();
    }
    function wake() { lastActivity = performance.now(); if (S.mood === 'SLEEP' && !manual) setMoodInternal('IDLE', false); }

    function setMoodInternal(m, fromUser) {
      if (!spec.moods.includes(m)) return;
      S.mood = m; S.hit = Math.max(S.hit, .35);
      clearTimeout(revert);
      if (!fromUser && TRANSIENT.has(m)) revert = setTimeout(() => { if (!manual && S.mood === m) { S.mood = 'IDLE'; cfg.onMood?.('IDLE'); still(); } }, 3200);
      cfg.onMood?.(m);
      still();
    }
    /* host events. Debounced to one mood change per 0.7 s (the caption updates every time); ignored while Reacts is off or you picked a mood yourself. */
    function react(event, note) {
      if (destroyed || !o.reacts) return;
      const now = performance.now();
      const cap = note || CAPTIONS[event];
      if (cap && event !== 'near') cfg.onNote?.(cap, event);
      if (event === 'motion') { motionOn = true; }
      if (event === 'motion-stop') { motionOn = false; if (S.mood === 'DREAM' && !manual) setMoodInternal('IDLE', false); return; }
      if (event !== 'idle') lastActivity = now;
      if (manual) return;
      const mood = event === 'idle' ? 'SLEEP' : REACTIONS[event];
      if (!mood || mood === S.mood || now - lastReact < 700) return;
      if (S.mood === 'DREAM' && motionOn && event !== 'delete' && event !== 'warning') return;
      lastReact = now;
      setMoodInternal(mood, false);
      if (mood === 'DREAM') clearTimeout(revert);
    }

    const api = {
      el: canvas,
      setMood(m) { manual = m !== 'IDLE'; lastReact = 0; setMoodInternal(m, true); if (!manual) wake(); },
      poke() { S.hit = 1; lastActivity = performance.now(); still(); },
      setOptions(next = {}) {
        for (const k of ['effect', 'grain', 'flow', 'depth', 'crt', 'reverse']) if (k in next) S[k] = next[k];
        if ('calm' in next) o.calm = !!next.calm;
        if ('reacts' in next) o.reacts = !!next.reacts;
        if (!spec.effects.includes(S.effect)) S.effect = spec.effects[0];
        sync(); still();
      },
      pause() { paused = true; sync(); },
      resume() { paused = false; sync(); if (calm()) still(); },
      destroy() { destroyed = true; clearTimeout(revert); live.delete(api); all.delete(api); io?.disconnect(); ro?.disconnect(); listen([...all].some(b => live.has(b))); },
      react,
      get mood() { return S.mood; }, get options() { return { ...S, ...o }; },
      get running() { return live.has(api); }, get frames() { return frames; },
      get moods() { return spec.moods; }, get effects() { return spec.effects; },
      save(name = 'n0body.png') { const c = document.createElement('canvas'); c.width = c.height = N; c.getContext('2d').drawImage(buf, 0, 0); const a = document.createElement('a'); a.download = name; a.href = c.toDataURL(); a.click(); },
      redraw() { draw(); },
      _tick: tick, _sync: sync, _pointer: pointer
    };
    all.add(api);
    if (typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver(entries => { inView = entries[entries.length - 1].isIntersecting; sync(); if (inView && !active()) still(); }, { threshold: 0.01 });
      io.observe(canvas);
    }
    let ro = null; if (cfg.crisp && typeof ResizeObserver === 'function') { ro = new ResizeObserver(fit); ro.observe(canvas); }
    if (cfg.options) { api.setOptions(cfg.options); } else sync();
    fit(); draw();
    return api;
  }

  return { create, specimens, defaults: DEFAULTS, moods: MOODS, effects: EFFECTS,
    stats: () => ({ frames: totalFrames, active: live.size, lastMs, hidden: docHidden }) };
})();
