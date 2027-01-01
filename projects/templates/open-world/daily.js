import {chapterEvent} from './chapter-one.js';
import { shopAccess, shopHours, shopClock } from './shop-hours.js';
// An ordinary day in South Africa: food you buy at a real shop, hold and eat; a tank that runs down and real petrol stations with an attendant; your flat, with a bed, a fridge and a
// wardrobe; and real places worth stopping at. Rules and words are in daily-rules.js; life.js owns the save, the people and what E does.
import { chained } from './invented.js';
import { BRAAI } from './suite-rooms.js';
import { ROOF,toHome } from './homeplan.js';
import { PANTRY_SITE,isPantryFood,pantryRows,welcomePantry } from './suite-pantry.js';
import * as THREE from 'three';
import { BREE } from './penthouse.js';
import { awake } from './streetlife.js';
import { Custody } from './custody.js';
import { Errands } from './errands.js';
import { Belongings } from './belongings.js';
import { GOODS, stock } from './goods.js';
import { heldTextureId, heldTexturePath } from './package-art.js';
import { verb, FOOD, DRINK, OUTFITS, SETS, wearSet, PETROL, SIGHT, PROVINCE, provinceOf, menu, spaza, tank, burn, sightNote, kindName, famous, wake } from './daily-rules.js';

/* the forecourt's concrete: flat, with its edges eased into the ground so a car rolls on */
const CUTS = { fade: 'short03', crop: 'short02', shave: 'none' };
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), STAY = 420, mats = new Map();
const mat = (c, r = 0.75) => { const k = c + '/' + r; return mats.get(k) || mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r })).get(k); };
// One shared optional side-label material; no changes to food geometry, bites, inventory, or caps.
let sodaLabelMaterial;
function drinkMaterial(name,shape,col) {
  if (!heldTextureId(name,shape)) return mat(col,shape==='cup' ? .8 : .3);
  if (!sodaLabelMaterial) {
    sodaLabelMaterial = new THREE.MeshStandardMaterial({ color:col, roughness:.3 });
    if(typeof Image==='function' && typeof document!=='undefined') {
      const image=new Image();
      image.onload=()=>{if(image.naturalWidth!==1024||image.naturalHeight!==512)return;const map=new THREE.Texture(image);map.colorSpace=THREE.SRGBColorSpace;map.needsUpdate=true;sodaLabelMaterial.color.set(0xffffff);sodaLabelMaterial.map=map;sodaLabelMaterial.needsUpdate=true;};
      image.src=new URL(heldTexturePath(heldTextureId(name,shape)),document.baseURI).href;
    }
  }
  return [sodaLabelMaterial,mat(0xc9cdd0,.4),mat(0xc9cdd0,.4)];
}
/* one thing you can hold. Its parts are ordered so that each bite takes the next one away. */
export function foodMesh(name) {
  const [, , shape, n, col] = FOOD[name], g = new THREE.Group(), bits = [], put = (geo, m, x = 0, y = 0, z = 0, bite = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); if (bite) bits.push(o); return o; }, paper = mat(0xf4f1e8, 0.9);
  if (shape === 'roll' || shape === 'stick') { const L = shape === 'roll' ? 0.24 : 0.2, r = shape === 'roll' ? 0.034 : 0.012; for (let i = n - 1; i >= 0; i--) { put(new THREE.CylinderGeometry(r * (i === n - 1 ? 0.8 : 1), r, L / n * 1.02, 12).rotateX(Math.PI / 2), mat(col), 0, 0, (i + 0.5) * L / n - 0.06); if (shape === 'roll' && r > 0.02) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, L / n), mat(0x9c3b22)); f.position.y = 0.028; bits.at(-1).add(f); } } if (shape === 'roll') put(new THREE.CylinderGeometry(0.038, 0.038, 0.1, 12, 1, true).rotateX(Math.PI / 2), paper, 0, 0, -0.03, false); }
  else if (shape === 'cup' || shape === 'can') { const cup = shape === 'cup'; put(new THREE.CylinderGeometry(cup ? 0.04 : 0.032, cup ? 0.03 : 0.032, cup ? 0.115 : 0.12, 18), drinkMaterial(name,shape,col), 0, 0.02, 0, false); put(new THREE.CylinderGeometry(cup ? 0.042 : 0.026, cup ? 0.042 : 0.032, 0.012, 18), mat(cup ? 0x2a1c14 : 0xc9cdd0, 0.4), 0, cup ? 0.082 : 0.086, 0, false); if (cup) put(new THREE.CylinderGeometry(0.0375, 0.034, 0.05, 18), mat(0x8a5a36), 0, 0.02, 0, false); }
  else if (shape === 'bowl' || shape === 'wrap') { put(new THREE.CylinderGeometry(0.075, 0.05, 0.045, 18), shape === 'bowl' ? mat(0xf5f3ee, 0.6) : paper, 0, 0, 0.02, false); for (let i = 0; i < n; i++) { const a = i / n * 6.28, k = put(shape === 'bowl' ? new THREE.SphereGeometry(0.036, 10, 8) : new THREE.BoxGeometry(0.02, 0.09, 0.02), mat(i % 2 ? col : 0xa24a22), Math.cos(a) * 0.03, 0.03, 0.02 + Math.sin(a) * 0.03); k.rotation.set(0.3 * Math.sin(a), a, 0.3 * Math.cos(a)); } }
  else if (shape === 'block') { for (let i = 0; i < n; i++) put(new THREE.BoxGeometry(0.047, 0.075, 0.047), mat(col), i % 2 ? 0.025 : -0.025, 0.02, i > 1 ? 0.045 : -0.005); put(new THREE.BoxGeometry(0.07, 0.02, 0.07), mat(0xa2421c), 0, 0.06, 0.02, false); }
  else if (shape === 'tri' || shape === 'pie') {   // a wedge, bitten from the point back: [from, to] along it, 1 at the crust
    const R = .105, A = .44, h = shape === 'pie' ? .026 : .032, crust = mat(0xb9773a), part = (r0, r1, H, m, y = 0) => { const p = new THREE.Shape(), k = 5; for (let i = 0; i <= k; i++) { const t = -A + 2 * A * i / k; p[i ? 'lineTo' : 'moveTo'](Math.sin(t) * r1, Math.cos(t) * r1); } if (r0 < .002) p.lineTo(0, 0); else for (let i = k; i >= 0; i--) { const t = -A + 2 * A * i / k; p.lineTo(Math.sin(t) * r0, Math.cos(t) * r0); } const o = new THREE.Mesh(new THREE.ExtrudeGeometry(p, { depth: H, bevelEnabled: false }).rotateX(Math.PI / 2), m); o.position.y = y + H; o.castShadow = true; return o; };
    for (let i = n - 1; i >= 0; i--) { const r0 = R * i / n, r1 = R * (i + 1) / n, o = new THREE.Group(); o.add(part(r0, r1, h, mat(col)), part(r0, r1, .006, crust, -.005)); if (i === n - 1) o.add(part(R, R + .012, h + .012, crust, -.005)); o.position.set(0, .01, -.06); g.add(o); o.traverse(q => { if (q.isMesh) q.material.side = THREE.DoubleSide; }); bits.push(o); }
  }
  else if (shape === 'kit') { put(new THREE.BoxGeometry(0.17, 0.12, 0.06), mat(col), 0, 0, 0.02); put(new THREE.BoxGeometry(0.06, 0.018, 0.062), mat(0xffffff), 0, 0, 0.021, false); put(new THREE.BoxGeometry(0.018, 0.06, 0.062), mat(0xffffff), 0, 0, 0.021, false); }
  else for (let i = 0; i < n; i++) put(new THREE.SphereGeometry(0.046, 14, 10, i / n * 6.283, 6.283 / n), mat(col), 0, 0.02, 0.02);
  for (const b of bits) if (b.material && b.material.side !== THREE.DoubleSide) b.material.side = THREE.DoubleSide; g.userData.bits = bits; return g;
}

