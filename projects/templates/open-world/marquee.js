// Roadside bulb signs: a painted panel on two posts, a bent arrow studded with bulbs and a small lit box underneath. The places they name do not exist.
import * as THREE from 'three';
import { kit } from './stalls.js';

/* name, what it is, small box, paint, lettering, trim */
export const MARKS = [
  ['Quiver Tree', 'MOTEL', 'ROOMS OPEN', '#214a4c', '#f6e6bd', 0xc8552f], ['Night Heron', 'ROOMS', 'HOT SHOWERS', '#2b2d38', '#f3d9a0', 0xb8892f], ['Kingfisher', 'BAR', 'OPEN LATE', '#74302a', '#f7e3b4', 0x2f6d75], ['Ou Windpomp', 'CAFE', 'PIES + COFFEE', '#e5d6ae', '#8a2f24', 0x2f5a50],
  ['Blue Gum', 'GRILL', 'FAMILIES', '#2f5a48', '#f5e8c4', 0xd29a35], ['Milky Way', 'MOTEL', 'ROOMS OPEN', '#1f2b4c', '#f3e2b0', 0xb5452f], ['Three Koppies', 'STORE', 'ICE + WOOD', '#c98a34', '#2a211a', 0x7a2f26], ['Swallow', 'BAR', 'LIVE MUSIC', '#4a2b45', '#f4dcae', 0xc77a2f],
];
const W = 512, H = 384, C = 4, R = 2;

function sheet(lit) {
  const c = document.createElement('canvas'); c.width = W * C; c.height = H * R; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.textAlign = 'center'; x.textBaseline = 'middle';
  MARKS.forEach(([name, what, box, bg, fg], i) => { x.save(); x.translate((i % C) * W, Math.floor(i / C) * H); if (!lit) { x.fillStyle = bg; x.fillRect(0, 0, W, 276); x.fillStyle = '#ece5d0'; x.fillRect(0, 276, W, 108); for (let k = 0; k < 900; k++) { x.fillStyle = `rgba(${k % 2 ? '255,245,220' : '20,14,8'},${.02 + (k % 7) * .008})`; x.fillRect((k * 197) % W, (k * 89) % H, 2 + k % 9, 1 + k % 3); } } else { x.fillStyle = '#7c6a48'; x.fillRect(0, 276, W, 108); }
    x.strokeStyle = x.fillStyle = fg; x.lineWidth = 5; x.strokeRect(16, 16, W - 32, 244); x.font = 'italic 600 62px Georgia, "Times New Roman", serif'; x.fillText(name, W / 2, 86, W - 70); x.font = '800 104px "Helvetica Neue", Arial, sans-serif'; x.fillText(what, W / 2, 184, W - 76); x.fillStyle = lit ? '#120c06' : '#7a2018'; x.font = '700 48px "Helvetica Neue", Arial, sans-serif'; x.fillText(box, W / 2, 332, W - 40); x.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* the arrow: up from the left post, over the top, down to a head on the right. Points along it carry the bulbs. */
const PATH = [[-2.35, 2.6], [-2.35, 7.7], [2.5, 7.7], [2.5, 6.2]];
function frame(trim) {
  const k = kit(); for (const s of [-1.25, 1.25]) k.cyl(s, 3.8, 0, .085, 7.6, 0x6e7274, 0, 8); k.box(0, .12, 0, 3.3, .24, .7, 0x8b867b); k.box(0, 5.75, 0, 3.9, 2.18, .24, trim); k.box(0, 4.05, 0, 3.3, .82, .22, trim);
  for (let i = 1; i < PATH.length; i++) { const [a, b] = PATH[i - 1], [c, d] = PATH[i], L = Math.hypot(c - a, d - b); k.box((a + c) / 2, (b + d) / 2, 0, Math.abs(c - a) ? L + .3 : .3, Math.abs(c - a) ? .3 : L, .3, trim); } for (let i = 0; i < 6; i++) k.box(2.5, 6.15 - i * .11, 0, .95 - i * .17, .12, .3, trim);
  k.box(-1.8, 2.6, 0, 1.2, .14, .14, 0x6e7274); return k.done();
}
function bulbs() { const k = kit(); for (let i = 1; i < PATH.length; i++) { const [a, b] = PATH[i - 1], [c, d] = PATH[i], n = Math.round(Math.hypot(c - a, d - b) / .3); for (let j = i > 1 ? 1 : 0; j <= n; j++) for (const s of [-1, 1]) k.ball(a + (c - a) * j / n, b + (d - b) * j / n, s * .17, .055, 0xffffff); } for (const x of [-.3, 0, .3]) for (const s of [-1, 1]) k.ball(2.5 + x, 6.05 - (x ? 0 : .32), s * .17, .055, 0xffffff); return k.done(); }

let S = null;
const shared = () => S ||= (() => { const day = sheet(false), night = sheet(true); return { frames: MARKS.map(m => frame(m[5])), bulbs: bulbs(), panel: new THREE.MeshStandardMaterial({ map: day, emissiveMap: night, emissive: 0xffdfa6, emissiveIntensity: 0, roughness: .55 }), paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }), glow: new THREE.MeshStandardMaterial({ color: 0xe9dfc6, emissive: 0xffb44e, emissiveIntensity: 0, roughness: .3 }) }; })();
/* k: 0 by day, 1 in the dark */
export const lightMarks = k => { if (!S) return; S.panel.emissiveIntensity = k * 1.5; S.glow.emissiveIntensity = k * 5; };

/* list: [x, y, z, yaw, which] in tile metres. Returns a group; `own` collects what must be disposed with the tile. */
export function marks(list, own) {
  const s = shared(), g = new THREE.Group(), M = new THREE.Matrix4(), put = (geo, mat, l, shadow) => { const m = new THREE.InstancedMesh(geo, mat, l.length); m.userData.shared = true; l.forEach((q, i) => m.setMatrixAt(i, M.makeRotationY(q[3]).setPosition(q[0], q[1], q[2]))); m.castShadow = shadow; m.receiveShadow = shadow; m.computeBoundingSphere(); g.add(m); };
  for (let i = 0; i < MARKS.length; i++) { const l = list.filter(q => q[4] === i); if (l.length) put(s.frames[i], s.paint, l, true); } put(s.bulbs, s.glow, list, false);
  const p = [], n = [], u = [], ix = []; for (const [x, y, z, yaw, i] of list) for (const side of [0, Math.PI]) for (const [w, h, y0, v0, v1] of [[3.7, 1.98, 4.76, 1 - 276 / 384, 1], [3.1, .66, 3.72, 0, 1 - 276 / 384]]) { const a = yaw + side, c = Math.cos(a), q = Math.sin(a), b = p.length / 3, U = (i % C) / C, V = 1 - (Math.floor(i / C) + 1) / R; for (const [sx, sy] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(x + c * sx * w / 2 + q * .135, y + y0 + sy * h, z - q * sx * w / 2 + c * .135); n.push(q, 0, c); u.push(U + (sx > 0 ? .998 : .002) / C, V + (sy ? v1 - .002 : v0 + .002) / R); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); geo.setIndex(ix); own.push(geo); g.add(new THREE.Mesh(geo, s.panel)); return g;
}
