/* The project node editor. Each tool that has handed something on is a node, and the layers or components it was made of are small
   nodes wired into it. Tool nodes are wired to wherever they were sent. Drag nodes, pan the background, wheel or pinch to zoom, tap a
   node for its details and to open it in a tool. Positions are remembered; the hub (src/hub.js) owns the data. */
import {load, blobFor, clear, TOOLS} from './hub.js';
import {put as handoffPut} from './handoff.js';

const NS = 'http://www.w3.org/2000/svg', $ = id => document.getElementById(id);
const svg = $('svg'), panel = $('panel'), empty = $('empty');
const TW = 210, TH = 74, LW = 156, LH = 40, GX = 70, GY = 12;
const ORDER = {camera: 0, studio: 0, lab: 0, effects: 1, '3d': 2};
const POS_KEY = 'n0ise.nodes.pos';
function readPositions() {
  // Only layout lives here. Missing/corrupt preferences must never hide the actual project in IndexedDB.
  const out = Object.create(null);
  try {
    const raw = JSON.parse(localStorage.getItem(POS_KEY) || '{}');
    if (raw && typeof raw === 'object' && !Array.isArray(raw))
      for (const [id, p] of Object.entries(raw)) if (Number.isFinite(p?.x) && Number.isFinite(p?.y)) out[id] = {x: p.x, y: p.y};
  } catch { /* use the default arrangement */ }
  return out;
}
function writePositions() { try { localStorage.setItem(POS_KEY, JSON.stringify(saved)); } catch { /* still usable for this session */ } }
const view = {x: 0, y: 0, z: 1}, saved = readPositions();
let data = {nodes: [], edges: []}, graph = {nodes: [], edges: []}, sel = null, drag = null, fitNext = true;
const pointers = new Map();

const el = (tag, at, parent, text) => {
  const e = document.createElementNS(NS, tag);
  for (const k in at) e.setAttribute(k, at[k]);
  if (text != null) e.textContent = text;
  parent && parent.appendChild(e);
  return e;
};
const clip = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;

/* graph: tool nodes, layer nodes and edges, with a default column layout that saved positions override */
const narrow = () => svg.clientWidth < 700;
function build() {
  if (narrow()) return buildVertical();
  const nodes = [], edges = [], cols = [0, 0, 0];
  const tools = data.nodes.slice().sort((a, b) => ORDER[a.tool] - ORDER[b.tool] || a.t - b.t);
  const colX = [0, 1, 2].map(c => c * (LW + TW + GX * 2 + 20));
  const colY = [0, 0, 0];
  for (const rec of tools) {
    const c = ORDER[rec.tool] ?? 1, n = rec.layers.length, h = Math.max(TH, n * (LH + GY) - GY);
    const id = 'tool:' + rec.tool, y = colY[c];
    const base = {x: colX[c] + LW + GX, y: y + (h - TH) / 2};
    nodes.push({id, kind: 'tool', rec, w: TW, h: TH, ...base, ...(saved[id] || {})});
    rec.layers.forEach((l, i) => {
      const lid = id + ':' + i;
      nodes.push({id: lid, kind: 'layer', l, tool: rec.tool, w: LW, h: LH, x: colX[c], y: y + i * (LH + GY), ...(saved[lid] || {})});
      edges.push({from: lid, to: id, layer: true});
    });
    colY[c] = y + h + 44;
  }
  for (const e of data.edges) if (nodes.some(n => n.id === 'tool:' + e.from) && nodes.some(n => n.id === 'tool:' + e.to)) edges.push({from: 'tool:' + e.from, to: 'tool:' + e.to});
  return {nodes, edges};
}

