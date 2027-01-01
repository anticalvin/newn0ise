// The carried bag is the existing Goods ledger's physical representation.
// This preference never moves an item, rewrites a capacity or creates slots.
import {makeCarrySling} from './looks.js';
const KINDS=new Set(['crossbody','sling','backpack','duffel']);
export const bagExtra=e=>!!e&&KINDS.has(e.id);
export const bagMesh=o=>!!o?.isMesh&&/^Extra(?:\.metal)?\.(?:sling|crossbody|backpack|duffel)\./.test(o.name);
export function withCarryBag(look,dual=false,style='crossbody'){
 const L=structuredClone(look),extras=Array.isArray(L.extras)?L.extras:[];
 // Preserve an authored bag, and never evict an accessory at the native cap.
 if(!extras.some(bagExtra)&&extras.length<14){const x={id:'crossbody',color:'#3c3028',metal:'black'},d={id:'duffel',color:'#34434b',metal:'black'};L.extras=[...extras,...(dual&&extras.length<13?[x,d]:[style==='duffel'?d:x])];}
 return L;
}
export const bagStyle=g=>g.d.carryBagStyle==='crossbody'?'crossbody':'duffel';
export const bagVisible=goods=>goods.d.showCarryBag!==false;
export function bagSummary(g){const used=g.in('bag').length;return {used,size:g.size,free:Math.max(0,g.room),visible:bagVisible(g),upgrades:g.bags};}
export class CarryBagVisual {
 constructor(world){
  this.w=world;this.applyLook=look=>withCarryBag(look,true,this.style);this.applyLook.style=()=>this.style||'duffel';this.applyLook.visible=()=>!!this.was;this.packingLeft=0;this.contents=new Map();this.scan=new Map();this.hidden=new Map();this.tried=new WeakSet();
  if(world.a)world.a.myCarryBag=this.applyLook;
 }
 restore(){for(const [m,was] of this.hidden)m.visible=was;this.hidden.clear();}
 dropProxy(){this.proxy?.removeFromParent();this.proxy=null;}
 sync(goods,dt=0){
  // A saved inventory is not a packing action. Only a newly acquired item
  // or increase in an existing bag stack triggers the transient visual.
  this.packingLeft=Math.max(0,this.packingLeft-Math.max(0,dt));
  const fresh=this.goods!==goods;if(fresh){this.goods=goods;this.contents.clear();this.packingLeft=0;}
  let added=false;
  this.scan.clear();for(const it of goods.items)if(it.at==='bag'){if(!fresh&&it.q>(this.contents.get(it.id)||0))added=true;this.scan.set(it.id,it.q);}
  const previous=this.contents;this.contents=this.scan;this.scan=previous;
  if(added)this.packingLeft=2.2;
  const ch=this.w.a?.character,visible=bagVisible(goods)&&this.packingLeft>0,style=bagStyle(goods);this.style=style;if(!ch){this.dropProxy();this.restore();return;}
  const model=ch.model?.group||null;
  if(ch!==this.ch||model!==this.model){this.restore();this.dropProxy();this.ch=ch;this.model=model;this.parts=[];
    // Real Character Builder accessories are skinned, fit over the actual
    // clothing and animate with the source rig. Do not attach a second bag.
    model?.traverse(o=>{if(bagMesh(o))this.parts.push(o);});
    if(!model&&ch.chest)this.proxy=makeCarrySling(ch.chest,style);this.proxyStyle=style;
    this.was=undefined;
  }
  if(!model&&this.proxy&&this.proxyStyle!==style){this.dropProxy();this.proxy=makeCarrySling(ch.chest,style);this.proxyStyle=style;}
  if(this.was!==visible||this.wasStyle!==style){
   this.restore();
   const parts=this.parts||[],injected=parts.filter(m=>m.userData.mzCarryInjected),hasStyle=injected.some(m=>m.name.includes('.'+style+'.'));
   for(const m of parts){if(m.userData.mzCarryInjected)m.visible=visible&&(!hasStyle||m.name.includes('.'+style+'.'));else if(!visible){this.hidden.set(m,m.visible);m.visible=false;}}
   if(this.proxy)this.proxy.visible=visible;
   this.was=visible;this.wasStyle=style;
  }
  if(model&&visible&&!this.parts?.some(m=>m.name.includes('.'+style+'.')))this.ensureFitted();
 }
 ensureFitted(){
  // A Core body cached before the game started has not passed the carry hook.
  // Refit it once using the existing builder queue; never replace a newer
  // chosen body or mutate a live template after the game closes.
  const a=this.w.a,bc=a?.bchars,P=a?.player,T=bc?.userT;
  if(!bc?.h||!T?.look||P?.modelAsset!=='builder'||P.builderT!==T||this.tried.has(T)||bc.busy||bc.building||P.trying)return;
  const extras=Array.isArray(T.look.extras)?T.look.extras:[];if(extras.some(bagExtra)||extras.length>=14)return;
  this.tried.add(T);const revision=bc.userRevision;bc.building=true;
  bc.makeTemplate(T.look,'you').then(fitted=>{
   if(a.myCarryBag!==this.applyLook||bc.userT!==T||P.builderT!==T||bc.userRevision!==revision){bc.releaseUser(fitted);return;}
   bc.userT=fitted;bc.swap(P,fitted,true);
  }).catch(e=>console.warn('carry bag',e.message)).finally(()=>{bc.building=false;});
 }
 dispose(){
  this.restore();for(const m of this.parts||[])if(m.userData.mzCarryInjected)m.visible=false;
  this.w.a?.bchars?.userT?.root?.traverse(m=>{if(m.userData.mzCarryInjected)m.visible=false;});
  this.dropProxy();if(this.w.a?.myCarryBag===this.applyLook)delete this.w.a.myCarryBag;this.ch=this.model=null;this.parts=[];
 }
}
