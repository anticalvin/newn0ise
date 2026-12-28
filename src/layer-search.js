/* Read-only lookup over the full authored layer hierarchy. Results keep stable
   tree paths (not names, which may be duplicated). No visibility, selection,
   material or document changes; caller decides what a result action means. */
const norm=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[._/\\-]+/g,' ').trim();
const kindOf=(n,kids)=>n.isSkinnedMesh?'skinned':n.isMesh?'mesh':n.isLight?'light':n.isCamera?'camera':kids.length?'group':'node';
export function layerRecords(root,displayName,materials=n=>[].concat(n.userData?._mat||n.material||[])){
  if(!root)return [];
  const records=[],stack=[{n:root,path:'',d:0,crumb:''}];
  while(stack.length){
    const {n,path,d,crumb}=stack.pop();if(n.isBone)continue;
    const kids=n.children.filter(c=>!c.isBone),kind=kindOf(n,kids);
    const name=n===root&&/^(AuxScene|Scene|RootNode|Sketchfab_Scene|)$/.test(n.name||'')?displayName:(n.name||'(unnamed '+kind+')');
    const mats=n.isMesh?materials(n).map(m=>m?.name||'').filter(Boolean):[];
    const label=String(name||kind),crumbLabel=crumb?crumb+' / '+label:label;
    records.push({n,path,d,kind,name:label,crumb,materials:mats,search:norm([crumbLabel,kind,...mats].join(' '))});
    for(let i=n.children.length-1;i>=0;i--){const c=n.children[i];if(!c.isBone)stack.push({n:c,path:path?path+'.'+i:String(i),d:d+1,crumb:crumbLabel});}
  }
  return records;
}
// Fold state belongs to the view only. Search always receives all records.
export function visibleLayerRecords(records,open){
  return records.filter(({path})=>{
    if(path==='')return true;
    if(!open.has(''))return false;
    let i=path.indexOf('.');
    while(i!==-1){if(!open.has(path.slice(0,i)))return false;i=path.indexOf('.',i+1);}
    return true;
  });
}
export const LAYER_SEARCH_PAGE=48;
export function searchLayers(records,query,page=0,limit=LAYER_SEARCH_PAGE){
  query=String(query??'').trim();
  let matches=records;
  if(query.startsWith('#')){const exact=query.slice(1).trim();matches=records.filter(r=>r.path===exact);}
  else if(query){
    const terms=norm(query).split(/\s+/).filter(Boolean);
    matches=records.filter(r=>terms.every(t=>r.search.includes(t)));
  }
  limit=Number.isFinite(limit)?Math.max(1,Math.min(LAYER_SEARCH_PAGE,Math.floor(limit))):LAYER_SEARCH_PAGE;
  const pages=Math.max(1,Math.ceil(matches.length/limit));
  page=Math.min(pages-1,Math.max(0,Number.isFinite(page)?Math.floor(page):0));
  return {rows:matches.slice(page*limit,(page+1)*limit),total:matches.length,pages,page,first:matches.length?page*limit+1:0,last:Math.min(matches.length,(page+1)*limit)};
}

/* The editor has global keyboard controls (Space compares with the original).
   Give a focused part button explicit activation. Prevent the browser's
   default keyboard click, so keydown and keyup cannot toggle selection twice. */
export function bindLayerActivation(button,activate){
  const isActivation=e=>e.key==='Enter'||e.key===' '||e.key==='Spacebar';
  button.addEventListener('click',activate);
  button.addEventListener('keydown',e=>{
    if(!isActivation(e))return;
    e.preventDefault();e.stopPropagation();
    if(!e.repeat)activate();
  });
  button.addEventListener('keyup',e=>{if(isActivation(e)){e.preventDefault();e.stopPropagation();}});
}
