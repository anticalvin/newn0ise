import {chapterEvent} from './chapter-one.js';
// Your things in the world: what lies in the street, what real shops sell, the shelf in your flat, the wardrobe, the Things page and Stoep Market on the phone. The rules are in goods.js.
import * as THREE from 'three';
import {isCargoAt} from './cargo-key.js';
import { GOODS, COND, SHELVES, BAGS, MORE, migrate, worth, title, wait, limits, stock, loose } from './goods.js';
import {CarryBagVisual,bagSummary,bagVisible,bagStyle} from './carry-bag.js';
import { FOOD, OUTFITS, gist } from './daily-rules.js';
import { h1 } from './stalls.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), rand = n => 'R ' + Math.round(n).toLocaleString('en-ZA').replace(/,/g, ' ');
const HOW = { starter: 'Starter deck', found: 'Found', bought: 'Bought', gift: 'A gift', took: 'Took it' }, mats = new Map(), mat = (c, r = .7, m = 0) => { const k = c + '/' + r + '/' + m; return mats.get(k) || mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m })).get(k); };
export const hours = h => h < 1 ? 'under an hour' : h < 24 ? Math.round(h) + (Math.round(h) === 1 ? ' hour' : ' hours') : (h / 24).toFixed(1).replace('.0', '') + ' days';
/* one thing, about as big as life, standing on its base */
export function goodMesh(def) {
  const [, , , shape, col] = GOODS[def], g = new THREE.Group(), put = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; }, B = (w, h, d) => new THREE.BoxGeometry(w, h, d), C = (a, b, h, n = 24) => new THREE.CylinderGeometry(a, b, h, n), S = (r, n = 18) => new THREE.SphereGeometry(r, n, Math.ceil(n * .7)), M = mat(col), dark = mat(0x1d1e20), steel = mat(0xb9bec2, .35, .8);
  if (def === 'laptop') { const lid = mat(col, .38, .7); put(B(.34, .011, .235), lid, 0, .0055); put(B(.33, .002, .225), dark, 0, .012); put(B(.34, .008, .235), lid, 0, .017); put(C(.006, .006, .3, 10).rotateZ(Math.PI / 2), dark, 0, .013, -.117); put(C(.014, .014, .001, 20), mat(0xe8eaec, .3), 0, .0215); return g; }
  switch (shape) {
    // Deliberately fictional, colourful dispatch samples, with real solid
    // geometry small enough to carry one at a time.
    case 'samplevoucher': for(let i=0;i<5;i++)put(B(.118,.004,.067),mat(i%2?0x83bca9:0xe8f1dd),0,.003+i*.004,0);put(B(.022,.025,.069),mat(0x3a6875),.015,.013,0);put(B(.03,.001,.035),mat(0xe9c15a),-.03,.024,0);break;
    case 'samplegem': put(new THREE.OctahedronGeometry(.057,0),new THREE.MeshPhysicalMaterial({color:col,metalness:.25,roughness:.17,clearcoat:.8}),0,.057,0).scale.set(1,.82,1);break;
    case 'sampleparcel': {put(B(.14,.105,.096),mat(col,.9),0,.0525,0);put(B(.026,.108,.098),mat(0xf2e2b7),0,.054,0);put(B(.143,.018,.098),mat(0x8d6440),0,.093,0);put(B(.047,.001,.035),mat(0x66a9a8),.043,.106,0);break;}
    case 'pebble': put(S(.035), mat(col, .15), 0, .022).scale.set(1.2, .65, .9); break; case 'stick': put(C(.018, .024, .26, 9).rotateZ(Math.PI / 2 - .08), M, 0, .03); put(C(.008, .014, .09, 7).rotateZ(-.7), M, .05, .06); break; case 'shell': put(S(.07), mat(col, .25, .3), 0, .03).scale.set(1, .42, .76); for (let i = 0; i < 5; i++) put(S(.007, 8), dark, -.03 + i * .018, .058 - Math.abs(i - 2) * .004, .022); break;
    case 'coin': put(B(.11, .035, .11), mat(0x26282c), 0, .0175); put(new THREE.TorusGeometry(.026, .007, 10, 28).rotateX(1.2), mat(col, .22, .95), 0, .058); break; case 'bottle': put(C(.036, .038, .15), M, 0, .075); put(S(.036), M, 0, .15).scale.y = .7; put(C(.013, .016, .05), M, 0, .195); break;
    case 'disc': put(C(.15, .15, .012, 48).rotateX(Math.PI / 2 - .2), mat(col, .3), 0, .15); put(C(.05, .05, .014, 32).rotateX(Math.PI / 2 - .2), mat(def === 'kwaito' ? 0xc4502c : def === 'jazz' ? 0xd2b04a : 0x2b4f7a, .5), 0, .15, .001); put(B(.12, .02, .08), dark, 0, .01); break;
    case 'car': { const w = (l, r, x, y, z, a) => put(C(.004, .004, l, 5).rotateZ(a === 'x' ? Math.PI / 2 : 0).rotateX(a === 'z' ? Math.PI / 2 : 0), steel, x, y, z); for (const z of [-.05, .05]) { w(.24, 0, 0, .04, z, 'x'); w(.24, 0, 0, .08, z, 'x'); w(.12, 0, 0, .13, z, 'x'); for (const x of [-.12, .12]) w(.04, 0, x, .06, z); for (const x of [-.06, .06]) w(.05, 0, x, .105, z); } for (const x of [-.12, -.06, .06, .12]) w(.1, 0, x, .08, 0, 'z'); for (const x of [-.075, .075]) for (const z of [-.06, .06]) put(new THREE.TorusGeometry(.028, .006, 7, 18), mat(0xb5442f), x, .03, z); break; }
    case 'bird': put(S(.07), M, 0, .075).scale.set(.8, .9, 1.15); put(S(.036), M, 0, .16, .055); put(C(.02, .034, .07), M, 0, .125, .045); if (def === 'beads') { put(new THREE.ConeGeometry(.012, .035, 8).rotateX(1.6), mat(0xc4502c), 0, .158, .1); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 1 - (i + .5) / 13, r = Math.sqrt(1 - y * y); put(S(.006, 6), mat(0xf1eee6), Math.cos(a) * r * .058, .075 + y * .064, Math.sin(a) * r * .083); } } else for (const s of [-1, 1]) put(S(.018, 10), dark, s * .034, .165, .05).scale.y = 1.7; break;
    case 'pot': put(new THREE.LatheGeometry([[0, 0], [.06, 0], [.095, .04], [.1, .09], [.075, .14], [.08, .16], [.072, .16], [.066, .14], [.085, .09], [.05, .02], [0, .02]].map(p => new THREE.Vector2(...p)), 32), mat(col, def === 'kettle' ? .25 : .85)); if (def === 'kettle') { put(new THREE.TorusGeometry(.06, .007, 8, 20, Math.PI), dark, 0, .16); put(C(.01, .016, .09, 10).rotateZ(-.8), M, .115, .1); } break;
    case 'horn': put(C(.012, .055, .5, 22), M, 0, .25).rotation.x = Math.PI; break; case 'ball': put(new THREE.IcosahedronGeometry(.11, 3), mat(col, .45), 0, .11); for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 1 - (i + .5) / 4.5, r = Math.sqrt(1 - y * y); const p = put(C(.026, .026, .004, 5), dark, Math.cos(a) * r * .109, .11 + y * .109, Math.sin(a) * r * .109); p.lookAt(p.position.x * 2, .11 + (p.position.y - .11) * 2, p.position.z * 2); p.rotateX(Math.PI / 2); } break;
    case 'bat': put(B(.1, .5, .035), M, 0, .25); put(C(.016, .016, .28, 12), dark, 0, .63); g.rotation.z = .1; break; case 'plank': { put(B(.2, .5, .012), M, 0, .3); for (const y of [.05, .55]) put(C(.1, .1, .012, 26).rotateX(Math.PI / 2), M, 0, y); for (const y of [.14, .46]) for (const x of [-.07, .07]) put(C(.026, .026, .03, 14).rotateZ(Math.PI / 2), mat(0xe9e4d4), x, y, .05); g.rotation.x = -.16; break; }
    case 'box': { const t = def === 'phone', W = t ? .055 : .22, H = t ? .14 : .13, D = t ? .03 : .06; put(B(W, H, D), mat(col, .45), 0, H / 2); put(t ? B(.04, .035, .002) : C(.045, .045, .004, 30).rotateX(Math.PI / 2), t ? mat(0x8fa88a, .2) : dark, t ? 0 : -.045, t ? .105 : H / 2, D / 2 + .001); if (t) for (let i = 0; i < 12; i++) put(B(.01, .007, .003), mat(0xc9cdd0), -.014 + (i % 3) * .014, .07 - Math.floor(i / 3) * .014, D / 2 + .001); else { put(C(.004, .003, .2, 6), steel, .09, H + .09).rotation.z = -.35; put(B(.07, .03, .002), mat(0xe8e2cf), .05, .085, D / 2 + .001); } break; }
    case 'guitar': put(B(.17, .24, .07), mat(col, .35, .5), 0, .12); put(B(.036, .4, .02), mat(0x7a4c2b), 0, .42, .02); put(B(.055, .08, .02), mat(0x4e2f1b), 0, .65, .015); put(C(.032, .032, .004, 24).rotateX(Math.PI / 2), dark, 0, .14, .036); for (let i = 0; i < 6; i++) put(B(.0012, .55, .0012), steel, -.012 + i * .005, .37, .04); g.rotation.x = -.13; break;
    case 'book': put(B(.13, .19, .028), M, 0, .095); put(B(.126, .182, .022), mat(0xefe9d8, .9), .004, .095); put(B(.08, .02, .001), mat(0xf4efe0), 0, .14, .0148); g.rotation.x = -.12; break; case 'frame': put(B(.3, .24, .018), M, 0, .12); put(B(.25, .19, .003), mat(0xe9e5da), 0, .12, .0095); put(B(.18, .12, .002), mat(0x77736c), 0, .12, .012); for (let i = 0; i < 4; i++) put(B(.03, .04 + h1(i, 3) * .05, .002), mat(0x3a3835), -.065 + i * .043, .085, .0135); g.rotation.x = -.14; break;
    case 'lamp': put(C(.06, .065, .018), M, 0, .009); put(C(.007, .007, .2, 8), M, -.02, .11).rotation.z = .22; put(C(.007, .007, .17, 8), M, .005, .27).rotation.z = -.7; put(new THREE.ConeGeometry(.055, .08, 22, 1, true), new THREE.MeshStandardMaterial({ color: col, side: 2, roughness: .5 }), .08, .31).rotation.z = .5; put(S(.022), new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffd9a0, emissiveIntensity: 1.5 }), .09, .295); break;
    case 'pump': { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78, l = put(C(.003, .005, .34, 5), steel, Math.cos(a) * .035, .17, Math.sin(a) * .035); l.rotation.set(-Math.sin(a) * .2, 0, Math.cos(a) * .2); } const w = new THREE.Group(); w.position.set(0, .35, .03); for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(B(.018, .06, .002), steel), p = new THREE.Group(); b.position.y = .05; b.rotation.y = .5; p.rotation.z = i / 14 * 6.283; p.add(b); w.add(p); } g.add(w); put(B(.002, .05, .08), M, 0, .35, -.07); break; }
    case 'camera': put(B(.14, .08, .04), M, 0, .04); put(B(.142, .022, .042), steel, 0, .083); put(C(.029, .031, .045, 26).rotateX(Math.PI / 2), dark, 0, .043, .04); put(C(.022, .022, .004, 26).rotateX(Math.PI / 2), mat(0x25384a, .05), 0, .043, .064); put(C(.011, .011, .012), steel, .05, .098); break;
    case 'cloth': for (let i = 0; i < 3; i++) put(B(.26 - i * .01, .028, .2 - i * .008), mat(new THREE.Color(col).multiplyScalar(1 - i * .08).getHex(), .95), 0, .014 + i * .03); put(B(.07, .006, .05), mat(new THREE.Color(col).multiplyScalar(.7).getHex(), .95), 0, .092, .05); break;
    case 'tv': put(B(1.02, .6, .045), M, 0, .36); put(B(.98, .55, .004), mat(0x0a0d10, .12), 0, .365, .025); put(B(.42, .02, .2), dark, 0, .01); put(B(.06, .06, .04), dark, 0, .05); break;
    case 'deck': put(B(.44, .1, .35), M, 0, .05); put(C(.15, .15, .014, 40), dark, -.04, .11); put(C(.05, .05, .016, 24), mat(0xb5342e, .6), -.04, .111); put(B(.012, .014, .22), steel, .16, .13).rotation.y = .3; put(B(.44, .006, .35), steel, 0, .1); break;
    case 'tom': put(C(.24, .24, .3, 30), M, 0, .15); put(C(.236, .236, .008, 30), mat(0xf1ede4), 0, .304); for (const y of [.02, .28]) put(new THREE.TorusGeometry(.243, .012, 8, 34).rotateX(Math.PI / 2), steel, 0, y); break;
    case 'sewer': put(B(.42, .06, .19), M, 0, .03); put(B(.1, .24, .15), M, .14, .17); put(B(.38, .09, .13), M, 0, .29); put(B(.06, .12, .1), M, -.16, .2); put(C(.065, .065, .025, 24).rotateZ(Math.PI / 2), steel, .205, .26); put(C(.004, .004, .08, 6), steel, -.16, .1); put(B(.3, .012, .002), mat(0xd2a94a, .3), 0, .3, .067); break;
    case 'cycle': { const w = (x) => { put(new THREE.TorusGeometry(.3, .016, 8, 34), dark, x, .32); put(C(.022, .022, .07, 10).rotateX(Math.PI / 2), steel, x, .32); for (let i = 0; i < 7; i++) put(C(.0025, .0025, .58, 4), steel, x, .32).rotation.z = i * Math.PI / 7; }, bar = (x0, y0, x1, y1, r = .016) => { const L = Math.hypot(x1 - x0, y1 - y0); put(C(r, r, L, 10), M, (x0 + x1) / 2, (y0 + y1) / 2).rotation.z = -Math.atan2(x1 - x0, y1 - y0); }; w(-.5); w(.5); bar(-.5, .32, -.17, .72); bar(-.5, .32, -.05, .3); bar(-.05, .3, -.2, .82); bar(-.05, .3, .34, .74); bar(-.18, .74, .34, .78); bar(.32, .86, .5, .32); put(B(.2, .04, .1), dark, -.21, .84); put(C(.012, .012, .46, 8).rotateX(Math.PI / 2), dark, .32, .88); put(C(.07, .07, .012, 20).rotateX(Math.PI / 2), steel, -.05, .3, .05); break; }
    default: put(B(.12, .12, .12), M, 0, .06);
  } return g;
}
const wipe = g => { g.removeFromParent(); g.traverse(o => o.geometry?.dispose()); };

