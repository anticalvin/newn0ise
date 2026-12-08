// Encounter browser tests: the real page, real keys and taps (F, 1-3, Escape, buttons in the editor), save/reopen across page loads, and the editor writing the same data an agent would.
// Tests share one browser profile and run in order: the "reopen" tests read what the one before them saved. Run: node tools/core-smoke.mjs encounters:
export const tests = [];
const t = (name, url, body) => tests.push([name, url, body]);
const BOOT = `const wait=ms=>new Promise(r=>setTimeout(r,ms));const boot=async()=>{for(let i=0;i<80&&!document.querySelector('[data-act="begin"]');i++)await wait(150);const b=document.querySelector('[data-act="begin"]');if(!b)return false;b.click();await wait(900);return !!window.__fl};const key=(k)=>window.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));const q=s=>document.querySelector(s);const at=(x,z)=>{const p=window.__fl.session.player;Object.assign(p,{x,z,vx:0,vz:0,vy:0});};const clear=()=>{for(const k of ['n0ise.encounters.first-light.v1','n0ise.first-light.save.v1'])localStorage.removeItem(k);};const ids=()=>window.__fl.session.peds.filter(p=>p.encounter==='enc.delayed-delivery').length;const adv=sec=>{const s=window.__fl.session;for(let i=0;i<Math.round(sec*60);i++)s.step(1/60,{});};const until=async(f,ms=20000)=>{const t0=performance.now();while(performance.now()-t0<ms){if(f())return true;await wait(120);}return false;};`;
// Software GL runs this page at a few frames a second, so game time is advanced with adv() (the same fixed step the game runs) and the UI is awaited with until().

t('encounters: delayed delivery plays with F and 1-2, the courier leaves, the shopkeeper remembers, and the game saves it', '/core.html?start=first-light&fldebug', `async()=>{${BOOT}clear();if(!(await boot()))return 'did not start';
 const s=window.__fl.session;s.time=16.7;at(20,35.5);adv(1);
 if(ids()!==1)return 'expected one courier near the market, got '+ids();
 if(!(await until(()=>!q('.fl-interact').hidden&&/Talk to the courier/.test(q('.fl-interact').textContent))))return 'no prompt: '+q('.fl-interact').textContent;
 key('f');await until(()=>!q('.fl-dialogue').hidden);const d=q('.fl-dialogue');if(d.hidden)return 'F did not open the conversation';
 if(d.querySelectorAll('.fl-dlg-choices button').length!==2)return 'choices: '+d.textContent;if(!/Tide Market/.test(d.textContent))return 'line: '+d.textContent;
 if(!q('.fl-interact').hidden)return 'the prompt stays up during a conversation';
 key('1');await until(()=>q('.fl-dialogue').hidden);if(!q('.fl-dialogue').hidden)return 'dialogue stayed open after choosing';
 if(s.encounters.progress.facts.delivery!=='redirected')return 'fact: '+JSON.stringify(s.encounters.progress.facts);
 if(!(await until(()=>/Straight in/.test(q('.fl-message').textContent),6000)))return 'no closing line: '+q('.fl-message').textContent;
 adv(2);if(!ids())return 'courier vanished at once instead of walking off';adv(25);if(ids())return 'courier never left';
 adv(30);if(ids())return 'courier came back (one-shot)';
 at(26,26.8);adv(1);key('f');await until(()=>!q('.fl-dialogue').hidden);if(!/straight to my door/.test(q('.fl-dialogue').textContent))return 'shopkeeper does not remember: '+q('.fl-dialogue').textContent;
 key('Escape');await until(()=>q('.fl-dialogue').hidden);if(!q('.fl-dialogue').hidden)return 'Escape did not close the conversation';if(window.__fl.modal)return 'Escape opened the pause menu on top of a conversation';
 if(!window.__fl.save(false))return 'save failed';return true}`);

