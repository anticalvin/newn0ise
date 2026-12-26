// Public browser credential only. RLS protects all multiplayer tables.
const PROJECT_URL = 'https://ugifsvvtvfarubqniqnz.supabase.co';
const PUBLISHABLE_KEY = 'sb_publishable_BzFzEY0I4bRmeYgh9fQQ7g_wZ3uBbNj';
const DISMISSED = 'n0ise.account-prompt.v1';
let clientPromise, dialog, pending, settle, stylesheet;
let seenSession = null;
const listeners = new Set();
const notify = session => { seenSession = session; for (const fn of listeners) try { fn(session); } catch {} };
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
  dialog.innerHTML='<div class="n0-account-top"><span>n0ise / account</span><button type="button" data-close aria-label="Close account dialog">×</button></div><h2 id="n0-account-title">Create your n0ise account.</h2><p class="n0-account-intro">One account for all of n0ise. Access online features as they arrive, or keep creating and playing locally as a guest.</p><div class="n0-account-modes" role="group" aria-label="Account action"><button data-mode="signup" type="button">Create account</button><button data-mode="signin" type="button">Sign in</button></div><form><label>Email<input name="email" type="email" autocomplete="email" required maxlength="254"></label><label>Password<input name="password" type="password" required minlength="8" maxlength="128"></label><p class="n0-account-status" role="status" aria-live="polite"></p><button type="submit" class="n0-account-primary"></button></form><div class="n0-account-profile" hidden><p data-email></p><p class="n0-account-profile-status" role="status"></p><button type="button" data-signout>Sign out</button></div><button class="n0-account-guest" type="button" data-guest>Continue as guest</button>';
  document.body.append(dialog);
  const form = dialog.querySelector('form'), status = dialog.querySelector('.n0-account-status');
  const title=dialog.querySelector('#n0-account-title'), intro=dialog.querySelector('.n0-account-intro');
  let mode='signup', busy=false, generation=0, profile=false;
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
    profile=!!session; syncCopy();
    dialog.querySelector('.n0-account-profile-status').textContent='';
    dialog.querySelector('form').hidden=!!session; dialog.querySelector('.n0-account-modes').hidden=!!session;
    dialog.querySelector('.n0-account-profile').hidden=!session;
    dialog.querySelector('[data-email]').textContent=session?.user?.email || 'You’re signed in.';
    dialog.querySelector('[data-guest]').textContent=session?'Done':'Continue as guest';
  };
  dialog.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{ if(!busy)setMode(b.dataset.mode); }));
  const finish=result=>{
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
export function installAccountEntry({prompt=true,selector='[data-n0-account]'}={}) {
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
const api={getAccountSession,onAccountChange,openAccountDialog,signOutAccount,getSupabaseClient,installAccountEntry};
if(typeof window!=='undefined')window.n0iseAccount=api;
