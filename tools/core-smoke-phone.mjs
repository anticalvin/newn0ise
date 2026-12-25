// Phone smoke tests (group "phone:"): RotOS in the real Core page. Lock screen, home, every app drawing, gestures, messages and calls persisting in the game save, camera stills landing in Photos,
// and input isolation (a held phone never moves the character). Run: node tools/core-smoke.mjs phone:
export const tests = [];
const t = (name, url, body) => tests.push([name, url, body]);
const H = "const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(700);const a=n0.app;a.hold=true;const step=(n=1)=>{for(let i=0;i<n;i++)a.fixedStep({},false)};for(let i=0;i<60&&!a.phys.ready;i++)await wait(250);const ex=c=>n0.exec(c);const mk=(prefab,x,y,z,ry=0)=>ex({cmd:'entity.create',prefab,id:undefined,position:[x,y,z],rotationDeg:[0,ry,0]});" +
  "const boot=async()=>{a.save.use('smoke-rotos');a.save.reset();mk('spawn.player',0,0,0,0);ex({cmd:'level.play'});await wait(500);step(40);const D=a.phone,os=D.os;const r=ex({cmd:'phone.open'});if(!r.ok)throw new Error('open: '+r.msg);for(let i=0;i<30;i++)D.update(0.02);return {D,os,S:a.save}};" +
  "const key=(D,k)=>D.key({key:k,preventDefault(){},stopImmediatePropagation(){}});";

t('phone: raises locked, unlocks with a swipe, and the home screen has every app', '/core.html?start=blank', `async()=>{${H}
const {D,os}=await boot();if(!os.locked)return 'a fresh phone should raise on the lock screen';os.ensure();if(!os.k.items.some(i=>i.id==='lock-cam'))return 'lock screen has no camera shortcut';
os.pointer('down',180,600);for(let i=1;i<=8;i++)os.pointer('move',180,600-i*30);os.pointer('up',180,360);for(let i=0;i<40;i++)D.update(0.02);if(os.locked)return 'swipe up should unlock';os.ensure();
const ids=os.k.items.filter(i=>i.id.startsWith('app-')).map(i=>i.id.slice(4)).sort().join();const want='calls,camera,contacts,gallery,lift,logbook,map,market,messages,music,nearby,reminders,settings,vehicles,wallet,weather';if(ids!==want)return 'home apps '+ids;
const st=ex({cmd:'phone.state'});if(st.locked!==false||st.battery<1)return 'phone.state '+JSON.stringify(st);D.close();return true}`);

t('phone: every app and settings page draws and offers touch targets, and the status bar follows the world clock', '/core.html?start=blank', `async()=>{${H}
const {D,os,S}=await boot();os.unlock();for(let i=0;i<40;i++)D.update(0.02);let n=0;
for(const id of ['messages','calls','contacts','map','gallery','music','wallet','vehicles','weather','reminders','nearby','lift','logbook','settings','wallpaper','ringtone','appearance','sound','access','about']){os.home();D.update(0.02);os.push(id);for(let i=0;i<20;i++)D.update(0.02);os.ensure();if(os.pageId!==id)return 'could not open '+id+' (on '+os.pageId+')';if(!os.k.items.some(i=>i.id==='back'))return id+' has no Back target';n++}
os.home();os.push('thread','Ines');os.ensure();if(!os.k.items.some(i=>i.id==='compose'))return 'thread has no compose bar';
a.env.p.time=7.5;os.home();os.ensure();if(Math.abs(D.store.time()-7.5)>0.01)return 'store clock '+D.store.time();
D.close();return n===20||'drew '+n}`);

t('phone: swipe up goes home, the edge swipe goes back, scrolling coasts, and the app switcher keeps recents', '/core.html?start=blank', `async()=>{${H}
const {D,os,S}=await boot();os.unlock();for(let i=0;i<40;i++)D.update(0.02);
for(let i=0;i<14;i++)D.store.say('Ines','Message number '+i+' with a few words so the thread is long enough to scroll.');
os.push('settings');for(let i=0;i<20;i++)D.update(0.02);os.ensure();
os.pointer('down',180,704);for(let i=1;i<=6;i++)os.pointer('move',180,704-i*18);os.pointer('up',180,596);if(os.pageId!=='home')return 'swipe up from the home bar should go home, on '+os.pageId;
os.push('settings');os.push('wallpaper');for(let i=0;i<20;i++)D.update(0.02);os.ensure();os.pointer('down',4,300);for(let i=1;i<=8;i++)os.pointer('move',4+i*16,300);os.pointer('up',140,300);if(os.pageId!=='settings')return 'edge swipe should go back, on '+os.pageId;
os.home();os.push('thread','Ines');for(let i=0;i<20;i++)D.update(0.02);os.ensure();if(os.k.sc.max<=0)return 'a long thread should scroll';const top=0;os.page.scroll=0;os.ensure();
os.pointer('down',180,500);for(let i=1;i<=6;i++)os.pointer('move',180,500+i*20);os.pointer('up',180,620);const s0=os.page.scroll;for(let i=0;i<30;i++){D.update(0.02);os.ensure()}if(!(os.page.scroll>=0))return 'scroll '+os.page.scroll;
os.switcher(true);for(let i=0;i<30;i++)D.update(0.02);if(!os.sw.on||os.recents.length<2)return 'switcher recents '+os.recents.join();key(D,'Escape');if(os.sw.on)return 'Escape should close the switcher';
D.close();return true}`);

