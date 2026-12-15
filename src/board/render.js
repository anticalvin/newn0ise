// Canvas2D drawing for Board: pure functions of (board, camera, size). Used by the live view, thumbnails and PNG export.
import { bounds } from './doc.js';

export const FONT = { sans: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, system-ui, sans-serif', serif: 'Georgia, "Times New Roman", serif', mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace' };
export const LINE_H = 1.25;
export const BG = { dark: '#0f0e0d', dot: 'rgba(237,232,223,.16)', grid: 'rgba(237,232,223,.07)' };

let mctx = null;
/** measure a text object (auto size: no wrapping, newlines only) */
export function measureText(o) {
  mctx = mctx || (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(4, 4) : document.createElement('canvas')).getContext('2d');
  mctx.font = `${o.size}px ${FONT[o.font] || FONT.sans}`;
  const lines = String(o.text || '').split('\n'); let w = 0;
  for (const l of lines) w = Math.max(w, mctx.measureText(l || ' ').width);
  return { w: Math.max(w, o.size * 0.5), h: Math.max(1, lines.length) * o.size * LINE_H };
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

function inkPath(ctx, p, sx, sy) {
  const n = p.length / 3; ctx.moveTo(p[0] * sx, p[1] * sy);
  if (n < 3) { for (let i = 1; i < n; i++) ctx.lineTo(p[i * 3] * sx, p[i * 3 + 1] * sy); return; }
  for (let i = 1; i < n - 1; i++) { const mx = (p[i * 3] + p[i * 3 + 3]) / 2 * sx, my = (p[i * 3 + 1] + p[i * 3 + 4]) / 2 * sy; ctx.quadraticCurveTo(p[i * 3] * sx, p[i * 3 + 1] * sy, mx, my); }
  ctx.lineTo(p[(n - 1) * 3] * sx, p[(n - 1) * 3 + 1] * sy);
}
/** pressure ink: each segment is stroked with the width of its midpoint pressure */
function inkPressure(ctx, p, sx, sy, sw) {
  const n = p.length / 3;
  for (let i = 1; i < n - 1; i++) {
    const ax = i === 1 ? p[0] * sx : (p[i * 3 - 3] + p[i * 3]) / 2 * sx, ay = i === 1 ? p[1] * sy : (p[i * 3 - 2] + p[i * 3 + 1]) / 2 * sy;
    const bx = (p[i * 3] + p[i * 3 + 3]) / 2 * sx, by = (p[i * 3 + 1] + p[i * 3 + 4]) / 2 * sy;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(p[i * 3] * sx, p[i * 3 + 1] * sy, bx, by);
    ctx.lineWidth = sw * (0.3 + 1.1 * p[i * 3 + 2]); ctx.stroke();
  }
}
const varies = p => { let lo = 1, hi = 0; for (let i = 2; i < p.length; i += 3) { if (p[i] < lo) lo = p[i]; if (p[i] > hi) hi = p[i]; } return hi - lo > 0.08; };

function arrowHead(ctx, x1, y1, x2, y2, sw) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.max(10, sw * 4);
  ctx.beginPath(); ctx.moveTo(x2 - L * Math.cos(a - .45), y2 - L * Math.sin(a - .45)); ctx.lineTo(x2, y2); ctx.lineTo(x2 - L * Math.cos(a + .45), y2 - L * Math.sin(a + .45)); ctx.stroke();
}

/** draw one leaf object in world space (the context already has the camera transform) */
export function drawObject(ctx, o, images) {
  ctx.save(); ctx.globalAlpha = o.opacity ?? 1;
  if (o.type === 'line') {
    ctx.strokeStyle = o.stroke; ctx.lineWidth = o.sw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x2, o.y2); ctx.stroke(); if (o.arrow) arrowHead(ctx, o.x, o.y, o.x2, o.y2, o.sw);
    ctx.restore(); return;
  }
  const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
  if (o.r) { ctx.translate(cx, cy); ctx.rotate(o.r); ctx.translate(-o.w / 2, -o.h / 2); } else ctx.translate(o.x, o.y);
  const fill = o.fill && o.fill !== 'none' && o.fill !== 'transparent', stroke = o.sw > 0 && o.stroke && o.stroke !== 'none' && o.stroke !== 'transparent';
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = o.sw; ctx.strokeStyle = o.stroke; ctx.fillStyle = o.fill;
  switch (o.type) {
    case 'rect': {
      ctx.beginPath(); if (o.rad > 0 && ctx.roundRect) ctx.roundRect(0, 0, o.w, o.h, Math.min(o.rad, o.w / 2, o.h / 2)); else ctx.rect(0, 0, o.w, o.h);
      if (fill) ctx.fill(); if (stroke) ctx.stroke(); break;
    }
    case 'ellipse': { ctx.beginPath(); ctx.ellipse(o.w / 2, o.h / 2, Math.max(.1, o.w / 2), Math.max(.1, o.h / 2), 0, 0, Math.PI * 2); if (fill) ctx.fill(); if (stroke) ctx.stroke(); break; }
    case 'text': {
      ctx.font = `${o.size}px ${FONT[o.font] || FONT.sans}`; ctx.fillStyle = o.color || o.stroke; ctx.textBaseline = 'top'; ctx.textAlign = o.align || 'left';
      const lines = String(o.text || '').split('\n'), ax = o.align === 'center' ? o.w / 2 : o.align === 'right' ? o.w : 0;
      lines.forEach((l, i) => ctx.fillText(l, ax, i * o.size * LINE_H + o.size * (LINE_H - 1) / 2)); break;
    }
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
      ctx.strokeStyle = o.stroke;
      ctx.save(); ctx.scale(sx, sy); ctx.lineWidth = o.sw / ((sx + sy) / 2 || 1);
      if (p.length === 3) { ctx.beginPath(); ctx.arc(p[0], p[1], ctx.lineWidth / 2, 0, 7); ctx.fillStyle = o.stroke; ctx.fill(); }
      else if (varies(p)) inkPressure(ctx, p, 1, 1, ctx.lineWidth); else { ctx.beginPath(); inkPath(ctx, p, 1, 1); ctx.stroke(); }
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
  for (const id of ids) { if (opts.skip && opts.skip.has(id)) continue; drawObject(ctx, board.objects[id], opts.images); }
  ctx.restore();
  return ids.length;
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
