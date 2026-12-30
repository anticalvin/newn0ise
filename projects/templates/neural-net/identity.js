// Explicit opt-in to the existing n0ise account system, only for its known
// production endpoint. Guests never inherit a signed-in account's name.
const accountModule=()=>import(new URL('/ui/account.js',location.origin).href);
export function mountIdentity(hud,host){
 const form=document.createElement('div'),label=document.createElement('label'),toggle=document.createElement('input'),button=document.createElement('button'),hint=document.createElement('small');toggle.type='checkbox';toggle.disabled=true;label.append(toggle,document.createTextNode(' Use signed-in account on shared line'));button.type='button';button.textContent='Sign in / create n0ise account';const guestHint='Guest play remains available. Accounts have separate online progress; a new invitation is required.';hint.textContent=guestHint;form.className='nn-identity';form.append(button,label,hint);host.append(form);
 const input=hud.titleEl?.querySelector('[data-visitor-name]');let api,session,off,profile=null,epoch=0,guestName=input?.value||'',activeAccount=false;
 const apply=()=>{
  if(!form.isConnected)return;
  const use=toggle.checked&&!!session?.user?.id;
  if(use&&!activeAccount)guestName=input?.value||guestName;
  if(!use&&activeAccount&&input){input.value=guestName;input.readOnly=false;}
  activeAccount=use;
  if(!use){hud.g.account=null;return;}
  const username=profile?.username||null;
  hud.g.account={uid:session.user.id,username,get:()=>api.getAccountSession(),watch:fn=>api.onAccountChange(fn)};
  if(input){input.value=username?'@'+username:guestName;input.readOnly=!!username;}
  hint.textContent=username?'Shared account username @'+username+'. Your guest name stays separate.':profile?.available?'Choose your shared username under Manage n0ise account. Until then, this visit uses a temporary name.':'Shared username service unavailable. This visit uses a temporary name.';
 };
 const sync=async s=>{
  const id=++epoch,prev=session?.user?.id;session=s;profile=null;toggle.disabled=true;
  if(!s?.user?.id||prev&&prev!==s.user.id){toggle.checked=false;apply();}
  button.textContent=s?'Manage n0ise account':'Sign in / create n0ise account';
  if(!s){hint.textContent=guestHint;return;}
  try{const p=await api.getAccountProfile?.(s.user.id);if(epoch!==id||!form.isConnected)return;profile=p||{available:false,username:null};}catch{if(epoch!==id)return;profile={available:false,username:null};}
  if(epoch!==id||!form.isConnected)return;toggle.disabled=false;
  if(toggle.checked)apply();else hint.textContent=profile?.username?'Signed in as @'+profile.username+'. Select account mode to use this shared username.':profile?.available?'Signed in. Choose a shared username under Manage n0ise account.':guestHint;
 };
 button.onclick=async()=>{try{button.disabled=true;api||=await accountModule();const s=await api.getAccountSession();await api.openAccountDialog({mode:'signin',showProfile:!!s});const next=await api.getAccountSession();await sync(next);if(!s&&next&&profile?.available&&!profile.username){await api.openAccountDialog({showProfile:true});await sync(await api.getAccountSession());}}catch{hint.textContent='Account service unavailable. Continue as a guest.'}finally{button.disabled=false}};
 toggle.onchange=apply;
 accountModule().then(m=>{if(!form.isConnected)return;api=m;off=m.onAccountChange(sync);}).catch(()=>{});
 return()=>{epoch++;off?.();form.remove()};
}
