// Weapon definitions: ONE data record per weapon (`weapon.def`), read by the first-person shooter (weapons.js) and the third-person guns (guns.js).
// A def: {id, name, asset, stats:{dmg,range,pellets,spread}, fire:{mode,rate,spread,recoil,bloom,kick}, ammo:{mag,reserve,reload}, grip:{fp:{pos,rot,scale},tp:{hand,pos,rot,scale}},
//         muzzle:[x,y,z], sight:[x,y,z], ads:{amount,fov}, len, sounds:{fire,synth}, fx:{}}. The built-in four are defs too; `weapon.create` adds more from any catalog asset.
// WEAPONS (first-person view) and GUNS (third-person view) are derived from the defs and kept in sync when a def changes. Defs live in the project (project.weapons) and are plain JSON.
import { WEAPON_STATS, EXTRA_WEAPON_STATS } from './weapondata.js';
import { GUNS } from './guns.js';
const SH = k => { const { name, dmg, mag, reserve, reload, auto, pellets, spread, range } = WEAPON_STATS[k] || EXTRA_WEAPON_STATS[k]; return { name, dmg, mag, reserve, reload, auto, pellets, spread, range }; };
const K = 'assets/core/kenney/';
const LEGACY = {
  pistol: { name: 'Blaster', asset: 'kenney.blaster', sound: 'snd-blaster.ogg', auto: false, rate: 4.8, dmg: 34, mag: 12, reserve: 84, reload: 1.25, spread: 0.0035, grow: 0.01, recoil: 0.026, kick: 0.07, range: 220, len: 0.5, ads: 0.5, fov: 54, pos: [0.14, -0.12, -0.3], rot: [0, Math.PI, 0], scale: 0.16, sight: [0, 0.074, 0.0], muz: [0, 0.015, -0.2] },
  rifle: { ...SH('rifle'), asset: 'kenney.repeater', sound: 'snd-blaster_repeater.ogg', synth: 'rifle', rate: WEAPON_STATS.rifle.rps, grow: 0.012, recoil: 0.014, kick: 0.04, len: 0.7, ads: 0.6, fov: 42, pos: [0.14, -0.12, -0.32], rot: [0, Math.PI, 0], scale: 0.16, sight: [0, 0.07, -0.01], muz: [0, 0.015, -0.24] },
  shotgun: { ...SH('shotgun'), asset: 'kenney.blaster', sound: 'snd-blaster.ogg', synth: 'shotgun', rate: WEAPON_STATS.shotgun.rps, grow: 0.0, recoil: 0.05, kick: 0.12, len: 0.55, ads: 0.5, fov: 52, pos: [0.14, -0.13, -0.3], rot: [0, Math.PI, 0], scale: 0.16, sight: [0, 0.074, 0.0], muz: [0, 0.015, -0.2] },
  repeater: { name: 'Repeater', asset: 'kenney.repeater', sound: 'snd-blaster_repeater.ogg', auto: true, rate: 11, dmg: 15, mag: 32, reserve: 192, reload: 1.8, spread: 0.006, grow: 0.026, recoil: 0.011, kick: 0.035, range: 220, len: 0.6, ads: 0.55, fov: 50, pos: [0.14, -0.12, -0.3], rot: [0, Math.PI, 0], scale: 0.16, sight: [0, 0.07, -0.01], muz: [0, 0.015, -0.24] },
  revolver: { ...SH('revolver'), asset: 'kenney.blaster', sound: 'snd-blaster.ogg', rate: EXTRA_WEAPON_STATS.revolver.rps, grow: 0.012, recoil: 0.05, kick: 0.16, len: 0.5, ads: 0.5, fov: 50, pos: [0.14, -0.12, -0.3], rot: [0, Math.PI, 0], scale: 0.17, sight: [0, 0.074, 0.0], muz: [0, 0.015, -0.2] },
  machete: { ...SH('machete'), asset: 'kenney.blaster', sound: 'snd-blaster.ogg', synth: 'melee', rate: EXTRA_WEAPON_STATS.machete.rps, grow: 0, recoil: 0, kick: 0.05, len: 0.5, ads: 0, fov: 58, pos: [0.2, -0.2, -0.4], rot: [0, Math.PI, 0], scale: 0.16, sight: [0, 0.074, 0], muz: [0, 0, -0.5] },
  smg: { ...SH('smg'), asset: 'kenney.repeater', sound: 'snd-blaster_repeater.ogg', synth: 'rifle', rate: EXTRA_WEAPON_STATS.smg.rps, grow: 0.02, recoil: 0.009, kick: 0.03, len: 0.5, ads: 0.55, fov: 48, pos: [0.14, -0.12, -0.3], rot: [0, Math.PI, 0], scale: 0.14, sight: [0, 0.07, -0.01], muz: [0, 0.015, -0.2] },
};

