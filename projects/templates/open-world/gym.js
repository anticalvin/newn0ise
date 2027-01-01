// Fight gyms: an open-sided shed with a ring, a heavy bag, a pull-up bar and a treadmill. You train with small timing games, and fight the ladder for money. The numbers are in body.js.
// The gyms are designed places on real streets; every name is made up.
import * as THREE from 'three';
import { kit, sign } from './stalls.js';
import { STRIKES } from '../../../src/core/moves.js';
import { Cage, round } from './cage.js';
import { same } from './faces.js';
import { zest } from './mood.js';
import { newBout, canPlay, usePoint, sample, bell, advance, totals, decision, newTraining, scoreTraining, grade, FORMAT } from './gym-session.js';
import { RECORD, beat, card4, catchPad, padPay, mend, hunger, WORK, LADDER, card, clean, eat, health, mark, pass, power, press, run, settle, shape, speed, stride, train, word } from './body.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), clamp = THREE.MathUtils.clamp, num = n => Math.round(n).toLocaleString('en-ZA');
export const HALF = [7, 5], RING = { x: -3.1, z: -.5, r: 2.9 }, NAMES = ['Ironside Boxing', 'Khaya Fight Club', 'Southpaw Shed', 'Tenth Round Gym'];
/* stations in the gym's own metres: where you stand, which way you face, how close you must be */
export const SPOTS = { bag: { x: 2.4, z: -1.75, yaw: Math.PI }, bar: { x: 5.4, z: -2.6, yaw: 0 }, mill: { x: 5.2, z: 1.5, yaw: Math.PI / 2 }, trainer: { x: 1.0, z: 2.5, yaw: 0 }, pads: { x: RING.x, z: RING.z + .62, yaw: Math.PI } };
const PUPILS = ['Lwazi', 'Caitlin', 'Junior', 'Ayanda'];
const BAG = [2.4, 3.3, -2.75], BAR_Y = 2.5, ROPES = [.55, .95, 1.32];
/* what is solid: [middle x, middle z, half width, half depth, half height, middle height] */
export const SOLID = [[0, -4.85, 7, .12, .55, .55], ...[[-6.8, 4.8], [6.8, 4.8], [0, 4.8], [-6.8, -4.7], [6.8, -4.7]].map(([x, z]) => [x, z, .1, .1, 2, 2]), ...[[-1, 0], [1, 0], [0, -1], [0, 1]].map(([a, b]) => [RING.x + a * 3, RING.z + b * 3, a ? .05 : 3, a ? 3 : .05, .67, .67]), [2.4, -2.75, .24, .24, .6, 1.5], [4.55, -2.75, .06, .06, 1.4, 1.4], [6.25, -2.75, .06, .06, 1.4, 1.4], [5.75, 1.5, .1, .4, .7, .7], [3.0, 3.7, .75, .28, .25, .25], [5.6, -4.45, 1.1, .25, .5, .5]];
let _geo; export function gymGeo() {
  if (_geo) return _geo; const k = kit(), steel = 0x4a5158, [W, D] = HALF, R = RING, red = 0x8f342c, bone = 0xe4ddcb, dark = 0x24282c;
  k.box(0, -.75, 0, W * 2, 1.5, D * 2, 0x8b8880); k.box(0, .004, 0, W * 2 - .1, .012, D * 2 - .1, 0x6e6d69); k.box(0, -.12, D + .28, W * 2, .16, .56, 0x7f7c75);   // the slab, and a step along the open side
  for (const [x, z] of [[-6.8, 4.8], [0, 4.8], [6.8, 4.8], [-6.8, -4.7], [6.8, -4.7]]) { k.box(x, 2.05, z, .16, 4.1, .16, steel); k.box(x, .05, z, .34, .06, .34, dark); }
  k.box(0, .55, -4.85, W * 2, 1.1, .16, 0x9d5a45); for (let y = 0; y < 5; y++) k.box(0, .12 + y * .21, -4.765, W * 2, .012, .006, 0x7c4435); k.box(0, 1.12, -4.85, W * 2 + .1, .1, .24, 0xb9b3a5); for (const z of [-4.7, 0, 4.8]) k.box(0, 4.05, z, W * 2, .16, .12, steel); for (const x of [-6.8, 0, 6.8]) k.box(x, 4.02, .05, .12, .16, 9.6, steel);
  for (let i = 0; i < 31; i++) k.box(-7.25 + i * .483, 4.2 + (i % 2) * .025, .1, .49, .04, 11, i % 2 ? 0xa3a8a6 : 0x8f9492);
  // the ring: a canvas on the slab, padded corners, three ropes, a gap you step through
  k.box(R.x, .03, R.z, 6.3, .05, 6.3, dark); k.box(R.x, .058, R.z, 5.9, .02, 5.9, 0xbfb8a6); k.box(R.x, .07, R.z, 1.7, .006, 1.7, red, 0, Math.PI / 4); k.box(R.x, .0745, R.z, 1.5, .006, 1.5, 0xbfb8a6, 0, Math.PI / 4);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = R.x + a * 3, z = R.z + b * 3; k.cyl(x, .8, z, .06, 1.6, dark, 0, 12); k.box(x - a * .1, .95, z - b * .1, .2, 1, .2, a * b > 0 ? red : 0x2c4766, 0, Math.PI / 4); }
  for (const [i, y] of ROPES.entries()) { const c = [red, bone, 0x2c4766][i]; for (const s of [-1, 1]) { k.box(R.x, y, R.z + s * 3, 5.8, .035, .035, c); k.box(R.x + s * 3, y, R.z, .035, .035, 5.8, c); } }
  k.box(R.x, 3.9, R.z, 2.6, .07, .3, 0xf5f0e0);
  // bag beam, pull-up frame, treadmill, weights, bench, mirror and lockers
  k.box(BAG[0], 3.98, -2.75, .12, .12, 4, steel); k.box(2.4, .02, -2.1, 2.2, .02, 2.4, dark); for (const x of [4.55, 6.25]) { k.box(x, 1.4, -2.75, .09, 2.8, .09, dark); k.box(x, .05, -2.75, .12, .08, 1.4, dark); } k.cyl(5.4, BAR_Y, -2.75, .022, 1.7, 0xb9bcbd, Math.PI / 2, 10); k.box(5.4, 2.78, -2.75, 1.8, .07, .07, dark);
  k.box(4.85, .14, 1.5, 2, .18, .82, dark); k.box(4.75, .236, 1.5, 1.7, .014, .56, 0x3b4043); for (const z of [1.12, 1.88]) { k.box(5.75, .75, z, .07, 1.25, .06, steel); k.box(5.35, 1.02, z, .8, .05, .05, steel); } k.box(5.78, 1.38, 1.5, .1, .3, .72, dark, 0, 0); k.box(5.725, 1.4, 1.5, .012, .18, .4, 0x9db4ae);
  k.box(5.6, .3, -4.45, 2.2, .06, .4, steel); k.box(5.6, .8, -4.45, 2.2, .06, .4, steel); for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const x = 4.72 + i * .35, y = .4 + r * .5, q = .055 + i * .008; for (const s of [-1, 1]) k.cyl(x + s * .085, y, -4.45, q, .07, dark, Math.PI / 2, 10); k.cyl(x, y, -4.45, .016, .16, 0xb9bcbd, Math.PI / 2, 6); }
  k.box(3.0, .44, 3.7, 1.5, .07, .4, red); for (const x of [2.4, 3.6]) k.box(x, .21, 3.7, .07, .4, .34, dark);
  for (const [x, c] of [[-5.6, red], [-4.9, bone], [-4.2, 0x2c4766], [-3.5, red], [-2.8, bone], [-2.1, 0x2c4766], [-1.4, red], [-.7, bone]]) k.box(x, 3.7, -4.68, .5, .56, .02, c);
  return _geo = k.done();
}
// the bag hangs from chest to hip: .9 to 2.1 m off the floor, the same as what stops you (SOLID)
let _bag; const bagGeo = () => { if (_bag) return _bag; const k = kit(); k.cyl(0, -1.85, 0, .19, 1.15, 0x7a2d26, 0, 18); k.cyl(0, -1.27, 0, .195, .06, 0x24282c, 0, 18); k.cyl(0, -1.85, 0, .193, .05, 0xe4ddcb, 0, 18); k.cyl(0, -2.42, 0, .17, .04, 0x24282c, 0, 18); for (const a of [0, 2.1, 4.2]) k.box(Math.sin(a) * .08, -.63, Math.cos(a) * .08, .014, 1.26, .014, 0xb9bcbd, 0, a); return _bag = k.done(); };
const STATION_ART=new Map(), stationGeo=new THREE.PlaneGeometry(1,1);
function stationArt(name,bg='#263333'){const key=bg+name;if(!STATION_ART.has(key))STATION_ART.set(key,new THREE.MeshStandardMaterial({map:sign(name,bg,'#d9e9df',256,64,'700 28px'),roughness:.9,polygonOffset:true,polygonOffsetFactor:-1}));return STATION_ART.get(key);}
function decorate(g,s){
  const palettes=['#382729','#233c42','#3b4933','#524034'],bg=palettes[Math.max(0,NAMES.indexOf(s.name))%palettes.length];
  const board=(name,x,y,width)=>{const m=new THREE.Mesh(stationGeo,stationArt(name,bg));m.scale.set(width,.42,1);m.position.set(x,y,-4.748);g.add(m);};
  board('01  /  BAG',2.4,2.53,1.75);board('02  /  STRENGTH',5.45,3.05,2.35);
  board('ROUND CLUB',RING.x,2.55,3.1);
  const paint=(name,x,z,width)=>{const m=new THREE.Mesh(stationGeo,stationArt(name,bg));m.rotation.x=-Math.PI/2;m.position.set(x,.024,z);m.scale.set(width,.32,1);g.add(m);};
  paint('TRAIN',2.4,-.9,1.45);paint('RUN',5.05,.82,1.35);paint('COACH',.95,3.18,1.55);
}
export function gymMesh(s, mat) {
  const g = new THREE.Group(), b = new THREE.Mesh(gymGeo(), mat); b.castShadow = b.receiveShadow = true; const bag = s.bag = new THREE.Group(); bag.position.set(...BAG); bag.position.y = 3.9; const m = new THREE.Mesh(bagGeo(), mat); m.position.y = -.55; m.castShadow = true; bag.add(m);
  const map = sign(s.name.toUpperCase(), '#24282c', '#efe6d2', 512, 64, '700 38px'), board = new THREE.Mesh(new THREE.PlaneGeometry(6, .75), new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .12, roughness: .7 })); board.position.set(0, 3.72, 4.95); s.board = board; const tube = new THREE.Mesh(new THREE.BoxGeometry(2.4, .05, .2), new THREE.MeshBasicMaterial({ color: 0xfff1d2 })); tube.position.set(RING.x, 3.86, RING.z); g.add(b, bag, board, tube); decorate(g,s); return g;
}
/* from the gym's own metres to the region's */
export const at = (s, x, z) => { const c = Math.cos(s.yaw), q = Math.sin(s.yaw); return { x: s.x + c * x + q * z, z: s.z - q * x + c * z }; };
export const local = (s, x, z) => { const c = Math.cos(s.yaw), q = Math.sin(s.yaw), a = x - s.x, b = z - s.z; return [a * c - b * q, a * q + b * c]; };

