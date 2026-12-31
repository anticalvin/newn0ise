'use strict';

(async () => {
  if (document.documentElement.dataset.studioIncomplete) return;
  const $ = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const {sizes,dimensions,ratioName,validSize,create,layer,clamp,copy,history} = StudioDocument;
  const [vector,vectorHandoff,mediaProject] = await Promise.all([
    import('../src/vector-generator.js'),import('../src/vector-handoff.js'),import('./media-project.mjs')
  ]);
  const R = createStudioRender(vector), S = StudioSnap, G = StudioGraph, V = StudioVector;
  const normalize = raw => StudioDocument.normalize(raw,vector.validateDefinition);
  const vectorEdits = new Map();
  let projectEpoch = 0;
  const contextMenu = studioContextMenu($('studioContext'));
  let runtimeModule;
  try { runtimeModule = await import('./runtime.mjs'); } catch (e) {
    console.error('Studio renderer could not load',e);
  }
  const effects = runtimeModule?.effects ?? new Map();
  /* the same shape the design server reads from effect-catalog.js, so assistant commands run identically here */
  window.StudioEffectCatalog = [...effects.values()].map(d => ({id:d.id,name:d.name,family:d.family,about:d.description,params:(d.params || []).map(p => ({k:p.k,label:p.label,def:p.def,...(p.t === 'color' ? {type:'color'} : p.t === 'b' ? {type:'switch',def:p.def ? 1 : 0} : p.t === 'c' ? {type:'choice',options:p.opts || []} : {min:p.min,max:p.max})}))}));
  const mobile = matchMedia('(max-width:680px)');
  const dockCanvasTools = matchMedia('(max-width:680px), (pointer:coarse) and (min-width:681px) and (max-width:959px) and (max-height:520px) and (orientation:landscape)');
  const preset = () => 'custom';
  function screenCanvasSize() {
    const density = Math.max(1,window.devicePixelRatio || 1);
    const width = Math.round((window.screen?.width || innerWidth)*density);
    const height = Math.round((window.screen?.height || innerHeight)*density);
    return aspectCanvasSize(width,height);
  }
  const stage = $('stagebody'), stageFrame = $('stage'), board = $('artboard'), overlay = $('overlay'), canvas = $('preview'), emptyCanvas = $('canvasEmpty');
  const stack = history();
  /* A new document fills the whole workspace: its pixel size takes the aspect of #stagebody (long edge 1920). */
  function workspaceSize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return mobile.matches ? screenCanvasSize() : [1920,1080];
    const k = (mobile.matches ? 2400 : 1920)/Math.max(w,h);
    return aspectCanvasSize(Math.round(w*k),Math.round(h*k));
  }
  let doc = create(preset(),false,workspaceSize()), selection = [];
  let autoSize = false;   /* true while the document is a blank 'Fill workspace' canvas, see StudioViewport.followsStage */
  let textEdit = null, inlineText = null, launchMode = 'new', launchTicket = 0;
  let starterAbort = null, launchFramePending = false;
  let view = 'canvas', tool = 'select', rail = 'layers', sheet = 'canvas', shape = 'rectangle';
  let paintColor = '#e9e5db', constrain = true, hoverId = null;
  let dirty = false, opening = 0, revision = 0, space = false, snapping = true, angular = false, hud = null, hudKey = '';
  /* grid, guides and snap switches (StudioGrid): showing the grid and snapping to it are separate */
  let gridCfg = StudioGrid.normalize((() => { try { return JSON.parse(localStorage.getItem('n0ise.gridcfg') || 'null'); } catch { return null; } })());
  const saveGrid = () => { gridCfg = StudioGrid.normalize(gridCfg); try { localStorage.setItem('n0ise.gridcfg',JSON.stringify(gridCfg)); } catch {} };
  let pan = {x:0,y:0}, zoom = 1, fitted = true, lastDims = '', lastRenderScale = 1, frame = 0, gesture = null, pen = [], hover = null;
  let guides = [], draft = null, editAnchors = false, anchorSel = -1, toastTimer = 0, contextKey = '';
  const pointers = new Map();
  let multiTap = null;
  const DRAW_TOOLS = ['brush','eraser','pen','text','shape','line','gradient'];
  let returnToSelect = (() => { try { return localStorage.getItem('n0ise.returnToSelect') === '1'; } catch { return false; } })();
  let pickArmed = false;   /* touch: the next tap on the artboard selects instead of drawing */
  /* One policy for what happens to the tool after it has been used: it stays, unless the user asked to return to Select. */
  function afterUse(used) {
    if (returnToSelect) setTool('select');
    else drawOverlay();
  }
  let n0body = null;
  const n0react = ev => n0body?.react(ev);   /* companion reacts to what you do; it never changes the document */
  let inspectorBuilds = 0;   /* debug counter: how many times the inspector DOM was rebuilt */
  let graphLayerId = null, graphPreview = null, renderWarning = '';
  const gpu = runtimeModule?.createRuntime($('spatialCanvas'),beforeRotation => {
    const l = activeLayer();
    if (!l || beforeRotation.every((value,i) => value === l.asset.transform.rotation[i])) return;
    const before = capture();
    before.doc.layers.find(item => item.id === l.id).asset.transform.rotation = beforeRotation;
    contextKey = '';
    finish(before);
  },notice,() => schedule());
  const graph = studioGraph($('graphsvg'),{graph:visibleGraph,capture,finish,inspect:syncInspector,notice,
    effectName:id => effects.get(id)?.name ?? 'Unavailable effect',
    previewKey:() => activeLayer() && [projectEpoch,revision,activeLayer().id,doc.time].join('|'),
    preview:id => { const l=activeLayer(); return l?.chain ? previewGraphEffect(l,l.chain,id) : null; }});

  const selected = () => doc.layers.filter(l => selection.includes(l.id));
  const activeLayer = () => selected()[0] ?? null;
  function visibleGraph() {
    const l = activeLayer();
    return l?.chain ?? (l ? graphPreview : null);
  }
  function refreshGraphLayer() {
    const l = activeLayer();
    if (graphLayerId !== l?.id) {
      graphLayerId = l?.id;
      graphPreview = l ? G.create(l.type) : null;
      graph.clear(true);
    }
    $('graphTitle').textContent = l ? l.name : 'Select a layer';
    $('graphAdd').disabled = !l || !compatible(l);
    $('effectTool').classList.toggle('hidden',!l || !compatible(l) || view === 'spatial');
    $('spatialTab').hidden = !(l?.type === 'scene' && gpu?.supportedAsset(l.asset));
  }
  function compatible(l) {
    return !!gpu && selection.length === 1 && l?.visible && !l.locked && (l.type !== 'scene' || gpu.supportedAsset(l.asset));
  }
  /* a layer is on screen when it is visible and, if it is in a group, the group is visible too */
  const shown = l => l.visible && StudioDocument.parentsOf(doc.layers,l).every(g => g.visible !== false);
  const visibleSelection = () => selected().filter(l => l.visible && !l.locked);
  const dims = () => dimensions(doc);
  const round = n => Math.round(n*100)/100;
  const midpoint = (a,b) => ({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  const svg = (tag,attrs) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg',tag);
    for (const [k,v] of Object.entries(attrs)) el.setAttribute(k,v);
    overlay.append(el);
    return el;
  };

  function notice(message) {
    if (window.n0ui) { if (mobile.matches) document.querySelectorAll('#n-toasts .n-toast').forEach(t => t.remove()); return window.n0ui.toast(message, {ms:mobile.matches ? 2200 : 3200}); }
    $('toast').textContent = message;
    $('toast').classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.add('hidden'),3700);
  }

  function capture() { pro?.endTrial(); return {doc:copy(doc),selection:[...selection]}; }
  let hubTimer = 0;
  function hubAuto() {
    clearTimeout(hubTimer);
    hubTimer = setTimeout(async () => {
      try {
        const hub = await import('../src/hub.js'), bg = doc.layers.find(l => l.type === 'background'), [w,h] = StudioDocument.dimensions(doc);
        await hub.record({tool:'studio',name:doc.name,
          layers:[...doc.layers].reverse().filter(l => l.type !== 'background').map(l => ({name:l.name,kind:l.type,off:!l.visible})),
          params:{Size:w+' × '+h,Background:bg ? (bg.visible ? (bg.fill || 'studio gradient') : 'transparent') : 'none',Swatches:(doc.swatches || []).join(' ') || 'none',Layers:doc.layers.length}});
      } catch {}
    },2000);
  }
  function finish(before) {
    doc.layers = StudioDocument.repairGroups(doc.layers);
    if (!doc.layers.every(l => !l.anim?.tracks)) StudioAnim.autoKey(before.doc.layers,doc.layers,doc.time || 0);
    hubAuto();
    stack.push(before);
    window.n0wire?.changed();
    revision++;
    dirty = true;
    sync();
  }
  function change(apply) {
    const before = capture();
    apply();
    finish(before);
  }
  function restore(entry) {
    doc = entry.doc; hudKey = '';
    selection = entry.selection.filter(id => doc.layers.some(l => l.id === id));
    contextKey = '';
    pen = [];
    /* undoing a node edit keeps you in node editing as long as the same path is still selected */
    editAnchors = editAnchors && selection.length === 1 && doc.layers.find(l => l.id === selection[0])?.type === 'path';
    if (!editAnchors) anchorSel = -1;
    graph.clear();
    if (view === 'spatial' && activeLayer()?.type !== 'scene') setView('canvas');
    sync();
  }
  function traverse(direction) {
    if (gesture) return;
    if (pro?.trial) { pro.endTrial(); return; }   /* undo while a preview is open puts the artwork back */
    if (retouch?.busy) { retouch.settle().then(() => traverse(direction)); return; }
    if (retouch?.distorting) { retouch.distortDone(false); setTool('select'); return; }
    const next = stack.step(direction,capture());
    if (!next) return;
    n0react(direction === 'redo' ? 'redo' : 'undo');
    revision++;
    dirty = true;
    restore(next);
  }

  function stateButtons(selector,active,key) {
    for (const button of all(selector)) {
      const on = button.dataset[key] === active;
      button.classList.toggle('active',on);
      button.setAttribute('aria-pressed',String(on));
    }
  }

  function select(ids) {
    if (!ids.length && selection.length) n0react('deselect');
    else if (ids.length && ids.join() !== selection.join()) { const l = doc.layers.find(x => x.id === ids[0]); n0react('select', ids.length > 1 ? `${ids.length} layers selected.` : l ? `Looking at ${l.name || l.type}.` : undefined); }
    selection = ids;
    editAnchors = false;
    if (graph.selection) graph.clear();
    if (view === 'spatial' && activeLayer()?.type !== 'scene') setView('canvas');
    refreshGraphLayer();
    if (view === 'spatial') layout();
    renderLayers();
    syncInspector();
    drawOverlay();
  }

  /* a readable row name: text shows its words, shapes their kind, so nine "Text" rows stop looking identical */
  const defaultNames = new Set(['Text','Shape','Path','Layer','Image','Gradient','Vector','Line']);
  function layerLabel(l) {
    if (l.type === 'text' && (!l.name || defaultNames.has(l.name))) { const t = String(l.text || '').replace(/\s+/g,' ').trim(); if (t) return t.length > 28 ? t.slice(0,27)+'…' : t; }
    if (l.type === 'shape' && (!l.name || defaultNames.has(l.name))) { const k = l.shape || l.kind || l.form; if (k && typeof k === 'string') return k[0].toUpperCase()+k.slice(1); }
    return l.name;
  }
  function layerSwatch(l) { const c = l.type === 'text' ? l.fill : l.type === 'shape' ? (l.fill || l.stroke) : l.type === 'gradient' ? l.gradient?.start : null; return typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c) ? c : null; }
  function renameLayer(l,btn) {
    const input = document.createElement('input'); input.className = 'field layerrename'; input.value = layerLabel(l); input.maxLength = 120; input.setAttribute('aria-label','Layer name');
    const done = ok => { if (done.fin) return; done.fin = true; const v = input.value.trim(); if (ok && v && v !== layerLabel(l)) change(() => { l.name = v; }); else renderLayers(); };
    input.onkeydown = e => { if (e.key === 'Enter') done(true); else if (e.key === 'Escape') done(false); e.stopPropagation(); };
    input.onblur = () => done(true);
    btn.replaceWith(input); input.focus(); input.select();
  }
  /* layer row icons: one 24-grid stroke family, so the row reads as a set instead of mixed text glyphs */
  const ROW_ICON = {
    eye:'<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>',
    hidden:'<path d="M3 3l18 18M10.6 5.6A10 10 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3.1 3.9M6.1 7.4A16 16 0 0 0 2.5 12s3.5 6.5 9.5 6.5a9.6 9.6 0 0 0 4.3-1"/>',
    lock:'<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V7.8a3.5 3.5 0 0 1 7 0v2.7"/>',
    unlock:'<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V7.8a3.5 3.5 0 0 1 6.8-1.2"/>',
    pen:'<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="M13.5 6.5l4 4"/>'
  };
  const rowIcon = name => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ROW_ICON[name]}</svg>`;
  /* picture layers get a real 64 px thumbnail, made once per decoded image */
  const thumbCache = new WeakMap();
  function layerThumb(l) {
    if (l.type !== 'image' || !l.src) return null;
    let img; try { img = R.image(l.src).img; } catch { return null; }
    if (!img?.naturalWidth) return null;
    if (thumbCache.has(img)) return thumbCache.get(img);
    const c = document.createElement('canvas'), k = 64/Math.max(img.naturalWidth,img.naturalHeight);
    c.width = Math.max(1,Math.round(img.naturalWidth*k)); c.height = Math.max(1,Math.round(img.naturalHeight*k));
    try { c.getContext('2d').drawImage(img,0,0,c.width,c.height); const url = c.toDataURL('image/png'); thumbCache.set(img,url); return url; } catch { thumbCache.set(img,null); return null; }
  }
  /* the second line under a layer name: only what differs from a plain layer */
  function layerMeta(l) {
    const bits = [];
    if (typeof l.opacity === 'number' && l.opacity < 100) bits.push(Math.round(l.opacity)+'%');
    if (l.blend && l.blend !== 'normal' && l.blend !== 'source-over') bits.push(([...($('blend')?.options || [])].find(o => o.value === l.blend)?.text) || l.blend);
    const fx = l.chain?.nodes?.filter(n => n.type === 'effect').length || 0;
    if (fx) bits.push(fx === 1 ? '1 effect' : fx+' effects');
    if (l.mask?.kind === 'layer') {
      const link = StudioLayerFx.maskLinkInfo(doc.layers,l);
      bits.push(link.status === 'missing' ? 'mask source missing' : link.status === 'invalid' ? 'mask source unavailable' : 'mask from '+layerLabel(link.source));
    } else if (l.mask) bits.push('mask');
    return bits.join(' · ');
  }
  /* Opacity, Fill and Blend for the chosen layers sit on top of the list, where every layer editor keeps them */
  let propsBefore = null;
  function syncLayerProps() {
    const box = $('layerProps'), ls = selected().filter(l => canFade(l) && !l.locked), l = ls[0]; box.hidden = !l || rail !== 'layers'; if (!l || propsBefore) return;
    for (const [id,v] of [['lpOpacity',Math.round(l.opacity)],['lpFill',Math.round(l.fillOpacity ?? 100)]]) { $(id).value = v; $(id).nextElementSibling.textContent = v+'%'; }
    $('lpFillRow').hidden = l.type === 'adjustment';
    $('lpBlend').textContent = [...$('blend').options].find(o => o.value === l.blend)?.text || 'Normal';
  }
  for (const [id,set] of [['lpOpacity',(l,v) => { l.opacity = v; }],['lpFill',(l,v) => setFill(l,v)]]) {
    $(id).oninput = e => { propsBefore ??= capture(); const v = e.target.valueAsNumber; e.target.nextElementSibling.textContent = v+'%'; for (const l of selected()) if (canFade(l) && !l.locked) set(l,v); schedule(); };
    $(id).onchange = () => { const b = propsBefore; propsBefore = null; contextKey = ''; if (b) finish(b); };
  }
  $('lpBlend').onclick = () => document.querySelector('.blendbtn')?.click();
  function renderLayers() {
    const list = $('layerlist');
    const focused = list.contains(document.activeElement) ? document.activeElement : null;
    const scrollTop = list.scrollTop;
    list.replaceChildren();
    $('railtitle').textContent = rail[0].toUpperCase()+rail.slice(1);
    { const many = rail === 'layers' && doc.layers.filter(l => selection.includes(l.id) && l.type !== 'group').length > 1; $('mergeSel').hidden = $('groupSel').hidden = !many; }
    stateButtons('[data-rail]',rail,'rail');
    const glyphs = {scene:'◉',shape:'□',image:'▧',brush:'✎',path:'◇',text:'T',crt:'≋',gradient:'◒',procedure:'◎',video:'▶',adjustment:'◐',group:'▤'};
    function row(name,type,activate,id) {
      const box = document.createElement('div');
      box.className = 'layer';
      box.dataset.type = type;
      const button = document.createElement('button');
      button.innerHTML = '<span class="thumb" aria-hidden="true"></span><span class="layertext"></span>';
      button.querySelector('.thumb').textContent = glyphs[type] ?? '';
      button.querySelector('.layertext').textContent = name;
      button.title = name;
      button.onclick = activate;
      button.dataset.action = (id ?? name)+':select';
      box.append(button);
      list.append(box);
      return {box,button};
    }
    if (rail === 'assets') {
      row('Images','image',() => $('imageFile').click());
      for (const [title,glyph,kind] of [['3D Objects','scene','scene'],['Generative','crt','generative']]) {
        const {button} = row(title,glyph,async () => {
          const owner=doc;
          try {
            const {openShelf}=await import('./asset-shelf.mjs');
            const isCurrent=() => doc===owner && rail==='assets';
            const anchor=$('layerlist').querySelector('[data-asset-category="'+kind+'"]');
            if (!isCurrent() || !anchor) return;
            openShelf({kind,anchor,popover:StudioPopover,model:StudioDocument,proc:StudioProc,isCurrent,onError:notice,
              insert:l => { change(() => insert([l])); if (mobile.matches) { setSheet('canvas'); stage.focus({preventScroll:true}); }
                else $('layerlist').querySelector('[data-layer-id] button[data-action$=":select"]')?.focus({preventScroll:true});
                notice(l.name+' added.'); }});
          } catch { notice('Could not load the asset choices. Try again.'); }
        });
        button.classList.add('asset-trigger'); button.dataset.assetCategory=kind;
        button.setAttribute('aria-haspopup','dialog'); button.setAttribute('aria-expanded','false');
        const arrow=document.createElement('span'); arrow.className='asset-chevron'; arrow.textContent='▾'; arrow.setAttribute('aria-hidden','true');
        button.append(arrow);
      }
      row('Materials','shape',() => add('shape'));
    } else {
      if (!doc.layers.length) {
        const empty = document.createElement('p');
        empty.className = 'muted compact';
        empty.textContent = 'Add a layer or drop an image.';
        list.append(empty);
      }
      for (const l of doc.layers) {
        const heads = StudioDocument.parentsOf(doc.layers,l), head = heads[0] || null;
        if (heads.some(h => h.collapsed)) continue;   /* members of a collapsed group stay in the document but not in the list */
        const {box,button} = row(layerLabel(l),l.type,e => {
          if (e.altKey && (l.type === 'adjustment' || StudioDocument.pictureClippable(l))) { toggleAnyClip(l); return; }   /* Option-click a row or seam: clip it to the layer below, or release it */
          const toggle = e.shiftKey || e.metaKey || e.ctrlKey;
          select(toggle ? toggleId(selection,l.id) : [l.id]);
        },l.id);
        box.dataset.layerId = l.id;
        if (head) { box.classList.add('in-group'); box.style.setProperty('--depth',Math.min(6,heads.length)); }
        if (l.type === 'adjustment' && l.clip) {
          const st = StudioDocument.clipState(doc.layers,l,doc.time ?? 0), t = doc.layers.find(x => x.id === l.clip);
          box.classList.add('clipped'); box.dataset.clip = st;
          button.querySelector('.layertext').textContent = l.name+'  ·  '+(st === 'missing' ? 'clip target deleted' : 'clipped to '+t.name+(st === 'hidden' ? ' (hidden)' : ''));
          button.title = button.querySelector('.layertext').textContent;
        }
        if (l.pictureClip) {
          const st = StudioDocument.pictureClipState(doc.layers,l,doc.time ?? 0), target = doc.layers.find(x => x.id === l.pictureClip);
          box.classList.add('clipped','picture-clipped'); box.dataset.clip = st;
          const arrow = Object.assign(document.createElement('span'),{className:'picture-clip-arrow',textContent:'↳',title:st === 'missing' ? 'Clipping base unavailable' : 'Clipped to '+target.name});
          arrow.setAttribute('aria-hidden','true'); button.prepend(arrow);
          button.title += st === 'missing' ? ' · clipping base unavailable' : ' · clipped to '+target.name+(st === 'hidden' ? ' (hidden)' : '');
        }
        { const sel = doc.layers.find(x => selection.length === 1 && x.id === selection[0]); if ((sel?.clip || sel?.pictureClip) === l.id) box.classList.add('clip-target'); }
        if (l.type === 'group') {
          const n = StudioDocument.familyOf(doc.layers,[l.id]).size-1, tw = button.querySelector('.thumb');
          tw.textContent = l.collapsed ? '▸' : '▾'; tw.classList.add('group-toggle'); tw.setAttribute('role','button'); tw.title = (l.collapsed ? 'Expand ' : 'Collapse ')+l.name; tw.setAttribute('aria-expanded',String(!l.collapsed)); tw.tabIndex = 0;
          button.querySelector('.layertext').textContent = l.name+'  ·  '+n;
          tw.onclick = e => { e.stopPropagation(); l.collapsed = !l.collapsed; dirty = true; renderLayers(); };
        }
        const grip = document.createElement('button');
        grip.className = 'layer-grip';
        grip.dataset.layerGrip = l.id;
        grip.dataset.action = l.id+':reorder';
        grip.textContent = '⠿';
        grip.title = `Reorder ${l.name} · drag or use ↑ ↓`;
        grip.setAttribute('aria-label',`Reorder ${l.name}`);
        grip.onkeydown = e => {
          if (!['ArrowUp','ArrowDown'].includes(e.key)) return;
          e.preventDefault();
          e.stopPropagation();
          if (!selection.includes(l.id)) select([l.id]);
          reorder(e.key === 'ArrowUp' ? -1 : 1);
        };
        box.insertBefore(grip,button);
        const active = selection.includes(l.id);
        box.classList.toggle('active',active);
        box.classList.toggle('hidden-layer',!shown(l) && l.type !== 'group' || !l.visible);
        button.setAttribute('aria-pressed',String(active));
        const eye = document.createElement('button');
        eye.className = 'eye';
        eye.innerHTML = rowIcon(l.visible ? 'eye' : 'hidden');
        eye.title = `${l.visible ? 'Hide' : 'Show'} ${l.name}`;
        eye.setAttribute('aria-label',eye.title);
        eye.dataset.action = l.id+':visibility';
        eye.onclick = () => change(() => { l.visible = !l.visible; });
        const lock = document.createElement('button');
        lock.className = 'eye layer-lock';
        lock.innerHTML = rowIcon(l.locked ? 'lock' : 'unlock'); lock.classList.toggle('on',!!l.locked);
        lock.title = `${l.locked ? 'Unlock' : 'Lock'} ${l.name}`;
        lock.setAttribute('aria-label',lock.title);
        lock.setAttribute('aria-pressed',String(l.locked));
        lock.dataset.action = l.id+':lock';
        lock.onclick = () => change(() => { l.locked = !l.locked; });
        const ren = document.createElement('button');
        ren.className = 'eye layer-rename'; ren.innerHTML = rowIcon('pen'); ren.title = 'Rename '+layerLabel(l); ren.setAttribute('aria-label',ren.title);
        ren.dataset.action = l.id+':rename';
        ren.onclick = () => renameLayer(l,button);
        button.ondblclick = () => renameLayer(l,button);
        { const sw = layerSwatch(l); if (sw) { const t = button.querySelector('.thumb'); t.style.background = sw; t.classList.add('swatched'); } }
        { const url = layerThumb(l); if (url) { const t = button.querySelector('.thumb'); t.textContent = ''; t.style.backgroundImage = `url("${url}")`; t.classList.add('pictured'); } }
        { const meta = l.type === 'group' ? '' : layerMeta(l); if (meta) { const m = document.createElement('small'); m.className = 'layermeta'; m.textContent = meta; button.querySelector('.layertext').append(m); if (l.mask?.kind === 'layer') button.title += ' · '+meta; } }
        box.append(ren,lock,eye);
        /* An actual boundary between the selected picture and its next row.
           Tap it on touch, or Option-click it on desktop, like Photoshop. */
        const below = StudioDocument.pictureClipBelow(doc.layers,l);
        if (active && selection.length === 1 && !l.locked && StudioDocument.pictureClippable(l) && (l.pictureClip || below)) {
          const seam = document.createElement('button'); seam.type = 'button'; seam.className = 'picture-clip-boundary';
          seam.dataset.action = l.id+':picture-clip'; seam.setAttribute('aria-label',l.pictureClip ? 'Release clipping mask' : 'Clip to '+below.name);
          seam.setAttribute('aria-pressed',String(!!l.pictureClip)); seam.textContent = l.pictureClip ? '↳  Release clip' : '↳  Clip to '+below.name;
          seam.title = seam.getAttribute('aria-label')+' · Option-click between layers (tap on touch)';
          seam.onclick = e => { e.preventDefault(); e.stopPropagation(); togglePictureClip(l); };
          list.append(seam);
        }
      }
    }
    // A passive list refresh (e.g. project/font readiness) must not orphan an open picker's trigger.
    const shelf=StudioPopover.current;
    if (shelf?.el.classList.contains('asset-shelf') && !shelf.anchor?.isConnected) {
      const replacement=list.querySelector('[data-asset-category="'+shelf.anchor.dataset.assetCategory+'"]');
      if (replacement) shelf.anchorTo(replacement);
      else shelf.close();
    }
    list.scrollTop = scrollTop;
    syncLayerProps();
    if (focused) [...list.querySelectorAll('button')].find(b => b.dataset.action === focused.dataset.action)?.focus({preventScroll:true});
    $('removeLayer').disabled = !selection.length;
    $('deleteTool').disabled = !selection.length;
    $('moveUp').disabled = !canReorder(-1);
    $('moveDown').disabled = !canReorder(1);
  }

  studioLayerDrag($('layerlist'),(id,beforeId,toBin) => {
    const picked = selection.includes(id) ? selection : [id];
    const moving = [...StudioDocument.familyOf(doc.layers,picked)];
    if (toBin) { deleteLayers(picked); return; }
    const kept = doc.layers.filter(l => !moving.includes(l.id));
    const original = doc.layers;
    const target = original.findIndex(l => l.id === beforeId);
    const index = target === -1 ? kept.length : original.slice(0,target).filter(l => !moving.includes(l.id)).length;
    kept.splice(index,0,...original.filter(l => moving.includes(l.id)));
    /* dropping above a member joins that group, for layers and for whole groups; dropping anywhere else leaves it */
    if (moving.includes(beforeId)) return;   /* a group cannot go inside itself */
    const into = original[target]?.group || null, bare = original.filter(l => picked.includes(l.id) && !picked.includes(l.group));
    const regroup = bare.some(l => (l.group || null) !== into);
    if (kept.every((l,i) => l === original[i]) && !regroup) return;
    change(() => { for (const l of bare) { if (into) l.group = into; else delete l.group; } doc.layers = kept; selection = [...picked]; });
  },$('layerBin'));

  function canReorder(direction) {
    return doc.layers.some((l,i) => selection.includes(l.id) && doc.layers[i+direction] &&
      !selection.includes(doc.layers[i+direction].id));
  }
  function reorder(direction) {
    if (!canReorder(direction)) return;
    change(() => {
      const layers = doc.layers;
      const start = direction < 0 ? 1 : layers.length-2;
      for (let i=start; i>=0 && i<layers.length; i-=direction) {
        const target = i+direction;
        if (layers[target] && selection.includes(layers[i].id) && !selection.includes(layers[target].id)) {
          [layers[i],layers[target]] = [layers[target],layers[i]];
        }
      }
    });
  }
  /* the one deletion command: toolbar, Delete and Backspace, the layer bin, the context menu and the API all end up here. Locked layers are kept, one undo step restores everything. */
  function deleteLayers(ids = selection) {
    const withMembers = StudioDocument.familyOf(doc.layers,ids);
    const wanted = doc.layers.filter(l => withMembers.has(l.id));
    if (!wanted.length) return 0;
    n0react('delete');
    const removable = wanted.filter(l => !l.locked).map(l => l.id);
    if (!removable.length) { notice(wanted.length > 1 ? 'Those layers are locked. Unlock them before deleting.' : 'Unlock the layer before deleting it.'); return 0; }
    change(() => {
      doc.layers = doc.layers.filter(l => !removable.includes(l.id));
      selection = selection.filter(id => !removable.includes(id));
    });
    if (removable.length < wanted.length) notice((wanted.length-removable.length)+' locked layer'+(wanted.length-removable.length > 1 ? 's were' : ' was')+' kept.');
    return removable.length;
  }
  function remove() { deleteLayers(selection); }

  /* All colour commands use the same selection and history paths as ordinary edits. */
  function colourSelect(sourceId,tolerance = 0) {
    const ids = StudioDocument.matchingFill(doc.layers,sourceId,tolerance);
    if (!ids.length) { notice('Choose a visible, unlocked layer with a solid fill.'); return; }
    finishNudge(); setTool('select'); select(ids);
    notice(ids.length+' layer'+(ids.length === 1 ? '' : 's')+' selected.');
  }
  function similarFill(sourceId) {
    const raw = window.prompt('Colour tolerance (0–255 difference per RGB channel). 0 = exact match.','24');
    if (raw === null) return;
    const tolerance = Number(raw);
    if (!raw.trim() || !Number.isFinite(tolerance) || tolerance < 0 || tolerance > 255) {
      notice('Enter a tolerance from 0 to 255.'); return;
    }
    colourSelect(sourceId,tolerance);
  }
  function invertSelection() {
    if (psel && (tool === 'marquee' || tool === 'wand')) { pselInvert(); return; }
    finishNudge(); setTool('select'); select(StudioDocument.inverseSelection(doc.layers,selection));
  }
  function removeFill(sourceId) {
    const ids = StudioDocument.matchingFill(doc.layers,sourceId);
    if (!ids.length) return;
    finishNudge(); setTool('select'); select(ids);
    const count = deleteLayers(ids);
    if (count) notice(count+' matching layer'+(count === 1 ? '' : 's')+' removed. Undo to restore.');
  }
  function isolateFill(sourceId) {
    const ids = StudioDocument.matchingFill(doc.layers,sourceId);
    if (!ids.length) return;
    const keep = new Set(ids);
    const others = StudioDocument.selectableLayers(doc.layers).filter(l => !keep.has(l.id));
    finishNudge(); setTool('select');
    if (others.length) change(() => {
      for (const l of others) l.visible = false;
      selection = ids; editAnchors = false; anchorSel = -1; contextKey = '';
    });
    select(ids);
    notice(others.length ? 'Other editable layers hidden. Undo to restore visibility.' : 'Matching fill already isolated among editable layers.');
  }
  function toggleId(ids,id) { return ids.includes(id) ? ids.filter(x => x !== id) : [...ids,id]; }

  function insert(layers) {
    graph.clear();
    doc.layers.unshift(...layers);
    n0react('layer');
    selection = layers.map(l => l.id);
    rail = 'layers';
    editAnchors = false;
  }
  /* options for each tool, remembered between sessions (shown in the palette above the tool) */
  const toolOpts = {pickSize:1,pickSource:'all',brushSize:12,smooth:58,taper:55,eraserSize:40,lineWidth:6,shapeStroke:0,penWidth:4,textFont:'sans-serif',textSize:0,gradKind:'linear',cropAspect:0,shapeAspect:0,selShape:'rect',selMode:'replace',wandDo:'select',wandTol:24,wandContig:1,rtMode:'paint',rtSize:60,rtFlow:100,rtHard:60,rtRange:'mid',rtReverse:0};
  try { Object.assign(toolOpts,JSON.parse(localStorage.getItem('n0ise.toolopts') || '{}')); } catch {}
  const saveOpts = () => { try { localStorage.setItem('n0ise.toolopts',JSON.stringify(toolOpts)); } catch {} };
  function build(type,props = {}) {
    const [w,h] = dims();
    const size = Math.min(w,h)*.24;
    const defaults = {
      shape:{shape,width:size,height:size,fill:paintColor,stroke:paintColor,strokeWidth:toolOpts.shapeStroke},
      text:{text:'Type here',font:toolOpts.textFont,fontSize:toolOpts.textSize || Math.round(size*.38),fill:paintColor},
      path:{points:[],closed:false,fill:paintColor,stroke:paintColor,strokeWidth:toolOpts.penWidth},
      brush:{points:[],stroke:paintColor,strokeWidth:toolOpts.brushSize},
      adjustment:{adj:{kind:'look'},look:StudioLooks.blank()},
      background:{fill:'#151617'},
      gradient:{gradient:{kind:'linear',radialMode:'center',from:[-w/2,0],to:[w/2,0],start:paintColor,end:'#101112'}}
    };
    return layer(type,{...defaults[type],...props});
  }
  function add(type,props) { change(() => insert([build(type,props)])); }
  function addScene() {
    change(() => insert([StudioDocument.sceneLayer()]));
  }

  function inInspector(input,value) {
    if (document.activeElement !== input) input.value = value;
  }

  /* ---- colour: HEX + RGB entry, recent colours, swatches saved with the project ---- */
  const hexOf = v => { const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(v).trim()); if (!m) return null; let h = m[1].toLowerCase(); if (h.length === 3) h = [...h].map(c => c+c).join(''); return '#'+h; };
  const recentColors = () => { try { return JSON.parse(localStorage.getItem('n0ise.recentColors') || '[]').filter(hexOf).slice(0,8); } catch { return []; } };
  function rememberColor(c) { const h = hexOf(c); if (!h) return; try { localStorage.setItem('n0ise.recentColors',JSON.stringify([h,...recentColors().filter(x => x !== h)].slice(0,8))); } catch {} }
  function setPaint(c) {
    const h = hexOf(c); if (!h) return;
    paintColor = h; rememberColor(h);
    const picker = document.querySelector('[data-tool="picker"]');
    if (picker) { picker.style.setProperty('--paint-color',h); picker.title = `Eyedropper · current ${h}`; }
  }
  /* colour fields live in the inspector; the instrument itself is one anchored popover that follows the selection (no layout shift) */
  const colourControls = new Map();   /* title -> control, rebuilt with the inspector */
  let cpop = null;                    /* {pop, chroma, ctl} while the instrument is open */
  /* the colour library is the shared n0ise Library (ui/library.js): colours saved here show up in Effects, 3D and the Library page */
  const sharedLib = () => { try { return window.n0Library && localStorage.getItem('n0ise.library.v1') === '1' ? window.n0Library : null; } catch { return null; } };
  const libraryColours = () => { const L = sharedLib(); if (L) return L.colours().filter(hexOf).slice(0,64); try { return JSON.parse(localStorage.getItem('n0ise.libraryColours') || '[]').filter(hexOf).slice(0,64); } catch { return []; } };
  function setLibrary(c,on) {
    const h = hexOf(c); if (!h) return;
    const L = sharedLib(); if (L) { L.setColour(h,on).catch(() => notice('Could not save to the Library. Free some browser storage.')); return; }
    const next = on ? [...new Set([...libraryColours(),h])].slice(0,64) : libraryColours().filter(x => x !== h);
    try { localStorage.setItem('n0ise.libraryColours',JSON.stringify(next)); } catch { notice('Could not save to the library. Free some browser storage.'); }
  }
  const usedColours = () => {
    const out = new Set(), add = c => { const h = hexOf(c); if (h) out.add(h); };
    for (const l of doc.layers) { add(l.fill); add(l.stroke); add(l.gradient?.start); add(l.gradient?.end); for (const s of l.gradient?.stops || []) add(s.color); }
    return [...out].slice(0,16);
  };
  const docBackground = () => hexOf(doc.layers.find(l => l.type === 'background' && l.visible && l.opacity)?.fill) || '#151617';
  function colourCfg(ctl) {
    let before = null;
    return {
      value:ctl.current(),
      onBegin() { before = ctl.direct ? null : capture(); },
      onPreview(c) { ctl.apply(c); if (!ctl.direct) schedule(); },
      onCommit(c) { if (before) finish(before); before = null; rememberColor(c); ctl.paintBar(); n0react('colour', `Ooh, ${String(c).toLowerCase()}.`); },
      onPaint:c => ctl.showChip(c),
      saved:() => doc.swatches || [], library:libraryColours, onLibrary:setLibrary, recent:recentColors, photo:photoColours, used:usedColours, background:docBackground,
      onSave:c => ctl.saveSwatch(c),
      onRemove:c => { change(() => { doc.swatches = (doc.swatches || []).filter(x => x !== c); }); ctl.paintBar(); },
      pick:() => { closeColour(); setTool('picker'); notice('Click the canvas to pick a colour.'); }
    };
  }
  function closeColour(restore) { if (cpop && StudioPopover.current === cpop.pop) cpop.pop.close(restore); cpop = null; }
  function openColour(ctl) {
    if (cpop?.ctl.title === ctl.title && StudioPopover.current === cpop.pop) { closeColour(true); return; }
    closeShapePalette(false);
    const chroma = StudioChroma.mount(colourCfg(ctl));
    const pop = StudioPopover.open({anchor:ctl.chip,label:ctl.title+' colour instrument',className:'colour-pop',onClose:() => { chroma.commit(); cpop = null; }});
    pop.body.append(chroma.el); pop.place();
    cpop = {pop,chroma,ctl};
  }
  /* after the inspector is rebuilt for another layer, the open instrument re-aims at the same field there, or closes if there is none */
  function retargetColour() {
    if (!cpop) return;
    const ctl = colourControls.get(cpop.ctl.title);
    if (!ctl || !ctl.chip.isConnected) { closeColour(); return; }
    cpop.ctl = ctl; cpop.pop.anchorTo(ctl.chip); cpop.chroma.bind(colourCfg(ctl));
  }
  function colourControl(title,value,apply,direct) {
    const box = document.createElement('div');
    box.className = 'colourfield';
    const head = document.createElement('span'); head.className = 'fieldlabel'; head.textContent = title;
    const row = document.createElement('div'); row.className = 'chiprow';
    const chip = document.createElement('button'); chip.type = 'button'; chip.className = 'cchip'; chip.title = 'Open the colour instrument'; chip.setAttribute('aria-label',title+', open colour instrument'); chip.setAttribute('aria-haspopup','dialog');
    const hex = document.createElement('input'); hex.type = 'text'; hex.className = 'field hex'; hex.maxLength = 7; hex.spellcheck = false; hex.setAttribute('aria-label',title+' hex');
    const save = action('＋',() => {}); save.classList.add('chipsave'); save.title = 'Save to project swatches'; save.setAttribute('aria-label','Save '+title+' to project swatches');
    row.append(chip,hex,save);
    const bar = document.createElement('div'); bar.className = 'swatchbar'; bar.setAttribute('role','group'); bar.setAttribute('aria-label','Swatches');
    let current = hexOf(value) || '#000000';
    const showChip = c => { current = c; chip.style.setProperty('--c',c); if (document.activeElement !== hex) hex.value = c; };
    const ctl = {title,chip,direct,apply,current:() => current,showChip,paintBar,saveSwatch};
    /* a one-off change from a swatch or the hex field: one undo step, and the open instrument follows */
    function commitColour(c) {
      const before = direct ? null : capture();
      apply(c); if (before) { finish(before); } else schedule();
      rememberColor(c); showChip(c); paintBar();
      if (cpop?.ctl === ctl) cpop.chroma.set(c);
    }
    function saveSwatch(c) { if ((doc.swatches || []).includes(c)) { notice('Already in swatches'); return; } change(() => { (doc.swatches ||= []).push(c); }); paintBar(); }
    function paintBar() {
      bar.replaceChildren();
      const dot = (c,label) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'swatch'; b.style.setProperty('--c',c); b.title = label+' '+c; b.setAttribute('aria-label',label+' '+c); b.onclick = () => commitColour(c); return b; };
      for (const c of recentColors().slice(0,5)) bar.append(dot(c,'Recent'));
      const lib = libraryColours(); if (lib.length) { const sep = document.createElement('i'); sep.className = 'sep'; bar.append(sep); for (const c of lib.slice(0,6)) bar.append(dot(c,'Library')); }
      const saved = doc.swatches || [];
      if (saved.length) { const sep = document.createElement('i'); sep.className = 'sep'; bar.append(sep); for (const c of saved.slice(0,12)) bar.append(dot(c,'Swatch')); }
    }
    chip.onclick = () => openColour(ctl);
    chip.setAttribute('aria-expanded',String(cpop?.ctl.title === title));
    hex.onchange = () => { const h = hexOf(hex.value); if (h) commitColour(h); else showChip(current); };
    hex.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const h = hexOf(hex.value); if (h) commitColour(h); else showChip(current); hex.blur(); } };
    hex.oninput = () => { const v = hex.value.trim(); if (/^#?[0-9a-f]{6}$/i.test(v)) { const h = hexOf(v); if (h && h !== current) { chip.style.setProperty('--c',h); current = h; apply(h); schedule(); } } };
    save.onclick = () => saveSwatch(current);
    showChip(current); paintBar();
    colourControls.set(title,ctl);
    box.append(head,row,bar);
    return box;
  }
  function paintPanel() {
    const panel = document.createElement('div');
    panel.className = 'paintpanel';
    /* a live colour square above the paint colour: fine-tune without opening the instrument */
    let inline = null;
    const control = colourControl('Paint colour',paintColor,c => { setPaint(c); inline?.set(c); },true);
    inline = StudioChroma.mount({value:paintColor,
      onPreview:c => { setPaint(c); colourControls.get('Paint colour')?.showChip(c); },
      onCommit:c => { rememberColor(c); colourControls.get('Paint colour')?.paintBar(); n0react('colour',`Ooh, ${String(c).toLowerCase()}.`); },
      saved:() => [],recent:() => [],used:() => [],photo:() => [],pick:() => {}});
    inline.el.classList.add('chroma-inline');
    panel.append(inline.el,control);
    return panel;
  }
  /* ---- layer styles and masks (model: layerfx.js, drawing: render.js). Sliders preview live and one drag is one undo step. ---- */
  const FX_FIELDS = {shadow:[['color','Colour','color'],['opacity','Opacity','range',0,100],['x','Offset X','range',-100,100],['y','Offset Y','range',-100,100],['blur','Blur','range',0,100]],
    glow:[['color','Colour','color'],['opacity','Opacity','range',0,100],['blur','Size','range',0,100]],
    stroke:[['color','Colour','color'],['opacity','Opacity','range',0,100],['width','Width','range',0,40]],
    overlay:[['color','Colour','color'],['opacity','Opacity','range',0,100]]};
  const maskSourceChoices = l => doc.layers.filter(x => !StudioLayerFx.maskRefusal(doc.layers,l,x.id));
  const maskLayerName = l => layerLabel(l)+' · '+(StudioDocument.labels[l.type] || l.type)+' · '+(doc.layers.indexOf(l)+1)+(l.visible === false ? ' (hidden)' : '');
  const maskSourceTip = 'Reads the source pixels before layer opacity, visibility, masks and styles. Hide the source in Layers to show only the cutout.';
  function fxControls(l) {
    const F = StudioLayerFx, out = [];
    const sect = n => { n.dataset.sect = 'effects'; return n; };
    const head = (text) => sect(Object.assign(document.createElement('span'),{className:'fieldlabel fxhead',textContent:text}));
    out.push(head('Layer styles'));
    const chips = document.createElement('div'); chips.className = 'chips'; sect(chips);
    for (const kind of F.KEYS) {
      const on = !!l.style?.[kind], b = action(F.LABEL[kind],() => { contextKey = ''; change(() => { const next = F.setEffect(l.style,kind,!on); if (next) l.style = next; else delete l.style; }); });
      b.setAttribute('aria-pressed',String(on)); b.classList.add('fxchip'); b.classList.toggle('on',on); chips.append(b);
    }
    out.push(chips);
    for (const kind of F.KEYS) {
      if (!l.style?.[kind]) continue;
      const box = document.createElement('div'); box.className = 'fxbox'; sect(box);
      box.append(Object.assign(document.createElement('span'),{className:'muted compact',textContent:F.LABEL[kind]}));
      for (const [key,title,type,min,max] of FX_FIELDS[kind]) {
        const name = F.LABEL[kind]+' '+title.toLowerCase();
        box.append(field(name,type,l.style[kind][key],v => { l.style = F.setParam(l.style,kind,key,v); },type === 'range' ? {min,max} : {}));
      }
      out.push(box);
    }
    out.push(head('Mask'));
    const mk = document.createElement('div'); mk.className = 'chips'; sect(mk);
    const [w,h] = dims(), cur = l.mask?.kind || 'none';
    const setMask = m => { contextKey = ''; change(() => { if (m) l.mask = m; else delete l.mask; }); };
    for (const [kind,label] of [['none','None'],['rect','Rectangle'],['ellipse','Ellipse'],['gradient','Fade'],['layer','From layer']]) {
      const b = action(label,() => {
        if (kind === 'none') setMask(null);
        else if (kind === 'layer') { const choices = maskSourceChoices(l); if (!choices.length) { notice('Add another picture layer to use as a mask.'); return; } menu('Choose mask source for '+l.name, choices.map(other => [maskLayerName(other),() => { const why = F.maskRefusal(doc.layers,l,other.id); if (why) { notice(why); return; } setMask({kind:'layer',ref:other.id,channel:'alpha',invert:false}); }]),'Cancel'); }
        else setMask(F.newMask(kind,w,h));
      });
      b.setAttribute('aria-pressed',String(cur === kind)); b.classList.add('fxchip'); b.classList.toggle('on',cur === kind); mk.append(b);
    }
    out.push(mk);
    const m = l.mask;
    if (m) {
      const box = document.createElement('div'); box.className = 'fxbox'; sect(box);
      const num = (title,get,set,min,max) => field(title,'number',Math.round(get()),v => set(v),{min,max});
      box.append(field('Invert mask','select',m.invert ? '1' : '0',v => { m.invert = v === '1'; },{choices:[['0','Show inside'],['1','Show outside']]}));
      if (m.kind === 'rect' || m.kind === 'ellipse') {
        box.append(num('Mask X',() => m.x,v => { m.x = v; },-16384,16384),num('Mask Y',() => m.y,v => { m.y = v; },-16384,16384),
          num('Mask width',() => m.w,v => { m.w = v; },1,16384),num('Mask height',() => m.h,v => { m.h = v; },1,16384),
          field('Mask feather','range',m.feather,v => { m.feather = v; },{min:0,max:Math.round(Math.min(w,h)/4)}));
      } else if (m.kind === 'gradient') {
        box.append(num('Fade start X',() => m.from[0],v => { m.from[0] = v; },-16384,16384),num('Fade start Y',() => m.from[1],v => { m.from[1] = v; },-16384,16384),
          num('Fade end X',() => m.to[0],v => { m.to[0] = v; },-16384,16384),num('Fade end Y',() => m.to[1],v => { m.to[1] = v; },-16384,16384));
      } else if (m.kind === 'layer') {
        const why = F.maskRefusal(doc.layers,l,m.ref), choices = maskSourceChoices(l).map(x => [x.id,maskLayerName(x)]);
        if (why) { choices.unshift([m.ref,'Unavailable source · '+(doc.layers.find(x => x.id === m.ref)?.name || 'missing')]); box.append(Object.assign(document.createElement('p'),{className:'muted compact',textContent:why+' Choose another source or remove the mask.'})); }
        box.append(field('Mask layer','select',m.ref,v => { const refusal = F.maskRefusal(doc.layers,l,v); if (refusal) { notice(refusal); return; } m.ref = v; },{choices}),
          field('Mask reads','select',m.channel,v => { m.channel = v; },{choices:[['alpha','Alpha (coverage)'],['luma','Brightness']]}),
          Object.assign(document.createElement('p'),{className:'muted compact',textContent:maskSourceTip}));
      }
      out.push(box);
    }
    return out;
  }
  /* multi-stop gradient: a live bar, one row per stop (colour, position, remove), add and reverse. Every edit keeps start/end in step so older readers still work. */
  /* a freeform fill starts from the colours the gradient already had */
  function freePoints(l) { const s = StudioColourKit.stopsOf(l.gradient), at = t => { const i = Math.min(s.length-1,Math.round(t*(s.length-1))); return s[i].color; }; return [{x:.12,y:.14,color:at(0)},{x:.88,y:.2,color:s.length > 2 ? at(.5) : mixHex(at(0),at(1))},{x:.2,y:.86,color:at(1)},{x:.86,y:.84,color:at(.7)}]; }
  const mixHex = (a,b) => '#'+[1,3,5].map(i => Math.round((parseInt(a.slice(i,i+2),16)+parseInt(b.slice(i,i+2),16))/2).toString(16).padStart(2,'0')).join('');
  function freeEditor(l) {
    const box = document.createElement('div'), pts = l.gradient.points || []; box.className = 'gradedit'; box.append(Object.assign(document.createElement('p'),{className:'muted compact',textContent:'Drag the dots on the artboard. Colours flow between them.'}));
    pts.forEach((q,i) => { const row = document.createElement('div'); row.className = 'gradstop'; const size = document.createElement('input'), wrap = document.createElement('label'); size.type = 'range'; size.min = 40; size.max = 250; size.value = Math.round((q.size || 1)*100); size.setAttribute('aria-label','Reach of colour '+(i+1)); let was = null; size.oninput = () => { was ||= capture(); l.gradient.points[i].size = size.value/100; renderComposition(); }; size.onchange = () => { if (was) finish(was); was = null; }; wrap.className = 'gradpos'; wrap.append(Object.assign(document.createElement('span'),{className:'fieldlabel',textContent:'Reach'}),size);
      row.append(colourControl('Colour '+(i+1),q.color,v => { l.gradient.points[i].color = v; }),wrap); if (pts.length > 2) { const x = action('Remove',() => change(() => { l.gradient.points.splice(i,1); contextKey = ''; })); x.setAttribute('aria-label','Remove colour '+(i+1)); row.append(x); } box.append(row); });
    if (pts.length < 16) box.append(action('＋ Add a colour',() => change(() => { const c = pts.at(-1); l.gradient.points.push({x:clamp(1-c.x+.08,.08,.92),y:clamp(.5+(c.x-.5)*.6,.08,.92),color:pts[0].color}); contextKey = ''; }))); return box;
  }
  function gradientEditor(l) {
    const K = StudioColourKit, box = document.createElement('div');
    box.className = 'gradedit';
    const stops = () => K.stopsOf(l.gradient);
    const write = list => { const s = K.normalizeStops(list); l.gradient.stops = s; l.gradient.start = s[0].color; l.gradient.end = s[s.length-1].color; };
    const bar = document.createElement('div'); bar.className = 'gradbar'; bar.setAttribute('role','img'); bar.setAttribute('aria-label','Gradient preview');
    bar.style.background = K.css(stops());
    box.append(bar);
    stops().forEach((s,i) => {
      const row = document.createElement('div'); row.className = 'gradstop';
      const colour = colourControl('Stop '+(i+1),s.color,v => { const next = stops(); next[i] = {...next[i],color:v}; write(next); bar.style.background = K.css(stops()); });
      const pos = document.createElement('input'); pos.type = 'number'; pos.className = 'field'; pos.min = 0; pos.max = 100; pos.step = 1; pos.value = Math.round(s.at*100);
      pos.setAttribute('aria-label','Stop '+(i+1)+' position, percent'); const posWrap = document.createElement('label'); posWrap.className = 'gradpos'; const posTxt = document.createElement('span'); posTxt.className = 'fieldlabel'; posTxt.textContent = 'Position %'; posWrap.append(posTxt,pos);
      pos.onchange = () => { const v = pos.valueAsNumber; if (!Number.isFinite(v)) { pos.value = Math.round(s.at*100); return; } contextKey = ''; change(() => { const next = stops(); next[i] = {...next[i],at:clamp(v,0,100)/100}; write(next); }); };
      const rm = action('−',() => { contextKey = ''; change(() => write(K.removeStop(stops(),i))); });
      rm.title = 'Remove stop'; rm.setAttribute('aria-label','Remove stop '+(i+1)); rm.disabled = stops().length <= 2; rm.classList.add('gradrm');
      row.append(colour,posWrap,rm);
      box.append(row);
    });
    const tools = document.createElement('div'); tools.className = 'gradtools';
    const add = action('Add stop',() => { contextKey = ''; change(() => {
      const s = stops(); let at = .5, gap = 0;
      for (let i = 1; i < s.length; i++) if (s[i].at-s[i-1].at > gap) { gap = s[i].at-s[i-1].at; at = (s[i].at+s[i-1].at)/2; }
      write(K.addStop(s,at));
    }); });
    add.disabled = stops().length >= 16;
    tools.append(add,action('Reverse',() => { contextKey = ''; change(() => write(K.reverseStops(stops()))); }));
    box.append(tools);
    return box;
  }
  function field(title,type,value,apply,options = {}) {
    if (type === 'color') return colourControl(title,value,apply);
    const wrapper = document.createElement('label');
    const label = document.createElement('span');
    label.className = 'fieldlabel';
    label.textContent = title;
    const input = document.createElement(type === 'select' || type === 'textarea' ? type : 'input');
    if (input.tagName === 'INPUT') input.type = type;
    input.className = type === 'range' ? 'slider' : 'field';
    if (options.choices) for (const [key,name] of options.choices) input.add(new Option(name,key));
    if (options.min !== undefined) input.min = options.min;
    if (options.max !== undefined) input.max = options.max;
    if (options.maxLength) input.maxLength = options.maxLength;
    if (type === 'textarea') input.rows = 2;
    input.value = value;
    /* sliders preview while you drag: every input event applies the value and redraws, and the whole drag is one undo step on release */
    let live = null;
    if (type === 'range') {
      input.addEventListener('input',() => {
        const v = input.valueAsNumber; if (!Number.isFinite(v)) return;
        if (!live) live = {before:capture()};
        apply(clamp(v,options.min ?? -1e6,options.max ?? 1e6));
        live.moved = true; schedule();
        const out = wrapper.querySelector('.slidervalue'); if (out) out.textContent = String(Math.round(v*100)/100);
      });
    }
    input.onchange = () => {
      const next = ['number','range'].includes(type) ? input.valueAsNumber : input.value;
      if (live) { const l = live; live = null; if (l.moved && Number.isFinite(next)) { contextKey = ''; finish(l.before); return; } }
      if (typeof next === 'number' && !Number.isFinite(next)) { input.value = value; return; }
      if (options.choices && next === '' && value === '') return;
      const resolved = typeof next === 'number' ? clamp(next,options.min ?? -1e6,options.max ?? 1e6) : next;
      if (String(resolved) !== String(value)) {
        contextKey = '';
        change(() => apply(resolved));
      } else input.value = value;
    };
    wrapper.append(label,input);
    return wrapper;
  }
  /* editable text warp: style chips plus one bend control; the text and its font stay live */
  const WARP_STYLES = [['none','None'],['arc','Arc'],['arch','Arch'],['bulge','Bulge'],['flag','Flag'],['wave','Wave'],['rise','Rise'],['fisheye','Fisheye']];
  function warpControls(l) {
    const box = document.createElement('div'); box.className = 'warpctl';
    const label = document.createElement('span'); label.className = 'fieldlabel'; label.textContent = 'Warp';
    const chips = document.createElement('div'); chips.className = 'chips';
    for (const [id,name] of WARP_STYLES) {
      const b = action(name,() => change(() => { if (id === 'none') delete l.warp; else l.warp = {style:id,bend:l.warp?.bend || 30}; contextKey = ''; }));
      b.setAttribute('aria-pressed',String((l.warp?.style || 'none') === id)); b.dataset.warp = id; chips.append(b);
    }
    box.append(label,chips);
    if (l.warp) {
      let before = null;
      box.append(StudioAdjust.control(StudioAdjust.num('bend','Bend',-100,100,30,1,'%'),{value:l.warp.bend,
        onLive:v => { if (!before) before = capture(); l.warp.bend = v; schedule(); },
        onCommit:v => { l.warp.bend = v; if (before) { const b = before; before = null; finish(b); } contextKey = ''; }}).el);
    }
    return box;
  }
  const fontsAsked = new Set();
  /* fonts: grouped list of free families plus the weights each one really has; loading is lazy and redraws when the font arrives */
  function useFont(l,name,weight) {
    const w = StudioFonts.nearest(name,weight ?? l.fontWeight ?? 400);
    change(() => { l.font = name; l.fontWeight = w; contextKey = ''; });
    StudioFonts.load(name,w).then(() => { R.bumpFonts(); schedule(); });
  }
  function fontPicker(l) {
    const box = document.createElement('div'); box.className = 'fontpicker';
    const label = document.createElement('span'); label.className = 'fieldlabel'; label.textContent = 'Font';
    const sel = document.createElement('select'); sel.className = 'field'; sel.setAttribute('aria-label','Font');
    for (const [group,names] of StudioFonts.groups()) { const og = document.createElement('optgroup'); og.label = group; for (const n of names) { const o = new Option(n === 'sans-serif' ? 'Sans serif' : n === 'serif' ? 'Serif' : n === 'monospace' ? 'Monospace' : n,n); o.style.fontFamily = StudioFonts.css(n); og.append(o); } sel.append(og); }
    if (!StudioFonts.has(l.font)) sel.append(new Option(l.font,l.font)); sel.value = l.font;
    sel.onchange = () => useFont(l,sel.value);
    const wl = document.createElement('span'); wl.className = 'fieldlabel'; wl.textContent = 'Weight';
    const ws = document.createElement('div'); ws.className = 'chips';
    for (const w of StudioFonts.weights(l.font)) { const b = action(StudioFonts.WEIGHT_NAMES[w],() => change(() => { l.fontWeight = w; contextKey = ''; StudioFonts.load(l.font,w).then(() => { R.bumpFonts(); schedule(); }); })); b.setAttribute('aria-pressed',String((l.fontWeight || 400) === w)); ws.append(b); }
    const step = document.createElement('div'); step.className = 'chips';
    const names = [...StudioFonts.list.map(f => f[0])], at = names.indexOf(l.font);
    for (const [t,d] of [['‹ Previous font',-1],['Next font ›',1]]) step.append(action(t,() => useFont(l,names[(at+d+names.length)%names.length])));
    box.append(label,sel,step,wl,ws); StudioFonts.load(l.font,l.fontWeight || 400).then(() => { R.bumpFonts(); schedule(); });
    return box;
  }
  /* align the selected layers to the artboard */
  function alignLayers(layers,axis,where) {
    const [w,h] = dims();
    change(() => {
      for (const l of layers) {
        const b = R.bounds(l,w,h);
        if (axis === 'x') l.x = Math.round((l.x+(where === 0 ? -b.left : where === 1 ? w/2-(b.left+b.right)/2 : w-b.right))*10)/10;
        else l.y = Math.round((l.y+(where === 0 ? -b.top : where === 1 ? h/2-(b.top+b.bottom)/2 : h-b.bottom))*10)/10;
      }
    });
  }
  function alignRow(layers) {
    const row = document.createElement('div'); row.className = 'alignrow'; row.setAttribute('role','group'); row.setAttribute('aria-label','Align to the artboard');
    const I = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const items = [['x',0,'Align left',I('<path d="M4 4v16"/><rect x="7" y="6" width="12" height="4" rx="1"/><rect x="7" y="14" width="8" height="4" rx="1"/>')],['x',1,'Align centre',I('<path d="M12 3v18"/><rect x="5" y="6" width="14" height="4" rx="1"/><rect x="8" y="14" width="8" height="4" rx="1"/>')],['x',2,'Align right',I('<path d="M20 4v16"/><rect x="5" y="6" width="12" height="4" rx="1"/><rect x="9" y="14" width="8" height="4" rx="1"/>')],
      ['y',0,'Align top',I('<path d="M4 4h16"/><rect x="6" y="7" width="4" height="12" rx="1"/><rect x="14" y="7" width="4" height="8" rx="1"/>')],['y',1,'Align middle',I('<path d="M3 12h18"/><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="8" width="4" height="8" rx="1"/>')],['y',2,'Align bottom',I('<path d="M4 20h16"/><rect x="6" y="5" width="4" height="12" rx="1"/><rect x="14" y="9" width="4" height="8" rx="1"/>')]];
    for (const [axis,where,label,icon] of items) { const b = document.createElement('button'); b.type = 'button'; b.className = 'softbtn alignbtn'; b.innerHTML = icon; b.title = label; b.setAttribute('aria-label',label); b.onclick = () => alignLayers(layers,axis,where); row.append(b); }
    return row;
  }
  function action(label,run) {
    const button = document.createElement('button');
    button.textContent = label;
    button.className = 'softbtn';
    button.onclick = run;
    return button;
  }

  /* A layer made from a shared 3D asset keeps its own snapshot (l.asset) and a link {id, rev, pinned}. The source lives in the registry (src/assetlink/registry.js);
     if it is missing the snapshot still renders. Refresh swaps only the mesh and material: the layer keeps its id, camera, rotation, masks, looks, layout and the type around it. */
  const assetLinks = {reg:null,status:new Map(),stop:null};
  const linkReg = async () => assetLinks.reg ||= await import('../src/assetlink/registry.js');
  async function linkStatusFor(l) {
    const reg = await linkReg(), src = await reg.read(l.link.id), st = reg.statusOf(l.link,src,'layer');
    const key = [st.state,st.latest,st.rev].join(':'), prev = assetLinks.status.get(l.id);
    assetLinks.status.set(l.id,{...st,key,src:!!src});
    if (prev?.key !== key) { contextKey = ''; syncInspector(); }
  }
  function refreshLinks() { for (const l of doc.layers) if (l.type === 'scene' && l.link) linkStatusFor(l).catch(() => {}); }
  async function refreshLayerLink(id) {
    const reg = await linkReg(), t = doc.layers.find(x => x.id === id); if (!t?.link) return;
    const src = await reg.read(t.link.id);
    if (!src) { notice(reg.statusOf(t.link,null,'layer').msg); return; }
    if (src.rev < t.link.rev) { notice(reg.statusOf(t.link,src,'layer').msg); return; }   /* never step back to an older source by accident */
    const next = StudioDocument.normalize({format:'n0ise-studio',version:2,ratio:'square',layers:[{id:'probe',type:'scene',asset:src.snapshot}]},vector.validateDefinition).layers[0].asset;
    change(() => {
      const live = doc.layers.find(x => x.id === id);
      live.asset = {...next,camera:{...live.asset.camera},transform:{...next.transform,rotation:[...live.asset.transform.rotation]}};
      live.link = {...reg.linkOf(src),pinned:false};
    });
    refreshLinks();
    notice('Updated to revision '+src.rev+'. Camera, masks, layout and type are as you left them.');
  }
  function assetLinkBlock(l) {
    const st = assetLinks.status.get(l.id) || {state:'checking',msg:'Checking the source…'}, make = (tag,text,cls) => Object.assign(document.createElement(tag),{textContent:text,className:cls || ''});
    const head = make('div',({update:'Update available',pinned:'Pinned',missing:'Source missing',older:'Source is older',conflict:'Changed in two places',current:'Up to date',checking:'Checking'})[st.state]+' · '+(l.link.name || l.link.id)+' · revision '+l.link.rev,'muted compact');
    head.dataset.linkState = st.state; head.style.fontWeight = '600';
    const out = [head,make('div',st.msg || '','muted compact')];
    const refresh = action('Refresh',() => refreshLayerLink(l.id)); refresh.disabled = !(st.state === 'update' || st.state === 'conflict' || (st.state === 'pinned' && st.latest > l.link.rev)); refresh.dataset.link = 'refresh';
    const pin = action(l.link.pinned ? 'Unpin' : 'Pin this revision',() => change(() => { const t = doc.layers.find(x => x.id === l.id); t.link = {...t.link,pinned:!t.link.pinned}; })); pin.dataset.link = 'pin';
    const open = action('Open source',() => { location.href = '3d.html#asset='+encodeURIComponent(l.link.id); }); open.dataset.link = 'open';
    out.push(refresh,pin,open);
    for (const n of l.link.notes || []) out.push(make('div','Not carried over: '+n,'muted compact'));
    return out;
  }
  addEventListener('focus',() => refreshLinks());
  document.addEventListener('visibilitychange',() => { if (!document.hidden) refreshLinks(); });
  import('../src/assetlink/registry.js').then(r => { assetLinks.reg = r; assetLinks.stop = r.onPublish(() => refreshLinks()); }).catch(() => {});

  function syncInspector() {
    renderModeControls();
    syncTray();
    window.n0iseMotionRefresh?.();
    const values = selected();
    const active = values[0], shown = visibleGraph();
    const node = view !== 'spatial' && active?.chain && shown?.nodes.find(n => n.id === graph.selection?.node);
    const edge = view !== 'spatial' && active?.chain && shown?.edges.find(e => e.to === graph.selection?.edge);
    const effect = node?.type === 'effect' ? effects.get(node.params.effect) : null;
    const l = !effect && !edge && values.length === 1 ? active : null;
    $('selectedName').textContent = effect ? effect.name : edge ? 'Connection' :
      values.length > 1 ? `${values.length} layers selected` : active?.name ?? 'Nothing selected';
    const showProps = !!l && !l.locked && view !== 'spatial';
    $('sAppearance').hidden = $('sTransform').hidden = !showProps;
    if (l) {
      for (const [id,key] of [['opacity','opacity'],['blend','blend'],['posX','x'],['posY','y'],['scale','scale'],['rotation','rotation']]) {
        inInspector($(id),typeof l[key] === 'number' ? round(l[key]) : l[key]);
      }
      $('opacityLabel').textContent = l.opacity+'%';
      const sized = l.type === 'shape' || l.type === 'image';
      $('wBox').hidden = $('hBox').hidden = $('linkProportion').hidden = !sized;
      if (sized) { inInspector($('sizeW'),round(l.width)); inInspector($('sizeH'),round(l.height)); }
      $('linkProportion').setAttribute('aria-pressed',String(constrain)); $('linkProportion').setAttribute('aria-label','Constrain proportions: '+(constrain ? 'on' : 'off'));
      { const o = [...$('blend').options].find(x => x.value === l.blend); const b = $('blendSeg').firstElementChild; if (b) b.textContent = (o?.text || 'Normal')+'  ▾'; }
    }
    syncHeader(values,effect,edge);
    applySections(!values.length && !effect && !edge);
    const key = view+':'+(node ? node.id+':'+JSON.stringify(node.params) : edge ? 'edge:'+edge.to :
      l ? [l.id,l.locked,pictureClipInspectorKey(l),l.mask?.kind === 'layer' ? JSON.stringify(doc.layers.map(x => [x.id,layerLabel(x),x.type,x.visible,x.mask?.kind === 'layer' ? x.mask.ref : ''])) : '',l.link ? [l.link.rev,l.link.pinned,assetLinks.status.get(l.id)?.key].join('/') : '',l.asset?.transform?.rotation,l.chain?.nodes.map(n => n.id),editAnchors,anchorSel,l.points?.length,l.closed,l.points?.[anchorSel] ? StudioPath.isSmooth(l.points[anchorSel]) : ''].join(':') : selection.join(','));
    if (contextKey === key) return;
    contextKey = key;
    inspectorBuilds++;
    const context = $('context');
    const previousDetails = context.querySelector('details');
    const showAdvanced = previousDetails?.dataset.node === node?.id && previousDetails?.open;
    context.replaceChildren(); $('ctxAppearance').replaceChildren(); $('ctxEffects').replaceChildren();
    colourControls.clear();
    const typeTitle = effect ? 'Effect' : edge ? 'Connection' : l ? ({shape:'Shape',text:'Text',path:'Path',brush:'Path',image:'Image',gradient:'Gradient',video:'Video',background:'Background',scene:'3D object',procedure:'Vector',procgraph:'Graph',adjustment:'Adjustment',crt:'CRT',chrome:'Chrome'})[l.type] || 'Layer' : values.length > 1 ? 'Selection' : 'Paint';
    queueMicrotask(() => { organizeContext(l,typeTitle); retargetColour(); });
    if (l?.locked && !node && !edge) {
      context.append(action('Unlock layer',() => change(() => { l.locked = false; })));
      return;
    }
    if (edge || node?.type === 'effect') {
      const back = action('Back to layer',() => { graph.clear(); syncInspector(); });
      context.append(back);
      if (effect) {
        const description = document.createElement('span');
        description.className = 'muted compact';
        description.textContent = effect.description;
        context.append(description);
        const parameters = runtimeModule.effectValues(effect,node.params.values);
        const advanced = document.createElement('details');
        advanced.dataset.node = node.id;
        advanced.open = !!showAdvanced;
        advanced.innerHTML = '<summary>Advanced</summary>';
        for (const p of effect.params) {
          const set = v => { node.params.values = {...runtimeModule.effectValues(effect,node.params.values),[p.k]:v}; };
          let control;
          if (p.t === 'color') control = field(p.label,'color',parameters[p.k],set);
          else if (p.t === 'c' || p.t === 'b') {
            /* few choices read better as chips you can tap than as a menu */
            const names = p.t === 'b' ? ['Off','On'] : p.opts;
            if (names.length <= 4) {
              control = document.createElement('div'); control.className = 'warpctl fxchoice';
              const label = document.createElement('span'); label.className = 'fieldlabel'; label.textContent = p.label;
              const chips = document.createElement('div'); chips.className = 'chips'; chips.setAttribute('role','group'); chips.setAttribute('aria-label',p.label);
              names.forEach((name,i) => {
                const b = action(name,() => { contextKey = ''; change(() => set(i)); });
                b.setAttribute('aria-pressed',String(parameters[p.k] === i)); chips.append(b);
              });
              control.append(label,chips);
            } else control = field(p.label,'select',String(parameters[p.k]),v => set(Number(v)),{choices:names.map((name,i) => [String(i),name])});
          } else {
            /* slider + exact number + reset; dragging previews live and the whole drag is one undo step */
            let before = null;
            control = StudioAdjust.control(StudioAdjust.num(p.k,p.label,p.min,p.max,p.def,p.step ?? 1),{value:parameters[p.k],
              onLive:v => { if (!before) before = capture(); set(v); schedule(); },
              onCommit:v => { set(v); contextKey = ''; if (before) { const b = before; before = null; finish(b); } else change(() => set(v)); }}).el;
          }
          (p.hero ? context : advanced).append(control);
        }
        if (advanced.childElementCount > 1) context.append(advanced);
        context.append(action(node.params.disabled ? 'Enable effect' : 'Bypass effect',() => {
          change(() => { node.params.disabled = !node.params.disabled; });
        }));
      } else if (node?.type === 'effect') {
        const label = document.createElement('span');
        label.className = 'muted compact';
        label.textContent = 'Unavailable effect · saved settings retained';
        context.append(label);
      }
      context.append(action(edge ? 'Disconnect' : 'Delete effect',() => graph.remove()));
      return;
    }
    if (!l && view !== 'spatial') context.append(paintPanel());
    if (!l) {
      if (!node && !edge && values.length > 1) {
        context.append(field('Align layers','select','',alignment => {
          const [w,h] = dims();
          const group = boxFor(values), center = box => (box.left+box.right)/2;
          for (const obj of values) {
            const b = R.bounds(obj,w,h);
            if (alignment === 'horizontal') obj.x = round(obj.x+center(group)-center(b));
            else if (alignment === 'vertical') obj.y = round(obj.y+(group.top+group.bottom-b.top-b.bottom)/2);
            else if (alignment === 'top' || alignment === 'bottom') obj.y = round(obj.y+group[alignment]-b[alignment]);
            else obj.x = round(obj.x+group[alignment]-b[alignment]);
          }
        },{choices:[['','Choose alignment…'],['left','Left edges'],['horizontal','Horizontal centers'],
          ['right','Right edges'],['top','Top edges'],['vertical','Vertical centers'],['bottom','Bottom edges']]}));
      }
      if (!node && !edge && pro && view !== 'spatial') context.append(...pro.cards());
      return;
    }
    if (l.type === 'scene' && gpu?.isMesh(l.asset)) {
      /* this layer's own camera: it frames the model without touching the 3D scene it came from, and works with type already laid out around it */
      context.append(field('Camera orbit °','number',round(l.asset.camera.azimuth),v => gpu.setCamera(l,'azimuth',v),{min:-3600,max:3600}),
        field('Camera tilt °','number',round(l.asset.camera.elevation),v => gpu.setCamera(l,'elevation',v),{min:-89,max:89}),
        field('Camera zoom','number',round(l.asset.camera.zoom*100)/100,v => gpu.setCamera(l,'zoom',v),{min:.3,max:3,step:.05}),
        action('Turn around',() => { change(() => StudioAnim.turn(l,doc)); window.n0iseMotionPanel?.show('keys'); }),
        action('Reset camera',() => { gpu.resetCamera(l); contextKey = ''; }));
    }
    if (l.type === 'scene' && l.link) context.append(...assetLinkBlock(l));
    if (l.type === 'scene' && gpu?.supportedAsset(l.asset)) {
      if (view !== 'spatial') context.append(action('Edit in Spatial',() => setView('spatial')));
      else {
        for (const [i,axis] of ['X','Y','Z'].entries()) {
          context.append(field(`Rotation ${axis} °`,'number',round(l.asset.transform.rotation[i]*180/Math.PI),
            v => gpu.setRotation(l,i,v),{min:-360,max:360}));
        }
        context.append(action('Return to Canvas',() => setView('canvas')));
      }
    }
    if (l.type === 'procedure') {
      context.append(action('Edit in Lab',() => editVectorInLab(l)),action('Expand to Paths',() => expandVector(l)));
      context.append(action('Rasterize vector',() => rasterizeVector(l)));
    }
    if (l.type === 'gradient') {
      context.append(field('Type','select',l.gradient.kind,v => { if(v === 'radial' && l.gradient.kind !== 'radial') l.gradient.radialMode = 'center'; l.gradient.kind = v; if (v === 'free' && !l.gradient.points) l.gradient.points = freePoints(l); contextKey = ''; },
        {choices:[['linear','Linear'],['radial','Radial'],['free','Freeform']]}));
      if (l.gradient.kind === 'free') context.append(freeEditor(l)); else
      if(l.gradient.kind === 'radial' && l.gradient.radialMode !== 'center') {
        context.append(Object.assign(document.createElement('p'),{className:'muted compact',textContent:'Legacy radial geometry can leave part of the canvas transparent. Convert to a centred radial fill to cover the artboard without changing its stops.'}),
          action('Convert to centred radial',() => { contextKey = ''; change(() => { l.gradient.radialMode = 'center'; }); }));
      }
      context.append(gradientEditor(l));
    }
    if (view !== 'spatial' && l.chain) {
      for (const effect of l.chain.nodes.filter(n => n.type === 'effect')) {
        context.append(action(effects.get(effect.params.effect)?.name ?? 'Unavailable effect',() => graph.choose({node:effect.id})));
        context.lastElementChild.dataset.sect = 'effects';
      }
    }
    const prop = (title,key,type,options) => field(title,type,l[key],v => { l[key] = v; },options);
    if (!['background','crt','adjustment'].includes(l.type)) context.append(alignRow(selected().filter(x => !x.locked && x.visible)));
    if (l.type === 'background') context.append(field('Colour','color',l.fill || '#1d1e20',v => { l.fill = v; }),
      action('Studio gradient',() => change(() => { delete l.fill; contextKey = ''; })),
      Object.assign(document.createElement('span'),{className:'muted compact',textContent:'Hide this layer for a transparent PNG.'}));
    if (l.type === 'text') context.append(action('Edit on canvas',() => startTextEdit(l)),

      prop('Text','text','textarea',{maxLength:2000}),
      fontPicker(l),
      prop('Font size','fontSize','number',{min:8,max:600}),prop('Fill','fill','color'),warpControls(l));
    if (l.type === 'shape' || l.type === 'path' || l.type === 'brush') {
      if (l.type === 'shape' || l.closed) context.append(prop('Fill','fill','color'));
      context.append(prop('Stroke','stroke','color'),prop('Stroke width','strokeWidth','number',{min:l.closed || l.type === 'shape' ? 0 : 1,max:200}));
    }
    if (l.type === 'shape') context.append(action('Edit points',() => pathFromShape(l)));
    if (l.type === 'text') context.append(action('Convert to outlines',() => { setTool('direct'); enterEdit(l); }));
    if (l.type === 'procgraph') context.append(action('Edit graph…',() => openProcEditor(l)));
    if (l.type === 'path') {
      context.append(action(editAnchors ? 'Done editing anchors' : 'Edit anchors',toggleAnchors));
      if (editAnchors && !l.locked) {
        const has = anchorSel >= 0 && l.points[anchorSel];
        const smooth = action(has && StudioPath.isSmooth(l.points[anchorSel]) ? 'Make corner' : 'Make smooth',toggleSmooth), del = action('Delete point',deleteAnchor);
        smooth.disabled = del.disabled = !has;
        context.append(smooth,del,action(l.closed ? 'Open path' : 'Close path',toggleClosed));
        context.append(Object.assign(document.createElement('p'),{className:'muted compact',textContent:'Double-click the outline to add a point. Double-click a point for smooth or corner. Alt-drag a handle to move it on its own.'}));
      }
    }
    if (l.type === 'image') {
      const row = document.createElement('div'); row.className = 'photopalette';
      const head = document.createElement('span'); head.className = 'fieldlabel'; head.textContent = 'Key colours';
      const bar = document.createElement('div'); bar.className = 'swatchbar';
      const draw = () => { bar.replaceChildren(); for (const c of l.palette || []) { const b = document.createElement('button'); b.type = 'button'; b.className = 'swatch'; b.style.background = c; b.title = 'Use '+c+' as the paint colour'; b.setAttribute('aria-label','Use '+c); b.onclick = () => { setPaint(c); notice('Paint colour '+c); }; bar.append(b); } };
      draw();
      const acts = document.createElement('div'); acts.className = 'chips';
      acts.append(action(l.palette?.length ? 'Re-read' : 'Find key colours',() => { const im = R.image(l.src).img; if (!im) return; const pal = keyColours(im); change(() => { l.palette = pal; contextKey = ''; }); }));
      if (l.palette?.length) acts.append(action('Add all to swatches',() => change(() => { doc.swatches = [...new Set([...(doc.swatches || []),...l.palette])].slice(0,64); contextKey = ''; notice('Added '+l.palette.length+' colours to the project swatches'); })));
      row.append(head,bar,acts); context.append(row);
    }
    if (l.type === 'image' && l.crop) context.append(action('Reset crop',() => {
      contextKey = '';
      change(() => { delete l.crop; });
    }));
    if (l.type === 'adjustment') {
      const a = l.adj || {kind:'look'};
      if (a.kind === 'curves') { const host = document.createElement('div'); host.dataset.sect = 'type'; let before = null;
        StudioCurves.editor(host,{value:a.curves,onLive:c => { if (!before) before = capture(); a.curves = c; schedule(); },onCommit:c => { a.curves = c; if (before) { finish(before); before = null; } else schedule(); contextKey = ''; }});
        context.append(host,...adjustmentFooter(l)); }
      else if (a.kind !== 'look' && StudioAdjust.def(a.kind)) context.append(...adjustmentControls(l),...adjustmentFooter(l));
      else if (a.kind !== 'look') context.append(missingPluginNote(l));
      else context.append(...lookControls(l));
      context.append(...clipControls(l));
    } else if (l.type !== 'crt' && l.type !== 'background') context.append(...lookControls(l));
    if (!['crt','background','adjustment','group'].includes(l.type) && !l.locked) context.append(pictureClipControls(l),...fxControls(l));
    if (!['background','crt','adjustment','group'].includes(l.type)) { const g = action('Add grain',() => addGrain(l)); g.title = 'Adds a Grain layer above this one, clipped to it'; context.append(g); }
    for (const n of context.querySelectorAll(':scope > [data-look]')) n.dataset.sect = 'effects';
    if (pro && !l.locked) context.append(...pro.cards());
  }

  /* ---- inspector structure: sticky header, collapsible sections remembered per section, scrubbable transform ---- */
  const SECT_DEFAULT = {appearance:true,transform:true,effects:false,type:true,document:false};
  let sectPrefs = {}; try { sectPrefs = JSON.parse(localStorage.getItem('n0ise.inspSections') || '{}'); } catch {}
  function applySections(nothing) {
    for (const sec of document.querySelectorAll('#inspScroll .sect')) {
      const k = sec.dataset.sect, open = sectPrefs[k] ?? (k === 'document' ? nothing : SECT_DEFAULT[k]);
      sec.classList.toggle('open',!!open);
      sec.querySelector('.sect-head').setAttribute('aria-expanded',String(!!open));
    }
  }
  for (const head of document.querySelectorAll('#inspScroll .sect-head')) head.onclick = () => {
    const sec = head.closest('.sect'), k = sec.dataset.sect;
    sectPrefs[k] = !sec.classList.contains('open');
    try { localStorage.setItem('n0ise.inspSections',JSON.stringify(sectPrefs)); } catch {}
    applySections(!selection.length);
  };
  /* controls the inspector builds into one stack are sorted into their sections: colours and stroke into Appearance, looks into Effects */
  function organizeContext(l,title) {
    const context = $('context'), appearance = $('ctxAppearance'), fx = $('ctxEffects');
    for (const node of [...context.children]) {
      const label = node.querySelector(':scope > .fieldlabel')?.textContent ?? '';
      if (node.dataset.sect === 'effects') fx.append(node);
      else if (l && (node.classList.contains('colourfield') || label === 'Stroke width')) appearance.append(node);
    }
    $('typeTitle').textContent = title;
    $('sType').hidden = !context.children.length;
    /* an adjustment is all its own controls: they lead the inspector and Transform (it always covers the canvas) steps aside */
    const scroll = $('inspScroll'), type = $('sType'), isAdj = l?.type === 'adjustment';
    if (isAdj) { if (scroll.firstElementChild !== type) { type._home = type._home || type.nextElementSibling; scroll.prepend(type); } $('sTransform').hidden = true; }
    else if (type._home && scroll.firstElementChild === type) { scroll.insertBefore(type,type._home); }
    $('sEffects').hidden = !l || l.locked || view === 'spatial' || ['background','crt'].includes(l.type) && !fx.children.length;
    $('addEffectBtn').hidden = !l || !compatible(l);
    if (!appearance.children.length) appearance.hidden = true; else appearance.hidden = false;
  }
  function syncHeader(values,effect,edge) {
    const glyphs = {scene:'◉',shape:'□',image:'▧',brush:'✎',path:'◇',text:'T',crt:'≋',gradient:'◒',procedure:'◎',video:'▶',adjustment:'◐',background:'▭',chrome:'◍',procgraph:'◎'};
    $('phIcon').textContent = effect || edge ? '≋' : values.length > 1 ? '▦' : values[0] ? (glyphs[values[0].type] || '▫') : '';
    $('phActions').hidden = !values.length || !!effect || !!edge;
    const locked = values.length && values.every(l => l.locked), shown = values.length && values.every(l => l.visible);
    $('phLock').setAttribute('aria-pressed',String(!!locked)); $('phLock').setAttribute('aria-label',locked ? 'Unlock layer' : 'Lock layer'); $('phLock').title = locked ? 'Unlock layer' : 'Lock layer';
    $('phVis').setAttribute('aria-pressed',String(!!shown)); $('phVis').setAttribute('aria-label',shown ? 'Hide layer' : 'Show layer'); $('phVis').title = shown ? 'Hide layer' : 'Show layer';
  }
  $('phLock').onclick = () => { const ls = selected(); if (!ls.length) return; const lock = !ls.every(l => l.locked); change(() => ls.forEach(l => { l.locked = lock; })); };
  $('phVis').onclick = () => { const ls = selected(); if (!ls.length) return; const show = !ls.every(l => l.visible); change(() => ls.forEach(l => { l.visible = show; })); };
  $('addEffectBtn').onclick = () => openEffects();
  $('linkProportion').onclick = () => { constrain = !constrain; hudKey = ''; syncHud(); syncInspector(); };
  /* All layer blend modes share one catalogue, including the hidden select used by the inspector. */
  { const field = $('blend');
    field.replaceChildren();
    for (const [family,entries] of StudioBlend.groups) {
      const group = document.createElement('optgroup'); group.label = family;
      for (const [id,label] of entries) { const o = document.createElement('option'); o.value = id; o.textContent = label; group.append(o); }
      field.append(group);
    }
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'blendbtn'; btn.setAttribute('aria-haspopup','dialog'); btn.setAttribute('aria-labelledby','blendLabel');
    btn.onclick = () => {
      const cur = selected()[0]; if (!cur || cur.locked) return;
      $('modaltitle').textContent = 'Blend mode'; $('modalcancel').textContent = 'Close';
      const content = $('modalcontent'); content.className = 'modalmenu blendmenu'; content.replaceChildren();
      for (const [family,entries] of StudioBlend.groups) {
        const heading = document.createElement('h3'); heading.textContent = family; content.append(heading);
        for (const [id,label] of entries) {
          const b = action(label,() => { $('modal').close(); if (selected()[0]?.id !== cur.id) return; field.value = id; field.dispatchEvent(new Event('change')); });
          b.setAttribute('aria-pressed',String(id === cur.blend)); content.append(b);
        }
      }
      $('modal').showModal();
      const active = content.querySelector('[aria-pressed="true"]'); active?.focus({preventScroll:true}); active?.scrollIntoView({block:'nearest'});
    };
    $('blendSeg').removeAttribute('role'); $('blendSeg').classList.remove('ch-seg'); $('blendSeg').append(btn); }
  $('blend').setAttribute('aria-hidden','true'); $('blend').tabIndex = -1;
  /* X, Y, W, H, Scale, Rotation: drag the label to scrub (Shift ×10, Alt ×0.1), double-click it to type, or just type in the field */
  const setSize = (l,key,v,snap) => { const other = key === 'width' ? 'height' : 'width'; l[key] = Math.max(1,v); if (constrain && snap[key]) l[other] = Math.max(1,Math.round(l[key]*snap[other]/snap[key])); };
  const TF = {
    posX:{get:l => l.x,set:(l,v) => { l.x = v; },min:-1e6,max:1e6},
    posY:{get:l => l.y,set:(l,v) => { l.y = v; },min:-1e6,max:1e6},
    sizeW:{get:l => l.width,set:(l,v,s) => setSize(l,'width',v,s),min:1,max:8192},
    sizeH:{get:l => l.height,set:(l,v,s) => setSize(l,'height',v,s),min:1,max:8192},
    scale:{get:l => l.scale,set:(l,v) => { l.scale = v; },min:1,max:2000},
    rotation:{get:l => l.rotation,set:(l,v) => { l.rotation = v; },min:-36000,max:36000}
  };
  for (const [id,f] of Object.entries(TF)) {
    const input = $(id), label = document.querySelector(`.scrub[data-for="${id}"]`);
    const snapOf = l => ({width:l.width,height:l.height});
    input.onchange = () => {
      const l = selected()[0]; if (!l) return;
      const n = input.valueAsNumber; if (!Number.isFinite(n)) { input.value = round(f.get(l)); return; }
      const v = clamp(n,f.min,f.max);
      if (f.get(l) !== v) change(() => f.set(l,v,snapOf(l)));
      input.value = round(f.get(l));
    };
    let scrubbed = false;
    label.addEventListener('click',e => { if (scrubbed) { e.preventDefault(); scrubbed = false; } });
    label.addEventListener('dblclick',e => { e.preventDefault(); input.focus(); input.select(); });
    label.addEventListener('pointerdown',e => {
      if (e.button > 0) return;
      const l = selected()[0]; if (!l || l.locked) return;
      e.preventDefault(); label.setPointerCapture(e.pointerId);
      const before = capture(), x0 = e.clientX, v0 = f.get(l), snap = snapOf(l); let moved = false;
      const move = ev => {
        const dx = ev.clientX-x0; if (!moved && Math.abs(dx) < 3) return;
        moved = true; scrubbed = true;
        const m = ev.shiftKey ? 10 : ev.altKey ? .1 : 1, v = clamp(Math.round((v0+dx*m)*100)/100,f.min,f.max);
        f.set(l,v,snap); input.value = round(f.get(l)); schedule(); drawOverlay();
      };
      const up = () => { label.removeEventListener('pointermove',move); label.removeEventListener('pointerup',up); label.removeEventListener('pointercancel',up); if (moved) { finish(before); n0react('transform', `${label.textContent.trim()} ${round(f.get(l))}.`); } };
      label.addEventListener('pointermove',move); label.addEventListener('pointerup',up); label.addEventListener('pointercancel',up);
    });
  }

  /* Looks: filters, LUTs and code over a layer (looks.js). One look is plain JSON so people and AI can both edit it. */
  const lookOf = l => l.look ?? StudioLooks.blank();
  const lookSet = (l,fn) => { const k = lookOf(l); fn(k); if (StudioLooks.isPlain(k) && l.type !== 'adjustment') delete l.look; else l.look = k; contextKey = ''; };
  /* ---- adjustment layers: controls come from the shared catalogue (adjust.js), the same ones Graph uses ---- */
  function adjustmentControls(l) {
    const a = l.adj, kind = a.kind, out = []; let before = null;
    const begin = () => { if (!before) before = capture(); };
    const end = () => { if (before) { const b = before; before = null; finish(b); } contextKey = ''; };
    for (const p of StudioAdjust.def(kind).params) {
      if (p.t === 'num' || p.t === 'color') out.push(StudioAdjust.control(p,{value:a[p.k],
        onLive:v => { begin(); a[p.k] = v; Object.assign(a,StudioAdjust.normalize(kind,a)); schedule(); },onCommit:v => { a[p.k] = v; Object.assign(a,StudioAdjust.normalize(kind,a)); end(); }}).el);
      else if (p.t === 'sel') out.push(field(p.label,'select',a[p.k],v => change(() => { a[p.k] = v; contextKey = ''; }),{choices:p.opts.map(o => [o,o])}));
      else if (p.t === 'lut') {
        const names = StudioLutLib.list, own = a.lut && !names.some(e => e.name === a.lut.name);
        out.push(field('Look','select',own ? '__own' : (a.lut?.name || StudioAdjust.LUT_NONE),v => {
          if (v === '__own') return;
          change(() => { a.lut = {name:v,cube:StudioLutLib.cube(v)}; contextKey = ''; });
        },{choices:[...(own ? [['__own','Loaded: '+a.lut.name]] : []),...names.map(e => [e.name,e.group+' · '+e.name])]}),
          action('Load LUT (.cube)',() => adjustmentLutFile(l)));
      }
    }
    return out;
  }
  /* ---- Clip to layer (document.js clipState/clipRefusal): the link is a layer id, shown by name and outlined on the canvas ---- */
  const clipTargets = a => doc.layers.filter(t => !StudioDocument.clipRefusal(doc.layers,a,t.id));
  function clipBelow(a) {
    const i = doc.layers.indexOf(a);
    return doc.layers.slice(i+1).find(t => !StudioDocument.clipRefusal(doc.layers,a,t.id) && (t.group || null) === (a.group || null)) || null;
  }
  function setClip(a,targetId) {
    if (targetId) { const why = StudioDocument.clipRefusal(doc.layers,a,targetId); if (why) { notice(why); return false; } }
    change(() => { if (targetId) a.clip = targetId; else delete a.clip; contextKey = ''; });
    return true;
  }
  function toggleClip(a) {
    if (a.clip) { setClip(a,null); notice('Clip released. '+a.name+' now affects everything below it.'); return; }
    const t = clipBelow(a);
    if (!t) { notice('There is no picture layer below to clip to.'); return; }
    if (setClip(a,t.id)) notice(a.name+' is clipped to '+t.name+'.');
  }
  function clipControls(a) {
    const state = StudioDocument.clipState(doc.layers,a,doc.time ?? 0), t = doc.layers.find(x => x.id === a.clip);
    const row = document.createElement('div'); row.className = 'adj-actions clip-row'; row.dataset.clipState = state;
    const choices = [['','Everything below'],...clipTargets(a).map(x => [x.id,x.name]),...(a.clip && !t ? [[a.clip,'Missing layer']] : [])];
    const pick = field('Clip to layer','select',a.clip || '',v => { if (!setClip(a,v || null)) contextKey = ''; },{choices});
    const note = Object.assign(document.createElement('span'),{className:'muted compact clip-note',textContent:
      state === 'none' ? 'Affects every layer below it.' : state === 'ok' ? 'Only where '+t.name+' paints.' :
      state === 'hidden' ? t.name+' is hidden, so this shows nothing until it is visible.' : 'The clipped layer was deleted, so this shows nothing. Choose another layer or release the clip.'});
    row.append(pick,action(a.clip ? 'Release clip' : 'Clip to layer below',() => toggleClip(a)),note);
    return [row];
  }
  function toggleAnyClip(l) { if (l?.type === 'adjustment') toggleClip(l); else togglePictureClip(l); }
  function togglePictureClip(l) {
    if (!StudioDocument.pictureClippable(l)) { notice('Select a picture, shape or text layer.'); return; }
    if (l.locked || StudioDocument.parentsOf(doc.layers,l).some(g => g.locked)) { notice('Unlock this layer first.'); return; }
    if (l.pictureClip) { change(() => { delete l.pictureClip; contextKey = ''; }); notice('Clipping mask released.'); return; }
    const base = StudioDocument.pictureClipBelow(doc.layers,l);
    if (!base) { notice('Place a picture or shape directly below this layer in the same group.'); return; }
    change(() => { l.pictureClip = base.id; contextKey = ''; });
    notice(l.name+' is clipped to '+base.name+'.');
  }
  function pictureClipInspectorKey(l) {
    if (!StudioDocument.pictureClippable(l)) return '';
    const t = l.pictureClip ? doc.layers.find(x => x.id === l.pictureClip) : StudioDocument.pictureClipBelow(doc.layers,l);
    return [l.pictureClip,t?.id,t?.name,StudioDocument.pictureClipState(doc.layers,l,doc.time ?? 0)].join('/');
  }
  function pictureClipControls(l) {
    const target = doc.layers.find(x => x.id === l.pictureClip), below = StudioDocument.pictureClipBelow(doc.layers,l);
    const state = StudioDocument.pictureClipState(doc.layers,l,doc.time ?? 0), row = document.createElement('div');
    row.className = 'adj-actions clip-row'; row.dataset.clipState = state;
    const b = action(l.pictureClip ? 'Release clipping mask' : 'Create clipping mask',() => togglePictureClip(l));
    b.disabled = !l.pictureClip && !below;
    row.append(b,Object.assign(document.createElement('span'),{className:'muted compact clip-note',textContent:
      state === 'missing' ? 'Clipping base unavailable. Release the link or place its base back below this layer.' :
      state === 'hidden' ? target.name+' is hidden; the clipped picture shows nothing.' :
      state === 'ok' ? 'Visible only where '+target.name+' paints.' :
      below ? 'Use '+below.name+' as the alpha mask. Option-click the layer boundary or tap its arrow.' : 'Place a picture or shape beneath this layer to clip to it.'}));
    return row;
  }
  function addGrain(target,keep = false) {
    if (!target || StudioDocument.clipRefusal(doc.layers,{type:'adjustment',id:''},target.id)) { notice('Grain needs a picture layer to clip to. Select one first.'); return; }
    const g = build('adjustment',{name:'Grain',adj:{kind:'grain',...StudioAdjust.defaults('grain')}});
    g.clip = target.id; if (target.group) g.group = target.group;
    change(() => { graph.clear(); doc.layers.splice(doc.layers.indexOf(target),0,g); n0react('layer'); selection = [keep ? target.id : g.id]; rail = 'layers'; editAnchors = false; contextKey = ''; });
    notice('Grain added above '+target.name+', clipped to it.');
  }
  function adjustmentLutFile(l) {
    const input = Object.assign(document.createElement('input'),{type:'file',accept:'.cube,text/plain'});
    input.onchange = async () => {
      const file = input.files[0]; if (!file) return;
      try {
        if (file.size > 3e6) throw new Error('This LUT is larger than 3 MB. Export a 33-point .cube.');
        const cube = await file.text(); StudioLooks.cube(cube);
        change(() => { l.adj.lut = {name:file.name.replace(/\.cube$/i,'').slice(0,80),cube}; contextKey = ''; });
        notice('LUT loaded.');
      } catch (e) { notice(e.message || 'This file is not a .cube LUT.'); }
    };
    input.click();
  }
  /* Reset restores the adjustment's defaults as one undo step. Hold Compare to see the picture without it: nothing is recorded in history. */
  function adjustmentFooter(l) {
    const row = document.createElement('div'); row.className = 'adj-actions';
    const compare = action('Hold to compare',() => {}); compare.classList.add('adj-compare'); compare.title = 'Hold to see the picture without this adjustment';
    let held = false, was = true;
    const hold = on => { if (on === held) return; held = on; const cur = doc.layers.find(x => x.id === l.id); if (!cur) return; if (on) { was = cur.visible; cur.visible = false; } else cur.visible = was; compare.setAttribute('aria-pressed',String(on)); schedule(); };
    compare.onclick = null; compare.setAttribute('aria-pressed','false');
    compare.addEventListener('pointerdown',e => { e.preventDefault(); try { compare.setPointerCapture(e.pointerId); } catch {} hold(true); });
    for (const ev of ['pointerup','pointercancel','lostpointercapture','blur']) compare.addEventListener(ev,() => hold(false));
    compare.addEventListener('keydown',e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hold(true); } });
    compare.addEventListener('keyup',e => { if (e.key === ' ' || e.key === 'Enter') hold(false); });
    const reset = action('Reset adjustment',() => change(() => { l.adj = {kind:l.adj.kind,...StudioAdjust.defaults(l.adj.kind)}; contextKey = ''; }));
    reset.disabled = JSON.stringify(StudioAdjust.normalize(l.adj.kind,l.adj)) === JSON.stringify(StudioAdjust.defaults(l.adj.kind));
    row.append(compare,reset);
    return [row];
  }
  function lookControls(l) {
    const k = lookOf(l), out = [];
    const head = Object.assign(document.createElement('span'),{className:'fieldlabel',textContent:'Look'});
    out.push(head,
      field('Filter','select',k.preset,v => lookSet(l,x => { x.preset = v; }),{choices:Object.entries(StudioLooks.presets).map(([id,p]) => [id,p[0]])}));
    if (l.look) {
      out.push(field('Amount','range',k.amount,v => lookSet(l,x => { x.amount = v; }),{min:0,max:100}),
        field('Brightness','range',k.brightness,v => lookSet(l,x => { x.brightness = v; }),{min:0,max:200}),
        field('Contrast','range',k.contrast,v => lookSet(l,x => { x.contrast = v; }),{min:0,max:200}),
        field('Saturation','range',k.saturate,v => lookSet(l,x => { x.saturate = v; }),{min:0,max:300}),
        field('Hue','range',k.hue,v => lookSet(l,x => { x.hue = v; }),{min:-180,max:180}));
    }
    const libName = k.lut && StudioLutLib.list.some(e => e.name === k.lut.name) ? k.lut.name : '';
    out.push(field('Film LUT','select',libName || (k.lut ? '__own' : ''),v => {
      if (v === '__own') return;
      change(() => lookSet(l,x => { if (!v) delete x.lut; else x.lut = {name:v,cube:StudioLutLib.cube(v)}; }));
    },{choices:[['','None'],...(k.lut && !libName ? [['__own','Loaded: '+k.lut.name]] : []),...StudioLutLib.list.map(e => [e.name,e.group+' · '+e.name])]}));
    out.push(action(k.lut && !libName ? 'LUT: '+k.lut.name : 'Load LUT (.cube)',() => lookFile(l)));
    if (k.lut) out.push(action('Remove LUT',() => change(() => lookSet(l,x => { delete x.lut; }))));
    if (k.code && !StudioLooks.codeLive(k)) out.push(action('Run code',() => { StudioLooks.trusted.add(k.code); contextKey = ''; schedule(); syncInspector(); }));
    out.push(action('Source',() => lookSource(l)));
    if (l.look && l.type !== 'adjustment') out.push(action('Reset look',() => change(() => { delete l.look; contextKey = ''; })));
    for (const n of out) n.dataset.look = '1';
    return out;
  }
  function lookFile(l) {
    const input = Object.assign(document.createElement('input'),{type:'file',accept:'.cube,text/plain'});
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      try {
        if (file.size > 3e6) throw new Error('This LUT is larger than 3 MB. Export a 33-point .cube.');
        const cube = await file.text();
        StudioLooks.cube(cube);
        change(() => lookSet(l,x => { x.lut = {name:file.name.replace(/\.cube$/i,'').slice(0,80),cube}; }));
        notice('LUT loaded.');
      } catch (e) { notice(e.message || 'This file is not a .cube LUT.'); }
    };
    input.click();
  }
  function lookSource(l) {
    const k = lookOf(l), view = {...k, lut:k.lut ? k.lut.name : null};
    delete view.code;
    $('modaltitle').textContent = 'Look source';
    $('modalcancel').textContent = 'Close';
    const content = $('modalcontent');
    content.className = 'looksource';
    content.replaceChildren();
    const note = (t) => Object.assign(document.createElement('p'),{className:'muted compact',textContent:t});
    const json = Object.assign(document.createElement('textarea'),{className:'field',rows:8,spellcheck:false,value:JSON.stringify(view,null,2)});
    const code = Object.assign(document.createElement('textarea'),{className:'field',rows:9,spellcheck:false,value:k.code || '',placeholder:'// return [r, g, b]\nreturn [r, g, b];'});
    const err = note('');
    const fix = () => { err.textContent = StudioLooks.status.error ? 'Error: '+StudioLooks.status.error : ''; };
    const apply = () => {
      try {
        const raw = JSON.parse(json.value), next = {...raw, lut:k.lut, code:code.value.trim() || (typeof raw.code === 'string' ? raw.code : '')};
        const clean = StudioLooks.normalize(next);
        if (clean?.code) { StudioLooks.status.error = ''; StudioLooks.trusted.add(clean.code); if (!StudioLooks.compile(clean.code)) { fix(); return; } }
        change(() => { if (clean) l.look = clean; else delete l.look; contextKey = ''; });
        $('modal').close();
      } catch (e) { err.textContent = 'Error: '+(e.message || 'Settings are not valid JSON.'); }
    };
    const copy = action('Copy for AI',async () => {
      const text = JSON.stringify({...view,code:code.value.trim() || undefined},null,2);
      try { await navigator.clipboard.writeText(text); notice('Copied.'); } catch { json.select(); notice('Copy failed. Select the text and copy it.'); }
    });
    const row = Object.assign(document.createElement('div'),{className:'modalactions'});
    row.append(action('Apply',apply),copy);
    content.append(note('Settings: preset (none, film, mono, noir, warm, cool, fade, vivid, sepia, invert), amount 0 to 100, brightness, contrast, saturate (percent), hue (degrees).'),json,
      note('Code runs once per pixel. Arguments: r g b a (0 to 1), x y (pixels), t (seconds), w h. Return [r, g, b] or [r, g, b, a]. It runs only after you press Apply or Run code.'),code,err,row);
    $('modal').showModal();
  }

  function sync() {
    window.n0iseMotionRefresh?.();
    board.classList.toggle('transparent',!doc.layers.some(l => l.type === 'background' && l.visible && l.opacity));
    board.classList.toggle('artboardlocked',!!doc.artboardLocked);
    $('undo').disabled = !stack.canUndo;
    $('redo').disabled = !stack.canRedo;
    $('docname').value = doc.name;
    { const n = doc.artboards?.length || 1, lab = abName()+(n > 1 ? ' · '+(abIndex()+1)+'/'+n : '')+' ▾'; if ($('artboardBtn').textContent !== lab) $('artboardBtn').textContent = lab; $('abPrev').hidden = $('abNext').hidden = n < 2; }
    $('ratio').value = doc.ratio === 'custom' && Math.abs((doc.size[0]/doc.size[1])/(stage.clientWidth/Math.max(1,stage.clientHeight))-1) < .03 ? 'workspace' : doc.ratio;
    $('resizeCustom').classList.toggle('hidden',doc.ratio !== 'custom');
    $('stagefoot').textContent = ({gray:'Gray',bitmap:'Bitmap'}[doc.mode] || 'RGB')+' · '+ratioName(doc);
    refreshGraphLayer();
    renderLayers();
    syncInspector();
    layout();
    schedule();
    graph.render();
    procEditor?.redraw(); syncProcEmbed();
    { const need = [...new Set(doc.layers.filter(l => l.type === 'text' && !fontsAsked.has(l.font+'|'+(l.fontWeight || 400))).map(l => l.font+'|'+(l.fontWeight || 400)))]; for (const k of need) { fontsAsked.add(k); const [n,w] = k.split('|'); StudioFonts.load(n,+w).then(() => { R.bumpFonts(); schedule(); }); } }
  }

  function layout() {
    if (autoSize && doc.layers.length) autoSize = false;
    if (StudioViewport.followsStage(autoSize,doc,view) && !adjusting && !textEdit && !zoomLocked && stage.clientWidth && stage.clientHeight) {
      const next = workspaceSize();
      if (validSize(next) && dims().some((n,i) => n !== next[i])) { doc.size = next; schedule(); }
    }
    const [w,h] = dims(), width = stage.clientWidth, height = stage.clientHeight;
    if (!width || !height) return;
    if (`${w}x${h}` !== lastDims) { lastDims = `${w}x${h}`; fitted = true; }     /* a different artboard size is a new fit, even while the viewport is locked */
    /* typing: the on-screen keyboard shrinks the visible area, which must not refit or rezoom the canvas. Only a change of width (rotation) refits while an edit is open. */
    if (textEdit && fitted && width !== textEdit.stageW) { textEdit.stageW = width; textEdit.viewport = null; textEdit.refit = true; }
    if (fitted && (!textEdit || textEdit.refit)) {
      if (textEdit) textEdit.refit = false;
      const docked = stageFrame.classList.contains('canvas-docked'), bar = $('tools').getBoundingClientRect(), box = stage.getBoundingClientRect();
      const free = mobile.matches ? freeArea() : null;
      const f = free ? StudioViewport.fitPhone(w,h,width,height,free.top,free.bottom) : StudioViewport.fitTransform(w,h,width,height,docked,!docked && bar.height && bar.top > box.top+box.height/2 ? Math.max(0,box.bottom-bar.top) : 0);
      zoom = f.zoom; pan = f.pan;
    }
    /* the composition is drawn at screen resolution, so a change of zoom must redraw it (debounced), otherwise vectors stay soft until the next edit */
    { const rs = renderScale(); if (Math.abs(rs-lastRenderScale) > .01) { lastRenderScale = rs; clearTimeout(scaleTimer); scaleTimer = setTimeout(() => { if (view !== 'spatial') schedule(); },90); } }
    board.classList.toggle('flush',Math.abs((w/h)/(width/height)-1) < .03);
    board.style.width = w*zoom+'px';
    board.style.height = h*zoom+'px';
    applyBoardTransform();
    overlay.setAttribute('viewBox',`0 0 ${w} ${h}`);
    $('dimension').textContent = `${w} × ${h} · ${Math.round(zoom*100)}%`; { const pill = $('viewPill'); if (pill) pill.textContent = Math.round(zoom*100)+'%'; }
    positionTextEdit(); if (textEdit) keepCaretVisible();
    if (view === 'spatial' && activeLayer() && !gpu?.enter(activeLayer(),w,h)) {
      setView('canvas');
      return;
    }
    drawOverlay();
  }
  /* phones: the canvas owns the screen and the bars float over it. This is the part of the stage no bar or panel covers, in stage pixels. */
  function freeArea() {
    const r = stage.getBoundingClientRect(), mid = r.top+r.height/2; let top = 0, bottom = r.height;
    for (const el of [document.querySelector('.app>.top'),document.querySelector('.stagefoot'),document.querySelector('.mobilebar'),$('adjTray'),$('left'),$('right'),$('typebar')]) {
      if (!el || !el.offsetHeight) continue; const b = el.getBoundingClientRect(); if (b.bottom <= r.top || b.top >= r.bottom) continue;
      if (b.top < mid && b.bottom < mid) top = Math.max(top,b.bottom-r.top); else bottom = Math.min(bottom,b.top-r.top);
    }
    return bottom-top < 80 ? {top:0,bottom:r.height} : {top,bottom};
  }
  /* a panel opened over the canvas: slide the artwork just far enough that the selected layer is still in view. The zoom never changes, and closing puts it back. */
  let revealed = null;
  function reveal(on,layers = visibleSelection()) {
    if (!mobile.matches || view !== 'canvas') { revealed = null; return; }
    if (!on) {
      const was = revealed; revealed = null;
      if (was && Math.abs(was.zoom-zoom) < 1e-6) { pan = was.pan; fitted = was.fitted; glide(); layout(); }
      return;
    }
    const free = freeArea(), sr = stage.getBoundingClientRect(), br = board.getBoundingClientRect(), pad = 18, [,h] = dims();
    const real = layers.filter(l => !['background','adjustment','crt'].includes(l.type)), b = real.length ? boxFor(real) : {top:0,bottom:h};
    if (!b || !Number.isFinite(b.top)) return;
    const y0 = br.top-sr.top+clamp(b.top,0,h)*zoom, y1 = br.top-sr.top+clamp(b.bottom,0,h)*zoom, room = free.bottom-free.top-pad*2;
    let dy = 0;
    if (y1-y0 > room) dy = (free.top+free.bottom)/2-(y0+y1)/2; else if (y1 > free.bottom-pad) dy = free.bottom-pad-y1; else if (y0 < free.top+pad) dy = free.top+pad-y0;
    if (Math.abs(dy) < 1) return;
    revealed ??= {pan:{...pan},zoom,fitted}; fitted = false; pan = {x:pan.x,y:pan.y+dy}; glide(); applyBoardTransform(); drawOverlay();
  }
  let glideTimer = 0;
  function glide() { board.classList.add('gliding'); clearTimeout(glideTimer); glideTimer = setTimeout(() => board.classList.remove('gliding'),340); }
  function applyBoardTransform() { board.style.transform = `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px))`; }
  function fit() { fitted = true; layout(); }
  function schedule() {
    if (launchFramePending || frame || view === 'spatial') return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (view !== 'spatial') renderComposition();
    });
  }
  /* vectors are re-rasterised at screen resolution, so shapes and text stay sharp when you zoom in */
  let forceScale = 0, scaleTimer = 0;
  function renderScale() {
    if (forceScale) return forceScale;
    const [w,h] = dims();
    let s = clamp(zoom*(window.devicePixelRatio || 1),1,4);
    while (s > 1 && w*h*s*s > 24e6) s -= .25;
    return Math.max(1,s);
  }
  function renderComposition() {
    const warnings = R.draw(canvas,doc,gpu,renderScale());
    const warning = warnings[0] ?? '';
    if (warning && warning !== renderWarning) { notice(warning); n0react('warning'); }
    renderWarning = warning;
    $('stageStatus').textContent = warning ? 'Render notice' : 'Live';
    $('stageStatus').title = warning;
    drawOverlay();
  }

  function selectionGeometry(layers = visibleSelection()) {
    const [w,h] = dims();
    if (!layers.length) return null;
    if (layers.length === 1) return R.corners(layers[0],w,h);
    const b = S.union(layers.map(l => R.bounds(l,w,h)));
    return [{x:b.left,y:b.top},{x:b.right,y:b.top},{x:b.right,y:b.bottom},{x:b.left,y:b.bottom}];
  }
  const coarse = () => matchMedia('(pointer:coarse)').matches;
  /* one layer that can be stretched on its own axes: shapes, images and video have a width and height, paths scale their points */
  const stretchOf = l => l && !l.locked && (l.type === 'path' || ((l.type === 'shape' || l.type === 'image' || l.type === 'video') && l.width > 0 && l.height > 0));
  const stretchable = layers => layers.length === 1 && stretchOf(layers[0]);
  /* squeeze or stretch a layer by kx, ky about a fixed point in its own (unscaled, unrotated) space */
  function stretchLayer(g,kx,ky) {
    const {l,piv,snap} = g, [w,h] = dims();
    if (l.type === 'path') {
      l.points = snap.points.map(v => { const o = v.slice(); o[0] = piv.x+(v[0]-piv.x)*kx; o[1] = piv.y+(v[1]-piv.y)*ky; if (v.length > 2) { o[2] = v[2]*kx; o[3] = v[3]*ky; } return o; });
      if (snap.breaks) l.breaks = snap.breaks.slice();
      return;
    }
    l.width = Math.max(1,round(snap.width*kx)); l.height = Math.max(1,round(snap.height*ky));
    /* the centre moves toward the fixed edge; turn that local shift into artboard units */
    const shift = R.place(l,piv.x*(1-kx),piv.y*(1-ky));
    l.x = round(snap.x+shift.x); l.y = round(snap.y+shift.y);
  }
  const xy = p => `${p.x},${p.y}`;
  const rectangle = (a,b) => ({x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),width:Math.abs(a.x-b.x),height:Math.abs(a.y-b.y)});

  /* ---- silhouettes: hover and selection follow the object's real shape, never its bounding box ----
     vector layers (shapes, paths) draw their own path in the overlay SVG; text, images and procedural layers use their alpha mask,
     rendered once per layer revision and drawn on the #hl canvas under the handles. Effect and look chains are not in the mask (approximated). */
  const hl = $('hl'), hlx = hl.getContext('2d'), SIL_CACHE = new Map(), ACCENT = '#f4e9d6';
  const hlScratch = document.createElement('canvas');
  const silKind = l => l.type === 'shape' || ((l.type === 'path' || l.type === 'brush') && l.points?.length) ? 'vector' :
    ['text','image','procedure','chrome','scene'].includes(l.type) ? 'mask' : 'box';
  const silKey = l => [l.id,revision,l.x,l.y,l.scale,l.rotation,l.width,l.height,l.text,l.fontSize,l.letterSpacing,l.font,l.fontWeight,l.crop,l.src?.length,l.points?.length].join('|');
  const hlScale = (w,h) => Math.min(1,1024/Math.max(w,h));
  function maskFor(l,w,h) {
    const key = silKey(l), hit = SIL_CACHE.get(l.id);
    if (hit?.key === key) return hit;
    if (l.type === 'image' && !R.image(l.src).img?.naturalWidth) return null;   /* still decoding: treat as opaque, try again next time */
    const k = hlScale(w,h), cv = document.createElement('canvas');
    cv.width = Math.max(1,Math.round(w*k)); cv.height = Math.max(1,Math.round(h*k));
    const c = cv.getContext('2d',{willReadFrequently:true});
    if (l.type === 'scene') {
      /* 3D is rendered by the GPU path, so cut the silhouette from the layer drawn on its own */
      try { R.draw(cv,{...doc,layers:[{...l,visible:true,opacity:100,blend:'source-over',look:null,start:undefined,dur:undefined}]},gpu,k,true); } catch { return null; }
    } else {
      c.setTransform(k,0,0,k,0,0);
      try { R.drawLayer(c,l,w,h,false); } catch { return null; }
    }
    const entry = {key,cv,c,k};
    SIL_CACHE.delete(l.id); SIL_CACHE.set(l.id,entry);
    if (SIL_CACHE.size > 12) SIL_CACHE.delete(SIL_CACHE.keys().next().value);
    return entry;
  }
  /* is there ink within rPx screen pixels of p? Transparent corners of a bounding box answer no. */
  function opaqueNear(l,p,w,h,rPx) {
    const m = maskFor(l,w,h); if (!m) return true;
    const r = Math.max(1,Math.ceil(rPx/zoom*m.k)), cx = Math.round(p.x*m.k), cy = Math.round(p.y*m.k);
    const x0 = Math.max(0,cx-r), y0 = Math.max(0,cy-r), x1 = Math.min(m.cv.width,cx+r+1), y1 = Math.min(m.cv.height,cy+r+1);
    if (x1 <= x0 || y1 <= y0) return false;
    const d = m.c.getImageData(x0,y0,x1-x0,y1-y0).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 20) return true;
    return false;
  }
  function layerHit(l,p,w,h,tol) {
    if (!R.inside(l,p,w,h,tol) || (l.pictureClip && !R.pictureClipHit(l,p.x,p.y))) return false;
    if (l.type === 'text' || l.type === 'image' || l.type === 'scene') return opaqueNear(l,p,w,h,l.type === 'text' ? 10 : 3);
    return true;
  }
  const hitLayer = (p,w,h) => doc.layers.find(l => !l.locked && layerHit(l,p,w,h,5/zoom));
  function hlReady(w,h) {
    const k = hlScale(w,h), cw = Math.max(1,Math.round(w*k)), ch = Math.max(1,Math.round(h*k));
    if (hl.width !== cw || hl.height !== ch) { hl.width = cw; hl.height = ch; } else hlx.clearRect(0,0,cw,ch);
    return k;
  }
  /* the ring: the mask grown by r pixels, minus the mask itself */
  function hlDraw(l,w,h,mode) {
    const m = maskFor(l,w,h); if (!m) return;
    const k = m.k, r = Math.max(1,1.5*k/zoom);
    hlx.save();
    if (mode === 'hover') { hlx.globalAlpha = .16; hlx.drawImage(m.cv,0,0); hlx.globalAlpha = 1; }
    const s = hlScratch; s.width = m.cv.width; s.height = m.cv.height;
    const c = s.getContext('2d');
    for (let i = 0; i < 12; i++) { const a = i*Math.PI/6; c.drawImage(m.cv,Math.cos(a)*r,Math.sin(a)*r); }
    c.globalCompositeOperation = 'destination-out'; c.drawImage(m.cv,0,0);
    c.globalCompositeOperation = 'source-in'; c.fillStyle = mode === 'hover' ? '#fff' : ACCENT; c.fillRect(0,0,s.width,s.height);
    hlx.globalAlpha = mode === 'hover' ? .55 : .95; hlx.drawImage(s,0,0);
    hlx.restore();
  }
  /* vector silhouette as SVG: class hover-fill (screen-blended lift) or sel-edge (accent line) */
  function silVector(l,w,h,cls) {
    const c = R.center(l,w,h);
    const g = svg('g',{transform:`matrix(${[...StudioKit.matrix(l),c.x,c.y].join(' ')})`});
    const add = (tag,attrs,extra = '') => { const e = document.createElementNS('http://www.w3.org/2000/svg',tag); for (const [a,b] of Object.entries(attrs)) e.setAttribute(a,b); e.setAttribute('class',cls+extra); g.append(e); return e; };
    if (l.type === 'shape') {
      const W = l.width, H = l.height;
      if (l.shape === 'ellipse') add('ellipse',{cx:0,cy:0,rx:W/2,ry:H/2});
      else if (l.shape === 'triangle') add('polygon',{points:`${-W/2},${H/2} 0,${-H/2} ${W/2},${H/2}`});
      else add('rect',{x:-W/2,y:-H/2,width:W,height:H});
    } else {
      const filled = (l.closed || l.breaks) && l.fill, open = !filled && cls === 'hover-fill';
      const e = add('path',{d:R.pathData(l),'fill-rule':'evenodd'},open ? ' line' : '');
      if (open) e.style.strokeWidth = Math.max(l.strokeWidth || 4,6/zoom*100/l.scale);
    }
  }
  function silhouette(l,w,h,mode) {
    const kind = silKind(l);
    if (kind === 'vector') silVector(l,w,h,mode === 'hover' ? 'hover-fill' : 'sel-edge');
    else if (kind === 'mask') hlDraw(l,w,h,mode);
    else svg('polygon',{points:R.corners(l,w,h).map(xy).join(' '),class:mode === 'hover' ? 'hover-fill' : 'sel-edge'});
  }
  const cornerTicks = points => {
    const L = 9/zoom;
    points.forEach((p,i) => {
      const a = points[(i+3)%4], b = points[(i+1)%4];
      const u = {x:a.x-p.x,y:a.y-p.y}, v = {x:b.x-p.x,y:b.y-p.y}, lu = Math.hypot(u.x,u.y) || 1, lv = Math.hypot(v.x,v.y) || 1;
      svg('path',{d:`M${p.x+u.x/lu*L} ${p.y+u.y/lu*L}L${p.x} ${p.y}L${p.x+v.x/lv*L} ${p.y+v.y/lv*L}`,class:'tick'});
    });
  };

  function drawOverlay() {

    overlay.replaceChildren();
    if (view === 'spatial') { hlx.clearRect(0,0,hl.width,hl.height); if (hud) { hud.hidden = true; hudKey = ''; } return; }
    const [w,h] = dims();
    hlReady(w,h);
    if (gridCfg.show) {
      const g = StudioGrid.lines(gridCfg,w,h), o = gridCfg.opacity/100;
      if (g.minor) svg('path',{d:g.minor,class:'grid',style:`opacity:${(o*.55).toFixed(3)}`});
      if (g.major) svg('path',{d:g.major,class:'grid',style:`opacity:${o.toFixed(3)}`});
    }
    for (const gd of gridCfg.guides) svg('line',gd.axis === 'x' ? {x1:gd.at,y1:0,x2:gd.at,y2:h,class:'userguide'} : {x1:0,y1:gd.at,x2:w,y2:gd.at,class:'userguide'});
    if (psel && pselPath) { svg('path',{d:pselPath,class:'ants under'}); svg('path',{d:pselPath,class:'ants'}); }
    function line(x1,y1,x2,y2,cls) { svg('line',{x1,y1,x2,y2,class:cls}); }
    function handle(p,attrs,shape = 'rect') {
      const r = 3.4/zoom, hit = (coarse() ? 22 : 11)/zoom;
      svg(shape,shape === 'circle' ? {cx:p.x,cy:p.y,r,class:'handle'} :
        {x:p.x-r,y:p.y-r,width:r*2,height:r*2,class:'handle'});
      svg('circle',{cx:p.x,cy:p.y,r:hit,class:'hit',...attrs});
    }
    if (hoverId && tool === 'select' && !gesture && !selection.includes(hoverId)) {
      const target = doc.layers.find(l => l.id === hoverId);
      if (target && shown(target) && !target.locked) silhouette(target,w,h,'hover');
    }
    const layers = visibleSelection();
    for (const a of layers) if (a.clip || a.pictureClip) { const t = doc.layers.find(x => x.id === (a.clip || a.pictureClip)); if (t && shown(t)) silhouette(t,w,h,'hover'); }   /* show what a clipped adjustment is clipped to */
    const freeform = layers.length === 1 && layers[0].type === 'gradient' && layers[0].gradient?.kind === 'free' && (tool === 'select' || tool === 'gradient');
    if (freeform) { layers[0].gradient.points.forEach((q,i) => { const c = {x:q.x*w,y:q.y*h}, r = (coarse() ? 13 : 9)/zoom; svg('circle',{cx:c.x,cy:c.y,r:r+1.5/zoom,fill:'#0007'}); svg('circle',{cx:c.x,cy:c.y,r,fill:q.color,stroke:'#fff','stroke-width':2.5/zoom}); svg('circle',{cx:c.x,cy:c.y,r:(coarse() ? 24 : 14)/zoom,class:'hit','data-free':i}); }); }
    const points = freeform ? null : selectionGeometry(layers);
    if (points && (tool === 'select' || tool === 'crop' || tool === 'direct') && gesture?.kind !== 'pinch') {
      if (tool === 'crop') svg('polygon',{points:points.map(xy).join(' '),class:'outline'});
      else {
        if (!mobile.matches) for (const l of layers) silhouette(l,w,h,'select');   /* on a small screen the box is enough; a halo smudges the letters */
        if (layers.length > 1) svg('polygon',{points:points.map(xy).join(' '),class:'groupbox'});
      }
      if (editAnchors && layers[0]?.type === 'path' && (tool === 'select' || tool === 'direct')) {
        const l = layers[0], c = R.center(l,w,h);
        const world = (x,y) => {
          const p = R.place(l,x,y);
          return {x:c.x+p.x,y:c.y+p.y};
        };
        l.points.forEach((pt,i) => {
          const [x,y] = pt, o = StudioPath.outOf(pt), n = StudioPath.inOf(pt), p = world(x,y), q = world(x+o[0],y+o[1]), b = world(x+n[0],y+n[1]);
          const has = StudioPath.hasHandles(pt), stub = !has && i === anchorSel ? world(x+20*100/l.scale/zoom,y) : null;
          if (has) { line(b.x,b.y,p.x,p.y,'outline'); line(p.x,p.y,q.x,q.y,'outline'); handle(b,{'data-anchor':i,'data-tangent':'in'},'circle'); handle(q,{'data-anchor':i,'data-tangent':'out'},'circle'); }
          else if (stub) { line(p.x,p.y,stub.x,stub.y,'outline'); handle(stub,{'data-anchor':i,'data-tangent':'out'},'circle'); }
          handle(p,{'data-anchor':i});
          if (i === anchorSel) svg('circle',{cx:p.x,cy:p.y,r:7/zoom,class:'handle selected'});
        });
      } else if (tool === 'select') {
        cornerTicks(points);
        /* rotate ring first (under the corner grips): grab just outside any corner to turn, no need to find the top handle */
        const ring = (coarse() ? 46 : 30)/zoom;
        points.forEach(p => svg('circle',{cx:p.x,cy:p.y,r:ring,class:'hit rot','data-handle':'rotate'}));
        if (stretchable(layers)) [[0,1],[1,2],[2,3],[3,0]].forEach(([a,b],i) => {
          const m = midpoint(points[a],points[b]), r = 3.4/zoom, edge = Math.hypot(points[a].x-points[b].x,points[a].y-points[b].y);
          if (edge*zoom < 34) return;
          svg('rect',{x:m.x-r,y:m.y-r,width:r*2,height:r*2,class:'handle edge'});
          svg('circle',{cx:m.x,cy:m.y,r:(coarse() ? 20 : 11)/zoom,class:'hit edgehit','data-handle':'e'+i});
        });
        points.forEach((p,i) => handle(p,{'data-handle':i}));
        const top = midpoint(points[0],points[1]), bottom = midpoint(points[2],points[3]);
        const length = Math.hypot(top.x-bottom.x,top.y-bottom.y) || 1;
        const turn = {x:top.x+(top.x-bottom.x)*23/(length*zoom),y:top.y+(top.y-bottom.y)*23/(length*zoom)};
        line(top.x,top.y,turn.x,turn.y,'outline');
        handle(turn,{'data-handle':'rotate'},'circle');
      }
    }
    for (const guide of guides) {
      const {at,from,to,axis,ranges,gap} = guide;
      if (ranges) {
        for (const [a,b] of ranges) {
          if (axis === 'x') line(a,at,b,at,'guide');
          else line(at,a,at,b,'guide');
          const label = svg('text',{x:axis === 'x' ? (a+b)/2 : at+6/zoom,
            y:axis === 'x' ? at-5/zoom : (a+b)/2,'font-size':10/zoom,
            'stroke-width':3/zoom,'text-anchor':axis === 'x' ? 'middle' : 'start'});
          label.textContent = Math.round(gap)+' px';
        }
      } else if (axis === 'x') line(at,from,at,to,'guide');
      else line(from,at,to,at,'guide');
    }
    for (const m of retouch?.marks(zoom,tool) || []) {
      if (m.kind === 'ring') { svg('circle',{cx:m.x,cy:m.y,r:m.r,class:'brushring under'}); svg('circle',{cx:m.x,cy:m.y,r:m.r,class:'brushring'}); }
      else if (m.kind === 'cross') { const r = 11/zoom; line(m.x-r,m.y,m.x+r,m.y,'outline'); line(m.x,m.y-r,m.x,m.y+r,'outline'); svg('circle',{cx:m.x,cy:m.y,r:r*.7,class:'brushring'}); }
      else if (m.kind === 'quad') svg('polygon',{points:m.points.map(xy).join(' '),class:'outline'});
      else svg('circle',{cx:m.x,cy:m.y,r:(coarse() ? 9 : 6)/zoom,class:'handle'});
    }
    if (draft?.line) {
      if (draft.paint) svg('line',{x1:draft.x1,y1:draft.y1,x2:draft.x2,y2:draft.y2,stroke:draft.paint,'stroke-width':draft.thick,'stroke-linecap':'round',class:'ghost'});
      svg('line',{x1:draft.x1,y1:draft.y1,x2:draft.x2,y2:draft.y2,class:'draft'});
    } else if (draft?.path) {
      if (draft.paint) svg('path',{d:draft.path,fill:draft.paint,stroke:draft.edge||'none','stroke-width':draft.edgeWidth||0,class:'ghost'});
      svg('path',{d:draft.path,class:'draft'});
    }
    else if (draft) svg(draft.points ? 'polygon' : 'rect',{...draft,class:'draft'});
    if (pen.length) {
      const tail = hover && gesture?.kind !== 'pen' ? [[hover.x,hover.y,0,0]] : [];
      svg('path',{d:R.pathData({points:[...pen,...tail]}),class:'draft'});
      for (const [x,y,dx,dy] of pen) {
        if (dx || dy) line(x-dx,y-dy,x+dx,y+dy,'outline');
        svg('circle',{cx:x,cy:y,r:3.4/zoom,class:'handle'});
      }
    }
    syncHud();
  }

  let hudHidden = false;   /* click the active drawing tool again to put its options away, and again to bring them back */
  /* floating controls for a phone: ratio lock while sizing, point tools while drawing or editing a vector */
  hud = document.createElement('div');
  hud.className = 'xhud'; hud.setAttribute('role','toolbar'); hud.setAttribute('aria-label','Canvas controls');
  hud.addEventListener('pointerdown',e => e.stopPropagation());
  hud.addEventListener('touchstart',e => e.stopPropagation(),{passive:true});
  // Keep controls outside the hit area, including when the graph shares the stage.
  stage.after(hud);
  /* keep the floating controls above the tool dock, wherever the dock sits at this size */
  const placeHud = () => {
    const host = hud.offsetParent, dock = $('tools');
    if (!host || !dock || !dock.offsetHeight) { host?.style.removeProperty('--stagefoot'); return; }
    const gap = host.getBoundingClientRect().bottom - dock.getBoundingClientRect().top;
    host.style.setProperty('--stagefoot',Math.max(0,Math.round(gap))+'px');
  };
  new ResizeObserver(placeHud).observe(document.body); new ResizeObserver(placeHud).observe($('tools'));
  // Opening the graph or timeline moves the dock without changing its own size.
  // Track the artwork viewport as well, so contextual tools never cover the timeline.
  new ResizeObserver(placeHud).observe(stage);
  new MutationObserver(placeHud).observe(hud,{attributes:true,attributeFilter:['hidden']});
  function addPointNext() {
    const l = editable(); if (!l || !l.points?.length) return;
    const n = l.points.length, i = anchorSel < 0 ? n-1 : anchorSel, seg = !l.closed && i >= n-1 ? n-2 : i;
    if (seg < 0) return;
    change(() => { const r = StudioPath.split(l.points,!!l.closed,seg,.5,l.breaks); l.points = r.points; if (r.breaks) l.breaks = r.breaks; anchorSel = r.index; contextKey = ''; });
  }
  /* ---- the phone's contextual bar: what you can do to the thing you just tapped, as labelled icons in one scrolling row.
     A number (opacity, size…) takes the row over as one long slider, then hands it back. ---- */
  let hudMode = null, hudLive = false, retouch = null, pro = null;
  const hudIcons = {edit:'<path d="M5.500 7V5h10v2M10.500 5v14M8 19h5"/><path d="M18.500 11v9M17 11h3M17 20h3"/>',font:'<path d="M4 18 9 6l5 12M5.700 14h6.600"/><path d="M20 18v-6M20 15a2.500 2.500 0 1 0-5 0 2.500 2.500 0 0 0 5 0z"/>',
    size:'<path d="M4 9V6h10v3M9 6v12M14 14v-2h6v2M17 12v6"/>',opacity:'<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>',fill:'<path d="M12 4s6 6.400 6 10.200A6 6 0 0 1 6 14.200C6 10.400 12 4 12 4z"/><path d="M6.300 14h11.400"/>',
    blend:'<circle cx="9.500" cy="12" r="5.500"/><circle cx="14.500" cy="12" r="5.500"/>',effects:'<path d="M12 4l1.700 5.300L19 11l-5.300 1.700L12 18l-1.700-5.300L5 11l5.300-1.700z"/><path d="M18.500 16v4M16.500 18h4"/>',adjust:'<path d="M5 8h8M17 8h2M5 16h2M11 16h8"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>',
    crop:'<path d="M7 3v14h14M3 7h14v14"/>',mask:'<rect x="4" y="5" width="16" height="14" rx="2.500"/><circle cx="12" cy="12" r="3.500"/>',duplicate:'<rect x="4" y="4" width="11" height="11" rx="2.500"/><path d="M9 18v0a2.500 2.500 0 0 0 2.500 2.500H18A2.500 2.500 0 0 0 20.500 18v-6.500A2.500 2.500 0 0 0 18 9"/>',
    up:'<path d="M12 19V6M7 11l5-5 5 5"/>',down:'<path d="M12 5v13M7 13l5 5 5-5"/>',bin:'<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 13h9l1-13"/>',group:'<rect x="4" y="4" width="16" height="16" rx="3" stroke-dasharray="3 2.500"/><rect x="8" y="8" width="8" height="8" rx="1.500"/>',merge:'<path d="M6 4v5l6 5 6-5V4M12 14v6"/>',
    align:'<path d="M4 4v16M8 8h12M8 15h7"/>',points:'<path d="M5 18C5 9 19 15 19 6"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/>',ratio:'<rect x="4" y="6" width="16" height="12" rx="2"/><path d="M8 14v-2.500h2.500M16 10v2.500h-2.500"/>',back:'<path d="M14.500 6 8.500 12l6 6"/>',lock:'<rect x="5.500" y="11" width="13" height="9" rx="2"/><path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>',outline:'<rect x="5" y="5" width="14" height="14" rx="3" stroke-width="3"/>',motion:'<path d="M4 12h3l2-6 4 12 2.500-6H20"/>',retouch:'<path d="m13.500 6.500 4 4L9 19l-4-4z"/><path d="M10 10l4 4"/>',spacing:'<path d="M4 5v14M20 5v14M8 15l4-8 4 8M9.500 12.500h5"/>',line:'<path d="M12 5v14M9.500 7.500 12 5l2.500 2.500M9.500 16.500 12 19l2.500-2.500M4 6h2M4 12h2M4 18h2M18 6h2M18 12h2M18 18h2"/>',options:'<circle cx="6" cy="12" r="1.500" fill="currentColor"/><circle cx="12" cy="12" r="1.500" fill="currentColor"/><circle cx="18" cy="12" r="1.500" fill="currentColor"/>'};
  function hudChip(icon,label,run,opts = {}) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'hchip'+(opts.danger ? ' danger' : '');
    b.innerHTML = opts.swatch ? '<i class="hsw"></i>' : `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${hudIcons[icon] || ''}</svg>`;
    if (opts.swatch) b.firstChild.style.background = opts.swatch;
    b.append(Object.assign(document.createElement('span'),{textContent:label})); b.disabled = !!opts.off;
    if (opts.pressed !== undefined) b.setAttribute('aria-pressed',String(opts.pressed));
    b.onclick = () => { navigator.vibrate?.(8); run(b); }; hud.append(b); return b;
  }
  /* a colour chip opens the system picker and previews live; one visit is one undo step */
  function hudColour(label,value,set) {
    const wrap = document.createElement('label'); wrap.className = 'hchip'; wrap.innerHTML = '<i class="hsw"></i>'; wrap.firstChild.style.background = value;
    const input = Object.assign(document.createElement('input'),{type:'color',value}); input.setAttribute('aria-label',label); let before = null;
    input.oninput = () => { before ??= capture(); hudLive = true; set(input.value); wrap.firstChild.style.background = input.value; schedule(); };
    input.onchange = () => { before ??= capture(); set(input.value); rememberColor(input.value); hudLive = false; contextKey = ''; const b = before; before = null; finish(b); };
    wrap.append(input,Object.assign(document.createElement('span'),{textContent:label})); hud.append(wrap);
  }
  const hudBack = run => { const b = hudChip('back','Back',run); b.classList.add('hback'); b.setAttribute('aria-label','Back'); return b; };
  function hudSlider({label,min,max,step = 1,get,set,unit = '%',live}) {
    hudBack(() => { hudMode = null; hudKey = ''; syncHud(); });
    const box = document.createElement('div'); box.className = 'hslide';
    const name = Object.assign(document.createElement('span'),{textContent:label}), out = document.createElement('output'), input = Object.assign(document.createElement('input'),{type:'range',min,max,step,value:get(),className:'slider'});
    input.setAttribute('aria-label',label); const show = () => { out.textContent = Math.round(get()*100)/100+unit; }; let before = null; show();
    input.oninput = () => { if (!live) before ??= capture(); hudLive = true; set(input.valueAsNumber); show(); if (!live) schedule(); };
    input.onchange = () => { hudLive = false; if (live) { live(); return; } contextKey = ''; const b = before; before = null; if (b) finish(b); };
    out.onclick = () => { const v = prompt(label,String(Math.round(get()))); if (v === null || !Number.isFinite(+v)) return; const n = clamp(+v,min,max); if (live) { set(n); live(); } else change(() => set(n)); contextKey = ''; hudKey = ''; syncHud(); };
    box.append(name,input,out); hud.append(box);
  }
  const fillOf = l => l.fillOpacity ?? 100, setFill = (l,v) => { if (v >= 100) delete l.fillOpacity; else l.fillOpacity = v; };
  const canFade = l => l && !['background','crt','group'].includes(l.type);
  function hudFonts(l) {
    hudBack(() => { hudMode = null; hudKey = ''; syncHud(); });
    for (const [name] of StudioFonts.list) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'hfont'; b.textContent = {'sans-serif':'Sans','serif':'Serif','monospace':'Mono'}[name] || name;
      b.setAttribute('aria-pressed',String(l.font === name)); b.dataset.font = name;
      b.onclick = () => { navigator.vibrate?.(8); useFont(l,name); hud.querySelectorAll('.hfont').forEach(x => x.setAttribute('aria-pressed',String(x === b))); }; hud.append(b);
    }
    /* faces load as they scroll into view, so opening the row costs nothing */
    const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); const f = e.target.dataset.font; Promise.resolve(StudioFonts.load(f,400)).then(() => { e.target.style.fontFamily = StudioFonts.css(f); },() => {}); } },{root:hud,rootMargin:'0px 200px'});
    hud.querySelectorAll('.hfont').forEach(b => io.observe(b)); requestAnimationFrame(() => hud.querySelector('.hfont[aria-pressed=true]')?.scrollIntoView({inline:'center',block:'nearest'}));
  }
  /* chips that open a Pro tools panel; only the ones that fit what is selected show up */
  function proChip(kind,label) { if (!pro?.available().includes(kind)) return; const b = hudChip('',label,() => pro.open(kind)); b.querySelector('svg').innerHTML = pro.icon(kind); b.dataset.pro = kind; }
  function quickRow() {
    const find = hudChip('','Search',() => pro.finder()); find.querySelector('svg').innerHTML = pro.icon('find'); find.setAttribute('aria-label','Search every tool');
    for (const c of pro.quick()) { const b = hudChip('',c.title.replace(/…$|\s*\(.*$/g,'').replace(/^(Import) .*/,'$1'),c.go); b.title = c.title; const s = b.querySelector('svg'); s.outerHTML = c.svg; }
    const mine = hudChip('','Your space',() => pro.openSpace()); mine.querySelector('svg').innerHTML = pro.icon('space');
  }
  const hudGo = mode => () => { hudMode = mode; hudKey = ''; syncHud(); };
  function phoneSelection(ls) {
    const l = ls[0], one = ls.length === 1, each = f => v => ls.forEach(x => f(x,v));
    const modes = {
      opacity:{label:'Opacity',min:0,max:100,get:() => l.opacity,set:each((x,v) => { x.opacity = v; })},
      fill:{label:'Fill',min:0,max:100,get:() => fillOf(l),set:each(setFill)},
      size:{label:'Text size',min:8,max:600,unit:'',get:() => l.fontSize,set:v => { l.fontSize = v; }},
      spacing:{label:'Letter spacing',min:-150,max:800,unit:'',get:() => l.letterSpacing || 0,set:v => { if (v) l.letterSpacing = v; else delete l.letterSpacing; }},
      leading:{label:'Line height',min:.6,max:2.5,step:.02,unit:'×',get:() => l.lineHeight || 1.16,set:v => { l.lineHeight = v; }},
      outline:{label:'Outline',min:0,max:80,unit:' px',get:() => l.strokeWidth || 0,set:v => { l.strokeWidth = v; if (v && !/^#[0-9a-f]{6}$/i.test(l.stroke || '')) l.stroke = '#ffffff'; }}
    };
    if (hudMode === 'font' && l.type === 'text') { hudFonts(l); return; }
    if (hudMode && modes[hudMode]) { hudSlider(modes[hudMode]); return; }
    hudMode = null;
    if (!one) {
      hudChip('group','Group',groupLayers); hudChip('merge','Merge',() => mergeLayers('selected'));
      proChip('combine','Combine'); proChip('arrange','Align');
    } else {
      if (l.type === 'text') { hudChip('edit','Edit',() => startTextEdit(l)); hudChip('font','Font',hudGo('font')); hudChip('size','Size',hudGo('size')); }
      if (l.type === 'image') { hudChip('retouch','Retouch',() => setTool('retouch')); hudChip('crop','Crop',() => setTool('crop')); const b = hudChip('','Distort',() => startDistort(l)); b.querySelector('svg').innerHTML = '<path d="M5 7 19 4v16L5 16z"/><path d="M12 5.500v12.500M5 11.500l14 .5"/>'; }
      if (l.type === 'path') hudChip('points','Points',toggleAnchors);
      if (/^#[0-9a-f]{6}$/i.test(l.fill || '') && ['shape','text','path','background'].includes(l.type)) hudColour('Colour',l.fill,v => { l.fill = v; });
      else if (/^#[0-9a-f]{6}$/i.test(l.stroke || '')) hudColour('Stroke',l.stroke,v => { l.stroke = v; });
    }
    if (one) { proChip('shape','Shape'); proChip('type','Style'); proChip('curve','Curve'); proChip('trace','Trace'); }
    proChip('paint','Fill'); proChip('stroke','Stroke');
    if (ls.every(canFade)) { hudChip('opacity','Opacity',hudGo('opacity')); hudChip('fill','Fill %',hudGo('fill')); hudChip('blend','Blend',() => document.querySelector('.blendbtn')?.click()); }
    if (one && compatible(l)) hudChip('effects','Effects',openEffects);
    if (one) hudChip('adjust','Adjust',() => setSheet('adjust'));
    if (one && StudioLayerFx.canMask(l)) hudChip('mask','Mask',() => maskMenu(l));
    if (one && l.type === 'text') { hudChip('spacing','Spacing',hudGo('spacing')); hudChip('line','Leading',hudGo('leading')); }
    if (one && l.type === 'text') hudChip('outline','Outline',hudGo('outline'));
    if (one) proChip('path','Path'); proChip('transform','Flip'); if (one) proChip('repeat','Repeat');
    hudChip('motion','Animate',() => window.n0iseMotionPanel?.show('in'));
    if (one && stretchable(ls)) hudChip('ratio',constrain ? 'Ratio' : 'Free',() => { constrain = !constrain; notice(constrain ? 'Corners keep the shape. Drag a side to stretch.' : 'Corners stretch freely.'); contextKey = ''; hudKey = ''; syncHud(); syncInspector(); },{pressed:constrain});
    hudChip('duplicate','Duplicate',duplicateLayers); hudChip('up','Forward',() => reorder(-1),{off:!canReorder(-1)}); hudChip('down','Back',() => reorder(1),{off:!canReorder(1)});
    hudChip('lock','Lock',() => change(() => ls.forEach(x => { x.locked = true; }))); hudChip('bin','Delete',remove,{danger:true});
  }
  /* Retouch: one row of brushes, one row of size and strength, always both in reach */
  let brushScroll = 0;
  function retouchHud() {
    const row = document.createElement('div'), ctl = document.createElement('div'), m = retouch.mode(); row.className = 'rtrow'; ctl.className = 'rtctl'; hud.append(row,ctl);
    const into = (box,make) => { const el = make(); box.append(el); return el; };
    for (const [id,label,tip] of retouch.MODES) {
      const b = into(row,() => hudChip('',label,() => { toolOpts.rtMode = id; saveOpts(); hudKey = ''; notice(tip); syncHud(); },{pressed:m === id})); b.title = tip; b.dataset.rt = id; b.querySelector('svg').innerHTML = retouch.ICON[id];
    }
    if (m === 'paint') into(ctl,() => { hudColour('Colour',paintColor,setPaint); return hud.lastElementChild; });
    if (m === 'clone') into(ctl,() => hudChip('points','Source',() => retouch.armSource()));
    for (const [label,key,min,max] of [['Size','rtSize',2,600],['Strength','rtFlow',1,100]]) {
      const box = document.createElement('label'); box.className = 'rtslide'; const name = document.createElement('span'), input = Object.assign(document.createElement('input'),{type:'range',className:'slider',min:0,max:1000});
      /* size answers finely at the small end, where it matters */
      const curve = key === 'rtSize', put = v => curve ? Math.round(1000*Math.sqrt((v-min)/(max-min))) : Math.round(1000*(v-min)/(max-min)), get = t => Math.round(curve ? min+(max-min)*(t/1000)**2 : min+(max-min)*t/1000);
      input.value = put(toolOpts[key]); input.setAttribute('aria-label',label); const show = () => { name.textContent = label+' '+toolOpts[key]; }; show();
      input.oninput = () => { toolOpts[key] = get(input.valueAsNumber); show(); if (curve) { const [w,h] = dims(); draft = {path:circlePath(w/2-pan.x/zoom,h/2-pan.y/zoom,toolOpts.rtSize/2)}; hudLive = true; drawOverlay(); hudLive = false; } };
      input.onchange = () => { saveOpts(); draft = null; hudLive = true; drawOverlay(); hudLive = false; }; box.append(name,input); ctl.append(box);
    }
    into(ctl,() => hudChip('options','More',() => toolPalette('retouch',hud)));
    row.scrollLeft = brushScroll; row.onscroll = () => { brushScroll = row.scrollLeft; };
    requestAnimationFrame(() => { const on = row.querySelector('[aria-pressed=true]'); if (on && (on.offsetLeft < row.scrollLeft || on.offsetLeft+on.offsetWidth > row.scrollLeft+row.clientWidth)) row.scrollLeft = on.offsetLeft-row.clientWidth/2+on.offsetWidth/2; });
  }
  const circlePath = (x,y,r) => `M ${x-r} ${y} a ${r} ${r} 0 1 0 ${r*2} 0 a ${r} ${r} 0 1 0 ${-r*2} 0`;
  function selectionHud() {
    const again = f => () => { f(); hudKey = ''; syncHud(); };
    for (const [mode,label,icon] of [['replace','New','mask'],['add','Add','group'],['subtract','Take away','crop']]) hudChip(icon,label,again(() => { toolOpts.selMode = mode; saveOpts(); }),{pressed:toolOpts.selMode === mode});
    if (!psel) { hudChip('options','Options',() => toolPalette(tool,hud)); return; }
    const b = hudChip('','Remove',() => retouch.removeSelection()); b.querySelector('svg').innerHTML = retouch.ICON.remove;
    hudChip('mask','Mask',pselMakeMask); hudChip('duplicate','Copy',pselCopyLayer); hudChip('fill','Fill',pselFillLayer); hudChip('opacity','Invert',pselInvert); hudChip('blend','Feather',() => pselFeather(6)); hudChip('size','Grow',() => pselGrow(3)); hudChip('options','Options',() => toolPalette(tool,hud)); hudChip('bin','Deselect',() => setPsel(null));
  }
  function maskMenu(l) {
    const [w,h] = dims();
    menu('Mask '+layerLabel(l),[
      ...(psel ? [['Use the pixel selection',pselMakeMask]] : []),
      ['Paint the mask',() => { toolOpts.rtMode = 'maskhide'; saveOpts(); setTool('retouch'); }],
      ['Fade out',() => change(() => { l.mask = StudioLayerFx.newMask('gradient',w,h); contextKey = ''; })],
      ['Rectangle',() => change(() => { l.mask = StudioLayerFx.newMask('rect',w,h); contextKey = ''; })],
      ['Ellipse',() => change(() => { l.mask = StudioLayerFx.newMask('ellipse',w,h); contextKey = ''; })],
      ...(l.mask ? [['Invert the mask',() => change(() => { l.mask.invert = !l.mask.invert; contextKey = ''; })],['Remove the mask',() => change(() => { delete l.mask; contextKey = ''; })]] : [])
    ]);
  }
  function syncHud() {
    if (!hud || hudLive) return;
    const hasArtwork = doc.layers.some(l => l.type !== 'background');
    stageFrame.classList.toggle('has-artwork',hasArtwork);
    const showEmpty = !hasArtwork && !doc.artboardLocked && tool === 'select' && (!mobile.matches || sheet === 'canvas') && view === 'canvas';
    if (emptyCanvas.hidden === showEmpty) emptyCanvas.hidden = !showEmpty;
    const l = visibleSelection()[0], editing = editAnchors && l?.type === 'path' && !l.locked && (tool === 'select' || tool === 'direct');
    const penning = tool === 'pen', sizing = tool === 'select' && !editAnchors && stretchable(visibleSelection());
    const sel = editing && anchorSel >= 0 ? l.points[anchorSel] : null;
    const drawing = DRAW_TOOLS.includes(tool);
    pro?.sync();
    const key = [mobile.matches,hudMode,mobile.matches && !l && localStorage.getItem('n0ise.quick'),!!pro,hasArtwork,toolOpts.rtMode,mobile.matches && [l?.opacity,l?.fillOpacity,l?.fontSize,l?.strokeWidth,!!l?.mask,canReorder(-1),canReorder(1)].join(),hudHidden,doc.artboardLocked,tool,shape,paintColor,selection.join(","),l?.locked,l?.type,l?.fill,l?.stroke,drawing && pickArmed,returnToSelect,editing,penning,sizing,constrain,pen.length,anchorSel,sel && StudioPath.isSmooth(sel),editing && l.closed].join('|');
    if (key === hudKey && hud.targetLayer === l) { hud.hidden = !hud.children.length || (sheet !== 'canvas' && mobile.matches); return; }
    const keepAt = hud.dataset.of === (l?.id || '')+tool ? hud.scrollLeft : 0; hud.dataset.of = (l?.id || '')+tool;
    if (hud.targetLayer?.id !== l?.id) hudMode = null;
    hud.targetLayer = l; hudKey = key; hud.replaceChildren(); requestAnimationFrame(() => { if (!hudMode) hud.scrollLeft = keepAt; });
    const btn = (label,run,opts = {}) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.disabled = !!opts.off;
      if (opts.pressed !== undefined) b.setAttribute('aria-pressed',String(opts.pressed));
      b.onclick = () => { navigator.vibrate?.(8); run(); };
      hud.append(b);
    };
    const colour = (value,label,apply) => {
      const input = document.createElement('input');
      input.type = 'color'; input.value = value;
      input.title = label; input.setAttribute('aria-label',label);
      input.onchange = () => { apply(input.value); syncHud(); };
      hud.append(input);
    };
    if (drawing && !hudHidden) {
      const name = {brush:'Brush',eraser:'Eraser',pen:'Pen',text:'Text',shape:'Shape',line:'Line',gradient:'Gradient'}[tool];
      const tag = document.createElement('span'); tag.className = 'xlabel';
      tag.textContent = returnToSelect || mobile.matches ? name : name+' · stays on · Esc to exit';
      tag.title = 'Hold Cmd or Ctrl and click to select the object under the pointer';
      hud.append(tag);
      if (tool !== 'eraser') colour(paintColor,'Drawing colour',setPaint);
      const slider = PALETTES[tool]?.find(row => row[0] === 'range');
      if (slider && !pen.length) {
        const [,label,key,min,max] = slider;
        const input = document.createElement('input'), out = document.createElement('output');
        input.type = 'range'; input.min = min; input.max = max; input.value = toolOpts[key];
        input.setAttribute('aria-label',label);
        const read = () => { out.textContent = key === 'textSize' && !toolOpts[key] ? 'Auto' : toolOpts[key]+'px'; };
        input.oninput = () => { toolOpts[key] = input.valueAsNumber; read(); };
        input.onchange = saveOpts;
        read(); hud.append(input,out);
      }
      if (!pen.length) btn(tool === 'shape' ? V.shapes[shape] : 'Options',() => toolPalette(tool,hud));

      btn('Select',() => { pickArmed = !pickArmed; hudKey = ''; notice(pickArmed ? 'Tap an object to select it.' : 'Select off.'); syncHud(); },{pressed:pickArmed});
    }
    if (mobile.matches && tool === 'select' && l && !editing && !doc.artboardLocked) {
      if (l.locked) hudChip('lock','Unlock',() => change(() => visibleSelection().forEach(x => { x.locked = false; }))); else phoneSelection(visibleSelection());
    } else if (tool === 'select' && l && !editing && !l.locked && !doc.artboardLocked) {
      if (selection.length === 1) {
        if (l.type === 'text') btn('Edit text',() => startTextEdit(l));
        if (l.type === 'image') { btn('Retouch',() => setTool('retouch')); btn('Crop',() => setTool('crop')); btn('Distort',() => startDistort(l)); }
        if (l.type === 'path') btn('Points',toggleAnchors);
        const prop = StudioDocument.solidFill(l) ? 'fill' : /^#[0-9a-f]{6}$/i.test(l.stroke) ? 'stroke' : null;
        if (prop) colour(l[prop],prop === 'fill' ? 'Fill colour' : 'Stroke colour',v => change(() => {
        l[prop] = v; rememberColor(v); contextKey = '';   /* a committed canvas edit also refreshes the inspector's hex and swatch */
      }));
      } else btn('Group',groupLayers);
      btn('Duplicate',duplicateLayers);
      btn('Raise',() => reorder(-1));
      btn('Lower',() => reorder(1));
    }
    if (sizing && !mobile.matches) btn(constrain ? 'Ratio locked' : 'Ratio free',() => { constrain = !constrain; notice(constrain ? 'Corners keep the shape. Drag a side to stretch.' : 'Corners stretch freely.'); contextKey = ''; syncHud(); syncInspector(); },{pressed:constrain});
    if (pro && !l && tool === 'select' && mobile.matches && !doc.artboardLocked && hasArtwork) quickRow();
    if (penning && pen.length) {
      btn('Undo point',() => { pen.pop(); drawOverlay(); });
      btn('Close path',() => penFinish(true),{off:pen.length < 3});
      btn('Finish',() => penFinish(false),{off:pen.length < 2});
      btn('Cancel',() => { pen = []; hover = null; hudKey = ''; drawOverlay(); syncHud(); notice('Path cancelled.'); });
    }
    if (editing) {
      btn('Add point',addPointNext);
      btn(sel && StudioPath.isSmooth(sel) ? 'Corner' : 'Smooth',toggleSmooth,{off:!sel});
      btn('Delete',deleteAnchor,{off:!sel});
      btn(l.closed ? 'Open' : 'Close',toggleClosed);
      btn('Done',toggleAnchors);
    }
    if (tool === 'retouch') retouchHud();
    if (tool === 'distort') { btn('Cancel',() => { retouch.distortDone(false); setTool('select'); }); const tag = document.createElement('span'); tag.className = 'xlabel'; tag.textContent = 'Drag the corners'; hud.append(tag); btn('Apply',async () => { await retouch.distortDone(true); setTool('select'); },{pressed:true}); }
    if (tool === 'marquee' || tool === 'wand') selectionHud();
    hud.classList.toggle('tworow',tool === 'retouch');
    hud.hidden = !hud.children.length || (sheet !== 'canvas' && mobile.matches);
  }
  function startDistort(l) { if (retouch.busy) { retouch.settle().then(() => startDistort(l)); return; } if (retouch.distort(l)) { setTool('distort'); notice('Drag the corners. Apply when it looks right.'); } }
  function setTool(next) {
    if (tool === 'distort' && next !== 'distort' && retouch.distorting) retouch.distortDone(false);
    if (tool === 'retouch' && next !== 'retouch') retouch.settle().then(() => { if (tool !== 'retouch') retouch.close(); });
    if (next !== tool) hudHidden = false;
    if (tool === 'pen' && next !== 'pen') { pen = []; hover = null; }
    if (next !== 'select' && next !== 'direct') editAnchors = false;
    if (next !== tool) n0react('tool', next === 'select' ? 'Back to select.' : `${next} tool. Let's go.`);
    tool = next;
    pickArmed = false; hudKey = '';
    stage.dataset.tool = tool;
    stateButtons('[data-tool]',tool,'tool');
    const picker = document.querySelector('[data-tool="picker"]');
    if (picker) {
      picker.style.setProperty('--paint-color',paintColor);
      picker.title = `Eyedropper · current ${paintColor}`;
    }
    drawOverlay();
  }
  function setView(next) {
    if (next === 'spatial' && (activeLayer()?.type !== 'scene' || !gpu?.supportedAsset(activeLayer().asset))) return;
    if (next === 'spatial' && view !== 'spatial') {
      graph.clear();
      if (frame) { cancelAnimationFrame(frame); frame = 0; }
      fitted = true;
      setSheet('canvas');
    } else if (view === 'spatial' && next !== 'spatial') {
      gpu?.exit();
    }
    view = next;
    $('stage').classList.toggle('viewcanvas',view === 'canvas' || view === 'spatial');
    $('stage').classList.toggle('viewgraph',view === 'graph');
    $('stage').classList.toggle('viewspatial',view === 'spatial');
    $('spatialCanvas').classList.toggle('hidden',view !== 'spatial');
    canvas.classList.toggle('hidden',view === 'spatial');
    $('export').disabled = view === 'spatial';
    $('stageStatus').textContent = view === 'spatial' ? 'Drag a ring to rotate' : 'Live';
    refreshGraphLayer();
    stateButtons('[data-view]',view,'view');
    requestAnimationFrame(() => { layout(); graph.render(); });
    syncInspector(); syncProcEmbed();
    schedule();
  }
  function setSheet(next) {
    if (next === 'adjust' && !mobile.matches) next = 'canvas';
    if (next === 'adjust' && (view === 'graph' || view === 'split')) setView('canvas');   /* the tray adjusts the artwork, so the artwork must be what is on screen */
    const was = sheet === 'adjust';
    sheet = next; adjMore = false;
    for (const name of ['left','right']) $(name).classList.toggle('mobileopen',name === sheet);
    stateButtons('[data-mobile]',sheet,'mobile');
    adjustTrayMode(was);
    hudMode = null; hudKey = ''; syncHud();
    if (mobile.matches) requestAnimationFrame(() => reveal(sheet !== 'canvas'));
  }
  /* ---- phone panels: a grab handle on top of Layers and Inspector. Drag it (or the panel head) to size the panel against the
     picture: it follows the finger, snaps to short, half or tall on release, and a fling or drag below the short stop closes it.
     A tap on the handle toggles between half and tall. The height is remembered per panel. ---- */
  (() => {
    const stops = [.3,.5,.86], saved = {};
    try { Object.assign(saved,JSON.parse(localStorage.getItem('n0studio.paneh') || '{}')); } catch {}
    for (const pane of [$('left'),$('right')]) {
      const grab = document.createElement('div');
      grab.className = 'pane-grab'; grab.setAttribute('role','slider'); grab.tabIndex = 0;
      grab.setAttribute('aria-label',(pane.id === 'left' ? 'Layers' : 'Inspector')+' panel height. Drag, or use the arrow keys');
      grab.setAttribute('aria-valuemin','30'); grab.setAttribute('aria-valuemax','86');
      pane.prepend(grab);
      const host = () => pane.parentElement.getBoundingClientRect().height || innerHeight;
      const apply = f => { pane.style.setProperty('--pane-h',(f*100).toFixed(2)+'%'); grab.setAttribute('aria-valuenow',String(Math.round(f*100))); };
      apply(saved[pane.id] ?? .5);
      let drag = null;
      const start = e => {
        if (!mobile.matches || e.button > 0) return;
        if (e.target.closest('button,input,select,textarea,a') && !e.target.closest('.pane-grab')) return;
        drag = {y:e.clientY,h:pane.getBoundingClientRect().height,t:performance.now(),v:0,lastY:e.clientY,moved:false,id:e.pointerId};
        e.currentTarget.setPointerCapture?.(e.pointerId);
        pane.classList.add('pane-dragging');
      };
      const move = e => {
        if (!drag || e.pointerId !== drag.id) return;
        const dy = e.clientY-drag.y, now = performance.now();
        if (Math.abs(dy) > 4) drag.moved = true;
        drag.v = (e.clientY-drag.lastY)/Math.max(1,now-drag.t); drag.t = now; drag.lastY = e.clientY;
        const H = host(), h = Math.max(48,Math.min(H*.92,drag.h-dy));
        apply(h/H); e.preventDefault();
      };
      const end = e => {
        if (!drag || e.pointerId !== drag.id) return;
        const d = drag; drag = null; pane.classList.remove('pane-dragging');
        const H = host(), f = pane.getBoundingClientRect().height/H;
        if (!d.moved) { if (e.target.closest('.pane-grab')) { const next = f < .68 ? .86 : .5; apply(next); saved[pane.id] = next; persist(); navigator.vibrate?.(6); } return; }
        if (d.v > .9 || f < stops[0]*.8) { apply(saved[pane.id] ?? .5); setSheet('canvas'); navigator.vibrate?.(6); return; }
        /* a fling picks the next stop in its direction; otherwise the nearest stop */
        let next = stops.reduce((a,b) => Math.abs(b-f) < Math.abs(a-f) ? b : a);
        if (d.v < -.6) next = stops.find(x => x > f+.02) ?? stops[stops.length-1];
        else if (d.v > .4) next = [...stops].reverse().find(x => x < f-.02) ?? stops[0];
        apply(next); saved[pane.id] = next; persist(); navigator.vibrate?.(6);
        requestAnimationFrame(() => { layout(); drawOverlay(); });
      };
      const persist = () => { try { localStorage.setItem('n0studio.paneh',JSON.stringify(saved)); } catch {} };
      for (const el of [grab,pane.querySelector('.panehead')]) {
        if (!el) continue;
        el.addEventListener('pointerdown',start); el.addEventListener('pointermove',move,{passive:false});
        el.addEventListener('pointerup',end); el.addEventListener('pointercancel',end);
      }
      grab.addEventListener('keydown',e => {
        const f = pane.getBoundingClientRect().height/host();
        const i = stops.reduce((a,b,k) => Math.abs(b-f) < Math.abs(stops[a]-f) ? k : a,0);
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const next = stops[Math.max(0,Math.min(stops.length-1,i+(e.key === 'ArrowUp' ? 1 : -1)))]; apply(next); saved[pane.id] = next; persist(); }
        if (e.key === 'Escape') setSheet('canvas');
      });
    }
  })();
  /* ---- Adjust tray (phones): the canvas keeps its own space above a short tray (beside it in landscape). It reuses the Looks, text and adjustment-layer
     controls (StudioAdjust.control), so a slider here and the Inspector change the same numbers. One drag, on the slider or on the picture, is ONE undo step. ---- */
  let adjusting = false, adjMore = false, adjBase = null, adjKey = '', adjCtl = null, adjActive = '', adjLive = null;
  const adjTray = $('adjTray');
  const adjButton = (label,aria,run,cls = '') => { const b = document.createElement('button'); b.type = 'button'; b.className = 'adjb '+cls; b.textContent = label; b.setAttribute('aria-label',aria || label); b.onclick = run; return b; };
  function adjustTrayMode(was) {
    adjusting = sheet === 'adjust';
    document.body.classList.toggle('adjusting',adjusting);
    $('workspace').classList.toggle('adjusting',adjusting);
    adjTray.hidden = !adjusting;
    if (adjusting && !was) { adjBase = copy(doc.layers); adjKey = ''; if (!selection.length) { const t = doc.layers.find(l => l.visible && !['background','crt','group'].includes(l.type)); if (t) selection = [t.id]; } syncInspector(); }
    if (!adjusting) { adjLive = null; adjBase = null; adjKey = ''; adjTray.replaceChildren(); }
    requestAnimationFrame(() => { layout(); drawOverlay(); });
  }
  const grainOf = l => doc.layers.find(x => x.type === 'adjustment' && x.adj?.kind === 'grain' && x.clip === l.id);
  /* one list of {key,label,min,max,def,step,unit,t,get,set}; set() writes the value on the layer, the caller schedules the draw */
  function adjParams(l) {
    const P = StudioAdjust.num, out = [], on = (p,get,set) => out.push({...p,key:p.k,get,set});
    if (l.type === 'adjustment' && l.adj && StudioAdjust.def(l.adj.kind) && !['curves','lut'].includes(l.adj.kind)) {
      for (const p of StudioAdjust.def(l.adj.kind).params) if (p.t === 'num' || p.t === 'color') on(p,() => l.adj[p.k],v => { l.adj[p.k] = v; Object.assign(l.adj,StudioAdjust.normalize(l.adj.kind,l.adj)); });
    } else if (l.type === 'text') {
      on(P('fontSize','Size',8,600,96,1,'px'),() => l.fontSize,v => { l.fontSize = v; });
      on(P('letterSpacing','Spacing',-100,600,0,1),() => l.letterSpacing || 0,v => { if (v) l.letterSpacing = v; else delete l.letterSpacing; });
      on(StudioAdjust.col('fill','Color','#ffffff'),() => l.fill,v => { l.fill = v; });
    } else if (['image','video','gradient','procgraph','scene','procedure'].includes(l.type)) {
      for (const [k,label,min,max] of [['brightness','Exposure',20,250],['contrast','Contrast',20,250],['saturate','Saturation',0,300]])
        on(P(k,label,min,max,100,1,'%'),() => lookOf(l)[k],v => lookSet(l,x => { x[k] = v; }));
      const g = grainOf(l);
      if (g) on(P('amt','Grain',0,100,25,1,'%'),() => g.adj.amt,v => { g.adj.amt = v; Object.assign(g.adj,StudioAdjust.normalize('grain',g.adj)); });
    } else if (l.type === 'shape' || l.type === 'path' || l.type === 'brush') {
      on(P('opacity','Opacity',0,100,100,1,'%'),() => l.opacity,v => { l.opacity = v; });
      if (l.type === 'shape') on(StudioAdjust.col('fill','Fill','#ffffff'),() => l.fill,v => { l.fill = v; });
    }
    if (!out.some(p => p.key === 'opacity') && !['adjustment','background'].includes(l.type)) on(P('opacity','Opacity',0,100,100,1,'%'),() => l.opacity,v => { l.opacity = v; });
    return out.slice(0,5);
  }
  const adjTarget = () => { const v = selected(); return v.length === 1 ? v[0] : null; };
  function adjNeighbour(step) {
    const list = doc.layers.filter(l => l.visible && !l.locked && !['background','crt','group'].includes(l.type)); if (!list.length) return;
    const i = list.findIndex(l => l.id === selection[0]); select([list[(i < 0 ? (step > 0 ? 0 : list.length-1) : (i+step+list.length)%list.length)].id]);
  }
  function adjCompare(on) {
    if (!adjBase || !!adjLive === on) return;
    if (on) { adjLive = doc.layers; doc.layers = adjBase; } else { doc.layers = adjLive; adjLive = null; }
    $('adjCompare')?.setAttribute('aria-pressed',String(on)); schedule();
  }
  function syncTray() {
    if (!adjusting || adjLive) return;
    const l = adjTarget(), params = l && !l.locked ? adjParams(l) : [];
    if (!params.some(p => p.key === adjActive)) adjActive = params[0]?.key || '';
    const key = [l?.id,l?.locked,adjActive,params.map(p => p.key).join(','),stack.canUndo].join('|');
    if (key === adjKey && adjCtl) { const p = params.find(x => x.key === adjActive); if (p && p.t !== 'color') adjCtl.set(p.get()); return; }
    adjKey = key; adjCtl = null;
    if (!doc.layers.some(x => x.visible && !x.locked && !['background','crt','group'].includes(x.type))) {   /* nothing on the canvas to adjust: say so and offer the way on, not a row of dead buttons */
      const row = document.createElement('div'); row.className = 'adjhead adjempty';
      row.append(Object.assign(document.createElement('span'),{className:'adjname',textContent:doc.layers.some(x => !['background','crt','group'].includes(x.type)) ? 'Every layer is hidden or locked' : 'Add a layer to adjust it'}),adjButton('Add layer','Add layer',() => { setSheet('canvas'); $('firstLayer').click(); },'adjadd'),adjButton('Done','Done',() => setSheet('canvas'),'adjdone'));
      adjTray.replaceChildren(row); $('workspace').style.setProperty('--tray-h',Math.ceil(adjTray.getBoundingClientRect().height)+'px'); return;
    }
    const head = document.createElement('div'); head.className = 'adjhead';
    const name = Object.assign(document.createElement('span'),{className:'adjname',textContent:l ? layerLabel(l) : 'Nothing selected'});
    const compare = adjButton('Compare','Hold to compare with before',() => {},'adjcompare'); compare.id = 'adjCompare'; compare.setAttribute('aria-pressed','false');
    compare.addEventListener('pointerdown',e => { e.preventDefault(); try { compare.setPointerCapture(e.pointerId); } catch {} adjCompare(true); });
    for (const ev of ['pointerup','pointercancel','lostpointercapture','blur']) compare.addEventListener(ev,() => adjCompare(false));
    compare.addEventListener('keydown',e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); adjCompare(true); } });
    compare.addEventListener('keyup',e => { if (e.key === ' ' || e.key === 'Enter') adjCompare(false); });
    const undo = adjButton('Undo','Undo',() => $('undo').click(),'adjundo'); undo.disabled = !stack.canUndo;
    const more = adjButton('More','More controls',() => { adjMore = !adjMore; $('right').classList.toggle('mobileopen',adjMore); more.setAttribute('aria-pressed',String(adjMore)); requestAnimationFrame(layout); },'adjmore'); more.setAttribute('aria-pressed',String(adjMore));
    const fold = adjButton(adjTray.classList.contains('collapsed') ? '▴' : '▾','Collapse or expand the tray',() => { adjTray.classList.toggle('collapsed'); adjKey = ''; syncTray(); requestAnimationFrame(layout); },'adjfold');
    fold.setAttribute('aria-expanded',String(!adjTray.classList.contains('collapsed')));
    head.append(adjButton('‹','Previous layer',() => adjNeighbour(-1),'adjstep'),name,adjButton('›','Next layer',() => adjNeighbour(1),'adjstep'),undo,compare,adjButton('Done','Done',() => setSheet('canvas'),'adjdone'));
    const row2 = document.createElement('div'); row2.className = 'adjhead';
    const chips = document.createElement('div'); chips.className = 'adjchips'; chips.setAttribute('role','group'); chips.setAttribute('aria-label','Adjustments');
    for (const p of params) { const c = adjButton(p.label,null,() => { adjActive = p.key; adjKey = ''; syncTray(); },'adjchip'); c.setAttribute('aria-pressed',String(p.key === adjActive)); chips.append(c); }
    if (l && !l.locked && ['image','video','gradient','procgraph','scene','procedure'].includes(l.type) && !grainOf(l)) chips.append(adjButton('＋ Grain','Add grain, clipped to this layer',() => addGrain(l,true),'adjchip'));
    row2.append(chips,more,fold);
    if (adjTray.classList.contains('collapsed')) head.insertBefore(fold,head.lastElementChild);
    const ctl = document.createElement('div'); ctl.className = 'adjctlhost';
    const p = params.find(x => x.key === adjActive);
    if (p) {
      let before = null;
      const begin = () => { if (!before) before = capture(); }, end = () => { if (before) { const b = before; before = null; finish(b); } contextKey = ''; };
      const c = StudioAdjust.control(p,{value:p.get(),onLive:v => { begin(); p.set(v); schedule(); },onCommit:v => { begin(); p.set(v); end(); }});
      adjCtl = {set:c.set,p,begin,end,get before() { return before; }}; ctl.append(c.el);
    } else ctl.append(Object.assign(document.createElement('p'),{className:'muted compact',textContent:l?.locked ? 'This layer is locked. Unlock it in More.' : l ? 'Nothing quick to adjust here. Open More.' : 'Select a layer to adjust it.'}));
    adjTray.replaceChildren(head,...(adjTray.classList.contains('collapsed') ? [] : [row2,ctl]));
    $('workspace').style.setProperty('--tray-h',Math.ceil(adjTray.getBoundingClientRect().height)+'px');
  }
  /* dragging the picture sideways scrubs the active control: same renderer, same values, one undo step per drag */
  function adjScrubStart(e,base) {
    if (!adjusting || adjLive || !adjCtl?.p || adjCtl.p.t === 'color' || adjTray.classList.contains('collapsed') && false) return false;
    gesture = {...base,kind:'scrub',v0:adjCtl.p.get()}; return true;
  }
  function adjScrub(g,dx) {
    const {p} = adjCtl || {}; if (!p) return;
    if (!g.before) g.before = capture();
    const span = (p.max-p.min), raw = g.v0+dx/Math.max(200,stage.clientWidth)*span*1.1, st = p.step || 1;
    const v = Math.max(p.min,Math.min(p.max,Math.round(raw/st)*st));
    p.set(v); adjCtl.set(v); g.edited = true; schedule();
  }
  mobile.addEventListener('change',() => { if (!mobile.matches && sheet === 'adjust') setSheet('canvas'); });
  function position(x,y) {
    const r = board.getBoundingClientRect();
    return {x:(x-r.left)/zoom,y:(y-r.top)/zoom};
  }
  /* viewport lock: freezes the current zoom and position. Wheel, trackpad pinch, touch pinch and pan are ignored until you unlock; Fit still works. It is not the same as locking a layer or the artboard's contents. */
  let zoomLocked = false, lockNoticeAt = 0;
  try { zoomLocked = localStorage.getItem('n0ise.zoomlock') === '1'; } catch {}
  const viewBlocked = () => {
    if (!zoomLocked) return false;
    if (performance.now()-lockNoticeAt > 2500) { lockNoticeAt = performance.now(); notice('Viewport is locked. Unlock it to zoom or pan, or press Fit.'); }
    return true;
  };
  function zoomAt(x,y,value) {
    if (viewBlocked()) return;
    revealed = null;
    const p = position(x,y), r = stage.getBoundingClientRect(), [w,h] = dims();
    const min = Math.min(.05,zoom);
    zoom = clamp(value,min,4);
    fitted = false;
    pan = {x:x-r.left-r.width/2-(p.x-w/2)*zoom,y:y-r.top-r.height/2-(p.y-h/2)*zoom};
    layout();
  }
  function touchPair() {
    const [a,b] = [...pointers.values()];
    return {center:midpoint(a,b),distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  function inPolygon(p,points) {
    let inside = false;
    for (let i=0,j=points.length-1;i<points.length;j=i++) {
      const a = points[i], b = points[j];
      if ((a.y>p.y)!==(b.y>p.y) && p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x) inside = !inside;
    }
    return inside;
  }
  /* eyedropper: press and hold to see a magnified view of the pixels around the pointer with the colour it will pick, move or use the arrow keys for single-pixel control, release to pick, Esc to cancel */
  const SAMPLE_SIZES = [[1,'Point'],[3,'3×3'],[5,'5×5'],[9,'9×9']];
  let loupeEl = null, hoverPick = null;
  /* what the dropper reads: the whole composition, or only the selected layer (toolOpts.pickSource). The layer is drawn once per gesture. */
  function pickSurface(g) {
    const l = toolOpts.pickSource === 'layer' ? activeLayer() : null;
    if (!l) return canvas;
    if (g.layerFor !== l.id+':'+revision || !g.layerCv) {
      const [w,h] = dims(), cv = g.layerCv || document.createElement('canvas'); cv.width = canvas.width; cv.height = canvas.height;
      const c = cv.getContext('2d',{willReadFrequently:true}); c.setTransform(cv.width/w,0,0,cv.height/h,0,0);
      try { R.drawLayer(c,l,w,h,false); } catch {}
      g.layerCv = cv; g.layerFor = l.id+':'+revision;
    }
    return g.layerCv;
  }
  function readPixels(p,half,src = canvas) {
    const [w,h] = dims(), k = canvas.width/w, cx = Math.round(clamp(p.x,0,w-1)*k), cy = Math.round(clamp(p.y,0,h-1)*k), g = src.getContext('2d',{willReadFrequently:true});
    const x0 = clamp(cx-half,0,canvas.width-1), y0 = clamp(cy-half,0,canvas.height-1), x1 = clamp(cx+half,0,canvas.width-1), y1 = clamp(cy+half,0,canvas.height-1);
    return {data:g.getImageData(x0,y0,x1-x0+1,y1-y0+1).data,w:x1-x0+1,h:y1-y0+1,cx:cx-x0,cy:cy-y0};
  }
  function sampledColour(p,src) {
    const half = Math.floor((toolOpts.pickSize || 1)/2), r = readPixels(p,half,src); let R0 = 0,G0 = 0,B0 = 0,n = 0;
    const x0 = Math.max(0,r.cx-half), x1 = Math.min(r.w-1,r.cx+half), y0 = Math.max(0,r.cy-half), y1 = Math.min(r.h-1,r.cy+half);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = (y*r.w+x)*4; R0 += r.data[i]; G0 += r.data[i+1]; B0 += r.data[i+2]; n++; }
    return n ? [Math.round(R0/n),Math.round(G0/n),Math.round(B0/n)] : [0,0,0];
  }
  const rgbHex = c => '#'+c.map(n => n.toString(16).padStart(2,'0')).join('');
  function updateLoupe(g) {
    const [w,h] = dims(); if (g.p.x < 0 || g.p.y < 0 || g.p.x >= w || g.p.y >= h) { hideLoupe(); return; }
    if (!loupeEl) {
      loupeEl = document.createElement('div'); loupeEl.className = 'loupe'; loupeEl.setAttribute('aria-hidden','true');
      loupeEl.innerHTML = '<canvas width="143" height="143"></canvas><div class="loupeinfo"><span class="loupenew"></span><span class="loupeold"></span><b class="loupehex"></b><small class="louperaw"></small></div>';
      stage.append(loupeEl);
    }
    const c = loupeEl.querySelector('canvas'), g2 = c.getContext('2d'), N = 11, cell = 13, half = 5, r = readPixels(g.p,half,pickSurface(g));
    g2.clearRect(0,0,143,143); g2.imageSmoothingEnabled = false;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const sx = r.cx-half+x, sy = r.cy-half+y; let col = null;
      if (sx >= 0 && sy >= 0 && sx < r.w && sy < r.h) { const i = (sy*r.w+sx)*4; col = `rgba(${r.data[i]},${r.data[i+1]},${r.data[i+2]},${r.data[i+3]/255})`; }
      g2.fillStyle = col || '#111'; g2.fillRect(x*cell,y*cell,cell,cell);
    }
    g2.strokeStyle = 'rgba(0,0,0,.28)'; g2.lineWidth = 1; g2.beginPath(); for (let i = 0; i <= N; i++) { g2.moveTo(i*cell+.5,0); g2.lineTo(i*cell+.5,143); g2.moveTo(0,i*cell+.5); g2.lineTo(143,i*cell+.5); } g2.stroke();
    const area = Math.floor((toolOpts.pickSize || 1)/2), o = (half-area)*cell, sz = (area*2+1)*cell;
    g2.lineWidth = 2; g2.strokeStyle = '#000'; g2.strokeRect(o+1,o+1,sz-2,sz-2); g2.strokeStyle = '#fff'; g2.strokeRect(o+3,o+3,sz-6,sz-6);
    const col = sampledColour(g.p,pickSurface(g)), hx = rgbHex(col);
    g.colour = hx; loupeEl.querySelector('.loupenew').style.background = hx; loupeEl.querySelector('.loupeold').style.background = g.was; loupeEl.querySelector('.loupehex').textContent = hx.toUpperCase();
    loupeEl.querySelector('.louperaw').textContent = `RGB ${col.join(' ')} · ${Math.round(g.p.x)}, ${Math.round(g.p.y)} px${(toolOpts.pickSize || 1) > 1 ? ' · avg '+toolOpts.pickSize+'×'+toolOpts.pickSize : ''}`;
    const sr = stage.getBoundingClientRect(), px = (g.cx ?? sr.left+sr.width/2)-sr.left, py = (g.cy ?? sr.top+sr.height/2)-sr.top, W = 160, H = 230;
    let lx = px+24, ly = g.touch ? py-H-36 : py-H/2; if (lx+W > sr.width-6) lx = px-W-24; lx = clamp(lx,6,Math.max(6,sr.width-W-6)); ly = clamp(ly,6,Math.max(6,sr.height-H-6));
    loupeEl.style.transform = `translate(${lx}px,${ly}px)`; loupeEl.hidden = false;
  }
  function hideLoupe() { if (loupeEl) loupeEl.hidden = true; }
  function commitPick(g) {
    const hx = g.colour; if (!hx) return;
    setPaint(hx); rememberColor(hx); contextKey = '';
    afterUse('picker'); notice(`Picked ${hx.toUpperCase()}`);
  }
  function snapshotTransforms(layers) {
    return layers.map(l => ({l,x:l.x,y:l.y,scale:l.scale,rotation:l.rotation}));
  }
  function boxFor(layers) {
    const [w,h] = dims();
    return S.union(layers.map(l => R.bounds(l,w,h)));
  }

  /* anchors snap to guides and the grid too: local point -> artboard point -> snapped -> local again */
  function snapPoint(q,l) {
    if (!(gridCfg.snapGrid || (gridCfg.snapGuides && gridCfg.guides.length))) return q;
    const [w,h] = dims(), c = R.center(l,w,h), t = R.place(l,q.x,q.y);
    const r = StudioGrid.snapPoint(gridCfg,{x:c.x+t.x,y:c.y+t.y},w,h,8/zoom);
    return r.on.length ? R.local(l,{x:r.x,y:r.y},w,h) : q;
  }
  /* node commands: every one is a single undoable change */
  const editable = () => { const l = visibleSelection()[0]; return editAnchors && l?.type === 'path' && !l.locked ? l : null; };
  function addAnchorAt(l,p) {
    const [w,h] = dims(), q = R.local(l,p,w,h), hit = StudioPath.nearest(l.points,!!l.closed,q,32,l.breaks);
    if (!hit || hit.dist*l.scale/100*zoom > 18) return false;
    change(() => { const r = StudioPath.split(l.points,!!l.closed,hit.seg,hit.t,l.breaks); l.points = r.points; if (r.breaks) l.breaks = r.breaks; anchorSel = r.index; contextKey = ''; });
    return true;
  }
  /* procedural graph layers: the graph lives on the layer, so undo, save and Motion treat it like any other layer data */
  /* ---- n0ise Library: place, save and keep linked items up to date ---- */
  async function placeFromLibrary(it) {
    const L = window.n0Library; if (!L) { notice('The Library is not available in this browser.'); return; }
    const full = await L.get(it.id); if (!full) { notice('That item is no longer in the Library.'); return; }
    if (full.kind === 'image') {
      if (!full.blob) { notice('This item has no picture.'); return; }
      const file = new File([full.blob],(full.name || 'library')+'.png',{type:full.blob.type || 'image/png'}), current = doc;
      const layers = await decodeImages([file],dims(),false); if (doc !== current || !layers.length) { if (!layers.length) notice('Could not read that picture.'); return; }
      layers[0].name = full.name; layers[0].lib = {id:full.id,rev:full.rev};
      change(() => insert(layers)); if (view === 'graph') setView('canvas'); setTool('select');
      notice('Placed “'+full.name+'”. It stays linked: when it changes in the Library, Studio offers the update.');
    }
    else if (full.kind === 'graph' && full.data?.graph) { add('procgraph',{name:full.name,graph:StudioProc.normalize(JSON.parse(JSON.stringify(full.data.graph))),lib:{id:full.id,rev:full.rev}}); }
    else if (full.kind === 'colour') { const h = full.data?.hex, l = activeLayer(); if (l && 'fill' in l && l.type !== 'image') change(() => { l.fill = h; }); setPaint(h); notice((l ? 'Filled with ' : 'Paint colour is now ')+h+'.'); }
    else if (full.kind === 'palette') { const cs = (full.data?.colours || []).filter(hexOf); change(() => { doc.swatches = [...new Set([...(doc.swatches || []),...cs])]; }); notice(cs.length+' colours added to this project’s swatches.'); }
    else if (full.kind === 'look' && full.data?.app === 'effects') openFilterGallery(full.id);
    else notice('Open “'+full.name+'” in '+(full.kind === 'material' || full.data?.app === '3d' ? '3D' : 'its tool')+'.');
  }
  function openLibrary() {
    if (!window.n0LibraryPanel) { notice('The Library is not available in this browser.'); return; }
    const use = ['Place',it => { placeFromLibrary(it); }];
    n0LibraryPanel.open({title:'Library',act:{image:use,graph:use,colour:['Use colour',it => { placeFromLibrary(it); }],palette:['Add to swatches',it => { placeFromLibrary(it); }],look:['Apply with Filter gallery',it => { if (it.data?.app !== 'effects') { notice('That look is for 3D.'); return false; } placeFromLibrary(it); }]},
      buttons:activeLayer()?.lib
        ? [['Update linked item',close => { close(); saveLayerToLibrary(); },true],['Save as new',close => { close(); saveLayerToLibrary(activeLayer(),true); }]]
        : [['Save selection',close => { close(); saveLayerToLibrary(); },true]]});
  }
  async function saveLayerToLibrary(l = activeLayer(), asNew = false) {
    const L = window.n0Library; if (!L) { notice('The Library is not available in this browser.'); return; }
    if (!l) { notice('Select a layer to save it to the Library.'); return; }
    const link = !asNew && l.lib ? {...l.lib} : null;
    const putLayer = item => L.put(link ? {...item,id:link.id} : item,link ? {expectedRev:link.rev ?? -1} : {});
    try {
      if (l.type === 'procgraph') {
        const cv = R.procStatus(l.id)?.canvas;
        const it = await putLayer({kind:'graph',name:l.name,from:'studio',data:{graph:JSON.parse(JSON.stringify(l.graph))},thumb:cv && cv.width ? await L.thumbOf(cv) : null});
        l.lib = {id:it.id,rev:it.rev}; notice(it.rev > 1 ? 'Graph updated in the Library (version '+it.rev+').' : 'Graph saved to the Library. Place it in any project.'); return;
      }
      const [w,h] = dims(), k = Math.min(1,4096/Math.max(w,h)), cv = R.layerRaster(l,Math.round(w*k),Math.round(h*k)).canvas, a = alphaOf(cv);
      if (a.empty) { notice('This layer has no pixels to save. Try Save artwork to Library instead.'); return; }
      const box = a.box || {x:0,y:0,w:cv.width,h:cv.height}, crop = document.createElement('canvas'); crop.width = box.w; crop.height = box.h; crop.getContext('2d').drawImage(cv,box.x,box.y,box.w,box.h,0,0,box.w,box.h);
      const blob = await new Promise(r => crop.toBlob(r,'image/png'));
      const it = await putLayer({kind:'image',name:l.name,blob,thumb:await L.thumbOf(crop),from:'studio',data:{w:box.w,h:box.h}});
      l.lib = {id:it.id,rev:it.rev}; notice(it.rev > 1 ? '“'+l.name+'” updated in the Library (version '+it.rev+').' : '“'+l.name+'” saved to the Library. It is ready in Effects, Board and other projects.');
    } catch (e) { notice('Could not save to the Library: '+(e.message || e)); }
  }
  async function saveArtworkToLibrary() {
    const L = window.n0Library; if (!L) { notice('The Library is not available in this browser.'); return; }
    try { const blob = await exportPNG(); await L.put({kind:'image',name:doc.name || 'Artwork',blob,thumb:await L.thumbOf(blob),from:'studio'}); notice('Artwork saved to the Library.'); }
    catch (e) { notice('Could not save to the Library: '+(e.message || e)); }
  }
  async function savePaletteToLibrary() {
    const cs = [...new Set([...(doc.swatches || []),...usedColours()])].filter(hexOf).slice(0,24);
    if (!cs.length) { notice('This project has no colours yet.'); return; }
    try { await window.n0Library.put({kind:'palette',name:(doc.name || 'Project')+' palette',from:'studio',data:{colours:cs}}); notice('Palette of '+cs.length+' colours saved to the Library.'); }
    catch (e) { notice('Could not save to the Library: '+(e.message || e)); }
  }
  /* linked layers whose Library item has a newer version */
  const staleLinks = () => { const L = window.n0Library; if (!L || !doc) return []; const m = new Map(L.cached(null).map(it => [it.id,it])); return doc.layers.filter(l => l.lib && m.get(l.lib.id)?.rev > l.lib.rev); };
  async function updateLinked(list = staleLinks()) {
    if (!list.length) { notice('Everything placed from the Library is up to date.'); return; }
    const L = window.n0Library, before = capture(); let n = 0;
    for (const l of list) {
      const it = await L.get(l.lib.id); if (!it) continue;
      if (it.kind === 'image' && it.blob) { const [nl] = await decodeImages([new File([it.blob],'u.png',{type:it.blob.type || 'image/png'})],dims(),false); if (!nl) continue; l.src = nl.src; if (nl.width && l.width) l.height = nl.height*(l.width/nl.width); n++; }
      else if (it.kind === 'graph' && it.data?.graph) { l.graph = StudioProc.normalize(JSON.parse(JSON.stringify(it.data.graph))); n++; }
      l.lib = {id:it.id,rev:it.rev};
    }
    finish(before); notice(n ? (n === 1 ? 'Updated 1 linked layer from the Library.' : 'Updated '+n+' linked layers from the Library.') : 'Nothing could be updated.');
  }
  if (window.n0Library) {
    let told = '';
    window.n0Library.on(e => { if (!e.item) return; const st = staleLinks(), key = st.map(l => l.id+l.lib.rev).join(); if (st.length && key !== told) { told = key; notice('“'+e.item.name+'” changed in the Library. Layer > Update from Library brings it in.'); } });
  }
  function addProcGraph(template) {
    const graph = template ? StudioProc.templates[template]() : StudioProc.create();
    add('procgraph',{name:template || 'Procedural graph',graph});
    const l = visibleSelection()[0]; if (l) openProcEditor(l);
  }
  /* the poster recipe on whatever is in the project: the first image is the photo, the first vector layer is the mask (photo -> Curves, composited through the shape; an Oscillator drives the amount) */
  function addPosterGraph() {
    const photo = doc.layers.find(l => l.type === 'image'), shape = doc.layers.find(l => ['path','shape','brush','text','procedure'].includes(l.type));
    if (!photo) { notice('Add a photo first (New layer, More, Import), then try again.'); return; }
    if (!shape) { notice('Draw a shape or path first. Its outline becomes the mask. Then try again.'); return; }
    add('procgraph',{name:'Poster graph',graph:StudioProc.posterGraph(photo.id,shape.id)});
    const l = visibleSelection()[0]; if (l) { if (view === 'canvas') setView('split'); else openProcEditor(l); }
  }
  let procEditor = null;
  /* in Graph and Split view a procedural graph layer is edited right in the graph panel, in place of the effect chain */
  function syncProcEmbed() {
    const l = activeLayer(), want = (view === 'graph' || view === 'split') && l?.type === 'procgraph';
    if (want && (!procEditor || !procEditor.embedded || procEditor.layerId !== l.id)) openProcEditor(l,$('graph'));
    else if (!want && procEditor?.embedded) procEditor.close();
    $('graph').classList.toggle('procmode',!!(procEditor && procEditor.embedded));
  }
  function openProcEditor(l,host = null) {
    if (!l || l.type !== 'procgraph') return;
    procEditor?.close?.();
    const ctx = {layer:l,current:() => doc.layers.find(x => x.id === l.id),begin:() => capture(),end:before => { finish(before); },live:() => schedule(),notice,close:() => { procEditor = null; syncInspector(); },
      errors:() => R.procStatus(l.id)?.errors,preview:() => R.procStatus(l.id)?.canvas,embedded:!!host,
      layers:() => doc.layers,peek:id => R.procPeek(l.id,id),status:() => R.procStatus(l.id),docSize:() => dims(),contextMenu};
    procEditor = StudioProcUI.open(host || $('stage'),ctx); procEditor.embedded = !!host; procEditor.layerId = l.id;
    const redraw = () => { if (procEditor) procEditor.redraw(); };
    ctx.onFrame = redraw;
  }
  function deleteAnchor() {
    const l = editable(); if (!l || anchorSel < 0) return false;
    const next = StudioPath.removeAtB(l.points,!!l.closed,anchorSel,l.breaks);
    if (!next) { notice(l.closed || l.breaks ? 'An outline needs at least three points.' : 'A path needs at least two points. Delete the layer instead.'); return true; }
    change(() => { l.points = next.points; if (next.breaks) l.breaks = next.breaks; anchorSel = Math.min(anchorSel,next.points.length-1); contextKey = ''; });
    return true;
  }
  function toggleSmooth() {
    const l = editable(); if (!l || anchorSel < 0) return;
    const smooth = StudioPath.isSmooth(l.points[anchorSel]);
    change(() => { l.points = smooth ? StudioPath.toCorner(l.points,anchorSel) : StudioPath.toSmooth(l.points,!!l.closed,anchorSel,l.breaks); contextKey = ''; });
  }
  function toggleClosed() {
    const l = editable(); if (!l) return;
    change(() => { l.closed = !l.closed; if (l.closed && l.fill === null) l.fill = paintColor; contextKey = ''; });
  }
  function toggleAnchors() {
    anchorSel = -1;
    if (view === 'graph' || view === 'spatial') setView('canvas');
    setTool('select');
    editAnchors = !editAnchors;
    contextKey = '';
    syncInspector();
    drawOverlay();
  }
  /* every vector can be edited point by point: shapes and text become paths (text as outlines; letters with holes become one compound path) */
  const isVector = l => ['path','shape','text'].includes(l.type);
  /* a live shape (corners, sides and all) becomes the path it draws */
  function outlineShape(l) {
    const g = StudioKit.outline(l); Object.assign(l,{type:'path',closed:!!g.closed,points:g.points}); if (g.breaks?.length) l.breaks = g.breaks;
    for (const k of ['shape','width','height','geo']) delete l[k];
  }
  function shapeToPath(l) {
    change(() => {
      outlineShape(l); contextKey = '';
    });
  }
  function textToOutlines(l) { let ok = false; const before = capture(); ok = outlineText(l); if (ok) { contextKey = ''; finish(before); } return ok; }
  /* text -> its letter shapes, on the layer given (no history of its own) */
  function outlineText(l) {
    const obj = R.textObject(l); if (!obj) return false;
    const stroke = obj.stroke, sw = obj.strokeWidth; obj.set({stroke:null,strokeWidth:0});
    try {
      const bw = Math.max(8,obj.width), bh = Math.max(8,obj.height), k = clamp(1800/Math.max(bw,bh),1,6), cw = Math.ceil(bw*k)+16, ch = Math.ceil(bh*k)+16;
      const c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d',{willReadFrequently:true});
      g.translate(cw/2,ch/2); g.scale(k,k); obj.render(g);
      const px = g.getImageData(0,0,cw,ch).data, alpha = new Uint8Array(cw*ch); for (let i = 0; i < alpha.length; i++) alpha[i] = px[i*4+3];
      const r = StudioTrace.compound(StudioTrace.contours(alpha,cw,ch),{scale:1/k,ox:cw/2,oy:ch/2,minArea:3*k,eps:1.5});
      if (r.points.length < 3) return false;
      Object.assign(l,{type:'path',closed:true,points:r.points,fill:l.fill || paintColor,strokeWidth:0});
      if (r.breaks.length) l.breaks = r.breaks; for (const k of ['text','font','fontSize','fontWeight','letterSpacing','lineHeight','align','warp','italic','underline','strike','case','boxWidth','flow']) delete l[k];
      return true;
    } finally { obj.set({stroke,strokeWidth:sw}); }
  }
  function enterEdit(l) {
    if (l.locked) return;
    if (l.type === 'shape') shapeToPath(l);
    else if (l.type === 'text') { if (!textToOutlines(l)) { notice('That text has no outlines to edit.'); return; } notice('Text converted to outlines. Undo to get the editable text back.'); }
    else if (l.type !== 'path') { notice('Only paths, shapes and text can be edited as points.'); return; }
    editAnchors = true; contextKey = ''; syncInspector(); drawOverlay();
  }
  function pathFromShape(l) {
    change(() => {
      outlineShape(l); contextKey = '';
    });
    if (!editAnchors) toggleAnchors();
  }
  /* live preview while dragging out a shape: the real outline in the current paint, not just a box */
  /* a shape pulled out from a corner keeps the chosen ratio (or 1:1 with Shift); a line snaps to 15° steps with Shift */
  function fixedEnd(a,b,shift) {
    if (shape === 'line') {
      if (!shift) return b;
      const len = Math.hypot(b.x-a.x,b.y-a.y), ang = Math.round(Math.atan2(b.y-a.y,b.x-a.x)/(Math.PI/12))*(Math.PI/12);
      return {x:a.x+Math.cos(ang)*len,y:a.y+Math.sin(ang)*len};
    }
    const ratio = toolOpts.shapeAspect > 0 ? toolOpts.shapeAspect : shift ? 1 : 0;
    if (!ratio) return b;
    const sx = b.x < a.x ? -1 : 1, sy = b.y < a.y ? -1 : 1, width = Math.max(Math.abs(b.x-a.x),Math.abs(b.y-a.y)*ratio);
    return {x:a.x+sx*width,y:a.y+sy*width/ratio};
  }
  function shapeDraft(a,b) {
    const r = rectangle(a,b), look = build('shape',{});
    if (shape === 'line') { draft = {line:true,x1:a.x,y1:a.y,x2:b.x,y2:b.y,paint:look.stroke,thick:toolOpts.lineWidth}; return; }
    if (r.width < 2 && r.height < 2) { draft = r; return; }
    const cx = r.x+r.width/2, cy = r.y+r.height/2;
    const g = StudioKit.outline({...V.live(shape),width:Math.max(2,r.width),height:Math.max(2,r.height)}), points = g.points.map(([x,y,...rest]) => [x+cx,y+cy,...rest]);
    draft = {path:R.pathData({points,closed:!!g.closed,breaks:g.breaks}),paint:g.closed ? look.fill : 'none',edge:look.stroke,edgeWidth:g.closed ? look.strokeWidth : toolOpts.lineWidth};
  }
  function placeShape(props = {}) {
    const live = shape !== 'line' && V.live(shape), l = build('shape',{...props,...(live || {})});
    if (live) {
      l.name = V.shapes[shape]; if (StudioKit.SHAPES[l.shape].open) l.strokeWidth = toolOpts.lineWidth;
      change(() => insert([l]));
      return;
    }
    const points = V.outline(shape,l.width,l.height);
    const line = shape === 'line';
    add('path',{name:V.shapes[shape],x:l.x,y:l.y,rotation:l.rotation,points,closed:!line,
      fill:l.fill,stroke:l.stroke,strokeWidth:line ? toolOpts.lineWidth : toolOpts.shapeStroke});
  }

  function penFinish(closed = false) {
    if (pen.length < 2) { notice('Place at least two points first.'); return; }
    const [w,h] = dims();
    const bounds = S.union(pen.map(([x,y]) => ({left:x,right:x,top:y,bottom:y})));
    const cx = (bounds.left+bounds.right)/2, cy = (bounds.top+bounds.bottom)/2;
    const points = pen.map(([x,y,dx,dy]) => [x-cx,y-cy,dx,dy]);
    pen = [];
    hover = null;
    add('path',{points,x:cx-w/2,y:cy-h/2,closed});
    afterUse('pen');
  }

  const measure = document.createElement('output');
  measure.className = 'transform-readout'; stage.append(measure);
  const hitText = (p,w,h) => { const l = doc.layers.find(l => l.type === 'text' && !l.locked && shown(l) && R.inside(l,p,w,h,12/zoom)); return l ?? null; };
  let tapped = null, lastTap = {t:0,id:null};
  /* the Text tool edits the line you tap, and only starts a new one on empty canvas */
  function placeText(p) {
    const [w,h] = dims(), hit = hitText(p,w,h);
    if (hit) { startTextEdit(hit); return; }
    const before = capture(), l = build('text',{text:'',x:p.x-w/2,y:p.y-h/2,...(mobile.matches ? {align:'center'} : {})});
    insert([l]);
    afterUse('text');
    sync();
    startTextEdit(l,before);
  }
  /* touch has no reliable double-click (the canvas cancels the browser's own), so a second tap on the selected layer opens it */
  function tapAgain(l) {
    if (l.locked || doc.artboardLocked) return;
    const twice = lastTap.id === l.id && performance.now()-lastTap.t < 420; lastTap = {t:performance.now(),id:l.id};
    if (l.type === 'text') startTextEdit(l);
    else if (twice && l.type === 'procgraph') openProcEditor(l);
    else if (twice && l.type === 'path') toggleAnchors();
    else if (twice && l.type === 'image') setTool('crop');
  }
  function endGesture(cancelled) {
    measure.textContent = '';
    const g = gesture;
    gesture = null;
    guides = [];
    draft = null;
    delete stage.dataset.drag;
    hideLoupe();
    if (!g) { drawOverlay(); return; }
    if (g.kind === 'pan' && g.tapAnchor && !g.moved && !cancelled) { anchorSel = -1; contextKey = ''; syncInspector(); drawOverlay(); return; }
    if (g.kind === 'picker') { if (!cancelled) commitPick(g); return; }
    if (g.kind === 'retouch') { cancelled ? retouch.cancel() : retouch.end(); drawOverlay(); return; }
    if (g.kind === 'corner') { drawOverlay(); return; }
    if (g.kind === 'texttap') { if (!cancelled && !g.moved) placeText(g.p); return; }
    if (g.kind === 'move') { const over = g.bin; canvasBin(false); if (over && !cancelled) { restore(g.before); deleteLayers(g.items.map(i => i.l.id)); return; } if (!g.moved && !cancelled && g.touch) { drawOverlay(); if (g.again) tapAgain(g.hit); else lastTap = {t:performance.now(),id:g.hit?.id}; return; } }
    if (cancelled) {
      if (g.kind === 'pen') pen.pop();
      if (g.before && g.edited) restore(g.before);
      else { drawOverlay(); schedule(); }
      return;
    }
    if (g.kind === 'marquee' && g.moved) {
      const [w,h] = dims(), b = rectangle(g.p,g.now);
      const ids = doc.layers.filter(l => shown(l) && !l.locked && l.opacity && !['background','crt','adjustment','group'].includes(l.type)).filter(l => {
        const bounds = R.bounds(l,w,h);
        return bounds.left <= b.x+b.width && bounds.right >= b.x &&
          bounds.top <= b.y+b.height && bounds.bottom >= b.y;
      }).map(l => l.id);
      select([...new Set([...g.base,...ids])]);
    }
    if (g.kind === 'gradient') {
      const [w,h] = dims(), end = g.now ?? {x:g.p.x+Math.min(w*.55,500),y:g.p.y};
      add('gradient',{gradient:{kind:toolOpts.gradKind,radialMode:'center',from:[g.p.x-w/2,g.p.y-h/2],
        to:[end.x-w/2,end.y-h/2],start:paintColor,end:'#101112'}});
      afterUse('gradient');
    }
    if (g.kind === 'psel' && !cancelled) {
      const made = tool === 'wand' ? (g.moved && Math.hypot(g.now.x-g.p.x,g.now.y-g.p.y)*zoom > 8 ? null : pselWand(g)) : (g.moved ? pselShapeFrom(g) : null);
      if (made && tool === 'wand' && toolOpts.wandDo === 'fill' && !PS.isEmpty(made)) { psel = made; pselFillLayer(); setPsel(null); return; }
      if (made) setPsel(PS.combine(psel,made,g.mode),PS.isEmpty(made) ? undefined : (g.mode === 'subtract' ? 'Removed from the selection.' : g.mode === 'add' ? 'Added to the selection.' : 'Selection made.'));
      else if (tool === 'marquee' && !g.moved && g.mode === 'replace') setPsel(null,'Selection cleared.');
      afterUse('psel');
      return;
    }
    if (g.kind === 'lasso') {
      const [w,h] = dims();
      if (g.points.length >= 3) {
        const ids = doc.layers.filter(l => shown(l) && !l.locked && l.opacity && !['background','crt','adjustment','group'].includes(l.type)).filter(l => {
          const b = R.bounds(l,w,h);
          return inPolygon({x:(b.left+b.right)/2,y:(b.top+b.bottom)/2},g.points);
        }).map(l => l.id);
        select([...new Set([...g.base,...ids])]);
      }
      afterUse('lasso');
    }
    if (g.kind === 'shape' && g.moved) {
      const [w,h] = dims(), b = rectangle(g.p,g.now);
      const point = {x:b.x+b.width/2-w/2,y:b.y+b.height/2-h/2};
      if (shape === 'line') {
        const dx = g.now.x-g.p.x, dy = g.now.y-g.p.y;
        placeShape({...point,width:Math.max(2,Math.hypot(dx,dy)),rotation:Math.atan2(dy,dx)*180/Math.PI});
      } else placeShape({...point,width:Math.max(2,b.width),height:Math.max(2,b.height)});
      afterUse('shape');
    } else if (g.kind === 'shape') {
      const [w,h] = dims();
      placeShape({x:g.p.x-w/2,y:g.p.y-h/2});
      afterUse('shape');
    }
    if (g.kind === 'crop' && g.moved && g.crop?.[2] > 0 && g.crop?.[3] > 0) {
      contextKey = '';
      change(() => { g.l.crop = g.crop; });
      setTool('select');
    }
    if (g.kind === 'brush') {
      const [w,h] = dims(), l = g.l;
      const bounds = S.union(l.points.map(([x,y]) => ({left:x,right:x,top:y,bottom:y})));
      const cx = (bounds.left+bounds.right)/2, cy = (bounds.top+bounds.bottom)/2;
      const outline = V.stroke(l.points,g.pressure,l.strokeWidth,toolOpts);
      Object.assign(l,{x:cx-w/2,y:cy-h/2,type:'path',name:g.eraser ? 'Eraser stroke' : 'Vector stroke',
        closed:true,fill:l.stroke,strokeWidth:0,
        points:outline.map(([x,y,dx,dy]) => [x-cx,y-cy,dx,dy])});
    }
    const changed = !g.items || g.items.some(({l,x,y,scale,rotation}) =>
      l.x !== x || l.y !== y || l.scale !== scale || l.rotation !== rotation);
    if (g.edited && changed) finish(g.before);
    else drawOverlay();
  }

  /* iOS draws its text magnifier and callout on a long press unless touchstart is cancelled; the canvas never needs the browser's touch defaults */
  stage.addEventListener('touchstart',e => { if (view !== 'spatial' && !e.target.closest('input,textarea,select,button,#textEdit,#inlineText,[contenteditable]')) e.preventDefault(); },{passive:false});
  stage.addEventListener('selectstart',e => { if (!e.target.closest('input,textarea,#textEdit,#inlineText,[contenteditable]')) e.preventDefault(); });
  stage.addEventListener('pointerdown',e => {
    if (view === 'spatial' || e.target.closest('button,#textEdit,#inlineText') || e.button > 1) return;
    if (doc.artboardLocked && e.button === 0 && pointers.size < 2) { if (e.pointerType !== 'touch') notice('Artboard is locked. Right-click it to unlock.'); return; }
    if (textEdit) {
      const was = textEdit.layer.id, [w0,h0] = dims(), at = position(e.clientX,e.clientY); finishTextEdit();
      /* straight on to the next line of text: one tap, no closing first */
      const next = hitText(at,w0,h0); if (next && next.id !== was) { tapped = {l:next,id:e.pointerId}; if (e.pointerType !== 'touch') { startTextEdit(next); e.preventDefault(); } }
      return;
    }
    stage.focus({preventScroll:true});
    if (e.pointerType === 'touch') {
      e.preventDefault();
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if (pointers.size === 2) {
        endGesture(true);
        try { stage.setPointerCapture(e.pointerId); } catch {}
        const pair = touchPair();
        gesture = {kind:'pinch',...pair,z:zoom};
        multiTap = {t:performance.now(),fingers:2,at:pair,moved:false};
        e.preventDefault();
        return;
      }
      if (pointers.size > 2) { if (multiTap) multiTap.fingers = pointers.size; e.preventDefault(); return; }
    }
    if (gesture) return;
    const p = position(e.clientX,e.clientY), [w,h] = dims();
    const inside = p.x >= 0 && p.x <= w && p.y >= 0 && p.y <= h;
    const multi = e.shiftKey || e.metaKey || e.ctrlKey;
    const base = {pointer:e.pointerId,sx:e.clientX,sy:e.clientY,p,moved:false,edited:false,touch:e.pointerType === 'touch'};
    const handle = e.target.dataset.handle;
    const anchor = e.target.dataset.anchor;
    const layers = visibleSelection();
    const active = layers.length === 1 ? layers[0] : null;
    const through = DRAW_TOOLS.includes(tool) && inside && (pickArmed || e.metaKey || e.ctrlKey);
    if (e.target.dataset.free !== undefined && active?.gradient?.points) { gesture = {...base,kind:'free',l:active,index:+e.target.dataset.free,before:capture()}; stage.dataset.drag = 'true'; try { stage.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); return; }
    if (adjScrubStart(e,base)) { stage.dataset.drag = 'true'; return; }

    if (space || e.button === 1 || (!inside && e.pointerType === 'touch' && handle === undefined && anchor === undefined)) {
      gesture = {...base,kind:'pan',pan:{...pan}};
      stage.dataset.drag = 'true';
    } else if (through) {
      /* pick-through: with a drawing tool active, Cmd/Ctrl-click (or the Select quick toggle on touch) selects the object under the pointer and keeps the tool */
      const hit = doc.layers.find(l => !l.locked && R.inside(l,p,w,h,5/zoom));
      const armed = pickArmed; pickArmed = false; hudKey = '';
      if (hit) select([hit.id]); else if (armed) select([]);
      else syncHud();
      e.preventDefault();
      return;
    } else if ((tool === 'select' || tool === 'direct') && anchor !== undefined && active?.type === 'path') {
      anchorSel = Number(anchor); contextKey = ''; syncInspector();
      gesture = {...base,kind:'anchor',l:active,index:Number(anchor),tangent:e.target.dataset.tangent || '',before:capture()};
    } else if (tool === 'direct') {
      /* direct selection: pick any vector under the pointer and edit its points; shapes and text are turned into editable outlines on the way */
      const hit = inside ? doc.layers.find(l => !l.locked && R.inside(l,p,w,h,7/zoom)) : null;
      if (hit) { if (!selection.includes(hit.id)) select([hit.id]); enterEdit(hit); }
      else if (!editAnchors || !layers.length) { select([]); }
      else { editAnchors = false; anchorSel = -1; select([]); }
      return;
    } else if (tool === 'select' && handle !== undefined && layers.length) {
      const corners = selectionGeometry(layers);
      const rotate = handle === 'rotate';
      const edgeHandle = /^e[0-3]$/.test(handle), stretchOn = stretchOf(active) && (edgeHandle || !constrain !== !!e.shiftKey);
      if (edgeHandle || (stretchOn && !rotate)) {
        /* sx, sy say which side moves: -1 left or top, 1 right or bottom, 0 stays. Corners 0..3 are tl, tr, br, bl; edges are top, right, bottom, left */
        const [sx,sy] = edgeHandle ? [[0,-1],[1,0],[0,1],[-1,0]][Number(handle[1])] : [[-1,-1],[1,-1],[1,1],[-1,1]][Number(handle)];
        const box = corners.map(c => R.local(active,c,w,h)), xs = box.map(c => c.x), ys = box.map(c => c.y);
        const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        const grab = {x:sx > 0 ? x1 : sx < 0 ? x0 : (x0+x1)/2,y:sy > 0 ? y1 : sy < 0 ? y0 : (y0+y1)/2};
        const piv = {x:sx ? (sx > 0 ? x0 : x1) : 0,y:sy ? (sy > 0 ? y0 : y1) : 0};
        const snap = {x:active.x,y:active.y,width:active.width,height:active.height,points:active.points?.map(v => v.slice()),breaks:active.breaks?.slice()};
        gesture = {...base,kind:'stretch',l:active,sx,sy,grab,piv,snap,before:capture()};
        stage.dataset.drag = 'true';
        e.preventDefault();
        try { stage.setPointerCapture(e.pointerId); } catch {}
        return;
      }
      if (/^e[0-3]$/.test(handle)) return;
      const pivot = rotate ? midpoint(corners[0],corners[2]) : corners[(Number(handle)+2)%4];
      const origin = rotate ? p : corners[Number(handle)];
      gesture = {...base,kind:rotate ? 'rotate' : 'scale',pivot,origin,items:snapshotTransforms(layers),before:capture()};
    } else if (tool === 'select') {
      const hit = inside ? hitLayer(p,w,h) : null;
      const inGroup = layers.length > 1 && (() => {
        const b = boxFor(layers);
        return p.x >= b.left && p.x <= b.right && p.y >= b.top && p.y <= b.bottom;
      })();
      if (!hit && editAnchors && e.pointerType === 'touch' && layers.length) {
        /* touch: dragging empty space pans, a tap only drops the selected point; it never leaves point editing */
        gesture = {...base,kind:'pan',pan:{...pan},tapAnchor:true};
        stage.dataset.drag = 'true';
        e.preventDefault();
        try { stage.setPointerCapture(e.pointerId); } catch {}
        return;
      }
      if (hit && multi) { select(toggleId(selection,hit.id)); return; }
      if (hit || (inside && inGroup)) {
        const wasPicked = selection.length === 1 ? selection[0] : null;
        if (hit && !selection.includes(hit.id)) select([hit.id]);
        const moving = visibleSelection();
        const targets = doc.layers.filter(l => shown(l) && l.type !== 'group' && l.opacity && !selection.includes(l.id) &&
          l.type !== 'background' && l.type !== 'crt' && l.type !== 'adjustment').map(l => R.bounds(l,w,h));
        gesture = {...base,kind:'move',again:!!hit && wasPicked === hit.id,hit,items:snapshotTransforms(moving),bounds:boxFor(moving),targets,before:capture()};
      } else {
        const keep = multi ? [...selection] : [];
        if (!multi) select([]);
        gesture = {...base,kind:'marquee',base:keep};
      }
    } else if (tool === 'distort') {
      gesture = retouch.distorting && retouch.grab(p,zoom) ? {...base,kind:'corner'} : e.pointerType === 'touch' ? {...base,kind:'pan',pan:{...pan}} : null;
      if (!gesture) return;
    } else if (!inside && tool !== 'retouch') return;
    else if (tool === 'retouch') {
      e.preventDefault(); if (!retouch.start(p,e)) return;
      gesture = {...base,kind:'retouch'};
    }
    else if (tool === 'lasso') {
      gesture = {...base,kind:'lasso',points:[p],base:multi ? [...selection] : []};
    } else if (tool === 'marquee' || tool === 'wand') {
      gesture = {...base,kind:'psel',now:p,mode:pselModeOf(e),touch:e.pointerType === 'touch'};
      stage.dataset.drag = 'true';
    } else if (tool === 'picker') {
      gesture = {...base,kind:'picker',p,touch:e.pointerType === 'touch',was:paintColor};
      stage.dataset.drag = 'true'; updateLoupe(gesture);
      return;
    } else if (tool === 'brush' || tool === 'eraser') {
      const before = capture();
      const l = build('brush',{points:[[p.x,p.y]],x:-w/2,y:-h/2,strokeWidth:tool === 'eraser' ? toolOpts.eraserSize : toolOpts.brushSize,
        ...(tool === 'eraser' ? {name:'Eraser stroke',blend:'destination-out'} : {})});
      insert([l]);
      const pressure = e.pointerType === 'pen' ? [e.pressure] : undefined;
      gesture = {...base,kind:'brush',before,l,pressure,edited:true,eraser:tool === 'eraser'};
      schedule();
    } else if (tool === 'pen') {
      if (pen.length > 2 && Math.hypot(p.x-pen[0][0],p.y-pen[0][1])*zoom <= (coarse() ? 24 : 11)) {
        penFinish(true);
        return;
      }
      pen.push([p.x,p.y,0,0]);
      gesture = {...base,kind:'pen'};
      drawOverlay();
    } else if (tool === 'text') {
      e.preventDefault();
      /* on a phone the keyboard only opens from the end of a tap, and a drag should not leave a stray line behind */
      if (e.pointerType === 'touch') { gesture = {...base,kind:'texttap'}; try { stage.setPointerCapture(e.pointerId); } catch {} return; }
      placeText(p);
      return;
    } else if (tool === 'crop') {
      if (active?.type !== 'image') { notice('Select an image to crop it.'); return; }
      gesture = {...base,kind:'crop',l:active};
    } else if (tool === 'shape' || tool === 'line') {
      if (tool === 'line') shape = 'line';
      gesture = {...base,kind:'shape'};
    }
    else if (tool === 'gradient') gesture = {...base,kind:'gradient'};
    if (gesture) {
      n0react('gesture');
      e.preventDefault();
      try { stage.setPointerCapture(e.pointerId); } catch {}
    }
  },{passive:false});

  function startTextEdit(l,before) {
    if (textEdit) finishTextEdit();
    if (view === 'graph' || view === 'spatial') setView('canvas');
    setSheet('canvas');
    if (!selection.includes(l.id) || selection.length !== 1) select([l.id]);
    const [w,h] = dims();
    const created = !!before;
    const measured = textWidth(l);
    /* the edge that stays put while you type follows the alignment, at the layer's real size, so opening a line never moves it */
    const docked = mobile.matches, side = {left:.5,center:0,right:-.5}[l.align || 'left'];
    const anchor = {x:created ? l.x+w/2 : l.x+w/2-side*measured*l.scale/100,
      y:created ? l.y+h/2-l.fontSize*.45 : l.y+h/2-l.fontSize*.45*l.scale/100};
    const input = document.createElement('textarea');
    input.id = 'inlineText';
    input.className = docked ? 'type-field' : 'inline-text';
    input.setAttribute('aria-label','Type on canvas');
    input.maxLength = 2000;
    input.rows = 1;
    input.wrap = 'off';
    input.placeholder = 'Type here…';
    input.value = l.text;
    if (docked) typeDock(l,input); else board.append(input);
    textEdit = {docked,size0:l.fontSize,layer:l,before:before ?? capture(),original:l.text,created,anchor,input,viewport:{zoom,pan:{...pan},fitted},stageW:stage.clientWidth};
    inlineText = input;
    positionTextEdit();
    input.focus({preventScroll:true});
    if (docked && l.text === 'Text') input.select(); else input.setSelectionRange(input.value.length,input.value.length);
    keepCaretVisible();
    window.visualViewport?.addEventListener('resize',keepCaretVisible); window.visualViewport?.addEventListener('scroll',keepCaretVisible);
  }
  /* If the keyboard (or anything else) covers the line being typed, move the canvas just far enough to show it. Zoom is never touched. */
  function keepCaretVisible() {
    const edit = textEdit; if (!edit || !edit.input.isConnected) return;
    const vv = window.visualViewport; if (!vv) return;
    if (edit.docked) { placeTypebar(); reveal(true,[edit.layer]); return; }
    const r = edit.input.getBoundingClientRect(), pad = 14, top = vv.offsetTop+pad, bottom = vv.offsetTop+vv.height-pad;
    let dy = 0;
    if (r.bottom > bottom) dy = bottom-r.bottom; else if (r.top < top && r.height < bottom-top) dy = top-r.top;
    if (Math.abs(dy) < 1) return;
    pan = {x:pan.x,y:pan.y+dy}; applyBoardTransform(); drawOverlay();
  }
  /* phones type in a bar that rides on top of the keyboard. The field is ordinary text at 16 px (so iOS never zooms), and the canvas shows the real type as you go. */
  function typeDock(l,input) {
    const bar = $('typebar'), el = (t,p) => Object.assign(document.createElement(t),p);
    const mark = () => { if (textEdit) textEdit.restyled = true; positionTextEdit(); schedule(); };
    const keep = b => { b.addEventListener('pointerdown',e => e.preventDefault()); return b; };
    const glyph = {left:'M4 6h16M4 12h10M4 18h13',center:'M4 6h16M7 12h10M5.5 18h13',right:'M4 6h16M10 12h10M7 18h13'}, order = ['left','center','right'];
    const align = keep(el('button',{type:'button',className:'tb-b'})), paint = () => { const a = l.align || 'left'; align.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="${glyph[a]}"/></svg>`; align.setAttribute('aria-label','Align: '+a); };
    align.onclick = () => { const a = order[(order.indexOf(l.align || 'left')+1)%3], w0 = textWidth(l)*l.scale/100, [w] = dims(); if (a === 'left') delete l.align; else l.align = a; textEdit.anchor.x = l.x+w/2-{left:.5,center:0,right:-.5}[a]*w0; paint(); mark(); };
    const size = el('input',{type:'range',className:'slider',min:12,max:Math.max(400,l.fontSize),value:l.fontSize}); size.setAttribute('aria-label','Text size');
    size.oninput = () => { textEdit.size0 = l.fontSize = size.valueAsNumber; mark(); };
    const col = el('input',{type:'color',value:/^#[0-9a-f]{6}$/i.test(l.fill) ? l.fill : '#ffffff'}); col.setAttribute('aria-label','Text colour');
    col.oninput = () => { l.fill = col.value; mark(); }; col.onchange = () => { setPaint(col.value); input.focus({preventScroll:true}); };
    const done = keep(el('button',{type:'button',className:'tb-done',textContent:'Done'})); done.onclick = () => { finishTextEdit(); setTool('select'); };
    const row = el('div',{className:'tb-row'}); row.append(align,size,col,done);
    bar.replaceChildren(input,row); bar.hidden = false; paint(); placeTypebar();
  }
  function placeTypebar() {
    const bar = $('typebar'), vv = window.visualViewport; if (bar.hidden) return;
    if (vv && vv.offsetTop > 0) window.scrollTo(0,0);   /* iOS nudges the page to show the field; the bar already sits above the keyboard */
    const covered = vv ? Math.max(0,innerHeight-vv.height-vv.offsetTop) : 0;
    bar.style.bottom = covered+'px'; bar.classList.toggle('typing',covered > 80);
  }
  function textWidth(l) {
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.font = `${l.fontWeight || 400} ${l.fontSize}px ${StudioFonts.css(l.font || 'sans-serif')}`;
    const width = Math.max(1,...String(l.text || '').split('\n').map(line => ctx.measureText(line).width+(l.letterSpacing||0)/1000*l.fontSize*Math.max(0,line.length-1)));
    ctx.restore();
    return width;
  }
  function positionTextEdit() {
    const edit = textEdit;
    if (!edit || !edit.input.isConnected) return;
    const {layer:l,input,anchor} = edit, [w,h] = dims();
    if (edit.docked && edit.created) {   /* a new line on a phone shrinks to stay on the canvas instead of running off it */
      l.fontSize = edit.size0; const wide = textWidth(l)*l.scale/100, most = w*.92;
      if (wide > most) l.fontSize = Math.max(8,Math.floor(edit.size0*most/wide));
    }
    const width = textWidth(l), side = {left:.5,center:0,right:-.5}[l.align || 'left'];
    l.x = anchor.x + side*width*l.scale/100 - w/2;
    if (edit.docked && edit.created) { const half = width*l.scale/200, m = Math.max(0,w/2-half-w*.03); l.x = clamp(l.x,-m,m); }
    l.y = anchor.y + l.fontSize*.45*l.scale/100 - h/2;
    if (edit.docked) return;
    const lines = Math.max(1,input.value.split('\n').length);
    input.style.left = `${anchor.x*100/w}%`;
    input.style.top = `${anchor.y*100/h}%`;
    /* iOS Safari zooms the page when a field under 16px gets focus: keep the real font at 16px or more and shrink the box with a transform */
    const eff = l.fontSize*zoom, css = Math.max(16,eff), k = eff/css;
    input.style.fontSize = `${css}px`;
    input.style.fontFamily = StudioFonts.css(l.font || 'sans-serif'); input.style.fontWeight = String(l.fontWeight || 400);
    input.style.color = 'transparent'; /* the canvas draws the live text; this box only supplies the caret and selection, so nothing is doubled */
    input.style.lineHeight = '1.2';
    input.style.width = `${Math.max(2,Math.min(46,Math.max(input.value.length,8)+1))}ch`;
    input.style.height = `${Math.max(1,css*l.scale/100*1.2*lines)}px`;
    input.style.transformOrigin = k < 1 ? '0 50%' : '';
    input.style.transform = `rotate(${l.rotation}deg) scale(${l.scale/100*k})`;
  }
  function finishTextEdit(cancelled = false) {
    if (!textEdit) return;
    const edit = textEdit;
    textEdit = null;
    edit.input.remove();
    inlineText = null; $('typebar').hidden = true; if (edit.docked) reveal(false);
    window.visualViewport?.removeEventListener('resize',keepCaretVisible); window.visualViewport?.removeEventListener('scroll',keepCaretVisible);
    /* closing: put the view back where it was unless the person zoomed in the meantime; a fitted view refits to the space that is there now */
    if (!edit.docked && edit.viewport && Math.abs(zoom-edit.viewport.zoom) < 1e-6) { pan = {...edit.viewport.pan}; fitted = edit.viewport.fitted; }
    layout();
    if (cancelled || (edit.created && !edit.layer.text.trim())) {
      restore(edit.before);
    } else if (edit.created || edit.original !== edit.layer.text || edit.restyled) {
      contextKey = '';
      finish(edit.before);
    }
  }
  for (const host of [board,$('typebar')]) {
  host.addEventListener('input',e => {
    if (e.target !== inlineText || !textEdit) return;
    textEdit.layer.text = e.target.value;
    positionTextEdit();
    schedule();
  });
  host.addEventListener('keydown',e => {
    if (e.target !== inlineText || e.isComposing) return;
    if (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) {
      e.preventDefault();
      if (e.key === 'Escape') textEdit.cancelling = true;
      finishTextEdit();
      stage.focus({preventScroll:true});
    }
  });
  host.addEventListener('focusout',e => {
    if (textEdit?.docked && $('typebar').contains(e.relatedTarget)) return;   /* size, colour and alignment belong to the edit */
    /* on a phone, reaching for the Inspector must not delete the text you just placed: keep an empty new line as "Text" */
    if (e.target === inlineText && textEdit?.created && mobile.matches && !textEdit.layer.text.trim() && !textEdit.cancelling) { textEdit.layer.text = 'Text'; textEdit.original = ''; }
    if (e.target === inlineText) finishTextEdit();
  });
  }
  stage.addEventListener('dblclick',e => {
    if ((tool !== 'select' && tool !== 'direct') || view === 'spatial' || e.target.closest('button,#textEdit,#inlineText')) return;
    const p = position(e.clientX,e.clientY), [w,h] = dims();
    const editing = editable();
    if (editing) {
      if (e.target.dataset?.anchor !== undefined && !e.target.dataset.tangent) { anchorSel = Number(e.target.dataset.anchor); toggleSmooth(); return; }
      if (addAnchorAt(editing,p)) return;
    }
    const top = doc.layers.find(l => R.inside(l,p,w,h,5/zoom));
    if (top?.type === 'procgraph' && !top.locked) { select([top.id]); openProcEditor(top); return; }
    if (top?.type === 'text') startTextEdit(top);
    else if (top?.type === 'shape' && !top.locked && !doc.artboardLocked) pathFromShape(top);
    else if (top?.type === 'path' && !top.locked && !editAnchors) { select([top.id]); toggleAnchors(); }
  });

  function cropPreview(g,p,w,h) {
    const l = g.l;
    const a = R.local(l,g.p,w,h), b = R.local(l,p,w,h);
    if (toolOpts.cropAspect > 0) b.y = a.y+(b.y < a.y ? -1 : 1)*Math.abs(b.x-a.x)/toolOpts.cropAspect;
    const rect = rectangle(a,b), old = l.crop ?? [0,0,1,1];
    const x = clamp(rect.x/l.width+.5,old[0],old[0]+old[2]);
    const y = clamp(rect.y/l.height+.5,old[1],old[1]+old[3]);
    const endX = clamp((rect.x+rect.width)/l.width+.5,old[0],old[0]+old[2]);
    const endY = clamp((rect.y+rect.height)/l.height+.5,old[1],old[1]+old[3]);
    const c = R.center(l,w,h);
    g.crop = [x,y,endX-x,endY-y];
    draft = {points:[[x,y],[endX,y],[endX,endY],[x,endY]].map(([px,py]) => {
      const q = R.place(l,(px-.5)*l.width,(py-.5)*l.height);
      return xy({x:q.x+c.x,y:q.y+c.y});
    }).join(' ')};
  }

  /* moving a layer on a phone brings up a bin at the bottom: let go over it to delete */
  function canvasBin(show,x,y) {
    let b = $('canvasBin');
    if (!show) { if (b) b.classList.remove('on','over'); board.classList.remove('binning'); return false; }
    if (!b) { b = document.createElement('div'); b.id = 'canvasBin'; b.className = 'canvasbin'; b.setAttribute('aria-hidden','true'); b.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 13h9l1-13M10 11v5.500M14 11v5.500"/></svg>'; document.body.append(b); void b.offsetWidth; }
    b.classList.add('on'); const r = b.getBoundingClientRect(), over = Math.hypot(x-(r.left+r.width/2),y-(r.top+r.height/2)) < r.width/2+26;
    b.classList.toggle('over',over); board.classList.toggle('binning',over);
    return over;
  }
  function setHover(id) {
    if (hoverId === id) return;
    hoverId = id;
    stage.classList.toggle('hovering',!!id);
    document.querySelectorAll('[data-layer-id]').forEach(r => r.classList.toggle('hover',r.dataset.layerId === id));
    drawOverlay();
  }
  /* hover is coalesced to one lookup per frame */
  let hoverRaf = 0, hoverAt = null;
  stage.addEventListener('pointermove',e => {
    if (e.pointerType === 'touch' || gesture || tool !== 'select' || view === 'spatial' || doc.artboardLocked) { hoverAt = null; return setHover(null); }
    hoverAt = {x:e.clientX,y:e.clientY};
    if (hoverRaf) return;
    hoverRaf = requestAnimationFrame(() => {
      hoverRaf = 0;
      if (!hoverAt || gesture) return;
      const p = position(hoverAt.x,hoverAt.y), [w,h] = dims();
      setHover(hitLayer(p,w,h)?.id ?? null);
    });
  });
  stage.addEventListener('pointerleave',() => setHover(null));
  $('layerlist').addEventListener('pointerover',e => {
    const r = e.target.closest('[data-layer-id]');
    if (e.pointerType !== 'touch') setHover(r && tool === 'select' ? r.dataset.layerId : null);
  });
  $('layerlist').addEventListener('pointerleave',() => setHover(null));
  stage.addEventListener('pointermove',e => {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const g = gesture;
    if (g?.kind === 'pinch' && pointers.size === 2) {
      const pair = touchPair();
      if (multiTap && (Math.abs(pair.distance-multiTap.at.distance) > 9 || Math.hypot(pair.center.x-multiTap.at.center.x,pair.center.y-multiTap.at.center.y) > 9)) multiTap.moved = true;
      if (multiTap && !multiTap.moved) return;   /* a still two-finger tap must not nudge the view */
      if (!viewBlocked()) { zoomAt(g.center.x,g.center.y,g.z*pair.distance/g.distance); pan.x += pair.center.x-g.center.x; pan.y += pair.center.y-g.center.y; }
      Object.assign(g,pair,{z:zoom});
      layout();
      return;
    }
    const p = position(e.clientX,e.clientY);
    if (g?.kind === 'picker') { g.p = p; g.cx = e.clientX; g.cy = e.clientY; updateLoupe(g); return; }
    if (!g) {
      if (tool === 'picker' && e.pointerType === 'mouse') { hoverPick = Object.assign(hoverPick || {touch:false},{p,cx:e.clientX,cy:e.clientY,was:paintColor}); updateLoupe(hoverPick); }
      else if (loupeEl && !loupeEl.hidden) hideLoupe();
      if (tool === 'pen' && pen.length) { hover = p; drawOverlay(); }
      return;
    }
    if (g.pointer !== e.pointerId) return;
    const dx = e.clientX-g.sx, dy = e.clientY-g.sy;
    if (g.kind === 'retouch') { retouch.move(e,position); return; }
    if (!g.moved && Math.hypot(dx,dy) < (e.pointerType === 'touch' && ['move','marquee','pan'].includes(g.kind) ? 8 : 3)) return;
    g.moved = true;
    const [w,h] = dims();
    const update = () => { g.edited = true; schedule(); syncInspector(); };
    if (g.kind === 'scrub') { adjScrub(g,dx); return; }
    if (g.kind === 'corner') { retouch.pull(p); return; }
    if (g.kind === 'pan') {
      if (viewBlocked()) return;
      fitted = false;
      pan = {x:g.pan.x+dx,y:g.pan.y+dy};
      layout();
    } else if (g.kind === 'move') {
      let x = dx/zoom, y = dy/zoom;
      guides = [];
      if (snapping && !e.altKey && g.bounds) {
        const result = S.move(S.translate(g.bounds,x,y),g.targets,w,h,zoom);
        x += result.x;
        y += result.y;
        guides = result.guides;
      }
      if (!e.altKey && g.bounds && (gridCfg.snapGrid || (gridCfg.snapGuides && gridCfg.guides.length))) {
        const adj = StudioGrid.snapBox(gridCfg,S.translate(g.bounds,x,y),w,h,6/zoom);
        if (adj.snappedX && !guides.some(q => q.axis === 'x')) x += adj.x;
        if (adj.snappedY && !guides.some(q => q.axis === 'y')) y += adj.y;
      }
      for (const item of g.items) Object.assign(item.l,{x:round(item.x+x),y:round(item.y+y)});
      measure.textContent = 'Δ X '+Math.round(x)+'   Y '+Math.round(y)+' px';
      if (g.touch && mobile.matches) { const over = canvasBin(true,e.clientX,e.clientY); if (over !== !!g.bin) { g.bin = over; navigator.vibrate?.(over ? 14 : 6); } }
      update();
    } else if (g.kind === 'stretch') {
      const q = R.local({...g.l,x:g.snap.x,y:g.snap.y},p,w,h), k = (axis,s) => {
        if (!s) return 1;
        const span = g.grab[axis]-g.piv[axis];
        return span ? clamp((q[axis]-g.piv[axis])/span,.02,200) : 1;
      };
      stretchLayer(g,k('x',g.sx),k('y',g.sy));
      update();
    } else if (g.kind === 'scale' || g.kind === 'rotate') {
      const {origin,pivot} = g;
      const a = {x:origin.x-pivot.x,y:origin.y-pivot.y};
      const b = {x:a.x+dx/zoom,y:a.y+dy/zoom};
      const min = Math.max(...g.items.map(i => 1/i.scale));
      const max = Math.min(...g.items.map(i => 2000/i.scale));
      const factor = g.kind === 'scale' ? clamp((a.x*b.x+a.y*b.y)/(a.x*a.x+a.y*a.y || 1),min,max) : 1;
      let angle = 0;
      if (g.kind === 'rotate') {
        angle = (Math.atan2(b.y,b.x)-Math.atan2(a.y,a.x))*180/Math.PI;
        if (!e.altKey && (angular || e.shiftKey)) {
          const base = g.items.length === 1 ? g.items[0].rotation : 0;
          angle = Math.round((base+angle)/15)*15-base;
        } else if (!e.altKey && g.items.length === 1) {
          /* soft snap: the turn clicks onto every 45° when it passes within 3° */
          const base = g.items[0].rotation, total = base+angle, near = Math.round(total/45)*45;
          if (Math.abs(total-near) < 3) { angle = near-base; if (g.snapAt !== near) { g.snapAt = near; navigator.vibrate?.(6); } }
          else g.snapAt = null;
        }
      }
      for (const item of g.items) {
        const pos = R.transform((item.x+w/2-pivot.x)*factor,(item.y+h/2-pivot.y)*factor,R.radians(angle));
        Object.assign(item.l,{x:round(pivot.x+pos.x-w/2),y:round(pivot.y+pos.y-h/2),
          scale:round(item.scale*factor),rotation:round(item.rotation+angle)});
      }
      measure.textContent = g.kind === 'scale' ? Math.round(factor*100)+'%' : Math.round(g.items[0].l.rotation)+'°';
      update();
    } else if (g.kind === 'psel') {
      g.now = p;
      if (tool === 'marquee' && toolOpts.selShape === 'free') {
        g.trail ??= [g.p]; const last = g.trail.at(-1); if (Math.hypot(p.x-last.x,p.y-last.y)*zoom >= 2) g.trail.push(p);
        draft = {path:'M '+g.trail.map(q => `${q.x} ${q.y}`).join(' L ')+' Z'}; drawOverlay(); return;
      }
      if (tool === 'marquee') {
        const x0 = Math.min(g.p.x,p.x), x1 = Math.max(g.p.x,p.x), y0 = Math.min(g.p.y,p.y), y1 = Math.max(g.p.y,p.y);
        if (toolOpts.selShape === 'ellipse') { const cx = (x0+x1)/2, cy = (y0+y1)/2, rx = (x1-x0)/2, ry = (y1-y0)/2; draft = {path:'M '+Array.from({length:49},(_,i) => { const a = i/48*Math.PI*2; return `${cx+Math.cos(a)*rx} ${cy+Math.sin(a)*ry}`; }).join(' L ')+' Z'}; }
        else draft = {path:`M ${x0} ${y0} L ${x1} ${y0} L ${x1} ${y1} L ${x0} ${y1} Z`};
        drawOverlay();
      }
    } else if (g.kind === 'lasso') {
      const last = g.points.at(-1);
      if (Math.hypot(p.x-last.x,p.y-last.y)*zoom >= 2) g.points.push(p);
      draft = {path:'M '+g.points.map(point => `${point.x} ${point.y}`).join(' L ')};
      drawOverlay();
    } else if (g.kind === 'free') {
      const q = g.l.gradient.points[g.index]; if (q) { q.x = Math.round(clamp(p.x/w,-.2,1.2)*1e4)/1e4; q.y = Math.round(clamp(p.y/h,-.2,1.2)*1e4)/1e4; g.edited = true; update(); drawOverlay(); }
    } else if (g.kind === 'gradient') {
      g.now = p;
      draft = {line:true,x1:g.p.x,y1:g.p.y,x2:p.x,y2:p.y};
      drawOverlay();
    } else if (g.kind === 'shape') {
      g.now = fixedEnd(g.p,p,e.shiftKey);
      shapeDraft(g.p,g.now);
      drawOverlay();
    } else if (g.kind === 'marquee') {
      g.now = p;
      draft = rectangle(g.p,p);
      drawOverlay();
    } else if (g.kind === 'crop') {
      cropPreview(g,p,w,h);
      drawOverlay();
    } else if (g.kind === 'brush') {
      const last = g.l.points.at(-1);
      if (Math.hypot(p.x-last[0],p.y-last[1])*zoom < 1.5) return;
      g.l.points.push([p.x,p.y]);
      g.pressure?.push(e.pressure);
      schedule();
    } else if (g.kind === 'pen') {
      const last = pen.at(-1);
      last[2] = p.x-last[0];
      last[3] = p.y-last[1];
      drawOverlay();
    } else if (g.kind === 'anchor') {
      const q = R.local(g.l,p,w,h), point = g.l.points[g.index];
      if (g.tangent) g.l.points = StudioPath.setHandle(g.l.points,g.index,g.tangent,[q.x-point[0],q.y-point[1]],e.altKey);
      else {
        const at = snapPoint(q,g.l);
        g.l.points = g.l.points.map((v,i) => i === g.index ? [at.x,at.y,...v.slice(2)] : v);
      }
      update();
    }
  });
  /* two-finger tap undoes, three-finger tap redoes; a double tap on the space around the artwork fits it */
  let lastOutsideTap = 0;
  function pointerEnd(e,cancelled) {
    const known = pointers.delete(e.pointerId);
    if (tapped && tapped.id === e.pointerId) { const l = tapped.l; tapped = null; if (!cancelled && e.type === 'pointerup' && doc.layers.includes(l)) { startTextEdit(l); return; } }
    if (known && multiTap && !pointers.size) {
      const t = multiTap; multiTap = null;
      if (!cancelled && !t.moved && performance.now()-t.t < 350) {
        endGesture(true);
        const b = $(t.fingers === 2 ? 'undo' : 'redo');
        if (!b.disabled) { navigator.vibrate?.(8); b.click(); notice(t.fingers === 2 ? 'Undone' : 'Redone'); }
        return;
      }
    }
    if (known && !cancelled && gesture?.kind === 'pan' && !gesture.moved && !gesture.tapAnchor && gesture.pointer === e.pointerId) {
      if (performance.now()-lastOutsideTap < 320 && !zoomLocked) { lastOutsideTap = 0; navigator.vibrate?.(8); endGesture(true); fit(); return; }
      lastOutsideTap = performance.now();
    }
    if (gesture?.kind === 'pinch' || gesture?.pointer === e.pointerId) endGesture(cancelled);
  }
  stage.addEventListener('pointerup',e => pointerEnd(e,false));
  stage.addEventListener('pointercancel',e => pointerEnd(e,true));
  stage.addEventListener('lostpointercapture',e => pointerEnd(e,true));
  stage.addEventListener('wheel',e => {
    e.preventDefault();
    if (view !== 'spatial' && !gesture) zoomAt(e.clientX,e.clientY,zoom*Math.exp(-e.deltaY*.0017));
  },{passive:false});
  stage.addEventListener('pointerleave',() => {
    if (!gesture) hideLoupe();
    if (pen.length && !gesture) { hover = null; drawOverlay(); }
  });
  let viewSettled = false;   /* a locked viewport keeps its real zoom and the spot at the centre when the stage resizes (Timeline, Adjust, keyboard), it never refits */
  new ResizeObserver(() => { if (zoomLocked && viewSettled && fitted) fitted = false; if (stage.clientWidth) viewSettled = true; layout(); }).observe(stage);

  /* ---- pixel selection (model: pixelsel.js). One selection per document view, held in memory; it is not saved with the project. ---- */
  const PS = StudioPixelSel;
  let psel = null, pselPath = '';
  const planeOf = () => PS.planeSize(...dims());
  function setPsel(next,note) {
    psel = next && !PS.isEmpty(next) ? next : null; hudKey = '';
    pselPath = '';
    if (psel) { const [w] = dims(), k = w/psel.w; pselPath = PS.outline(psel).map(([a,b,c,d]) => `M${a*k} ${b*k}L${c*k} ${d*k}`).join(''); }
    if (note && psel) notice(note); else if (note === undefined && !psel) notice('Selection cleared.');
    drawOverlay();
  }
  const pselHas = () => { if (!psel) { notice('Make a selection first with the marquee or the magic wand.'); return false; } return true; };
  function pselInvert() { if (!psel) { setPsel(PS.fromRect(...planeOf(),0,0,1e6,1e6),'Everything selected.'); return; } setPsel(PS.invert(psel),'Selection inverted.'); }
  function pselFeather(n) { if (pselHas()) setPsel(PS.feather(psel,n),'Feathered by '+n+' px.'); }
  function pselGrow(n) { if (pselHas()) setPsel(PS.grow(psel,n),'Selection grown.'); }
  function pselShrink(n) { if (pselHas()) { const next = PS.shrink(psel,n); if (PS.isEmpty(next)) notice('Shrinking removed the whole selection.'); setPsel(next,'Selection shrunk.'); } }
  function pselPNG() {
    const c = document.createElement('canvas'); c.width = psel.w; c.height = psel.h;
    c.getContext('2d').putImageData(new ImageData(PS.toRGBA(psel),psel.w,psel.h),0,0);
    return c.toDataURL('image/png');
  }
  function pselMakeMask() {
    if (!pselHas()) return;
    const l = activeLayer();
    if (!l || ['adjustment','group','crt','background'].includes(l.type) || l.locked) { notice('Select a picture, shape or text layer to mask.'); return; }
    contextKey = ''; const src = pselPNG(); change(() => { l.mask = {kind:'bitmap',invert:false,src}; });
    notice('Selection is now the mask of '+l.name+'. Invert it in Layer styles if you need the other side.');
  }
  function pselFillLayer() {
    if (!pselHas()) return;
    const [w,h] = dims(), src = pselPNG();
    change(() => insert([build('shape',{shape:'rectangle',width:w,height:h,x:0,y:0,fill:paintColor,stroke:paintColor,strokeWidth:0,name:'Selection fill',mask:{kind:'bitmap',invert:false,src}})]));
    setTool('select'); notice('Filled the selection with '+paintColor+' on a new layer.');
  }
  function pselCopyLayer() {
    if (!pselHas()) return;
    const [w,h] = dims(), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); g.drawImage(canvas,0,0,w,h);
    const m = document.createElement('canvas'); m.width = w; m.height = h;
    const mg = m.getContext('2d'); mg.imageSmoothingEnabled = true; mg.putImageData(new ImageData(PS.toRGBA(psel),psel.w,psel.h),0,0);
    const big = document.createElement('canvas'); big.width = w; big.height = h; big.getContext('2d').drawImage(m,0,0,psel.w,psel.h,0,0,w,h);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(big,0,0); g.globalCompositeOperation = 'source-over';
    const b = PS.bounds(psel), k = w/psel.w, x0 = Math.floor(b.x0*k), y0 = Math.floor(b.y0*k), cw = Math.max(1,Math.ceil(b.x1*k)-x0), ch = Math.max(1,Math.ceil(b.y1*k)-y0);
    const out = document.createElement('canvas'); out.width = cw; out.height = ch; out.getContext('2d').drawImage(cv,x0,y0,cw,ch,0,0,cw,ch);
    const src = out.toDataURL('image/png');
    const l = StudioDocument.layer('image',{src,width:cw,height:ch,x:Math.round(x0+cw/2-w/2),y:Math.round(y0+ch/2-h/2),name:'Selection copy'});
    change(() => insert([l])); setTool('select'); notice('Copied the selection to a new layer.');
  }
  function pselShapeFrom(g) {
    const [pw,ph] = planeOf(), [w,h] = dims(), a = {x:g.p.x*pw/w,y:g.p.y*ph/h}, b = {x:g.now.x*pw/w,y:g.now.y*ph/h};
    if (toolOpts.selShape === 'free') return PS.fromPolygon(pw,ph,(g.trail || [g.p]).map(q => [q.x*pw/w,q.y*ph/h]));
    return toolOpts.selShape === 'ellipse' ? PS.fromEllipse(pw,ph,a.x,a.y,b.x,b.y) : PS.fromRect(pw,ph,a.x,a.y,b.x,b.y);
  }
  const pselModeOf = e => e.shiftKey && e.altKey ? 'intersect' : e.shiftKey ? 'add' : e.altKey ? 'subtract' : toolOpts.selMode;
  function pselWand(g) {
    const [pw,ph] = planeOf(), [w,h] = dims(), t = document.createElement('canvas'); t.width = pw; t.height = ph;
    const tg = t.getContext('2d',{willReadFrequently:true}); tg.drawImage(canvas,0,0,pw,ph);
    const px = tg.getImageData(0,0,pw,ph).data;
    const sel = PS.wand(px,pw,ph,g.p.x*pw/w,g.p.y*ph/h,toolOpts.wandTol,!!toolOpts.wandContig);
    return sel;
  }
  /* ---- snapshots: named restore points kept for the session; restoring is one undo step ---- */
  const snapshots = StudioSnapshots.create();
  /* ---- pixel retouching and distort (engine: retouch.js, canvas side: retouch-ui.js) ---- */
  const pselCanvas = () => { if (!psel) return null; const c = document.createElement('canvas'); c.width = psel.w; c.height = psel.h; c.getContext('2d').putImageData(new ImageData(PS.toRGBA(psel),psel.w,psel.h),0,0); return c; };
  retouch = StudioRetouchUI.create({R,E:StudioRetouch,opts:toolOpts,doc:() => doc,dims,selected,select,notice,capture,restore,schedule,redraw:drawOverlay,color:() => paintColor,canMask:StudioLayerFx.canMask,
    finish:before => { contextKey = ''; finish(before); },selectionCanvas:pselCanvas,clearSelection:() => setPsel(null,''),
    addPixels(w,h) { const src = blankPng(w,h), n = doc.layers.filter(l => /^Paint \d+$/.test(l.name || '')).length+1, l = StudioDocument.layer('image',{name:'Paint '+n,src,width:w,height:h,x:0,y:0}); insert([l]); const c = document.createElement('canvas'); c.width = w; c.height = h; Object.assign(R.image(src),{img:Object.assign(c,{naturalWidth:w,naturalHeight:h})}); return doc.layers.find(x => x.id === l.id); }});
  R.onDecode = schedule;
  async function toPixels(l) {
    if (!l || l.type === 'image' || unbakeable.has(l.type) || ['background','adjustment','group'].includes(l.type) || l.locked) { notice('Choose a text, shape or drawing layer to turn into pixels.'); return; }
    try { const b = await bakeLayers([{...l,opacity:100,blend:'source-over',group:undefined}]); await R.image(b.src).ready; change(() => { const i = doc.layers.findIndex(x => x.id === l.id); if (i < 0) return; doc.layers[i] = StudioDocument.layer('image',{id:l.id,name:l.name,src:b.src,width:b.w,height:b.h,x:0,y:0,opacity:l.opacity,blend:l.blend,group:l.group}); contextKey = ''; }); notice('Turned into pixels. Every retouch brush works on it now.'); } catch (error) { notice(error.message); }
  }
  function takeSnapshot() {
    const r = snapshots.add(doc);
    notice(r.dropped.length ? `Snapshot saved. Dropped the oldest (${r.dropped.join(', ')}) to stay within memory.` : 'Snapshot saved. It stays until you close Studio.');
  }
  function restoreSnapshot(id) {
    const saved = snapshots.get(id);
    if (!saved) { notice('That snapshot is gone.'); return; }
    const before = capture();
    doc = saved; selection = selection.filter(x => doc.layers.some(l => l.id === x)); contextKey = ''; pen = []; graph.clear();
    finish(before);
    notice('Snapshot restored. Undo brings back what you had.');
  }
  function openSnapshots() {
    const list = snapshots.list();
    menu('Snapshots',[
      ['Save snapshot of this state',takeSnapshot],
      ...list.map(s => [`${s.name} · ${StudioSnapshots.age(s.when)} · ${s.layers} layer${s.layers === 1 ? "" : "s"}`,() => menu(s.name,[
        ['Restore this snapshot',() => restoreSnapshot(s.id)],
        ['Delete this snapshot',() => { snapshots.remove(s.id); openSnapshots(); }]
      ],'Back')]),
      ...(list.length ? [] : [['No snapshots yet. Save one before a risky edit.',() => {}]])
    ]);
  }
  /* menus from the menu bar drop down under their button on wide screens (arrow keys move, Escape closes) and open as a sheet on phones.
     A command that opens a sub-menu replaces the list in place, with a way back. */
  let menuAnchor = null, menuRender = 0;
  function dropMenu(anchor,title,entries,root) {
    let pop = StudioPopover.current;
    if (!pop || pop.anchor !== anchor || !pop.el.classList.contains('menu-pop'))
      pop = StudioPopover.open({anchor,label:title+' menu',className:'menu-pop',width:300,below:true,onClose:() => { if (menuAnchor === anchor) menuAnchor = null; }});
    menuRender++;
    const list = document.createElement('div'); list.className = 'menu-list'; list.setAttribute('role','menu'); list.setAttribute('aria-label',title);
    if (!root) {
      const back = Object.assign(document.createElement('button'),{type:'button',className:'menu-back',textContent:'‹ '+anchor.dataset.menu});
      back.onclick = () => openCommandMenu(anchor.dataset.menu);
      list.append(back);
    }
    for (const entry of entries) {
      if (entry === '-' || entry?.[0] === '-') { list.append(Object.assign(document.createElement('hr'),{className:'menu-sep'})); continue; }
      const [label,run,disabled] = entry;
      const m = /^(.*?)\s{2,}(\S.*)$/.exec(label);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'menu-item'; b.setAttribute('role','menuitem');
      b.append(Object.assign(document.createElement('span'),{textContent:m ? m[1] : label}));
      if (m) b.append(Object.assign(document.createElement('kbd'),{textContent:m[2]}));
      if (disabled) b.disabled = true;
      b.onclick = () => {
        const before = menuRender; menuAnchor = anchor;
        try { run(); } finally { if (menuRender === before) { menuAnchor = null; pop.close(); } }
      };
      list.append(b);
    }
    list.onkeydown = e => {
      const items = [...list.querySelectorAll('button:not(:disabled)')], i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(i+(e.key === 'ArrowDown' ? 1 : -1)+items.length)%items.length]?.focus(); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault(); const bar = all('#menubar [data-menu]'), j = bar.indexOf(anchor);
        const next = bar[(j+(e.key === 'ArrowRight' ? 1 : -1)+bar.length)%bar.length]; menuKeys = true; next.focus(); openCommandMenu(next.dataset.menu,next);
      }
    };
    pop.body.replaceChildren(list); pop.place();
    if (menuKeys) list.querySelector('button:not(:disabled)')?.focus();
  }
  let menuKeys = false;
  function menu(title,entries,closeLabel = 'Close') {
    if (menuAnchor && innerWidth >= 700) { dropMenu(menuAnchor,title,entries,false); return; }
    entries = entries.filter(e => e !== '-' && e?.[0] !== '-' && !e[2]);
    $('modaltitle').textContent = title;
    $('modalcancel').textContent = closeLabel;
    const content = $('modalcontent');
    content.className = 'modalmenu';
    content.replaceChildren();
    for (const [label,run] of entries) content.append(action(label,() => {
      $('modal').close();
      run();
    }));
    $('modal').showModal();
  }

  /* ---- plugins: declarative adjustments (see plugins.js, docs/STUDIO_PLUGINS.md) ---- */
  function missingPluginNote(l) {
    const box = document.createElement('div'); box.className = 'pluginnote'; box.dataset.sect = 'type';
    const m = StudioPlugins.missing({layers:[l]})[0];
    box.append(Object.assign(document.createElement('p'),{className:'muted compact',textContent:`This layer uses the plugin "${l.adj.kind}", which is ${m?.state || 'not active'}. It shows the picture unchanged and keeps its settings (${Object.keys(l.adj).filter(k => k !== 'kind').length} saved). Install or enable the plugin to use it again.`}),action('Open plugins',openPlugins));
    return box;
  }
  /* any change to the plugin list (this tab) redraws, reconnects held-aside graph nodes and rebuilds the inspector */
  StudioPlugins.on(() => { StudioPlugins.reconnect(doc); contextKey = ''; schedule(); });
  const PLUGIN_TEMPLATE_URL = 'plugins/templates/studio-adjustment.n0fx', PLUGIN_EXAMPLE_URL = 'plugins/examples/studio.mattewarm.n0fx';
  function openPlugins() {
    const el = (t,props = {},...kids) => { const e = Object.assign(document.createElement(t),props); e.append(...kids); return e; };
    $('modaltitle').textContent = 'Plugins'; $('modalcancel').textContent = 'Close';
    const content = $('modalcontent'); content.className = 'pluginsheet'; content.replaceChildren();
    const status = el('pre',{className:'pluginstatus',role:'status'});
    const say = (text,bad) => { status.textContent = text; status.dataset.bad = bad ? '1' : ''; };
    const list = el('div',{className:'pluginlist'});
    const refresh = () => {
      list.replaceChildren();
      const gone = StudioPlugins.missing(doc);
      if (gone.length) list.append(el('div',{className:'pluginmissing'},el('b',{textContent:'Missing from this project'}),...gone.map(m => el('div',{className:'muted compact',textContent:`${m.id}: ${m.state}; used by ${[m.layers && m.layers+' layer'+(m.layers > 1 ? 's' : ''),m.nodes && m.nodes+' graph node'+(m.nodes > 1 ? 's' : '')].filter(Boolean).join(' and ')}. Settings are kept.`}))));
      if (!StudioPlugins.items.length) list.append(el('p',{className:'muted compact',textContent:'No plugins installed.'}));
      for (const it of StudioPlugins.items) {
        const j = it.j, row = el('div',{className:'pluginrow'});
        const meta = el('div',{className:'pluginmeta'},el('b',{textContent:j.name}),el('span',{className:'muted compact',textContent:`${j.id} · v${j.version} · ${j.author} · ${j.licence}${it.hash ? ' · '+it.hash : ''}`}),
          j.description ? el('span',{className:'muted compact',textContent:j.description}) : '',it.broken ? el('span',{className:'pluginbad',textContent:'Turned off: '+it.broken}) : StudioPlugins.SAFE ? el('span',{className:'muted compact',textContent:'Safe mode: plugins are off.'}) : '');
        const on = action(it.on ? 'On' : 'Off',() => { StudioPlugins.setOn(j.id,!it.on); StudioPlugins.reconnect(doc); contextKey = ''; schedule(); refresh(); }); on.setAttribute('aria-pressed',String(it.on)); if (StudioPlugins.SAFE) on.disabled = true;
        const save = action('Export',() => download(new Blob([JSON.stringify(j,null,2)],{type:'application/json'}),'n0fx',j.id));
        const del = action('Remove',() => { StudioPlugins.remove(j.id); contextKey = ''; schedule(); refresh(); });
        row.append(meta,el('div',{className:'chips'},on,save,del)); list.append(row);
      }
    };
    const install = async text => {
      let j; try { j = JSON.parse(text); } catch (e) { say('That is not valid JSON ('+e.message+'). Check commas, quotes and brackets.',true); return; }
      const r = await StudioPlugins.install(j);
      if (r.ok) { StudioPlugins.reconnect(doc); contextKey = ''; schedule(); say('Installed "'+j.name+'" by '+j.author+'. It adds an adjustment under Image, Adjustments, Plugins, and a node in Graph.'+(r.warnings.length ? '\n'+r.warnings.map(w => '• '+w).join('\n') : ''),false); refresh(); }
      else say('Fix these first:\n'+r.errors.map(e => '• '+e).join('\n'),true);
    };
    const paste = el('textarea',{className:'field',rows:6,spellcheck:false,placeholder:'Paste a plugin here, or import a .n0fx file.'}); paste.setAttribute('aria-label','Plugin JSON');
    const file = el('input',{type:'file',accept:'.n0fx,.json,application/json',hidden:true});
    file.onchange = async () => { const f = file.files[0]; file.value = ''; if (!f) return; if (f.size > 200*1024) { say('That file is larger than 200 KB.',true); return; } paste.value = await f.text(); say('Loaded '+f.name+'. Press Install to add it. It is data and formulas only; nothing in it runs as code.',false); };
    const fetchInto = async url => { try { const r = await fetch(url); if (!r.ok) throw Error(r.status); paste.value = await r.text(); say('Loaded. Press Install to add it.',false); } catch { say('Could not load that file here. Open Studio from a web server, or paste the JSON.',true); } };
    content.append(
      el('p',{className:'muted compact',textContent:StudioPlugins.SAFE ? 'Safe mode: every plugin is off. Open Studio without ?safe=1 to use them.' : 'Plugins add adjustments to Studio and Graph. They are formulas and sliders only: no plugin runs code, and none can read your project or files.'}),
      list,el('div',{className:'chips'},action('Import file…',() => file.click()),action('Load example',() => fetchInto(PLUGIN_EXAMPLE_URL)),action('Load starter template',() => fetchInto(PLUGIN_TEMPLATE_URL))),file,
      paste,el('div',{className:'chips'},action('Install',() => install(paste.value))),status);
    refresh(); $('modal').showModal();
  }

  /* ---- Tools: search every registry command (studio-app/registry*.js) and run it from a small generated form. The same commands assistants call. ---- */
  function openTools(only) {
    const el = (t,props = {},...kids) => { const e = Object.assign(document.createElement(t),props); e.append(...kids); return e; };
    const reg = StudioRegistry.describe(), content = $('modalcontent');
    $('modaltitle').textContent = 'Tools'; $('modalcancel').textContent = 'Close';
    content.className = 'effect-palette'; content.replaceChildren();
    const search = el('input',{className:'field',type:'search',placeholder:'Search tools: align, mask, gradient, exposure…'}); search.setAttribute('aria-label','Search tools');
    const list = el('div',{className:'effect-results'}), say = el('p',{className:'muted compact',role:'status'});
    const run = async (tool,args) => {
      try {
        if (StudioRegistry.tools().find(t => t.name === tool)?.paper) await pro.paper();
        const r = StudioRegistry.run(JSON.parse(JSON.stringify(doc)),[{tool,args}],{validateDefinition:vector.validateDefinition});
        change(() => { for (const k of Object.keys(doc)) if (!(k in r.project)) delete doc[k]; Object.assign(doc,r.project); });
        const ids = r.changed.filter(id => doc.layers.some(l => l.id === id)); if (ids.length) select(ids.slice(0,1)); contextKey = '';
        $('modal').close(); notice(`${tool} applied`);
      } catch (e) { say.textContent = e.design ? e.message.replace(/^commands\[0\] \([^)]*\): /,'') : 'That could not be applied.'; say.dataset.bad = '1'; }
    };
    // The mask command has conditional inputs. A human should pick the visible
    // layer names and see only the controls for the requested mask kind; the
    // registry continues to accept exact stable IDs for automation.
    const maskForm = t => {
      content.replaceChildren(); $('modaltitle').textContent = t.title;
      const F = StudioLayerFx, targets = doc.layers.filter(F.canMask), selected = activeLayer();
      const choose = (title,options,value) => {
        const input = el('select',{className:'field'}); input.setAttribute('aria-label',title);
        for (const [v,label] of options) input.append(el('option',{value:v,textContent:label}));
        input.value = value; return input;
      };
      const row = (title,input) => el('label',{className:'mask-command-field'},el('span',{className:'fieldlabel',textContent:title}),input);
      const target = choose('Layer to mask',targets.map(l => [l.id,maskLayerName(l)]),targets.includes(selected) ? selected.id : targets[0]?.id);
      const kind = choose('Mask type',[['rect','Rectangle'],['ellipse','Ellipse'],['gradient','Fade'],['layer','From layer']],'rect');
      const details = el('div',{className:'effect-results'}), invert = choose('Show',[['inside','Inside mask'],['outside','Outside mask']],'inside');
      let args = null;
      const apply = action('Apply mask',() => { if (args) run(t.name,args()); });
      const refresh = () => {
        details.replaceChildren(); say.textContent = '';
        const l = targets.find(x => x.id === target.value), k = kind.value;
        if (!l) { apply.disabled = true; details.append(el('p',{className:'muted compact',textContent:'Add or unlock a picture layer first.'})); return; }
        apply.disabled = false;
        const base = () => ({layer:l.id,kind:k,invert:invert.value === 'outside'});
        if (k === 'layer') {
          const sources = maskSourceChoices(l), src = choose('Mask source',[['','Choose a source…'],...sources.map(x => [x.id,maskLayerName(x)])],sources.some(x => x.id === l.mask?.ref) ? l.mask.ref : '');
          const channel = choose('Read source',[['alpha','Alpha (coverage)'],['luma','Brightness']],l.mask?.channel || 'alpha');
          details.append(row('Mask source',src),row('Read source',channel),el('p',{className:'muted compact',textContent:sources.length ? maskSourceTip : 'Add another picture layer that does not depend on this one.'}));
          const valid = () => { apply.disabled = !!F.maskRefusal(doc.layers,l,src.value); };
          src.onchange = valid; valid(); args = () => ({...base(),ref:src.value,channel:channel.value});
        } else {
          const [w,h] = dims(), d = l.mask?.kind === k ? l.mask : F.newMask(k,w,h), values = k === 'gradient' ? {fromX:['Fade start X',d.from[0]],fromY:['Fade start Y',d.from[1]],toX:['Fade end X',d.to[0]],toY:['Fade end Y',d.to[1]]} : {x:['Left',d.x],y:['Top',d.y],w:['Width',d.w],h:['Height',d.h],feather:['Feather',d.feather]};
          const fields = Object.entries(values).map(([key,[title,v]]) => {
            const spec = t.params.properties[key], input = el('input',{className:'field',type:'number',inputMode:'decimal',min:spec.minimum,max:spec.maximum,step:'any',value:String(v)}); input.setAttribute('aria-label',title+' (px)');
            details.append(row(title+' (px)',input)); input.oninput = () => { apply.disabled = fields.some(([,f]) => !f.value || !f.validity.valid); }; return [key,input];
          });
          args = () => ({...base(),...Object.fromEntries(fields.map(([key,f]) => [key,f.valueAsNumber]))});
        }
      };
      kind.onchange = refresh; target.onchange = () => { const l = targets.find(x => x.id === target.value); if (l?.mask && l.mask.kind !== 'bitmap') kind.value = l.mask.kind; else kind.value = 'rect'; invert.value = l?.mask?.invert ? 'outside' : 'inside'; refresh(); };
      content.append(el('p',{className:'muted compact',textContent:'Keep your original artwork. The mask only controls which parts are visible.'}),row('Layer to mask',target),row('Mask type',kind),details,row('Show',invert),el('div',{className:'chips'},apply,action('Back',() => open())),say);
      target.onchange();
    };
    const form = t => {
      if (t.name === 'mask.set') { maskForm(t); return; }
      if (t.name === 'mask.clear') {
        content.replaceChildren(); $('modaltitle').textContent = t.title;
        const targets = doc.layers.filter(l => l.mask && !l.locked), sel = activeLayer();
        const input = el('select',{className:'field'}); input.setAttribute('aria-label','Layer to unmask');
        for (const l of targets) input.append(el('option',{value:l.id,textContent:maskLayerName(l)}));
        input.value = targets.includes(sel) ? sel.id : targets[0]?.id || '';
        const apply = action('Remove mask',() => run(t.name,{layer:input.value})); apply.disabled = !targets.length;
        content.append(el('p',{className:'muted compact',textContent:targets.length ? 'Reveal the original layer. No source pixels are changed.' : 'No unlocked layer has a mask.'}),el('label',{className:'mask-command-field'},el('span',{className:'fieldlabel',textContent:'Layer to unmask'}),input),el('div',{className:'chips'},apply,action('Back',() => open())),say); return;
      }
      content.replaceChildren(); $('modaltitle').textContent = t.title;
      const args = {}, rows = el('div',{className:'effect-results'});
      const sel = activeLayer(); const props = t.params.properties;
      const needsLayer = t.required.includes('layer') || ('layer' in props); if (needsLayer && sel) args.layer = sel.id;
      for (const [k,s] of Object.entries(props)) {
        if (k === 'id' || k === 'name' && t.target === 'new') continue;
        const label = el('label',{className:'fieldlabel',textContent:k+(t.required.includes(k) ? ' *' : '')}); let input;
        if (k === 'layer') { input = el('select',{className:'field'}); for (const l of doc.layers) input.append(el('option',{value:l.id,textContent:`${l.name} (${l.id})`})); input.value = args.layer || doc.layers[0]?.id || ''; args.layer = input.value; input.onchange = () => { args.layer = input.value; }; }
        else if (s.enum) { input = el('select',{className:'field'}); if (!t.required.includes(k)) input.append(el('option',{value:'',textContent:'(default)'})); for (const o of s.enum) input.append(el('option',{value:o,textContent:o})); input.value = s.default ?? (t.required.includes(k) ? s.enum[0] : ''); input.onchange = () => { if (input.value === '') delete args[k]; else args[k] = input.value; }; if (input.value) args[k] = input.value; }
        else if (s.type === 'boolean') { input = el('input',{type:'checkbox',checked:!!s.default}); input.onchange = () => { args[k] = input.checked; }; }
        else if (s.type === 'number' || s.type === 'integer') { input = el('input',{className:'field',type:'number',inputMode:'decimal',min:s.minimum,max:s.maximum,step:s.type === 'integer' ? 1 : 'any',placeholder:s.default !== undefined ? String(s.default) : ''}); if (s.default !== undefined && t.required.includes(k)) { input.value = s.default; args[k] = s.default; } input.oninput = () => { if (input.value === '') delete args[k]; else args[k] = Number(input.value); }; }
        else if (s.pattern && /0-9a-fA-F/.test(s.pattern)) { input = el('input',{type:'color',value:s.default || '#ffffff'}); input.style.minHeight = '44px'; input.style.width = '100%'; if (s.default || t.required.includes(k)) args[k] = input.value; input.oninput = () => { args[k] = input.value; }; }
        else if (s.type === 'string') { input = k === 'text' ? el('textarea',{className:'field',rows:3}) : el('input',{className:'field',type:'text'}); input.oninput = () => { if (input.value === '') delete args[k]; else args[k] = input.value; }; }
        else continue;   /* lists and objects are for assistants; the form skips them */
        input.setAttribute('aria-label',k); const hint = s.description ? el('small',{className:'muted',textContent:s.description}) : ''; rows.append(label,input,hint);
      }
      const unsupported = Object.values(props).some((s,i) => !['string','number','integer','boolean'].includes(s.type) && t.required.includes(Object.keys(props)[i]));
      content.append(el('p',{className:'muted compact',textContent:t.summary}),rows,unsupported ? el('p',{className:'muted compact',textContent:'This tool needs a list; it is for assistants. Use the panel tools instead.'}) : el('div',{className:'chips'},action('Apply',() => run(t.name,args)),action('Back',() => open())),say);
      say.textContent = '';
    };
    const results = q => {
      list.replaceChildren(); const words = q.toLowerCase().split(/\s+/).filter(Boolean); let group = '';
      for (const t of reg.tools.filter(t => words.every(w => (t.name+' '+t.title+' '+t.summary+' '+t.group).toLowerCase().includes(w)))) {
        if (t.group !== group) { group = t.group; list.append(el('div',{className:'fieldlabel',textContent:group})); }
        const b = el('button',{className:'softbtn',type:'button'},el('span',{textContent:t.title}),el('small',{textContent:t.summary})); b.onclick = () => form(t); list.append(b);
      }
      if (!list.children.length) list.append(el('p',{className:'muted compact',textContent:'No tool matches. Try a shorter word.'}));
    };
    const open = () => { content.replaceChildren(search,list); $('modaltitle').textContent = 'Tools'; results(search.value); };
    search.oninput = () => results(search.value); open(); const one = typeof only === 'string' && reg.tools.find(t => t.name === only); if (one) form(one); $('modal').showModal(); if (!one) search.focus();
  }
  /* ---- Filter gallery: every n0ise Effects module (dither, halftone, CRT, glitch, print, toon…) on the selected layer, like Photoshop's
     Filter Gallery. Effects opens over Studio with the layer's pixels; Apply adds the result as a new layer above and hides the original. ---- */
  let gallery = null, lastGallery = null;
  async function openFilterGallery(lookId) {
    const l = activeLayer();
    if (!l) { notice('Select a layer to filter.'); return; }
    if (gallery || gesture) return;
    const [w,h] = dims(), k = Math.min(1,4096/Math.max(w,h)), W = Math.max(1,Math.round(w*k)), H = Math.max(1,Math.round(h*k));
    let source, whole = false;
    try { source = R.layerRaster(l,W,H).canvas; } catch { source = null; }
    /* a 3D or live layer has no pixels of its own here: filter what is on the artboard instead, as a new layer on top */
    if (!source || alphaOf(source).empty) {
      try {
        const img = await createImageBitmap(await exportPNG());
        source = Object.assign(document.createElement('canvas'),{width:W,height:H}); source.getContext('2d').drawImage(img,0,0,W,H); whole = true;
      } catch { notice('Could not read the artwork. Try again after it has finished drawing.'); return; }
    }
    const blob = await new Promise(r => source.toBlob(r,'image/png'));
    if (!blob) { notice('This layer is empty, so there is nothing to filter.'); return; }
    try { const handoff = await import('../src/handoff.js'); await handoff.put(blob,{from:'studio',name:l.name}); }
    catch { notice('Could not open the filter gallery. Reload Studio and try again.'); return; }
    const el = document.createElement('div'); el.className = 'fxgallery'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label','Filter gallery');
    const bar = document.createElement('div'); bar.className = 'fxg-bar';
    const cancel = Object.assign(document.createElement('button'),{type:'button',className:'fxg-btn',textContent:'Cancel'});
    const title = Object.assign(document.createElement('div'),{className:'fxg-title'});
    title.append(Object.assign(document.createElement('b'),{textContent:'Filter gallery'}),Object.assign(document.createElement('span'),{textContent:whole ? 'Whole artwork (this layer has no pixels of its own)' : l.name}));
    const apply = Object.assign(document.createElement('button'),{type:'button',className:'fxg-btn primary',textContent:'Apply'});
    bar.append(cancel,title,apply);
    const frame = Object.assign(document.createElement('iframe'),{src:'effects.html?gallery=1'+(typeof lookId === 'string' ? '&look='+encodeURIComponent(lookId) : '')+'#from=studio',title:'n0ise Effects'});
    el.append(bar,frame); document.body.append(el);
    gallery = {el,l,source};
    const close = () => { removeEventListener('message',onMessage); el.remove(); gallery = null; };
    const onMessage = async e => {
      if (e.origin !== location.origin || e.source !== frame.contentWindow || !e.data) return;
      if (e.data.type === 'n0fx-cancel') close();
      if (e.data.type !== 'n0fx-result') return;
      if (e.data.error) { apply.disabled = false; apply.textContent = 'Apply'; notice(e.data.error); return; }
      close();
      await applyFiltered(l,source,e.data.blob,e.data.name,whole);
    };
    addEventListener('message',onMessage);
    cancel.onclick = close;
    apply.onclick = () => { apply.disabled = true; apply.textContent = 'Applying…'; frame.contentWindow.postMessage({type:'n0fx-render'},location.origin); };
    frame.addEventListener('load',() => frame.focus(),{once:true});
  }
  function alphaOf(cv) {
    const probe = document.createElement('canvas'), k = Math.min(1,256/Math.max(cv.width,cv.height));
    probe.width = Math.max(1,Math.round(cv.width*k)); probe.height = Math.max(1,Math.round(cv.height*k));
    const g = probe.getContext('2d',{willReadFrequently:true}); g.drawImage(cv,0,0,probe.width,probe.height);
    const a = g.getImageData(0,0,probe.width,probe.height).data; let empty = true, clear = false;
    for (let i = 3; i < a.length; i += 4) { if (a[i] > 2) empty = false; if (a[i] < 250) clear = true; if (!empty && clear) break; }
    return {empty,clear};
  }
  async function applyFiltered(l,source,blob,name,whole) {
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image(); img.src = url; await img.decode();
      const out = document.createElement('canvas'); out.width = source.width; out.height = source.height;
      const g = out.getContext('2d'); g.drawImage(img,0,0,out.width,out.height);
      /* keep the layer's shape: a cut-out or text layer stays cut out after the filter */
      if (!whole && alphaOf(source).clear) { g.globalCompositeOperation = 'destination-in'; g.drawImage(source,0,0); }
      const src = out.toDataURL('image/png');
      await R.image(src).ready;
      const [w,h] = dims();
      const made = build('image',{name:`${whole ? 'Artwork' : l.name} · ${name || 'Effects'}`.slice(0,120),src,palette:keyColours(img),width:w,height:h});
      if (l.group && !whole) made.group = l.group;
      change(() => {
        graph.clear();
        const i = whole ? 0 : doc.layers.indexOf(l);
        doc.layers.splice(i < 0 ? 0 : i,0,made);
        if (!whole) l.visible = false;
        n0react('layer');
        selection = [made.id]; rail = 'layers';
      });
      lastGallery = name || 'Effects';
      notice(whole ? 'Filter applied as a new layer on top. Hide it to see the layers underneath.' : 'Filter applied as a new layer. The original is hidden underneath.');
    } catch { notice('Could not apply the filter. Try again, or download a PNG from Effects and import it.'); }
    finally { URL.revokeObjectURL(url); }
  }
  /* Same GPU program/typed chain as the live layer. Preview at small size,
     without touching the document or its full-size render/cache. */
  function previewGraphEffect(l,chain,nodeId) {
    if (!gpu?.previewLayer || view === 'spatial' || !l?.visible) return null;
    try {
      const [w,h]=dims(), k=Math.min(224/Math.max(w,h),1), W=Math.max(8,Math.round(w*k)), H=Math.max(8,Math.round(h*k));
      const source=document.createElement('canvas'); source.width=W; source.height=H;
      const ctx=source.getContext('2d'); ctx.scale(W/w,H/h);
      if (l.type !== 'scene') {
        R.drawLayer(ctx,l,w,h,false);
        if (alphaOf(source).empty) return null;
      }
      const cv=gpu.previewLayer({...l,chain},doc,W,H,()=>source,nodeId);
      return cv && !alphaOf(cv).empty ? cv.toDataURL('image/png') : null;
    } catch { return null; }
  }
  const recentEffects = [];
  /* one live (editable) effect on a layer's chain; returns true when added */
  function addLiveEffect(l,definition,wire = null) {
    if (!l || !compatible(l)) { notice('Select a visible picture, shape or text layer first.'); return false; }
    if (!definition || !runtimeModule) { notice('Live effects need WebGL, which is not available here. Try the filter gallery.'); return false; }
    const before = capture();
    const chain = copy(l.chain ?? visibleGraph());
    try {
      const n = G.insertEffect(chain,StudioDocument.id(),definition.id,runtimeModule.effectValues(definition),wire);
      l.chain = chain;
      recentEffects.splice(0,recentEffects.length,definition.id,...recentEffects.filter(id => id !== definition.id).slice(0,2));
      graph.choose({node:n.id});
      finish(before);
      if (view === 'graph' || view === 'split') graph.fit();
      if (mobile.matches) setSheet('right'); else StudioWorkspace.reveal('inspector');
      return true;
    } catch (e) { notice(e.message); return false; }
  }
  function openEffects(wire = null) {
    const l = activeLayer();
    // Toolbar onclick passes a MouseEvent, while the cable context menu passes
    // a plain edge record. Only the latter requests insertion on that cable.
    wire=wire?.from && wire?.to ? {...wire} : null;
    if (!compatible(l)) { notice('Select a compatible visible layer first.'); return; }
    runtimeModule?.prepare?.();   // compiles the effects once so the list only offers ones that work
    const dialog = $('modal'), content = $('modalcontent');
    $('modaltitle').textContent = wire ? 'Insert effect on cable' : 'Add Effect';
    $('modalcancel').textContent = 'Close';
    content.className = 'effect-palette';
    const search = document.createElement('input'), list = document.createElement('div');
    search.className = 'field';
    search.type = 'search';
    search.placeholder = 'Search by effect or purpose';
    search.setAttribute('aria-label','Search effects');
    list.className = 'effect-results';
    const add = definition => { if (activeLayer()===l && addLiveEffect(l,definition,wire)) dialog.close(); };
    // The 1000+ effect catalogue is lazy: preview only visible cards, one at
    // a time. The cache is bounded per picker and discarded on close.
    const thumbCache=new Map(), previewRecords=new WeakMap(), queue=new Set();
    let thumbFrame=0, observer;
    const paintCard=button => {
      const rec=previewRecords.get(button); if (!rec || !button.isConnected) return;
      let url=thumbCache.get(rec.d.id);
      if (url===undefined) {
        try {
          const chain=copy(l.chain ?? visibleGraph());
          const n=G.insertEffect(chain,'__studio-preview-'+rec.d.id,rec.d.id,runtimeModule.effectValues(rec.d),wire);
          url=previewGraphEffect(l,chain,n.id);
        } catch { url=null; }
        thumbCache.set(rec.d.id,url);
        if (thumbCache.size>96) thumbCache.delete(thumbCache.keys().next().value);
      }
      if (url) { rec.img.src=url; rec.img.hidden=false; rec.label.hidden=true; }
      else { rec.label.textContent='Preview unavailable'; }
    };
    const runThumb=() => {
      thumbFrame=0;
      if (!dialog.open || activeLayer()!==l || !list.isConnected) { queue.clear(); return; }
      const button=queue.values().next().value; if (button) { queue.delete(button); paintCard(button); }
      if (queue.size) thumbFrame=requestAnimationFrame(runThumb);
    };
    const enqueue=button => { queue.add(button); if (!thumbFrame) thumbFrame=requestAnimationFrame(runThumb); };
    if (typeof IntersectionObserver==='function') observer=new IntersectionObserver(rows=>{
      for (const row of rows) if (row.isIntersecting) enqueue(row.target); else queue.delete(row.target);
    },{root:list,rootMargin:'30px'});
    dialog.addEventListener('close',()=>{observer?.disconnect();queue.clear();thumbCache.clear();if (thumbFrame) cancelAnimationFrame(thumbFrame);},{once:true});
    /* family chips: one tap narrows a long catalogue to what you are after; search still spans everything */
    const order = ['Adjust','Color','Studio','Film','Light','Optical','Blur','Paint','Infinite','Grade','Palette','Lines','Print','Pixel','Warp','Glitch','Signal / CRT','Hardware','Display states','Time'];
    const rank = f => { const i = order.indexOf(f); return i < 0 ? 99 : i; };
    const families = [...new Set([...effects.values()].map(d => d.family))].sort((a,b) => rank(a)-rank(b) || a.localeCompare(b));
    let family = 'All';
    const chips = document.createElement('div');
    chips.className = 'effect-fams';
    chips.setAttribute('role','tablist');
    chips.setAttribute('aria-label','Effect families');
    for (const name of ['All',...families]) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'effect-fam';
      chip.setAttribute('role','tab');
      const count = name === 'All' ? effects.size : [...effects.values()].filter(d => d.family === name).length;
      chip.innerHTML = `<span></span><small>${count}</small>`;
      chip.firstChild.textContent = name;
      chip.onclick = () => { family = name; results(); chip.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'}); };
      chips.append(chip);
    }
    function results() {
      for (const chip of chips.children) chip.setAttribute('aria-selected',String(chip.firstChild.textContent === family));
      observer?.disconnect(); queue.clear();
      list.replaceChildren();
      const query = search.value.trim().toLowerCase();
      const matching = [...effects.values()].filter(d =>
        (query || family === 'All' || d.family === family) &&
        `${d.name} ${d.family} ${d.description}`.toLowerCase().includes(query))
        .sort((a,b) => rank(a.family)-rank(b.family));
      const groups = new Map();
      if (!query && family === 'All' && recentEffects.length) groups.set('Recent',recentEffects.map(id => effects.get(id)).filter(Boolean));
      for (const definition of matching) {
        if (!groups.has(definition.family)) groups.set(definition.family,[]);
        groups.get(definition.family).push(definition);
      }
      if (!groups.size) {
        const empty = document.createElement('p');
        empty.className = 'muted';
        empty.textContent = 'No matching effects. Try a different word, or pick All.';
        list.append(empty);
      }
      for (const [category,entries] of groups) {
        const title = document.createElement('div');
        title.className = 'fieldlabel';
        title.textContent = category;
        list.append(title);
        const grid = document.createElement('div');
        grid.className = 'effect-grid';
        /* the catalogue runs to well over a thousand looks: All and search show a taste of each family, its chip shows the rest */
        const cap = category !== 'Recent' && family === 'All' && entries.length > (query ? 48 : 18) ? (query ? 48 : 18) : entries.length;
        for (const d of entries.slice(0,cap)) {
          const button = action(d.name,() => add(d));
          button.classList.add('effect-card');
          const thumb=document.createElement('div'); thumb.className='fx-card-preview';
          const img=document.createElement('img'); img.hidden=true; img.alt='Default effect on current layer';
          const label=document.createElement('span'); label.textContent='Preview…'; thumb.append(img,label); button.prepend(thumb);
          previewRecords.set(button,{d,img,label}); if (observer) observer.observe(button); else enqueue(button);
          const caption = document.createElement('small');
          caption.textContent = d.description;
          button.append(caption);
          grid.append(button);
        }
        if (cap < entries.length) {
          const all = action(`Show all ${entries.length}`,() => { family = category; results(); [...chips.children].find(c => c.firstChild.textContent === category)?.scrollIntoView({block:'nearest',inline:'center'}); });
          all.classList.add('effect-card','effect-more');
          grid.append(all);
        }
        list.append(grid);
      }
      list.scrollTop = 0;
    }
    search.oninput = results;
    search.onkeydown = e => {
      if (e.key !== 'Enter' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      const first = list.querySelector('button');
      if (e.key === 'Enter') first?.click();
      else first?.focus();
    };
    const more = action('Filter gallery: all Effects (dither, halftone, CRT, glitch…)',() => { dialog.close(); openFilterGallery(); });
    more.classList.add('effect-gallery-link');
    content.replaceChildren(search,chips,list,more);
    results();
    /* on touch, do not open the keyboard over the list; the search field is one tap away */
    if (matchMedia('(pointer:coarse)').matches) { list.tabIndex = -1; list.autofocus = true; } else search.autofocus = true;
    dialog.showModal();
  }

  function duplicateLayers() {
    const picked = selected(), family = StudioDocument.familyOf(doc.layers,picked.map(l => l.id)), all = doc.layers.filter(l => family.has(l.id));
    const clones = StudioDocument.copyLayers(all);
    for (const clone of clones) {
      clone.name = (clone.name+' copy').slice(0,120); clone.x += 16; clone.y += 16;
      if (clone.type === 'procedure') clone.definition.id = vector.vectorId();
    }
    if (clones.length) change(() => insert(clones));
  }
  /* node graph: right-click (or long-press on touch) opens the commands for what is under the pointer */
  function graphMenu(x,y,target) {
    const g = visibleGraph();
    if (!g) return;
    const nodeId = target.closest('[data-node]')?.dataset.node, edgeId = target.closest('[data-edge]')?.dataset.edge;
    const node = g.nodes.find(n => n.id === nodeId), actions = [];
    if (node) {
      graph.choose({node:node.id});
      if (node.type === 'effect') {
        actions.push([node.params.disabled ? 'Enable effect' : 'Bypass effect',() => change(() => { node.params.disabled = !node.params.disabled; })]);
      }
      if (g.edges.some(e => e.to === node.id)) actions.push(['Disconnect input',() => { graph.choose({edge:node.id}); graph.remove(); }]);
      if (node.type === 'effect') actions.push(['Delete effect',() => { graph.choose({node:node.id}); graph.remove(); }]);
    } else if (edgeId) {
      graph.choose({edge:edgeId});
      const wire = g.edges.find(e => e.to === edgeId);
      if (wire && G.schema[g.nodes.find(n=>n.id===wire.from)?.type]?.outputs[wire.out] === 'texture') actions.push(['Insert effect…',() => openEffects(wire)]);
      actions.push(['Disconnect',() => graph.remove()]);
    } else {
      actions.push(['Add effect…',openEffects],['Filter gallery…',openFilterGallery]);
    }
    actions.push(['Fit graph',() => graph.fit()]);
    contextMenu.show(x,y,actions);
  }
  { const svg = $('graphsvg'); let press = null;
    const stop = () => { clearTimeout(press?.timer); press = null; };
    svg.addEventListener('pointerdown',e => {
      stop();
      if (e.pointerType !== 'touch') return;
      const target = e.target;
      press = {x:e.clientX,y:e.clientY,timer:setTimeout(() => { const p = press; press = null; if (p) { navigator.vibrate?.(12); graphMenu(p.x,p.y,target); } },480)};
    });
    svg.addEventListener('pointermove',e => { if (press && Math.hypot(e.clientX-press.x,e.clientY-press.y) > 10) stop(); });
    svg.addEventListener('pointerup',stop);
    svg.addEventListener('pointercancel',stop);
    svg.addEventListener('contextmenu',e => { e.preventDefault(); e.stopPropagation(); stop(); graphMenu(e.clientX,e.clientY,e.target); });
  }
  let menuAt = 0;
  /* Contextual commands share the native n0ise menu rather than a browser menu.
     Existing graph, timeline, toolbar and docking handlers retain priority. Text
     fields (and their selection/copy menus) remain native. */
  function controlMenu(e,x,y) {
    const t = e.target;
    if (e.defaultPrevented || launcher.open || $('modal').open || gesture ||
      t.closest('textarea,select,input:not([type="range"]):not([type="checkbox"]),[contenteditable="true"],a,#studioContext,#graphsvg,.procsvg,[data-layer-id],#stagebody')) return false;
    const actions = [];
    const l = activeLayer(), editable = !!l && !l.locked;
    const click = id => () => $(id)?.click();
    const command = (label,id) => [label,click(id),!$(id) || $(id).disabled];
    if (t.closest('#right') && !t.closest('.panehead')) {
      const sec = t.closest('.sect'), body = sec?.querySelector('.sect-head');
      if (body) actions.push([body.getAttribute('aria-expanded') === 'true' ? 'Collapse section' : 'Expand section',() => body.click()]);
      if (t.closest('#sAppearance') || !sec) {
        actions.push(['Reset opacity to 100%',() => { if (activeLayer() === l && editable && l.opacity !== 100) change(() => { l.opacity = 100; }); },!editable || l.opacity === 100],
          ['Reset blend to Normal',() => { if (activeLayer() === l && editable) change(() => { l.blend = 'source-over'; }); },!editable || ['normal','source-over'].includes(l.blend)]);
      }
      if (t.closest('#sTransform') || !sec) actions.push(['Reset transform',click('resetTransform'),!editable || selected().some(k => k.locked)]);
      if (t.closest('#sEffects') || !sec) actions.push(['Add effect…',openEffects,!editable || !compatible(l)],['Filter gallery…',openFilterGallery,!editable]);
      if (t.closest('#sDocument') || !sec) actions.push(['Canvas size and artboards…',openArtboards],['Grid and snapping…',openGridSettings]);
      actions.push('-',['Layer commands…',() => openCommandMenu('Layer')],['Workspace options…',() => openCommandMenu('Window')]);
    } else if (t.closest('#left') && !t.closest('.panehead,#layerProps,.layerbin,.footerrail')) {
      const shelf=t.closest('#layerlist .layer button');
      if (rail === 'assets' && shelf) actions.push(['Open '+shelf.title,() => shelf.click()]);
      actions.push(['New layer…',openLayerMenu],['Import image or PDF…',click('imageFile')],['Library…',openLibrary],'-',
        ['Select all layers',() => select(doc.layers.filter(k => shown(k)).map(k => k.id))],['Deselect',() => select([]),!selection.length],
        ['Layer commands…',() => openCommandMenu('Layer')]);
    } else if (t.closest('#layerProps,#layerBin,.footerrail')) {
      actions.push(command('Move selected layers up','moveUp'),command('Move selected layers down','moveDown'),
        ['Duplicate selected layers',duplicateLayers,!selection.length],['Delete selected layers',remove,!selection.length],['New layer…',openLayerMenu]);
      if (t.closest('#lpOpacity')) actions.unshift(['Reset opacity to 100%',() => { if (activeLayer() === l && editable && l.opacity !== 100) change(() => { l.opacity = 100; }); },!editable || l.opacity === 100]);
    } else if (t.closest('#graph .graphhead,#graph .graphActions')) {
      actions.push(command('Add effect…','graphAdd'),command('Filter gallery…','graphGallery'),command('New procedural graph…','graphProc'),command('Fit graph','graphFit'));
    } else if (t.closest('.documentbar,.stagehead,.stagefoot,#viewPill')) {
      actions.push(['Fit to screen',fit],['Canvas and graph',() => setView('split')],['Canvas size and artboards…',openArtboards],
        [gridCfg.show?'Hide grid':'Show grid',() => toggleGrid()],['Grid and snapping…',openGridSettings],'-',
        ['Export…',exportOptions],['Save project',save]);
    } else if (t.closest('#menubar [data-menu]')) {
      const name=t.closest('[data-menu]').dataset.menu;
      actions.push(...(commandMenus()[name] || []));
    } else if (t.closest('#liveDesk')) {
      actions.push(command('Open live mixer','liveDesk'),['Save project',save],['Export…',exportOptions]);
    } else if (t.closest('.top,.mobilebar')) {
      actions.push(command('Undo','undo'),command('Redo','redo'),'-',command('Layers','toggleLayers'),command('Inspector','toggleInspector'),
        ['File commands…',() => openCommandMenu('File')],['Workspace options…',() => openCommandMenu('Window')]);
    }
    if (!actions.length) return false;
    e.preventDefault(); const rect=t.getBoundingClientRect();
    contextMenu.show(x || rect.left,y || rect.bottom,actions);
    return true;
  }
  document.addEventListener('contextmenu',e => {
    if (e.defaultPrevented || e.target.closest('#graphsvg,.procsvg')) return;
    if (Date.now()-menuAt < 900) { e.preventDefault(); return; }   /* a touch long-press already opened the menu */
    if (!controlMenu(e,e.clientX,e.clientY)) stageMenu(e,e.clientX,e.clientY,!!gesture);
  });
  document.addEventListener('keydown',e => {
    if (e.defaultPrevented || !(e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10'))) return;
    if (controlMenu(e,0,0)) e.stopPropagation();
  });
  function stageMenu(e,cx,cy,busy) {
    if (launcher.open || $('modal').open || busy || e.target.closest('input,textarea,select,a,#textEdit') ||
      !e.target.closest('#workspace')) return false;
    const onStage = stage.contains(e.target), row = e.target.closest('[data-layer-id]');
    if (!onStage && !row) return false;
    if (view === 'spatial' && onStage) return false;
    e.preventDefault?.();
    const point = onStage ? position(cx,cy) : null;
    const [w,h] = dims();
    const hit = row ? doc.layers.find(l => l.id === row.dataset.layerId) :
      point && doc.layers.find(l => layerHit(l,point,w,h,5/zoom));
    if (hit && !selection.includes(hit.id)) select([hit.id]);
    const actions = [];
    if (point) {
      const stack = doc.layers.filter(l => shown(l) && !l.locked && layerHit(l,point,w,h,5/zoom));
      if (stack.length > 1) actions.push(['Select below…',() => contextMenu.show(cx,cy,
        stack.map((l,i) => [String(i+1)+' · '+l.name,() => { setTool('select'); select([l.id]); }]))]);
    }
    if (hit) {
      if (hit.locked) actions.push(['Unlock layer',() => change(() => { hit.locked = false; })]);
      else {
        if (hit.type === 'procedure') actions.push(['Edit in Lab',() => editVectorInLab(hit)]);
        if (hit.type === 'text') actions.push(['Edit text',() => startTextEdit(hit)]);
        if (hit.type === 'path' && selection.length === 1) actions.push(['Edit anchors',toggleAnchors]);
        if (hit.type === 'shape' && selection.length === 1) actions.push(['Edit points',() => pathFromShape(hit)]);
        if (StudioDocument.pictureClippable(hit) && (hit.pictureClip || StudioDocument.pictureClipBelow(doc.layers,hit))) actions.push([hit.pictureClip ? 'Release clipping mask' : 'Create clipping mask',() => togglePictureClip(hit)]);
        if (StudioDocument.solidFill(hit) && StudioDocument.matchingFill(doc.layers,hit.id).length) {
          actions.push(['Colour selection…',() => contextMenu.show(cx,cy,[
            ['Select same fill',() => colourSelect(hit.id)],
            ['Select similar fill…',() => similarFill(hit.id)],
            ['Isolate fill (hide others)',() => isolateFill(hit.id)],
            ['Remove matching fill layers',() => removeFill(hit.id)]
          ])]);
        }
      }
      if (!hit.locked) actions.push('-',['Bring forward',() => reorder(-1)],['Send backward',() => reorder(1)],
        [hit.visible ? 'Hide' : 'Show',() => change(() => { hit.visible = !hit.visible; })],['Lock layer',() => change(() => { hit.locked = true; })]);
      actions.push('-',['Duplicate',duplicateLayers],...(selection.length > 1 || (hit && hit.type !== 'background') ? [['Group',groupLayers]] : []),...(selected().some(l => l.type === 'group' || l.group) ? [['Ungroup',ungroupLayers]] : []),['Delete',remove],['Deselect',() => select([])]);
      if (doc.artboardLocked) actions.push(['Unlock artboard',() => change(() => { doc.artboardLocked = false; })]);
    } else {
      actions.push(['Text',() => setTool('text')],['Vector shapes',shapePicker],['Freehand',() => setTool('brush')],
        ['Lasso selection',() => setTool('lasso')],
        ['Eraser',() => setTool('eraser')],['Gradient fill',() => setTool('gradient')],
        ['Eyedropper',() => setTool('picker')],['Import image or PDF…',() => $('imageFile').click()]);
      actions.push('-');
      if (selection.length) actions.push(['Deselect',() => select([])]);
      actions.push([doc.artboardLocked ? 'Unlock artboard' : 'Lock artboard',() => change(() => { doc.artboardLocked = !doc.artboardLocked; })],
        ['Rename artboard',() => { $('docname').focus(); $('docname').select(); }],['Export…',() => $('export').click()],
        ['Fit to screen',fit],[zoomLocked ? 'Unlock viewport' : 'Lock viewport',() => $('zoomLock').click()]);
    }
    if (view === 'canvas' || view === 'split') actions.push(['Invert selection',invertSelection]);
    const rect = e.target.getBoundingClientRect();
    contextMenu.show(cx || rect.left,cy || rect.bottom,actions);
    return true;
  }
  /* while the finger is still down the menu sits above it and fades, so you can see the layer under your finger; slide onto an option and let go to pick it, or lift to keep the menu */
  function peekMenu(x,y,pointer) {
    const m = $('studioContext'); if (m.hidden) return;
    const h = m.offsetHeight, w = m.offsetWidth, above = y-h-34;
    m.style.top = Math.max(6,above >= 6 ? above : Math.min(y+60,innerHeight-h-6))+'px';
    m.style.left = Math.max(6,Math.min(x-w/2,innerWidth-w-6))+'px';
    m.classList.add('peek');
    const items = () => [...m.querySelectorAll('button')];
    const over = (px,py) => items().find(b => { const r = b.getBoundingClientRect(); return px >= r.left && px <= r.right && py >= r.top && py <= r.bottom; });
    const move = e => { if(e.pointerId !== pointer) return; const hit = over(e.clientX,e.clientY); items().forEach(b => b.classList.toggle('hot',b === hit)); m.classList.toggle('near',!!hit); if (hit && hit !== move.last) navigator.vibrate?.(4); move.last = hit; };
    const end = e => {
      if (e.pointerId !== pointer) return;
      window.removeEventListener('pointermove',move); window.removeEventListener('pointerup',end); window.removeEventListener('pointercancel',end);
      if (e.type === 'pointercancel') contextMenu.close();
      const hit = e.type === 'pointerup' && Math.hypot(e.clientX-x,e.clientY-y)>14 ? over(e.clientX,e.clientY) : null;
      m.classList.remove('peek','near'); items().forEach(b => b.classList.remove('hot'));
      if (hit) hit.click();
    };
    window.addEventListener('pointermove',move); window.addEventListener('pointerup',end); window.addEventListener('pointercancel',end);
  }
  /* a finger held on the artboard: the things you do most, in a ring around it. More opens the full menu */
  function stageRing(target,x,y,pointer) {
    if (!window.n0Ring || view !== 'canvas' || !stage.contains(target) || launcher.open || $('modal').open) return false;
    const point = position(x,y), [w,h] = dims(), hit = doc.layers.find(l => l.type !== 'background' && shown(l) && layerHit(l,point,w,h,8/zoom)), I = n0Ring.icons, more = {label:'More…',icon:I.more,run:() => stageMenu({target,preventDefault() {}},x,y,false)};
    if (hit && !selection.includes(hit.id)) select([hit.id]);
    if (hit?.locked) return false;
    const items = hit ? [
      hit.type === 'text' ? {label:'Edit text',icon:I.text,run:() => startTextEdit(hit)} : hit.type === 'image' ? {label:'Retouch',icon:I.brush,run:() => setTool('retouch')} : hit.type === 'path' ? {label:'Edit points',icon:I.pen,run:toggleAnchors} : hit.type === 'shape' ? {label:'Edit points',icon:I.pen,run:() => pathFromShape(hit)} : null,
      {label:'Forward',icon:I.up,run:() => reorder(-1)},{label:'Duplicate',icon:I.copy,run:duplicateLayers},more,{label:'Backward',icon:I.down,run:() => reorder(1)},
      selection.length > 1 ? {label:'Group',icon:I.group,run:groupLayers} : {label:'Hide',icon:I.eye,run:() => change(() => { hit.visible = false; })},{label:'Delete',icon:I.bin,hot:true,run:remove}
    ] : [{label:'Text',icon:I.text,run:() => setTool('text')},{label:'Shape',icon:I.shape,run:shapePicker},{label:'Picture',icon:I.image,run:() => $('imageFile').click()},{label:'Draw',icon:I.brush,run:() => setTool('brush')},{label:'Undo',icon:I.undo,run:() => $('undo').click()},{label:'Fit',icon:I.fit,run:fit},{label:'Find a tool',icon:I.find,run:() => pro.finder()},more];
    return n0Ring.open(x,y,items,{pointerId:pointer,label:hit ? hit.name : 'Artboard'});
  }
  /* touch: hold a layer on the canvas (still) to open the same menu; moving, a second finger or lifting cancels it */
  { let press = null;
    const stop = () => { clearTimeout(press?.timer); press = null; };
    stage.addEventListener('pointerdown',e => {
      stop();
      if (e.pointerType !== 'touch' || pointers.size > 1 || e.target.closest('#textEdit,#inlineText,button')) return;
      const target = e.target, x = e.clientX, y = e.clientY;
      press = {x,y,timer:setTimeout(() => {
        press = null;
        if (gesture && gesture.kind !== 'move' && gesture.kind !== 'pan' && gesture.kind !== 'marquee') return;
        if (gesture && gesture.moved) return;
        const before = gesture;
        if (before) { gesture = null; delete stage.dataset.drag; }
        const e2 = {target,preventDefault() {}};
        if (stageRing(target,x,y,e.pointerId)) { menuAt = Date.now(); pointers.clear(); }
        else if (stageMenu(e2,x,y,false)) { menuAt = Date.now(); navigator.vibrate?.(12); pointers.clear(); peekMenu(x,y,e.pointerId); }
        else if (before) gesture = before;
      },450)};
    },true);
    stage.addEventListener('pointermove',e => { if (press && Math.hypot(e.clientX-press.x,e.clientY-press.y) > 10) stop(); });
    stage.addEventListener('pointerup',stop); stage.addEventListener('pointercancel',stop);
  }
  /* Panels never clear the selection. It clears only on an empty-stage click with Select, Esc, Cmd/Ctrl+D, delete and artboard switch. */

  function openAdd() {
    if (view === 'graph' || view === 'spatial') setView('canvas');
    menu('Add to composition',[
      ['Centered shape',() => add('shape')],
      ['Text',() => { setTool('text'); notice('Tap the artboard to place text.'); }],
      ['Import image or PDF…',() => $('imageFile').click()],
      ['From your Library…',openLibrary],
      ['Live camera',() => window.n0iseMotionUI?.addCamera()],
      ...(doc.layers.some(l => l.type === 'video' && R.media.live(l.videoId)) ? [['Switch camera (front / back)',() => window.n0iseMotionUI?.addCamera({flip:true})]] : []),
      ['Import background image…',() => { $('imageFile').dataset.background = 'true'; $('imageFile').click(); }],
      ['Metallic torus',addScene],
      ['Chrome form',() => add('chrome')],
      ['CRT effect',() => add('crt')],
      ['Background',() => add('background')],
      ['Gradient fill',() => setTool('gradient')]
    ]);
    if ($('modal').open) {
      const grid = $('modalcontent'); grid.classList.add('add-composition');
      const art = {'Centered shape':toolIcons.shape,'Text':toolIcons.text,'Import image or PDF…':'<rect x="3.500" y="4.500" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.600"/><path d="m4 17 5-4.500 3.500 3 3-2.500 4.500 4"/>',
        'From your Library…':'<path d="M5 4v16M9.500 4v16M14 5l4.500 14.500"/>','Live camera':'<rect x="3" y="6.500" width="12.500" height="11" rx="3"/><path d="m15.500 11 5-3v8l-5-3"/>',
        'Import background image…':'<rect x="3.500" y="3.500" width="13" height="13" rx="2.500"/><path d="M20.500 8v10a2.500 2.500 0 0 1-2.500 2.500H8"/>','Metallic torus':'<ellipse cx="12" cy="12" rx="9" ry="6.500"/><ellipse cx="12" cy="11" rx="3.500" ry="1.800"/>',
        'Chrome form':'<path d="M12 3c3 4 8 5 8 9s-5 5-8 9c-3-4-8-5-8-9s5-5 8-9z"/>','CRT effect':'<rect x="3.500" y="4.500" width="17" height="13" rx="3"/><path d="M7 9h10M7 13h10M9 20.500h6"/>','Background':'<rect x="4" y="4" width="16" height="16" rx="3" fill="currentColor" fill-opacity=".35"/>','Gradient fill':toolIcons.gradient};
      for (const b of grid.children) if (art[b.textContent]) b.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art[b.textContent]}</svg>`);
    }
  }
  $('firstLayer').onclick = openAdd;
  /* Compact icon palette anchored above the Shape button (replaces the full-screen menu) */
  const shapeIcons = {
    rectangle:'<rect x="4" y="6" width="16" height="12" rx="1"/>',ellipse:'<ellipse cx="12" cy="12" rx="8" ry="6"/>',
    triangle:'<path d="M12 5 20 19H4z"/>',diamond:'<path d="M12 4 20 12 12 20 4 12z"/>',
    hexagon:'<path d="M8 5h8l4 7-4 7H8l-4-7z"/>',star:'<path d="m12 4 2.4 5 5.6.7-4.1 3.8 1.1 5.5L12 16.3 7 19l1.1-5.5L4 9.7 9.6 9z"/>',
    line:'<path d="M5 19 19 5"/><circle cx="5" cy="19" r="1.6"/><circle cx="19" cy="5" r="1.6"/>'
  };
  function closeShapePalette(restore = true) {
    const pal = $('shapePalette');
    if (!pal) return;
    pal.remove();
    hudKey = ""; syncHud();
    document.removeEventListener('pointerdown',pal._out,true);
    document.removeEventListener('keydown',pal._key,true);
    if (restore) document.querySelector(`#tools [data-tool="${pal._tool}"]`)?.focus();
  }
  /* options shown above a tool: [type,label,key,min,max] for sliders, [type,label,key,choices] for segmented choices */
  const PALETTES = {
    brush:[['range','Size','brushSize',2,160],['range','Smoothing','smooth',0,100],['range','Pressure taper','taper',0,100]],
    eraser:[['range','Size','eraserSize',4,300]],
    pen:[['range','Stroke width','penWidth',1,60]],
    line:[['range','Width','lineWidth',1,80]],
    shape:[['choice','Ratio','shapeAspect',[[0,'Free'],[1,'1:1'],[4/3,'4:3'],[3/2,'3:2'],[16/9,'16:9'],[3/4,'3:4'],[2/3,'2:3'],[9/16,'9:16']]],['range','Outline','shapeStroke',0,40]],
    text:[['choice','Font','textFont',[['sans-serif','Sans'],['serif','Serif'],['monospace','Mono']]],['range','Size (0 is auto)','textSize',0,600]],
    gradient:[['choice','Type','gradKind',[['linear','Linear'],['radial','Radial']]]],
    marquee:[['choice','Shape','selShape',[['rect','Rectangle'],['ellipse','Ellipse'],['free','Freehand']]],['choice','Mode','selMode',[['replace','New'],['add','Add'],['subtract','Subtract'],['intersect','Intersect']]]],
    wand:[['choice','A tap','wandDo',[['select','Selects'],['fill','Fills with colour']]],['range','Tolerance','wandTol',0,100],['choice','Spread','wandContig',[[1,'Touching'],[0,'Everywhere']]],['choice','Mode','selMode',[['replace','New'],['add','Add'],['subtract','Subtract'],['intersect','Intersect']]]],
    retouch:[['range','Hardness','rtHard',0,100],['choice','Lighten and darken affect','rtRange',[['mid','Midtones'],['shadows','Shadows'],['highlights','Highlights']]],['choice','Twirl direction','rtReverse',[[0,'Right'],[1,'Left']]]],
    crop:[['choice','Aspect','cropAspect',[[0,'Free'],[1,'1:1'],[4/3,'4:3'],[16/9,'16:9'],[9/16,'9:16']]]]
  };
  function toolPalette(name,origin) {
    closeShapePalette(false);
    const anchor = origin || document.querySelector(`#tools [data-tool="${name}"]`);
    const pal = document.createElement('div');
    pal.id = 'shapePalette'; pal._tool = name; pal.className = 'shapepal toolpal'; pal.setAttribute('role','group'); pal.setAttribute('aria-label',(anchor?.getAttribute('aria-label') || name)+' options');
    if (name === 'shape') {
      const icons = document.createElement('div'); icons.className = 'palicons'; icons.setAttribute('role','menu');
      for (const [id,label] of Object.entries(V.shapes)) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'tool'+(id === shape ? ' on' : ''); b.setAttribute('role','menuitem');
        b.setAttribute('aria-label',label); b.title = label;
        b.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${shapeIcons[id] || ''}</svg>`; if (!shapeIcons[id]) b.innerHTML = StudioPro.shapeSvg(id);
        b.onclick = () => { closeShapePalette(false); chooseShape(id); };
        icons.append(b);
      }
      pal.append(icons);
    }
    for (const [type,label,key,a,b] of PALETTES[name] || []) {
      const row = document.createElement('div'); row.className = 'optrow';
      const head = document.createElement('span'); head.className = 'optlabel'; head.textContent = label;
      row.append(head);
      if (type === 'range') {
        const out = document.createElement('output'), input = document.createElement('input');
        input.type = 'range'; input.className = 'slider'; input.min = a; input.max = b; input.step = 1; input.value = toolOpts[key]; input.setAttribute('aria-label',label);
        const show = () => { out.textContent = key === 'textSize' && !toolOpts[key] ? 'Auto' : String(toolOpts[key]); };
        input.oninput = () => { toolOpts[key] = input.valueAsNumber; show(); saveOpts(); };
        show(); head.append(out); row.append(input);
      } else {
        const seg = document.createElement('div'); seg.className = 'seg';
        for (const [value,text] of a) {
          const btn = document.createElement('button'); btn.type = 'button'; btn.textContent = text;
          const on = () => Math.abs(Number(toolOpts[key])-Number(value)) < 1e-6 || toolOpts[key] === value;
          btn.setAttribute('aria-pressed',String(on()));
          btn.onclick = () => { toolOpts[key] = value; saveOpts(); for (const o of seg.children) o.setAttribute('aria-pressed','false'); btn.setAttribute('aria-pressed','true'); };
          seg.append(btn);
        }
        row.append(seg);
      }
      pal.append(row);
    }
    if (name === 'marquee' || name === 'wand') {
      const row = document.createElement('div'); row.className = 'optrow seg';
      for (const [text,run] of [['Select all',() => setPsel(PS.fromRect(...planeOf(),0,0,1e6,1e6),'Everything selected.')],['Deselect',() => setPsel(null)],['Invert',pselInvert]]) row.append(action(text,() => { run(); }));
      const row2 = document.createElement('div'); row2.className = 'optrow seg';
      for (const [text,run] of [['Feather',() => pselFeather(4)],['Grow',() => pselGrow(2)],['Shrink',() => pselShrink(2)]]) row2.append(action(text,run));
      const row3 = document.createElement('div'); row3.className = 'optrow seg';
      for (const [text,run] of [['Mask layer',pselMakeMask],['Fill layer',pselFillLayer],['Copy to layer',pselCopyLayer]]) row3.append(action(text,() => { closeShapePalette(false); run(); }));
      pal.append(row,row2,row3);
    }
    if (name === 'lasso') {
      const row = document.createElement('div'); row.className = 'optrow seg';
      for (const [text,run] of [['Select all',() => select(doc.layers.filter(l => shown(l) && !l.locked && !['background','crt','adjustment','group'].includes(l.type)).map(l => l.id))],['Select none',() => select([])]]) {
        const b = action(text,() => { run(); closeShapePalette(false); }); row.append(b);
      }
      pal.append(row);
    }
    if (name === 'picker') {
      const srow = document.createElement('div'); srow.className = 'optrow';
      const shead = document.createElement('span'); shead.className = 'optlabel'; shead.textContent = 'Sample';
      const seg = document.createElement('div'); seg.className = 'chips';
      for (const [n,label] of SAMPLE_SIZES) { const b = action(label,() => { toolOpts.pickSize = n; saveOpts(); seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed',String(x === b))); }); b.setAttribute('aria-pressed',String((toolOpts.pickSize || 1) === n)); seg.append(b); }
      const hint = document.createElement('span'); hint.className = 'muted compact'; hint.textContent = 'Hover to magnify. Click to pick. Arrow keys move one pixel (Shift five). Esc cancels.';
      const sshead = document.createElement('span'); sshead.className = 'optlabel'; sshead.textContent = 'From';
      const sseg = document.createElement('div'); sseg.className = 'chips';
      for (const [v,label] of [['all','All layers'],['layer','Selected layer']]) { const b = action(label,() => { toolOpts.pickSource = v; saveOpts(); sseg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed',String(x === b))); }); b.setAttribute('aria-pressed',String((toolOpts.pickSource || 'all') === v)); sseg.append(b); }
      srow.append(shead,seg,sshead,sseg,hint); pal.append(srow);
    }
    if (name === 'picker') {
      const row = document.createElement('div'); row.className = 'optrow';
      const head = document.createElement('span'); head.className = 'optlabel'; head.textContent = 'Recent colours';
      const sw = document.createElement('div'); sw.className = 'swatchbar';
      for (const c of recentColors()) { const b = document.createElement('button'); b.type = 'button'; b.className = 'swatch'; b.style.background = c; b.title = c; b.setAttribute('aria-label','Use '+c); b.onclick = () => { setPaint(c); closeShapePalette(false); }; sw.append(b); }
      row.append(head,sw); pal.append(row);
    }
    if (!pal.children.length) return;
    pal.style.left = '8px'; pal.style.top = '8px';
    document.body.append(pal);
    const r = anchor.getBoundingClientRect(), pw = pal.offsetWidth, ph = pal.offsetHeight;
    /* open on the side of the tool that faces the canvas: above a bottom bar, below a top bar, beside a vertical one */
    const strip = anchor.closest('#tools'), edge = strip?.closest('.hastools') ? 'bottom' : strip?.dataset.edge;
    const clampX = x => Math.max(8,Math.min(innerWidth-pw-8,x)), clampY = y => Math.max(8,Math.min(innerHeight-ph-8,y));
    if (edge === 'left' || edge === 'right') {
      pal.style.left = clampX(edge === 'left' ? r.right+10 : r.left-pw-10)+'px';
      pal.style.top = clampY(r.top+r.height/2-ph/2)+'px';
    } else {
      pal.style.left = clampX(r.left+r.width/2-pw/2)+'px';
      pal.style.top = (edge === 'top' ? clampY(r.bottom+10) : Math.max(8,r.top-ph-10))+'px';
    }
    pal._out = e => { if (!pal.contains(e.target) && !e.target.closest(`#tools [data-tool="${name}"]`)) closeShapePalette(false); };
    pal._key = e => {
      const items = [...pal.querySelectorAll('.palicons button')], i = items.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeShapePalette(); }
      else if (!items.length || i < 0) return;
      else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); items[(i+1)%items.length].focus(); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); items[(i-1+items.length)%items.length].focus(); }
    };
    document.addEventListener('pointerdown',pal._out,true);
    document.addEventListener('keydown',pal._key,true);
    if (name === 'shape') (pal.querySelector('.on') || pal.querySelector('button')).focus();
  }
  const shapePicker = () => toolPalette('shape');
  function chooseShape(next) {
    shape = next;
    setTool('shape');
    notice('Drag to draw or tap to place.');
  }

  function download(blob,extension,title = doc.name) {
    const url = URL.createObjectURL(blob);
    const name = title.replace(/[<>:"/\\|?*\x00-\x1f]/g,'').trim() || 'n0ise-studio';
    const link = document.createElement('a');
    link.href = url;
    link.download = name+'.'+extension;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url),30000);
  }
  let savingProject = false;
  async function save() {
    if(savingProject)return false;
    savingProject=true;
    finishTextEdit();
    const project=doc, start=revision, snapshot=copy(doc);
    try {
      const motion=window.n0iseMotionUI;
      const packed=await mediaProject.packStudioMedia(snapshot,id=>motion?.getBlob(id));
      if(doc!==project||start!==revision){
        // The downloaded snapshot may still be useful, but never mark newer edits saved.
        notice('Project changed while preparing the download. Save again to include your latest edits.');return false;
      }
      if(packed)download(packed,'n0studio.zip',snapshot.name);
      else download(new Blob([JSON.stringify(snapshot)],{type:'application/json'}),'n0studio.json',snapshot.name);
      dirty=false;n0react('save');
      const live=[...snapshot.layers,...(snapshot.artboards||[]).filter(a=>a.id!==snapshot.activeArtboard).flatMap(a=>a.layers||[])].some(l=>l.type==='video'&&R.media.live(l.videoId));
      notice((packed?'Portable project downloaded with original video files.':'Project downloaded.')+(live?' Live cameras must be reconnected.':''));
      return true;
    }catch(e){notice(e.message || 'Could not save this project. Your edits are unchanged.');return false;}
    finally{savingProject=false;}
  }
  function saveLayoutCopy(){
    finishTextEdit();
    menu('Save project layout only?',[
      ['Download layout without video files',()=>{
        download(new Blob([JSON.stringify(doc)],{type:'application/json'}),'n0studio.json',doc.name+' - layout');
        notice('Layout copied without video files. Keep the originals to reconnect.');
      }]
    ],'Cancel');
  }
  const isStudioArchive=file=>/\.n0studio\.zip$/i.test(file.name);
  async function readStudioProject(file){
    if(isStudioArchive(file)){
      const data=await mediaProject.readStudioMedia(file,normalize);
      await window.n0iseMotionUI.prepareBlobs(data.doc,data.blobs);
      return data;
    }
    return {doc:normalize(JSON.parse(await file.text())),blobs:null};
  }
  let lastExport = null;   /* what the last export drew: canvas size, time, a hash of its pixels, and the size each graph layer was evaluated at */
  function renderExport() {
    finishTextEdit();
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
    forceScale = 1;                       /* exports are always artboard size, and graph layers are evaluated at that size too (not at their preview resolution) */
    R.setExact(true);
    try { renderComposition(); } finally { R.setExact(false); }
    for (const l of doc.layers) if (l.type === 'procgraph') { const w = R.procStatus(l.id)?.warnings?.[0]; if (w) { notice(w); break; } }
    { const d = canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data; let x = 2166136261; for (let i = 0; i < d.length; i++) x = Math.imul(x^d[i],16777619);
      lastExport = {size:[canvas.width,canvas.height],time:doc.time ?? 0,hash:x>>>0,proc:doc.layers.filter(l => l.type === 'procgraph').map(l => { const st = R.procStatus(l.id); return {id:l.id,size:st?.size,mode:st?.mode}; })}; }
    setTimeout(() => { forceScale = 0; schedule(); },0);
  }
  function exportPNG() {
    renderExport();
    return new Promise((resolve,reject) => canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(Error('PNG export failed.'));
    },'image/png'));
  }
  async function downloadPNG() {
    const title = doc.name;
    try {
      download(await exportPNG(),'png',title);
      n0react('export');
      notice('PNG downloaded.');
    } catch (e) { notice(e.message); }
  }
  function downloadSVG() {
    const describe = () => { const plan = R.svgPlan(doc); return {composite:plan.composite,reasons:plan.reasons,rasterNames:plan.rasterNames}; };
    const signature = plan => JSON.stringify(plan);
    const perform = expected => {
      if (signature(expected) !== signature(describe())) { downloadSVG(); return; }
      try {
        renderExport();
        const report = {}, markup = R.toSVG(doc,gpu,canvas,report);
        if (signature(expected) !== signature({composite:report.composite,reasons:report.reasons,rasterNames:report.rasterNames})) { downloadSVG(); return; }
        download(new Blob([markup],{type:'image/svg+xml'}),'svg');
        notice(report.composite ? 'SVG downloaded as an embedded image to preserve the appearance. Save the project to keep layers editable.' :
          report.rasterLayers ? 'SVG downloaded with embedded image layers. Save the project to keep those editable.' : 'Editable SVG downloaded.');
      } catch { notice('SVG export failed.'); }
    };
    const plan = describe();
    if (!plan.composite && !plan.rasterNames.length) { perform(plan); return; }
    const list = plan.composite ? plan.reasons : plan.rasterNames;
    const content = $('modalcontent'), modal = $('modal');
    $('modaltitle').textContent = plan.composite ? 'SVG will be flattened' : 'SVG includes embedded images';
    $('modalcancel').textContent = 'Cancel'; content.className = 'svg-preflight'; content.replaceChildren();
    const intro = Object.assign(document.createElement('p'),{textContent:plan.composite ? 'To preserve this appearance, the entire artwork will be exported as one image. These layers or effects need flattening:' : 'Supported shapes and text stay editable. These layers will become embedded PNG images:'});
    const names = document.createElement('ul'); names.className = 'svg-preflight-list';
    for (const name of list) names.append(Object.assign(document.createElement('li'),{textContent:name}));
    const note = Object.assign(document.createElement('p'),{className:'muted compact',textContent:'Your original layers and effects are not changed. Save an editable project to keep every layer.'});
    const go = action(plan.composite ? 'Download flattened SVG' : 'Download mixed SVG',() => { modal.close(); perform(plan); });
    content.append(intro,names,note,go); if (!modal.open) modal.showModal();
  }
  /* tell the node editor what this design is made of (its layers) and where it went */
  async function hubRecord(blob,to) {
    const hub = await import('../src/hub.js');
    await hub.record({tool:'studio',name:doc.name,to,blob,
      layers:[...doc.layers].reverse().filter(l => l.type !== 'background').map(l => ({name:l.name,kind:l.type,off:!l.visible}))});
  }
  async function showInNodes() {
    try { await hubRecord(await exportPNG(),null); location.href = 'nodes.html'; }
    catch { notice('Could not open the node editor.'); }
  }
  async function sendArtwork(destination) {
    const phone = matchMedia('(max-width:680px)').matches || matchMedia('(pointer:coarse)').matches;
    const tab = phone ? null : window.open('about:blank','_blank');
    if (!phone && !tab) { notice('Allow pop-ups to open the exported image in another tool.'); return; }
    if (tab) tab.opener = null;
    try {
      const [blob,handoff] = await Promise.all([exportPNG(),import('../src/handoff.js')]);
      await handoff.put(blob,{from:'studio',name:doc.name,to:destination});
      await hubRecord(blob,destination);
      const url = new URL(({effects:'effects.html',lab:'lab.html'}[destination] || '3d.html')+'#from=studio',location.href);
      if (tab) tab.location.replace(url); else location.href = url.href;
    } catch {
      tab?.close();
      notice('Could not send the artwork. Download a PNG to open it in the other tool.');
    }
  }
  function exportOptions() {
    if (gesture || view === 'spatial') return;
    const nameBox = document.createElement('label'); nameBox.className = 'exportname';
    nameBox.innerHTML = '<span class="fieldlabel">Name</span>';
    const nameIn = document.createElement('input'); nameIn.className = 'field'; nameIn.maxLength = 120; nameIn.value = doc.name; nameIn.setAttribute('aria-label','Project name'); nameIn.enterKeyHint = 'done';
    nameIn.onchange = () => { $('docname').value = nameIn.value; $('docname').dispatchEvent(new Event('change')); nameIn.value = doc.name; };
    nameIn.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); nameIn.blur(); } };
    nameBox.append(nameIn);
    menu('Export artwork',[
      ['Download PNG',downloadPNG],
      ['Choose size and format (JPG, WebP, PDF, 2×)…',() => pro.exporter()],
      ['Export video',() => window.n0iseMotionUI?.exportVideo()],
      ...(doc.artboards ? [['Download every artboard (ZIP)',downloadAllPNG]] : []),
      ['Save editable project',save],
      ['Download SVG',downloadSVG],
      ['Export for Photoshop (.psd)',downloadPSD],
      ['Send to Effects',() => sendArtwork('effects')],
      ['Draw with it in Lab',() => sendArtwork('lab')],
      ['Open in 3D as relief',() => sendArtwork('3d')],
      ['Show in node editor',showInNodes]
    ]);
    /* the common download leads; the rest is grouped by what it is for */
    $('modalcontent').classList.add('exportmenu');
    for (const b of [...$('modalcontent').children]) { const h = {'Save editable project':'To keep editing','Send to Effects':'Carry on in'}[b.textContent.trim()]; if (h) b.before(Object.assign(document.createElement('h3'),{textContent:h})); }
    $('modalcontent').prepend(nameBox);
  }
  /* phones: Export lives in the header with the other buttons (white), and the title is named inside the export flow */
  { const exp = $('export'), right = document.querySelector('.topright'), docbar = document.querySelector('.documentbar');
    const dock = () => {
      if (mobile.matches) { if (exp.parentElement !== right) { right.prepend(exp); exp.classList.add('exporthead'); exp.textContent = 'Export'; } }
      else if (exp.parentElement !== docbar.querySelector('.docactions')) { docbar.querySelector('.docactions').append(exp); exp.classList.remove('exporthead'); exp.textContent = 'Export ↗'; }
    };
    dock(); mobile.addEventListener?.('change',dock);
    /* the ghost in the header goes home on phones */
    document.addEventListener('click',e => {
      const dot = e.target.closest?.('#n0bodyHead .n0b-dot');
      if (dot && mobile.matches) { e.preventDefault(); e.stopImmediatePropagation(); location.href = 'hub.html'; }
    },true);
    const fixDot = () => { const d = document.querySelector('#n0bodyHead .n0b-dot'); if (d && mobile.matches && d.getAttribute('aria-label') !== 'n0ise home') { d.setAttribute('aria-label','n0ise home'); d.title = 'Home'; } };
    new MutationObserver(fixDot).observe($('n0bodyHead'),{childList:true,subtree:true,attributes:true,attributeFilter:['aria-label']}); fixDot();
  }
  /* ---- artboards. The active artboard's layers are doc.layers; the others are stored on doc.artboards with their own layers, graph and size. Every operation is one undo step. ---- */
  const AB_MAX = 12, abIndex = () => doc.artboards ? Math.max(0,doc.artboards.findIndex(a => a.id === doc.activeArtboard)) : 0;
  const abName = () => doc.artboards ? doc.artboards[abIndex()].name : 'Artboard 01';
  function abEnsure() { if (!doc.artboards) { const id = StudioDocument.id(); doc.artboards = [{id,name:'Artboard 01'}]; doc.activeArtboard = id; } }
  function abStash() { const cur = doc.artboards.find(a => a.id === doc.activeArtboard); cur.layers = doc.layers; cur.graph = doc.graph; cur.ratio = doc.ratio; if (doc.ratio === 'custom') cur.size = doc.size; else delete cur.size; }
  function abLoad(ab) {
    doc.layers = ab.layers; doc.graph = ab.graph; doc.ratio = ab.ratio; if (ab.size) doc.size = ab.size; else delete doc.size;
    delete ab.layers; delete ab.graph; delete ab.ratio; delete ab.size; doc.activeArtboard = ab.id; selection = []; editAnchors = false; anchorSel = -1;
  }
  const abAfter = () => { fitted = true; contextKey = ''; setView(view === 'spatial' ? 'canvas' : view); layout(); };
  function abSwitch(id,history = true) {
    if (!doc.artboards || id === doc.activeArtboard || !doc.artboards.some(a => a.id === id)) return;
    const run = () => { abStash(); abLoad(doc.artboards.find(a => a.id === id)); };
    if (history) change(run); else { run(); sync(); }
    abAfter();
  }
  function abAdd(opts = {}) {
    if (doc.artboards && doc.artboards.length >= AB_MAX) { notice('A project can have up to '+AB_MAX+' artboards.'); return; }
    change(() => {
      abEnsure(); abStash();
      const at = abIndex(), id = StudioDocument.id(), n = doc.artboards.length+1, src = doc.artboards[at];
      const ratio = opts.ratio ?? src.ratio, size = opts.size ?? src.size, entry = {id,name:opts.name || 'Artboard '+String(n).padStart(2,'0'),ratio,...(ratio === 'custom' ? {size:[...size]} : {})};
      if (opts.duplicate) { entry.layers = StudioDocument.copyLayers(src.layers); entry.graph = copy(src.graph); entry.name = (src.name+' copy').slice(0,60); entry.ratio = src.ratio; if (src.size) entry.size = [...src.size]; }
      else { entry.layers = []; entry.graph = StudioDocument.create(ratio,false,ratio === 'custom' ? size : undefined).graph; }
      doc.artboards.splice(at+1,0,entry); abLoad(entry);
    });
    abAfter(); notice(opts.duplicate ? 'Artboard duplicated' : 'Artboard added');
  }
  function abRename() {
    if (!doc.artboards) abEnsure();
    const name = (prompt('Artboard name',abName()) || '').trim().slice(0,60); if (!name) return;
    change(() => { abEnsure(); doc.artboards[abIndex()].name = name; });
  }
  function abMove(delta) {
    if (!doc.artboards) return; const i = abIndex(), j = i+delta; if (j < 0 || j >= doc.artboards.length) return;
    change(() => { const [a] = doc.artboards.splice(i,1); doc.artboards.splice(j,0,a); });
  }
  function abDelete() {
    if (!doc.artboards || doc.artboards.length < 2) { notice('A project needs at least one artboard.'); return; }
    change(() => {
      const i = abIndex(), list = doc.artboards, next = list[i+1] || list[i-1]; list.splice(i,1); abLoad(next);
      if (list.length === 1) { delete doc.artboards; delete doc.activeArtboard; }
    });
    abAfter(); notice('Artboard deleted. Undo brings it back.');
  }
  /* every artboard in ONE zip (browsers drop repeated downloads): numbered PNGs plus a manifest listing name, size and bytes */
  let packingArtboards = false;
  async function downloadAllPNG() {
    if (packingArtboards) { notice('An artboard export is already running.'); return; }
    finishTextEdit();
    const owner = doc, version = revision, start = doc.activeArtboard;
    const context = {ids:[...selection],fitted,zoom,pan:{...pan},editAnchors,anchorSel};
    const names = doc.artboards.map(a => [a.id,a.name]), files = [], used = new Set(), manifest = [];
    let visiting = start;
    const unchanged = () => doc === owner && revision === version && doc.activeArtboard === visiting;
    const check = () => { if (!unchanged()) throw Error('Project or artboard changed during export. No ZIP was downloaded.'); };
    packingArtboards = true;
    try {
      for (const [i,[id,name]] of names.entries()) {
        notice('Exporting '+(i+1)+' of '+names.length+'…');
        check(); abSwitch(id,false); visiting = id; await new Promise(r => setTimeout(r,60)); check();
        const blob = await exportPNG(), data = new Uint8Array(await blob.arrayBuffer()); check(); const [w,h] = dims();
        let file = String(i+1).padStart(2,'0')+' - '+(name.replace(/[<>:"/\\|?*\x00-\x1f]/g,'').trim() || 'artboard'), n = 1;
        while (used.has(file)) file += ' '+(++n);
        used.add(file); files.push({name:file+'.png',data}); manifest.push({file:file+'.png',artboard:name,width:w,height:h,bytes:data.length});
      }
      files.push({name:'manifest.json',data:new TextEncoder().encode(JSON.stringify({project:doc.name,exported:new Date().toISOString(),artboards:manifest},null,2))});
      download(StudioZip.write(files),'zip',doc.name+' - artboards');
      notice('Downloaded one zip with '+names.length+' artboards.');
    } catch (e) { notice(e.message || 'Export failed.'); }
    finally {
      packingArtboards = false;
      // Do not navigate a new project, or discard a deliberate edit, after an
      // asynchronous export. Restore the old editor context only if it is ours.
      if (unchanged()) {
        abSwitch(start,false);
        selection = context.ids.filter(id => doc.layers.some(l => l.id === id));
        editAnchors = context.editAnchors; anchorSel = context.anchorSel;
        fitted = context.fitted; zoom = context.zoom; pan = context.pan;
        contextKey = ''; sync();
      }
    }
  }
  function openArtboards() {
    const list = doc.artboards || [{id:'solo',name:'Artboard 01'}], cur = doc.activeArtboard || 'solo', one = !doc.artboards;
    const sizeLabel = r => ({landscape:'16:9',portrait:'9:16',square:'1:1'}[r] || 'custom');
    menu('Artboards',[
      ...list.map((a,i) => [(a.id === cur ? '● ' : '○ ')+(i+1)+'. '+a.name,() => abSwitch(a.id)]),
      ['New artboard (same size)',() => abAdd()],
      ['New artboard · portrait 9:16',() => abAdd({ratio:'portrait'})],['New artboard · square 1:1',() => abAdd({ratio:'square'})],['New artboard · landscape 16:9',() => abAdd({ratio:'landscape'})],
      ['Duplicate this artboard',() => abAdd({duplicate:true})],['Rename this artboard…',abRename],
      ...(one ? [] : [['Move earlier',() => abMove(-1)],['Move later',() => abMove(1)],['Delete this artboard',abDelete]]),
      ...(one ? [] : [['Export every artboard (ZIP)',downloadAllPNG]])
    ],'Close');
    void sizeLabel;
  }
  function useDocument(next) {
    window.n0iseMotionUI?.releaseProject(next);
    projectEpoch++;
    vectorEdits.clear();
    opening++;
    dirty = false;
    stack.clear();
    setTool('select');
    setSheet('canvas');
    fitted = true;
    restore({doc:next,selection:[]});
    setView('canvas');
    graph.fit();
    refreshLinks();
    const gone = StudioPlugins.missing(next);
    const notes = [...(next.notices || []),...(gone.length ? [`This project uses ${gone.length === 1 ? 'a plugin' : gone.length+' plugins'} that ${gone.length === 1 ? 'is' : 'are'} not active (${gone.map(m => m.id).join(', ')}). Layers show the picture unchanged and keep their settings. Open File, Plugins to fix it.`] : [])];
    if (notes.length) setTimeout(() => notice(notes[0]+(notes.length > 1 ? ` (+${notes.length-1} more)` : '')),400);
  }
  async function loadFonts(d) {
    await Promise.all([...new Set(d.layers.filter(l => l.type === 'text').map(l => l.font+'|'+(l.fontWeight || 400)))].map(k => { const [f,w] = k.split('|'); return StudioFonts.load(f,+w); }));
    await document.fonts.ready;
  }
  /* an assistant's design arrives as a private, short-lived link; it opens as a NEW project and never touches the current one without asking */
  async function openDraft(token,api) {
    if (!/^[A-Za-z0-9_-]{20,80}$/.test(token || '')) throw Error('This design link is not valid. Ask your assistant for a new one.');
    let origin; try { origin = new URL(api || location.origin); } catch { throw Error('This design link is not valid. Ask your assistant for a new one.'); }
    if (!(origin.protocol === 'https:' || ['localhost','127.0.0.1','[::1]'].includes(origin.hostname))) throw Error('Design links must use https.');
    let res; try { res = await fetch(origin.origin+'/d/'+token+'/project.n0studio.json',{credentials:'omit',referrerPolicy:'no-referrer'}); } catch { throw Error('Could not reach the design server. Check your connection, or open the project file you downloaded.'); }
    if (res.status === 410) throw Error('This design link has expired. Ask your assistant for a new one, or open the project file you downloaded.');
    if (!res.ok) throw Error('This design link was not found. Ask your assistant for a new one.');
    const next = normalize(await res.json()); await R.prepare(next); await loadFonts(next);
    if (launcher.open) launcher.close();
    replaceDocument(() => { useDocument(next); select([]); notice('Design opened as a new project: '+next.name); });
  }
  /* stateless link: #project=<deflate-raw, base64url of the .n0studio.json>. Nothing is stored on a server and nothing runs: the file goes through normalize like File > Open. */
  async function openProjectFragment(data) {
    if (!/^[A-Za-z0-9_-]{8,2000000}$/.test(data || '')) throw Error('This project link is damaged. Ask your assistant for a new one.');
    let text; try {
      const bin = Uint8Array.from(atob(data.replace(/-/g,'+').replace(/_/g,'/')),c => c.charCodeAt(0));
      text = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    } catch { throw Error('This project link could not be read. Ask your assistant for a new one, or open the project file.'); }
    let raw; try { raw = JSON.parse(text); } catch { throw Error('This project link is damaged. Ask your assistant for a new one.'); }
    const next = normalize(raw); await R.prepare(next); await loadFonts(next);
    if (launcher.open) launcher.close();
    replaceDocument(() => { useDocument(next); select([]); notice('Opened as a new project: '+next.name); });
  }
  function replaceDocument(run) {
    if (!dirty) { run(); return; }
    menu('Unsaved changes',[
      ['Save project first',async () => { if(await save())run(); }],
      ['Continue without saving',run]
    ],'Cancel');
  }
  const launcher = $('launcher');
  /* custom size: width and height in px, in, mm or cm (PPI for physical units), an optional locked aspect ratio, and the resulting pixels */
  const unitPx = {px:() => 1,in:ppi => ppi,mm:ppi => ppi/25.4,cm:ppi => ppi/2.54};
  let launchUnit = 'px';
  const launchPpi = () => launchUnit === 'px' ? 72 : Math.max(1,Math.min(2400,$('launchPpi').valueAsNumber || 300));
  const launchToPx = v => Math.round(v*unitPx[launchUnit](launchPpi()));
  const launchFromPx = (px,unit = launchUnit) => unit === 'px' ? Math.round(px) : Math.round(px/unitPx[unit](launchPpi())*100)/100;
  const launchAspect = () => { const m = /^\s*(\d+(?:\.\d+)?)\s*[:\/x×]\s*(\d+(?:\.\d+)?)\s*$/.exec($('launchAspect').value); return m && +m[1] > 0 && +m[2] > 0 ? +m[2]/+m[1] : 0; };
  const launchCustomPx = () => [launchToPx($('launchWidth').valueAsNumber),launchToPx($('launchHeight').valueAsNumber)];
  function launchReadout() {
    const ratio = $('launchRatio').value; let size;
    if (ratio === 'workspace') size = workspaceSize(); else if (ratio === 'custom') size = launchCustomPx(); else size = sizes[ratio];
    const ok = size.every(Number.isFinite) && validSize(size);
    $('launchPixels').textContent = ok ? 'Result: '+size[0]+' × '+size[1]+' px ('+(Math.round(size[0]*size[1]/1e4)/100)+' MP)'+(ratio === 'custom' && launchUnit !== 'px' ? ' at '+launchPpi()+' PPI' : '') : 'Use 64–8192 px per side and up to 16.7 megapixels. This is '+(size.every(Number.isFinite) ? size[0]+' × '+size[1] : 'not a size yet')+' px.';
    $('launchPixels').classList.toggle('warn',!ok);
  }
  function launchLayout() {
    for (const button of all('.format-grid [data-format]')) button.setAttribute('aria-pressed',button.dataset.format === $('launchRatio').value);
    const custom = $('launchRatio').value === 'custom';
    $('launchCustom').classList.toggle('hidden',!custom);
    $('launchPpiBox').classList.toggle('hidden',launchUnit === 'px');
    for (const key of ['launchWidth','launchHeight']) $(key).required = custom;
    // Hidden inputs from a previous custom format must not veto preset creation.
    for (const key of ['launchWidth','launchHeight','launchUnit','launchAspect']) $(key).disabled = !custom;
    $('launchPpi').disabled = !custom || launchUnit === 'px';
    if (!starterAbort) $('launchStatus').textContent = '';
    launchReadout();
  }
  function launchUnitChange() {
    const px = launchCustomPx(), prev = launchUnit; launchUnit = $('launchUnit').value;
    if (prev === 'px' && launchUnit !== 'px' && !$('launchPpi').valueAsNumber) $('launchPpi').value = 300;
    if (px.every(Number.isFinite)) { $('launchWidth').value = launchFromPx(px[0]); $('launchHeight').value = launchFromPx(px[1]); }
    launchLayout();
  }
  function launchEdit(which) {
    const r = launchAspect();
    if (r) { if (which === 'w') $('launchHeight').value = launchFromPx(launchToPx($('launchWidth').valueAsNumber)*r); else $('launchWidth').value = launchFromPx(launchToPx($('launchHeight').valueAsNumber)/r); }
    launchReadout();
  }
  function cancelStarter() {
    starterAbort?.abort(); starterAbort = null;
  }
  function openLauncher(mode = 'new') {
    ++launchTicket; cancelStarter();
    launchMode = mode;
    $('launchTitle').textContent = mode === 'resize' ? 'Canvas dimensions' : 'New canvas';
    $('launchCreate').firstChild.textContent = mode === 'resize' ? 'Resize ' : 'Create ';
    launcher.classList.toggle('resize-only',mode === 'resize');
    $('launchRatio').value = mode === 'resize' ? 'custom' : 'workspace';
    const [w,h] = mode === 'resize' ? dims() : workspaceSize();
    launchUnit = 'px'; $('launchUnit').value = 'px'; $('launchAspect').value = ''; $('launchPpi').value = doc.ppi || 300;
    $('launchWidth').value = w;
    $('launchHeight').value = h;
    launchLayout();
    window.n0iseBoot?.done(); // Stop the boot animation before the launcher receives taps.
    if (!launcher.open) launcher.showModal();
  }
  function launchSize() {
    let ratio = $('launchRatio').value;
    if (ratio === 'workspace') { ratio = 'custom'; return {ratio,size:workspaceSize()}; }
    const size = ratio === 'custom' ? launchCustomPx() : sizes[ratio];
    if (!size.every(Number.isFinite) || !validSize(size)) {
      $('launchStatus').textContent = 'Use 64–8192 px per side and up to 16.7 megapixels.';
      return null;
    }
    return {ratio,size,...(ratio === 'custom' && launchUnit !== 'px' ? {ppi:launchPpi()} : {})};
  }
  function setDimensions(ratio,size,ppi) {
    fitted = true;
    if (doc.ratio === ratio && dimensions(doc).every((n,i) => n === size[i]) && (!ppi || doc.ppi === ppi)) return;
    change(() => {
      if (ppi) doc.ppi = ppi;
      doc.ratio = ratio;
      if (ratio === 'custom') doc.size = size;
      else delete doc.size;
    });
  }
  function launchProject(demo) {
    ++launchTicket; cancelStarter();
    const config = launchSize();
    if (!config) return;
    if (launchMode === 'resize') { launcher.close(); setDimensions(config.ratio,config.size,config.ppi); return; }
    const auto = $('launchRatio').value === 'workspace' && !demo;
    const next = create(config.ratio,demo,config.size);
    if (config.ppi) next.ppi = config.ppi;
    const sheetFill = demo ? null : PAPER[paper];
    if (sheetFill) next.layers = [layer('background',{name:'Paper',fill:sheetFill,locked:true})];
    if (!demo) paintColor = paper === 'white' ? '#111111' : '#e9e5db';
    // On a cold phone the demo's synchronous WebGL/PMREM setup can take seconds.
    // Commit the document now, but let the modal close and the editor paint
    // before asking the GPU for that first frame. Export size is unchanged.
    if (demo && dockCanvasTools.matches) {
      launchFramePending = true;
      if (frame) { cancelAnimationFrame(frame); frame = 0; }
    }
    launcher.close();
    try {
      useDocument(next); autoSize = auto && !sheetFill; layout();
      if (demo) select([next.layers[0].id]);
      if (window.__wantGraph) { window.__wantGraph = false; setView('graph'); }
    } finally {
      if (launchFramePending) {
        $('stageStatus').textContent = 'Opening demo…';
        requestAnimationFrame(() => requestAnimationFrame(() => {
          launchFramePending = false; schedule();
        }));
      }
    }
  }
  /* what the new canvas is made of. White is the default on phones, transparent stays the default on a desktop; your last choice is remembered. */
  const PAPER = {white:'#ffffff',black:'#000000',clear:null};
  let paper = (() => { try { const p = localStorage.getItem('n0ise.paper'); if (p in PAPER) return p; } catch {} return mobile.matches ? 'white' : 'clear'; })();
  const syncPaper = () => { for (const b of all('[data-paper]')) b.setAttribute('aria-pressed',String(b.dataset.paper === paper)); };
  for (const b of all('[data-paper]')) b.onclick = () => { paper = b.dataset.paper; try { localStorage.setItem('n0ise.paper',paper); } catch {} syncPaper(); };
  syncPaper();
  $('launchRatio').onchange = launchLayout;
  for (const button of all('.format-grid [data-format]')) button.onclick = () => {
    $('launchRatio').value = button.dataset.format;
    launchLayout();
  };
  $('launchUnit').onchange = launchUnitChange;
  $('launchWidth').oninput = () => launchEdit('w'); $('launchHeight').oninput = () => launchEdit('h');
  $('launchPpi').oninput = launchReadout; $('launchAspect').oninput = () => launchEdit('w');
  $('launchForm').onsubmit = e => { e.preventDefault(); launchProject(false); };
  $('launchDemo').onclick = () => launchProject(true);
  $('launchUpload').onclick = () => $('launchFile').click();
  /* starter project: a photo, a Bézier shape and a graph that uses the shape as a live mask (studio-app/starter, local assets) */
  async function openPosterStarter() {
    if (!launcher.open) return;
    const ticket = ++launchTicket; cancelStarter();
    const controller = starterAbort = new AbortController();
    const current = () => ticket === launchTicket && launcher.open && starterAbort === controller;
    $('launchStatus').textContent = 'Opening poster… You can still choose another option.';
    let timer;
    try {
      const timeout = new Promise((_,reject) => {
        timer = setTimeout(() => { controller.abort(); reject(Error('The starter timed out.')); },15000);
      });
      const loading = (async () => {
        const res = await fetch('studio-app/starter/poster.n0studio.json',{signal:controller.signal});
        if (!res.ok) throw Error('Could not load the starter.');
        const next = normalize(await res.json());
        await R.prepare(next);
        return next;
      })();
      const next = await Promise.race([loading,timeout]);
      if (!current()) return;
      launcher.close();
      useDocument(next); select([next.layers[0].id]); setView(mobile.matches ? 'canvas' : 'split');
    } catch {
      // A toast is behind the native dialog. Show the actual failure here,
      // and never let a response from a canceled launch replace a later edit.
      if (current()) $('launchStatus').textContent = 'Could not open the poster starter. Try again or choose another option.';
    } finally {
      clearTimeout(timer);
      if (starterAbort === controller) starterAbort = null;
    }
  }
  $('launchPoster').onclick = openPosterStarter;
  if ($('launchAssistant')) $('launchAssistant').onclick = () => { ++launchTicket; cancelStarter(); if (launcher.open) launcher.close(); openAssistant(); };
  $('launchClose').onclick = () => { ++launchTicket; cancelStarter(); launcher.close(); };
  $('resizeCustom').onclick = () => openLauncher('resize');
  launcher.addEventListener('cancel',() => { ++launchTicket; cancelStarter(); });
  launcher.addEventListener('close',() => { if (!launcher.open) cancelStarter(); });
  function newProject() { replaceDocument(() => openLauncher()); }

  function readData(file) {
    return new Promise((resolve,reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(Error('The file could not be read.'));
      reader.readAsDataURL(file);
    });
  }
  function aspectCanvasSize(width,height) {
    const gcd = (a,b) => b ? gcd(b,a%b) : a, maxSize = StudioDocument.maxSize;
    const divisor = gcd(width,height), unitW = width/divisor, unitH = height/divisor;
    if (width >= 64 && height >= 64 && width <= maxSize && height <= maxSize && width*height <= StudioDocument.maxPixels) {
      return [width,height];
    }
    const minScale = Math.max(1,Math.ceil(64/unitW),Math.ceil(64/unitH));
    const minWidth = unitW*minScale, minHeight = unitH*minScale;
    if ((width < 64 || height < 64) && minWidth <= maxSize && minHeight <= maxSize &&
      minWidth*minHeight <= StudioDocument.maxPixels) {
      return [minWidth,minHeight];
    }
    const maxScale = Math.min(Math.floor(maxSize/unitW),Math.floor(maxSize/unitH),
      Math.floor(Math.sqrt(StudioDocument.maxPixels/(unitW*unitH))));
    if (maxScale > 0 && unitW*maxScale >= 64 && unitH*maxScale >= 64) {
      return [unitW*maxScale,unitH*maxScale];
    }
    const scale = Math.min(maxSize/width,maxSize/height,Math.sqrt(StudioDocument.maxPixels/(width*height)));
    return [Math.max(64,Math.floor(width*scale)),Math.max(64,Math.floor(height*scale))];
  }
  async function svgDocument(file) {
    const text = await file.text(), probe = await StudioSvg.read(text,null,{build}), k = Math.max(1,Math.min(4,1200/Math.max(...probe.size))), size = aspectCanvasSize(Math.round(probe.size[0]*k),Math.round(probe.size[1]*k));
    const r = await readSvg(text,size,true), next = create('custom',false,size); next.layers = r.layers; next.name = file.name.replace(/\.svg$/i,'').slice(0,60) || 'SVG'; setTimeout(() => notice(svgNote(r,next.name)),400); return next;
  }
  async function imageDocument(file) {
    const url = URL.createObjectURL(file);
    let size;
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      size = aspectCanvasSize(image.naturalWidth,image.naturalHeight);
    } finally { URL.revokeObjectURL(url); }
    const next = create('custom',false,size);
    next.layers = await decodeImages([file],size,false);
    if (!next.layers.length) throw Error('Invalid image');
    Object.assign(next.layers[0],{width:size[0],height:size[1],x:0,y:0});
    return next;
  }
  /* key colours of a picture: a 64 px copy through StudioPalette */
  function keyColours(img) {
    try {
      const k = 64/Math.max(img.naturalWidth || img.width,img.naturalHeight || img.height,1), c = document.createElement('canvas');
      c.width = Math.max(1,Math.round((img.naturalWidth || img.width)*k)); c.height = Math.max(1,Math.round((img.naturalHeight || img.height)*k));
      const g = c.getContext('2d',{willReadFrequently:true}); g.drawImage(img,0,0,c.width,c.height);
      return StudioPalette.extract(g.getImageData(0,0,c.width,c.height).data,6);
    } catch { return []; }
  }
  const photoColours = () => { const l = selected().find(x => x.type === 'image' && x.palette?.length) || doc.layers.find(x => x.type === 'image' && x.palette?.length); return l ? l.palette : []; };
  async function decodeImages(files,[w,h],background) {
    const results = await Promise.allSettled(files.map(async file => {
      if (!/^image\/(png|jpeg|webp|gif|avif|bmp|svg\+xml)$/i.test(file.type)) throw Error('Unsupported image.');
      if (file.type === 'image/svg+xml' && file.size > 5e6) throw Error('That SVG is larger than 5 MB.');
      const url = URL.createObjectURL(file);
      try {
        const img = new Image();
        img.src = url;
        await img.decode();
        const scale = Math.min(w*.82/img.naturalWidth,h*.82/img.naturalHeight,1);
        let src;
        if (background || file.type === 'image/gif' || Math.max(img.naturalWidth,img.naturalHeight) > StudioDocument.maxSize || img.naturalWidth*img.naturalHeight > StudioDocument.maxPixels) {
          const surface = document.createElement('canvas');
          const limit = Math.min(1,StudioDocument.maxSize/Math.max(img.naturalWidth,img.naturalHeight),Math.sqrt(StudioDocument.maxPixels/(img.naturalWidth*img.naturalHeight)));
          const width = img.naturalWidth, height = img.naturalHeight;
          surface.width = background ? w : Math.max(1,Math.round(width*limit));
          surface.height = background ? h : Math.max(1,Math.round(height*limit));
          const cover = Math.max(surface.width/width,surface.height/height);
          const tw = background ? width*cover : surface.width, th = background ? height*cover : surface.height;
          surface.getContext('2d').drawImage(img,(surface.width-tw)/2,(surface.height-th)/2,tw,th);
          src = surface.toDataURL(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png',.94);
        } else src = await readData(file);
        await R.image(src).ready;
        const palette = keyColours(img);
        return build('image',{name:file.name.slice(0,120),src,palette,
          width:background ? w : Math.max(1,img.naturalWidth*scale),height:background ? h : Math.max(1,img.naturalHeight*scale)});
      } finally { URL.revokeObjectURL(url); }
    }));
    return results.filter(r => r.status === 'fulfilled').map(r => r.value);
  }

  /* an SVG opens as editable layers; when a file cannot be read that way it still comes in as a picture */
  const svgNote = (r,name) => `${name}: ${r.report.editable} editable object${r.report.editable === 1 ? '' : 's'}${r.report.pictures ? `, ${r.report.pictures} as picture${r.report.pictures === 1 ? '' : 's'}` : ''}.${r.report.notes.length ? ' '+r.report.notes.slice(0,3).join(' ') : ''}`;
  const readSvg = async (text,size,fill = false) => { const r = await StudioSvg.read(text,size,{fill,build,ready:src => R.image(src).ready}); for (const l of r.layers) if (l.type === 'image') await R.image(l.src).ready; for (const f of new Set(r.layers.filter(l => l.type === 'text').map(l => l.font))) StudioFonts.load(f).then(() => { R.bumpFonts?.(); schedule(); }); return r; };
  async function importSvg(text,name,at = null) {
    const current = doc, r = await readSvg(text,dims()); if (doc !== current) return; if (gesture) endGesture(true);
    if (at) { const [w,h] = dims(); for (const l of r.layers) if (l.type !== 'group') { l.x += at.x-w/2; l.y += at.y-h/2; } }
    change(() => { insert(r.layers); if (r.layers.length > 1) { const tops = r.layers.filter(l => !l.group); if (tops.length > 1) { const g = build('group',{name}); for (const l of tops) l.group = g.id; doc.layers.unshift(g); selection = [g.id]; } else selection = [tops[0].id]; } });
    if (view === 'graph') setView('canvas'); setTool('select'); notice(svgNote(r,name));
  }
  async function importImages(files,background = false,at = null) {
    if (!background) { const vectors = files.filter(StudioSvg.isSvg); files = files.filter(f => !vectors.includes(f)); for (const f of vectors) { try { await importSvg(await f.text(),f.name.replace(/\.svg$/i,'').slice(0,80) || 'SVG',at); } catch (e) { console.warn('svg',e); files.push(f); notice((e?.message || 'This SVG could not be opened as shapes.')+' It was added as a picture.'); } } }
    if (!files.length) return;
    const current = doc;
    if (files.some(f => f.size > 2e6)) notice('Importing '+(files.length > 1 ? files.length+' images' : files[0].name)+'…');
    const layers = await decodeImages(files,dims(),background);
    if (doc !== current) return;
    if (gesture) endGesture(true);
    if (doc !== current) return;
    if (layers.length) {
      if (at && !background) { const [w,h] = dims(); layers.forEach((l,i) => { l.x = Math.round(at.x-w/2+i*36); l.y = Math.round(at.y-h/2+i*36); }); }
      change(() => {
        insert(layers);
        if (background) {
          const existing = doc.layers.slice(layers.length);
          const index = existing.findIndex(l => l.type === 'background');
          existing.splice(index < 0 ? existing.length : index,0,...layers);
          doc.layers = existing;
        }
      });
      if (view === 'graph') setView('canvas');
      setTool('select');
    }
    if (layers.length !== files.length) notice(layers.length ? 'Some files could not be imported.' : 'Could not import the selected image files.');
  }

  /* ---- opening a file from the start screen (picked or dropped): project, PDF or picture ---- */
  const isPdf = f => f.type === 'application/pdf' || /\.(pdf|ai)$/i.test(f.name);   // a PDF-compatible .ai is a PDF
  const isPsd = f => StudioPsd.isPsd(f), isEps = f => /\.(eps|epsf)$/i.test(f.name);
  async function launchOpenFile(file) {
    if (!file || !launcher.open) return;
    const ticket = ++launchTicket, fit = $('launchFit').value;
    cancelStarter();
    $('launchStatus').textContent = 'Opening…';
    try {
      let next, blobs, uploaded = false;
      if (isStudioArchive(file) || file.name.toLowerCase().endsWith('.json') || file.type === 'application/json') {
        const data=await readStudioProject(file);next=data.doc;blobs=data.blobs;
        await R.prepare(next);
      } else if (isPsd(file)) {
        const current = () => ticket === launchTicket && launcher.open;
        await openPsdFile(file,t => { if (current()) $('launchStatus').textContent = t; },current); return;
      } else if (isEps(file)) {
        throw Object.assign(Error(epsMessage),{pdf:true});
      } else if (isPdf(file)) {
        const picked = await pdfChoose(file); if (ticket !== launchTicket || !launcher.open) return;
        if (!picked) { $('launchStatus').textContent = ''; return; }
        const config = fit === 'match' ? null : launchSize(); if (fit !== 'match' && !config) return;
        next = await pdfDocument(picked,config?.size,fit); uploaded = true;
      } else if (StudioSvg.isSvg(file) && await svgDocument(file).then(d => (next = d,true),e => { console.warn('svg',e); return false; })) { uploaded = true;
      } else if (fit === 'match') {
        next = await imageDocument(file); uploaded = true;
      } else {
        const config = launchSize(); if (!config) return;
        next = create(config.ratio,false,config.size); if (config.ppi) next.ppi = config.ppi;
        next.layers = await decodeImages([file],config.size,fit === 'fill');
        if (!next.layers.length) throw Error('Invalid image');
        if (fit === 'fit') { const l = next.layers[0], k = Math.min(config.size[0]/l.width,config.size[1]/l.height); Object.assign(l,{width:l.width*k,height:l.height*k}); }
        Object.assign(next.layers[0],{x:0,y:0}); uploaded = true;
      }
      if (ticket !== launchTicket || !launcher.open) return;
      if(blobs)window.n0iseMotionUI.installBlobs(next,blobs);
      launcher.close();
      useDocument(next);
      if (uploaded) {
        select([next.layers[0].id]);
        dirty = true;
      }
    } catch (e) {
      if (ticket === launchTicket && launcher.open) $('launchStatus').textContent = e?.pdf || isStudioArchive(file) ? e.message : 'Choose a supported image, PSD, AI, PDF or Studio project.';
    }
  }
  $('launchFile').onchange = e => { const file = e.currentTarget.files[0]; e.currentTarget.value = ''; launchOpenFile(file); };
  { const drop = $('launchDrop'), hasFiles = e => [...(e.dataTransfer?.types ?? [])].includes('Files');
    launcher.addEventListener('dragover',e => { if (!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; drop.classList.add('over'); });
    launcher.addEventListener('dragleave',e => { if (!launcher.contains(e.relatedTarget)) drop.classList.remove('over'); });
    launcher.addEventListener('drop',e => { e.preventDefault(); drop.classList.remove('over'); launchOpenFile(e.dataTransfer.files[0]); }); }

  /* ---- PDF: pick a page, optionally lift the text, then it is a picture layer plus Text layers ---- */
  const pdfDialog = $('pdfDialog');
  async function pdfChoose(file) {
    $('pdfStatus').textContent = 'Reading the PDF…'; $('pdfPages').replaceChildren(); $('pdfInfo').textContent = file.name;
    if (/\.ai$/i.test(file.name)) { const head = new TextDecoder().decode(new Uint8Array(await file.slice(0,8).arrayBuffer())); if (!head.startsWith('%PDF')) { const m = 'This Illustrator file has no PDF content (it was saved without “Create PDF Compatible File”). In Illustrator use File > Save As, tick that option, or export SVG or PDF.'; notice(m); throw Object.assign(Error(m),{pdf:true}); } }
    let h;
    try { h = await StudioPdf.open(file); }
    catch { notice('Could not read this PDF. It may be protected or damaged, or the PDF reader could not load. Check your connection and try again.'); throw Object.assign(Error('Could not read this PDF. It may be protected, or the PDF reader could not load.'),{pdf:true}); }
    let page = 1; const grid = $('pdfPages'), shown = Math.min(h.pages,48);
    $('pdfInfo').textContent = file.name+' · '+h.pages+' page'+(h.pages === 1 ? '' : 's')+(h.pages > shown ? ' (first '+shown+' shown)' : '');
    $('pdfStatus').textContent = '';
    const buttons = [];
    for (let n = 1; n <= shown; n++) {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role','radio'); b.setAttribute('aria-checked',String(n === page)); b.setAttribute('aria-label','Page '+n);
      b.append(Object.assign(document.createElement('canvas'),{width:1,height:1}),document.createTextNode('Page '+n));
      b.onclick = () => { page = n; buttons.forEach((x,i) => x.setAttribute('aria-checked',String(i+1 === n))); };
      grid.append(b); buttons.push(b);
    }
    pdfDialog.showModal();
    (async () => { for (let n = 1; n <= shown && pdfDialog.open; n++) { try { const c = await StudioPdf.thumbnail(h,n,160); buttons[n-1].replaceChild(c,buttons[n-1].firstChild); } catch {} } })();
    return new Promise(resolve => {
      const done = v => { pdfDialog.removeEventListener('close',onClose); pdfDialog.close(); resolve(v); };
      const onClose = () => resolve(null);
      pdfDialog.addEventListener('close',onClose,{once:true});
      $('pdfCancel').onclick = () => done(null);
      $('pdfGo').onclick = () => done({h,page,text:$('pdfText').checked,name:h.name});
    });
  }
  /* the page at the artboard size: { layers } ready to place, sized for [W,H] */
  async function pdfLayers({h,page,text,name},[W,H],fit) {
    const r = await StudioPdf.renderPage(h,page,Math.min(2400,4096));
    const lifted = text ? await StudioPdf.liftText(h,r) : [];
    const src = r.canvas.toDataURL('image/png'); await R.image(src).ready;
    let iw = r.canvas.width, ih = r.canvas.height, k = fit === 'fill' ? Math.max(W/iw,H/ih) : Math.min(W/iw,H/ih);
    const layers = [build('image',{name:name+' · page '+page,src,width:iw*k,height:ih*k,x:0,y:0})];
    for (const t of lifted.reverse()) layers.unshift(build('text',{name:t.text.slice(0,40),text:t.text,font:t.font,fontSize:Math.max(4,t.fontSize*k),fontWeight:t.fontWeight,fill:t.fill,x:Math.round((t.cx-iw/2)*k),y:Math.round((t.cy-ih/2)*k)}));
    return layers;
  }
  /* ---- Photoshop files: open as layers in a new document, save layers as a .psd ---- */
  const epsMessage = 'EPS needs a PostScript interpreter, and the only complete ones are AGPL, so n0ise can’t open EPS. In Illustrator choose Save As .ai (with PDF compatibility), PDF or SVG.';
  function showReport(title,lines,notes) {
    $('reportTitle').textContent = title;
    $('reportList').replaceChildren(...lines.map(t => Object.assign(document.createElement('li'),{textContent:t})));
    $('reportNotes').textContent = (notes || []).join(' ');
    const d = $('reportDialog'); if (!d.open) d.showModal();
    $('reportOk').onclick = () => d.close();
  }
  async function openPsdFile(file,status,current = () => true) {
    const say = status || notice;
    try {
      const r = await StudioPsd.open(file,{onProgress:(p,t) => say('Photoshop file '+Math.round(p*100)+'% · '+t)});
      const next = create('custom',false,r.size); next.name = r.name; next.ppi = r.ppi; next.layers = r.layers;
      await R.prepare(next);
      if (!current()) return;
      if (launcher.open) launcher.close();
      useDocument(next);
      select([next.layers.find(l => l.type !== 'group' && l.visible)?.id ?? next.layers[0].id]); dirty = true;
      showReport(r.report.mode === 'layers' ? 'Opened '+file.name : 'Opened the merged picture',r.report.lines,r.report.notes);
    } catch (e) {
      if (!current()) return;
      const m = e?.psd ? e.message : 'Could not open this Photoshop file. It may be damaged, too large for this device, or the reader could not load.';
      if (status) status(m); notice(m);
      if (launcher.open && $('launchStatus')) $('launchStatus').textContent = m;
    }
  }
  async function downloadPSD() {
    if (gesture || view === 'spatial') return;
    const title = doc.name;
    try {
      notice('Preparing the Photoshop file…');
      renderExport();
      const merged = document.createElement('canvas'); merged.width = canvas.width; merged.height = canvas.height; merged.getContext('2d').drawImage(canvas,0,0);   /* the page redraws at preview size right after an export */
      const r = await StudioPsd.write(doc,R,merged,{onProgress:(p,t) => notice('Saving for Photoshop '+Math.round(p*100)+'% · '+t)});
      download(r.blob,'psd',title);
      showReport('Saved for Photoshop',r.report.lines,r.report.notes);
    } catch (e) { notice(e?.psd ? e.message : 'Could not save the Photoshop file. Try PNG instead.'); }
  }
  async function pdfDocument(picked,size,fit) {
    let target = size;
    if (!target) { const r = await StudioPdf.renderPage(picked.h,picked.page,1200); target = aspectCanvasSize(r.canvas.width*2,r.canvas.height*2); }
    const next = create('custom',false,target);
    next.layers = await pdfLayers(picked,target,fit === 'fill' ? 'fill' : 'fit');
    next.name = picked.name.slice(0,120);
    return next;
  }
  async function importPdfs(files) {
    for (const file of files) {
      try {
        const picked = await pdfChoose(file); if (!picked) continue;
        notice('Importing page '+picked.page+'…');
        const layers = await pdfLayers(picked,dims(),'fit');
        change(() => { insert(layers); }); select(layers.map(l => l.id)); if (view === 'graph') setView('canvas'); setTool('select');
        notice(layers.length > 1 ? 'PDF page imported with '+(layers.length-1)+' editable text lines.' : 'PDF page imported.');
      } catch (e) { if (!e?.pdf) notice('Could not import this PDF page.'); }
    }
  }
  async function openStudioProjectFile(file) {
    if (!file) return;
    const ticket=++opening,start=revision;
    try {
      const {doc:next,blobs}=await readStudioProject(file);
      await R.prepare(next);
      if (ticket !== opening) return;
      if (start !== revision || gesture) {
        notice('The current project changed while opening. Open the file again to switch.');
        return;
      }
      if(blobs)window.n0iseMotionUI.installBlobs(next,blobs);
      useDocument(next);
      notice('Project opened.');
    } catch(e) {
      if (opening === ticket) notice(isStudioArchive(file)?e.message:'Could not open this n0ise Studio project.');
    }
  }
  $('openFile').onchange=e=>{const file=e.target.files[0];e.target.value='';openStudioProjectFile(file);};
  $('imageFile').onchange = e => {
    const files = [...e.target.files];
    e.target.value = '';
    const background = e.target.dataset.background === 'true';
    delete e.target.dataset.background;
    const videos = files.filter(f => f.type.startsWith('video/')), pdfs = files.filter(isPdf), psds = files.filter(isPsd), eps = files.filter(isEps);
    if (videos.length) window.n0iseMotionUI?.importVideos(videos);
    if (psds.length) replaceDocument(() => openPsdFile(psds[0]));
    if (eps.length) notice(epsMessage);
    if (pdfs.length) importPdfs(pdfs);
    importImages(files.filter(f => !f.type.startsWith('video/') && !isPdf(f) && !isPsd(f) && !isEps(f)),background);
  };
  $('imageFile').addEventListener('cancel',e => { delete e.target.dataset.background; });
  /* dropping files: images become layers centred where they land; video goes to the timeline; anything else says why it was ignored */
  stage.addEventListener('dragover',e => {
    if ([...(e.dataTransfer?.types ?? [])].includes('Files')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; stage.classList.add('dropping'); }
  });
  for (const type of ['dragleave','dragend']) stage.addEventListener(type,e => { if (e.target === stage || type === 'dragend') stage.classList.remove('dropping'); });
  /* paste: SVG code or a copied vector becomes shapes, a copied picture becomes a layer */
  addEventListener('paste',e => {
    if (launcher.open || e.target?.closest?.('input,textarea,select,[contenteditable]') || document.querySelector('dialog[open]')) return;
    const files = [...(e.clipboardData?.files ?? [])].filter(f => /^image\//.test(f.type)), text = e.clipboardData?.getData('text/plain') || '';
    if (/^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE[^>]*>\s*)?<svg[\s>]/i.test(text)) { e.preventDefault(); importSvg(text,'Pasted SVG').catch(x => notice(x?.message || 'That SVG could not be read.')); }
    else if (files.length) { e.preventDefault(); importImages(files); }
  });
  stage.addEventListener('drop',e => {
    e.preventDefault();
    stage.classList.remove('dropping');
    const dropped = [...(e.dataTransfer?.files ?? [])];
    if (!dropped.length) return;
    const project=dropped.find(f=>/\.n0studio\.(json|zip)$/i.test(f.name));
    if(project){
      if(dropped.length!==1){notice('Drop one Studio project at a time.');return;}
      replaceDocument(()=>openStudioProjectFile(project));return;
    }
    const videos = dropped.filter(f => f.type.startsWith('video/')), audio = dropped.filter(f => f.type.startsWith('audio/'));
    const psds = dropped.filter(isPsd), eps = dropped.filter(isEps);
    const images = dropped.filter(f => /^image\//.test(f.type) && !isPsd(f));
    const pdfs = dropped.filter(f => isPdf(f) && !isPsd(f)), other = dropped.length-videos.length-audio.length-images.length-pdfs.length-psds.length-eps.length;
    if (psds.length) replaceDocument(() => openPsdFile(psds[0]));
    if (eps.length) notice(epsMessage);
    if (pdfs.length) importPdfs(pdfs);
    if (videos.length) window.n0iseMotionUI?.importVideos(videos);
    if (images.length) importImages(images,false,view === 'spatial' ? null : position(e.clientX,e.clientY));
    if (audio.length) window.n0iseMotionUI?.setSound(audio[0]);
    else if (other) notice('That file type is not supported. Use a PSD, AI, PDF, PNG, JPEG, WebP, GIF, AVIF, BMP, SVG or video.');
  });

  $('menu').onclick = () => menu('Studio',[
    ...Object.keys(commandMenus()).map(g => [g+' ▸',() => openCommandMenu(g)]),
    ['New composition…',newProject],
    ['Open project…',() => replaceDocument(() => $('openFile').click())],
    ['Save project',save],
    ...(mediaProject.videoGroups(doc).size ? [['Save layout copy (no video files)…',saveLayoutCopy],['Reconnect media…',()=>window.n0iseMotionUI.showReconnect()]] : []),
    ['Import image, SVG, PSD, AI or PDF…',() => $('imageFile').click()],
    ['Import video…',() => { $('imageFile').click(); }],
    ...(mobile.matches ? [['Full screen',() => $('fullscreen').click()],['Workspaces…',() => $('wsBtn').click()]] : []),
    ['Search everything…',() => pro.finder()],
    ['Your space…',() => pro.openSpace()],
    ['Tools: search all commands…',openTools],
    ['Motion and sound…',() => window.n0iseMotionPanel?.show()],
    ['Timeline',() => window.n0iseMotionUI?.toggle()],
    [`Grid · ${gridCfg.show ? 'On' : 'Off'}`,() => toggleGrid()],
    ['Grid, guides and snapping…',openGridSettings],
    [`Smart snapping · ${snapping ? 'On' : 'Off'}`,() => { snapping = !snapping; notice(snapping ? 'Smart snapping on' : 'Smart snapping off'); }],
    [`15° rotation snapping · ${angular ? 'On' : 'Off'}`,() => { angular = !angular; notice(angular ? 'Rotation snapping on' : 'Rotation snapping off'); }],
    [`Return to Select after drawing · ${returnToSelect ? 'On' : 'Off'}`,() => { returnToSelect = !returnToSelect; try { localStorage.setItem('n0ise.returnToSelect',returnToSelect ? '1' : '0'); } catch {} hudKey = ''; syncHud(); notice(returnToSelect ? 'Tools return to Select after drawing.' : 'Tools stay active. Esc or V returns to Select.'); }],
    ['Open the poster starter',() => replaceDocument(openPosterStarter)],
    ['Assistant: connect an AI…',openAssistant],
    [`n0body expanded · ${n0body?.show ? 'On' : 'Off'}`,() => { n0body?.setShow(!n0body.show); notice(n0body?.show ? 'n0body is back.' : 'n0body is a small circle. Tap it to bring it back.'); }],
    ['Keyboard shortcuts',() => openShortcuts()],
    ['Keyboard and gestures',() => {
      $('modaltitle').textContent = 'Keyboard and gestures';
      const help = document.createElement('p');
      help.textContent = 'V Select · A Direct select · L Lasso · B Brush · E Eraser · P Pen · T Text · R Shape · C Crop · G Gradient · I Eyedropper. Shift-click adds or removes layers. Drag empty space to select several. Space-drag or use two fingers to pan. Scroll or pinch to zoom. Hold Alt to bypass snapping, or Shift for 15° rotation steps. Arrow keys nudge 1 px and Shift nudges 10 px. Press 0 to fit.';
      $('modalcontent').replaceChildren(help);
      $('modal').showModal();
    }]
  ]);
  function toggleGrid(force) { gridCfg.show = force ?? !gridCfg.show; saveGrid(); drawOverlay(); notice(gridCfg.show ? 'Grid on' : 'Grid off'); }
  function toggleGridSnap() { gridCfg.snapGrid = !gridCfg.snapGrid; saveGrid(); notice(gridCfg.snapGrid ? 'Snap to grid on' : 'Snap to grid off'); }
  /* grid, guides and snapping: one dialog, every control applies live */
  function openGridSettings() {
    const el = (t,props = {},...kids) => { const e = Object.assign(document.createElement(t),props); e.append(...kids); return e; };
    const content = $('modalcontent'); content.className = 'gridsettings'; content.replaceChildren();
    $('modaltitle').textContent = 'Grid, guides and snapping'; $('modalcancel').textContent = 'Done';
    const apply = () => { saveGrid(); drawOverlay(); };
    const row = (label,input) => el('label',{className:'gridrow'},el('span',{textContent:label}),input);
    const num = (key,min,max,step = 1) => { const i = el('input',{type:'number',className:'field',min,max,step,value:gridCfg[key],inputMode:'decimal'}); i.setAttribute('aria-label',key); i.onchange = () => { gridCfg[key] = Number(i.value); apply(); i.value = gridCfg[key]; }; return i; };
    const check = (label,key,after) => { const i = el('input',{type:'checkbox',checked:!!gridCfg[key]}); i.onchange = () => { gridCfg[key] = i.checked; apply(); after?.(); }; return row(label,i); };
    const kind = el('select',{className:'field'}); for (const [v,t] of [['square','Square'],['columns','Columns and rows'],['baseline','Baseline'],['isometric','Isometric']]) kind.append(el('option',{value:v,textContent:t,selected:gridCfg.kind === v}));
    const fields = el('div',{className:'gridfields'});
    const paint = () => {
      fields.replaceChildren();
      if (gridCfg.kind === 'square' || gridCfg.kind === 'isometric') fields.append(row('Spacing (px)',num('size',4,2000)));
      if (gridCfg.kind === 'square') fields.append(row('Subdivisions',num('subs',1,16)));
      if (gridCfg.kind === 'columns') fields.append(row('Columns',num('cols',1,64)),row('Rows (0 for none)',num('rows',0,64)));
      if (gridCfg.kind === 'baseline') fields.append(row('Line height (px)',num('baseline',2,400)));
    };
    kind.onchange = () => { gridCfg.kind = kind.value; apply(); paint(); };
    const op = el('input',{type:'range',min:2,max:100,step:1,value:gridCfg.opacity}); op.setAttribute('aria-label','Grid opacity'); op.oninput = () => { gridCfg.opacity = Number(op.value); apply(); };
    const list = el('div',{className:'guidelist'});
    const guides = () => {
      list.replaceChildren();
      gridCfg.guides.forEach((gd,i) => {
        const at = el('input',{type:'number',className:'field',value:gd.at,step:1}); at.setAttribute('aria-label',(gd.axis === 'x' ? 'Vertical' : 'Horizontal')+' guide position'); at.onchange = () => { gd.at = Number(at.value) || 0; apply(); };
        const rm = el('button',{className:'softbtn compact',type:'button',textContent:'Remove'}); rm.setAttribute('aria-label','Remove guide'); rm.onclick = () => { gridCfg.guides.splice(i,1); apply(); guides(); };
        list.append(el('div',{className:'gridrow'},el('span',{textContent:gd.axis === 'x' ? 'Vertical guide at' : 'Horizontal guide at'}),at,rm));
      });
      if (!gridCfg.guides.length) list.append(el('p',{className:'muted compact',textContent:'No guides yet.'}));
    };
    const addGuide = axis => { const [w,h] = dims(); gridCfg.guides.push({axis,at:Math.round((axis === 'x' ? w : h)/2)}); apply(); guides(); };
    content.append(
      el('h3',{textContent:'Grid'}),check('Show grid','show'),row('Layout',kind),fields,row('Grid opacity',op),
      el('h3',{textContent:'Snapping'}),check('Snap to grid','snapGrid'),
      (() => { const r = check('Snap to objects','__objects'); const i = r.querySelector('input'); i.checked = snapping; i.onchange = () => { snapping = i.checked; notice(snapping ? 'Smart snapping on' : 'Smart snapping off'); }; return r; })(),
      check('Snap to guides','snapGuides'),
      el('h3',{textContent:'Guides'}),list,
      el('div',{className:'modalactions'},el('button',{className:'softbtn',type:'button',textContent:'Add vertical guide',onclick:() => addGuide('x')}),el('button',{className:'softbtn',type:'button',textContent:'Add horizontal guide',onclick:() => addGuide('y')}),
        el('button',{className:'softbtn',type:'button',textContent:'Reset grid',onclick:() => { gridCfg = StudioGrid.defaults(); apply(); openGridSettings(); }})),
      el('p',{className:'muted compact',textContent:'Alt while dragging bypasses snapping. Showing the grid and snapping to it are separate.'}));
    paint(); guides(); $('modal').showModal();
  }
  /* Assistant: connect any AI to Studio and open what it made. The server is the design server (tools/design); nothing leaves the browser unless you point it somewhere. */
  async function openAssistant() {
    const el = (t,props = {},...kids) => { const e = Object.assign(document.createElement(t),props); e.append(...kids); return e; };
    const store = k => { try { return sessionStorage.getItem('n0ise.assist.'+k) || ''; } catch { return ''; } }, put = (k,v) => { try { sessionStorage.setItem('n0ise.assist.'+k,v); } catch {} };
    const local = ['localhost','127.0.0.1'].includes(location.hostname);
    $('modaltitle').textContent = 'Assistant'; $('modalcancel').textContent = 'Close';
    const content = $('modalcontent'); content.className = 'assistant'; content.replaceChildren();
    const server = el('input',{type:'url',value:store('server') || (local ? location.origin : 'http://127.0.0.1:8800'),spellcheck:false,autocomplete:'off',ariaLabel:'Design server address'}), key = el('input',{type:'password',value:store('key'),placeholder:'Only if the server has one',autocomplete:'off',ariaLabel:'Design server key'});
    const status = el('p',{className:'muted compact',role:'status',textContent:'Checking the design server…'}), inbox = el('div',{className:'assist-inbox'});
    const base = () => server.value.replace(/\/+$/,'');
    const snippet = (label,text) => { const pre = el('pre',{className:'assist-code',tabIndex:0,textContent:text}), b = el('button',{type:'button',className:'softbtn',textContent:'Copy',ariaLabel:'Copy '+label}); b.onclick = async () => { try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch { const r = document.createRange(); r.selectNodeContents(pre); getSelection().removeAllRanges(); getSelection().addRange(r); b.textContent = 'Selected'; } setTimeout(() => b.textContent = 'Copy',1400); }; return el('div',{className:'assist-snip'},el('h4',{textContent:label}),pre,b); };
    const snips = el('div',{className:'assist-snips'});
    const paintSnips = () => { snips.replaceChildren(
      snippet('Claude Code',`claude mcp add --transport http n0ise ${base()}/mcp`),
      snippet('Claude Desktop, Cursor and others (runs locally)',JSON.stringify({mcpServers:{n0ise:{command:'node',args:['/path/to/repo/tools/design/stdio.mjs']}}},null,2)),
      snippet('ChatGPT and any MCP or REST client',`MCP   ${base()}/mcp\nREST  ${base()}/openapi.json`),
      snippet('No server: the command line',`node tools/design/cli.mjs make event-poster --asset subject=fixture`)); };
    const authHeaders = () => key.value ? {authorization:'Bearer '+key.value} : {};
    async function refresh() {
      put('server',server.value); put('key',key.value); paintSnips(); inbox.replaceChildren();
      let ping; try { ping = await (await fetch(base()+'/api/ping',{credentials:'omit',cache:'no-store'})).json(); } catch { ping = null; }
      if (!ping?.n0ise_design) { status.textContent = 'No design server answers at '+base()+'. Start one with "npm run design:server", then check the address.'; return; }
      if (ping.auth && !key.value) { status.textContent = 'Connected. This server needs a key to list drafts.'; return; }
      let list; try { const r = await fetch(base()+'/api/drafts?limit=8',{credentials:'omit',headers:authHeaders(),cache:'no-store'}); if (r.status === 401) { status.textContent = 'The server rejected that key. Check it and try again.'; return; } list = (await r.json()).drafts; } catch { status.textContent = 'Connected, but the drafts could not be read.'; return; }
      status.textContent = list.length ? `Connected. ${list.length} recent draft${list.length === 1 ? '' : 's'}, newest first.` : 'Connected. Nothing made yet: ask your assistant for a design.';
      for (const d of list) {
        const token = /\/d\/([A-Za-z0-9_-]+)\//.exec(d.links.preview)?.[1], open = el('button',{type:'button',className:'softbtn',textContent:'Open'}), img = el('img',{src:d.links.preview,alt:'',width:44,height:44,loading:'lazy'});
        open.onclick = async () => { try { open.disabled = true; await openDraft(token,base()); $('modal').close(); } catch (e) { open.disabled = false; notice(e.message); } };
        inbox.append(el('div',{className:'assist-row'},img,el('span',{},el('b',{textContent:d.name || 'Untitled design'}),el('small',{textContent:` revision ${d.revision} · ${d.canvas.width} × ${d.canvas.height}`})),open));
      }
    }
    const reload = el('button',{type:'button',className:'softbtn',textContent:'Check again'}); reload.onclick = refresh;
    content.append(el('p',{className:'muted compact',textContent:'Connect any assistant so it can build real, editable layers here. Everything it makes opens as a new project; your work is never overwritten.'}),
      el('label',{className:'assist-field'},el('span',{textContent:'Design server'}),server),el('label',{className:'assist-field'},el('span',{textContent:'Key'}),key),reload,status,inbox,el('h3',{textContent:'Connect'}),snips);
    $('modal').showModal(); refresh();
  }
  window.n0iseAssistant = openAssistant;
  /* the shortcut reference: one list, used for the dialog and for the conflict test */
  const SHORTCUTS = [
    ['Tools',[['V','Select'],['A','Direct select (edit points of any vector)'],['L','Lasso'],['M','Pixel marquee (Shift adds, Alt subtracts)'],['W','Magic wand'],['J','Retouch: heal, clone, remove, liquify, paint'],['B','Freehand brush'],['E','Eraser'],['P','Pen'],['T','Text'],['R','Shape'],['C','Crop'],['G','Gradient'],['I','Eyedropper']]],
    ['Edit',[['Ctrl/Cmd Z','Undo'],['Ctrl/Cmd Shift Z or Y','Redo'],['Ctrl/Cmd J','Duplicate layers'],['Ctrl/Cmd A','Select all'],['Ctrl/Cmd Shift I','Invert selection'],['Ctrl/Cmd D','Deselect'],['Delete or Backspace','Delete selected layers, or the selected path point'],['Arrows','Nudge 1 px (Shift 10 px)'],['Esc','Cancel, close, or deselect']]],
    ['View',[['Space + drag','Pan temporarily'],['0 or Ctrl/Cmd 0','Fit to screen'],['F','Full screen canvas'],["'",'Show or hide the grid'],["Shift '",'Snap to grid on or off'],['Scroll or pinch','Zoom (frozen when the viewport is locked)'],['?','This list']]],
    ['File',[['/','Search every tool, command and shape'],['Ctrl/Cmd S','Save project'],['Ctrl/Cmd O','Open project']]],
    ['Modifiers',[['Shift','Add to selection, or constrain rotation to 15°'],['Alt','Bypass snapping, or break a path handle'],['Double-click path','Add a point'],['Double-click point','Smooth or corner']]]
  ];
  function openShortcuts() {
    const el = (t,props = {},...kids) => { const e = Object.assign(document.createElement(t),props); e.append(...kids); return e; };
    $('modaltitle').textContent = 'Keyboard shortcuts'; $('modalcancel').textContent = 'Close';
    const content = $('modalcontent'); content.className = 'shortcuts'; content.replaceChildren();
    for (const [title,rows] of SHORTCUTS) {
      const dl = el('dl',{className:'keylist'});
      for (const [key,what] of rows) dl.append(el('dt',{},el('kbd',{textContent:key})),el('dd',{textContent:what}));
      content.append(el('h3',{textContent:title}),dl);
    }
    content.append(el('p',{className:'muted compact',textContent:'Shortcuts pause while you type in a field, edit text, or have a dialog open.'}));
    $('modal').showModal();
  }
  window.n0iseShortcuts = SHORTCUTS;
  $('modalcancel').onclick = () => $('modal').close();
  $('export').onclick = exportOptions;
  $('fit').onclick = fit;
  $('artboardBtn').onclick = openArtboards;
  $('abPrev').onclick = () => { const i = abIndex(); if (i > 0) abSwitch(doc.artboards[i-1].id); };
  $('abNext').onclick = () => { const i = abIndex(); if (doc.artboards && i < doc.artboards.length-1) abSwitch(doc.artboards[i+1].id); };
  window.n0iseArtboards = {add:abAdd,switch:abSwitch,remove:abDelete,move:abMove,get list() { return (doc.artboards || []).map(a => ({id:a.id,name:a.name,active:a.id === doc.activeArtboard})); }};
  { const zl = $('zoomLock'), LOCKED = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9.5" rx="2.2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
      OPEN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9.5" rx="2.2"/><path d="M8 11V8a4 4 0 0 1 7.6-1.7"/></svg>';
    const paintZl = () => {
      const label = zoomLocked ? 'Unlock viewport' : 'Lock viewport';
      zl.innerHTML = zoomLocked ? LOCKED : OPEN; zl.setAttribute('aria-pressed',zoomLocked); zl.classList.toggle('on',zoomLocked);
      zl.setAttribute('aria-label',label); zl.title = zoomLocked ? 'Viewport locked: zoom and pan are frozen. Click to unlock.' : 'Lock viewport: freeze the current zoom and position';
      stage.classList.toggle('viewlocked',zoomLocked);
    };
    zl.onclick = () => { zoomLocked = !zoomLocked; if (zoomLocked) fitted = false; try { localStorage.setItem('n0ise.zoomlock',zoomLocked?'1':'0'); } catch {} paintZl(); notice(zoomLocked ? 'Viewport locked' : 'Viewport unlocked'); };
    window.n0iseViewport = {get locked() { return zoomLocked; },get zoom() { return zoom; },get pan() { return {...pan}; },get fitted() { return fitted; },toggleLock: () => zl.click(),fit};
    paintZl(); }
  /* ---- groups: a header layer plus members directly below it (see StudioDocument.repairGroups). A group composites its members on their own
     surface, then applies its own opacity and blend, so adjustments inside a group affect only that group. ---- */
  function groupLayers() {
    const chosen = doc.layers.filter(l => selection.includes(l.id) && l.type !== 'background' && !StudioDocument.parentsOf(doc.layers,l).some(g => selection.includes(g.id)));
    if (!chosen.length) { notice('Select the layers to group first.'); return; }
    if (chosen.some(l => l.locked)) { notice('Unlock the layers before grouping them.'); return; }
    const n = doc.layers.filter(l => l.type === 'group').length+1;
    change(() => {
      const header = build('group',{name:'Group '+n});
      const ids = StudioDocument.familyOf(doc.layers,chosen.map(l => l.id)), moved = doc.layers.filter(l => ids.has(l.id)), rest = doc.layers.filter(l => !ids.has(l.id));
      const around = chosen.map(l => StudioDocument.parentsOf(doc.layers,l).map(g => g.id)), common = around[0].find(id => around.every(p => p.includes(id))); if (common) header.group = common;
      const at = doc.layers.filter(l => !ids.has(l.id) && doc.layers.indexOf(l) < doc.layers.indexOf(chosen[0])).length;
      for (const l of chosen) l.group = header.id;
      rest.splice(at,0,header,...moved);
      doc.layers = rest; selection = [header.id]; contextKey = '';
    });
    notice('Grouped '+chosen.length+' layer'+(chosen.length > 1 ? 's' : '')+'. Undo restores them.');
  }
  function ungroupLayers() {
    const heads = new Set(selected().map(l => l.type === 'group' ? l.id : l.group).filter(Boolean)), above = new Map(doc.layers.filter(l => heads.has(l.id)).map(l => [l.id,l.group])), out = id => { while (heads.has(id)) id = above.get(id); return id; };
    if (!heads.size) { notice('Select a group, or a layer inside one, to ungroup.'); return; }
    const freed = doc.layers.filter(l => heads.has(l.group)).map(l => l.id);
    change(() => { doc.layers = doc.layers.filter(l => !heads.has(l.id)); for (const l of doc.layers) if (heads.has(l.group)) { const to = out(l.group); if (to) l.group = to; else delete l.group; } selection = freed.filter(id => !heads.has(id)); contextKey = ''; });
    notice('Ungrouped. The layers are unchanged.');
  }
  /* ---- empty layer, merge and flatten ---- */
  /* A new layer is a genuinely empty raster: a fully transparent PNG at document size. It adds no visible pixels. Solid colour is a separate action. */
  let blankSrc = '';
  const blankPng = (w,h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.toDataURL('image/png'); };
  async function addEmptyLayer() {
    const [w,h] = dims(); blankSrc = blankPng(w,h);
    try { await R.image(blankSrc).ready; } catch { notice('Could not create an empty layer at this size.'); return; }
    const n = doc.layers.filter(l => /^Layer \d+$/.test(l.name || '')).length+1;
    add('image',{name:'Layer '+n,src:blankSrc,width:w,height:h,x:0,y:0});
    notice('Empty layer added. Paint on it with Retouch.');
  }
  const unbakeable = new Set(['scene','video','crt']);
  /* Draw the given layers (top first) into one document-sized PNG, using the same compositor as the canvas and export. */
  async function bakeLayers(list) {
    const bad = list.find(l => unbakeable.has(l.type));
    if (bad) throw Error((bad.name || bad.type)+' is a '+({scene:'3D',video:'video',crt:'CRT'})[bad.type]+' layer. Merging it is not supported yet: hide it first, or send the artwork to its own tool.');
    /* a plain pass-through graph: the document-wide effect chain stays live on the composite and is not baked in twice */
    const tmp = {...copy({ratio:doc.ratio,size:doc.size,time:doc.time}),layers:copy(StudioDocument.pictureClipRenderList(doc.layers,list)),graph:{nodes:[{id:'source',type:'source',x:0,y:0},{id:'output',type:'output',x:1,y:0}],edges:[{from:'source',to:'output'}]}};
    await R.prepare(tmp);
    const [w,h] = dims(), cv = document.createElement('canvas');
    R.draw(cv,tmp,null,1);
    return {src:cv.toDataURL('image/png'),w,h};
  }
  /* Frequency separation: one picture becomes Tone (colour and light) under Detail (texture), which add back to exactly the original. Smooth skin on Tone, heal on Detail. */
  function splitFrequencies(img,radius) {
    const {width:w,height:h,data:d} = img, n = w*h, low = new Uint8ClampedArray(d), hi = new Uint8ClampedArray(d.length), a = new Float32Array(n), b = new Float32Array(n), r = Math.max(1,Math.round(radius/1.7));
    const pass = (s,t,len,rows,step,line) => { for (let y = 0; y < rows; y++) { const o = y*line; let sum = 0; const at = i => s[o+Math.min(len-1,Math.max(0,i))*step]; for (let i = -r; i <= r; i++) sum += at(i); for (let i = 0; i < len; i++) { t[o+i*step] = sum/(2*r+1); sum += at(i+r+1)-at(i-r); } } };
    for (let c = 0; c < 3; c++) { for (let i = 0; i < n; i++) a[i] = d[i*4+c]; for (let k = 0; k < 3; k++) { pass(a,b,w,h,1,w); pass(b,a,h,w,w,1); } for (let i = 0; i < n; i++) { const v = Math.round(a[i]); low[i*4+c] = v; hi[i*4+c] = Math.round((d[i*4+c]-v)/2+127.5); } }
    for (let i = 3; i < d.length; i += 4) hi[i] = d[i]; return {low:new ImageData(low,w,h),detail:new ImageData(hi,w,h)};
  }
  async function frequencySeparation(radius) {
    const l = activeLayer(); if (l?.type !== 'image' || l.locked) { notice('Select an unlocked picture first.'); return; }
    const pic = await R.image(l.src).ready, W = pic.naturalWidth, H = pic.naturalHeight, r = radius || Math.max(2,Math.round(Math.max(W,H)/220));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d',{willReadFrequently:true}); g.drawImage(pic,0,0,W,H); const parts = splitFrequencies(g.getImageData(0,0,W,H),r), src = im => { g.putImageData(im,0,0); return cv.toDataURL('image/png'); }, tone = src(parts.low), detail = src(parts.detail); await Promise.all([R.image(tone).ready,R.image(detail).ready]);
    const i = doc.layers.findIndex(x => x.id === l.id); if (i < 0) return;
    change(() => { const keep = {...copy(l),opacity:100,blend:'source-over',look:undefined,style:undefined,mask:undefined,anim:undefined,pictureClip:undefined}, group = build('group',{name:l.name+' · retouch',opacity:l.opacity,blend:l.blend,...(l.group ? {group:l.group} : {})}), low = {...keep,id:StudioDocument.id(),name:'Tone',src:tone,group:group.id}, top = {...keep,id:StudioDocument.id(),name:'Detail',src:detail,blend:'linear-light',group:group.id}; doc.layers.splice(i,1,group,top,low,{...l,name:l.name+' · original',visible:false}); selection = [low.id]; contextKey = ''; });
    notice('Tone holds colour and light, Detail holds texture. Together they look the same as before.');
  }
  window.n0iseSplitFrequencies = splitFrequencies;
  let merging = false;
  async function mergeLayers(kind) {
    if (merging || gesture) return; merging = true;
    try {
      const L = doc.layers, vis = L.filter(l => l.visible);
      let take, name, keepStyle = null, insertAt, drop;
      if (kind === 'down') {
        const l = activeLayer(), i = l ? L.indexOf(l) : -1, below = L[i+1];
        if (!l || selection.length !== 1) throw Error('Select one layer to merge down.');
        if (!below) throw Error('There is no layer below to merge into.');
        if (!l.visible || !below.visible) throw Error('Show both layers to merge them.');
        if (below.type === 'adjustment') throw Error('Merge down needs a picture layer below, not an adjustment layer.');
        if (l.type === 'group' || below.type === 'group') throw Error('Ungroup first, or use Merge visible.');
        if ((l.group || '') !== (below.group || '')) throw Error('These layers are in different groups. Move them into the same group first.');
        take = [l,{...below,opacity:100,blend:'source-over'}]; name = below.name; keepStyle = {opacity:below.opacity,blend:below.blend}; insertAt = i; drop = [l,below];
      } else if (kind === 'selected') {
        const picked = L.filter(l => selection.includes(l.id) && l.type !== 'group');
        if (picked.length < 2) throw Error('Select two or more layers to merge.');
        if (picked.some(l => !l.visible)) throw Error('Show every selected layer to merge them.');
        if (picked.some(l => l.type === 'adjustment')) throw Error('Adjustment layers cannot be merged. Deselect them first.');
        if (new Set(picked.map(l => l.group || '')).size > 1) throw Error('The selected layers are in different groups. Move them into the same group first.');
        take = picked; name = 'Merged'; insertAt = L.indexOf(picked[0]); drop = picked;
        if (picked[0].group) keepStyle = {group:picked[0].group};
      } else {
        if (vis.length < 2 && kind === 'visible') throw Error('Show at least two layers to merge them.');
        if (!vis.length) throw Error('There are no visible layers.');
        take = vis; name = kind === 'flatten' ? 'Flattened' : 'Merged'; insertAt = L.indexOf(vis[0]); drop = kind === 'flatten' ? [...L] : vis;
      }
      if (kind === 'flatten') {
        const hidden = L.filter(l => !l.visible).length;
        if (hidden && !await new Promise(res => { menu('Flatten image',[[`Flatten and discard ${hidden} hidden layer${hidden > 1 ? 's' : ''}`,() => res(true)],['Keep hidden layers (merge visible only)',() => { drop = vis; res(true); }]],'Cancel'); $('modal').addEventListener('close',() => res(false),{once:true}); })) return;
      }
      const baked = await bakeLayers(take);
      await R.image(baked.src).ready;
      const timed = take.some(l => l.start !== undefined && l.dur !== undefined);
      change(() => {
        const merged = build('image',{name,src:baked.src,width:baked.w,height:baked.h,x:0,y:0,...keepStyle,...(kind === 'down' && take[1].group ? {group:take[1].group} : {})});
        const at = Math.min(...drop.map(l => doc.layers.findIndex(x => x.id === l.id)).filter(i => i >= 0),insertAt);
        doc.layers = doc.layers.filter(x => !drop.some(d => d.id === x.id));
        doc.layers.splice(Math.max(0,at),0,merged);
        selection = [merged.id]; contextKey = '';
      });
      notice((kind === 'down' ? 'Merged down' : kind === 'selected' ? 'Merged the selected layers' : kind === 'visible' ? 'Merged visible layers' : 'Flattened')+(timed ? ' at the current frame. Timing was baked.' : '. Undo restores the layers.'));
    } catch (e) { notice(e.message || 'Could not merge these layers.'); }
    finally { merging = false; }
  }

  /* ---- Image mode (document-level, non-destructive; see StudioAdjust.applyMode) ---- */
  const modeNotes = {
    rgb:'Full colour. Transparency kept.',
    gray:'Preview and PNG export are grayscale (Rec. 709 luma). Layers keep their colour, vectors and effects, so RGB restores the picture exactly. Transparency kept. SVG export keeps colour.',
    bitmap:'Preview and PNG export are pure black and white at the threshold. The PNG is an ordinary RGBA file with black and white pixels, not a 1-bit indexed file. Layers stay editable and in colour. Transparency kept. SVG export keeps colour.'
  };
  function setMode(mode,level) {
    const cur = doc.mode || 'rgb';
    if (cur === mode && level === undefined) return;
    change(() => {
      if (mode === 'rgb') { delete doc.mode; delete doc.bitmap; }
      else { doc.mode = mode; doc.bitmap = {level:level ?? doc.bitmap?.level ?? 128}; }
      contextKey = ''; renderModeControls.key = '';
    });
    if (level === undefined) notice('Mode: '+StudioAdjust.MODES[mode]+'. Layers are unchanged.');
  }
  function renderModeControls() {
    const host = $('docMode'), mode = doc.mode || 'rgb', level = doc.bitmap?.level ?? 128, key = mode+'|'+level+'|'+(doc.ppi || '');
    if (!host || key === renderModeControls.key) return; renderModeControls.key = key;
    host.replaceChildren();
    const label = Object.assign(document.createElement('span'),{className:'fieldlabel',textContent:'Mode'});
    const seg = document.createElement('div'); seg.className = 'seg'; seg.setAttribute('role','group'); seg.setAttribute('aria-label','Image mode');
    for (const [m,name] of [['rgb','RGB'],['gray','Gray'],['bitmap','Bitmap']]) { const b = action(name,() => setMode(m)); b.className = ''; b.setAttribute('aria-pressed',String(m === mode)); b.classList.toggle('active',m === mode); seg.append(b); }
    host.append(label,seg,Object.assign(document.createElement('p'),{className:'muted compact',textContent:modeNotes[mode]}));
    if (mode === 'bitmap') host.append(StudioAdjust.control(StudioAdjust.num('level','Threshold',0,255,128),{value:level,
      onLive:v => { doc.bitmap.level = v; schedule(); },onCommit:v => { const before = capture(); before.doc.bitmap.level = level; doc.bitmap.level = v; finish(before); renderModeControls.key = ''; }}).el);
    host.append(Object.assign(document.createElement('p'),{className:'muted compact',textContent:'Colour profile: sRGB (assigned). Studio does not convert or embed profiles.'+(doc.ppi ? ' Resolution: '+doc.ppi+' PPI, saved with the project; PNG export does not embed it yet.' : '')}));
  }
  /* ---- File / Edit / Image / Layer: the same commands on a desktop menu bar and, compactly, in the phone menu ---- */
  function addAdjustment(name,adj,look) { add('adjustment',{name,adj,look:{...StudioLooks.blank(),...look}}); }
  const kindAdjustment = (kind,extra = {}) => addAdjustment(StudioAdjust.def(kind).label,{kind,...StudioAdjust.defaults(kind),...extra});
  /* the Adjustments catalogue, grouped. Every entry is a shared definition from adjust.js; the Filter look stays for the older film/preset filters. */
  const groupOrder = ['Tone','Colour','Stylise','Filters','Plugins'];
  const adjustmentEntries = () => [
    ...groupOrder.filter(g => StudioAdjust.kinds().some(k => StudioAdjust.def(k).group === g)).map(g => [g+' ▸',() => menu(g,StudioAdjust.kinds().filter(k => StudioAdjust.def(k).group === g).map(k => [StudioAdjust.def(k).label,() => k === 'lut' ? kindAdjustment('lut',{lut:{name:StudioLutLib.list[1].name,cube:StudioLutLib.cube(StudioLutLib.list[1].name)}}) : kindAdjustment(k)]))]),
    ['Filter (film and preset looks)',() => addAdjustment('Filter',{kind:'look'},{preset:'film'})]
  ];
  const addSolid = () => { const [w,h] = dims(); add('shape',{name:'Solid colour',shape:'rectangle',width:w,height:h,x:0,y:0,fill:paintColor,stroke:paintColor,strokeWidth:0}); };
  function openLayerMenu() {
    if (view === 'graph' || view === 'spatial') setView('canvas');
    menu('New layer',[
      ['Empty layer (transparent)',addEmptyLayer],['Turn into pixels',() => toPixels(activeLayer())],['Distort the picture…',() => startDistort(activeLayer())],
      ['Solid colour',addSolid],
      ['Procedural graph…',() => menu('Procedural graph',[['Mixed-media poster (photo + shape mask)',addPosterGraph],...Object.keys(StudioProc.templates).map(k => [k,() => addProcGraph(k)]),['Empty graph',() => addProcGraph(null)]])],
      ...adjustmentEntries(),
      ['More: import, shapes, 3D…',openAdd]
    ]);
  }
  pro = StudioPro.mount({R,app:document.querySelector('.app'),mobile,shapes:V.shapes,doc:() => doc,dims,selected,selection:() => [...selection],revision:() => revision,select,notice,capture,finish,change,schedule,action,recent:recentColors,outlineText,setTool,chooseShape,download,
    refresh() { contextKey = ''; hudKey = ''; syncInspector(); syncHud(); },validateDefinition:vector.validateDefinition,
    editPoints(l) { setTool('direct'); enterEdit(l); },menus:() => commandMenus(),toolIcon:id => { try { return toolIcons[id]; } catch { return null; } },adjustments:() => StudioAdjust.kinds().filter(k => k !== 'lut').map(k => [StudioAdjust.def(k).label,() => kindAdjustment(k)]),openForm:openTools,
    sheet(title) { $('modaltitle').textContent = title; $('modalcancel').textContent = 'Close'; const c = $('modalcontent'); c.className = 'prosheet'; c.replaceChildren(); $('modal').showModal(); return c; },closeSheet() { $('modal').close(); },
    render(d,scale) { finishTextEdit(); const c = document.createElement('canvas'); R.setExact(true); try { R.draw(c,d,gpu,scale); } finally { R.setExact(false); schedule(); } return c; }});
  const mod = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘' : 'Ctrl+';
  /* Filter: the Effects library on the selected layer. Live effects stay editable in the layer's chain; the gallery bakes any Effects module. */
  function filterEntries() {
    const l = activeLayer(), live = !!l && compatible(l);
    runtimeModule?.prepare?.();
    const fams = new Map();
    for (const d of effects.values()) { if (!fams.has(d.family)) fams.set(d.family,[]); fams.get(d.family).push(d); }
    const last = recentEffects[0] && effects.get(recentEffects[0]);
    return [
      ...(last ? [[`Again: ${last.name}  ${mod}Alt+F`,() => addLiveEffect(l,last),!live]] : []),
      ['Filter gallery (all Effects)…  Shift+F',() => openFilterGallery(),!l],
      ...(() => { const looks = (window.n0Library?.cached('look') || []).filter(it => it.data?.app === 'effects'); return looks.length ? [[`My looks (${looks.length})…`,() => menu('My looks',looks.map(it => [it.name,() => openFilterGallery(it.id)])),!l]] : []; })(),
      ['Search live effects…',openEffects,!live],
      '-',
      ...[...fams].sort((a,b) => a[0].localeCompare(b[0])).map(([fam,defs]) => [fam+'…',() => menu(fam,defs.map(d => [d.name,() => addLiveEffect(activeLayer(),d)])),!live]),
      '-',
      ['Send artwork to Effects (full app)',() => sendArtwork('effects')]
    ];
  }
  const commandMenus = () => ({
    File:[
      ['New composition…',newProject],
      ['Open project…',() => replaceDocument(() => $('openFile').click())],
      ['Save project (editable)',save],
      ...(mediaProject.videoGroups(doc).size ? [['Save layout copy (no video files)…',saveLayoutCopy],['Reconnect media…',()=>window.n0iseMotionUI.showReconnect()]] : []),
      ['Import image or PDF…',() => $('imageFile').click()],
      [`Library…  ${mod}Shift+L`,openLibrary],
      [activeLayer()?.lib ? 'Update linked Library item' : 'Save selected layer to Library',() => saveLayerToLibrary(),!activeLayer()],
      ...(activeLayer()?.lib ? [['Save as new Library item',() => saveLayerToLibrary(activeLayer(),true)]] : []),
      ['Save artwork to Library',saveArtworkToLibrary],
      ['Save project colours as a Library palette',savePaletteToLibrary],
      ['Export…',exportOptions],
      ['Export a picture: size and format…',() => pro.exporter()],
      ['Download PNG',downloadPNG],
      ['Download SVG',downloadSVG],
      ['Export for Photoshop (.psd)',downloadPSD],
      ['Plugins…',openPlugins],
      ['Tools: search all commands…',openTools]
    ],
    Edit:[
      ['Search everything…  /',() => pro.finder()],
      ['Recolour artwork…',() => pro.open('colours')],
      ['Your space…',() => pro.openSpace()],
      '-',
      [`Undo  ${mod}Z`,() => traverse('undo')],
      [`Redo  ${mod}Shift+Z`,() => traverse('redo')],
      ['Snapshots…',openSnapshots],
      [`Duplicate layers  ${mod}J`,duplicateLayers],
      [`Select all  ${mod}A`,() => select(doc.layers.filter(l => l.visible).map(l => l.id))],
      [`Deselect  ${mod}D`,() => { select([]); if (psel) setPsel(null); }],
      ['Pixel selection…',() => menu('Pixel selection',[['Select all pixels',() => setPsel(PS.fromRect(...planeOf(),0,0,1e6,1e6),'Everything selected.')],['Invert selection',pselInvert],['Feather 4 px',() => pselFeather(4)],['Feather 12 px',() => pselFeather(12)],['Grow 2 px',() => pselGrow(2)],['Shrink 2 px',() => pselShrink(2)],['Use selection as layer mask',pselMakeMask],['Fill selection on a new layer',pselFillLayer],['Copy selection to a new layer',pselCopyLayer],['Deselect pixels',() => setPsel(null)]])],
      ['Delete selected layers',remove]
    ],
    Image:[
      ['Adjustments (adds an adjustment layer)…',() => menu('Adjustments',adjustmentEntries())],
      ['Canvas size and artboards…',openArtboards],
      [`Mode: ${StudioAdjust.MODES[doc.mode || 'rgb']}…`,() => menu('Image mode',Object.entries(StudioAdjust.MODES).map(([m,name]) => [(m === (doc.mode || 'rgb') ? '✓ ' : '')+name,() => setMode(m)]))],
      ['Colour profile: sRGB only…',() => notice('Studio works in sRGB. Assigning or converting to another profile is not supported, and exports carry no embedded profile.')]
    ],
    Filter:[['Frequency separation…  (skin and texture)',() => frequencySeparation(),activeLayer()?.type !== 'image'],...filterEntries()],
    Layer:[
      ['New empty layer',addEmptyLayer],
      ['New solid colour layer',addSolid],
      ['Combine shapes…',() => pro.open('combine')],
      ['Align and space…',() => pro.open('arrange')],
      ['Repeat…',() => pro.open('repeat')],
      ['Trace picture into shapes…',() => pro.open('trace')],
      ['New adjustment layer…',() => menu('New adjustment layer',adjustmentEntries())],
      ['New node graph…',() => menu('New node graph',[...Object.keys(StudioProc.templates).map(k => [k,() => addProcGraph(k)]),['Empty graph',() => addProcGraph(null)]])],
      ['Place from Library…',openLibrary],
      [`Update from Library${staleLinks().length ? ' ('+staleLinks().length+')' : ''}`,() => updateLinked(),!staleLinks().length],
      ['Add grain to selected layer',() => addGrain(activeLayer())],
      ['Clip to layer below  (Option-click a row)',() => toggleAnyClip(activeLayer())],
      ['More layer types…',openLayerMenu],
      [`Duplicate  ${mod}J`,duplicateLayers],
      [`Group layers  ${mod}G`,groupLayers],
      [`Ungroup  ${mod}Shift+G`,ungroupLayers],
      ['Merge down',() => mergeLayers('down')],
      ['Merge visible',() => mergeLayers('visible')],
      ['Flatten image (bakes layers into one)',() => mergeLayers('flatten')],
      ['Delete',remove]
    ],
    Window:StudioWorkspace.windowEntries()
  });
  const openCommandMenu = (name,anchor) => {
    if (gesture) return;
    anchor = anchor || all('#menubar [data-menu]').find(b => b.dataset.menu === name);
    if (anchor && innerWidth >= 700) { menuAnchor = anchor; dropMenu(anchor,name,commandMenus()[name],true); return; }
    menu(name,commandMenus()[name]);
  };
  window.n0iseCommands = {menus:() => Object.fromEntries(Object.entries(commandMenus()).map(([k,v]) => [k,v.map(e => e[0])])),run:(group,label) => commandMenus()[group]?.find(e => e[0].startsWith(label))?.[1]()};
  for (const b of all('#menubar [data-menu]')) {
    b.dataset.popoverKeep = '';
    b.onclick = e => {
      const pop = StudioPopover.current;
      if (pop?.anchor === b && pop.el.classList.contains('menu-pop')) { pop.close(); return; }
      menuKeys = e.detail === 0; openCommandMenu(b.dataset.menu,b);
    };
    /* with a menu open, moving across the bar switches menus, like a desktop menu bar */
    b.onpointerenter = () => { const pop = StudioPopover.current; if (pop && pop.anchor !== b && pop.el.classList.contains('menu-pop')) { menuKeys = false; openCommandMenu(b.dataset.menu,b); } };
  }
  $('addLayer').onclick = openLayerMenu;
  $('mergeSel').onclick = () => mergeLayers('selected'); $('groupSel').onclick = groupLayers;
  $('addLayer').title = $('addLayer').ariaLabel = 'New layer';
  $('moveUp').onclick = () => reorder(-1);
  $('moveDown').onclick = () => reorder(1);
  $('removeLayer').onclick = remove;
  $('deleteTool').onclick = remove;
  $('layerBin').onclick = () => { if (selection.length) remove(); else notice('Drag a layer here to delete it.'); };
  $('layerBin').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('layerBin').click(); } };
  $('undo').onclick = () => traverse('undo');
  $('redo').onclick = () => traverse('redo');
  $('graphAdd').onclick = openEffects;
  $('graphGallery').onclick = () => openFilterGallery();
  $('libraryBtn').onclick = openLibrary;
  $('graphProc').onclick = () => menu('New node graph',[...Object.keys(StudioProc.templates).map(k => [k,() => addProcGraph(k)]),['Empty graph',() => addProcGraph(null)]]);
  $('effectTool').onclick = openEffects;
  $('graphFit').onclick = graph.fit;
  /* Full screen: Fullscreen API where it exists, in-page immersive mode otherwise (iPhone). Document, tool, selection and zoom are untouched. */
  const appEl = document.querySelector('.app');
  function setImmersive(on) {
    appEl.classList.toggle('immersive',on);
    $('exitFullscreen').classList.toggle('hidden',!on);
    $('fullscreen').setAttribute('aria-pressed',String(on));
    requestAnimationFrame(layout);
  }
  async function toggleFullscreen(force) {
    const on = force ?? !appEl.classList.contains('immersive');
    setImmersive(on);
    const el = document.documentElement;
    try {
      if (on && el.requestFullscreen && !document.fullscreenElement) await el.requestFullscreen({navigationUI:'hide'});
      else if (!on && document.fullscreenElement) await document.exitFullscreen();
    } catch {}
  }
  document.addEventListener('fullscreenchange',() => { if (!document.fullscreenElement && appEl.classList.contains('immersive')) setImmersive(false); });
  $('viewPill').onclick = () => menu('View',[
    ['Fit to screen',fit],['Actual pixels (100%)',() => { const r = stage.getBoundingClientRect(); zoomAt(r.left+r.width/2,r.top+r.height/2,1/(window.devicePixelRatio || 1)); }],
    [zoomLocked ? 'Unlock zoom' : 'Lock zoom',() => $('zoomLock').click()],
    ...[['canvas','Canvas'],['split','Canvas and graph'],['graph','Graph']].map(([id,name]) => [(view === id ? '✓ ' : '')+name,() => setView(id)]),
    [(gridCfg.show ? '✓ ' : '')+'Grid',() => toggleGrid()],['Grid and snapping…',openGridSettings],['Artboards…',openArtboards],['Hide the controls',() => toggleFullscreen(true)]]);
  $('fullscreen').onclick = () => toggleFullscreen();
  $('exitFullscreen').onclick = () => toggleFullscreen(false);
  $('docname').onchange = e => {
    const name = e.target.value.trim() || 'Untitled 01';
    e.target.value = name;
    if (doc.name !== name) change(() => { doc.name = name; });
  };
  $('ratio').onchange = e => {
    const value = e.target.value;
    if (value === 'workspace') { e.target.value = doc.ratio; setDimensions('custom',workspaceSize()); }
    else if (value === 'custom') {
      e.target.value = doc.ratio;
      openLauncher('resize');
    } else setDimensions(value,sizes[value]);
  };

  /* panels (Layers, Inspector) are mounted, docked, tabbed and resized by workspace.js; layout state is app-level and never touches the document */
  /* touch: hold a tool and its options open above it. Keep the finger down and slide onto a shape or choice, then let go to pick it. */
  function holdTool(id,el,pointer) {
    if (id === 'add') { openAdd(); return true; }
    if (id === 'select' || id === 'direct') {
      const box = el.getBoundingClientRect();
      contextMenu.show(box.left,box.top,[['Select all',() => select(doc.layers.filter(l => shown(l) && !l.locked && !['background','crt','adjustment','group'].includes(l.type)).map(l => l.id))],
        ['Invert selection',invertSelection],...(selection.length ? [['Deselect',() => select([])]] : []),['Edit points',() => document.querySelector('#tools [data-tool=direct]').click()]]);
      peekMenu(box.left+box.width/2,box.top,pointer); $('studioContext').classList.add('near');
      return true;
    }
    if (!PALETTES[id] && !['shape','lasso','picker','marquee','wand'].includes(id)) return false;
    if (id !== 'shape') setTool(id);
    toolPalette(id,el);
    const pal = $('shapePalette'); if (!pal) return false;
    pal.classList.add('held');
    const over = e => { const b = document.elementFromPoint(e.clientX,e.clientY)?.closest('button'); return b && pal.contains(b) ? b : null; };
    let last = null;
    const move = e => { if (e.pointerId !== pointer) return; const b = over(e); if (b !== last) { last?.classList.remove('hot'); b?.classList.add('hot'); if (b) navigator.vibrate?.(4); last = b; } };
    const end = e => { if (e.pointerId !== pointer) return; for (const [n,f] of [['pointermove',move],['pointerup',end],['pointercancel',end]]) window.removeEventListener(n,f,true);
      last?.classList.remove('hot'); if (e.type === 'pointerup' && last) last.click(); };
    for (const [n,f] of [['pointermove',move],['pointerup',end],['pointercancel',end]]) window.addEventListener(n,f,true);
    return true;
  }
  StudioWorkspace.init({menu,notice,holdTool,contextMenu:(x,y,actions) => contextMenu.show(x,y,actions)});

  const toolstrip = $('tools');
  const extendedTools = [
    ['retouch','✚','Retouch pixels (J)'],
    ['lasso','⌁','Lasso selection (L)'],
    ['marquee','▭','Pixel marquee (M)'],
    ['wand','✦','Magic wand (W)'],
    ['eraser','⌫','Eraser (E)'],
    ['line','／','Line (U)'],
    ['gradient','◒','Gradient fill (G)'],
    ['picker','◉','Eyedropper (I)']
  ];
  for (const [name,glyph,title] of extendedTools) {
    if (all('[data-tool]').some(button => button.dataset.tool === name)) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tool';
    button.dataset.tool = name;
    button.textContent = glyph;
    button.title = title;
    button.setAttribute('aria-label',title.replace(/\s\([^)]*\)$/,''));
    toolstrip.insertBefore(button,toolstrip.querySelector(name === 'retouch' ? '[data-tool="pen"]' : '[data-tool="add"]'));
  }

  /* toolbar icons: one stroke family, drawn on a 24 grid (the eyedropper stays a circle of the active colour) */
  const toolIcons = {
    select:'<path d="M6 3.5 18.5 11l-5.6 1.4L10.2 18z"/>',
    direct:'<path d="M6 3.500 18.500 11l-5.600 1.400L10.200 18z" fill="none"/><rect x="15.500" y="15.500" width="5" height="5" rx="1" fill="currentColor" stroke="none"/>',
    brush:'<path d="M20 4 11.5 12.5"/><path d="M11.5 12.5c-2.6-.6-4.6 1-4.6 3.2 0 1.6-.9 2.5-2.9 3.3 4.4 1.4 8.600-.4 8.600-3.800"/>',
    pen:'<path d="M12 3.5 18 11.500 12 14.500 6 11.500z"/><path d="M12 14.500V21"/><circle cx="12" cy="10.500" r="1.200"/>',
    text:'<path d="M5.500 7V5h13v2M12 5v14M9 19h6"/>',
    shape:'<rect x="4" y="4.500" width="10" height="10" rx="1.800"/><circle cx="15" cy="15" r="5"/>',
    crop:'<path d="M7 3v14h14M3 7h14v14"/>',
    marquee:'<rect x="4.500" y="5.500" width="15" height="13" rx="1.500" stroke-dasharray="3 2.600"/>',
    wand:'<path d="M5 19 15 9"/><path d="M15.500 4v3M14 5.500h3M19.500 9.500v3M18 11h3M10 4.500v2M9 5.500h2"/>',
    lasso:'<path d="M12 4.500c4.700 0 8 1.800 8 4.500s-3.300 4.500-8 4.500S4 11.700 4 9s3.300-4.500 8-4.500z" stroke-dasharray="3 2.600"/><path d="M8.500 13.200c-1.100 2.200-.2 5 2.800 6.300"/>',
    retouch:'<rect x="2.500" y="8" width="19" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="M11 11h.01M13 13h.01M13 11h.01M11 13h.01"/>',
    eraser:'<path d="M3.500 15.500 13.500 5.500a2 2 0 0 1 2.800 0l3.200 3.200a2 2 0 0 1 0 2.800L11.500 19.500H6.500z"/><path d="M9 10l6 6M11.500 19.500H20"/>',
    line:'<path d="M5 19 19 5"/><circle cx="5" cy="19" r="1.400"/><circle cx="19" cy="5" r="1.400"/>',
    gradient:'<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>',
    picker:'<path d="M5 19.200 5.900 16l8.600-8.600 2.300 2.300-8.600 8.600z"/><path d="M14.200 6.800l2.400-2.400a1.900 1.900 0 0 1 2.700 0l.3.3a1.900 1.900 0 0 1 0 2.700l-2.400 2.400"/><path d="M7.500 14.500l2 2"/>',
    add:'<path d="M12 5v14M5 12h14"/>',
    effect:'<path d="M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0"/>'
  };
  for (const b of all('.toolstrip .tool')) {
    const name = b.dataset.tool || (b.id === 'effectTool' ? 'effect' : '');
    if (!toolIcons[name]) continue;
    b.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${toolIcons[name]}</svg>`;
  }

  /* Compact touch: keep drawing tools and the selection controls outside the artwork. Desktop keeps its saved dock edge. */
  { const tools = $('tools'), foot = document.querySelector('.stagefoot'), shell = document.querySelector('.app');
    const tray = action('',() => {
      const controls = [...tools.querySelectorAll('[data-tool]')];
      const labels = {select:'Select',direct:'Points',brush:'Brush',picker:'Pick colour',marquee:'Marquee',wand:'Wand',add:'Add…'};
      menu('Canvas tools',controls.map(b => {
        const name = b.dataset.tool;
        return [labels[name] || name[0].toUpperCase()+name.slice(1),() => {
          b.scrollIntoView({block:'nearest',inline:'center'});
          b.click();
        }];
      }));
      const grid = $('modalcontent');
      grid.classList.add('tool-grid');
      grid.append(Object.assign(action('Customize toolbar…',() => { $('modal').close(); StudioWorkspace.customizeTools(); }),{className:'softbtn tool-custom'}));
      controls.forEach((b,i) => {
        const icon = b.querySelector('svg')?.cloneNode(true);
        if (icon) grid.children[i].prepend(icon);
        grid.children[i].setAttribute('aria-pressed',String(b.dataset.tool === tool));
      });
    });
    tray.className = 'all-tools'; tray.textContent = 'Tools'; tray.setAttribute('aria-haspopup','dialog'); tray.setAttribute('aria-label','All tools');
    const add = action('＋ Add',openAdd);
    add.className = 'canvas-add'; add.type = 'button'; add.setAttribute('aria-label','Add to composition'); add.setAttribute('aria-haspopup','dialog');
    foot.prepend(tray); foot.append(add);
    const place = () => {
      const inFoot = dockCanvasTools.matches && !shell.classList.contains('immersive');
      if (inFoot && tools.parentElement !== foot) foot.insertBefore(tools,add);
      else if (!inFoot && tools.parentElement === foot) stage.append(tools);
      foot.classList.toggle('hastools',inFoot);
      stageFrame.classList.toggle('canvas-docked',inFoot);
    };
    dockCanvasTools.addEventListener('change',place);
    new MutationObserver(place).observe(shell,{attributes:true,attributeFilter:['class']});
    place(); }
  StudioWorkspace.toolbarReady();   /* the tool strip is complete: workspace.js can now place, reorder and hide its tools */

  const homeUrl = new URL('./hub.html',location.href).href;
  for (const brand of all('a.brand')) {
    brand.href = homeUrl;
    brand.addEventListener('click',e => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      location.assign(homeUrl);
    },true);
  }

  /* swipe a phone panel (Layers, Inspector, Adjust) down to put it away: from its header, or from anywhere in it once it is scrolled to the top */
  for (const id of ['left', 'right', 'adjTray']) {
    const el = $(id); if (!el) continue;
    let sy = 0, sx = 0, dy = 0, on = false, lock = false, t0 = 0;
    const scroller = t => { for (let n = t; n && n !== el; n = n.parentElement) if (n.scrollHeight > n.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return n; return el.scrollHeight > el.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(el).overflowY) ? el : null; };
    el.addEventListener('pointerdown', e => {
      if (!mobile.matches || sheet === 'canvas' || e.pointerType === 'mouse') return;
      if (e.target.closest('input,textarea,select,[contenteditable],canvas,[role=slider],input[type=range]')) return;
      if (id !== 'adjTray' && e.target.closest('.panehead,.pane-grab')) return;   /* the head and handle resize the panel (see the grab handle) */
      const sc = scroller(e.target); if (sc && sc.scrollTop > 2 && !e.target.closest('.panehead')) return;
      sy = e.clientY; sx = e.clientX; dy = 0; on = true; lock = false; t0 = performance.now();
    });
    el.addEventListener('pointermove', e => {
      if (el.querySelector('.drag-layer')) { on = false; el.style.transform = ''; el.style.opacity = ''; }   /* a picked-up layer owns the finger */
      if (!on) return;
      const mx = e.clientX - sx, my = e.clientY - sy;
      if (!lock) { if (Math.abs(my) < 8 && Math.abs(mx) < 8) return; if (Math.abs(mx) > Math.abs(my) || my < 0) { on = false; return; } lock = true; try { el.setPointerCapture(e.pointerId); } catch (_) {} }
      dy = Math.max(0, my); el.style.transition = 'none'; el.style.transform = `translateY(${dy}px)`; el.style.opacity = String(1 - Math.min(.5, dy / 600));
    });
    const end = () => {
      if (!on) return; on = false;
      const fast = dy / Math.max(1, performance.now() - t0) > .5;
      el.style.transition = ''; el.style.transform = ''; el.style.opacity = '';
      if (lock && (dy > 90 || (fast && dy > 30))) { try { hap && hap(); } catch (_) {} setSheet('canvas'); }
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }

  for (const b of all('[data-view]')) b.onclick = () => setView(b.dataset.view);
  for (const b of all('[data-rail]')) b.onclick = () => { rail = b.dataset.rail; renderLayers(); };
  for (const b of all('[data-mobile]')) b.onclick = () => setSheet(sheet === b.dataset.mobile ? 'canvas' : b.dataset.mobile);
  for (const b of [$('closeLayers'),$('closeInspector')]) b.onclick = () => {
    setSheet('canvas'); document.querySelector('[data-mobile="left"]').focus({preventScroll:true});
  };
  for (const b of all('[data-tool]')) b.onclick = () => {
    const next = b.dataset.tool;
    if (next === 'add') openAdd();
    else if (next === 'shape') { if ($('shapePalette')?._tool === 'shape') closeShapePalette(false); else shapePicker(); }
    else if (next === 'pen' && tool === 'pen' && pen.length >= 2) penFinish();
    else {
      const wasOpen = $('shapePalette')?._tool === next, repeated = next === tool;
      closeShapePalette(false);
      setTool(next);
      if (repeated && DRAW_TOOLS.includes(next)) { hudHidden = !hudHidden; hudKey = ''; syncHud(); }
      else if (!wasOpen && !DRAW_TOOLS.includes(next) && next !== 'retouch' && !(mobile.matches && ['marquee','wand'].includes(next)) && (PALETTES[next] || next === 'lasso' || next === 'picker')) toolPalette(next);
      if (next === 'marquee') notice('Drag to select pixels. Shift adds, Alt subtracts.'); else if (next === 'wand') notice('Tap a colour to select what matches it.');
      if (next === 'pen') notice('Tap points or drag handles. Enter or tap Pen to finish.');
      if (next === 'crop') notice('Select an image, then drag the area to keep.');
    }
  };

  let opacityBefore = null;
  $('opacity').oninput = e => {
    const l = selected()[0];
    if (!l) return;
    opacityBefore ??= capture();
    l.opacity = e.target.valueAsNumber;
    $('opacityLabel').textContent = l.opacity+'%';
    schedule();
  };
  $('opacity').onchange = () => {
    const before = opacityBefore;
    opacityBefore = null;
    if (before) finish(before);
  };
  $('blend').onchange = e => { const l = selected()[0]; if (!l || l.locked) return; const v = e.target.value; if (StudioBlend.ids.has(v) && l.blend !== v) change(() => { l.blend = v; }); };
  $('resetTransform').onclick = () => {
    const layers = selected();
    if (layers.some(l => l.x || l.y || l.rotation || l.scale !== 100)) {
      change(() => layers.forEach(l => Object.assign(l,{x:0,y:0,rotation:0,scale:100})));
    }
  };

  let nudgeBefore = null;
  function finishNudge() {
    if (!nudgeBefore) return;
    const before = nudgeBefore;
    nudgeBefore = null;
    finish(before);
  }
  const arrows = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  document.addEventListener('keydown',e => {
    // Native dialogs own keyboard input, including Motion/Media dialogs.
    // Never let a shortcut mutate the hidden workspace behind a modal.
    if (document.querySelector('dialog[open]') || e.defaultPrevented || e.target.matches('input,textarea,select,[contenteditable=true]') || e.target.isContentEditable) return;
    if (gesture?.kind === 'picker' && /^Arrow/.test(e.key)) {
      e.preventDefault(); const st = (e.shiftKey ? 5 : 1)/Math.max(1,canvas.width/dims()[0]), d = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      gesture.p = {x:gesture.p.x+d[0]*st,y:gesture.p.y+d[1]*st}; updateLoupe(gesture); return;
    }
    if (gesture && e.key !== 'Escape') return;
    const key = e.key.toLowerCase(), modifier = e.ctrlKey || e.metaKey;
    if (modifier && e.shiftKey && key === 'i' && (view === 'canvas' || view === 'split')) { e.preventDefault(); invertSelection(); return; }
    if (modifier && key === 'd') { e.preventDefault(); select([]); if (psel) setPsel(null); return; }
    if (modifier && key === '0') { e.preventDefault(); (view === 'graph' ? graph.fit : fit)(); return; }
    if (modifier && e.altKey && e.code === 'KeyF') { e.preventDefault(); const d = recentEffects[0] && effects.get(recentEffects[0]); if (d) addLiveEffect(activeLayer(),d); else notice('No filter used yet. Pick one from the Filter menu.'); return; }
    if (modifier && e.shiftKey && key === 'l') { e.preventDefault(); openLibrary(); return; }
    if (modifier && ['z','y','s','o','a','j','g'].includes(key)) {
      e.preventDefault();
      finishNudge();
      if (key === 'z') traverse(e.shiftKey ? 'redo' : 'undo');
      if (key === 'y') traverse('redo');
      if (key === 's') save();
      if (key === 'o') replaceDocument(() => $('openFile').click());
      if (key === 'a' && view !== 'graph') select(doc.layers.filter(l => l.visible).map(l => l.id));
      if (key === 'j' && view === 'canvas') duplicateLayers();
      if (key === 'g' && view === 'canvas') { e.preventDefault(); e.shiftKey ? ungroupLayers() : groupLayers(); }
      return;
    }
    if (modifier) return;
    if (e.key === '?') { e.preventDefault(); openShortcuts(); return; }
    if (e.key === '/' && view !== 'graph') { e.preventDefault(); pro?.finder(); return; }
    if (e.key === "'") { e.preventDefault(); toggleGrid(); return; }
    if (e.key === '"') { e.preventDefault(); toggleGridSnap(); return; }
    if (e.code === 'Space' && !e.target.closest('button')) {
      e.preventDefault();
      space = true;
      stage.dataset.pan = 'true';
      return;
    }
    if (key === 'escape') {
      if (gesture) endGesture(true);
      else if (pen.length) { pen = []; hover = null; drawOverlay(); }
      else if (sheet !== 'canvas') setSheet('canvas');
      else if (graph.selection && view !== 'canvas') { graph.clear(); syncInspector(); }
      else if (tool !== 'select') setTool('select');
      else select([]);
    } else if (key === 'enter' && tool === 'pen' && pen.length && !e.target.closest('button')) penFinish();
    else if (key === 'f' && e.shiftKey) openFilterGallery();
    else if (key === 'f') toggleFullscreen();
    else if (key === 'escape' && appEl.classList.contains('immersive')) toggleFullscreen(false);
    else if (key === '0') (view === 'graph' ? graph.fit : fit)();
    else if (key === 'delete' || key === 'backspace') {
      e.preventDefault();
      if (view !== 'canvas' && graph.selection) graph.remove();
      else if (view !== 'graph' && !deleteAnchor()) remove();
    } else if (arrows[e.key] && view !== 'graph' && view !== 'spatial' && !graph.selection && selection.length) {
      e.preventDefault();
      const layers = selected().filter(l => !l.locked);
      if (!layers.length) return;
      nudgeBefore ??= capture();
      const delta = e.shiftKey ? 10 : 1, [x,y] = arrows[e.key];
      for (const l of layers) { l.x += x*delta; l.y += y*delta; }
      syncInspector();
      schedule();
    } else if (view !== 'graph') {
      const shortcut = {a:'direct',v:'select',l:'lasso',b:'brush',e:'eraser',p:'pen',t:'text',r:'shape',c:'crop',g:'gradient',i:'picker',u:'line',m:'marquee',w:'wand',j:'retouch'}[key];
      if (shortcut) setTool(shortcut);
    }
  });
  document.addEventListener('keyup',e => {
    if (arrows[e.key]) finishNudge();
    if (e.code === 'Space') { space = false; delete stage.dataset.pan; }
  });
  window.addEventListener('blur',() => {
    finishNudge();
    space = false;
    delete stage.dataset.pan;
  });
  window.addEventListener('pagehide',e => { if (!e.persisted) gpu?.dispose(); });
  window.addEventListener('beforeunload',e => {
    if (!dirty) return;
    e.preventDefault();
    e.returnValue = true;
  });
  function expandVector(l) {
    if (l.opacity !== 100 || l.blend !== 'source-over' || l.chain?.nodes.some(node => node.type === 'effect')) {
      notice('Set opacity to 100%, use Normal blend, and remove layer effects before expanding.');
      return;
    }
    const {definition,chain,...base} = l;
    const paths = vector.generateGeometry(definition).reverse().map(({dash,strokeOpacity,...path},i) =>
      layer('path',{...base,...path,id:StudioDocument.id(),type:'path',fill:null,name:`${l.name} · Path ${i+1}`}));
    if (!paths.length) { notice('This generator has no paths to expand.'); return; }
    change(() => {
      doc.layers.splice(doc.layers.indexOf(l),1,...paths);
      selection = paths.map(path => path.id);
    });
    notice('Vector expanded into editable paths.');
  }

  function rasterizeVector(l) {
    try {
      const {definition,...base} = l;
      const image = layer('image',{...base,...R.vectorImage(l),type:'image'});
      change(() => { doc.layers[doc.layers.indexOf(l)] = image; });
      notice('Vector rasterized.');
    } catch (error) { notice(error.message); }
  }

  function editVectorInLab(l) {
    try {
      finishTextEdit();
      for (const [ticket,pending] of vectorEdits) {
        if (pending.tab.closed) vectorEdits.delete(ticket);
        else if (pending.layerId === l.id) { pending.tab.focus(); return; }
      }
      const {ticket,tab,ready} = vectorHandoff.openVectorTab('lab.html',l.definition,true);
      vectorEdits.set(ticket,{tab,layerId:l.id,epoch:projectEpoch,base:JSON.stringify(l.definition)});
      ready.catch(error => {
        vectorEdits.delete(ticket);
        notice(error.message);
      });
    } catch (error) { notice(error.message); }
  }

  window.addEventListener('message',event => {
    const {type,ticket,definition} = event.data ?? {};
    if (event.origin !== location.origin || type !== 'n0ise-vector-return') return;
    const pending = vectorEdits.get(ticket);
    if (!pending || event.source !== pending.tab) return;
    const reply = error => event.source.postMessage({type:'n0ise-vector-ack',ticket,error},location.origin);
    try {
      if (gesture || textEdit || launcher.open || $('modal').open) throw Error('Finish the active edit in Studio, then try again.');
      const target = pending.epoch === projectEpoch && doc.layers.find(l => l.id === pending.layerId);
      if (!target || target.type !== 'procedure' || JSON.stringify(target.definition) !== pending.base) {
        throw Error('The original layer changed in Studio. Save the vector project to keep your edits.');
      }
      if (target.locked) throw Error('Unlock the original layer in Studio, then try again.');
      const next = vector.validateDefinition(definition);
      if (next.id !== target.definition.id) throw Error('The generator ID does not match the Studio layer.');
      if (JSON.stringify(next) !== pending.base) change(() => { target.definition = next; });
      vectorEdits.delete(ticket);
      reply();
      notice('Procedural vector updated.');
    } catch (error) { reply(error.message); }
  });

  async function openLabVector(ticket) {
    const {definition,dimensions} = await vectorHandoff.takeVectorProject(ticket,'lab-vector');
    const {size,scale,offset:[x,y]} = vector.vectorOutputLayout(vector.generateGeometry(definition),dimensions);
    if (!validSize(size)) throw Error(`Lab’s ${size.join(' × ')} frame is outside Studio’s canvas limits. Use 64–8192 px per side and at most 16,777,216 pixels, or download the exact SVG in Lab.`);
    const next = create('custom',false,size);
    next.name = vector.GENERATORS[definition.generator].name;
    next.layers = [layer('procedure',{name:next.name,definition,x,y,scale:scale*100})];
    useDocument(next);
    select([next.layers[0].id]);
    dirty = true;
    notice('Vector opened. Edit its generator in Lab.');
  }

  /* Back goes up one level: the tool you came from, with the work you sent still there */
  function backLink(label,href) {
    if ($('backLink')) return;
    const a = document.createElement('a'); a.id = 'backLink'; a.className = 'backlink'; a.href = href;
    a.setAttribute('aria-label','Back to '+label); a.innerHTML = '<span aria-hidden="true">‹</span> '+label;
    $('docname').before(a);
  }
  async function openFrom3d() {
    const handoff = await import('../src/handoff.js');
    const record = await handoff.take('mesh3d');
    if (record?.meta?.from !== '3d' || !record.blob) throw Error('No model arrived from 3D. Send it again from the 3D page.');
    let asset;
    try { asset = JSON.parse(await record.blob.text()); } catch { throw Error('The model from 3D could not be read.'); }
    const probe = StudioDocument.normalize({format:'n0ise-studio',version:2,ratio:'square',layers:[{id:'probe',type:'scene',asset,link:record.meta.link}]},vector.validateDefinition);
    const next = create('custom',false,[1080,1350]);
    const name = (asset.source?.name || 'Model').slice(0,60);
    next.name = name;
    /* top of the list is the front: the model sits over a line of editable type, which can be moved, warped or put in front */
    const model = layer('scene',{name,asset:probe.layers[0].asset,chain:StudioGraph.create('scene'),y:60});
    if (probe.layers[0].link) model.link = probe.layers[0].link;
    /* a layout, not one word: a big arced headline behind the model, a line that wraps under it in front, and a small caption. All three are live text. */
    const word = name.toUpperCase().slice(0,24);
    const behind = layer('text',{name:'Type behind',text:word,font:'sans-serif',fontWeight:800,fontSize:300,fill:'#e9e5db',x:0,y:-150,warp:{style:'arc',bend:28}});
    const front = layer('text',{name:'Type in front',text:word+' · '+word,font:'sans-serif',fontWeight:600,fontSize:64,fill:'#e9e5db',x:0,y:330,warp:{style:'arch',bend:-35}});
    const note = layer('text',{name:'Caption',text:asset.source?.posed ? 'Posed from the 3D scene' : 'Made in n0ise 3D',font:'sans-serif',fontWeight:400,fontSize:34,fill:'#a5a29b',x:0,y:560});
    next.layers = [front,model,behind,note];
    useDocument(next);
    select([model.id]);
    dirty = true;
    notice((asset.source?.reducedFrom ? 'Reduced from '+asset.source.reducedFrom.toLocaleString()+' triangles. ' : '')+'Model opened from 3D. Its camera is on the layer; the 3D scene is unchanged.');
  }

  async function openLabStill(from = 'lab') {
    const handoff = await import('../src/handoff.js');
    const record = await handoff.take();
    if (record?.meta?.from !== from || record.blob?.type !== 'image/png') throw Error('No picture was available.');
    const src = await readData(record.blob);
    const image = await R.image(src).ready;
    const w=image.naturalWidth,h=image.naturalHeight;
    const size=aspectCanvasSize(w,h);
    // Keep exact source pixels in the editable layer, even when Studio's document
    // bounds require a different size. A uniform fit also handles extreme ratios
    // that cannot be represented exactly within the artboard limits.
    const scale=Math.min(size[0]/w,size[1]/h);
    const next = create('custom',false,size);
    const title = from === 'effects' ? 'From Effects' : 'Lab still';
    next.name = title;
    next.layers = [layer('image',{name:title,src,width:w*scale,height:h*scale})];
    useDocument(next);
    select([next.layers[0].id]);
    dirty = true;
    if (from === 'effects') { notice('Your picture is a layer now. Add type, shapes or more pictures.'); return; }
    notice(size[0]===w&&size[1]===h?'Lab still opened as one image layer. p5 source and animation are not included.':'Lab still fitted without stretching; original image pixels preserved. p5 source and animation are not included.');
  }

  /* a narrow window for the browser tests (tools/assetlink-proof.cjs): read and open a project and edit a layer through the same undo stack the UI uses */
  window.__studioDoc = {get doc() { return doc; },redraw: schedule,serialize: () => JSON.stringify(doc),open: json => useDocument(normalize(JSON.parse(json))),select: id => { selection = [id]; contextKey = ''; sync(); },
    patch: (id,fn) => change(() => fn(doc.layers.find(l => l.id === id))),refreshLinks,get linkStatus() { return Object.fromEntries(assetLinks.status); }};
  setTool('select');
  setSheet('canvas');
  setView('canvas');
  sync();
  const url = new URL(location.href);
  const vectorImport = url.searchParams.get('vectorImport');
  if (vectorImport) {
    url.searchParams.delete('vectorImport');
    window.history.replaceState(null,'',url.href);
    try { await openLabVector(vectorImport); }
    catch (error) {
      openLauncher();
      $('launchStatus').textContent = error.message;
    }
  } else if (location.hash === '#from=effects') {
    window.history.replaceState(null,'',location.pathname+location.search);
    backLink('Effects','effects.html');
    try { await openLabStill('effects'); }
    catch {
      openLauncher();
      $('launchStatus').textContent = 'The picture from Effects could not be opened. Export a PNG there and open it here.';
    }
  } else if (location.hash === '#from=lab') {
    window.history.replaceState(null,'',location.pathname+location.search);
    backLink('Lab','lab.html');
    try { await openLabStill(); }
    catch {
      openLauncher();
      $('launchStatus').textContent = 'No Lab still could be opened. You can upload a PNG instead.';
    }
  } else if (location.hash === '#from=3d' || location.hash === '#from=3d-animate') {
    const animate = location.hash.endsWith('animate');
    window.history.replaceState(null,'',location.pathname+location.search);
    backLink('3D','3d.html#back');
    try { await openFrom3d(); if (animate) { const [l] = selected(); if (l) change(() => StudioAnim.turn(l,doc)); (async () => { for (let i = 0; i < 100 && !(window.n0iseMotion && window.n0iseMotionUI && window.n0iseMotionPanel); i++) await new Promise(r => setTimeout(r,50)); window.n0iseMotionPanel?.show('keys'); notice('Set to go round once. Press play, or move the playhead and change Orbit, Tilt or Camera zoom.'); })(); } }
    catch (error) {
      openLauncher();
      $('launchStatus').textContent = error.message;
    }
  } else if (location.hash.startsWith('#draft=')) {
    const q = new URLSearchParams(location.hash.slice(1));
    window.history.replaceState(null,'',location.pathname+location.search);   /* the link's token does not stay in the address bar or history */
    try { await openDraft(q.get('draft'),q.get('api')); }
    catch (error) { openLauncher(); $('launchStatus').textContent = error.message; }
  } else if (location.hash.startsWith('#project=')) {
    const data = location.hash.slice(9);
    window.history.replaceState(null,'',location.pathname+location.search);
    try { await openProjectFragment(data); }
    catch (error) { openLauncher(); $('launchStatus').textContent = error.message; }
  } else if (location.hash.startsWith('#library=')) {
    const id = decodeURIComponent(location.hash.slice(9));
    window.history.replaceState(null,'',location.pathname+location.search);
    backLink('Library','library.html');
    openLauncher(); launchProject(false);
    await window.n0Library?.ready;
    const it = await window.n0Library?.get(id);
    if (it) { await placeFromLibrary(it); if (it.kind === 'image' && doc.layers.length > 1) doc.name = it.name; }
    else notice('That Library item was not found. It may have been deleted.');
  } else if (location.hash === '#graph') {
    window.history.replaceState(null,'',location.pathname+location.search);
    window.__wantGraph = true;
    openLauncher();
    launchProject(true);
  } else if (location.hash === '#signal') {
    window.history.replaceState(null,'',location.pathname+location.search);
    try {
      const {w,h,rings} = JSON.parse(sessionStorage.getItem('n0ise.signal'));
      const k = 1920/Math.max(w,h);
      const next = create('custom',false,[Math.round(w*k),Math.round(h*k)]);
      next.name = 'Signal study';
      const disc = (radius,fill) => {
        const d = Math.min(w,h)*.92*k*radius;
        return layer('shape',{name:'Centre',shape:'ellipse',width:d,height:d,fill,strokeWidth:0});
      };
      next.layers = [disc(.073,'#ffffff'),disc(.136,'#141414'),
        ...rings.map((ring,i) => layer('path',{name:'Ring '+(i+1),closed:true,fill:null,
          stroke:i%5 ? '#282828' : '#101010',strokeWidth:k*(i%5 ? .88 : 1.45),
          points:ring.map(([x,y]) => [x*k,y*k,0,0])})),
        layer('background',{name:'Paper',fill:'#e4e2d8',locked:true})];
      useDocument(next);
      sessionStorage.removeItem('n0ise.signal');
    } catch { openLauncher(); }
  } else { await window.n0iseBoot?.ready(); openLauncher(); }
  window.n0iseBoot?.done();

  /* n0body: the live window in the inspector header; it listens to the editor through n0react() only */
  const mountCompanion = () => {
    try { n0body = StudioN0body.mount({slot:$('n0bodySlot'),head:$('n0bodyHead')}); }
    catch (error) { console.warn('n0body is unavailable on this device',error); $('n0bodySlot').hidden = true; }
  };
  if (dockCanvasTools.matches && launcher.open) launcher.addEventListener('close',() => setTimeout(mountCompanion,0),{once:true});
  else mountCompanion();
  window.addEventListener('n0ise-motion',e => n0react(e.detail?.playing ? 'motion' : 'motion-stop'));
  /* read-only view of the editor for tests and the n0body companion */
  window.n0iseStudio = {
    get tool() { return tool; }, get selection() { return [...selection]; }, get inspectorBuilds() { return inspectorBuilds; },
    get layers() { return doc.layers.map(l => ({id:l.id,type:l.type,name:l.name})); },
    get n0body() { return n0body; },
    select(ids) { select(ids); },
    layer(id) { const l = doc.layers.find(x => x.id === id); return l ? JSON.parse(JSON.stringify(l)) : null; },
    proc(id) { const st = R.procStatus(id || doc.layers.find(x => x.type === 'procgraph')?.id); return st ? {size:st.size,mode:st.mode,errors:[...st.errors.values()],warnings:st.warnings} : null; },
    get dims() { return dims(); }, get lastExport() { return lastExport; },
    /* programmatic open/export, used by the design server (headless preview) and tests: same import path as File > Open */
    /* the tool registry (registry.js): the same machine-readable commands the plugin uses; run() edits a copy and replaces the open project */
    tools() { return StudioRegistry.describe(); },
    /* pixel brushes for agents: await n0iseStudio.retouch('photo',{tool:'remove',points:[[540,400]],size:120}) */
    retouch(layer,options) { return retouch.apply(layer,options); },
    async exec(commands,assets) { const r = StudioRegistry.run(JSON.parse(JSON.stringify(doc)),commands,{assets}); await this.open(r.project); return {results:r.results,changed:r.changed,layers:this.layers}; },
    async open(project) { const next = normalize(project); await R.prepare(next); await loadFonts(next); useDocument(next); await loadFonts(next); return true; },
    /* any format, any size: await n0iseStudio.picture({type:'webp',scale:2,quality:85,what:'canvas'|'selection',back:true}) */
    picture(options) { return pro.exportBlob({type:'png',scale:1,quality:90,what:'canvas',back:true,...options}); },
    async png() { await loadFonts(doc); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const blob = await exportPNG(); return await readData(blob); },
    project() { return JSON.parse(JSON.stringify(doc)); },
    /* layout checks for assistants: text that leaves the canvas, sits tight to an edge, or is mostly hidden by layers above it */
    async audit() {
      await loadFonts(doc);
      const [W,H] = dims(), warn = [], m = document.createElement('canvas').getContext('2d'), layers = doc.layers.slice().reverse();   /* bottom to top */
      for (let i = 0; i < layers.length; i++) {
        const l = layers[i]; if (l.type !== 'text' || l.visible === false) continue;
        const sc = (l.scale || 100)/100, fs = l.fontSize*sc; m.font = `${l.fontWeight || 400} ${fs}px "${l.font}"`;
        const lines = String(l.text).split('\n'), w = Math.max(...lines.map(t => m.measureText(t).width)), h = lines.length*fs*1.16;
        const cx = W/2+l.x, cy = H/2+l.y, box = {x0:cx-w/2,y0:cy-h/2,x1:cx+w/2,y1:cy+h/2}, name = `${l.id} ("${String(l.text).slice(0,24)}")`;
        const over = Math.max(-box.x0,-box.y0,box.x1-W,box.y1-H);
        if (over > fs*.15 && !l.rotation) warn.push({code:'text_outside',layer:l.id,message:`Text ${name} runs ${Math.round(over)}px past the canvas edge. Shrink fontSize or move it inward.`});
        else if (Math.min(box.x0,box.y0,W-box.x1,H-box.y1) < Math.min(W,H)*.03 && !l.rotation) warn.push({code:'text_tight',layer:l.id,message:`Text ${name} sits within 3% of the canvas edge. Leave a margin.`});
        const above = layers.slice(i+1).filter(x => x.visible !== false && !['adjustment','background'].includes(x.type));
        if (above.length) {
          const sw = 160, sh = Math.max(1,Math.round(160*H/W)), cv = document.createElement('canvas'); cv.width = sw; cv.height = sh;
          R.draw(cv,{...doc,layers:above.slice().reverse()},null,sw/W,true);
          const d = cv.getContext('2d').getImageData(0,0,sw,sh).data, x0 = Math.max(0,Math.floor(box.x0*sw/W)), x1 = Math.min(sw,Math.ceil(box.x1*sw/W)), y0 = Math.max(0,Math.floor(box.y0*sh/H)), y1 = Math.min(sh,Math.ceil(box.y1*sh/H));
          let a = 0, n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { a += d[(y*sw+x)*4+3]; n++; }
          if (n && a/n/255 > .35) warn.push({code:'text_covered',layer:l.id,message:`Text ${name} is ${Math.round(a/n/255*100)}% covered by layers above it. Move it up the stack or reposition.`});
        }
      }
      return warn;
    }
  };

  /* the Motion timeline (motion.js) works on this document through this small bridge */
  window.n0iseMotion = {
    R, canvas,
    get doc() { return doc; },
    get selection() { return selection; },
    sheet:setSheet, mobile, effectDef:id => effects.get(id),
    setTime(t,now) { doc.time = Math.max(0,t); StudioAnim.applyAll(doc); if (now) { if (frame) { cancelAnimationFrame(frame); frame = 0; } if (view !== 'spatial') renderComposition(); } else schedule(); },
    schedule, change, select, notice, dims,
    menu:(x,y,actions) => contextMenu.show(x,y,actions),
    capture, finish,
    add(layers,extra) { change(() => { extra?.(); insert(layers); }); },
    remove() { $('removeLayer').click(); },
    holdScale(v) { forceScale = v; if (!v) schedule(); },
    // The movie surface is separate from the editor canvas; no viewport zoom,
    // CSS layout, display refresh rate or timeline playback clock sets its size.
    movieFrame(surface,source,t,videos) {
      R.setExact(true);
      try {
        const warnings = R.drawMovie(surface,StudioAnim.bake(source,t),gpu,videos);
        if (warnings.length) throw Error(warnings[0]);
      } finally { R.setExact(false); }
    }
  };
  R.media.onFrame = () => schedule();
})().catch(error => {
  console.error(error);
  document.dispatchEvent(new Event('studio-startup-error'));
});
