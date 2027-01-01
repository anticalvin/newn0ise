// Streamed South Africa has its own context-aware controller actions. Local Core and editor keep their existing controls.
import { move, DPAD } from './spatial.mjs';
export const sonyPad = id => /054c|dualsense|dualshock|wireless controller/i.test(id || '');
export function padLabels(pad) {
  const sony = pad?.family === 'sony', active = !!pad?.active;
  const p = sony ? { use:'□', secondary:'△', timing:'×', jump:'×', cancel:'○', handbrake:'×', mode:pad.touchpad?'Touchpad':'Create', move:'L stick', run:'L3', behind:'R3', wheel:'L1', reload:'R1', guard:'L2', fire:'R2', left:'D-pad ←', right:'D-pad →', pause:'Options', map:'D-pad ↓', phone:'D-pad ↑', phoneConfirm:'×',phoneCancel:'○', radio:'D-pad →' } : {use:'X',secondary:'Y',timing:'A',jump:'A',cancel:'B',handbrake:'A',mode:'View',move:'L stick',run:'LS',behind:'RS',wheel:'LB',reload:'RB',guard:'LT',fire:'RT',left:'D-pad ←',right:'D-pad →',pause:'Menu',map:'D-pad ↓',phone:'D-pad ↑',phoneConfirm:'X',phoneCancel:'B',radio:'D-pad →'};
  const k={use:'E',secondary:'F',timing:'J',jump:'Space',cancel:'Esc',handbrake:'Space',mode:'Tab',move:'WASD',run:'Shift',behind:'`',wheel:'Q',reload:'R',guard:'Right click',fire:'Click',left:'A',right:'D',pause:'Esc',map:'M',phone:'O',phoneConfirm:'Enter',phoneCancel:'Esc',radio:';'};
  return active ? p : k;
}
/* the Controls page, for the controller in your hands */
export function padHelp(L) {
  return [['People',[[L.use,'Say hello to whoever you look at, and goodbye'],[L.left,'Ask them something'],['D-pad ↑','Be nice'],[L.right,'Wind them up'],['Hold '+L.use,'Take their money, once their hands are up']]],['On foot',[[L.move,'Walk, jog, and sprint if you keep going'],[L.run,'Sprint now'],['R stick','Look'],[L.behind,'Tap: first / third person. Hold: look back; release to restore. G: torch indoors; T or middle click: sights'],[L.jump,'Jump, vault, climb, roll in a fight'],[L.use,'Interact, hold to rob or repair. A punch when there is nothing to use'],[L.secondary,'Get in, open doors, take the lift'],[L.cancel,'Crouch, or slide out of a run. Let go of a wall, stand up from a seat'],[L.left,'Food out of the bag, or away. Hold to drop it'],[L.right,'Jobs and dispatch'],['Move furniture at your own front door',L.jump+' picks up and puts down, '+L.use+' turns, '+L.secondary+' puts away, '+L.right+' buys, '+L.cancel+' is done'],[L.left+' / '+L.right,'Gun variants [ ] · Left puts cargo down (Backspace)'],[L.use,'Caught: tap repeatedly, hold, or press once on gold']]],
    ['Fighting and painting',[[L.wheel,'Equipment. Hold, point with a stick, let go'],[L.left+' '+L.right,'In the wheel: the next one of that kind you carry'],['D-pad ↑ ↓','In the wheel: the next slot, without the stick'],[L.reload,'In the wheel: switch Weapons / Items'],[L.secondary,'In the wheel: also switch pages'],[L.wheel,'In a tapped-open wheel: previous kind'],[L.fire,'Punch, fire or spray. With the ball: hold, and let go to throw'],[L.guard,'Guard or aim'],[L.reload,'Beside a wall or a car: take cover, and leave it. Anywhere else: reload, or the next colour'],[L.guard+' in cover','Lean out to shoot. Let go to come back'],[L.use+' in cover','Reload'],[L.left+' '+L.right,'Spray cap, thin or fat'],[L.cancel,'Take back the last line']]],
    ['Driving',[[L.fire+' '+L.guard,'Throttle and brake'],[L.move,'Steer'],[L.handbrake,'Handbrake. Stay on the throttle to hold the slide'],[L.run,'Boost. Drifts, near misses and jumps fill it'],[L.use,'Petrol, stopped at the pumps'],[L.secondary,'Get out'],['Hold '+L.cancel,'Put the car back on the road'],[L.wheel+' '+L.reload,'Change live radio station'],[L.radio,'Radio station picker'],[L.left,'Change vehicle'],[L.behind,'Tap: first / third person. Hold: look back']]],
    ['Flying and water',[[L.fire,'More power, or climb'],[L.guard,'Less power and brakes, or descend'],['Hold '+L.cancel,'Dive, while you swim'],['Hold '+L.jump,'Come up'],[L.secondary,'Get out, board or swim']]],
    ['Locks and gyms',[[L.jump,'Press in time'],[L.move,'Turn a dial'],[L.left+' '+L.right,'Step, on the treadmill'],[L.cancel,'Stop']]],
    ['Map and menus',[[L.map,'Map'],['Sticks','Move the map'],[L.fire+' '+L.guard,'Zoom'],[L.jump,'Choose'],[L.use,'Route to the place you chose'],[L.wheel+' '+L.reload,'Next page in the pause menu'],[L.phone,'Phone'],[L.pause,'Pause'],[L.mode,'Edit or Play']]]];
}
export function geoModeAllowed(w, exported=false) {
  return !!w?.active && !!w.ready && !w.startupPending && !exported && !w.profile && !w.prompting && !w.play?.panel && !w.shell?.paused && !w.shell?.radioPicker && !w.shell?.computer?.opened && !w.shell?.tv?.seated && !w.life?.gyms?.job && !w.law?.theft?.job && !w.a?.map?.el?.classList.contains('on') && !w.a?.phone?.open && !w.a?.ui?.modalOpen?.();
}
export function clearGeoPad(w,pad) {
  w?.skate?.clearInput?.();
  w?.life?.daily?.law?.struggle?.input('pad',false);
  if(pad){pad.turn=0;pad.downAt={};pad.missionHeld=false;if(pad.wheelHeld){pad.wheelHeld=false;if(w?.play?.panel==='wheel')w.play.close();}}
  if (!pad?.geoHeld) return;
  pad.geoHeld=false;
  if(w?.life)w.life.holding=false;
  if(w?.law?.theft)w.law.theft.held=false;
  if(w?.play?.contracts)w.play.contracts.held=false;
  if(w?.brawl){w.brawl.guard=false;w.brawl.held=false;w.brawl.aiming=false;}
}
/* the left stick works a menu like the d-pad does: one step for a push, more if you keep it there */
export function stickStep(pad,dt) {
  const x=pad?.lx||0, y=pad?.ly||0, m=Math.max(Math.abs(x),Math.abs(y)); if(m<.42){if(pad)pad.navT=pad.navK=null;return -1;} if(m<.6)return -1;
  const k=Math.abs(y)>=Math.abs(x)?(y<0?12:13):(x<0?14:15); if(pad.navK!==k){pad.navK=k;pad.navT=.42;return k;} pad.navT-=dt; if(pad.navT<=0){pad.navT=.15;return k;} return -1;
}
function focusMenu(el,edge) {
  if (!el) return;
  const buttons=[...el.querySelectorAll('button:not(:disabled)')].filter(b=>!b.hidden && b.getClientRects().length), on=document.activeElement, tag=on&&el.contains?.(on)?on.tagName:'';
  /* a slider or a list: left and right change it, up and down leave it */
  if((tag==='INPUT'&&on.type==='range'||tag==='SELECT')&&(edge(14)||edge(15))){const d=edge(15)?1:-1;if(tag==='SELECT')on.selectedIndex=Math.max(0,Math.min(on.options.length-1,on.selectedIndex+d));else if(d>0)on.stepUp();else on.stepDown();for(const t of ['input','change'])on.dispatchEvent(new Event(t,{bubbles:true}));return;}
  const i=buttons.indexOf(document.activeElement), way=[12,13,14,15].find(k=>edge(k));
  if (way!==undefined&&buttons.length)move(el,DPAD[way]);
  else if(edge(0)||edge(2)){if(i>=0)buttons[i].click();else if(tag==='A'||tag==='INPUT'&&on.type!=='range')on.click();else if(!tag||tag==='BUTTON')buttons[0]?.click();}   /* what is picked, never the first button instead */
  else if(!tag&&i<0&&buttons.length)buttons[0].focus({preventScroll:true,focusVisible:true});   /* something is always picked, so you can see what a press will do */
}
/* who has the controller now: a menu, a struggle, a lock, or you in the street */
export function owner(w) {
  const a=w.a, sh=w.shell, l=w.life; if(!w.ready||w.profile)return 'away'; if(w.prompting)return 'prompt'; if(sh?.computer?.opened)return 'computer'; if(sh?.radioPicker)return 'radio'; if(sh?.paused)return 'pause'; if(w.play?.panel)return 'panel:'+w.play.panel; if(a?.map?.el?.classList.contains('on'))return 'map'; if(a?.phone?.open)return 'phone'; if(l?.daily?.law?.struggle)return 'struggle';
  if(w.ko?.down)return 'ko'; if(w.law?.theft?.job)return 'lock'; if(l?.gyms?.job)return 'gym'; if(sh?.tv?.seated)return 'tv'; return w.skate?.active?'skate':'street';
}
/* A button belongs to whoever had the controller when it went down. When that changes, everything held is let go for the old one, and the new one hears of a button only once it has been let go and pressed again. */
export function geoPad(w,pad,cur,edge,exported=false) {
  if(w?.startupPending){clearGeoPad(w,pad);return;}
  // A check-in claims this physical press until release; it cannot turn into
  // a held local pickup, robbery or punch on the next controller frame.
  if(!cur[2])pad.missionHeld=false;
  // A hot-call decision is one physical press, not an interaction or jump
  // once the call closes. Preserve the claim until that button is released.
  const hc=pad.hotHeld||={}; for(const k in hc)if(!cur[k])delete hc[k];
  if(Object.keys(hc).length){cur={...cur};for(const k in hc)cur[k]=false;const was=edge;edge=i=>!hc[i]&&was(i);}
  if(pad.missionHeld){cur={...cur,2:false};const before=edge;edge=i=>i!==2&&before(i);}
  const who=owner(w), stale=pad.stale||={}; for(const k in stale)if(!cur[k])delete stale[k];
  if(pad.owner!==undefined&&pad.owner!==who){
    const wheel=who==='panel:wheel'||pad.owner==='panel:wheel'; for(const k in cur)if(cur[k]&&!edge(+k)&&!(wheel&&(+k===4||+k===6||+k===10)))stale[k]=true;
    if(!w.a?.input?.keys?.has('e')&&w.life)w.life.holding=false; if(w.law?.theft)w.law.theft.held=false; if(w.play?.contracts)w.play.contracts.held=false; if(w.brawl){w.brawl.held=false;w.brawl.guard=false;if(!wheel)w.brawl.aiming=false;}
  }
  pad.owner=who; if(!Object.keys(stale).length)return route(w,pad,cur,edge,exported);
  const mine={...cur}; for(const k in stale)mine[k]=false; return route(w,pad,mine,i=>!stale[i]&&edge(i),exported);
}
function route(w,pad,cur,edge,exported) {
  const a=w.a, sh=w.shell, l=w.life, theft=w.law?.theft, gy=l?.gyms;
  if(!w.ready||w.profile){clearGeoPad(w,pad);return {blocked:true};}
  const pressed=Object.values(cur).some(Boolean); if(pressed)pad.geoHeld=true;
  /* how long a button has been down, and whether it was only tapped */
  const now=pad.clock??performance.now(), at=pad.downAt||={}, long=(i,ms)=>{if(edge(i))at[i]=now;if(at[i]!=null&&cur[i]&&now-at[i]>=ms){at[i]=null;return true;}return false;}, tapped=i=>{const t=at[i]!=null&&!cur[i];if(t)at[i]=null;return t;};
  const dt=pad.dt||0, dead=v=>Math.abs(v||0)>.18?v:0, side=(sx=0)=>dead(sx)||(cur[15]?1:0)-(cur[14]?1:0);
  const stick=stickStep(pad,dt), menu=i=>edge(i)||i===stick;
  const back=edge(1), confirm=edge(0), use=edge(2), secondary=edge(3);
  if (l?.daily?.law?.struggle && !sh?.paused && !w.play?.panel && !a.phone?.open && !a.map?.el?.classList.contains('on')) {
    l.daily.law.struggle.input('pad',!!cur[2],use);
    l.holding = false;
    return {blocked:true};
  }
  if (w.prompting){if(confirm)w.answerPrompt(true); else if(back)w.answerPrompt(false);return {blocked:true};}
  /* the pause page and a conversation count as open sheets for the rest of Core, but here the pad works them itself */
  if(!sh?.paused&&w.play?.panel!=='talk'&&!sh?.computer?.opened&&!sh?.radioPicker&&a.ui.modalOpen?.()) {if(back)a.ui.closeAll();return {blocked:true};}
  if(sh?.computer?.opened){if(back)sh.computer.close();else focusMenu(sh.computer.el,menu);return {blocked:true};}
  if(sh?.radioPicker){if(back)sh.setRadioPicker(false);else focusMenu(sh.$.radioPicker,menu);return {blocked:true};}
  if(sh?.paused){if(back||edge(9))sh.pause(false);else if(edge(4)||edge(5)){const l=['missions','you','things','travel','controls','settings'],i=l.indexOf(sh.tab);sh.page(l[(Math.max(0,i)+(edge(5)?1:l.length-1))%l.length]);}
    else {focusMenu(sh.$.pause,menu);if(sh.$.page&&dead(pad.ry))sh.$.page.scrollTop+=pad.ry*1100*dt;}return {blocked:true};}
  if(w.play?.panel==='wheel'){   // held: point with either stick and let go. Tapped: it stays open
    const r=w.play.ring, x=Math.hypot(pad.rx||0,pad.ry||0)>Math.hypot(pad.lx||0,pad.ly||0)?[pad.rx,pad.ry]:[pad.lx||0,pad.ly||0], i=r?.slot?.(x[0],x[1]);
    if(back){pad.wheelHeld=false;w.play.close();return {blocked:true};}
    // A stick pointing at any valid sector (even the already-highlighted default) is explicit selection intent, just like a mouse flick.
    if(i!=null){r.point(i);r.flick=true;r.moved=true;}
    // R1/RB cycles pages once per fresh press; keep Triangle/Y as the existing shortcut.
    if(edge(5)||secondary)r?.flip?.();else if(edge(4)&&!pad.wheelHeld)r?.kind?.(-1);
    if(confirm){pad.wheelHeld=false;r?.take();}
    else if(edge(15))r?.kind?.(1); else if(edge(14))r?.kind?.(-1); else if(edge(12)||edge(13))r?.step?.(edge(13)?1:-1);   /* the stick or up and down pick the slot, left and right pick which one of its kind */
    else if(pad.wheelHeld&&!cur[4]){pad.wheelHeld=false;r?.release();}
    return {blocked:true};
  }
  pad.wheelHeld=false;
  if(w.play?.panel){if(back)w.play.close();else focusMenu(w.play.panel==='talk'?sh?.$?.talk:w.play.modal||w.play.el,menu);return {blocked:true};}
  if(a.map?.el?.classList.contains('on')){if(back||edge(13))a.map.toggle(false);
    else {const z=Number(!!cur[7])-Number(!!cur[6]);a.map.steer?.(dt,dead(pad.lx)||dead(pad.rx),dead(pad.ly)||dead(pad.ry),z);
      if(use)a.map.card?.querySelector('[data-z=route],[data-z=clear]')?.click(); else if(confirm&&!a.map.el.contains(document.activeElement?.closest?.('button')||null))(a.map.pickCenter?a.map.pickCenter():a.map.pick?.({clientX:innerWidth/2,clientY:innerHeight/2})); else if(!edge(13))focusMenu(a.map.el,edge);}
    return {blocked:true};}
  if(a.phone?.open){
    const os=a.phone.os;
    if(!a.phone.full&&os){if(back)os.action('back');else if(confirm||use)os.action('confirm');else if(edge(12)||stick===12)os.action('up');else if(edge(13)||stick===13)os.action('down');else if(edge(14)||stick===14)os.action('left');else if(edge(15)||stick===15)os.action('right');}
    else if(back)a.phone.toggle?.();
    return {blocked:true};
  }
  if(w.ko?.down){if(use||confirm||secondary)w.ko.wake();return {blocked:true};}
  if(theft?.job){
    pad.turn=theft.job.kind==='dial'?side(pad.lx):0;
    if(back||secondary){const engine=theft.job.kind==='engine';theft.stop();if(engine)w.say(w.interact().msg,2200);}
    else {theft.held=!!cur[0];if(confirm&&theft.job.kind!=='engine')theft.press();}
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
  // In the ordinary street route only, a visible call claims its own answer /
  // decline buttons. The phone's in-hand UI has its separate owner above.
  if(l?.hot?.on&&l.hot.canRespond?.()&&!w.skate?.active&&!w.indoors?.deeds?.arrange?.on){
    const yes=pad.family==='sony'?0:2, no=1;
    if(edge(yes)||edge(no)){pad.hotHeld[edge(yes)?yes:no]=true;if(edge(yes))l.hot.take();else l.hot.pass(false,true);return {blocked:true};}
  }
  // Only an explicit Online mission edge can take the ordinary use button.
  if(use&&a.online?.missionShortcut?.(!!cur[10])){pad.missionHeld=true;if(l)l.holding=false;if(w.play?.contracts)w.play.contracts.held=false;return {blocked:true};}
  if(w.folk?.on&&!w.folk.on.over){const i=[14,12,15].findIndex(k=>edge(k));if(i>=0){w.folk.act(i);return {blocked:true};}}   /* talking to somebody: the d-pad chooses what you say */
  if(edge(12)){a.phone?.toggle?.();return {blocked:true};}
  if(edge(13)){a.map?.toggle(true);return {blocked:true};}
  const air=!!w.tour?.mode&&w.tour.mode!=='bike', wheels=w.driving||w.tour?.mode==='bike', sail=!!w.launch?.root?.visible, me=w.walker, foot=!w.driving&&!w.tour?.mode&&!sail, swim=foot&&!!me?.swimming, can=foot&&w.brawl?.weapon==='spray';
  if(a.viewGesture && (foot||w.driving)){/* Input owns shared tap/hold in normal foot and car routes. */}
  else if(edge(11)&&w.home?.visit)w.indoors?.house.toggle();
  else if(edge(11)&&foot&&w.eyes?.can)w.eyes.toggle();
  else if(edge(11)){const v=w.tour?.mode?w.tour:sail?w.launch:w.driving?w.car:me;if(v&&a.cam){a.cam.yaw=v.yaw+Math.PI;if(!w.driving)a.cam.pitch=.2;}}
  if(w.skate?.active){if(secondary){const r=w.skate.stop();w.say(r.msg,2200);}else w.skate.pad(cur,edge,pad);return {blocked:true};}
  /* moving your own furniture: the sticks still walk and look */
  const room=w.indoors?.deeds?.arrange;
  if(room?.on&&foot){if(confirm)room.do('use');else if(use)room.do('turn');else if(secondary)room.do('away');else if(edge(15))room.do('shop');else if(back)room.do('back');return {throttle:undefined,run:false,jump:false};}
  if(w.driving){
    if(edge(15)&&sh?.radioAvailable()){sh.setRadioPicker(true);return {blocked:true};}
    if((edge(4)||edge(5))&&w.radio?.has?.())sh?.liveTune?.(edge(5)?1:-1);
    if(edge(14))w.cycleClass?.();
    if(long(1,550))w.recoverCar?.();
  } else if(foot){
    if (l?.haul?.on && edge(14)) { l.haul.putDown(); return {blocked:true}; }
    if (!can && !swim && w.brawl?.gunOut && w.brawl.variant && (edge(14)||edge(15))) {
      at[14] = null;
      w.brawl.variant(edge(15)?1:-1);
      return {blocked:true};
    }
    if(can){if(edge(5))w.brawl.sprayKey('r');if(edge(14))w.brawl.sprayKey('[');if(edge(15))w.brawl.sprayKey(']');if(back)w.brawl.sprayKey('backspace');}
    else{
      if(edge(5)&&!w.hug?.toggle()&&w.brawl&&w.brawl.weapon!=='fists')w.brawl.arsenal?.reload();   /* beside a wall it takes cover, anywhere else it reloads */
      if(edge(15)){if(w.brawl?.gunOut){w.brawl.next?.(1);return {blocked:true};}w.play?.show?.('jobs');return {blocked:true};}   /* with a gun in your hand: the next one you carry */
      if(long(14,500))l?.daily?.key('x'); else if(tapped(14))l?.daily?.key('h');
      if(back&&!swim){if(w.sitting?.on)w.sitting.stand();else if(me?.c)me.letGo();else if(w.hug?.on)w.hug.leave();else w.duck?.();}
    }
    if(edge(4)){w.play?.show?.('wheel');if(w.play?.panel==='wheel')pad.wheelHeld=true;return {blocked:true};}
  }
  if(secondary){
    if(!w.driving&&w.summit?.nearCable?.()!=null)w.summit.startCable();
    else w.say(w.interact().msg,2200);
  }
  if(l){
    const ready=l.ready()||w.home&&(l.target?.kind==='home'||l.target?.kind==='eat'&&l.table?.());   /* what the hint offers is what the button does, also with food in your hand at home */
    if(ready&&l.target){if(cur[2]){l.holding=true;if(use)l.use();}else if(!a.input.keys.has('e'))l.holding=false;}
    else if(!a.input.keys.has('e'))l.holding=false;
    if(w.play?.contracts && w.play.job?.cases){w.play.contracts.held=!!cur[2];}
    /* nothing to use here, or you are in a fight: the same button is a punch, whatever you are holding */
    const idle=!(ready&&l.target)&&!w.play?.job?.cases, brawling=w.brawl?.stance>0&&w.brawl.lock&&!w.brawl.lock.dead&&l.target?.kind==='person';
    if(use&&foot&&!swim&&!can&&(idle||brawling)&&w.brawl?.canAttack?.()&&(!gy?.bout||gy.bout.t>=0)){if(w.hug?.on&&w.brawl.weapon!=='fists')w.brawl.arsenal?.reload();else w.brawl.punch?.();}
  }
  if(w.brawl && (!gy?.bout || gy.bout.t>=0)){
    if(w.brawl.canAttack()){
      w.brawl.held=!!cur[7];w.brawl.guard=!!cur[6]&&w.brawl.weapon==='fists';w.brawl.aiming=(!!cur[6]||!!w.eyes?.on)&&w.brawl.weapon!=='fists';
      if(edge(7))w.brawl.trigger();
    }
  }
  /* the triggers are read as far as they are pressed; the stick only steers */
  const press=(v,on)=>v===undefined?Number(!!on):v>.06?Math.min(1,(v-.06)/.9):0, pull=press(pad.rt,cur[7])-press(pad.lt,cur[6]);
  return {jump:foot&&confirm, handbrake:wheels&&!!cur[0]||air&&(!!cur[6]||!!cur[0]), run:!!cur[10]||air&&!!cur[7], throttle:wheels||sail?pull:undefined, dive:swim?(cur[1]?1:cur[0]?-1:0):0};
}
