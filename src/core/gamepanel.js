import {canAuthorMovement} from './movement-profile.js';
import {movementPanel} from './movement-panel.js';
// Build, test and package the same level without switching to the console.
import {missionAssetPanel} from './mission-asset-panel.js';
import {MISSION_ASSET_FORMAT,MISSION_ASSET_VERSION} from './mission-asset.js';
import {readCheckpointRules} from './checkpoint-authoring.js';
export function gamePanel(app, host) {
  const level = app.lv, records = [...app.entities.recs.values()];
  const count = type => records.filter(r => r.prefab === type).length;
  host.innerHTML = `<section class="ws-detail-section game-publish">
    <h4>Game settings</h4>
    ${!records.length&&canAuthorMovement(app)?`<button type="button" class="ws-detail-action" data-skyline>Build Skyline Run</button>
      <p>Editable parkour course · bank 12 coins in 75s. Applies Parkour movement and game settings. Undo to restore.</p>`:''}
    <label class="ws-field"><span>Title</span><input maxlength="90" data-game-name></label>
    <label class="ws-field"><span>Player</span><select data-game-camera><option value="default">Third person</option><option value="fps">First person</option></select></label>
    <label class="ws-field"><span>Weapons · third person</span><select data-game-arms><option value="all">All of them</option><option value="none">Pickups only</option></select></label>
    <label class="ws-field"><span>First-person loadout</span><select data-game-weapon><option value="">Pickups only</option><option value="pistol">Pistol</option><option value="rifle">Rifle</option><option value="shotgun">Shotgun</option></select></label>
    <label class="ws-field"><span>SOMA balance · third person</span><select data-soma><option value="regular">Regular · 70 kg</option><option value="light">Light · 54 kg</option><option value="heavy">Heavy · 94 kg</option></select></label>
    <label class="ws-field"><span>Ground</span><select data-ground><option value="grid">Workshop grid</option><option value="grass">Grass</option><option value="dirt">Dirt</option><option value="sand">Sand</option><option value="reactive-sand">Reactive sand · wheel ruts</option><option value="snow">Snow</option><option value="concrete">Concrete</option><option value="asphalt">Asphalt</option><option value="wet">Wet asphalt · ray reflections</option></select></label>
    <label class="ws-field"><span>Lighting</span><select data-interior-light><option value="0">Exterior sky</option><option value="0.62">Interior daylight</option><option value="1">Interior practicals</option></select></label>
    <p>Interior reduces the broad sky fill. Add Spot lights and actual walls/openings to motivate light.</p>
    <p>Wet reflections trace up to 40 unrotated blocks or pillars.</p>
    <p>${records.length} objects · ${count('logic.mission')} missions · ${count('spawn.player') || 'No'} player starts</p>
    <details data-vehicle hidden><summary>Drive an imported GLB</summary>
      <p>Import your model in Assets first. Name each door and wheel separately for moving parts. Play to test. Save the project to keep assets.</p>
      <label class="ws-field">Car<select data-car></select></label>
      <label class="ws-field">Body<select data-body></select></label>
      <p data-car-status role="status"></p>
    </details>
    <button class="ws-detail-action" data-test-game>Play from spawn</button>
    </section><details class="ws-detail-section game-publish" data-movement-panel></details>
    <details class="ws-detail-section game-publish" data-course-panel></details>
    <details class="ws-detail-section game-publish" data-mission-asset-panel></details>
    <section class="ws-detail-section game-publish"><h4>Save and publish</h4>
    <button class="ws-detail-action" data-save-game>Save editable level</button>
    <button class="ws-detail-action" data-open-game>Open level…</button>
    <p>Keep the project for imported assets and prefab definitions.</p>
    <button class="ws-detail-action" data-export-game>Publish game (HTML)</button>
    <p>Desktop browser · Procedural characters. Test custom assets offline before sharing.</p>
    </section>`;
  const q = s => host.querySelector(s);
  const skyline=q('[data-skyline]');
  if(skyline)skyline.onclick=()=>{
    if(app.entities.recs.size||!canAuthorMovement(app))return;
    const r=app.core.exec({cmd:'level.start',id:'skyline-run'});
    app.ui.toast(r.warnings?.[0]||r.msg,4500);
    if(host.isConnected)gamePanel(app,host);
  };
  const cars = records.filter(r=>r.prefab==='vehicle.car');
  if (cars.length) {
    const vehicle=q('[data-car]'), body=q('[data-body]'), note=q('[data-car-status]');
    q('[data-vehicle]').hidden=false;
    for (const r of cars) vehicle.add(new Option(r.tags[0] || r.id,r.id));
    body.add(new Option('Stock',''));
    for (const m of app.importer.list()) body.add(new Option(m.name || m.id,m.id));
    vehicle.onchange=()=>{ body.value=app.entities.recs.get(vehicle.value)?.parameters.assetId || ''; };
    vehicle.onchange();
    body.onchange=async()=>{
      const id=vehicle.value, assetId=body.value, scene=app.entities.recs, car=scene.get(id);
      body.disabled=vehicle.disabled=true;
      try {
        if (assetId) await app.assets.ensure(assetId);
        if (app.entities.recs.get(id)!==car) return;
        const result=app.core.exec({cmd:'entity.set',id,parameters:{assetId}});
        note.textContent=result.ok?'Body set for Play.':result.msg;
      } catch (e) { note.textContent=e.message; vehicle.onchange(); }
      finally { body.disabled=vehicle.disabled=false; }
    };
  }
  const title = q('[data-game-name]'), camera = q('[data-game-camera]'), weapon = q('[data-game-weapon]'), arms = q('[data-game-arms]'), soma = q('[data-soma]');
  function change(label, before, after, apply) {
    if (JSON.stringify(before) === JSON.stringify(after)) return;
    apply(after);
    app.core.push({label, undo: () => apply(before), redo: () => apply(after)});
    app.ui.updHist();
  }
  const ground = q('[data-ground]');
  ground.value = app.levelSurface;
  ground.onchange = () => change('Level surface',app.levelSurface,ground.value,value => app.setLevelSurface(value));
  const lighting=q('[data-interior-light]');const currentLight=app.env.p.interiorLight||0;lighting.value=currentLight<.31?'0':currentLight<.81?'0.62':'1';lighting.onchange=()=>change('Interior lighting',app.env.p.interiorLight||0,+lighting.value,value=>app.env.set({interiorLight:value}));
  title.value = app.name;
  title.onchange = () => {
    change('Game title',app.name,title.value.trim() || app.name,value => { app.name=value; app.ui.brand(); });
    const lighting=q('[data-interior-light]');const currentLight=app.env.p.interiorLight||0;lighting.value=currentLight<.31?'0':currentLight<.81?'0.62':'1';lighting.onchange=()=>change('Interior lighting',app.env.p.interiorLight||0,+lighting.value,value=>app.env.set({interiorLight:value}));
  title.value = app.name;
  };
  soma.value = level.profile || 'regular';
  soma.onchange = () => change('SOMA balance',level.profile,soma.value,value => { level.profile=value; });
  camera.value = level.plan?.mode || 'default';
  weapon.value = level.plan?.loadout?.[0] || '';
  weapon.disabled = camera.value !== 'fps';
  arms.value = level.plan?.weapons || 'all'; arms.disabled = !weapon.disabled;
  soma.disabled = !weapon.disabled;
  camera.onchange = weapon.onchange = arms.onchange = () => {
    weapon.disabled = camera.value !== 'fps';
    soma.disabled = arms.disabled = !weapon.disabled;
    const skate = level.plan?.skate, plan = weapon.disabled ? arms.value === 'none' || skate ? {mode:'default',weapons:arms.value,...(skate ? {skate} : {})} : null : {mode:'fps',loadout:weapon.value ? [weapon.value] : []};
    change('Player settings',level.plan,plan,value => app.core.exec({cmd:'session.set',mode:value?.mode || 'default',loadout:value?.loadout,weapons:value?.weapons,skate:value?.skate}));
  };
  movementPanel(app,q('[data-movement-panel]'));
  coursePanel(app,q('[data-course-panel]'),records);
  missionAssetPanel(app,q('[data-mission-asset-panel]'));
  q('[data-test-game]').onclick = level.play;
  q('[data-save-game]').onclick = level.saveFile;
  q('[data-open-game]').onclick = level.openFile;
  q('[data-export-game]').onclick = () => window.n0.workspace.publishGame();
}

