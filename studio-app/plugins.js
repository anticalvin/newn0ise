/* Studio plugins: declarative adjustments only.
   A plugin is a .n0fx JSON file (kind "adjustment") with slider parameters and three formulas. Formulas are parsed and evaluated by
   src/adjexpr.js (no eval, no code from the plugin ever runs). Plugins are stored in the same list as the Effects app
   (localStorage "n0ise.plugins"); Studio only reads and changes the "adjustment" ones and leaves every other entry alone.
   Trust boundary: a plugin gets pixels, its own parameter values and the layer size. It cannot reach the project, the network,
   storage or the DOM. ?safe=1 starts with every plugin off. See docs/STUDIO_PLUGINS.md. */
const StudioPlugins = (() => {
  const KEY = 'n0ise.plugins', SAFE = /[?&]safe=1/.test(location.search);
  const core = () => window.StudioPluginCore;
  const items = [], listeners = new Set();
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
  /* write back: keep every non-adjustment entry exactly as it was, replace the adjustment ones with ours */
  function save() {
    const others = read().filter(s => s?.j?.kind !== 'adjustment');
    try { localStorage.setItem(KEY,JSON.stringify([...others,...items.map(i => ({j:i.j,on:i.on,hash:i.hash,mine:!!i.mine}))])); return true; }
    catch { return false; }
  }
  const changed = () => { for (const f of listeners) f(); };
  const builtins = () => new Set(Object.keys(StudioAdjust.defs));

  /* check a parsed plugin for Studio: shared validator plus the Studio-only rules. Returns {ok, errors, warnings} */
  function check(j) {
    const r = core().validatePlugin(j,{builtinIds:builtins(),installed:new Set(items.map(i => i.j.id))});
    if (j && typeof j === 'object' && j.kind !== 'adjustment' && !r.errors.some(e => e.includes('"kind"'))) r.errors.push('Studio runs adjustment plugins only. This one is kind "'+j.kind+'": install it from the Effects app instead.');
    r.ok = r.errors.length === 0; return r;
  }
  function activate(it) {
    const built = core().build(it.j); if (built.errors.length) throw Error(built.errors[0]);
    StudioAdjust.register(it.j.id,built.def);
    StudioProc.registerAdjustment(it.j.id);
  }
  function deactivate(id) { StudioAdjust.unregister(id); StudioProc.unregisterAdjustment(id); }

  function load() {
    items.length = 0;
    for (const s of read()) {
      if (s?.j?.kind !== 'adjustment') continue;
      const it = {j:s.j,on:!SAFE && s.on !== false,hash:s.hash || '',mine:!!s.mine,broken:''};
      items.push(it);
      if (!it.on) continue;
      const r = check(s.j);
      if (!r.ok) { it.on = false; it.broken = r.errors[0]; continue; }
      try { activate(it); } catch (e) { it.on = false; it.broken = String(e.message || e); }
    }
  }
  async function install(j,{mine = false} = {}) {
    const r = check(j); if (!r.ok) return r;
    const hash = await core().hashPlugin(j), at = items.findIndex(i => i.j.id === j.id);
    if (at >= 0) { deactivate(j.id); items.splice(at,1); }
    const it = {j,on:true,hash,mine,broken:''};
    try { activate(it); } catch (e) { return {ok:false,errors:[String(e.message || e)],warnings:r.warnings}; }
    items.push(it);
    if (!save()) r.warnings.push('Could not save plugins: storage is full. It works for now but will be gone after a reload.');
    changed(); return r;
  }
  function remove(id) { const at = items.findIndex(i => i.j.id === id); if (at < 0) return; deactivate(id); items.splice(at,1); save(); changed(); }
  function setOn(id,on) {
    const it = items.find(i => i.j.id === id); if (!it) return;
    if (on) { const r = check(it.j); if (!r.ok) { it.broken = r.errors[0]; return; } try { activate(it); } catch (e) { it.broken = String(e.message || e); return; } it.broken = ''; }
    else deactivate(id);
    it.on = on; save(); changed();
  }
  /* which plugin ids does a document use that are not active right now? Layers keep their settings; graph nodes sit in graph.extra. */
  function missing(doc) {
    const out = new Map(), bump = (id,where) => { const m = out.get(id) || {id,layers:0,nodes:0}; m[where]++; out.set(id,m); };
    for (const l of doc?.layers || []) {
      if (l.type === 'adjustment' && l.adj && l.adj.kind !== 'look' && !StudioAdjust.def(l.adj.kind)) bump(l.adj.kind,'layers');
      for (const n of l.graph?.extra?.nodes || []) if (String(n.type).startsWith('plugin:')) bump(String(n.type).slice(7),'nodes');
    }
    return [...out.values()].map(m => ({...m,state:items.find(i => i.j.id === m.id) ? (SAFE ? 'safe mode' : 'installed but off') : 'not installed'}));
  }
  /* after a plugin becomes active, re-read graphs that were holding its nodes aside so they work without reopening the project */
  function reconnect(doc) {
    for (const l of doc?.layers || []) if (l.graph?.extra?.nodes?.some(n => String(n.type).startsWith('plugin:') && StudioProc.NODES[n.type])) { try { l.graph = StudioProc.normalize(l.graph); } catch {} }
  }
  load();
  return {SAFE,items,check,install,remove,setOn,missing,reconnect,load,on:f => listeners.add(f),off:f => listeners.delete(f)};
})();
