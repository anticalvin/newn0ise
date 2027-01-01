import {gameStorage} from '../../../src/core/game-storage.js';
// The gun shop's bench: parts and wraps on Core's own gun models, a turning preview, and the pictures the weapon wheel uses. What a part does is in gunkit.js.
import * as THREE from 'three';
import { loadGun, makeGun } from '../../../src/core/gunmodels.js';
import { MODS, WRAPS, SLOTS, blank, clean, fits, pick, paint } from './gunkit.js';
import { WEAPONS, PRICES, names, purchase } from './dispatch.js';
import { after, armoury, of, rows, shape, tidy } from './variants.js';

const SAVE = 'n0ise.za.guns.v1', GUNS = WEAPONS.slice(1), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), hex = n => '#' + n.toString(16).padStart(6, '0');

/* ---- wraps: a pattern laid over the gun in its own metres, so it needs no texture coordinates. The gun's own light and dark stays under it. ---- */
const PATTERN = [
  'vec3 wrapC(vec3 p){return uA;}',
  'float wh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}vec3 wrapC(vec3 p){vec2 q=p.zy*34.+p.x*9.;float n=wn(q)*.65+wn(q*2.3+7.)*.35;return n>.6?uB:n<.36?uC:uA;}',
  'vec3 wrapC(vec3 p){vec2 q=p.zy*34.,c=fract(q)-.5;float d=abs(length(c)-.32),r=length(c);vec2 e=fract(q+.5)-.5;float k=min(d,min(abs(r-.08),length(e)-.05));float w=min(fwidth(k),.05);return mix(uB*.9,uA,smoothstep(.0,.022+w,k));}',
  'vec3 wrapC(vec3 p){vec2 q=p.zy*vec2(26.,40.);float z=q.y+abs(fract(q.x)-.5)*2.,b=mod(floor(z),4.);vec3 c=b<1.?uA:b<2.?uB:b<3.?uC:uB;vec2 g=fract(q*3.)-.5;return c*(.78+.3*(1.-smoothstep(.3,.5,length(g))));}',
  'vec3 wrapC(vec3 p){float n=fract(sin(floor(p.y*900.)*12.9898)*43758.5453);return mix(uA,n>.5?uB:uC,.35*abs(n-.5)*2.);}',
];
const skins = new Map();
function wrapped(mat, id) {
  const w = WRAPS[id]; if (!w?.c) return mat; const key = mat.uuid + id; let m = skins.get(key); if (m) return m; m = mat.clone(); m.roughness = w.kind === 4 ? .34 : .62; m.metalness = w.kind === 4 ? .7 : .12;
  const u = { uA: { value: new THREE.Color(w.c[0]) }, uB: { value: new THREE.Color(w.c[1]) }, uC: { value: new THREE.Color(w.c[2]) } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGun;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGun=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGun;uniform vec3 uA,uB,uC;\n' + PATTERN[w.kind]).replace('#include <color_fragment>', '#include <color_fragment>\n{float l=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=wrapC(vGun)*(.62+.6*sqrt(l));}'); };
  m.customProgramCacheKey = () => 'gunwrap' + w.kind; skins.set(key, m); return m;
}

/* ---- parts ---- */
const steel = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: .55, metalness: .45 }), edge = new THREE.MeshStandardMaterial({ color: 0x3a3d41, roughness: .45, metalness: .6 }), glass = new THREE.MeshStandardMaterial({ color: 0x7f9aa0, roughness: .1, metalness: .1, transparent: true, opacity: .28, depthWrite: false }), dotM = new THREE.MeshBasicMaterial({ color: 0xc8342a });
const box = (g, x, y, z, w, h, d, m = steel) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; }, tube = (g, x, y, z, r, l, m = steel, r2 = r) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, l, 16).rotateX(Math.PI / 2), m); o.position.set(x, y, z); g.add(o); return o; };
/* where the gun's own surface is, looking along y at x, z from above (dir -1) or below (dir 1) */
const ray = new THREE.Raycaster(), P = new THREE.Vector3(), Dn = new THREE.Vector3();
const skin = (rig, x, z, dir, or, only) => { const o = only || rig.group; rig.group.updateMatrixWorld(true); const inv = rig.group.matrixWorld.clone().invert(); ray.near = 0; ray.far = 4; ray.set(P.set(x, -dir * 1, z).applyMatrix4(rig.group.matrixWorld), Dn.set(0, dir, 0).transformDirection(rig.group.matrixWorld)); const h = ray.intersectObject(o, true).find(q => { for (let p = q.object; p && p !== o; p = p.parent) if (!p.visible) return false; return true; }); return h ? h.point.applyMatrix4(inv).y : or; };
/* the lowest point between two places along the gun: [y, z] */
const low = (rig, from, to, only) => { let y = 1, z = 0; for (let q = from; q <= to; q += .006) { const h = skin(rig, 0, q, 1, 1, only); if (h < y - .001) { y = h; z = q; } } return y === 1 ? null : [y, z]; };
export function dress(rig, gun, kit) {
  if (!rig || !kit) return rig; const g = new THREE.Group(); g.name = 'mods';
  if (kit.wrap !== 'bare') rig.group.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(m => wrapped(m, kit.wrap)) : wrapped(o.material, kit.wrap); });
  const on = new Set(Object.values(kit.on)), m = rig.parts.muzzle.position, long = rig.len > .4, s = rig.sight;
  if (on.has('dot')) { const k = long ? 1 : .72, z = long ? s[2] - (gun === 'shotgun' ? .02 : .05) : s[2] - rig.len * .12, y = skin(rig, 0, z, -1, s[1] - .01) - .002; box(g, 0, y + .005 * k, z, .026 * k, .01 * k, .06 * k); for (const x of [-1, 1]) box(g, x * .0135 * k, y + .026 * k, z - .012 * k, .003, .034 * k, .03 * k); box(g, 0, y + .0435 * k, z - .012 * k, .03 * k, .003, .03 * k); box(g, 0, y + .026 * k, z - .02 * k, .024 * k, .032 * k, .0015, glass); box(g, 0, y + .026 * k, z - .0185 * k, .0022, .0022, .001, dotM); box(g, 0, y + .012 * k, z + .018 * k, .02 * k, .012 * k, .022 * k, edge); rig.look = [0, y + .026 * k, z - .0185 * k]; }
  if (on.has('quiet')) { const l = long ? .17 : .12, r = long ? .019 : .016; tube(g, m.x, m.y, m.z - l / 2, r, l); for (let i = 1; i < 5; i++) tube(g, m.x, m.y, m.z - l * i / 5, r * 1.03, .003, edge); tube(g, m.x, m.y, m.z - .005, r * .8, .016, edge); m.z -= l; }
  if (on.has('brake')) { const l = .046; tube(g, m.x, m.y, m.z - l / 2, .0135, l, edge); for (let i = 0; i < 3; i++) box(g, m.x, m.y, m.z - .012 - i * .012, .03, .006, .005); m.z -= l; }
  if (on.has('long')) { if (gun === 'shotgun') { tube(g, m.x, m.y - .034, m.z + .1, .0115, .26); tube(g, m.x, m.y - .034, m.z - .036, .0135, .014, edge); } else if (rig.proxyMag || !rig.parts.mag) { let [y, z] = low(rig, -.03, .07) || [-.09, .02]; z += gun === 'pistol' ? .012 : 0; y += .012; box(g, 0, y - .012, z, .024, .034, .038); box(g, 0, y - .031, z, .027, .006, .042, edge); } else { rig.group.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(rig.parts.mag), c = b.getCenter(new THREE.Vector3()), q = b.getSize(new THREE.Vector3()), h = .06, [y, z] = low(rig, b.min.z, b.max.z, rig.parts.mag) || [b.min.y, c.z], e = new THREE.Group(); box(e, 0, y - h / 2 + .02, z + q.z * .06, q.x * .92, h, Math.min(q.z * .8, .05)); box(e, 0, y - h + .019, z + q.z * .06, q.x * 1.05, .007, Math.min(q.z * .86, .056), edge); rig.parts.mag.add(e); } }
  if (on.has('loader')) tube(g, 0, rig.lmag[1] + .1, .03, .013, .012, edge);
  if (on.has('fore') && rig.lhand) { const [x, , z] = rig.lhand, y = skin(rig, 0, z, 1, rig.lhand[1]) - .004; box(g, x, y + .004, z, .03, .008, .06, edge); const p = tube(g, x, y - .026, z, .0145, .072, steel, .0125); p.rotation.x = Math.PI / 2 - .12; tube(g, x, y - .064, z + .004, .016, .006, edge).rotation.x = Math.PI / 2; }
  rig.group.add(g); return rig;
}
const free = rig => rig?.group.traverse(o => o.geometry?.dispose());

