// Bring it to life, in the Scene inspector: one tap gives the chosen object a movement, particles or a sound, and shows it at once. Tap again to take it off.
import { MOTIONS, LOOKS, HUMS } from './life.js';
const I = {
  spin: 'M20 12a8 8 0 1 1-2.6-5.9M20 4v4h-4', slide: 'M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4', hover: 'M5 19h14M12 15V4M8 8l4-4 4 4', swing: 'M12 4v9M12 16a2.5 2.5 0 1 0 0 .01M5 11c1 3 3 5 7 5s6-2 7-5', circle: 'M12 5a7 7 0 1 0 7 7M19 12l-2.5-2M19 12l2-2.5',
  fire: 'M12 21c-3.6 0-6-2.3-6-5.6 0-3.4 3-5.2 3.6-8.800C12 8 13 10 13 12c1-.6 1.4-1.6 1.5-2.7 2 1.7 3.5 3.7 3.5 6.1 0 3.3-2.4 5.6-6 5.600Z', smoke: 'M6 18h11a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.7-1.200A4.2 4.2 0 0 0 6 18Z', steam: 'M8 20c-2-2.5 2-4.5 0-7s2-4.5 0-7M15 20c-2-2.5 2-4.5 0-7s2-4.5 0-7', sparks: 'M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3', fountain: 'M12 20V8M12 8c-1-3-5-3-6 1M12 8c1-3 5-3 6 1M5 20h14', fireflies: 'M7 8h.01M16 6h.01M12 12h.01M18 14h.01M6 16h.01M14 19h.01', magic: 'M12 4l1.8 5.200L19 11l-5.2 1.800L12 18l-1.8-5.200L5 11l5.2-1.800L12 4Z', leaves: 'M6 18C5 9 10 5 19 5c0 9-4 14-13 13ZM6 18l7-7', snow: 'M12 3v18M4.5 7.500l15 9M19.5 7.500l-15 9',
  water: 'M12 4c3 4 5 6.5 5 9.500a5 5 0 0 1-10 0C7 10.5 9 8 12 4Z', wind: 'M3 9h11a2.5 2.5 0 1 0-2.5-2.500M3 13h15a2.5 2.5 0 1 1-2.5 2.500M3 17h7', hum: 'M13 3 6 13h5l-1 8 8-11h-6l1-7Z', engine: 'M5 9h3l2-2h5v3h3v7h-3l-2 2H8l-3-3V9Z', crickets: 'M4 14c4-5 11-5 15-2M7 14l-2 5M11 13l1 5M15 12l4 5',
};
const NAMES = { spin: 'Spin', slide: 'Slide', hover: 'Hover', swing: 'Swing', circle: 'Circle' };
const svg = n => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[n]}"/></svg>`;
const START = { spin: { seconds: 4 }, slide: { seconds: 3 }, hover: { seconds: 2.5 }, swing: { seconds: 3, axis: 'z' }, circle: { seconds: 6 } };
const person = r => /^(actor|spawn|vehicle|logic\.(mission|talk|cutscene|zone))/.test(r.prefab);

export function lifePanel(app, rec, done) {
  const box = document.createElement('div'); box.className = 'ws-detail-section lf'; if (rec.prefab.startsWith('logic.') && person(rec)) return null; const c = rec.components || {};
  box.innerHTML = '<h4>Bring it to life</h4>'; const group = (title, comp, key, items) => {
    const p = document.createElement('p'); p.textContent = title; const g = document.createElement('div'); g.className = 'lf-row'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', title);
    for (const [id, name] of items) { const on = c[comp]?.[key] === id, b = document.createElement('button'); b.type = 'button'; b.className = 'lf-t'; b.dataset.life = comp + ':' + id; b.setAttribute('aria-pressed', on); b.innerHTML = svg(id) + '<span></span>'; b.lastChild.textContent = name;
      b.onclick = e => { e.stopPropagation(); const value = on ? null : { ...(comp === 'motion' ? START[id] : {}), [key]: id, on: c[comp]?.on ?? true }, r = app.core.exec({ cmd: 'entity.set', id: rec.id, components: { [comp]: value } }); if (r.ok && !on) { if (comp === 'motion') app.life.show(rec.id); if (comp === 'sound') app.life.listen(rec.id); } done(r); }; g.append(b); } box.append(p, g);
  };
  if (!person(rec) && rec.prefab !== 'logic.point') group('Movement', 'motion', 'kind', MOTIONS.map(k => [k, NAMES[k]]));
  group('Particles', 'emitter', 'look', Object.entries(LOOKS).map(([k, v]) => [k, v.name])); group('Sound', 'sound', 'kind', Object.entries(HUMS)); return box;
}
