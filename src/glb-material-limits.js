// A GLB has one packed metallic/roughness texture and one sampling transform.
// Three's exporter merges source images and uses metalnessMap's transform.
const v=(p,def)=>[p?.x??def,p?.y??def];
const pairEq=(a,b)=>a[0]===b[0]&&a[1]===b[1];
function mapDiff(a,b){
  const out=[];
  if((a.channel??0)!==(b.channel??0))out.push('UV channel');
  if(!pairEq(v(a.repeat,1),v(b.repeat,1)))out.push('tiling');
  if(!pairEq(v(a.offset,0),v(b.offset,0)))out.push('offset');
  if((a.rotation??0)!==(b.rotation??0)||!pairEq(v(a.center,0),v(b.center,0)))out.push('rotation / pivot');
  if(a.wrapS!==b.wrapS||a.wrapT!==b.wrapT)out.push('wrapping');
  if(a.flipY!==b.flipY)out.push('orientation');
  if((a.matrixAutoUpdate===false||b.matrixAutoUpdate===false)&&JSON.stringify(a.matrix?.elements)!==JSON.stringify(b.matrix?.elements))out.push('custom UV transform');
  return out;
}
const fmt=n=>Number.isFinite(n)?Number(n.toFixed(3)):1;
const repeats=t=>v(t.repeat,1).map(fmt).join(' × ');
export function glbMaterialLimits(objects){
  const warnings=[];
  for(const o of objects){
    if(!o?.vis||o.kind==='splat'||!o.holder)continue;
    const visit=o.holder.traverseVisible?.bind(o.holder)||o.holder.traverse.bind(o.holder);
    const seen=new Set();
    visit(n=>{
      if(!n.isMesh||n.isSplatMesh||n.visible===false)return;
      // The editor's clay/wire/etc preview can temporarily replace the mesh's actual material.
      const source=n.userData?._mat||n.material;
      // The GLTF exporter writes only the material slots referenced by geometry groups.
      const used=Array.isArray(source)?(n.geometry?.groups||[]).map(group=>source[group.materialIndex]):[source];
      for(const m of used){
        if(!m||seen.has(m))continue;
        seen.add(m);
        const metal=m.metalnessMap,rough=m.roughnessMap;
        if(!metal||!rough||metal===rough)continue;
        const differences=mapDiff(metal,rough);
        if(differences.length)warnings.push({object:o.name||'Object',material:m.name||'',differences,metalRepeat:repeats(metal),roughRepeat:repeats(rough)});
      }
    });
  }
  return warnings;
}
export function glbMaterialWarningText(warnings){
  if(!warnings.length)return '';
  const summary=warnings.slice(0,4).map(w=>w.object+(w.material?' / '+w.material:'')+': '+w.differences.join(', ')+' (metal '+w.metalRepeat+'; roughness '+w.roughRepeat+')').join('\n');
  return 'GLB must combine metallic and roughness maps into one texture. These surfaces use different sampling settings, so the exported roughness may not match the scene:\n\n'+summary+(warnings.length>4?'\n…and '+(warnings.length-4)+' more.':'')+'\n\nOK exports the approximate GLB. Cancel to retain the editable project and use Save for the native ZIP. The scene materials will not be changed.';
}
