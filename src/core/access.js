// Accessibility: player preferences that change how the living-world layer is presented and how hard timing is. They are the PLAYER'S, not the designer's: stored under their own key,
// never inside a game save and never inside an authored set, so a designer's reset or a new game cannot undo them. Every setting is validated, has a plain "why", and is reachable by
// the same `access.*` commands an agent uses (so an automated test or an assistive tool can set them).
//   textScale      0.9 to 1.8  scales the overlay, dialogue, panels and phone
//   highContrast   solid dark panels, white text, strong outlines
//   reduceMotion   no easing on the activity camera, no transitions or animation in the UI (also follows the system setting when unset)
//   assist         0 to 1      widens timing: hit windows, cadence tolerance, meter band and speed. The run records that it was assisted; the reward is the same.
//   captions       show spoken lines, DJ lines and phone messages as text (on by default)
//   actKey         one extra key that does the activity "act" (for one-handed or remapped play), a single character or name like "k" or "enter"
const clone = o => JSON.parse(JSON.stringify(o));
export const DEFAULT_ACCESS = { v: 1, textScale: 1, highContrast: false, reduceMotion: null, assist: 0, captions: true, actKey: '' };
export const ACCESS_HELP = { textScale: 'Text and panel size, 0.9 to 1.8.', highContrast: 'Solid dark panels and strong outlines.', reduceMotion: 'No camera easing or UI animation. null follows the system setting.', assist: 'Timing help for activities, 0 (none) to 1 (most).', captions: 'Show spoken lines, DJ lines and messages as text.', actKey: 'An extra key for the activity action, like "k". Empty for none.' };
export function checkAccess(a) {
  const out = [], bad = (path, msg) => out.push({ path, msg }), n = v => typeof v === 'number' && Number.isFinite(v);
  if (!a || typeof a !== 'object') return [{ path: '', msg: 'Settings must be an object.' }];
  if (!n(a.textScale) || a.textScale < 0.9 || a.textScale > 1.8) bad('textScale', 'textScale is 0.9 to 1.8.');
  if (typeof a.highContrast !== 'boolean') bad('highContrast', 'highContrast is true or false.'); if (a.reduceMotion !== null && typeof a.reduceMotion !== 'boolean') bad('reduceMotion', 'reduceMotion is true, false, or null to follow the system.');
  if (!n(a.assist) || a.assist < 0 || a.assist > 1) bad('assist', 'assist is 0 to 1.'); if (typeof a.captions !== 'boolean') bad('captions', 'captions is true or false.');
  if (typeof a.actKey !== 'string' || a.actKey.length > 12 || /^(escape|f|r|i|b|g|tab)$/i.test(a.actKey)) bad('actKey', 'actKey is one unused key like "k", "j" or "enter" (not f, r, i, b, g, tab or escape, which already do something).');
  return out;
}
export class Access {
  constructor(store = null) { this.store = store; this.value = clone(DEFAULT_ACCESS); this.listeners = new Set(); this.rev = 0; try { const j = store && store.get(); if (j && j.v === 1 && !checkAccess({ ...DEFAULT_ACCESS, ...j }).length) this.value = { ...DEFAULT_ACCESS, ...j }; } catch (e) { this.loadError = e.message; } }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  persist() { if (this.store) try { this.store.put(this.value); } catch (e) { this.saveError = e.message; } }
  set(path, v) { if (!(path in DEFAULT_ACCESS) || path === 'v') return { ok: false, msg: 'No setting "' + path + '". Settings: ' + Object.keys(DEFAULT_ACCESS).filter(k => k !== 'v').join(', ') + '.' }; const next = { ...this.value, [path]: v }, p = checkAccess(next); if (p.length) return { ok: false, msg: p[0].msg, path }; this.value = next; this.rev++; this.persist(); for (const f of this.listeners) f(this.value); return { ok: true, msg: path + ' = ' + JSON.stringify(v) }; }
  reset() { this.value = clone(DEFAULT_ACCESS); this.rev++; this.persist(); for (const f of this.listeners) f(this.value); return { ok: true, msg: 'Accessibility settings are back to the defaults.' }; }
  exec(c) {
    switch (c.cmd) {
      case 'access.get': return { ok: true, access: clone(this.value), help: ACCESS_HELP };
      case 'access.set': if (c.settings && typeof c.settings === 'object') { let last = { ok: true }; for (const [k, v] of Object.entries(c.settings)) { last = this.set(k, v); if (!last.ok) return last; } return { ok: true, access: clone(this.value) }; } return this.set(c.path, c.value);
      case 'access.reset': return this.reset();
      default: return null;
    }
  }
}