/* phones: tools run top to bottom, each with its layers in rows of two above it */
function buildVertical() {
  const nodes = [], edges = [], per = 2;
  let y = 0;
  const tools = data.nodes.slice().sort((a, b) => ORDER[a.tool] - ORDER[b.tool] || a.t - b.t);
  for (const rec of tools) {
    const id = 'tool:' + rec.tool, rows = Math.ceil(rec.layers.length / per), width = per * LW + (per - 1) * GY;
    rec.layers.forEach((l, i) => {
      const lid = id + ':' + i, r = Math.floor(i / per), c = i % per, inRow = Math.min(per, rec.layers.length - r * per);
      const rowW = inRow * LW + (inRow - 1) * GY;
      nodes.push({id: lid, kind: 'layer', l, tool: rec.tool, w: LW, h: LH, x: (width - rowW) / 2 + c * (LW + GY), y: y + r * (LH + GY), ...(saved['v' + lid] || {})});
      edges.push({from: lid, to: id, layer: true});
    });
    const ty = y + rows * (LH + GY) + 34;
    nodes.push({id, kind: 'tool', rec, w: TW, h: TH, x: (width - TW) / 2, y: ty, ...(saved['v' + id] || {})});
    y = ty + TH + 70;
  }
  for (const e of data.edges) if (nodes.some(n => n.id === 'tool:' + e.from) && nodes.some(n => n.id === 'tool:' + e.to)) edges.push({from: 'tool:' + e.from, to: 'tool:' + e.to});
  return {nodes, edges};
}

function fit() {
  const r = svg.getBoundingClientRect();
  if (!graph.nodes.length || !r.width) return;
  const x0 = Math.min(...graph.nodes.map(n => n.x)) - 24, y0 = Math.min(...graph.nodes.map(n => n.y)) - 24;
  const x1 = Math.max(...graph.nodes.map(n => n.x + n.w)) + 24, y1 = Math.max(...graph.nodes.map(n => n.y + n.h)) + 24;
  view.z = Math.max(.25, Math.min(1.3, r.width / (x1 - x0), r.height / (y1 - y0)));
  view.x = (r.width - (x1 - x0) * view.z) / 2 - x0 * view.z;
  view.y = (r.height - (y1 - y0) * view.z) / 2 - y0 * view.z;
}

