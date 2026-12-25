// Camera, Photos and Music (with the radio). The camera is the one full-screen app: the phone steps aside and the world comes back with a viewfinder (phone.js); everything it takes lands in Photos.
import { W, clamp } from './kit.js';
import { TRACKS, STATIONS } from './music.js';
import { hh } from './store.js';

const ARTISTS = ['Low Tide', 'The Underpass', 'Soft Signal'], ART = [['#d79c6a', '#334f63'], ['#9993cf', '#26334e'], ['#df7898', '#2d2442']];
const fmtT = s => Math.floor(s / 60) + ':' + String(Math.floor(s) % 60).padStart(2, '0');

export function mediaApps(host) {
  const st = host.store, mu = host.music, imgs = new Map();
  const img = (os, p) => { let im = imgs.get(p.id); if (!im) { im = new Image(); im.onload = () => os.invalidate(); im.src = p.url; imgs.set(p.id, im); if (imgs.size > 40) imgs.delete(imgs.keys().next().value); } return im.complete && im.naturalWidth ? im : null; };
  const cover = (k, im, x, y, w, h, r) => { const g = k.g; g.save(); k.rr(x, y, w, h, r); g.clip(); if (im) { const sc = Math.max(w / im.width, h / im.height), iw = im.width * sc, ih = im.height * sc; g.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); } else k.rect(x, y, w, h, k.P.cardSolid); g.restore(); };
  const volume = (os, k, y) => { const v = host.volume(); k.glyph('sound', 30, y + 11, 16, k.P.muted, 1.8); k.slider('vol', 'Volume', 48, y, 262, v, n => host.setVolume(n)); k.text(Math.round(v * 100) + '', 330, y + 11, 11, k.P.muted, 600, 'center'); };
  return [
    { id: 'camera', name: 'Camera', full(os) { host.openCamera(); } },
    { id: 'gallery', title: 'Photos',
      draw(os, k) { const P = k.P, ps = st.photos(); let y = k.startScroll(); if (!ps.length) { k.glyph('gallery', W / 2, y + 100, 60, P.muted, 1.3); k.text('No photos yet', W / 2, y + 160, 18, P.text, 650, 'center'); k.text('Photos you take with Camera appear here.', W / 2, y + 184, 13, P.muted, 500, 'center'); k.button('opencam', 'Open camera', 30, y + 214, 300, 50, () => os.push('camera'), { primary: true }); y += 280; }
        else { k.text(ps.length + (ps.length === 1 ? ' photo' : ' photos'), 20, y + 12, 13, P.muted, 600); y += 30; const cw = 106; ps.forEach((p, i) => { const x = 17 + (i % 3) * (cw + 4), yy = y + Math.floor(i / 3) * (cw * 1.25 + 4); cover(k, img(os, p), x, yy, cw, cw * 1.25, 8); k.hit('ph-' + p.id, 'Photo ' + (i + 1), x, yy, cw, cw * 1.25, () => os.push('photo', p.id)); }); y += Math.ceil(ps.length / 3) * (cw * 1.25 + 4); }
        k.endScroll(y); } },
    { id: 'photo', title: (os, page) => { const p = st.photos().find(q => q.id === page.data); return p ? p.place : 'Photo'; },
      draw(os, k, page) { const P = k.P, ps = st.photos(), p = ps.find(q => q.id === page.data); if (!p) { os.back(); return; } const im = img(os, p); const ar = im ? im.width / im.height : 1.4, w = 326, h = Math.min(480, w / ar); cover(k, im, 17, 106, w, h, 14); k.text(p.place, 20, 106 + h + 24, 17, P.text, 700); k.text(hh(p.t) + ' · ' + (p.selfie ? 'Selfie' : 'World capture'), 20, 106 + h + 46, 12.5, P.muted, 500);
        const by = Math.min(106 + h + 70, 560); k.button('save', 'Save to device', 20, by, 156, 48, () => { const a = document.createElement('a'); a.href = p.url; a.download = 'n0ise-' + p.id + '.jpg'; a.click(); os.toast('Saved to downloads'); }, { icon: 'check', size: 13 }); k.button('del', 'Delete', 184, by, 156, 48, () => { st.deletePhoto(p.id); imgs.delete(p.id); os.back(); }, { icon: 'trash', danger: true, size: 13 });
        const i = ps.indexOf(p); if (i > 0) k.button('prevp', '', 20, 618, 72, 40, () => { page.data = ps[i - 1].id; }, { icon: 'back', noText: true }); if (i < ps.length - 1) k.button('nextp', '', 268, 618, 72, 40, () => { page.data = ps[i + 1].id; }, { icon: 'chevron', noText: true }); } },
    { id: 'music', title: 'Pulse', onOpen(os, page) { page.tab = mu.mode || 'music'; },
      live: () => mu.on,
      draw(os, k, page) { const P = k.P; let y = k.segmented('mu-tab', [['music', 'Library'], ['radio', 'Radio']], page.tab, 100, v => { page.tab = v; mu.mode = v; });
        const wide = page.tab === 'radio' && host.radio?.();   // out in South Africa the phone picks up the real stations
        if (wide) { const cur = wide.list.find(s => s.id === wide.now); k.rect(17, y + 6, 326, 92, P.card, 18); k.text(cur ? cur.name : 'Radio off', 180, y + 50, 22, cur ? P.accent : P.text, 700, 'center'); k.text(cur ? cur.sub : 'Pick a station', 180, y + 76, 13, P.muted, 500, 'center'); y += 108;
          y = k.startScroll(y, 676); if (cur) y = k.row('st-off', 'Turn off', y, () => host.tuneRadio('off'), { icon: 'radio', chevron: false, h: 48 }) + 6; y = k.section('Stations', y); for (const s of wide.list) y = k.row('st-' + s.id, s.name, y, () => host.tuneRadio(s.id), { icon: 'radio', sub: s.sub, value: s.id === wide.now ? 'On' : '', valueColor: P.accent, chevron: false, h: 56 }); k.endScroll(y); return; }
        if (page.tab === 'radio') { const cur = STATIONS.find(s => s.track === mu.i) || STATIONS[0], on = mu.on && mu.mode === 'radio'; k.rect(17, y + 6, 326, 120, P.card, 18); k.text(on ? cur.mhz.toFixed(1) : '— — —', 180, y + 60, 46, P.text, 200, 'center'); k.text(on ? cur.name : 'Radio off', 180, y + 100, 14, on ? P.accent : P.muted, 650, 'center');
          // dial: stations along a ruler, needle at the tuned one
          const dx = 40, dw = 280, dy = y + 116; for (let i = 0; i <= 28; i++) k.rect(dx + i * dw / 28, dy - (i % 4 === 0 ? 8 : 4), 1.2, i % 4 === 0 ? 8 : 4, P.border); if (on) { const f = (cur.mhz - 88) / 14; k.rect(dx + dw * f - 1, dy - 16, 2.4, 18, P.accent, 1); }
          y += 144; y = k.section('Stations', y); for (const s of STATIONS) y = k.row('st-' + s.mhz, s.name, y, () => { mu.mode = 'radio'; if (on && mu.i === s.track) mu.pause(); else mu.play(s.track); os.dirty = true; }, { icon: 'radio', sub: s.mhz.toFixed(1) + ' FM', value: on && mu.i === s.track ? 'Playing' : '', valueColor: P.accent, chevron: false, h: 56 }); y += 6; volume(os, k, y); return; }
        const t = TRACKS[mu.i], c = ART[mu.i % ART.length]; const gr = k.g.createLinearGradient(40, y + 8, 320, y + 260); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); k.rect(50, y + 8, 260, 250, gr, 20); k.g.save(); k.rr(50, y + 8, 260, 250, 20); k.g.clip(); for (let i = 0; i < 10; i++) { k.g.strokeStyle = 'rgba(255,255,255,.2)'; k.g.lineWidth = 2; k.g.beginPath(); k.g.ellipse(180, y + 133, 26 + i * 11 + (mu.on ? Math.sin(os.t * 2 + i) * 2 : 0), 14 + i * 9, -.35, 0, 7); k.g.stroke(); } k.g.restore(); k.glyph('music', 180, y + 133, 54, 'rgba(255,255,255,.9)', 1.6);
        k.text(t.name, 180, y + 290, 22, P.text, 720, 'center'); k.text(ARTISTS[mu.i % ARTISTS.length] + ' · generated live', 180, y + 316, 13, P.muted, 500, 'center'); const el = mu.elapsed; k.rect(30, y + 338, 300, 4, P.border, 2); k.rect(30, y + 338, 300 * ((el % 32) / 32), 4, P.text, 2); k.text(fmtT(el), 30, y + 356, 11, P.muted, 500); k.text('Live', 330, y + 356, 11, P.muted, 500, 'right');
        const cy = y + 392; k.button('prev', '', 52, cy, 70, 52, () => mu.play(mu.i - 1), { icon: 'prev', noText: true }); k.button('play', '', 136, cy, 88, 52, () => { mu.mode = 'music'; mu.on ? mu.pause() : mu.play(); os.dirty = true; }, { primary: true, icon: mu.on ? 'pause' : 'play', noText: true }); k.button('next', '', 238, cy, 70, 52, () => mu.play(mu.i + 1), { icon: 'next', noText: true });
        volume(os, k, cy + 70); if (!mu.ready()) k.text('Tap play to start the audio', 180, cy + 112, 12, P.muted, 500, 'center'); } },
  ];
}
