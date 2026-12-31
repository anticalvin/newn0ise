// Run in the full repo: node --test tools/account-test.mjs
// No DOM dependency, network, live email, or production account writes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const source=process.env.N0_ACCOUNT_TEST_PATH ? pathToFileURL(process.env.N0_ACCOUNT_TEST_PATH) : new URL('../ui/account.js',import.meta.url);
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function node(tag='button'){
  return {tag, hidden:false,textContent:'',value:'',dataset:{},attrs:{},events:{},disabled:false,
    setAttribute(k,v){this.attrs[k]=v;},addEventListener(k,f){this.events[k]=f;},
    click(){return this.onclick?.() ?? this.events.click?.();},append(){},remove(){}};
}
function fixture({signupVerified=false,stored=null,profileService=false}={}){
  const button=node(), storage=new Map(), calls=[];
  let current=stored, listener=()=>{}, dialog, username=null;
  const form=node('form'), password=node('input'), email=node('input'), submit=node();
  form.email=email; form.password=password; form.reportValidity=()=>true; form.querySelector=()=>submit;
  const modeNodes=['signup','signin'].map(mode=>Object.assign(node(),{dataset:{mode}}));
  const selectors=new Map([
    ['form',form],['#n0-account-title',node('h2')],['.n0-account-intro',node('p')],['.n0-account-status',node('p')],['.n0-account-profile',node('div')],
    ['.n0-account-modes',node('div')],['[data-email]',node('p')],['[data-close]',node()],
    ['[data-guest]',node()],['[data-signout]',node()],['.n0-account-profile-status',node('p')],['[data-username]',node('input')],['[data-username-save]',node()],['[data-username-status]',node('p')]
  ]);
  const d=Object.assign(node('dialog'),{open:false,showModal(){this.open=true;},close(){this.open=false;queueMicrotask(()=>this.events.close?.());},querySelector(s){assert.ok(selectors.has(s),s);return selectors.get(s);},querySelectorAll(){return modeNodes;}});
  globalThis.document={head:node('head'),body:node('body'),querySelector:()=>button,createElement(tag){if(tag==='dialog'){dialog=d;return d;} return node(tag);}};
  globalThis.window={};window.self=window.top=window;
  globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
  globalThis.location={origin:'https://n0ise.art'};
  const signed=email=>({user:{id:'fake-account-id',email},access_token:'fixture-only'});
  const client={rpc:async(method,args)=>{calls.push([method,args]);if(!profileService)return {error:{code:'PGRST202'}};if(!current)return{error:{code:'42501'}};if(method==='n0ise_profile_get')return{data:{username}};if(method==='n0ise_profile_set'){if(args.p_expected_account!==current.user.id)return{error:{code:'42501'}};if(args.p_username.toLowerCase()==='taken')return{data:{error:'taken'}};username=args.p_username;return{data:{username}};}return{error:{code:'PGRST202'}};},auth:{
      getSession:async()=>({data:{session:current}}),
      onAuthStateChange:cb=>{listener=cb;return {data:{subscription:{unsubscribe(){}}}};},
      signUp:async payload=>{calls.push(['signup',payload]);if(signupVerified){current=signed(payload.email);listener('SIGNED_IN',current);}return {data:{session:current}};},
      signInWithPassword:async payload=>{calls.push(['signin',payload]);if(payload.password==='wrong')return {error:new Error('fixture')};current=signed(payload.email);listener('SIGNED_IN',current);return {data:{session:current}};},
      signOut:async options=>{calls.push(['signout',options]);current=null;listener('SIGNED_OUT',null);return {error:null};}
  }};
  globalThis.supabase={createClient:(_url,key,options)=>{assert.match(key,/^sb_publishable_/);assert.equal(options.auth.flowType,'pkce');return client;}};
  return {button,storage,calls,form,submit,modeNodes,selectors,changeAccount(s){current=s;listener('SIGNED_IN',current);},get dialog(){return dialog;}, async enter(email,password){form.email.value=email;form.password.value=password;await form.onsubmit({preventDefault(){}});await flush();}};
}
let counter=0;
const install=()=>import(source.href+'?fixture='+counter++);
test('guest flow stays dismissible and prompt is shown only once; then verify signup and explicit sign in',async ()=>{
  const f=fixture(), a=await install();
  a.installAccountEntry(); await flush(); assert.notEqual(f.dialog?.open,true,'nobody is asked to sign up just for arriving');
  a.installAccountEntry({prompt:true}); await flush();
  assert.equal(f.dialog.open,true);assert.equal(f.modeNodes[0].attrs['aria-pressed'],'true');
  assert.match(f.selectors.get('#n0-account-title').textContent,/n0ise account/);
  assert.match(f.selectors.get('.n0-account-intro').textContent,/One account for all of n0ise/);
  assert.doesNotMatch(f.dialog.innerHTML,/mzanzi|mzani/i);
  f.selectors.get('[data-guest]').click();await flush();
  assert.equal(f.dialog.open,false);assert.equal(f.storage.get('n0ise.account-prompt.v1'),'1');
  a.installAccountEntry({prompt:true});await flush();assert.equal(f.dialog.open,false);
  const seen=[];const off=a.onAccountChange(s=>seen.push(s?.user.id??null));await flush();
  const dialogResult=a.openAccountDialog({mode:'signup'});assert.equal(f.dialog.open,true);
  await f.enter('qa@example.invalid','test-password');
  assert.equal(f.dialog.open,true);assert.match(f.selectors.get('.n0-account-status').textContent,/Check your email/);
  assert.equal(f.modeNodes[1].attrs['aria-pressed'],'true');
  assert.equal(f.selectors.get('#n0-account-title').textContent,'Welcome back.');
  assert.equal(f.form.password.autocomplete,'current-password');
  assert.equal(f.calls[0][1].options.emailRedirectTo,'https://n0ise.art/');
  assert.equal(f.form.password.value,'');assert.equal(await a.getAccountSession(),null);
  f.modeNodes[1].click();await f.enter('qa@example.invalid','wrong');
  assert.match(f.selectors.get('.n0-account-status').textContent,/Could not sign in/);
  await f.enter('qa@example.invalid','test-password');
  const result=await dialogResult;assert.equal(result.user.id,'fake-account-id');
  assert.equal(f.dialog.open,false);assert.equal(f.button.textContent,'Account ✓');
  assert.equal((await a.getAccountSession()).user.id,'fake-account-id');
  assert.ok(seen.includes('fake-account-id'));
  const profileResult=a.openAccountDialog({showProfile:true});
  assert.equal(f.selectors.get('.n0-account-profile').hidden,false);
  assert.equal(f.selectors.get('#n0-account-title').textContent,'Your n0ise account');
  assert.equal(f.selectors.get('[data-email]').textContent,'qa@example.invalid');
  await f.selectors.get('[data-signout]').onclick();await flush();
  assert.equal(await profileResult,null);assert.equal(await a.getAccountSession(),null);
  assert.equal(f.calls.at(-1)[0],'signout');assert.equal(f.calls.at(-1)[1].scope,'local');
  assert.equal(f.button.textContent,'Account');off();
});
test('immediate authenticated signup resolves session without pretend verification',async ()=>{
  const f=fixture({signupVerified:true}),a=await install(),result=a.openAccountDialog({mode:'signup'});
  await f.enter('qa@example.invalid','test-password');
  assert.equal((await result).user.id,'fake-account-id');
  assert.equal(f.dialog.open,false);assert.equal(await a.getAccountSession()!==null,true);
});
test('existing session suppresses first-run prompt; session listeners are removable',async ()=>{
  const stored={user:{id:'already-signed',email:'qa@example.invalid'}};
  const f=fixture({stored}),a=await install();a.installAccountEntry();await flush();
  assert.equal(f.dialog,undefined);assert.equal(f.button.textContent,'Account ✓');
  let n=0;const off=a.onAccountChange(()=>n++);await flush();assert.equal(n,1);off();await a.signOutAccount();assert.equal(n,1);
});

