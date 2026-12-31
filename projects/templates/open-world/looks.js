// What makes one person in the street different from the next: height, a hat, a headwrap, a bag, a work vest, a blanket. Pure choices from an id (node tests them) and small meshes hung on the body.
// People who sleep outside dress for it: layers, a beanie, a blanket over the shoulders. They are neighbours like everyone else, never a danger, and worth talking to.
import * as THREE from 'three';
import { kit, h1 } from './stalls.js';
import { inShadow } from './ground.js';

const h32 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const WORN = { jacket: [0x4c4a3c, 0x5a4c40, 0x3f4650, 0x55503f, 0x46403c], pants: [0x3a3630, 0x35383a, 0x47402f] };
export const HATS = ['cap', 'beanie', 'sunhat', 'wrap', 'hood'], BAGS = ['pack', 'sling', 'tote'];
/* { tall, hat, bag, vest, blanket, hue } for this person. rough: somebody who lives outside. hour and cold shift what is worn. */
export function lookOf(id, { rough = false, hour = 12, cold = 0, work = false } = {}) {
  const h = h32(String(id)), r = i => h1(h % 99991, i, 901), sun = hour > 9 && hour < 17 && cold < .5;
  if (rough) return { tall: .93 + r(1) * .1, hat: r(2) < .75 ? 'beanie' : 'wrap', bag: r(3) < .4 ? 'sling' : null, vest: false, blanket: r(4) < .8, hue: r(5) };
  if (work) return { tall: .95 + r(1) * .12, hat: r(2) < .7 ? 'cap' : 'sunhat', bag: null, vest: true, blanket: false, hue: r(5) };
  const q = r(2), hat = q < .15 ? 'cap' : q < .15 + (cold > .4 ? .22 : .05) ? 'beanie' : q < (sun ? .34 : .22) ? 'sunhat' : q > .9 ? 'wrap' : null, b = r(3);
  return { tall: .91 + r(1) * .17, hat, bag: b < .13 ? 'pack' : b < .24 ? 'sling' : b < .31 ? 'tote' : null, vest: false, blanket: false, hue: r(5) };
}
/* Everybody the realistic bodies can be: twenty people out of the character wardrobe, each with their own clothes, hair, build and age. `tag` keeps some for one kind of person only. */
const DARK = ['#2c3a4e', '#3a3c40', '#4a4234', '#23262b', '#5a5140'], WORNOUT = ['#5c5646', '#4f4a44', '#66594a', '#4a5148', '#3f4348'];
export const CAST = [
  { sex: 'female', top: ['mindfront_knitted_sweater_01', '#b9a07a'], bottom: ['elvs_jeans_straight_leg', '#3d5270'], shoes: ['punkduck_comfortable_sneakers', '#e8e6e0'] },
  { sex: 'male', also: 'crew', top: ['namuhekam_male_polo_shirt', '#2f5c44'], bottom: ['mindfront_male_trousers_1', '#8a7a5c'], shoes: ['shoes06', '#3a2a1e'], head: ['mindfront_patrol_cap', '#22262b'] },
  { sex: 'male', tag: 'rough', years: .82, build: .28, dyes: WORNOUT, outer: ['punkduck_winter_coat', '#5c5646'], top: ['mindfront_knitted_sweater_02', '#66594a'], bottom: ['elvs_male_trouser', '#3a3630'], shoes: ['mindfront_shoes_biker_boots_male', '#2a2622'], head: ['elvs_slouchy_beanie1', '#4a5148'], hair: ['short02', '#8d8a84'] },
  { sex: 'male', suit: ['male_worksuit01', '#2b4f7a'], tag: 'work', dyes: ['#2b4f7a', '#c8641c', '#3f5a48'], shoes: ['shoes06', '#2a2420'], head: ['mindfront_patrol_cap', '#d9a72e'] },
  { sex: 'female', suit: ['mindfront_f_dress_03', '#b5442f'], shoes: ['toigo_mj_cloth_shoes', '#2a2420'], hair: ['afro01', '#17130f'] },
  { sex: 'male', also: 'crew', top: ['cut_tee_crew', '#d9d2c6'], bottom: ['punkduck_male_classic_jeans', '#34455c'], shoes: ['punkduck_running_shoes_01', '#e4e4e0'] },
  { sex: 'female', tag: 'rough', years: .74, build: .36, dyes: WORNOUT, outer: ['mindfront_cardigan_long_open_front', '#5a4c40'], top: ['janexx_old_female_sweater', '#5c6470'], bottom: ['toigo_long_full_skirt', '#47402f'], shoes: ['punkduck_winter_boots', '#2f2a26'], head: ['mindfront_knitted_hat_01', '#6d3f3b'] },
  { sex: 'male', tag: 'law', years: .5, top: ['elvs_male_shirt_tie_tucked1', '#4d6a96'], bottom: ['elvs_emt_uniform_pants_male', '#1c2738'], shoes: ['mindfront_shoes_biker_boots_male', '#15171a'], head: ['mindfront_patrol_cap', '#1c2738'], hair: ['short01', '#17130f'], dyes: ['#4d6a96'] },
  { sex: 'male', also: 'crew', outer: ['elvs_hooded_sweat_jacket1', '#3a3f48'], top: ['cut_tee_crew', '#c9c4b8'], bottom: ['elvs_jeans_straight_leg', '#26303f'], shoes: ['punkduck_tennis_shoes', '#e8e6e0'] },
  { sex: 'female', top: ['cut_tee_fitted', '#d9a72e'], bottom: ['elvs_jeans_bootcut', '#3a4f6c'], shoes: ['punkduck_running_shoes_01', '#c9c4b8'], hair: ['ponytail01', '#1d1712'] },
  { sex: 'male', years: .72, top: ['elvs_male_shirt_untucked_bd1', '#c4d0d8'], bottom: ['toigo_wool_pants', '#4c4a46'], shoes: ['mindfront_shoes_oxford_male', '#2a2018'], head: ['elvs_male_flat_cap1', '#6a6152'], hair: ['short01', '#8d8a84'] },
  { sex: 'female', build: .72, years: .64, suit: ['mindfront_f_dress_07', '#4a6f8a'], shoes: ['toigo_mj_cloth_shoes', '#3a2a22'], head: ['mindfront_knitted_hat_01', '#c8652b'] },
  { sex: 'male', top: ['cut_jacket_black', '#ffffff'], bottom: ['cut_trousers_black', '#ffffff'], shoes: ['mindfront_shoes_oxford_male', '#1c1814'] },
  { sex: 'female', top: ['toigo_basic_tucked_t-shirt', '#e4dfd2'], bottom: ['elvs_gored_midi_skirt', '#2f3b4a'], shoes: ['toigo_ankle_boots_female', '#2a2420'], hair: ['braid01', '#15110d'] },
  { sex: 'male', build: .78, top: ['cut_tee_crew', '#7d2f2a'], bottom: ['elvs_male_trouser_short_1', '#6a5f48'], shoes: ['elvs_male_flip_flop_sandals1', '#2a2622'], head: ['mindfront_fishing_hat_01', '#b9a883'] },
  { sex: 'female', outer: ['mindfront_cardigan_long_open_front', '#7d5a6a'], top: ['toigo_basic_tucked_t-shirt', '#f0ece2'], bottom: ['mindfront_female_trousers_1', '#2c2e33'], shoes: ['mindfront_shoes_oxford_female', '#2a2018'], hair: ['short03', '#17130f'] },
  { sex: 'male', suit: ['male_worksuit01', '#c8641c'], tag: 'work', dyes: ['#c8641c', '#2b4f7a'], shoes: ['shoes06', '#2a2420'], head: ['mindfront_patrol_cap', '#23415f'] },
  { sex: 'female', top: ['cut_blouse_stripe', '#ffffff'], bottom: ['cut_skirt_olive', '#ffffff'], shoes: ['toigo_mj_cloth_shoes', '#1c1814'], hair: ['bob02', '#1a1410'] },
  { sex: 'male', also: 'crew', top: ['toigo_fisherman_sweater', '#39556b'], bottom: ['mindfront_male_trousers_2', '#4a4234'], shoes: ['mindfront_shoes_biker_boots_male', '#2a2420'], head: ['elvs_slouchy_beanie1', '#8e2f28'] },
  { sex: 'female', tag: 'law', years: .46, top: ['toigo_basic_tucked_t-shirt', '#4d6a96'], bottom: ['elvs_emt_uniform_pants_female', '#1c2738'], shoes: ['mindfront_shoes_biker_boots_female', '#15171a'], head: ['mindfront_patrol_cap', '#1c2738'], hair: ['short03', '#17130f'], dyes: ['#4d6a96'] },
  { sex: 'female', years: .78, top: ['mindfront_knitted_sweater_02', '#8a5f78'], bottom: ['toigo_long_full_skirt', '#4c4438'], shoes: ['elvs_flatshoe_plain1', '#2f2a26'], hair: ['short03', '#a29d94'] },
  { sex: 'male', tag: 'medic', years: .5, top: ['namuhekam_male_polo_shirt', '#2f7d5c'], bottom: ['elvs_emt_uniform_pants_male', '#1d4a3c'], shoes: ['punkduck_comfortable_sneakers', '#22262a'], hair: ['short01', '#17130f'], dyes: ['#2f7d5c'] },
  { sex: 'female', tag: 'medic', years: .5, top: ['toigo_basic_tucked_t-shirt', '#2f7d5c'], bottom: ['elvs_emt_uniform_pants_female', '#1d4a3c'], shoes: ['punkduck_comfortable_sneakers', '#22262a'], hair: ['ponytail01', '#1d1712'], dyes: ['#2f7d5c'] },
  { sex: 'male', top: ['cut_tee_crew', '#39556b'], bottom: ['cut_jeans_faded', '#ffffff'], shoes: ['punkduck_comfortable_sneakers', '#dcdad2'], hair: ['afro01', '#120f0c'] },
  // styled head to toe in the character builder (src/styled.js): caps, shades, chains, watches, bags
  { sex: 'male', also: 'crew', styled: 'corner' },
  { sex: 'female', styled: 'market', hair: ['afro01', '#17130f'] },
  { sex: 'male', also: 'crew', styled: 'southside' },
  { sex: 'male', styled: 'coast', years: .74, build: .66 },
  { sex: 'female', styled: 'protea', hair: ['long01', '#1d1712'] },
  { sex: 'male', styled: 'strip' },
  { sex: 'female', styled: 'marine', hair: ['bob01', '#2a1a10'] },
  { sex: 'male', also: 'crew', styled: 'hotprop' }
];
/* which of them somebody may be */
export const tagOf = still => still?.kind === 'rough' ? 'rough' : /crew|site|dock|trench/.test(still?.scene || '') ? 'work' : null;
const TINT = [0x8e2f28, 0x23415f, 0xd9a72e, 0x2f5c44, 0x26282b, 0xe4dfd2, 0x6d3f6b, 0xc8652b], RUG = [0x7c4a3a, 0x5c6470, 0x6a6a4a, 0x84705a], G = {};
let mat = null; const mats = new Map();
const tinted = c => mats.get(c) || mats.set(c, inShadow(new THREE.MeshStandardMaterial({ vertexColors: true, color: c, roughness: .92, side: THREE.DoubleSide }))).get(c);
/* a box with every edge and corner rounded off by r: cloth and padding, not cardboard */
function soft(w, h, d, r) { const g = new THREE.BoxGeometry(w, h, d, 5, 6, 4), p = g.attributes.position, a = w / 2 - r, b = h / 2 - r, c = d / 2 - r, K = (v, m) => Math.max(-m, Math.min(m, v)); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), X = K(x, a), Y = K(y, b), Z = K(z, c), l = Math.hypot(x - X, y - Y, z - Z) || 1; p.setXYZ(i, X + (x - X) / l * r, Y + (y - Y) / l * r, Z + (z - Z) / l * r); } g.computeVertexNormals(); return g; }
/* a flat strap w wide through these points; along: its width lies along the arm instead of across the body */
function band(b, pts, w, c, along = false) { const C = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), n = 22, P = [], I = []; for (let i = 0; i <= n; i++) { const q = C.getPoint(i / n); for (const s of [-1, 1]) P.push(q.x + (along ? 0 : s * w / 2), q.y, q.z + (along ? s * w / 2 : 0)); if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k, k - 1, k + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); b.add(g, c); }
function part(k) {
  if (G[k]) return G[k]; const b = kit(), W = 0xffffff, D = 0xb8b8b8, dome = (r, y, sy = 1, a = Math.PI * .5) => b.add(new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, a).scale(1, sy, 1.06).translate(0, y, 0), W);
  if (k === 'cap') { dome(.124, .035, .86); b.add(new THREE.CylinderGeometry(.1, .1, .012, 14, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 1.15).translate(0, .04, .095), D); }
  else if (k === 'beanie') { dome(.127, .02, 1.05); b.add(new THREE.CylinderGeometry(.13, .13, .045, 16, 1, true).translate(0, .03, 0), D); }
  else if (k === 'sunhat') { dome(.122, .045, .8); b.add(new THREE.CylinderGeometry(.24, .25, .014, 20).translate(0, .05, 0), W); b.add(new THREE.CylinderGeometry(.126, .126, .03, 16, 1, true).translate(0, .065, 0), 0x6b5138); }
  else if (k === 'wrap') { dome(.13, .02, 1.12); b.add(new THREE.SphereGeometry(.06, 10, 7).translate(0, .1, -.1), D); }
  else if (k === 'pack') { const g = soft(.29, .43, .16, .06).translate(0, .06, -.2), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > .1 && p.getZ(i) < -.2) p.setZ(i, p.getZ(i) + (p.getY(i) - .1) * .22); g.computeVertexNormals(); b.add(g, W); b.add(soft(.22, .18, .07, .03).translate(0, -.03, -.285), D); b.add(soft(.2, .02, .012, .005).translate(0, .03, -.318), 0x55585c); b.add(new THREE.TorusGeometry(.03, .007, 5, 10, Math.PI).translate(0, .265, -.17), D);
    for (const s of [-1, 1]) band(b, [[.09, .22, -.15], [.092, .305, -.1], [.095, .33, -.02], [.1, .322, .05], [.108, .26, .13], [.118, .14, .178], [.14, .02, .165], [.175, -.07, .08], [.165, -.09, -.03], [.12, -.1, -.13]].map(([x, y, z]) => [x * s, y, z]), .048, D); }
  else if (k === 'sling') { b.add(soft(.1, .22, .3, .04).translate(.21, -.2, .03), W); b.add(soft(.03, .13, .29, .012).translate(.262, -.15, .03), D); band(b, [[.21, -.1, .12], [.15, .0, .175], [.05, .13, .185], [-.04, .24, .15], [-.09, .325, .04], [-.085, .32, -.05], [-.02, .22, -.125], [.08, .08, -.14], [.17, -.04, -.12], [.21, -.1, -.06]], .042, D); }
  else if(k==='duffel'){
    // Substantial rounded travel holdall with side gussets, webbing, twin grab handles and zip.
    const cx=.25,cy=-.23,cz=.09;
    b.add(soft(.16,.24,.37,.065).translate(cx,cy,cz),W);
    for(const z of [-.12,.12]){
      b.add(soft(.175,.246,.027,.013).translate(cx,cy,cz+z),D);
      band(b,[[cx-.055,cy+.09,cz+z],[cx-.025,cy+.19,cz+z],[cx+.048,cy+.19,cz+z],[cx+.065,cy+.09,cz+z]],.023,0x666666,true);
    }
    b.add(soft(.012,.012,.26,.005).translate(cx,cy+.122,cz),0x777777);
    b.add(soft(.03,.013,.04,.004).translate(cx,cy+.133,cz+.06),0xd0d0d0);
    b.add(soft(.025,.14,.215,.012).translate(cx+.084,cy-.015,cz),D);
    band(b,[[.21,-.1,.18],[.14,0,.175],[.05,.13,.185],[-.04,.24,.15],[-.09,.325,.04],[-.085,.32,-.05],[-.02,.22,-.125],[.08,.08,-.14],[.17,-.04,-.12],[.21,-.10,-.07]],.05,D);
  }
  else if (k === 'tote') { const g = soft(.09, .34, .32, .03), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = (.17 - p.getY(i)) / .34; p.setX(i, p.getX(i) * (.45 + t * .85)); p.setZ(i, p.getZ(i) * (1 - t * .1)); } g.computeVertexNormals(); b.add(g.translate(0, -.33, .02), W); for (const x of [-.018, .018]) band(b, [[x, -.17, .1], [x * .5, -.06, .06], [0, -.015, .02], [x * .5, -.06, -.02], [x, -.17, -.06]], .022, D, true); }
  else if (k === 'medic') { b.add(new THREE.CylinderGeometry(.205, .215, .4, 16, 1, true).scale(1, 1, .74).translate(0, .1, 0), 0xc9dc3a); for (const y of [.02, .14]) b.add(new THREE.CylinderGeometry(.212, .214, .045, 16, 1, true).scale(1, 1, .75).translate(0, y, 0), 0xe9ecee); b.add(new THREE.CylinderGeometry(.213, .215, .1, 16, 1, true).scale(1, 1, .752).translate(0, .22, 0), 0x1f6b5a); }
  else if (k === 'vest') { b.add(new THREE.CylinderGeometry(.205, .215, .4, 16, 1, true).scale(1, 1, .74).translate(0, .1, 0), 0xe8701c); b.add(new THREE.CylinderGeometry(.212, .214, .05, 16, 1, true).scale(1, 1, .75).translate(0, .05, 0), 0xe9ecd8); }
  else if (k === 'blanket') { b.add(new THREE.CylinderGeometry(.13, .3, .62, 18, 3, true, .35, Math.PI * 2 - .7).scale(1.12, 1, .86).translate(0, .04, -.02), W); b.add(new THREE.CylinderGeometry(.262, .272, .05, 18, 1, true, .35, Math.PI * 2 - .7).scale(1.12, 1, .87).translate(0, -.1, -.02), 0x8c8c8c); }
  return G[k] = b.done();
}
/* hang it on a rigged body. Nothing is hung twice; the meshes go with the body. */
export function dress(ac, L) {
  const c = ac.character; if (!c?.headG || c.dressed) return; c.dressed = true; if (ac.root) { ac.root.scale.setScalar(L.tall); ac.scaleVis = L.tall; }
  const put = (to, k, col, keep) => { if (keep) { let g = to.children.find(n => n.name === 'carried'); if (!g) { g = new THREE.Group(); g.name = 'carried'; g.userData.equipment = true; to.add(g); } to = g; } const m = new THREE.Mesh(part(k), tinted(col)); m.castShadow = true; m.userData.shared = true; m.name = 'worn ' + k; to.add(m); return m; }, col = i => TINT[Math.floor(L.hue * 97 + i) % TINT.length];
  if (L.hat) put(c.headG, L.hat, L.hatCol ? new THREE.Color(L.hatCol).getHex() : col(0)); if (L.vest) put(c.chest, L.vest === 'medic' ? 'medic' : 'vest', 0xffffff); if (L.blanket) put(c.chest, 'blanket', RUG[Math.floor(L.hue * 41) % RUG.length]); else if (L.bag === 'tote') put(c.armL.end, 'tote', col(3), true); else if (L.bag) put(c.chest, L.bag, col(3), true); void mat;
}

