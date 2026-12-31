// Dedicated presentation of the actual PlaySession and fixed simulation, not
// a second test world. The same command API is used by the creator + CLI.
export const playtestPanel = () => `<section class="ws-detail-section ws-playtest" aria-label="Blank playtest" data-playtest>
  <div class="ws-playtest-title"><h4>Playtest</h4><b data-pt="state" role="status">Editor</b></div>
  <p data-pt="hint">Test the scene without changing the source project.</p>
  <div class="ws-playtest-actions" aria-label="Simulation controls">
    <button data-ptcmd="start">▶ Play</button><button data-ptcmd="pause">Ⅱ Pause</button>
    <button data-ptcmd="step">↦ Step 1 tick</button><button data-ptcmd="resume">▶ Resume</button>
    <button data-ptcmd="stop">■ Stop &amp; restore</button>
  </div>
  <div class="ws-playtest-clock"><div><small>Simulation clock</small><strong data-pt="seconds">0.000 s</strong></div><div><small>60 Hz ticks</small><strong data-pt="ticks">0</strong></div></div>
  <div class="ws-metrics ws-playtest-metrics">
    <div><span>Input owner</span><b data-pt="owner">—</b></div><div><span>Time dropped (ticks)</span><b data-pt="dropped">—</b></div>
    <div><span>Entity records</span><b data-pt="entities">—</b></div><div><span>Live actors</span><b data-pt="actors">—</b></div>
    <div><span>Position (m)</span><b data-pt="position">—</b></div><div><span>Velocity (m/s)</span><b data-pt="velocity">—</b></div>
    <div><span>Movement state</span><b data-pt="movement">—</b></div>
  </div>
  <h4>Mission state</h4><div data-pt-list="missions" class="ws-playtest-list"></div>
  <h4>Fixed-system CPU timing</h4><p>Smoothed milliseconds per tick; not GPU timings.</p><div data-pt-list="systems" class="ws-metrics"></div>
  <p data-pt="review">Stop restores the preview snapshot. Keep changes only from Scene.</p>
</section>`;
const text=(node,value)=>{ if(node&&node.textContent!==String(value))node.textContent=String(value); };
const append=(parent,tag,body,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.textContent=body;parent.append(e);return e;};
export function syncPlaytest(a, host) {
  const panel=host.querySelector('[data-playtest]');
  if(!panel)return;
  const result=a.core.exec({cmd:'play.inspect'}); if(!result?.ok)return;
  const value=(key,v)=>text(panel.querySelector(`[data-pt="${key}"]`),v??'—');
  const ready=result.ready && result.available, playing=result.playing;
  value('state',!result.available?'Unavailable':result.paused?'Paused':ready?'Playing':playing?'Starting':'Editor');
  panel.dataset.state=result.paused?'paused':ready?'playing':'edit';
  value('hint',!result.available?'Playtest controls require the local Blank editor preview.':!result.supported?'This first-person session supports live inspection and Stop; pause and exact step are not yet available.':result.paused?'World held. Step advances exactly 1/60 second with neutral input.':playing?'Live preview. Pause to inspect a simulation tick; Stop to return to authoring.':'Start an isolated test of your authored scene. Stop restores the original scene.');
  const controls={start:result.available&&!playing,pause:ready&&result.supported&&!result.paused,step:ready&&result.supported&&result.paused&&!result.queued,resume:ready&&result.paused,stop:result.available&&playing};
  for(const button of panel.querySelectorAll('[data-ptcmd]'))button.disabled=!controls[button.dataset.ptcmd];
  value('seconds',result.seconds.toFixed(3)+' s'); value('ticks',result.ticks);value('dropped',result.dropped);
  value('owner',result.input);value('entities',result.entities);value('actors',result.actors);
  const coords=v=>v?v.map(x=>x.toFixed(2)).join(', '):'—';
  value('position',coords(result.player?.position));value('velocity',coords(result.player?.velocity));
  value('movement',result.player?`${result.player.grounded?'Grounded':'Airborne'} · ${result.player.state||'—'}`:'—');
  const mission=panel.querySelector('[data-pt-list="missions"]');mission.replaceChildren();
  if(!result.missions.length)append(mission,'p',ready?'No authored missions running in this level.':'Start Play to read runtime objectives.');
  for(const m of result.missions){const row=document.createElement('div');row.className='ws-playtest-mission';append(row,'b',m.title||m.mission);append(row,'small',m.status+' · '+m.seconds+' s');for(const o of m.objectives||[])append(row,'div',`${o.done?'✓':'○'} ${o.text||o.id}`,o.done?'done':'');mission.append(row);}
  const timing=panel.querySelector('[data-pt-list="systems"]');timing.replaceChildren();
  if(!result.systems.length)append(timing,'p','Timing samples available during inspection.');
  for(const s of result.systems){const row=document.createElement('div');append(row,'span',s.name);append(row,'b',s.ms.toFixed(2)+' ms');timing.append(row);}
  const d=result.last, n=d&&d.changed.length+d.added.length+d.removed.length;
  value('review',n?`Last Play changed ${n} record${n===1?'':'s'}; scene restored. Review them from Scene → Keep changes.`:'Stop restores the preview snapshot. Keep changes only from Scene.');
}
