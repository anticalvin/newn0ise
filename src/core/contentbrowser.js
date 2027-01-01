// Content browser: the project's resources (scenes, models, files, built-in assets) as a searchable folder list with an inspector. Every change is a resource.* command,
// so rename, move, replace and delete are validated, undoable and the same for a person, an agent and a test. The panel owns no data; it renders what resource.list returns.
import { esc } from './inspector.js';
import { entropy } from './rng.js';
import { pipelineView } from './resourcegraph-ui.js';

const KIND = { scene: 'Scene', model: 'Model', file: 'File', catalog: 'Built-in', prefab: 'Prefab', geo: 'Geo set' };
const size = b => b == null ? '' : b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(1) + ' MB';
const dirOf = p => p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '';

export function createContentBrowser(app, { toast, confirmDialog, onPlace } = {}) {
  const core = app.core, S = { kind: '', q: '', sel: null, open: new Set(), mode: '', data: null, busy: false };
  const say = r => toast && toast(r.msg || (r.ok ? 'Done' : 'That did not work'));
  const x = c => Promise.resolve(core.exec(c));

  async function mount(host) {
    if (!host) return; S.host = host; host.textContent = 'Reading the project…';
    const r = await x({ cmd: 'resource.list', kind: S.kind || undefined, query: S.q || undefined });
    if (!host.isConnected) return; if (!r.ok) { host.innerHTML = `<p class="ws-err">${esc(r.msg)}</p>`; return; }
    S.data = r; let sel = null, ins = null;
    if (S.sel) { ins = await x({ cmd: 'resource.inspect', id: S.sel }); if (ins.ok) { sel = ins; if (S.mode === 'pipeline') sel.pipeline = await x({ cmd: 'resource.pipeline', id: S.sel }); } else S.sel = null; }
    if (!host.isConnected) return; draw(host, sel);
  }
  const refresh = () => S.host && S.host.isConnected && mount(S.host);

  function draw(host, sel) {
    const d = S.data, byFolder = new Map();
    for (const r of d.resources) { const f = dirOf(r.path) || '(top)'; if (!byFolder.has(f)) byFolder.set(f, []); byFolder.get(f).push(r); }
    const kinds = [['', 'All'], ['scene', 'Scenes'], ['prefab', 'Prefabs'], ['geo', 'Geo'], ['model', 'Models'], ['file', 'Files'], ['catalog', 'Built-in']];
    let h = `<div class="ws-detail-section ws-content-head"><input type="search" class="ws-search" placeholder="Search the project" aria-label="Search resources" value="${esc(S.q)}">`
      + `<div class="ws-chips" role="group" aria-label="Filter by kind">${kinds.map(([k, n]) => `<button type="button" data-kind="${k}" aria-pressed="${S.kind === k}">${n}${k ? ' ' + (d.counts[k] || 0) : ' ' + d.total}</button>`).join('')}</div>`
      + `<div class="ws-spawn-grid"><button type="button" data-act="import">Import model</button><button type="button" data-act="save">Save project</button><button type="button" data-act="export">Export .n0project</button><button type="button" data-act="check">Check</button>${typeof window.showDirectoryPicker === 'function' ? '<button type="button" data-act="savefolder">Save to folder</button><button type="button" data-act="openfolder">Open folder</button>' : ''}</div><p class="ws-hint" data-storage></p>`
      + `<input type="file" data-import hidden multiple accept=".glb,.gltf,.vrm,.zip,.bin,image/*"></div>`;
    h += `<div class="ws-detail-section ws-content-list" role="list" aria-label="Resources">`;
    if (!d.resources.length) h += '<p>Nothing here yet. Import a model, or place something in the scene and it will appear.</p>';
    for (const [folder, rows] of [...byFolder].sort((a, b) => a[0] < b[0] ? -1 : 1)) {
      const open = !S.open.has('!' + folder);
      h += `<button type="button" class="ws-folder" data-folder="${esc(folder)}" aria-expanded="${open}"><span>${open ? '▾' : '▸'}</span>${esc(folder)}<i>${rows.length}</i></button>`;
      if (open) for (const r of rows) h += `<button type="button" class="ws-res" role="listitem" data-res="${esc(r.guid)}" aria-pressed="${S.sel === r.guid}"><span class="k">${KIND[r.kind]}</span><span class="n">${esc(r.name)}</span>${r.missing ? '<i class="warn">missing</i>' : r.usedBy ? `<i>${r.usedBy}</i>` : ''}</button>`;
    }
    h += '</div>';
    if (sel) {
      const r = sel.resource, builtin = r.origin === 'builtin';
      h += `<div class="ws-detail-section ws-res-detail" data-guid="${esc(r.guid)}"><h4>${esc(KIND[r.kind]).toUpperCase()}</h4><b>${esc(r.name)}</b><p>${esc(r.path)}</p>`
        + `<div class="ws-kv"><span>Id</span><b>${esc(r.guid)}</b><span>Used as</span><b>${esc(r.ref)}</b><span>Origin</span><b>${esc(r.origin)}</b>${r.bytes != null ? `<span>Size</span><b>${size(r.bytes)}</b>` : ''}<span>Revision</span><b>${r.rev}</b>${r.license ? `<span>Licence</span><b>${esc(r.license)}</b>` : ''}</div>`
        + (r.missing ? '<p class="warn">The file for this resource is not in this browser. Import it again to restore it; scenes that use it keep their reference.</p>' : '')
        + `<h4>USED BY</h4>${sel.usedBy.length ? sel.usedBy.map(u => `<button type="button" class="ws-link" data-res="${esc(u.guid)}">${esc(u.path)}</button>`).join('') : '<p>Nothing uses this yet.</p>'}`
        + (sel.dependencies.length ? `<h4>USES</h4>${sel.dependencies.map(u => `<button type="button" class="ws-link" data-res="${esc(u.guid)}">${esc(u.path)}</button>`).join('')}` : '');
      h += '<div class="ws-spawn-grid"><button type="button" data-act="pipeline">'+(S.mode === 'pipeline' ? 'Close pipeline' : 'View pipeline')+'</button></div>';
      if (S.mode === 'pipeline') h += pipelineView(sel.pipeline);
      if (S.mode === 'rename') h += `<form class="ws-inline" data-form="rename"><label>Name<input name="v" value="${esc(r.name)}" maxlength="64" aria-label="New name"></label><button type="submit">Rename</button><button type="button" data-act="cancel">Cancel</button></form>`;
      else if (S.mode === 'move') h += `<form class="ws-inline" data-form="move"><label>Folder<input name="v" list="ws-folders" value="${esc(dirOf(r.path))}" maxlength="200" aria-label="Folder"></label><datalist id="ws-folders">${d.folders.map(f => `<option value="${esc(f.path)}">`).join('')}</datalist><button type="submit">Move</button><button type="button" data-act="cancel">Cancel</button></form>`;
      else if (S.mode === 'replace') { const opts = d.resources.filter(o => ['model', 'catalog'].includes(o.kind) && o.guid !== r.guid); h += `<form class="ws-inline" data-form="replace"><label>Use this instead<select name="v" aria-label="Replacement">${opts.map(o => `<option value="${esc(o.guid)}">${esc(o.path)}</option>`).join('')}</select></label><button type="submit" ${opts.length ? '' : 'disabled'}>Replace</button><button type="button" data-act="cancel">Cancel</button></form>`; }
      else h += `<div class="ws-spawn-grid">${builtin ? '' : '<button type="button" data-act="rename">Rename</button><button type="button" data-act="move">Move</button>'}${['model', 'catalog', 'prefab', 'geo'].includes(r.kind) ? '<button type="button" data-act="place">' + (r.kind === 'geo' ? 'Build in scene' : 'Place in scene') + '</button>' : ''}${['model', 'catalog'].includes(r.kind) && sel.usedBy.length ? '<button type="button" data-act="replace">Replace uses</button>' : ''}${!builtin && ['model', 'scene', 'prefab', 'geo'].includes(r.kind) ? '<button type="button" data-act="delete">Delete</button>' : ''}</div>`;
      h += '</div>';
    }
    host.innerHTML = h; bind(host, sel);
    x({ cmd: 'storage.status' }).then(st => { const el = host.querySelector('[data-storage]'); if (el && st && st.ok) el.textContent = 'Models are kept in ' + (st.backend === 'opfs' ? 'the private file system' : 'browser storage') + (st.used != null ? ', ' + (st.used / 1048576).toFixed(0) + ' MB used' : '') + (st.persisted ? ', protected from clean-up' : '') + '.'; }).catch(() => { });
  }

  function bind(host, sel) {
    const r = sel && sel.resource;
    const search = host.querySelector('.ws-search'); let t = 0;
    search.oninput = () => { clearTimeout(t); t = setTimeout(async () => { S.q = search.value.trim(); await refresh(); const s = S.host.querySelector('.ws-search'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); } }, 200); };
    search.onkeydown = e => e.stopPropagation();
    host.querySelectorAll('.ws-detail-section input,.ws-detail-section select').forEach(i => { i.onkeydown = e => e.stopPropagation(); });
    host.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.kind !== undefined) { S.kind = b.dataset.kind; return refresh(); }
      if (b.dataset.folder) { const k = '!' + b.dataset.folder; S.open.has(k) ? S.open.delete(k) : S.open.add(k); return draw(host, sel); }
      if (b.dataset.res) { S.sel = b.dataset.res; if (!b.classList.contains('ws-pipeline-node')) S.mode = ''; return refresh(); }
      const a = b.dataset.act; if (!a) return;
      if (a === 'pipeline') { S.mode = S.mode === 'pipeline' ? '' : 'pipeline'; return refresh(); }
      if (a === 'cancel') { S.mode = ''; return draw(host, sel); }
      if (a === 'rename' || a === 'move' || a === 'replace') { S.mode = a; return draw(host, sel); }
      if (a === 'import') return host.querySelector('[data-import]').click();
      if (a === 'save') { const r2 = await x({ cmd: 'project.save', name: app.name || 'Project' }); say(r2); return refresh(); }
      if (a === 'export') { const pr = app.projects.current; let id = pr && pr.id; if (!id) { const s = await x({ cmd: 'project.save', name: app.name || 'Project' }); if (!s.ok) return say(s); id = s.id; } say(await x({ cmd: 'project.export', id })); return; }
      if (a === 'savefolder' || a === 'openfolder') {
        let dir; try { dir = await window.showDirectoryPicker({ mode: 'readwrite', id: 'n0project' }); } catch (e) { if (e && e.name === 'AbortError') return; return toast && toast('Could not open the folder picker: ' + e.message, 6000); }
        const r2 = a === 'savefolder' ? await app.projects.saveToFolder(dir, undefined, { prune: false }) : await app.projects.openFromFolder(dir); say(r2); return refresh();
      }
      if (a === 'check') { const c = await x({ cmd: 'resource.check' }); toast && toast(c.ok ? (c.clean ? 'The project is consistent: no missing files, no broken references.' : c.problems.map(p => p.msg).slice(0, 3).join(' ')) : c.msg, 7000); return refresh(); }
      if (!r) return;
      if (a === 'place') { const p = onPlace ? await onPlace(r) : r.kind === 'geo' ? await x({ cmd: 'geo.build', set: r.ref }) : r.kind === 'prefab' ? await x({ cmd: 'prefab.place', source: r.ref, at: [0, 0] }) : await x({ cmd: 'asset.place', assetId: r.ref, at: [0, 0] }); say(p); return refresh(); }
      if (a === 'delete') {
        const ok = await confirmDialog({ title: 'Delete ' + r.name + '?', body: r.kind === 'scene' ? 'The scene is removed from the saved project. Undo brings it back.' : 'The model is removed from this browser. Undo brings it back.', ok: 'Delete', cancel: 'Keep' }); if (!ok) return;
        const res = await x({ cmd: 'resource.delete', id: r.guid }); say(res); if (res.ok) S.sel = null; return refresh();
      }
    };
    host.onsubmit = async e => {
      e.preventDefault(); const f = e.target.closest('form'); if (!f || !r) return; const v = f.elements.v.value;
      const cmd = f.dataset.form === 'rename' ? { cmd: 'resource.rename', id: r.guid, name: v } : f.dataset.form === 'move' ? { cmd: 'resource.move', id: r.guid, folder: v } : { cmd: 'resource.replace', from: r.guid, to: v };
      const res = await x(cmd); say(res); if (res.ok) S.mode = ''; app.ui && app.ui.updHist && app.ui.updHist(); refresh();
    };
    const fi = host.querySelector('[data-import]');
    fi.onchange = async () => {
      const files = [...fi.files]; fi.value = ''; if (!files.length) return;
      const main = files.map(f => f.name).find(n => /\.(glb|gltf|vrm|zip)$/i.test(n)) || files[0].name, base = main.replace(/\.[^.]+$/, '');
      const ok = await confirmDialog({ title: 'Import ' + main + '?', body: 'It is added with the licence "own work". Only continue if you made it or have the right to use it.', ok: 'Import', cancel: 'Cancel' }); if (!ok) return;
      const id = (base.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^[^a-z]+/, '').slice(0, 30) || 'model') + '-' + entropy().toString(36).slice(0, 3);
      say(await x({ cmd: 'model.import', id, files, name: base, license: 'own', source: 'file' })); app.ui && app.ui.updHist && app.ui.updHist(); refresh();
    };
  }
  return { mount, refresh, state: S };
}
