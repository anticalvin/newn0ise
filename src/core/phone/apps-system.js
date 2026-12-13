// Settings and its pages. Everything here is a real switch: theme, wallpaper, ringtone, volume, haptics and the accessibility options change the phone immediately and persist in the game save.
import { W, WALLS } from './kit.js';
import { TONES, ringtone } from './music.js';

export function systemApps(host) {
  const st = host.store, a = host.a;
  const sub = (id, title, draw, extra = {}) => ({ id, title, draw, ...extra });
  const toggleRow = (os, k, y, key, label, icon) => k.row('s-' + key, label, y, () => { st.setting(key, !st.settings()[key]); }, { icon, toggle: !!st.settings()[key] });
  return [
    { id: 'settings', title: 'Settings',
      draw(os, k) { const P = k.P, S = st.settings(); let y = k.startScroll(); k.rect(17, y, 326, 74, P.card, 16); k.avatar('Player', 54, y + 37, 24); k.text('Player', 90, y + 28, 19, P.text, 720); k.text('Battery ' + Math.round(host.battery()) + '%' + (host.charging() ? ' · charging' : ''), 90, y + 52, 12.5, P.muted, 500); y += 86;
        y = k.section('Personalise', y); for (const [key, label, ico] of [['wallpaper', 'Wallpaper', 'gallery'], ['ringtone', 'Ringtone', 'bell'], ['appearance', 'Appearance', 'sun'], ['sound', 'Sound and haptics', 'sound'], ['access', 'Accessibility', 'person']]) y = k.row(key, label, y, () => os.push(key), { icon: ico, value: key === 'appearance' ? cap(S.theme) : key === 'ringtone' ? S.tone : undefined });
        y = k.section('System', y + 10); y = toggleRow(os, k, y, 'notifications', 'Banners', 'reminders'); y = k.row('about', 'About', y, () => os.push('about'), { icon: 'info' });
        { const sh = a.shooter; y = k.section('View', y + 10); y = k.row('fpv', 'First person', y, () => { if (!sh) return; if (sh.active) sh.exit(); else sh.enter({}); os.host.close(); }, { icon: 'camera', toggle: !!(sh && sh.active) }); }
        if (a.player && a.player.soma) { y = k.section('Character', y + 10); const ch = a.player.character; y = k.row('mannequin', 'Mannequin inspection', y, () => { if (ch.model) ch.setInspection(!ch.restoreSurface); else os.toast('Character is still loading.'); }, { icon: 'person', toggle: !!ch.restoreSurface }); y = k.row('skate', 'Skateboard', y, () => a.core.exec({ cmd: 'soma.skate', enabled: !a.player.board }), { icon: 'vehicles', toggle: !!a.player.board }); }
        k.endScroll(y); } },
    sub('wallpaper', 'Wallpaper', (os, k) => { const P = k.P, S = st.settings(); let y = k.startScroll() + 4; WALLS.forEach((w, i) => { const x = 17 + (i % 2) * 166, yy = y + Math.floor(i / 2) * 232; k.wallpaper(i, x, yy, 158, 196); if (i === S.wall) { k.circle(x + 138, yy + 20, 12, P.accent); k.glyph('check', x + 138, yy + 20, 15, '#fff', 2.4); } k.text(w[0], x + 79, yy + 212, 12, P.text, 550, 'center'); k.hit('wall-' + i, w[0], x, yy, 158, 224, () => st.setting('wall', i)); }); k.endScroll(y + Math.ceil(WALLS.length / 2) * 232); }),
    sub('ringtone', 'Ringtone', (os, k) => { const S = st.settings(); let y = k.startScroll(); for (const t of Object.keys(TONES)) y = k.row('tone-' + t, t, y, () => { st.setting('tone', t); ringtone(host.music, t); }, { selected: S.tone === t, h: 54 }); k.endScroll(y); }, { focus: () => 'tone-' + st.settings().tone }),
    sub('appearance', 'Appearance', (os, k) => { const S = st.settings(); let y = k.startScroll(); for (const t of ['dark', 'light', 'auto']) y = k.row('theme-' + t, cap(t) + (t === 'auto' ? ' · follows the world clock' : ''), y, () => st.setting('theme', t), { selected: S.theme === t }); k.endScroll(y); }),
    sub('sound', 'Sound and haptics', (os, k) => { const P = k.P; let y = k.startScroll(); y = toggleRow(os, k, y, 'sound', 'Interface sounds', 'sound'); y = toggleRow(os, k, y, 'haptics', 'Vibration', 'phone'); y += 12; k.text('Volume · ' + Math.round(host.volume() * 100) + '%', 20, y + 8, 14, P.text, 650); k.slider('vol', 'Volume', 20, y + 28, 320, host.volume(), n => host.setVolume(n)); y += 70; k.endScroll(y); }),
    sub('access', 'Accessibility', (os, k) => { let y = k.startScroll(); y = toggleRow(os, k, y, 'large', 'Larger text', 'info'); y = toggleRow(os, k, y, 'contrast', 'High contrast', 'sun'); y = toggleRow(os, k, y, 'motion', 'Motion effects', 'flip'); k.endScroll(y); }),
    sub('about', 'About', (os, k) => { const P = k.P; k.text('n0ise', W / 2, 160, 40, P.text, 760, 'center'); k.text('RotOS phone', W / 2, 202, 16, P.muted, 550, 'center'); let y = 250; for (const [l, v] of [['Software', 'RotOS 2'], ['Battery', Math.round(host.battery()) + '%'], ['Signal', host.signal() + ' of 4'], ['Storage', st.photos().length + ' photos'], ['World clock', os.st.time().toFixed(2) + ' h']]) y = k.row('ab-' + l, l, y, () => os.toast(l + ': ' + v), { value: v, chevron: false }); }),
  ];
}
const cap = s => s[0].toUpperCase() + s.slice(1);
