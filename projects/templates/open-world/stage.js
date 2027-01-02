// Puts the scenes of a street (scenes.js) on the ground and draws them: stalls, workshops, yards, taxi stops, promenades and boundary walls, wherever the map leaves a street with nothing on it.
// Placing is worked out from the road ids, so a street is the same every visit. Every spot is tested against the surface raster: never on a road, a path, water or a building, and a clear way past on the pavement.
// Drawing: all the things of a 100 m square become one mesh, full models close by and simple ones further off, so hundreds of things cost a handful of draw calls.
import { nearby } from './nearby.js';
import { shortLead, cellDistance, corridorDistance } from './lead.js';
import { leafy, leafyFar } from './leafy.js';
import { propLabelKind,isCanSideTriangle,isPacketTopTriangle,stageCanLabelMaterial } from './can-brand-material.js';
import { settle } from './settle.js';
import {streetLitter,STREET_LITTER} from './street-litter.js';
import { boundaryIndex, ribbonRows, YARD_GATE_BOUNDS, publicRouteSteps } from './boundary-fit.js';
import { HEARTHS, bulbMaterial, hearths } from './lighting.js';
import { FRAMES, LOW } from './yardpacks.js';
import { seatAt } from './seats.js';
import { doorway } from './homeplan.js';
import * as THREE from 'three';
import { pierce, GROUND, CITY_GLSL, BUMP } from './ground.js';
import { FIXTURE, packedSurface, FIXTURE_GLSL } from './fixture-surface.js';
import { h1 } from './stalls.js';
import { CLASSES, carriageWidth } from './roads.js';
import { survey } from './lots.js';
import { counters } from './counters.js';
import { furnish, groundOf, paths } from './yardkit.js';
import { on } from './garden.js';
import { highwayReserve } from './reserve.js';
import { SCENES, LOTS, DEEP, YARDS, HOMES, SAND, BUSY, FILL, pick, zones, elsewhere } from './scenes.js';
import { provinceOf } from './daily-rules.js';
import { MORE, make, coarse, boards, BRICK, PLASTERED } from './kitmore.js';
import { SURF } from './surface.js';

export const CELL = 100, NEAR = 62, FAR = 330, YARD_CELL = 50;   // yards are behind walls: their small things are drawn from close by only
const BEACH = 3, PAVEMENT = 4, PATH = 5, ROAD = 6, BUILDING = 7, WATER = 2, APRON = 9;   // APRON: a filling station, a runway, a race track: wheels need all of it
/* what people in a scene sit on, stand at or sell from: it stays where they are */
const AT = /chair|bench|stool|chaise|sofa|couch|seat|table|desk|stand|cart|counter|display|rail$|stall/;
/* things you can walk under or over, or that are too slight to stop anyone */
export const SOFT = /^backdoor|^(NIGHT42|DUR02|SF28|IH25|IH27|RW44|L0[17]|L26|V0|V1[0-8]|V2[78]|V3[348]|V4[034]|BY18|BY2[03]|BY47|BY5|CITY38|RW38)-|tenniscourt|pitchstrip|canopy|covered-deck|sunshade|parasol|umbrella|shelter|washing-line|veranda|boardwalk|court|cone|bags|hoop|goal|driveway|threshold|island|storm-drain|mooring|crate$|cartons|poster|price|patio$|step-stoep|succulent|basket|basin$|pail|broom|laundry-rack|cooler|station-entrance|yard-gate|domino|lapa|carport|sale-bay|reeds|rope-coil|workpile|stock-cage|low-entry|coach-bay/;
/* too big to give way: a car stops at these */
export const FIRM = /^backdoor|^BP(0[1-8]|11|14|19)|^DS0[45]|^GL(03|24)|^SW15|^bookcase|^picture|^boards|^rug|^(RW0[123]|RW1[12]|RW2[1236]|29-compact|SF0[1246]|SF1[56]|IH|V19|V2[01359]|V3[01]|DUR0[24]|DUR14|15-export|0[123]-)|tenniscourt|pitchstrip|container|SPAZA|backyard-room|cook-nook|water-tank|dwelling|wreck|skip|lorry|boat$|^shed|swings|slide|truck|vehicle|sa-arch|low-stone|jojo|warwick|tannie|cape-fish|woodstock|spaza|bus-shelter|court|station|bridge|kiosk|plaster|vibracrete|facebrick|spiked|railing|palisade|clearfence|sandpile|pipes|bollard|workshop|shed|boat|slab|goal|hoop|crane|frame-4level|residential-shell|padstal-shell|hoarding|scaffold|modular|site-office|brick-infill|pallet-stack|bag-pallet|farm-gate|stock-fence|rural-bus|concrete-block|brick-library|community-hall|community-clinic|parapet-shop|farm-hardware|cold-room|_open$|ticket-office|play-tower|sensory-dome/;
/* small things the list above catches by name only: a crate, a stool, a trolley. They go flying like anything else. */
export const GIVES = /crate|freight-pallet|pallet-bin|bulk-bin|orchard-bin|returnable-pallet|bucket|duty-wheel|stool|trolley$|water-collection|tomato-cage|spinach|sort-station|bistro$|courtyard-separator|laundry-step|tyre-station|support-cradle|map-table|rock-sample|locker-row|mealie-display|notice-kiosk|transfer-wayfinding|cooldrink|fruit-carton/;
const LIGHT = /parasol|canopy|carport|lapa|shade|volley|banana|pool|tent|picnic|pavement-bay|sale-bay|cleaning-shelter|bird-hide/;
/* does it stay where it is when a car hits it? What is as big as a lorry stops the car, whatever it is called. b: its box. */
export const firm = (name, b) => { if (GIVES.test(name)) return false; if (FIRM.test(name)) return true; const w = b[3] - b[0], h = b[4] - b[1], d = b[5] - b[2]; return w * h * d > 14 && h > 1.2 && !SOFT.test(name) && !LIGHT.test(name); };
/* the columns of an open roof, in the model's own metres: these stop you, the space between them does not */
const TRUNK = [[0, 0]], POSTS = { ...FRAMES, '01-taxi-bay-gabled-roof': [[-1.75, -2.9], [1.75, -2.9], [-1.75, 2.9], [1.75, 2.9]], '02-taxi-bay-wide-roof': [[-2.1, -3.3], [2.1, -3.3], [-2.1, 3.3], [2.1, 3.3]], '03-taxi-bay-terminal-roof': [[-1.75, -2.6], [1.75, -2.6], [-1.75, 2.6], [1.75, 2.6]], '05-market-pergola': [[-1.4, -1], [1.4, -1], [-1.4, 1], [1.4, 1]], '06-pitched-forest-pavilion': [[-2, -1.2], [2, -1.2], [-2, 1.2], [2, 1.2]], '13-market-canopy-display': [[-1.6, -1.2], [1.6, -1.2], [-1.6, 1.2], [1.6, 1.2]], '10_festival_craft_stall': [[-1, -0.4], [1, -0.4], [-1, 0.4], [1, 0.4]], '27-timber-shade-pavilion': [[-1.6, -0.7], [1.6, -0.7], [-1.6, 0.7], [1.6, 0.7]], '22-timber-study-pergola': [[-1.6, -0.9], [1.6, -0.9], [-1.6, 0.9], [1.6, 0.9]], '03_slatted_sun_shelter': [[-1.7, -1.1], [1.7, -1.1], [-1.7, 1.1], [1.7, 1.1]], '19_vine_overhead_pergola': [[-2, -1.5], [2, -1.5], [-2, 1.5], [2, 1.5]], '20-local-produce-table': [[-1.1, -0.55], [1.1, -0.55], [-1.1, 0.55], [1.1, 0.55]], '18_artisan_pottery_stall': [[-1.4, -1.1], [1.4, -1.1], [-1.4, 1.1], [1.4, 1.1]], '15-violet-teal-parasol': TRUNK, '05-numbered-bay-city': [], '06-numbered-bay-north': [], '07-numbered-bay-east': [],  'GL04-green-roof-four-post-picnic-shelter': [[-1.5, -1.4], [1.5, -1.4], [-1.5, 1.4], [1.5, 1.4]], 'GL05-small-green-roof-shaded-table-shelter': [[-1.5, -1.4], [1.5, -1.4], [-1.5, 1.4], [1.5, 1.4]], 'DS10-square-powder-coated-open-coastal-caf-canopy': [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]], 'PN15-mature-pine-visual-canopy-with-pruned-lower-trunk': TRUNK, 'PN16-compact-pinetree-street-sapling': TRUNK, 'MV23-cafe-octagonal-ivory-sunshade-with-dark-foot': TRUNK, E02: TRUNK, E03: TRUNK, E05: TRUNK, E10: TRUNK, 'V19-savanna-sweet-thorn': TRUNK, 'V20-fever-tree': TRUNK, 'V21-karee': TRUNK, 'V23-wild-olive': TRUNK, 'V25-jacaranda-bloom': TRUNK, 'V29-wild-date-palm': TRUNK, 'V30-cabbage-tree': TRUNK, 'V31-coral-tree-bloom': TRUNK, 'V41-quiver-tree': TRUNK, 'FR02-rubber-tyred-yard-portal': [[-3.4, -2.5], [3.4, -2.5], [-3.4, 2.5], [3.4, 2.5]], 'FR03-straddle-carrier-silhouette': [[-1.75, -2.6], [1.75, -2.6], [-1.75, 2.6], [1.75, 2.6]], 'SF02-volleyball-post-pair-net': [[-4.4, 0], [4.4, 0]], 'RW26-livestock-auction-shade-platform': [[-1.1, -.8], [1.1, -.8], [-1.1, .8], [1.1, .8]], 'cape-pti-ribbed-shelter': [-3.4, 0, 3.4].flatMap(x => [[x, -1.2], [x, 1.2]]), 'jeppe-linear-boarding-island': [-5.5, -1.8, 1.8, 5.5].map(x => [x, 0]), 'warwick-rank-truss-shelter': [-3, 3].flatMap(x => [[x, -1.8], [x, 1.7]]), 'warwick-covered-deck-bay': [-2.1, 2.1].flatMap(x => [[x, -1.4], [x, 1.4]]) };
/* rooms you can walk into: walls and fittings [x, z, half width, half depth, height, foot] */
export const ROOM = { 'short-left-spaza': [[-3.3, -.7, .1, 2.85, 3], [3.3, -.7, .1, 2.85, 3], [0, -3.52, 3.4, .1, 3], [-2.65, 2.17, .72, .12, 3], [-.75, 2.17, 1.2, .12, 1.06], [-.75, 2.17, 1.2, .12, .9, 2.12], [1.08, 2.17, .66, .12, 3], [3.05, 2.17, .32, .12, 3], [-.75, 1.7, 1.08, .32, 1.16], [.64, -.4, .41, .8, .97], [0, -2.9, 2.75, .3, 2.2], [-2.82, -.45, .26, 1.85, 2.2], [2.82, -.5, .26, 1.8, 2.2], [-2.2, 1.3, .24, .3, 1]],
  'country-padstal-shell': [[0, -3.35, 3.8, .2, 3], [-3.72, -.8, .12, 2.5, 3], [3.72, -.8, .12, 2.5, 3], [-2.25, 1.6, 1.5, .14, 3], [1.98, 1.6, 1.75, .14, 3], [2.1, -2.75, 1.65, .28, 1.9], [-2, -1.5, .85, .4, 1.05], ...[-3.5, -.9, 1.3, 3.3].map(x => [x, 3.35, .1, .1, 2.6])],
  'unfinished-residential-shell': [[0, -2.33, 3.05, .11, 3], [-3, -.2, .11, 2.1, 3], [3, -.95, .11, 1.4, 3], [-1.75, 2.1, 1.3, .11, 3], [1.9, 2.1, 1.2, .11, 3]],
  'urban-concrete-frame-4level': [...[-5.7, 0, 5.7].flatMap(x => [-4, 0, 4].map(z => [x, z, .3, .3, 10.4])), [-3.3, -2.8, 1.3, 1.5, 3]],
  ...Object.fromEntries(['fresh_fade_open', 'reboot_open', 'second_stitch_open', 'sole_mate_open'].map(m => [m, [[0, -2.15, 2.1, .12, 3.2], [-2.02, -.3, .1, 1.9, 3.2], [2.02, -.3, .1, 1.9, 3.2]]])), 'cape-bird-hide': [[0, -1.1, 1.6, .08, 2.3], [-1.6, 0, .08, 1.1, 2.3], [1.6, 0, .08, 1.1, 2.3]],
  'tower-crane-visual': [[-3.8, 0, 1.35, 1.2, 17]], 'modular-concrete-bay': [[-2.45, -1.8, .25, .22, 3], [2.45, -1.8, .25, .22, 3], [-2.45, 1.8, .25, .22, 3], [2.45, 1.8, .25, .22, 3]],
  'scaffold-facade-bay': [[-1.28, -.55, .05, .05, 5.9], [1.28, -.55, .05, .05, 5.9], [-1.28, .55, .05, .05, 5.9], [1.28, .55, .05, .05, 5.9]], 'country-rural-bus-stop': [[-.15, -.62, 1.35, .1, 2.2], [-1.42, -.15, .08, .5, 2.2], [1.1, -.15, .08, .5, 2.2]] };
