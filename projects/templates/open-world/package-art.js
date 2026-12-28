// Original fictional South African shelf artwork; display-only, no economy or save changes.
const SHELF = Object.freeze([{"id":"harbour9","cell":0,"rect":[21,6,213,244],"foodKeys":[],"assetOnly":true},{"id":"sundayspoon","cell":1,"rect":[277,6,213,244],"foodKeys":[],"assetOnly":true},{"id":"mealiemoon","cell":2,"rect":[533,6,213,244],"foodKeys":[],"assetOnly":true},{"id":"kloofleaf","cell":3,"rect":[789,6,213,244],"foodKeys":[],"assetOnly":true},{"id":"dunkoclock","cell":4,"rect":[21,262,213,244],"foodKeys":[],"assetOnly":true},{"id":"chisashake","cell":5,"rect":[277,262,213,244],"foodKeys":[],"assetOnly":true},{"id":"fizzytaxi","cell":6,"rect":[533,262,213,244],"foodKeys":["Cold drink"],"assetOnly":false},{"id":"krakkrak","cell":7,"rect":[789,262,213,244],"foodKeys":[],"assetOnly":true},{"id":"potparty","cell":8,"rect":[21,518,213,244],"foodKeys":[],"assetOnly":true},{"id":"stoeporchard","cell":9,"rect":[277,518,213,244],"foodKeys":[],"assetOnly":true},{"id":"morningfold","cell":10,"rect":[533,518,213,244],"foodKeys":["Maas"],"assetOnly":false},{"id":"droogdaar","cell":11,"rect":[789,518,213,244],"foodKeys":["Biltong"],"assetOnly":false}].map(e=>Object.freeze({...e,rect:Object.freeze(e.rect)})));
export const SHELF_ATLAS_PATH = 'assets/world/packaging-shelf.png';
export const SHELF_ATLAS_SIZE = 1024;
export function shelfArtFor(room,row,x) {
  // Existing room 3 contains groceries + chemist/pharmacy. Do not apply to any other room.
  if(room!==3||!Number.isFinite(row)||!Number.isFinite(x))return null;
  return SHELF[((Math.floor(row)*23+Math.floor(x)*7)%SHELF.length+SHELF.length)%SHELF.length];
}
export function paintShelfLabel(ctx,atlas,room,row,x,dx,dy,w,h) {
  const a=shelfArtFor(room,row,x);
  if(!a||!atlas||w<2||h<2)return false;
  const [sx,sy,sw,sh]=a.rect;
  // Match existing rectangle; never draw outside its bounds or alter seeded placement.
  ctx.save();ctx.beginPath();ctx.rect(dx,dy,w,h);ctx.clip();
  ctx.drawImage(atlas,sx,sy,sw,sh,dx,dy,w,h);ctx.restore();return true;
}
export function heldTextureId(name,shape) {
  // Only this pre-existing shape/food mapping matches an authored full wrap.
  // No purchases, prices, aliases, items, or bite semantics are changed.
  return name==='Cold drink'&&shape==='can'?'fizzytaxi':null;
}
export const heldTexturePath = id=>id==='fizzytaxi'?'assets/world/packaging-labels/fizzytaxi.png':null;
let cached=null,listeners=[],loading=false,failed=false;
// One asynchronous load for the single shared rooms CanvasTexture. No per tile/model loads.
export function loadShelfAtlas(onReady) {
  if(cached){onReady(cached);return;}
  if(failed||typeof Image!=='function'||typeof document==='undefined')return;
  listeners.push(onReady);
  if(loading)return;
  loading=true;
  const im=new Image();
  im.onload=()=>{loading=false;if(im.naturalWidth!==SHELF_ATLAS_SIZE||im.naturalHeight!==SHELF_ATLAS_SIZE){failed=true;listeners=[];return;}cached=im;const q=listeners;listeners=[];for(const cb of q)cb(im);};
  im.onerror=()=>{loading=false;failed=true;listeners=[];};
  im.src=new URL(SHELF_ATLAS_PATH,document.baseURI).href;
}
