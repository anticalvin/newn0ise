/* Is anything of a list close to this spot? Asked many thousands of times while a street is laid out, so the list is sorted into squares once.
   items: what to look for. at(item): [x, z]. reach(item): how far its test can say yes, in metres. The answer to any(x, z, test) is that of items.some(test), for a test that never says yes beyond that reach. */
export function nearby(items, at, reach, cell = 8) {
  const G = new Map(), none = [];
  for (const q of items) { const [x, z] = at(q), r = reach(q); for (let a = Math.floor((x - r) / cell); a <= Math.floor((x + r) / cell); a++) for (let b = Math.floor((z - r) / cell); b <= Math.floor((z + r) / cell); b++) { const k = a * 65536 + b; (G.get(k) || G.set(k, []).get(k)).push(q); } }
  const list = (x, z) => G.get(Math.floor(x / cell) * 65536 + Math.floor(z / cell)) || none;
  return { list, any: (x, z, test) => { for (const q of list(x, z)) if (test(q)) return true; return false; } };
}
/* The loaded squares, by 'x_z'. Nearly every question is about the same square as the one before, so that one is remembered and no name has to be put together for it. */
export class Squares extends Map {
  cell(i, j) { if (i !== this.i || j !== this.j) { this.t = this.get(i + '_' + j); this.i = i; this.j = j; } return this.t; }
  set(k, v) { this.i = NaN; return super.set(k, v); }
  delete(k) { this.i = NaN; this.t = undefined; return super.delete(k); }
  clear() { this.i = NaN; this.t = undefined; super.clear(); }
}
