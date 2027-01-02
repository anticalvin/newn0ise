// A room owns the requests necessary for its own composition. Never wait on
// unrelated streamed world assets. On timeout keep the room's existing shell,
// collision and authored/fallback furniture; ignore any late model swaps.
export const ROOM_ASSET_LIMIT=18000;
export class RoomAssets {
  constructor(total,started=performance.now()){
    this.total=total;this.pending=total;this.loaded=0;this.failed=0;this.started=started;this.sealed=false;this.timedOut=false;
  }
  finish(ok){if(this.sealed||!this.pending)return;this.pending--;if(ok)this.loaded++;else this.failed++;}
  cancel(){this.sealed=true;}
  check(now=performance.now()){
    if(this.pending&&!this.sealed&&now-this.started>=ROOM_ASSET_LIMIT){this.timedOut=true;this.sealed=true;}
    return {ready:!this.pending||this.sealed,pending:this.pending,total:this.total,loaded:this.loaded,failed:this.failed,timedOut:this.timedOut};
  }
}
export const roomAssetStatus=(room,now=performance.now())=>room?.assets?.check(now)??{ready:true,pending:0,total:0,loaded:0,failed:0,timedOut:false};

// The visible opaque room is a welded shell/furniture mesh (or composed suite).
// Observe a real main-camera draw after all tracked assets settle. Do not infer
// paint from a loaded promise, elapsed frame count or a shadow/reflection pass.
export const ROOM_PAINT_LIMIT=5000;
const painted=new WeakMap();
export function roomDrawStatus(room,world,now=performance.now()){
  const group=room?.group,renderer=world?.a?.renderer,camera=world?.a?.camera;
  if(!group?.traverse||!renderer?.isWebGLRenderer||!camera)return {ready:true,timedOut:false};
  let gate=painted.get(group);
  if(!gate){
    const hooks=[];gate={started:now,ready:false,timedOut:false,clear(){for(const [m,prior,hook] of hooks)if(m.onAfterRender===hook)m.onAfterRender=prior;hooks.length=0;}};painted.set(group,gate);
    group.traverse(m=>{if(!m.isMesh||!m.geometry?.attributes?.position?.count||m.material?.transparent)return;const prior=m.onAfterRender,hook=function(...args){prior?.apply(this,args);if(args[0]===renderer&&args[2]===camera){gate.ready=true;gate.clear();}};hooks.push([m,prior,hook]);m.onAfterRender=hook;});
  }
  if(!gate.ready&&globalThis.document?.hidden)gate.started=now;
  if(!gate.ready&&now-gate.started>=ROOM_PAINT_LIMIT){gate.ready=true;gate.timedOut=true;gate.clear();}
  return {ready:gate.ready,timedOut:gate.timedOut};
}
export function cancelRoomDraw(room){const gate=painted.get(room?.group);if(gate){gate.clear();painted.delete(room.group);}}
// A failed or stalled shared kit is not grounds to wait forever. Room builders
// may use their complete authored fallback, but never reveal a missing shell.
export async function settleRoomKits(tasks,limit=ROOM_ASSET_LIMIT){
  let timer;try{await Promise.race([Promise.allSettled(tasks),new Promise(r=>{timer=setTimeout(r,limit);})]);}finally{clearTimeout(timer);}
}