const SHOP = /^(SPAZA|kasi-container|warwick|tannie|cape-fish|woodstock-spare|trade\.spaza)/;
/* boundary walls of a suburb: [model, metres long]. A house keeps to one kind. */
const FENCE = { capetown: ['plaster', 'spiked', 'vibracrete', 'hedge', 'picket', 'facebrick', 'sa-arch-privacy-slats'], johannesburg: ['facebrick', 'spiked', 'plaster', 'vibracrete', 'sa-arch-palisade-bay', 'hedge'], durban: ['plaster', 'vibracrete', 'hedge', 'sa-arch-retaining-bay', 'spiked', 'sa-arch-privacy-slats'], kasi: ['vibracrete', 'wirefence', 'poles', 'plaster', 'zinc'], industrial: ['sa-arch-palisade-bay', 'clearfence', 'vibracrete', 'clearfence'] };
/* one owner, one tin of paint */
const PAINT = { 'zinc': [0x9fb0b5, 0x7f9a86, 0xb98a6a, 0x7d93b0, 0xc9b27a, 0xa8685a], plaster: [0xffffff, 0xf6e3c0, 0xe8c9b0, 0xd3dfd6, 0xf0d9d0, 0xdfe3ea], spiked: [0xffffff, 0xf2e2c8, 0xe3d3c6] };
const DOORS = [0x7a4a2c, 0x34594a, 0x8a2f2a, 0x33507a, 0xd8d2c4, 0x5c6b72];
const LONG = { 'sa-arch-privacy-slats': 2.3, 'sa-arch-palisade-bay': 2.2, 'sa-arch-retaining-bay': 2, 'trackside-fence-panel': 3.1, 'zinc': 2.4, clearfence: 3, 'coastal-railing-4m': 4, 'low-stone-seawall': 4 };
export const long = m => LONG[m] || 3;
// A solid masonry bay may cross a shallow dip even when its end supports
// agree. Extend only its footing, preserving its height, hinge alignment
// and upper face. Open railings and posts are not converted into slabs.
const SOLID_BAY=/^(facebrick|plaster|spiked|vibracrete|low-stone)$/;
export function wallFootingDrop(q,b,H){
  if(!q[7]||!SOLID_BAY.test(q[0])||!b)return 0;
  const c=Math.cos(q[4]),s=Math.sin(q[4]),scale=q[8]||1,a=b[0]*scale,e=b[3]*scale,n=Math.max(1,Math.ceil((e-a)/.25));
  let drop=0;
  for(let i=0;i<=n;i++){
    const x=a+(e-a)*i/n;
    for(const z of [b[2],(b[2]+b[5])/2,b[5]]){
      const h=H(q[1]+x*c+z*s,q[3]-x*s+z*c);
      drop=Math.max(drop,q[2]+b[1]+x*(q[10]||0)-h);
    }
  }
  return drop>.025?drop+.04:0;
}

// The packed fallback metadata is measured from the same five stock wall bays.
// Live Stage uses the actual Kit bounds after its existing load gate.
const WALL_BOUNDS=new Map(Object.entries({'coastal-railing-4m':[-2,.005,-.08,2,1.055,.08],'low-stone-seawall':[-2,0,-.325,2,.54,.325],'sa-arch-palisade-bay':[-1.095,0,-.075,1.095,1.8,.075],'sa-arch-privacy-slats':[-1.135,0,-.064,1.135,2,.064],'sa-arch-retaining-bay':[-1.025,0,-.24,1.025,1.73,.24]}));
function wallBounds(m){if(!WALL_BOUNDS.has(m)){const b=MORE.includes(m)?make(m).b:null;WALL_BOUNDS.set(m,b);}return WALL_BOUNDS.get(m);}