t('encounters: reopen the saved game: the outcome, the one-shot and the shopkeeper line are all still there, and no second courier', '/core.html?start=first-light&fldebug', `async()=>{${BOOT}if(!(await boot()))return 'did not start';
 if(!window.__fl.hasSave())return 'no save from the previous test';window.__fl.load();await wait(300);const s=window.__fl.session;
 if(s.encounters.progress.facts.delivery!=='redirected')return 'fact lost: '+JSON.stringify(s.encounters.progress.facts);
 s.time=16.7;at(20,35.5);adv(2);if(ids())return 'a courier appeared again after reopening';if(s.encounters.available().length)return 'courier is offered again';
 at(26,26.8);adv(1);key('f');await until(()=>!q('.fl-dialogue').hidden);if(!/straight to my door/.test(q('.fl-dialogue').textContent))return 'line after reopen: '+q('.fl-dialogue').textContent;
 const ex=n0.exec({cmd:'encounter.explain',id:'enc.delayed-delivery'});if(!ex.ok||ex.encounters.status!=='blocked'||!/one-shot/.test(ex.encounters.reasons[0]))return 'explain: '+JSON.stringify(ex);return true}`);

t('encounters: walking away and coming back neither resets nor duplicates; night blocks it and the editor says why', '/core.html?start=first-light&fldebug', `async()=>{${BOOT}clear();if(!(await boot()))return 'did not start';
 const s=window.__fl.session;s.time=16.7;at(20,35.5);adv(1);key('f');await until(()=>!q('.fl-dialogue').hidden);if(q('.fl-dialogue').hidden)return 'no conversation';
 at(20,80);adv(1);await until(()=>q('.fl-dialogue').hidden);if(!q('.fl-dialogue').hidden)return 'conversation stayed open after walking away';
 if(s.encounters.pr('enc.delayed-delivery').count!==0)return 'walking away consumed it';
 for(let i=0;i<3;i++){at(20,35.5);adv(1);at(20,120);adv(1);}at(20,35.5);adv(1);if(ids()!==1)return 'couriers after leave/return: '+ids();
 key('f');await until(()=>!q('.fl-dialogue').hidden);if(q('.fl-dialogue').hidden)return 'cannot talk again after returning';key('2');await until(()=>q('.fl-dialogue').hidden);if(s.encounters.progress.facts.delivery!=='ignored')return 'walk-away outcome: '+JSON.stringify(s.encounters.progress.facts);
 const ex=n0.exec({cmd:'encounter.explain',id:'enc.market-counter'});s.time=22;s.encounterSet.exec({cmd:'encounter.set',id:'enc.market-counter',path:'when.time',value:[7,19]});at(26,26.8);adv(1);
 key('Escape');await until(()=>q('.fl-row'));const rows=[...document.querySelectorAll('.fl-row')];rows.find(r=>/Encounter editor/.test(r.textContent)).click();await until(()=>q('.fl-enc-item'));
 const item=[...document.querySelectorAll('.fl-enc-item')].find(b=>/Tide Market counter/.test(b.textContent));if(!item)return 'editor list: '+q('.fl-enc-list').textContent;item.click();await wait(150);
 if(!/time 22\\.0h is outside 7 to 19/.test(q('.fl-enc-why').textContent))return 'why panel: '+q('.fl-enc-why').textContent;return true}`);

