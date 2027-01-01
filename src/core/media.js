// What the browser says about the screen and its owner, asked once and then listened to. Asking inside a frame makes the browser work out the styles of the page first, which cost milliseconds in every frame.
const kept = new Map();
export function media(q) { let k = kept.get(q); if (!k) { if (typeof matchMedia !== 'function') return { matches: false }; const m = matchMedia(q); k = { matches: m.matches }; m.addEventListener?.('change', e => { k.matches = e.matches; }); kept.set(q, k); } return k; }
export const COARSE = '(pointer: coarse)', CALM = '(prefers-reduced-motion: reduce)';
