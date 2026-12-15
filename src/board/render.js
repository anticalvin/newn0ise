// Canvas2D drawing for Board: pure functions of (board, camera, size). Used by the live view, thumbnails and PNG export.
import { bounds, linePts } from './doc.js';

export const FONT = { sans: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, system-ui, sans-serif', serif: 'Georgia, "Iowan Old Style", "Times New Roman", serif', mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace' };
export const BG = { dark: '#0f0e0d', dot: 'rgba(237,232,223,.16)', grid: 'rgba(237,232,223,.07)' };
export const fontStr = (o, size = o.size) => `${o.italic ? 'italic ' : ''}${o.weight || 400} ${size}px ${FONT[o.font] || FONT.sans}`;
export const lineH = o => o.size * (o.lh || 1.25);

let mctx = null;
const mc = () => mctx || (mctx = (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(4, 4) : document.createElement('canvas')).getContext('2d'));
const prefix = (o, i) => o.list === 'bullet' ? '•  ' : o.list === 'number' ? (i + 1) + '.  ' : '';
const spaced = (ctx, o) => { if ('letterSpacing' in ctx) ctx.letterSpacing = (o.ls || 0) * o.size + 'px'; };
/** wrap text to a width (stickies); plain split for free text */
export function wrap(ctx, text, maxW) {
  const out = [];
  for (const para of String(text || '').split('\n')) {
    let line = '';
    for (const word of para.split(/(\s+)/)) { const t = line + word; if (line && ctx.measureText(t).width > maxW) { out.push(line.trimEnd()); line = word.trimStart(); } else line = t; }
    out.push(line);
  }
  return out;
}
/** displayed lines of a text or sticky object */
export function textLines(ctx, o) {
  const raw = o.type === 'sticky' ? wrap(ctx, o.text, Math.max(20, o.w - 32)) : String(o.text || '').split('\n');
  return raw.map((l, i) => prefix(o, i) + l);
}
/** measure a free text object (auto size: no wrapping, newlines only) */
export function measureText(o) {
  const ctx = mc(); ctx.font = fontStr(o); spaced(ctx, o);
  const lines = textLines(ctx, { ...o, type: 'text' }); let w = 0;
  for (const l of lines) w = Math.max(w, ctx.measureText(l || ' ').width);
  return { w: Math.max(w, o.size * 0.5) + (o.bg && o.bg !== 'none' ? o.size * 0.5 : 0), h: Math.max(1, lines.length) * lineH(o) };
}

export function drawBackground(ctx, kind, cam, W, H) {
  ctx.fillStyle = BG.dark; ctx.fillRect(0, 0, W, H);
  if (kind === 'plain') return;
  let step = 32; while (step * cam.z < 14) step *= 2; while (step * cam.z > 56) step /= 2;
  const sx = step * cam.z, ox = -(cam.x * cam.z) % sx, oy = -(cam.y * cam.z) % sx;
  if (kind === 'grid') {
    ctx.strokeStyle = BG.grid; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = ox; x < W; x += sx) { ctx.moveTo(Math.round(x) + .5, 0); ctx.lineTo(Math.round(x) + .5, H); }
    for (let y = oy; y < H; y += sx) { ctx.moveTo(0, Math.round(y) + .5); ctx.lineTo(W, Math.round(y) + .5); }
    ctx.stroke();
  } else {
    ctx.fillStyle = BG.dot; const r = Math.max(1, Math.min(1.6, cam.z * 1.2));
    for (let x = ox; x < W; x += sx) for (let y = oy; y < H; y += sx) ctx.fillRect(x - r / 2, y - r / 2, r, r);
  }
}

function inkPath(ctx, p) {
  const n = p.length / 3; ctx.moveTo(p[0], p[1]);
  if (n < 3) { for (let i = 1; i < n; i++) ctx.lineTo(p[i * 3], p[i * 3 + 1]); return; }
  for (let i = 1; i < n - 1; i++) ctx.quadraticCurveTo(p[i * 3], p[i * 3 + 1], (p[i * 3] + p[i * 3 + 3]) / 2, (p[i * 3 + 1] + p[i * 3 + 4]) / 2);
  ctx.lineTo(p[(n - 1) * 3], p[(n - 1) * 3 + 1]);
}
function inkPressure(ctx, p, sw) {
  const n = p.length / 3;
  for (let i = 1; i < n - 1; i++) {
    const ax = i === 1 ? p[0] : (p[i * 3 - 3] + p[i * 3]) / 2, ay = i === 1 ? p[1] : (p[i * 3 - 2] + p[i * 3 + 1]) / 2;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(p[i * 3], p[i * 3 + 1], (p[i * 3] + p[i * 3 + 3]) / 2, (p[i * 3 + 1] + p[i * 3 + 4]) / 2);
    ctx.lineWidth = sw * (0.3 + 1.1 * p[i * 3 + 2]); ctx.stroke();
  }
}
const varies = p => { let lo = 1, hi = 0; for (let i = 2; i < p.length; i += 3) { if (p[i] < lo) lo = p[i]; if (p[i] > hi) hi = p[i]; } return hi - lo > 0.08; };
const dash = (ctx, o) => { if (o.dash === 1) ctx.setLineDash([Math.max(o.sw, 1) * 3, Math.max(o.sw, 1) * 2.2]); else if (o.dash === 2) { ctx.setLineDash([0.01, Math.max(o.sw, 1) * 2.2]); ctx.lineCap = 'round'; } else ctx.setLineDash([]); };