export const CSS = `#za-shell .z-gym{position:absolute;left:50%;bottom:calc(92px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(440px,86vw);padding:16px 20px 18px;border-radius:24px;pointer-events:none;text-align:center}#za-shell .z-gym b{display:block;font:700 19px/1.2 var(--f-ui,system-ui);letter-spacing:-.02em}#za-shell .z-gym small{opacity:.72;font-size:13.5px}#za-shell .z-gym .t{position:relative;height:14px;border-radius:9px;background:#ffffff24;margin:14px 0 10px;overflow:hidden}#za-shell .z-gym .t i{position:absolute;top:0;bottom:0;background:#ffffff70;border-radius:9px}#za-shell .z-gym .t u{position:absolute;top:0;bottom:0;background:#fff;border-radius:9px}#za-shell .z-gym .t s{position:absolute;top:-2px;bottom:-2px;width:4px;margin-left:-2px;border-radius:3px;background:#fff;box-shadow:0 0 0 2px #0009}#za-shell .z-gym.hit{transform:translateX(-50%) scale(1.025)}
#za-shell .z-bout{position:absolute;left:50%;top:calc(96px + env(safe-area-inset-top));transform:translateX(-50%);width:min(620px,74vw);display:grid;grid-template-columns:1fr auto 1fr;gap:16px;align-items:center;font:650 15px/1.2 var(--f-ui,system-ui);text-shadow:0 1px 8px #000a}#za-shell .z-bout i{display:block;height:9px;border-radius:9px;background:#ffffff33;overflow:hidden;margin-top:6px}#za-shell .z-bout s{display:block;height:100%;background:#fff;border-radius:9px;transition:width .18s}#za-shell .z-bout div:last-child{text-align:right}#za-shell .z-bout div:last-child s{margin-left:auto}#za-shell .z-bout em{font:700 24px/1 var(--f-ui,system-ui);font-style:normal;font-variant-numeric:tabular-nums}
#za-shell .z-bout{width:min(660px,90vw);background:linear-gradient(135deg,#101924ed,#101514e6);color:#eaf2e7;padding:12px 16px;border:1px solid #ffffff28;border-radius:15px;gap:10px;pointer-events:none}
#za-shell .z-bout .z-bout-side{min-width:0;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:750;letter-spacing:.025em}
#za-shell .z-bout .z-bout-side:nth-child(3){text-align:right}#za-shell .z-bout .z-bout-side:nth-child(3) s{margin-left:auto;background:#e4a0a0}
#za-shell .z-bout .z-bout-clock{text-align:center;min-width:82px}
#za-shell .z-bout small{font:600 10px/1.25 var(--f-ui,system-ui);letter-spacing:.11em;opacity:.85}
#za-shell .z-bout .z-bout-clock small{display:block}#za-shell .z-bout .z-bout-clock em{display:block;padding:3px 0}
#za-shell .z-bout .z-bout-energy{height:5px;margin:3px 0 0}#za-shell .z-bout .z-bout-energy s{background:#7fddcc}#za-shell .z-bout .z-bout-energy.low s{background:#e6ba73}
#za-shell .z-bout div.z-bout-card:last-child{grid-column:1/-1;text-align:center;padding-top:7px;border-top:1px solid #ffffff22;font:600 10px/1.3 var(--f-ui,system-ui);letter-spacing:.06em;white-space:normal}
#za-shell .z-gym-record{display:flex;justify-content:space-between;gap:6px;padding-top:8px;color:#d0e8dd;font-size:10px;letter-spacing:.08em;border-top:1px solid #ffffff20}
@media(max-width:560px){#za-shell .z-bout{top:calc(70px + env(safe-area-inset-top));padding:9px 10px;gap:7px;font-size:12px}#za-shell .z-bout-clock em{font-size:20px}#za-shell .z-bout small{font-size:9px}}`;

