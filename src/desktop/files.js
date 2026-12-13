// Read-only views of the data the other n0ise apps keep in this browser, so the desktop's Files and Recent can show it. Nothing here writes, deletes or creates a database
// (a database that does not exist yet is skipped, never opened, because opening would create it). Every reader resolves to an empty list on any failure.
const SAFE_START = new Set(['blank', 'coast', 'island', 'sandbox', 'proving', 'physics', 'city', 'lab', 'vehicles']);
const guard = async (fn, fallback) => { try { return await fn(); } catch (e) { return fallback; } };

async function dbExists(name) {
  if (typeof indexedDB === 'undefined') return false;
  if (typeof indexedDB.databases !== 'function') return false;
  const list = await indexedDB.databases(); return list.some(d => d.name === name);
}
function readAll(name, store, filter) {
  return new Promise(resolve => {
    const req = indexedDB.open(name); req.onerror = () => resolve([]); req.onblocked = () => resolve([]);
    req.onsuccess = () => {
      const db = req.result;
      try {
        if (!db.objectStoreNames.contains(store)) { db.close(); return resolve([]); }
        const tx = db.transaction(store, 'readonly'), st = tx.objectStore(store), keys = st.getAllKeys(), vals = st.getAll();
        tx.oncomplete = () => { db.close(); const out = []; keys.result.forEach((k, i) => { if (!filter || filter(String(k))) out.push([k, vals.result[i]]); }); resolve(out); };
        tx.onerror = tx.onabort = () => { db.close(); resolve([]); };
      } catch (e) { db.close(); resolve([]); }
    };
  });
}
const text = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
const thumbOk = t => typeof t === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(t) && t.length < 600000 ? t : null;

/** Projects you made or imported in Core. */
export const coreProjects = () => guard(async () => {
  if (!await dbExists('n0ise-core')) return [];
  const rows = await readAll('n0ise-core', 'kv', k => k.startsWith('project:'));
  return rows.map(([, p]) => p && p.manifest ? { kind: 'project', id: text(p.id, 60), name: text(p.manifest.name, 80) || 'Untitled', sub: text(p.manifest.template, 24), at: +p.updated || 0, thumb: thumbOk(p.thumb), app: 'core' } : null).filter(Boolean).sort((a, b) => b.at - a.at).slice(0, 60);
}, []);
/** Save slots taken in Core. */
export const coreSaves = () => guard(async () => {
  if (!await dbExists('n0ise-core')) return [];
  const rows = await readAll('n0ise-core', 'kv', k => k.startsWith('savemeta:'));
  return rows.map(([, m]) => m ? { kind: 'save', id: text(m.project, 60) + ':' + (+m.slot || 0), name: text(m.label, 80) || 'Slot ' + (+m.slot || 0), sub: text(m.projectName, 60), at: +m.at || 0, thumb: thumbOk(m.thumb), app: 'core' } : null).filter(Boolean).sort((a, b) => b.at - a.at).slice(0, 60);
}, []);
/** What each tool last handed on to the next one (the node hub). */
export const creations = () => guard(async () => {
  if (!await dbExists('n0ise-hub')) return [];
  const rows = await readAll('n0ise-hub', 'k', k => k.startsWith('node:'));
  const map = { camera: 'effects', effects: 'effects', studio: 'studio', lab: 'lab', '3d': '3d' };
  return rows.map(([, n]) => n && n.tool ? { kind: 'creation', id: text(n.tool, 24), name: text(n.name, 80) || text(n.tool, 24), sub: (Array.isArray(n.layers) ? n.layers.length : 0) + ' layers · ' + text(n.tool, 24), at: +n.t || +n.at || 0, thumb: thumbOk(n.thumb), app: map[n.tool] || 'nodes' } : null).filter(Boolean);
}, []);
/** Game progress slots kept in localStorage by Core (wallet, vehicles, race results). */
export const gameSaves = () => guard(async () => {
  const out = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i); if (!k || !k.startsWith('n0.save.')) continue;
    let d = null; try { d = JSON.parse(localStorage.getItem(k)); } catch (e) { /* skip */ }
    if (d && d.v === 1) out.push({ kind: 'save', id: k, name: text(k.slice(8), 60) || 'default', sub: 'R' + Math.round(+d.wallet || 0) + ' · ' + Math.round((d.stats && +d.stats.playSeconds || 0) / 60) + ' min played', at: 0, thumb: null, app: 'core' });
  }
  return out;
}, []);
/** Starter templates (the small list the Core start sheet uses). */
export const starters = () => guard(async () => {
  const r = await fetch('projects/starters.json', { cache: 'no-cache' }); if (!r.ok) return [];
  const j = await r.json();
  return (j.starters || []).slice(0, 24).map(s => ({ kind: 'template', id: text(s.id, 40), name: text(s.name, 80), sub: text(s.meta, 80), blurb: text(s.about, 300), at: 0, thumb: null, app: 'core', start: SAFE_START.has(s.id) ? s.id : null }));
}, []);
export async function everything() {
  if (typeof window !== 'undefined' && window.n0Device && window.n0Device.mobile) return { projects: [], saves: [], creations: await creations(), templates: [] }; // Core is desktop only on phones
  const [projects, saves, game, made, templates] = await Promise.all([coreProjects(), coreSaves(), gameSaves(), creations(), starters()]);
  return { projects, saves: [...saves, ...game], creations: made, templates };
}
/** URL that "Open in n0ise" uses for an item (always a local page). */
export function openUrl(item, appUrl) {
  if (item && item.start && item.app === 'core') return 'core.html?start=' + encodeURIComponent(item.start);
  return appUrl;
}