function arrowHead(ctx, x1, y1, x2, y2, sw) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.max(11, sw * 4.2);
  ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(x2 - L * Math.cos(a - .45), y2 - L * Math.sin(a - .45)); ctx.lineTo(x2, y2); ctx.lineTo(x2 - L * Math.cos(a + .45), y2 - L * Math.sin(a + .45)); ctx.stroke();
}
function shapePath(ctx, o) {
  const w = o.w, h = o.h; ctx.beginPath();
  if (o.type === 'rect') { if (o.rad > 0 && ctx.roundRect) ctx.roundRect(0, 0, w, h, Math.min(o.rad, w / 2, h / 2)); else ctx.rect(0, 0, w, h); }
  else if (o.type === 'ellipse') ctx.ellipse(w / 2, h / 2, Math.max(.1, w / 2), Math.max(.1, h / 2), 0, 0, Math.PI * 2);
  else if (o.type === 'triangle') { ctx.moveTo(w / 2, 0); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); }
  else if (o.type === 'diamond') { ctx.moveTo(w / 2, 0); ctx.lineTo(w, h / 2); ctx.lineTo(w / 2, h); ctx.lineTo(0, h / 2); ctx.closePath(); }
}
function drawText(ctx, o, w) {
  ctx.font = fontStr(o); spaced(ctx, o); ctx.textBaseline = 'top'; ctx.textAlign = o.align || 'left';
  const lines = textLines(ctx, o), lh = lineH(o), pad = o.type === 'sticky' ? 16 : (o.bg && o.bg !== 'none' ? o.size * 0.25 : 0);
  const ax = o.align === 'center' ? w / 2 : o.align === 'right' ? w - pad : pad, off = (lh - o.size) / 2 + (o.type === 'sticky' ? 16 : 0);
  if (o.bg && o.bg !== 'none' && o.type === 'text') { ctx.fillStyle = o.bg; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(0, 0, w, lines.length * lh, o.size * 0.2) : ctx.rect(0, 0, w, lines.length * lh); ctx.fill(); }
  ctx.fillStyle = o.color || o.stroke;
  lines.forEach((l, i) => {
    const y = i * lh + off; ctx.fillText(l, ax, y);
    if (o.link) { const tw = ctx.measureText(l).width, x0 = o.align === 'center' ? ax - tw / 2 : o.align === 'right' ? ax - tw : ax; ctx.fillRect(x0, y + o.size * 1.06, tw, Math.max(1, o.size * 0.05)); }
  });
}

