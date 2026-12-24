/* Lab's live connections: the camera or a picture from another page goes into the sketch (lum, px and rgbc read it), and the running sketch goes to Effects. */
import {put,take} from './handoff.js';
const $ = id => document.getElementById(id), frame = $('preview'), say = t => { $('status').textContent = t; };
let stream = null, video = null, timer = 0, facing = 'user';
export const camera = {get on() { return !!stream; },toggle,flip};
function off() { clearInterval(timer); stream?.getTracks().forEach(t => t.stop()); stream = video = null; send({type:'photo',url:photoURL}); mark(); }
const mark = () => document.querySelectorAll('[data-labcam]').forEach(b => b.setAttribute('aria-pressed',String(!!stream)));
let busy = false;
async function toggle() {
  if (busy) return;
  if (stream) { off(); say('Camera off'); return; }
  busy = true;
  try {
    if (/[?&]fakecam=/.test(location.search)) { const c = document.createElement('canvas'); c.width = 320; c.height = 240; const g = c.getContext('2d'); let n = 0; setInterval(() => { g.fillStyle = '#123'; g.fillRect(0,0,320,240); g.fillStyle = '#fd8'; g.beginPath(); g.arc(160+Math.sin(n++/12)*90,120,55,0,7); g.fill(); },40); stream = c.captureStream(25); }
    else { if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(Error(),{name:'Unsupported'}); stream = await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:facing,width:{ideal:640},height:{ideal:480}}}); }
    video = Object.assign(document.createElement('video'),{muted:true,playsInline:true,srcObject:stream}); await video.play();
    stream.getVideoTracks()[0].addEventListener('ended',off);
    /* a sketch that never looks at the picture would seem broken, so start one that does */
    if (!/\b(lum|px)\s*\(|srcImg/.test($('code').value)) { if (!photoURL) photoURL = samplePhotoURL(); photoSample = false; load('halftone'); }
    timer = setInterval(shoot,50); mark(); say('Camera on. Nothing is recorded or uploaded.');
  } catch (e) {
    stream?.getTracks().forEach(t => t.stop()); stream = null; mark();
    const m = e.name === 'NotAllowedError' ? 'Camera access is off. Allow it in your browser settings, then try again.' : e.name === 'NotFoundError' ? 'No camera was found on this device.' : 'The camera could not start. Close other apps that use it, then try again.';
    say(m); window.n0ui?.toast?.(m);
  } finally { busy = false; }
}
async function flip() { facing = facing === 'user' ? 'environment' : 'user'; if (stream) { off(); await toggle(); } }
let making = false;
async function shoot() {
  if (making || document.hidden || !video?.videoWidth) return; making = true;
  try { const w = 200, h = Math.round(w*video.videoHeight/video.videoWidth), c = shoot.c ||= document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    if (facing === 'user') { g.translate(w,0); g.scale(-1,1); } g.drawImage(video,0,0,w,h); const b = await createImageBitmap(c); frame.contentWindow?.postMessage({type:'camera',bitmap:b},'*',[b]); } catch (e) {} finally { making = false; }
}
addEventListener('pagehide',() => { if (stream) off(); });
export async function toEffects() {
  if (!frame.srcdoc) return; say('Opening the live sketch in Effects…');
  try {
    if (stream) off();
    await put(new Blob([frame.srcdoc],{type:'text/plain'}),{from:'lab',name:LABELS[current] || window.labMoreSketches?.labels[current] || 'Lab sketch',photo:photoURL || ''},'lab-live');
    location.href = 'effects.html#from=lablive';
  } catch (e) { say('This browser would not store the sketch. Free up some space and try again.'); }
}
/* a picture sent here from Effects or Studio */
async function receive() {
  const m = location.hash.match(/^#from=(effects|studio)$/); if (!m) return; const rec = await take(); history.replaceState(null,'',location.pathname+location.search);
  if (!rec || !/^image\//.test(rec.blob?.type)) { say('Nothing to open. Send the picture again.'); return; }
  const b = await createImageBitmap(rec.blob), k = Math.min(1,900/Math.max(b.width,b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width*k); c.height = Math.round(b.height*k); const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0,0,c.width,c.height); g.drawImage(b,0,0,c.width,c.height);
  photoSample = false; photoURL = c.toDataURL('image/jpeg',.9); load(/\b(lum|px)\s*\(|srcImg/.test($('code').value) ? current : 'halftone'); say('Your picture now drives the sketch');
}
$('tofxlive').onclick = toEffects; $('labcam').onclick = toggle; $('labcamflip').onclick = flip; receive();
