// Maps, Weather, Wallet and Garage: each reads the running world (host.* adapters in phone.js), none keeps its own copy of the truth.
import { W, clamp } from './kit.js';
import { fmtDist } from './os.js';

const PRICES = { compact: 400, utility: 900 };
const money = n => '$' + Math.round(n).toLocaleString('en-US');

export function worldApps(host) {
  const st = host.store, a = host.a;
  const mapPage = (os, k, page) => {
    const P = k.P, M = page.map || (page.map = { zoom: 0.55, north: false }), X = 16, Y = 98, MW = 328, MH = 318, c = host.here(), yaw = host.yaw();
    const heading = M.north ? 0 : yaw + Math.PI, cos = Math.cos(heading), sin = Math.sin(heading), s = M.zoom, cx = X + MW / 2, cy = Y + MH * (M.north ? .5 : .62);
    const pr = (x, z) => { const dx = x - c.x, dz = z - c.z; return [cx + (dx * cos - dz * sin) * s, cy + (dx * sin + dz * cos) * s]; };
    const inv = (px, py) => { const u = (px - cx) / s, v = (py - cy) / s; return { x: c.x + u * cos + v * sin, z: c.z - u * sin + v * cos }; };
    const g = k.g, d = host.mapData(c.x, c.z, Math.hypot(MW, MH) / s * .6), land = P.dark ? '#171c22' : '#e7eadf', road = P.dark ? '#3a444f' : '#ffffff', cas = P.dark ? '#0d1115' : '#c4c8bb';
    g.save(); k.rr(X, Y, MW, MH, 18); g.clip(); k.rect(X, Y, MW, MH, land);
    g.lineCap = 'round'; g.lineJoin = 'round'; for (const pass of [0, 1]) for (const r of d.roads) { const p0 = pr(r[0], r[1]), p1 = pr(r[2], r[3]), w = Math.max(2, (r[4] || 8) * s); g.strokeStyle = pass ? road : cas; g.lineWidth = pass ? w : w + 2; g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke(); }
    if (!d.roads.length) { g.strokeStyle = P.border; g.lineWidth = 1; for (let r = 50; r < 400; r += 50) { g.beginPath(); g.arc(cx, cy, r * s, 0, 7); g.stroke(); } k.text('No streets here', cx, Y + 40, 12, P.muted, 600, 'center'); }
    const wp = host.pinPos(); if (wp) { const q = pr(wp.x, wp.z), p0 = [cx, cy]; g.strokeStyle = P.accent; g.lineWidth = 4; g.setLineDash([2, 8]); g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(q[0], q[1]); g.stroke(); g.setLineDash([]); }
    if (d.route) { g.strokeStyle = '#f0b86a'; g.lineWidth = 3; g.beginPath(); d.route.forEach((p, i) => { const q = pr(p[0], p[1]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.stroke(); }
    for (const dot of d.dots) { const q = pr(dot.x, dot.z); if (q[0] < X - 20 || q[0] > X + MW + 20 || q[1] < Y - 20 || q[1] > Y + MH + 20) { if (dot.label) { const ex = clamp(q[0], X + 14, X + MW - 14), ey = clamp(q[1], Y + 14, Y + MH - 14); k.circle(ex, ey, 4, dot.c); } continue; } if (dot.label) { k.circle(q[0], q[1], 11, P.dark ? '#0d1115' : '#fff'); k.circle(q[0], q[1], 9, dot.c); k.text(dot.label, q[0], q[1] + .5, 9.5, '#fff', 750, 'center'); } else k.circle(q[0], q[1], dot.r || 3, dot.c); }
    if (wp) { const q = pr(wp.x, wp.z), ex = clamp(q[0], X + 14, X + MW - 14), ey = clamp(q[1], Y + 22, Y + MH - 14); k.glyph('pin', ex, ey - 8, 26, P.accent, 2.2); k.circle(ex, ey - 11, 3, P.accent); }
    // you: a blue dot with a view cone toward where you face
    const fx = Math.sin(yaw), fz = Math.cos(yaw), a0 = pr(c.x, c.z), a1 = pr(c.x + fx * 10, c.z + fz * 10), ang = Math.atan2(a1[1] - a0[1], a1[0] - a0[0]); g.save(); g.translate(cx, cy); g.rotate(ang); const cone = g.createRadialGradient(0, 0, 4, 0, 0, 44); cone.addColorStop(0, 'rgba(76,141,255,.55)'); cone.addColorStop(1, 'rgba(76,141,255,0)'); g.fillStyle = cone; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 44, -.5, .5); g.closePath(); g.fill(); g.restore(); k.circle(cx, cy, 8.5, '#fff'); k.circle(cx, cy, 6, '#2f7bff');
    // compass
    const nx = Math.sin(heading) * 1, nz = -Math.cos(heading); k.circle(X + MW - 24, Y + 24, 15, P.dark ? 'rgba(20,24,30,.8)' : 'rgba(255,255,255,.88)'); const ax = X + MW - 24 - Math.sin(-heading + 0) * 0; k.text('N', X + MW - 24 + Math.sin(heading) * 7, Y + 24 - Math.cos(heading) * 7, 10, '#e5483f', 800, 'center'); g.restore();
    g.strokeStyle = P.border; g.lineWidth = 1; k.rr(X + .5, Y + .5, MW - 1, MH - 1, 18); g.stroke();
    k.hit('mapfield', 'Map. Tap to drop a pin', X, Y, MW, MH, () => { }, { tap: (px, py) => { const w = inv(px, py); st.setWaypoint({ x: w.x, z: w.z, name: 'Dropped pin' }); os.toast('Pin dropped'); os.dirty = true; } });
    let y = Y + MH + 12; const bw = 76;
    k.button('zin', '+', 17, y, 60, 38, () => { M.zoom = Math.min(3, M.zoom * 1.35); }, { size: 20 }); k.button('zout', '−', 83, y, 60, 38, () => { M.zoom = Math.max(0.12, M.zoom / 1.35); }, { size: 20 }); k.button('north', M.north ? 'North up' : 'Heading up', 149, y, 100, 38, () => { M.north = !M.north; }, { size: 12.5 }); k.button('clr', 'Clear pin', 255, y, 88, 38, () => st.setWaypoint(null), { size: 12.5, disabled: !wp });
    y += 50; const info = wp ? host.pinInfo() : null; k.text(info ? info.name : 'Tap the map to drop a pin', 20, y + 6, 15, P.text, 700); if (info) k.text(fmtDist(info.dist) + ' · ' + info.walk + ' walk' + (info.drive ? ' · ' + info.drive + ' drive' : ''), 20, y + 26, 12.5, P.muted, 500);
    y = k.startScroll(y + 42, 676); y = k.section('Nearby', y); for (const p of host.places()) y = k.row('pl-' + p.id, p.name, y, () => { host.setPin(p); os.dirty = true; }, { icon: 'pin', sub: p.sub, value: p.dist != null ? fmtDist(p.dist) : '', h: 50, chevron: false }); k.endScroll(y);
  };
  const row = (k, y, label, v, os) => k.row('w-' + label, label, y, () => os.toast(label + ': ' + v), { value: v, chevron: false });
  return [
    { id: 'map', title: 'Maps', draw: mapPage, live: () => true },
    { id: 'weather', title: 'Weather',
      draw(os, k) { const P = k.P, w = host.weather(), env = host.env(); const gr = k.g.createLinearGradient(0, 100, 0, 330); gr.addColorStop(0, w.rain > .3 ? '#4f6173' : w.night ? '#1f2d4d' : '#3f78b8'); gr.addColorStop(1, w.rain > .3 ? '#8c98a5' : w.night ? '#4b5f8f' : '#9cc8e8'); k.rect(17, 102, 326, 226, gr, 20); k.text('Here', 180, 128, 15, '#fff', 650, 'center'); k.glyph(w.icon, 180, 196, 66, '#fff', 1.3); k.text(w.label, 180, 262, 30, '#fff', 650, 'center'); k.text(w.sub, 180, 296, 12.5, 'rgba(255,255,255,.85)', 500, 'center');
        let y = k.startScroll(344, 676); y = k.section('Conditions', y + 2); for (const [l, v] of [['Rain', Math.round(w.rain * 100) + '%'], ['Road surface', w.wet < .08 ? 'Dry' : w.wet < .5 ? 'Damp' : 'Wet'], ['Wind', (env.wind * 12).toFixed(1) + ' m/s'], ['Cloud cover', Math.round(env.cloud * 100) + '%'], ['Grip', Math.round((1 - .3 * w.wet) * 100) + '%'], ['Daylight', w.night ? 'Night' : env.day > .6 ? 'Day' : 'Dusk or dawn']]) y = row(k, y, l, v, os); k.endScroll(y); } },
    { id: 'wallet', title: 'Wallet',
      draw(os, k) { const P = k.P, S = a.save; const gr = k.g.createLinearGradient(17, 100, 343, 240); gr.addColorStop(0, '#2f4f7f'); gr.addColorStop(1, '#142640'); k.rect(17, 100, 326, 136, gr, 20); k.text('Balance', 36, 128, 13, 'rgba(255,255,255,.75)', 600); k.text(money(S.get('wallet')), 36, 176, 40, '#fff', 300); k.text('Vault · personal', 36, 214, 11.5, 'rgba(255,255,255,.7)', 600);
        let y = k.startScroll(248, 676); y = k.section('Recent activity', y + 6); const list = (S.get('phone.tx') || []).slice().reverse(); for (const t of list.slice(0, 20)) { k.rect(17, y, 326, 56, P.card, 14); k.text(k.fit(t.what, 220, 14, 650), 32, y + 20, 14, P.text, 650); k.text(hh2(t.n), 32, y + 40, 11, P.muted); k.text((t.amount >= 0 ? '+' : '−') + money(Math.abs(t.amount)), 328, y + 28, 15, t.amount >= 0 ? P.green : P.text, 650, 'right'); y += 64; }
        if (!list.length) k.text('No transactions yet', W / 2, y + 40, 14, P.muted, 500, 'center'); k.endScroll(y); } },
    // Stoep Market: a make-believe marketplace inside the game. The things, prices and sales live in the world's own save (host.market()); this only shows them.
    { id: 'market', title: 'Stoep Market', live: () => true,
      draw(os, k) { const P = k.P, m = host.market(); let y = k.startScroll(); if (!m) { k.text('Opens in South Africa', W / 2, 330, 17, P.text, 700, 'center'); k.text('Start the world to buy and sell things', W / 2, 358, 13, P.muted, 500, 'center'); k.endScroll(y); return; }
        const L = m.listings(), mine = m.sellable(), sold = m.sold(); y = k.section(L.length ? 'Selling now' : 'Nothing for sale yet', y + 4); for (const l of L) { k.rect(17, y, 326, 78, P.card, 14); k.text(k.fit(l.name, 190, 15, 700), 32, y + 24, 15, P.text, 700); k.text(l.price + ' · ' + l.left, 32, y + 50, 12, P.muted, 500); k.button('take-' + l.id, 'Take back', 238, y + 17, 92, 44, () => { const r = m.cancel(l.id); if (r) os.toast(r); }, { size: 12.5 }); y += 86; }
        y = k.section('Your things', y + 8); for (const t of mine) y = k.row('sell-' + t.id, k.fit(t.name, 190, 14, 600), y, () => os.push('market-item', t.id), { value: t.worth }); if (!mine.length) { k.text('Find, buy or be given something first', 22, y + 12, 13, P.muted); y += 34; }
        if (sold.length) { y = k.section('Sold', y + 10); for (const s of sold) { k.rect(17, y, 326, 56, P.card, 14); k.text(k.fit(s.name, 200, 14, 650), 32, y + 20, 14, P.text, 650); k.text('to ' + s.buyer, 32, y + 40, 11, P.muted); k.text('+ ' + s.price, 328, y + 28, 14, P.green, 650, 'right'); y += 64; } } k.endScroll(y); } },
    { id: 'market-item', title: 'Sell',
      draw(os, k, page) { const P = k.P, m = host.market(), t = m && m.item(page.data); if (!t) { k.text('It is no longer here', W / 2, 330, 16, P.muted, 600, 'center'); return; } if (page.price == null) page.price = t.start; const q = m.quote(page.data, page.price); k.appIcon('market', W / 2, 170, 40); k.text(k.fit(t.name, 310, 24, 720), W / 2, 244, 24, P.text, 720, 'center'); k.text(t.cond + ' · worth ' + t.worth, W / 2, 274, 13, P.muted, 500, 'center'); k.text(q.price, W / 2, 340, 42, P.text, 300, 'center'); k.slider('price', 'Price', 30, 384, 300, page.price, v => { page.price = v; os.invalidate(); }); k.text('Sells in about ' + q.time, W / 2, 432, 13, P.muted, 500, 'center');
        k.button('list', t.why || 'List it', 20, 480, 320, 54, () => { const r = m.list(page.data, page.price); if (r) { os.toast(r); os.back(); } }, { primary: true, disabled: !!t.why }); k.button('no', 'Keep it', 20, 544, 320, 50, () => os.back()); } },
    { id: 'vehicles', title: 'Garage',
      draw(os, k) { const P = k.P, S = a.save, owned = S.get('vehicles.owned') || []; let y = k.startScroll(); const models = host.vehicles(); for (const id of Object.keys(models)) { const v = models[id], has = owned.includes(id), odo = (S.get('vehicles.odo.' + id) || 0) / 1000; k.rect(17, y, 326, 96, P.card, 16); k.glyph('car', 52, y + 48, 34, P.accent, 1.8); k.text(v.name, 86, y + 34, 16, P.text, 700); k.text(has ? odo.toFixed(1) + ' km driven' : money(PRICES[id] || 0), 86, y + 58, 12.5, P.muted, 500);
          if (has) k.text('Owned', 326, y + 34, 12.5, P.green, 700, 'right'); else k.button('buy-' + id, 'Buy', 262, y + 22, 66, 40, () => os.push('purchase', id), { primary: S.get('wallet') >= (PRICES[id] || 0), disabled: S.get('wallet') < (PRICES[id] || 0), size: 13 }); y += 104; }
        y = k.row('locate', 'Locate nearest car', y + 4, () => { const c = host.nearestCar(); if (c) { host.setPin(c); os.push('map'); } else os.toast('No car nearby'); }, { icon: 'pin' }); k.endScroll(y); } },
    { id: 'purchase', title: 'Confirm purchase',
      draw(os, k, page) { const P = k.P, id = page.data, v = host.vehicles()[id], price = PRICES[id] || 0, bal = a.save.get('wallet'); k.glyph('car', W / 2, 190, 90, P.accent, 1.2); k.text(v ? v.name : id, W / 2, 270, 26, P.text, 700, 'center'); k.text(money(price), W / 2, 312, 34, P.text, 300, 'center'); k.text('Balance after: ' + money(bal - price), W / 2, 350, 13, bal - price < 0 ? P.red : P.muted, 500, 'center');
        k.button('confirm', 'Pay ' + money(price), 20, 470, 320, 54, () => { if (host.buy(id)) os.back(); }, { primary: true, disabled: bal < price }); k.button('cancel', 'Cancel', 20, 534, 320, 50, () => os.back()); } },
  ];
}
const hh2 = n => { const d = new Date(n); return isNaN(d) ? '' : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); };
const hh = t => t;
