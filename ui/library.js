/* n0ise Library: one place for the things you make and keep, shared by every tool (Studio, Effects, Lab, 3D, Board, Hub).
   Items live in IndexedDB ('n0ise-library'); every open tab sees changes at once (BroadcastChannel), so a look saved in Effects
   shows up in Studio's Filter menu, a colour saved in Studio shows up in 3D, and an image updated in one tool offers an update
   wherever it was placed (live links: items carry a revision; placed copies remember {libraryId, rev}).
   Kinds: colour, palette, look (data.app = 'effects' | '3d'), material, image, graph, sketch, mesh, font, brush.
   Item: {id, kind, name, data, blob?, thumb?, tags:[], from, created, updated, rev, trashed?}
   Classic script: loads as window.n0Library in any page; `await n0Library.ready` before reading synchronously with `cached()`.
   The first load imports the older per-tool lists (Studio's library colours, Effects looks, 3D looks and materials) once and keeps
   the old keys untouched, so nothing is lost if an older version of a page opens. */
(() => {
  if (window.n0Library) return;
  const DB = 'n0ise-library', ST = 'items', CH = 'n0ise-library', listeners = new Set(), cache = new Map();
  let db = null, bc = null;
  try { bc = new BroadcastChannel(CH); } catch { /* old browser: changes show on next load */ }
  const open = () => db || (db = new Promise((res,rej) => {
    const q = indexedDB.open(DB,1);
    q.onupgradeneeded = () => { const s = q.result.createObjectStore(ST,{keyPath:'id'}); s.createIndex('kind','kind'); s.createIndex('updated','updated'); };
    q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); q.onblocked = () => rej(Error('Close other n0ise tabs to update the Library.'));
  }));
  const tx = async (mode,fn) => { const d = await open(); return new Promise((res,rej) => { const t = d.transaction(ST,mode), s = t.objectStore(ST); let out; Promise.resolve(fn(s)).then(v => { out = v; }); t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || Error('Storage is full or blocked.')); }); };
  const req = r => new Promise((res,rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const uid = kind => kind+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);
  const emit = (type,item,remote) => { for (const f of listeners) try { f({type,item,remote}); } catch (e) { console.warn('n0Library listener',e); } };
  const lite = it => { const {blob,...rest} = it; return rest; };   /* the cache keeps no blobs: read those with get() */
  bc && (bc.onmessage = e => { const {type,item} = e.data || {}; if (!item) return; if (type === 'purge') cache.delete(item.id); else cache.set(item.id,item); emit(type,item,true); });
  const tell = (type,item) => { if (type === 'purge') cache.delete(item.id); else cache.set(item.id,lite(item)); try { bc?.postMessage({type,item:lite(item)}); } catch { /* not cloneable: other tabs reload it */ } emit(type,item,false); };

  async function loadAll() { const all = await tx('readonly',s => req(s.getAll())); cache.clear(); for (const it of all) cache.set(it.id,lite(it)); return all; }
  /* put: create (no id) or update (same id: rev goes up, created stays) */
  async function put(item,{expectedRev} = {}) {
    if (!item || !item.kind) throw Error('A Library item needs a kind.');
    const d = await open(), id = item.id || uid(item.kind);
    // A single readwrite transaction serializes the revision check and write, even across tabs.
    const result = await new Promise((resolve,reject) => {
      const t = d.transaction(ST,'readwrite'), s = t.objectStore(ST), read = s.get(id);
      let it, prev, failure;
      read.onsuccess = () => {
        prev = read.result;
        if (expectedRev !== undefined && (!prev || prev.trashed || prev.rev !== expectedRev)) {
          failure = Error(prev && !prev.trashed ? 'The Library has version '+prev.rev+'. Save as new to keep this edit, or update from Library.' : 'The linked item was removed. Save as new to keep this edit.');
          failure.name = 'LibraryConflict'; t.abort(); return;
        }
        try {
          const now = Date.now();
          it = {tags:[],from:'',data:null,...prev,...item,id,name:String(item.name || prev?.name || 'Untitled').slice(0,80),created:prev?.created || now,updated:now,rev:(prev?.rev || 0)+1};
          if (!('trashed' in item)) delete it.trashed;
          s.put(it);
        } catch (e) { failure = e; t.abort(); }
      };
      t.oncomplete = () => resolve({type:prev ? 'update' : 'add',it});
      t.onabort = () => reject(failure || t.error || Error('Library save did not finish.'));
    });
    tell(result.type,result.it); return result.it;
  }
  const get = id => tx('readonly',s => req(s.get(id))).then(v => v || null);
  async function list(kind,{trashed = false} = {}) { const all = await loadAll(); return all.filter(it => (!kind || it.kind === kind || (Array.isArray(kind) && kind.includes(it.kind))) && !!it.trashed === trashed).sort((a,b) => b.updated-a.updated); }
  const cached = (kind,{trashed = false} = {}) => [...cache.values()].filter(it => (!kind || it.kind === kind || (Array.isArray(kind) && kind.includes(it.kind))) && !!it.trashed === trashed).sort((a,b) => b.updated-a.updated);
  async function trash(id,on = true) { const it = await get(id); if (!it) return null; it.trashed = on ? Date.now() : undefined; if (!on) delete it.trashed; it.updated = Date.now(); await tx('readwrite',s => s.put(it)); tell('update',it); return it; }
  async function purge(id) { const it = await get(id); await tx('readwrite',s => s.delete(id)); if (it) tell('purge',it); }
  const on = f => { listeners.add(f); return () => listeners.delete(f); };

  /* a small JPEG thumbnail (data URL) from a canvas, image or blob */
  async function thumbOf(src,max = 256) {
    try {
      let im = src;
      if (src instanceof Blob) im = await createImageBitmap(src);
      const w = im.width || im.naturalWidth, h = im.height || im.naturalHeight; if (!w || !h) return null;
      const k = Math.min(1,max/Math.max(w,h)), c = document.createElement('canvas'); c.width = Math.max(1,Math.round(w*k)); c.height = Math.max(1,Math.round(h*k));
      const g = c.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0,0,c.width,c.height); g.drawImage(im,0,0,c.width,c.height); return c.toDataURL('image/jpeg',.8);
    } catch { return null; }
  }
  /* the colour library is used synchronously by colour pickers */
  const colours = () => cached('colour').map(it => it.data?.hex).filter(Boolean);
  async function setColour(hex,on) {
    const h = String(hex || '').toLowerCase(); if (!/^#[0-9a-f]{6}$/.test(h)) return;
    const have = cached('colour').find(it => it.data?.hex === h);
    if (on && !have) await put({kind:'colour',name:h,data:{hex:h},from:location.pathname.split('/').pop() || 'n0ise'});
    if (!on && have) await purge(have.id);
  }

  /* one-time import of the older per-tool lists */
  async function migrate() {
    try { if (localStorage.getItem('n0ise.library.v1')) return; } catch { return; }
    const read = k => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } };
    const have = new Set(cached('colour').map(it => it.data?.hex));
    for (const h of read('n0ise.libraryColours')) if (/^#[0-9a-f]{6}$/i.test(h) && !have.has(h.toLowerCase())) await put({kind:'colour',name:h.toLowerCase(),data:{hex:h.toLowerCase()},from:'studio'});
    for (const l of read('n0ise.looks')) if (l && l.p) await put({kind:'look',name:l.name || 'Look',data:{app:'effects',p:l.p,j:l.j},from:'effects'});
    for (const l of read('n0.mylooks')) if (l && l.st) await put({kind:'look',name:l.name || 'Look',data:{app:'3d',st:l.st},from:'3d'});
    for (const m of read('n0.mymats')) if (m && m.def) await put({kind:'material',name:m.name || 'Material',data:{def:m.def},from:'3d'});
    try { localStorage.setItem('n0ise.library.v1','1'); } catch { /* try again next time */ }
  }
  const KINDS = {colour:'Colours',palette:'Palettes',look:'Looks',material:'Materials',image:'Images',graph:'Graphs',sketch:'Sketches',mesh:'3D models',font:'Fonts',brush:'Brushes'};
  const ready = (typeof indexedDB === 'undefined' ? Promise.resolve() : loadAll().then(migrate)).catch(e => { console.warn('n0ise Library unavailable:',e); });
  window.n0Library = {ready,put,get,list,cached,trash,purge,on,thumbOf,colours,setColour,KINDS,count:() => cached().length};
})();
