// The agent entry point. One call, plain data back, deterministic, no DOM, no GPU.
//   model(script, opts)  -> { ok, meshes[], materials[], report, errors[], warnings[], unit, ms }
//   check(script, opts)  -> { ok, errors, findings[], summary, sheet?, svg? }   evaluate + lint + render + advice, the self-correcting loop in one call
//   fix hints: every error carries `line`, `col`, `snippet`, `expected`, and where we can tell, `suggestion: {replace, with}` and `signature`.
import { evaluate, functionTable } from './eval.js';
import { formatReport } from './lint.js';
import { renderSheet, blueprintSVG } from './render.js';
import { toGLB, toSTL, toOBJ } from './export.js';
export { photo, photoSheet, VIEWS } from './photo.js';
export { review } from './review.js';
export { LOOKS, PATTERNS } from './surfaces.js';

let TABLE = null;
const table = () => TABLE || (TABLE = new Map(functionTable().map(f => [f.name, f])));

function enrich(e, src) {
  const lines = src.split('\n'), text = lines[e.line - 1] || '', out = { ...e, snippet: text.trim() ? `${e.line} | ${text}\n${' '.repeat(String(e.line).length + 3 + Math.max(0, (e.col || 1) - 1))}^` : '' };
  const m = /Did you mean "([^"]+)"/.exec((e.message || '') + ' ' + (e.hint || '')), bad = /"([A-Za-z_][\w]*)"/.exec(e.message || '') || /\b([A-Za-z_]\w*)\b/.exec(text.slice(Math.max(0, (e.col || 1) - 1)));
  if (m && bad) out.suggestion = { replace: bad[1], with: m[1] };
  const fn = /^([a-z_0-9]+)\(\)/.exec(e.message || ''); const f = fn && table().get(fn[1]); if (f) { out.signature = f.signature; out.expected = `${f.signature}: ${f.doc}`; }
  else if (e.code === 'SYNTAX') out.expected = 'A balanced expression: every ( has a ), commas between arguments, and one statement per line (a line starting with | continues the line above).';
  else if (e.code === 'NAME') out.expected = 'A name you defined earlier, a function from the list (see functions()), or a selector word like top or rim.';
  else if (e.code === 'EMPTY') out.expected = 'A cut or intersect that leaves some volume. Make the tool smaller, move it, or use union().';
  else if (e.code === 'NOT_WATERTIGHT') out.expected = 'Closed solids only. Use solidify() on a plane, and keep cutters longer than the shape they cut.';
  return out;
}

// The last few evaluations are kept by what went in, so check(), the preview, the export and a project update in one command share one build.
const CACHE = []; export const cacheStats = { hits: 0, misses: 0 };
const fp = m => { if (!m) return ''; let h = 0; for (const k of Object.keys(m).sort()) { const x = m[k]; h = (h * 31 + k.length + x.positions.length * 7 + x.indices.length) | 0; for (let i = 0; i < x.positions.length; i += 3) h = (h * 33 + Math.round(x.positions[i] * 1e4) + 7 * Math.round(x.positions[i + 1] * 1e4) + 13 * Math.round(x.positions[i + 2] * 1e4)) | 0; for (let i = 0; i < x.indices.length; i += 17) h = (h * 31 + x.indices[i]) | 0; } return Object.keys(m).join(',') + ':' + h; };
export function model(script, opts = {}) {
  const key = String(script == null ? '' : script) + '\0' + fp(opts.meshes) + '\0' + JSON.stringify({ ...opts, meshes: undefined }), hit = CACHE.find(c => c.key === key);
  if (hit) { cacheStats.hits++; return hit.out; }
  cacheStats.misses++; const out = modelUncached(script, opts); CACHE.unshift({ key, out }); CACHE.length = Math.min(CACHE.length, 3); return out;
}
function modelUncached(script, opts = {}) {
  const r = evaluate(String(script == null ? '' : script), opts), src = String(script || '');
  const errors = r.errors.map(e => enrich(e, src));
  const meshes = r.parts.map(p => ({ name: p.name, positions: p.mesh.pos, indices: p.mesh.idx, materialIndex: p.mesh.mat, bbox: p.bbox, triangles: p.mesh.idx.length / 3 }));
  return { ok: r.ok, assemblies: r.assemblies || [], meshes, materials: r.materials, report: r.report, reportText: r.report ? formatReport(r.report) : [], errors, warnings: r.warnings || [], unit: r.unit, ms: r.ms, _result: r };
}