const CLOTH = [['Bone', '#d9d2c6'], ['Black', '#2b2b2f'], ['Navy', '#2f3b4a'], ['Slate blue', '#39556b'], ['Brick', '#7d2f2a'], ['Olive', '#5a5f3c'], ['Bottle green', '#1f4d3a'], ['Ochre', '#b5742a'], ['Sand', '#cdbb95'], ['Plum', '#4a2a44'], ['Rust', '#99512e'], ['Sky', '#7fa9c4']];
export class Belongings {
  constructor(daily) { this.d = daily; this.l = daily.l; this.w = daily.w; this.lying = new Map(); this.kind = 'All'; this.bagView=false; this.carry=new CarryBagVisual(this.w); this.pick = 0; this.price = 0; this.shown = ''; }
  get g() { const me = this.l.data.me; if (this.of !== me) { this.of = me; this.gg = migrate(me); } return this.gg; }
  save() { this.l.save(); }
  pay(l) { this.l.pay(l.price); this.save(); this.w.say(`${title(l)} sold for ${rand(l.price)}, to ${l.buyer}`, 4200); const st = this.w.a.phone?.store; st?.notify?.('Stoep Market', `${title(l)} sold for ${rand(l.price)}`, 'market'); this.l.event = 'sold'; }
  gift(from, seed) { const L = ['wirecar', 'beads', 'pot', 'novel', 'kwaito', 'vuvuzela', 'plate', 'basket'], it = this.g.add(L[Math.floor(h1(seed, 17) * L.length)], { by: 'gift', cond: 2, place: from }); if (it) { this.save(); this.w.say(`They give you something for your trouble: ${title(it)}`, 4200); } return it; }

