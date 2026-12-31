// What makes each city feel like itself: the grade (light and colour), the air, the ground and the plants. One plain record per region; everything that draws reads from here.
// grade: `gain` multiplies highlights, `shade` tints the shadows, `sat` and `contrast` work around mid grey. air: fog colour multiplier and how thick it is.
// ground: colours the terrain blends between. grass: tip and root colour, height in metres and how much of the open ground it covers.
export const IDENTITY = {
  capetown: {
    title: 'Cape Town', line: 'Mother City · Atlantic light',
    grade: { gain: [1.075, 1.035, .99], shade: [0.94, 1.0, 1.10], sat: 1.2, contrast: 1.13 }, night: { gain: [1.03, .99, .98], shade: [.84, 1.02, 1.20], sat: 1.14, contrast: 1.05 }, air: { color: [0.94, 1.0, 1.06], density: 0.85 },
    ground: { dry: 0x9a916a, green: 0x74814f, park: 0x5d7d42, wood: 0x4a6038, dryb: 0xa3926a, lush: 0x5b7440, soil: [0.62, 0.55, 0.42] },
    grass: { tip: 0xa8a468, root: 0x5a6434, h: 0.34, cover: 0.62 }, trees: 'cape'
  },
  johannesburg: {
    title: 'Johannesburg', line: 'City of Gold · Highveld sun',
    grade: { gain: [1.13, 1.03, 0.9], shade: [1.0, 0.97, 1.02], sat: 1.1, contrast: 1.17 }, night: { gain: [1.10, .98, .84], shade: [1.06, .94, 1.12], sat: 1.10, contrast: 1.10 }, air: { color: [1.1, 1.0, 0.86], density: 1.0 },
    ground: { dry: 0xa8915a, green: 0x8d8a4c, park: 0x6d8040, wood: 0x55683a, dryb: 0xb39458, lush: 0x74803f, soil: [0.62, 0.36, 0.22] },
    grass: { tip: 0xcdb36a, root: 0x7d7238, h: 0.5, cover: 0.78 }, trees: 'highveld'
  },
  durban: {
    title: 'Durban', line: 'Warm water · Subtropical coast',
    grade: { gain: [1.09, 1.05, 0.98], shade: [0.91, 1.03, 1.07], sat: 1.26, contrast: 1.08 }, night: { gain: [1.06, .98, .96], shade: [.92, 1.06, 1.10], sat: 1.24, contrast: 1.0 }, air: { color: [1.03, 1.03, 0.98], density: 1.35 },
    ground: { dry: 0x7f9150, green: 0x4f7a3a, park: 0x4b7e37, wood: 0x375f30, dryb: 0x8a8f55, lush: 0x3f7233, soil: [0.5, 0.31, 0.21] },
    grass: { tip: 0x86b04c, root: 0x35602a, h: 0.4, cover: 0.86 }, trees: 'coast'
  },
  wild: {
    title: 'South Africa', line: 'The open road',
    grade: { gain: [1.05, 1.0, 0.93], shade: [1.0, 0.98, 1.02], sat: 1.04, contrast: 1.09 }, night: { gain: [1.0, .99, 1.02], shade: [.88, .97, 1.22], sat: 1.06, contrast: 1.08 }, air: { color: [1.05, 1.0, 0.93], density: 0.9 },
    ground: { dry: 0x9f8c5e, green: 0x7e8450, park: 0x667d42, wood: 0x4f643a, dryb: 0xa98f60, lush: 0x647a42, soil: [0.62, 0.42, 0.28] },
    grass: { tip: 0xbfa968, root: 0x6f6a3a, h: 0.42, cover: 0.5 }, trees: 'highveld'
  }
};
IDENTITY.robben = { ...IDENTITY.capetown, title: 'Robben Island', line: 'Table Bay' };
/* The rest of the country by its real climate: winter-rain Cape, the Karoo and Kalahari, the bushveld, the green east coast, and the Highveld in between. */
const W = IDENTITY.wild;
Object.assign(IDENTITY, {
  westcape: { ...IDENTITY.capetown, title: 'Western Cape', line: 'Vineyards and blue mountains', grade: { gain: [1.03, 1.0, .98], shade: [.99, 1.0, 1.05], sat: 1.1, contrast: 1.08 } },
  karoo: { ...W, title: 'Karoo', line: 'Koppies, windmills and a very big sky', grade: { gain: [1.08, 1.0, 0.9], shade: [1.04, 0.98, 0.98], sat: 0.96, contrast: 1.14 }, air: { color: [1.08, 1.0, 0.9], density: 0.7 }, ground: { dry: 0xb08c60, green: 0x958657, park: 0x7d8148, wood: 0x6a6b42, dryb: 0xb5895c, lush: 0x8a8450, soil: [0.68, 0.44, 0.28] }, grass: { tip: 0xc4ab72, root: 0x857248, h: 0.26, cover: 0.24 }, trees: 'karoo' },
  bushveld: { ...W, title: 'Bushveld', line: 'Thorn trees and red earth', grade: { gain: [1.07, 1.0, 0.92], shade: [1.03, 0.99, 0.96], sat: 1.06, contrast: 1.1 }, air: { color: [1.08, 1.0, 0.9], density: 1.05 }, ground: { dry: 0xa9824e, green: 0x7d8143, park: 0x6b7e3c, wood: 0x57693a, dryb: 0xad8350, lush: 0x687c3e, soil: [0.66, 0.34, 0.2] }, grass: { tip: 0xc9ab62, root: 0x766a34, h: 0.62, cover: 0.7 }, trees: 'bushveld' },
  eastcoast: { ...IDENTITY.durban, title: 'East Coast', line: 'Green hills down to the sea', grade: { gain: [1.03, 1.02, .95], shade: [.95, 1.04, 1.01], sat: 1.16, contrast: 1.03 } }
});
/* the grade right now: the region's day look, sliding into its night look as the light goes. Writes into `out`, moving a little each call, so crossing a border is a drift and not a cut. */
export function gradeAt(look, day, out, k = 1) {
  const D = look.grade, N = look.night || D, n = 1 - day, to = (o, a, b) => o + (a + (b - a) * n - o) * k; if (!out.gain) { out.gain = [...D.gain]; out.shade = [...D.shade]; out.sat = D.sat; out.contrast = D.contrast; k = 1; }
  for (let i = 0; i < 3; i++) { out.gain[i] = to(out.gain[i], D.gain[i], N.gain[i]); out.shade[i] = to(out.shade[i], D.shade[i], N.shade[i]); } out.sat = to(out.sat, D.sat, N.sat); out.contrast = to(out.contrast, D.contrast, N.contrast); return out;
}
export function biomeAt(lat, lon) {
  if (lat == null) return 'wild'; if (lat < -31.2 && lon < 20.2 || lat < -33.55 && lon < 26.4) return 'westcape';
  if (lon > 30.1 && lat < -26.8 || lon > 28 && lat < -31 || lon > 26.4 && lat < -32.9) return 'eastcoast';
  if (lat > -25.65 || lon > 30.9 && lat > -26.5) return 'bushveld'; if (lon < 25.2) return 'karoo'; return 'wild';
}
export const identityOf = (key, lat, lon) => IDENTITY[key] || IDENTITY[biomeAt(lat, lon)];
