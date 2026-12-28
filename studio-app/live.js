// Program monitor. Only the composited canvas and the optional mic reach the recorder.
(() => {
  const app = () => window.n0iseMotion;
  const launch = document.getElementById('liveDesk');
  const desk = document.createElement('dialog');
  desk.id = 'broadcast';
  desk.setAttribute('aria-label','Live mixer');
  desk.innerHTML = `
    <header><strong>Live mixer</strong><output id="meter">Preview</output><button data-close>Done</button></header>
    <div class="monitor"><canvas aria-label="Program output"></canvas></div>
    <main>
      <p role="status">Tap layers to cut them in or out. Save a mix to recall it.</p>
      <section class="sources"><button data-camera>＋ Camera</button><button data-screen>＋ Screen</button><button data-off>Stop feeds</button></section>
      <section class="cues"></section><section class="inputs"></section>
      <details><summary>Program colour</summary>
        <label>Brightness<input type="range" min="20" max="200" value="100"></label>
        <label>Contrast<input type="range" min="0" max="200" value="100"></label>
        <label>Saturation<input type="range" min="0" max="220" value="100"></label>
        <button data-reset>Reset grade</button><button data-still>Save PNG</button>
      </details>
    </main>
    <footer><label><input type="checkbox" data-mic> Mic</label><button data-rec>● Record locally</button></footer>`;
  document.body.append(desk);
  const q = s => desk.querySelector(s), program = q('canvas'), ctx = program.getContext('2d');
  const sliders = [...desk.querySelectorAll('[type=range]')];
  const notify = text => q('p').textContent = text;
  const shots = new Map(), feeds = new Set();
  let artboard;
  let timer, recorder, stream, started, generation = 0, busy = false;
  function draw() {
    const [b,c,s] = sliders.map(x => x.value);
    ctx.filter = 'brightness('+b+'%) contrast('+c+'%) saturate('+s+'%)';
    ctx.clearRect(0,0,program.width,program.height);
    ctx.drawImage(app().canvas,0,0,program.width,program.height);
    if (recorder?.state === 'recording') q('#meter').textContent = 'REC  '+Math.floor((performance.now()-started)/1000)+'s';
  }
  function save(blob, ext) {
    if (!blob?.size) return notify('No data captured.');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'Studio-'+Date.now()+'.'+ext;
    a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    notify('Saved '+(blob.size/1048576).toFixed(2)+' MB · '+ext.toUpperCase());
  }
  function button(parent,text,fn,on) {
    const b = document.createElement('button');
    b.textContent = text; b.onclick = fn;
    if (on != null) b.setAttribute('aria-pressed',on);
    parent.append(b);
  }
  function refresh() {
    const m = app(), layers = m.doc.layers;
    if (artboard !== m.doc.activeArtboard) { artboard = m.doc.activeArtboard; shots.clear(); }
    const inputs = q('.inputs'), cues = q('.cues');
    inputs.replaceChildren(); cues.replaceChildren();
    for (const l of layers) {
      const offline = m.R.media.live(l.videoId) && !m.R.media.has(l.videoId);
      button(inputs,(offline?'Offline · ':'')+l.name,()=>{
        m.change(()=>{ l.visible = l.visible === false; }); refresh();
      },l.visible !== false);
    }
    for (const key of ['A','B','C']) {
      const shot = shots.get(key);
      button(cues,shot?'Cut '+key:'Save '+key,()=>{
        if (!shot) shots.set(key,new Map(layers.map(l=>[l.id,l.visible!==false])));
        else m.change(()=>{ for(const l of layers) l.visible = shot.get(l.id) ?? false; });
        refresh();
      });
    }
    button(cues,'Clear',()=>{ shots.clear(); refresh(); });
  }
  async function addScreen() {
    const ticket = generation;
    let feed;
    try {
      feed = await navigator.mediaDevices.getDisplayMedia({video:true,audio:false});
      if (ticket !== generation) { feed.getTracks().forEach(t=>t.stop()); return; }
      const m = app(), track = feed.getVideoTracks()[0], [w,h] = m.dims();
      const {width=w,height=h} = track.getSettings(), scale = Math.min(w/width,h/height);
      const videoId = 'live:screen:'+StudioDocument.id();
      const layer = StudioDocument.layer('video',{name:'Screen',videoId,width:Math.round(width*scale),height:Math.round(height*scale),srcDur:6000,trim:0,volume:0,muted:true});
      m.R.media.registerStream(videoId,feed); feeds.add(videoId);
      track.onended = () => { m.R.media.stopStream(videoId); feeds.delete(videoId); m.schedule(); refresh(); };
      m.add([layer]); refresh();
    } catch(e) { feed?.getTracks().forEach(t=>t.stop()); notify('Screen sharing unavailable or cancelled.'); }
  }
  function release() {
    stream?.getTracks().forEach(t=>t.stop()); stream = recorder = null;
    q('[data-rec]').textContent = '● Record locally'; q('#meter').textContent = 'Preview';
    q('[data-mic]').disabled = false;
  }
  function stop() {
    if (recorder?.state==='recording') recorder.stop();
    stream?.getTracks().forEach(t=>t.stop());
  }
  async function record() {
    if (busy) return;
    if (recorder) return stop();
    busy = true;
    const ticket = generation;
    try {
      const mimeType = ['video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
      if (!mimeType) throw Error('Recording unavailable');
      stream = program.captureStream(30);
      if (q('[data-mic]').checked) {
        const mic = await navigator.mediaDevices.getUserMedia({audio:true});
        if (ticket!==generation) { mic.getTracks().forEach(t=>t.stop()); release(); return; }
        stream.addTrack(mic.getAudioTracks()[0]);
      }
      const chunks = [];
      recorder = new MediaRecorder(stream,{mimeType,videoBitsPerSecond:8000000});
      recorder.ondataavailable = e => { if(e.data.size) chunks.push(e.data); };
      recorder.onerror = () => { stop(); notify('Recording interrupted.'); };
      recorder.onstop = () => {
        release();
        save(new Blob(chunks,{type:mimeType}),mimeType.includes('mp4')?'mp4':'webm');
      };
      recorder.start(1000); started = performance.now();
      q('[data-mic]').disabled = true; q('[data-rec]').textContent = '■ Stop & save';
      notify('Recording preview + '+(q('[data-mic]').checked?'mic':'no audio')+'. Keep this tab visible.');
    } catch(e) { release(); notify('Could not record · '+e.message); }
    finally { busy = false; }
  }
  function off() {
    if (!app()) return;
    generation++;
    stop();
    for (const l of app().doc.layers) if (app().R.media.live(l.videoId)) feeds.add(l.videoId);
    for (const id of feeds) app().R.media.stopStream(id);
    feeds.clear(); app().schedule(); refresh();
  }
  launch.onclick = () => {
    if (!app() || window.n0iseMotionUI.exporting) return;
    document.querySelector('[data-view=canvas]').click();
    const [w,h] = app().dims(), scale = Math.min(1,1920/Math.max(w,h));
    program.width = Math.max(2,2*Math.round(w*scale/2));
    program.height = Math.max(2,2*Math.round(h*scale/2));
    notify(program.width+' × '+program.height+' · Done keeps live layers connected. Stop feeds disconnects them.');
    q('[data-screen]').disabled = !navigator.mediaDevices?.getDisplayMedia;
    q('details').hidden = !('filter' in ctx);
    refresh(); draw(); timer = setInterval(draw,1000/30);
    desk.showModal();
  };
  q('[data-off]').onclick = off;
  q('[data-screen]').onclick = addScreen;
  q('[data-camera]').onclick = async () => {
    const ticket = generation;
    await window.n0iseMotionUI.addCamera({cancelled:()=>ticket!==generation});
    for (const l of app().doc.layers) if (app().R.media.live(l.videoId)) feeds.add(l.videoId);
    refresh();
  };
  q('[data-rec]').onclick = record;
  q('[data-still]').onclick = () => { draw(); program.toBlob(blob=>save(blob,'png')); };
  q('[data-reset]').onclick = () => sliders.forEach(el=>el.value=100);
  q('[data-close]').onclick = () => desk.close();
  desk.onclose = () => { generation++; clearInterval(timer); stop(); };
  desk.addEventListener('keydown',e=>e.stopPropagation());
  window.addEventListener('pagehide',()=>{ if(desk.open) desk.close(); stop(); off(); });
  window.addEventListener('studio-project-release',()=>{ if(desk.open) desk.close(); shots.clear(); off(); });
})();
