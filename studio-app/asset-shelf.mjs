// The shelf browses recipes, not thumbnails baked into the document. Mesh code is loaded only for a chosen mesh.
const shelves = {
  scene: [
    ['torus','Metallic torus','Polished ring · spatial layer'],
    ['vessel','Porcelain vessel','Open ceramic profile · orbit in 3D'],
    ['crystal','Cut gemstone','Six faceted sides · orbit in 3D'],
    ['gear','Brass gear','Twelve teeth · orbit in 3D']
  ],
  generative: [
    ['solar','Solar ink','Radiating warm ink · node graph','Solar ink'],
    ['tidal','Tidal lines','Flowing cool lines · node graph','Tidal lines'],
    ['warp','Pattern warp','Turning rings · keyframed graph','Pattern warp'],
    ['trails','Feedback trails','Moving shape · feedback graph','Feedback trails'],
    ['crt','CRT scanlines','Original scanline overlay · layer']
  ]
};

// Small line drawings describe silhouettes/patterns only; the selected layer is generated from its real recipe.
const marks={
  torus:'M3 13c0-4 5-7 10-7s8 2 8 5-4 7-10 7-8-2-8-5Zm5-1c0-1 2-3 5-3s4 1 4 2-2 3-5 3-4-1-4-2Z',
  vessel:'M9 3h6v3c0 2 1 3 3 5 4 5 1 9-1 10H7c-2-1-5-5-1-10 2-2 3-3 3-5V3Zm0 3h6',
  crystal:'m12 2 7 5 2 7-9 8-9-8 2-7 7-5Zm-7 5 7 2 7-2M3 14l9 2 9-2m-9-5v7m0 0v6',
  gear:'m10 3 4 0 1 3 3 1 3 0 1 4-3 2-1 2 1 3-4 3-2-2h-3l-2 2-4-3 1-3-1-2-3-2 1-4 3 0 3-1 1-3Zm-2 9a4 4 0 1 0 8 0 4 4 0 1 0-8 0Z',
  solar:'M12 1v5M12 18v5M1 12h5m12 0h5M4 4l4 4m8 8 4 4M4 20l4-4m8-8 4-4M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0Z',
  tidal:'M2 8q5-7 10-2t10-1M2 14q5-7 10-2t10-1M2 20q5-7 10-2t10-1',
  warp:'M2 12a10 8 0 1 0 20 0 10 8 0 1 0-20 0Zm4 0a6 4.5 0 1 0 12 0 6 4.5 0 1 0-12 0Zm4 0a2 1.5 0 1 0 4 0 2 1.5 0 1 0-4 0Z',
  trails:'M2 18h7m-5-5h8M7 8h8m-2 1a4 4 0 1 0 8 0 4 4 0 1 0-8 0Z',
  crt:'M4 4h16v14H4zM7 8h10M7 11h10M7 14h10m-8 7h6'
};
function make(tag,cls,text) {
  const node=document.createElement(tag); node.className=cls;
  if(text!=null) node.textContent=text;
  return node;
}

export function openShelf({kind,anchor,popover,model,proc,insert,isCurrent,onError}) {
  if(popover.current?.anchor===anchor) { popover.close(true); return; }
  const title=kind==='scene'?'3D Objects':'Generative';
  const p=popover.open({anchor,label:'Choose '+title,className:'asset-shelf',width:304});
  const head=make('div','asset-shelf-head'), heading=make('strong','',title), close=make('button','softbtn','Close');
  close.type='button'; close.setAttribute('aria-label','Close asset choices'); close.onclick=()=>p.close(true);
  head.append(heading,close); p.body.append(head);
  const list=make('div','asset-shelf-list');
  let pending=false;
  for(const [id,name,detail,graphName] of shelves[kind]) {
    const b=make('button','asset-pick'), icon=make('span','asset-glyph'), copy=make('span','asset-pick-copy');
    b.type='button'; b.dataset.assetChoice=id;
    icon.setAttribute('aria-hidden','true');
    const ns='http://www.w3.org/2000/svg', svg=document.createElementNS(ns,'svg'), mark=document.createElementNS(ns,'path');
    svg.setAttribute('viewBox','0 0 24 24'); mark.setAttribute('d',marks[id]); svg.append(mark); icon.append(svg);
    copy.append(make('strong','',name),make('small','',detail));
    b.append(icon,copy); list.append(b);
    b.onclick=async()=>{
      if(pending) return;
      pending=true; list.setAttribute('aria-busy','true');
      try {
        let layer;
        if(graphName) layer=model.layer('procgraph',{name,graph:proc.templates[graphName]()});
        else if(id==='crt') layer=model.layer('crt',{name});
        else if(id==='torus') layer=model.sceneLayer();
        else {
          const {meshFor}=await import('./asset-meshes.mjs');
          if(popover.current!==p || !isCurrent()) return;
          layer=model.sceneLayer();
          layer.name=name; layer.asset=meshFor(id,name);
        }
        if(popover.current!==p || !isCurrent()) return;
        p.close(); insert(layer);
      } catch(e) { onError('Could not add '+name+': '+e.message); }
      finally { pending=false; list.removeAttribute('aria-busy'); }
    };
  }
  p.body.append(list); p.place(); list.firstElementChild.focus({preventScroll:true});
  // Tab stays inside this transient surface; Escape / Close restore its trigger via StudioPopover.
  p.el.addEventListener('keydown',e=>{
    const bs=[close,...list.children], i=bs.indexOf(document.activeElement);
    if(e.key==='ArrowDown'||e.key==='ArrowUp') { e.preventDefault(); bs[(i+bs.length+(e.key==='ArrowDown'?1:-1))%bs.length].focus(); }
    else if(e.key==='Tab'&&((e.shiftKey&&i===0)||(!e.shiftKey&&i===bs.length-1))) {
      e.preventDefault(); bs[e.shiftKey?bs.length-1:0].focus();
    }
  });
}