/* ---- one small renderer for the bench and for the wheel's pictures; the world's own is left alone ---- */
class Bench {
  constructor() { const r = this.r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.25; const s = this.s = new THREE.Scene(); s.add(new THREE.HemisphereLight(0xffffff, 0x54504a, 2.1)); for (const [x, y, z, i] of [[-2, 3, 1.5, 3.2], [3, 1, 2, 1.6], [0, 2, -3, 2.2]]) { const l = new THREE.DirectionalLight(0xffffff, i); l.position.set(x, y, z); s.add(l); } this.c = new THREE.PerspectiveCamera(24, 2, .05, 10); this.turn = new THREE.Group(); s.add(this.turn); }
  put(rig) { this.clear(); this.rig = rig; if (!rig) return; rig.group.position.set(0, 0, 0); this.turn.rotation.set(0, 0, 0); rig.group.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(rig.group); b.getCenter(rig.group.position).negate(); this.size = b.getSize(new THREE.Vector3()); this.turn.add(rig.group); }
  clear() { if (this.rig) { this.rig.group.removeFromParent(); free(this.rig); this.rig = null; } }
  draw(w, h, yaw, pitch = .1, pr = 1, room = .06) { const r = this.r, c = this.c; r.setPixelRatio(pr); r.setSize(w, h, false); c.aspect = w / h; c.updateProjectionMatrix(); const t = Math.tan(c.fov * Math.PI / 360), L = Math.max(this.size?.z || .3, .2); c.position.set(0, 0, Math.max(L / 2 / (t * c.aspect), (this.size?.y || .2) / 2 / t) * (room ? 1.16 : 1.03) + room); this.turn.rotation.set(pitch, yaw, 0, 'XYZ'); r.render(this.s, c); }
}

