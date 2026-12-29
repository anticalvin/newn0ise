/* What it lives in: a word, a picture, or anything drawn. The shape is stored cell by cell, so it is the same on a device without the font. */
import {maskText, MAX_CELLS} from './core.js';
const FONT = '900 100px "Helvetica Neue","Arial Black",Inter,Roboto,Arial,sans-serif', ROOM = 40000;
const canvas = (w, h) => Object.assign(document.createElement('canvas'), {width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h))});
const grid = (rw, rh) => { let k = Math.sqrt(ROOM / (rw * rh)); k = Math.min(k, 600 / rw, 600 / rh); return [Math.max(24, Math.floor(rw * k)), Math.max(24, Math.floor(rh * k))]; };
function read(cv, w, h, on) { const s = canvas(w, h), g = s.getContext('2d', {willReadFrequently: true}); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h); for (let i = 0; i < m.length; i++) m[i] = on(d, i * 4) ? 1 : 0; return m; }

/* one long word on a tall screen is cut into rows, so it fills the screen instead of a strip */
function rows(text, aspect) {
  const said = String(text).trim().split(/\s*\n\s*|\s{2,}/).filter(Boolean).slice(0, 5); if (said.length !== 1 || !aspect) return said;
  const t = said[0], w = t.split(/\s+/), units = w.length > 1 ? w : [...t], glue = w.length > 1 ? ' ' : ''; let best = said, fill = 0;
  for (let n = 1; n <= Math.min(4, w.length > 1 ? units.length : Math.floor(units.length / 2)); n++) { const out = []; let p = 0; for (let i = 0; i < n; i++) { const k = Math.round(units.length * (i + 1) / n); out.push(units.slice(p, k).join(glue)); p = k; } const wide = Math.max(...out.map(x => [...x].length)) * .62, high = n * .86, a = wide / high, f = a > aspect ? aspect / a : a / aspect; if (f > fill * (n > 1 ? 1.25 : 1)) { fill = f; best = out; } } return best;
}
/* every line is set as wide as the widest one, up to a limit, so the letters are as large as they can be */
export function wordBody(text, aspect = 0) {
  const lines = rows(text, aspect); if (!lines.length) throw new Error('Type a word first.');
  const m = canvas(8, 8).getContext('2d'); m.font = FONT; const box = lines.map(t => { const b = m.measureText(t); return {t, l: b.actualBoundingBoxLeft, w: Math.max(8, b.actualBoundingBoxLeft + b.actualBoundingBoxRight), a: b.actualBoundingBoxAscent, h: Math.max(8, b.actualBoundingBoxAscent + b.actualBoundingBoxDescent)}; });
  const wide = Math.max(...box.map(b => b.w)), size = box.map(b => Math.min(wide / b.w, 2.2)), pad = wide * .05 + 8, gap = 14, high = box.reduce((s, b, i) => s + b.h * size[i], 0) + gap * (box.length - 1), W = wide + pad * 2, H = high + pad * 2, [w, h] = grid(W, H), k = 3 * w / W, cv = canvas(w * 3, h * 3), g = cv.getContext('2d');
  let y = pad; box.forEach((b, i) => { const s = size[i]; g.setTransform(k * s, 0, 0, k * s, k * (W - b.w * s) / 2 + k * s * b.l, k * (y + b.a * s)); g.font = FONT; g.fillText(b.t, 0, 0); y += b.h * s + gap; });
  return {w, h, mask: maskText(read(cv, w, h, (d, i) => d[i + 3] > 110)), text: String(text).trim()};
}
/* a cut-out keeps its outline; a photo keeps its darker or lighter half, whichever is not the background */
export function pictureBody(img) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height; if (!iw || !ih) throw new Error('That picture could not be read. Try a PNG or JPEG.'); const [w, h] = grid(iw * 1.08, ih * 1.08), cv = canvas(w * 2, h * 2), g = cv.getContext('2d'), s = Math.min(w * 2 / (iw * 1.08), h * 2 / (ih * 1.08)); g.drawImage(img, w - iw * s / 2, h - ih * s / 2, iw * s, ih * s);
  const d = cv.getContext('2d').getImageData(0, 0, w * 2, h * 2).data; let clear = 0, n = 0; for (let y = 0; y < h * 2; y++) for (let x = 0; x < w * 2; x++) if (Math.abs(x - w) < iw * s / 2 - 2 && Math.abs(y - h) < ih * s / 2 - 2) { n++; if (d[(y * w * 2 + x) * 4 + 3] < 128) clear++; }
  let on; if (clear > n * .02) on = (p, i) => p[i + 3] > 128;
  else { const hist = new Float64Array(256), L = (p, i) => Math.round(p[i] * .2126 + p[i + 1] * .7152 + p[i + 2] * .0722); let edge = 0, en = 0, sum = 0, all = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { const v = L(d, i); hist[v]++; sum += v; all++; }
    const x0 = Math.ceil(w - iw * s / 2) + 1, x1 = Math.floor(w + iw * s / 2) - 2, y0 = Math.ceil(h - ih * s / 2) + 1, y1 = Math.floor(h + ih * s / 2) - 2; for (let x = x0; x <= x1; x++) for (const y of [y0, y1]) { edge += L(d, (y * w * 2 + x) * 4); en++; } for (let y = y0; y <= y1; y++) for (const x of [x0, x1]) { edge += L(d, (y * w * 2 + x) * 4); en++; }
    let best = -1, cut = 128, b = 0, bs = 0; for (let t = 0; t < 256; t++) { b += hist[t]; bs += t * hist[t]; const f = all - b; if (!b || !f) continue; const q = b * f * (bs / b - (sum - bs) / f) ** 2; if (q > best) { best = q; cut = t; } } const dark = edge / Math.max(1, en) > cut; on = (p, i) => p[i + 3] > 128 && (dark ? L(p, i) <= cut : L(p, i) > cut); }
  const m = read(cv, w, h, on); let c = 0; for (const v of m) c += v; if (c < 60) throw new Error('No clear shape was found in that picture. Try one with a plain background, or a cut-out PNG.'); if (w * h > MAX_CELLS) throw new Error('That picture is too large.');
  return {w, h, mask: maskText(m)};
}
