// Native Core editor -> a validated, explicitly static Neural-Net draft.
// The source editor and full saves are never modified. Unsupported behavior is rejected,
// rather than falsely packaging a different game every time a visitor follows an address.
import * as THREE from 'three';
import {manifest} from '../../projects/templates/neural-net/workshop.js';
import {putNeuralDraft} from '../neural-handoff.js';
const STATIC=new Set(['prim.box','prim.sphere','prim.cylinder','build.wall','build.floor','build.stairs','build.roof']);
const fail=m=>{throw Error(m)};
const finite=n=>Number.isFinite(n);
const nameOf=a=>String(a.name||'Core world').slice(0,40);
const deg=180/Math.PI,round=n=>Math.round(n*100000)/100000 || 0;
const near=(a,b)=>Math.abs(a-b)<.0001;
function shapeOf(mesh,id){
  const geo=mesh.geometry, p=geo?.parameters||{}, shape=({BoxGeometry:'box',SphereGeometry:'sphere',CylinderGeometry:'cylinder'})[geo?.type];
  if(!shape||geo?.morphAttributes?.position||mesh.isInstancedMesh||mesh.isSkinnedMesh)fail(id+': this model needs the existing GLB import route.');
  mesh.updateWorldMatrix(true,false);
  const pos=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3();
  mesh.matrixWorld.decompose(pos,q,s);
  const check=new THREE.Matrix4().compose(pos,q,s);
  if(!mesh.matrixWorld.elements.every((n,i)=>near(n,check.elements[i]))||s.toArray().some(n=>!finite(n)||n<=0))fail(id+': unsupported sheared or mirrored transform.');
  const a=new THREE.Euler().setFromQuaternion(q,'YXZ');
  if(!near(a.x,0)||!near(a.z,0))fail(id+': only yaw rotation is supported in this static draft.');
  let raw=shape==='box'?[p.width,p.height,p.depth]:shape==='sphere'?[2*p.radius,2*p.radius,2*p.radius]:[2*p.radiusTop,p.height,2*p.radiusTop];
  if(shape==='cylinder'&&!near(p.radiusTop,p.radiusBottom))fail(id+': a tapered cylinder needs GLB import.');
  const size=raw.map((n,i)=>n*s.getComponent(i));
  if(size.some(n=>!finite(n)||n<.01||n>100))fail(id+': shape outside the supported size.');
  if(shape!=='box'&&!near(size[0],size[2]))fail(id+': noncircular cross-section needs GLB import.');
  const mat=mesh.material;
  if(!mat?.color||Array.isArray(mat)||mat.opacity<.95||mat.transparent||mat.emissiveIntensity>0&&mat.emissive?.getHex()>0)fail(id+': material needs the GLB import route.');
  return {shape,size:size.map(round),at:[pos.x,pos.y-size[1]/2,pos.z].map(round),turn:round(a.y*deg),...(shape==='box'||shape==='cylinder'?{bevel:0}:{}),material:{color:'#'+mat.color.getHexString(),rough:Math.min(1,Math.max(.03,mat.roughness??.7))}};
}
export function draftFromCore(a){
  if(!a||a.mode!=='edit'||a.play?.snap||a.online||a.geo?.active||a.firstLight?.active)fail('Open an editable local Core level first.');
  if(a.lv?.movement)fail('The static Neural-Net draft cannot carry this authored Core movement controller. Keep the original Core project.');
  let doc,notice;
  const records=a.entities?.serialize?.()||[];
  if(a.film?.spec){
    if(records.length||a.worlds?.length||a.lv?.plan)fail('This Film scene includes additional Core entities or rules. Keep the original project and import supported parts separately.');
    doc=manifest(structuredClone(a.film.spec));
    notice='Explicit static Film scene. No Core game rules, moving objects, external assets or scripts are transferred.';
  }else{
    if(!a.level||a.voxelGround?.active||a.worlds?.length||a.worldGen||a.lv?.plan||a.geoSets?.sets?.size||a.prefabs?.defs?.size||a.palms?.items?.length||a.boulders?.items?.some(b=>!b.fromEntity)||a.combat?.enemies?.().some(b=>!b.fromEntity))fail('Start with a flat Core Blank level. Sculpted terrain, imported worlds, custom prefabs and game rules need the full Core project.');
    if(!records.length)fail('Create something in the Core editor before sending a draft.');
    const things=[];let start=[a.spawn?.[0]??0,a.spawn?.[1]??6,a.spawn?.[2]??Math.PI],marked=false;
    for(const r of records){
      if(r.visible===false||r.components?.render?.visible===false)continue;
      if(r.prefab==='spawn.player'){
        if(marked||r.parent)fail('Use a single unparented Player start marker.');
        marked=true;const t=r.transform;start=[t.position[0],t.position[2],t.rotation[1]];continue;
      }
      const unsupported=Object.keys(r.components||{}).filter(k=>!['model','collider','render'].includes(k));
      const c=r.components?.collider?.type;
      if(!STATIC.has(r.prefab)||r.parent||unsupported.length||c&&c!=='static')fail(r.id+': unsupported interactive, dynamic or grouped content. Your Core project is unchanged.');
      const obj=a.entities.rt.get(r.id)?.object;
      if(!obj)fail(r.id+': geometry is not loaded.');
      const parts=[];
      obj.traverse(o=>{if(o.isMesh&&o.visible)parts.push(shapeOf(o,r.id));});
      if(!parts.length)fail(r.id+': no compatible geometry.');
      things.push(...parts);
    }
    if(!things.length||things.length>900)fail('Use 1–900 compatible static shapes.');
    let bound=Math.hypot(start[0],start[1]);
    for(const t of things)bound=Math.max(bound,Math.hypot(t.at[0],t.at[2])+Math.hypot(t.size[0],t.size[2])/2);
    const size=Math.max(20,Math.ceil(bound+5));
    if(size>180)fail('Keep static world content inside a 180 m radius.');
    doc=manifest({format:'n0.neural-place/1',name:nameOf(a),size,start,style:'console2',scene:{time:'dusk',weather:'clear',ground:{shape:'flat',material:'limestone',size:2*size},things,lamps:[]}});
    notice='Static compatible editor geometry and player start transferred. The base colours are preserved; Core procedural material textures and floor appearance are simplified. Game rules, nonstatic behavior and arbitrary scripts remain in your original Core project.';
  }
  return {doc,notice};
}
export async function sendCoreDraft(a){
  let page;
  try{
    const {doc,notice}=draftFromCore(a);
    // Leave the current editor intact. A user gesture opens a new same-origin tab.
    page=window.open('about:blank','_blank');
    if(!page)fail('Allow a new tab to open the private Neural-Net draft.');
    try{page.opener=null;page.document.title='Preparing Neural-Net draft';page.document.body.textContent='Preparing private Neural-Net draft…';}catch{}
    const ticket=await putNeuralDraft(doc,notice);
    page.location.replace(new URL('neural-net.html#creator='+ticket,location.href).href);
    a.ui?.toast?.('Draft handed to Neural-Net. Preview and review before publishing.');
    return ticket;
  }catch(e){try{page?.close()}catch{}a.ui?.toast?.(e.message||'Could not prepare the draft.');return null}
}