/* Lay out one tile. H(x, z) ground height, cls(x, z) surface class, free(x, z) nothing else stands there; all in tile metres. Yields now and then; returns { items: [model, x, y, z, yaw, tint, scene, wall], spots, cars }. */
/* scenes with people that have no other scene within a dozen metres and nothing else beside them */
/* a wall that would stand on the pavement with pavement on both sides of it: people walk there. One along its back edge is fine. */
export const acrossPavement = (cls, x, z, a, l) => { const c = Math.cos(a), s = Math.sin(a), foot = k => k === SURF.PAVEMENT || k === SURF.ROAD || k === SURF.PATH; for (const t of [-.42, 0, .42]) { const X = x + c * l * t, Z = z - s * l * t; if (cls(X, Z) === SURF.PAVEMENT && foot(cls(X + s * .9, Z + c * .9)) && foot(cls(X - s * .9, Z - c * .9))) return true; } return false; };
const COMPASS = Array.from({ length: 8 }, (_, i) => [Math.sin(i * Math.PI / 4), Math.cos(i * Math.PI / 4)]);
export const lonely = (spots, beside) => spots.filter(s => (s.q.people || []).length && s.zone !== 'road' && s.zone !== 'beach' && !spots.some(o => o !== s && Math.hypot(o.x - s.x, o.z - s.z) < s.r + o.r + 9) && !beside(s.x, s.z));
const SHADE = { name: 'shadepair', size: [1.6, 1], flat: 1.2, zones: {}, parts: [['tree', -1.1, 0], ['bree-planter', .9, .2]], people: [] };
/* what stands in a street without cars */
const MALL = new Set(['flowers', 'coffee', 'terrace', 'planters', 'busker', 'noticeboard', 'plaza', 'shades', 'cobbler', 'bikes', 'tailor', 'rails', 'tackies', 'fruit', 'barber']);
export const boundaryFixture=q=>!!q[7]||/^(?:yard-gate|farm-gate|.*fence(?:-panel)?|.*palisade(?:-bay)?|.*privacy-slats|.*retaining-bay|.*railing(?:-4m)?|low-stone-seawall|vibracrete|picket|plaster|facebrick|spiked|zinc|hedge|poles)$/.test(q[0]);
export function* layout(tile, region, H, cls, free, columns = [], limit = 3700, most = 7600, homes = 1500, fixed = [], rear = null, bounds = wallBounds, publicRoutes = null) {
  const buildings=boundaryIndex(tile), T = tile.size || 1000, at = zones(tile, region), items = [], spots = [], cars = [], trees = [], seen = new Map(), key = (x, z) => Math.floor(x / 4) * 4096 + Math.floor(z / 4), PAD = 6;
  const busy = (x, z) => { const a1 = Math.floor((x + 1) / 4), b0 = Math.floor((z - 1) / 4), b1 = Math.floor((z + 1) / 4); for (let a = Math.floor((x - 1) / 4); a <= a1; a++) for (let b = b0; b <= b1; b++) { const l = seen.get(a * 4096 + b); if (l) for (const q of l) if (Math.abs(q[0] - x) < 1 && Math.abs(q[1] - z) < 1) return true; } return false; };   /* a metre each way: hardly ever more than one square to look in */
  const claim = (x, z) => { const k = key(x, z); (seen.get(k) || seen.set(k, []).get(k)).push([x, z]); };
  /* four metres clear of the middle of every track */
  const lines = (tile.rails || []).map(r => r.p), track = (x, z) => lines.some(p => { for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2] / 10, az = p[i - 1] / 10, bx = p[i] / 10, bz = p[i + 1] / 10; if (Math.min(ax, bx) > x + 14 || Math.max(ax, bx) < x - 14 || Math.min(az, bz) > z + 14 || Math.max(az, bz) < z - 14) continue; const L = (bx - ax) ** 2 + (bz - az) ** 2 || 1, u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L)); if (Math.hypot(ax + (bx - ax) * u - x, az + (bz - az) * u - z) < 4) return true; } return false; });
  /* does a plot fit here? ways: may it stand on a paved way (a pavement scene never does) */
  /* the squares of the raster are two metres wide, so the tar can begin up to a metre before the first one that says road */
  const verge = (x, z) => { for (const [a, b] of [[.9, 0], [-.9, 0], [0, .9], [0, -.9]]) { const k = cls(x + a, z + b); if (k === ROAD || k === APRON) return true; } return false; };
  let kept = null; const fits = (x, z, yaw, w, d, flat, soft = 0) => {
    if (kept?.(x, z)) return null;
    const s = Math.sin(yaw), c = Math.cos(yaw), nx = Math.max(2, Math.ceil(w * 2 / 1.5)), nz = Math.max(2, Math.ceil(d * 2 / 1.5)); let lo = 1e9, hi = -1e9;
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const a = -w + i / nx * w * 2, b = -d + j / nz * d * 2, X = x + a * c + b * s, Z = z - a * s + b * c; if (X < PAD || Z < PAD || X > T - PAD || Z > T - PAD) return null; const k = cls(X, Z); if (k === ROAD || k === BUILDING || k === WATER || k === PATH || k === APRON || k === PAVEMENT && !soft || busy(X, Z)) return null; if ((i === 0 || j === 0 || i === nx || j === nz) && verge(X, Z)) return null; const y = H(X, Z); if (y < .7 || lines.length && (i === 0 || j === 0 || i === nx || j === nz) && track(X, Z)) return null; lo = Math.min(lo, y); hi = Math.max(hi, y); if (hi - lo > flat) return null; if ((i & 1) === 0 && (j & 1) === 0 && !free(X, Z)) return null; }
    return [lo, hi];
  };
  const put = (q, x, z, yaw, seed, zone, level) => {
    const s = Math.sin(yaw), c = Math.cos(yaw), P = (a, b) => [x + a * c + b * s, z - a * s + b * c], id = spots.length;
    q.parts.forEach((p, i) => { const [m, a, b, r = 0, y = 0, chance = 1, tint] = p; if (chance < 1 && h1(seed, i, 401) > chance) return; const [X, Z] = P(a, b), on = cls(X, Z); if (on === ROAD || on === BUILDING || on === WATER || on === PATH || on === APRON) return; const name = Array.isArray(m) ? m[Math.floor(h1(seed, i, 403) * m.length)] : m; if (name === 'tree') { trees.push([X, Z, .95 + h1(seed, i, 405) * .75, Math.abs(seed) % 7]); return; } items.push([name, X, (q.hard ? level[1] - .04 : H(X, Z)) + y, Z, yaw + r, tint ? tint[Math.floor(h1(seed, i, 407) * tint.length)] : 0xffffff, id, 0]); });
    const [w, d] = q.size; for (let a = -w; a <= w + .01; a += Math.min(1.5, w)) for (let b = -d; b <= d + .01; b += Math.min(1.5, d)) claim(...P(a, b)); if (q.fore) for (const a of [-1.5, 0, 1.5]) for (let b = d + 1; b < d + 4.5; b += 1.5) claim(...P(a, b));   /* nothing is set down between a public door and the street */
    if (/^home[A-Z]/.test(q.name)) for (let a = -w + .5; a <= w - .4; a += 1.4) for (const b of [d + 1, d + 2.4]) claim(...P(a, b));   /* nor in front of somebody's gate */
    for (const v of q.cars || []) { const [X, Z] = P(v[0], v[1]); if (h1(seed, X * 10 | 0, 409) < .86) cars.push([X, Z, yaw + v[2], v[3], h1(seed + (X * 10 | 0), Z * 10 | 0, 411), v[4] || 0]); }
    spots.push({ q, x, z, yaw, seed, zone, r: Math.hypot(w, d) });
  };
  for (const f of fixed) { const q = LOTS[f.name]; if (q) put(q, f.x, f.z, f.yaw, Math.round(f.x * 7 + f.z), 'open', [H(f.x, f.z), H(f.x, f.z)]); }
  const R = tile.roads || []; let n = 0;
  // under the bridges, between the columns
  { const last = []; for (const [x, , z, yaw, h] of columns) { if (h < 3 || last.some(q => Math.hypot(q[0] - x, q[1] - z) < 16)) continue; const r = h1(Math.round(x), Math.round(z), 421); if (r > BUSY.under[1]) continue; const q = pick(SCENES, 'under', h1(Math.round(x), Math.round(z), 423)); for (const side of [1, -1]) { const X = x + Math.sin(yaw) * (q.size[1] + 1.2) * side, Z = z + Math.cos(yaw) * (q.size[1] + 1.2) * side, L = fits(X, Z, yaw + (side < 0 ? PI : 0), ...q.size, .9, 1); if (!L) continue; last.push([x, z]); put(q, X, Z, yaw + (side < 0 ? PI : 0), Math.floor(r * 1e6), 'under', L); break; } } } yield;
  kept = highwayReserve(tile);   // from here on nothing is set out on a highway's own land
  // the way to every front and back door stays clear, whatever is set out later
  const ways = [], gates = new Map(); if (rear) for (const b of tile.buildings || []) { if (++n % 25 === 0) yield; const d = rear(b); if (!d) continue; gates.set(b, d); for (const D of [d.front, d.back]) if (D) { D.street = D === d.front; ways.push(D); for (const k of [.7, 1.7]) claim(D.x + D.nx * k, D.z + D.nz * k); } }
  // big plots first, on open ground that has a street to face
  const roads = []; for (const r of R) { const c = CLASSES[r.c]; if (!c?.car || r.p.length < 4 || r.tunnel === 'yes' || r.deck || r.mole || r.bridge && r.bridge !== 'no' || (tile.country && !tile.town ? /motorway|_link|track|service/ : /motorway|trunk|_link|track/).test(r.c)) continue; const hw = carriageWidth(r) / 2; let s = 0; const p = []; for (let i = 0; i < r.p.length; i += 2) { const x = r.p[i] / 10, z = r.p[i + 1] / 10; if (i) s += Math.hypot(x - p.at(-1)[0], z - p.at(-1)[1]); p.push([x, z, s]); } if (s > 14) roads.push({ r, hw, p, L: s, seed: r.id % 1000003 }); }
  const along = (o, s) => { const p = o.p; let k = 0; while (k < p.length - 2 && p[k + 1][2] < s) k++; const a = p[k], b = p[k + 1], L = b[2] - a[2] || 1, u = (s - a[2]) / L, dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, dx, dz]; };
  const recent = []; let plots = 0;
  for (const o of roads) for (let s = 14 + 12 * h1(o.seed, 431); s < o.L - 10; s += 23) {
    if (++n % 24 === 0) yield; const [x, z, dx, dz] = along(o, s), zone = at(x, z); if (!zone || h1(o.seed, s | 0, 433) > ({ suburb: .34, open: .5, road: .075 }[zone.zone] || .86) || plots > 74) continue;
    for (const sd of h1(o.seed, s | 0, 435) > .5 ? [1, -1] : [-1, 1]) for (let t = 0; t < 2; t++) { const ban = new Set(recent.slice(-5)); for (const k in LOTS) if (elsewhere(LOTS[k], region, tile.prov) || k === 'taxirank' && FENCE[region] || recent.filter(n => n === k).length >= (LOTS[k].most ?? 4) || LOTS[k].kin && spots.some(p => p.q.kin && Math.hypot(p.x - x, p.z - z) < (p.q.kin === LOTS[k].kin ? 420 : 150))) ban.add(k); const q = pick(LOTS, zone.zone, h1(o.seed, s | 0, 437 + t * 2 + sd), ban); if (!q) continue; const off = (o.hw + 3 + q.size[1]) * sd, X = x - dz * off, Z = z + dx * off, yaw = Math.atan2(dz * sd, -dx * sd), L = fits(X, Z, yaw, ...q.size, q.flat); if (!L) continue; recent.push(q.name); plots++; put(q, X, Z, yaw, o.seed + (s | 0), zone.zone, L); break; }
  } yield;
  // streets without cars: something to stop at every few metres on both sides, trees between, and the middle left free to walk
  const mall0 = items.length; let stands = 0; for (const r of [...R].filter(r => r.c === 'pedestrian' || r.c === 'footway').sort((a, b) => (a.c === 'footway') - (b.c === 'footway'))) { const foot = r.c === 'footway'; if (r.p.length < 4 || r.footway === 'crossing' || r.footway === 'sidewalk' || r.deck || r.mole || r.area === 'yes' || r.bridge && r.bridge !== 'no' || r.tunnel && r.tunnel !== 'no') continue;
    let s = 0; const p = []; for (let i = 0; i < r.p.length; i += 2) { const x = r.p[i] / 10, z = r.p[i + 1] / 10; if (i) s += Math.hypot(x - p.at(-1)[0], z - p.at(-1)[1]); p.push([x, z, s]); } if (s < 12) continue; const o = { p, L: s }, seed = r.id % 1000003; let last = '', last2 = '';
    for (let q0 = 5, i = 0; q0 < s - 4; q0 += 6.5, i++) { if (++n % 12 === 0) yield; if (items.length - mall0 > 2600) break; const [x, z, dx, dz] = along(o, q0), sd = i % 2 ? 1 : -1, zone = at(x, z)?.zone || 'centre', yaw = Math.atan2(dz * sd, -dx * sd), ban = new Set([last, last2]); if (foot && (zone !== 'centre' || [3, 5].some(d => cls(x - dz * d * sd, z + dx * d * sd) !== SURF.PLAZA))) continue;   /* a path over a wide paved square is a street too; one between gardens is not */ for (const k in SCENES) if (!MALL.has(k) || elsewhere(SCENES[k], region, tile.prov)) ban.add(k);
      let done = false; for (let t = 0; t < 4 && !done; t++) { const q = i % 5 === 4 && t === 0 ? SCENES.planters : pick(SCENES, 'centre', h1(seed, i, 461 + t), ban); if (!q) break; for (const gap of [1.7, 2.6, 3.8]) { const off = (gap + q.size[1]) * sd, X = x - dz * off, Z = z + dx * off, L = fits(X, Z, yaw, q.size[0], q.size[1], q.flat, 1); if (!L) continue; put(q, X, Z, yaw, seed + i * 7, zone, L); last2 = last; last = q.name; stands++; done = true; break; } if (!done) ban.add(q.name); }
      if (i % (foot ? 3 : 2) === 0) for (const off of [-3.4, 3.4]) { const [u, v, ex, ez] = along(o, Math.min(s, q0 + 3.2)), X = u - ez * off, Z = v + ex * off, k = cls(X, Z); if (k === BUILDING || k === ROAD || k === WATER || k === PATH || k === APRON || busy(X, Z) || !free(X, Z) || [[2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => cls(X + a, Z + b) === BUILDING)) continue; trees.push([X, Z, .9 + h1(seed, i, 465) * .5, seed % 7]); claim(X, Z); } } } const mall = items.length - mall0; yield;   // on top of what the kerbs may have, not instead of it
  // then the edges of every street
  const laid = {}; for (const o of roads) { const home = /residential|living_street|service/.test(o.r.c); for (const sd of [1, -1]) {
    let zone0 = at(...along(o, o.L / 2)), step = BUSY[zone0?.zone]?.[0] || 14, last = ''; for (let s = 6 + 5 * h1(o.seed, sd, 441); s < o.L - 5; s += step) {
      if (++n % 30 === 0) yield; if (items.length > limit + mall) break; const [x, z, dx, dz] = along(o, s), zone = at(x, z); if (!zone) continue; let kind = zone.zone; step = BUSY[kind][0]; if (h1(o.seed, s | 0, 443 + sd) > BUSY[kind][1] * (o.r.c === 'service' ? .6 : 1)) continue; if (home && kind === 'centre' && h1(o.seed, 445) > .85) kind = 'suburb';
      const yaw = Math.atan2(dz * sd, -dx * sd), ban = new Set([last]); for (const k in SCENES) if (elsewhere(SCENES[k], region, tile.prov) || laid[k] >= SCENES[k].most) ban.add(k); for (let t = 0; t < 4; t++) { const q = pick(SCENES, kind, h1(o.seed, s | 0, 447 + t * 2 + sd), ban); if (!q) break; if (q.dense && zone.dense < q.dense) { ban.add(q.name); continue; } const off = (o.hw + 2.2 + q.size[1]) * sd, X = x - dz * off, Z = z + dx * off, L = fits(X, Z, yaw, ...q.size, q.hard ? Math.min(.4, q.flat) : q.flat); if (!L) { ban.add(q.name); continue; } last = q.name; laid[last] = (laid[last] || 0) + 1; put(q, X, Z, yaw, o.seed + (s | 0) + (sd > 0 ? 7 : 0), kind, L); break; }
    }
  } } yield;
  // behind the sheds, where no street reaches: working yards, square to the nearest building, with a lane left open round each
  { const G = 15, N = Math.floor(T / G), near = [], last = []; let made = 0; for (const b of tile.buildings || []) { const p = b.p, m = p.length; let x = 0, z = 0, best = 0, yaw = 0; for (let i = 0; i < m; i += 2) { const j = (i + 2) % m, dx = p[j] - p[i], dz = p[j + 1] - p[i + 1], L = dx * dx + dz * dz; x += p[i]; z += p[i + 1]; if (L > best) { best = L; yaw = Math.atan2(-dz, dx); } } if (best > 6400) near.push([x / m / 5, z / m / 5, yaw]); }
    for (let c = 0; c < N * N && made < 34; c++) { const g = c * 11 % (N * N); if (++n % 30 === 0) yield; const i = g % N, j = Math.floor(g / N), seed = Math.abs((tile.tx || 0) * 6131 + (tile.tz || 0) * 90001) + g; let x = (i + .5) * G, z = (j + .5) * G; const zone = at(x, z)?.zone; if (zone !== 'industrial' && zone !== 'rail' || h1(seed, 601) > .85 || busy(x, z)) continue;
      let yaw = 0, bd = 70; for (const b of near) { const d = Math.hypot(b[0] - x, b[1] - z); if (d < bd) { bd = d; yaw = b[2]; } } if (bd === 70) continue; const ban = new Set(last.slice(-2)); for (const k in DEEP) if (elsewhere(DEEP[k], region, tile.prov)) ban.add(k);
      for (let t = 0, done = false; t < 4 && !done; t++) { const q = pick(DEEP, zone, h1(seed, 603 + t), ban); if (!q) break; for (let u = 0; u < 4; u++) { const X = x + (h1(seed, u, 605) - .5) * 12 * (u > 0), Z = z + (h1(seed, u, 607) - .5) * 12 * (u > 0), a = yaw + (h1(seed, u, 609) > .5 ? PI : 0) + (u % 2) * PI / 2, L = fits(X, Z, a, q.size[0] + 1.6, q.size[1] + 1.6, q.flat); if (!L) continue; put(q, X, Z, a, seed, zone, L); last.push(q.name); made++; done = true; break; } if (!done) ban.add(q.name); } }
  } yield;
  // every bit of ground that is left belongs to the building it is nearest to (lots.js): walls between neighbours, a front wall with a gate, and what people have in their yards (yardkit.js)
  const fence = [], rural = !!tile.country && !tile.town, fronts = new Map(); if (rear) for (const [b, d] of gates) if (d.front) fronts.set(b, d.front);
  const land = yield* survey(tile, cls, at, b => fronts.get(b) || null, spots.map(s => ({ x: s.x, z: s.z, yaw: s.yaw, size: s.q.size })), (x,z)=>!lines.length||!track(x,z));
  for (const [b, d] of gates) { const D = d.back; if (!D || cls(D.x + D.nx * .9, D.z + D.nz * .9) === ROAD) continue; const y = H(D.x + D.nx * .5, D.z + D.nz * .5), seed = Math.abs((b.id || 0) % 1000003) + 17; items.push(['backdoor', D.x, y, D.z, D.yaw, 0xffffff, -1, 0], ['backdoor-leaf', D.x, y, D.z, D.yaw, DOORS[Math.floor(h1(seed, 515) * DOORS.length)], -1, 0]); }   /* the back door, where the passage inside comes out */ yield;
  const near = new Map(); for (const q of ways) { const k = Math.floor(q.x / 8) * 4096 + Math.floor(q.z / 8); (near.get(k) || near.set(k, []).get(k)).push(q); }
  /* a house that came with its own fence and gate keeps them: no neighbour's wall runs over its plot or across the way in */
  const own = spots.filter(q => /^home[A-Z]/.test(q.q.name) || !q.q.home), G16 = new Map(), over = (x, z) => G16.get(Math.floor(x / 16) * 4096 + Math.floor(z / 16))?.some(q => { const dx = x - q.x, dz = z - q.z; const far = /^home[A-Z]/.test(q.q.name) ? 13 : q.q.size[0] + q.q.size[1] + 3.2; if (Math.abs(dx) > far || Math.abs(dz) > far) return false; const s = Math.sin(q.yaw), c = Math.cos(q.yaw), a = Math.abs(dx * c - dz * s), b = dx * s + dz * c; return a < q.q.size[0] - .15 && b > -q.q.size[1] + .15 && b < q.q.size[1] + (far === 13 ? 2.4 : q.q.buy || q.q.fore ? 3 : STOP.test(q.q.name) || q.q.people?.length ? 1.8 : -.15); });
  for (const q of own) { const R = /^home[A-Z]/.test(q.q.name) ? 13 : q.q.size[0] + q.q.size[1] + 3.2; for (let i = Math.floor((q.x - R) / 16); i <= Math.floor((q.x + R) / 16); i++) for (let j = Math.floor((q.z - R) / 16); j <= Math.floor((q.z + R) / 16); j++) { const k = i * 4096 + j; if (G16.has(k)) G16.get(k).push(q); else G16.set(k, [q]); } }
  /* nor across the front of a stall or a shop: people have to get to it from the street */
  const wall = (kind, x, z, a, l, step, tint, open) => { const b=bounds(kind)||wallBounds(kind);if(b&&buildings.hit([kind,x,0,z,a,tint,-1,1,l/step],b))return false; if (own.length) for (const e of [-.5, -.25, 0, .25, .5]) if (over(x + Math.cos(a) * l * e, z - Math.sin(a) * l * e)) return false; if (free.shop) for (const e of [-.5, -.25, 0, .25, .5]) if (free.shop(x + Math.cos(a) * l * e, z - Math.sin(a) * l * e)) return false; if (open) for (const [p, q] of COMPASS) for (const d of [1.5, 3, 4.5, 6.5]) { const k = cls(x + p * d, z + q * d); if (k === ROAD || k === SURF.PAVEMENT) return false; } const hx = Math.cos(a) * l / 2, hz = -Math.sin(a) * l / 2, c = cls(x, z); if (c === ROAD || c === WATER || c === PATH || lines.length && track(x, z) || acrossPavement(cls, x, z, a, l)) return false; const y0 = H(x - hx, z - hz), y1 = H(x + hx, z + hz); if (Math.abs(y0 - y1) > 1.3) return false;
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of near.get((Math.floor(x / 8) + i) * 4096 + Math.floor(z / 8) + j) || []) for (const d of q.street ? [.5, 1.1, 2.2, 3.3, 4.4, 5.5] : [.5, 1.1, 2]) { const X = q.x + q.nx * d - x, Z = q.z + q.nz * d - z; if (d > 1.1) { const k = cls(q.x + q.nx * d, q.z + q.nz * d); if (k === ROAD || k === SURF.PAVEMENT) break; }   /* a front door has a way through to the street: a garden wall leaves an opening there */ if (Math.abs(X * Math.cos(a) - Z * Math.sin(a)) < l / 2 + .55 && Math.abs(X * Math.sin(a) + Z * Math.cos(a)) < .6) return false; }
    const it = [kind, x, (y0 + y1) / 2 - .05, z, a, tint, -1, 1, l / step, 1, (y1 - y0) / l];   /* the last: how steeply it runs along the ground, so a fence goes up a hill in one line and not in steps */ it[11]=wallFootingDrop(it,b,H); if(b&&publicRoutes?.hit(it,b))return false; fence.push(it); return it; };
  const yardStats = yield* furnish(land, { H, put: (q, x, z, yaw, seed, zone, level) => { const n = items.length; put(q, x, z, yaw, seed, zone, level); for (let i = n; i < items.length; i++) { items[i][8] = 1; items[i][9] = 1; } spots.at(-1).home = true; }, fits, claim, items, wall, gateClear: p => { const q=['yard-gate',p.x,p.y,p.z,p.yaw,0xffffff,-1,0,1]; const b=bounds(q[0])||YARD_GATE_BOUNDS; return !buildings.hit(q,b)&&!publicRoutes?.hit(q,b)&&(!lines.length||[-1,0,1].every(s=>!track(p.x+Math.cos(p.yaw)*b[3]*s,p.z-Math.sin(p.yaw)*b[3]*s))); }, street: (x, z) => { const c = cls(x, z); return c === ROAD || c === PATH || c === WATER; }, long, tins: PAINT, region: FENCE[region] ? region : 'capetown', rural, deep: DEEP, most: items.length + 42000 }); most += items.length; const strips = paths(land); for (const l of land.lots) if (l.parked) { const [x, z, yaw] = l.parked; cars.push([x, z, yaw, null, h1(l.seed, 411), 0]); } yield;
  // the ground between the buildings: yards, back lots, small parks. Backs to a wall where there is one, facing out.
  { const G = 9, N = Math.floor(T / G), DIR = Array.from({ length: 8 }, (_, i) => [Math.sin(i * PI / 4), Math.cos(i * PI / 4), i * PI / 4]); const made = {}, local = Object.keys(YARDS).filter(k => YARDS[k].city || YARDS[k].prov || YARDS[k].most); let last = '', last2 = ''; for (let c = 0; c < N * N; c++) { const g = c * 7 % (N * N); if (++n % 40 === 0) yield; if (items.length > most) break; const i = g % N, j = Math.floor(g / N), seed = Math.abs((tile.tx || 0) * 7919 + (tile.tz || 0) * 104729) + g, x = (i + .5 + (h1(seed, 471) - .5) * .7) * G, z = (j + .5 + (h1(seed, 473) - .5) * .7) * G, k = cls(x, z); if (k === ROAD || k === BUILDING || k === WATER || k === PATH || k === APRON || busy(x, z)) continue; const lot = land.lots[land.own[Math.floor(z) * land.N + Math.floor(x)] - 1]; if (lot && lot.kind !== 'shop' && lot.kind !== 'public') continue;   /* somebody's yard already */
    let zone = at(x, z)?.zone; if (!zone) for (const [a, b] of DIR) if ((zone = at(x + a * 55, z + b * 55)?.zone)) break; if (!zone || h1(seed, 475) > FILL[zone] || k === BEACH && zone !== 'beach') continue;
    let back = null, bd = 99; for (const q of DIR) for (let d = 3; d < 15; d += 3) if (cls(x + q[0] * d, z + q[1] * d) === BUILDING) { if (d < bd) { bd = d; back = q[2]; } break; } const yaw = back === null ? h1(seed, 477) * 6.28 : back + PI, ban = new Set([last, last2]); for (const k of local) if (elsewhere(YARDS[k], region, tile.prov) || made[k] >= YARDS[k].most) ban.add(k);
    for (let t = 0; t < 4; t++) { const q = k === BEACH ? h1(seed, 479) > .12 ? null : SAND.volley : pick(YARDS, zone, h1(seed, 481 + t * 2), ban); if (!q) break; const L = fits(x, z, yaw, ...q.size, q.flat, 1); if (!L) { ban.add(q.name); continue; } last2 = last; last = q.name; made[q.name] = (made[q.name] || 0) + 1; put(q, x, z, yaw, seed, zone, L); break; }
  }
  /* nobody sits at a table in the middle of nothing: a scene with people and nothing round it gets neighbours on the sides that are open, or shade when nothing else fits */
  const lone = lonely(spots.filter(s => !s.home), (x, z) => DIR.some(q => [4, 8, 12].some(d => { const c = cls(x + q[0] * d, z + q[1] * d); return c === BUILDING || c === WATER || c === BEACH; }))); for (const o of lone) {
    let got = 0; for (let i = 0; i < 8 && got < 3; i++) { if (++n % 10 === 0) yield; if (items.length > most) break; const seed = Math.abs(Math.round(o.seed + i * 131)), a = (i * 3 % 8) * PI / 4 + h1(seed, 491) * .5, ban = new Set([o.q.name, last]); for (const k of local) if (elsewhere(YARDS[k], region, tile.prov) || made[k] >= YARDS[k].most) ban.add(k);
      for (let t = 0; t < 5; t++) { const q = t < 4 ? pick(YARDS, o.zone, h1(seed, 493 + t * 2), ban) : SHADE; if (!q) continue; const r = o.r + Math.hypot(...q.size) * .8 + .8, x = o.x + Math.sin(a) * r, z = o.z + Math.cos(a) * r, L = fits(x, z, a + PI, ...q.size, q.flat, 1); if (!L) { ban.add(q.name); continue; } last = q.name; made[q.name] = (made[q.name] || 0) + 1; put(q, x, z, a + PI, seed, o.zone, L); got++; break; } } }
  } yield;
  // the sea side of a beach road has a rail or a low wall
  let walls = 0; for (const o of roads) { if (/service/.test(o.r.c)) continue; for (const sd of [1, -1]) {
    let plot = -1, kind = '', gate = 0, skip = false; for (let s = 5; s < o.L - 5;) {
      if (++n % 60 === 0) yield; const [x, z, dx, dz] = along(o, s), zone = at(x, z)?.zone, p = Math.floor((s + 40 * h1(o.seed, sd, 451)) / 17); let step = 3;
      if (p !== plot) { plot = p; const r = h1(o.seed, p, 453 + sd), set = FENCE[zone === 'kasi' || zone === 'industrial' ? zone : region] || FENCE.capetown; kind = zone === 'beach' ? h1(o.seed, 455) > .5 ? 'coastal-railing-4m' : 'low-stone-seawall' : set[Math.floor(r * set.length)]; gate = Math.floor(h1(o.seed, p, 457) * 4); skip = zone !== 'beach' || h1(o.seed, p, 459 + sd) > .8; }
      step = long(kind); const i = Math.floor(((s + 40 * h1(o.seed, sd, 451)) % 17) / step); s += step; if (skip || walls > 2600 || zone !== 'beach' && i === gate) continue;
      const off = (o.hw + (zone === 'beach' ? 2.5 : 2.3)) * sd, X = x + dx * step / 2 - dz * off, Z = z + dz * step / 2 + dx * off; if (X < PAD || Z < PAD || X > T - PAD || Z > T - PAD) continue;
      const side = (a, b) => cls(X + dx * a - dz * sd * b, Z + dz * a + dx * sd * b), h = step / 2; if ([[-h, 0], [0, 0], [h, 0], [0, .7]].some(([a, b]) => { const k = side(a, b); return k === ROAD || k === BUILDING || k === WATER || k === PATH; }) || busy(X, Z) || !free(X, Z)) continue;
      if (zone === 'beach') { if (![5, 12, 20].some(b => side(0, b) === BEACH)) continue; } else if (![6, 11, 16, 22].some(b => side(0, b) === BUILDING)) continue;
      const a = H(X - dx * h, Z - dz * h), b = H(X + dx * h, Z + dz * h); if (Math.abs(a - b) > step * .3) continue; walls++; items.push([kind, X, (a + b) / 2 - .04, Z, Math.atan2(dz * sd, -dx * sd), PAINT[kind]?.[Math.floor(h1(o.seed, plot, 463) * PAINT[kind].length)] ?? 0xffffff, -1, 1, 1, 0, (a - b) * sd / step]);
    }
  } } yield;
  for (const f of fence) if (f[0]) items.push(f);
  // A fixed scene or other wall producer can bypass the parcel-wall callback;
  // apply the same exact check before either visible mesh or collision is built.
  let clipped=0,publicClipped=0;for(let i=items.length-1;i>=0;i--){const q=items[i],boundary=boundaryFixture(q);if(!boundary)continue;const b=bounds(q[0])||wallBounds(q[0]);if(b&&q[7]&&buildings.hit(q,b)){items.splice(i,1);clipped++;}else if(b&&publicRoutes?.hit(q,b)){items.splice(i,1);publicClipped++;}}
  return { items, spots, cars, trees, at, land, strips, yards: yardStats, clippedWalls:clipped,publicClipped };
}
const PI = Math.PI;

