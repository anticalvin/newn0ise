// Streamed South Africa has its own context-aware controller actions. Local Core and editor keep their existing controls.
export const sonyPad = id => /054c|dualsense|dualshock|wireless controller/i.test(id || '');
export function padLabels(pad) {
  const sony = pad?.family === 'sony', active = !!pad?.active;
  const p = sony ? { use:'□', secondary:'△', timing:'×', cancel:'○', handbrake:'×', mode:pad.touchpad?'Touchpad':'Create', move:'L stick', run:'L3', left:'D-pad ←', right:'D-pad →', pause:'Options', map:'D-pad ↓', phone:'D-pad ↑', radio:'D-pad →' } : {use:'X',secondary:'Y',timing:'A',cancel:'B',handbrake:'A',mode:'View',move:'L stick',run:'LS',left:'D-pad ←',right:'D-pad →',pause:'Menu',map:'D-pad ↓',phone:'D-pad ↑',radio:'D-pad →'};
  const k={use:'E',secondary:'F',timing:'J',cancel:'Esc',handbrake:'Space',mode:'Tab',move:'WASD',run:'Shift',left:'A',right:'D',pause:'Esc',map:'M',phone:'O',radio:';'};
  return active ? p : k;
}
export function geoModeAllowed(w, exported=false) {
  return !!w?.active && !!w.ready && !exported && !w.profile && !w.prompting && !w.play?.panel && !w.shell?.paused && !w.shell?.radioPicker && !w.shell?.computer?.opened && !w.shell?.tv?.seated && !w.life?.gyms?.job && !w.law?.theft?.job && !w.a?.map?.el?.classList.contains('on') && !w.a?.phone?.open && !w.a?.ui?.modalOpen?.();
}
export function clearGeoPad(w,pad) {
  if (!pad?.geoHeld) return;
  pad.geoHeld=false;
  if(w?.life)w.life.holding=false;
  if(w?.law?.theft)w.law.theft.held=false;
  if(w?.play?.contracts)w.play.contracts.held=false;
  if(w?.brawl){w.brawl.guard=false;w.brawl.held=false;w.brawl.aiming=false;}
}
function focusMenu(el,edge) {
  if (!el) return;
  const buttons=[...el.querySelectorAll('button:not(:disabled)')].filter(b=>!b.hidden && b.getClientRects().length);
  const i=buttons.indexOf(document.activeElement), next=edge(13)||edge(15), prev=edge(12)||edge(14);
  if ((next||prev)&&buttons.length)buttons[(Math.max(-1,i)+(prev?-1:1)+buttons.length)%buttons.length]?.focus({preventScroll:true});
  else if(edge(0)) (buttons[i]||buttons[0])?.click();
}
export function geoPad(w,pad,cur,edge,exported=false) {
  const a=w.a, sh=w.shell, l=w.life, theft=w.law?.theft, gy=l?.gyms;
  if(!w.ready||w.profile){clearGeoPad(w,pad);return {blocked:true};}
  const pressed=Object.values(cur).some(Boolean); if(pressed)pad.geoHeld=true;
  const back=edge(1), confirm=edge(0), use=edge(2), secondary=edge(3);
  if (w.prompting){if(confirm)w.answerPrompt(true); else if(back)w.answerPrompt(false);return {blocked:true};}
  if(a.ui.modalOpen?.()) {if(back)a.ui.closeAll();return {blocked:true};}
  if(sh?.computer?.opened){if(back)sh.computer.close();else focusMenu(sh.computer.el,edge);return {blocked:true};}
  if(sh?.radioPicker){if(back)sh.setRadioPicker(false);else focusMenu(sh.$.radioPicker,edge);return {blocked:true};}
  if(sh?.paused){if(back||edge(9))sh.pause(false);else focusMenu(sh.$.pause,edge);return {blocked:true};}
  if(w.play?.panel){if(back)w.play.close();else focusMenu(w.play.panel==='talk'?sh?.$?.talk:w.play.el,edge);return {blocked:true};}
  if(a.map?.el?.classList.contains('on')){if(back)a.map.toggle(false);else focusMenu(a.map.el,edge);return {blocked:true};}
  if(a.phone?.open){if(back)a.phone.toggle?.(); else focusMenu(a.phone.el,edge);return {blocked:true};}
  if(theft?.job){
    if(back||secondary){const engine=theft.job.kind==='engine';theft.stop();if(engine)w.say(w.interact().msg,2200);}
    else {theft.held=!!cur[0];if(confirm&&theft.job.kind==='door')theft.press();}
    return {blocked:true};
  }
  if(gy?.job){
    if(back||secondary)gy.stop();
    else if(gy.job.id==='mill'){if(edge(14))gy.tap('a');if(edge(15))gy.tap('d');}
    else if(confirm)gy.tap('j');
    return {blocked:true};
  }
  if(sh?.tv?.seated){
    if(back||secondary){if(sh.tv.focused)sh.tv.setFocus(false);else sh.tv.stand();}
    else if(confirm)sh.tv.powered?sh.tv.toggleFocus():sh.tv.watch();
    else if(edge(14)||edge(15))sh.tv.cycle(edge(15)?1:-1);
    return {blocked:true};
  }
  const mode=edge(pad.touchpad?17:8);
  if(mode && geoModeAllowed(w,exported)){a.toggleMode();return {blocked:true};}
  if(w.mode==='edit') return {editor:true};
  if(edge(9)){sh?.pause(true);return {blocked:true};}
  if(edge(12)){a.phone?.toggle?.();return {blocked:true};}
  if(edge(13)){a.map?.toggle(true);return {blocked:true};}
  if(edge(15)&&w.driving&&sh?.radioAvailable()){sh.setRadioPicker(true);return {blocked:true};}
  if(secondary){
    if(!w.driving&&w.summit?.nearCable?.()!=null)w.summit.startCable();
    else w.say(w.interact().msg,2200);
  }
  if(l){
    const ready=l.ready()||w.home&&l.target?.kind==='home';
    if(ready&&l.target){if(cur[2]){l.holding=true;if(use)l.use();}else if(!a.input.keys.has('e'))l.holding=false;}
    else if(!a.input.keys.has('e'))l.holding=false;
    if(w.play?.contracts && w.play.job?.cases){w.play.contracts.held=!!cur[2];}
  }
  if(w.brawl && (!gy?.bout || gy.bout.t>=0)){
    if(w.brawl.canAttack()){
      w.brawl.held=!!cur[7];w.brawl.guard=!!cur[6]&&w.brawl.weapon==='fists';w.brawl.aiming=!!cur[6]&&w.brawl.weapon!=='fists';
      if(edge(7))w.brawl.trigger();
    }
  }
  return {jump:!w.driving&&confirm, handbrake:w.driving&&!!cur[0], run:!!cur[10], throttle:w.driving?Number(cur[7])-Number(cur[6]):undefined};
}
