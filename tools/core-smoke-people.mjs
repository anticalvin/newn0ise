// People, activities and progression browser tests: the real page, real keys (F, Space, Escape), the overlay buttons, the mirror, the editor, and save / reopen across page loads.
// Tests share one browser profile and run in order: later ones read what earlier ones saved. Run: node tools/core-smoke.mjs people:
export const tests = [];
const t = (name, url, body) => tests.push([name, url, body]);
const BOOT = `const wait=ms=>new Promise(r=>setTimeout(r,ms));const boot=async()=>{for(let i=0;i<80&&!document.querySelector('[data-act="begin"]');i++)await wait(150);const b=document.querySelector('[data-act="begin"]');if(!b)return false;b.click();await wait(900);return !!window.__fl};const key=(k)=>window.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));const q=s=>document.querySelector(s);const at=(x,z)=>{const p=window.__fl.session.player;Object.assign(p,{x,z,vx:0,vz:0,vy:0});};const clear=()=>{for(const k of Object.keys(localStorage))if(/first-light/.test(k))localStorage.removeItem(k);};const adv=sec=>{const s=window.__fl.session;for(let i=0;i<Math.round(sec*60);i++)s.step(1/60,{});};const until=async(f,ms=20000)=>{const t0=performance.now();while(performance.now()-t0<ms){if(f())return true;await wait(120);}return false;};const play=()=>{const s=window.__fl.session,r=s.activities.run;for(const m of r.state.marks){while(r.state.t<m.at-0.02)s.step(1/60,{});key(' ');}};`;

t('people: bench press with F and Space on the beat, the overlay shows, rewards once, the mirror at home shows it, and the game saves', '/core.html?start=first-light&fldebug', `async()=>{${BOOT}clear();if(!(await boot()))return 'did not start';
 const s=window.__fl.session;s.time=12;at(12,29.4);adv(1);
 if(!(await until(()=>/Bench press/.test(q('.fl-interact').textContent))))return 'no prompt: '+q('.fl-interact').textContent;
 key('f');if(!(await until(()=>!q('.fl-activity').hidden)))return 'F did not open the activity overlay';
 const x0=s.player.x;for(let i=0;i<30;i++)s.step(1/60,{mx:1,mz:0,yaw:0});if(s.player.x!==x0)return 'walking was not captured';
 if(!q('.fl-interact').hidden)return 'the prompt stays up during an activity';
 const beats=q('.fl-a-stage').children.length;if(beats<10)return 'overlay stage has no beats: '+beats;
 s.step(1/60,{});await wait(250);play();if(!(await until(()=>/clean/.test(q('.fl-activity').textContent))))return 'no result screen: '+q('.fl-activity').textContent;
 if(!/10 of 10 reps clean/.test(q('.fl-activity').textContent))return 'result: '+q('.fl-activity').textContent;if(!/strength/.test(q('.fl-activity').textContent))return 'no gain shown';
 const gain=s.activities.pg.state.conditioning.strength;if(!(gain>1.5))return 'no conditioning: '+gain;
 await wait(600);key(' ');if(!(await until(()=>q('.fl-activity').hidden)))return 'Space did not leave the result';
 const x1=s.player.x;for(let i=0;i<30;i++)s.step(1/60,{mx:1,mz:0,yaw:0});if(!(s.player.x>x1+.05))return 'controls did not come back';
 const m=s.objects['house.mirror'];at(m.x,m.z+.6);adv(1);if(!(await until(()=>/Check your progress/.test(q('.fl-interact').textContent))))return 'no mirror prompt: '+q('.fl-interact').textContent;
 key('f');if(!(await until(()=>q('.fl-prog'))))return 'mirror did not open progress';if(!/Strength/.test(q('.fl-prog').textContent)||!/10 of 10 reps clean/.test(q('.fl-prog').textContent))return 'progress text: '+q('.fl-prog').textContent;
 q('.fl-close').click();await wait(200);if(!window.__fl.save(false))return 'save failed';return true}`);

t('people: reopen the saved game: progression, history and the best score are intact and no activity is running', '/core.html?start=first-light&fldebug', `async()=>{${BOOT}if(!(await boot()))return 'did not start';
 if(!window.__fl.hasSave())return 'no save from the previous test';window.__fl.load();await wait(300);const s=window.__fl.session;
 if(s.activities.phase!=='idle')return 'activity is running after reopen';if(!(s.activities.pg.state.conditioning.strength>1.5))return 'conditioning lost: '+JSON.stringify(s.activities.pg.state);
 if(s.activities.progress.best['act.bench-press']!==10)return 'best score lost';
 const m=s.objects['house.mirror'];at(m.x,m.z+.6);adv(1);key('f');if(!(await until(()=>q('.fl-prog'))))return 'no mirror after reopen';if(!/10 of 10 reps clean/.test(q('.fl-prog').textContent))return 'history lost: '+q('.fl-prog').textContent;
 q('.fl-close').click();s.time=12;at(16,29.4);adv(1);key('f');await until(()=>!q('.fl-activity').hidden);key('Escape');if(!(await until(()=>q('.fl-activity').hidden)))return 'Escape did not cancel';
 if(window.__fl.modal)return 'Escape opened the pause menu over an activity';const c=s.activities.pg.state.conditioning;if(c.endurance!==0)return 'cancel granted something';return true}`);