t('encounters: a designer moves it, retunes the trigger and adds an alternate outcome in the editor, plays it, and it is still there after reopening', '/core.html?start=first-light&fldebug', `async()=>{${BOOT}clear();if(!(await boot()))return 'did not start';
 const s=window.__fl.session;s.time=16.7;at(-45,36);adv(0.5);
 key('Escape');await until(()=>q('.fl-row'));[...document.querySelectorAll('.fl-row')].find(r=>/Encounter editor/.test(r.textContent)).click();await until(()=>q('.fl-enc-item'));
 const pick=n=>[...document.querySelectorAll('.fl-enc-item')].find(b=>b.textContent.includes(n));pick('Delayed delivery').click();await wait(150);
 const btn=l=>[...document.querySelectorAll('.fl-enc button')].find(b=>b.textContent.trim()===l);
 btn('Move here').click();await wait(150);if(!/-45\\.0, 36\\.0/.test(q('.fl-enc-pos code').textContent))return 'move: '+q('.fl-enc-pos code').textContent;
 const r=q('[data-set="start.radius"]');r.value='9';r.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);if(q('[data-set="start.radius"]').value!=='9')return 'radius not kept';
 const bad=q('[data-set="start.radius"]');bad.value='-4';bad.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);if(!/trigger area in metres/.test(q('.fl-enc-msg').textContent))return 'no plain error for a bad radius: '+q('.fl-enc-msg').textContent;if(q('[data-set="start.radius"]').value!=='9')return 'bad value was kept';
 q('.fl-enc-new').value='Offered a lift';q('.fl-enc-newfact').value='delivery=lift';btn('Add outcome').click();await wait(200);
 if(![...document.querySelectorAll('.fl-enc-out input')].some(i=>i.value==='Offered a lift'))return 'outcome row missing';
 const sv=JSON.parse(localStorage.getItem('n0ise.encounters.first-light.v1')||'null');if(!sv)return 'authored set not stored';const e=sv.encounters.find(x=>x.id==='enc.delayed-delivery');if(e.place.x!==-45||e.start.radius!==9||e.outcomes.length!==3)return 'stored: '+JSON.stringify([e.place,e.start.radius,e.outcomes.length]);
 btn('Undo').click();await wait(150);if(window.__fl.session.encounterSet.get('enc.delayed-delivery').outcomes.length!==2)return 'undo did not remove the outcome';btn('Redo').click();await wait(150);if(window.__fl.session.encounterSet.get('enc.delayed-delivery').outcomes.length!==3)return 'redo';
 key('Escape');await until(()=>!window.__fl.modal);if(window.__fl.modal)return 'editor did not close';at(-45,38);adv(1.5);if(ids()!==1)return 'courier at the new spot: '+ids();
 const c=s.peds.find(p=>p.id==='enc.delayed-delivery.courier');if(Math.abs(c.x+45)>1)return 'courier x '+c.x;
 key('f');await until(()=>!q('.fl-dialogue').hidden);if(q('.fl-dialogue').querySelectorAll('.fl-dlg-choices button').length!==3)return 'expected the new third choice';key('3');await until(()=>q('.fl-dialogue').hidden);
 if(s.encounters.progress.facts.delivery!=='lift')return 'new outcome did not set its fact: '+JSON.stringify(s.encounters.progress.facts);return true}`);

t('encounters: reopen: the edited encounter is where the designer left it, and agent commands see the same data', '/core.html?start=island', `async()=>{
 const g=n0.exec({cmd:'encounter.get',id:'enc.delayed-delivery'});if(!g.ok)return 'get: '+JSON.stringify(g);const e=g.encounter;if(e.place.x!==-45||e.start.radius!==9||e.outcomes.length!==3)return 'after reopen: '+JSON.stringify([e.place,e.start.radius,e.outcomes.length]);
 const d=n0.exec({cmd:'describe'});if(!d.commands['encounter.outcome.add']||!d.commands['encounter.explain'])return 'describe is missing the encounter commands';
 const m=n0.exec({cmd:'encounter.move',id:'enc.delayed-delivery',x:22,z:32.4});if(!m.ok)return m.msg;n0.exec({cmd:'encounter.reset'});
 const bad=n0.exec({cmd:'encounter.set',id:'enc.delayed-delivery',path:'start.radius',value:999});if(bad.ok)return 'a 999 m radius was accepted';
 const run=n0.exec({cmd:'encounter.explain'});if(run.ok)return 'runtime command answered with no world running';if(!/needs a running world/.test(run.msg))return run.msg;
 localStorage.removeItem('n0ise.encounters.first-light.v1');return true}`);
