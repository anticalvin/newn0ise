// Derived dependency view, never an independent project graph. Edges point from input to consumer.
// Traverse each direction independently: a model's dependent scenes do not pull every unrelated
// model in those scenes into the view. A cycle is an integrity error, not an executable graph.
export function resourceGraph(records, root, unresolved = [], limit = 48) {
  const map = new Map(records.map(r => [r.guid, r]));
  if (!map.has(root)) throw Error('Select a resource first.');
  const uses = new Map(), users = new Map();
  for (const r of records) {
    const ds = [...new Set(r.deps || [])];
    uses.set(r.guid, ds);
    for (const d of ds) { if (!users.has(d)) users.set(d, []); users.get(d).push(r.guid); }
  }
  const reach = adj => {
    const out = new Map([[root, 0]]), queue = [root];
    for (let i = 0; i < queue.length; i++) for (const g of adj.get(queue[i]) || []) {
      if (out.has(g)) continue;
      out.set(g, out.get(queue[i]) + 1); queue.push(g);
    }
    return out;
  };
  const inputs = reach(uses), outputs = reach(users);
  const ids = new Set([...inputs.keys(), ...outputs.keys()]);
  const all = [...ids].map(g => ({ guid: g, path: map.get(g)?.path || g, kind: map.get(g)?.kind || 'missing',
    missing: !map.has(g) || !!map.get(g).missing, rev: map.get(g)?.rev || null,
    depth: g === root ? 0 : inputs.has(g) ? -inputs.get(g) : outputs.get(g) }));
  const edges = [];
  for (const to of ids) for (const from of uses.get(to) || []) if (ids.has(from)) edges.push({ from, to });
  const indegree = new Map([...ids].map(g => [g, 0])), next = new Map();
  for (const e of edges) { indegree.set(e.to, indegree.get(e.to) + 1); if (!next.has(e.from)) next.set(e.from, []); next.get(e.from).push(e.to); }
  const ready = [...ids].filter(g => indegree.get(g) === 0);
  for (let i = 0; i < ready.length; i++) for (const g of next.get(ready[i]) || []) {
    indegree.set(g, indegree.get(g) - 1); if (!indegree.get(g)) ready.push(g);
  }
  const cycle = ready.length !== ids.size;
  const issues = all.filter(n => n.missing).map(n => ({ guid: n.guid, msg: 'Missing: ' + n.path }));
  for (const u of unresolved) {
    const owner = records.find(r => (u.prefab !== undefined ? r.kind === 'prefab' && r.ref === u.prefab : r.kind === 'scene' && r.ref === u.scene));
    if (owner && ids.has(owner.guid)) issues.push({ guid: owner.guid, msg: owner.path + ' refers to missing ' + u.kind + ': ' + u.ref });
  }
  if (cycle) issues.push({ msg: 'Dependency cycle detected. Resolve it before building.' });
  all.sort((a,b) => Math.abs(a.depth)-Math.abs(b.depth) || a.path.localeCompare(b.path) || a.guid.localeCompare(b.guid));
  const shown = all.slice(0, Math.max(1, Math.min(120, limit))), visible = new Set(shown.map(n => n.guid));
  return { root, nodes: shown, edges: edges.filter(e => visible.has(e.from) && visible.has(e.to)), total: ids.size,
    inputs: inputs.size-1, consumers: outputs.size-1, omitted: all.length-shown.length, issues, cycle };
}