test('shared username profile is server authoritative, own-account scoped and fails closed',async()=>{
 const stored={user:{id:'fixture-owner',email:'private@example.invalid'}},f=fixture({stored,profileService:true}),a=await install();
 assert.deepEqual(await a.getAccountProfile(),{available:true,username:null});
 const p=a.openAccountDialog({showProfile:true});await flush();await flush();
 const input=f.selectors.get('[data-username]'),save=f.selectors.get('[data-username-save]'),status=f.selectors.get('[data-username-status]');
 assert.equal(save.disabled,false);input.value='Aster_1';await save.onclick();assert.match(status.textContent,/Saved @Aster_1/);
 assert.deepEqual(await a.getAccountProfile(),{available:true,username:'Aster_1'});
 assert.equal(a.validAccountUsername('private@example.invalid'),false);assert.equal(a.validAccountUsername('ab'),false);
 await assert.rejects(a.saveAccountUsername('taken'),/another account/);
 f.changeAccount({user:{id:'fixture-different',email:'another@example.invalid'}});assert.equal(input.value,'');assert.equal(save.disabled,true);
 await assert.rejects(a.saveAccountUsername('Other','fixture-owner'),/same account/);
 f.selectors.get('[data-guest]').click();await p;
 assert.ok(![...f.storage.values()].includes('Aster_1'),'no local username authority');
});