  // ---------- time, the street and the shelf ----------
  update(dt) {
    this.tried(); this.carry.sync(this.g,dt);
    const w = this.w, T = w.a.env.p.time; let h = w.dayRate ? 0 : dt / 120; if (this.time != null) { const q = (T - this.time + 24) % 24; if (q < 23.5) h += q; } this.time = T; const sold = this.g.tick(h); for (const l of sold) this.pay(l); if (sold.length && w.shell.paused && w.shell.tab === 'things') w.shell.page('things');
    if (w.home && !w.home.small && !w.home.lobby) this.shelf(); else this.built = null; if ((this.slow = (this.slow || 0) - dt) > 0) return; this.slow = .6; this.find(); const on = this.g.in('worn')[0]; if (on && !this.dressed && w.a.bchars?.userT && !w.a.bchars.building) { this.dressed = true; this.dress(on, true); }
  }
  /* the same few things lie beside the same streets until you pick them up */
  find() {
    const w = this.w, f = w.focus(), took = this.g.d.took; for (const [id, o] of this.lying) if (took[id] || Math.hypot(o.x - f.x, o.z - f.z) > 90 || o.frame !== w.frame || w.home) { wipe(o.mesh); this.lying.delete(id); } if (w.home || w.driving || w.tour.mode) return;
    for (const t of w.tiles.values()) { if (t.state !== 'ready' || !t.data) continue; if (!t.loose) { t.loose = []; const E = (w.graph.byTile.get(t.key) || []).filter(e => e.len > 12 && !/^(motorway|trunk)/.test(e.c)); if (E.length > 4) for (let i = 0; i < 2; i++) { const e = E[Math.floor(h1(t.tx, t.tz, 151 + i) * E.length)], p = this.l.spot(e, .3 + .4 * h1(t.tx, t.tz, 155 + i), i ? 1 : -1, 1.5), y = w.heightAt(p.x, p.z), o = loose(Math.round((w.frame.e0 || 0) / 1000) + t.tx, Math.round((w.frame.n0 || 0) / 1000) - t.tz, i, y < 3.5 ? 'beach' : E.length > 60 ? 'town' : 'veld'); if (o && !w.bi.inside(p.x, p.z)) t.loose.push({ ...o, x: p.x, z: p.z }); } }
      for (const o of t.loose) if (!took[o.id] && !this.lying.has(o.id) && Math.hypot(o.x - f.x, o.z - f.z) < 70) { const mesh = goodMesh(o.def); mesh.position.set(o.x - w.origin.x, w.groundAt(o.x, o.z) + .01, o.z - w.origin.z); mesh.rotation.y = h1(t.tx, t.tz, 3) * 6; this.l.group.add(mesh); this.lying.set(o.id, { ...o, mesh, frame: w.frame, ox: w.origin.x, oz: w.origin.z }); } }
    for (const o of this.lying.values()) if (o.ox !== w.origin.x || o.oz !== w.origin.z) { o.mesh.position.x += o.ox - w.origin.x; o.mesh.position.z += o.oz - w.origin.z; o.ox = w.origin.x; o.oz = w.origin.z; }
  }
  near() { const p = this.w.walker; let b = null, bd = 1.7; for (const o of this.lying.values()) { const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < bd) { bd = d; b = o; } } return b; }
  take(o) { const w = this.w; if (this.g.d.took[o.id]) return; const it = this.g.add(o.def, { cond: o.cond, by: 'found', place: w.shell.place() }); if (!it) return w.say(`Your bag is full: ${this.g.in('bag').length} of ${this.g.size}`, 3000); this.g.d.took[o.id] = 1; this.save(); this.find(); w.a.hap?.(); w.say(`${title(it)} · ${GOODS[o.def][5]}`, 4000); this.l.event = 'found'; }
  /* an open shelf against the oak wall of the flat, with whatever you put on it */
  shelf() {
    const h = this.w.home, key = this.g.items.filter(i => i.at.startsWith('shelf:')).map(i => i.at + i.id).sort().join(); if (this.built === h && this.key === key) return; const first = this.built !== h; this.built = h; this.key = key;
    if (first) { const r = this.rack = new THREE.Group(); r.position.set(2.3, 0, 1.25); r.rotation.y = Math.PI / 2; const oak = mat(0x925a38, .6), put = (w, hh, d, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), oak); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; r.add(o); }; for (const y of [.42, 1.08, 1.86]) put(2.5, .04, .36, 0, y, 0); for (const x of [-1.25, 1.25]) put(.04, 1.88, .36, x, .94, 0); h.group.add(r); }
    if (this.set) wipe(this.set); this.set = new THREE.Group(); for (let i = 0; i < SHELVES; i++) { const it = this.g.in('shelf:' + i)[0]; if (!it) continue; const m = goodMesh(it.def); m.position.set(-.93 + (i % 4) * .62, i < 4 ? 1.1 : .44, .02); this.set.add(m); } this.rack.add(this.set);
  }

  // ---------- shops with real names ----------
  shop(s, got) {
    const w=this.w,seed=Math.floor(w.a.env.p.time/24+this.g.d.clock/24),list=stock(s.k).map(d=>[d,Math.round(GOODS[d][2]*(.92+.2*h1(s.n.length,d.length,seed)))]),clothes=list.some(([d])=>GOODS[d][6]);
    const refresh=this.fitting?.owner===s;
    this.counter={s,list};
    const c=this.d.cash;
    if(!clothes){w.shell.open(`<header><b>${esc(s.n)}</b><span>${rand(c)}</span></header><p>${got?esc(got):'Look around. Everything is what it says it is.'}</p><div class="z-menu">${list.map(([d,p],i)=>`<button class="z-row" data-z="own:buy:${i}"${p>c||this.g.room<1?' disabled':''}><span>${esc(GOODS[d][0])}<small>${esc(GOODS[d][5])}</small></span><span>${rand(p)}</span></button>`).join('')}</div><footer><button class="z-btn" data-z="close">Leave</button></footer>`,s.n);this.counter={s,list};return;}
    w.shell.open(`<header><b>${esc(s.n)}</b><span>${rand(c)}</span></header><p>${got?esc(got):'Look around. Everything is what it says it is.'}</p>${clothes?'<p data-fitting-status role="status">Choose Try to preview. You only pay when you buy.</p>':''}<div class="z-menu">${list.map(([d,p],i)=>`<div class="z-row"><span>${esc(GOODS[d][0])}<small>${esc(GOODS[d][5])}</small></span><span>${GOODS[d][6]?`<button class="z-btn" data-z="own:try:${i}" aria-pressed="false">Try ${esc(GOODS[d][0].toLowerCase())}</button>`:''}<button class="z-btn" data-z="own:buy:${i}"${p>c||this.g.room<1?' disabled':''}>Buy · ${rand(p)}</button></span></div>`).join('')}</div><footer style="margin-top:18px"><button class="z-btn" data-z="close">Leave</button></footer>`,s.n,clothes,refresh);
    this.counter={s,list};if(clothes){this.beginFitting(s);this.paintFitting();}
  }
  beginFitting(owner) {
    if(this.fitting?.owner===owner)return this.fitting;
    if(this.fitting)this.closeFitting();
    const w=this.w,a=w.a,bc=a.bchars,cam=a.camera,root=a.character.root;
    const F=this.fitting={owner,color:a.player.character.mats[0].color.getHex(),committed:null,selected:null,status:'',revision:0,rootYaw:root.rotation.y,rootVisible:root.visible,camera:{pos:cam.position.clone(),quat:cam.quaternion.clone(),near:cam.near,fov:cam.fov}};
    if(bc)bc.fittingRoom=true;
    this.placeFitting(cam);
    return F;
  }
  // The simulation is paused while a talk panel is open. Frame this view
  // explicitly, not by waiting for the normal locomotion/camera update.
  placeFitting(cam) {
    const F=this.fitting,w=this.w;
    if(!F||w.play.panel!=='talk')return false;
    const a=w.a,root=a.character.root,walk=w.walker;
    const target=new THREE.Vector3(walk.x-w.origin.x,walk.y+.92,walk.z-w.origin.z);
    let best=null,bestDist=0;
    for(const angle of [walk.yaw,walk.yaw+.72,walk.yaw-.72,walk.yaw+Math.PI/2,walk.yaw-Math.PI/2,walk.yaw+Math.PI]){
      const pos=target.clone().add(new THREE.Vector3(Math.sin(angle)*3.35,.37,Math.cos(angle)*3.35));
      if(w.home?.visit&&w.indoors?.H){const ox=w.origin.x,oz=w.origin.z,k=w.indoors.reach(target.x+ox,target.z+oz,pos.x+ox,pos.z+oz);pos.lerp(target,1-k);}
      else if(w.inShop){
        const inside=(x,z)=>!!w.life?.stalls?.inside(x+w.origin.x,z+w.origin.z,true)||!!w.stage?.room(x+w.origin.x,z+w.origin.z);
        if(inside(target.x,target.z))for(let k=1;k<=16;k++){const f=k/16;if(!inside(target.x+(pos.x-target.x)*f,target.z+(pos.z-target.z)*f)){pos.lerp(target,1-Math.max(.1,(k-1.5)/16));break;}}
      }else if(!w.home)w.boom?.(target,pos);
      const distance=Math.hypot(pos.x-target.x,pos.z-target.z);
      if(distance>bestDist){best=pos;bestDist=distance;}if(distance>3.1)break;
    }
    if(!best)return false;
    cam.position.copy(best);cam.lookAt(target);cam.near=.045;cam.fov=44;cam.updateProjectionMatrix();
    w.eyes?.bare(false);root.visible=true;root.rotation.y=Math.atan2(best.x-target.x,best.z-target.z);root.updateMatrixWorld(true);
    return true;
  }
  paintFitting() {
    const F=this.fitting,t=this.w.shell.$?.talk;if(!F||!t)return;
    const label=t.querySelector('[data-fitting-status]');if(label)label.textContent=F.status||'Choose an outfit to preview. Your own clothes are kept.';
    for(const button of t.querySelectorAll('[data-z^="own:try:"]')){const d=this.counter?.list[+button.dataset.z.split(':').at(-1)]?.[0];button.setAttribute('aria-pressed',String(d===F.selected));}
  }
  preview(key,name,pair,color) {
    const F=this.fitting;if(!F)return;
    if(F.selected===key&&/^(?:Preparing|Previewing) /.test(F.status))return;
    const rev=++F.revision;F.selected=key;F.status='Preparing '+name+'…';this.paintFitting();
    const valid=()=>this.fitting===F&&F.revision===rev&&this.w.play.panel==='talk';
    void this.d.style(name,pair,color,true,{preview:true,valid}).then(ok=>{
      if(!valid())return;
      F.status=ok?(F.committed?.[0]===name?'Purchased '+name+' · equipped':'Previewing '+name+' · not purchased'):'Could not load this outfit. Try again.';this.paintFitting();
    });
  }
  tryOn(i) { const [def]=this.counter?.list[i]||[],G=GOODS[def];if(!G?.[6])return;this.preview(def,G[0],G[6],'#'+G[4].toString(16).padStart(6,'0')); }
  outfits() { const m = this.d.me, on = this.g.in('worn')[0]; return [...OUTFITS.map((o, i) => ({ key: 'o' + i, i, name: o[0], pair: this.d.cut(i), color: m.tint?.[i] || o[2], on: !on && Math.max(0, m.outfit) === i })), ...this.g.items.filter(it => GOODS[it.def]?.[6] && it.at !== 'market').map(it => ({ key: 'g' + it.id, id: it.id, name: title(it), pair: GOODS[it.def][6], color: '#' + GOODS[it.def][4].toString(16).padStart(6, '0'), on: on === it }))]; }
  mirror(key, color) {
    const L=this.outfits(),w=this.w,q=L.find(x=>x.key===key)||L.find(x=>x.on)||L[0],own=q.id!=null,c=!own&&color||q.color,refresh=this.fitting?.owner==='wardrobe';
    w.shell.open(`<header><b>Wardrobe</b><span>${esc(q.name)}</span></header><p data-fitting-status role="status">Pick something to see it on you.</p><div class="z-menu">${L.map(x=>`<button class="z-row" data-z="own:fit:${x.key}" aria-pressed="${x===q}"><span><i class="z-dot" style="background:${x===q?c:x.color}"></i>${esc(x.name)}${x.id!=null?'<small>Bought</small>':''}</span><span>${x.on?'Wearing':''}</span></button>`).join('')}</div>${own?'':`<h4>Colour</h4><div class="z-paint">${CLOTH.map(([n,h])=>`<button data-z="own:tint:${h}" aria-pressed="${h===c}" aria-label="${n}" title="${n}" style="background:${h}"></button>`).join('')}</div>`}<footer style="margin-top:18px;display:flex;gap:10px"><button class="z-btn" data-z="own:keep"${q.on&&c===q.color?' disabled':''}>Wear this</button><button class="z-btn" data-z="close">Stay as I am</button></footer>`,'Wardrobe',true,refresh);
    this.beginFitting('wardrobe');this.fit={q,c};
    if(key)this.preview(q.key+c,q.name,q.pair,c);else this.paintFitting();
    w.shell.$.talk.querySelector(`[data-z="${color?'own:tint:'+c:'own:fit:'+q.key}"]`)?.focus({preventScroll:true});
  }
  keep() {
    const f=this.fit,m=this.d.me,w=this.w;if(!f||!this.fitting)return;
    if(f.q.id!=null){if(!this.g.move(f.q.id,'worn'))return;}else{this.g.takeOff();m.outfit=f.q.i;(m.tint||={})[f.q.i]=f.c;}
    this.fitting.committed=[f.q.name,f.q.pair,f.c];this.save();chapterEvent(w,'outfit');w.play.close();w.a.fx?.play?.('click',.6);w.say(f.q.name,1800);
  }
  closeFitting() {
    const F=this.fitting;if(!F)return;this.fitting=this.fit=null;this.counter=null;this.d.cancelStyle();
    const w=this.w,a=w.a,bc=a.bchars,P=a.player,cam=a.camera,root=a.character.root;if(bc)bc.fittingRoom=false;
    P.character.mats[0].color.setHex(F.color);
    // Replace even an in-flight shader warm swap. A preview must never
    // become the character's committed template after the panel closes.
    if(bc?.userT&&P.builderT!==bc.userT)bc.swap(P,bc.userT,true,true);
    if(this.d.previewTemplate){bc?.releaseUser(this.d.previewTemplate);this.d.previewTemplate=null;}
    root.rotation.y=F.rootYaw;root.visible=F.rootVisible;cam.position.copy(F.camera.pos);cam.quaternion.copy(F.camera.quat);cam.near=F.camera.near;cam.fov=F.camera.fov;cam.updateProjectionMatrix();
    if(F.committed)void this.d.style(...F.committed,true);else if(this.d.committedStyle)void this.d.style(...this.d.committedStyle);
  }
  tried() { if(this.fitting&&this.w.play.panel!=='talk')this.closeFitting(); }
  buy(i) {
    const [def,p]=this.counter?.list[i]||[];if(!def)return;const s=this.counter.s;
    if(this.g.room<1)return this.w.shell.note('Your bag is full');if(!this.d.spend(p))return;
    const it=this.g.add(def,{cond:3,by:'bought',place:s.n}),G=GOODS[def];
    if(it&&this.fitting?.selected===def&&G[6]&&this.g.move(it.id,'worn')){this.fitting.committed=[G[0],G[6],'#'+G[4].toString(16).padStart(6,'0')];this.fitting.status='Purchased '+G[0]+' · equipped';}
    this.save();this.l.event='buy';this.shop(s,it?title(it)+(it.at==='worn'?' · Purchased and equipped.':' · Purchased. It is in your bag.'):'Purchase failed');
  }

  another() { const b = BAGS[this.g.bags]; if (!b || !this.d.spend(b[1])) return; this.g.d.bags = this.g.bags + 1; this.save(); this.w.a.fx?.play?.('pickup', .8); this.w.say(b[0] + '. Room for ' + this.g.size + ' things', 2600); }

  // ---------- the Things page ----------
  where(it) { if(it.contract&&it.at.startsWith('contract-storage:'))return 'Assigned depot storage'; return it.at === 'bag' ? 'In your bag' : isCargoAt(it.at) ? it.at===this.g.carAt?'In this vehicle’s boot':it.at==='car'?'Unassigned boot cargo':'In a different vehicle’s boot' : it.at === 'home' ? 'At home' : it.at === 'worn' ? 'Wearing' : it.at === 'market' ? 'Listed' : it.at === 'fridge' ? 'In the fridge' : it.at === 'hand' ? 'In your hand' : 'On the shelf'; }
  page() {
    const g = this.g, it = g.get(this.pick); if (it) return this.detail(it); const items=this.bagView?g.in('bag'):g.items, kinds = ['All', ...new Set(items.map(i => FOOD[i.def] ? 'Food' : GOODS[i.def][1]))]; if (!kinds.includes(this.kind)) this.kind = 'All'; const list = items.filter(i => this.kind === 'All' || (FOOD[i.def] ? 'Food' : GOODS[i.def][1]) === this.kind).sort((a, b) => b.id - a.id), act = this.bagView?[]:g.active(), old = this.bagView?[]:g.d.list.filter(l => l.state === 'sold').slice(-6).reverse();
    const nb = BAGS[g.bags], bag=bagSummary(g); return `<h3>${this.bagView?'Shoulder bag':'Things'}</h3><div class="z-row"><span><b>Shoulder bag · ${bag.used} / ${bag.size}</b><small>${bag.free} slots free · food stacks count as one slot</small></span><span>${bag.visible?'Shown while packing':'Visual hidden'}</span></div><div class="z-chips"><button class="z-btn" data-z="own:bagview" aria-pressed="${this.bagView}">${this.bagView?'All things':'Open shoulder bag'}</button><button class="z-btn" data-z="own:bagvisual" aria-pressed="${bag.visible}">${bag.visible?'Hide bag model':'Show bag model'}</button></div><div class="z-chips"><button class="z-btn" data-z="own:bagstyle:crossbody" aria-pressed="${bagStyle(g)==='crossbody'}">Crossbody</button><button class="z-btn" data-z="own:bagstyle:duffel" aria-pressed="${bagStyle(g)==='duffel'}">Travel duffel</button></div><button class="z-row" data-z="life:sample:practice"><span>Parcel handling practice<small>Collect three numbered fictional samples, one at a time</small></span></button><p>${this.bagView?'These are the items actually carried. The bag model is cosmetic; your storage is unchanged. ':''}${g.in('bag').length} of ${g.size} in your ${g.bags ? 'bags' : 'bag'}${g.in('car').length ? `, and the boot is ${g.load} of ${g.boot} full` : ''}. Pick things up in the street, buy them in shops, keep them on your shelf or sell them.</p><div class="z-chips">${kinds.map(k => `<button class="z-btn${k === this.kind ? ' on' : ''}" data-z="own:kind:${k}" aria-pressed="${k === this.kind}">${k}</button>`).join('')}</div>` + (list.length ? list.map(i => `<button class="z-row" data-z="own:pick:${i.id}"><span>${esc(title(i))}${i.q > 1 ? ' × ' + i.q : ''}<small>${this.where(i)}${i.cond != null ? ' · ' + COND[i.cond] : ''}</small></span><span>${FOOD[i.def] || i.contract ? '' : rand(worth(i))}</span></button>`).join('') : '<div class="z-row"><span>Nothing yet<small>Look beside the road. People drop things</small></span></div>')
      + (nb ? `<h4>Carry more</h4><button class="z-row" data-z="own:bag"${this.d.cash < nb[1] ? ' disabled' : ''}><span>${nb[0]}<small>Holds ${MORE} more things. You carry it as well as the ones you have</small></span><span>${rand(nb[1])}</span></button>` : '')
      + (act.length ? `<h4>For sale on Stoep Market</h4>` + act.map(l => `<button class="z-row" data-z="own:cancel:${l.id}"><span>${esc(title(l))}<small>Sells in about ${hours(g.left(l))} · choose to take it back</small></span><span>${rand(l.price)}</span></button>`).join('') : '') + (old.length ? '<h4>Sold</h4>' + old.map(l => `<div class="z-row"><span>${esc(title(l))}<small>Bought by ${esc(l.buyer)}</small></span><span>+ ${rand(l.price)}</span></div>`).join('') : '');
  }
  detail(it) {
    if(it.contract)return '<h3>'+esc(title(it))+'</h3><p>Assigned local dispatch item. Return it at its named destination; it cannot be sold, discarded or moved by the ordinary Things menu.</p><div class="z-row"><span>'+esc(it.place||'Dispatch')+'<small>'+esc(it.contract)+'</small></span><span>'+esc(this.where(it))+'</span></div><button class="z-row" data-z="own:pick:0">Back</button>';
    const g = this.g, food = !!FOOD[it.def], row = (z, a, why, c = '') => `<button class="z-row" data-z="own:${z}"${why ? ' disabled' : ''}><span>${a}${why ? `<small>${esc(why)}</small>` : ''}</span><span>${c}</span></button>`, p = this.price || worth(it), n = limits(it);
    let h = `<h3>${esc(title(it))}</h3><p>${food ? gist(it.def, FOOD[it.def][1]) : esc(GOODS[it.def][5])}</p><div class="z-row"><span>${this.where(it)}<small>${HOW[it.by] || 'Found'}${it.place ? ' · ' + esc(it.place) : ''}</small></span><span>${food ? it.q + ' left' : COND[it.cond] + ' · worth ' + rand(worth(it))}</span></div>`;
    if (food) h += row('hold:' + it.id, 'Take it in your hand', it.at !== 'bag' ? 'It is in the fridge at home' : ''); else { if(it.def==='board')h+=row('skate:'+it.id,'Ride skateboard',this.w.skate?.why(it)||''); if (GOODS[it.def][6]) h += it.at === 'worn' ? row('off', 'Take it off', '') : row('wear:' + it.id, 'Wear it', g.why(it, 'wear')); if (it.at !== 'bag') h += row('move:bag:' + it.id, 'Put it in your shoulder bag', g.why(it, 'bag') || this.far(it)); if (it.at !== g.carAt) h += row('move:car:' + it.id, 'Put it in the car', g.why(it, 'car') || (this.l.haul.nearCar() ? '' : 'The car is not here')); if (!it.at.startsWith('shelf')) h += row('move:shelf:' + it.id, 'Put it on your shelf', g.why(it, 'show') || (this.own() ? '' : 'Do this at your own place')); if (it.at !== 'home') h += row('move:home:' + it.id, 'Store it at home', g.why(it, 'home') || (this.own() ? '' : 'Do this at your own place'));
      const no = g.why(it, 'sell'); h += `<h4>Sell on Stoep Market</h4>` + (no ? `<div class="z-row"><span>Not now<small>${esc(no)}</small></span></div>` : `<div class="z-row"><span>Your price<small>Sells in about ${hours(wait(it, p))}</small></span><span class="z-step"><button class="z-btn" data-z="own:price:-1" aria-label="Lower"${p <= n[0] ? ' disabled' : ''}>−</button><b>${rand(p)}</b><button class="z-btn" data-z="own:price:1" aria-label="Higher"${p >= n[1] ? ' disabled' : ''}>+</button></span></div>` + row('sell:' + it.id, 'List it for ' + rand(p), '')); }
    return h + row('drop:' + it.id, 'Throw it away', g.why(it, 'drop')) + row('pick:0', this.bagView?'Back to shoulder bag':'Back to all things', '');
  }
  /* are you in a home of your own, and not in somebody else's? */
  own() { const H = this.w.home; return !!H && (!H.visit || !!this.w.indoors?.deeds.owns(H.I)); }
  /* why you cannot reach a thing from where you stand, or '' */
  far(it) { return it.at === 'bag' ? '' : isCargoAt(it.at) ? this.g.cargoReach(it)?'':'Open the boot of that vehicle first' : this.own() ? '' : 'It is at home'; }
  step(it, d) { const [lo, hi] = limits(it), p = this.price || worth(it), s = Math.max(1, Math.round(worth(it) * .1)); this.price = Math.max(lo, Math.min(hi, p + d * s)); }
  act(a) {
    const w = this.w, g = this.g, [k, v, x] = a.split(':'); if(k==='skate'){const it=g.get(v),why=w.skate?.why(it);if(why)return w.shell.note(why);w.shell.pause(false);const r=w.skate.start(it);w.say(r.msg,3000);return;} if (k === 'buy') return this.buy(+v); if (k === 'try') return this.tryOn(+v); if (k === 'fit') return this.mirror(v); if (k === 'tint') return this.mirror(this.fit?.q.key, v); if (k === 'keep') return this.keep(); if(k==='bagview'){this.bagView=!this.bagView;this.kind='All';this.pick=0;} else if(k==='bagstyle'&&['crossbody','duffel'].includes(v)){g.d.carryBagStyle=v;this.carry.sync(g);} else if(k==='bagvisual'){g.d.showCarryBag=!bagVisible(g);this.carry.sync(g);} else if (k === 'kind') this.kind = v; else if (k === 'pick') { this.pick = +v; this.price = 0; } else if (k === 'price') { const it = g.get(this.pick); if (it) this.step(it, +v); } else if (k === 'sell') { const it = g.get(v), l = it && g.list(v, this.price || worth(it)); this.pick = 0; this.price = 0; if (l) w.say(`Listed for ${rand(l.price)}`, 2200); } else if (k === 'cancel') { const it = g.cancel(v); if (it) w.say(`${title(it)} is back ${it.at === 'bag' ? 'in your bag' : 'at home'}`, 2600); }
    else if (k === 'wear') { const it = g.get(v); if (it && g.move(v, 'worn')) this.dress(it); } else if (k === 'bag') this.another(); else if (k === 'off') { g.takeOff(); w.life.daily.wear(Math.max(0, w.life.daily.me.outfit), true); } else if (k === 'move') { const it = g.get(x); if(it&&this.l.cargo&&(v==='car'||isCargoAt(it.at))){const q=this.l.cargo.moveFromThings(it,v);if(!q.ok){w.shell.note(q.msg||'Open this vehicle’s boot and check your bag space.');return;}}else if (it && (v === 'car' || v === 'bag' ? !this.far(it) && (v !== 'car' || this.l.haul.nearCar()) : this.own())) g.move(x, v); } else if (k === 'drop') { g.drop(v); this.pick = 0; } else if (k === 'hold') { const it = g.get(v); if (it?.at === 'bag') { w.shell.pause(false); w.life.daily.hold(it.def); return this.save(); } }
    this.carry.sync(g); this.save(); if (w.shell.paused) { const i = [...w.shell.$.page.querySelectorAll('button')].indexOf(document.activeElement); w.shell.page('things'); w.shell.$.page.querySelectorAll('button')[Math.max(0, k === 'pick' || k === 'sell' ? 0 : i)]?.focus({ preventScroll: true }); }
  }
  dress(it, quiet) { const G = GOODS[it.def]; return this.d.style(G[0], G[6], '#' + G[4].toString(16).padStart(6, '0'), quiet); }
  /* what the phone's Market app may see and do. Prices on its slider run from the lowest to the highest a thing may be listed for. */
  phone() {
    const g = this.g, at = (it, v) => { const [lo, hi] = limits(it); return Math.round(lo + (hi - lo) * v); }, find = id => g.get(id);
    return { listings: () => g.active().map(l => ({ id: l.id, name: title(l), price: rand(l.price), left: 'sells in about ' + hours(g.left(l)) })), sold: () => g.d.list.filter(l => l.state === 'sold').slice(-8).reverse().map(l => ({ name: title(l), buyer: l.buyer, price: rand(l.price) })), sellable: () => g.items.filter(i => GOODS[i.def] && i.at !== 'market' && i.at !== 'worn').sort((a, b) => b.id - a.id).map(i => ({ id: i.id, name: title(i), worth: rand(worth(i)) })),
      item: id => { const it = find(id); return it && { name: title(it), cond: COND[it.cond], worth: rand(worth(it)), why: g.why(it, 'sell'), start: (worth(it) - limits(it)[0]) / (limits(it)[1] - limits(it)[0]) }; }, quote: (id, v) => { const it = find(id), p = at(it, v); return { price: rand(p), time: hours(wait(it, p)) }; }, list: (id, v) => { const it = find(id), l = it && g.list(id, at(it, v)); this.save(); return l && 'Listed for ' + rand(l.price); }, cancel: id => { const it = g.cancel(id); this.save(); return it && title(it) + ' is back'; } };
  }
  dispose() { this.closeFitting(); this.carry.dispose(); for (const o of this.lying.values()) wipe(o.mesh); this.lying.clear(); }
}
