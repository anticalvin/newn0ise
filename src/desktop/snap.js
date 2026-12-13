// Pure window geometry: snap zones, rectangles and clamping. Rects are {x,y,w,h} in desktop pixels; `work` is the usable area (below the menu bar, above the dock).
import { clamp } from './util.js';

export const ZONES = ['left', 'right', 'max', 'tl', 'tr', 'bl', 'br'];
/** Which zone the pointer is aiming at, or null. `edge` is the capture band in px; corners win over sides. */
export function snapZone(px, py, work, edge = 18, corner = 64) {
  const l = px <= work.x + edge, r = px >= work.x + work.w - edge, t = py <= work.y + edge, b = py >= work.y + work.h - edge;
  if (!(l || r || t || b)) return null;
  if (l && py <= work.y + corner) return 'tl'; if (r && py <= work.y + corner) return 'tr';
  if (l && py >= work.y + work.h - corner) return 'bl'; if (r && py >= work.y + work.h - corner) return 'br';
  if (t) return 'max'; if (l) return 'left'; if (r) return 'right'; return 'max';
}
export function zoneRect(zone, work, gap = 0) {
  const { x, y, w, h } = work, hw = Math.floor(w / 2), hh = Math.floor(h / 2);
  switch (zone) {
    case 'left': return { x, y, w: hw, h };
    case 'right': return { x: x + hw, y, w: w - hw, h };
    case 'tl': return { x, y, w: hw, h: hh };
    case 'tr': return { x: x + hw, y, w: w - hw, h: hh };
    case 'bl': return { x, y: y + hh, w: hw, h: h - hh };
    case 'br': return { x: x + hw, y: y + hh, w: w - hw, h: h - hh };
    case 'max': return { x: x + gap, y: y + gap, w: w - gap * 2, h: h - gap * 2 };
    default: return null;
  }
}
/** Size within [min, work], position fully inside `work` (a title bar can never be lost off screen). */
export function fitRect(r, work, min = [260, 180]) {
  const w = clamp(Math.round(r.w), Math.min(min[0], work.w), work.w), h = clamp(Math.round(r.h), Math.min(min[1], work.h), work.h);
  return { x: clamp(Math.round(r.x), work.x, work.x + work.w - w), y: clamp(Math.round(r.y), work.y, work.y + work.h - h), w, h };
}
/** Resize by dragging handle `dir` (any of n s e w) by (dx,dy) from `start`. */
export function resizeRect(start, dir, dx, dy, work, min = [260, 180]) {
  let { x, y, w, h } = start; const right = start.x + start.w, bottom = start.y + start.h;
  if (dir.includes('e')) w = clamp(start.w + dx, min[0], work.x + work.w - start.x);
  if (dir.includes('s')) h = clamp(start.h + dy, min[1], work.y + work.h - start.y);
  if (dir.includes('w')) { x = clamp(start.x + dx, work.x, right - min[0]); w = right - x; }
  if (dir.includes('n')) { y = clamp(start.y + dy, work.y, bottom - min[1]); h = bottom - y; }
  return { x, y, w, h };
}
/** Cascade position for the nth new window. */
export function cascade(n, size, work) {
  const off = (n % 8) * 26;
  return fitRect({ x: work.x + (work.w - size[0]) * .35 + off, y: work.y + 18 + off, w: size[0], h: size[1] }, work);
}
