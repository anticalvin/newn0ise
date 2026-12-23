// One deliberate tap per primary pointer session; a drag that returns to its
// starting pixel must not become a tap. Keep identity/state with the start.
export function createRoomGesture(threshold=8){
  let active=null;
  function begin(e,state){
    if(active||!e.isPrimary||e.button!==0)return false;
    active={id:e.pointerId,state,x:e.clientX,y:e.clientY,moved:false};return true;
  }
  function move(e){
    if(!active||e.pointerId!==active.id)return null;
    if(Math.hypot(e.clientX-active.x,e.clientY-active.y)>threshold)active.moved=true;
    return active;
  }
  function end(e,state){
    const a=move(e);if(!a)return null;
    active=null;return {tap:!a.moved&&a.state===state,startState:a.state};
  }
  function cancel(e){if(!active||e&&e.pointerId!==active.id)return false;active=null;return true;}
  return {begin,move,end,cancel};
}