t('people: three people answer F three different ways, and the jogger will not stop', '/core.html?start=first-light&fldebug', `async()=>{${BOOT}clear();if(!(await boot()))return 'did not start';
 const s=window.__fl.session;s.time=22;const got={};
 for(const id of ['ped.shopkeeper','ped.regular','ped.jogger']){const p=s.peds.find(x=>x.id===id);at(p.x,p.z+1.4);adv(.4);if(id==='ped.shopkeeper'){if(!/Talk to the shopkeeper/.test(window.__fl.session.candidate().label))return 'F at the counter should offer the conversation';n0.exec({cmd:'people.greet'});}else key('f');
  if(!(await until(()=>q('.fl-message').textContent.length>0,5000)))return 'no reaction from '+id+', prompt "'+q('.fl-interact').textContent+'"';got[id]=q('.fl-message').textContent;if(window.__fl.modal)return 'a modal opened for '+id;
  q('.fl-message').textContent='';window.__fl.toastUntil=0;}
 if(new Set(Object.values(got)).size!==3)return 'same answers: '+JSON.stringify(got);if(!/Nomsa/.test(got['ped.shopkeeper'])||!/Sipho/.test(got['ped.regular'])||!/Lindiwe/.test(got['ped.jogger']))return 'names: '+JSON.stringify(got);
 if(!/stop|pace/i.test(got['ped.jogger']))return 'jogger: '+got['ped.jogger'];return true}`);

t('people: a designer edits and adds an activity in the editor, plays it, and it is still there after a reload', '/core.html?start=first-light&fldebug', `async()=>{${BOOT}clear();if(!(await boot()))return 'did not start';
 const s=window.__fl.session;key('Escape');await until(()=>q('.fl-row'));[...document.querySelectorAll('.fl-row')].find(r=>/People and activities/.test(r.textContent)).click();if(!(await until(()=>q('.fl-liv'))))return 'editor did not open';
 [...document.querySelectorAll('.fl-liv-tabs button')].find(b=>/Activities/.test(b.textContent)).click();await wait(150);
 const item=[...document.querySelectorAll('.fl-enc-item')].find(b=>/Treadmill/.test(b.textContent));if(!item)return 'no treadmill in list';item.click();await wait(150);
 const dur=q('[data-set="params.duration"]');dur.value='8';dur.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);if(s.living.activities.get('act.treadmill').params.duration!==8)return 'edit did not apply: '+q('.fl-enc-msg').textContent;
 const bad=q('[data-set="params.duration"]');bad.value='5000';bad.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);if(s.living.activities.get('act.treadmill').params.duration!==8)return 'invalid value was accepted';if(!/Seconds must be/.test(q('.fl-enc-msg').textContent))return 'no plain error: '+q('.fl-enc-msg').textContent;
 q('.fl-close').click();await wait(200);at(-20,30);adv(.3);key('Escape');await until(()=>q('.fl-row'));[...document.querySelectorAll('.fl-row')].find(r=>/People and activities/.test(r.textContent)).click();await until(()=>q('.fl-liv'));
 [...document.querySelectorAll('.fl-liv-tabs button')].find(b=>/Activities/.test(b.textContent)).click();await wait(150);[...document.querySelectorAll('.fl-liv .fl-enc-tools button')].find(b=>/Add here/.test(b.textContent)).click();await wait(200);
 const n=s.living.activities.list.find(a=>/New activity/.test(a.name));if(!n)return 'activity was not added';
 const nm=q('[data-set="name"]');nm.value='Rooftop reps';nm.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);const bt=q('[data-set="params.beats"]');bt.value='3';bt.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);
 if(s.living.activities.get(n.id).params.beats!==3)return 'beats not set: '+q('.fl-enc-msg').textContent;q('.fl-close').click();await wait(200);
 s.time=12;at(n.place.x,n.place.z-1);adv(1);if(!(await until(()=>/New activity|Rooftop|Start/.test(q('.fl-interact').textContent))))return 'new activity not offered: '+q('.fl-interact').textContent;
 key('f');if(!(await until(()=>!q('.fl-activity').hidden)))return 'could not start the new activity';play();if(!(await until(()=>/3 of 3/.test(q('.fl-activity').textContent))))return 'result: '+q('.fl-activity').textContent;
 window.__newId=n.id;localStorage.setItem('__newId',n.id);return true}`);

t('people: after a reload the designer\'s activity and the treadmill edit are still authored', '/core.html?start=first-light&fldebug', `async()=>{${BOOT}if(!(await boot()))return 'did not start';
 const s=window.__fl.session,id=localStorage.getItem('__newId');const a=s.living.activities.get(id);if(!a)return 'new activity lost after reload';if(a.name!=='Rooftop reps'||a.params.beats!==3)return 'edits lost: '+JSON.stringify(a);
 if(s.living.activities.get('act.treadmill').params.duration!==8)return 'treadmill edit lost';
 const r=n0.exec({cmd:'activity.list'});if(!r.ok||!r.activities.some(x=>x.id===id))return 'agent list: '+JSON.stringify(r);
 const e=n0.exec({cmd:'people.explain',id:'ped.regular'});if(!e.ok||!e.people.preview.rows.length)return 'explain: '+JSON.stringify(e);
 const rs=n0.exec({cmd:'activity.reset'});if(!rs.ok)return 'reset: '+JSON.stringify(rs);localStorage.removeItem('__newId');return true}`);