/* phones: open on a readable From to To list; tap a row to inspect that connection; the full graph is one tap away */
const listEl = document.createElement('section');
listEl.id = 'list'; listEl.setAttribute('aria-label', 'Connections'); $('stage').insertBefore(listEl, panel);
const toggle = document.createElement('button');
toggle.id = 'viewtog'; toggle.className = 'btn'; toggle.type = 'button'; $('fit').before(toggle);
let mode = innerWidth < 700 ? 'list' : 'graph';
toggle.onclick = () => { mode = mode === 'list' ? 'graph' : 'list'; if (mode === 'graph') { fitNext = true; fit(); } render(); };
function renderList() {
  document.body.dataset.mode = mode;
  toggle.textContent = mode === 'list' ? 'Graph' : 'List'; toggle.setAttribute('aria-label', mode === 'list' ? 'Show the full graph' : 'Show the From to To list');
  toggle.hidden = !graph.nodes.length;
  listEl.hidden = mode !== 'list' || !graph.nodes.length; if (listEl.hidden) return;
  const name = t => TOOLS[t]?.name ?? t, rec = t => data.nodes.find(r => r.tool === t);
  const side = (t, cls) => {
    const r = rec(t), span = document.createElement('span'), label = document.createElement('b'), small = document.createElement('small'), count = r?.layers.length ?? 0;
    span.className = cls; label.textContent = name(t);
    small.textContent = (r?.name || 'Untitled') + ' · ' + count + (count === 1 ? ' layer' : ' layers');
    span.append(label, small); return span;
  };
  const rows = [], linked = new Set();
  for (const e of data.edges) if (rec(e.from) && rec(e.to)) { linked.add(e.from); linked.add(e.to); rows.push({id: 'tool:' + e.to, key: e.from + ':' + e.to, from: e.from, to: e.to, label: `${name(e.from)} to ${name(e.to)}`}); }
  for (const r of data.nodes) if (!linked.has(r.tool)) rows.push({id: 'tool:' + r.tool, key: r.tool, from: r.tool, label: name(r.tool)});
  listEl.replaceChildren();
  const h = document.createElement('div'); h.className = 'lh'; h.innerHTML = '<span>From</span><span>To</span>'; listEl.append(h);
  for (const r of rows) {
    const b = document.createElement('button'), arrow = document.createElement('i');
    b.type = 'button'; b.className = 'lr' + (sel === r.id ? ' sel' : ''); b.dataset.connection = r.key;
    b.setAttribute('aria-label', r.label + '. Inspect'); b.setAttribute('aria-pressed', String(sel === r.id));
    arrow.setAttribute('aria-hidden', 'true'); arrow.textContent = r.to ? '→' : '·'; b.append(side(r.from, 'from'), arrow);
    if (r.to) b.append(side(r.to, 'to'));
    else {
      const to = document.createElement('span'), caption = document.createElement('small');
      to.className = 'to'; caption.textContent = 'Not sent anywhere yet'; to.append(caption); b.append(to);
    }
    b.onclick = () => select(r.id, {row:r.key, id:r.id}); listEl.append(b);
  }
}
function render() {
  renderList();
  svg.replaceChildren();
  empty.hidden = graph.nodes.length > 0;
  if (!graph.nodes.length) { panel.hidden = true; return; }
  const g = el('g', {transform: `translate(${view.x} ${view.y}) scale(${view.z})`}, svg);
  const by = id => graph.nodes.find(n => n.id === id), V = narrow();
  for (const e of graph.edges) {
    const a = by(e.from), b = by(e.to);
    const x = V ? a.x + a.w / 2 : a.x + a.w, y = V ? a.y + a.h : a.y + a.h / 2, ex = V ? b.x + b.w / 2 : b.x, ey = V ? b.y : b.y + b.h / 2;
    const d = V ? `M ${x} ${y} C ${x} ${y + 30}, ${ex} ${ey - 30}, ${ex} ${ey}` : (k => `M ${x} ${y} C ${x + k} ${y}, ${ex - k} ${ey}, ${ex} ${ey}`)(Math.max(30, (ex - x) / 2));
    el('path', {d, class: 'wire' + (e.layer ? '' : ' tool')}, g);
  }
  for (const n of graph.nodes) {
    const tool = n.kind === 'tool', label = tool ? TOOLS[n.rec.tool]?.name ?? n.rec.tool : n.l.name;
    const d = el('g', {class: `node ${n.kind}${sel === n.id ? ' sel' : ''}${n.l?.off ? ' off' : ''}`, 'data-id': n.id, transform: `translate(${n.x} ${n.y})`,
      tabindex: 0, role: 'button', 'aria-label': tool ? `${label}, ${n.rec.layers.length} layers` : `${label}, layer of ${TOOLS[n.tool]?.name}`}, g);
    el('rect', {class: 'body', width: n.w, height: n.h, rx: tool ? 16 : 11}, d);
    if (tool) {
      if (n.rec.thumb) {
        el('clipPath', {id: 'c' + n.id.replace(/\W/g, '')}, d).appendChild(el('rect', {x: 10, y: 10, width: 54, height: 54, rx: 8}));
        el('image', {href: n.rec.thumb, x: 10, y: 10, width: 54, height: 54, preserveAspectRatio: 'xMidYMid slice', 'clip-path': `url(#c${n.id.replace(/\W/g, '')})`}, d);
      }
      el('text', {x: 76, y: 31, style: 'font-weight:700;font-size:15px'}, d, label);
      el('text', {x: 76, y: 50, class: 'sub'}, d, clip((n.rec.name || '') + (n.rec.name ? ' · ' : '') + n.rec.layers.length + (n.rec.layers.length === 1 ? ' layer' : ' layers'), 24));
      el('circle', {cx: V ? n.w / 2 : 0, cy: V ? 0 : n.h / 2, r: 6, class: 'port'}, d);
      el('circle', {cx: V ? n.w / 2 : n.w, cy: V ? n.h : n.h / 2, r: 6, class: 'port'}, d);
    } else {
      el('text', {x: 12, y: 18}, d, clip(n.l.name, 19));
      el('text', {x: 12, y: 33, class: 'sub'}, d, n.l.off ? 'hidden' : n.l.kind);
      el('circle', {cx: V ? n.w / 2 : n.w, cy: V ? n.h : n.h / 2, r: 5, class: 'port'}, d);
    }
  }
}

