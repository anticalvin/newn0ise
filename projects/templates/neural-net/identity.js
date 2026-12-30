// Explicit opt-in to the existing n0ise account system, only for its known
// production endpoint. Never send bearer credentials to a custom URL.
const accountModule=()=>import(new URL('/ui/account.js',location.origin).href);
export function mountIdentity(hud,host){
 const form=document.createElement('div'),label=document.createElement('label'),toggle=document.createElement('input'),button=document.createElement('button'),hint=document.createElement('small');toggle.type='checkbox';toggle.disabled=true;label.append(toggle,document.createTextNode(' Use signed-in account on shared line'));button.type='button';button.textContent='Sign in / create n0ise account';hint.textContent='Guest play remains available. Accounts have separate online progress; a new invitation is required.';form.className='nn-identity';form.append(button,label,hint);host.append(form);
 let api,session,off;
 const sync=s=>{session=s;toggle.disabled=!s?.user?.id;if(toggle.disabled){toggle.checked=false;if(form.isConnected)hud.g.account=null;}button.textContent=s?'Manage n0ise account':'Sign in / create n0ise account';};
 button.onclick=async()=>{try{button.disabled=true;api||=await accountModule();const s=await api.getAccountSession();await api.openAccountDialog({mode:'signin',showProfile:!!s});sync(await api.getAccountSession());}catch{hint.textContent='Account service unavailable. Continue as a guest.'}finally{button.disabled=false}};
 toggle.onchange=()=>{hud.g.account=toggle.checked&&session?{uid:session.user.id,get:()=>api.getAccountSession(),watch:fn=>api.onAccountChange(fn)}:null};
 // Passive existing-session check does not open any sign-in prompt.
 accountModule().then(m=>{if(!form.isConnected)return;api=m;off=m.onAccountChange(sync);}).catch(()=>{});
 return()=>{off?.();form.remove()};
}
