// World services browser tests: the real page, real keys (F at the garage, I for the phone), the panels, the editor and reopen across page loads.
// Tests share one browser profile and run in order. Run: node tools/core-smoke.mjs worldsvc:
export const tests = [];
const t = (name, url, body) => tests.push([name, url, body]);
const BOOT = `const wait=ms=>new Promise(r=>setTimeout(r,ms));const boot=async()=>{for(let i=0;i<80&&!document.querySelector('[data-act="begin"]');i++)await wait(150);const b=document.querySelector('[data-act="begin"]');if(!b)return false;b.click();await wait(900);return !!window.__fl};const key=(k)=>window.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));const q=s=>document.querySelector(s);const at=(x,z)=>{const p=window.__fl.session.player;Object.assign(p,{x,z,vx:0,vz:0,vy:0});};const clear=()=>{for(const k of Object.keys(localStorage))if(/first-light/.test(k)||k==='__sp')localStorage.removeItem(k);};const adv=sec=>{const s=window.__fl.session;for(let i=0;i<Math.round(sec*60);i++)s.step(1/60,{});};const until=async(f,ms=20000)=>{const t0=performance.now();while(performance.now()-t0<ms){if(f())return true;await wait(120);}return false;};const play=()=>{const s=window.__fl.session,r=s.activities.run;for(const m of r.state.marks){while(r.state.t<m.at-0.02)s.step(1/60,{});key(' ');}};`;
const car=`const car=()=>window.__fl.session.vehicles.find(v=>v.id==='car.player');const hex=()=>window.__fl.visual.cars.get('car.player').paint.color.getHexString();const rows=()=>[...document.querySelectorAll('.fl-row')];const menu=async(label)=>{key('Escape');await until(()=>q('.fl-row'));rows().find(r=>new RegExp(label).test(r.textContent)).click();};`;

t('worldsvc: F at the repair bay opens the garage; paint, wheels and interior change on the car and the model; the game saves', '/core.html?start=first-light&fldebug', `async()=>{${BOOT}${car}clear();if(!(await boot()))return 'did not start';
 const s=window.__fl.session;at(-23.8,14.6);adv(1);if(!(await until(()=>/Repair/.test(q('.fl-interact').textContent))))return 'no prompt: '+q('.fl-interact').textContent;
 key('f');if(!(await until(()=>q('.fl-wld'))))return 'garage did not open';if(!/Garage/.test(q('.fl-wld').textContent)||!/own\\.1/.test(q('.fl-wld').textContent))return 'panel text: '+q('.fl-wld').textContent;
 const sw=n=>[...document.querySelectorAll('.fl-swatch')].find(b=>new RegExp(n).test(b.textContent));sw('Ember').click();await wait(200);if(car().paint!=='#b5532e')return 'paint not applied: '+q('.fl-enc-msg').textContent;
 sw('Gold sport').click();await wait(100);sw('Tan').click();await wait(100);if(car().wheelSize!==1.08||car().interior!=='#a9825a')return 'wheels/interior not applied';
 if(!(await until(()=>hex()==='b5532e',8000)))return 'the 3D model did not take the paint: '+hex();
 if(!(await until(()=>window.__fl.visual.cars.get('car.player').wheels.every(w=>Math.abs(w.rot.scale.y-1.08)<1e-6),8000)))return 'wheels did not resize';
 [...document.querySelectorAll('.fl-enc-actions button')].find(b=>/Go back/.test(b.textContent)).click();await wait(150);if(car().interior==='#a9825a'&&car().wheelSize===1.08&&car().paint==='#b5532e')return 'go back changed nothing';
 sw('Ember').click();await wait(100);sw('Gold sport').click();await wait(100);
 s.garage.restore(s.garage.snapshot());q('.fl-close').click();await wait(150);at(30,45);adv(.3);key('Escape');await until(()=>q('.fl-row'));rows().find(r=>/Garage/.test(r.textContent)).click();await until(()=>q('.fl-wld'));
 sw('Night').click();await wait(150);if(car().paint==='#1b1f26')return 'changed the car while it was away: paint should need the garage';
 q('.fl-close').click();await wait(150);at(-23.8,14.6);if(!window.__fl.save(false))return 'save failed';return true}`);

t('worldsvc: reopen: the look is on the car and the model, and the phone brings it back to the garage from across the map', '/core.html?start=first-light&fldebug', `async()=>{${BOOT}${car}if(!(await boot()))return 'did not start';
 if(!window.__fl.hasSave())return 'no save';window.__fl.load();await wait(400);const s=window.__fl.session;
 if(car().paint!=='#b5532e'||car().wheelSize!==1.08)return 'look lost: '+car().paint;if(!(await until(()=>hex()==='b5532e',8000)))return 'model lost its paint: '+hex();if(s.garage.list()[0].id!=='own.1')return 'instance id changed';
 Object.assign(car(),{x:70,z:60});at(70,57);adv(.3);key('i');if(!(await until(()=>q('.fl-phone'))))return 'I did not open the phone';
 [...document.querySelectorAll('.fl-liv-tabs button')].find(b=>/Vehicles/.test(b.textContent)).click();await wait(200);if(!/Vela 6/.test(q('.fl-phone').textContent)||!/m away/.test(q('.fl-phone').textContent))return 'vehicles view: '+q('.fl-phone').textContent;
 [...document.querySelectorAll('.fl-phone button')].find(b=>/Bring to garage/.test(b.textContent)).click();await wait(250);if(Math.hypot(car().x+27,car().z-20)>.5)return 'car did not come back: '+car().x+','+car().z;
 key('Escape');await wait(150);if(window.__fl.modal==='pause')key('Escape');return true}`);

