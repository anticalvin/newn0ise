import {GENERATORS,STYLE_CONTROLS,createDefinition,parseDefinition,
  applyVectorPatch,createVectorVariation,generateGeometry,geometryMarkup,exportVectorSVG,viewBox} from './vector-generator.js';
import {openVectorTab,returnVector,takeVector} from './vector-handoff.js';
import {createVectorAPI,connectVectorBridge} from './vector-api.js';
import {normalize as normCanvas,dimsFor,frameViewBox,mountCanvasControls} from './lab-canvas.js';
import {MAX_VECTOR_PROJECT_LENGTH,readVectorProject,writeVectorProject} from './lab-vector-project.js';

const STORAGE = 'n0ise-lab-vector-v1';
const $ = id => document.getElementById(id);
const svgNS = 'http://www.w3.org/2000/svg';
const json = value => JSON.stringify(value,null,2);
const presets = [
  ['Displaced rings','concentric',{count:22,eccentricity:.82,offset:58,offsetY:-33}],
  ['Moiré lens','interference',{count:30,separation:85,mask:'overlap',drift:.29}],
  ['Interrupted orbit','concentric',{count:27,gap:103,twist:9}],
  ['Nested grid','architecture',{rows:2,columns:3,count:10,sides:6}],
  ['Rotating frames','transform',{count:31,scale:.963,twist:8,copies:1}],
  ['Gear dance','spiro',{ring:105,wheel:63,pen:1.1,count:3,shrink:.7}],
  ['Silk knot','lissajous',{a:5,b:4,count:24,drift:3,decay:.985}],
  ['Sunflower','phyllotaxis',{count:520,spread:7.2,dot:3,growth:1.1}],
  ['Petal storm','phyllotaxis',{shape:'petal',count:260,spread:10,dot:5}],
  ['Wind map','flow',{count:200,steps:36,turbulence:1.6,start:'grid'}],
  ['Four point spark','marks',{motif:'spark',count:3},{stroke:5}],
  ['Watchful eye','marks',{motif:'eye',count:3,step:.26},{stroke:6}],
  ['Mountain mark','marks',{motif:'mountain',count:4},{stroke:5}],
  ['Leaf wreath','marks',{motif:'leaf',copies:8,offset:86,count:3},{stroke:2}],
  ['Water flower','marks',{motif:'drop',copies:8,offset:80,count:2},{stroke:2.4}],
  ['Shield crest','marks',{motif:'shield',count:4},{stroke:5}],
  ['Flower of life','sacred',{},{stroke:1.8}],
  ['Metatron','sacred',{figure:'metatron'},{stroke:1.4}],
  ['Clock train','gears',{},{stroke:2}],
  ['Banknote seal','guilloche',{count:36,lobes:18,weave:120},{stroke:.7}],
  ['Dry riverbed','voronoi',{count:60},{stroke:2}],
  ['Pebble rings','voronoi',{count:24,nest:4,frame:'square'},{stroke:1.6}],
  ['Garden maze','labyrinth',{},{stroke:3}],
  ['City block','blocks',{},{stroke:1.4}],
  ['Circuit board','circuit',{},{stroke:2}],
  ['Pelagic Atlas','contour',{count:59,open:.18,warp:.78,lobe:4,drift:68,spread:1.14,fold:.37},
    {color:'#e4e1cd',stroke:.8,progress:.25,rotation:-18,twoInk:true,inkColor:'#ff8969',inkEvery:7,inkWeight:1.55}],
  ['Pulsar','ridges',{count:60,amplitude:95,width:70}],
  ['Maze','truchet',{style:'diagonals',count:18}],
  ['Woven arcs','truchet',{count:14,style:'arcs'}],
  ['Seven petals','rose',{n:7,d:3,count:12,twist:4}],
  ['Interference lines','moire',{count:90,angle:3.2}],
  ['Bent moiré','moire',{count:70,angle:7,bend:38,mask:'square'}]
];
/* 300 logo marks: 25 per motif, from one seeded walk so the set is the same on every device */
const LOGO_MOTIFS = GENERATORS.logo.parameters.motif.options;
const LOGO_NAMES = {orbit:'Orbit',petals:'Bloom',stack:'Stack',monogram:'Glyph',knot:'Knot',burst:'Burst',frames:'Frame',chevron:'Chevron',wave:'Wave',dots:'Dot',hex:'Hive',link:'Link'};
const LOGOS = (() => {
  let s = 90210;
  const r = () => { s = (s+0x6d2b79f5)|0; let t = Math.imul(s^s>>>15,s|1); t ^= t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; };
  const range = {orbit:[2,9],petals:[3,12],stack:[3,9],monogram:[2,5],knot:[2,9],burst:[4,16],frames:[2,8],chevron:[2,6],wave:[3,10],dots:[5,16],hex:[1,4],link:[3,9]};
  return LOGO_MOTIFS.flatMap(motif => Array.from({length:25},(_,i) => {
    const [lo,hi] = range[motif];
    return {motif,name:`${LOGO_NAMES[motif]} ${String(i+1).padStart(2,'0')}`,patch:{seed:Math.floor(r()*1e6),
      parameters:{motif,count:lo+Math.floor(r()*(hi-lo+1)),gap:Math.round(r()*100)/100,twist:r() < .4 ? Math.round((r()-.5)*60) : 0,variant:Math.floor(r()*10),size:300},
      style:{stroke:Math.round((1.5+r()*7)*10)/10,progress:r() < .3 ? Math.round((r()-.3)*100)/100 : 0}}};
  }));
})();
let logoMotif = LOGO_MOTIFS[0];
function button(label, action, className = 'pill') {
  const control = document.createElement('button');
  control.type = 'button';
  control.textContent = label;
  control.className = className;
  control.onclick = action;
  return control;
}

