/* Small shared pieces of the making pages (Sculpt, Time). */
export const $ = s => document.querySelector(s);
export const el = (t, a = {}, ...k) => { const e = document.createElement(t); for (const [n, v] of Object.entries(a)) if (n.startsWith('on')) e[n] = v; else if (v !== false && v != null) e.setAttribute(n, v === true ? '' : v); e.append(...k.filter(x => x != null)); return e; };
export const say = (t, ms = 3400) => { const n = $('#note'); n.textContent = t; n.hidden = !t; clearTimeout(say.t); if (ms) say.t = setTimeout(() => { n.hidden = true; }, ms); };
export const chips = (list, on, fn) => el('div', {class: 'chips'}, ...list.map(([k, t]) => el('button', {type: 'button', class: 'chip', 'aria-pressed': String(k === on), onclick: () => fn(k)}, t)));
export const slider = (t, v, lo, hi, fn, step = .01) => { const i = el('input', {type: 'range', min: lo, max: hi, step, 'aria-label': t}); i.value = v; i.oninput = () => fn(+i.value); return el('label', {class: 'row'}, t, i); };
export const act = (t, d, fn) => el('button', {type: 'button', class: 'act', onclick: fn}, el('b', {}, t), el('small', {}, d));
let busy = false; export const job = (label, fn) => async () => { if (busy) return; busy = true; say(label, 0); try { say(await fn() || 'Done'); } catch (e) { console.warn(e); say(e.message || String(e), 6000); } busy = false; };
export async function deliver(bytes, name, type) {
  const blob = bytes instanceof Blob ? bytes : new Blob([bytes], {type}), f = new File([blob], name, {type: blob.type}); if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({files: [f]})) try { await navigator.share({files: [f]}); return; } catch (e) { if (e.name === 'AbortError') return; }
  const a = el('a', {href: URL.createObjectURL(blob), download: name}); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export const tabs = (list, now, fn) => { const n = $('#dock'); n.replaceChildren(...list.map(([k, t]) => el('button', {type: 'button', 'data-t': k, 'aria-pressed': String(k === now()), onclick: () => { fn(k); for (const b of n.children) b.setAttribute('aria-pressed', String(b.dataset.t === now())); }}, t))); };
/* the art gets whatever the panel leaves */
export function settle(fn) { const b = $('#bottom'), go = () => { document.documentElement.style.setProperty('--under', Math.round(innerHeight - b.getBoundingClientRect().top) + 'px'); fn && fn(); }; new ResizeObserver(go).observe(b); addEventListener('resize', go); go(); }
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
