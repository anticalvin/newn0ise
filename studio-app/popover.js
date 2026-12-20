'use strict';
/* POPOVER: one anchored surface shared by the colour instrument and n0body.
   Anchored beside its trigger on wide screens, a bottom sheet under 700px. Always inside the viewport.
   The first tap outside closes it and is swallowed: it never deselects, draws or presses what was under it. */
const StudioPopover = (() => {
  let current = null;
  const SHEET = 700;

  function close(restoreFocus = false) {
    const p = current;
    if (!p) return;
    current = null;
    document.removeEventListener('pointerdown', p.out, true);
    document.removeEventListener('keydown', p.key, true);
    window.removeEventListener('resize', p.place);
    window.visualViewport?.removeEventListener('resize', p.place);
    p.el.remove();
    p.anchor?.setAttribute('aria-expanded', 'false');
    p.onClose?.();
    if (restoreFocus) p.anchor?.focus?.({ preventScroll: true });
  }

  /* open({anchor, label, className, width, onClose}) -> {el, body, place, close, anchorTo}.  Only one popover is open at a time. */
  function open(o) {
    close();
    const el = document.createElement('div');
    el.className = 'popover glass-pop ' + (o.className || '');
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', o.label || 'Options');
    el.style.setProperty('--pw', (o.width || 264) + 'px');
    const grab = document.createElement('i'); grab.className = 'pop-grab'; grab.setAttribute('aria-hidden', 'true');
    const body = document.createElement('div'); body.className = 'pop-body';
    el.append(grab, body);
    document.body.append(el);

    const p = { el, body, anchor: o.anchor, onClose: o.onClose };
    p.place = () => {
      const sheet = innerWidth < SHEET;
      el.classList.toggle('sheet', sheet);
      if (sheet) { el.style.left = el.style.top = ''; return; }
      const vv = window.visualViewport, vw = vv?.width || innerWidth, vh = vv?.height || innerHeight;
      const a = p.anchor?.isConnected ? p.anchor.getBoundingClientRect() : null;
      const w = el.offsetWidth, h = el.offsetHeight, m = 8;
      let x, y;
      if (!a) { x = (vw - w) / 2; y = (vh - h) / 2; }
      else if (o.below) { x = a.left; y = a.bottom + 4; if (y + h > vh - m) y = Math.max(m, vh - h - m); }
      else {
        /* beside the trigger: left of it when the trigger sits on the right edge, otherwise right; vertically centred on it */
        x = a.left - w - m; if (x < m) x = a.right + m;
        if (x + w > vw - m) x = a.left + a.width / 2 - w / 2;
        y = a.top + a.height / 2 - h / 2;
        if (x < m || y < m || y + h > vh - m) { /* fall back: below, then above */
          if (a.bottom + m + h <= vh - m) y = a.bottom + m; else if (a.top - m - h >= m) y = a.top - m - h;
        }
      }
      el.style.left = Math.max(m, Math.min(vw - w - m, x)) + 'px';
      el.style.top = Math.max(m, Math.min(vh - h - m, y)) + 'px';
    };
    p.anchorTo = anchor => { p.anchor?.setAttribute('aria-expanded', 'false'); p.anchor = anchor; anchor?.setAttribute('aria-expanded', 'true'); p.place(); };
    p.close = restore => { if (current === p) close(restore); };
    p.out = e => {
      if (el.contains(e.target) || p.anchor?.contains?.(e.target) || e.target.closest?.('[data-popover-keep]')) return;
      /* swallow this tap and the click that follows it */
      e.stopPropagation(); e.preventDefault();
      const eat = ev => { ev.stopPropagation(); ev.preventDefault(); };
      document.addEventListener('click', eat, { capture: true, once: true });
      setTimeout(() => document.removeEventListener('click', eat, true), 500);
      close();
    };
    p.key = e => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); e.stopPropagation(); close(true); } };
    document.addEventListener('pointerdown', p.out, true);
    document.addEventListener('keydown', p.key, true);
    window.addEventListener('resize', p.place);
    window.visualViewport?.addEventListener('resize', p.place);
    p.anchor?.setAttribute('aria-expanded', 'true');
    current = p;
    requestAnimationFrame(() => p.place());
    p.place();
    return p;
  }
  return { open, close, get current() { return current; }, isOpen: () => !!current };
})();
