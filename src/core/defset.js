// DefSet: one authored, versioned set of records with the shared authoring commands. Encounters, people, reaction profiles and activities all use it, so the editor panel and
// a coding agent get the same list/get/create/set/remove/undo/redo/reset/export/import with the same rules:
//  - every change is applied to a copy, the WHOLE set is validated, and only then does it replace the old one (nothing half-applies);
//  - one undo step per command; removed ids are retired and never reused; `rev` on a record goes up on every edit;
//  - saved under its own key, separate from play progress; a file from a newer version is refused whole.
// Commands are `<kind>.list|get|validate|create|set|remove|undo|redo|reset|export|import`. A kind adds its own through `extra(cmd, set)`.
const clone = o => JSON.parse(JSON.stringify(o));
export class DefSet {
  // opt: {kind:'activity', format:'n0ise.activities', version:1, defaults:[], store, check(rec, ctx)->[{path,msg}], blank(id, name, src)->rec, ctx, extra(c, set)->result|null}
  constructor(opt) {
    Object.assign(this, { plural: opt.plural || opt.kind + 's', kind: opt.kind, format: opt.format, version: opt.version || 1, defaults: clone(opt.defaults || []), store: opt.store || null, checkRec: opt.check || (() => []), blank: opt.blank || ((id, name) => ({ id, name, rev: 1 })), ctx: opt.ctx || {}, extra: opt.extra || null });
    this.listeners = new Set(); this.undoStack = []; this.redoStack = []; this.rev = 0; this.doc = this.load() || this.fresh();
  }
  fresh() { return { format: this.format, version: this.version, seq: 100, retired: [], items: clone(this.defaults) }; }
  load() { if (!this.store) return null; try { const j = this.store.get(); return j ? this.migrate(j) : null; } catch (e) { this.loadError = e.message; return null; } }
  migrate(j) {
    if (!j || j.format !== this.format) throw new Error('Not a ' + this.kind + ' set (format ' + (j && j.format) + ').'); const v = +j.version || 1; if (v > this.version) throw new Error('This ' + this.kind + ' set was made by a newer n0ise (version ' + v + '). Update Core to open it.');
    if (!Array.isArray(j.items)) throw new Error('The ' + this.kind + ' set has no items list.'); return { format: this.format, version: this.version, seq: +j.seq || 100, retired: j.retired || [], items: j.items };
  }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  persist() { if (this.store) try { this.store.put(this.doc); } catch (e) { this.saveError = e.message; } }
  changed(why) { this.rev++; this.persist(); for (const f of this.listeners) f({ type: this.kind + '.changed', why }); }
  get list() { return this.doc.items; }
  get(id) { return this.doc.items.find(e => e.id === id); }
  nextId(prefix) { return prefix + (++this.doc.seq); }
  fail(code, msg, path) { return { ok: false, code, msg, path }; }
  validate(rec) { return this.checkRec(rec, this.ctx); }
  mutate(label, fn) {
    const before = clone(this.doc), next = clone(this.doc); let extra;
    try { const r = fn(next); if (r && r.ok === false) return r; extra = r; } catch (e) { return this.fail(this.kind + '.invalid', e.message); }
    for (const e of next.items) { const p = this.validate(e); if (p.length) return this.fail(this.kind + '.invalid', e.id + ': ' + p[0].msg, e.id + '.' + p[0].path); }
    const ids = next.items.map(e => e.id); if (new Set(ids).size !== ids.length) return this.fail(this.kind + '.duplicate', 'Two entries share an id.');
    this.doc = next; this.undoStack.push({ label, before, after: clone(next) }); if (this.undoStack.length > 100) this.undoStack.shift(); this.redoStack.length = 0; this.changed(label);
    return { ok: true, msg: label, ...(extra && typeof extra === 'object' ? extra : {}) };
  }
  undo() { const u = this.undoStack.pop(); if (!u) return this.fail(this.kind + '.nothing', 'Nothing to undo.'); this.doc = clone(u.before); this.redoStack.push(u); this.changed('undo ' + u.label); return { ok: true, msg: 'Undid: ' + u.label }; }
  redo() { const u = this.redoStack.pop(); if (!u) return this.fail(this.kind + '.nothing', 'Nothing to redo.'); this.doc = clone(u.after); this.undoStack.push(u); this.changed('redo ' + u.label); return { ok: true, msg: 'Redid: ' + u.label }; }
  setPath(id, path, value) {
    return this.mutate('Edit ' + id + ' ' + path, d => {
      const e = d.items.find(x => x.id === id); if (!e) return this.fail(this.kind + '.unknown', 'No ' + this.kind + ' "' + id + '". Run {"cmd":"' + this.kind + '.list"}.');
      const ks = String(path).split('.'); if (['id', 'rev'].includes(ks[0])) return this.fail(this.kind + '.locked', ks[0] + ' cannot be edited: ids are stable.'); let o = e;
      for (const k of ks.slice(0, -1)) { if (o[k] == null || typeof o[k] !== 'object') return this.fail(this.kind + '.path', 'No "' + path + '" in ' + id + '.'); o = o[k]; } o[ks[ks.length - 1]] = value; e.rev = (e.rev || 1) + 1;
    });
  }
  exec(c) {
    const k = this.kind, N = c.cmd;
    if (typeof N !== 'string' || !N.startsWith(k + '.')) return null;
    switch (N.slice(k.length + 1)) {
      case 'list': return { ok: true, [this.plural]: this.list.map(e => ({ id: e.id, name: e.name, rev: e.rev })), version: this.version };
      case 'get': { const e = this.get(c.id); return e ? { ok: true, [k]: clone(e) } : this.fail(k + '.unknown', 'No ' + k + ' "' + c.id + '".'); }
      case 'validate': { const e = c.record || this.get(c.id); if (!e) return this.fail(k + '.unknown', 'Pass {id} or {record}.'); const p = this.validate(e); return { ok: p.length === 0, problems: p, msg: p.length ? p[0].msg : 'Valid.' }; }
      case 'create': return this.mutate('Create ' + k, d => { const src = c.record || {}, base = src.id || (k + '.' + (String(src.name || 'new').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'new')); let uid = base, n = 1; while (d.items.some(e => e.id === uid) || d.retired.includes(uid)) uid = base + '-' + (++n); const rec = this.build(uid, src); d.items.push(rec); return { id: uid }; });
      case 'set': return this.setPath(c.id, c.path, c.value);
      case 'remove': return this.mutate('Remove ' + c.id, d => { if (!d.items.some(e => e.id === c.id)) return this.fail(k + '.unknown', 'No ' + k + ' "' + c.id + '".'); d.items = d.items.filter(e => e.id !== c.id); d.retired.push(c.id); });
      case 'undo': return this.undo();
      case 'redo': return this.redo();
      case 'reset': return this.mutate('Reset ' + k + 's to the shipped ones', d => { d.items = clone(this.defaults); });
      case 'export': return { ok: true, doc: clone(this.doc) };
      case 'import': try { const j = this.migrate(c.doc); return this.mutate('Import ' + k + 's', n => { n.items = clone(j.items); n.seq = Math.max(n.seq, j.seq); }); } catch (e) { return this.fail(k + '.invalid', e.message); }
      default: return this.extra ? this.extra(c, this) : null;
    }
  }
  // a new record: the kind's blank, overlaid (deeply for plain objects) with what the caller gave
  build(uid, src) {
    const base = this.blank(uid, src.name, src), over = (a, b) => { for (const x of Object.keys(b)) a[x] = b[x] && typeof b[x] === 'object' && !Array.isArray(b[x]) && a[x] && typeof a[x] === 'object' && !Array.isArray(a[x]) ? over(a[x], b[x]) : clone(b[x]); return a; };
    return over(base, { ...src, id: uid });
  }
}
export const localStore = key => { try { const ls = globalThis.localStorage; if (!ls) return null; return { get: () => { const r = ls.getItem(key); return r ? JSON.parse(r) : null; }, put: d => ls.setItem(key, JSON.stringify(d)) }; } catch (e) { return null; } };
