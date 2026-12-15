// Packed R-tree (Sort-Tile-Recursive) for the Board canvas: bulk-built from boxes, searched by box or point.
// Own implementation (no dependency). Rebuild is O(n log n); the board rebuilds lazily when the document changed.
const NODE = 16;
export class RTree {
  constructor() { this.root = null; this.size = 0; }
  /** items: [{id, minX, minY, maxX, maxY}] */
  load(items) {
    this.size = items.length;
    if (!items.length) { this.root = null; return this; }
    let level = pack(items.map(i => ({ minX: i.minX, minY: i.minY, maxX: i.maxX, maxY: i.maxY, id: i.id, leaf: true })));
    while (level.length > 1) level = pack(level);
    this.root = level[0];
    return this;
  }
  /** ids whose box intersects the query box */
  search(minX, minY, maxX, maxY) {
    const out = [];
    if (!this.root) return out;
    const stack = [this.root];
    while (stack.length) {
      const n = stack.pop();
      if (n.minX > maxX || n.maxX < minX || n.minY > maxY || n.maxY < minY) continue;
      if (n.leaf) out.push(n.id);
      else for (const c of n.kids) stack.push(c);
    }
    return out;
  }
  at(x, y, r = 0) { return this.search(x - r, y - r, x + r, y + r); }
}
function pack(nodes) {
  const n = nodes.length;
  if (n <= NODE) return [wrap(nodes)];
  const cols = Math.ceil(Math.sqrt(Math.ceil(n / NODE)));
  const perCol = Math.ceil(n / cols);
  nodes.sort((a, b) => (a.minX + a.maxX) - (b.minX + b.maxX));
  const out = [];
  for (let i = 0; i < n; i += perCol) {
    const col = nodes.slice(i, i + perCol).sort((a, b) => (a.minY + a.maxY) - (b.minY + b.maxY));
    for (let j = 0; j < col.length; j += NODE) out.push(wrap(col.slice(j, j + NODE)));
  }
  return out;
}
function wrap(kids) {
  const b = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity, kids, leaf: false };
  for (const k of kids) { if (k.minX < b.minX) b.minX = k.minX; if (k.minY < b.minY) b.minY = k.minY; if (k.maxX > b.maxX) b.maxX = k.maxX; if (k.maxY > b.maxY) b.maxY = k.maxY; }
  return b;
}