/* Paths, drives and porch floors: ribbons that lie on the ground and bend with it, instead of slabs standing on top of it. list: { p: [[x, z], ...], w: half width, tone } */
const TONE = [0xb9b1a2, 0xa99d8b, 0xc3b9a6, 0x9f9a92, 0x8f8c86, 0xb39a83, 0xada79a, 0x9a5b44, 0x8a6648, 0x4b3828, 0xa7a39a, 0xaca698];
/* what a strip is laid with (garden.js LAY), in metres along and across it: slabs, bricks, boards, cast concrete, dug soil, stepping stones */
/* bricks with their joints, and plaster that has seen some winters, on whatever kitmore.js marked by the length of its normals. In metres along the wall and up it, so a run of bays reads as one wall; joints fade before they shimmer. */
export const masonry = m => { m.onBeforeCompile = sh => { sh.uniforms.uCity=GROUND.uCity; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float packedFinish; varying float vFinish; varying float vMark; varying vec3 vAt, vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMark = length(normal); vAt = position; vFace = normal; vFinish=packedFinish;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying float vFinish; varying float vMark; varying vec3 vAt, vFace; ${CITY_GLSL}${FIXTURE_GLSL} float mh(vec2 p){ return fract(sin(dot(p,vec2(41.3,17.7)))*4375.85); } float mn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mh(i),mh(i+vec2(1,0)),f.x),mix(mh(i+vec2(0,1)),mh(i+1.),f.x),f.y); }`).replace('#include <color_fragment>', `#include <color_fragment>
if (vMark < .85) { vec3 n = normalize(vFace); bool up = abs(n.y) > .7; vec2 st = up ? vAt.xz : vec2(dot(vAt.xz, vec2(n.z, -n.x)), vAt.y); float px = max(fwidth(st.x), fwidth(st.y)), blot = mn(st*vec2(1.7,.5)+7.), run = mn(st*vec2(5.,.35)+3.);
  if (vMark < ${((BRICK + PLASTERED) / 2).toFixed(2)}) { vec2 b = st*vec2(4.4,12.5); if (up) b = st*vec2(9.,9.); b.x += .5*mod(floor(b.y),2.); vec2 q = abs(fract(b)-.5); float joint = smoothstep(.41,.47,max(q.x*.94,q.y)), tone = mh(floor(b)), near = 1.-smoothstep(.012,.05,px); diffuseColor.rgb *= mix(1.,.74+.46*tone,near); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.40,.35,.29), joint*near*.6 + (1.-near)*.10); diffuseColor.rgb *= .90+.18*blot; }
  else { float fine = 1.-smoothstep(.01,.06,px); diffuseColor.rgb *= 1.-.15*smoothstep(.55,.95,run)-.10*blot+.07*(mn(st*31.)-.5)*fine; } }
