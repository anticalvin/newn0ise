// Desktop state: one versioned localStorage record. Loading never throws: a missing, corrupt, newer or tampered record falls back to defaults
// (a newer version is left untouched on disk so a rollback does not destroy it). Saving is debounced, tolerates quota and private mode, and reports once.
import { isNum, clamp, uid } from './util.js';

export const KEY = 'n0ise.desktop', VERSION = 1;
export const LIMITS = { windows: 8, notes: 60, noteChars: 40000, recent: 24, wall: 6 };
export const defaults = () => ({ v: VERSION, wall: 0, prefs: { sound: true, dark: false, reduce: false, magnify: true }, windows: [], notes: [{ id: 'readme', name: 'Read me.txt', text: 'Welcome to your n0ise desktop.\n\nOpen Studio, Effects, Lab or 3D from the dock. Your work lives in this browser; Files shows it all in one place.\n\nDrag a window to an edge to snap it. Alt + arrow keys snap from the keyboard. Cmd or Ctrl + K searches.', updated: 0 }], recent: [] });

const rect = r => r && isNum(r.x) && isNum(r.y) && isNum(r.w) && isNum(r.h) ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) } : null;
const str = (s, n) => typeof s === 'string' ? s.slice(0, n) : '';

/** Validates and repairs a parsed record. `known` is the set of app ids that exist. Returns a fresh object, never the input. */
export function sanitize(raw, known) {
  const d = defaults();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return d;
  if (isNum(raw.wall)) d.wall = clamp(Math.round(raw.wall), 0, LIMITS.wall - 1);
  if (raw.prefs && typeof raw.prefs === 'object') for (const k of Object.keys(d.prefs)) if (typeof raw.prefs[k] === 'boolean') d.prefs[k] = raw.prefs[k];
  if (Array.isArray(raw.notes)) {
    const seen = new Set(); const notes = [];
    for (const n of raw.notes.slice(0, LIMITS.notes)) { if (!n || typeof n !== 'object' || typeof n.id !== 'string' || seen.has(n.id)) continue; seen.add(n.id); notes.push({ id: str(n.id, 40), name: str(n.name, 80) || 'Untitled.txt', text: str(n.text, LIMITS.noteChars), updated: isNum(n.updated) ? n.updated : 0 }); }
    d.notes = notes;
  }
  if (Array.isArray(raw.recent)) d.recent = raw.recent.filter(x => x && typeof x.app === 'string' && (!known || known.has(x.app))).slice(0, LIMITS.recent).map(x => ({ app: x.app, arg: str(x.arg, 200) || null, name: str(x.name, 80), at: isNum(x.at) ? x.at : 0 }));
  if (Array.isArray(raw.windows)) {
    const ids = new Set();
    for (const w of raw.windows) {
      if (!w || typeof w !== 'object' || typeof w.app !== 'string' || (known && !known.has(w.app))) continue;
      const key = str(w.id, 80) || w.app; if (ids.has(key)) continue;
      const r = rect(w.rect); if (!r) continue; ids.add(key);
      d.windows.push({ id: key, app: w.app, arg: str(w.arg, 200) || null, rect: r, restore: rect(w.restore), mode: ['normal', 'max', 'snap'].includes(w.mode) ? w.mode : 'normal', snap: str(w.snap, 8) || null, min: !!w.min });
      if (d.windows.length >= LIMITS.windows) break;   // saved bottom to top, so the front-most survive a cut
    }
  }
  return d;
}

/** Reads, migrates and validates. `blocked` is true when the stored record is from a newer version (left alone, never overwritten). */
export function load(storage, known) {
  let raw = null, issue = null, blocked = false;
  try {
    const s = storage.getItem(KEY);
    if (s) { raw = JSON.parse(s); if (raw && isNum(raw.v) && raw.v > VERSION) { blocked = true; raw = null; issue = 'newer'; } else raw = migrate(raw); }
  } catch (e) { issue = e && e.name === 'SecurityError' ? 'blocked' : 'corrupt'; raw = null; }
  return { state: sanitize(raw, known), issue, blocked };
}
/** Add a step here whenever VERSION grows. Old records must keep loading. */
export function migrate(raw) {
  if (!raw || typeof raw !== 'object') return raw;
  // v0 (no version field): the early prototype saved {wallpaper, windows:[{app,x,y,w,h}]}
  if (!isNum(raw.v)) {
    const out = { v: 1, wall: raw.wallpaper || 0, prefs: raw.prefs, notes: raw.notes, recent: raw.recent, windows: [] };
    if (Array.isArray(raw.windows)) out.windows = raw.windows.map(w => ({ app: w.app, rect: { x: w.x, y: w.y, w: w.w, h: w.h } }));
    return out;
  }
  return raw;
}

export function createStore(storage, known, onIssue) {
  const { state, issue, blocked } = load(storage, known);
  let timer = 0, reported = false;
  const report = m => { if (!reported) { reported = true; onIssue && onIssue(m); } };
  if (issue === 'blocked') report('Browser storage is blocked, so your desktop will not be remembered.');
  if (issue === 'corrupt') report('Your saved desktop was unreadable, so it was reset.');
  if (blocked) report('Your saved desktop is from a newer n0ise. It was left untouched and this session starts fresh.');
  const flush = () => {
    clearTimeout(timer); timer = 0; if (blocked) return false;
    try { storage.setItem(KEY, JSON.stringify(state)); return true; }
    catch (e) { report(e && /quota/i.test(e.name + e.message) ? 'Storage is full. Delete a note or a saved project, then try again.' : 'Could not save your desktop in this browser.'); return false; }
  };
  const store = {
    state, blocked, flush,
    save() { clearTimeout(timer); timer = setTimeout(flush, 300); },
    reset() { Object.assign(state, defaults()); flush(); },
    // notes
    note(id) { return state.notes.find(n => n.id === id) || null; },
    newNote(name = 'Untitled.txt', text = '') { if (state.notes.length >= LIMITS.notes) return null; const n = { id: uid(), name, text, updated: Date.now() }; state.notes.push(n); store.save(); return n; },
    removeNote(id) { state.notes = state.notes.filter(n => n.id !== id); store.save(); },
    touchRecent(app, arg, name) { state.recent = [{ app, arg: arg || null, name: name || '', at: Date.now() }, ...state.recent.filter(r => !(r.app === app && (r.arg || null) === (arg || null)))].slice(0, LIMITS.recent); store.save(); },
  };
  return store;
}
