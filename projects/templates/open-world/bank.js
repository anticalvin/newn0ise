// EishBank: a cash machine beside every mapped bank, filling station and supermarket that has a wall or a pavement for one. What is in the bank is safe from anybody who goes through your pockets; everything in the shops is still paid from the pocket.
// The bank, its name and its machines are invented (asset library, packs 359 and 360; tools/world/bake_atm.py). move(), hosts(), steps() are pure (tools/bank-machine-test.mjs).
import * as THREE from 'three';
import { Kit } from './stage.js';
import { EISH, atmLabel, isBankKind, bankName } from './invented.js';
export { EISH } from './invented.js';

export const MOST = 1e9;
const HOST = /^(amenity:(bank|fuel|atm)|shop:(supermarket|mall))$/, h = id => { let v = Math.imul(Math.abs(Math.round(id)) % 2147483647 ^ 0x5bd1e995, 0x5bd1e995); v ^= v >>> 13; return (Math.imul(v, 0x5bd1e995) >>> 0) / 4294967296; };
/* which mapped places have a machine: all of these, and one convenience store in four */
export const hosts = p => HOST.test(p.k) || p.k === 'shop:convenience' && p.id > 0 && h(p.id) < .25;
/* money in (+) or out (−) of the account, whole rand. Nothing changes unless all of it can: { ok, why } */
export function move(rec, n, id = 0) {
  const cash = Math.floor(rec?.credits), bank = Math.floor(rec?.bank || 0); if (!rec || !Number.isInteger(n) || !n || Math.abs(n) > MOST) return { ok: false, why: 'Choose an amount first' }; if (id && rec.slip >= id) return { ok: false, why: 'Already done' };
  if (n > 0 && n > cash) return { ok: false, why: 'You do not have that much on you' }; if (n < 0 && -n > bank) return { ok: false, why: 'There is not that much in the account' }; rec.credits -= n; rec.bank = bank + n; if (id) rec.slip = id; return { ok: true };
}
/* the amounts on the buttons: round ones you can afford, then all of it */
export function steps(most) { const m = Math.floor(most); if (m < 1) return []; const l = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000].filter(v => v < m).slice(-4); return [...l, m]; }