t('worldsvc: rain and a workout send phone messages, the phone shows them unread then read, and a reload does not resend', '/core.html?start=first-light&fldebug', `async()=>{${BOOT}clear();if(!(await boot()))return 'did not start';
 const s=window.__fl.session;s.time=12;s.rain=0;adv(1);s.rain=.9;adv(8);if(!s.handset.unread)return 'no message after rain: '+JSON.stringify(s.handset.state.pending);
 if(!(await until(()=>/Message from/.test(q('.fl-message').textContent),6000)))return 'no toast: '+q('.fl-message').textContent;
 key('i');if(!(await until(()=>q('.fl-ph-list'))))return 'no inbox';if(!/Rain on the coast road/.test(q('.fl-phone').textContent))return 'inbox: '+q('.fl-phone').textContent;await wait(200);if(s.handset.unread)return 'messages stay unread after opening';
 key('i');await wait(150);const n=s.handset.state.inbox.length;window.__fl.save(false);window.__fl.load();await wait(300);adv(10);if(s.handset.state.inbox.length!==n)return 'inbox changed after reload: '+n+' -> '+s.handset.state.inbox.length;
 const msgs=n0.exec({cmd:'phone.state'});if(!msgs.ok||msgs.messages.length!==n)return 'agent view: '+JSON.stringify(msgs);return true}`);

t('worldsvc: the station editor edits a station, refuses a bad value in plain words, adds a speaker, exports, and it is still there after a reload', '/core.html?start=first-light&fldebug', `async()=>{${BOOT}${car}clear();if(!(await boot()))return 'did not start';
 const s=window.__fl.session;${'await menu("Stations and world");'}if(!(await until(()=>q('.fl-wld'))))return 'editor did not open';
 const item=[...document.querySelectorAll('.fl-enc-item')].find(b=>/Breakwater/.test(b.textContent));if(!item)return 'no station list';item.click();await wait(150);
 const tempo=q('[data-set="tempo"]');tempo.value='108';tempo.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);if(s.world.stations.get('st.breakwater').tempo!==108)return 'edit not applied: '+q('.fl-enc-msg').textContent;
 q('[data-set="tempo"]').value='900';q('[data-set="tempo"]').dispatchEvent(new Event('change',{bubbles:true}));await wait(150);if(s.world.stations.get('st.breakwater').tempo!==108)return 'bad tempo accepted';if(!/beats per minute/.test(q('.fl-enc-msg').textContent))return 'no plain error: '+q('.fl-enc-msg').textContent;
 const pat=q('[data-set="pattern"]');pat.value='0,2,4,2,5,-1';pat.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);if(s.world.stations.get('st.breakwater').pattern.length!==6)return 'pattern not applied: '+q('.fl-enc-msg').textContent;
 q('.fl-close').click();await wait(150);at(12,30);adv(.3);${'await menu("Stations and world");'}await until(()=>q('.fl-wld'));[...document.querySelectorAll('.fl-enc-tools button')].find(b=>/Add speaker here/.test(b.textContent)).click();await wait(200);
 const sp=s.world.stations.list.find(x=>x.source&&x.source.x===12);if(!sp)return 'speaker not added';if(!s.station.audible().some(a=>a.station.id===sp.id))return 'new speaker is not audible where it was placed';
 [...document.querySelectorAll('.fl-enc-tools button')].find(b=>/Export pack/.test(b.textContent)).click();await wait(200);if(!/Exported|Download/.test(q('.fl-enc-msg').textContent))return 'export: '+q('.fl-enc-msg').textContent;
 localStorage.setItem('__sp',sp.id);return true}`);

t('worldsvc: after a reload the edited station and the new speaker are still authored, and agent commands see them', '/core.html?start=first-light&fldebug', `async()=>{${BOOT}if(!(await boot()))return 'did not start';
 const s=window.__fl.session,id=localStorage.getItem('__sp');if(!s.world.stations.get(id))return 'speaker lost';if(s.world.stations.get('st.breakwater').tempo!==108)return 'tempo edit lost';
 const r=n0.exec({cmd:'station.list'});if(!r.ok||!r.stations.some(x=>x.id===id))return 'agent list: '+JSON.stringify(r);const w=n0.exec({cmd:'radio.state'});if(!w.ok)return 'radio.state: '+JSON.stringify(w);
 const rd=n0.exec({cmd:'station.render',id:'st.breakwater',seconds:2});if(!rd.ok||!(rd.peak>.05))return 'render: '+JSON.stringify(rd);
 n0.exec({cmd:'station.reset'});n0.exec({cmd:'station.remove',id});localStorage.removeItem('__sp');return true}`);
