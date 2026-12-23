// The bounded frame-stepped path shares the native VP8/WebM encoder with 3D.
// Live input and history-dependent graphs remain in the real-time recorder.
// File-backed video seeks through independent decoders only when users ask
// for a silent frame-by-frame export.
import {renderSpin} from '../src/turntable-video.js';
import {renderMp4,videoConfig} from './mp4.mjs';
export const movieFormat = async plan => await videoConfig(plan) ? 'MP4' : 'WebM';
const pureLayers = new Set(['background','shape','text','image','path','brush','gradient','procedure','procgraph','group','crt','video']);
const pureNodes = new Set(['time','lfo','keyframe','map','image','noise','pattern','shape','transform','color','blur','threshold','blend','layer','layermask','curves','levels','posterize','lut','composite','ramp','constant','edge','displace','mirror','invert','switch','math','random','output']);
const pureChain = new Set(['layer','upload','effect','output']);
export function framePlan(doc,[width,height],{silentVideo=false}={}) {
  const fps = doc.fps || 30, frames = Math.ceil(doc.duration*fps);
  const reason = text => ({reason:text});
  if (!Number.isInteger(fps) || fps < 1 || fps > 60 || !Number.isInteger(frames) || frames < 1 || frames > 1800 ||
      ![width,height].every(v => Number.isInteger(v)&&v>0&&v<=4096) || width*height > 4194304)
    return reason('The timeline exceeds the frame-by-frame size, duration or frame-rate limit.');
  const fileClips = doc.layers.filter(l => l.type==='video' && !String(l.videoId).startsWith('live:'));
  if (silentVideo && fileClips.length > 8)
    return reason('Frame-by-frame file video supports up to eight clip decoders. Use Record live for larger timelines.');
  // Layer graph inputs can cache rasterized video without its current source
  // time; layer masks may draw an inactive source clip. Refuse the unsupported
  // dependency shape rather than silently freezing the clip or its mask.
  if (silentVideo && fileClips.length && doc.layers.some(l => l.mask?.kind==='layer' ||
      (l.type==='procgraph' && l.graph?.nodes.some(n=>n.type==='layer'||n.type==='layermask'))))
    return reason('Frame-by-frame file video does not yet support layer-reference masks or graph layer inputs. Use Record live for this timeline.');
  for (const layer of doc.layers) {
    if (layer.type === 'video') {
      if (String(layer.videoId).startsWith('live:')) return reason('Live cameras require live recording.');
      if (!silentVideo) return reason('File video may carry sound. Use live recording for playback, or Render silent for exact output frames without sound.');
    }
    // Studio's live effects are single passes driven by the timeline clock, so a chain of them renders the same frame every time.
    if (!pureLayers.has(layer.type) || layer.look || layer.chain?.nodes.some(n => !pureChain.has(n.type)))
      return reason('This timeline uses a scene, effect or adjustment that requires live recording.');
    if (layer.type === 'procgraph' && (!layer.graph || layer.graph.nodes.some(n => !pureNodes.has(n.type))))
      return reason('This timeline contains a graph with live inputs, history or an unsupported node.');
  }
  return {plan:{width,height,fps,frames,seconds:frames/fps,writer:'n0ise Studio'}};
}
// H.264 in an MP4 first: phones and social apps take it. WebM stays as the fallback for browsers without that encoder.
export async function renderMovie(options) {
  const movie = await renderMp4(options); if (movie) return movie;
  if (options.sound) throw Object.assign(Error('This browser cannot encode sound frame by frame.'),{code:'no-audio'});
  return renderSpin(options).catch(error => {
    if (error?.name === 'AbortError') throw error;
    throw Error(String(error?.message || error).replace(/spin/gi,'movie').replace(/turn\b/g,'timeline'));
  });
}

// Independent decoders for the export surface. Never seek/pause the user's
// preview elements; the actual draw picks these only while rendering a frame.
function waitVideo(video,event,signal,ready,act) {
  return new Promise((resolve,reject)=>{
    let timer;
    const clean=()=>{clearTimeout(timer);video.removeEventListener(event,done);video.removeEventListener('error',fail);signal?.removeEventListener('abort',abort);};
    const done=()=>{if(ready()){clean();resolve();}};
    const fail=()=>{clean();reject(Error('A video source could not decode its requested frame.'));};
    const abort=()=>{clean();reject(new DOMException('Export canceled.','AbortError'));};
    if(signal?.aborted)return abort();
    video.addEventListener(event,done);video.addEventListener('error',fail);signal?.addEventListener('abort',abort,{once:true});
    timer=setTimeout(fail,12000);
    try { act?.(); done(); } catch(e){clean();reject(e);}
  });
}
export async function openMovieVideos(doc,media,signal) {
  const videos=new Map();
  const dispose=()=>{for(const video of videos.values()){video.pause();video.removeAttribute('src');video.load();}videos.clear();};
  try {
    for(const l of doc.layers.filter(l=>l.type==='video')) {
      const src=media.video(l)?.src;
      if(!src)throw Error('Missing video source: '+l.name+'. Reconnect it before export.');
      const video=document.createElement('video');
      video.muted=true;video.playsInline=true;video.preload='auto';videos.set(l.id,video);
      await waitVideo(video,'loadeddata',signal,()=>video.readyState>=2,()=>{video.src=src;});
    }
    return {videos,dispose,async seek(time) {
      for(const l of doc.layers.filter(l=>l.type==='video')) {
        const start=l.start??0,end=start+(l.dur??doc.duration);
        if(time<start||time>=end)continue;
        const video=videos.get(l.id),want=(l.trim||0)+time-start;
        if(Number.isFinite(video.duration)&&want>video.duration+.001)throw Error('A clip extends beyond its source: '+l.name+'. Trim its end before exporting.');
        const target=Number.isFinite(video.duration)?Math.min(want,Math.max(0,video.duration-.00001)):want;
        if(video.readyState>=2&&!video.seeking&&Math.abs(video.currentTime-target)<.000005)continue;
        await waitVideo(video,'seeked',signal,()=>video.readyState>=2&&!video.seeking,()=>{video.currentTime=target;});
      }
    }};
  }catch(e){dispose();throw e;}
}
