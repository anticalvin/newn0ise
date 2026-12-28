// Original fictional South African shelf artwork; display-only, no economy or save changes.
const SHELF = Object.freeze([{"id":"harbour9","cell":0,"rect":[21,6,213,244],"foodKeys":[],"assetOnly":true},{"id":"sundayspoon","cell":1,"rect":[277,6,213,244],"foodKeys":[],"assetOnly":true},{"id":"mealiemoon","cell":2,"rect":[533,6,213,244],"foodKeys":[],"assetOnly":true},{"id":"kloofleaf","cell":3,"rect":[789,6,213,244],"foodKeys":[],"assetOnly":true},{"id":"dunkoclock","cell":4,"rect":[21,262,213,244],"foodKeys":[],"assetOnly":true},{"id":"chisashake","cell":5,"rect":[277,262,213,244],"foodKeys":[],"assetOnly":true},{"id":"fizzytaxi","cell":6,"rect":[533,262,213,244],"foodKeys":["Cold drink"],"assetOnly":false},{"id":"krakkrak","cell":7,"rect":[789,262,213,244],"foodKeys":[],"assetOnly":true},{"id":"potparty","cell":8,"rect":[21,518,213,244],"foodKeys":[],"assetOnly":true},{"id":"stoeporchard","cell":9,"rect":[277,518,213,244],"foodKeys":[],"assetOnly":true},{"id":"morningfold","cell":10,"rect":[533,518,213,244],"foodKeys":["Maas"],"assetOnly":false},{"id":"droogdaar","cell":11,"rect":[789,518,213,244],"foodKeys":["Biltong"],"assetOnly":false},{"id":"kloofspring","cell":12,"rect":[21,774,213,244],"foodKeys":["Water"],"assetOnly":false},{"id":"morningfoldmilk","cell":13,"rect":[277,774,213,244],"foodKeys":[],"assetOnly":true},{"id":"breadbetter","cell":14,"rect":[533,774,213,244],"foodKeys":["Loaf of bread"],"assetOnly":false},{"id":"sweetcircuit","cell":15,"rect":[789,774,213,244],"foodKeys":[],"assetOnly":true},{"id":"spincity","cell":16,"rect":[21,1030,213,244],"foodKeys":[],"assetOnly":true},{"id":"sudssisters","cell":17,"rect":[277,1030,213,244],"foodKeys":[],"assetOnly":true},{"id":"barofday","cell":18,"rect":[533,1030,213,244],"foodKeys":[],"assetOnly":true},{"id":"fruitydetour","cell":19,"rect":[789,1030,213,244],"foodKeys":[],"assetOnly":true},{"id":"potpartysauce","cell":20,"rect":[21,1286,213,244],"foodKeys":[],"assetOnly":true},{"id":"grainvalley","cell":21,"rect":[277,1286,213,244],"foodKeys":[],"assetOnly":true},{"id":"vibekoffietin","cell":22,"rect":[533,1286,213,244],"foodKeys":["Filter coffee"],"assetOnly":false},{"id":"stagesixcandles","cell":23,"rect":[789,1286,213,244],"foodKeys":[],"assetOnly":true},{"id":"krakkrakcorn","cell":24,"rect":[21,1542,213,244],"foodKeys":[],"assetOnly":true},{"id":"fizzytaxibottle","cell":25,"rect":[277,1542,213,244],"foodKeys":["Cold drink"],"assetOnly":false},{"id":"morningfoldspread","cell":26,"rect":[533,1542,213,244],"foodKeys":[],"assetOnly":true},{"id":"goldenturn","cell":27,"rect":[789,1542,213,244],"foodKeys":[],"assetOnly":true}].map(e=>Object.freeze({...e,rect:Object.freeze(e.rect)})));
export const SHELF_ATLAS_PATH = 'assets/world/packaging-shelf.png';
export const SHELF_ATLAS_SIZE = 1024; // retained width alias
export const SHELF_ATLAS_HEIGHT = 2048;
export function shelfArtFor(room,row,x) {
  // Existing room 3 contains groceries + chemist/pharmacy. Do not apply to any other room.
  if(room!==3||!Number.isFinite(row)||!Number.isFinite(x))return null;
  let k=Math.imul(Math.floor(x)+1,374761393)^Math.imul(Math.floor(row)+1,668265263);k=Math.imul(k^(k>>>13),1274126177);return SHELF[((k^(k>>>16))>>>0)%SHELF.length];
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
  im.onload=()=>{loading=false;if(im.naturalWidth!==SHELF_ATLAS_SIZE||im.naturalHeight!==SHELF_ATLAS_HEIGHT){failed=true;listeners=[];return;}cached=im;const q=listeners;listeners=[];for(const cb of q)cb(im);};
  im.onerror=()=>{loading=false;failed=true;listeners=[];};
  im.src=new URL(SHELF_ATLAS_PATH,document.baseURI).href;
}

// Foreground packages are decorative, not a stock or consumable identity. Map only
// the grocery room's existing product faces onto the exact same 28 atlas cells.
export function foregroundShelfUV(room,lane,product,layer,seed,u,v) {
  if(room!==3||![lane,product,layer,seed,u,v].every(Number.isFinite))return null;
  const i=((Math.floor(product)*13+Math.floor(lane)*23+Math.floor(layer)*3+Math.floor(seed*100))%SHELF.length+SHELF.length)%SHELF.length;
  const a=SHELF[i],clamp=x=>Math.max(0,Math.min(1,x)),[x,y,w,h]=a.rect;
  return {id:a.id,cell:i,uv:[(x+.5+(w-1)*clamp(u))/SHELF_ATLAS_SIZE,1-(y+.5+(h-1)*(1-clamp(v)))/SHELF_ATLAS_HEIGHT]};
}

/* The exact places.js room UV cell (bottom-origin texture row). */
export function shelfRoomFromCell(cu,cv){return Math.floor(cu*4+.1)+(cv>=.25?0:4);}

// Exact existing pantry cell for native product surfaces. No product identity or stock change.
export function nativeLabelRect(id){return SHELF.find(a=>a.id===id)?.rect||null;}