float fixR=.8,fixM=0.,fixK=0.;
fixtureSurface(vFinish,vAt,vFace,1.-smoothstep(32.,70.,length(vViewPosition)),vec2(0.),diffuseColor.rgb,bumpW,fixR,fixM,fixK);
`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,fixR,fixK);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,fixM,fixK);').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+BUMP); }; m.customProgramCacheKey = () => 'masonry-2'; return m; };
const layed = m => { m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 lay; varying vec3 vLay;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLay = lay;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vLay;
float lh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ln(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(lh(i), lh(i + vec2(1, 0)), f.x), mix(lh(i + vec2(0, 1)), lh(i + 1.), f.x), f.y); }
vec2 cell(vec2 p, vec2 s, float bond, float gap, out float edge) { vec2 q = p / s; q.x += bond * mod(floor(q.y), 2.); vec2 f = abs(fract(q) - .5) * s, w = fwidth(p) + .002; vec2 e = smoothstep(s * .5 - gap - w, s * .5 - gap + w, f); edge = max(e.x, e.y); return floor(q); }`).replace('#include <color_fragment>', `#include <color_fragment>
if (vLay.z > .5) { int k = int(vLay.z + .5); vec2 p = vLay.xy; float e = 0., t = 1., wear = .86 + .28 * ln(p * 2.3) * ln(p * .7 + 9.); vec2 id = vec2(0.);
 if (k == 1) { id = cell(p, vec2(.48), 0., .007, e); t = .88 + .22 * lh(id); }
 else if (k == 2) { id = cell(p.yx, vec2(.23, .115), .5, .006, e); t = .74 + .48 * lh(id); }
 else if (k == 3) { id = cell(p, vec2(60., .14), 0., .005, e); t = (.8 + .3 * lh(id)) * (.93 + .1 * ln(vec2(p.x * 3., p.y * 90.))); }
 else if (k == 4) { cell(p, vec2(1.5), 0., .006, e); t = .92 + .12 * ln(p * 9.); }
 else if (k == 5) { t = .62 + .55 * ln(p * 11.) + .25 * ln(p * 34.); wear = 1.; }
 else { float s = fract(p.x / .8) - .5; vec2 q = vec2(s * .8, p.y); id = vec2(floor(p.x / .8)); float r = .25 + .05 * ln(vec2(atan(q.y, q.x) * 1.3 + 7., id.x * 5.)); if (length(q) > r) discard; t = .82 + .26 * lh(id); }
 diffuseColor.rgb *= t * wear * mix(1., .52, e); }`); }; m.customProgramCacheKey = () => 'layed'; return m; };
export function ribbons(...a) { const G = laying(...a); let q; do q = G.next(); while (!q.done); return q.value; }
/* A strip can cross a nonlinear terrain triangle or the side of a curb.
 * Refine only unsupported triangles; preserve XY coverage, material UV,
 * and shared edge points. Limit recursion and work per loader job. */
function* settleRibbon(p,c,uv,indices,H,ox,oz){
  const offsets=[],offset=i=>{const j=i*3;return offsets[i]??=(p[j+1]-H(p[j]+ox,p[j+2]+oz));},gap=(ids)=>{let x=0,z=0,y=0,d=0;for(const i of ids){const a=i*3;x+=p[a];y+=p[a+1];z+=p[a+2];d+=offset(i);}const q=1/ids.length;return {x:x*q,z:z*q,y:y*q,h:H(x*q+ox,z*q+oz)+Math.max(.012,Math.min(.034,d*q))};};
  const add=(ids,m)=>{const at=p.length/3;p.push(m.x,m.h,m.z);for(let k=0;k<3;k++){let a=0,b=0;for(const i of ids){a+=c[i*3+k];b+=uv[i*3+k];}c.push(a/ids.length);uv.push(b/ids.length);}return at;};
  let work=indices,stable=[];
  for(let pass=0;pass<2;pass++){
    const out=[],edges=new Map();
    const edge=(a,b)=>{const k=Math.min(a,b)+':'+Math.max(a,b);if(edges.has(k))return edges.get(k);const m=gap([a,b]),at=m.y-m.h>.07?add([a,b],m):-1;edges.set(k,at);return at;};
    for(let i=0;i<work.length;i+=3){
      if(i%1800===0)yield;
      const a=work[i],b=work[i+1],d=work[i+2],ab=pass?-1:edge(a,b),bd=pass?-1:edge(b,d),da=pass?-1:edge(d,a),m=gap([a,b,d]);
      if(ab<0&&bd<0&&da<0&&m.y-m.h<=.07){stable.push(a,b,d);continue;}
      const center=add([a,b,d],m),ring=[a,...ab>=0?[ab]:[],b,...bd>=0?[bd]:[],d,...da>=0?[da]:[]];
      for(let j=0;j<ring.length;j++)out.push(ring[j],ring[(j+1)%ring.length],center);
    }
    work=out;if(!work.length)break;
  }
  for(const i of work)stable.push(i);return stable;
}

/* the same a little at a time: a leafy square has a thousand of them */
export function* laying(list, H, ox = 0, oz = 0, settle = true) {
  const p = [], c = [], y = [], ix = [], col = new THREE.Color(); for (const [n, s] of list.entries()) { if (n % 12 === 11) yield; col.setHex(TONE[s.tone]); let first = true, far = 0; const {P,D,M}=ribbonRows(s.p,s.w); for (let i = 1; i < P.length; i++) { const [ax, az] = P[i-1], {x:ux,z:uz,l:L}=D[i-1]; const k = Math.ceil(L / .6), m = Math.max(1, Math.ceil(s.w / .7)); for (let j = 0; j <= k; j++) { const x = ax + ux * L * j / k, z = az + uz * L * j / k, f = .93 + h1(n, i * 64 + (j >> 1), 747) * .12, at = p.length / 3; for (let e = -m; e <= m; e++) { const blend=Math.min(L*.49,Math.max(.6,s.w*2.6)),a=Math.max(0,1-L*j/k/blend),b=Math.max(0,1-L*(1-j/k)/blend),A=M[i-1]||[-uz,ux],B=M[i]||[-uz,ux],nx=-uz*(1-a-b)+A[0]*a+B[0]*b,nz=ux*(1-a-b)+A[1]*a+B[1]*b, X = x + nx * s.w * e / m, Z = z + nz * s.w * e / m; p.push(X - ox, H(X, Z) + (Math.abs(e) === m ? .012 : .034), Z - oz); c.push(col.r * f, col.g * f, col.b * f); y.push(far + L * j / k, s.w * e / m, s.lay || 0); } if (j && !first) for (let e = 0; e < m * 2; e++) { const a = at + e, b = a - m * 2 - 1; ix.push(b, a, b + 1, b + 1, a, a + 1); } first = false; } first = true; far += L; } }
  if (!ix.length) return null; const triangles=settle ? yield* settleRibbon(p,c,y,ix,H,ox,oz) : ix; yield; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('lay', new THREE.Float32BufferAttribute(y, 3)); // Positive XZ winding points down in the renderer's Y-up space.
  // Do not just flip an authored normal: DoubleSide flips back-facing
  // lighting again. Orient the actual index triangles upward instead.
  for(let i=0;i<triangles.length;i+=3){const a=triangles[i]*3,b=triangles[i+1]*3,d=triangles[i+2]*3;if((p[b]-p[a])*(p[d+2]-p[a+2])-(p[b+2]-p[a+2])*(p[d]-p[a])>0)[triangles[i+1],triangles[i+2]]=[triangles[i+2],triangles[i+1]];}
  g.setIndex(triangles); yield; g.computeVertexNormals(); yield; const N = g.attributes.normal; for (let i = 0; i < N.count; i++) if (N.getY(i) < 0) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); return g;
}
/* what a level building stands on where the ground falls away: a rough concrete base, its top at 0. The model stays on its own height, so nothing hangs in the air. */
export function plinth(w, d, h = 1.5) { const g = new THREE.BoxGeometry(w, h, d).translate(0, -h / 2, 0), n = g.attributes.position.count, c = new Uint16Array(n * 3); for (let i = 0; i < n; i++) { const k = g.attributes.position.getY(i) < -.1 ? .78 : 1; c[i * 3] = 17800 * k; c[i * 3 + 1] = 17000 * k; c[i * 3 + 2] = 15400 * k; } return { p: g.attributes.position.array, n: g.attributes.normal.array, i: g.index.array, c, b: [-w / 2, -h, -d / 2, w / 2, 0, d / 2] }; }
/* does a model of box b, set down at item q, need one? H: ground in the same metres. The base as an item, or null */
export function footing(q, b, H) { const w = b[3] - b[0], d = b[5] - b[2]; if (w < 1.7 || d < 1.7 || b[4] < 1.3 || b[1] > .3 || q[7]) return null; const s = Math.sin(q[4]), c = Math.cos(q[4]), at = (a, e) => [q[1] + a * c + e * s, q[3] - a * s + e * c]; let lo = 1e9; for (const a of [b[0], (b[0] + b[3]) / 2, b[3]]) for (const e of [b[2], (b[2] + b[5]) / 2, b[5]]) lo = Math.min(lo, H(...at(a, e))); const gap = q[2] + b[1] - lo; if (gap < .1 || gap > 1.4) return null; const [x, z] = at((b[0] + b[3]) / 2, (b[2] + b[5]) / 2), R = v => Math.ceil(v * 4) / 4; return Object.assign(['plinth:' + R(w) + ':' + R(d), x, q[2] + b[1] + .015, z, q[4], 0xffffff, q[6], 0], { low: lo }); }
/* Steps up to a house whose floor is above the street: the way in is a floor of the model that reaches its front edge with no wall across it. */
const TREAD = .3, RISE = .17;
export function ways(m) { const out = []; for (const [x, z, X, Z, y] of [...(m.f || [])].sort((a, b) => b[1] + b[3] - a[1] - a[3])) { const e = z + Z; if (e < m.b[5] - .9 || X < .45 || y > .2 || out.some(o => Math.abs(o[0] - x) < o[2] + X) || (m.k || []).some(k => Math.abs(k[0] - x) < k[2] + X - .2 && k[1] + k[3] > e - .1)) continue; out.push([x, e, Math.min(X + .12, 1.7), y]); } return out; }
/* q: the building as set down, H: ground, ok(x, z): may something stand here? [{ item, treads: [[x, z, half w, half d, height]] }], measured like the ground */
export function stairs(q, m, H, ok = () => true) {
  const s = Math.sin(q[4]), c = Math.cos(q[4]), at = (a, e) => [q[1] + a * c + e * s, q[3] - a * s + e * c], out = [];
  for (const [x, e, X, y] of ways(m)) { const top = q[2] + y; let n = 0, r = 0; for (let k = 1; k < 9; k++) { const low = Math.min(H(...at(x - X * .8, e + k * TREAD)), H(...at(x + X * .8, e + k * TREAD))), drop = top - low; if (drop < .22) break; if (drop / (k + 1) <= RISE) { n = k; r = Math.ceil(drop / (k + 1) * 100) / 100; break; } } if (!n) continue; if (![-X, 0, X].every(a => ok(...at(x + a, e + n * TREAD)))) continue;
    const w = Math.ceil(X * 8) / 4, [ix, iz] = at(x, e), treads = []; for (let k = 0; k < n; k++) { const [a, b] = at(x, e + (k + .5) * TREAD); treads.push([a, b, w / 2, TREAD / 2 + .02, top - (k + 1) * r]); } out.push({ item: ['steps:' + w + ':' + n + ':' + Math.round(r * 100), ix, top, iz, q[4], 0xffffff, q[6], 0], treads }); } return out;
}
export function steps(w, n, cm) { const r = cm / 100, p = [], N = [], c = [], ix = []; for (let k = 0; k < n; k++) { const g = new THREE.BoxGeometry(w, 1.1, TREAD).translate(0, -(k + 1) * r - .55, (k + .5) * TREAD), o = p.length / 3, G = g.attributes; p.push(...G.position.array); N.push(...G.normal.array); for (let i = 0; i < G.position.count; i++) { const v = G.normal.getY(i) > .5 ? 1.12 : .86; c.push(21000 * v, 20200 * v, 18600 * v); } for (const i of g.index.array) ix.push(i + o); } return { p: new Float32Array(p), n: new Float32Array(N), c: new Uint16Array(c), i: new Uint16Array(ix), b: [-w / 2, -n * r - 1.1, 0, w / 2, -r, n * TREAD] }; }
/* The packed models, fetched once. */
export class Kit {
  constructor(base, file = 'kit') { this.base = base; this.file = file; this.m = {}; this.extra = {}; this.ready = null; }
  load() {
    return this.ready ||= Promise.all([fetch(this.base + this.file + '.json').then(r => r.json()), fetch(this.base + this.file + '.bin').then(r => r.arrayBuffer())]).then(([j,b])=>this.unpack(j,b));
  }
  // Node's stage exporter reads the same binary without starting a server.
  unpack(j,b) {
      const P = new Int16Array(b, 0, j.n * 3), I = new Uint16Array(b, j.n * 6, j.i), o = j.n * 6 + j.i * 2, N = new Int8Array(b, o, j.n * 3), C = new Uint8Array(b, o + j.n * 3, j.n * 3), G = new Uint16Array(256); for (let i = 0; i < 256; i++) G[i] = Math.round((i / 255) ** 2.2 * 65535);
      const cut = (v, i, s) => { const p = new Float32Array(v[1] * 3), n = new Float32Array(v[1] * 3), c = new Uint16Array(v[1] * 3); for (let k = 0; k < v[1] * 3; k++) { p[k] = P[v[0] * 3 + k] * s; n[k] = N[v[0] * 3 + k] / 127; c[k] = G[C[v[0] * 3 + k]]; } return { p, n, c, i: I.subarray(i[0], i[0] + i[1]) }; };
      for (const k in j.models) { const r = j.models[k]; this.m[k] = { b: r.b, k: r.k, f: r.f, room: r.r, get full() { const g = leafy(cut(r.v, r.i, r.s), k); Object.defineProperty(this, 'full', { value: g }); return g; }, get far() { const g = r.V ? leafyFar(cut(r.V, r.I, r.s), k) : this.full; Object.defineProperty(this, 'far', { value: g }); return g; } }; } this.ok = true; return this;
  }
  get(name) { const q = this.m[name] || this.extra[name]; if (q) return q; if (name.startsWith('plinth:')) { const g = plinth(...name.split(':').slice(1).map(Number)); return this.extra[name] = { b: g.b, full: g, far: g }; } if (name.startsWith('steps:')) { const g = steps(...name.split(':').slice(1).map(Number)); return this.extra[name] = { b: g.b, full: g, far: g }; } if (name.startsWith('boards:')) { const g = boards(...name.split(':').slice(1).map(Number)); return this.extra[name] = { b: g.b, full: g, far: g }; } if (!MORE.includes(name)) return null; const g = leafy(make(name), name); return this.extra[name] = { b: g.b, full: g, get far() { const q = coarse(g); Object.defineProperty(this, 'far', { value: q }); return q; } }; }
}
/* what a wall looks like from far away: its box */
const slab = b => { const g = new THREE.BoxGeometry(b[3] - b[0], b[4] - b[1], Math.max(.1, b[5] - b[2])).translate((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2); return { p: g.attributes.position.array, n: g.attributes.normal.array, i: g.index.array }; };
const mean = g => { const s = [0, 0, 0], n = g.c.length / 3; for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) s[a] += g.c[i * 3 + a] / n; return s; };
/* many things as one geometry. list: [model, x, y, z, yaw, tint]; notes where each begins, so one can be taken away. */
export function weld(kit, list, far, cx, cz, canLabels=false) {
  let nv = 0, ni = 0; const G = list.map(q => { const m = kit.get(q[0]); if (!m) return null; let g = far ? m.far : m.full; if (far && q[7] && !/palisade|railing|fence|slats/.test(q[0])) g = m.slab ||= (() => { const s = slab(m.b), c = mean(m.full), k = new Uint16Array(s.p.length); for (let i = 0; i < k.length; i++) k[i] = c[i % 3]; const w = q[0] === 'facebrick' ? BRICK : /^(plaster|spiked|vibracrete)$/.test(q[0]) ? PLASTERED : 1; return { ...s, c: k, n: w < 1 ? s.n.map(v => v * w) : s.n }; })(); nv += g.p.length / 3; ni += g.i.length; return g; });
  const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), c = new Uint16Array(nv * 3), ix = new Uint32Array(ni), finish=new Uint8Array(nv), from = []; let v = 0, i = 0; const col = new THREE.Color(), labelCoords = canLabels && !far && list.some(q=>propLabelKind(q[0])) ? new Int16Array(nv*4) : null, labelIndices=[];
  list.forEach((q, k) => { const g = G[k]; from.push(v); if (!g) return; const s = Math.sin(q[4]), o = Math.cos(q[4]), X = q[1] - cx, Y = q[2], Z = q[3] - cz, N = g.p.length / 3, tint = q[5] !== 0xffffff, baseY=q[7]&&q[11]?kit.get(q[0]).b[1]:0; if (tint) col.setHex(q[5]);
    for (let j = 0; j < N; j++) { const a = j * 3, d = (v + j) * 3, x = g.p[a] * (q[8] || 1), z = g.p[a + 2], u = g.n[a], w = g.n[a + 2]; p[d] = X + x * o + z * s; p[d + 1] = Y + g.p[a + 1] + (q[10] ? x * q[10] : 0) - (q[7]&&q[11] ? q[11]*Math.max(0,1-(g.p[a+1]-baseY)/.25) : 0); p[d + 2] = Z - x * s + z * o; n[d] = u * o + w * s; n[d + 1] = g.n[a + 1]; n[d + 2] = w * o - u * s; c[d] = tint ? g.c[a] * col.r : g.c[a]; c[d + 1] = tint ? g.c[a + 1] * col.g : g.c[a + 1]; c[d + 2] = tint ? g.c[a + 2] * col.b : g.c[a + 2]; finish[v+j]=far?0:g.finish?.[j]||packedSurface(q[0])|| (Math.hypot(u,g.n[a+1],w)<.85?(Math.hypot(u,g.n[a+1],w)<(BRICK+PLASTERED)*.5?FIXTURE.BRICK:FIXTURE.PLASTER):0); }
    const labelKind=labelCoords?propLabelKind(q[0]):0;if(labelKind){for(let j=0;j<N;j++){const d=(v+j)*4,a=j*3;for(let k=0;k<3;k++)labelCoords[d+k]=Math.round(Math.max(-1,Math.min(1,g.p[a+k]/.125))*32767);labelCoords[d+3]=Math.round(labelKind*.5*32767);}for(let j=0;j<g.i.length;j+=3){const a=g.i[j],b=g.i[j+1],c=g.i[j+2];if((labelKind===1?isCanSideTriangle:isPacketTopTriangle)(g,a,b,c))labelIndices.push(a+v,b+v,c+v);else {ix[i++]=a+v;ix[i++]=b+v;ix[i++]=c+v;}}}else for(let j=0;j<g.i.length;j++)ix[i++]=g.i[j]+v; v+=N; }); from.push(v);
  const B = new THREE.BufferGeometry(); B.setAttribute('position', new THREE.BufferAttribute(p, 3)); B.setAttribute('normal', new THREE.BufferAttribute(n, 3)); B.setAttribute('color', new THREE.BufferAttribute(c, 3, true)); B.setAttribute('packedFinish',new THREE.BufferAttribute(finish,1)); if(labelIndices.length){ix.set(labelIndices,i);B.setAttribute('packLocal',new THREE.BufferAttribute(labelCoords,4,true));if(i)B.addGroup(0,i,0);B.addGroup(i,labelIndices.length,1);} B.setIndex(new THREE.BufferAttribute(ix, 1)); B.computeBoundingSphere(); return { g: B, from, labeled:labelIndices.length>0 };
}

