/* Installed in the isolated sketch iframe by the parent (no access to parent storage).
 * Sample the live sketch at wall-clock slots; when a sketch or device is slow, hold the
 * last captured picture instead of shortening the movie. This is not p5 time stepping:
 * custom millis(), frameCount, mouse and physics continue at their actual live cadence.
 */
window.labRecordSandbox=function(){
  let active=null;
  const post=(type,r,more={})=>parent.postMessage({n0ise:true,type,request:r.id,...more},'*');
  const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const canceled=r=>active!==r||r.canceled;
  function cleanup(r){
    clearTimeout(r.stopTimer);
    if(r.recorder?.state==='recording')try{r.recorder.stop()}catch{}
    r.stream?.getTracks().forEach(t=>t.stop());
    if(active===r)active=null;
  }
  function cancel(){
    const r=active;if(!r)return;r.canceled=true;cleanup(r);post('reccanceled',r);
  }
  function fail(r,error){if(canceled(r))return;cleanup(r);post('recerror',r,{message:error.message||String(error)});}
  async function encode(canvas){
    const b=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.86));
    if(!b||b.type!=='image/webp')return null;
    const a=new Uint8Array(await b.arrayBuffer()),v=new DataView(a.buffer),four=i=>String.fromCharCode(...a.subarray(i,i+4));
    if(a.length<12||four(0)!=='RIFF'||four(8)!=='WEBP')return null;
    for(let i=12;i+8<=a.length;){const k=four(i),n=v.getUint32(i+4,true);if(i+8+n>a.length)break;
      if(k==='VP8 '&&n>=10)return a.subarray(i+8,i+8+n);i+=8+n+(n&1);}
    return null;
  }
  function fallback(r,c){
    if(canceled(r))return;
    if(!window.MediaRecorder||!c.captureStream)throw Error('This browser cannot record the sketch canvas.');
    const types=['video/mp4','video/webm;codecs=vp8','video/webm'];
    const mime=types.find(x=>MediaRecorder.isTypeSupported(x)),parts=[];let bytes=0;
    r.stream=c.captureStream(24);const mr=r.recorder=new MediaRecorder(r.stream,mime?{mimeType:mime}:{});
    mr.ondataavailable=e=>{if(!canceled(r)&&e.data.size){bytes+=e.data.size;if(bytes>64*1024*1024){fail(r,Error('The recording exceeded its memory budget. Try a smaller canvas.'));return}parts.push(e.data)}};
    mr.onerror=()=>fail(r,Error('The browser could not finish recording.'));
    mr.onstop=()=>{if(canceled(r))return;const blob=new Blob(parts,{type:mr.mimeType||'video/webm'});cleanup(r);
      if(blob.size<64){post('recerror',r,{message:'The recording was empty. Try a moving sketch.'});return;}
      post('video',r,{blob});};
    mr.start(250);post('recprogress',r,{message:'Recording live · browser fallback; duration and frame rate may vary. Keep this tab visible.'});
    r.stopTimer=setTimeout(()=>{if(!canceled(r)&&mr.state==='recording')mr.stop()},6000);
  }
  async function start(id){
    if(active)return;
    const r=active={id,canceled:false};try{
      const source=document.querySelector('canvas');if(!source?.width||!source?.height)throw Error('This sketch has not drawn a canvas yet.');
      // Keep the native canvas dimensions; reject excessive captures instead of secretly resizing.
      if(source.width*source.height>4096*4096)throw Error('Choose a smaller canvas to record video.');
      const c=document.createElement('canvas');c.width=source.width;c.height=source.height;
      const g=c.getContext('2d');if(!g)throw Error('The sketch canvas cannot be copied.');
      const snapshot=()=>{if(source.width!==c.width||source.height!==c.height)throw Error('Canvas size changed during recording. Try again.');g.clearRect(0,0,c.width,c.height);g.drawImage(source,0,0);};
      const fps=12,count=6*fps,step=1000/fps,frames=[];
      snapshot();let last=await encode(c);if(canceled(r))return;
      if(!last){fallback(r,source);return;}
      // Start only after probing the encoder, so setup is not charged against the take.
      let used=last.byteLength,samples=1;const start=performance.now();frames.push(last);
      post('recprogress',r,{message:'Recording live · 6s / 12 fps. Slow sketches hold the last sampled frame.'});
      for(let i=1;i<count;){
        await sleep(Math.max(0,start+i*step-performance.now()));if(canceled(r))return;
        const elapsed=performance.now()-start,slot=Math.floor(elapsed/step);
        while(i<count&&i<slot){frames.push(last);i++;}
        if(i>=count)break;
        snapshot();const next=await encode(c);if(canceled(r))return;
        if(!next)throw Error('The canvas encoder stopped. No partial video was saved.');
        last=next;used+=next.byteLength;samples++;if(used>64*1024*1024)throw Error('The recording exceeded its memory budget. Try a smaller canvas.');
        frames.push(last);i++;
        if(samples%6===0)post('recprogress',r,{message:'Recording live · '+Math.min(6,elapsed/1000).toFixed(1)+' / 6s'});
      }
      // The mux includes repeated data, not just distinct samples; bound its final size too.
      if(frames.reduce((n,f)=>n+f.byteLength,0)>64*1024*1024)throw Error('The video exceeded its memory budget. Try a smaller canvas.');
      await sleep(Math.max(0,start+6000-performance.now()));if(canceled(r))return;
      cleanup(r);post('recframes',r,{width:c.width,height:c.height,fps,samples,frames});
    }catch(error){fail(r,error);}
  }
  addEventListener('message',e=>{if(e.source!==parent)return;if(e.data?.type==='rec')start(e.data.request);else if(e.data?.type==='reccancel'&&active?.id===e.data.request)cancel();});
  addEventListener('pagehide',cancel);document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
};
