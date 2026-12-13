// One weapon data table. The gameplay numbers every view shares (damage, fire rate, magazine, reload, pellets, range, spread) live here;
// the third-person guns (guns.js) and the first-person shooter (weapons.js) each add only what is view-specific (viewmodel pose, recoil, impulse).
// rps = shots per second. The shooter's two sci-fi blasters (Blaster, Repeater) are mini-game weapons and are not in this table.
export const WEAPON_STATS = {
  pistol:  { name: 'Pistol',  dmg: 20, rps: 3.8,  mag: 12, reserve: 48,  reload: 1.0, auto: false, pellets: 1, range: 120, spread: 0.004 },
  rifle:   { name: 'Rifle',   dmg: 14, rps: 9,    mag: 30, reserve: 120, reload: 1.8, auto: true,  pellets: 1, range: 200, spread: 0.01 },
  shotgun: { name: 'Shotgun', dmg: 10, rps: 1.2,  mag: 6,  reserve: 30,  reload: 2.6, perShell: true, auto: false, pellets: 8, range: 50,  spread: 0.05 },
};
// Added for Horde (src/core/horde): two more weapons in the same shape, kept in their own table so the three above, which guns.js and weapons.js iterate, are untouched.
export const EXTRA_WEAPON_STATS = {
  revolver: { name: 'Magnum', dmg: 62, rps: 2.4, mag: 6,  reserve: 36,  reload: 2.8, perShell: true, auto: false, pellets: 1, range: 160, spread: 0.003 },
  machete:  { name: 'Machete', dmg: 48, rps: 1.6, mag: 1, reserve: 0, reload: 0.01, auto: false, pellets: 1, range: 2.3, spread: 0, melee: true },
  smg:      { name: 'SMG',    dmg: 17, rps: 13,  mag: 32, reserve: 160, reload: 1.9, auto: true,  pellets: 1, range: 120, spread: 0.014 },
};
export const ALL_WEAPON_STATS = { ...WEAPON_STATS, ...EXTRA_WEAPON_STATS };