const clone = o => JSON.parse(JSON.stringify(o));
const TPV = { machete: { kick: 0.05, imp: 18 }, revolver: { kick: 0.2, imp: 20 }, smg: { kick: 0.05, imp: 7 }, pistol: { kick: 0.1, imp: 14 }, rifle: { kick: 0.07, imp: 10 }, shotgun: { kick: 0.35, imp: 8 } };
export const fromLegacy = (id, w) => ({ id, name: w.name, asset: w.asset, stats: { dmg: w.dmg, range: w.range, pellets: w.pellets || 1, spread: w.spread },
  fire: { mode: w.auto ? 'auto' : 'semi', rate: w.rate, spread: w.spread, recoil: w.recoil, bloom: w.grow, kick: w.kick }, ammo: { mag: w.mag, reserve: w.reserve, reload: w.reload },
  grip: { fp: { pos: w.pos, rot: w.rot, scale: w.scale }, tp: { hand: 'hand.R', pos: [0, 0, 0], rot: [0, 0, 0], scale: 1 } }, muzzle: w.muz, sight: w.sight, ads: { amount: w.ads, fov: w.fov }, len: w.len, sounds: { fire: w.sound, synth: w.synth || null }, fx: {} });
export const toLegacy = d => ({ name: d.name, asset: d.asset, sound: d.sounds.fire, synth: d.sounds.synth || undefined, auto: d.fire.mode === 'auto', rate: d.fire.rate, dmg: d.stats.dmg, mag: d.ammo.mag, reserve: d.ammo.reserve, reload: d.ammo.reload,
  spread: d.fire.spread, grow: d.fire.bloom, recoil: d.fire.recoil, kick: d.fire.kick, range: d.stats.range, pellets: d.stats.pellets > 1 ? d.stats.pellets : undefined, len: d.len, ads: d.ads.amount, fov: d.ads.fov,
  pos: d.grip.fp.pos, rot: d.grip.fp.rot, scale: d.grip.fp.scale, sight: d.sight, muz: d.muzzle });
export const WEAPONS = {}, DEFS = new Map();
const derive = d => { WEAPONS[d.id] = toLegacy(d); if (BUILTIN.includes(d.id) && GUNS[d.id]) return; const v = TPV[d.id] || { kick: 0.1, imp: 10 }; GUNS[d.id] = { name: d.name, dmg: d.stats.dmg, mag: d.ammo.mag, reserve: d.ammo.reserve, reload: d.ammo.reload, auto: d.fire.mode === 'auto', pellets: d.stats.pellets || 1, range: d.stats.range, spread: d.stats.spread, rps: d.fire.rate, ...v, rate: 1 / d.fire.rate }; };

export const BUILTIN = Object.keys(LEGACY);
for (const [id, w] of Object.entries(LEGACY)) { const d = fromLegacy(id, w); DEFS.set(id, d); WEAPONS[id] = toLegacy(d); if (!GUNS[id]) derive(d); }
const NUM = ['stats.dmg', 'stats.range', 'stats.pellets', 'stats.spread', 'fire.rate', 'fire.spread', 'fire.recoil', 'fire.bloom', 'fire.kick', 'ammo.mag', 'ammo.reserve', 'ammo.reload', 'ads.amount', 'ads.fov', 'len', 'grip.fp.scale'];
const VEC = ['muzzle', 'sight', 'grip.fp.pos', 'grip.fp.rot'];
export const FIELDS = [...NUM, ...VEC, 'name', 'asset', 'fire.mode', 'sounds.fire', 'sounds.synth'];
const path = (o, p, set, v) => { const k = p.split('.'); let t = o; for (let i = 0; i < k.length - 1; i++) t = t[k[i]]; if (set) t[k[k.length - 1]] = v; return t[k[k.length - 1]]; };
export const weapons = {
  list: () => [...DEFS.values()].map(clone), get: id => DEFS.has(id) ? clone(DEFS.get(id)) : null,
  // add or replace a def (used by weapon.create and when a project loads); returns the stored def
  put(d) { if (!d || !/^[a-z][a-z0-9_-]{1,30}$/.test(d.id || '')) throw new Error('weapon id must be 2-31 chars of a-z, 0-9, _ or -'); d = clone(d); DEFS.set(d.id, d); derive(d); return clone(d); },
  remove(id) { if (BUILTIN.includes(id)) throw new Error('built-in weapons cannot be removed'); DEFS.delete(id); delete WEAPONS[id]; delete GUNS[id]; },
  set(id, field, value) {
    const d = DEFS.get(id); if (!d) throw new Error('No weapon "' + id + '". Run {"cmd":"weapon.list"}.'); if (!FIELDS.includes(field)) throw new Error('Unknown field "' + field + '". Fields: ' + FIELDS.join(', '));
    if (NUM.includes(field) && !(typeof value === 'number' && isFinite(value))) throw new Error(field + ' must be a number'); if (VEC.includes(field) && !(Array.isArray(value) && value.length === 3 && value.every(Number.isFinite))) throw new Error(field + ' must be [x, y, z]');
    if (field === 'fire.mode' && !['auto', 'semi'].includes(value)) throw new Error('fire.mode is "auto" or "semi"'); const old = clone(path(d, field)); path(d, field, true, clone(value)); derive(d); return old;
  },
  // a def for any catalog asset with sane defaults copied from the Blaster, so the zero-effort result already works
  create(o) { const base = clone(DEFS.get(o.from || 'pistol')); const d = { ...base, id: o.id, name: o.name || o.id, asset: o.asset }; if (o.stats) for (const [k, v] of Object.entries(o.stats)) { if (k in d.stats) d.stats[k] = v; else if (k in d.fire) d.fire[k] = v; else if (k in d.ammo) d.ammo[k] = v; } return this.put(d); },
};