/** draw one leaf object in world space (the context already has the camera transform); z is the camera zoom */
export function drawObject(ctx, o, images, z = 1) {
  ctx.save(); ctx.globalAlpha = o.opacity ?? 1;
  if (o.type === 'line') {
    ctx.strokeStyle = o.stroke; ctx.lineWidth = o.sw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; dash(ctx, o);
    ctx.beginPath(); ctx.moveTo(o.x, o.y);
    if (o.curve) { const dx = o.x2 - o.x, dy = o.y2 - o.y; ctx.quadraticCurveTo((o.x + o.x2) / 2 - dy * 0.25, (o.y + o.y2) / 2 + dx * 0.25, o.x2, o.y2); } else ctx.lineTo(o.x2, o.y2);
    ctx.stroke();
    if (o.arrow) { const p = linePts(o, 18), n = p.length; arrowHead(ctx, p[n - 2][0], p[n - 2][1], o.x2, o.y2, o.sw); }
    ctx.restore(); return;
  }
  const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
  if (o.r) { ctx.translate(cx, cy); ctx.rotate(o.r); ctx.translate(-o.w / 2, -o.h / 2); } else ctx.translate(o.x, o.y);
  const fill = o.fill && o.fill !== 'none' && o.fill !== 'transparent', stroke = o.sw > 0 && o.stroke && o.stroke !== 'none' && o.stroke !== 'transparent';
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = o.sw; ctx.strokeStyle = o.stroke; ctx.fillStyle = o.fill; dash(ctx, o);
  switch (o.type) {
    case 'rect': case 'ellipse': case 'triangle': case 'diamond': shapePath(ctx, o); if (fill) ctx.fill(); if (stroke) ctx.stroke(); break;
    case 'frame': {
      shapePath(ctx, { ...o, type: 'rect' }); if (fill) ctx.fill(); ctx.lineWidth = Math.max(o.sw || 1, 1); if (stroke || !o.sw) { ctx.strokeStyle = o.stroke === 'none' ? 'rgba(237,232,223,.3)' : o.stroke; ctx.stroke(); }
      const fs = Math.min(Math.max(15, 12 / z), 40); ctx.setLineDash([]); ctx.font = `600 ${fs}px ${FONT.sans}`; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(237,232,223,.72)'; let tt = o.title || 'Frame'; if (ctx.measureText(tt).width > o.w) { while (tt.length > 1 && ctx.measureText(tt + '…').width > o.w) tt = tt.slice(0, -1); tt += '…'; } ctx.fillText(tt, 2, -fs * 0.55); break;
    }
    case 'sticky': {
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.38)'; ctx.shadowBlur = 16 * z; ctx.shadowOffsetY = 6 * z; ctx.fillStyle = o.fill === 'none' ? '#f0c46a' : o.fill; shapePath(ctx, { ...o, type: 'rect' }); ctx.fill(); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, o.w, o.h); ctx.clip(); drawText(ctx, o, o.w); ctx.restore(); break;
    }
    case 'text': drawText(ctx, o, o.w); break;
    case 'image': {
      const im = images && images.get(o.asset);
      if (im) ctx.drawImage(im, 0, 0, o.w, o.h);
      else {
        ctx.fillStyle = 'rgba(237,232,223,.06)'; ctx.fillRect(0, 0, o.w, o.h); ctx.strokeStyle = 'rgba(237,232,223,.35)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]); ctx.strokeRect(0, 0, o.w, o.h);
        ctx.setLineDash([]); ctx.fillStyle = 'rgba(237,232,223,.5)'; ctx.font = `${Math.max(10, Math.min(o.w / 8, 22))}px ${FONT.sans}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(images && images.missing(o.asset) ? 'Image missing' : 'Loading', o.w / 2, o.h / 2);
      }
      if (stroke && o.sw > 0) { ctx.strokeStyle = o.stroke; ctx.lineWidth = o.sw; ctx.strokeRect(0, 0, o.w, o.h); } break;
    }
    case 'ink': {
      const sx = o.iw ? o.w / o.iw : 1, sy = o.ih ? o.h / o.ih : 1, p = o.pts; if (p.length < 3) break;
      ctx.strokeStyle = o.stroke; ctx.save(); ctx.scale(sx, sy); const k = (sx + sy) / 2 || 1; ctx.lineWidth = o.sw / k; if (o.hl) { ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'; }
      if (p.length === 3) { ctx.beginPath(); ctx.arc(p[0], p[1], ctx.lineWidth / 2, 0, 7); ctx.fillStyle = o.stroke; ctx.fill(); }
      else if (!o.hl && varies(p)) inkPressure(ctx, p, ctx.lineWidth); else { ctx.beginPath(); inkPath(ctx, p); ctx.stroke(); }
      ctx.restore(); break;
    }
  }
  ctx.restore();
}

/** draw everything visible. opts.images: {get(hash), missing(hash)}; opts.skip: Set of ids not to draw (being edited) */
export function drawBoard(ctx, board, cam, W, H, opts = {}) {
  drawBackground(ctx, opts.bg ?? board.bg, cam, W, H);
  ctx.save(); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
  const ids = board.query(cam.x, cam.y, cam.x + W / cam.z, cam.y + H / cam.z);
  for (const id of ids) { if (opts.skip && opts.skip.has(id)) continue; drawObject(ctx, board.objects[id], opts.images, cam.z); }
  ctx.restore();
  return ids;
}

/** camera that fits all content (or a given box) into W x H with a margin */
export function fitCamera(box, W, H, margin = 48, maxZ = 2) {
  if (!box || !Number.isFinite(box.minX)) return { x: -W / 2, y: -H / 2, z: 1 };
  const bw = Math.max(1, box.maxX - box.minX), bh = Math.max(1, box.maxY - box.minY);
  const z = Math.min(maxZ, Math.max(0.01, Math.min((W - margin * 2) / bw, (H - margin * 2) / bh)));
  return { x: box.minX + bw / 2 - W / z / 2, y: box.minY + bh / 2 - H / z / 2, z };
}
export function contentBox(board) {
  let b = null;
  for (const o of board.leaves()) { const c = bounds(o, board); b = b ? { minX: Math.min(b.minX, c.minX), minY: Math.min(b.minY, c.minY), maxX: Math.max(b.maxX, c.maxX), maxY: Math.max(b.maxY, c.maxY) } : c; }
  return b;
}