const oclock = h => String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.round(h % 1 * 60)).padStart(2, '0');
export class Daily {
  constructor(life) { this.tables = {}; this.l = life; this.w = life.w; this.held = null; this.bite = 0; this.pump = null; this.places = []; this.slow = 0; this.last = null; this.warned = false; this.own = new Belongings(this); this.law = new Custody(this); this.errands = new Errands(this); if (this.w.a) this.w.a.myLook = look => { try { return this.whole(look); } catch (e) { console.warn('own clothes', e.message); return null; } }; }
  get me() { const m = this.l.data.me ||= {}; if (!m.goods && !m.fridge) m.fridge = ['Milk tart', 'Naartjie', 'Cold drink']; if (m.fuel == null || !m.seen) { m.fuel ??= 0.62; m.outfit ??= -1; m.seen ||= {}; m.nights ??= 0; } return m; }
  get goods() { return this.own.g; }
  prov() { const p = this.w.latLon(); return provinceOf(p.lat, p.lon); }
  local() { return spaza(this.prov()); }
  get cash() { return this.w.play.record.credits; }
  spend(n) { if (this.cash < n) { this.w.shell.note('Not enough money'); return false; } this.l.pay(-n); return true; }

  // ---------- food ----------
  give(name) { if (!FOOD[name]) return; if (this.held || this.w.driving) this.goods.add(name, { by: 'bought' }); else this.hold(name, 'bought'); this.l.save(); }
  fits(name) { return !(this.held || this.w.driving) || this.goods.room > 0 || this.goods.food().some(i => i.def === name); }
  /* out of the bag and into the hand: the record moves with it, so a closed page never eats your lunch */
  hold(name, by = '') { this.away(true); const it = by ? null : this.goods.food().find(i => i.def === name); if (by) this.goods.add(name, { at: 'hand', by });   /* bought: straight into the hand, also with a full bag */ else if (it) { this.goods.use(it.id); this.goods.add(name, { at: 'hand', by: it.by }); } const P = this.me.part, left = P?.[name] || FOOD[name][3]; if (P) delete P[name]; this.held = { name, left, mesh: foodMesh(name), root: new THREE.Group() }; this.bites(); this.held.root.add(this.held.mesh); this.held.root.rotation.order = 'YXZ'; this.l.group.add(this.held.root); this.w.brawl.holster(); }
  /* what is still on it */
  bites() { const h = this.held, bits = h.mesh.userData.bits || [], gone = Math.round(bits.length * (1 - h.left / FOOD[h.name][3])); bits.forEach((b, i) => { b.visible = i >= gone; }); }
  /* put back in the bag (keep) or gone. What is half eaten stays half eaten */
  away(keep) { const h = this.held; if (!h) return; h.root.removeFromParent(); h.root.traverse(o => o.geometry?.dispose()); this.held = null; this.biteT = 0; const it = this.goods.in('hand')[0]; if (it) this.goods.use(it.id); if (keep && h.left > 0 && h.left < FOOD[h.name][3]) (this.me.part ||= {})[h.name] = h.left; if (keep && h.left > 0) this.goods.add(h.name, { by: 'bought', keep: true }); }   /* there is always room for what you were eating: it never ends up in a fridge across town */
  bag() { return this.goods.food().map(i => [i.def, i.q]); }
  fridge() { return this.goods.food('fridge').flatMap(i => Array(i.q).fill(i.def)); }
  /* H: food away, or the next thing out of the bag */
  swap() { if (this.held) { this.away(true); this.l.save(); return this.w.say('Put away', 1500); } const [n] = this.bag()[0] || []; if (!n) return this.w.say('Nothing to eat on you. Spazas, cafés and garages sell food', 3200); this.hold(n); this.w.say(n, 1500); }
  eat() { const h = this.held; if (!h || this.biteT > 0) return; this.biteT = 1.15; this.bitten = false; this.w.a.hap?.(); }
  stepFood(dt) {
    const h = this.held, w = this.w, P = w.a.player; if (!h) return; if (w.driving || w.tour.mode || w.walker.swimming || w.brawl.weapon !== 'fists') { this.away(true); return; }
    h.root.visible = !w.a.phone?.open;
    if (this.biteT > 0) {
      this.biteT -= dt;
      if (!this.bitten && this.biteT < 0.62) { this.bitten = true; h.left--; this.bites(); const max = P.maxHp || 120; P.hp = Math.max(FOOD[h.name][1] < 0 ? Math.min(5, P.hp ?? max) : 0, Math.min(max, (P.hp ?? max) + FOOD[h.name][1] / FOOD[h.name][3])); }
      if (this.biteT <= 0) { if (h.left <= 0) { const n = h.name; if (this.l.night.had(n)) { this.away(false); this.l.save(); return; } this.l.gyms.ate(n, FOOD[n][1], DRINK.test(n)); this.away(false); this.me.eaten = (this.me.eaten || 0) + 1; this.l.save(); w.say(this.me.eaten % 5 === 1 ? n + '. That is better' : n + ' finished', 1800); } }
    }
  }

