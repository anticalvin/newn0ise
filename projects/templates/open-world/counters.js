// Where you buy at a street scene: every stand in it has its own counter, sells what lies on it, and has somebody behind it. Pure (tools/counters-test.mjs); stage.js hands them to streetlife.js.
/* which models are a stand: what the shop rules know it as, what it is called, how far in front you stand */
const STANDS = [
  [/^(trade\.clothing-rail)$/, 'shop:clothes', 'the clothes rail', 1.1], [/^sa-tailoring-stall$/, 'shop:clothes', 'the tailor', 1.2], [/^(trade\.shoe-display)$/, 'shop:shoes', 'the tackies table', 1.1], [/^sa-shoe-repair-bench$/, 'shop:shoes', 'the shoe repair bench', 1.1],
  [/^trade\.shades-display$/, 'shop:variety', 'the shades and chargers table', 1.1], [/^sa-flower-table$/, 'shop:florist', 'the flower table', 1.1], [/^(sa-fruit-table|trade\.fruit-display|country-fruit-display)$/, 'shop:greengrocer', 'the fruit table', 1.1], [/^warwick-produce-lockup$/, 'shop:greengrocer', 'the produce lock-up', 1.8],
  [/^food\.coffee-cart$/, 'amenity:cafe', 'the coffee cart', 1.2], [/^food\.takeaway-cart$/, 'amenity:fast_food', 'the takeaway cart', 1.3], [/^sa-vetkoek-table$/, 'amenity:fast_food', 'the vetkoek table', 1.1], [/^sa-shisa-nyama-counter$/, 'amenity:fast_food', 'the shisa nyama counter', 1.2],
  [/^trade\.spaza-kiosk$/, 'shop:convenience', 'the spaza kiosk', 1.7], [/^sa-push-vendor-cart$/, 'shop:convenience', 'the snack cart', 1.1], [/^surf-kiosk$/, 'shop:sports', 'the surf kiosk', 2]
];
export const standOf = m => typeof m === 'string' ? STANDS.find(([r]) => r.test(m)) || null : null;
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/* [{ k, n, x, z }] in the scene's own space. A scene with one trade keeps what it says about itself; a market gets one counter for each stand. */
export function counters(q) {
  if (!q.buy) return []; const own = [typeof q.at === 'object' ? q.at : [0, q.at || 1], ...(q.also || [])].map(([x, z]) => ({ k: q.buy[0], n: q.buy[1], x, z })), out = [];
  for (const [m, x, z, yaw = 0, , chance = 1] of q.parts) { const s = chance >= 1 && standOf(m); if (!s) continue; const c = { k: s[1], n: s[2], x: x + Math.sin(yaw) * s[3], z: z + Math.cos(yaw) * s[3], of: [x, z, yaw] }; if (!out.some(o => o.k === c.k && far(o, c) < 1.6)) out.push(c); }
  if (new Set(out.map(c => c.k)).size < 2 && !out.some(c => own.every(o => far(o, c) > 2.4))) return own;
  return [...out, ...(typeof q.at === 'object' ? own.filter(o => out.every(c => far(o, c) > 2)) : [])];
}
/* a stand with nobody behind it gets a seller, where there is room for one: [x, z, yaw, pose, kind] */
export function sellers(q) {
  const out = []; for (const c of counters(q)) { if (!c.of) continue; const [x, z, yaw] = c.of; if (q.people.some(p => p[4] === 'keeper' && Math.hypot(p[0] - x, p[1] - z) < 2.4)) continue;
    for (const [u, v] of [[0, -.95], [.9, -.6], [-.9, -.6], [1.3, 0], [-1.3, 0]]) { const X = x + Math.cos(yaw) * u + Math.sin(yaw) * v, Z = z - Math.sin(yaw) * u + Math.cos(yaw) * v; if (Math.abs(X) > q.size[0] + .3 || Math.abs(Z) > q.size[1] + .3 || [...q.people, ...out].some(p => Math.hypot(p[0] - X, p[1] - Z) < .7) || q.parts.some(p => !(p[1] === x && p[2] === z) && !/canopy|sunshade|umbrella|parasol/.test([].concat(p[0]).join()) && Math.hypot(p[1] - X, p[2] - Z) < .75)) continue; out.push([X, Z, yaw, 'stand', 'keeper']); break; } }
  return out;
}
