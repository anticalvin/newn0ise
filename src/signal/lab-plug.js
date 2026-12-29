/* Lab as a view: the sketch's own sliders can be driven. params, specs, send and controls are the page's (src/lab-page.js) */
import {plug, mix} from './plug.js';
const list = () => specs.map(([k, min, max]) => ({k, label: k[0].toUpperCase() + k.slice(1), min, max}));
const W = plug('lab', {targets: list, drive(v) { const p = {...params}; for (const t of list()) if (t.k in v) p[t.k] = mix(t, v[t.k]); send({type: 'params', params: p}); }, stop: () => send({type: 'params', params}),
  save: () => ({code: document.getElementById('code').value, params: {...params}, seed}), load(p) { document.getElementById('code').value = p.code; Object.assign(params, p.params); if (p.seed != null) document.getElementById('seedv').value = p.seed; controls(); run(); }});
document.getElementById('preset')?.addEventListener('change', () => setTimeout(W.hello, 300));