function download(name, contents, type) {
  const url = URL.createObjectURL(new Blob([contents],{type}));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),30000);
}

export function mountVectorLab({editor,applyPause}) {
  const lab = $('lab'), preview = $('vector-preview').querySelector('svg'), code = $('code');
  const search = new URLSearchParams(location.search);
  let ticket = search.get('vectorEdit'), loading = !!ticket, active = false;
  let definition = createDefinition(), cleanSource, raf, geometry, rendered;
  let p5Source = lab.dataset.src !== 'off', vectorSource = false, p5Draft = '', vectorDraft = null;
  let proposal = null, sending = false, drawer = null, varOpen = () => {};
  const past = [], future = [], fields = new Map();
  const sketchNodes = [$('preview'),$('pause'),$('status').parentElement,$('run').closest('.lab-meta'),
    $('lab-actions'),$('lab-params').closest('.lab-drawers'),$('editor').querySelector('.editor-title')];
  const vectorNodes = ['vector-preview','vector-status-line','vector-meta','vector-actions',
    'vector-drawers','vector-source-tools'].map($);
  try {
    if (ticket) {
      const saved = sessionStorage.getItem(STORAGE+':'+ticket);
      if (saved) {
        definition = parseDefinition(saved);
        loading = false;
      }
    } else {
      const saved = localStorage.getItem(STORAGE);
      if (saved) definition = parseDefinition(saved);
    }
  } catch {}
  cleanSource = json(definition);
  /* the vector canvas size: the preview frame, the viewBox and the exported SVG all follow it */
  let frame = {ratio:'code',w:1000,h:1000,flip:false};
  try { frame = normCanvas(JSON.parse(localStorage.getItem('n0ise-lab-vector-frame') || 'null')); } catch {}
  const frameBox = base => { const d = dimsFor(frame); return d ? frameViewBox(base,d.w,d.h) : base; };
  const stage = $('vector-preview').parentElement, frameEl = $('vector-preview');
  function fitFrame() {
    const box = preview.viewBox.baseVal, aw = stage.clientWidth, ah = stage.clientHeight;
    if (!box || !box.width || !box.height || !aw || !ah) return;
    const ar = box.width/box.height; let w = aw, h = w/ar; if (h > ah) { h = ah; w = h*ar; }
    frameEl.style.width = Math.floor(w)+'px'; frameEl.style.height = Math.floor(h)+'px';
  }
  new ResizeObserver(fitFrame).observe(stage);
  function storeFrame(value) {
    frame = value;
    try { localStorage.setItem('n0ise-lab-vector-frame',JSON.stringify(value)); } catch {}
    rendered = undefined;
  }
  const frameControls = mountCanvasControls($('vector-size-host'),{get:() => frame,set:storeFrame,onChange:render});
  const status = text => { $('vector-status').textContent = text; };
  const error = text => { $('vector-error').textContent = text; };
  const readSource = () => editor ? editor.get() : code.value;
  function writeSource(value) {
    if (editor) editor.set(value,{addToHistory:false});
    else code.value = value;
  }
  const canReplaceSource = () => readSource() === cleanSource;
  const refreshSource = force => {
    if (force || canReplaceSource()) writeSource(json(definition));
    cleanSource = json(definition);
  };
  function sourceVisibility(on) {
    lab.dataset.src = on ? 'on' : 'off';
    $('src-toggle').setAttribute('aria-pressed',String(on));
  }
  function showDrawer(name) {
    drawer = name;
    if (name === 'variations') varOpen();
    for (const control of $('vector-actions').querySelectorAll('button')) {
      const on = name === control.dataset.vectorDrawer;
      control.setAttribute('aria-expanded',String(on));
      $(control.getAttribute('aria-controls')).hidden = !on;
    }
  }
  function switchMode(on) {
    if (active === on) return;
    active = on;
    if (on) p5Source = lab.dataset.src !== 'off';
    else vectorSource = lab.dataset.src !== 'off';
    lab.dataset.mode = on ? 'vector' : 'sketch';
    $('lab-project-kind').textContent = on ? 'Vector' : 'Sketch';
    sourceVisibility(on ? vectorSource : p5Source);
    sketchNodes.forEach(node => { node.hidden = on; });
    vectorNodes.forEach(node => { node.hidden = !on; });
    $('modeVector').setAttribute('aria-pressed',String(on));
    $('modeSketch').setAttribute('aria-pressed',String(!on));
    if (editor) editor.showDefinition(on,cleanSource);
    else {
      if (on) p5Draft = code.value;
      else vectorDraft = code.value;
      code.value = on ? vectorDraft ?? cleanSource : p5Draft;
      code.setAttribute('aria-label',on ? 'Vector generator definition' : 'p5 sketch code');
    }
    applyPause(on);
    if (on) update(true);
  }

  function render() {
    raf = 0;
    const shown = proposal?.next ?? definition;
    if (shown === rendered) return;
    geometry = generateGeometry(shown);
    rendered = shown;
    preview.setAttribute('viewBox',frameBox(viewBox(geometry)).join(' '));
    fitFrame();
    preview.innerHTML = geometryMarkup(geometry);
    $('vector-name').textContent = GENERATORS[shown.generator].name;
    $('vector-info').textContent = `${geometry.length} paths${shown.style.twoInk ? ' · two inks' : ''} · seed ${shown.seed}`;
  }
  function syncFields() {
    for (const [key,{group,field,range,lock}] of fields) {
      const value = definition[group][key], locked = definition.locks.includes(lock.dataset.key);
      if (field !== document.activeElement) field.value = value;
      if (range) range.value = value;
      lock.setAttribute('aria-pressed',String(locked));
      lock.textContent = locked ? 'Locked' : 'Lock';
    }
    $('vector-seed').value = definition.seed;
    const {color,twoInk,inkColor,inkEvery,inkWeight} = definition.style;
    $('vector-color').value = color;
    $('vector-ink-enabled').checked = twoInk;
    $('vector-ink-color').value = inkColor;
    $('vector-ink-every').value = inkEvery;
    $('vector-ink-weight').value = inkWeight;
    $('vector-ink-fields').hidden = $('vector-plates').hidden = !twoInk;
  }
  function update(rebuild = false) {
    if (rebuild) buildFields();
    syncFields();
    for (const look of $('vector-look-list').children) {
      const current = look.dataset.generator === definition.generator;
      look.classList.toggle('on',current);
      look.setAttribute('aria-pressed',String(current));
    }
    $('vector-undo').disabled = !past.length;
    $('vector-redo').disabled = !future.length;
    $('vector-studio').textContent = ticket ? 'Update Studio layer' : 'Send to Studio';
    $('vector-studio-quick').hidden = !ticket;
    $('vector-cancel').hidden = !ticket;
    if (!raf) raf = requestAnimationFrame(render);
  }

  function remember(before,beforeFrame = null) {
    past.push({definition:before,frame:beforeFrame});
    if (past.length > 60) past.shift();
    future.length = 0;
  }
  function setDefinition(next,{history = true,source = false,controls = true} = {}) {
    const changed = json(next) !== json(definition);
    if (changed && history) remember(definition);
    const rebuild = definition.generator !== next.generator;
    definition = next;
    proposal = null;
    $('vector-proposal').hidden = true;
    refreshSource(source);
    error('');
    if (ticket) {
      try { sessionStorage.setItem(STORAGE+':'+ticket,json(definition)); } catch {}
    }
    if (controls) update(rebuild);
    else if (!raf) raf = requestAnimationFrame(render);
  }
  function undo(direction) {
    const [from,to] = direction === 'undo' ? [past,future] : [future,past];
    if (!from.length) return;
    const next = from.pop();
    to.push({definition,frame:next.frame ? frame : null});
    if (next.frame) {
      storeFrame(next.frame);
      frameControls.paint();
    }
    setDefinition(next.definition,{history:false});
  }

  function buildFields() {
    const list = $('vector-controls');
    list.replaceChildren();
    fields.clear();
    for (const [group,specs] of [['parameters',GENERATORS[definition.generator].parameters],['style',STYLE_CONTROLS]]) {
      for (const [key,spec] of Object.entries(specs)) {
        const row = document.createElement('div');
        row.className = 'vector-field control';
        const field = document.createElement(spec.options ? 'select' : 'input');
        field.id = 'vector-input-'+key;
        const label = document.createElement('label');
        label.htmlFor = field.id;
        label.textContent = spec.label;
        const lockKey = group === 'style' ? 'style.'+key : key;
        const lock = button('Lock',() => {
          const locks = definition.locks.includes(lockKey)
            ? definition.locks.filter(value => value !== lockKey) : [...definition.locks,lockKey];
          setDefinition(applyVectorPatch(definition,{locks}));
        });
        lock.setAttribute('aria-label','Lock '+spec.label);
        lock.dataset.key = lockKey;
        const patch = value => applyVectorPatch(definition,{[group]:{[key]:value}});
        let range;
        if (spec.options) {
          for (const value of spec.options) field.add(new Option(value,value));
          field.onchange = () => setDefinition(patch(field.value));
        } else {
          const limits = {min:spec.min,max:spec.max,step:spec.step};
          Object.assign(field,{type:'number',...limits});
          field.onchange = () => attempt(() => {
            try { setDefinition(patch(field.valueAsNumber)); }
            finally { field.value = definition[group][key]; }
          });
          range = document.createElement('input');
          Object.assign(range,{type:'range',...limits});
          range.setAttribute('aria-label',spec.label+' slider');
          let start;
          range.oninput = () => {
            start ??= definition;
            setDefinition(patch(range.valueAsNumber),{history:false,controls:false});
            field.value = range.value;
          };
          const finish = () => {
            if (start && json(start) !== json(definition)) remember(start);
            start = null;
            update();
          };
          range.onchange = range.onblur = finish;
          range.onpointercancel = finish;
        }
        row.append(label,field,lock);
        if (range) row.append(range);
        fields.set(key,{group,field,range,lock});
        list.append(row);
      }
    }
  }

  function buildLooks() {
    for (const [key,config] of Object.entries(GENERATORS)) {
      const starter = createDefinition(key,definition.id);
      if (key === 'interference') starter.parameters.count = 9;
      const paths = generateGeometry(starter);
      const thumb = document.createElementNS(svgNS,'svg');
      thumb.setAttribute('viewBox',viewBox(paths).join(' '));
      thumb.setAttribute('aria-hidden','true');
      thumb.innerHTML = geometryMarkup(paths.map(path => ({...path,stroke:'currentColor',strokeWidth:5})));
      const look = button(config.name,() => setDefinition(createDefinition(key,definition.id)),'look');
      look.dataset.generator = key;
      look.prepend(thumb);
      $('vector-look-list').append(look);
    }
    for (const [name,key,parameters,style] of presets) {
      $('vector-presets').append(button(name,() => {
        setDefinition(applyVectorPatch(createDefinition(key,definition.id),style ? {parameters,style} : {parameters}));
      }));
    }
    mountLogos();
  }

  function mountLogos() {
    const host = $('vector-presets')?.parentElement;
    if (!host || $('vector-logos')) return;
    const wrap = document.createElement('div');
    wrap.id = 'vector-logos';
    wrap.innerHTML = `<h3>Logo marks <small>${LOGOS.length}</small></h3><div class="logo-chips" role="tablist" aria-label="Logo motifs"></div><div class="logo-grid"></div>`;
    host.append(wrap);
    const chips = wrap.querySelector('.logo-chips'), grid = wrap.querySelector('.logo-grid');
    const paint = () => {
      for (const chip of chips.children) chip.setAttribute('aria-selected',String(chip.dataset.motif === logoMotif));
      grid.replaceChildren();
      for (const logo of LOGOS.filter(l => l.motif === logoMotif)) {
        const make = () => applyVectorPatch(createDefinition('logo',definition.id),logo.patch);
        const tile = button('',() => setDefinition(make()),'logo-tile');
        tile.setAttribute('aria-label',logo.name);
        tile.title = logo.name;
        const paths = generateGeometry(make()), svg = document.createElementNS(svgNS,'svg');
        svg.setAttribute('viewBox',viewBox(paths).join(' '));
        svg.setAttribute('aria-hidden','true');
        svg.innerHTML = geometryMarkup(paths.map(path => ({...path,stroke:'currentColor',strokeWidth:Math.max(7,path.strokeWidth*2.4)})));
        const label = document.createElement('span');
        label.textContent = logo.name;
        tile.append(svg,label);
        grid.append(tile);
      }
    };
    for (const motif of LOGO_MOTIFS) {
      const chip = button(LOGO_NAMES[motif],() => { logoMotif = motif; paint(); },'pill logo-chip');
      chip.dataset.motif = motif;
      chip.setAttribute('role','tab');
      chips.append(chip);
    }
    paint();
  }
  function attempt(run) {
    try { return run(); }
    catch (failure) { error(failure.message); }
  }
  function applySource() {
    attempt(() => {
      if (loading) throw Error('Waiting for Studio’s generator.');
      const next = parseDefinition(readSource());
      if (ticket && next.id !== definition.id) throw Error('Keep the generator ID while editing a Studio layer.');
      setDefinition(next,{source:true});
      status('Definition applied.');
    });
  }
  function requireApplied() {
    if (loading) throw Error('Waiting for Studio’s generator.');
    if (!canReplaceSource()) throw Error('Apply or restore the source before continuing.');
  }

  async function sendStudio() {
    if (sending) return;
    try {
      requireApplied();
      sending = true;
      $('vector-studio').disabled = $('vector-studio-quick').disabled = true;
      if (ticket) {
        await returnVector(ticket,definition);
        sessionStorage.removeItem(STORAGE+':'+ticket);
        status('Studio layer updated.');
        window.close();
      } else {
        const {ready} = openVectorTab('studio-app.html',definition,false,frame);
        await ready;
        status('Vector project opened in Studio.');
      }
    } catch (failure) { error(failure.message); }
    finally { sending = false; $('vector-studio').disabled = $('vector-studio-quick').disabled = false; }
  }

  const box = document.createElement('div');
  box.id = 'vector-proposal';
  box.className = 'segment compact';
  box.hidden = true;
  const description = document.createElement('span');
  box.append(description,button('Apply proposal',() => {
    if (!proposal) return;
    const {next,send} = proposal;
    attempt(() => {
      requireApplied();
      if (send) {
        proposal = null;
        box.hidden = true;
        void sendStudio();
      } else setDefinition(next);
    });
  }),button('Dismiss',() => {
    proposal = null;
    box.hidden = true;
    status('');
    update();
  }));
  $('vector-status-line').append(box);
  const runAgent = createVectorAPI(() => definition,(next,send) => {
    if (loading) throw Error('Waiting for Studio’s generator.');
    if (ticket && next.id !== definition.id) throw Error('A Studio edit must retain its generator ID.');
    switchMode(true);
    proposal = {next,send};
    description.textContent = send ? 'AI request to send vector to Studio' : 'AI proposal preview';
    box.hidden = false;
    update();
    return {status:'awaiting-user',definition:next};
  });
  window.n0vector = Object.freeze({run:runAgent});
  if (search.get('mcp') === 'vector') {
    switchMode(true);
    connectVectorBridge(runAgent,status);
  }

  $('modeSketch').addEventListener('click',() => switchMode(false));
  $('modeVector').addEventListener('click',() => switchMode(true));
  $('vector-actions').onclick = event => {
    const name = event.target.closest('button')?.dataset.vectorDrawer;
    if (name) showDrawer(name === drawer ? null : name);
  };
  $('vector-undo').onclick = () => undo('undo');
  $('vector-redo').onclick = () => undo('redo');
  $('vector-variation').onclick = () => setDefinition(createVectorVariation(definition));
  /* ---- variation space: eight deterministic neighbours of the source, as live thumbnails ---- */
  let varBase = null, varRound = 0, varList = [], intensityFrame = 0;
  const varIntensity = () => Number($('vvar-int').value)/100;
  function neighbour(base,seed,k) {
    const far = createVectorVariation(base,seed);
    if (k >= 1) return far;
    const patch = {parameters:{},style:{}};
    for (const group of ['parameters','style']) for (const [key,value] of Object.entries(far[group])) {
      const was = base[group][key];
      if (typeof value !== 'number' || typeof was !== 'number') continue;
      const spec = (group === 'parameters' ? GENERATORS[base.generator].parameters : STYLE_CONTROLS)[key];
      if (!spec) continue; // print ink settings are never randomized
      const blended = was+(value-was)*k;
      patch[group][key] = spec.step === 1 ? Math.round(blended) : blended;
    }
    return applyVectorPatch({...base,seed},patch);
  }
  function selectVariation(item) {
    setDefinition(item);
    // The eight pictures did not change. Keep them and keyboard focus in place.
    [...$('vvar-grid').children].forEach((button,i) => button.setAttribute('aria-pressed',String(varList[i] === item)));
  }
  function drawVariations() {
    const grid = $('vvar-grid'); grid.replaceChildren();
    varList.forEach((item,i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'vvar';
      b.setAttribute('aria-label',i === 0 ? 'Source' : 'Variation '+(i+1));
      const svg = document.createElementNS(svgNS,'svg'); svg.setAttribute('aria-hidden','true');
      try { const g = generateGeometry(item); svg.setAttribute('viewBox',frameBox(viewBox(g)).join(' ')); svg.innerHTML = geometryMarkup(g); } catch {}
      const label = document.createElement('span'); label.textContent = i === 0 ? 'SOURCE' : 'VAR '+String(i+1).padStart(2,'0');
      b.append(svg,label);
      b.setAttribute('aria-pressed',String(json(item) === json(definition)));
      b.onclick = () => selectVariation(item);
      grid.append(b);
    });
  }
  function generateVariations(fresh, reroll = true) {
    if (intensityFrame) { cancelAnimationFrame(intensityFrame); intensityFrame = 0; }
    if (fresh || !varBase) { varBase = definition; varRound = 0; }
    if (reroll) varRound++;
    const k = varIntensity(), s0 = varBase.seed;
    varList = [varBase,...Array.from({length:7},(_,i) => neighbour(varBase,(s0+varRound*97+(i+1)*7919)>>>0,k))];
    drawVariations();
  }
  $('vvar-gen').onclick = () => generateVariations(false);
  $('vvar-base').onclick = () => { if (varBase) selectVariation(varBase); };
  $('vvar-int').oninput = e => {
    $('vvar-val').textContent = e.target.value+'%';
    if (!intensityFrame) intensityFrame = requestAnimationFrame(() => {
      intensityFrame = 0;
      if (active && drawer === 'variations') generateVariations(false,false);
    });
  };
  varOpen = () => generateVariations(true);
  $('vector-random').onclick = () => setDefinition(createVectorVariation(definition,definition.seed));
  $('vector-reset').onclick = () => {
    const reset = createDefinition(definition.generator,definition.id);
    setDefinition({...reset,seed:definition.seed,locks:definition.locks,style:{...reset.style,color:definition.style.color}});
  };
  $('vector-seed').onchange = event => attempt(() => {
    try { setDefinition(applyVectorPatch(definition,{seed:event.target.valueAsNumber})); }
    finally { event.target.value = definition.seed; }
  });
  $('vector-color').oninput = event => setDefinition(applyVectorPatch(definition,{style:{color:event.target.value}}));
  $('vector-ink-enabled').onchange = event => setDefinition(applyVectorPatch(definition,{style:{twoInk:event.target.checked}}));
  $('vector-ink-color').onchange = event => setDefinition(applyVectorPatch(definition,{style:{inkColor:event.target.value}}));
  for (const [key,id] of [['inkEvery','vector-ink-every'],['inkWeight','vector-ink-weight']]) {
    $(id).onchange = event => attempt(() => {
      try { setDefinition(applyVectorPatch(definition,{style:{[key]:event.target.valueAsNumber}})); }
      finally { event.target.value = definition.style[key]; }
    });
  }
  $('vector-paper').onchange = event => $('vector-preview').classList.toggle('light',event.target.checked);
  $('vector-apply').onclick = applySource;
  $('vector-restore').onclick = () => { refreshSource(true); error(''); status('Current definition restored.'); };
  $('vector-save').onclick = () => attempt(() => {
    requireApplied();
    download(definition.generator+'.n0vector.json',writeVectorProject(definition,frame),'application/json');
    if (!ticket) {
      try { localStorage.setItem(STORAGE,json(definition)); } catch {}
    }
    status('Vector project downloaded with its canvas size.');
  });
  $('vector-open').onclick = () => $('vector-file').click();
  $('vector-file').onchange = async event => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    try {
      requireApplied();
      if (file.size > MAX_VECTOR_PROJECT_LENGTH) throw Error('Vector project exceeds 17 KB.');
      const before = definition, beforeFrame = frame;
      const {definition:next,frame:openedFrame} = readVectorProject(await file.text());
      if (before !== definition || beforeFrame !== frame || !active) throw Error('The drawing changed while opening the file. Open it again.');
      requireApplied();
      const changeFrame = openedFrame && json(openedFrame) !== json(frame);
      if (changeFrame) {
        remember(definition,frame);
        storeFrame(openedFrame);
        frameControls.paint();
      }
      setDefinition(ticket ? {...next,id:definition.id} : next,{source:true,history:!changeFrame});
      status('Vector project opened.');
    } catch (failure) { error(failure.message); }
  };
  const saveSVG = plate => attempt(() => {
    requireApplied();
    const name = definition.generator+(plate ? '-'+plate+'-ink' : '')+'.svg';
    download(name,exportVectorSVG(definition,dimsFor(frame),plate),'image/svg+xml');
    status(plate ? (plate === 'primary' ? 'Main' : 'Accent')+' ink SVG downloaded.' : 'Vector SVG downloaded.');
  });
  $('vector-svg').onclick = () => saveSVG();
  $('vector-svg-primary').onclick = () => saveSVG('primary');
  $('vector-svg-accent').onclick = () => saveSVG('accent');
  $('vector-copy').onclick = async () => {
    try {
      requireApplied();
      await navigator.clipboard.writeText(json(definition));
      status('Definition copied.');
    } catch (failure) { error(failure.message); }
  };
  $('vector-studio').onclick = $('vector-studio-quick').onclick = sendStudio;
  $('vector-cancel').onclick = () => {
    try { sessionStorage.removeItem(STORAGE+':'+ticket); } catch {}
    window.close();
  };
  document.addEventListener('keydown',event => {
    if (!active || event.defaultPrevented || !(event.ctrlKey || event.metaKey) ||
      event.key.toLowerCase() !== 'z' || event.target.closest('.cm-editor,textarea,input')) return;
    event.preventDefault();
    undo(event.shiftKey ? 'redo' : 'undo');
  });
  buildLooks();
  showDrawer('looks');
  $('modeVector').disabled = false;
  if (ticket) {
    switchMode(true);
    showDrawer('params');
    if (loading) takeVector(ticket,'studio-vector').then(next => {
      loading = false;
      setDefinition(next,{history:false,source:true});
      status('Edit the Studio layer, then choose Update Studio layer.');
    }).catch(failure => {
      loading = false;
      ticket = null;
      update();
      error(failure.message);
    });
  } else if (search.has('vector')) switchMode(true);
  return {get active() { return active; },applySource};
}