  /* the arm: held in front of you, up to the mouth for a bite (the street's character state, brawl.js) */
  pose(st) { const h = this.held; if (!h || !st || typeof st !== 'object' || st.act || !h.root.visible) return; st.act = this.biteT > 0 ? DRINK.test(h.name) ? 'drink' : 'eat' : 'carry1'; st.actT = this.biteT > 0 ? 1.15 - this.biteT : 1; st.actHold = this.biteT <= 0; }
  /* indoors you look through your own eyes: it is held up in front of you, and comes to your mouth */
  inFront() { const h = this.held; if (!h || this.w.a.character.root.visible || !(this.w.home || this.w.inShop)) return; const cam = this.w.a.camera, up = this.biteT > 0 ? Math.sin(Math.min(1, (1.15 - this.biteT) / .36) * Math.PI / 2) * Math.min(1, this.biteT / .4) : 0, drink = DRINK.test(h.name), t = performance.now() / 1000; h.root.position.copy(cam.position).add(V.set(.2 - .16 * up, -.2 + .1 * up + Math.sin(t * 1.7) * .004, -.42 + .14 * up).applyQuaternion(cam.quaternion)); cam.getWorldDirection(V2); h.root.rotation.set(drink ? -1.1 * up : -.12, Math.atan2(V2.x, V2.z) + (drink ? 0 : Math.PI * .8 * up), 0); }
  /* after the body has moved: the food sits in the palm of whichever hand is really drawn */
  late(yaw) {
    const h = this.held; if (!h) return; const c = this.w.a.player.character, m = c.model, hand = m?.boneOf?.('hand.R') || c.armR.end, low = m?.boneOf?.('lowArm.R') || c.armR.lo; hand.updateWorldMatrix(true, false); low.updateWorldMatrix(true, false); V.setFromMatrixPosition(hand.matrixWorld); V2.setFromMatrixPosition(low.matrixWorld); V2.subVectors(V, V2).normalize();
    const up = this.biteT > 0 ? Math.sin(Math.min(1, (1.15 - this.biteT) / 0.36) * Math.PI / 2) * Math.min(1, this.biteT / 0.4) : 0, drink = DRINK.test(h.name); h.root.position.copy(V).addScaledVector(V2, m ? 0.085 : 0.02); h.root.position.x += Math.sin(yaw) * 0.03; h.root.position.z += Math.cos(yaw) * 0.03; h.root.position.y += 0.025; h.root.rotation.set(drink ? -1.1 * up : -0.12, yaw + (drink ? 0 : Math.PI * 0.8 * up), 0);
  }

  // ---------- petrol ----------
  get litres() { return this.me.fuel * tank(this.w.car.clsId); }
  get dry() { return this.w.driving && this.me.fuel <= 0; }
  stepFuel(dt) {
    const w = this.w, c = w.car; if (!w.driving || this.l.rides.on) { this.last = null; this.pump = null; return; } const sig = c.clsId + '|' + Math.round((c.hue || 0) * 500); if (this.sig && this.sig !== sig) { this.me.fuel = 0.25 + (Math.abs(Math.sin(c.x * 12.9 + c.z * 78.2)) * 0.6); this.warned = false; } this.sig = sig;
    if (this.last) { const d = Math.hypot(c.x - this.last.x, c.z - this.last.z); if (d < 12) this.me.fuel = Math.max(0, this.me.fuel - burn(c.clsId, d, c.aLong / 7) / tank(c.clsId)); } this.last = { x: c.x, z: c.z };
    if (this.me.fuel < 0.14 && !this.warned) { this.warned = true; const s = this.station(); w.say(s ? `Low on petrol · ${s.name}, ${s.d < 950 ? Math.round(s.d / 10) * 10 + ' m' : (s.d / 1000).toFixed(1) + ' km'}` : 'Low on petrol', 5000); } if (this.me.fuel > 0.2) this.warned = false;
    const p = this.pump; if (!p) return; if (Math.abs(c.speed) > 0.6 || Math.hypot(p.x - c.x, p.z - c.z) > 13) { this.pump = null; w.say(p.litres.toFixed(1) + ' litres · R ' + Math.round(p.paid), 2600); this.l.save(); return; }
    const add = Math.min(dt * 9, p.want - p.litres), cost = add * PETROL; if (this.cash < cost) p.want = p.litres; else { p.litres += add; p.paid += cost; p.owe += cost; this.me.fuel = Math.min(1, this.me.fuel + add / tank(c.clsId)); if (p.owe >= 1) { const r = Math.floor(p.owe); w.play.record.credits -= r; p.owe -= r; } }
    if (p.litres >= p.want - 0.001) { this.pump = null; w.play.save(); this.l.save(); w.say(p.litres.toFixed(1) + ' litres · R ' + Math.round(p.paid) + ' · drive safe', 3200); w.a.hap?.(); this.l.event = 'fuel'; }
  }
  /* forecourts in the tiles around you (built by places.js) */
  *pumps() { for (const t of this.w.tiles.values()) for (const p of t.pumps || []) yield p; }
  station() { const w = this.w, me = w.focus(); let best = null; for (const p of this.pumps()) { const d = Math.hypot(p.x - me.x, p.z - me.z); if (!best || d < best.d) best = { ...p, d }; } if (!best && w.land?.on) for (const p of w.land.pois(me.x, me.z, 30000, q => q.k === 'amenity:fuel')) { const d = Math.hypot(p.x - me.x, p.z - me.z); if (!best || d < best.d) best = { x: p.x, z: p.z, name: p.n || 'Petrol station', d }; } return best; }
  at(r) { const me = this.w.driving ? this.w.car : this.w.walker; let best = null, bd = r; for (const p of this.pumps()) for (const [x, z] of p.spots) { const d = Math.hypot(x - me.x, z - me.z); if (d < bd) { bd = d; best = { ...p, x, z }; } } return best; }
  forecourt(p) {
    const w = this.w, c = w.car, T = tank(c.clsId), room = T * (1 - this.me.fuel), full = Math.ceil(room * PETROL); this.here = p; if (!w.driving) return this.menuAt(p.name, 'amenity:fuel', 'Petrol station shop');
    w.shell.talk(p.attendant || 'Attendant', p.name, room < 1 ? 'She is full to the neck already. Shall I do the windscreen?' : `Unleaded is R ${PETROL.toFixed(2)} a litre. You have ${Math.round(this.litres)} of ${T}. Fill her up?`, [...(room >= 1 ? [['life:fuel:full', 'Fill up', 'R ' + full], ...(full > 200 ? [['life:fuel:200', 'R 200 worth', (200 / PETROL).toFixed(1) + ' L']] : [])] : []), ['life:fuel:wash', 'Oil, water, windscreen', 'R 10 tip'], ['close', 'Drive on']], p.name);
  }
  fuel(a) {
    const w = this.w, c = w.car, p = this.here; w.play.close();
    if (a === 'call') { const cost = Math.min(180, Math.max(0, this.cash)); if (cost) this.l.pay(-cost); this.me.fuel = Math.min(1, 10 / tank(c.clsId)); this.l.save(); return w.say(cost ? 'Ten litres in a cold drink bottle · R ' + cost : 'Pay me when you can, says the driver', 4200); }
    if (a === 'wash') { if (this.spend(10)) { this.me.shine = 1; w.say('Clean glass, right pressures. Sharp sharp', 2800); } return; }
    const room = tank(c.clsId) * (1 - this.me.fuel), want = Math.min(room, (a === 'full' ? 1e9 : +a) / PETROL, this.cash / PETROL); if (want < 0.2) return w.shell.note('Not enough money'); this.pump = { x: p?.x ?? c.x, z: p?.z ?? c.z, want, litres: 0, paid: 0, owe: 0 };
  }

