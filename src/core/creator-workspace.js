// Account selection is local-device-only. Pin a workspace to the authenticated
// account ID for this tab; never move existing guest records or switch an open
// editor's storage underneath a late asynchronous save.
const PREFIX='account:', PREF='n0.core.creatorWorkspace.v1';
let owner=null,locked=false;
const valid=id=>typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
export function pinWorkspace(uid){owner=valid(uid)?uid.toLowerCase():null;locked=false;}
export function lockWorkspace(){if(owner)locked=true;}
export function workspaceScope(){return{owner,locked};}
export function workspaceKey(key){if(locked)throw Error('Account workspace changed. Reopen Core.');return owner?PREFIX+owner+':'+key:String(key);}
export function workspaceKeys(keys){if(locked)throw Error('Account workspace changed. Reopen Core.');const p=owner?PREFIX+owner+':':null;return keys.filter(k=>typeof k==='string'&&(p?k.startsWith(p):!k.startsWith(PREFIX))).map(k=>p?k.slice(p.length):k);}
export function localWorkspaceKey(key){return workspaceKey(key);}
const bounded=(promise,ms=3500)=>Promise.race([promise,new Promise(r=>setTimeout(()=>r(null),ms))]);
export async function openCreatorWorkspace({enabled=true}={}) {
 const W={enabled,owner:null,mode:'guest',get locked(){return workspaceScope().locked;},async switchTo(want,confirm){return false;}};
 if(!enabled)return W;
 let api=null,session=null,guest=false;
 try{guest=sessionStorage.getItem(PREF)==='guest';api=await bounded(import(new URL('ui/account.js',document.baseURI).href));if(api)session=await bounded(api.getAccountSession());}catch{}
 if(!guest&&valid(session?.user?.id)){W.owner=session.user.id.toLowerCase();W.mode='account';pinWorkspace(W.owner);}
 const lockCover=()=>{if(document.getElementById('creator-locked'))return;lockWorkspace();const q=document.createElement('div');q.id='creator-locked';q.setAttribute('role','alertdialog');q.setAttribute('aria-modal','true');q.style.cssText='position:fixed;inset:0;background:#141719;color:#f5f5f0;z-index:2147483647;display:grid;place-items:center;padding:24px';const card=document.createElement('div');card.style.maxWidth='460px';const h=document.createElement('h2');h.textContent='Your account changed';const p=document.createElement('p');p.textContent='This device’s account workspace is locked. Saved developments stay with the previous account. Unsaved work has not been moved.';const b=document.createElement('button');b.type='button';b.textContent='Reopen Core';b.style.cssText='min-height:48px;padding:12px 20px';b.onclick=()=>location.href='core.html';card.append(h,p,b);q.append(card);document.body.append(q);for(const c of document.body.children)if(c!==q)c.inert=true;b.focus();};
 if(api&&W.owner)api.onAccountChange(s=>{if(s?.user?.id?.toLowerCase()!==W.owner)lockCover();});
 W.switchTo=async(want,confirm)=>{
   // No account request opens unless the person explicitly selects this action.
   if(want==='guest'){if(!(await confirm('Switching to guest drafts')))return false;sessionStorage.setItem(PREF,'guest');location.href='core.html';return true;}
   api||=await import(new URL('ui/account.js',document.baseURI).href);
   let s=await api.getAccountSession();if(!valid(s?.user?.id)){await api.openAccountDialog({mode:'signin'});s=await api.getAccountSession();}
   if(!valid(s?.user?.id))return false;
   if(!(await confirm('Switching to your account developments')))return false;
   sessionStorage.removeItem(PREF);location.href='core.html';return true;
 };
 return W;
}
