'use strict';
/* Studio workspace controller: mounts the real panels (Layers, Inspector) into dock zones and moves them around.
   Nothing here owns editor state. The panel elements are the same nodes as always (#left, #right), so selection, tool,
   zoom and the Inspector to Graph link are untouched by a move. Layout lives in localStorage, not in the project, so a move
   adds no artwork history and never marks the project dirty. Model and rules: layout.js. Phones keep their own sheets
   (the zones are display:contents there) and this module never rewrites a stored arrangement when the width changes. */
const StudioWorkspace = (() => {
  const L = StudioLayout, KEY = 'n0ise.studio.workspace.v1';
  const $ = id => document.getElementById(id);
  const h = (tag,props = {},...kids) => { const e = Object.assign(document.createElement(tag),props); e.append(...kids); return e; };
  const desktop = matchMedia('(min-width:681px)');
  let host = {menu() {},notice() {}}, ws, hold, store, zones = {}, structure = '', preview, ghost, live;
  const els = {};   /* the panel nodes, held by reference: while a zone is rebuilt they are briefly detached, so getElementById cannot find them */
  const panes = {layers:() => els.layers,inspector:() => els.inspector};
  const cur = () => store.working.desktop;
  const title = id => L.PANELS[id].title;

  function persist() { try { localStorage.setItem(KEY,JSON.stringify(store)); } catch {} }
  function load() {
    let raw = null, bad = false;
    try { const s = localStorage.getItem(KEY); if (s) raw = JSON.parse(s); } catch { bad = true; }
    const out = L.loadStore(raw);
    store = out.store;
    if (bad || (raw && out.problems.length)) queueMicrotask(() => host.notice('Your saved workspace was not fully readable, so Studio repaired it. Window → Reset workspace restores Studio Default.'));
  }
  /* every change goes through here: store, persist, redraw */
  function set(next) {
    if (next === cur()) return;
    store = L.withWorking(store,next); persist(); render();
  }
  function setStore(next) { store = next; persist(); render(); }

  /* ---------- drawing ---------- */
  const structureKey = l => JSON.stringify([L.EDGES.map(e => l.edges[e].groups.map(g => g.tabs)),l.hidden]);
  function render() {
    const l = cur(), key = structureKey(l);
    if (key !== structure) { structure = key; build(l); }
    for (const e of L.EDGES) {
      const zone = zones[e], g = l.edges[e].groups;
      zone.style.setProperty('--zsize',l.edges[e].size+'px');
      ws.style.setProperty(e === 'left' ? '--zl' : '--zr',l.edges[e].size+'px');
      ws.classList.toggle(e === 'left' ? 'has-l' : 'has-r',g.length > 0);
      zone.classList.toggle('empty',!g.length);
      zone.querySelectorAll(':scope > .dgroup').forEach((el,i) => {
        el.style.setProperty('--w',g[i].weight);
        for (const t of el.querySelectorAll('.dtab')) { const on = t.dataset.panel === g[i].active; t.classList.toggle('active',on); t.setAttribute('aria-selected',String(on)); t.tabIndex = on ? 0 : -1; }
      });
      for (const grp of g) for (const id of grp.tabs) panes[id]().classList.toggle('tab-off',grp.active !== id);
    }
    for (const id of L.IDS) {
      panes[id]().classList.toggle('pane-off',l.hidden.includes(id));
      if (l.hidden.includes(id)) panes[id]().classList.remove('tab-off');
    }
    ws.classList.toggle('layout-locked',l.locked);
    const pressed = { layers:$('toggleLayers'), inspector:$('toggleInspector') };
    for (const [id,b] of Object.entries(pressed)) { const w = L.where(l,id); b.setAttribute('aria-pressed',String(!!w && l.edges[w.edge].groups[w.gi].active === id)); }
    applyToolbar(); paintButton();
    document.dispatchEvent(new CustomEvent('studio-workspace',{detail:{active:store.active,modified:L.modified(store)}}));
  }
  function build(l) {
    const scrolls = [...document.querySelectorAll('#left .list,#right .inspector-scroll')].map(el => [el,el.scrollTop]);
    const focus = document.activeElement && ws.contains(document.activeElement) ? document.activeElement : null;
    for (const e of L.EDGES) {
      const zone = zones[e]; zone.replaceChildren();
      l.edges[e].groups.forEach((g,gi) => {
        if (gi) zone.append(splitter(e,gi-1));
        const box = h('div',{className:'dgroup'}); box.dataset.edge = e; box.dataset.gi = gi;
        if (g.tabs.length > 1) {
          const bar = h('div',{className:'seg dtabs',role:'tablist'}); bar.setAttribute('aria-label','Panels in this group');
          for (const id of g.tabs) {
            const t = h('button',{type:'button',className:'dtab',role:'tab',textContent:title(id),title:title(id)+'. Drag to move, or press the arrow keys to switch'}); t.dataset.panel = id;
            wireTab(t,id,bar); bar.append(t);
          }
          box.append(bar);
        }
        for (const id of g.tabs) box.append(panes[id]());
        zone.append(box);
      });
      zone.append(zoneHandle(e));
    }
    for (const id of l.hidden) hold.append(panes[id]());
    for (const [el,top] of scrolls) el.scrollTop = top;
    if (focus?.isConnected && document.activeElement !== focus) focus.focus({preventScroll:true});
  }

  /* ---------- splitters ---------- */
  function maxEdge(edge) {   /* keep the canvas usable: at least 360px, whatever the other side holds */
    const other = L.EDGES.find(x => x !== edge), o = cur().edges[other].groups.length ? cur().edges[other].size : 0;
    return Math.max(L.SIZE.min,Math.min(L.SIZE.max,ws.clientWidth-o-360-30));
  }
  function zoneHandle(edge) {
    const g = h('div',{className:'panel-handle',role:'separator',tabIndex:0});
    g.dataset.resize = edge; g.setAttribute('aria-orientation','vertical'); g.setAttribute('aria-label','Resize '+(edge === 'left' ? 'left' : 'right')+' panels');
    const sign = edge === 'left' ? 1 : -1;
    const apply = w => { const s = Math.round(Math.max(L.SIZE.min,Math.min(maxEdge(edge),w))); zones[edge].style.setProperty('--zsize',s+'px'); ws.style.setProperty(edge === 'left' ? '--zl' : '--zr',s+'px'); return s; };
    let drag;
    g.onpointerdown = e => { if (e.button !== 0 || cur().locked) return; e.preventDefault(); g.setPointerCapture(e.pointerId); drag = {id:e.pointerId,x:e.clientX,w:cur().edges[edge].size,last:cur().edges[edge].size}; };
    g.onpointermove = e => { if (drag?.id === e.pointerId) drag.last = apply(drag.w+sign*(e.clientX-drag.x)); };
    g.onpointerup = g.onlostpointercapture = () => { if (!drag) return; const s = drag.last; drag = null; set(L.resizeEdge(cur(),edge,s)); };
    g.onkeydown = e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' || cur().locked) return;
      e.preventDefault(); e.stopPropagation();
      set(L.resizeEdge(cur(),edge,Math.min(maxEdge(edge),cur().edges[edge].size+sign*(e.key === 'ArrowRight' ? 12 : -12))));
    };
    return g;
  }
  function splitter(edge,i) {
    const s = h('div',{className:'dsplit',role:'separator',tabIndex:0}); s.dataset.edge = edge; s.dataset.i = i; s.setAttribute('aria-orientation','horizontal'); s.setAttribute('aria-label','Resize stacked panels');
    let drag;
    s.onpointerdown = e => { if (e.button !== 0 || cur().locked) return; e.preventDefault(); s.setPointerCapture(e.pointerId); drag = {id:e.pointerId,y:e.clientY,l:cur()}; };
    s.onpointermove = e => {
      if (drag?.id !== e.pointerId) return;
      const a = s.previousElementSibling, b = s.nextElementSibling, total = a.offsetHeight+b.offsetHeight;
      if (total) drag.next = L.resizeGroups(drag.l,edge,i,(e.clientY-drag.y)/total);
      if (drag.next) { const g = drag.next.edges[edge].groups; a.style.setProperty('--w',g[i].weight); b.style.setProperty('--w',g[i+1].weight); }
    };
    s.onpointerup = s.onlostpointercapture = () => { if (!drag) return; const n = drag.next; drag = null; if (n) set(n); };
    s.onkeydown = e => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown' || cur().locked) return;
      e.preventDefault(); e.stopPropagation(); set(L.resizeGroups(cur(),edge,i,e.key === 'ArrowDown' ? .05 : -.05));
    };
    return s;
  }

  /* ---------- tabs and drag to move ---------- */
  let dragging = null, suppress = 0;
  function wireTab(t,id,bar) {
    t.onclick = () => { if (Date.now() < suppress) return; set(L.setActive(cur(),id)); focusTab(id); };
    t.onkeydown = e => {
      const tabs = [...bar.children], i = tabs.indexOf(t);
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); const n = tabs[(i+(e.key === 'ArrowRight' ? 1 : -1)+tabs.length)%tabs.length]; set(L.setActive(cur(),n.dataset.panel)); focusTab(n.dataset.panel); }
      if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { e.preventDefault(); panelMenu(id); }
    };
    t.oncontextmenu = e => { e.preventDefault(); panelMenu(id); };
    startOnDrag(t,id);
  }
  const focusTab = id => requestAnimationFrame(() => document.querySelector(`.dtab[data-panel="${id}"]`)?.focus({preventScroll:true}));
  function startOnDrag(el,id,kind = 'panel') {
    el.addEventListener('pointerdown',e => {
      if (e.button !== 0 || cur().locked || !desktop.matches) return;
      if (e.pointerType === 'mouse') e.preventDefault();   /* keep focus where it was, for example in an Inspector field */
      dragging = {id,kind,pid:e.pointerId,x:e.clientX,y:e.clientY,on:false,el};
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove',e => {
      if (!dragging || dragging.pid !== e.pointerId) return;
      if (!dragging.on && Math.hypot(e.clientX-dragging.x,e.clientY-dragging.y) > 6) beginDrag();
      if (dragging.on) trackDrag(e.clientX,e.clientY);
    });
    el.addEventListener('pointerup',e => { if (dragging?.pid === e.pointerId) endDrag(true); });
    el.addEventListener('pointercancel',() => endDrag(false));
    el.addEventListener('lostpointercapture',() => { if (dragging?.on) endDrag(false); else dragging = null; });
  }
  function beginDrag() {
    dragging.on = true;
    document.documentElement.classList.add('dock-dragging');
    ghost = h('div',{className:'dockghost glass',textContent:dragging.kind === 'toolbar' ? 'Toolbar' : title(dragging.id)}); preview = h('div',{className:'dockpreview'});
    preview.append(h('span',{className:'dockpreview-label'}));
    document.body.append(preview,ghost);
    addEventListener('keydown',escCancel,true);
  }
  const escCancel = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); endDrag(false); } };
  const rectOf = el => el.getBoundingClientRect();
  /* Where would a drop land? Returns {target, rect, label} or null. One function drives both the preview and the drop. */
  function dropAt(x,y,id) {
    const l = cur(), w = rectOf(ws);
    if (x < w.left || x > w.right || y < w.top || y > w.bottom) return null;
    const result = (target,rect,label) => { const next = L.move(l,id,target); return next === l ? null : {target,rect,label}; };
    for (const e of L.EDGES) for (const box of zones[e].querySelectorAll(':scope > .dgroup')) {
      const r = rectOf(box); if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
      const tabs = box.querySelector('.dtabs');
      const gtabs = l.edges[e].groups[+box.dataset.gi].tabs, anchor = gtabs.find(t => t !== id) || gtabs[0];
      if (tabs && y <= rectOf(tabs).bottom) {
        for (const t of tabs.children) {
          const tr = rectOf(t); if (x > tr.right && t !== tabs.lastElementChild) continue;
          if (t.dataset.panel === id) return null;
          const after = x > tr.left+tr.width/2;
          return result({kind:'reorder',with:t.dataset.panel,side:after ? 'after' : 'before'},{left:after ? tr.right-2 : tr.left-2,top:tr.top,width:4,height:tr.height},'Place the tab here');
        }
      }
      const f = (y-r.top)/r.height;
      if (f < .25) return result({kind:'split',with:anchor,side:'above'},{left:r.left,top:r.top,width:r.width,height:r.height/2},'Stack above '+title(anchor));
      if (f > .75) return result({kind:'split',with:anchor,side:'below'},{left:r.left,top:r.top+r.height/2,width:r.width,height:r.height/2},'Stack below '+title(anchor));
      return result({kind:'tab',with:anchor},r,'Tab with '+title(anchor));
    }
    const side = x < w.left+w.width*.28 ? 'left' : x > w.right-w.width*.28 ? 'right' : null;
    if (!side) return null;
    const zr = rectOf(zones[side]), n = l.edges[side].groups.length, size = l.edges[side].size;
    const rect = n ? {left:zr.left,top:zr.bottom-zr.height/(n+1),width:zr.width,height:zr.height/(n+1)} : {left:side === 'left' ? w.left : w.right-size,top:w.top,width:size,height:w.height};
    return result({kind:'edge',edge:side,at:'end'},rect,'Dock on the '+side);
  }
  function trackDrag(x,y) {
    ghost.style.transform = `translate(${x+14}px,${y+10}px)`;
    const d = dragging.kind === 'toolbar' ? toolbarDrop(x,y) : dropAt(x,y,dragging.id); dragging.drop = d;
    preview.hidden = !d;
    if (d) {
      Object.assign(preview.style,{left:d.rect.left+'px',top:d.rect.top+'px',width:d.rect.width+'px',height:d.rect.height+'px'});
      preview.firstChild.textContent = d.label;
      if (live.textContent !== d.label) live.textContent = d.label;
    }
  }
  function endDrag(commit) {
    if (!dragging) return;
    const d = dragging, drop = d.drop;
    if (d.on) { suppress = Date.now()+60;   /* the click that follows a drag release */  removeEventListener('keydown',escCancel,true); preview?.remove(); ghost?.remove(); document.documentElement.classList.remove('dock-dragging'); }
    dragging = null;
    if (!d.on) return;
    if (commit && drop && d.kind === 'toolbar') { live.textContent = 'Toolbar moved to the '+drop.edge; set(L.setToolbarEdge(cur(),drop.edge)); }
    else if (commit && drop) { live.textContent = 'Moved '+title(d.id); moveTo(d.id,drop.target); }
    else live.textContent = 'Move cancelled';
  }
  function moveTo(id,target) {
    const focus = document.activeElement;
    set(L.move(cur(),id,target));
    if (focus?.isConnected && document.activeElement !== focus) focus.focus({preventScroll:true});
  }

  /* ---------- panel handle + menu ---------- */
  function addGrips() {
    for (const id of L.IDS) {
      const head = panes[id]().querySelector('.panehead');
      const g = h('button',{type:'button',className:'grip',textContent:'⋮⋮',title:title(id)+' panel: drag to move it, press Enter for the panel menu, or the Left and Right arrow keys to dock it'});
      g.dataset.panel = id; g.setAttribute('aria-haspopup','dialog'); g.setAttribute('aria-label',title(id)+' panel handle and menu');
      g.onclick = () => { if (Date.now() >= suppress) panelMenu(id); };
      g.onkeydown = e => {
        if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !cur().locked) { e.preventDefault(); e.stopPropagation(); moveTo(id,{kind:'edge',edge:e.key === 'ArrowLeft' ? 'left' : 'right',at:'end'}); requestAnimationFrame(() => document.querySelector(`.grip[data-panel="${id}"]`)?.focus({preventScroll:true})); }
        if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { e.preventDefault(); panelMenu(id); }
      };
      startOnDrag(g,id);
      head.prepend(g);
      head.addEventListener('contextmenu',e => { if (e.target.closest('input,textarea,select')) return; e.preventDefault(); panelMenu(id); });
    }
  }
  function panelMenu(id) {
    const l = cur();
    host.menu(title(id)+' panel',[
      ['Move panel ▸',() => host.menu('Move '+title(id),l.locked ? [['Layout is locked. Unlock it to move panels.',() => windowMenu()]] : L.moves(l,id).map(m => [m.label,() => moveTo(id,m.target)]),'Cancel')],
      ['Hide '+title(id),() => hidePanel(id)],
      [l.locked ? 'Unlock layout' : 'Lock layout',() => lock(!l.locked)],
      ['Window menu ▸',windowMenu],
      ['Reset workspace',resetWorkspace]
    ]);
  }

  /* ---------- commands ---------- */
  const hidePanel = id => { set(L.hide(cur(),id)); host.notice(title(id)+' hidden. Window → Panels brings it back.'); };
  const showPanel = id => set(L.setActive(L.show(cur(),id),id));
  const reveal = id => { if (cur().hidden.includes(id)) showPanel(id); else set(L.setActive(cur(),id)); };
  function toggle(id) {
    const l = cur(), w = L.where(l,id);
    if (!w) showPanel(id);
    else if (l.edges[w.edge].groups[w.gi].active !== id) set(L.setActive(l,id));
    else hidePanel(id);
  }
  const lock = on => { set(L.setLocked(cur(),on)); host.notice(on ? 'Layout locked: panels cannot be moved or resized.' : 'Layout unlocked.'); };
  function resetWorkspace() { setStore(L.resetAll(store)); host.notice('Workspace reset to Studio Default. Your saved workspaces are untouched.'); }
  function switchTo(name) { setStore(L.switchTo(store,name)); }
  function nameDialog(heading,initial,okLabel,onOk) {
    const input = h('input',{className:'field',value:initial,maxLength:40,autocomplete:'off',type:'text'}); input.setAttribute('aria-label','Workspace name');
    const err = h('p',{className:'muted compact',role:'alert'});
    const dlg = h('dialog',{className:'modal'}), go = h('button',{className:'primary',type:'button',textContent:okLabel});
    const cancel = h('button',{className:'softbtn',type:'button',textContent:'Cancel'});
    dlg.append(h('h2',{textContent:heading}),input,err,h('div',{className:'modalactions'},cancel,go));
    const done = () => { const r = onOk(input.value); if (r) err.textContent = r; else { dlg.close(); } };
    go.onclick = done; cancel.onclick = () => dlg.close();
    input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); done(); } e.stopPropagation(); };
    dlg.onclose = () => dlg.remove();
    document.body.append(dlg); dlg.showModal(); input.select();
  }
  const outcome = r => { if (r.error) return r.error; setStore(r.store); return ''; };
  function workspaceMenu() {
    const name = store.active, custom = !L.isBuiltin(name), mod = L.modified(store);
    host.menu('Workspace',[
      ...L.names(store).map(n => [(n === name ? '✓ ' : '   ')+n+(n === name && mod ? '  (changed)' : '')+(store.drafts[n] && n !== name ? '  (unsaved changes kept)' : ''),() => switchTo(n)]),
      ['Save as…',() => nameDialog('Save workspace',L.uniqueName(store,'My Studio'),'Save',v => outcome(L.saveAs(store,v)))],
      ...(custom ? [[mod ? `Update "${name}" with the current layout` : `Update "${name}" (no changes)`,() => { const r = L.update(store); if (r.error) host.notice(r.error); else setStore(r.store); }],
        ['Rename…',() => nameDialog('Rename workspace',name,'Rename',v => outcome(L.rename(store,name,v)))]] : []),
      ['Duplicate',() => { const r = L.duplicate(store,name); if (r.error) host.notice(r.error); else { setStore(r.store); host.notice('Saved a copy as "'+r.name+'".'); } }],
      [`Reset "${name}" to its saved layout`,() => { setStore(L.resetCurrent(store)); host.notice('Layout reset.'); }],
      ...(custom ? [['Delete "'+name+'"…',() => host.menu('Delete "'+name+'"?',[['Delete workspace',() => { const r = L.remove(store,name); if (r.error) host.notice(r.error); else setStore(r.store); }]],'Keep it')]] : []),
      ['Export layout file…',exportLayout],
      ['Import layout file…',importLayout],
      ['Reset workspace to Studio Default',resetWorkspace]
    ]);
  }
  /* a layout file holds only the arrangement (panels, sizes, toolbar): no artwork, no assets, no account data */
  function exportLayout() {
    const body = JSON.stringify({n0iseStudioLayout:1,name:store.active,desktop:cur()},null,2);
    const a = h('a',{href:URL.createObjectURL(new Blob([body],{type:'application/json'})),download:store.active.replace(/[^\w -]+/g,'').trim().replace(/\s+/g,'-').toLowerCase()+'.n0layout.json'});
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href),4000);
    host.notice('Layout file saved. It holds only panel and toolbar positions.');
  }
  const readLayoutFile = text => {
    let j; try { j = JSON.parse(text); } catch { return {error:'That file is not valid JSON. Choose a layout file exported from Studio.'}; }
    if (!j || j.n0iseStudioLayout !== 1 || !j.desktop) return {error:'That is not a Studio layout file. Export one from Window → Workspace → Export layout file.'};
    const v = L.validate(j.desktop);
    if (v.problems.length && v.problems.every(p => p === 'not a layout' || p.startsWith('unsupported'))) return {error:'That layout file is from a version this Studio cannot read ('+v.problems[0]+').'};
    return {layout:v.layout,repaired:v.problems.length > 0};
  };
  function importLayout() {
    const input = h('input',{type:'file',accept:'.json,application/json',hidden:true});
    input.onchange = async () => {
      const f = input.files[0]; input.remove(); if (!f) return;
      if (f.size > 100*1024) { host.notice('That file is larger than 100 KB, so it is not a layout file.'); return; }
      const r = readLayoutFile(await f.text());
      if (r.error) { host.notice(r.error); return; }
      set(r.layout); host.notice(r.repaired ? 'Layout imported; some entries were repaired. Save as keeps it.' : 'Layout imported. Save as keeps it.');
    };
    document.body.append(input); input.click();
  }
  function windowMenu() {
    host.menu('Window',windowEntries());
  }
  function windowEntries() {
    const l = cur(), name = store.active+(L.modified(store) ? ' •' : '');
    return [
      ['Panels ▸',() => host.menu('Panels',[...L.IDS.map(id => [(l.hidden.includes(id) ? '   ' : '✓ ')+title(id),() => toggleShown(id)]),['Show all panels',showAll]])],
      ['Workspace: '+name+' ▸',workspaceMenu],
      ['Toolbar ▸',toolbarMenu],
      [l.locked ? 'Unlock layout' : 'Lock layout',() => lock(!l.locked)],
      ['Reset workspace',resetWorkspace]
    ];
  }
  const toggleShown = id => cur().hidden.includes(id) ? showPanel(id) : hidePanel(id);
  const showAll = () => { let l = cur(); for (const id of [...l.hidden]) l = L.show(l,id); set(l); };

  function paintButton() {
    const b = $('wsBtn'); if (!b) return;
    const mod = L.modified(store);
    b.querySelector('.wsname').textContent = store.active;
    b.querySelector('.wsdot').hidden = !mod;
    b.setAttribute('aria-label','Workspace: '+store.active+(mod ? ', has unsaved layout changes' : ''));
    b.title = 'Workspace: '+store.active+(mod ? ' (changed since saved)' : '');
  }

  /* ---------- toolbar: the tool strip, movable between canvas edges, tools reorderable and hideable ---------- */
  let tb = null;
  const toolId = el => el.dataset.tool || (el.id === 'effectTool' ? 'effect' : el.id === 'deleteTool' ? 'delete' : null);
  const toolLabel = id => { const el = tb.byId[id]; return (el.getAttribute('aria-label') || el.title || id).replace(/\s*\(.*\)$/,''); };
  const toolKey = id => (tb.byId[id].title.match(/\(([^)]+)\)\s*$/) || [])[1] || '';
  const EDGE_NAME = {top:'top',bottom:'bottom',left:'left',right:'right'};
  function toolbarReady() {
    const strip = $('tools'); tb = {strip,byId:{},natural:[]};
    for (const el of strip.querySelectorAll('.tool')) { const id = toolId(el); if (id) { tb.byId[id] = el; tb.natural.push(id); } }
    tb.grip = h('button',{type:'button',className:'tb-grip',textContent:'⋮⋮',title:'Toolbar handle: drag to another edge, or press Enter for the toolbar menu'});
    tb.grip.setAttribute('aria-label','Toolbar handle and menu'); tb.grip.setAttribute('aria-haspopup','dialog');
    tb.grip.onclick = () => { if (Date.now() >= suppress) toolbarMenu(); };
    tb.grip.onkeydown = e => {
      const edge = {ArrowLeft:'left',ArrowRight:'right',ArrowUp:'top',ArrowDown:'bottom'}[e.key];
      if (edge && !cur().locked) { e.preventDefault(); e.stopPropagation(); set(L.setToolbarEdge(cur(),edge)); }
      if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { e.preventDefault(); toolbarMenu(); }
    };
    tb.grip.oncontextmenu = e => { e.preventDefault(); toolbarMenu(); };
    startOnDrag(tb.grip,'toolbar','toolbar');
    strip.prepend(tb.grip);
    /* right-click a tool to move or hide it. Holding one on touch opens that tool's own options instead (app.js holdTool); customising lives in Tools. */
    let press = null;
    const stopPress = () => { clearTimeout(press?.timer); press = null; };
    strip.addEventListener('contextmenu',e => { const el = e.target.closest('.tool'); if (!el || el === tb.grip) return; e.preventDefault(); e.stopPropagation(); stopPress(); toolContextMenu(toolId(el),e.clientX,e.clientY); });
    strip.addEventListener('pointerdown',e => {
      stopPress();
      const el = e.target.closest('.tool'); if (e.pointerType !== 'touch' || !el || el === tb.grip) return;
      const x = e.clientX, y = e.clientY;
      press = {x,y,timer:setTimeout(() => { press = null; suppress = Date.now()+700; navigator.vibrate?.(12); if (!host.holdTool?.(toolId(el),el,e.pointerId)) toolContextMenu(toolId(el),x,y); },380)};
    });
    strip.addEventListener('pointermove',e => { if (press && Math.hypot(e.clientX-press.x,e.clientY-press.y) > 10) stopPress(); });
    for (const ev of ['pointerup','pointercancel']) strip.addEventListener(ev,stopPress);
    strip.addEventListener('click',e => { if (Date.now() < suppress && e.target.closest('.tool')) { e.preventDefault(); e.stopImmediatePropagation(); } },true);
    applyToolbar();
  }
  function applyToolbar() {
    if (!tb) return;
    const t = cur().toolbar, order = L.toolOrder(cur(),tb.natural), strip = tb.strip;
    strip.dataset.edge = t.edge; strip.classList.toggle('vertical',t.edge === 'left' || t.edge === 'right');
    strip.setAttribute('aria-orientation',t.edge === 'left' || t.edge === 'right' ? 'vertical' : 'horizontal');
    const now = [...strip.querySelectorAll('.tool')].map(toolId).join();
    if (now !== order.join()) for (const id of order) strip.append(tb.byId[id]);
    for (const id of tb.natural) tb.byId[id].classList.toggle('tb-off',t.hidden.includes(id));
  }
  /* where would the toolbar land? nearest canvas edge to the pointer; the preview is its exact box there */
  function toolbarDrop(x,y) {
    const host = tb.strip.offsetParent || $('stagebody'), s = host.getBoundingClientRect();
    if (x < s.left || x > s.right || y < s.top || y > s.bottom) return null;
    const d = {left:x-s.left,right:s.right-x,top:y-s.top,bottom:s.bottom-y};
    const edge = Object.keys(d).reduce((a,b) => d[b] < d[a] ? b : a);
    if (edge === cur().toolbar.edge) return null;
    /* dry run: put the strip on the target edge, measure it, put it back, all before the next paint, so the preview is the real result */
    const strip = tb.strip, was = [strip.dataset.edge,strip.className];
    strip.dataset.edge = edge; strip.classList.toggle('vertical',edge === 'left' || edge === 'right');
    const m = strip.getBoundingClientRect(), rect = {left:m.left,top:m.top,width:m.width,height:m.height};
    strip.dataset.edge = was[0]; strip.className = was[1];
    return {edge,rect,label:'Move toolbar to the '+edge};
  }
  const moveToolbar = edge => set(L.setToolbarEdge(cur(),edge));
  function toolContextMenu(id,x,y) {
    if (!id || !tb.byId[id]) return;
    const l = cur(), order = L.toolOrder(l,tb.natural), i = order.indexOf(id), fixed = L.TB_FIXED.includes(id) || ['add','delete'].includes(id);
    const actions = [];
    if (l.locked) actions.push(['Layout is locked. Unlock it from the Window menu.',() => windowMenu()]);
    else {
      if (!fixed) actions.push(['Hide from toolbar',() => { set(L.setToolShown(cur(),id,false)); host.notice(toolLabel(id)+' hidden. Right-click the toolbar handle, then Customize tools, to bring it back.'); }]);
      if (i > 0) actions.push(['Move earlier',() => set(L.moveTool(cur(),id,-1,tb.natural))]);
      if (i < order.length-1) actions.push(['Move later',() => set(L.moveTool(cur(),id,1,tb.natural))]);
    }
    actions.push(['Customize tools…',customizeTools],['Toolbar menu…',toolbarMenu]);
    (host.contextMenu || ((a,b,c) => host.menu('Tool',c)))(x,y,actions);
  }
  function toolbarMenu() {
    const l = cur(), at = l.toolbar.edge;
    host.menu('Toolbar',[
      ['Move toolbar ▸',() => host.menu('Move toolbar',l.locked ? [['Layout is locked. Unlock it from the Window menu.',windowMenu]] : L.TB_EDGES.map(e => [(e === at ? '✓ ' : '   ')+'Dock on the '+EDGE_NAME[e],() => moveToolbar(e)]),'Cancel')],
      ['Customize tools…',customizeTools],
      ['Restore default toolbar',() => { set(L.resetToolbar(cur())); host.notice('Toolbar restored: bottom edge, every tool shown, original order.'); }],
      ['All tools ▸',toolsMenu]
    ]);
  }
  /* every tool, hidden or not: choosing one makes it the active tool (shortcut keys keep working too) */
  function toolsMenu() {
    const hidden = cur().toolbar.hidden;
    host.menu('Tools',L.toolOrder(cur(),tb.natural).filter(id => !['add','delete'].includes(id)).map(id => [toolLabel(id)+(toolKey(id) ? '   '+toolKey(id) : '')+(hidden.includes(id) ? '   (hidden from toolbar)' : ''),() => tb.byId[id].click()]),'Close');
  }
  function customizeTools() {
    const dlg = h('dialog',{className:'modal tbdialog'}), list = h('div',{className:'tblist',role:'list'});
    const draw = (focus) => {
      list.replaceChildren();
      const order = L.toolOrder(cur(),tb.natural), hidden = cur().toolbar.hidden;
      order.forEach((id,i) => {
        const fixed = L.TB_FIXED.includes(id);
        const cb = h('input',{type:'checkbox',checked:!hidden.includes(id),disabled:fixed}); cb.setAttribute('aria-label','Show '+toolLabel(id)+' in the toolbar');
        cb.onchange = () => { set(L.setToolShown(cur(),id,cb.checked)); draw(id+':cb'); };
        const up = h('button',{type:'button',className:'softbtn',textContent:'↑',disabled:i === 0}), dn = h('button',{type:'button',className:'softbtn',textContent:'↓',disabled:i === order.length-1});
        up.setAttribute('aria-label','Move '+toolLabel(id)+' earlier'); dn.setAttribute('aria-label','Move '+toolLabel(id)+' later');
        up.dataset.k = id+':up'; dn.dataset.k = id+':down'; cb.dataset.k = id+':cb';
        up.onclick = () => { set(L.moveTool(cur(),id,-1,tb.natural)); draw(id+(i === 1 ? ':down' : ':up')); };
        dn.onclick = () => { set(L.moveTool(cur(),id,1,tb.natural)); draw(id+(i === order.length-2 ? ':up' : ':down')); };
        const row = h('label',{className:'tbrow'},cb,h('span',{textContent:toolLabel(id)+(fixed ? ' (always shown)' : '')}));
        list.append(h('div',{className:'tbitem',role:'listitem'},row,up,dn));
      });
      if (focus) [...list.querySelectorAll('[data-k]')].find(b => b.dataset.k === focus)?.focus();
    };
    const reset = h('button',{type:'button',className:'softbtn',textContent:'Restore default'}), done = h('button',{type:'button',className:'primary',textContent:'Done'});
    reset.onclick = () => { set(L.resetToolbar(cur())); draw(); reset.focus(); };
    done.onclick = () => dlg.close();
    dlg.append(h('h2',{textContent:'Customize toolbar'}),h('p',{className:'muted compact',textContent:'Hidden tools stay available from Window → Toolbar → All tools and by their shortcut keys.'}),list,h('div',{className:'modalactions'},reset,done));
    dlg.onclose = () => dlg.remove(); draw(); document.body.append(dlg); dlg.showModal();
  }

  function init(hooks) {
    host = {...host,...hooks};
    ws = $('workspace'); els.layers = $('left'); els.inspector = $('right');
    hold = h('div',{className:'dockhold'}); ws.append(hold);
    for (const e of L.EDGES) { zones[e] = h('div',{className:'zone'}); zones[e].dataset.edge = e; }
    ws.insertBefore(zones.left,$('stage')); ws.insertBefore(zones.right,$('stage').nextSibling);
    for (const el of document.querySelectorAll('.pane > .panel-handle')) el.remove();   /* resizing now belongs to the zones */
    live = h('div',{className:'sr-only',role:'status'}); live.setAttribute('aria-live','polite'); document.body.append(live);
    addGrips(); load(); render();
    $('wsBtn').onclick = workspaceMenu;
    for (const [id,pane] of [['toggleLayers','layers'],['toggleInspector','inspector']]) $(id).onclick = () => toggle(pane);
    addEventListener('storage',e => { if (e.key === KEY) { load(); structure = ''; render(); } });
  }
  return {init,customizeTools,toolbarReady,toggle,reveal,show:showPanel,hide:hidePanel,windowEntries,state:() => JSON.parse(JSON.stringify(store)),
    /* test and automation seam: same paths as the UI, no pointer needed */
    api:{readLayoutFile,moveToolbar,toolbarMenu,toolbarDrop:(x,y) => toolbarDrop(x,y),move:moveTo,setLayout:raw => { const v = L.validate(raw); set(v.layout); return v.problems; },reset:resetWorkspace,switchTo,lock,dropAt:(x,y,id) => dropAt(x,y,id),panelMenu,workspaceMenu,windowMenu,store:() => store}};
})();
