'use strict';
/* Editor for Studio procedural graphs (StudioProc). Presentation only: it edits layer.graph in place through the runtime's model functions, and every finished
   edit goes through the Studio's capture/finish pair, so undo, redo, save and reopen work like any other change. */
const StudioProcUI = (() => {
  const NS = 'http://www.w3.org/2000/svg', P = StudioProc;
  const el = (t,props = {},...kids) => { const e = Object.assign(document.createElement(t),props); e.append(...kids); return e; };
  const sv = (t,attrs = {},...kids) => { const e = document.createElementNS(NS,t); for (const [k,v] of Object.entries(attrs)) e.setAttribute(k,v); e.append(...kids); return e; };
  const W = 168, HEAD = 28, ROW = 24, TH = 86;
  /* image and mask nodes carry a live picture of their own result (like TouchDesigner's operator viewers); number nodes show their value */
  const hasThumb = n => { const o = P.NODES[n.type]?.out; return o === 'image' || o === 'mask' || n.type === 'output'; };
  const portsH = n => HEAD+Math.max(Object.keys(P.NODES[n.type].inputs).length,1)*ROW+8;
  const heightOf = n => portsH(n)+(hasThumb(n) ? TH+8 : 0);
  let clip = null;   /* copied nodes, shared by every graph in this tab */
  const inPos = (n,i) => ({x:n.x,y:n.y+HEAD+i*ROW+ROW/2});
  const outPos = n => ({x:n.x+W,y:n.y+HEAD+ROW/2});

  function open(host,ctx) {
    let layer = ctx.layer, multi = false, pinned = null;
    let g = layer.graph, sel = null, sels = new Set(), marquee = null, lastPt = null, thumbs = new Map(), vals = new Map(), selEdge = null, armed = null, view = {x:0,y:0,k:1}, drag = null, wire = null, ticker = 0, searching = false;
    const root = el('div',{className:'procbox'+(ctx.embedded ? ' embedded' : ''),role:ctx.embedded ? 'region' : 'dialog',ariaLabel:'Procedural graph editor'});
    const svg = sv('svg',{class:'procsvg',tabindex:0,'aria-label':'Graph canvas'}), gWires = sv('g'), gNodes = sv('g'), gTemp = sv('g'), content = sv('g');
    content.append(gWires,gNodes,gTemp); svg.append(content);
    const preview = el('canvas',{className:'procpreview',width:320,height:180,ariaLabel:'Graph output'});
    const side = el('div',{className:'procside'}), top = el('div',{className:'proctop'}), status = el('span',{className:'procstatus'}), hint = el('div',{className:'prochint',role:'status',hidden:true});
    const btn = (label,fn,cls = 'softbtn compact',aria) => { const b = el('button',{type:'button',className:cls,textContent:label}); if (aria) b.setAttribute('aria-label',aria); b.onclick = fn; return b; };
    /* undo and redo swap the layer objects, so always work on the current one */
    const cur = () => { const c = ctx.current?.(); if (c) layer = c; g = layer.graph; return layer; };
    /* one finished edit = one undo step; an edit that changed nothing (a refused connection, a cancelled gesture) leaves no step */
    const edit = fn => { cur(); const snap = JSON.stringify(g), before = ctx.begin(); try { fn(); } finally { cur(); if (JSON.stringify(g) !== snap) ctx.end(before); } draw(); };
    const node = id => g.nodes.find(n => n.id === id);
    const selected = () => { const a = [...sels].filter(id => node(id)); if (sel && node(sel) && !a.includes(sel)) a.push(sel); return a; };
    const only = id => { sels = new Set(id ? [id] : []); sel = id; };
    let hitK = 1, hitTimer = 0;
    const hitR = () => Math.min(W*.32,Math.max(22,24/view.k));                      /* leave the node centre available for dragging at overview scale */
    const apply = () => { view.k = Math.max(.25,Math.min(2.5,view.k)); content.setAttribute('transform',`translate(${view.x} ${view.y}) scale(${view.k})`); svg.style.backgroundPosition = `${view.x}px ${view.y}px,0 0`; svg.style.backgroundSize = `${22*view.k}px ${22*view.k}px,auto`;
      if (Math.abs(hitK-view.k)/hitK > .08 && !drag && !wire) { clearTimeout(hitTimer); hitTimer = setTimeout(() => { hitK = view.k; if (!wire && !drag && !pinch) draw(); },160); } };
    const toGraph = e => { const r = svg.getBoundingClientRect(); return {x:(e.clientX-r.left-view.x)/view.k,y:(e.clientY-r.top-view.y)/view.k}; };
    function fit(list) {
      const ns = Array.isArray(list) && list.length ? list : g.nodes;
      const r = svg.getBoundingClientRect(); if (!r.width || !ns.length) return;
      const xs = ns.map(n => n.x),ys = ns.map(n => n.y),x0 = Math.min(...xs),y0 = Math.min(...ys),x1 = Math.max(...xs)+W,y1 = Math.max(...ns.map(n => n.y+heightOf(n)));
      view.k = Math.max(.25,Math.min(1.4,Math.min((r.width-40)/(x1-x0),(r.height-40)/(y1-y0)))); view.x = (r.width-(x1-x0)*view.k)/2-x0*view.k; view.y = (r.height-(y1-y0)*view.k)/2-y0*view.k; apply();
    }
    /* the preview shows the selected node's own result (images, masks as grey), or the final output when nothing is selected */
    const scratch = document.createElement('canvas');
    function paintPreview() {
      const r = preview.getContext('2d'), PW = preview.width, PH = preview.height; r.clearRect(0,0,PW,PH); const n = node(pinned) || (sel && node(sel)), pk = n && n.type !== 'output' ? ctx.peek?.(n.id) : null;
      if (pk && pk.kind !== 'number' && pk.data) { const [pw,ph] = pk.size; scratch.width = pw; scratch.height = ph; const id = new ImageData(pw,ph);
        if (pk.kind === 'mask') for (let i = 0; i < pk.data.length; i++) { id.data[i*4] = id.data[i*4+1] = id.data[i*4+2] = pk.data[i]; id.data[i*4+3] = 255; } else id.data.set(pk.data);
        scratch.getContext('2d').putImageData(id,0,0); const k = Math.min(PW/pw,PH/ph); r.imageSmoothingEnabled = true; r.drawImage(scratch,(PW-pw*k)/2,(PH-ph*k)/2,pw*k,ph*k); return; }
      if (n && n.type !== 'output') {
        r.fillStyle='#9c9ca2'; r.font='12px system-ui'; r.textAlign='center';
        r.fillText(pk?.kind === 'number' ? String(Number(pk.v).toFixed(3)) : 'No node result · connect its inputs',PW/2,PH/2);
        return;
      }
      const src = ctx.preview?.(); if (src && src.width) { const k = Math.min(PW/src.width,PH/src.height); r.drawImage(src,(PW-src.width*k)/2,(PH-src.height*k)/2,src.width*k,src.height*k); }
    }
    const tc = document.createElement('canvas'); tc.width = 304; tc.height = 172;
    let outTick = 0;
    function paintThumbs() {
      const tg = tc.getContext('2d');
      for (const n of g.nodes) {
        if (hasThumb(n)) {
          const t = thumbs.get(n.id); if (!t?.el) continue;
          let src = null, key;
          if (n.type === 'output') { src = ctx.preview?.(); key = 'out'+outTick; }
          else {
            const pk = ctx.peek?.(n.id); if (!pk || !pk.data || pk.kind === 'number') { t.key=null;t.href=null;t.el.removeAttribute('href'); continue; } key = pk.data; if (t.key === key) continue;
            const [pw,ph] = pk.size; scratch.width = pw; scratch.height = ph; const id = new ImageData(pw,ph);
            if (pk.kind === 'mask') for (let i = 0; i < pk.data.length; i++) { id.data[i*4] = id.data[i*4+1] = id.data[i*4+2] = pk.data[i]; id.data[i*4+3] = 255; } else id.data.set(pk.data);
            scratch.getContext('2d').putImageData(id,0,0); src = scratch;
          }
          if (!src || !src.width) { t.key=null;t.href=null;t.el.removeAttribute('href'); continue; }
          if (t.key === key) continue;
          tg.fillStyle = '#0b0b0c'; tg.fillRect(0,0,304,172); const k = Math.min(304/src.width,172/src.height);
          tg.drawImage(src,(304-src.width*k)/2,(172-src.height*k)/2,src.width*k,src.height*k);
          t.key = key; t.href = tc.toDataURL('image/jpeg',.72); t.el.setAttribute('href',t.href);
        } else if (P.NODES[n.type].out === 'number') {
          const v = vals.get(n.id); if (!v?.el) continue; const pk = ctx.peek?.(n.id);
          const text = pk && typeof pk.v === 'number' && isFinite(pk.v) ? (Math.abs(pk.v) >= 100 ? pk.v.toFixed(0) : pk.v.toFixed(2)) : '';
          if (text !== v.text) { v.text = text; v.el.textContent = text; }
        }
      }
    }
    function draw() {
      cur();
      if (!node(pinned)) pinned = null;
      pin.textContent = pinned ? 'Unpin ' + P.NODES[node(pinned).type].label : 'Pin preview';
      pin.setAttribute('aria-pressed',String(!!pinned));
      gWires.replaceChildren(); gNodes.replaceChildren();
      const errors = ctx.errors?.() || new Map();
      const wirePath = (a,b,cls,num) => sv('path',{d:`M ${a.x} ${a.y} C ${a.x+60} ${a.y} ${b.x-60} ${b.y} ${b.x} ${b.y}`,class:'pwire '+(cls || '')+(num ? ' num' : '')});
      g.edges.forEach((e,ei) => { const a = node(e.from),b = node(e.to); if (!a || !b) return;
        const A = outPos(a),B = inPos(b,Object.keys(P.NODES[b.type].inputs).indexOf(e.in)),broken = errors.has(a.id) || P.NODES[a.type].out !== P.NODES[b.type].inputs[e.in];
        const w = wirePath(A,B,(e === selEdge ? 'sel ' : '')+(e === drag?.hot ? 'hot ' : '')+(broken ? 'broken ' : '')+(P.NODES[a.type].out === 'mask' ? 'mask' : ''),P.NODES[a.type].out === 'number'); gWires.append(w);
        const hit = sv('path',{d:w.getAttribute('d'),class:'pwire-hit','data-edge':ei}); hit.append(sv('title',{},`${P.NODES[a.type].label} → ${P.NODES[b.type].label} (${e.in})`)); gWires.append(hit); });
      for (const n of g.nodes) for (const [k,from] of Object.entries(n.bind || {})) { const a = node(from); if (a) gWires.append(wirePath(outPos(a),{x:n.x+W/2,y:n.y},'bound',true)); }
      for (const n of g.nodes) {
        const def = P.NODES[n.type],h = heightOf(n),ins = Object.entries(def.inputs),grp = sv('g',{class:'pnode'+(n.id === sel || sels.has(n.id) ? ' sel' : '')+(n.bypass ? ' off' : '')+(errors.has(n.id) ? ' err' : ''),transform:`translate(${n.x} ${n.y})`,'data-node':n.id});
        grp.append(sv('rect',{class:'pbody',width:W,height:h,rx:12}),sv('rect',{class:'phead '+(def.out === 'number' ? 'num' : def.out === 'mask' ? 'mask' : def.group === 'Generate' || def.group === 'Input' ? 'gen' : ''),width:W,height:HEAD,rx:12}),sv('text',{x:12,y:19,class:'ptitle'},def.label));
        if (errors.has(n.id)) { const bad = sv('circle',{cx:W-14,cy:14,r:5,class:'pbad'}); bad.append(sv('title',{},errors.get(n.id))); grp.append(bad); }
        const live = wire?.from || armed;
        ins.forEach(([name,type],i) => { const y = HEAD+i*ROW+ROW/2, ok = live ? P.connection(g,live,n.id,name) === null : null;
          grp.append(sv('text',{x:14,y:y+4,class:'plabel'+((def.optional || []).includes(name) ? ' opt' : '')},name+((def.optional || []).includes(name) ? ' (optional)' : '')),sv('circle',{cx:0,cy:y,r:6,class:'pport '+type+(ok === true ? ' ok' : ok === false ? ' dim' : '')}),sv('circle',{cx:0,cy:y,r:hitR(),class:'phit','data-in':name,'data-node':n.id,'data-type':type})); });
        if (hasThumb(n)) {
          const ty = portsH(n)-2, t = thumbs.get(n.id) || {}, im = sv('image',{x:8,y:ty,width:W-16,height:TH,preserveAspectRatio:'xMidYMid meet',class:'pthumb'});
          if (t.href) im.setAttribute('href',t.href); thumbs.set(n.id,{...t,el:im}); grp.append(sv('rect',{x:8,y:ty,width:W-16,height:TH,rx:6,class:'pthumbbg'}),im);
        }
        if (def.out === 'number') { const v = vals.get(n.id) || {}, tv = sv('text',{x:W-12,y:19,class:'pval','text-anchor':'end'},v.text || ''); vals.set(n.id,{...v,el:tv}); grp.append(tv); }
        if (def.out) grp.append(sv('circle',{cx:W,cy:HEAD+ROW/2,r:6,class:'pport out '+def.out+(armed === n.id || wire?.from === n.id ? ' armed' : '')}),sv('circle',{cx:W,cy:HEAD+ROW/2,r:hitR(),class:'phit','data-out':'1','data-node':n.id}));
        gNodes.append(grp);
      }
      for (const id of [...thumbs.keys()]) if (!node(id)) thumbs.delete(id);
      drawSide(); paintPreview(); paintThumbs();
      const st = ctx.status?.(), dim = ctx.docSize?.();
      status.textContent = (st?.backend ? `${st.backend === 'gpu' ? 'GPU' : 'CPU'}${st.ms != null ? ' '+(st.ms < 10 ? st.ms.toFixed(1) : Math.round(st.ms))+' ms' : ''} · ` : '')+g.nodes.length+' nodes'+(errors.size ? ' · '+errors.size+' with errors' : '')+(st?.size ? ` · ${st.mode === 'exact' ? 'export' : 'preview'} ${st.size[0]}×${st.size[1]}` : '')+(dim ? ` · export ${dim[0]}×${dim[1]}` : '');
      hint.textContent = drag?.hot ? 'Release to insert this node on the highlighted cable.' : armed ? 'Tap an input to connect, or tap empty space to cancel.' : '';
      hint.hidden = !armed && !drag?.hot;
    }
    function drawSide() {
      side.replaceChildren(); const n = sel && node(sel);
      if (selEdge && g.edges.includes(selEdge)) { const a = node(selEdge.from),b = node(selEdge.to);
        side.append(el('h3',{textContent:'Connection'}),el('p',{className:'muted compact',textContent:`${P.NODES[a.type].label} → ${P.NODES[b.type].label} · ${selEdge.in}`}),
          el('div',{className:'procacts'},btn('Insert node…',() => addMenu({edge:selEdge})),btn('Disconnect',() => edit(() => { g.edges = g.edges.filter(x => x !== selEdge); selEdge = null; }),'softbtn compact pri'))); return; }
      for (const nt of (g.notices || []).slice(0,3)) side.append(el('p',{className:'procnotice',textContent:nt.text}));
      if (g.extra?.nodes?.length && !n) side.append(el('p',{className:'procnotice',textContent:`${g.extra.nodes.length} node(s) from a newer version are kept and saved unchanged.`}));
      if (!n) { side.append(el('p',{className:'muted compact',textContent:matchMedia('(pointer:coarse)').matches ? 'Tap a node to edit it. Drag from an output dot to an input to connect, or drop the wire on empty space to add a connected node. A number wire dropped on a node drives one of its sliders. Double-tap empty space to add a node; pinch to zoom.' : 'Tap a node to edit it. Drag from an output to an input to connect; drop a wire on empty space to add a connected node, or on a node to drive one of its sliders. Tab or double-click adds a node. Shift-click or Shift-drag selects several. Copy, paste and duplicate with ⌘/Ctrl C, V, D. B bypasses, F frames, Delete removes.'})); return; }
      const def = P.NODES[n.type],errors = ctx.errors?.() || new Map();
      side.append(el('h3',{textContent:def.label+(selected().length > 1 ? ` (+${selected().length-1} selected)` : '')}));
      if (errors.has(n.id)) side.append(el('p',{className:'procerr',textContent:errors.get(n.id)}));
      const numbers = g.nodes.filter(m => P.isNum(m.type) && m.id !== n.id);
      const layers = ctx.layers?.() || [], here = layer.id;
      for (const p of def.params) {
        const row = el(p.t === 'curve' || p.t === 'num' ? 'div' : 'label',{className:'procrow'}); if (p.t !== 'num') row.append(el('span',{textContent:p.label}));
        if (p.t === 'num') {
          /* the same slider + exact numeric entry + range + reset as an adjustment layer; one undo step per drag or entry */
          const bound = n.bind[p.k]; let bef = null;
          const ctl = StudioAdjust.control(p,{value:+n.params[p.k],disabled:!!bound,
            onLive:v => { if (!bef) bef = ctx.begin(); n.params[p.k] = v; ctx.live(); },
            onCommit:v => { n.params[p.k] = v; if (bef) { ctx.end(bef); bef = null; } draw(); }});
          const drive = el('select',{className:'field',ariaLabel:'Drive '+p.label}); drive.append(el('option',{value:'',textContent:'Fixed'})); for (const m of numbers) drive.append(el('option',{value:m.id,textContent:'← '+P.NODES[m.type].label,selected:bound === m.id}));
          drive.onchange = () => edit(() => { if (!drive.value) P.unbind(g,n.id,p.k); else { const e = P.bind(g,drive.value,n.id,p.k); if (e) ctx.notice(e); } });
          row.append(ctl.el); if (numbers.length || bound) row.append(drive);
        } else if (p.t === 'layer') {
          const kinds = P.LAYER_KINDS[p.kinds] || P.LAYER_KINDS.raster, s = el('select',{className:'field',ariaLabel:p.label}); s.append(el('option',{value:'',textContent:'Choose a layer…'}));
          const cur2 = n.params[p.k]; if (cur2 && !layers.some(l => l.id === cur2)) s.append(el('option',{value:cur2,textContent:'(deleted layer)',selected:true}));
          for (const l of layers) { if (l.id === here || !kinds.includes(l.type)) continue; const why = P.canReference(layers,here,l.id); const o = el('option',{value:l.id,textContent:(l.name || l.type)+(why ? ' (would loop)' : ''),selected:cur2 === l.id,disabled:!!why}); s.append(o); }
          s.onchange = () => edit(() => { const why = P.canReference(layers,here,s.value); if (why) { ctx.notice(why); return; } n.params[p.k] = s.value; });
          row.append(s);
          if (n.type === 'layermask') row.append(el('span',{className:'muted compact',textContent:'Rasterised at the size the graph is evaluated at; shape edges stay editable on Canvas.'}));
        } else if (p.t === 'curve') {
          let bef = null; StudioCurves.editor(row,{value:n.params[p.k],onLive:c => { if (!bef) bef = ctx.begin(); n.params[p.k] = c; ctx.live(); },onCommit:c => { n.params[p.k] = c; if (bef) { ctx.end(bef); bef = null; } draw(); }});
        } else if (p.t === 'sel') { const s = el('select',{className:'field',ariaLabel:p.label}); for (const o of p.opts) s.append(el('option',{value:o,textContent:o,selected:n.params[p.k] === o})); s.onchange = () => edit(() => { n.params[p.k] = s.value; }); row.append(s); }
        else if (p.t === 'col') { const c = el('input',{type:'color',value:n.params[p.k],ariaLabel:p.label}); c.onchange = () => edit(() => { n.params[p.k] = c.value; }); row.append(c); }
        else if (p.t === 'bool') { const c = el('input',{type:'checkbox',checked:!!n.params[p.k],ariaLabel:p.label}); c.onchange = () => edit(() => { n.params[p.k] = c.checked; }); row.append(c); }
        else { const t = el('input',{type:'text',className:'field',value:n.params[p.k],maxLength:400,ariaLabel:p.label}); t.onchange = () => edit(() => { n.params[p.k] = t.value; }); row.append(t); }
        side.append(row);
      }
      const acts = el('div',{className:'procacts'});
      acts.append(btn('Frame',() => fit(selected().map(node))));
      if (selected().length > 1) acts.append(btn('Duplicate group',() => { if (copySel()) paste(); }),btn('Delete group',removeSel));
      else if (n.type !== 'output') acts.append(btn(n.bypass ? 'Enable' : 'Bypass',() => edit(() => { n.bypass = !n.bypass; })),btn('Duplicate',() => edit(() => { const c = P.createNode(n.type,n.x+30,n.y+30); Object.assign(c.params,JSON.parse(JSON.stringify(n.params))); g.nodes.push(c); only(c.id); })),btn('Delete',() => removeSel()));
      side.append(acts);
    }
    /* ---- add nodes: a searchable list ---- */
    /* a searchable list used for adding nodes and for keyboard connect: type to filter, arrows to move, Enter to choose, Esc to close */
    function picker(placeholder,build,label) {
      if (searching) return; searching = true;
      const box = el('div',{className:'procadd',role:'dialog',ariaLabel:label}), q = el('input',{type:'search',className:'field',placeholder,ariaLabel:label}), list = el('div',{className:'procaddlist',role:'listbox'});
      const items = () => [...list.querySelectorAll('.procitem')];
      const paint = () => { sampleQueue.clear(); list.replaceChildren(); build(q.value.trim().toLowerCase(),list,close); if (!list.children.length) list.append(el('p',{className:'muted compact',textContent:'Nothing matches. Try another word.'})); items()[0]?.classList.add('cur'); };
      const close = () => { sampleQueue.clear(); box.remove(); searching = false; svg.focus(); };
      const move = d => { const it = items(); if (!it.length) return; let i = it.findIndex(x => x.classList.contains('cur')); it[i]?.classList.remove('cur'); i = (i+d+it.length)%it.length; it[i].classList.add('cur'); it[i].scrollIntoView({block:'nearest'}); };
      q.oninput = paint;
      q.onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (e.key === 'Enter') { e.preventDefault(); (list.querySelector('.procitem.cur') || list.querySelector('.procitem'))?.click(); } else if (e.key === 'ArrowDown') { e.preventDefault(); move(1); } else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); } };
      box.append(q,list,btn('Cancel',close)); root.append(box); paint(); q.focus();
    }
    const sampleCache = new Map();
    let sampleQueue=new Set(), sampleFrame=0;
    function fillSample(elm,id) {
      let sample=sampleCache.get(id);
      if (!sample) {
        const p=P.previewNode(id);
        sample={label:p.label};
        if (p.kind==='number') sample.text=Number.isFinite(p.v) ? p.v.toFixed(2) : 'No value';
        else if (p.data && p.size) {
          const [w,h]=p.size,cv=document.createElement('canvas'); cv.width=w;cv.height=h;
          const idata=new ImageData(w,h);
          if (p.kind==='mask') for (let i=0;i<p.data.length;i++) { idata.data[i*4]=idata.data[i*4+1]=idata.data[i*4+2]=p.data[i];idata.data[i*4+3]=255; }
          else idata.data.set(p.data);
          cv.getContext('2d').putImageData(idata,0,0); sample.src=cv.toDataURL('image/png');
        }
        sampleCache.set(id,sample); if (sampleCache.size>96) sampleCache.delete(sampleCache.keys().next().value);
      }
      elm.title=sample.label;
      elm.replaceChildren(sample.src ? el('img',{src:sample.src,alt:sample.label}) : el('span',{textContent:sample.text || sample.label}));
    }
    function renderSample() {
      sampleFrame=0;
      const entry=sampleQueue.values().next().value;
      if (entry) {
        sampleQueue.delete(entry);
        if (entry.isConnected) fillSample(entry,entry.dataset.sample);
      }
      if (sampleQueue.size) sampleFrame=requestAnimationFrame(renderSample);
    }
    function sampleCard(id) {
      const a=el('div',{className:'proc-sample',textContent:'Sample…'});a.dataset.sample=id;
      sampleQueue.add(a); if (!sampleFrame) sampleFrame=requestAnimationFrame(renderSample);
      return a;
    }
    const ports = def => Object.values(def.inputs).join(', ') || 'none';
    /* opts: {at:{x,y}} places the node there; {from:id} wires that node's output into the new node's first compatible input */
    function addMenu(opts = {}) {
      const want = opts.edge ? P.NODES[node(opts.edge.from)?.type]?.out : opts.from ? P.NODES[node(opts.from)?.type]?.out : null;
      const match=id=> { const d=P.NODES[id],ins=Object.keys(d.inputs).filter(k=>d.inputs[k]===want); return (!want || ins.length) && (!opts.edge || d.out===want && (ins.length===1 || ins.includes('input'))); };
      picker(want ? 'Add a node that takes this '+want+'…' : 'Search nodes: noise, ramp, edge, switch, math…',(s,list,close) => {
        for (const [group,ids] of Object.entries(P.groups())) { const found = ids.filter(id => match(id) && (!s || (P.NODES[id].label+' '+group+' '+id).toLowerCase().includes(s))); if (!found.length) continue; list.append(el('div',{className:'procgroup',textContent:group}));
          for (const id of found) { const d = P.NODES[id], b = btn('',() => { close(); addNode(id,opts); },'procitem'); b.append(sampleCard(id),el('span',{className:'proc-item-name',textContent:d.label}),el('small',{textContent:`in ${ports(d)} → ${d.out || 'none'}`})); list.append(b); } }
      },opts.edge ? 'Insert node on cable' : 'Search nodes');
    }
    /* add a node; when a node is selected and the new one can take its output, wire them (one undo step) and place it to the right */
    function addNode(id,opts = {}) {
      edit(() => {
        if (g.nodes.length >= 96) { ctx.notice('This graph has reached its 96-node limit.'); return; }
        const r = svg.getBoundingClientRect(), from = opts.edge ? null : opts.from ? node(opts.from) : !opts.at && sel && node(sel), fromOut = from && P.NODES[from.type].out;
        const edgeMid = opts.edge && node(opts.edge.from) && node(opts.edge.to) ? {x:(node(opts.edge.from).x+W+node(opts.edge.to).x)/2-W/2,y:(node(opts.edge.from).y+node(opts.edge.to).y)/2} : null;
        const c = edgeMid ? P.createNode(id,edgeMid.x,edgeMid.y) : opts.at ? P.createNode(id,Math.round(opts.at.x-12),Math.round(opts.at.y-HEAD/2))
          : P.createNode(id,fromOut ? from.x+W+40 : (r.width/2-view.x)/view.k-W/2+Math.random()*30,fromOut ? from.y : (r.height/2-view.y)/view.k-30+Math.random()*30);
        /* never drop a node on top of another: step down (then right) until the spot is free */
        const hits = () => g.nodes.some(m => m !== c && c.x < m.x+W+16 && c.x+W+16 > m.x && c.y < m.y+heightOf(m)+16 && c.y+heightOf(c)+16 > m.y);
        for (let i = 0; i < 40 && hits(); i++) { if (i && i%8 === 0) { c.x += W+40; c.y -= 8*60; } else c.y += 60; }
        g.nodes.push(c);
        if (opts.edge) { const error=P.splice(g,opts.edge,c.id); if (error) { g.nodes.pop();ctx.notice(error);return; } }
        only(c.id); selEdge = null;
        if (fromOut) for (const name of Object.keys(P.NODES[id].inputs)) if (P.connection(g,from.id,c.id,name) === null) { P.connect(g,from.id,c.id,name); break; }
      });
    }
    /* keyboard connect: from the selected node's output to any compatible input */
    function connectMenu() {
      const from = node(sel); if (!from) return;
      picker('Connect to… (type a node or input name)',(s,list,close) => {
        for (const n of g.nodes) for (const name of Object.keys(P.NODES[n.type].inputs)) {
          if (n.id === from.id || P.connection(g,from.id,n.id,name) !== null) continue; const text = P.NODES[n.type].label+' · '+name; if (s && !text.toLowerCase().includes(s)) continue;
          const taken = g.edges.some(e => e.to === n.id && e.in === name), b = btn('',() => { close(); edit(() => { const err = P.connect(g,from.id,n.id,name); if (err) ctx.notice(err); }); },'procitem'); b.append(el('span',{textContent:text}),el('small',{textContent:taken ? 'replaces its current input' : P.NODES[from.type].out})); list.append(b); }
      },'Connect to');
    }
    /* ---- drop a node on a wire to connect it in between ---- */
    function wireUnder(n) {
      if (!P.NODES[n.type].out) return null;
      const cx=n.x+W/2, cy=n.y+HEAD+ROW/2; let best=null, bd=Math.max(36,25/view.k);
      for (const e of g.edges) {
        if (P.splice(g,e,n.id,false)) continue;
        const a=node(e.from),b=node(e.to);
        const p0=outPos(a),p3=inPos(b,Object.keys(P.NODES[b.type].inputs).indexOf(e.in));
        for (let i=1;i<32;i++) {
          const t=i/32,u=1-t,x=u*u*u*p0.x+3*u*u*t*(p0.x+60)+3*u*t*t*(p3.x-60)+t*t*t*p3.x,y=u*u*(1+2*t)*p0.y+t*t*(3-2*t)*p3.y;
          const d=Math.min(Math.hypot(x-cx,y-cy),Math.hypot(x-cx,y-(n.y+heightOf(n)/2)));
          if (d<bd) { bd=d;best=e; }
        }
      }
      return best;
    }
    /* drop a number wire on a node: choose which slider it drives */
    function bindMenu(fromId,toId) {
      const t = node(toId), nums = P.NODES[t.type].params.filter(p => p.t === 'num');
      if (!nums.length) { ctx.notice(P.NODES[t.type].label+' has no sliders to drive.'); return; }
      picker('Drive which slider of '+P.NODES[t.type].label+'?',(s,list,close) => {
        for (const p of nums) { if (s && !p.label.toLowerCase().includes(s)) continue; const b = btn('',() => { close(); edit(() => { const err = P.bind(g,fromId,toId,p.k); if (err) ctx.notice(err); else only(toId); }); },'procitem');
          b.append(el('span',{textContent:p.label}),el('small',{textContent:t.bind?.[p.k] ? 'replaces its current driver' : `${p.min} to ${p.max}`})); list.append(b); }
      },'Drive a slider');
    }
    function copySel() {
      const ids = new Set(selected().filter(id => node(id)?.type !== 'output')); if (!ids.size) return false;
      clip = {nodes:g.nodes.filter(n => ids.has(n.id)).map(n => JSON.parse(JSON.stringify(n))),edges:g.edges.filter(e => ids.has(e.from) && ids.has(e.to)).map(e => ({...e})),shift:0};
      return true;
    }
    function paste() {
      if (!clip?.nodes.length) { ctx.notice('Nothing copied yet. Select nodes and press ⌘/Ctrl C.'); return; }
      clip.shift += 40; const d = clip.shift;
      edit(() => {
        const map = new Map(), made = [];
        for (const n of clip.nodes) { const c = P.createNode(n.type,n.x+d,n.y+d); Object.assign(c.params,JSON.parse(JSON.stringify(n.params))); if (n.bypass) c.bypass = true; map.set(n.id,c.id); g.nodes.push(c); made.push(c); }
        for (const e of clip.edges) P.connect(g,map.get(e.from),map.get(e.to),e.in);
        for (const n of clip.nodes) for (const [k,from] of Object.entries(n.bind || {})) if (map.has(from)) P.bind(g,map.get(from),map.get(n.id),k);
        sels = new Set(made.map(c => c.id)); sel = made[made.length-1]?.id ?? null; selEdge = null;
      });
    }
    const removeSel = () => edit(() => { for (const id of selected()) if (node(id)?.type !== 'output') P.remove(g,id); only(null); });
    /* ---- pointer: move nodes, pan, wire, pinch ---- */
    const touches = new Map(); var pinch = null;
    svg.addEventListener('pointerdown',e => {
      if (e.button > 0 && e.pointerType === 'mouse') return;
      if (e.pointerType === 'touch') { touches.set(e.pointerId,{x:e.clientX,y:e.clientY}); try { svg.setPointerCapture(e.pointerId); } catch {}
        if (touches.size > 2) return;
        if (touches.size === 2) {
          if (drag?.kind === 'node') for (const {m,x0,y0} of drag.group) { m.x = x0; m.y = y0; }
          marquee = null; const [a,b] = [...touches.values()]; pinch = {d:Math.hypot(a.x-b.x,a.y-b.y),k:view.k,vx:view.x,vy:view.y,cx:(a.x+b.x)/2,cy:(a.y+b.y)/2}; drag = null; wire = null; gTemp.replaceChildren(); draw(); return; } }
      const t = e.target; try { svg.setPointerCapture(e.pointerId); } catch {}
      if (t.dataset.out) { selEdge = null; wire = {from:t.dataset.node,x0:e.clientX,y0:e.clientY,moved:false}; return; }
      if (t.dataset.in) {
        if (armed) { const from = armed; armed = null; edit(() => { const err = P.connect(g,from,t.dataset.node,t.dataset.in); if (err) ctx.notice(err); }); return; }
        const e0 = g.edges.find(x => x.to === t.dataset.node && x.in === t.dataset.in); if (e0) wire = {from:e0.from,reconnect:e0,x0:e.clientX,y0:e.clientY,moved:false}; return; }
      if (t.dataset.edge !== undefined) { selEdge = g.edges[+t.dataset.edge]; sel = null; armed = null; draw(); return; }
      const grp = t.closest?.('[data-node]');
      if (grp) {
        const n = node(grp.dataset.node); selEdge = null; armed = null;
        if (multi || e.shiftKey || e.metaKey || e.ctrlKey) { if (sels.has(n.id) && sels.size > 1) { sels.delete(n.id); sel = [...sels].pop(); } else { sels.add(n.id); sel = n.id; } draw(); return; }
        if (!sels.has(n.id)) only(n.id); else sel = n.id;
        const p = toGraph(e); drag = {kind:'node',n,dx:p.x-n.x,dy:p.y-n.y,x0:n.x,y0:n.y,group:selected().map(id => node(id)).map(m => ({m,x0:m.x,y0:m.y})),before:null,moved:false}; draw();
      }
      else if (multi || e.shiftKey) { marquee = {a:toGraph(e),b:toGraph(e)}; selEdge = null; armed = null; }
      else { only(null); selEdge = null; armed = null; drag = {kind:'pan',sx:e.clientX,sy:e.clientY,vx:view.x,vy:view.y}; draw(); }
    });
    svg.addEventListener('pointermove',e => {
      lastPt = toGraph(e);
      if (touches.has(e.pointerId)) touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if (marquee) { marquee.b = toGraph(e); const x = Math.min(marquee.a.x,marquee.b.x),y = Math.min(marquee.a.y,marquee.b.y); gTemp.replaceChildren(sv('rect',{x,y,width:Math.abs(marquee.b.x-marquee.a.x),height:Math.abs(marquee.b.y-marquee.a.y),class:'pmarquee'})); return; }
      if (pinch && touches.size === 2) { const [a,b] = [...touches.values()],k = Math.max(.25,Math.min(2.5,pinch.k*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(pinch.d,1))),r = svg.getBoundingClientRect(),gx = (pinch.cx-r.left-pinch.vx)/pinch.k,gy = (pinch.cy-r.top-pinch.vy)/pinch.k; view.k = k; view.x = (a.x+b.x)/2-r.left-gx*k; view.y = (a.y+b.y)/2-r.top-gy*k; apply(); return; }
      if (wire) { if (!wire.moved) { if (Math.hypot(e.clientX-wire.x0,e.clientY-wire.y0) < 7) return; wire.moved = true; draw(); } const p = toGraph(e),a = outPos(node(wire.from)); gTemp.replaceChildren(sv('path',{d:`M ${a.x} ${a.y} C ${a.x+60} ${a.y} ${p.x-60} ${p.y} ${p.x} ${p.y}`,class:'pwire temp'})); return; }
      if (!drag) return;
      if (drag.kind === 'pan') { view.x = drag.vx+e.clientX-drag.sx; view.y = drag.vy+e.clientY-drag.sy; apply(); return; }
      const p0 = toGraph(e); void p0;
      const p = toGraph(e); if (!drag.moved) { if (Math.hypot(p.x-drag.n.x-drag.dx,p.y-drag.n.y-drag.dy) < 4/view.k) return; drag.moved = true; drag.before = ctx.begin(); }
      const ddx = Math.round(p.x-drag.dx)-drag.x0, ddy = Math.round(p.y-drag.dy)-drag.y0;
      for (const q of drag.group) { q.m.x = q.x0+ddx; q.m.y = q.y0+ddy; }
      drag.hot = drag.group.length === 1 ? wireUnder(drag.n) : null; draw();
    });
    const end = e => {
      touches.delete(e.pointerId); if (touches.size < 2) pinch = null;
      if (marquee) {
        const m = marquee; marquee = null; gTemp.replaceChildren();
        const x0 = Math.min(m.a.x,m.b.x),x1 = Math.max(m.a.x,m.b.x),y0 = Math.min(m.a.y,m.b.y),y1 = Math.max(m.a.y,m.b.y);
        for (const n of g.nodes) if (n.x < x1 && n.x+W > x0 && n.y < y1 && n.y+heightOf(n) > y0) sels.add(n.id);
        sel = [...sels].pop() ?? null; draw(); return;
      }
      if (wire) {
        const w = wire, target = document.elementFromPoint(e.clientX,e.clientY), port = target?.closest?.('[data-in]'); wire = null; gTemp.replaceChildren();
        if (!w.moved) { if (w.reconnect) { selEdge = w.reconnect; sel = null; } else armed = armed === w.from ? null : w.from; draw(); return; }   /* a tap: arm the output (or select the wire) */
        if (e.type === 'pointercancel') { draw(); return; }
        if (!port) {
          const body = target?.closest?.('[data-node]'), out = P.NODES[node(w.from)?.type]?.out;
          if (body && body.dataset.node !== w.from && out === 'number' && !w.reconnect) { draw(); bindMenu(w.from,body.dataset.node); return; }   /* number onto a node: drive a slider */
          if (!body && target?.closest?.('svg') === svg && !w.reconnect) { draw(); addMenu({from:w.from,at:toGraph(e)}); return; }            /* onto empty space: add a connected node there */
          draw(); return;
        }
        edit(() => { const old = w.reconnect; if (old && old.to === port.dataset.node && old.in === port.dataset.in) return; const keep = g.edges.slice();
          if (old) g.edges = g.edges.filter(x => x !== old); const err = P.connect(g,w.from,port.dataset.node,port.dataset.in); if (err) { g.edges = keep; ctx.notice(err); } });   /* reconnect is one step; a refused one restores the old wire */
        return;
      }
      if (drag && drag.kind === 'node' && drag.moved) {
        const hot = drag.hot, n = drag.n;
        if (e.type === 'pointercancel') { for (const q of drag.group) { q.m.x = q.x0; q.m.y = q.y0; } draw(); drag = null; return; }
        if (hot) { const err = P.splice(g,hot,n.id); if (err) ctx.notice(err); else ctx.notice('Node inserted on cable.'); }                                                                  /* move + insert-on-wire: one undo step */
        ctx.end(drag.before); draw();
      }
      drag = null;
    };
    svg.addEventListener('pointerup',end); svg.addEventListener('pointercancel',end);
    function graphCommands(x,y,hit,at) {
      if (!ctx.contextMenu) return;
      cur(); const n=node(hit.node),ed=g.edges[hit.edge],acts=[];
      if (n) {
        only(n.id);selEdge=null;draw();
        if (n.type !== 'output') acts.push([n.bypass?'Enable node':'Bypass node',()=>edit(()=>{n.bypass=!n.bypass;})],['Duplicate node',()=>{if(copySel())paste();}],['Delete node',removeSel]);
        if (P.NODES[n.type].out) acts.push(['Connect output…',connectMenu]);
        acts.push(['Frame node',()=>fit([n])]);
      } else if (ed) {
        only(null); selEdge=ed;draw();
        acts.push(['Insert node…',()=>addMenu({edge:ed})],['Disconnect cable',()=>edit(()=>{g.edges=g.edges.filter(e=>e!==ed);selEdge=null;})]);
      } else acts.push(['Add node…',()=>addMenu({at})],['Paste nodes',paste]);
      acts.push(['Fit graph',()=>fit()]);
      ctx.contextMenu.show(x,y,acts);
    }
    let press=null,contextAt=0;
    const targetAt=t=>({node:t.closest?.('[data-node]')?.dataset.node,edge:t.closest?.('[data-edge]')?.dataset.edge});
    const stopPress=()=>{clearTimeout(press?.timer);press=null;};
    svg.addEventListener('pointerdown',e=>{
      stopPress();if(e.pointerType!=='touch' || touches.size!==1) return;
      const target=targetAt(e.target),at=toGraph(e),x=e.clientX,y=e.clientY;
      press={x,y,timer:setTimeout(()=>{press=null;contextAt=Date.now();drag=null;wire=null;marquee=null;armed=null;gTemp.replaceChildren();navigator.vibrate?.(12);graphCommands(x,y,target,at);},500)};
    });
    svg.addEventListener('pointermove',e=>{if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10)stopPress();},true);
    svg.addEventListener('pointerup',stopPress);svg.addEventListener('pointercancel',stopPress);
    svg.addEventListener('contextmenu',e=>{
      e.preventDefault();e.stopPropagation();stopPress();
      if(Date.now()-contextAt<650)return; graphCommands(e.clientX,e.clientY,targetAt(e.target),toGraph(e));
    });
    svg.addEventListener('dblclick',e => { if (e.target.closest?.('[data-node]')) { const id = e.target.closest('[data-node]').dataset.node; fit([node(id)]); return; } addMenu({at:toGraph(e)}); });
    svg.addEventListener('wheel',e => { e.preventDefault(); const r = svg.getBoundingClientRect(),gx = (e.clientX-r.left-view.x)/view.k,gy = (e.clientY-r.top-view.y)/view.k,k = Math.max(.25,Math.min(2.5,view.k*Math.exp(-e.deltaY*.0015))); view.k = k; view.x = e.clientX-r.left-gx*k; view.y = e.clientY-r.top-gy*k; apply(); },{passive:false});
    root.addEventListener('keydown',e => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === 'Escape') { e.stopPropagation(); if (wire || armed || selEdge || marquee) { wire = null; armed = null; selEdge = null; marquee = null; gTemp.replaceChildren(); draw(); } else if (root.classList.contains('max')) expandBtn.click(); else if (sels.size > 1) { only(sel); draw(); } else done(); }
      else if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { e.preventDefault();e.stopPropagation();const r=svg.getBoundingClientRect();graphCommands(r.x+r.width/2,r.y+r.height/2,{node:sel,edge:g.edges.indexOf(selEdge)},lastPt); }
      else if (e.key === '/' || e.key === 'Tab' || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); e.stopPropagation(); addMenu(selEdge ? {edge:selEdge} : e.key === 'Tab' && lastPt ? {at:lastPt} : {}); }
      else if ((e.metaKey || e.ctrlKey) && ['c','v','d','a','x'].includes(e.key.toLowerCase())) {
        e.preventDefault(); e.stopPropagation(); const k = e.key.toLowerCase();
        if (k === 'c') { if (copySel()) ctx.notice(clip.nodes.length+' node'+(clip.nodes.length > 1 ? 's' : '')+' copied.'); }
        if (k === 'x') { if (copySel()) removeSel(); }
        if (k === 'v') paste();
        if (k === 'd') { if (copySel()) paste(); }
        if (k === 'a') { sels = new Set(g.nodes.map(n => n.id)); sel = g.nodes[0]?.id ?? null; draw(); }
      }
      else if (e.key.toLowerCase() === 'b' && !e.metaKey && !e.ctrlKey && selected().length) { e.preventDefault(); e.stopPropagation(); edit(() => { const ns = selected().map(node).filter(n => n && n.type !== 'output'); const on = !ns.every(n => n.bypass); for (const n of ns) n.bypass = on; }); }
      else if (e.key.toLowerCase() === 'f' && !e.metaKey && !e.ctrlKey) { e.preventDefault(); e.stopPropagation(); fit(selected().map(node).filter(Boolean)); }
      else if (e.key.toLowerCase() === 'c' && !e.metaKey && !e.ctrlKey && sel && node(sel) && P.NODES[node(sel).type].out) { e.preventDefault(); e.stopPropagation(); connectMenu(); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && selEdge) { e.preventDefault(); e.stopPropagation(); edit(() => { g.edges = g.edges.filter(x => x !== selEdge); selEdge = null; }); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && selected().length) { e.preventDefault(); e.stopPropagation(); removeSel(); }
    });
    const done = () => { observer.disconnect(); clearInterval(ticker); stopPress(); sampleQueue.clear(); if (sampleFrame) cancelAnimationFrame(sampleFrame); root.remove(); document.body.classList.remove('procgraph-open'); P.setPeekAll?.(false); ctx.close?.(); };
    document.body.classList.add('procgraph-open'); P.setPeekAll?.(true);
    const expandBtn = btn('Expand',() => { const on = root.classList.toggle('max'); expandBtn.textContent = on ? 'Exit full screen' : 'Expand'; requestAnimationFrame(() => fit()); },'softbtn compact','Show the graph full screen');
    const multiBtn = btn('Multi',() => {
      multi = !multi;
      multiBtn.setAttribute('aria-pressed',String(multi));
    },'softbtn compact','Select multiple nodes');
    const pin = btn('Pin preview',() => {
      if (pinned) pinned = null;
      else if (node(sel) && hasThumb(node(sel))) pinned = sel;
      else return ctx.notice('Select an image or mask to pin its preview.');
      draw();
    });
    const inspect = btn('Edit',() => {
      inspect.setAttribute('aria-expanded',String(root.classList.toggle('inspecting')));
    },'softbtn compact procinspect','Toggle node inspector');
    inspect.setAttribute('aria-expanded','false');
    top.append(el('b',{textContent:'Procedural graph'}),status,btn('+ Node',addMenu,'softbtn compact pri'),btn('Fit',() => fit()),inspect,multiBtn,expandBtn,pin,btn('Connect…',() => { if (sel && node(sel) && P.NODES[node(sel).type].out) connectMenu(); else ctx.notice('Select a node with an output first.'); },'softbtn compact'),
      (() => { const s = el('select',{className:'field',ariaLabel:'Start from a template'}); s.append(el('option',{value:'',textContent:'Template…'})); for (const k of Object.keys(P.templates)) s.append(el('option',{value:k,textContent:k})); s.onchange = () => { if (!s.value) return; edit(() => { layer.graph = P.templates[s.value](); only(null); pinned = armed = selEdge = null; }); g = layer.graph; s.value = ''; fit(); }; return s; })(),
      (() => { const gpuOK = typeof StudioProcGPU !== 'undefined' && !!StudioProcGPU.get(), s = el('select',{className:'field',ariaLabel:'Where the graph runs',title:gpuOK ? 'GPU runs most nodes 25 to 100 times faster. CPU is the fallback for older devices.' : 'This browser has no WebGL2, so the graph runs on the CPU.'});
        s.append(el('option',{value:'gpu',textContent:'GPU',selected:gpuOK && g.cpu !== true,disabled:!gpuOK}),el('option',{value:'cpu',textContent:'CPU',selected:!gpuOK || g.cpu === true}));
        s.onchange = () => edit(() => { if (s.value === 'cpu') g.cpu = true; else delete g.cpu; }); return s; })(),
      (() => { const s = el('select',{className:'field',ariaLabel:'Resolution'}); const gpuOK = typeof StudioProcGPU !== 'undefined' && !!StudioProcGPU.get(); for (const r of [240,360,480,720,...(gpuOK ? [1080,1440,2160] : [])]) s.append(el('option',{value:r,textContent:r+' px',selected:g.res === r})); if (g.res > 720 && !gpuOK) s.append(el('option',{value:g.res,textContent:g.res+' px',selected:true})); s.onchange = () => edit(() => { g.res = +s.value; }); return s; })(),
      ...(ctx.embedded ? [] : [btn('Done',done,'softbtn compact pri')]));
    root.append(top,hint,el('div',{className:'procmain'},svg,el('div',{className:'procright'},preview,side))); host.append(root);
    const observer = new ResizeObserver(() => { if (!drag && !pinch && !wire) fit(); });
    observer.observe(svg);
    ctx.onFrame = draw; ticker = setInterval(() => { if (!root.isConnected) { clearInterval(ticker); document.body.classList.remove('procgraph-open'); } else { outTick++; paintPreview(); paintThumbs(); } },250);
    draw();ctx.live(); requestAnimationFrame(() => { fit(); svg.focus(); });
    return {close:done,redraw:draw,fit:() => fit()};
  }
  return {open};
})();