let opener = null, panelJob = null;
function details() {
  const n = graph.nodes.find(x => x.id === sel);
  panel.hidden = !n;
  if (!n) return;
  panel.replaceChildren();
  const add = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; panel.append(e); return e; };
  const rec = n.kind === 'tool' ? n.rec : data.nodes.find(r => r.tool === n.tool);
  const head = add('div', null, 'node-head'), title = document.createElement('h2'), close = document.createElement('button');
  title.textContent = n.kind === 'tool' ? TOOLS[rec.tool]?.name ?? rec.tool : n.l.name;
  close.type = 'button'; close.className = 'btn node-close'; close.textContent = 'Close'; close.onclick = closeDetails;
  head.append(title, close);
  add('div', n.kind === 'tool' ? `${rec.name || 'Untitled'} · updated ${new Date(rec.t).toLocaleString()}` : `Layer in ${TOOLS[rec.tool]?.name}${n.l.kind ? ' · ' + n.l.kind : ''}`, 'meta');
  if (rec.thumb) { const i = add('img'); i.src = rec.thumb; i.alt = `Preview from ${TOOLS[rec.tool]?.name}`; }
  if (n.kind === 'tool') {
    const ol = add('ol');
    for (const l of rec.layers) { const li = document.createElement('li'); li.textContent = l.name + (l.off ? ' (hidden)' : ''); ol.append(li); }
    if (!rec.layers.length) add('div', 'No layers recorded for this one.', 'meta');
    const ps = Object.entries(rec.params || {});
    if (ps.length) { add('div', 'Values used', 'meta'); const dl = add('dl'); for (const [k, v] of ps) { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; dl.append(dt, dd); } }
  }
  const row = add('div', null, 'row'), status = add('div', '', 'meta node-status');
  status.setAttribute('role', 'status');
  const open = (label, tool, main) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (main ? ' main' : ''); b.textContent = label;
    b.onclick = async () => {
      if (panelJob) return;
      const job = panelJob = {};
      row.setAttribute('aria-busy', 'true'); status.textContent = 'Opening ' + TOOLS[tool].name + '…';
      for (const action of row.children) action.setAttribute('aria-disabled', 'true');
      try { await openIn(rec, tool, () => panelJob === job); }
      catch (e) { if (panelJob === job) status.textContent = e?.message || 'Could not send this artwork. Try again.'; }
      finally {
        if (panelJob === job) {
          panelJob = null; row.removeAttribute('aria-busy');
          for (const action of row.children) action.removeAttribute('aria-disabled');
        }
      }
    };
    row.append(b);
  };
  open('Open in ' + TOOLS[rec.tool]?.name, rec.tool, true);
  if (rec.tool !== 'effects') open('Send to Effects', 'effects');
  if (rec.tool !== '3d') open('Send to 3D', '3d');
}

/* Reopen what this node made: the picture goes through the same one-shot hand-off the tools already use. */
async function openIn(rec, to, current = () => true) {
  if (to === rec.tool && rec.tool === 'studio') { location.href = TOOLS.studio.page; return; }
  const blob = await blobFor(rec.tool);
  if (!current()) return;
  if (!blob && to !== rec.tool) throw new Error('No preview to send yet. Open ' + TOOLS[rec.tool].name + ' and publish a preview first.');
  if (blob) {
    try { await handoffPut(blob, {from: rec.tool, name: rec.name, to}); }
    catch { throw new Error('The preview could not be handed off. Keep this open and try again.'); }
  }
  if (!current()) return;
  const page = to === 'effects' ? 'effects.html#from=' + rec.tool : to === '3d' ? '3d.html#from=' + rec.tool : TOOLS[to].page;
  location.href = blob ? page : TOOLS[to].page.replace('#from=hub', '');
}
function select(id, trigger = null) {
  opener = trigger; panelJob = null; sel = id; render(); details();
  if (trigger && !panel.hidden) panel.querySelector('.node-close').focus({preventScroll:true});
}
function closeDetails() {
  const prev = opener; select(null);
  const target = mode === 'list' ? [...listEl.querySelectorAll('.lr')].find(b => b.dataset.connection === prev?.row)
    : [...svg.querySelectorAll('.node')].find(b => b.dataset.id === prev?.id);
  (target || toggle).focus({preventScroll:true});
}

