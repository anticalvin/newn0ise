import test from 'node:test';
import assert from 'node:assert/strict';
import {createLobbyApi,lobbyCharacter,invitationCode} from '../ui/mzanzi-online.js';
const pick={name:'Mpho',city:'joburg',character:{kind:'custom',appearance:{image:'https://private.example/file'},email:'private@example.com'}};
const id='12345678-1234-1234-1234-123456789abc';
test('lobby strips private or unnecessary appearance data',()=>{
 assert.deepEqual(lobbyCharacter(pick),{p_name:'Mpho',p_city:'joburg',p_character:{kind:'custom'}});
 assert.throws(()=>lobbyCharacter({...pick,city:'malicious'}));
 assert.throws(()=>lobbyCharacter({...pick,name:' '}));
 assert.throws(()=>lobbyCharacter({...pick,character:{kind:'other'}}));
});
test('invite codes only accept ASCII letters/digits',()=>{
 assert.equal(invitationCode(' aabb1234 '),'AABB1234');
 assert.throws(()=>invitationCode('<script>'));
 assert.throws(()=>invitationCode('12345'));
});
test('host/join/heartbeat/lobby/leave use exactly the authorized RPCs',async()=>{
 const calls=[];const api=createLobbyApi({rpc:async(...args)=>{calls.push(args);return {error:null,data:{id}}}});
 assert.deepEqual(await api.host(pick),{id});
 await api.join('abcd1234',pick); await api.lobby(id); await api.heartbeat(id); await api.leave(id);
 assert.deepEqual(calls,[
  ['mzanzi_host',{p_name:'Mpho',p_city:'joburg',p_character:{kind:'custom'}}],
  ['mzanzi_join',{p_code:'ABCD1234',p_name:'Mpho',p_character:{kind:'custom'}}],
  ['mzanzi_lobby',{p_session:id}],['mzanzi_heartbeat',{p_session:id}],['mzanzi_leave',{p_session:id}]
 ]);
 assert.throws(()=>api.lobby('other'),/Invalid lobby/);
});
test('server errors do not expose internals',async()=>{
 const forbidden=createLobbyApi({rpc:async()=>({error:{code:'42501',message:'internal secret'}})});
 await assert.rejects(forbidden.host(pick), /no longer access/);
 const error=createLobbyApi({rpc:async()=>{throw Error('private internals')}});
 await assert.rejects(error.host(pick), /connection interrupted/);
});

import {openMzanziOnline} from '../ui/mzanzi-online.js';
function fakeDocument(){
 class El {
  constructor(tag){this.tag=tag;this.children=[];this.style={};this.events={};this.isConnected=false;this.textContent='';}
  setAttribute(k,v){this[k]=v;}
  addEventListener(name,fn){this.events[name]=fn;}
  append(...children){this.children.push(...children);for(const ch of children){ch.parent=this;ch.isConnected=this.isConnected;}}
  replaceChildren(...children){this.children=[];this.append(...children);}
  querySelectorAll(tag){return this.children.flatMap(c=>[...(c.tag===tag?[c]:[]),...c.querySelectorAll(tag)]);}
  showModal(){this.open=true;}
  close(){this.open=false;}
  focus(){}
  remove(){this.isConnected=false;this.parent.children=this.parent.children.filter(c=>c!==this);}
  trigger(name){this.events[name]?.({preventDefault(){}});}
 }
 const body=new El('body');body.isConnected=true;
 return {body,createElement:tag=>new El(tag)};
}
const tick=()=>new Promise(r=>setImmediate(r));
test('online dialog requests sign-in, joins/loads private members, and leaves',async()=>{
 const doc=fakeDocument();let session=null,authOpen=0,unsub=0;const calls=[];
 const auth={getAccountSession:async()=>session,
  openAccountDialog:async()=>{authOpen++;session={user:{id:'u1'}};},
  onAccountChange:()=>()=>{unsub++}};
 const api={host:async()=>({id}),join:async(code,s)=>{calls.push(['join',code,s.character]);return{id};},
  heartbeat:async()=>calls.push(['beat']),lobby:async()=>({id,city:'joburg',host_id:'u1',invite_code:null,members:[{user_id:'u1',display_name:'Mpho'},{user_id:'u2',display_name:'<img>'}]}),leave:async()=>calls.push(['leave'])};
 const modal=await openMzanziOnline(pick,{document:doc,auth,api});
 assert.equal(authOpen,1); assert.equal(modal.open,true);
 modal.querySelectorAll('input')[0].value='aabb1234';
 modal.querySelectorAll('button').find(x=>x.textContent==='Join a friend').trigger('click');
 await tick();await tick();
 assert.deepEqual(calls,[['join','aabb1234',{kind:'custom'}],['beat']]);
 assert.equal(modal.querySelectorAll('li')[1].textContent,'<img>');
 assert.equal(modal.querySelectorAll('input').length,0);
 modal.querySelectorAll('button').find(x=>x.textContent==='Leave lobby').trigger('click');
 await tick();
 assert.equal(doc.body.children.length,0); assert.equal(unsub,1); assert.deepEqual(calls.at(-1),['leave']);
});
test('joined member sees Join game, cannot enter until host pins and uses server city, without leaving membership',async()=>{
 const doc=fakeDocument(),guest='12345678-1234-1234-1234-123456789aba',host='12345678-1234-1234-1234-123456789abb';
 const session={user:{id:guest}},calls=[];let started=false,ticket;
 const auth={getAccountSession:async()=>session,onAccountChange:()=>()=>{}};
 const api={join:async()=>({id}),heartbeat:async()=>{},lobby:async()=>({id,city:'durban',host_id:host,members:[{user_id:guest,display_name:'Guest'},{user_id:host,display_name:'Host'}]}),leave:async()=>calls.push('leave')};
 const modal=await openMzanziOnline(pick,{document:doc,auth,api,build:async()=> '0123456789',bundle:async()=> '01234567',
    begin:async()=>{if(!started)throw Error('Host must launch the game first');return 123;},onLaunch:async value=>{ticket=value;}});
 modal.querySelectorAll('input')[0].value='aabb1234';modal.querySelectorAll('button').find(b=>b.textContent==='Join a friend').trigger('click');await tick();await tick();
 const btn=modal.querySelectorAll('button').find(b=>b.textContent==='Join game');assert.ok(btn);btn.trigger('click');await tick();await tick();
 assert.equal(ticket,undefined);assert.equal(modal.open,true);
 started=true;btn.trigger('click');await tick();await tick();
 assert.deepEqual(ticket,{id,user:guest,city:'durban',build:'0123456789',bundle:'01234567',seq:123});
 assert.equal(doc.body.children.length,0);assert.deepEqual(calls,[]);
});