const ADVICE = {
  THIN_WALL: 'Make the walls thicker or scale the part up; a print or game collider needs about 1 mm minimum.',
  NOT_WATERTIGHT: 'Close the shape: use solidify() for planes, and make cut tools overshoot the part.',
  MULTI_PIECE: 'The part is several separate pieces. If it should be one, overlap them and union(); if not, give each its own name.',
  DUPLICATE_TRI: 'Two faces sit on top of each other. Union the shapes or move one.',
  ZERO_AREA: 'A sliver triangle with no area. Nudge the tool off the shared face.',
  DECLARED_GAP: 'A declared joint has a gap. Move the parts together or drop the declaration.',
  RELATION_UNMATCHED: 'A declaration names nothing. Check the spelling against the part list.',
  STRAY_PART: 'A part is far from the rest of its assembly. Check its move() or attach().',
  FLOATING: 'This part touches nothing. Rest it on something with on(other), or align it, or join it.',
  NEAR_GAP: 'A tiny gap between parts. Make them touch (move by the gap) or leave at least 5 mm.',
  INTERSECTING: 'Parts overlap. union() them if they are one piece, or move one so they only touch.',
  APPROXIMATE: 'A cut needed a tiny nudge. Make the tool longer than the shape or move it off the shared face.',
};
export function check(script, opts = {}) {
  const m = model(script, opts), findings = [];
  for (const e of m.errors) findings.push({ level: 'error', code: e.code, line: e.line, message: e.message, fix: e.suggestion ? `Replace "${e.suggestion.replace}" with "${e.suggestion.with}".` : (e.hint || e.expected || '') });
  for (const w of [...(m.report ? m.report.warnings : []), ...m.warnings]) if (w.level !== 'info' || ADVICE[w.code]) findings.push({ level: w.level || 'warn', code: w.code, rank: w.rank, part: w.part, ...(w.other ? { other: w.other } : {}), ...(w.depth != null ? { depth: w.depth } : {}), ...(w.gap != null ? { gap: w.gap } : {}), message: w.message, fix: w.fix || ADVICE[w.code] || '' });
  const rep = m.report, out = { ok: m.ok, clean: m.ok && !findings.length, errors: m.errors, findings, ...(rep ? { declared: rep.declared, counts: { unexpected: findings.filter(f => f.level !== 'error' || f.code).length, declared: rep.declared ? rep.declared.total : 0 }, timings: rep.timings } : {}), summary: m.ok ? `${m.meshes.length} part${m.meshes.length === 1 ? '' : 's'}, ${m.meshes.reduce((s, x) => s + x.triangles, 0)} triangles, ${findings.length} finding${findings.length === 1 ? '' : 's'}` : `${m.errors.length} error${m.errors.length === 1 ? '' : 's'}; first at line ${m.errors[0].line}`, assemblies: m.assemblies, report: m.reportText, size: m.report && m.report.size, ms: m.ms };
  if (m.ok && m.meshes.length) { if (opts.render !== false) { const s = renderSheet(m._result, { size: opts.size, deflate: opts.deflate }); out.sheet = { png: s.png, width: s.width, height: s.height, layout: 'front | side / top | iso' }; } if (opts.svg !== false) out.svg = blueprintSVG(m._result); }
  return out;
}
export { renderSheet, blueprintSVG, toGLB, toSTL, toOBJ };
export const functions = () => functionTable();