const rand = n => 'R ' + Math.round(n).toLocaleString('en-ZA').replace(/\u00a0|,/g, ' '), geos = new Map(), M4 = new THREE.Matrix4(), glow = { value: .15 }; let mat = null;
const shape = (kit, k) => { let g = geos.get(k); if (!g) { const m = kit.get(k).full; g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(m.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.n, 3)); g.setAttribute('color', new THREE.BufferAttribute(m.c, 3, true)); g.setIndex(new THREE.BufferAttribute(m.i, 1)); geos.set(k, g); } return g; };
/* its screen and sign are lit from inside */
function lit() { if (mat) return mat; mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .1 }); mat.onBeforeCompile = sh => { sh.uniforms.uGlow = glow; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*uGlow;'); }; mat.customProgramCacheKey = () => 'atm'; return mat; }

export class Bank {
  constructor(life, base) { this.l = life; this.w = life.w; this.kit = new Kit(base, 'atm'); this.put = 'in'; this.n = Date.now(); }
  get rec() { return this.w.play.record; }
  get balance() { return Math.floor(this.rec?.bank || 0); }
  /* the machines of the squares near you, drawn once their models are in */
  update() {
    glow.value = .08 + .5 * (1 - this.w.a.env.day); const w = this.w; if (!this.kit.ok) { this.kit.load().catch(() => 0); return; }
    for (const t of w.tiles.values()) { if (!t.atms?.length || !t.places || t.atms.on === t.places) continue; t.atms.on = t.places; const by = {}; for (const a of t.atms) (by[a.m] ||= []).push(a); for (const k in by) { const m = new THREE.InstancedMesh(shape(this.kit, k), lit(), by[k].length); m.name = 'atm'; m.userData.shared = true; by[k].forEach((a, i) => m.setMatrixAt(i, M4.makeRotationY(a.yaw).setPosition(a.x - t.ox, a.y, a.z - t.oz))); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); t.places.add(m); } return; }
  }
  *all() { for (const t of this.w.tiles.values()) for (const a of t.atms || []) yield a; }
  /* where you stand to use it */
  stand(a, d = a.wall ? .95 : 1.15) { return { x: a.x + Math.sin(a.yaw) * d, z: a.z + Math.cos(a.yaw) * d }; }
  aim() { const w = this.w, me = w.walker; if (w.driving || w.home || w.police?.stars) return null; for (const a of w.tileAt(me.x, me.z)?.atms || []) { const p = this.stand(a); if (Math.hypot(p.x - me.x, p.z - me.z) < 1.35) return { kind: 'atm', a, text: 'Use ' + atmLabel(a.k, a.n) }; } return null; }
  boxes(x, z) { const out = []; for (const a of this.w.tileAt(x, z)?.atms || []) if (!a.wall && Math.abs(a.x - x) < 8 && Math.abs(a.z - z) < 8) out.push({ c: [a.x, a.y + .95, a.z], h: [.48, .95, .36], q: [0, Math.sin(a.yaw / 2), 0, Math.cos(a.yaw / 2)] }); return out; }
  open(a, said = '') {
    this.at = a; const cash = Math.floor(this.l.daily.cash), bank = this.balance, into = this.put === 'in', l = steps(into ? cash : bank), id = ++this.n;
    const partner = isBankKind(a?.k) ? bankName(a.n) : EISH;
    this.w.shell.open(`<header><b>${EISH}</b><span>Money, sort of safe · ${partner !== EISH ? partner + ' partner branch' : 'Your game account'}</span></header><div class="z-bank"><div><small>In your pocket</small><b>${rand(cash)}</b></div><div><small>In the account</small><b>${rand(bank)}</b></div></div>${said ? `<p role="status">${said}</p>` : ''}<div class="z-chips"><button class="z-btn${into ? ' on' : ''}" data-z="life:bank:put:in" aria-pressed="${into}">Pay in</button><button class="z-btn${into ? '' : ' on'}" data-z="life:bank:put:out" aria-pressed="${!into}">Draw cash</button></div><div class="z-menu">${l.map((n, i) => `<button class="z-row" data-z="life:bank:${into ? 'in' : 'out'}:${n}:${id}"><span>${i === l.length - 1 ? 'All of it' : rand(n)}</span><span>${i === l.length - 1 ? rand(n) : ''}</span></button>`).join('') || `<div class="z-row"><span>${into ? 'Your pocket is empty' : 'The account is empty'}<small>${into ? 'Come back when somebody has paid you' : 'Pay something in first'}</small></span></div>`}</div><footer style="margin-top:18px"><button class="z-btn" data-z="close">Take your card</button></footer>`, EISH, true);
    const el = this.w.shell.$.talk; (said && el.querySelector('.z-menu button') || el.querySelector('.z-btn.on'))?.focus({ preventScroll: true });
  }
  act(a) {
    const [k, v, id] = a.split(':'), w = this.w, me = w.walker, at = this.at; if (!at || Math.hypot(at.x - me.x, at.z - me.z) > 5) return w.play.close(); if (k === 'put') { this.put = v; return this.open(at); }
    const n = Math.floor(+v), was = { credits: this.rec.credits, bank: this.rec.bank, slip: this.rec.slip }, r = move(this.rec, k === 'in' ? n : -n, +id); if (!r.ok) return this.open(at, r.why);
    if (w.play.save() === false) { Object.assign(this.rec, was); return this.open(at, 'The machine could not save that. Nothing was moved'); }
    w.shell.moved(k === 'in' ? 'Paid in ' + rand(n) : 'Drew ' + rand(n)); w.a.hap?.(); this.l.event = 'bank'; this.open(at, k === 'in' ? rand(n) + ' is in the account' : rand(n) + ' in your pocket');
  }
  /* the way to the nearest: one that stands there already, else the nearest mapped place that has one */
  way() { const w = this.w, me = w.focus(); let b = null, bd = 1e9; const see = (x, z, n) => { const d = Math.hypot(x - me.x, z - me.z); if (d < bd) { bd = d; b = { x, z, n }; } }; for (const a of this.all()) { const p = this.stand(a); see(p.x, p.z, atmLabel(a.k, a.n)); } if (!b && w.land?.on) for (const p of w.land.pois(me.x, me.z, 30000, hosts)) see(p.x, p.z, atmLabel(p.k, p.n)); w.play.close(); if (!b) return w.say('No ' + EISH + ' machine around here. Try the nearest town', 3200); const l = w.frame.toLatLon(b.x, b.z); w.say('The way to ' + b.n, 2600); this.l.setNav({ lat: l.lat, lon: l.lon, n: b.n }); }
}
