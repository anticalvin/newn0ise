// Glass that shows something. A screen in the world is a cabinet playing itself, a channel, or something alive: n0ise's own living rules (src/living), worked out on the spot, never a recording.
//   manifest  glass: [[what, x, y, z, turn, width, height, tip], ...]   floorlife: [rule, x, z, width, depth]
import * as THREE from 'three';
import { cel } from './paint.js';
import { GAMES, Cabinet } from './arcade.js';
import { hash } from './symbols.js';
import {createDesktopPreview} from '../../../src/room/desktop-preview.js';
import {savedWallpaper} from '../../../src/desktop/wallpaper-bridge.js';
import { RULES, birth, step, touch } from '../../../src/living/core.js';
const LOOK = { coral: ['#2a0f1c', '#8f2f34', '#e07a4a', '#ffe2b0'], vines: ['#101c14', '#2f5a3a', '#8fae4a', '#fff0b8'], slime: ['#120e20', '#4a2f6a', '#c85a7a', '#ffd9a0'], folds: ['#1a1014', '#6a2a2a', '#d98a4a', '#fff0d0'], swarm: ['#0c1420', '#2f5a72', '#7fb8b0', '#fff2cc'], cracks: ['#1a120c', '#5a3a24', '#c99a5a', '#fff4d8'], flock: ['#141020', '#3a4a7a', '#c0b0d8', '#fff4d8'], brushes: ['#1c0f0a', '#8f4a24', '#e0b04a', '#fff0c8'] }, rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
class Life {   // a small sheet of a living rule, coloured into a canvas of the same size
  constructor(rule, w = 96, h = 72, warm = 260) { this.rule = RULES[rule] ? rule : 'coral'; this.w = w; this.h = h; this.pal = LOOK[this.rule].map(rgb); this.warm = warm; this.seed = Math.random() * 1e6 | 0; this.grow(); }
  grow() { this.L = birth({ seed: this.seed = (this.seed + 7919) % 999983, rule: this.rule, params: {}, body: { w: this.w, h: this.h, mask: '0 ' + (this.w * this.h).toString(36) } }); this.o = new Float32Array(this.w * this.h * 4); this.left = this.warm; }
  tick(n) { if (this.left > 0) { n += 10; this.left -= 10; } if (this.L.tick > 5200) this.grow(); for (let i = 0; i < n; i++) step(this.L); }
  poke(n = 6) { for (let i = 0; i < n; i++) touch(this.L, this.w * (0.3 + Math.random() * 0.4), this.h * (0.3 + Math.random() * 0.4)); }
  draw(c) { const { o, w, h, pal: P } = this, im = this.im ||= c.createImageData(w, h), d = im.data; o.fill(0); this.L.rule.paint(this.L, o); for (let i = 0, k = 0; i < o.length; i += 4, k += 4) { const a = Math.min(1, Math.max(0, o[i])), t = Math.min(1, Math.max(0, o[i + 1])), A = t < 0.6 ? P[1] : P[2], B = t < 0.6 ? P[2] : P[3], f = t < 0.6 ? t / 0.6 : (t - 0.6) / 0.4, z = Math.min(1, a * 1.5); for (let q = 0; q < 3; q++) d[k + q] = P[0][q] + (A[q] + (B[q] - A[q]) * f - P[0][q]) * z; d[k + 3] = 255; } c.putImageData(im, 0, 0); }
}
const CHANNEL = {
  bars: (c, t) => { const C = ['#efe3c2', '#e6b93a', '#58b8b0', '#5f7d3a', '#d9718a', '#c8342c', '#2f4f7a']; C.forEach((k, i) => { c.fillStyle = k; c.fillRect(i * 160 / 7, 0, 24, 82); }); c.fillStyle = '#17101c'; c.fillRect(0, 80, 160, 40); c.fillStyle = '#efe3c2'; c.beginPath(); c.arc(80, 58, 30, 0, 7); c.fill(); c.fillStyle = '#17101c'; c.font = '800 19px Futura, "Trebuchet MS", sans-serif'; c.textAlign = 'center'; const s = Math.floor(86400 - t % 86400); c.fillText([s / 3600 | 0, (s / 60 | 0) % 60].map(v => String(v).padStart(2, '0')).join(':'), 80, 65); c.fillStyle = '#e6b93a'; c.font = '700 11px Futura, "Trebuchet MS", sans-serif'; c.fillText('PLEASE STAND BY', 80, 106); },
  snow: (c, t) => { const im = c.createImageData(160, 120), d = im.data; for (let i = 0; i < d.length; i += 4) { const y = i / 640 | 0, v = 40 + Math.random() * 150 + (Math.abs((t * 40) % 140 - y) < 8 ? 60 : 0); d[i] = v; d[i + 1] = v * 0.96; d[i + 2] = v * 0.86; d[i + 3] = 255; } c.putImageData(im, 0, 0); },
  tide: (c, t) => { c.fillStyle = '#e0a45a'; c.fillRect(0, 0, 160, 52); c.fillStyle = '#fff0c8'; c.beginPath(); c.arc(112, 40, 13, 0, 7); c.fill(); for (let i = 0; i < 17; i++) { c.fillStyle = ['#1f5a62', '#2f7f7c', '#58b8b0'][i % 3]; c.beginPath(); c.moveTo(0, 120); for (let x = 0; x <= 160; x += 8) c.lineTo(x, 48 + i * 4.4 + Math.sin(x * 0.05 + t * (0.7 + i * 0.05) + i * 1.3) * (1 + i * 0.3)); c.lineTo(160, 120); c.fill(); } c.fillStyle = '#17101c'; const x = (t * 4) % 200 - 20; c.beginPath(); c.moveTo(x, 50); c.lineTo(x + 14, 50); c.lineTo(x + 11, 54); c.lineTo(x + 3, 54); c.fill(); c.fillRect(x + 6, 38, 1.4, 12); },
};
export const CHANNELS = ['tide', 'vines', 'bars', 'coral', 'pool', 'swarm', 'redline', 'slime', 'snow'];
export class Screens {
  constructor(scene, sky, own) { this.scene = scene; this.sky = sky; this.own = own; this.src = new Map(); this.list = []; this.turn = 0; }
  source(what, w, h) {
    const k = what + (w || ''); if (this.src.has(k)) return this.src.get(k); const cv = document.createElement('canvas'), life = !!RULES[what], game = !!GAMES[what]; cv.width = game ? 320 : life ? w || 96 : 160; cv.height = game ? 240 : life ? h || 72 : 120; const c = cv.getContext('2d'), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; const s = { what, cv, c, t, at: [], next: 0, life: life ? new Life(what, cv.width, cv.height) : null, cab: game ? new Cabinet(what) : null }; if(what==='orchid'){
      s.preview=createDesktopPreview({canvas:cv,onDraw:()=>{t.needsUpdate=true;}});
      const scoped={getItem:key=>localStorage.getItem(key+'.neural')};s.preview.setWallpaper(savedWallpaper(scoped));s.drawn=true;
    }
    this.src.set(k, s); this.own.push(t); return s;
  }
  hang([what, x, y, z, turn, w, h, tip = 0]) { const s = this.source(what), m = cel({ map: s.t, clean: true, glow: 1, brush: 0 }, this.sky), q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.rotation.order = 'YXZ'; q.rotation.y = turn * Math.PI / 180; q.rotation.x = tip * Math.PI / 180; q.position.set(x, y, z); q.userData.text = true; this.scene.add(q); s.at.push(q.position); this.own.push(q.geometry, m); const e = { q, m, s }; this.list.push(e); return e; }
  carpet([what, x, z, w, d], y) { const s = this.source(what, 128, 128), m = cel({ map: s.t, clean: true, glow: 0.7, brush: 0 }, this.sky), q = new THREE.Mesh(new THREE.CircleGeometry(w / 2, 64), m); q.rotation.x = -Math.PI / 2; q.scale.y = d / w; q.position.set(x, y + 0.035, z); this.scene.add(q); s.at.push(q.position); this.own.push(q.geometry, m); this.bed = s; }
  tune(e, what) { const s = this.source(what); e.s = s; s.at.push(e.q.position); e.m.uniforms ? (e.m.uniforms.map.value = s.t) : (e.m.map = s.t); }
  /** Only what is near is worked out, and never more than two in a frame, so a wall of screens costs the same as two. */
  step(dt, t, eye) { const all = [...this.src.values()]; if (!all.length) return; for (const s of all) s.wait = (s.wait || 0) + dt; let done = 0; for (let n = 0; n < all.length && done < 2; n++) { const s = all[(this.turn + n) % all.length], every = s.cab ? 0.05 : s.life ? 0.11 : 0.12; if (s.wait < every) continue; const d = eye ? Math.min(...s.at.map(p => p.distanceTo(eye))) : 0; if (d > 60 && s.drawn) { s.wait = 0; continue; } if (s.cab) { s.cab.step(Math.min(0.1, s.wait), {}); s.cab.draw(s.c); } else if (s.life) { s.life.tick(3); s.life.draw(s.c); } else if(s.what!=='orchid')CHANNEL[s.what]?.(s.c, t); s.t.needsUpdate = true; s.drawn = true; s.wait = 0; done++; this.turn = (this.turn + n + 1) % all.length; } }
}
void hash;