  // ---------- real shopfronts, beds and sights ----------
  menuAt(name, k, role, got) {
    const prov = this.prov(), list = menu(k, prov, name in this.tables ? name : undefined); this.shopAt = { name, k, role, prov }; if (!list) return; this.w.shell.menu(name, role, list, this.cash, got, 'life:take:');
  }
  take(i) { const s = this.shopAt, g = s && menu(s.k, s.prov, s.name in this.tables ? s.name : undefined)[i]; if (!g) return; if (!this.fits(g[0])) return this.w.shell.note('Your bag is full'); if (!this.spend(g[1])) return; this.l.event = 'buy'; this.give(g[0]); if(FOOD[g[0]])chapterEvent(this.w,'food'); this.menuAt(s.name, s.k, s.role, g[0]); }
  sight(p) {
    const w = this.w, m = this.me, first = !m.seen[p.id], ll = w.frame.toLatLon(p.x, p.z), pr = provinceOf(ll.lat, ll.lon); if (first) { m.seen[p.id] = [p.n, p.k, pr]; this.l.pay(famous(p.n) ? 200 : 60); this.l.save(); w.a.hap?.(); }
    w.shell.talk(p.n, '', sightNote(p.n, p.k), [['close', first ? 'Take a photo' : 'Walk on', first ? '+ R ' + (famous(p.n) ? 200 : 60) : '']], kindName(p.k) + ' · ' + PROVINCE[pr]);
  }
  stay(p) { this.w.shell.talk(p.n, 'Reception', 'One room left, breakfast is at seven and the geyser needs ten minutes.', [['life:stay:7', 'Sleep until morning', 'R ' + STAY], ['life:stay:18', 'Nap until evening', 'R ' + STAY], ['close', 'Just looking']], kindName(p.k)); this.bill = STAY; }
  sleep(hour, free) {
    const w = this.w, sh = w.shell; w.play.close(); if (!free && !this.spend(this.bill || STAY)) return; const P = w.a.player; sh.fade(() => { w.a.env.set({ time: hour }); w.nightfall({rest:true}); this.l.gyms.rested(8); P.hp = P.maxHp || 120; this.me.nights++; if (w.police) w.police.heat = 0; if (free === true && this.fridge().length < 6) for (const n of ['Loaf of bread', 'Cold drink']) this.goods.add(n, { at: 'fridge', by: 'bought' }); this.l.save(); w.save(); sh.card(hour < 12 ? 'Good morning' : 'Good evening', (free === true ? 'Your place' : free ? 'Your room' : 'Rested') + ' · game saved', true); });
  }

