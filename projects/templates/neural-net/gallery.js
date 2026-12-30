// The Archive is a personal, device-local field catalogue, not a public feed.
// Authored reference views are genuine project captures; recent photographs
// are the player's existing local camera snapshots. No new world is invented.
const REF=Object.freeze([
 ['street','A city made of meetings. Notice where the doors, lights and seats draw people together.'],
 ['bar','A room that becomes social through sitting, talking and the things people choose.'],
 ['garden','An impossible horizon. Notice how the path and the sky change what movement means.'],
 ['moon','Ordinary household objects carried to an extraordinary landscape.'],
 ['aster-basin','An exposed frontier. Walk slowly enough to notice the stone and scale.'],
 ['aster-ridge','An arch on a vast landscape: a landmark to navigate by.'],
 ['unsent','A room between departures. It matters as a moment of stillness.'],
 ['reservoir','Still water and suspended forms turn waiting into an experience.'],
 ['archive','A collection of things and places that would otherwise disappear.'],
 ['market','A real market view during a blackout: how absence changes the familiar.']
].map(([id,description])=>Object.freeze({id,description})));
const MAX_KEEP=6,MAX_RECENT=12,PHOTO_MAX=250000;
export const ARCHIVE_REFERENCES=REF;
const validId=id=>typeof id==='string'&&id.length>0&&id.length<=100&&!/[\p{C}\p{Zl}\p{Zp}]/u.test(id)&&!/^private:/.test(id);
const photoURL=url=>typeof url==='string'&&url.length<=PHOTO_MAX&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(url);
function photo(p,resolve){
 if(!p||!validId(p.id)||!photoURL(p.url))return null;const w=resolve(p.id);if(!w)return null;
 return {key:'memory:'+p.id,id:p.id,name:w.name||'A memory',kind:'memory',url:p.url,description:'Your own recent photograph, kept on this device.'};
}
function reference(id,resolve){
 const r=REF.find(x=>x.id===id),w=resolve(id);if(!r||!w)return null;
 return {key:'reference:'+id,id,name:w.name,kind:'reference',url:'assets/neural/atlas/'+id+'.webp',description:r.description};
}
const unique=list=>{const seen=new Set();return list.filter(x=>!seen.has(x.key)&&!!seen.add(x.key));};
export class ArchiveBook {
 constructor(store,resolve,account=null){
  this.store=store;this.resolve=resolve;this.key='archive-book-v1:'+(account?'account:'+account:'guest');this.recentKey=account?'archive-pics-v1:account:'+account:'pics';
  const saved=store.get(this.key),kept=Array.isArray(saved?.kept)?saved.kept:[],rows=[];
  for(const p of kept.slice(0,MAX_KEEP)){const e=p?.kind==='reference'?reference(p.id,resolve):photo(p,resolve);if(e)rows.push(e);}
  this.kept=unique(rows);
  const keys=new Set(this.kept.map(p=>p.key));this.tended=Array.isArray(saved?.tended)?[...new Set(saved.tended.filter(k=>keys.has(k)))].slice(0,MAX_KEEP):[];
  const recent=store.get(this.recentKey);this.recent=unique((Array.isArray(recent)?recent:[]).slice(0,MAX_RECENT).map(p=>photo(p,resolve)).filter(Boolean));
 }
 save(kept,tended){
  const value={v:1,kept:kept.map(p=>p.kind==='reference'?{kind:p.kind,id:p.id}:{kind:p.kind,id:p.id,url:p.url}),tended:[...tended]};
  try{this.store.set(this.key,value);if(JSON.stringify(this.store.get(this.key))!==JSON.stringify(value))return false;}catch{return false;}
  this.kept=kept;this.tended=tended;return true;
 }
 capture(p){
  const e=photo(p,this.resolve);if(!e)return false;
  const next=[e,...this.recent.filter(x=>x.id!==e.id)].slice(0,MAX_RECENT),value=next.map(x=>({id:x.id,name:x.name,url:x.url}));
  try{this.store.set(this.recentKey,value);if(JSON.stringify(this.store.get(this.recentKey))!==JSON.stringify(value))return false;}catch{return false;}
  this.recent=next;return true;
 }
 references(){return REF.map(r=>reference(r.id,this.resolve)).filter(Boolean);}
 entries(){return unique([...this.kept,...this.recent,...this.references()]);}
 frames(){return this.entries().slice(0,12);}
 get(key){return this.entries().find(x=>x.key===key)||null;}
 has(key){return this.kept.some(x=>x.key===key);}
 keep(key){
  const p=this.get(key);if(!p)return {ok:false,note:'That exhibit is no longer available.'};
  if(this.has(key))return {ok:true,note:'Already in your collection.'};
  if(this.kept.length>=MAX_KEEP)return {ok:false,note:'Your six collection slots are full. Remove one first.'};
  return this.save([...this.kept,p],this.tended)?{ok:true,note:'Kept in your local collection.'}:{ok:false,note:'The device could not save that memory. Your previous collection is unchanged.'};
 }
 remove(key){
  if(!this.has(key))return false;
  return this.save(this.kept.filter(p=>p.key!==key),this.tended.filter(k=>k!==key));
 }
 tend(key){
  if(!this.has(key))return {ok:false,note:'Keep a memory at the Archive first.'};
  if(this.tended.includes(key))return {ok:false,note:'This memory has already grown here.'};
  return this.save(this.kept,[...this.tended,key])?{ok:true,note:'A new memory has grown in your garden.'}:{ok:false,note:'The device could not save this ritual. No new memory was planted.'};
 }
}
export function galleryImageURL(p,base=globalThis.location?.href||'http://localhost/'){
 if(p?.kind==='memory'&&photoURL(p.url))return p.url;
 if(p?.kind==='reference'&&REF.some(r=>r.id===p.id)&&p.url==='assets/neural/atlas/'+p.id+'.webp')return new URL(p.url,base).href;
 return null;
}