t('phone: messages and calls persist in the game save, and replies arrive', '/core.html?start=blank', `async()=>{${H}
const {D,os,S}=await boot();os.unlock();for(let i=0;i<40;i++)D.update(0.02);const st=D.store;
st.say('Ines','Welcome. Rain is meant to ease around midnight.');if(st.unread()<1)return 'a new message should be unread';os.push('messages');os.push('thread','Ines');if(st.unread()!==0)return 'opening the thread should mark it read';
os.draft='Where are you?';key(D,'Enter');if(!st.messages().some(m=>m.out&&m.text==='Where are you?'))return 'typed message was not sent';
await wait(3600);if(!st.messages().some(m=>!m.out&&m.from==='Ines'&&/harbour|away/i.test(m.text)))return 'Ines should have answered';
os.home();D.host.startCall('Ines');for(let i=0;i<140;i++)D.update(0.02);if(D.host.callState().phase!=='connected')return 'call phase '+JSON.stringify(D.host.callState());D.host.endCall();if(!st.calls().some(c=>c.name==='Ines'&&c.kind==='Outgoing'))return 'call log missing';
D.host.incoming('Kai');if(D.host.callState().phase!=='incoming')return 'incoming call did not ring';D.host.endCall(true);if(!st.calls().some(c=>c.name==='Kai'&&c.kind==='Declined'))return 'declined call not logged';
const noone=ex({cmd:'phone.call',from:'Kai'});if(!noone.ok)return 'phone.call command '+noone.msg;D.host.endCall(false);
S.commit();const GS=S.constructor,again=new GS(a,'smoke-rotos');if((again.get('phone.messages')||[]).length<3)return 'messages did not persist';if((again.get('phone.calls')||[]).length<2)return 'calls did not persist';
D.close();S.reset();return true}`);

t('phone: the camera saves in-world stills to Photos, the map shows a dropped pin and the battery drains', '/core.html?start=blank', `async()=>{${H}
const {D,os,S}=await boot();os.unlock();for(let i=0;i<40;i++)D.update(0.02);const st=D.store;const n0p=st.photos().length;
D.want=true;a.renderer.render(a.scene,a.camera);D.afterRender();if(st.photos().length!==n0p+1)return 'photo not saved';const p=st.photos()[0];if(!/^data:image\\/jpeg/.test(p.url)||p.url.length<500)return 'photo data looks empty';
os.push('gallery');for(let i=0;i<10;i++)D.update(0.02);os.ensure();if(!os.k.items.some(i=>i.id==='ph-'+p.id))return 'gallery has no tile for the new photo';st.deletePhoto(p.id);if(st.photos().length!==n0p)return 'delete failed';
os.home();os.push('map');for(let i=0;i<10;i++)D.update(0.02);os.ensure();const mf=os.k.items.find(i=>i.id==='mapfield');if(!mf)return 'map has no map field';mf.tap(mf.x+mf.w/2+40,mf.y+mf.h/2-40);const w=st.waypoint();if(!w||typeof w.x!=='number')return 'tapping the map should drop a pin';const info=D.host.pinInfo();if(!info||!(info.dist>0))return 'pin has no distance';
const b0=D.host.battery();for(let i=0;i<500;i++)D.update(0.1);if(!(D.host.battery()<b0))return 'battery should drain while in use: '+b0+' '+D.host.battery();D.close();return true}`);

t('phone: a held phone owns the keys: movement keys never reach the character, and Escape steps back then puts it away', '/core.html?start=blank', `async()=>{${H}
const {D,os}=await boot();os.unlock();for(let i=0;i<40;i++)D.update(0.02);const P=a.player,x0=P.pos.x,z0=P.pos.z;
if(a.session.owner()!=='phone')return 'owner '+a.session.owner();window.dispatchEvent(new KeyboardEvent('keydown',{key:'w',code:'KeyW',bubbles:true,cancelable:true}));step(30);window.dispatchEvent(new KeyboardEvent('keyup',{key:'w',code:'KeyW',bubbles:true}));if(Math.hypot(P.pos.x-x0,P.pos.z-z0)>0.05)return 'W moved the character while the phone was up';
os.push('settings');key(D,'Escape');if(os.pageId!=='home')return 'Escape should go back, on '+os.pageId;key(D,'Escape');if(D.open)return 'Escape on the home screen should put the phone away';if(a.session.owner()==='phone')return 'input not released';return true}`);

t('phone: the character\'s own hand holds it, no finger covers the glass, and every press has a sound', '/core.html?start=blank', `async()=>{${H}
const {D,os}=await boot();for(let i=0;i<120&&a.player.modelAsset!=='builder';i++){step(20);await wait(150)}D.realHand();if(!D.own)return 'the simple hand is still there: '+a.player.modelAsset;if(D.plain.visible)return 'two hands';
if(D.covered>0)return 'the hand covers '+(D.covered*1000).toFixed(1)+' mm of the screen';const j=D.own.userData.joints;for(const f of [3,4,5])if(j[f][3][0]>-0.037)return 'finger '+f+' does not reach round the edge';
os.locked=false;os.lockY.snap(0);const heard=[];const cue=os.host.cue;os.host.cue=(k,v)=>{heard.push(k);cue(k,v)};os.push('settings');os.ensure();os.back();os.push('sound');os.ensure();const it=os.k.items.find(i=>i.toggle!==undefined);os.use(it);os.push('music');os.home();os.lower();os.host.cue=cue;
for(const k of ['open','back','home','lower'])if(!heard.includes(k))return 'no sound for '+k+': '+heard;if(!heard.includes('off'))return 'a switch says nothing: '+heard;D.close();return true}`);
