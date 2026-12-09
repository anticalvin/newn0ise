// The console in the player's apartment: a real little game (pong against a computer player) drawn on a canvas panel standing in for the television. It owns the keyboard while open
// (ui.modalOpen sees `.n0-game.on`, so the character does not walk away), Escape quits, and the best score is part of the saved world (economy.home).
export function playConsole(app, { onClose } = {}) {
  const el = document.createElement('div'); el.className = 'n0-game on glass';
  el.style.cssText = 'position:fixed;inset:0;display:grid;place-items:center;background:rgba(0,0,0,.72);z-index:60;font:600 13px system-ui,sans-serif;color:#e8f1ff';
  const W = 480, H = 300, cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.style.cssText = 'width:min(92vw,720px);aspect-ratio:8/5;border-radius:14px;background:#07090b;box-shadow:0 0 60px rgba(111,169,255,.25)';
  const hint = document.createElement('div'); hint.style.cssText = 'position:absolute;bottom:24px;opacity:.7'; hint.textContent = 'W / S or arrows to move · Esc to quit';
  const quit = document.createElement('button'); quit.type = 'button'; quit.textContent = 'Quit'; quit.setAttribute('aria-label', 'Quit game'); quit.style.cssText = 'position:absolute;top:max(16px,env(safe-area-inset-top));right:16px;min-width:44px;min-height:44px;padding:0 18px;border-radius:22px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.1);color:#fff;font:600 13px system-ui;cursor:pointer'; quit.onclick = () => close();
  el.append(cv, hint, quit); document.body.append(el);
  const g = cv.getContext('2d'), keys = new Set(), st = { py: H / 2, ay: H / 2, bx: W / 2, by: H / 2, vx: 190, vy: 90, ps: 0, as: 0, over: false, serve: 0.8 };
  const hi = () => (app.economy && app.economy.home.pongBest) || 0;
  const reset = dir => { st.bx = W / 2; st.by = H / 2; st.vx = 190 * dir; st.vy = (Math.random() - 0.5) * 160; st.serve = 0.8; };
  const key = (e, d) => { const k = e.key.toLowerCase(); if (['w', 's', 'arrowup', 'arrowdown'].includes(k)) { d ? keys.add(k) : keys.delete(k); e.preventDefault(); e.stopPropagation(); } if (d && k === 'escape') { e.preventDefault(); e.stopPropagation(); close(); } if (d && st.over && (k === 'enter' || k === ' ')) { st.ps = st.as = 0; st.over = false; reset(1); e.preventDefault(); e.stopPropagation(); } };
  const kd = e => key(e, true), ku = e => key(e, false); addEventListener('keydown', kd, true); addEventListener('keyup', ku, true);
  let last = performance.now(), raf = 0, closed = false;
  const frame = now => {
    if (closed) return; const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!st.over) {
      const dir = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0); st.py = Math.max(30, Math.min(H - 30, st.py + dir * 240 * dt));
      st.ay += Math.max(-150 * dt, Math.min(150 * dt, st.by - st.ay)) * 0.9; st.ay = Math.max(30, Math.min(H - 30, st.ay));
      if ((st.serve -= dt) <= 0) { st.bx += st.vx * dt; st.by += st.vy * dt; }
      if (st.by < 6 || st.by > H - 6) { st.vy *= -1; st.by = Math.max(6, Math.min(H - 6, st.by)); }
      if (st.vx < 0 && st.bx < 28 && Math.abs(st.by - st.py) < 34) { st.vx = Math.min(420, -st.vx * 1.06); st.vy += (st.by - st.py) * 3.2; st.bx = 28; }
      if (st.vx > 0 && st.bx > W - 28 && Math.abs(st.by - st.ay) < 34) { st.vx = -Math.min(420, st.vx * 1.04); st.vy += (st.by - st.ay) * 2.5; st.bx = W - 28; }
      if (st.bx < 0) { st.as++; reset(1); } else if (st.bx > W) { st.ps++; reset(-1); }
      if (st.ps >= 5 || st.as >= 5) { st.over = true; if (st.ps > hi() && app.economy) app.economy.home.pongBest = st.ps; }
    }
    g.fillStyle = '#07090b'; g.fillRect(0, 0, W, H); g.fillStyle = '#26303a'; for (let y = 8; y < H; y += 22) g.fillRect(W / 2 - 1, y, 2, 12);
    g.fillStyle = '#cfe2ff'; g.fillRect(14, st.py - 30, 8, 60); g.fillRect(W - 22, st.ay - 30, 8, 60); g.fillRect(st.bx - 5, st.by - 5, 10, 10);
    g.font = '600 28px system-ui'; g.textAlign = 'center'; g.fillText(st.ps, W / 2 - 50, 40); g.fillText(st.as, W / 2 + 50, 40);
    g.font = '600 11px system-ui'; g.fillStyle = '#7f95ad'; g.fillText('BEST ' + hi(), W / 2, H - 10);
    if (st.over) { g.fillStyle = '#fff'; g.font = '600 22px system-ui'; g.fillText(st.ps > st.as ? 'You win' : 'You lose', W / 2, H / 2 - 4); g.font = '600 12px system-ui'; g.fillText('Enter to play again', W / 2, H / 2 + 20); }
    raf = requestAnimationFrame(frame);
  };
  function close() { if (closed) return; closed = true; cancelAnimationFrame(raf); removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); el.remove(); onClose && onClose(); }
  raf = requestAnimationFrame(frame);
  return { close, state: st, el };
}
