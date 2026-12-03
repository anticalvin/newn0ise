'use strict';
/* PDF import for Studio. pdf.js 4.10.38 (Apache-2.0) is loaded on first use from jsDelivr, pinned, never at page load.
   A page becomes a raster picture at the artboard size. "Editable text" also lifts each line of real text into a Text layer and
   paints the original line out of the picture with the colour around it, so the words can be retyped.
   Working: any text PDF page, raster, text lines with size, weight, serif/mono/sans guess, colour. Approximated: fonts are Studio fonts, not the
   embedded ones; the paint-out is a flat fill, so text over a photo or gradient leaves a patch. Planned: image-only (scanned) pages have no text to lift; no PDF export. */
const StudioPdf = (() => {
  const V = '4.10.38', BASE = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@' + V + '/build/';
  let lib = null;
  async function load() {
    if (lib) return lib;
    lib = (async () => {
      const mod = await import(BASE + 'pdf.min.mjs');
      /* cross-origin workers are refused, so fetch the worker once and hand pdf.js a same-origin blob */
      const code = await (await fetch(BASE + 'pdf.worker.min.mjs')).text();
      mod.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
      return mod;
    })();
    lib.catch(() => { lib = null; });
    return lib;
  }
  async function open(file) {
    const pdfjs = await load();
    const data = new Uint8Array(await file.arrayBuffer());
    const pdf = await pdfjs.getDocument({ data, isEvalSupported: false, enableXfa: false }).promise;
    return { pdfjs, pdf, pages: pdf.numPages, name: file.name.replace(/\.pdf$/i, '') };
  }
  /* page n (1-based) drawn to a canvas whose long side is at most maxSide px */
  async function renderPage(h, n, maxSide) {
    const page = await h.pdf.getPage(n), base = page.getViewport({ scale: 1 });
    const k = maxSide / Math.max(base.width, base.height), viewport = page.getViewport({ scale: k });
    const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(viewport.width)); canvas.height = Math.max(1, Math.round(viewport.height));
    const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;
    return { page, canvas, viewport, ctx, k };
  }
  const guessFont = name => /mono|courier|consol|code/i.test(name) ? 'monospace' : /serif|times|georgia|garamond|palatino|minion|cambria|book/i.test(name) && !/sans/i.test(name) ? 'serif' : 'sans-serif';
  /* lines of text: items on one baseline, left to right, joined while the gap stays small */
  async function textRuns(h, r) {
    const content = await r.page.getTextContent(), U = h.pdfjs.Util, items = [];
    for (const it of content.items) {
      if (!it.str || !it.str.trim()) continue;
      const t = U.transform(r.viewport.transform, it.transform), size = Math.hypot(t[2], t[3]);
      if (!(size >= 4)) continue;
      const font = content.styles[it.fontName] || {};
      items.push({ str: it.str, x: t[4], y: t[5], size, w: it.width * r.k, font: font.fontFamily || it.fontName || '', raw: it.fontName || '' });
    }
    items.sort((a, b) => a.y - b.y || a.x - b.x);
    const runs = [];
    for (const it of items) {
      const last = runs[runs.length - 1];
      if (last && Math.abs(last.y - it.y) < it.size * .3 && it.x - (last.x + last.w) < it.size * .9 && it.x >= last.x - 1) { const gap = it.x - (last.x + last.w); last.str += (gap > it.size * .15 && !/\s$/.test(last.str) ? ' ' : '') + it.str; last.w = it.x + it.w - last.x; last.size = Math.max(last.size, it.size); }
      else runs.push({ ...it });
    }
    return runs;
  }
  /* colour around a box (background) and the most different colour inside it (ink) */
  function sample(ctx, box) {
    const W = ctx.canvas.width, H = ctx.canvas.height, p = 3;
    const x0 = Math.max(0, Math.floor(box.x - p)), y0 = Math.max(0, Math.floor(box.y - p)), x1 = Math.min(W, Math.ceil(box.x + box.w + p)), y1 = Math.min(H, Math.ceil(box.y + box.h + p));
    if (x1 <= x0 || y1 <= y0) return null;
    const d = ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data, w = x1 - x0, h = y1 - y0, ring = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const edge = x < p || y < p || x >= w - p || y >= h - p; if (edge) { const i = (y * w + x) * 4; ring.push([d[i], d[i + 1], d[i + 2]]); } }
    const med = c => { const v = ring.map(r => r[c]).sort((a, b) => a - b); return v[v.length >> 1] || 255; };
    const bg = [med(0), med(1), med(2)]; let best = 0, ink = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) { const dist = Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]); if (dist > best) { best = dist; ink = [d[i], d[i + 1], d[i + 2]]; } }
    const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
    return { bg: hex(bg), ink: best > 60 ? hex(ink) : '#000000', rect: [x0, y0, x1 - x0, y1 - y0] };
  }
  /* returns [{text,font,fontSize,fontWeight,fill,cx,cy}] in canvas px (cx, cy = centre of the line) and paints the originals out of r.canvas */
  async function liftText(h, r) {
    const runs = await textRuns(h, r), out = [], m = document.createElement('canvas').getContext('2d');
    for (const run of runs) {
      const box = { x: run.x, y: run.y - run.size * .86, w: Math.max(run.w, run.size * .5), h: run.size * 1.1 };
      const s = sample(r.ctx, box); if (!s) continue;
      const family = guessFont(run.font + ' ' + run.raw), weight = /bold|black|heavy|semibold/i.test(run.raw + run.font) ? 700 : 400;
      let size = run.size; m.font = weight + ' ' + size + 'px ' + (family === 'monospace' ? 'monospace' : family);
      const measured = m.measureText(run.str).width; if (measured > 0 && run.w > 0) size *= Math.max(.6, Math.min(1.35, run.w / measured));
      out.push({ text: run.str, font: family, fontSize: Math.round(size * 10) / 10, fontWeight: weight, fill: s.ink, bg: s.bg, rect: [Math.floor(box.x) - 1, Math.floor(box.y) - 1, Math.ceil(box.w) + 2, Math.ceil(box.h) + 2], cx: box.x + box.w / 2, cy: box.y + box.h / 2 + run.size * .02 });
    }
    for (const t of out) { r.ctx.fillStyle = t.bg; r.ctx.fillRect(t.rect[0], t.rect[1], t.rect[2], t.rect[3]); }
    return out;
  }
  async function thumbnail(h, n, side = 120) { const r = await renderPage(h, n, side); return r.canvas; }
  return { open, renderPage, liftText, thumbnail, version: V };
})();
