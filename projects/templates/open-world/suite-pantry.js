// A real, stocked kitchen niche in the Cape Town suite. The goods ledger owns every
// edible unit; this module only projects a bounded shelf display and a one-time welcome stock.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import { nativeLabelRect, SHELF_ATLAS_SIZE, SHELF_ATLAS_HEIGHT, loadShelfAtlas } from './package-art.js';

export const PANTRY_SITE=[-2.30,-6.18,.85];
export const PANTRY_SHELF={left:-2.98,right:-1.72,front:-7.18,back:-7.69,levels:[1.51,1.99,2.47]};
const STOCK=Object.freeze({
  'Biltong': ['bag','droogdaar',0x733e32], 'Droëwors':['bag',null,0x633224], 'Peanuts':['bag',null,0xb48b50],
  'Loaf of bread':['bread','breadbetter',0xc59e66], 'Cold drink':['can','fizzytaxi',0xc44337], 'Ginger beer':['can',null,0xb58c40], 'Water':['bottle','kloofspring',0x75adb9],
  'Apple':['fruit',null,0xb34a35], 'Naartjie':['fruit',null,0xe99b30], 'Mango':['fruit',null,0xda9c3f], 'Grapes':['fruit',null,0x77618f], 'Mebos':['bag',null,0xc38743], 'Koeksister':['bag',null,0xc99850],
});
export const isPantryFood=n=>Object.hasOwn(STOCK,n);
// This uses the same existing home/fridge ownership, not a second inventory.
export function pantryRows(goods){return goods.food('fridge').filter(r=>isPantryFood(r.def)&&r.q>0);}
export function welcomePantry(goods,me){
  if(me.breePantryV1)return false;me.breePantryV1=true;
  const pack=['Biltong','Biltong','Droëwors','Peanuts','Peanuts','Loaf of bread','Cold drink','Cold drink','Water','Apple','Naartjie','Mebos'];
  let room=Math.max(0,24-goods.food('fridge').reduce((n,r)=>n+r.q,0));
  for(const def of pack){if(room<=0)break;const item=goods.add(def,{at:'fridge',by:'home'});if(item)room--;}
  return true;
}
export function pantryLayout(rows){
  const units=[];for(const r of (rows||[])){if(!isPantryFood(r.def)||r.at!=='fridge'||!Number.isInteger(r.q)||r.q<=0)continue;for(let i=0;i<Math.min(24,r.q)&&units.length<24;i++)units.push({id:r.id,unit:i,def:r.def});}
  const rowsByKind=[[],[],[]],overflow=[];
  for(const q of units){const k=STOCK[q.def][0],r=k==='fruit'?0:k==='can'||k==='bottle'?1:2;if(rowsByKind[r].length<8)rowsByKind[r].push(q);else overflow.push(q);}
  for(const q of overflow){const r=rowsByKind.find(a=>a.length<8);if(r)r.push(q);}
  const dx=(PANTRY_SHELF.right-PANTRY_SHELF.left)/8;
  return rowsByKind.flatMap((r,j)=>r.map((q,i)=>({...q,x:(PANTRY_SHELF.left+PANTRY_SHELF.right)/2+dx*(i-(r.length-1)/2),y:PANTRY_SHELF.levels[j],z:-7.36})));
}
function labelUV(geo,id){
  const r=nativeLabelRect(id);if(!r)return false;const a=geo.attributes.uv,[x,y,w,h]=r;
  for(let i=0;i<a.count;i++){const u=a.getX(i),v=a.getY(i);a.setXY(i,(x+.5+(w-1)*u)/SHELF_ATLAS_SIZE,1-(y+.5+(h-1)*(1-v))/SHELF_ATLAS_HEIGHT);}return true;
}
export function dressPantry(parent,initial=[]){
  const root=new THREE.Group();root.name='Stocked pantry';parent.add(root);
  const contents=new THREE.Group(),decor=new THREE.Group(),rendered=new THREE.Group();root.add(decor,contents,rendered);let closed=false,last='',texture=null;
  const mats=new Map(),localLabels=new Map();
  const mat=(color,metalness=0,roughness=.68)=>{const k=`${color}/${metalness}/${roughness}`;if(!mats.has(k))mats.set(k,new THREE.MeshStandardMaterial({color,metalness,roughness}));return mats.get(k);};
  const labelMat=new THREE.MeshStandardMaterial({color:0xe7d4af,roughness:.68,transparent:false});
  loadShelfAtlas(im=>{if(closed)return;texture=new THREE.Texture(im);texture.colorSpace=THREE.SRGBColorSpace;texture.needsUpdate=true;labelMat.map=texture;labelMat.color.set(0xffffff);labelMat.needsUpdate=true;});
  function add(g,geo,m,x,y,z,rx=0){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.x=rx;o.castShadow=o.receiveShadow=true;g.add(o);return o;}
  const ownCopy={
    'Droëwors':['DROOG & DAAR','DROËWORS','BATCH 12 / CAPE CURED','#604038','#ebd7a4'],
    'Peanuts':['KRAK KRAK','ROASTED PEANUTS','SEA SALT / 125 g','#9a682b','#f7e5b7'],
    'Mebos':['SUNSTOEP','MEBOS','SWEET APRICOT BITES','#b45d33','#f4d490'],
    'Koeksister':['DUNK O’CLOCK','KOEKSISTER','TWISTED & GOLDEN','#a67540','#f8e6c7'],
    'Ginger beer':['STOEP ORCHARD','GINGER BEER','A BIT OF BITE','#92752b','#f1e0aa'],
  };
  function ownLabel(def){if(!ownCopy[def])return null;if(localLabels.has(def))return localLabels.get(def).material;const [brand,name,desc,bg,fg]=ownCopy[def];const material=new THREE.MeshStandardMaterial({color:new THREE.Color(bg),roughness:.68});let map=null;
    if(typeof document!=='undefined'){const canvas=document.createElement('canvas');canvas.width=256;canvas.height=384;const c=canvas.getContext('2d');c.fillStyle=bg;c.fillRect(0,0,256,384);c.strokeStyle=fg;c.lineWidth=6;c.strokeRect(10,10,236,364);c.fillStyle=fg;c.fillRect(14,38,228,62);c.fillStyle=bg;c.textAlign='center';c.textBaseline='middle';c.font='bold 24px sans-serif';c.fillText(brand,128,70,215);c.fillStyle=fg;c.font='bold 26px sans-serif';c.fillText(name,128,144,221);c.font='bold 12px sans-serif';c.fillText(desc,128,314,211);c.beginPath();for(let i=0;i<7;i++){const a=i*2*Math.PI/7,r=30+i*1.2;c.ellipse(128+Math.cos(a)*41,222+Math.sin(a)*38,r*.46,r*.78,a,0,Math.PI*2);}c.fill();map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;material.color.set(0xffffff);material.map=map;material.needsUpdate=true;}
    localLabels.set(def,{material,map});return material;}
  function face(g,id,def,w,h,y,z){const gm=id?labelMat:ownLabel(def);if(!gm)return;const geo=new THREE.PlaneGeometry(w,h);if(id&&!labelUV(geo,id)){geo.dispose();return;}add(g,geo,gm,0,y,z);}
  function create(q){const [kind,id,col]=STOCK[q.def],g=new THREE.Group();g.name='Pantry food · '+q.def;g.userData.goodsId=q.id;g.userData.unit=q.unit;g.position.set(q.x,q.y,q.z);const m=mat(col),metal=mat(0xb5b7b6,.75,.38);
    if(kind==='can'||kind==='bottle'){
      const bottle=kind==='bottle',rad=bottle?.038:.034,h=bottle?.227:.147;
      add(g,new THREE.CylinderGeometry(rad,rad,h,20),m,0,h/2,0);
      add(g,new THREE.CylinderGeometry(rad*.9,rad*.97,.009,20),metal,0,h+.004,0);
      if(bottle){add(g,new THREE.CylinderGeometry(.02,rad,.035,20),m,0,h+.017,0);add(g,new THREE.CylinderGeometry(.022,.022,.018,20),mat(0x385b68),0,h+.043,0);}
      else{add(g,new THREE.TorusGeometry(.011,.003,6,12).rotateX(Math.PI/2),metal,.005,h+.011,.003);}
      const lm=id?labelMat:ownLabel(q.def);if(lm){const geo=new THREE.CylinderGeometry(rad+.001,rad+.001,h*.78,24,1,true,-Math.PI/2,Math.PI);if(id)labelUV(geo,id);add(g,geo,lm,0,h*.49,0);}
    }else if(kind==='fruit'){
      const r=q.def==='Mango'?.055:q.def==='Grapes'?.045:.048;
      if(q.def==='Grapes'){for(let i=0;i<9;i++)add(g,new THREE.SphereGeometry(.022,10,8),m,(i%3-1)*.035,.024+Math.floor(i/3)*.027,(i%2-.5)*.025);}
      else {const sy=q.def==='Naartjie'?.87:1,top=2*r*sy,geo=new THREE.SphereGeometry(r,20,14).scale(q.def==='Mango'?1.18:1,sy,1);add(g,geo,m,0,r*sy,0);add(g,new THREE.CylinderGeometry(.003,.006,.018,8),mat(0x725135),0,top+.005,0);add(g,new THREE.SphereGeometry(.017,8,6).scale(1,.25,.52),mat(0x4e7940),.012,top+.012,0);}
    }else{
      const bread=kind==='bread',w=bread?.143:.118,h=bread?.195:.235,d=bread?.097:.054;
      add(g,new RoundedBoxGeometry(w,h,d,3,.012),m,0,h/2,0);
      // Folded seams and real front paper/film label, with a small shaded gusset.
      add(g,new THREE.BoxGeometry(w*.94,.009,d*.88),mat(0xe5cf9c),0,h-.001,0);add(g,new THREE.BoxGeometry(w*.95,.008,d*.88),mat(0xb49770),0,.004,0);
      face(g,id,q.def,w*.88,h*.79,h*.5,d/2+.002);
    }
    contents.add(g);
  }
  // Small empty serving / storage objects stay on the rear of shelves, distinct
  // from stock (six actual ceramic forms with no hidden selectable snack units).
  for(const [i,yy] of PANTRY_SHELF.levels.entries())for(const [x,cs] of [[-2.86,0xe2d6bb],[-1.84,0x667467]]){
    const q=new THREE.Group();q.name='Pantry ceramic dish';q.position.set(x,yy,-7.61);add(q,new THREE.CylinderGeometry(.057,.043,.065,24,1,true),mat(cs),0,.035,0);add(q,new THREE.CylinderGeometry(.044,.043,.008,24),mat(cs),0,.009,0);decor.add(q);
  }
  // Material batching keeps the real cupboard (up to 24 units) from spending
  // one browser draw call per cap, label, leaf or package. Logical groups keep
  // their actual Goods id for inspection; the immutable triangles are merged.
  function batch(from,to){const sets=new Map();for(const g of from.children){g.updateMatrix();for(const m of [...g.children]){if(!m.isMesh)continue;m.updateMatrix();const geo=m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(g.matrix,m.matrix));if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i));if(!sets.has(m.material))sets.set(m.material,[]);sets.get(m.material).push(geo);m.geometry.dispose();m.removeFromParent();}}
    for(const [material,geos] of sets){const mesh=new THREE.Mesh(mergeGeometries(geos),material);mesh.castShadow=mesh.receiveShadow=true;to.add(mesh);for(const geo of geos)geo.dispose();}}
  batch(decor,decor); // baked decorative dishes stay on the rear ledge
  const clear=()=>{rendered.traverse(o=>o.geometry?.dispose());rendered.clear();contents.traverse(o=>o.geometry?.dispose());contents.clear();};
  function update(rows){if(closed)return;const items=pantryLayout(rows),key=items.map(r=>r.id+':'+r.unit+':'+r.def).join('|');if(key===last)return;last=key;clear();for(const q of items)create(q);batch(contents,rendered);}
  update(initial);
  return {root,update,dispose(){if(closed)return;closed=true;clear();decor.traverse(o=>o.geometry?.dispose());for(const m of mats.values())m.dispose();labelMat.dispose();texture?.dispose();for(const {material,map} of localLabels.values()){material.dispose();map?.dispose();}root.removeFromParent();}};
}
