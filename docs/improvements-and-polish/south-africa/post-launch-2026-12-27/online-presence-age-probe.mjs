// Deterministic offline probe of the actual private co-presence client and real
// three.js CPU scene construction. Synthetic users/scene/protocol; no network.
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const root=path.resolve(process.argv[2]||'.');
const src=f=>pathToFileURL(path.join(root,f)).href;
const {createMzanziPresence,PRESENCE_STALE_MS,PRESENCE_REQUEST_TIMEOUT_MS}=await import(src('ui/mzanzi-presence.js'));
const {createOnlinePeers}=await import(src('src/core/online-peers.js'));
const THREE=await import(src('node_modules/three/build/three.module.js'));

const SID='00000000-0000-0000-0000-000000000001',ME='00000000-0000-0000-0000-000000000002',PEER='00000000-0000-0000-0000-000000000003';
const stamp=1700000000000, build='123456789a';
let t=0,id=0;const jobs=new Map();
const clock={
  now:()=>t, schedule:(fn,ms)=>{jobs.set(++id,{at:t+ms,fn});return id;},cancel:h=>jobs.delete(h),
  async flush(){for(let i=0;i<6;i++)await Promise.resolve();},
  async advance(ms){
    const end=t+ms;
    for(;;){
      const due=[...jobs.entries()].filter(([,j])=>j.at<=end).sort(([,a],[,b])=>a.at-b.at)[0];
      if(!due)break; jobs.delete(due[0]);t=due[1].at;due[1].fn();await this.flush();
    }
    t=end;await this.flush();
  }
};
// The server last saw the synthetic friend at time zero. No new sample after
// their connection drops. Server snapshots correctly filter old data at query
// time; the second snapshot is generated while that sample is still fresh.
const remote={user_id:PEER,display_name:'Friend fixture',x:-1190,z:4350,yaw:0,updated_at:stamp,seq:7};
const calls=[],errors=[];
const client={
  rpc(method,params){
    assert.equal(method,'mzanzi_presence');assert.equal(params.p_visible,true);
    const call={start:t,serverSnapshot:null,delivery:null};calls.push(call);
    if(calls.length===3){
      let fail;
      const request=new Promise((_,reject)=>{fail=reject;});
      request.abortSignal=signal=>{signal.addEventListener('abort',()=>fail(Error('abort')),{once:true});return request;};
      return request;
    }
    assert.ok(calls.length<=2,'unexpected poll');
    const snapshot=t;call.serverSnapshot=snapshot;
    const payload={data:{server_time:stamp+snapshot,peers:snapshot<PRESENCE_STALE_MS?[remote]:[]}};
    if(calls.length===1){call.delivery=t;return Promise.resolve(payload);}
    return new Promise(resolve=>clock.schedule(()=>{call.delivery=t;resolve(payload);},4900));
  }
};
const c=createMzanziPresence({client,sessionId:SID,userId:ME,build,sample:()=>({x:-1200,z:4342,yaw:0}),now:clock.now,wallTime:()=>stamp+t,schedule:clock.schedule,cancel:clock.cancel,onError:e=>errors.push(e)});
// CPU Three scene, actual createOnlinePeers renderer, minimal fake nameplate
// drawing context (no WebGL or DOM claim). Only label calls are stubbed.
globalThis.document={createElement(tag){assert.equal(tag,'canvas');return {width:0,height:0,getContext(type){assert.equal(type,'2d');return {fillRect(){},fillText(){}};}};}};
const world={group:new THREE.Group(),origin:{x:-1200,z:4342},tilePending:()=>false,groundAt:()=>2};
const layer=createOnlinePeers(world,{update:()=>c.getPeers(world.origin)});
const observations=[];
function observe(point){
 layer.update(.016);
 const peers=c.getPeers(world.origin);
 const row=world.group.children.find(g=>g.name==='mzanzi-online-peers');
 assert.ok(row);
 observations.push({point,tMs:t,trueRemoteSampleAgeMs:t,peerCount:peers.length,clientPeerAgeMs:peers[0]?.age??null,
    renderedPeerRoots:row.children.length,anyVisiblePeer:row.children.some(p=>p.visible),localAck:!!c.getAcknowledged(),
    position:row.children[0]?.position.toArray()??null});
}
c.start();await clock.advance(0);observe('initial-friend');
await clock.advance(1000);observe('second-snapshot-in-flight');
await clock.advance(4000);observe('friend-expired');
await clock.advance(899);observe('before-delayed-delivery');
await clock.advance(1);await clock.advance(0);observe('old-snapshot-delivered');
await clock.advance(100);observe('local-ack-expires-by-send-time');
await clock.advance(3899);observe('old-marker-still-visible');
await clock.advance(1);observe('revived-marker-expires');
const by=Object.fromEntries(observations.map(x=>[x.point,x]));
assert.equal(by['initial-friend'].renderedPeerRoots,1);
assert.equal(by['friend-expired'].renderedPeerRoots,0);
assert.equal(by['before-delayed-delivery'].renderedPeerRoots,0);
assert.equal(by['old-snapshot-delivered'].trueRemoteSampleAgeMs,5900);
assert.equal(by['old-snapshot-delivered'].clientPeerAgeMs,1000);
assert.equal(by['old-snapshot-delivered'].anyVisiblePeer,true);
assert.equal(by['local-ack-expires-by-send-time'].localAck,false);
assert.equal(by['old-marker-still-visible'].trueRemoteSampleAgeMs,9899);
assert.equal(by['old-marker-still-visible'].renderedPeerRoots,1);
assert.equal(by['revived-marker-expires'].renderedPeerRoots,0);
assert.equal(errors.length,0);assert.equal(calls.length,3);
assert.ok(calls[1].delivery-calls[1].start<PRESENCE_REQUEST_TIMEOUT_MS);
c.stop();await clock.flush();layer.dispose();
assert.equal(world.group.children.length,0);
console.log(JSON.stringify({baseline:'fd0c81483052a351e4b6a1de9497c41e4a501fac',fixture:'Synthetic two-member transport + actual Three scene, deterministic monotonic clock; server response snapshot generated at request start and delayed inbound only; local no network/credentials/GPU.',staleMs:PRESENCE_STALE_MS,requestTimeoutMs:PRESENCE_REQUEST_TIMEOUT_MS,threeVersion:THREE.REVISION,calls,observations,errors,cleanup:'Peer layer removed and in-flight work cancelled'},null,2));