export const CSS = `#za-shell .z-chips .z-btn:not(.on){background:#ffffff1a;color:#fff}#za-shell .g-top{margin:12px 0 0;gap:6px;flex-wrap:nowrap}#za-shell .g-top .z-btn{padding:0 11px;font-size:14px;flex:1}#za-shell .g-view{display:block;width:100%;height:150px;margin:2px 0;touch-action:none;cursor:grab}#za-shell .g-swatches{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:12px 0 6px}#za-shell .g-swatches button{min-height:64px;border-radius:14px;border:1px solid #ffffff2e;background:#ffffff12;color:#fff;font:500 12px/1.25 var(--f-ui,system-ui);padding:8px 6px;cursor:pointer}#za-shell .g-swatches i{display:block;height:20px;border-radius:7px;margin-bottom:6px}#za-shell .g-swatches button.on{border-color:#fff;background:#ffffff2b}#za-shell .g-swatches button:disabled{opacity:.4;cursor:default}#za-shell .g-swatches small{display:block;opacity:.66}#za-shell .g-bars{display:grid;grid-template-columns:auto 1fr auto 1fr;gap:6px 12px;align-items:center;font-size:13px;margin:4px 0 8px}#za-shell .g-bars i{height:5px;border-radius:5px;background:#ffffff26;overflow:hidden}#za-shell .g-bars s{display:block;height:100%;background:#fff;border-radius:5px}`;

