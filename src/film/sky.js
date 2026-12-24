/* Time of day, weather and looks: plain words to the numbers the renderer takes. */
const {sin, cos, PI, max, min} = Math;
export const TIMES = {night: 0, dawn: 5.55, sunrise: 6.35, morning: 8.5, noon: 12, afternoon: 15, 'golden hour': 17.15, sunset: 17.72, 'blue hour': 18.35, dusk: 18.2, evening: 19.5, midnight: 0};
export const WEATHER = {
  clear: {cover: 0, haze: 2, fog: 0, wet: 0, cirrus: .25}, fair: {cover: .42, haze: 2.2, fog: 0, wet: 0, cirrus: .4}, cloudy: {cover: .64, haze: 2.6, fog: .0004, wet: 0, cirrus: .3}, overcast: {cover: .96, haze: 3, fog: .0012, wet: .1, cirrus: 0}, rain: {cover: 1, haze: 3.2, fog: .004, wet: .9, cirrus: 0}, drizzle: {cover: .9, haze: 3, fog: .003, wet: .65, cirrus: 0}, storm: {cover: 1, haze: 4, fog: .006, wet: 1, cirrus: 0, dark: .5}, wet: {cover: .5, haze: 2.4, fog: .0015, wet: .8, cirrus: .4},
  mist: {cover: .3, haze: 3, fog: .012, wet: .2, cirrus: .2, low: .12}, fog: {cover: .8, haze: 3, fog: .035, wet: .3, cirrus: 0, low: .03}, haze: {cover: .1, haze: 6, fog: .0022, wet: 0, cirrus: .5}, dust: {cover: 0, haze: 9, fog: .006, wet: 0, cirrus: 0, tint: [1, .74, .48]}, indoor: {cover: 0, haze: 1, fog: 0, wet: 0, cirrus: 0, sky: 0, power: 0, stars: 0, key: .3}, space: {cover: 0, haze: 1, fog: 0, wet: 0, cirrus: 0, sky: 0, stars: .5, key: .16}, snow: {cover: .85, haze: 2.4, fog: .006, wet: 0, cirrus: 0, tint: [.95, .98, 1]}
};
/* bloom, streak, vignette, grain, contrast, saturation, warmth, green, tone, fringe, shadows, highlights, sharpen */
const L = (about, o) => ({about, bloom: .28, streak: 0, vignette: .22, grain: 0, contrast: 1.08, saturation: 1.12, warmth: 0, green: 0, tone: 1, fringe: 0, shadows: [0, 0, 0], highlights: [0, 0, 0], sharpen: .35, ...o});
export const LOOKS = {
  natural: L('Clean, true colour', {}), clean: L('No effects at all, for product pictures', {bloom: .1, vignette: 0, contrast: 1.04, saturation: 1.05}),
  blockbuster: L('Teal shadows, warm skin and lights', {bloom: .42, streak: .25, vignette: .38, contrast: 1.2, saturation: 1.2, shadows: [-.012, .008, .028], highlights: [.035, .008, -.03], fringe: .35}),
  neon: L('Deep blacks and saturated glow', {bloom: .75, streak: .4, vignette: .34, contrast: 1.2, saturation: 1.38, shadows: [.006, -.004, .026], fringe: .5}),
  noir: L('Black and white, hard contrast', {bloom: .35, vignette: .55, contrast: 1.38, saturation: 0, grain: .25}), silver: L('Soft black and white', {saturation: 0, contrast: 1.12, bloom: .4, vignette: .25}),
  'warm film': L('Golden print film with a little grain', {bloom: .4, vignette: .3, grain: .22, contrast: 1.08, saturation: 1.12, warmth: .22, shadows: [.02, .008, -.004], highlights: [.02, .006, -.03]}), vintage: L('Faded blacks, amber highlights', {grain: .32, contrast: .9, saturation: .86, warmth: .3, shadows: [.055, .04, .045], highlights: [.03, .012, -.05], vignette: .42, bloom: .35}),
  cold: L('Blue and quiet', {warmth: -.3, contrast: 1.1, saturation: .85, shadows: [-.006, .004, .02], vignette: .3}), bleach: L('Bleach bypass: silver, harsh', {saturation: .45, contrast: 1.34, vignette: .32, sharpen: .5}), dream: L('Soft glow, light shadows', {bloom: 1, contrast: .94, saturation: 1.08, warmth: .08, shadows: [.03, .02, .035], sharpen: 0}),
  documentary: L('Flat and honest', {contrast: 1, saturation: 1, bloom: .12, vignette: .1}), desert: L('Heat, orange and cream', {warmth: .32, contrast: 1.14, saturation: 1.08, shadows: [.014, .004, -.01], bloom: .35, vignette: .28}), toxic: L('Sick green', {green: .35, contrast: 1.18, saturation: .95, shadows: [-.01, .016, 0], vignette: .42})
};
export function sky({time = 'morning', weather = 'fair', heading = 35, sun, haze, clouds, fog, wet, seed = 3, glow, ground = [.12, .11, .1], stars, lit, fogtint, foglow} = {}) {
  const h = typeof time === 'number' ? time : TIMES[time]; if (h === undefined) throw Error(`There is no time "${time}". Use ${Object.keys(TIMES).join(', ')}, or an hour from 0 to 24.`);
  const W = typeof weather === 'string' ? WEATHER[weather] : {...WEATHER.clear, ...weather}; if (!W) throw Error(`There is no weather "${weather}". Use ${Object.keys(WEATHER).join(', ')}.`);
  /* the sun rises at 6, sets at 18 and tops out at 62 degrees */
  let el = sun ?? Math.asin(sin((h - 6) / 12 * PI) * sin(62 * PI / 180)) * 180 / PI; const night = el < -6.5; const az = (heading + (sun === undefined ? (h - 12) * 9 : 0)) * PI / 180; let power = 20;
  if (night) { el = 38; power = .16; } else if (el < 0) power = 20;
  const e = el * PI / 180, dark = 1 - (W.dark || 0), cover = clouds ?? W.cover, f = fog ?? W.fog, low = foglow ?? W.low ?? .035, g = glow ?? (night ? [.012, .0075, .005] : [0, 0, 0]);
  const dusk = night ? 1 : max(0, min(1, (9 - el) / 9));
  return {night, elevation: el, dusk, dir: [cos(e) * sin(az), sin(e), cos(e) * cos(az)],
    sky: [cos(e) * sin(az), sin(e), cos(e) * cos(az), (W.power ?? power) * dark, haze ?? W.haze, cover, 1, seed, night ? 1 : 0, ...g, ...ground, night ? .6 : .55, W.sky ?? 1, 1, 1, 1, stars ?? W.stars ?? (night ? .35 : el < -3 ? .02 : 0), W.cirrus],
    fog: f > 0 ? [f, low, 0, .72, ...(fogtint || W.tint || [1, 1, 1]), 9000] : [0], wet: wet ?? W.wet, lit: lit ?? (night ? .42 : dusk > .6 ? .45 : dusk > .2 ? .2 : .04), key: W.key ?? (night ? .055 : el < 0 ? .11 : cover > .9 ? .19 : .235), lampsOn: night || dusk > .55 || (W.dark || 0) > .3};
}
export function grade(look = 'natural', own = {}) { const base = typeof look === 'string' ? LOOKS[look] : {...LOOKS.natural, ...look}; if (!base) throw Error(`There is no look "${look}". Use ${Object.keys(LOOKS).join(', ')}.`); const {about, ...b} = base; return {...b, ...own}; }
export const gradeArray = (g, {ev = 0, key = 0, seed = 1, bars = 0, fade = 1} = {}) => [ev + (g.exposure || 0), key, g.bloom, g.streak, g.vignette, g.grain, g.contrast, g.saturation, g.warmth, g.green, g.tone, g.fringe, bars, ...g.shadows, ...g.highlights, g.sharpen, seed, fade, 1];