const STOP = /stop|rank|shelter|shortleft/i;   /* a wall across the front of a bus shelter shuts people in */
const HARD = new Set([SURF.PLAZA, SURF.APRON, SURF.PAVEMENT]);   /* a dance floor on a paved square does not turn the square to sand */
const PAVED = /^(loft|cinema|salthall|motel|oldoffice|oldterrace|skateplaza|shademarket|surfhire|bookmarket|makersyard|townfountain|hoop|tennis|netball|shortleft|truckstop|paddock|skidpan|washbay|rank|taxirank|carpark|carmeet|depot|foodcourt|tradersquare|surfstation|freightyard|quaycrane|truckdepot|loadingyard|truckpark|palletyard|cargocorner|shiftcanteen|reefcourt|artyard|chalets|fitment|handwash|valet|paintshop|detailing|flats[A-Z])/, WORN = /^(scrapyard|thatchstop|memorialgarden|shadestall|shadecook|shaderack|verandahstand|highveldfruit|highveldshelter|bayshelter|baycafe|buildsite|halfhouse|blockyard|pipestore|modular|padstal|tyreplace|containervillage|farmyard|boatstore|kickabout|bigbraai|dancefloor|workout|boardgames|fleamarket|filmshoot|brassband|choir|campsite|stocktrailers|hallconcert|roundhouses|stardeck|home[A-Z])/;
/* is there something solid within a trunk's reach of this spot? */
function inThings(stage, x, z, y, r = .4) { for (const o of stage.boxes(x, z, 9)) { if (o.c[1] - o.h[1] > y + 6) continue; const a = 2 * Math.atan2(o.q[1], o.q[3]), dx = x - o.c[0], dz = z - o.c[2]; if (Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < o.h[0] + r && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < o.h[2] + r) return true; } return false; }
export class Stage {
  constructor(world, base) { this.w = world; this.kit = new Kit(base); this.resale = new Kit(base, 'resale'); this.sets = new Map(); this.t = 0; this.stats = { scenes: 0, things: 0, walls: 0, people: 0, cells: 0 }; this.mat = pierce(masonry(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, side: THREE.DoubleSide }))); }
  /* plan one tile; clutter.js asks taken() before it puts anything down */
  *plan(t, H) {
    const w = this.w, G = t.props; if (!w.surfaceOn) return; const ox = t.ox, oz = t.oz, doors = (t.doors || []).map(d => [d.x - ox, d.z - oz]), lamps = t.lampPoints || [], strip = w.venues.open(ox, oz, w.T);
    w.life.stalls.of(t); w.hospitals?.of(t);
    /* most of a suburb has no shop, lamp or door within reach: one look says so. A generated town can gain a shop while this runs, so there every spot is asked in full */
    const lampAt = nearby(lamps, l => [l[0], l[2]], () => .9), doorAt = nearby(doors, d => d, () => 2), shops = nearby([...w.life.stalls.all()].map(s => [s.x - ox, s.z - oz, 18 + (s.r || 0)]).concat([...(w.hospitals?.all() || [])].map(s => [s.door.x - ox, s.door.z - oz, 18])).filter(s => s[0] > -60 && s[1] > -60 && s[0] < w.T + 60 && s[1] < w.T + 60), s => s, s => s[2], 32), shopNear = t.data.country ? () => true : (x, z) => shops.list(x, z).length > 0;
    const free = (x, z) => !strip?.(x + ox, z + oz) && !doorway(x + ox, z + oz, .5) && !(shopNear(x, z) && (w.life.stalls.near(x + ox, z + oz, 3) || w.life.stalls.door(x + ox, z + oz, 1.2))) && !lampAt.any(x, z, l => Math.abs(l[0] - x) < .9 && Math.abs(l[2] - z) < .9) && !doorAt.any(x, z, d => Math.abs(d[0] - x) < 2 && Math.abs(d[1] - z) < 2);
    { const near = [...w.life.stalls.all()].filter(s => s.x > ox - 14 && s.z > oz - 14 && s.x < ox + w.T + 14 && s.z < oz + w.T + 14); free.shop = (x, z) => { for (const s of near) if (Math.abs(s.x - ox - x) < 14 && Math.abs(s.z - oz - z) < 14) return w.life.stalls.door(x + ox, z + oz, .3); return false; }; }   /* nor does a garden wall shut people out of a shop */
    this.kit.load().catch(() => 0); for (const t0 = performance.now(); !this.kit.ok && performance.now() - t0 < 9000;) yield; if (t.props !== G) return;
    const routeTiles=[];for(const u of w.tiles.values())if(u.roadMeshes&&Math.abs(u.ox-ox)<=w.T&&Math.abs(u.oz-oz)<=w.T){if(u.publicRouteSource!==u.roadMeshes){u.publicRouteIndex=yield* publicRouteSteps(u.roadMeshes.map(m=>({geometry:m.geometry})),w.T);u.publicRouteSource=u.roadMeshes;}routeTiles.push(u);if(t.props!==G)return;}yield* this.clearArrivingPublicRoutes(t);if(t.props!==G)return;const publicRoutes={hit(q,b){const reach=Math.max(Math.abs(b[0]),Math.abs(b[3]))*(q[8]||1)+Math.max(Math.abs(b[2]),Math.abs(b[5]));for(const u of routeTiles){const x=q[1]+ox-u.ox,z=q[3]+oz-u.oz;if(x< -reach-4||z< -reach-4||x>w.T+reach+4||z>w.T+reach+4)continue;const v=q.slice();v[1]=x;v[3]=z;const hit=u.publicRouteIndex.hit(v,b);if(hit)return hit;}return null;}};
    const L = yield* layout({ ...t.data, prov: provinceOf(...Object.values(w.latLon(ox + w.T / 2, oz + w.T / 2)).slice(0, 2)), docks: w.venues.docks(ox, oz, w.T) }, w.regionKey, H, (x, z) => w.surface.classAt(x + ox, z + oz), free, t.decks?.columns || [], 3700, 7600, 1500, (w.venues.lots || []).filter(l => l.x > ox && l.z > oz && l.x < ox + w.T && l.z < oz + w.T).map(l => ({ ...l, x: l.x - ox, z: l.z - oz })), b => { const r = w.bi.byId.get(b.id), I = r && w.indoors?.info(r), on = d => d && { ...d, x: d.x - ox, z: d.z - oz }; return I ? { front: on(I.f), back: on(I.back) } : null; },m=>this.kit.get(m)?.b,publicRoutes); if (!t.props) return; w.hospitals?.clear4(L, ox, oz);
    this.stats.settled = yield* settle(L.items, m => this.kit.get(m)?.b, (x, z) => { const c = w.surface.classAt(x + ox, z + oz); return c === SURF.ROAD || c === SURF.PATH || c === SURF.BUILDING; }, q => !q[9] && L.spots[q[6]]?.q.people?.length && AT.test(q[0]));
    if (t.props !== G) return;   /* the tile was let go while its street was being thought out */
    if (this.kit.ok) { const allowed=new Set(STREET_LITTER),models=id=>{const m=this.kit.m[id]||this.kit.extra[id];return m?{b:m.b,tris:allowed.has(id)?m.full.i.length/3:0}:null;};const publicEdge=(x,z)=>{const lot=L.land.lots[L.land.own[Math.floor(z)*L.land.N+Math.floor(x)]-1];return (!lot||lot.kind==='shop'||lot.kind==='public')&&free(x,z);};const litter=streetLitter(t.data,H,(x,z)=>w.surface.classAt(x+ox,z+oz),publicEdge,models,L.items,b=>!!t.shops?.get(b.id)?.kind);L.items.push(...litter); }
    const S = { t, L, cells: new Map(), boxes: new Map(), floors: new Map(), rooms: [], group: new THREE.Group(), grid: new Map() }; S.group.name = 'scenes';
    /* a walled yard is mown: nothing grows wild in it */
    for (const s of L.spots) for (let a = Math.floor((s.x - s.r) / 16); a <= Math.floor((s.x + s.r) / 16); a++) for (let b = Math.floor((s.z - s.r) / 16); b <= Math.floor((s.z + s.r) / 16); b++) { const k = a + ',' + b; (S.grid.get(k) || S.grid.set(k, []).get(k)).push(s); }
    for (const q of L.items) { const size = q[9] ? YARD_CELL : CELL, a = Math.floor(q[1] / size), b = Math.floor(q[3] / size), k = (q[9] ? 'y' : '') + a + ',' + b; let c = S.cells.get(k); if (!c) S.cells.set(k, c = { x: (a + .5) * size, z: (b + .5) * size, half: size / 2, near: q[9] ? 34 : NEAR, far: q[9] ? 210 : FAR, tall: q[9] ? 1.5 : 1.15, things: [], walls: [] }); (q[7] ? c.walls : c.things).push(q); }
    /* what they stand on: concrete under a rank or a car park, bare earth where people gather and work */
    let laid = false; for (const s of w.hospitals?.of(t) || []) { const k = s.deep / 2; if (w.surface.pave(t.key, s.door.x - ox + Math.sin(s.yaw) * k, s.door.z - oz + Math.cos(s.yaw) * k, s.yaw, 5, k + .8, SURF.PLAZA)) laid = true; }   /* no lawn in a doorway */
    for (const s of L.spots) { const c = s.q.fore ? SURF.PLAZA : PAVED.test(s.q.name) ? SURF.APRON : WORN.test(s.q.name) && !HARD.has(w.surface.classAt(t.ox + s.x, t.oz + s.z)) ? SURF.YARD : 0; if (c && w.surface.pave(t.key, s.x + Math.sin(s.yaw) * (s.q.fore ? 1.2 : 0), s.z + Math.cos(s.yaw) * (s.q.fore ? 1.2 : 0), s.yaw, s.q.size[0] + 1, s.q.size[1] + (s.q.fore ? 2.2 : 1), c)) laid = true; }
    yield; if (t.props !== G) return; if (w.surface.paint(t.key, (x, z) => groundOf(L.land, x, z))) laid = true;   /* lawn, bare earth or paving, as far as the walls */
    yield; if (laid && t.groundTex) { t.groundTex.image.data.set(w.surface.groundPixels(t.key).data); t.groundTex.needsUpdate = true; }
    if (laid) for (const f of [w.grass, w.blades]) if (f) f.key = '';
    if (laid && t.flora && t.plant) (t.later ||= []).push(t.plant());   // the plants were here first: set them out again round the new ground
    yield; { const g = yield* laying([...L.strips, ...(t.stoeps || [])], H); if (g) { const m = S.strips = new THREE.Mesh(g, this.ground ||= pierce(layed(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })))); m.receiveShadow = true; m.name = 'paths'; m.userData.shared = true; S.group.add(m); } } yield;
    if (t.props !== G) { S.strips?.geometry.dispose(); return; }
    { const l = L.items.filter(q => HEARTHS[q[0]]); if (l.length) { if (t.lampTex && !t.hearths) { t.hearths = true; hearths(t.lampTex, l.map(q => [q[1], q[3], ...HEARTHS[q[0]]]), w.T); } const p = new Float32Array(l.length * 3), a = new Float32Array(l.length * 2); l.forEach((q, i) => { p.set([q[1], q[2] + HEARTHS[q[0]][2], q[3]], i * 3); a[i * 2 + 1] = .42; }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('tone', new THREE.BufferAttribute(a, 2)); const m = new THREE.Points(g, w.bulbMat ||= bulbMaterial()); m.name = 'fires'; S.group.add(m); } }
    this.sets.set(t.key, S); G.add(S.group); this.kit.load().then(() => { if (this.sets.get(t.key) === S) { this.solid(S); this.fell(S); } }).catch(e => { if (!this.told) { this.told = true; console.warn('street kit', e); } });
    this.count();
  }
  // An adjacent tile may arrive after the earlier yard has already been
  // welded. Retire only a conflicting seam panel together with its collider.
  *clearArrivingPublicRoutes(t){
    const I=t.publicRouteIndex,T=this.w.T;if(!I)return;let n=0;
    for(const S of this.sets.values()){
      if(S.t===t||Math.abs(S.t.ox-t.ox)>T||Math.abs(S.t.oz-t.oz)>T)continue;
      for(const q of S.L.items){if(++n%400===0)yield;if(q.gone||!boundaryFixture(q))continue;
        const x=q[1]+S.t.ox-t.ox,z=q[3]+S.t.oz-t.oz;
        if(x< -10||z< -10||x>T+10||z>T+10)continue;
        const b=this.kit.get(q[0])?.b;if(!b)continue;
        const v=q.slice();v[1]=x;v[3]=z;if(I.hit(v,b))this.hide(S,q);
      }
    }
  }
  count() { let s = 0, n = 0, v = 0; for (const S of this.sets.values()) { s += S.L.spots.length; for (const q of S.L.items) q[7] ? v++ : n++; } Object.assign(this.stats, { scenes: s, things: n, walls: v }); }
  /* what you cannot walk or drive through, sorted into 16 m squares */
  solid(S) {
    { const H = (x, z) => this.w.pavement(x + S.t.ox, z + S.t.oz, this.w.heightAt(x + S.t.ox, z + S.t.oz)), of = new Map(); for (const C of S.cells.values()) for (const q of C.things) of.set(q, C); for (const [q, C] of of) { if(q.gone)continue;const m = this.kit.get(q[0]); if (!m || q[0][0] === 'p' && q[0].startsWith('plinth:') || /canopy|gazebo|tent|stretch|trampoline|scaffold|tree|frame|goal|hoop|lorry|truck|car$|van|bus|boat|trailer/i.test(q[0])) continue; const p = footing(q, m.b, H); if (p && p[2] - p.low > .55 && !m.k) { C.things.splice(C.things.indexOf(q), 1); const i = S.L.items.indexOf(q); if (i >= 0) S.L.items.splice(i, 1); continue; }   /* it would stand on a wall of its own: not on this slope */ if (p) { C.things.push(p); S.L.items.push(p); } if (m.k && m.f) { const K = this.w.surface, ok = (x, z) => { const c = K.classAt(x + S.t.ox, z + S.t.oz); return c !== SURF.ROAD && c !== SURF.WATER; }; for (const u of stairs(q, m, H, ok)) { C.things.push(u.item); S.L.items.push(u.item); this.stats.steps = (this.stats.steps || 0) + 1; for (const [x, z, X, Z, y] of u.treads) this.tread(S, [x + S.t.ox, z + S.t.oz, Math.cos(q[4]), Math.sin(q[4]), X, Z, y]); } } } }
    for (const q of S.L.items) { if(q.gone)continue;const posts = POSTS[q[0]]; if (posts) { const s = Math.sin(q[4]), c = Math.cos(q[4]); for (const [a, b] of posts) { const x = q[1] + a * c + b * s + S.t.ox, z = q[3] - a * s + b * c + S.t.oz, k = Math.floor(x / 16) + ',' + Math.floor(z / 16); (S.boxes.get(k) || S.boxes.set(k, []).get(k)).push({ c: [x, q[2] + 1.4, z], h: [.09, 1.4, .09], q: [0, 0, 0, 1], of: q }); } continue; } const m = this.kit.get(q[0]); if (!m || !m.k && (SOFT.test(q[0]) || LOW.test(q[0]))) continue; const b = m.b, hx = (b[3] - b[0]) / 2, hz = (b[5] - b[2]) / 2, hy = (b[4] - b[1]) / 2; if (b[4] < .4) continue;
      const s = Math.sin(q[4]), c = Math.cos(q[4]), mk = (mx, mz, X, Z, y = q[2] + hy, h = hy, wall) => { const x = q[1] + mx * c + mz * s + S.t.ox, z = q[3] - mx * s + mz * c + S.t.oz, o = { c: [x, y, z], h: [X, h, Z], q: [0, Math.sin(q[4] / 2), 0, Math.cos(q[4] / 2)], of: q, wall }, k = Math.floor(x / 16) + ',' + Math.floor(z / 16); (S.boxes.get(k) || S.boxes.set(k, []).get(k)).push(o); };
      if (m.k) {   /* a whole building: its own walls, open where its doors are, and floors at their own height */
        for (const [x, z, X, Z, h] of m.k) mk(x, z, X, Z, q[2] + h / 2, h / 2, true); if (m.room) { const [x, z, X, Z] = m.room; S.rooms.push([q[1] + x * c + z * s + S.t.ox, q[3] - x * s + z * c + S.t.oz, c, s, X, Z]); } for (const [x, z, X, Z, y] of m.f || []) { this.tread(S, [q[1] + x * c + z * s + S.t.ox, q[3] - x * s + z * c + S.t.oz, c, s, X, Z, q[2] + y]); } continue;
      }
      const room = ROOM[q[0]]; if (room) { for (const [x, z, X, Z, h, y = 0] of room) mk(x, z, X, Z, q[2] + y + h / 2, h / 2); continue; }
      if (SHOP.test(q[0])) { mk(0, -hz * .45, hx * .94, hz * .5); continue; } if (/dwelling/.test(q[0])) { mk(0, -.3, hx * .9, hz * .72); continue; } mk((b[0] + b[3]) / 2 * (q[8] || 1), (b[2] + b[5]) / 2, hx * .95 * (q[8] || 1), Math.max(.06, hz * .92)); }
  }
  /* one piece of floor, noted in the 8 m squares it touches */
  tread(S, o) { const r = Math.hypot(o[4], o[5]); for (let a = Math.floor((o[0] - r) / 8); a <= Math.floor((o[0] + r) / 8); a++) for (let b = Math.floor((o[1] - r) / 8); b <= Math.floor((o[1] + r) / 8); b++) { const k = a + ',' + b; (S.floors.get(k) || S.floors.set(k, []).get(k)).push(o); } }
  /* the floor of a house, a stoep or a wash bay at this spot, or null. region metres */
  /* from: how high you are. With floors above one another it is the one you stand on, not the highest */
  floor(x, z, from = Infinity) { let y = null, low = null; for (const S of this.sets.values()) { if (!S.floors.size || x < S.t.ox || z < S.t.oz || x > S.t.ox + 1000 || z > S.t.oz + 1000) continue; for (const o of S.floors.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)) || []) { const a = x - o[0], b = z - o[1]; if (Math.abs(a * o[2] - b * o[3]) <= o[4] && Math.abs(a * o[3] + b * o[2]) <= o[5]) { if (o[6] <= from + .75 && (y === null || o[6] > y)) y = o[6]; if (low === null || o[6] < low) low = o[6]; } } } return y ?? low; }
  /* indoors in one of these houses? region metres */
  room(x, z) { for (const S of this.sets.values()) for (const o of S.rooms) { const a = x - o[0], b = z - o[1]; if (Math.abs(a) < 9 && Math.abs(b) < 9 && Math.abs(a * o[2] - b * o[3]) <= o[4] && Math.abs(a * o[3] + b * o[2]) <= o[5]) return true; } return false; }
  boxes(x, z, r = 9) { const out = []; for (const S of this.sets.values()) { if (x < S.t.ox - r || z < S.t.oz - r || x > S.t.ox + 1000 + r || z > S.t.oz + 1000 + r) continue; for (let a = Math.floor((x - r) / 16); a <= Math.floor((x + r) / 16); a++) for (let b = Math.floor((z - r) / 16); b <= Math.floor((z + r) / 16); b++) for (const o of S.boxes.get(a + ',' + b) || []) if (!o.gone && Math.abs(o.c[0] - x) < r && Math.abs(o.c[2] - z) < r) out.push(o); } return out; }
  /* street trees were set out before the scenes: one that would grow through a stall or a wall goes, the rest give shade */
  fell(S) {
    this.weed(S.t);
    const t = S.t; if (!t.propTrees?.length) return; const gone = new Set(); for (const p of t.propTrees) if (inThings(this, t.ox + p[0], t.oz + p[2], p[1])) gone.add(p); if (!gone.size) return;
    t.propTrees = t.propTrees.filter(p => !gone.has(p)); const none = new THREE.Matrix4().makeScale(0, 0, 0); t.props?.traverse(m => { if (m.isInstancedMesh && m.userData.trees) m.userData.trees.forEach((p, i) => { if (gone.has(p)) { m.setMatrixAt(i, none); m.instanceMatrix.needsUpdate = true; } }); }); this.stats.felled = (this.stats.felled || 0) + gone.size;
  }
  /* no bush grows through a braai, a bench or a gym: wild plants give way to whatever stands there */
  weed(t) {
    const S = this.sets.get(t.key), F = this.w.flora; if (!S?.L || !t.flora || !F?.weed) return; const G = 4, at = new Map();
    for (const q of S.L.items) { const b = q[7] ? null : this.kit.get(q[0])?.b; if (!b) continue; const r = Math.hypot(b[3] - b[0], b[5] - b[2]) / 2 + 1; for (let i = Math.floor((q[1] - r) / G); i <= Math.floor((q[1] + r) / G); i++) for (let j = Math.floor((q[3] - r) / G); j <= Math.floor((q[3] + r) / G); j++) { const k = i * 4096 + j; (at.get(k) || at.set(k, []).get(k)).push(q, b); } }
    this.stats.weeded = (this.stats.weeded || 0) + F.weed(t.flora, (x, z, sp) => { const l = at.get(Math.floor(x / G) * 4096 + Math.floor(z / G)); if (!l) return false; const r = sp === 'tuft' || sp === 'goldgrass' ? .1 : F.S[sp]?.small ? .75 : .5; for (let i = 0; i < l.length; i += 2) { const q = l[i], b = l[i + 1], s = Math.sin(q[4]), c = Math.cos(q[4]), dx = x - q[1], dz = z - q[3], u = dx * c - dz * s, v = dx * s + dz * c; if (u > b[0] - r && u < b[3] + r && v > b[2] - r && v < b[5] + r) return true; } return false; });
  }
  /* whose yard is this? The lot, or null. tile metres */
  /* how high the grass may stand in somebody's yard: none on the patio, the beds and the path, short where they mow. null: nobody's yard, or one nobody looks after */
  lawn(x, z) { const t = this.w.tileAt(x, z), S = t && this.sets.get(t.key); if (!S) return null; const X = x - t.ox, Z = z - t.oz, l = this.yard(S, X, Z); if (!l) return null; if (on(l.strips, X, Z)) return 0; return l.kind === 'home' && l.theme !== 'forgotten' && l.theme !== 'mechanic' ? .3 : null; }
  yard(S, x, z) { const L = S.L.land; if (!L || x < 0 || z < 0 || x >= L.N || z >= L.N) return null; const k = Math.floor(z) * L.N + Math.floor(x), l = L.own[k] ? L.lots[L.own[k] - 1] : null; return l && L.hard[k] !== 3 && l.ground ? l : null; }
  /* the same in region metres, for whoever is asking about the player: { l, S, back } */
  yardAt(x, z) { const t = this.w.tileAt(x, z), S = t && this.sets.get(t.key), l = S && this.yard(S, x - t.ox, z - t.oz); return l ? { l, S, back: !l.front || (x - t.ox - l.front.x) * l.front.nx + (z - t.oz - l.front.z) * l.front.nz < 0 } : null; }
  /* does a scene stand on this spot? tile metres */
  taken(t, x, z, pad = .3) { const S = this.sets.get(t.key); if (!S) return false; if (this.yard(S, x, z)) return true; for (const s of S.grid.get(Math.floor(x / 16) + ',' + Math.floor(z / 16)) || []) { const dx = x - s.x, dz = z - s.z, a = dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw), b = dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw); if (Math.abs(a) < s.q.size[0] + pad && Math.abs(b) < s.q.size[1] + pad) return true; } return false; }
  /* what a moving body reaches and can knock over: [{ S, q, weight }], weight 0..2 by size */
  touch(x, z, yaw, r, l) { const s = Math.sin(yaw), c = Math.cos(yaw), out = []; if (!this.kit.ok) return out; for (const S of this.sets.values()) { const X = x - S.t.ox, Z = z - S.t.oz; if (X < -5 || Z < -5 || X > 1005 || Z > 1005) continue; for (const C of S.cells.values()) { if (Math.abs(C.x - X) > C.half + 5 || Math.abs(C.z - Z) > C.half + 5) continue; for (const L of [C.things, C.walls]) for (const q of L) { if (q.gone) continue; const dx = q[1] - X, dz = q[3] - Z, f = dx * s + dz * c, e = Math.abs(dx * c - dz * s); if (f < -2.2 || f > l + 1 || e > r + 1) continue; const m = this.kit.get(q[0]); if (!m || m.k || firm(q[0], m.b)) continue; const b = m.b, w = Math.min(1.2, (b[3] - b[0] + b[5] - b[2]) / 4); if (f > l + w * .5 || e > r + w * .6 || b[4] - b[1] < .12) continue; out.push({ S, q, weight: Math.min(2, (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2])) }); } } } return out; }
  /* the seat nearest to a spot, tile metres */
  seat(S, x, z, taken) { const l = []; for (const C of S.cells.values()) if (Math.abs(C.x - x) < C.half + 3 && Math.abs(C.z - z) < C.half + 3) for (const q of C.things) if (Math.abs(q[1] - x) < 3.5 && Math.abs(q[3] - z) < 3.5) l.push(q); return seatAt(l, n => this.kit.get(n), x, z, taken); }
  /* the people of a tile's scenes and what they sell, for streetlife.js: region metres */
  people(t) {
    const S = this.sets.get(t.key), out = { people: [], vendors: [], fires: [] }; if (!S) return out; S.L.spots.forEach((s, i) => { const c = Math.cos(s.yaw), n = Math.sin(s.yaw), P = (a, b) => [s.x + a * c + b * n + t.ox, s.z - a * n + b * c + t.oz], q = s.q, sat = [];
      q.people.forEach(([a, b, yaw, pose, kind], k) => { if (h1(s.seed, k, 461) > (s.home ? .3 : kind === 'keeper' || q.buy && !k ? 1 : kind ? .94 : .8)) return;   /* whoever sells is always there */ let [x, z] = P(a, b), seat; if (this.kit.ok && (pose === 'sit' || pose === 'bench')) { const at = this.seat(S, x - t.ox, z - t.oz, sat); if (at) { sat.push(at); x = at.x + t.ox; z = at.z + t.oz; seat = at.y; } else pose = kind === 'keeper' ? 'stand' : 'ground'; }   /* on the seat itself, not beside it or in the air above it */
        out.people.push({ id: `${t.key}#w${i}_${k}`, x, z, yaw: s.yaw + yaw, pose, seat, kind: kind || q.name, from: q.from, to: q.to, seed: s.seed + k * 7, scene: i }); });
      if (q.buy) for (const [k, p] of counters(q).entries()) { const [x, z] = P(p.x, p.z); out.vendors.push({ id: `${t.key}w${i}` + (k || ''), k: p.k, n: p.n, still: true, x, z, yaw: s.yaw, from: q.from, to: q.to }); } if (q.smoke) { const [x, z] = P(...q.smoke); out.fires.push([x, z, q.from, q.to]); } }); return out;
  }
  /* the scene you are standing at, or null: { q, x, z, yaw, i, t } in region metres */
  near(x, z, pad = 1) { const t = this.w.tileAt(x, z), S = t && this.sets.get(t.key); if (!S) return null; const X = x - t.ox, Z = z - t.oz; let best = null, bd = 1e9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const s of S.grid.get((Math.floor(X / 16) + a) + ',' + (Math.floor(Z / 16) + b)) || []) { const dx = X - s.x, dz = Z - s.z, u = Math.abs(dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw)) - s.q.size[0], v = Math.abs(dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw)) - s.q.size[1], d = Math.max(u, v); if (d < pad && d < bd) { bd = d; best = s; } } return best && { q: best.q, x: best.x + t.ox, z: best.z + t.oz, yaw: best.yaw, s: best, i: S.L.spots.indexOf(best), key: t.key, d: bd }; }
  build(S, c, far) { const list = far ? [...c.things, ...c.walls].filter(q => { const b = this.kit.get(q[0])?.b; return b && Math.max(b[3] - b[0], b[4], b[5] - b[2]) > c.tall; }) : [...c.things, ...c.walls], W = weld(this.kit, list, far, c.x, c.z,true), m = new THREE.Mesh(W.g,W.labeled?[this.mat,this.canArtMat ||= stageCanLabelMaterial(this.mat)]:this.mat); m.position.set(c.x, 0, c.z); m.castShadow = !far; m.receiveShadow = true; m.name = far ? 'scenes far' : 'scenes'; m.userData.shared = true; S.group.add(m); for (const [i, q] of list.entries()) { if (q.gone) this.blank(m, W.from, i); } c[far ? 'farM' : 'fullM'] = m; c[far ? 'farAt' : 'fullAt'] = W.from; c[far ? 'farL' : 'fullL'] = list; }
  blank(m, from, i) { const p = m.geometry.attributes.position; p.array.fill(0, from[i] * 3, from[i + 1] * 3); p.needsUpdate = true; }
  /* one thing is gone */
  /* the back door at this spot (world metres) swings out of the way while you are inside, and is there again when you leave */
  leaf(x, z, away) { for (const S of this.sets.values()) for (const c of S.cells.values()) for (const q of c.things) { if (q[0] !== 'backdoor-leaf' || Math.hypot(q[1] + S.t.ox - x, q[3] + S.t.oz - z) > .3) continue; const i = c.fullM ? c.fullL.indexOf(q) : -1; if (i < 0) return; const p = c.fullM.geometry.attributes.position, a = c.fullAt[i] * 3, b = c.fullAt[i + 1] * 3; if (away && !q.kept) { q.kept = p.array.slice(a, b); p.array.fill(0, a, b); } else if (!away && q.kept) { p.array.set(q.kept, a); q.kept = null; } p.needsUpdate = true; return; } }
  hide(S, q) { q.gone = true; for (const c of S.cells.values()) { for (const k of ['full', 'far']) { const i = c[k + 'M'] ? c[k + 'L'].indexOf(q) : -1; if (i >= 0) this.blank(c[k + 'M'], c[k + 'At'], i); } } for (const l of S.boxes.values()) for (const o of l) if (o.of === q) o.gone = true; }
  free(c, k) { const m = c[k]; if (!m) return; m.removeFromParent(); m.geometry.dispose(); c[k] = null; }
  update(dt) {
    if ((this.t += dt) < .05 || !this.kit.ok) return; this.t = 0; const f = this.w.focus(); let cells = 0, next = null, nd = 1e9;
    // Use a short, bounded part of the same signed vehicle prediction as tile streaming.
    // Warm meshes before their original visibility boundary without building extra far worlds.
    const speed=this.w.leadV||0, aim=shortLead(f,speed,4,175),closeAim=shortLead(f,speed,1.8,80);
    for (const S of this.sets.values()) for (const c of S.cells.values()) {
      const h=c.half,x=c.x+S.t.ox,z=c.z+S.t.oz;
      const d=cellDistance(f,x,z,h),ahead=Math.min(d,corridorDistance(f,aim,x,z,h)),close=Math.min(d,corridorDistance(f,closeAim,x,z,h)),full=d<c.near,far=d<c.far;
      // An absent proxy is cheaper than a speculative full-detail upgrade.
      // Cover the fast approach first; keep the existing visibility rings
      // and existing mesh visible until its replacement is actually ready.
      const wantFull=full||close<c.near,wantFar=far||ahead<c.far;
      const needFull=wantFull&&!c.fullM&&(full||!!c.farM),
            needFar=wantFar&&!c.farM&&!full&&(!wantFull||!c.fullM);
      const priority=full&&needFull?d:needFar&&far?d:needFar?ahead+160:close+450;
      if((needFull||needFar)&&priority<nd){nd=priority;next=[S,c,needFar];}
      if (ahead > c.near + 40 && (!wantFar || c.farM)) this.free(c, 'fullM'); if (ahead > c.far + 80) this.free(c, 'farM');
      if (c.fullM) c.fullM.visible = full || !c.farM && far; if (c.farM) c.farM.visible = far && !(full && c.fullM); if (c.fullM || c.farM) cells++;
    }
    if(next){const t0=performance.now();this.build(...next);const [S,c,isFar]=next,h=c.half,d=Math.hypot(Math.max(0,Math.abs(f.x-c.x-S.t.ox)-h),Math.max(0,Math.abs(f.z-c.z-S.t.oz)-h));c[isFar?'farM':'fullM'].visible=isFar?d<c.far&&!(d<c.near&&c.fullM):d<c.near||!c.farM&&d<c.far;if(!isFar&&c.farM)c.farM.visible=d<c.far&&!c.fullM.visible;if(performance.now()-t0<1.5)this.t=.05;}
    this.stats.cells = cells;
  }
  drop(t) { const S = this.sets.get(t.key); if (!S) return; this.sets.delete(t.key); for (const c of S.cells.values()) { this.free(c, 'fullM'); this.free(c, 'farM'); } S.strips?.geometry.dispose(); S.group.getObjectByName('fires')?.geometry.dispose(); S.group.removeFromParent(); this.count(); }
  clear() { for (const S of [...this.sets.values()]) this.drop(S.t); }
}