/* where somebody has made a place to sleep: cardboard, a roll of bedding, a crate, sometimes a trolley. One mesh for all of it. */
export function campShape() {
  if (G.camp) return G.camp; const b = kit(), CARD = 0xb08a5a; b.box(0, .02, 0, 1.9, .03, .85, CARD, 0, .04); b.box(.1, .1, .02, 1.6, .13, .62, 0x5c6470, 0, .02); b.box(-.72, .2, 0, .34, .14, .5, 0x8a7360); b.box(.35, .19, .05, .8, .08, .66, 0x7c4a3a, 0, .1); b.box(0, .42, -.62, 1.9, .82, .04, CARD, -.16); b.box(1.28, .16, -.2, .42, .32, .36, 0x4d5a4a);
  for (const s of [-1, 1]) { b.box(-1.55 + s * .25, .62, -.1, .02, .42, .8, 0x9aa0a4); for (const z of [-.42, .24]) b.cyl(-1.55 + s * .22, .07, z, .06, .03, 0x26282b, Math.PI / 2); } for (const z of [-.5, .3]) b.box(-1.55, .62, z, .5, .42, .02, 0x9aa0a4); b.box(-1.55, .42, -.1, .5, .02, .8, 0x9aa0a4); b.box(-1.55, .68, -.1, .42, .36, .62, 0x3f5d6b); b.box(-1.5, .92, 0, .34, .2, .4, 0x7a6a50);
  return G.camp = b.done();
}
/* people who live outside, and what they say. Kind, dry, and they see everything. */
export const ROUGH = ['Twenty years I fixed lifts. Everything goes down eventually.', 'You have a good face. Tired, but good.', 'The library lets me read until five. After that I read people.', 'Cold one tonight. The wind comes round that corner like it pays rent.', 'I know every car on this street and which ones lie about it.', 'My daughter is in Gqeberha. She thinks I am still at the depot.'];
export const NAMES = ['Oom Frans', 'Bra Joe', 'Sis Dolly', 'Mister Abrahams', 'Uncle Vuyo', 'Auntie Grace', 'Ntate Sam', 'Tannie Bets'];

/* The inventory's existing sling on the basic procedural chest. Shared native
   geometry/material, never disposed by the temporary wearer. A real fitted
   Character Builder bag replaces it once the skinned model arrives. */
export function makeCarrySling(chest,style='crossbody') {
  const g=new THREE.Group();g.name='mz-carried-bag';g.userData.equipment=true;const m=new THREE.Mesh(part(style==='duffel'?'duffel':'sling'),tinted(style==='duffel'?0x34434b:0x3c3028));
  m.name=style==='duffel'?'worn duffel':'worn sling';m.castShadow=m.receiveShadow=true;m.userData.shared=true;g.add(m);chest.add(g);return g;
}
