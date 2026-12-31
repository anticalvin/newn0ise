// Public browser credential only. RLS protects all multiplayer tables.
const PROJECT_URL = 'https://ugifsvvtvfarubqniqnz.supabase.co';
const PUBLISHABLE_KEY = 'sb_publishable_BzFzEY0I4bRmeYgh9fQQ7g_wZ3uBbNj';
const DISMISSED = 'n0ise.account-prompt.v1';
let clientPromise, dialog, pending, settle, stylesheet;
let seenSession = null;
const listeners = new Set();
const notify = session => { seenSession = session; dialog?.accountChanged?.(session); for (const fn of listeners) try { fn(session); } catch {} };
function localGet(key) { try { return localStorage.getItem(key); } catch { return null; } }
function localSet(key, value) { try { localStorage.setItem(key, value); } catch {} }
function ensureSDK() {
  if (globalThis.supabase?.createClient) return Promise.resolve(globalThis.supabase);
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL('./vendor/supabase-2.121.0.js', import.meta.url).href;
    script.onload = () => globalThis.supabase?.createClient ? resolve(globalThis.supabase) : reject(Error('Account service unavailable'));
    script.onerror = () => { script.remove(); reject(Error('Account service unavailable')); };
    document.head.append(script);
  });
}
export async function getSupabaseClient() {
  if (!clientPromise) clientPromise = ensureSDK().then(sdk => {
    const client = sdk.createClient(PROJECT_URL, PUBLISHABLE_KEY, {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce'}});
    client.auth.onAuthStateChange((_event, session) => { notify(session); });
    return client;
  }).catch(() => { clientPromise = undefined; return null; });
  return clientPromise;
}
export async function getAccountSession() {
  const client = await getSupabaseClient();
  if (!client) return null;
  try { const {data,error} = await client.auth.getSession(); if(error) return null; seenSession=data.session; return data.session; } catch { return null; }
}
// Account handles are retrieved from the authenticated profile RPC. Never use
// email, Auth metadata, or a local cache as an authoritative public username.
export function validAccountUsername(value) {
  const n=String(value??'').trim();
  return /^[A-Za-z0-9][A-Za-z0-9_.-]{1,15}[A-Za-z0-9]$/.test(n)&&!/[._-]{2}/.test(n)&&!['admin','administrator','moderator','system','support','n0ise','neural-net','mzanzi'].includes(n.toLowerCase());
}
const unavailableProfile=()=>({available:false,username:null});
export async function getAccountProfile(expectedUid) {
  const session=await getAccountSession(),client=await getSupabaseClient();
  if(!session?.user?.id||seenSession?.user?.id!==session.user.id||(expectedUid&&expectedUid!==session.user.id)||typeof client?.rpc!=='function')return unavailableProfile();
  try{
    const r=await client.rpc('n0ise_profile_get',{p_expected_account:session.user.id});
    if((await getAccountSession())?.user?.id!==session.user.id||r?.error||!r?.data||typeof r.data!=='object')return unavailableProfile();
    const n=r.data.username;
    if(n!==null&&!validAccountUsername(n))return unavailableProfile();
    return {available:true,username:n};
  }catch{return unavailableProfile();}
}
export async function saveAccountUsername(value,expectedUid) {
  const n=String(value??'').trim();
  if(!validAccountUsername(n))throw Error('Use 3–17 letters, numbers, dots, underscores or hyphens; begin and end with a letter or number.');
  const session=await getAccountSession(),client=await getSupabaseClient();
  if(!session?.user?.id||seenSession?.user?.id!==session.user.id||(expectedUid&&expectedUid!==session.user.id)||typeof client?.rpc!=='function')throw Error('Sign in with the same account to change your shared username.');
  let r;try{r=await client.rpc('n0ise_profile_set',{p_username:n,p_expected_account:session.user.id});}catch{throw Error('The username service did not answer. Check again before retrying.');}
  if((await getAccountSession())?.user?.id!==session.user.id)throw Error('Your account changed. Sign in again.');
  if(r?.error||!r?.data)throw Error('The username service is unavailable. No local username was saved.');
  if(r.data.error==='taken')throw Error('That username belongs to another account. Choose another.');
  if(r.data.error==='reserved')throw Error('That username is reserved for an official account. Choose another.');
  if(r.data.error==='invalid')throw Error('Choose an available username that follows the naming rules.');
  if(r.data.error==='limit')throw Error('This account has reached its username change limit.');
  if(r.data.username!==n)throw Error('The username change was not confirmed. Check again.');
  return {available:true,username:n};
}
export function onAccountChange(callback) {
  listeners.add(callback);
  getAccountSession().then(s => { if(listeners.has(callback)) callback(s); });
  return () => listeners.delete(callback);
}
export async function signOutAccount() {
  const client = await getSupabaseClient();
  if (!client) throw Error('Account service unavailable');
  const {error} = await client.auth.signOut({scope:'local'});
  if (error) throw Error('Could not sign out. Please try again.');
  notify(null);
}
function ensureStyles() {
  if(stylesheet)return;
  stylesheet=document.createElement('link'); stylesheet.rel='stylesheet'; stylesheet.href=new URL('./account.css',import.meta.url); document.head.append(stylesheet);
}
function mountDialog() {
  if(dialog) return;
  ensureStyles();
  dialog=document.createElement('dialog'); dialog.id='n-account-dialog'; dialog.className='n0-account-dialog'; dialog.setAttribute('aria-labelledby','n0-account-title');
  dialog.innerHTML='<div class="n0-account-top"><span>n0ise / account</span><button type="button" data-close aria-label="Close account dialog">×</button></div><h2 id="n0-account-title">Create your n0ise account.</h2><p class="n0-account-intro">One account for all of n0ise. Access online features as they arrive, or keep creating and playing locally as a guest.</p><div class="n0-account-modes" role="group" aria-label="Account action"><button data-mode="signup" type="button">Create account</button><button data-mode="signin" type="button">Sign in</button></div><form><label>Email<input name="email" type="email" autocomplete="email" required maxlength="254"></label><label>Password<input name="password" type="password" required minlength="8" maxlength="128"></label><p class="n0-account-status" role="status" aria-live="polite"></p><button type="submit" class="n0-account-primary"></button></form><div class="n0-account-profile" hidden><p data-email></p><div class="n0-account-username"><label>Shared username<input data-username type="text" minlength="3" maxlength="17" spellcheck="false" autocomplete="off" placeholder="Choose a username"></label><p class="n0-account-username-help">Your @username appears in n0ise online games. It is separate from your character name and email.</p><button type="button" data-username-save>Save username</button><p data-username-status role="status" aria-live="polite"></p></div><p class="n0-account-profile-status" role="status"></p><button type="button" data-signout>Sign out</button></div><button class="n0-account-guest" type="button" data-guest>Continue as guest</button>';
  document.body.append(dialog);
  const form = dialog.querySelector('form'), status = dialog.querySelector('.n0-account-status');
  const title=dialog.querySelector('#n0-account-title'), intro=dialog.querySelector('.n0-account-intro');
  let mode='signup', busy=false, generation=0, profile=false, profileVersion=0, profileUser=null;const username=dialog.querySelector('[data-username]'),usernameSave=dialog.querySelector('[data-username-save]'),usernameStatus=dialog.querySelector('[data-username-status]');
  const syncCopy=()=>{
    title.textContent=profile?'Your n0ise account':mode==='signup'?'Create your n0ise account.':'Welcome back.';
    intro.textContent=profile?'You’re signed in to n0ise on this device.':mode==='signup'?'One account for all of n0ise. Access online features as they arrive, or keep creating and playing locally as a guest.':'Sign in to your n0ise account, or continue as a guest.';
  };
  const setMode = next => {
    mode=next;
    dialog.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===next)));
    form.password.autocomplete=next==='signup'?'new-password':'current-password';
    form.password.minLength=next==='signup'?8:1;
    form.querySelector('[type=submit]').textContent=next==='signup'?'Create account':'Sign in';
    status.textContent=''; syncCopy();
  };
  dialog.setMode=setMode;
  dialog.setProfile=session=>{
    profile=!!session; syncCopy(); const version=++profileVersion;profileUser=session?.user?.id||null;username.value='';username.disabled=true;usernameSave.disabled=true;usernameStatus.textContent='';
    if(profileUser){usernameStatus.textContent='Checking shared profile…';void getAccountProfile(session.user.id).then(p=>{if(profileVersion!==version||profileUser!==session.user.id)return;username.value=p.username||'';username.disabled=!p.available;usernameSave.disabled=!p.available;usernameStatus.textContent=p.available?(p.username?'Saved @'+p.username:'Choose your shared username.'):'Shared username service unavailable. Your game name is not a saved account username.';});}
    dialog.querySelector('.n0-account-profile-status').textContent='';
    dialog.querySelector('form').hidden=!!session; dialog.querySelector('.n0-account-modes').hidden=!!session;
    dialog.querySelector('.n0-account-profile').hidden=!session;
    dialog.querySelector('[data-email]').textContent=session?.user?.email || 'You’re signed in.';
    dialog.querySelector('[data-guest]').textContent=session?'Done':'Continue as guest';
  };
  dialog.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{ if(!busy)setMode(b.dataset.mode); }));
  dialog.accountChanged=s=>{if(profileUser&&s?.user?.id!==profileUser){profileVersion++;profileUser=null;username.value='';username.disabled=true;usernameSave.disabled=true;usernameStatus.textContent='Your account changed. Reopen the account dialog.';}};
  usernameSave.onclick=async()=>{if(!profileUser||usernameSave.disabled)return;const version=profileVersion;usernameSave.disabled=true;usernameStatus.textContent='Saving…';try{const p=await saveAccountUsername(username.value,profileUser);if(profileVersion!==version)return;username.value=p.username;usernameStatus.textContent='Saved @'+p.username+' for your n0ise account.';}catch(e){if(profileVersion===version)usernameStatus.textContent=e.message;}finally{if(profileVersion===version)usernameSave.disabled=false;}};
  const finish=result=>{
    profileVersion++;profileUser=null;username.value='';username.disabled=true;usernameSave.disabled=true;
    localSet(DISMISSED,'1'); generation++; busy=false; form.password.value=''; form.querySelector('[type=submit]').disabled=false;
    if(dialog.open)dialog.close(); const resolve=settle; settle=null; pending=null; resolve?.(result);
  };
  dialog.addEventListener('cancel',event=>{event.preventDefault(); finish(null);});
  dialog.addEventListener('close',()=>{if(settle)finish(null);});
  dialog.querySelector('[data-close]').onclick=()=>finish(null);
  dialog.querySelector('[data-guest]').onclick=()=>finish(null);
  dialog.querySelector('[data-signout]').onclick=async()=>{
    const el=dialog.querySelector('.n0-account-profile-status'); el.textContent='';
    try { await signOutAccount(); finish(null); } catch(e){el.textContent=e.message;}
  };
  form.onsubmit=async event=>{
    event.preventDefault(); if(busy || !form.reportValidity())return;
    busy=true; const id=++generation; form.querySelector('[type=submit]').disabled=true; status.textContent='Connecting…';
    const email=form.email.value.trim(), password=form.password.value; form.password.value='';
    try {
      const client=await getSupabaseClient(); if(!client)throw Error('Account service unavailable. You can continue as a guest.');
      if(id!==generation)return;
      const result=mode==='signup'?await client.auth.signUp({email,password,options:{emailRedirectTo:new URL('./',location.origin+'/').href}}):await client.auth.signInWithPassword({email,password});
      if(id!==generation)return;
      if(result.error)throw Error(mode==='signup'?'Could not create account. Check your email or try again later.':'Could not sign in. Check your credentials and verify your email.');
      if(result.data.session)finish(result.data.session);
      else if(mode==='signup'){
        setMode('signin');
        status.textContent='Check your email for a verification link, then sign in. Email delivery may be limited during early access.';
      }else status.textContent='Your account is not signed in yet. Check your email and try again.';
    }catch(e){if(id===generation)status.textContent=e.message||'Could not connect. Try again later.';}
    finally{if(id===generation){busy=false;form.querySelector('[type=submit]').disabled=false;}}
  };
  setMode('signup');
}
export async function openAccountDialog({mode='signin',showProfile=false}={}) {
  if(pending)return pending;
  mountDialog(); dialog.setMode(mode==='signup'?'signup':'signin'); dialog.setProfile(showProfile?seenSession:null);
  pending=new Promise(resolve=>settle=resolve);
  const result=pending; dialog.showModal(); return result;
}
export function installAccountEntry({prompt=false,selector='[data-n0-account]'}={}) {
  ensureStyles();
  const button=document.querySelector(selector);
  if(button){
    button.addEventListener('click',()=>openAccountDialog({mode:'signin',showProfile:!!seenSession}));
    onAccountChange(s=>{button.textContent=s?'Account ✓':'Account'; button.setAttribute('aria-label',s?'Manage your n0ise account':'Create or sign in to your n0ise account');});
  }
  const show=session=>{
    if(!session && !seenSession && !localGet(DISMISSED) && !dialog?.open && prompt)void openAccountDialog({mode:'signup'});
  };
  // No charge or network dependency for local tools. Account SDK unavailable
  // is treated as guest, but the explicit sign-in request remains retryable.
  if(prompt && window.self===window.top && !localGet(DISMISSED)) getAccountSession().then(show);
}
const api={getAccountSession,onAccountChange,openAccountDialog,signOutAccount,getSupabaseClient,installAccountEntry,getAccountProfile,saveAccountUsername,validAccountUsername};
if(typeof window!=='undefined')window.n0iseAccount=api;
