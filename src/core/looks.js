// Looks: the mood of a whole level in one tap. A look is a handful of plain numbers kept with the rest of the environment (time, cloud, haze, rain, colour), so it saves, undoes,
// exports and goes back at Stop like everything else there. The numbers stay editable: a look is a starting point, not a mode.
const bound = (v, d, a, b) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
// name: [default, lowest, highest]
export const LOOK_KEYS = Object.freeze({ haze: [0, 0, 1], rain: [0, 0, 1], bright: [0, -1.5, 1.5], warmth: [0, -1, 1], tint: [0, -1, 1], colour: [1, 0, 1.6], contrast: [1, .7, 1.5], edges: [0, 0, 1], clock: [1, 0, 1] });
export const LOOK_DEFAULTS = Object.freeze(Object.fromEntries(Object.entries(LOOK_KEYS).map(([k, v]) => [k, v[0]])));
export const lookSettings = (p = {}) => Object.fromEntries(Object.entries(LOOK_KEYS).map(([k, [d, a, b]]) => [k, bound(p[k], d, a, b)]));
// sky, ground and sun are only the colours of the little picture on the tile
export const LOOKS = Object.freeze({
  clear: { name: 'Clear day', sky: '#8fb9de', ground: '#8a8f86', sun: [15, 7, '#fff'], set: { time: 11, cloud: .2, wind: .35 } },
  golden: { name: 'Golden hour', sky: '#e6b27c', ground: '#6b5a48', sun: [17, 15, '#fff1d0'], set: { time: 17.3, cloud: .3, wind: .35, warmth: .55, colour: 1.1, haze: .1, bright: .2, edges: .15 } },
  dawn: { name: 'Misty dawn', sky: '#c3c6c9', ground: '#8f9493', sun: [8, 15, '#f6efe4'], set: { time: 6.7, cloud: .35, wind: .1, haze: .42, colour: .8, warmth: .15, contrast: .92 } },
  overcast: { name: 'Overcast', sky: '#a9afb4', ground: '#75797a', set: { time: 13, cloud: .95, wind: .5, haze: .15, colour: .82, warmth: -.1, contrast: .95 } },
  rain: { name: 'Rainy evening', sky: '#56616c', ground: '#363c41', rain: true, set: { time: 18.2, cloud: 1, wind: .7, rain: .8, haze: .2, colour: .6, warmth: -.1, bright: .25, edges: .25 } },
  moon: { name: 'Moonlight', sky: '#1d2a3f', ground: '#141b26', sun: [16, 7, '#dfe7f2'], set: { time: 23, cloud: .15, wind: .2, warmth: .05, colour: .5, bright: .3, edges: .25 } },
  horror: { name: 'Horror', sky: '#15191a', ground: '#0c0e0e', sun: [8, 8, '#8f9a94'], set: { time: 0, cloud: .8, wind: .15, haze: .5, colour: .35, contrast: 1.18, tint: -.12, edges: .75, clock: 0 } },
  noir: { name: 'Black and white', sky: '#8c8c8c', ground: '#2c2c2c', sun: [16, 8, '#fff'], set: { time: 16.6, cloud: .4, wind: .3, colour: 0, contrast: 1.3, edges: .5, haze: .1, clock: 0 } },
  dream: { name: 'Dream', sky: '#e3cfd3', ground: '#b9a9b4', sun: [12, 12, '#fff'], set: { time: 7.5, cloud: .3, wind: .15, haze: .3, bright: .45, colour: .85, contrast: .8, tint: .3, warmth: .35 } },
  desert: { name: 'Desert heat', sky: '#d9c49a', ground: '#a88757', sun: [12, 6, '#fffbe8'], set: { time: 13.5, cloud: .05, wind: .25, warmth: .7, haze: .2, colour: 1, contrast: 1.08, bright: .15 } },
  ice: { name: 'Cold north', sky: '#cbdce6', ground: '#dfe7ea', sun: [6, 13, '#fff'], set: { time: 9, cloud: .6, wind: .6, warmth: -.3, haze: .32, colour: .6, bright: .2 } },
  film: { name: 'Old film', sky: '#c9b48c', ground: '#6e5f48', sun: [16, 9, '#fbeecb'], set: { time: 15.5, cloud: .3, wind: .3, warmth: .7, tint: -.1, colour: .7, contrast: .92, edges: .4, bright: .1 } },
});
// every number a look sets, with the ones it does not mention back at their defaults
export const lookOf = id => LOOKS[id] ? { ...LOOK_DEFAULTS, fogAmount: 1, ...LOOKS[id].set } : null;
// which look the numbers are still exactly on, if any
export const lookNow = p => Object.keys(LOOKS).find(id => Object.entries(lookOf(id)).every(([k, v]) => k === 'time' && lookOf(id).clock ? Math.abs(p[k] - v) < .02 : Math.abs((p[k] ?? LOOK_DEFAULTS[k]) - v) < 1e-3)) || null;
// part of the way from one set of numbers to another. The clock goes forwards, through midnight if it has to
export function blendLook(a, b, t) { const o = {}; for (const k in b) { let d = b[k] - (a[k] ?? LOOK_DEFAULTS[k] ?? b[k]); const from = b[k] - d; if (k === 'time') { if (d < 0) d += 24; o.time = (from + d * t) % 24; } else o[k] = k === 'clock' ? b[k] : from + d * t; } return o; }
// the colour part, for the grading pass. null when nothing differs from the plain picture
export function gradeOf(p) {
  const s = lookSettings(p); if (!s.bright && !s.warmth && !s.tint && s.colour === 1 && s.contrast === 1 && !s.edges) return null;
  const e = 2 ** s.bright, w = s.warmth * .5, g = s.tint * .3, gain = [e * (1 + w + g * .5), e * (1 - g), e * (1 - w + g * .5)]; return { gain, sat: s.colour, contrast: s.contrast, edges: s.edges };
}
export const hazeDensity = v => v * v * .15;