svg.addEventListener('pointerdown', e => {
  if (e.button > 1) return;
  svg.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, {x: e.clientX, y: e.clientY});
  if (pointers.size === 2) { const [a, b] = [...pointers.values()]; drag = {kind: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y), z: view.z, moved: true}; return; }
  const id = e.target.closest('[data-id]')?.dataset.id, node = graph.nodes.find(n => n.id === id);
  drag = node ? {kind: 'node', node, sx: e.clientX, sy: e.clientY, x: node.x, y: node.y, moved: false}
              : {kind: 'pan', sx: e.clientX, sy: e.clientY, x: view.x, y: view.y, moved: false};
});
svg.addEventListener('pointermove', e => {
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, {x: e.clientX, y: e.clientY});
  if (!drag) return;
  if (drag.kind === 'pinch' && pointers.size === 2) {
    const [a, b] = [...pointers.values()], r = svg.getBoundingClientRect(), cx = (a.x + b.x) / 2 - r.left, cy = (a.y + b.y) / 2 - r.top;
    zoomAt(cx, cy, drag.z * Math.hypot(a.x - b.x, a.y - b.y) / drag.d); return;
  }
  const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
  if (!drag.moved && Math.hypot(dx, dy) < 4) return;
  drag.moved = true; svg.classList.add('drag');
  if (drag.kind === 'node') { drag.node.x = drag.x + dx / view.z; drag.node.y = drag.y + dy / view.z; }
  else if (drag.kind === 'pan') { view.x = drag.x + dx; view.y = drag.y + dy; }
  render();
});
function end(e) {
  pointers.delete(e.pointerId);
  const d = drag;
  if (pointers.size) return;
  drag = null; svg.classList.remove('drag');
  if (!d) return;
  if (d.kind === 'node') {
    if (d.moved) { saved[(narrow() ? 'v' : '') + d.node.id] = {x: Math.round(d.node.x), y: Math.round(d.node.y)}; writePositions(); render(); }
    else select(d.node.id, {id:d.node.id});
  } else if (d.kind === 'pan' && !d.moved) select(null);
}
svg.addEventListener('pointerup', end);
svg.addEventListener('pointercancel', end);
function zoomAt(x, y, z) {
  z = Math.max(.2, Math.min(3, z));
  view.x = x - (x - view.x) * z / view.z; view.y = y - (y - view.y) * z / view.z; view.z = z; render();
}
svg.addEventListener('wheel', e => { e.preventDefault(); const r = svg.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, view.z * Math.exp(-e.deltaY * .0017)); }, {passive: false});
svg.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.id) {
    e.preventDefault(); select(e.target.dataset.id, {id:e.target.dataset.id});
  }
});
$('stage').addEventListener('keydown', e => {
  if (e.key === 'Escape' && !panel.hidden) { e.preventDefault(); e.stopPropagation(); closeDetails(); }
});
$('fit').onclick = () => { fit(); render(); };
$('reset').onclick = async () => { if (confirm('Clear the project graph? Your tools keep their own work.')) { await clear(); try { localStorage.removeItem(POS_KEY); } catch { /* layout storage may be unavailable */ } location.reload(); } };
let wasNarrow = null;
new ResizeObserver(() => {
  if (wasNarrow !== null && wasNarrow !== narrow()) { graph = build(); fitNext = true; }
  wasNarrow = narrow();
  if (fitNext) fit();
  render();
}).observe(svg);

data = await load();
graph = build();
fit(); render();
fitNext = false;
window.__nodes = {get graph() { return graph; }, select, openIn};