  // ---------- home ----------
  /* the flat in its own coordinates: where to stand, how close, what E does */
  spots() { return [[5.27, -3.3, 1.7, 'Sleep', 'bed'], [-5, -6.2, 1.6, 'Open the fridge', 'fridge'], [2.9, -6.6, 1.1, 'Change clothes', 'wardrobe'], [3.05, 1.25, 1.35, 'Look at your shelf', 'shelf'], [5.45, 2.2, 1.5, 'Use the computer', 'desk'], [-2.85,1.0,1.45,'Sit on the couch','couch'], [4.5,-.2,1.05,'Wash your face','basin'], [5.0,-1.2,.9,'Take a shower','shower'], [BRAAI.x,BRAAI.z-.95,1.35,'Braai','braai'], [0.4, 2.2, 1.2, 'Put a record on', 'music'], [0, 7, 1.6, 'Look at the city', 'view'], ...(ROOF.loungers||[-2.9,-1.3,1.3,2.9].map(x=>[x,17,0])).map(([x,z]) => [x,z-1.22,.83,'Lie on the lounger','lounge:'+x]), ...(this.w.home?.pantry ? [[...PANTRY_SITE,'Open the snack cupboard','pantry']] : []), [0, -6.9, 1.3, 'Take the lift down', 'lift']]; }
  homeAim() {
    const w = this.w, h = w.home; if(w.shell.tv.seated)return {kind:'home',id:'tv',text:'Watch TV · F stand'}; const dx = w.walker.x - h.x, dz = w.walker.z - h.z, c = Math.cos(h.angle), s = Math.sin(h.angle), u = dx * c - dz * s, v = dx * s + dz * c; let best = null, bd = 9; for (const [x, z, r, text, id] of h.spots || this.spots()) { if(h.loftHeight&&w.walker.y-h.y>1.1)continue; const d = Math.hypot(u - x, v - z); if (d < r && d < bd) { bd = d; best = { kind: 'home', id, text }; } } if (this.held && best?.id !== 'lift' && !(w.home.visit && best)) return { kind: 'eat', text: verb(this.held.name) + ' · ' + this.held.name, hold: this.biteT > 0 ? 1 - this.biteT / 1.15 : undefined };   /* food in your hand is the first thing E does in your own place. H puts it away */ return best;
  }
  /* what is in the fridge, each kind once: [place of the first one, name, how many], six to a page */
  shelves() { const l = this.fridge(), m = new Map(); l.forEach((n, i) => { const o = m.get(n); if (o) o[2]++; else m.set(n, [i, n, 1]); }); return [...m.values()]; }
  shelfOf(page = 0) { const l = this.shelves(), n = Math.max(1, Math.ceil(l.length / 6)), k = page % n * 6; return l.slice(k, k + 6); }
  refreshPantry(){const h=this.w.home;if(!h?.pantry||h.visit||h.lobby||h.parking)return; if(welcomePantry(this.goods,this.me))this.l.save();h.updatePantry?.(this.goods.food('fridge'));}
  pantryNear(){const w=this.w,h=w.home;if(!h?.pantry||h.visit||h.lobby||h.parking||Math.abs(w.walker.y-h.y)>.9)return false;const [x,z]=toHome(h,w.walker.x,w.walker.z);return Math.hypot(x-PANTRY_SITE[0],z-PANTRY_SITE[1])<=PANTRY_SITE[2]+.25;}
  openPantry(page=0){const w=this.w;if(!this.pantryNear())return w.say('Go back to your kitchen cupboard',1800);this.refreshPantry();const ls=pantryRows(this.goods),n=Math.max(1,Math.ceil(ls.length/6)),r=ls.slice((page%n)*6,(page%n)*6+6);return w.shell.talk('Snack cupboard',w.home.name,ls.length?'Your home groceries. Take one to eat or drink.':'Empty for now. Bring groceries home.',[...r.map(it=>['life:pantry:'+it.id,it.def,it.q>1?it.q+' of them':'']),...(ls.length>6?[['life:pantry:p'+((page+1)%n),'More groceries']]:[]),...(this.bag().length?[['life:stock','Put my shopping in home storage']]:[]),['close','Close it']],ls.reduce((n,it)=>n+it.q,0)+' snacks');}
  takePantry(id){const w=this.w;if(!this.pantryNear())return false;const it=this.goods.get(id);if(!it||it.at!=='fridge'||!isPantryFood(it.def)||it.q<=0||!this.fits(it.def))return false;const name=it.def;if(!this.goods.use(it.id))return false;w.play.close();this.give(name);this.refreshPantry();return true;}
  homeUse(id, own, page = 0) {
    const w = this.w, sh = w.shell, m = this.me; if (w.home.visit && !own) return w.indoors.do(id); if (w.home.parking && id !== 'lift') return w.home.use(id); if (w.home.lobby && w.homes.use(id)) return; if (id === 'lift') return w.homes.down(); if (id === 'bed') return sh.talk('Your bed', w.home.name, 'The city hums, but not loudly.', [['life:sleep:7', 'Sleep until morning'], ['life:sleep:18', 'Nap until evening'], ['close', 'Not tired']], 'Saves the game');
    if (id==='pantry')return this.openPantry(page);
    if (id === 'fridge') return sh.talk('Fridge', w.home.name, this.fridge().length ? 'What is left:' : 'A light bulb and half a lemon. Bring something home.', [...this.shelfOf(page).map(([i, n, q]) => ['life:fridge:' + i, n, q > 1 ? q + ' of them' : '']), ...(this.shelves().length > 6 ? [['life:fridge:p' + (page + 1), 'Look further back']] : []), ...(this.bag().length ? [['life:stock', 'Put my shopping in']] : []), ['close', 'Close it']], this.fridge().length + ' things');
    if (id === 'wardrobe') return this.own.mirror();
    if (id === 'shelf') { this.own.pick = 0; sh.pause(true); return sh.page('things'); }
    if (id.startsWith('lounge:')) return w.sitting.lounger(w.home, +id.slice(7)); if (id === 'desk') return sh.computer.open(); if(id==='couch')return sh.tv.sit(); if(id==='tv')return sh.tv.watch(); if (id === 'basin') { w.say('Cold water. Better', 1800); return w.a.hap?.(); } if (id === 'shower') { return sh.fade(() => { m.clean = w.a.env.p.time; const P = w.a.player; P.hp = Math.min(P.maxHp || 120, (P.hp ?? 120) + 15); this.l.save(); w.say('Clean, and the geyser held out', 2600); }); } if (id === 'braai') return this.braai(); if (id === 'music') { return this.music(!this.beat); } if (id === 'view') { if(w.homes.welcome.view())return; if(w.regionKey==='johannesburg'&&w.home.small)return w.say('Braamfontein, above the traffic',3800); if(w.regionKey==='durban'&&w.home.small)return w.say('The Indian Ocean beyond the rooftops',3800); const T = w.a.env.p.time; return w.say(T > 19 || T < 5.5 ? 'Table Bay in the dark, every ship a small street' : T > 16.8 ? 'Signal Hill is about to eat the sun' : 'The mountain has its cloth on, or it does not. Look left', 3800); }
  }
  /* the fire on the terrace: put the wors on, wait for it, take it off */
  braai() {
    const w = this.w, T = performance.now(); if (!this.coals) { this.coals = T; w.a.hap?.(); return w.say('Wors on. Give it a few seconds', 2600); }
    const t = (T - this.coals) / 1000; if (t < 7) return w.say('Not yet. Leave it alone', 1800); this.coals = 0; if (!this.fits('Boerewors roll')) return w.say('Your hands and your bag are full', 2400);
    if (!this.held) { this.goods.add('Boerewors roll', { by: 'bought' }); this.hold('Boerewors roll'); } else this.goods.add('Boerewors roll', { by: 'bought' }); this.l.save(); w.say(t > 40 ? 'A bit black on one side' : 'Off the fire at the right moment', 2600);
  }
  /* a slow two-chord vamp for the record player: sine keys and a soft bass, quiet, stops when you leave */
  music(on) { clearInterval(this.beat); this.beat = 0; if (this.gain) { this.gain.gain.setTargetAtTime(0, this.gain.context.currentTime, 0.2); this.gain = null; } if (!on) return this.w.say('Needle up', 1400); const C = this.ctx ||= new AudioContext(), g = this.gain = C.createGain(); C.resume?.(); g.gain.value = 0.06; g.connect(C.destination); let i = 0; const note = (f, t, l, v, type) => { const o = C.createOscillator(), e = C.createGain(); o.type = type; o.frequency.value = f; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + 0.02); e.gain.exponentialRampToValueAtTime(0.001, t + l); o.connect(e).connect(g); o.start(t); o.stop(t + l + 0.05); }, CH = [[349.2, 440, 523.3, 659.3], [392, 466.2, 587.3, 698.5], [261.6, 329.6, 392, 493.9], [293.7, 349.2, 440, 523.3]], B = [87.3, 98, 130.8, 73.4]; const bar = () => { const t = C.currentTime + 0.05, k = i++ % 4; for (const [n, f] of CH[k].entries()) { note(f, t + n * 0.02, 1.5, 0.3, 'sine'); note(f, t + 1.05 + n * 0.015, 0.7, 0.2, 'sine'); } note(B[k], t, 0.9, 0.7, 'triangle'); note(B[k] * 1.5, t + 1.4, 0.5, 0.45, 'triangle'); }; bar(); this.beat = setInterval(bar, 2100); this.w.say('Side A', 1600); }
  cut(i) { return SETS[OUTFITS[i][0]] || [OUTFITS[i][1], ['female_casualsuit01', 'female_elegantsuit01', 'female_elegantsuit01', 'female_casualsuit01', 'female_casualsuit02', 'female_casualsuit02'][i]]; }
  async wear(i, quiet) {
    const o = OUTFITS[i]; this.w.play.close(); if (!o) return; this.me.outfit = i; this.goods.takeOff(); this.l.save(); if(!quiet)chapterEvent(this.w,'outfit'); return this.style(o[0], this.cut(i), this.me.tint?.[i] || o[2], quiet);
  }
  /* the first body of the day is made with your own clothes and hair already on it. They used to be put on one after the other, so you changed in front of everybody. */
  whole(look) {
    const L = structuredClone(look), m = this.me, on = this.goods.in('worn')[0], G = on && GOODS[on.def], o = OUTFITS[m.outfit]; let fit = null; if (G?.[6]) fit = [G[6], '#' + G[4].toString(16).padStart(6, '0')]; else if (m.outfit >= 0 && o) fit = [this.cut(m.outfit), m.tint?.[m.outfit] || o[2]];
    if (fit && L.suit) { this.put(L, ...fit); this.w.a.player?.character?.mats[0].color.set(fit[1]); } if (m.hair && L.hair && CUTS[m.hair]) { L.hair = { ...L.hair, style: CUTS[m.hair] }; } this.dressed = this.trimmed = this.own.dressed = true; return L;
  }
  put(base, pair, color) { const set = pair[base.base === 'female' ? 1 : 0]; if (typeof set === 'object') return wearSet(base, set, color); if (base.head) base.head = { ...base.head, style: 'none' }; return Object.assign(base, { suit: { ...base.suit, style: pair[base.base === 'female' ? 1 : 0], color }, top: { ...base.top, style: 'none' }, bottom: { ...base.bottom, style: 'none' }, ...(base.outer ? { outer: { ...base.outer, style: 'none' } } : null) }); }
  /* the same clothes on a changed body (gym.js) */
  /* a haircut: a new head of hair on the same person, kept for next time. True when it worked. */
  async hair(v) { const T = this.w.a.bchars?.userT, L = T?.look; if (!L?.hair) return false; const style = CUTS[v]; if (!style) return false; await this.shape({ hair: { ...L.hair, style } }); const ok = this.w.a.bchars.userT !== T; if (ok) { this.me.hair = v; this.l.save(); chapterEvent(this.w,'cut'); } return ok; }
  async shape(s) { const bc = this.w.a.bchars, P = this.w.a.player; if (!bc?.h || bc.busy || bc.building || !bc.userT?.look) return; const look = { ...structuredClone(bc.userT.look), ...s }; bc.building = true; try { const T = await bc.makeTemplate(look, 'you'); bc.userT = T; bc.swap(P, T, true); } catch (e) { console.warn('shape', e.message); } finally { bc.building = false; } }
  // Latest requested outfit wins. The Human builder is shared with NPCs; never
  // enqueue a trail of obsolete preview jobs or let an old bake swap in later.
  cancelStyle() { this.styleRevision = (this.styleRevision || 0) + 1; this.stylePending?.done(false); this.stylePending = null; }
  style(name, pair, color, quiet, options = {}) {
    this.cancelStyle();
    if(!options.preview)this.committedStyle=[name,pair,color,quiet];
    const rev = this.styleRevision;
    return new Promise(done => {
      this.stylePending = {name,pair,color,quiet,options,rev,done,started:performance.now()};
      if (!this.styleWorking) void this.runStyles();
    });
  }
  async runStyles() {
    this.styleWorking = true;
    const w = this.w, bc = w.a.bchars, P = w.a.player;
    try {
      while (this.stylePending) {
        const r = this.stylePending, valid = () => r.rev === this.styleRevision && (!r.options.valid || r.options.valid());
        const settle = ok => { if (this.stylePending === r) this.stylePending = null; r.done(ok); };
        if (!valid()) { settle(false); continue; }
        // The initial player template or an NPC can already be in flight.
        if (bc && (bc.busy || bc.building || !bc.userT && !bc.failed)) {
          if (performance.now()-r.started>20000){settle(false);continue;}
          await new Promise(resolve => setTimeout(resolve, 50)); continue;
        }
        const base = structuredClone(bc?.userT?.look || {});
        if (!bc?.h || !base.suit) {
          if (valid()) P.character.mats[0].color.set(r.color);
          settle(false); continue;
        }
        this.put(base,r.pair,r.color);
        bc.building = true;
        try {
          const T = await bc.makeTemplate(base,'you',valid);
          if (T && valid()) {
            P.character.mats[0].color.set(r.color);
            // A try-on is a temporary body, never the persisted user template.
            if (!r.options.preview) { bc.userT = T; this.committedStyle=null; }
            const prior=this.previewTemplate;this.previewTemplate=r.options.preview?T:null;
            bc.swap(P,T,true,true);if(prior&&prior!==T)bc.releaseUser(prior);
            if (!r.quiet) w.say(r.name,1800);
            settle(true);
          } else { if(T)bc.releaseUser(T); settle(false); }
        } catch (e) { if(valid()) console.warn('outfit',e.message); settle(false); }
        finally { bc.building = false; }
      }
    } finally { this.styleWorking = false; }
  }
  act(a) {
    const m = this.me, w = this.w, [k, v] = a.split(':'); if (k === 'in') w.indoors.act(a.slice(3)); else if (k === 'spot') this.errands.act(a.slice(5)); else if (k === 'law') this.law.act(v); else if (k === 'ride') this.l.rides.go(+v); else if (k === 'fuel') this.fuel(v); else if (k === 'take') this.take(+v); else if (k === 'stay') this.sleep(+v, false); else if (k === 'sleep') this.sleep(+v, true); else if (k === 'wear') this.wear(+v); else if(k==='pantry'){if(v?.[0]==='p')this.openPantry(Math.max(0,+v.slice(1)||0));else this.takePantry(+v);} else if (k === 'fridge' && v[0] === 'p') this.homeUse('fridge', true, +v.slice(1)); else if (k === 'fridge') { const n = this.fridge()[+v], it = this.goods.food('fridge').find(i => i.def === n); w.play.close(); if (it && this.fits(n)) { this.goods.use(it.id); this.give(n); } } else if (k === 'stock') { for (const it of [...this.goods.food()]) while (it.q > 0 && this.fridge().length < 24) { this.goods.add(it.def, { at: 'fridge', by: it.by }); this.goods.use(it.id); } this.l.save(); w.play.close(); w.say('Fridge full', 1500); } else return false; return true;
  }

  // ---------- what E does ----------
  /* the flat's street door: the kerb point nearest the building, once its streets are in */
  door() { return this.w.homes.L ? this.w.homes.door : null; }
  aim() {
    const w = this.w; if (this.l.rides.on) return this.l.rides.label(); if (w.sitting.on) return w.sitting.on.bonnet ? null : { kind: 'seat', text: 'Sit for half an hour · move to stand' }; const arm = this.law.aim(); if (arm) return arm; if (w.homes?.ride) return null; if (w.home) return !w.play.panel && !w.a.ui.modalOpen() ? this.homeAim() : null; if (!this.l.ready() || w.tour.mode || w.walker.swimming) return null; const me = w.walker;
    if (w.driving) { if (this.pump) return { kind: 'pumping', text: this.pump.litres.toFixed(1) + ' L · R ' + Math.round(this.pump.paid), hold: this.pump.litres / this.pump.want }; if (Math.abs(w.car.speed) > 1.5) return null; const p = this.at(11); if (p) return { kind: 'pump', p, text: 'Petrol at ' + p.name }; if (this.dry) return { kind: 'dry', text: 'Wave someone down for petrol' }; return null; }
    return null;
  }
  /* on foot, after people and stalls: a shopfront, a sight, your own front door, or the food in your hand */
  /* the shop door or stand you are at */
  /* food from this door or table? Tables are remembered by name, so the menu is what lies on them */
  sells(d) { if (d.from !== undefined && d.n) this.tables[d.n] = 1; return menu(d.k, this.prov(), d.from !== undefined ? d.n : undefined); }
  counter(t, bd) { const w = this.w, me = w.walker; let best = null; for (const d of [...(t?.doors || []), ...(t?.vendors || []).filter(v => awake(v.from, v.to, w.a.env.p.time))]) { const q = Math.hypot(d.x - me.x, d.z - me.z); if (q < bd && shopAccess(d,w.a.env.p.time,w.activeShopVisit?.()) && (this.sells(d) || stock(d.k) || /hotel|guest_house|hostel|motel/.test(d.k))) { bd = q; best = d; } } return best; }
  aimFoot() {
    const F = this.w.folk?.aim(); if (F?.kind === 'holdup') return F; const w = this.w, me = w.walker, h = this.door(), wall = w.indoors.aim(), job = this.l.quest?.s?.at?.id; if (job != null && wall?.a.door && wall.a.I.id === job && !this.held) return wall;   /* the door your job sends you to comes before anything else beside it */ if (wall?.a.I.grocer) return wall; const atm = this.l.bank.aim(); if (atm) return atm; if (this.held) { const d = this.counter(w.tileAt(me.x, me.z), 1.7); if (d && d.id !== this.boughtAt && (this.sells(d) || stock(d.k))) return { kind: 'door', d, text: 'Buy at ' + d.n };   /* food in your hand does not shut the other shops */ return { kind: 'eat', text: verb(this.held.name) + ' · ' + this.held.name, hold: this.biteT > 0 ? 1 - this.biteT / 1.15 : undefined }; } if (h && Math.hypot(h.x - me.x, h.z - me.z) < 3.2) return { kind: 'flat', text: 'Go home' }; const lost = this.own.near(); if (lost) return { kind: 'lost', o: lost, text: 'Pick up ' + GOODS[lost.def][0].toLowerCase() };
    const hood = this.l.longway.aim(); if (hood) return hood; const kept = this.l.hideouts.aim(); if (kept) return kept; const bag = this.l.incidents.aim() || this.l.happens.aim(); if (bag) return bag; if (this.errands.job || this.errands.purseNear()) return this.errands.aim(); const desk = this.law.desk(); if (desk) return desk; let best = null; const bd = 2.6, t = w.tileAt(me.x, me.z); for (const d of t?.doors || []) if (/taxi|bus_station/.test(d.k) && Math.hypot(d.x - me.x, d.z - me.z) < 5) return { kind: 'hail', a: null, text: 'Take a taxi from ' + d.n }; best = this.counter(t, bd); if (best) return { kind: 'door', d: best, text: chained(best.n) ? 'Buy and sell at ' + best.n : this.sells(best) || stock(best.k) ? 'Buy at ' + best.n : 'Paid rest at ' + best.n };
    const closed=this.shut(t);if(closed?.d?.hours)return closed;
    const p = this.at(6.5); if (p) return { kind: 'pump', p, text: 'Shop at ' + p.name }; if (this.near) return { kind: 'sight', p: this.near, text: this.me.seen[this.near.id] ? this.near.n : 'Look at ' + this.near.n }; const bus = this.l.rides.near(); if (bus) return { kind: 'hail', a: bus, text: 'Wave down the taxi' }; if (wall?.a.door) return wall; const spot = w.panes?.aim() || this.errands.aim(); if (spot) return spot; return F ? F : wall || w.sitting.aim() || this.shut(t);   /* the door you stand at beats a bench or a passer-by beside it; a window comes last */
  }
  /* a stand that is still there after hours says when it opens */
  shut(t) { const w = this.w, me = w.walker, h = w.a.env.p.time, d = (t?.vendors || []).find(v => v.still && !awake(v.from, v.to, h) && Math.hypot(v.x - me.x, v.z - me.z) < 1.9); const storefront=(t?.doors||[]).find(v=>v.hours&&!shopAccess(v,h,w.activeShopVisit?.())&&Math.hypot(v.x-me.x,v.z-me.z)<2.6); return d ? { kind: 'shut', d, text: 'Closed until ' + oclock(d.from) } : storefront?{kind:'shut',d:storefront,text:'Closed until '+shopClock(shopHours(storefront).from)}:null; }
  use(t) { const w = this.w; if (t.kind === 'atm') this.l.bank.open(t.a); else if (t.kind === 'bonnet') this.l.longway.sit(); else if (t.kind === 'shut') w.say(t.d.n[0].toUpperCase() + t.d.n.slice(1) + ' opens at ' + oclock(t.d.from??shopHours(t.d)?.from??7), 2600); else if (t.kind === 'inside') w.indoors.use(t); else if (t.kind === 'hide') this.l.hideouts.use(t); else if (t.kind === 'bag') this.l.incidents.use(); else if (t.kind === 'happen') this.l.happens.use(); else if (t.kind === 'seat') { if (w.sitting.on) w.sitting.wait(); else w.sitting.sit(t.s); } else if (t.kind === 'scene') this.errands.use(t); else if (t.kind === 'pane') w.panes.take(t.c); else if (t.kind === 'purse') this.errands.pocket(t.o); else if (t.kind === 'home') this.homeUse(t.id); else if (t.kind === 'flat') { if (w.homes.enter()) w.homes.stand(w.homes.L, 0, 4, Math.PI); } else if (t.kind === 'lost') this.own.take(t.o); else if (t.kind === 'ride') this.l.rides.skip(); else if (t.kind === 'surrender') this.law.arrest(); else if (t.kind === 'desk') this.law.talk(t.s); else if (t.kind === 'hail') this.l.rides.ask(t.a); else if (t.kind === 'greet') w.folk.use(t); else if (t.kind === 'pump') this.forecourt(t.p); else if (t.kind === 'dry') { this.here = null; w.shell.talk('A bakkie pulls over', '', 'Out of petrol? I have a can in the back. Always have a can in the back.', [['life:fuel:call', 'Take ten litres', 'R 180'], ['close', 'I will walk']], 'Passing driver'); } else if (t.kind === 'door') { if(!shopAccess(t.d,w.a.env.p.time,w.activeShopVisit?.())){w.say('Closed until '+shopClock(shopHours(t.d).from),2600);return true;} this.boughtAt = t.d.id; if (chained(t.d.n)) this.l.resale.open({ id: 'm' + t.d.id, kind: 'resale', name: t.d.n, x: t.d.x, z: t.d.z }); else if (stock(t.d.k) && !this.sells(t.d)) this.own.shop(t.d); else if (this.sells(t.d)) this.menuAt(t.d.n, t.d.k, kindName(t.d.k)); else this.stay(t.d); } else if (t.kind === 'sight') this.sight(t.p); else if (t.kind === 'eat') this.eat(); else return false; return true; }
  key(k) { const w = this.w; if (w.driving || w.home && k === 'x' && !this.held) return false; if (k === 'h') { this.swap(); return true; } if (k === 'x' && this.held) { this.away(false); w.say('Dropped it', 1200); return true; } return false; }
  /* attendants at the pumps, as people for life.js to stand there */
  *staff() { for (const p of this.pumps()) yield { id: 'pump' + p.id, x: p.sx, z: p.sz, yaw: p.yaw, where: 'pump', name: p.attendant, p }; }
  update(dt) {
    const w = this.w; this.law.update(dt); this.errands.update(dt); this.own.update(dt); this.stepFood(dt); this.stepFuel(dt); if (!w.home && this.beat) this.music(false); if ((this.slow -= dt) > 0) return; this.slow = 0.4; if(w.home?.pantry)this.refreshPantry(); if (!w.land?.on || w.home) { this.near = null; return; }
    const me = w.focus(); this.near = null; let bd = w.driving ? 0 : 26; for (const p of w.land.pois(me.x, me.z, 26, q => q.n && SIGHT.test(q.k))) { const d = Math.hypot(p.x - me.x, p.z - me.z); if (d < bd) { bd = d; this.near = p; } }
    if (this.me.hair && !this.trimmed && w.a.bchars?.userT && !w.a.bchars.building && !w.a.bchars.busy) { this.trimmed = true; this.hair(this.me.hair); }
    if (this.me.outfit >= 0 && !this.dressed && !this.goods.in('worn').length && w.a.bchars?.userT && !w.a.bchars.building) { this.dressed = true; this.wear(this.me.outfit, true); }
  }
  leave() { this.away(true); this.own.dispose(); this.cancelStyle(); if (this.beat) this.music(false); this.pump = null; }
}
