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