export class Gyms {
  constructor(life) { this.l = life; this.w = life.w; this.job = null; this.bout = null; this.t = 0; this.ropes = new Cage(this.w); addEventListener('keydown', e => this.key(e), true); addEventListener('pointerdown', e => { if (this.job && e.button === 0 && e.target?.tagName === 'CANVAS') { e.stopImmediatePropagation(); this.tap('j'); } }, true); }
  get me() { const m = this.l.daily.me; return m.body && m.body === this.b ? this.b : (this.b = m.body = clean(m.body)); }
  /* ---- the body ---- */
  apply() { const P = this.w.a.player; if (!P) return; const b = this.me, full = !P.maxHp || P.hp >= P.maxHp - 1; this.was ||= { hp: P.maxHp, power: P.power }; P.power = power(b); P.maxHp = health(b); if (full || P.hp > P.maxHp) P.hp = P.maxHp; }
  leave() { this.stop(true); this.drop(); this.told=undefined; const P = this.w.a.player; if (P && this.was) { P.maxHp = this.was.hp; P.power = this.was.power; P.hp = Math.min(P.hp, P.maxHp); this.was = null; } }
  ate(name, hp, drink) { eat(this.me, hp, drink); this.apply(); }
  rested(h) { pass(this.me, h, true); this.apply(); }
  /* your shape follows, a little at a time: a new body is only built when the change would show */
  reshape(force) { const s = shape(this.me), T = this.w.a.bchars?.userT, L = T?.look; if (!L || this.w.a.bchars.building || this.shaping) return false; const base = this.l.daily.me.shape0 ||= { muscle: L.muscle ?? .5, weight: L.weight ?? .5 }, c = shape(clean(null)), want = { muscle: clamp(base.muscle + s.muscle - c.muscle, 0, 1), weight: clamp(base.weight + s.weight - c.weight, 0, 1) }; if (!force && Math.abs(want.muscle - L.muscle) < .05 && Math.abs(want.weight - L.weight) < .05) return false; this.shaping = true; this.l.daily.shape(want).finally(() => { this.shaping = false; }); return true; }
  page(row) { const b = this.me; return '<h4>Your body</h4>' + row(word(b), `${b.wins} won, ${b.losses} lost at the gym`, Math.round(speed(b) * 100) + '% pace') + row('Strength', 'Heavy bag and pull-ups', Math.round(b.muscle) + ' of 100') + row('Stamina', 'Treadmill, and running anywhere', Math.round(b.wind) + ' of 100') + row('Weight', 'Food you do not burn off stays on', Math.round(b.fat) + ' of 100') + row('Food', 'It runs down all day. Fed, you heal by yourself', Math.round(b.food) + ' of 100') + row('Energy', 'Eating, time and sleep bring it back', Math.round(b.energy) + ' of 100') + row('Training record', b.sets + ' recorded sets · personal bests', 'Bag '+b.bestBag+'% · Bar '+b.bestBar+'% · Mill '+b.bestMill+'% · Pads '+b.bestPads+'%') + row('Nearest gym', 'Show the way', '', 'life:gymway'); }
  /* ---- what is in reach ---- */
  aim() { const w = this.w, me = w.walker; if (this.job || this.bout) return { none: true }; const s = this.l.stalls.near(me.x, me.z, 3, 'gym'); if (!s?.mesh) return null; const [x, z] = local(s, me.x, me.z); if (Math.abs(x) > HALF[0] || Math.abs(z) > HALF[1] + .6) return null; let best = null, bd = 1.35; for (const [id, p] of Object.entries(SPOTS)) { if (id === 'pads') continue; const d = Math.hypot(p.x - x, p.z - z) - (id === 'trainer' ? .7 : 0); if (d < bd) { bd = d; best = id; } } if (!best) return null; return { kind: 'gym', id: best, s, text: best === 'trainer' ? 'Talk to the trainer' : WORK[best].name }; }
  use(t) { if (t.id === 'trainer') return this.talk(t.s); this.start(t.s, t.id); }
  talk(s) { const b = this.me, l = card(b); this.at = s; this.cards = l; this.w.shell.talk('Trainer', s.name, b.rank >= LADDER.length ? 'You have beaten everyone I know. Go again for the money, or rest your hands.' : b.energy < 25 ? 'You look finished. Eat something and sleep. The ring will be here tomorrow.' : `${l[0].name} is next. ${l[0].line} Three 40-second rounds, a brief corner break, knockout or scorecard. Hands only, winner takes the purse.`, [...l.map((f, i) => ['life:bout:' + i, (f.again ? 'Beat ' + f.name + ' again' : 'Fight ' + f.name), `R ${num(f.fee)} in, R ${num(f.purse)} to win`]), ['life:work:pads', 'Hold the pads for a fighter', 'Paid by the set'], ['close', 'Not today']], word(b)); }
  /* ---- training ---- */
  start(s, id) {
    const w = this.w, b = this.me, W = WORK[id], p = SPOTS[id]; if (!W || !p || !s?.mesh || this.job || this.bout) return; if (b.energy < W.cost) return w.say('Too tired for that. Eat, or come back after some sleep', 3200); w.brawl.holster(); const o = at(s, p.x, p.z), me = w.walker; Object.assign(me, { x: o.x, z: o.z, vx: 0, vz: 0, speed: 0, yaw: s.yaw + p.yaw }); me.y = s.y + (id === 'mill' ? .245 : .012);
    const m0 = id === 'pads' ? this.pupil(s) : null; if (m0) this.mitts(true); this.job = { mate: m0, s, id, W, rep: 0, sum: 0, t: 0, zone: .5, half: .13, period: id === 'bag' ? 1.5 : 1.9, last: null, lastT: 0, act: null, actT: 0, y0: me.y, lift: 0, want: 0, side: 1, record: newTraining() }; w.a.cam.yaw = s.yaw + (id === 'bag' ? .75 : id === 'bar' ? .45 : -.5); w.a.input.keys.clear(); this.pane(); w.a.fx?.play?.('click', .6);
  }
  key(e) { const k = e.key.toLowerCase(); if (!this.job || e.ctrlKey || e.metaKey || e.altKey) return; if (/^(m|l|q|;|tab)$/.test(k)) { e.preventDefault(); e.stopImmediatePropagation(); return; } if (!/^(j|e| |a|d|arrowleft|arrowright|escape|enter|w|s|f|b|k|y|[1-9])$/.test(k)) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (k === 'escape' || k === 'f') return this.stop(); this.tap(k); }
  tap(k) {
    const J = this.job; if (!J || J.done) return; let q = 0; if (J.id === 'mill') { const foot = /^(a|arrowleft)$/.test(k) ? 'a' : /^(d|arrowright)$/.test(k) ? 'd' : null; if (!foot) return; q = J.last ? stride(J.last, foot, J.t - J.lastT, .36) : .6; if (foot === J.last) q = 0; J.last = foot; J.lastT = J.t; } else if (J.id === 'pads') { const side = /^(a|arrowleft)$/.test(k) ? 'a' : /^(d|arrowright)$/.test(k) ? 'd' : null; if (!side || !J.next || J.next.got !== undefined) return; q = J.next.got = catchPad(side, J.next.side, J.next.at - J.t); J.up = side; J.upT = .3; J.sum += q; J.q = q; scoreTraining(J.record,q); J.flash = .16; this.w.a.hap?.(); return; } else { if (!/^(j|e| |enter)$/.test(k) || J.t < .25 || J.cool > 0) return; q = press(mark(J.t, J.period), J.zone, J.half); J.cool = .3; }
    J.rep++; J.sum += q; J.q = q; scoreTraining(J.record,q); J.flash = .16; this.w.a.hap?.();
    if (J.id === 'bag') { const n = q === 1 ? (J.side > 0 ? 'hook' : 'overhand') : q ? (J.side > 0 ? 'jab' : 'cross') : 'jab', M = STRIKES[n]; J.side = -J.side; J.act = M; J.actT = 0; J.hit = false; J.zone = .25 + Math.random() * .5; } else if (J.id === 'bar') { J.want = q ? 1 : .35; J.zone = .3 + Math.random() * .55; }
    if (J.rep >= J.W.reps) { J.done = .8; }
  }
  /* a punch or a kick at the heavy bag, whenever you like: it swings away from you, and it costs nothing */
  strike(p, power = 1) {
    if(this.job||this.bout)return false; if(this.w.home?.trainingBagStrike?.(p,power)){this.w.a.fx?.play?.('punch',.65);this.w.a.hap?.();return true;} const s = this.l.stalls.near(p.x, p.z, 3, 'gym'); if (!s?.bag) return false; const [x, z] = local(s, p.x, p.z), dx = BAG[0] - x, dz = BAG[2] - z, d = Math.hypot(dx, dz) || 1; if (d > 1.75) return false; const f = p.yaw - s.yaw, fx = Math.sin(f), fz = Math.cos(f); if ((dx * fx + dz * fz) / d < .55) return false;
    if (this.bagS !== s) { this.bagS = s; this.sw = null; } const S = this.sw ||= { a: 0, v: 0 }, k = Math.min(1.7, .95 * power); S.v = Math.max(-4, Math.min(4, S.v - fz * k)); S.w = Math.max(-4, Math.min(4, (S.w || 0) + fx * k)); this.w.a.fx?.play?.(power > 1.3 ? 'heavy' : 'punch', .9); this.w.a.hap?.(); return true;
  }
  /* the pads on your hands */
  mitts(on) { const ch = this.w.a.player.character; for (const m of this.pads || []) m.removeFromParent(); this.pads = []; if (!on) return; this.mitt ||= [new THREE.CylinderGeometry(.125, .135, .06, 18), new THREE.MeshStandardMaterial({ color: 0x8f342c, roughness: .55 })]; for (const a of [ch.armL, ch.armR]) { const m = new THREE.Mesh(...this.mitt); m.position.copy(a.end.position).add(this.off ||= new THREE.Vector3(0, -.08, .05)); m.castShadow = true; a.lo.add(m); this.pads.push(m); } }
  /* the one you train: always the same person in the same gym */
  pupil(s) {
    const w = this.w, i = Math.floor((s.seed || .3) * 977) % PUPILS.length, o = at(s, RING.x, RING.z - .62), ac = w.a.combat.add('brawler', o.x - w.origin.x, o.z - w.origin.z, s.yaw, { y: s.y + .07, hp: 200, power: .01, palette: { jacket: [0x2c4766, 0x8f342c, 0x4c5a3a, 0xb08a55][i], pants: 0x1e2024 } });
    ac.brain = null; ac.noRespawn = ac.metOnce = true; ac.team = w.a.player.team; ac.name = PUPILS[i]; this.l.floor(ac); return { ac, name: PUPILS[i] };
  }
  get coach() { const m = this.l.daily.me; return m.coach ||= { sets: 0, good: 0, avg: 0 }; }
  stop(quiet) {
    const J = this.job; if (!J) return; this.job = null; if (J.mate) { this.mitts(false); const ac = J.mate.ac, w = this.w; setTimeout(() => w.a.combat.remove(ac), 2500); } const w = this.w, b = this.me; this.el?.remove(); this.el = null; const o = at(J.s, SPOTS[J.id].x, SPOTS[J.id].z + (J.id === 'mill' ? 1.1 : .5)); Object.assign(w.walker, { x: o.x, z: o.z, y: J.s.y + .012, vx: 0, vz: 0, vy: 0, speed: 0 }); if (quiet || J.rep < 3) return; const score = J.sum / J.W.reps, previous = b[RECORD[J.id]] || 0, r = train(b, J.id, score); J.summary = `Grade ${grade(score)} · ${Math.round(score*100)}% · Best streak ${J.record.best}` + (b[RECORD[J.id]] > previous ? ' · New personal best' : ''); this.apply(); this.l.save(); this.reshape(); if (J.id === 'pads') return this.paid(J, score);
    if (r) { const l = [['strength', r.muscle], ['stamina', r.wind], ['weight', r.fat]].filter(q => Math.abs(q[1]) >= .1).map(([n, v]) => (v > 0 ? '+' : '−') + Math.abs(v).toFixed(1) + ' ' + n); w.shell.card(score > .8 ? 'Clean set' : score > .45 ? 'Good work' : 'Sloppy, but done', (l.join(', ') || 'Nothing gained this time') + ' · ' + J.summary, true); w.a.fx?.play?.('pickup', .7); }
  }
  paid(J, score) {
    const w = this.w, C = this.coach, lvl = Math.min(5, Math.floor(C.good / 4)), pay = J.rep >= J.W.reps ? padPay(score, lvl) : Math.round(padPay(score, lvl) * J.rep / J.W.reps / 5) * 5; C.sets++; if (J.rep >= J.W.reps && score > .6) { C.good++; C.avg += (score - C.avg) / Math.min(8, C.good); const m = card4(C.good, C.avg, Math.random(), lvl); if (m) { this.l.pay(pay + (m.won ? m.cut : 0)); w.shell.card(J.mate.name + (m.won ? ' won on Friday' : ' lost on points'), m.won ? 'Your cut is R ' + m.cut + ', and R ' + pay + ' for today' : 'R ' + pay + ' for today. Back to the pads', true); this.l.mood?.shift(m.won ? 8 : -2, m.won ? 1 : 0, m.won ? 'Your fighter won' : 'Your fighter lost'); return this.l.save(); } }
    this.l.pay(pay); w.shell.card(score > .8 ? 'Sharp pads' : score > .45 ? 'Good round' : 'Ragged, but done', 'R ' + pay + ' · ' + J.summary + ' · ' + J.mate.name + ' has trained ' + C.good + ' good ' + (C.good === 1 ? 'set' : 'sets') + ' with you', true); this.l.save();
  }
  pane() { const J = this.job; this.el?.remove(); const el = this.el = document.createElement('div'); el.className = 'z-gym z-glass'; el.setAttribute('role', 'status'); el.innerHTML = `<b>${esc(J.W.name)}</b><small data-gym-hint></small><div class="t">${J.id === 'mill' ? '<u style="left:0"></u>' : '<i></i><s></s>'}</div><small data-n></small><div class="z-gym-record"><span data-streak></span><span data-grade></span></div>`; this.w.shell.el.append(el); this.hint(); this.els = { i: el.querySelector('i'), s: el.querySelector('s'), u: el.querySelector('u'), n: el.querySelector('[data-n]'), streak: el.querySelector('[data-streak]'), grade: el.querySelector('[data-grade]') }; }
  hint(){if(!this.job||!this.el)return;const L=this.w.a.input.geoLabels(), p=this.w.a.input.pad.active;this.el.querySelector('[data-gym-hint]').textContent=(this.job.id==='pads'?L.left+' or '+L.right+' as the punch lands on that side':this.job.id==='mill'?L.left+' and '+L.right+' in turn, in time with the belt':L.timing+' when the mark is in the band')+' · '+(p?L.cancel:L.secondary)+' to stop';}
  /* you are fixed to a station: the walker is not steered */
  holds() { return !!this.job || !!(this.bout && !canPlay(this.bout.sport)); }
  pace() { return speed(this.me) * this.l.haul.pace(); }
  /* what your body does there, for the street's character state (brawl.js) */
  pose() {
    const J = this.job; if (!J) return null; if (J.id === 'mill') { const v = 3.4 + 2 * (J.pace || 0); return { speed: v, vf: v, vs: 0, streetWalk: true, stance: 0, act: null, actT: 0, onGround: true, vy: 0 }; }
    if (J.id === 'pads') { const o = this.w.origin, f = (k, on) => { const p = at(J.s, SPOTS.pads.x + k * (on ? .16 : .24), SPOTS.pads.z - (on ? .42 : .3)); return { x: p.x - o.x, y: J.y0 + (on ? 1.46 : 1.3), z: p.z - o.z }; }; return { speed: 0, vf: 0, vs: 0, stance: 0, act: null, actT: 0, onGround: true, vy: 0, hands: { w: 1, R: f(1, J.up === 'd' && J.upT > 0), L: f(-1, J.up === 'a' && J.upT > 0) } }; }
    if (J.id === 'bag') return { speed: 0, vf: 0, vs: 0, streetWalk: true, stance: 1, act: J.act?.anim || null, actT: J.actT, actHold: false, onGround: true, vy: 0 };
    const o = this.w.origin, f = x => { const p = at(J.s, x, -2.75); return { x: p.x - o.x, y: J.s.y + BAR_Y + .01, z: p.z - o.z }; }; return { speed: 0, vf: 0, vs: 0, stance: 0, act: null, actT: 0, onGround: false, vy: 0, hands: { w: 1, R: f(5.4 - .3), L: f(5.4 + .3) } };
  }
  /* ---- the ring ---- */
  fight(i) {
    const w = this.w, s = this.at, f = this.cards?.[i], b = this.me, P = w.a.player; w.play.close(); if (!f || !s?.mesh || this.bout || this.job) return; if (b.energy < 20) return w.say('Too tired to fight. Eat something first', 3000); if (w.play.record.credits < f.fee) return w.shell.note('You need R ' + num(f.fee) + ' to enter'); if (f.fee) this.l.pay(-f.fee); w.brawl.holster(); this.apply(); P.hp = P.maxHp;
    const m = at(s, RING.x, RING.z + 1.4), o = at(s, RING.x, RING.z - 1.4); Object.assign(w.walker, { x: m.x, z: m.z, y: s.y + .07, vx: 0, vz: 0, speed: 0, yaw: s.yaw + Math.PI }); w.a.cam.yaw = s.yaw + .5;
    const ac = w.a.combat.add('brawler', o.x - w.origin.x, o.z - w.origin.z, s.yaw, { y: s.y + .07, hp: f.hp, power: f.power, palette: { jacket: [0x8f342c, 0x2c4766, 0x4c5a3a, 0xb08a55][f.i % 4], pants: 0x1e2024 } }); same(ac, w.wardrobe, 'fighter' + f.i, 'crew'); ac.name = f.name; ac.metOnce = ac.noRespawn = true; this.l.floor(ac); if (ac.brain) { ac.brain.skill = f.skill; ac.brain.aggro = false; } ac.target = P;
    const who = { ac, owner: 'gym', t: 0, who: { kind: 'ped', tier: 'near', foe: true, rig: ac, seed: f.i, x: o.x, z: o.z } }; this.l.foes.push(who); this.bout = { s, f, ac, who, sport: newBout(b.energy,b.wind), t: -FORMAT.countdown, landed: 0, taken: 0, hp0: P.hp, last: f.hp }; ac.sentry = () => { ac.intent.mx = ac.intent.mz = 0; ac.wantBlock = false; };
    { const m = at(s, RING.x, RING.z); this.ropes.set(round(m.x, m.z, s.yaw, RING.r - .12, RING.r - .12, s.y - .5, s.y + 3.4)); } const el = this.top = document.createElement('div'); el.className = 'z-bout'; el.setAttribute('role', 'status'); el.innerHTML = `<div class="z-bout-side">YOU<i><s data-hp-me></s></i><small>ENERGY</small><i class="z-bout-energy"><s data-stamina></s></i></div><div class="z-bout-clock"><small data-round>ROUND 1 / ${FORMAT.rounds}</small><em></em><small data-bout-info></small></div><div class="z-bout-side">${esc(f.name)}<i><s data-hp-them></s></i><small data-opponent>READY</small></div><div class="z-bout-card" data-score></div>`; w.shell.el.append(el); this.tops = [el.querySelector('[data-hp-me]'), el.querySelector('em'), el.querySelector('[data-hp-them]')]; this.sportEls={ me:el.querySelector('[data-stamina]'),round:el.querySelector('[data-round]'),info:el.querySelector('[data-bout-info]'),op:el.querySelector('[data-opponent]'),score:el.querySelector('[data-score]') }; this.sportHUD(this.bout);
  }
  // No changes to street combat: only the gym bout uses this action budget.
  permitsAction() { const B=this.bout; return !B || canPlay(B.sport); }
  spendAction() { const B=this.bout; return !B || usePoint(B.sport); }
  quietRing(B) { const w=this.w, b=w.brawl, a=B.ac; b.act=null; b.roll=null; b.queuedStrike=false; b.guard=false; b.held=false; b.streak=0; b.comboT=0; if(b.down)b.down.open=0; if(a.brain) a.brain.aggro=false; a.sentry=()=>{a.intent.mx=a.intent.mz=0;a.wantBlock=false;}; a.queued=null; if(a.state==='attack'){a.state='free';a.atk=null;} }
  sportHUD(B) { const S=B.sport,E=this.sportEls,P=this.w.a.player;if(!E)return;
    this.tops[0].style.width=clamp(P.hp/P.maxHp,0,1)*100+'%'; this.tops[2].style.width=clamp(B.ac.hp/B.f.hp,0,1)*100+'%';
    E.me.style.width=clamp(S.stamina/S.capacity,0,1)*100+'%';E.me.parentElement.classList.toggle('low',S.stamina<12);
    E.round.textContent='ROUND '+S.round+' / '+FORMAT.rounds;
    const t=Math.ceil(S.left),clock=S.phase==='countdown'?String(Math.min(3,t)):S.phase==='rest'?'BREAK '+t:S.phase==='finished'||S.phase==='decision'?'END':Math.floor(t/60)+':'+String(t%60).padStart(2,'0');this.tops[1].textContent=clock;
    E.info.textContent=S.message || (S.phase==='active'?'LIVE · '+(this.w.a.input.pad.active?this.w.a.input.geoLabels().fire:'J / click'): '');E.op.textContent=!canPlay(S)?'WAITING':B.ac.state==='attack'?'IN MOTION':B.ac.blocking?'GUARDING':B.ac.fall?'DOWN':'READY';
    const [a,b]=totals(S);E.score.textContent=S.rounds.length?'SCORE '+a+' — '+b+' · '+S.rounds.map(r=>'R'+r.round+' '+r.points.join(':')).join('  /  '):'FIRST BELL · SCORECARD OPENS AFTER ROUND 1';
  }
  /* called when your health runs out (life.js): in the ring that is a loss, not a trip to the clinic */
  floored() { if (!this.bout || this.bout.end || !canPlay(this.bout.sport)) return !!this.bout; this.finish(false, 'Knocked out'); return true; }
  finish(won, how) { const B = this.bout, w = this.w, b = this.me; if (!B || B.end) return; B.end = 4; B.won = won; B.sport.phase='finished'; this.quietRing(B); const got = settle(b, B.f, won); if (got) this.l.pay(got); if (won) this.l.event = 'bout'; if (B.ac.brain) { B.ac.brain.aggro = false; } B.ac.sentry = () => { B.ac.intent.mx = B.ac.intent.mz = 0; B.ac.wantBlock = false; }; w.a.player.hp = Math.max(w.a.player.hp, w.a.player.maxHp * .45); this.apply(); this.l.save(); w.shell.card(won ? how + ' · You win' : how + ' · You lose', won ? 'R ' + num(got) + (B.f.again ? '' : b.rank < LADDER.length ? '. Next up: ' + LADDER[b.rank].name : '. Nobody left to beat') : 'The entry money is gone. Train, and come back' + (B.sport.rounds.length ? ' · Scorecard '+totals(B.sport).join('–') : ''), true); w.a.fx?.play?.(won ? 'pickup' : 'thud', 1); w.a.hap?.(); }
  drop() { const B = this.bout; if (!B) return; this.bout = null; this.quietRing(B); if(this.w.brawl.lock===B.who.who)this.w.brawl.lock=null; this.ropes.clear(); this.top?.remove(); this.top = null; this.sportEls=null; const i = this.l.foes.indexOf(B.who); if (i >= 0) { this.l.foes.splice(i, 1); this.w.a.combat.remove(B.ac); } }
  /* both of you stay inside the ropes */
  fence(B) { const w = this.w, me = w.walker, lim = RING.r - .3, keep = (x, z) => { const [a, b] = local(B.s, x, z), p = clamp(a, RING.x - lim, RING.x + lim), q = clamp(b, RING.z - lim, RING.z + lim); return p === a && q === b ? null : at(B.s, p, q); }; let o = keep(me.x, me.z); if (o) { me.x = o.x; me.z = o.z; } const p = B.ac.pos; o = B.ac.fall ? null : keep(p.x + w.origin.x, p.z + w.origin.z); if (o) { p.x = o.x - w.origin.x; p.z = o.z - w.origin.z; w.a.phys?.teleport?.(B.ac); } this.ropes.sync(); }
  /* hunger and healing: you mend when you are fed and left alone */
  live(dt) {
    const w = this.w, P = w.a.player, b = this.me; if (!P || P.hp == null || this.bout) return; const max = P.maxHp || 120; this.quiet = P.hp < (this.hpWas ?? P.hp) - .6 ? 0 : (this.quiet || 0) + dt; const m = mend(b, P.hp / max, this.quiet); if (m) P.hp = Math.max(1, Math.min(max, P.hp + m * dt * (m > 0 ? zest(this.l.mood?.joy ?? 58) : 1))); this.hpWas = P.hp;
    const h = hunger(b); if (h > (this.told ?? 0)) w.say(['', 'Getting hungry. Any spaza, stall or shop will sort you out', 'Very hungry. Eating restores your running speed', 'You have not eaten. Running is slower and hunger can drain health'][h], 4200); this.told = h;
  }
  update(dt) { this.w.home?.updateTrainingBag?.(dt); if(this.job)this.hint();
    const w = this.w, b = this.me, me = w.walker; this.t += dt; if ((this.slow = (this.slow || 0) - dt) < 0) { this.slow = 1.5; const h = w.a.env.p.time, d = this.h0 == null ? 0 : (h - this.h0 + 24) % 24; this.h0 = h; if (d > 0 && d < 1) pass(b, d); this.apply(); if (!w.driving && !w.tour.mode && !me.swimming && !this.bout && !this.job) this.reshape(); }
    if (!w.driving && !w.tour.mode && !me.swimming && me.onGround && me.speed > 4) run(b, dt); this.live(dt);
    const J = this.job; if (J) this.stepJob(J, dt); const s = J?.s || this.bagS; if (s?.bag && J?.id === 'bag') this.bagS = s; if (this.bagS?.bag) { const S = this.sw ||= { a: 0, v: 0 }; S.v += (-S.a * 11 - S.v * .9) * dt; S.a += S.v * dt; S.w = (S.w || 0) + (-(S.b || 0) * 11 - (S.w || 0) * .9) * dt; S.b = (S.b || 0) + S.w * dt; this.bagS.bag.rotation.set(S.a, 0, S.b); }
    const B = this.bout; if (!B) return; if (!B.s.mesh || w.driving) { this.drop(); return; } const P=w.a.player,S=B.sport; B.t+=dt; this.fence(B);
    if(B.end){ this.sportHUD(B); if((B.end-=dt)<=0){ this.drop(); const o=at(B.s,1,1.4); Object.assign(me,{x:o.x,z:o.z,y:B.s.y+.012,vx:0,vz:0}); } return; }
    if(S.phase==='countdown'){P.hp=P.maxHp;const n=Math.ceil(S.left);if(n!==B.n&&n<=3){B.n=n;w.a.fx?.play?.('click',1);}B.ac.yaw=Math.atan2(me.x-w.origin.x-B.ac.pos.x,me.z-w.origin.z-B.ac.pos.z);}
    if(canPlay(S)){sample(S,P.hp/P.maxHp,B.ac.hp/B.f.hp);if(P.hp<=1){this.finish(false,'Knocked out');return;}if(B.ac.hp<=0||B.ac.state==='dead'){this.finish(true,'Knockout');return;}}
    const event=advance(S,dt);
    if(event==='bell'){bell(S,[P.hp/P.maxHp,B.ac.hp/B.f.hp]);B.ac.sentry=null;if(B.ac.brain)B.ac.brain.aggro=true;w.brawl.lock=B.who.who;w.brawl.stance=3;w.a.fx?.play?.('parry',1);}
    if(event==='rest'){this.quietRing(B);w.a.fx?.play?.('click',1);w.a.hap?.();}
    if(event==='decision'){this.finish(decision(S,P.hp/P.maxHp,B.ac.hp/B.f.hp),'Decision '+totals(S).join('–'));return;}
    this.sportHUD(B);
  }
  stepJob(J, dt) {
    const w = this.w, me = w.walker, E = this.els, p = at(J.s, SPOTS[J.id].x, SPOTS[J.id].z); if (!J.s.mesh || w.driving || w.a.player.state === 'dead') return this.stop(true); J.t += dt; J.cool = Math.max(0, (J.cool || 0) - dt); me.x = p.x; me.z = p.z; me.vx = me.vz = 0; me.speed = 0; me.yaw = J.s.yaw + SPOTS[J.id].yaw; J.flash = (J.flash || 0) - dt; this.el.classList.toggle('hit', J.flash > 0 && J.q > 0);
    if (J.id === 'mill') { const late = J.last && J.t - J.lastT > .7; J.pace = (J.pace || 0) + ((late || !J.last ? 0 : J.q) - (J.pace || 0)) * Math.min(1, dt * 3); me.y = J.y0; E.u.style.width = Math.round(J.pace * 100) + '%'; if (J.last && J.t - J.lastT > 3) return this.stop(); }
    else if (J.id === 'pads') this.stepPads(J, dt, E);
    else { E.i.style.left = (J.zone - J.half) * 100 + '%'; E.i.style.width = J.half * 200 + '%'; E.s.style.left = mark(J.t, J.period) * 100 + '%'; }
    if (J.id === 'bar') { J.lift += (J.want - J.lift) * Math.min(1, dt * (J.want > J.lift ? 6 : 3)); if (J.lift > J.want - .06) J.want = 0; me.y = J.s.y + .16 + J.lift * .62; }
    if (J.act) { J.actT += dt; if (!J.hit && J.actT >= J.act.hit[0]) { J.hit = true; const f = J.q === 1 ? 1.5 : J.q ? .95 : .4; (this.sw ||= { a: 0, v: 0 }).v += f; w.a.fx?.play?.(J.q === 1 ? 'heavy' : 'punch', J.q ? 1 : .4); w.a.camera.userData.shake = (w.a.camera.userData.shake || 0) + .06 * f; } if (J.actT >= J.act.dur) J.act = null; }
    E.streak.textContent='STREAK '+J.record.streak+' · BEST '+J.record.best; E.grade.textContent='GRADE '+grade(J.rep?J.sum/J.rep:0)+' · P '+J.record.perfect+' / G '+J.record.good;
    E.n.textContent = `${Math.min(J.rep, J.W.reps)} of ${J.W.reps}` + (J.flash > -.5 && J.rep ? J.q === 1 ? ' · Perfect' : J.q >= .6 ? ' · Good' : ' · Off' : ''); if (J.done && (J.done -= dt) <= 0) this.stop();
  }
  /* the next punch: called, thrown so that it lands on time, caught or not */
  stepPads(J, dt, E) {
    const w = this.w, ac = J.mate.ac, lvl = Math.min(5, Math.floor(this.coach.good / 4)), me = w.walker; J.upT = Math.max(0, (J.upT || 0) - dt); ac.hp = ac.maxHp; const o = at(J.s, RING.x, RING.z - .62); if (ac.state === 'free') { ac.pos.x += (o.x - w.origin.x - ac.pos.x) * Math.min(1, dt * 6); ac.pos.z += (o.z - w.origin.z - ac.pos.z) * Math.min(1, dt * 6); } ac.intent.mx = ac.intent.mz = 0; ac.yaw = Math.atan2(me.x - w.origin.x - ac.pos.x, me.z - w.origin.z - ac.pos.z);
    const N = J.next; if (!N) { if (J.done) return; const b = beat(J.rep, lvl); J.next = { side: Math.random() < .5 ? 'a' : 'd', at: J.t + b, b }; return; }
    const left = N.at - J.t; E.i.style.left = N.side === 'a' ? '0%' : '50%'; E.i.style.width = '50%'; E.s.style.left = (N.side === 'a' ? 25 : 75) + (N.side === 'a' ? 1 : -1) * Math.max(0, left / N.b) * 25 + '%';
    if (!N.thrown && left < .17) { N.thrown = true; ac.startAttack(N.side === 'a' ? 'cross' : 'jab'); } if (left > -.13) return;
    const q = N.got || 0; if (N.got === undefined) { J.q = 0; J.flash = .16; scoreTraining(J.record,0); } J.rep++; J.next = null; w.a.fx?.play?.(q === 1 ? 'heavy' : q ? 'punch' : 'whoosh', q ? .9 : .5); if (!q) w.a.camera.userData.shake = Math.max(w.a.camera.userData.shake || 0, .1); if (J.rep >= J.W.reps) J.done = .8;
  }
  way() { const w = this.w, me = w.focus(), s = this.l.stalls.near(me.x, me.z, 4000, 'gym'); w.play.close(); if (!s) return w.say('No gym in the streets around you', 3000); const p = at(s, 1, 6.5), l = w.frame.toLatLon(p.x, p.z); this.l.setNav({ lat: l.lat, lon: l.lon, n: s.name }); }
}
