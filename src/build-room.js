/* Portable Build records. IDs are scoped to one house, not to mesh rebuilds. */
export const DEFAULT_HEIGHT = 2.7, SLAB = .14;
export const OPENINGS = {
  door: { width: 1, bottom: 0, top: 2.1 },
  window: { width: 1.2, bottom: .9, top: 2 }
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const margin = .12;

export function identifyBuild(data) {
  const entries = [
    ...data.walls.flatMap(w => [['wall', w], ...(w.items || []).map(i => ['opening', i])]),
    ...data.floors.map(f => ['floor', f]), ...data.roofs.map(r => ['roof', r]), ...data.stairs.map(s => ['stairs', s])
  ];
  const reserved = new Set(entries.map(([, x]) => x.id).filter(id => typeof id === 'string' && id));
  const seen = new Set();
  let next = Number.isSafeInteger(data.nextId) && data.nextId > 0 && data.nextId < Number.MAX_SAFE_INTEGER - entries.length ? data.nextId : 1;
  for (const [type, x] of entries) {
    if (typeof x.id !== 'string' || !x.id || seen.has(x.id)) {
      do { x.id = type + '-' + next++; } while (reserved.has(x.id));
      reserved.add(x.id);
    }
    seen.add(x.id);
  }
  data.nextId = next;
  return data;
}

export function storeyHeight(data, level) {
  const value = data?.heights?.[level];
  return Number.isFinite(value) ? clamp(value, 2.3, 4.5) : DEFAULT_HEIGHT;
}
export function slabBottom(data, level) {
  let y = 0;
  for (let i = 0; i < level; i++) y += storeyHeight(data, i) + SLAB;
  return y;
}
export const wallLength = w => Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
export const wallTop = (data, w) => Math.min(w.h || storeyHeight(data, w.l), storeyHeight(data, w.l));

/* Resolve every opening against a straight wall in metres, not against the visible face.
   Preview, pointer commit and exact inputs use this same fit check. */
export function fitOpening(data, wall, type, at, width = OPENINGS[type]?.width, ignoreId, snap = false) {
  const o = OPENINGS[type];
  if (!o || !wall || !Number.isFinite(at) || !Number.isFinite(width) || width < .5 || width > 3) return { reason: 'Pick a valid opening and width.' };
  if (Math.abs(wall.k || 0) >= .02) return { reason: 'Openings need a straight wall.' };
  if (wallTop(data, wall) < o.top + .08) return { reason: 'This wall is too low for that opening.' };
  const length = wallLength(wall), min = width / 2 + margin, max = length - min;
  if (min > max + 1e-6) return { reason: 'This wall is too short for that opening.' };
  if (snap) at = clamp(Math.round(at * 100) / 100, min, max);
  if (at < min - 1e-6 || at > max + 1e-6) return { reason: 'Leave space between the opening and the wall end.' };
  if ((wall.items || []).some(i => (ignoreId == null || i.id !== ignoreId) && Math.abs(i.at - at) + 1e-6 < (i.w + width) / 2 + margin)) return { reason: 'Too close to another opening. Pick a different spot.' };
  return { at, w: width, t: type, bottom: o.bottom, top: o.top };
}

export const floorPoints = f => f.pts?.length >= 3 ? f.pts : [[f.x0,f.z0],[f.x1,f.z0],[f.x1,f.z1],[f.x0,f.z1]];
export const samePoint = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1]) < .015;
export const sameFootprint = (a,b) => {
  const ap = floorPoints(a), bp = floorPoints(b), n = ap.length;
  return n === bp.length && bp.some((p,i) => samePoint(ap[0],p) && [1,-1].some(dir => ap.every((q,j) => samePoint(q,bp[(i+dir*j+n)%n]))));
};
export const wallsAlongFloor = (data, floor) => {
  const pts = floorPoints(floor);
  return data.walls.filter(w => w.l === floor.l && pts.some((a,i) => {
    const b = pts[(i+1)%pts.length];
    return samePoint(a,w.a) && samePoint(b,w.b) || samePoint(a,w.b) && samePoint(b,w.a);
  }));
};
