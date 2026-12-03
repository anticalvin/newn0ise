'use strict';
/* Studio workspace layout model. Pure data and pure functions, no DOM: validated, versioned, testable in node.

   layout  = {version:1, locked, edges:{left,right}, hidden:[panelId], last:{panelId:spot}, toolbar:{edge,order,hidden}}
   toolbar = the tool strip: which canvas edge it sits on, tool order (empty = natural order) and hidden tools. Tool ids are the
             stable data-tool names (select, brush, pen, ...); Select can never be hidden.
   edge    = {size:px, groups:[group]}              groups stack top to bottom; an edge with no groups is not drawn
   group   = {tabs:[panelId], active:panelId, weight} a tab group; weight is its share of the edge's height
   store   = {version:1, active, working:{desktop,phone}, presets:{name:{desktop,phone}}, drafts:{name:layout}}

   Panel ids and edge names are stable. `phone` is reserved: the phone arrangement is kept apart from the desktop one inside
   the same named workspace, so crossing a breakpoint never rewrites either.
   Workspace state belongs to the app (localStorage), never to the project file, so moving a panel adds no artwork history. */
const StudioLayout = (() => {
  const VERSION = 1, EDGES = ['left','right'];
  const PANELS = Object.freeze({
    layers:{title:'Layers',home:'left'},
    inspector:{title:'Inspector',home:'right'}
  });
  const IDS = Object.keys(PANELS);
  const SIZE = Object.freeze({min:140,max:460,left:194,right:220});
  const WEIGHT = Object.freeze({min:.15,max:6});
  const clone = o => JSON.parse(JSON.stringify(o));
  const num = (v,lo,hi,fallback) => typeof v === 'number' && isFinite(v) ? Math.min(hi,Math.max(lo,v)) : fallback;
  const group = (tabs,weight = 1) => ({tabs:[...tabs],active:tabs[0],weight});
  const TB_EDGES = ['top','bottom','left','right'], TB_FIXED = ['select'];
  const defaultToolbar = () => ({edge:'bottom',order:[],hidden:[]});
  const idList = (v,skip = []) => [...new Set(Array.isArray(v) ? v.filter(x => typeof x === 'string' && /^[\w-]{1,40}$/.test(x) && !skip.includes(x)) : [])].slice(0,64);
  function toolbarOf(raw) { const t = raw && typeof raw === 'object' ? raw : {}; return {edge:TB_EDGES.includes(t.edge) ? t.edge : 'bottom',order:idList(t.order),hidden:idList(t.hidden,TB_FIXED)}; }
  const blankEdges = () => ({left:{size:SIZE.left,groups:[]},right:{size:SIZE.right,groups:[]}});

  function defaultLayout() {
    const l = {version:VERSION,locked:false,edges:blankEdges(),hidden:[],last:{},toolbar:defaultToolbar()};
    l.edges.left.groups.push(group(['layers']));
    l.edges.right.groups.push(group(['inspector']));
    return l;
  }
  /* any input in, a safe layout out. Unknown panels are dropped, missing ones come back at their home edge, bad sizes are clamped. */
  function validate(raw) {
    const problems = [];
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {layout:defaultLayout(),problems:['not a layout']};
    if (raw.version !== VERSION) return {layout:defaultLayout(),problems:['unsupported layout version '+raw.version]};
    const l = {version:VERSION,locked:raw.locked === true,edges:blankEdges(),hidden:[],last:{},toolbar:toolbarOf(raw.toolbar)}, seen = new Set();
    for (const edge of EDGES) {
      const src = raw.edges?.[edge];
      l.edges[edge].size = num(src?.size,SIZE.min,SIZE.max,SIZE[edge]);
      if (src && !Array.isArray(src.groups)) problems.push(edge+' groups');
      for (const g of Array.isArray(src?.groups) ? src.groups : []) {
        const tabs = (Array.isArray(g?.tabs) ? g.tabs : []).filter(id => {
          if (!PANELS[id] || seen.has(id)) { problems.push('dropped panel '+String(id)); return false; }
          seen.add(id); return true;
        });
        if (!tabs.length) continue;
        l.edges[edge].groups.push({tabs,active:tabs.includes(g.active) ? g.active : tabs[0],weight:num(g.weight,WEIGHT.min,WEIGHT.max,1)});
      }
    }
    for (const id of Array.isArray(raw.hidden) ? raw.hidden : []) if (PANELS[id] && !seen.has(id)) { seen.add(id); l.hidden.push(id); }
    for (const id of IDS) if (!seen.has(id)) { problems.push('restored panel '+id); l.edges[PANELS[id].home].groups.push(group([id])); }
    for (const [id,s] of Object.entries(raw.last && typeof raw.last === 'object' ? raw.last : {})) {
      if (PANELS[id] && EDGES.includes(s?.edge)) l.last[id] = {edge:s.edge,gi:Math.max(0,Math.min(9,s.gi | 0)),with:PANELS[s.with] ? s.with : null,ti:Math.max(0,Math.min(9,s.ti | 0))};
    }
    return {layout:l,problems};
  }
  function where(l,id) {
    for (const edge of EDGES) for (const [gi,g] of l.edges[edge].groups.entries()) { const ti = g.tabs.indexOf(id); if (ti >= 0) return {edge,gi,ti}; }
    return null;
  }
  const placed = l => EDGES.flatMap(e => l.edges[e].groups.flatMap(g => g.tabs));
  const groupOf = (l,id) => { const w = where(l,id); return w && l.edges[w.edge].groups[w.gi]; };
  function detach(l,id) {   /* removes id from wherever it is; returns where it was */
    const w = where(l,id);
    if (w) {
      const g = l.edges[w.edge].groups[w.gi];
      g.tabs.splice(w.ti,1);
      if (!g.tabs.length) l.edges[w.edge].groups.splice(w.gi,1); else if (g.active === id) g.active = g.tabs[Math.min(w.ti,g.tabs.length-1)];
    }
    l.hidden = l.hidden.filter(h => h !== id);
    return w;
  }
  function move(layout,id,target) {
    if (!PANELS[id] || !target) return layout;
    const l = clone(layout), before = target.with && where(layout,target.with), at = where(layout,id);
    if (target.kind === 'tab' && before && at && before.edge === at.edge && before.gi === at.gi) return layout;   /* already in that group */
    const was = detach(l,id);
    let ref = null;
    if (target.with) {
      if (!PANELS[target.with]) return layout;
      ref = target.with === id ? (was && l.edges[was.edge].groups[was.gi] ? {edge:was.edge,gi:was.gi,ti:was.ti} : null) : where(l,target.with);
      if (!ref) return layout;   /* nothing left to anchor to: a lone panel dropped on itself stays put */
    }
    const place = (edge,gi) => { l.edges[edge].groups.splice(gi,0,group([id])); };
    switch (target.kind) {
      case 'edge': {
        if (!EDGES.includes(target.edge)) return layout;
        place(target.edge,target.at === 'start' ? 0 : l.edges[target.edge].groups.length); break;
      }
      case 'tab': { const g = l.edges[ref.edge].groups[ref.gi]; g.tabs.push(id); g.active = id; break; }
      case 'reorder': {
        const g = l.edges[ref.edge].groups[ref.gi], at = ref.ti+(target.side === 'after' ? 1 : 0);
        g.tabs.splice(Math.min(at,g.tabs.length),0,id); g.active = id; break;
      }
      case 'split': place(ref.edge,ref.gi+(target.side === 'below' ? 1 : 0)); break;
      default: return layout;
    }
    return validate(l).layout;
  }
  function hide(layout,id) {
    if (!PANELS[id] || layout.hidden.includes(id)) return layout;
    const l = clone(layout), w = where(l,id);
    if (!w) return layout;
    const g = l.edges[w.edge].groups[w.gi], others = g.tabs.filter(t => t !== id);
    l.last[id] = {edge:w.edge,gi:w.gi,with:others[0] || null,ti:w.ti};
    detach(l,id); l.hidden.push(id);
    return validate(l).layout;
  }
  function show(layout,id) {
    if (!PANELS[id] || !layout.hidden.includes(id)) return layout;
    const l = clone(layout), s = l.last[id] || {edge:PANELS[id].home,gi:99,with:null,ti:99};
    l.hidden = l.hidden.filter(h => h !== id);
    const anchor = s.with && where(l,s.with);
    if (anchor) { const g = l.edges[anchor.edge].groups[anchor.gi]; g.tabs.splice(Math.min(s.ti,g.tabs.length),0,id); g.active = id; }
    else l.edges[s.edge].groups.splice(Math.min(s.gi,l.edges[s.edge].groups.length),0,group([id]));
    delete l.last[id];
    return validate(l).layout;
  }
  const toggle = (l,id) => l.hidden.includes(id) ? show(l,id) : hide(l,id);
  function setActive(layout,id) {
    const g = groupOf(layout,id);
    if (!g || g.active === id) return layout;
    const l = clone(layout); groupOf(l,id).active = id; return l;
  }
  function resizeEdge(layout,edge,size) {
    if (!EDGES.includes(edge)) return layout;
    const l = clone(layout); l.edges[edge].size = Math.round(num(size,SIZE.min,SIZE.max,SIZE[edge])); return l;
  }
  /* move the splitter between group i and i+1 by `share` of the pair's combined weight */
  function resizeGroups(layout,edge,i,share) {
    const gs = layout.edges[edge]?.groups;
    if (!gs || !gs[i] || !gs[i+1] || !isFinite(share)) return layout;
    const l = clone(layout), [a,b] = [l.edges[edge].groups[i],l.edges[edge].groups[i+1]], sum = a.weight+b.weight;
    const wa = Math.min(sum-WEIGHT.min,Math.max(WEIGHT.min,a.weight+share*sum));
    a.weight = Math.round(wa*1000)/1000; b.weight = Math.round((sum-wa)*1000)/1000;
    return l;
  }
  const setLocked = (l,on) => l.locked === !!on ? l : {...clone(l),locked:!!on};
  /* ---- toolbar ---- */
  const setToolbarEdge = (l,edge) => !TB_EDGES.includes(edge) || l.toolbar.edge === edge ? l : {...clone(l),toolbar:{...clone(l.toolbar),edge}};
  /* the order actually drawn: saved order first (only tools that exist), then any others in their natural order */
  const toolOrder = (l,all) => [...l.toolbar.order.filter(id => all.includes(id)),...all.filter(id => !l.toolbar.order.includes(id))];
  function moveTool(l,id,delta,all) {
    const o = toolOrder(l,all), i = o.indexOf(id), j = i+delta;
    if (i < 0 || j < 0 || j >= o.length || !delta) return l;
    [o[i],o[j]] = [o[j],o[i]];
    return {...clone(l),toolbar:{...clone(l.toolbar),order:o}};
  }
  function setToolShown(l,id,shown) {
    if (TB_FIXED.includes(id) || typeof id !== 'string') return l;
    const has = l.toolbar.hidden.includes(id);
    if (shown !== has) return l;
    return {...clone(l),toolbar:{...clone(l.toolbar),hidden:shown ? l.toolbar.hidden.filter(x => x !== id) : [...l.toolbar.hidden,id]}};
  }
  const resetToolbar = l => ({...clone(l),toolbar:defaultToolbar()});

  /* what counts as "the arrangement": placement, sizes, visibility. Not the lock and not the reopen memory. */
  const canon = l => { const c = validate(l).layout; return JSON.stringify([c.edges,c.hidden,c.toolbar]); };
  const equals = (a,b) => canon(a) === canon(b);
  /* the same choices the drag targets give, as menu entries, so nothing needs a pointer */
  function moves(layout,id) {
    const out = [], w = where(layout,id);
    if (!w) return out;
    for (const e of EDGES) {
      const only = layout.edges[e].groups.length === 1 && layout.edges[e].groups[0].tabs.length === 1 && layout.edges[e].groups[0].tabs[0] === id;
      if (!only) out.push({label:'Dock on the '+e,target:{kind:'edge',edge:e,at:'end'}});
    }
    for (const other of placed(layout)) {
      if (other === id) continue;
      const same = groupOf(layout,other) === groupOf(layout,id);
      if (!same) out.push({label:'Tab with '+PANELS[other].title,target:{kind:'tab',with:other}});
      out.push({label:'Stack above '+PANELS[other].title,target:{kind:'split',with:other,side:'above'}},{label:'Stack below '+PANELS[other].title,target:{kind:'split',with:other,side:'below'}});
    }
    const g = groupOf(layout,id);
    if (g.tabs.length > 1) {
      if (w.ti > 0) out.push({label:'Move tab earlier',target:{kind:'reorder',with:g.tabs[w.ti-1],side:'before'}});
      if (w.ti < g.tabs.length-1) out.push({label:'Move tab later',target:{kind:'reorder',with:g.tabs[w.ti+1],side:'after'}});
      out.push({label:'Pull out into its own panel',target:{kind:'split',with:id,side:'below'}});
    }
    return out;
  }

  /* ---- named workspaces ---- */
  const BUILTIN = ['Studio Default','Tabbed','Canvas Focus'];
  function builtin(name) {
    const l = defaultLayout();
    if (name === 'Tabbed') return validate({...l,edges:{left:{size:194,groups:[]},right:{size:260,groups:[{tabs:['inspector','layers'],active:'inspector',weight:1}]}}}).layout;
    if (name === 'Canvas Focus') return {...l,hidden:['layers','inspector'],edges:{left:{size:194,groups:[]},right:{size:220,groups:[]}},last:{layers:{edge:'left',gi:0,with:null,ti:0},inspector:{edge:'right',gi:0,with:null,ti:0}}};
    return l;
  }
  const slot = (desktop,phone = null) => ({desktop,phone});
  function defaultStore() { return {version:VERSION,active:BUILTIN[0],working:slot(builtin(BUILTIN[0])),presets:{},drafts:{}}; }
  const validName = n => typeof n === 'string' && n.trim().length > 0 && n.trim().length <= 40;
  const phoneOf = p => p && typeof p === 'object' && !Array.isArray(p) ? p : null;
  function loadStore(raw) {
    const s = defaultStore();
    if (!raw || typeof raw !== 'object' || raw.version !== VERSION) return {store:s,problems:['no usable workspace data']};
    const problems = [];
    for (const [name,p] of Object.entries(raw.presets && typeof raw.presets === 'object' ? raw.presets : {})) {
      if (!validName(name) || BUILTIN.includes(name) || !p || typeof p !== 'object') { problems.push('dropped preset '+name); continue; }
      const v = validate(p.desktop); if (v.problems.length) problems.push(name+': '+v.problems.join(', '));
      s.presets[name] = slot(v.layout,phoneOf(p.phone));
    }
    for (const [name,d] of Object.entries(raw.drafts && typeof raw.drafts === 'object' ? raw.drafts : {})) if (BUILTIN.includes(name) || s.presets[name]) s.drafts[name] = validate(d).layout;
    const active = BUILTIN.includes(raw.active) || s.presets[raw.active] ? raw.active : BUILTIN[0];
    s.active = active;
    const w = validate(raw.working?.desktop); if (w.problems.length) problems.push('working: '+w.problems.join(', '));
    s.working = raw.working?.desktop ? slot(w.layout,phoneOf(raw.working?.phone)) : slot(presetLayout(s,active),null);
    return {store:s,problems};
  }
  const presetLayout = (s,name) => BUILTIN.includes(name) ? builtin(name) : s.presets[name]?.desktop || builtin(BUILTIN[0]);
  const presetPhone = (s,name) => BUILTIN.includes(name) ? null : s.presets[name]?.phone || null;
  const names = s => [...BUILTIN,...Object.keys(s.presets).sort((a,b) => a.localeCompare(b))];
  const isBuiltin = n => BUILTIN.includes(n);
  const modified = s => !equals(s.working.desktop,presetLayout(s,s.active));
  const withWorking = (s,desktop) => ({...s,working:{...s.working,desktop}});
  function switchTo(s,name) {
    if (!names(s).includes(name) || name === s.active) return s;
    const n = clone(s);
    if (modified(s)) n.drafts[s.active] = clone(s.working.desktop);   /* leaving a changed workspace keeps your place in it */
    n.active = name;
    n.working = slot(clone(n.drafts[name] || presetLayout(s,name)),presetPhone(s,name));
    return n;
  }
  function uniqueName(s,base) {
    const taken = new Set(names(s).map(n => n.toLowerCase())), root = base.trim().slice(0,34) || 'My Studio';
    if (!taken.has(root.toLowerCase())) return root;
    for (let i = 2; ; i++) if (!taken.has((root+' '+i).toLowerCase())) return root+' '+i;
  }
  const clash = (s,name,except) => names(s).some(n => n !== except && n.toLowerCase() === name.trim().toLowerCase());
  function saveAs(s,name) {
    if (!validName(name)) return {store:s,error:'Give the workspace a name of 1 to 40 characters.'};
    if (clash(s,name)) return {store:s,error:'A workspace called "'+name.trim()+'" already exists. Pick another name, or choose it and use Update.'};
    const n = clone(s), t = name.trim();
    n.presets[t] = slot(clone(s.working.desktop),clone(s.working.phone)); n.active = t; delete n.drafts[t];
    return {store:n};
  }
  function update(s) {
    if (isBuiltin(s.active)) return {store:s,error:'Studio Default, Tabbed and Canvas Focus are built in. Use Save as to keep your own.'};
    const n = clone(s); n.presets[s.active] = slot(clone(s.working.desktop),clone(s.working.phone)); delete n.drafts[s.active];
    return {store:n};
  }
  function rename(s,from,to) {
    if (isBuiltin(from) || !s.presets[from]) return {store:s,error:'Built-in workspaces cannot be renamed.'};
    if (!validName(to)) return {store:s,error:'Give the workspace a name of 1 to 40 characters.'};
    if (clash(s,to,from)) return {store:s,error:'A workspace called "'+to.trim()+'" already exists.'};
    const n = clone(s), t = to.trim();
    n.presets[t] = n.presets[from]; delete n.presets[from];
    if (n.drafts[from]) { n.drafts[t] = n.drafts[from]; delete n.drafts[from]; }
    if (n.active === from) n.active = t;
    return {store:n};
  }
  function duplicate(s,from,to) {
    if (!names(s).includes(from)) return {store:s,error:'That workspace no longer exists.'};
    const name = to || uniqueName(s,from+' copy');
    if (!validName(name) || clash(s,name)) return {store:s,error:'A workspace called "'+name+'" already exists.'};
    const n = clone(s), t = name.trim();
    const src = from === s.active ? s.working : slot(presetLayout(s,from),presetPhone(s,from));
    n.presets[t] = slot(clone(src.desktop),clone(src.phone));   /* a duplicate of the open workspace copies what you see now */
    return {store:n,name:t};
  }
  function remove(s,name) {
    if (isBuiltin(name) || !s.presets[name]) return {store:s,error:'Built-in workspaces cannot be deleted.'};
    const n = clone(s); delete n.presets[name]; delete n.drafts[name];
    if (n.active === name) { n.active = BUILTIN[0]; n.working = slot(builtin(BUILTIN[0])); }
    return {store:n};
  }
  function resetCurrent(s) {
    const n = clone(s); delete n.drafts[s.active];
    n.working = slot(clone(presetLayout(s,s.active)),presetPhone(s,s.active));
    return n;
  }
  /* Reset Workspace: the way back that always works. Studio Default, nothing kept of the working arrangement. */
  const resetAll = s => ({...clone(s),active:BUILTIN[0],working:slot(builtin(BUILTIN[0])),drafts:{}});
  return {TB_EDGES,TB_FIXED,setToolbarEdge,toolOrder,moveTool,setToolShown,resetToolbar,VERSION,EDGES,PANELS,IDS,SIZE,BUILTIN,defaultLayout,validate,where,placed,move,hide,show,toggle,setActive,resizeEdge,resizeGroups,setLocked,equals,moves,
    builtin,defaultStore,loadStore,presetLayout,names,isBuiltin,modified,withWorking,switchTo,uniqueName,saveAs,update,rename,duplicate,remove,resetCurrent,resetAll};
})();
