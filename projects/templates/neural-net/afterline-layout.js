// AFTER / LINE: deliberately placed original, meter-scale models; not a random prop scatter.
// Keep the Market's central walking ribbon and every pre-existing return/door approach clear.
// Rotation is degrees around Y, with +Z the face of each authored asset.
const item = (model, id, x, z, turn = 0, scale = 1, y = 0) => ({ model, id: 'afterline-' + id, at: [x, y, z], turn, scale });
const gateway = 'AL01_switchgate', bay = 'AL02_open_bay', stall = 'AL09_market_display';
export const MARKET_ART = [
  item(gateway, 'market-arrival', 0, 32.6, 0, 1.72),
  item(gateway, 'water-arrival', 0, -34, 180, 1.28),
  // Side shop portal frames match the real portal centres. AL02 is deliberately not a doorway (its middle mullion would block travel).
  ...[[-1, 22, 'records'], [1, 17, 'laundry'], [-1, 9, 'arcade'], [1, 3, 'hotel'], [-1, -7, 'cinema'], [1, -13, 'club'], [-1, -22, 'tvs'], [1, -27, 'roofs']]
    .map(([s, z, id]) => item(gateway, 'portal-' + id, s * 4.85, z, -s * 90, 1.15)),
  item(bay, 'commons-window', -4.75, -1.7, 90, 0.9),
  item(stall, 'arrival-stall', 2.7, 25.6, -90, 1.15),
  item(stall, 'second-stall', -2.72, 19.6, 90, 1.05),
  item(stall, 'mid-stall', 2.7, 9.6, -90, 1.05),
  item(stall, 'south-stall', 2.7, -19.6, -90, 1.05),
  item(stall, 'water-stall', -2.7, -29, 90, 1.1),
  item('AL10_found_crate', 'first-crate', 3.45, 24.0, -90, 0.9),
  item('AL10_found_crate', 'second-crate', -3.5, 18.1, 90, 0.85),
  item('AL11_tea_counter', 'tea-counter', 2.55, -5.55, 0, 1),
  // A small place for company with its own distinct threshold, private edge, pool of light and genuine shared seat anchors.
  item('AL05_crescent_sofa', 'commons-sofa', -3.3, -1.6, 90, 0.72),
  item('AL07_orbit_table', 'commons-table', -2.02, -1.6, 0, 0.78),
  item('AL08_two_moons_lamp', 'commons-lamp', -3.67, 0.35, 90, 1.05),
  item('AL03_louver_screen', 'commons-divider', -3.1, -3.72, 0, 0.78),
  item('AL12_fan_planter', 'commons-planter', -4.2, -3.08, 0, 0.72),
  // A physical phone and prompt go together; the actual existing Memory Garden is its destination.
  item('AL13_dial_phone', 'quiet-phone', 3.72, -31.45, -90, 1),
  item('AL19_relay_lantern', 'quiet-phone-lamp', 3.75, -32.4, 0, 1),
  item('AL16_wayfinder', 'market-signpost', -3.86, 29.55, 180, 0.9),
  item('AL17_shop_blade', 'commons-blade', -4.25, 1.65, 90, 0.82),
  item('AL25_postcard_display', 'commons-cards', -2.02, -1.6, 90, 0.50, 0.49),
];
export const MEMORY_ART = [
  item(gateway, 'quiet-threshold', 0, 28.6, 0, 1.7),
  // The curve on the arch is inspired by the continuous forms around the existing living garden, not new gameplay requirements.
  ...[21, 17].flatMap((z, i) => [-1, 1].map(s => item('AL24_walk_light', 'path-light-' + i + '-' + s, s * 1.73, z, 0, 0.85))),
  item('AL06_tub_chair', 'west-quiet-chair', -6.4, 10, 90, 0.70),
  item('AL06_tub_chair', 'east-quiet-chair', 6.4, 10, -90, 0.70),
  item('AL07_orbit_table', 'west-quiet-table', -6.4, 8.7, 0, 0.7),
  item('AL07_orbit_table', 'east-quiet-table', 6.4, 8.7, 0, 0.7),
  item('AL19_relay_lantern', 'west-quiet-lantern', -6.4, 8.7, 0, 0.35, 0.433),
  item('AL19_relay_lantern', 'east-quiet-lantern', 6.4, 8.7, 0, 0.35, 0.433),
  // Keep the origin, its live vines and each of the four radial paths reachable.
  item('AL20_continuum', 'continuum', -4.9, -3.9, 35, 2.1),
  item('AL21_memory_basin', 'still-basin', 4.9, -3.9, 0, 1.65),
  ...[-1, 1].map(s => item('AL12_fan_planter', 'quiet-plant-' + s, s * 5.45, -6.15, 180, 0.82)),
];