function coursePanel(app, host, records) {
  let zones = records.filter(r => r.prefab === 'logic.zone');
  const mission = records.find(r => r.prefab === 'logic.mission' && r.tags?.includes('checkpoint-course'));
  host.innerHTML = `<summary>Checkpoint course · ${zones.length} zones</summary>
    <p>Place Trigger zones in Level kit, then arrange them in crossing order.</p><ol></ol>
    <label class="ws-field"><span>Seconds (0 for unlimited)</span><input type="number" min="0" max="3600" step="1" value="90"></label>
    <button data-course class="ws-detail-action">${mission ? 'Update' : 'Create'} course</button>`;
  const seconds = host.querySelector('input'), list = host.querySelector('ol'), button = host.querySelector('button');
  const course=mission?readCheckpointRules(mission.id,mission.parameters.rules):[];
  const custom=mission&&course===null, missing=course?.some(s=>!zones.some(z=>z.id===s.zone));
  const labels=new Map((course||[]).map(s=>[s.zone,s.text]));
  if(custom){const note=document.createElement('p');note.textContent='This existing course contains custom or legacy rules. Use the Scene mission inspector; the quick builder will not overwrite them.';host.append(note);}
  if(missing){const note=document.createElement('p');note.textContent='Existing checkpoint zone has been removed. Repair the binding in the Scene mission inspector.';host.append(note);}
  if (mission) {
    seconds.value = mission.parameters.limit;
    if(course?.length){zones=course.map(s=>zones.find(z=>z.id===s.zone)).filter(Boolean);}
    if(course?.length){const note=document.createElement('p');note.textContent='Edit objective labels and add/remove checkpoints in the Scene mission inspector.';host.append(note);}
  }
  function draw() {
    list.replaceChildren();
    zones.forEach((z,i) => {
      const li = document.createElement('li'), move = document.createElement('button');
      move.type = 'button'; move.textContent = '↑'; move.disabled = !i;
      move.setAttribute('aria-label','Move ' + z.id + ' earlier');
      move.onclick = () => { zones.splice(i-1,0,...zones.splice(i,1)); draw(); };
      li.append(move, document.createTextNode(z.parameters.zone + ' · ' + z.id));
      list.appendChild(li);
    });
  }
  draw(); button.disabled = custom || missing || zones.length === 0;
  button.onclick = () => {
    if (!seconds.reportValidity()) return;
    const asset={format:MISSION_ASSET_FORMAT,version:MISSION_ASSET_VERSION,type:'ordered-checkpoints',title:mission?mission.parameters.title:app.name.trim(),limit:Number(seconds.value),autostart:mission?mission.parameters.autostart:true,checkpoints:zones.map((z,i)=>({anchor:z.parameters.zone,text:labels.get(z.id)||((i+1)+' / '+zones.length+' · '+z.parameters.zone)}))};
    const panel = host.parentNode;
    const result = app.core.exec({cmd:'mission.asset.import',asset,bindings:zones.map(z=>z.id),...(mission?{target:mission.id}:{})});
    app.ui.toast(result.ok ? 'Course ready. Play to test.' : result.msg);
    if (result.ok) { app.ui.updHist(); if (panel.isConnected) gamePanel(app,panel); }
  };
}