const AMMO = 75;
export class Gunsmith {
  constructor(world) { this.w = world; this.kits = {}; let d = null; try { d = JSON.parse(gameStorage.getItem(SAVE)); } catch { /* start fresh */ } for (const g of GUNS) this.kits[g] = { ...clean(g, d?.[g]), ...tidy(g, d?.[g]) }; this.pics = new Map(); this.gun = 'pistol'; this.tab = 'parts'; }
  kit(g) { return this.kits[g] || blank(); }
  save() { try { gameStorage.setItem(SAVE, JSON.stringify(this.kits)); } catch { /* private window */ } }
  dress(rig, g, model = this.kits[g]?.model) { return dress(shape(rig, g, model), g, this.kits[g]); }
  /* the next one of this gun you own; d: 1 or -1. Returns its name, or null when there is only the one */
  cycle(g, d = 1) { const k = this.kits[g], id = k && after(g, k, d); if (!id || id === k.model) return null; k.model = id; this.changed(g); return of(g, id).name; }
  /* the next gun you carry, whatever kind it is: [gun, name], or null when there is only the one */
  next(d = 1, now = this.w.brawl.weapon) { const A = this.w.brawl.arsenal, l = armoury(GUNS.filter(g => A.has(g)), this.kits); if (!l.length) return null; const i = l.findIndex(([g, m]) => g === now && m === this.kits[g].model), n = l[i < 0 ? (d > 0 ? 0 : l.length - 1) : (i + d + l.length) % l.length]; if (l.length === 1 && i === 0) return null; const [g, m] = n; if (this.kits[g].model !== m) { this.kits[g].model = m; this.changed(g); } return [g, of(g, m).name]; }
  /* somebody dropped one you did not have */
  found(g, id) { const k = this.kits[g]; if (!k || !id || id === 'std' || k.models.includes(id) || !of(g, id)) return false; k.models.push(id); this.save(); return of(g, id).name; }
  get bench() { return this._bench ||= new Bench(); }
  /* ---- the shop ---- */
  open(s) { this.at = s; const A = this.w.brawl.arsenal; if (GUNS.includes(this.w.brawl.weapon)) this.gun = this.w.brawl.weapon; else if (!A.has(this.gun)) this.gun = GUNS.find(g => A.has(g)) || 'pistol'; this.tab = this.all().length ? 'ammo' : 'models'; this.yaw = -Math.PI / 2 + .45; this.render(); this.spin(); }
  bars() { const d = this.w.brawl.def(this.gun), q = [['Damage', d.dmg * (d.pellets || 1) / 110], ['Fire rate', d.rps / 13], ['Accuracy', 1 - Math.min(1, d.spread * d.aim * 9)], ['Magazine', d.mag / 48]]; return `<div class="g-bars">${q.map(([n, v]) => `<span>${n}</span><i role="meter" aria-label="${n}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(Math.max(.04, Math.min(1, v)) * 100)}"><s style="width:${Math.round(Math.max(.04, Math.min(1, v)) * 100)}%"></s></i>`).join('')}</div>`; }
  all() { const A = this.w.brawl.arsenal; return GUNS.filter(g => A.has(g)); }
  render(msg) {
    const w = this.w, sh = w.shell, A = w.brawl.arsenal, cash = w.play.record.credits, g = this.gun, k = this.kits[g], own = A.has(g), last = document.activeElement?.dataset?.z;
    const row = (z, a, b, c, off) => `<button class="z-row" data-z="life:gun:${z}"${off ? ' disabled' : ''}><span>${esc(a)}<small>${esc(b)}</small></span><span>${esc(c)}</span></button>`; let body = '';
    if (!own && this.tab !== 'ammo') body = `<footer><button class="z-btn" data-z="life:gun:buy"${cash < PRICES[WEAPONS.indexOf(g)] ? ' disabled' : ''}>Buy the ${esc(names[WEAPONS.indexOf(g)].toLowerCase())}<i>R ${PRICES[WEAPONS.indexOf(g)]}</i></button></footer>`;
    else if (this.tab === 'models') body = '<div class="z-menu">' + rows(g, k).map(v => row('model:' + v.id, v.name, v.note, v.on ? 'In hand' : v.own ? 'Take' : 'R ' + v.price, !v.own && cash < v.price)).join('') + '</div>';
    else if (this.tab === 'parts') body = '<div class="z-menu">' + Object.entries(MODS).filter(([id]) => fits(g, id)).map(([id, m]) => { const has = k.own.includes(id), on = k.on[m.slot] === id; return row('mod:' + id, m.name, SLOTS[m.slot] + ' · ' + m.note, on ? 'Fitted' : has ? 'Fit' : 'R ' + m.price, !has && cash < m.price); }).join('') + '</div>';
    else if (this.tab === 'ammo') body = '<div class="z-menu">' + (this.all().map(id => { const s = A.ammo[id], d = w.brawl.def(id); return row('ammo:' + id, names[WEAPONS.indexOf(id)] + ' rounds', `${s.mag} loaded · ${s.reserve} spare · ${d.mag * 2} in the box`, 'R ' + AMMO, cash < AMMO); }).join('') || '<p class="z-hint">Buy a gun first, then the rounds for it.</p>') + (this.all().length > 1 ? row('ammo:all', 'A box for every gun', this.all().length + ' boxes', 'R ' + AMMO * this.all().length, cash < AMMO * this.all().length) : '') + '</div>';
    else body = '<div class="g-swatches">' + Object.entries(WRAPS).map(([id, x]) => { const has = k.wraps.includes(id), c = x.c || [0x2a2c2f, 0x2a2c2f, 0x2a2c2f]; return `<button data-z="life:gun:wrap:${id}" class="${k.wrap === id ? 'on' : ''}" aria-pressed="${k.wrap === id}"${!has && cash < x.price ? ' disabled' : ''}><i style="background:repeating-linear-gradient(115deg,${hex(c[0])} 0 9px,${hex(c[1])} 9px 13px,${hex(c[2])} 13px 18px)"></i>${esc(x.name)}<small>${has ? k.wrap === id ? 'On' : 'Yours' : 'R ' + x.price}</small></button>`; }).join('') + '</div>';
    const pic = this.view || (this.view = Object.assign(document.createElement('canvas'), { className: 'g-view' })); pic.setAttribute('role', 'img'); pic.setAttribute('aria-label', names[WEAPONS.indexOf(g)] + ', drag to turn');
    sh.open(`<header><b>${esc(this.at.name)}</b><span>R ${cash.toLocaleString('en-ZA')}</span></header><div class="z-chips g-top">${GUNS.map(id => `<button class="z-btn${id === g ? ' on' : ''}" data-z="life:gun:pick:${id}">${names[WEAPONS.indexOf(id)]}</button>`).join('')}</div><div data-g></div>${this.bars()}${own || this.all().length ? `<div class="z-chips" style="margin:10px 0 4px"><button class="z-btn${this.tab === 'ammo' ? ' on' : ''}" data-z="life:gun:tab:ammo">Ammo</button><button class="z-btn${this.tab === 'models' ? ' on' : ''}" data-z="life:gun:tab:models">Models</button><button class="z-btn${this.tab === 'parts' ? ' on' : ''}" data-z="life:gun:tab:parts">Parts</button><button class="z-btn${this.tab === 'wraps' ? ' on' : ''}" data-z="life:gun:tab:wraps">Wraps</button></div>` : ''}${body}<footer style="margin-top:16px"><button class="z-btn" data-z="close">Leave</button></footer>`, this.at.name, true);
    const t = sh.$.talk; t.querySelector('[data-g]').replaceWith(pic); (last && [...t.querySelectorAll('button')].find(b => b.dataset.z === last && !b.disabled))?.focus({ preventScroll: true }); if (msg) sh.note(msg); this.show();
    if (!pic.dataset.on) { pic.dataset.on = 1; pic.addEventListener('pointerdown', e => { pic.setPointerCapture(e.pointerId); this.drag = e.clientX; }); pic.addEventListener('pointermove', e => { if (this.drag == null) return; this.yaw += (e.clientX - this.drag) * .012; this.drag = e.clientX; }); for (const n of ['pointerup', 'pointercancel']) pic.addEventListener(n, () => { this.drag = null; }); }
  }
  async show() { const g = this.gun, n = this.shown = (this.shown || 0) + 1; await loadGun(g); if (n !== this.shown || !this.isOpen()) return; const rig = makeGun(g); if (!rig) return; this.bench.put(this.dress(rig, g)); }
  isOpen() { return !!this.view?.isConnected && this.w.play.panel === 'talk'; }
  spin() { cancelAnimationFrame(this.raf); const still = matchMedia('(prefers-reduced-motion: reduce)').matches; let t0 = performance.now(); const f = t => { if (!this.isOpen()) { this._bench?.clear(); return; } this.raf = requestAnimationFrame(f); if (t - t0 < 30) return; const dt = Math.min(.1, (t - t0) / 1000); t0 = t; if (this.drag == null && !still) this.yaw += dt * .35; const v = this.view, w = v.clientWidth, h = v.clientHeight, p = Math.min(2, devicePixelRatio || 1); if (!w || !this.bench.rig) return; if (v.width !== Math.round(w * p)) { v.width = Math.round(w * p); v.height = Math.round(h * p); } this.bench.draw(w, h, this.yaw, .14, p); const x = v.getContext('2d'); x.clearRect(0, 0, v.width, v.height); x.drawImage(this.bench.r.domElement, 0, 0, v.width, v.height); }; this.raf = requestAnimationFrame(f); }
  act(a) {
    const w = this.w, A = w.brawl.arsenal, R = w.play.record, g = this.gun, [z, id] = a.split(':'); if (!this.at) return;
    if (z === 'pick' && GUNS.includes(id)) { this.gun = id; if (this.tab === 'ammo') this.tab = 'models'; return this.render(); } if (z === 'tab') { this.tab = ['wraps', 'models', 'ammo'].includes(id) ? id : 'parts'; return this.render(); }
    if (z === 'buy') { const ok = purchase(R, A, WEAPONS.indexOf(g)); if (ok) { w.play.refresh(); w.play.save(); w.a.fx?.play?.('pickup', .8); } return this.render(ok ? 'It is yours' : 'Not enough money'); }
    if (z === 'ammo') { const l = id === 'all' ? this.all() : A.has(id || g) ? [id || g] : []; if (!l.length) return; if (R.credits < AMMO * l.length) return this.render('Not enough money'); w.life.pay(-AMMO * l.length); for (const q of l) A.ammo[q].reserve += w.brawl.def(q).mag * 2; w.play.save(); w.a.fx?.play?.('pickup', .7); return this.render(l.length > 1 ? 'A box for every gun' : names[WEAPONS.indexOf(l[0])] + ' rounds in your bag'); }
    if (!A.has(g)) return;
    if (z === 'model') { const k = this.kits[g], v = rows(g, k).find(q => q.id === id); if (!v) return; if (!v.own) { if (R.credits < v.price) return this.render('Not enough money'); w.life.pay(-v.price); k.models.push(id); } k.model = id; this.changed(g); w.a.fx?.play?.('click', .8); w.a.hap?.(); return this.render(); }
    const r = z === 'mod' ? pick(g, this.kits[g], id, R.credits) : z === 'wrap' ? paint(this.kits[g], id, R.credits) : null; if (!r) return; if (r.no) return this.render(r.no); if (r.cost) w.life.pay(-r.cost); this.changed(g); w.a.fx?.play?.('click', .8); w.a.hap?.(); this.render();
  }
  changed(g) { const A = this.w.brawl.arsenal, s = A.ammo[g], d = this.w.brawl.def(g); if (s && s.mag > d.mag) { s.reserve += s.mag - d.mag; s.mag = d.mag; } this.save(); this.w.play.save(); for (const k of [...this.pics.keys()]) if (k.startsWith(g + ':')) this.pics.delete(k); this.w.brawl.refit(g); }
  /* a side-on picture of the gun as you have it, for the weapon wheel */
  async picture(g) { const key = g + ':' + this.kits[g].model; if (this.pics.has(key)) return this.pics.get(key); await loadGun(g); if (this.pics.has(key)) return this.pics.get(key); const rig = makeGun(g); if (!rig || this.isOpen()) { free(rig); return null; } const b = this.bench; b.put(this.dress(rig, g)); b.draw(300, 150, -Math.PI / 2, 0, 1, 0); const url = b.r.domElement.toDataURL('image/png'); b.clear(); this.pics.set(key, url); return url; }
}
