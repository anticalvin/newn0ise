// What can be fitted to a gun, what it costs and what it changes. Plain data and pure functions: no DOM, no three (tools/gunkit-test.mjs).
export const SLOTS = { sight: 'Sight', muzzle: 'Muzzle', mag: 'Magazine', grip: 'Grip' };
export const MODS = {
  dot: { slot: 'sight', name: 'Red dot sight', note: 'Tighter when you aim', price: 380, for: ['pistol', 'revolver', 'smg', 'rifle', 'shotgun'] },
  quiet: { slot: 'muzzle', name: 'Suppressor', note: 'Fewer people hear it, a little less damage', price: 720, for: ['pistol', 'smg', 'rifle'] },
  brake: { slot: 'muzzle', name: 'Muzzle brake', note: 'Settles faster between shots', price: 410, for: ['pistol', 'smg', 'rifle', 'shotgun'] },
  long: { slot: 'mag', name: 'Extended magazine', note: 'Half as many rounds again, slower to load', price: 460, for: ['pistol', 'smg', 'rifle', 'shotgun'] },
  loader: { slot: 'mag', name: 'Speed loader', note: 'Loads in just over half the time', price: 340, for: ['revolver'] },
  fore: { slot: 'grip', name: 'Foregrip', note: 'Steadier on the move and in long bursts', price: 320, for: ['smg', 'rifle', 'shotgun'] },
};
export const WRAPS = {
  bare: { name: 'Factory', price: 0 },
  sand: { name: 'Karoo sand', price: 180, kind: 0, c: [0xb89a6c, 0xb89a6c, 0xb89a6c] },
  olive: { name: 'Bushveld', price: 260, kind: 1, c: [0x5c6440, 0x39402b, 0x8f8358] },
  indigo: { name: 'Shweshwe', price: 420, kind: 2, c: [0x1d2f57, 0xe9e6da, 0x1d2f57] },
  beads: { name: 'Beadwork', price: 420, kind: 3, c: [0xa3352c, 0xefe9dc, 0x20242b] },
  protea: { name: 'Protea', price: 340, kind: 1, c: [0xa85a68, 0x6d3242, 0xd7b9a4] },
  copper: { name: 'Springbok copper', price: 520, kind: 4, c: [0xa7683f, 0x7d4a2b, 0xd09a6c] },
  bone: { name: 'Bone', price: 180, kind: 0, c: [0xd9d2c0, 0xd9d2c0, 0xd9d2c0] },
};
export const fits = (gun, id) => !!MODS[id]?.for.includes(gun);
export const blank = () => ({ own: [], on: {}, wraps: ['bare'], wrap: 'bare' });
/* a saved kit may be old or damaged: keep only what exists, fits the gun and was paid for */
export function clean(gun, k) {
  const o = blank(); if (!k || typeof k !== 'object') return o; const list = x => Array.isArray(x) ? x : [];
  o.own = [...new Set(list(k.own))].filter(id => fits(gun, id)); for (const w of list(k.wraps)) if (Object.hasOwn(WRAPS, w) && !o.wraps.includes(w)) o.wraps.push(w);
  for (const id of Object.values(k.on || {})) if (o.own.includes(id)) o.on[MODS[id].slot] = id; if (o.wraps.includes(k.wrap)) o.wrap = k.wrap; return o;
}
/* the gun's numbers with everything on it. `quiet` scales how far a shot carries, `steady` how much the last shot disturbs the next. */
export function fit(stats, kit) {
  if (!stats) return null; const d = { ...stats, quiet: 1, steady: 1, aim: 1 }, on = new Set(Object.values(kit?.on || {}));
  if (on.has('dot')) d.aim = .6; if (on.has('quiet')) { d.quiet = .3; d.dmg = Math.round(d.dmg * .94 * 10) / 10; } if (on.has('brake')) d.steady *= .6; if (on.has('fore')) { d.steady *= .7; d.spread *= .85; }
  if (on.has('long')) { d.mag = Math.round(d.mag * 1.5); d.reload *= 1.15; } if (on.has('loader')) d.reload *= .58; return d;
}
/* buy it, or put it on or take it off if it is already yours. Returns { cost, did } or { no: why }; the kit changes only when it worked. */
export function pick(gun, kit, id, cash) {
  const m = MODS[id]; if (!fits(gun, id)) return { no: 'It does not fit' }; let cost = 0;
  if (!kit.own.includes(id)) { if (cash < m.price) return { no: 'Not enough money' }; cost = m.price; kit.own.push(id); } else if (kit.on[m.slot] === id) { delete kit.on[m.slot]; return { cost, did: 'off' }; }
  kit.on[m.slot] = id; return { cost, did: 'on' };
}
export function paint(kit, id, cash) {
  const w = Object.hasOwn(WRAPS, id) && WRAPS[id]; if (!w) return { no: 'No such wrap' }; let cost = 0; if (!kit.wraps.includes(id)) { if (cash < w.price) return { no: 'Not enough money' }; cost = w.price; kit.wraps.push(id); } kit.wrap = id; return { cost, did: 'on' };
}
