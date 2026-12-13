// Small DOM and maths helpers shared by the desktop modules. No dependencies, safe to import in Node (nothing touches the DOM at import time).
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const clone = o => JSON.parse(JSON.stringify(o));
export const isNum = v => typeof v === 'number' && Number.isFinite(v);
/** el('button', 'cls', 'text', {attr:value}) */
export function el(tag, cls, text, attrs) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  if (attrs) for (const k in attrs) { if (attrs[k] !== undefined && attrs[k] !== null) n.setAttribute(k, attrs[k]); }
  return n;
}
export function btn(label, fn, cls = '', attrs) {
  const b = el('button', cls, label, attrs); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b;
}
export const typing = t => !!t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
export const flags = { reduce: false };
export const reducedMotion = () => flags.reduce || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
export const coarse = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
export function ago(t, now = Date.now()) {
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 45) return 'just now'; if (s < 3600) return Math.round(s / 60) + ' min ago';
  if (s < 86400) return Math.round(s / 3600) + ' h ago'; if (s < 86400 * 30) return Math.round(s / 86400) + ' d ago';
  return new Date(t).toLocaleDateString();
}
export const bytes = n => !n ? '' : n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(0) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
