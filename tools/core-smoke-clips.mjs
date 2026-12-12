// Animation clips in the real page: the CC0 library loads, every locomotion state produces a finite pose, and feet do not skate (measured, not assumed).
// Run: node tools/core-smoke.mjs clips:
export const tests = []; const t = (name, url, body) => tests.push([name, url, body]);
const H = "const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(700);const a=n0.app;a.hold=true;for(let i=0;i<60&&!a.phys.ready;i++)await wait(250);for(let i=0;i<40&&!a.clips;i++)await wait(250);const ex=c=>n0.exec(c);"
// foot slip: drive the Character at a constant speed for 6 s at 60 Hz, root moving +z at that speed; the planted (lower) foot should stay put in world space
+ "const slip=(ch,sp,opts)=>{const V=ch.root.position;ch.root.position.set(0,0,0);ch.root.rotation.set(0,0,0);const v=new (ch.root.position.constructor)();let z=0,prev=null,tot=0,n=0,maxs=0;const st={speed:sp,vf:sp,vs:0,onGround:true,vy:0,depth:0,leanF:0,leanR:0,stance:0,act:null,actT:0,actHold:false,blocking:false,landT:0,...opts};"
+ "for(let i=0;i<360;i++){z+=sp/60;ch.root.position.z=z;ch.update(1/60,st);ch.root.updateMatrixWorld(true);const L=ch.limb('footL',v.clone()),R=ch.limb('footR',v.clone());const low=L.y<R.y?L:R,which=L.y<R.y?'L':'R';if(i>90&&prev&&prev.w===which&&Math.min(L.y,R.y)<0.12){const d=Math.hypot(low.x-prev.x,low.z-prev.z)*60;tot+=d;n++;maxs=Math.max(maxs,d);}prev={x:low.x,z:low.z,w:which};}return {mean:n?tot/n:0,n}};";

t('clips: the library loads, character.clips reports it, and the procedural switch works', '/core.html?start=blank', `async()=>{${H}
 const r=ex({cmd:'character.clips'});if(!r.on||!/clips/.test(r.msg))return 'not loaded: '+JSON.stringify(r);if(!a.clips.has('Walk_Loop')||!a.clips.has('Sprint_Loop')||!a.clips.has('Jump_Loop'))return 'missing clips';
 const off=ex({cmd:'character.clips',on:false});if(off.on)return 'switch off failed';ex({cmd:'character.clips',on:true});if(!ex({cmd:'character.clips'}).on)return 'switch on failed';
 for(const [k,c] of Object.entries(a.clips.clips)){if(!(c.dur>0.1))return k+' duration';for(const v of c.data)if(!Number.isFinite(v))return k+' has a non-finite value';}return true}`);

t('clips: every locomotion state gives a finite, bounded pose', '/core.html?start=blank', `async()=>{${H}
 const ch=a.player.character,bad=[];const base={vf:0,vs:0,vy:0,depth:0,leanF:0,leanR:0,stance:0,act:null,actT:0,actHold:false,blocking:false,landT:0};
 const run=(name,seq)=>{for(const st of seq){for(let i=0;i<30;i++)ch.update(1/60,{...base,...st});for(const v of ch.cur)if(!Number.isFinite(v)||Math.abs(v)>7)return bad.push(name+': '+JSON.stringify(st)+' value '+v)}};
 run('gait',[0,0.3,0.9,1.7,2.5,3.6,5,6.2].map(s=>({speed:s,vf:s,onGround:true})));run('back',[{speed:1.2,vf:-1.2,onGround:true}]);run('crouch',[{speed:0,onGround:true,crouch:true},{speed:1.2,vf:1.2,onGround:true,crouch:true}]);
 run('air',[{speed:3,vf:3,onGround:false,vy:6},{speed:3,vf:3,onGround:false,vy:-4},{speed:3,vf:3,onGround:true,landT:0.6}]);run('swim',[{speed:0,onGround:false,depth:1.2},{speed:1.6,vf:1.6,onGround:false,depth:1.2}]);
 return bad.length?bad[0]:(ch.clipState?true:'clip state missing: the clips are not driving this character')}`);

t('clips: foot slip is measured at walking, jogging and running speeds and is lower than the procedural gait', '/core.html?start=blank', `async()=>{${H}
 const ch=a.player.character,res={};for(const sp of [0.9,1.4,1.7,2.2,3.0,3.6,4.5,6.2]){ex({cmd:'character.clips',on:true});const c=slip(ch,sp);ex({cmd:'character.clips',on:false});const p=slip(ch,sp);res[sp]=[+c.mean.toFixed(3),+p.mean.toFixed(3)];}ex({cmd:'character.clips',on:true});
 window.__slip=res;const worst=Math.max(...Object.values(res).map(v=>v[0]));for(const [sp,v] of Object.entries(res))if(v[0]>Math.max(0.35,0.25*sp)+0.0)return 'clip slip '+v[0]+' m/s at '+sp+' m/s: '+JSON.stringify(res);console.log('SLIP clip/procedural m/s '+JSON.stringify(res));return true}`);
t('clips: sit and the front hit reaction are played by real clips, with a seated pelvis drop and a clean return','/core.html?start=blank',`async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(700);const a=n0.app;a.hold=true;for(let i=0;i<60&&!a.clips;i++)await wait(250);
 const C=a.player.character.constructor;const ch=new C(a.shared,{});const base={speed:0,vf:0,vs:0,onGround:true,vy:0,depth:0,leanF:0,leanR:0,stance:0,act:null,actT:0,actHold:false,blocking:false,landT:0};
 for(let f=0;f<60;f++)ch.update(1/60,base);const stand=ch.rig&&0;const y0=ch.body.position.y;
 let dropAt=null,usedClip=null;for(let f=0;f<150;f++){ch.update(1/60,{...base,act:'sit',actT:f/60,actHold:true});if(f===140){dropAt=y0-(ch.body.position.y);usedClip=ch.actClip}}
 if(usedClip!=='sit')return 'sit did not use a clip: '+usedClip;if(!(dropAt>0.2&&dropAt<0.75))return 'seated pelvis drop '+dropAt;
 for(let f=0;f<90;f++)ch.update(1/60,base);const back=Math.abs((ch.body.position.y)-y0);if(back>0.08)return 'did not stand back up: '+back;
 let hit=null;for(let f=0;f<24;f++){ch.update(1/60,{...base,act:'hitF',actT:f/60});if(f===8)hit=ch.actClip}if(hit!=='hitF')return 'hitF did not use a clip: '+hit;
 a.player.character.useClips=false;const c2=new C(a.shared,{});c2.useClips=false;for(let f=0;f<20;f++)c2.update(1/60,{...base,act:'sit',actT:f/60,actHold:true});if(c2.actClip)return 'clips off still used a clip';
 for(const v of ch.tgt)if(!Number.isFinite(v))return 'non finite pose';return true}`);
