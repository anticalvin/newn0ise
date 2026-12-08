// Horde tuning in one place: feel numbers per weapon (the damage, rate, magazine and reload numbers live in weapondata.js), the points economy, the player, and quality presets.
export const WVIEW = {
  pistol:   { recoil: [1.0, 0.25], bloom: 0.0025, bloomMax: 0.03, adsTime: 0.14, swapTime: 0.40, zoom: 1.25, move: 1.0, commit: 0.62 },
  revolver: { recoil: [3.4, 0.7],  bloom: 0.004,  bloomMax: 0.04, adsTime: 0.17, swapTime: 0.50, zoom: 1.30, move: 0.97, commit: 0.60 },
  smg:      { recoil: [0.55, 0.4], bloom: 0.0016, bloomMax: 0.05, adsTime: 0.15, swapTime: 0.42, zoom: 1.35, move: 1.0, commit: 0.60 },
  rifle:    { recoil: [0.85, 0.5], bloom: 0.0022, bloomMax: 0.045, adsTime: 0.21, swapTime: 0.50, zoom: 1.75, move: 0.93, commit: 0.62 },
  shotgun:  { recoil: [4.2, 0.8],  bloom: 0.0, bloomMax: 0.0, adsTime: 0.2, swapTime: 0.55, zoom: 1.25, move: 0.95, perShell: true, shellTime: 0.42 },
};
export const BOX_POOL = ['revolver', 'smg', 'rifle', 'shotgun', 'pistol'];
export const POINTS = { hit: 10, kill: 60, head: 100, melee: 130, board: 10, nuke: 400, start: 500 };
export const PLAYER = { hp: 100, regenDelay: 5, regenRate: 32, walk: 3.4, sprint: 5.5, crouch: 1.7, ads: 2.2, radius: 0.34, eye: 1.62, eyeCrouch: 1.05, zombieDamage: 45, meleeDamage: 150, meleeReach: 1.7 };
export const QUALITY = {
  low:  { pr: 0.75, post: false, cap: 18, zombieDraw: 28, fx: 0.5, sound: 'equalpower' },
  med:  { pr: 1.0,  post: false, cap: 28, zombieDraw: 40, fx: 1 },
  high: { pr: 1.5,  post: true,  cap: 40, zombieDraw: 60, fx: 1 },
};
export function detectQuality() {
  const q = new URLSearchParams(location.search).get('q'); if (QUALITY[q]) return q;
  const touch = matchMedia('(pointer:coarse)').matches, small = Math.min(innerWidth, innerHeight) < 520, cores = navigator.hardwareConcurrency || 4;
  return touch || small || cores <= 4 ? 'low' : 'high';
}
