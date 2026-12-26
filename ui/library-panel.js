/* The Library panel: one browser for n0ise Library items, the same in every tool and on the Library page.
   n0LibraryPanel.open({title, kinds, act:{kind:[label,fn(item)]}, page:false}) shows it as an overlay (or fills `page` element).
   Tabs per kind, search, thumbnails, rename, move to trash, restore and delete for good. Hosts pass what "use" means for each kind. */
(() => {
  if (window.n0LibraryPanel) return;
  const css = `
.nlib{display:flex;flex-direction:column;min-height:0;color:var(--n-ink,#ede8df);font:400 13px/1.35 var(--f-ui,system-ui,sans-serif)}
.nlib-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:12px 16px;border-bottom:1px solid var(--n-line,#ffffff16)}
.nlib-bar input[type=search]{flex:1 1 180px;min-width:0;min-height:40px;padding:0 14px;border-radius:999px;border:1px solid var(--n-line-2,#ffffff26);background:rgba(0,0,0,.28);color:inherit;font:inherit}
.nlib-tabs{display:flex;gap:2px;padding:3px;border-radius:999px;background:rgba(0,0,0,.28);border:1px solid var(--n-line,#ffffff16);overflow-x:auto;scrollbar-width:none;max-width:100%}
.nlib-tabs::-webkit-scrollbar{display:none}
.nlib-tabs button{flex:none;min-height:36px;padding:0 12px;border:0;border-radius:999px;background:transparent;color:var(--n-mute,#aeaaa4);font:600 12px var(--f-ui,system-ui);cursor:pointer;white-space:nowrap}
.nlib-tabs button[aria-pressed=true]{background:var(--n-raise-2,#33312e);color:var(--n-ink,#ede8df)}
.nlib-tabs button small{opacity:.6;margin-left:4px;font-weight:500}
.nlib-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;padding:16px;overflow:auto;min-height:0;align-content:start}
.nlib-card{position:relative;display:flex;flex-direction:column;border-radius:14px;background:var(--n-panel,#1b1a19);border:1px solid var(--n-line,#ffffff16);overflow:hidden;transition:border-color .15s,transform .15s}
.nlib-card:hover{border-color:var(--n-line-2,#ffffff26)}
.nlib-card:focus-within{outline:2px solid var(--n-acc,#e9dfcb);outline-offset:2px}
.nlib-art{aspect-ratio:4/3;display:grid;place-items:center;background:#0c0b0b;border:0;padding:0;cursor:pointer;color:var(--n-mute,#aeaaa4);font:600 28px var(--f-display,system-ui)}
.nlib-art img{width:100%;height:100%;object-fit:cover;display:block}
@media(pointer:coarse){.nlib-tabs button,.nlib-bar input[type=search]{min-height:44px}.nlib-tabs button{min-width:52px;font-size:13px}.nlib-bar input[type=search]{font-size:16px}}
.nlib-meta{display:flex;align-items:center;gap:6px;padding:8px 6px 8px 10px;min-height:44px}
.nlib-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
.nlib-sub{display:block;color:var(--n-dim,#8b8782);font:500 10.5px var(--f-mono,ui-monospace,monospace);font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nlib-more{flex:none;width:44px;height:44px;margin:-4px -6px -4px 0;border-radius:999px;border:0;background:transparent;color:var(--n-mute,#aeaaa4);cursor:pointer;font:700 16px system-ui}
.nlib-more:hover{background:var(--n-raise,#2a2926);color:var(--n-ink,#ede8df)}
.nlib-menu{position:absolute;right:6px;bottom:48px;z-index:2;display:flex;flex-direction:column;min-width:150px;padding:4px;border-radius:12px;background:var(--n-raise,#2a2926);border:1px solid var(--n-line-2,#ffffff26);box-shadow:0 12px 32px rgba(0,0,0,.5)}
.nlib-menu button{min-height:40px;padding:0 12px;border:0;border-radius:8px;background:transparent;color:inherit;text-align:left;font:inherit;cursor:pointer}
.nlib-menu button:hover,.nlib-menu button:focus-visible{background:var(--n-raise-2,#33312e)}
.nlib-menu .danger{color:var(--n-err,#ff6b5e)}
.nlib-empty{grid-column:1/-1;padding:48px 16px;text-align:center;color:var(--n-mute,#aeaaa4)}
.nlib-empty b{display:block;color:var(--n-ink,#ede8df);font:700 18px var(--f-display,system-ui);margin-bottom:6px}
.nlib-overlay{position:fixed;inset:0;z-index:2000;display:grid;place-items:center;background:rgba(0,0,0,.55);padding:max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))}
.nlib-box{width:min(960px,100%);height:min(720px,100%);display:flex;flex-direction:column;border-radius:20px;overflow:hidden;background:var(--g-grain,none),var(--g-fill-strong,#1b1a19f2);-webkit-backdrop-filter:blur(24px) saturate(1.4);backdrop-filter:blur(24px) saturate(1.4);border:1px solid var(--n-line-2,#ffffff26);box-shadow:0 24px 80px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.12)}
.nlib-head{display:flex;align-items:center;gap:10px;padding:14px 16px 4px}
.nlib-head h2{flex:1;margin:0;font:700 20px/1.1 var(--f-display,system-ui)}
.nlib-head button{min-height:40px;padding:0 16px;border-radius:999px;border:1px solid var(--n-line-2,#ffffff26);background:transparent;color:inherit;font:600 13px var(--f-ui,system-ui);cursor:pointer}
.nlib-head button.primary{background:var(--n-acc,#e9dfcb);color:var(--n-on-acc,#171614);border-color:transparent}
@media(max-width:640px){.nlib-box{height:100%;border-radius:16px}.nlib-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;padding:12px}}
@media(prefers-reduced-motion:reduce){.nlib-card{transition:none}}`;
  const style = () => { if (document.getElementById('nlib-css')) return; const s = document.createElement('style'); s.id = 'nlib-css'; s.textContent = css; document.head.append(s); };
  const el = (t,p = {},...kids) => { const e = Object.assign(document.createElement(t),p); for (const k of kids) if (k != null) e.append(k); return e; };
  const ago = t => { const s = (Date.now()-t)/1000; return s < 60 ? 'just now' : s < 3600 ? Math.round(s/60)+' min ago' : s < 86400 ? Math.round(s/3600)+' h ago' : new Date(t).toLocaleDateString(); };
  const FROM = {studio:'Studio',effects:'Effects','3d':'3D',lab:'Lab',board:'Board',hub:'Hub'};
  const fromName = f => FROM[String(f).replace(/(-app)?\.html$/,'').replace(/^studio-app$/,'studio')] || f || 'n0ise';

  function art(it) {
    const b = el('button',{className:'nlib-art',type:'button',ariaLabel:'Use '+it.name});
    if (it.thumb) b.append(el('img',{src:it.thumb,alt:'',loading:'lazy',decoding:'async'}));
    else if (it.kind === 'colour') b.style.background = it.data?.hex || '#000';
    else if (it.kind === 'palette') { b.style.cssText = 'display:flex;padding:0'; for (const c of (it.data?.colours || []).slice(0,8)) b.append(el('span',{style:`flex:1;align-self:stretch;background:${c}`})); }
    else b.textContent = ({look:'◐',material:'◍',graph:'⌗',sketch:'∿',mesh:'◇',font:'Aa',brush:'✎'})[it.kind] || '·';
    return b;
  }
  /* mount the browser into `host`; returns {refresh, destroy} */
  function mount(host,o = {}) {
    style(); const L = window.n0Library; let tab = o.kinds?.length === 1 ? o.kinds[0] : 'all', q = '', showTrash = false, menuFor = null;
    const root = el('div',{className:'nlib'}); host.append(root); root.style.cssText = 'flex:1;min-height:0';
    const search = el('input',{type:'search',placeholder:'Search the Library',ariaLabel:'Search the Library'}), tabs = el('div',{className:'nlib-tabs',role:'group',ariaLabel:'Kinds'}), grid = el('div',{className:'nlib-grid'});
    root.append(el('div',{className:'nlib-bar'},tabs,search),grid);
    search.oninput = () => { q = search.value.trim().toLowerCase(); draw(); };
    const allowed = it => !o.kinds || o.kinds.includes(it.kind);
    function draw() {
      const items = L.cached(null,{trashed:showTrash}).filter(allowed), counts = {};
      for (const it of items) counts[it.kind] = (counts[it.kind] || 0)+1;
      tabs.replaceChildren();
      const tb = (k,label,n) => { const b = el('button',{type:'button'},label,n != null ? el('small',{textContent:n}) : null); b.setAttribute('aria-pressed',String(tab === k)); b.onclick = () => { tab = k; draw(); }; tabs.append(b); };
      if (!o.kinds || o.kinds.length > 1) tb('all','All',items.length);
      for (const k of Object.keys(L.KINDS)) if (counts[k] || (o.kinds?.includes(k))) tb(k,L.KINDS[k],counts[k] || 0);
      const tr = el('button',{type:'button',textContent:showTrash ? 'Back' : 'Trash'}); tr.onclick = () => { showTrash = !showTrash; tab = 'all'; draw(); }; tabs.append(tr);
      const shown = items.filter(it => (tab === 'all' || it.kind === tab) && (!q || (it.name+' '+it.kind+' '+(it.tags || []).join(' ')+' '+fromName(it.from)).toLowerCase().includes(q)));
      grid.replaceChildren();
      if (!shown.length) { grid.append(el('div',{className:'nlib-empty'},el('b',{textContent:showTrash ? 'Trash is empty' : q ? 'Nothing matches' : 'Nothing here yet'}),showTrash || q ? '' : (o.empty || 'Save colours, looks, images and materials from any tool and they appear here, in every tool.'))); return; }
      for (const it of shown) {
        const use = o.act?.[it.kind] || o.act?.['*'], a = art(it);
        a.onclick = () => { if (showTrash) return; if (use) use[1](it); };
        if (!use || showTrash) a.style.cursor = 'default';
        const more = el('button',{className:'nlib-more',type:'button',textContent:'⋯',ariaLabel:'More for '+it.name,ariaHasPopup:'menu'});
        const card = el('div',{className:'nlib-card'},a,el('div',{className:'nlib-meta'},el('span',{className:'nlib-name',title:it.name},it.name,el('span',{className:'nlib-sub',textContent:`${L.KINDS[it.kind] || it.kind} · ${fromName(it.from)} · ${ago(it.updated)}${it.rev > 1 ? ' · v'+it.rev : ''}`})),more));
        more.onclick = e => { e.stopPropagation(); menuFor = menuFor === it.id ? null : it.id; draw(); };
        if (menuFor === it.id) {
          const m = el('div',{className:'nlib-menu',role:'menu'}), mi = (t,f,cls) => { const b = el('button',{type:'button',role:'menuitem',textContent:t,className:cls || ''}); b.onclick = async e => { e.stopPropagation(); menuFor = null; await f(); draw(); }; m.append(b); };
          if (showTrash) { mi('Restore',() => L.trash(it.id,false)); mi('Delete for good',() => confirm(`Delete “${it.name}” for good? This cannot be undone.`) && L.purge(it.id),'danger'); }
          else { if (use) mi(use[0],() => use[1](it)); for (const [k,f] of Object.entries(o.extra?.[it.kind] || {})) mi(k,() => f(it)); mi('Rename',async () => { const n = prompt('Name',it.name); if (n && n.trim()) await L.put({...await L.get(it.id),name:n.trim()}); }); mi('Move to trash',() => L.trash(it.id),'danger'); }
          card.append(m); requestAnimationFrame(() => m.querySelector('button')?.focus());
        }
        grid.append(card);
      }
    }
    const off = L.on(() => draw()); L.ready.then(draw); draw();
    root.addEventListener('keydown',e => { if (e.key === 'Escape' && menuFor) { e.stopPropagation(); menuFor = null; draw(); } });
    return {refresh:draw,destroy:() => { off(); root.remove(); },search};
  }
  function open(o = {}) {
    style(); document.querySelector('.nlib-overlay')?.remove();
    const ov = el('div',{className:'nlib-overlay',role:'dialog',ariaModal:'true',ariaLabel:o.title || 'Library'}), box = el('div',{className:'nlib-box'});
    const close = () => { m.destroy(); ov.remove(); document.removeEventListener('keydown',key,true); prev?.focus?.(); };
    const head = el('div',{className:'nlib-head'},el('h2',{textContent:o.title || 'Library'}));
    for (const [label,f,primary] of o.buttons || []) { const b = el('button',{type:'button',textContent:label,className:primary ? 'primary' : ''}); b.onclick = () => f(close); head.append(b); }
    const x = el('button',{type:'button',textContent:'Close'}); x.onclick = close; head.append(x);
    box.append(head); ov.append(box); document.body.append(ov);
    const prev = document.activeElement, wrapAct = {}; for (const [k,[label,f]] of Object.entries(o.act || {})) wrapAct[k] = [label,it => { if (f(it) !== false) close(); }];
    const m = mount(box,{...o,act:wrapAct});
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
    document.addEventListener('keydown',key,true); ov.addEventListener('pointerdown',e => { if (e.target === ov) close(); });
    requestAnimationFrame(() => m.search.focus());
    return {close};
  }
  window.n0LibraryPanel = {open,mount};
})();
