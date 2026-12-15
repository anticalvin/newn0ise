'use strict';
/* CHROMA: Studio's colour instrument. Pure colour maths (sRGB, HSV, HSL, OKLab/OKLCH, WCAG contrast) plus one mount() that builds
   Square / Wheel, HEX RGB HSL OKLCH fields, an eyedropper, a before/after swatch, swatch groups, harmonies and a contrast chip.
   It never touches the document: the caller supplies onBegin / onPreview / onCommit, so one drag is one undo step.
   The same instance can be re-aimed at another layer with bind(), which is how the popover stays open while the selection changes. */
const StudioChroma = (() => {
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const hsvToRgb = (H, S, V) => { const f = n => { const k = (n + H / 60) % 6; return Math.round(255 * V * (1 - S * Math.max(0, Math.min(k, 4 - k, 1)))); }; return [f(5), f(3), f(1)]; };
  const rgbToHsv = (r, g, b) => {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let H = 0;
    if (d) { if (max === r) H = ((g - b) / d) % 6; else if (max === g) H = (b - r) / d + 2; else H = (r - g) / d + 4; H = (H * 60 + 360) % 360; }
    return [H, max ? d / max : 0, max];
  };
  const toHex = rgb => '#' + rgb.map(n => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0')).join('');
  const fromHex = c => { const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c).trim()); if (!m) return null; let h = m[1].toLowerCase(); if (h.length === 3) h = [...h].map(x => x + x).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const norm = c => { const r = fromHex(c); return r ? toHex(r) : null; };

  /* HSL */
  const rgbToHsl = (r, g, b) => {
    const [H, , V] = rgbToHsv(r, g, b), max = Math.max(r, g, b) / 255, min = Math.min(r, g, b) / 255, L = (max + min) / 2;
    const S = max === min ? 0 : (max - min) / (1 - Math.abs(2 * L - 1));
    void V; return [H, S, L];
  };
  const hslToRgb = (H, S, L) => { const a = S * Math.min(L, 1 - L), f = n => { const k = (n + H / 30) % 12; return Math.round(255 * (L - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; };

  /* OKLab / OKLCH (Björn Ottosson's published matrices). L 0..1, C about 0..0.4, H degrees. */
  const lin = c => { c /= 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; };
  const unlin = c => 255 * (c <= .0031308 ? 12.92 * c : 1.055 * Math.max(0, c) ** (1 / 2.4) - .055);
  const rgbToOklab = (r, g, b) => {
    const R = lin(r), G = lin(g), B = lin(b);
    const l = Math.cbrt(.4122214708 * R + .5363325363 * G + .0514459929 * B), m = Math.cbrt(.2119034982 * R + .6806995451 * G + .1073969566 * B), s = Math.cbrt(.0883024619 * R + .2817188376 * G + .6299787005 * B);
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
  };
  const oklabToLinear = (L, a, b) => {
    const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.2914855480 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
  };
  const oklabToRgb = (L, a, b) => oklabToLinear(L, a, b).map(unlin);
  const rgbToOklch = (r, g, b) => { const [L, a, bb] = rgbToOklab(r, g, b), C = Math.hypot(a, bb); return [L, C, C < 1e-4 ? 0 : (Math.atan2(bb, a) * 180 / Math.PI + 360) % 360]; };
  const inGamut = lab => oklabToLinear(...lab).every(v => v >= -.0005 && v <= 1.0005);
  /* oklch -> sRGB; colours outside sRGB lose chroma (hue and lightness kept) instead of being clipped channel by channel */
  const oklchToRgb = (L, C, H) => {
    L = clamp(L, 0, 1); C = Math.max(0, C);
    const lab = c => [L, c * Math.cos(H * Math.PI / 180), c * Math.sin(H * Math.PI / 180)];
    if (!inGamut(lab(C))) { let lo = 0, hi = C; for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; if (inGamut(lab(mid))) lo = mid; else hi = mid; } C = lo; }
    return oklabToRgb(...lab(C)).map(v => clamp(Math.round(v), 0, 255));
  };

  /* WCAG 2 contrast */
  const luminance = ([r, g, b]) => .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b);
  const contrast = (a, b) => { const x = luminance(fromHex(a) || [0, 0, 0]), y = luminance(fromHex(b) || [0, 0, 0]); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const grade = ratio => ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'AA large' : 'Low';

  /* ---- UI ---- */
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const NS = 'http://www.w3.org/2000/svg';
  let uid = 0, memory = null;      /* the last position, so a colour you just picked reopens exactly where you left it (greys and blacks lose their hue otherwise) */
  const FORMATS = ['HEX', 'RGB', 'HSB', 'HSL', 'LAB', 'CMYK', 'OKLCH'];
  const KIT = () => (typeof StudioColourKit !== 'undefined' ? StudioColourKit : null);

  function mount(o) {
    let cfg = o;
    const id = 'ch' + (++uid);
    const root = el('div', 'chroma');
    let mode = 'square', format = 'HEX';
    try { format = FORMATS.includes(localStorage.getItem('n0ise.chromaFormat')) ? localStorage.getItem('n0ise.chromaFormat') : 'HEX'; } catch {}
    let [h, s, v] = rgbToHsv(...(fromHex(cfg.value) || [0, 0, 0])), exact = norm(cfg.value), original = exact, began = false, kbTimer = 0, dragging = false;
    if (memory && memory.hex === exact) [h, s, v] = memory.hsv;
    const cur = () => exact || toHex(hsvToRgb(h, s, v));

    /* one change of colour: begin once, preview as often as needed, commit once */
    const begin = () => { if (!began) { began = true; cfg.onBegin?.(); } };
    const commit = () => { if (began) { began = false; cfg.onCommit?.(cur()); drawGroups(); } };
    const setHex = (c, final = true) => { const rgb = fromHex(c); if (!rgb) return false; [h, s, v] = rgbToHsv(...rgb); exact = toHex(rgb); begin(); cfg.onPreview?.(exact); paint(); if (final) commit(); return true; };
    const setHSV = (final = true) => { exact = null; begin(); cfg.onPreview?.(cur()); paint(); if (final) commit(); };

    /* a drag surface: pointer capture, one update per frame, one commit on release */
    const track = (node, fn) => {
      let on = false, raf = 0, last = null;
      const run = () => { raf = 0; if (last) { const e = last; last = null; fn(e); } };
      node.addEventListener('pointerdown', e => { if (e.button > 0) return; on = dragging = true; node.setPointerCapture(e.pointerId); node.focus({ preventScroll: true }); e.preventDefault(); last = e; run(); });
      node.addEventListener('pointermove', e => { if (!on) return; last = { clientX: e.clientX, clientY: e.clientY }; if (!raf) raf = requestAnimationFrame(run); });
      const end = () => { if (!on) return; on = false; if (raf) { cancelAnimationFrame(raf); raf = 0; } if (last) run(); dragging = false; commit(); };
      node.addEventListener('pointerup', end); node.addEventListener('pointercancel', end); node.addEventListener('lostpointercapture', end);
    };
    const keys = (node, step) => node.addEventListener('keydown', e => {
      if (!/^Arrow|^Home$|^End$/.test(e.key) || e.ctrlKey || e.metaKey) return;
      e.preventDefault(); e.stopPropagation();
      step(e); setHSV(false); clearTimeout(kbTimer); kbTimer = setTimeout(commit, 450);
    });

    /* ---- modes ---- */
    const modes = el('div', 'seg ch-seg'); modes.setAttribute('role', 'tablist'); modes.setAttribute('aria-label', 'Colour picker style');
    const views = { square: el('div', 'chroma-view'), wheel: el('div', 'chroma-view') };
    for (const [k, label] of [['square', 'Square'], ['wheel', 'Wheel']]) {
      const b = el('button', '', label); b.type = 'button'; b.dataset.mode = k; b.setAttribute('role', 'tab');
      b.onclick = () => { mode = k; showMode(); };
      modes.append(b);
    }

    /* ---- square: saturation and brightness, plus hue ---- */
    const sv = el('div', 'ch-sv'); sv.tabIndex = 0; sv.setAttribute('role', 'application');
    sv.setAttribute('aria-label', 'Saturation and brightness. Left and right change saturation, up and down change brightness.');
    const svHandle = el('i', 'ch-handle'); sv.append(svHandle);
    track(sv, e => { const r = sv.getBoundingClientRect(); s = clamp((e.clientX - r.left) / r.width, 0, 1); v = 1 - clamp((e.clientY - r.top) / r.height, 0, 1); setHSV(false); });
    keys(sv, e => { const k = e.key, d = e.shiftKey ? .05 : .01; if (k === 'ArrowLeft') s = clamp(s - d, 0, 1); else if (k === 'ArrowRight') s = clamp(s + d, 0, 1); else if (k === 'ArrowUp') v = clamp(v + d, 0, 1); else if (k === 'ArrowDown') v = clamp(v - d, 0, 1); });
    const hue = el('div', 'ch-strip ch-hue'); hue.tabIndex = 0; hue.setAttribute('role', 'slider'); hue.setAttribute('aria-label', 'Hue'); hue.setAttribute('aria-valuemin', '0'); hue.setAttribute('aria-valuemax', '360');
    const hueThumb = el('i', 'ch-handle'); hue.append(el('b', 'ch-track'), hueThumb);
    track(hue, e => { const r = hue.getBoundingClientRect(); h = clamp((e.clientX - r.left) / r.width, 0, 1) * 360; setHSV(false); });
    keys(hue, e => { const d = e.shiftKey ? 10 : 2; if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') h = (h - d + 360) % 360; else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') h = (h + d) % 360; else if (e.key === 'Home') h = 0; else if (e.key === 'End') h = 359; });
    const note = el('p', 'ch-note', 'Colours have no alpha here. Use layer opacity.');
    views.square.append(sv, hue, note);

    /* ---- wheel (alternate mode): hue ring + saturation/value square ---- */
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 240 240'); svg.setAttribute('class', 'chroma-wheel'); svg.tabIndex = 0;
    svg.setAttribute('role', 'application'); svg.setAttribute('aria-label', 'Colour wheel. Left and right change hue, up and down change brightness, Shift with left and right changes saturation.');
    let ring = '';
    const pt = (r, a) => `${(120 + r * Math.cos(a)).toFixed(2)} ${(120 + r * Math.sin(a)).toFixed(2)}`;
    for (let i = 0; i < 360; i += 3) { const a = (i - 90) * Math.PI / 180, b = (i + 3.5 - 90) * Math.PI / 180; ring += `<path d="M${pt(87, a)} L${pt(109, a)} A109 109 0 0 1 ${pt(109, b)} L${pt(87, b)} A87 87 0 0 0 ${pt(87, a)}" fill="hsl(${i} 100% 50%)"/>`; }
    svg.innerHTML = `<defs><linearGradient id="${id}w" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="${id}k" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000"/></linearGradient></defs>
      <g style="pointer-events:none">${ring}</g><circle cx="120" cy="120" r="85" fill="#1d1c1b" style="pointer-events:none"/>
      <rect class="sv-base" x="64" y="64" width="112" height="112" rx="6"/><rect x="64" y="64" width="112" height="112" rx="6" fill="url(#${id}w)"/><rect x="64" y="64" width="112" height="112" rx="6" fill="url(#${id}k)"/>
      <circle class="sv-point" r="9" fill="none" stroke="#fff" stroke-width="3"/><circle class="sv-point-o" r="10.5" fill="none" stroke="#0008" stroke-width="1.5"/><circle class="hue-point" r="9" fill="#fff" stroke="#0008" stroke-width="2"/>`;
    views.wheel.append(svg);
    const svBase = svg.querySelector('.sv-base'), svPoint = svg.querySelector('.sv-point'), svPointO = svg.querySelector('.sv-point-o'), huePoint = svg.querySelector('.hue-point');
    let zone = 'sv';
    track(svg, e => {
      const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) * 240 / r.width, y = (e.clientY - r.top) * 240 / r.height;
      if (e.type === 'pointerdown') zone = Math.hypot(x - 120, y - 120) > 83 ? 'hue' : 'sv';
      if (zone === 'hue') h = (Math.atan2(y - 120, x - 120) * 180 / Math.PI + 90 + 360) % 360;
      else { s = clamp((x - 64) / 112, 0, 1); v = 1 - clamp((y - 64) / 112, 0, 1); }
      setHSV(false);
    });
    keys(svg, e => { const k = e.key, dir = (k === 'ArrowRight' || k === 'ArrowUp') ? 1 : -1; if (k === 'ArrowLeft' || k === 'ArrowRight') { if (e.shiftKey) s = clamp(s + dir * .05, 0, 1); else h = (h + dir * (e.altKey ? .2 : 2) + 360) % 360; } else v = clamp(v + dir * .03, 0, 1); });
    svg.addEventListener('blur', () => { clearTimeout(kbTimer); commit(); });
    sv.addEventListener('blur', () => { clearTimeout(kbTimer); commit(); });
    hue.addEventListener('blur', () => { clearTimeout(kbTimer); commit(); });

    /* ---- before / after, eyedropper, contrast ---- */
    const tools = el('div', 'ch-tools');
    const split = el('button', 'ch-split'); split.type = 'button'; split.title = 'Before and after. Tap to go back to the colour you started with.';
    const was = el('i'), now = el('i'); split.append(was, now);
    split.onclick = () => { if (original) setHex(original); };
    const eye = el('button', 'softbtn ch-eye', 'Pick'); eye.type = 'button'; eye.title = 'Eyedropper: pick a colour from the screen'; eye.setAttribute('aria-label', 'Eyedropper');
    eye.onclick = async () => {
      if (window.EyeDropper) { try { const r = await new window.EyeDropper().open(); setHex(r.sRGBHex); } catch {} }
      else cfg.pick?.();
    };
    const chip = el('span', 'ch-contrast'); chip.setAttribute('role', 'status');
    const readable = el('button', 'softbtn ch-fix', 'Make readable'); readable.type = 'button'; readable.hidden = true; readable.title = 'Nudge lightness until it reaches 4.5:1 against the background';
    readable.onclick = () => { const bg = cfg.background?.(), kit = KIT(); if (bg && kit) setHex(kit.fixContrast(cur(), bg, 4.5)); };
    tools.append(split, eye, chip, readable);
    const printed = el('p', 'ch-note ch-print'); printed.setAttribute('role', 'status'); printed.hidden = true;

    /* ---- fields ---- */
    const fmt = el('div', 'seg ch-seg ch-fmt'); fmt.setAttribute('role', 'group'); fmt.setAttribute('aria-label', 'Colour format');
    for (const f of FORMATS) { const b = el('button', '', f); b.type = 'button'; b.dataset.format = f; b.onclick = () => { format = f; try { localStorage.setItem('n0ise.chromaFormat', f); } catch {} showFormat(); paint(); }; fmt.append(b); }
    const fields = el('div', 'ch-fields'); let inputs = [];
    const SPEC = {
      HEX: [['Hex', 'text']],
      RGB: [['R', 255, 1], ['G', 255, 1], ['B', 255, 1]],
      HSB: [['H', 360, 1], ['S', 100, 1], ['B', 100, 1]],
      HSL: [['H', 360, 1], ['S', 100, 1], ['L', 100, 1]],
      LAB: [['L', 100, .1], ['a', 128, .1], ['b', 128, .1]],
      CMYK: [['C', 100, 1], ['M', 100, 1], ['Y', 100, 1], ['K', 100, 1]],
      OKLCH: [['L', 100, .1], ['C', .4, .001], ['H', 360, .1]]
    };
    const fromFields = () => {
      const n = inputs.map(i => Number(i.value));
      if (format === 'HEX') return fromHex(inputs[0].value);
      if (n.some(x => !Number.isFinite(x))) return null;
      if (format === 'RGB') return n.map(x => clamp(Math.round(x), 0, 255));
      if (format === 'HSB') return KIT().hsbToRgb(clamp(n[0], 0, 360) % 360, clamp(n[1], 0, 100), clamp(n[2], 0, 100));
      if (format === 'LAB') return KIT().labToRgb(clamp(n[0], 0, 100), clamp(n[1], -128, 128), clamp(n[2], -128, 128));
      if (format === 'CMYK') return KIT().cmykToRgb(...n);
      if (format === 'HSL') return hslToRgb(clamp(n[0], 0, 360) % 360, clamp(n[1], 0, 100) / 100, clamp(n[2], 0, 100) / 100);
      return oklchToRgb(clamp(n[0], 0, 100) / 100, clamp(n[1], 0, .4), clamp(n[2], 0, 360) % 360);
    };
    function showFormat() {
      for (const b of fmt.children) b.setAttribute('aria-pressed', String(b.dataset.format === format));
      fields.replaceChildren(); inputs = [];
      fields.dataset.format = format;
      for (const [name, max, step] of SPEC[format]) {
        const lab = el('label'), t = el('span', 'chroma-label', max === 'text' ? 'Hex' : name), inp = document.createElement('input');
        if (max === 'text') { inp.type = 'text'; inp.maxLength = 7; inp.spellcheck = false; inp.autocapitalize = 'off'; }
        else { inp.type = 'number'; inp.min = format === 'LAB' && name !== 'L' ? -max : 0; inp.max = max; inp.step = step; inp.inputMode = 'decimal'; }
        inp.className = 'field'; inp.setAttribute('aria-label', (format === 'HEX' ? 'Hex' : format + ' ' + name));
        inp.onchange = () => { const rgb = fromFields(); if (!rgb) { paint(); return; } setHex(toHex(rgb)); };
        lab.append(t, inp); fields.append(lab); inputs.push(inp);
      }
    }

    /* ---- swatch groups, harmonies ---- */
    const groups = el('div', 'ch-groups');
    const dot = (c, label, run) => { const b = el('button', 'swatch'); b.type = 'button'; b.style.setProperty('--c', c); b.title = label + ' ' + c; b.setAttribute('aria-label', label + ' ' + c); b.onclick = run; if (c === cur()) b.classList.add('active'); return b; };
    function drawGroups() {
      if (dragging) return;
      groups.replaceChildren();
      const group = (title, list, label, empty) => {
        if (!list.length && !empty) return;
        groups.append(el('div', 'chroma-label', title));
        const g = el('div', 'ch-dots');
        list.forEach(c => g.append(dot(c, label, () => setHex(c))));
        if (!list.length) g.append(el('span', 'chroma-empty', empty));
        groups.append(g);
      };
      group('RECENT', (cfg.recent?.() || []).slice(0, 8), 'Recent');
      group('PROJECT', cfg.saved?.() || [], 'Swatch', 'Save a colour with the button below');
      group('LIBRARY', cfg.library?.() || [], 'Library');
      group('IN THIS DOCUMENT', cfg.used?.() || [], 'Used');
      group('PHOTO', cfg.photo?.() || [], 'Photo');
      const rgb = hsvToRgb(h, s, v), [L, C, H] = rgbToOklch(...rgb);
      const turn = d => toHex(oklchToRgb(L, C, (H + d + 360) % 360));
      groups.append(el('div', 'chroma-label', 'HARMONY'));
      const hr = el('div', 'ch-harmony');
      void turn;
      const kit = KIT(), here = cur();
      for (const [name, kind] of [['Complement', 'complement'], ['Split', 'split'], ['Triad', 'triad'], ['Tetrad', 'tetrad'], ['Analogous', 'analogous'], ['Monochrome', 'monochrome']]) {
        const cell = el('div', 'ch-hchip'); cell.append(el('span', '', name));
        const dots = el('div', 'ch-dots'); (kit ? kit.harmony(here, kind) : []).forEach(c => dots.append(dot(c, name, () => setHex(c)))); cell.append(dots); hr.append(cell);
      }
      groups.append(hr);
      const row = el('div', 'chroma-actions');
      const save = el('button', 'softbtn compact', 'Save colour'); save.type = 'button'; save.onclick = () => { cfg.onSave?.(cur()); drawGroups(); };
      row.append(save);
      if (cfg.onLibrary) {
        const inLib = (cfg.library?.() || []).includes(cur());
        const lib = el('button', 'softbtn compact', inLib ? 'Remove from library' : 'Add to library'); lib.type = 'button';
        lib.title = 'The library follows you into every project'; lib.onclick = () => { cfg.onLibrary(cur(), !inLib); drawGroups(); }; row.append(lib);
      }
      if ((cfg.saved?.() || []).includes(cur())) { const rm = el('button', 'softbtn compact', 'Remove'); rm.type = 'button'; rm.onclick = () => { cfg.onRemove?.(cur()); drawGroups(); }; row.append(rm); }
      groups.append(row);
    }

    root.append(modes, views.square, views.wheel, tools, fmt, fields, printed, groups);
    const showMode = () => {
      for (const b of modes.children) b.setAttribute('aria-selected', String(b.dataset.mode === mode));
      for (const k in views) views[k].hidden = k !== mode;
    };
    function paint() {
      const c = cur(), rgb = hsvToRgb(h, s, v), a = (h - 90) * Math.PI / 180;
      root.style.setProperty('--hue', `hsl(${h} 100% 50%)`);
      root.style.setProperty('--cur', c);
      sv.style.setProperty('--hue', `hsl(${h} 100% 50%)`);
      svHandle.style.left = s * 100 + '%'; svHandle.style.top = (1 - v) * 100 + '%'; svHandle.style.setProperty('--c', c);
      hueThumb.style.left = h / 360 * 100 + '%'; hueThumb.style.setProperty('--c', `hsl(${h} 100% 50%)`);
      hue.setAttribute('aria-valuenow', String(Math.round(h)));
      svBase.setAttribute('fill', `hsl(${h} 100% 50%)`);
      svPoint.setAttribute('cx', 64 + 112 * s); svPoint.setAttribute('cy', 64 + 112 * (1 - v)); svPointO.setAttribute('cx', 64 + 112 * s); svPointO.setAttribute('cy', 64 + 112 * (1 - v));
      huePoint.setAttribute('cx', 120 + 98 * Math.cos(a)); huePoint.setAttribute('cy', 120 + 98 * Math.sin(a));
      was.style.background = original || c; now.style.background = c;
      const kit = KIT();
      const vals = format === 'HEX' ? [c] : format === 'RGB' ? rgb : format === 'HSB' ? kit.rgbToHsb(...rgb).map(Math.round) : format === 'LAB' ? kit.rgbToLab(...rgb).map(n => Math.round(n * 10) / 10) : format === 'CMYK' ? kit.rgbToCmyk(...rgb).map(Math.round) : format === 'HSL' ? (([H, S, L]) => [Math.round(H), Math.round(S * 100), Math.round(L * 100)])(rgbToHsl(...rgb)) :
        (([L, C, H]) => [(L * 100).toFixed(1), C.toFixed(3), H.toFixed(1)])(rgbToOklch(...rgb));
      inputs.forEach((n, i) => { if (document.activeElement !== n) n.value = vals[i]; });
      const bg = cfg.background?.();
      if (bg) { const r = contrast(c, bg); chip.textContent = r.toFixed(1) + ':1 · ' + grade(r); chip.title = 'Contrast against the background'; chip.setAttribute('aria-label', 'Contrast against the background ' + r.toFixed(1) + ' to 1, ' + grade(r)); chip.dataset.grade = grade(r); chip.hidden = false; readable.hidden = r >= 4.5 || !KIT(); }
      else { chip.hidden = true; readable.hidden = true; }
      if (format === 'CMYK' && KIT()) {
        const p = KIT().printPreview(c);
        printed.hidden = !p; if (p) { printed.textContent = 'Print preview ' + p.hex + (p.shift > 6 ? ' · shifts ' + Math.round(p.shift) + ' on paper' : ' · holds on paper'); printed.dataset.shift = String(Math.round(p.shift)); }
      } else printed.hidden = true;
      memory = { hex: c, hsv: [h, s, v] };
      cfg.onPaint?.(c);
    }
    showMode(); showFormat(); paint(); drawGroups();
    return {
      el: root,
      /* an outside change (undo, another layer): follow it unless the user is mid-drag */
      set(value) { if (dragging || began) return; const rgb = fromHex(value); if (!rgb) return; if (toHex(rgb) !== cur()) { [h, s, v] = rgbToHsv(...rgb); exact = toHex(rgb); paint(); drawGroups(); } },
      /* aim the same instrument at another colour field */
      bind(next) {
        commit(); cfg = next; const rgb = fromHex(next.value) || [0, 0, 0];
        exact = toHex(rgb); original = exact; [h, s, v] = (memory && memory.hex === exact) ? memory.hsv : rgbToHsv(...rgb);
        paint(); drawGroups();
      },
      setHex, commit
    };
  }
  return { mount, hsvToRgb, rgbToHsv, rgbToHsl, hslToRgb, rgbToOklab, oklabToRgb, rgbToOklch, oklchToRgb, luminance, contrast, grade, toHex, fromHex, norm };
})();
