'use strict';
/* Named restore points for a Studio document. Kept in memory for the session (undo history is 50 steps; a snapshot is how you keep a state you may want back).
   Each one is a full copy, so the total is capped: the oldest snapshots are dropped first and the caller is told which. Pure; no DOM. */
const StudioSnapshots = (() => {
  const LIMIT = 12, BYTES = 48*1024*1024;
  const size = doc => { try { return JSON.stringify(doc).length; } catch { return 0; } };
  function create(limit = LIMIT, maxBytes = BYTES) {
    let items = [], next = 1;
    const trim = () => {
      const dropped = [];
      while (items.length > limit || (items.length > 1 && items.reduce((n,s) => n+s.bytes,0) > maxBytes)) dropped.push(items.shift().name);
      return dropped;
    };
    return {
      /* name is optional: "Snapshot 3". Returns {id, dropped:[names of snapshots pushed out]} */
      add(doc,name,when = Date.now()) {
        const label = String(name || '').trim().slice(0,60) || 'Snapshot '+next;
        const id = 's'+(next++);
        items.push({id,name:label,when,bytes:size(doc),layers:Array.isArray(doc.layers) ? doc.layers.length : 0,doc:structuredClone(doc)});
        return {id,dropped:trim()};
      },
      list: () => items.map(({doc,...rest}) => ({...rest})).reverse(),
      get: id => { const s = items.find(x => x.id === id); return s ? structuredClone(s.doc) : null; },
      remove(id) { const n = items.length; items = items.filter(x => x.id !== id); return items.length < n; },
      rename(id,name) { const s = items.find(x => x.id === id), v = String(name || '').trim().slice(0,60); if (!s || !v) return false; s.name = v; return true; },
      clear() { items = []; },
      get count() { return items.length; },
      get bytes() { return items.reduce((n,s) => n+s.bytes,0); }
    };
  }
  /* "2 min ago" style age, so a list of restore points reads at a glance */
  function age(when,now = Date.now()) {
    const s = Math.max(0,Math.round((now-when)/1000));
    return s < 45 ? 'just now' : s < 3600 ? Math.round(s/60)+' min ago' : s < 86400 ? Math.round(s/3600)+' h ago' : Math.round(s/86400)+' d ago';
  }
  return {create,age,LIMIT,BYTES};
})();
