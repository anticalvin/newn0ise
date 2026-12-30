'use strict';
/* Photoshop files for Studio: open .psd / .psb as layers, and save Studio layers as a layered .psd.
   Uses ag-psd 34.2.3 (MIT) with pako and base64-js, vendored as studio-app/vendor/ag-psd.min.js (licences in licenses/ag-psd/) and loaded on first use, never at page load.
   Open: groups, visibility, opacity, blend modes, raster masks, text (editable when it is plain), smart objects and shape layers as pixels.
         Not carried over, and reported in plain words: adjustment layers, layer styles, vector masks, clipping, mixed-style or warped text, 16/32-bit and CMYK precision.
         When something that changes the look is dropped, Photoshop's own flattened picture is added on top, hidden, so it can be compared.
   Save: every raster-able Studio layer becomes a pixel layer (trimmed to its pixels), text becomes a text layer with its pixels, groups, opacity, blend, visibility and masks are kept.
         Looks and layer styles are baked into the layer's pixels; adjustment layers and the CRT stage only appear in the merged picture. Never verified in real Photoshop here: see docs/STUDIO_PSD.md.
   Big files on phones: the file is first read for its structure only, and when the layers would need more memory than the device budget the merged picture is opened instead. */
const StudioPsd = (() => {
  const SRC = 'studio-app/vendor/ag-psd.min.js';
  let lib = null;
  const load = () => lib || (lib = new Promise((res, rej) => {
    if (window.agPsd) return res(window.agPsd);
    const s = document.createElement('script'); s.src = SRC;
    s.onload = () => window.agPsd ? res(window.agPsd) : rej(new Error('The Photoshop reader did not start.'));
    s.onerror = () => rej(new Error('The Photoshop reader could not load. Check your connection and try again.'));
    document.head.appendChild(s);
  }).catch(e => { lib = null; throw e; }));
  const isPsd = f => /\.(psd|psb)$/i.test(f.name || '') || /photoshop/i.test(f.type || '');
  const phone = () => matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 820;
  const LIMITS = { file: () => phone() ? 120 * 1048576 : 500 * 1048576, memory: () => phone() ? 300 * 1048576 : 1100 * 1048576, side: 4096, pixels: 8388608 };
  const tick = () => new Promise(r => setTimeout(r, 0));

  /* ---------- blend modes ---------- */
  const BLEND = { 'normal': 'source-over', 'pass through': 'source-over', 'dissolve': 'dissolve', 'darken': 'darken', 'multiply': 'multiply', 'color burn': 'color-burn', 'linear burn': 'linear-burn',
    'darker color': 'darker-color', 'lighten': 'lighten', 'screen': 'screen', 'color dodge': 'color-dodge', 'linear dodge': 'lighter', 'lighter color': 'lighter-color', 'overlay': 'overlay',
    'soft light': 'soft-light', 'hard light': 'hard-light', 'vivid light': 'vivid-light', 'linear light': 'linear-light', 'pin light': 'pin-light', 'hard mix': 'hard-mix',
    'difference': 'difference', 'exclusion': 'exclusion', 'subtract': 'subtract', 'divide': 'divide', 'hue': 'hue', 'saturation': 'saturation', 'color': 'color', 'luminosity': 'luminosity' };
  const BLEND_BACK = Object.fromEntries(Object.entries(BLEND).filter(([k]) => k !== 'pass through').map(([k, v]) => [v, k]));

  /* ---------- helpers ---------- */
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  function scaled(src, k) {
    if (k >= 0.999) return src;
    const c = cv(src.width * k, src.height * k), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height); return c;
  }
  const hex = c => '#' + [c.r, c.g, c.b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const grayFromMask = (mc) => { /* ag-psd gives mask coverage in the grey value; Studio wants it in alpha */
    const out = cv(mc.width, mc.height), g = out.getContext('2d'), id = mc.getContext('2d').getImageData(0, 0, mc.width, mc.height), d = id.data;
    for (let i = 0; i < d.length; i += 4) { d[i + 3] = d[i]; d[i] = d[i + 1] = d[i + 2] = 255; }
    g.putImageData(id, 0, 0); return out;
  };
  const SERIF = /serif|times|georgia|garamond|palatino|minion|cambria|book|baskerville|didot|bodoni|caslon/i, MONO = /mono|courier|consol|code|menlo|monaco/i;
  function studioFont(psName) {
    const n = String(psName || ''), flat = n.replace(/[-_ ](regular|bold|italic|light|medium|semibold|black|heavy|thin|oblique|mt|ps|psmt|std|pro)\b.*$/i, '').replace(/(MT|PSMT)$/, '');
    if (typeof StudioFonts !== 'undefined') {
      const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
      for (const [fam] of (StudioFonts.list || [])) if (norm(fam) === norm(flat)) return fam;
    }
    if (MONO.test(n)) return 'monospace'; if (SERIF.test(n) && !/sans/i.test(n)) return 'serif'; return 'sans-serif';
  }
  const weightOf = (n, bold) => /black|heavy/i.test(n) ? 900 : /extrabold|ultrabold/i.test(n) ? 800 : /bold/i.test(n) || bold ? 700 : /semibold|demibold/i.test(n) ? 600 : /medium/i.test(n) ? 500 : /light/i.test(n) ? 300 : /thin|hairline/i.test(n) ? 100 : 400;
  const textOf = t => String(t || '').replace(/\r\n?/g, '\n').replace(/\u0003/g, '\n');

  /* is this text plain enough to stay editable? returns null, or the reason it must become pixels */
  function textProblem(t) {
    if (!t) return 'no text data';
    if (t.orientation === 'vertical') return 'vertical text';
    if (t.warp && t.warp.style && t.warp.style !== 'none') return 'warped text';
    const runs = t.styleRuns || [];
    if (runs.length > 1) {
      const key = r => { const s = r.style || {}; return JSON.stringify([s.font && s.font.name, s.fontSize, s.fillColor && [s.fillColor.r, s.fillColor.g, s.fillColor.b], s.fauxBold, s.fauxItalic, s.tracking]); };
      const k0 = key(runs[0]); if (runs.some(r => key(r) !== k0)) return 'mixed styles in one text layer';
    }
    return null;
  }

  /* ---------- structure pass: what is in the file, without decoding pixels ---------- */
  function survey(psd) {
    const info = { layers: 0, groups: 0, pixels: 0, text: 0, smart: 0, shape: 0, adjustment: 0, effects: 0, clipping: 0, vectorMask: 0, masks: 0, hidden: 0 };
    const walk = list => { for (const l of list || []) {
      if (l.children) { info.groups++; walk(l.children); continue; }
      info.layers++;
      const w = Math.max(0, (l.right || 0) - (l.left || 0)), h = Math.max(0, (l.bottom || 0) - (l.top || 0)); info.pixels += w * h;
      if (l.mask) info.masks++; if (l.text) info.text++; if (l.placedLayer) info.smart++; if (l.vectorFill || (l.vectorMask && !l.mask)) info.shape++;
      if (l.adjustment) info.adjustment++; if (l.clipping) info.clipping++; if (l.hidden) info.hidden++;
      if (l.effects && Object.values(l.effects).some(v => v && (Array.isArray(v) ? v.some(x => x.enabled !== false) : v.enabled !== false))) info.effects++;
    } };
    walk(psd.children); return info;
  }

  /* ---------- OPEN ---------- */
  /* -> {name,size:[W,H],ppi,layers:[Studio layers, top first],report:{lines[],notes[],mode,scale,counts}} ; throws Error(message) a person can act on */
  async function open(file, { onProgress = () => { } } = {}) {
    if (file.size > LIMITS.file()) throw Object.assign(new Error('This file is ' + Math.round(file.size / 1048576) + ' MB, more than this device can open (' + Math.round(LIMITS.file() / 1048576) + ' MB). Open it on a computer, or flatten it in Photoshop first.'), { psd: true });
    onProgress(0.02, 'Loading the Photoshop reader');
    const A = await load();
    onProgress(0.08, 'Reading the file');
    const buf = await file.arrayBuffer(); await tick();
    let head;
    try { head = A.readPsd(buf, { skipLayerImageData: true, skipCompositeImageData: true, skipThumbnail: true, throwForMissingFeatures: false }); }
    catch (e) { throw Object.assign(new Error('Couldn’t read this Photoshop file (' + String(e && e.message || e).slice(0, 90) + '). It may be damaged or use a feature n0ise can’t read. In Photoshop, Save a copy as a regular PSD (Maximize Compatibility on) or export a PNG.'), { psd: true }); }
    const { width: w0, height: h0 } = head, info = survey(head), notes = [], lines = [];
    const k = Math.min(1, LIMITS.side / Math.max(w0, h0), Math.sqrt(LIMITS.pixels / (w0 * h0)));
    const W = Math.max(64, Math.round(w0 * k)), H = Math.max(64, Math.round(h0 * k));
    const need = (info.pixels + w0 * h0) * 4;                       // layer pixels plus the merged picture, 8 bits per channel
    const mode = need > LIMITS.memory() ? 'composite' : 'layers';
    if (k < 1) notes.push('Scaled to ' + Math.round(k * 100) + '% (' + w0 + ' × ' + h0 + ' px to ' + W + ' × ' + H + ' px): Studio works up to 4096 px a side and 8.4 megapixels.');
    if (head.colorMode != null && head.colorMode !== 3) notes.push('This file is ' + (['bitmap', 'grayscale', 'indexed', 'RGB', 'CMYK', '', '', 'multichannel', 'duotone', 'Lab'][head.colorMode] || 'not RGB') + '. Colours were converted to RGB without the file’s colour profile, so they may shift.');
    if (head.bitsPerChannel && head.bitsPerChannel !== 8) notes.push('This file is ' + head.bitsPerChannel + ' bits per channel. It was reduced to 8 bits.');
    onProgress(0.2, mode === 'layers' ? 'Decoding ' + info.layers + ' layer' + (info.layers === 1 ? '' : 's') : 'Decoding the merged picture');
    await tick();
    let psd;
    try { psd = A.readPsd(buf, { skipLayerImageData: mode === 'composite', skipCompositeImageData: false, skipThumbnail: true, throwForMissingFeatures: false }); }
    catch (e) { throw Object.assign(new Error('Ran out of memory or hit an unsupported feature while decoding (' + String(e && e.message || e).slice(0, 80) + '). Try the merged picture: export a PNG from Photoshop, or flatten the PSD.'), { psd: true }); }
    const name = (file.name || 'Photoshop file').replace(/\.(psd|psb)$/i, '').slice(0, 120);
    const ppi = psd.imageResources && psd.imageResources.resolutionInfo && Math.round(psd.imageResources.resolutionInfo.horizontalResolution) || 72;
    const D = StudioDocument, mk = (type, props) => D.layer(type, props);
    const toImage = (canvas, label) => { const c = scaled(canvas, k); return { src: c.toDataURL('image/png'), width: canvas.width * k, height: canvas.height * k, label }; };
    const compositeLayer = (visible, label) => {
      if (!psd.canvas) return null; const im = toImage(psd.canvas);
      return mk('image', { name: label, src: im.src, width: im.width, height: im.height, x: 0, y: 0, visible });
    };
    const counts = { layers: 0, groups: 0, textEditable: 0, textPixels: 0, smart: 0, shape: 0, masks: 0, adjustmentDropped: 0, effectsDropped: 0, clippingDropped: 0, vectorMaskDropped: 0, blendFallback: 0, empty: 0 };
    const out = [];
    if (mode === 'composite') {
      const l = compositeLayer(true, name + ' (merged picture)'); if (!l) throw Object.assign(new Error('This file has no merged picture and is too large to decode layer by layer here. Open it on a computer.'), { psd: true });
      out.push(l);
      lines.push('Opened the merged picture only. The ' + info.layers + ' layers would need about ' + Math.round(need / 1048576) + ' MB of memory, more than this device’s limit of ' + Math.round(LIMITS.memory() / 1048576) + ' MB. Open the file on a computer for layers.');
      return { name, size: [W, H], ppi, layers: out, report: { lines, notes, mode, scale: k, counts, info } };
    }
    /* layers: walk the tree. ag-psd lists bottom-first; Studio lists top-first. Groups are one level deep in Studio, so nested groups are merged into their outer group. */
    const totalLayers = Math.max(1, info.layers); let done = 0;
    const maskFor = (l) => {
      const m = l.mask; if (!m || !m.canvas) return null;
      if (m.disabled) { notes.push('A disabled mask on "' + l.name + '" was left off.'); return null; }
      const full = cv(w0, h0), g = full.getContext('2d');
      g.fillStyle = 'rgb(' + (m.defaultColor || 0) + ',' + (m.defaultColor || 0) + ',' + (m.defaultColor || 0) + ')'; g.fillRect(0, 0, w0, h0);
      const ox = m.positionRelativeToLayer ? (l.left || 0) : 0, oy = m.positionRelativeToLayer ? (l.top || 0) : 0;
      g.drawImage(m.canvas, (m.left || 0) + ox, (m.top || 0) + oy);
      const a = grayFromMask(full), s = scaled(a, k);
      counts.masks++; return { kind: 'bitmap', invert: false, src: s.toDataURL('image/png') };
    };
    const textLayer = (l) => {
      const t = l.text, st = t.style || (t.styleRuns && t.styleRuns[0] && t.styleRuns[0].style) || {};
      const tr = t.transform || [1, 0, 0, 1, 0, 0], sc = Math.hypot(tr[0], tr[1]) || 1;
      const size = Math.max(8, Math.min(600, (st.fontSize || 24) * sc * k));
      const fontName = (st.font && st.font.name) || '', family = studioFont(fontName);
      const text = textOf(t.text), lines2 = text.split('\n');
      const mctx = cv(4, 4).getContext('2d'); const weight = weightOf(fontName, st.fauxBold);
      mctx.font = weight + ' ' + size + 'px ' + (/^(sans-serif|serif|monospace)$/.test(family) ? family : '"' + family + '"');
      const width = Math.max(...lines2.map(s => mctx.measureText(s || ' ').width)), height = size * 1.16 * lines2.length;
      const just = (t.paragraphStyle && t.paragraphStyle.justification) || 'left';
      const hasBounds = (l.right || 0) > (l.left || 0) && (l.bottom || 0) > (l.top || 0);
      const left = (hasBounds ? l.left : tr[4]) * k, top = hasBounds ? l.top * k : (tr[5] * k - size);
      const cx = just === 'center' ? (hasBounds ? (l.left + l.right) / 2 * k : left + width / 2) : just === 'right' ? (hasBounds ? l.right * k : left + width) - width / 2 : left + width / 2;
      const props = { name: (l.name || text).slice(0, 120), text, font: family, fontWeight: weight, fontSize: size, fill: st.fillColor ? hex(st.fillColor) : '#000000',
        x: cx - W / 2, y: top + height / 2 - H / 2 };
      if (st.tracking) props.letterSpacing = Math.round(st.tracking);
      return props;
    };
    let needsReference = false;
    const convert = async (list, groupId, hiddenAbove, opacityIn) => {
      const items = [];
      for (let i = list.length - 1; i >= 0; i--) {
        const l = list[i];
        if (l.children) {
          counts.groups++;
          if (groupId) {   /* nested: members go into the outer group */
            notes.push('The group "' + l.name + '" sits inside another group; Studio groups are one level deep, so its layers were moved up into the outer group.');
            items.push(...await convert(l.children, groupId, hiddenAbove || l.hidden, 1));
          } else {
            const g = mk('group', { name: (l.name || 'Group').slice(0, 120), visible: !l.hidden, opacity: Math.round((l.opacity ?? 1) * 100), blend: BLEND[l.blendMode] || 'source-over', collapsed: l.opened === false });
            const kids = await convert(l.children, g.id, false, 1);
            if (l.blendMode && l.blendMode !== 'pass through' && l.blendMode !== 'normal' && !BLEND[l.blendMode]) counts.blendFallback++;
            if (kids.length) items.push(g, ...kids);
          }
          continue;
        }
        done++; onProgress(0.25 + 0.7 * done / totalLayers, (l.name || 'Layer') + '  ' + done + '/' + totalLayers); if (done % 3 === 0) await tick();
        counts.layers++;
        if (l.adjustment) { counts.adjustmentDropped++; needsReference = true; continue; }
        if (l.clipping) { counts.clippingDropped++; needsReference = true; }
        if (l.vectorMask && !l.vectorFill) { counts.vectorMaskDropped++; needsReference = true; }
        if (l.effects && Object.values(l.effects).some(v => v && (Array.isArray(v) ? v.some(x => x.enabled !== false) : v.enabled !== false))) { counts.effectsDropped++; needsReference = true; }
        const bm = l.blendMode || 'normal';
        if (!BLEND[bm]) { counts.blendFallback++; needsReference = true; }
        const common = { visible: !(l.hidden || hiddenAbove), opacity: Math.round((l.opacity ?? 1) * (l.fillOpacity ?? 1) * 100), blend: BLEND[bm] || 'source-over' };
        if (groupId) common.group = groupId;
        const mask = maskFor(l);
        let layerObj = null;
        const tp = l.text ? textProblem(l.text) : null;
        if (l.text && !tp) {
          try { layerObj = mk('text', { ...textLayer(l), ...common }); counts.textEditable++; } catch (e) { layerObj = null; }
        }
        if (!layerObj) {
          if (!l.canvas) { counts.empty++; continue; }
          const w = l.right - l.left, h = l.bottom - l.top; if (w <= 0 || h <= 0) { counts.empty++; continue; }
          const im = toImage(l.canvas);
          layerObj = mk('image', { name: (l.name || 'Layer').slice(0, 120), src: im.src, width: Math.max(1, im.width), height: Math.max(1, im.height),
            x: (l.left + l.right) / 2 * k - W / 2, y: (l.top + l.bottom) / 2 * k - H / 2, ...common });
          if (l.text) { counts.textPixels++; notes.push('Text layer "' + l.name + '" became pixels (' + tp + ').'); }
          else if (l.placedLayer) counts.smart++;
          else if (l.vectorFill) counts.shape++;
        }
        if (mask) layerObj.mask = mask;
        items.push(layerObj);
      }
      return items;
    };
    out.push(...await convert(psd.children || [], null, false, 1));
    if (!out.length && psd.canvas) { out.push(compositeLayer(true, name + ' (merged picture)')); lines.push('There were no readable layers, so the merged picture was opened.'); }
    if (needsReference && psd.canvas) { const ref = compositeLayer(false, 'Photoshop merged picture (hidden, for comparing)'); if (ref) out.unshift(ref); }
    /* the plain-words report */
    const bits = [];
    bits.push(counts.layers + ' layer' + (counts.layers === 1 ? '' : 's') + (counts.groups ? ' in ' + counts.groups + ' group' + (counts.groups === 1 ? '' : 's') : '') + ' opened with their names, visibility, opacity and blend modes.');
    if (counts.masks) bits.push(counts.masks + ' layer mask' + (counts.masks === 1 ? '' : 's') + ' kept.');
    if (counts.textEditable) bits.push(counts.textEditable + ' text layer' + (counts.textEditable === 1 ? ' is' : 's are') + ' editable text now (fonts are replaced by Studio fonts, so spacing can differ a little).');
    if (counts.textPixels) bits.push(counts.textPixels + ' text layer' + (counts.textPixels === 1 ? '' : 's') + ' became pixels.');
    if (counts.smart) bits.push(counts.smart + ' smart object' + (counts.smart === 1 ? '' : 's') + ' flattened to pixels (not re-editable).');
    if (counts.shape) bits.push(counts.shape + ' shape layer' + (counts.shape === 1 ? '' : 's') + ' turned into pixels.');
    const lost = [];
    if (counts.adjustmentDropped) lost.push(counts.adjustmentDropped + ' adjustment layer' + (counts.adjustmentDropped === 1 ? '' : 's'));
    if (counts.effectsDropped) lost.push('layer styles on ' + counts.effectsDropped + ' layer' + (counts.effectsDropped === 1 ? '' : 's') + ' (shadows, strokes, glows)');
    if (counts.clippingDropped) lost.push('clipping on ' + counts.clippingDropped + ' layer' + (counts.clippingDropped === 1 ? '' : 's'));
    if (counts.vectorMaskDropped) lost.push(counts.vectorMaskDropped + ' vector mask' + (counts.vectorMaskDropped === 1 ? '' : 's'));
    if (counts.blendFallback) lost.push(counts.blendFallback + ' blend mode' + (counts.blendFallback === 1 ? '' : 's') + ' Studio doesn’t have (shown as Normal)');
    if (lost.length) bits.push('Not carried over: ' + lost.join(', ') + '. Photoshop’s merged picture is the hidden top layer so you can compare.');
    lines.push(...bits);
    return { name, size: [W, H], ppi, layers: out, report: { lines, notes: [...new Set(notes)], mode, scale: k, counts, info } };
  }

  /* ---------- SAVE ---------- */
  const PSFONT = { 'sans-serif': ['ArialMT', 'Arial-BoldMT'], 'serif': ['TimesNewRomanPSMT', 'TimesNewRomanPS-BoldMT'], 'monospace': ['CourierNewPSMT', 'CourierNewPS-BoldMT'] };
  function psFontName(family, weight) {
    const bold = weight >= 600;
    if (PSFONT[family]) return PSFONT[family][bold ? 1 : 0];
    return family.replace(/\s+/g, '') + '-' + (bold ? 'Bold' : 'Regular');
  }
  /* trim a W x H canvas to the bounding box of its visible pixels; null when empty */
  function trim(canvas) {
    const W = canvas.width, H = canvas.height, g = canvas.getContext('2d', { willReadFrequently: true }); let x0 = W, y0 = H, x1 = -1, y1 = -1;
    const band = 256;
    for (let y = 0; y < H; y += band) {
      const hh = Math.min(band, H - y), d = g.getImageData(0, y, W, hh).data;
      for (let j = 0; j < hh; j++) { const row = j * W * 4; for (let x = 0; x < W; x++) if (d[row + x * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y + j < y0) y0 = y + j; if (y + j > y1) y1 = y + j; } }
    }
    if (x1 < 0) return null;
    const c = cv(x1 - x0 + 1, y1 - y0 + 1); c.getContext('2d').drawImage(canvas, -x0, -y0); return { canvas: c, left: x0, top: y0 };
  }
  const maskToGray = (mc) => { const out = cv(mc.width, mc.height), g = out.getContext('2d'), id = mc.getContext('2d').getImageData(0, 0, mc.width, mc.height), d = id.data; for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; d[i] = d[i + 1] = d[i + 2] = a; d[i + 3] = 255; } g.putImageData(id, 0, 0); return out; };

  /* doc: the Studio document (rendered once just before); R: the renderer (layerRaster); merged: the canvas the composition was just drawn into.
     -> {blob, report:{lines,notes}} */
  async function write(doc, R, merged, { onProgress = () => { } } = {}) {
    const A = await load();
    const W = merged.width, H = merged.height, notes = [], counts = { layers: 0, text: 0, masks: 0, baked: 0, skipped: [] };
    const layers = doc.layers.slice();
    const kinds = new Map(); const members = new Map();
    for (const l of layers) if (l.type === 'group') members.set(l.id, []);
    for (const l of layers) if (l.group && members.has(l.group)) members.get(l.group).push(l);
    const total = layers.filter(l => l.type !== 'group').length; let n = 0;
    const one = async (l) => {
      n++; onProgress(0.05 + 0.8 * n / Math.max(1, total), l.name); if (n % 2 === 0) await tick();
      if (l.type === 'adjustment' || l.type === 'crt') { counts.skipped.push(l.name); return null; }
      const raster = R.layerRaster(l, W, H), t = trim(raster.canvas);
      if (!t) { counts.skipped.push(l.name + ' (empty)'); return null; }
      counts.layers++;
      const o = { name: String(l.name || l.type).slice(0, 255), left: t.left, top: t.top, canvas: t.canvas, opacity: Math.max(0, Math.min(1, (l.opacity ?? 100) / 100)), hidden: l.visible === false,
        blendMode: BLEND_BACK[l.blend] || 'normal' };
      if (l.blend && !BLEND_BACK[l.blend]) notes.push('"' + l.name + '": blend mode ' + l.blend + ' has no Photoshop equivalent, written as Normal.');
      if (l.look || l.style) counts.baked++;
      if (raster.mask) { o.mask = { left: 0, top: 0, right: W, bottom: H, defaultColor: 0, canvas: maskToGray(raster.mask) }; counts.masks++; }
      if (l.pictureClip) notes.push(l.name+': clipping coverage saved as a raster mask at the current frame. The Studio project keeps the live clipping link.');
      if (l.type === 'text' && l.text && !(l.warp && l.warp.bend)) {
        const size = l.fontSize * (l.scale || 100) / 100, w = l.fontWeight || 400;
        o.text = { text: String(l.text).replace(/\n/g, '\r'), transform: [1, 0, 0, 1, t.left, t.top + size], style: { font: { name: psFontName(l.font || 'sans-serif', w) }, fontSize: size, fillColor: hexToRgb(l.fill || '#000000') }, antiAlias: 'smooth' };
        counts.text++;
      }
      return o;
    };
    const children = [];
    for (let i = layers.length - 1; i >= 0; i--) {                         /* bottom first */
      const l = layers[i];
      if (l.group && members.has(l.group)) continue;                       /* members are written inside their group */
      if (l.type === 'group') {
        const kids = []; for (const m of members.get(l.id).slice().reverse()) { const o = await one(m); if (o) kids.push(o); }
        if (kids.length) children.push({ name: String(l.name || 'Group').slice(0, 255), opened: l.collapsed !== true, hidden: l.visible === false, opacity: (l.opacity ?? 100) / 100, blendMode: l.blend && BLEND_BACK[l.blend] ? BLEND_BACK[l.blend] : 'pass through', children: kids });
        continue;
      }
      const o = await one(l); if (o) children.push(o);
    }
    if (!children.length) throw Object.assign(new Error('There is nothing to put in a Photoshop file yet. Add a layer first.'), { psd: true });
    const ppi = doc.ppi || 72;
    onProgress(0.9, 'Writing the file');
    await tick();
    const psd = { width: W, height: H, canvas: merged, children,
      imageResources: { resolutionInfo: { horizontalResolution: ppi, horizontalResolutionUnit: 'PPI', widthUnit: 'Centimeters', verticalResolution: ppi, verticalResolutionUnit: 'PPI', heightUnit: 'Centimeters' } } };
    let buf; try { buf = A.writePsd(psd, { generateThumbnail: true }); }
    catch (e) { throw Object.assign(new Error('Couldn’t write the Photoshop file (' + String(e && e.message || e).slice(0, 90) + '). Try exporting PNG instead.'), { psd: true }); }
    const lines = [counts.layers + ' layer' + (counts.layers === 1 ? '' : 's') + ' saved with names, order, groups, opacity, visibility and blend modes.'];
    if (counts.text) lines.push(counts.text + ' text layer' + (counts.text === 1 ? '' : 's') + ' saved as Photoshop text with its pixels (Photoshop may ask to update text if a font is missing).');
    if (counts.masks) lines.push(counts.masks + ' mask' + (counts.masks === 1 ? '' : 's') + ' saved as layer masks.');
    if (counts.baked) lines.push('Looks and layer styles on ' + counts.baked + ' layer' + (counts.baked === 1 ? ' are' : 's are') + ' baked into the pixels (not live in Photoshop).');
    if (counts.skipped.length) lines.push('Only in the merged picture, not as layers: ' + counts.skipped.slice(0, 6).join(', ') + (counts.skipped.length > 6 ? '…' : '') + '.');
    lines.push('Not saved: node graphs, motion and timeline, 3D layers stay as their pixels. Reopen in n0ise to edit them; the Studio project file keeps everything live.');
    return { blob: new Blob([buf], { type: 'image/vnd.adobe.photoshop' }), report: { lines, notes: [...new Set(notes)], counts } };
  }
  const hexToRgb = h => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); const v = m ? parseInt(m[1], 16) : 0; return { r: v >> 16 & 255, g: v >> 8 & 255, b: v & 255 }; };

  return { isPsd, open, write, load, BLEND, BLEND_BACK, textProblem, studioFont, LIMITS };
})();
