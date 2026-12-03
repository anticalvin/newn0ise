/* One-shot hand-off between pages (Camera, Effects, 3D, World): the sending page stores a picture and some notes in IndexedDB, the
   receiving page takes it once. Nothing is uploaded; entries older than ten minutes are ignored. */
const open=()=>new Promise((res,rej)=>{const q=indexedDB.open('n0ise-handoff',1);q.onupgradeneeded=()=>q.result.createObjectStore('h');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);});
export async function put(blob,meta,key='cur'){const db=await open();return new Promise((res,rej)=>{const tx=db.transaction('h','readwrite');tx.objectStore('h').put({blob,meta:meta||{},t:Date.now()},key);tx.oncomplete=res;tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error);});}
export async function take(key='cur'){
  try{const db=await open();const rec=await new Promise((res,rej)=>{const tx=db.transaction('h','readwrite'),st=tx.objectStore('h'),g=st.get(key);g.onsuccess=()=>st.delete(key);tx.oncomplete=()=>res(g.result);tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error);});
    return rec&&Date.now()-rec.t<6e5?rec:null;}catch(e){return null;}
}
/* read without removing: the latest path from Lab stays available so a 3D object can pull updates from it later */
export async function peek(key='cur'){
  try{const db=await open();return await new Promise((res,rej)=>{const g=db.transaction('h').objectStore('h').get(key);g.onsuccess=()=>res(g.result||null);g.onerror=()=>rej(g.error);});}catch(e){return null;}
}
