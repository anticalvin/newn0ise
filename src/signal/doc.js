/* The signal document: nodes, wires, views, a log. Each tool is a view of it.
   Rules: fields and nodes this version does not know are kept and written back; nothing here ever drops a person's work. */
export const FORMAT = 'n0ise.signal', VERSION = 1;
export const create = (seed = 1) => ({format: FORMAT, v: VERSION, seed: seed >>> 0, nodes: [], wires: [], views: {}, assets: {}, log: []});
const plain = v => v && typeof v === 'object' && !Array.isArray(v);
export function open(raw) {
  const d = typeof raw === 'string' ? JSON.parse(raw) : structuredClone(raw);
  if (!plain(d) || d.format !== FORMAT) throw new Error('This is not a n0ise signal file.');
  for (const k of ['nodes', 'wires', 'log']) if (!Array.isArray(d[k])) d[k] = []; for (const k of ['views', 'assets']) if (!plain(d[k])) d[k] = {};
  const seen = new Set(); for (const n of d.nodes) { if (!plain(n) || typeof n.id !== 'string' || !n.id || n.id.includes('.') || seen.has(n.id)) throw new Error('A node in this file has no name of its own.'); seen.add(n.id); if (!plain(n.p)) n.p = {}; }
  return d;
}
export const save = d => JSON.stringify(d);
/* any older project opens as a document holding one node, untouched */
export function fromLegacy(kind, project, seed = 1) { const d = create(seed); d.nodes.push({id: kind, op: 'legacy.' + kind, p: {project: structuredClone(project)}}); d.views[kind] = {}; return d; }
export const toLegacy = (d, kind) => { const n = d.nodes.find(n => n.op === 'legacy.' + kind); return n ? structuredClone(n.p.project) : null; };

export const node = (d, id) => d.nodes.find(n => n.id === id);
export const split = end => { const i = end.indexOf('.'); return [end.slice(0, i), end.slice(i + 1)]; };
export function add(d, op, p = {}, id) { let n = id || op.split('.').pop(), i = 2; const base = n; while (node(d, n)) n = base + i++; d.nodes.push({id: n, op, p}); return n; }
export function remove(d, id) { d.nodes = d.nodes.filter(n => n.id !== id); d.wires = d.wires.filter(w => split(w[0])[0] !== id && split(w[1])[0] !== id); }
export function reaches(d, from, to) { const todo = [from], seen = new Set(); while (todo.length) { const id = todo.pop(); if (id === to) return true; if (seen.has(id)) continue; seen.add(id); for (const [a, b] of d.wires) if (split(a)[0] === id) todo.push(split(b)[0]); } return false; }
/* joins two ports. When their types differ the converters are put in between as real nodes a person can open and change.
   ops: {op: {in: {port: type}, out: {port: type}}}, route(a, b): [converter id…] or null. Returns the ids added */
export function connect(d, from, to, ops, route) {
  const [fa, fp] = split(from), [ta, tp] = split(to), a = node(d, fa), b = node(d, ta), A = a && ops[a.op]?.out?.[fp], B = b && ops[b.op]?.in?.[tp];
  if (!A) throw new Error(`There is no output called ${from}.`); if (!B) throw new Error(`There is no input called ${to}.`);
  if (reaches(d, ta, fa)) throw new Error('That wire would make a circle. Use a Feedback node in Studio for that.');
  const by = A === B ? [] : route(A, B); if (!by) throw new Error(`Nothing turns a ${A} into a ${B} yet.`);
  d.wires = d.wires.filter(w => w[1] !== to); let at = from; const added = [];
  for (const c of by) { const id = add(d, 'to.' + c, {}, c.replace('>', '-')); d.wires.push([at, id + '.in']); at = id + '.out'; added.push(id); }
  d.wires.push([at, to]); return added;
}
/* one undo for every view. group: changes with the same group within a second and a half become one step (a slider drag) */
export function history(doc, {limit = 200, now = Date.now} = {}) {
  let past = [], next = [], last = null, at = 0; const heard = new Set(), tell = () => { for (const f of heard) f(H.doc); };
  const H = {doc, change(fn, group = null) { const before = save(H.doc), copy = structuredClone(H.doc); fn(copy); if (save(copy) === before) return false; if (!(group && group === last && now() - at < 1500)) { past.push(before); if (past.length > limit) past.shift(); } last = group; at = now(); next = []; H.doc = copy; tell(); return true; },
    undo() { if (!past.length) return false; next.push(save(H.doc)); H.doc = open(past.pop()); last = null; tell(); return true; },
    redo() { if (!next.length) return false; past.push(save(H.doc)); H.doc = open(next.pop()); last = null; tell(); return true; },
    listen(f) { heard.add(f); return () => heard.delete(f); }, get canUndo() { return past.length > 0; }, get canRedo() { return next.length > 0; }};
  return H;
}
