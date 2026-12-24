// Number plates. The shape of each province's plate is real, the numbers are made up from a seed. No crests, flags or licence discs are drawn.
const L = 'BCDFGHJKLMNPRSTVWXYZ', D3 = n => String(n % 1000).padStart(3, '0');
/* a plate for a province: the same seed always gives the same plate */
export function plateText(region, seed) {
  let s = (Math.abs(Math.floor(seed * 7919)) % 2147483646) + 1; const r = n => (s = s * 16807 % 2147483647) % n, l = n => Array.from({ length: n }, () => L[r(L.length)]).join(''), d = n => Array.from({ length: n }, () => r(10)).join('');
  if (region === 'capetown' || region === 'WC') return ['CA', 'CA', 'CA', 'CF', 'CY', 'CJ'][r(6)] + ' ' + D3(r(900) + 100) + '-' + D3(r(1000));
  if (region === 'johannesburg' || region === 'GP') return l(2) + ' ' + d(2) + ' ' + l(2) + ' GP';
  if (region === 'durban' || region === 'KZN') return ['ND', 'ND', 'NU', 'NPN'][r(4)] + ' ' + D3(r(900) + 100) + '-' + D3(r(1000));
  return l(3) + ' ' + d(3) + ' ' + ({ EC: 'EC', NC: 'NC', NW: 'NW', FS: 'FS', MP: 'MP', LP: 'L' }[region] || 'NC');
}
const STYLE = { capetown: ['#f4f3ec', '#1d3f7a'], johannesburg: ['#f3efdc', '#20242c'], durban: ['#f1f3f1', '#23508a'] };
export const plates = { region: 'capetown', n: 0, next: null };
/* draws the plate on a canvas 4.7 times as wide as it is high */
export function drawPlate(c, text, region = plates.region) {
  c.width = 512; c.height = 110; const g = c.getContext('2d'), [back, ink] = STYLE[region] || STYLE.capetown; if (!g?.roundRect) return c; g.fillStyle = '#17191b'; g.fillRect(0, 0, 512, 110); g.fillStyle = back; g.beginPath(); g.roundRect(7, 7, 498, 96, 14); g.fill(); g.strokeStyle = ink; g.lineWidth = 4; g.beginPath(); g.roundRect(14, 14, 484, 82, 10); g.stroke();
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 74; do { g.font = `700 ${s}px "DIN Alternate","Arial Narrow",Arial,sans-serif`; s -= 2; } while (g.measureText(text).width > 452); g.fillText(text, 256, 59); for (const x of [30, 482]) { g.fillStyle = '#8e9294'; g.beginPath(); g.arc(x, 55, 5, 0, 7); g.fill(); } return c;
}
