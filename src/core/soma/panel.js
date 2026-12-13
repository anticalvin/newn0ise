export function panel(lab) {
  const host=document.createElement('aside');
  host.id='soma-panel';
  const root=host.attachShadow({mode:'open'});
  root.innerHTML=`<style>
  :host{position:fixed;top:calc(env(safe-area-inset-top) + 8px);left:68px;z-index:45;font:12px system-ui;color:#edf5f7;pointer-events:auto}
  :host([hidden]){display:none}
  section{background:#0e1b25f7;border:1px solid #fff2;border-radius:14px;padding:8px;width:min(276px,86vw);max-height:58dvh;overflow:auto;box-shadow:0 8px 26px #0014}
  header,div{display:flex;gap:4px;align-items:center}
  header{padding:0 4px;letter-spacing:1px}b{color:#ffbb65}output{margin-left:auto;text-transform:uppercase;font:11px monospace}
  div{margin-top:5px}button,select{font:inherit;font-weight:600;color:inherit;background:#ffffff13;border:0;border-radius:7px;flex:auto;min-height:35px;touch-action:manipulation;cursor:pointer}
  button:hover{background:#ffffff25}button[aria-pressed=true]{background:#82e4cf;color:#12262b}
  header button{flex:none;width:34px;font-size:18px}pre{font:11px/1.6 monospace;color:#a9ecdf;margin:6px}
  p{margin:7px 4px 3px;color:#b4cbd4;line-height:1.4}option{color:black}
  @media(max-width:650px){section{width:242px}:host{left:58px}}
  </style><section><header><b>SOMA / 03</b><output></output><button id="fold" aria-label="Toggle lab controls">−</button></header>
  <main>
  <div><button data-mode="player">Player</button><button data-mode="operator">Operator</button><button data-mode="observer">Observer</button></div>
  <div><button id="next"></button><button id="brace">Brace</button><button id="push">Push</button><button id="fall">Fall</button></div>
  <div><select aria-label="Deck programme" id="deck"><option value="hold">Deck · Hold</option><option value="shuttle">Shuttle</option><option value="surge">Surge</option><option value="lift">Lift</option><option value="drive">Manual</option></select>
  <button id="debug">Trace</button><button id="reset">Reset</button></div>
  <div><button id="slow">¼ speed</button><button id="pause">Pause</button><button id="step">+1</button><button id="edit">Edit</button></div>
  <article hidden><div><select aria-label="Response preset" id="profile"><option>regular</option><option>light</option><option>heavy</option></select>
  Grip<input aria-label="Grip" type="range" min=".1" max="1.5" step=".01" id="grip"></div><pre></pre></article>
  <p></p></main></section>`;
  const style=document.createElement('style');
  style.textContent='#ui .top .tr,#ui #mode,#ui .ws-status,#ui .brand>*:not(#ws-project),#ui #chips,#ui #hint{display:none!important}';
  host.append(style);
  document.body.append(host);
  const $=q=>root.querySelector(q);
  const run=(action,value,subject)=>{
    const r=lab.app.core.exec({cmd:'soma.control',action,value,subject});
    if(!r.ok) lab.app.ui.toast(r.msg);
  };
  const selected=()=>lab.subjects[lab.selected];
  $('#fold').onclick=()=>{ $('main').hidden=!$('main').hidden; $('#fold').textContent=$('main').hidden?'+':'−'; };
  for(const b of root.querySelectorAll('[data-mode]')) b.onclick=()=>run('mode',b.dataset.mode);
  $('#next').onclick=()=>run('select',null,(lab.selected+1)%lab.subjects.length);
  $('#deck').onchange=e=>run('deck',e.target.value);
  $('#profile').onchange=e=>run('profile',e.target.value);
  $('#grip').oninput=e=>run('profile',{...selected().profile,grip:+e.target.value});
  $('#brace').onclick=()=>run('brace',!selected().brace);
  for(const action of ['push','fall','reset']) $('#'+action).onclick=()=>run(action);
  $('#debug').onclick=()=>run('debug',!lab.debug);
  $('#pause').onclick=()=>run('rate',lab.rate?0:1);
  $('#slow').onclick=()=>run('rate',lab.rate===.25?1:.25);
  $('#step').onclick=()=>{run('rate',0);run('step',1);};
  $('#edit').onclick=()=>lab.app.core.exec({cmd:'level.stop'});
  const write=(el,t)=>{if(el.textContent!==t) el.textContent=t;};
  const mark=(el,on)=>{const v=String(!!on);if(el.getAttribute('aria-pressed')!==v) el.setAttribute('aria-pressed',v);};
  function update(s,dt) {
    write($('output'),s.phase);
    if($('main').hidden) return;
    for(const b of root.querySelectorAll('[data-mode]')) mark(b,lab.mode===b.dataset.mode);
    write($('#next'),lab.selected?'NPC '+lab.selected+' ›':'You ›');
    mark($('#brace'),s.brace); mark($('#slow'),lab.rate===.25); mark($('#debug'),lab.debug);
    write($('#pause'),lab.rate?'Pause':'Resume');
    if($('#deck').value!==lab.scenario) $('#deck').value=lab.scenario;
    $('article').hidden=!lab.debug;
    if(lab.debug) {
      $('#grip').value=s.profile.grip;
      $('#profile').value=s.profile.mass===54?'light':s.profile.mass===94?'heavy':'regular';
      write($('pre'),(s.deck?'DECK':s.actor.onGround?'GROUND':'FREE')+'  '+s.profile.mass+' kg  grip '+s.profile.grip.toFixed(2)+'\nSteps '+s.steps+'   Falls '+s.falls+'   Up '+s.recoveries+'\nSupport '+s.support.length().toFixed(2)+' m/s   '+Math.round(dt*1000)+' ms/frame');
    }
    write($('p'),lab.mode==='player'?'Move with WASD or stick · Jump with Space' : lab.mode==='operator'?'Manual deck · WASD or stick to drive':'Drag to orbit · Cycle subjects to follow');
  }
  if(innerHeight<520) $('#fold').click();
  update(selected(),0);
  return {host,update};
}
