// Television and couch interaction for the actual penthouse. Media are
// verified openly licensed/public-domain Wikimedia files, loaded only on Watch.
import * as THREE from 'three';
export const TV_CHANNELS=Object.freeze([
  ['Felix the Cat: Trifles with Time (1925)','Otto Messmer / E. W. Hammons · US public domain; SA film term expired · silent','https://upload.wikimedia.org/wikipedia/commons/c/c5/Felix_the_Cat_Trifles_with_Time.webm','https://commons.wikimedia.org/wiki/File:Felix_the_Cat_Trifles_with_Time.webm'],
  ['Spring (2019)','Blender Foundation · CC BY 4.0','https://upload.wikimedia.org/wikipedia/commons/a/a5/Spring_-_Blender_Open_Movie.webm','https://commons.wikimedia.org/wiki/File:Spring_-_Blender_Open_Movie.webm','https://creativecommons.org/licenses/by/4.0/'],
  ['Big Buck Bunny (2008)','Blender Foundation · CC BY 3.0','https://upload.wikimedia.org/wikipedia/commons/8/88/Big_Buck_Bunny_alt.webm','https://commons.wikimedia.org/wiki/File:Big_Buck_Bunny_alt.webm','https://creativecommons.org/licenses/by/3.0/'],
  ['Caminandes 3: Llamigos (2016)','Blender Foundation / Pablo Vazquez · CC BY 3.0','https://upload.wikimedia.org/wikipedia/commons/a/ab/Caminandes_3_-_Llamigos_-_Blender_Animated_Short.webm','https://commons.wikimedia.org/wiki/File:Caminandes_3_-_Llamigos_-_Blender_Animated_Short.webm','https://creativecommons.org/licenses/by/3.0/'],
  ['Robben Island tour (1998)','White House Television · public domain','https://upload.wikimedia.org/wikipedia/commons/1/14/President_Clinton_Tours_Robben_Island_%281998%29.webm','https://commons.wikimedia.org/wiki/File:President_Clinton_Tours_Robben_Island_(1998).webm']
].map(Object.freeze));
// Provider links are deliberately not VideoTexture channels: no programme
// is fetched, copied, restreamed or presented as licensed for redistribution.
export const SA_TV_PROVIDERS=Object.freeze([
  ['Parliament TV','Official live proceedings and archives','https://www.parliament.gov.za/parliament-tv'],
  ['SABC+','Official broadcaster service information; registration may be required','https://www.sabcnews.com/sabcnews/sabc-launches-streaming-app-sabc-plus/'],
  ['eNCA','Official news site; television carried on DStv','https://www.enca.com/about-enca']
].map(Object.freeze));
export const TV_VOLUME_LEVELS=Object.freeze({low:.30,medium:.75,loud:1});
// Fit the physical television plane directly, rather than zooming our existing
// couch orbit (which can put the player or coffee table in the way).
export function tvCameraDistance(width,height,fov,aspect) {
  const tan=Math.tan(THREE.MathUtils.degToRad(Math.max(1,Math.min(175,fov)))/2);
  return 1.065*Math.max(height/(2*tan),width/(2*tan*Math.max(.1,aspect)));
}
const css=`.za-tv{position:absolute;left:calc(24px + env(safe-area-inset-left));top:calc(20px + env(safe-area-inset-top));width:min(320px,86vw);border-radius:14px;padding:12px;background:#11191ee8;border:1px solid #ffffff3a;pointer-events:auto;text-shadow:0 1px 3px #000;font:500 12px/1.35 system-ui;z-index:42;box-shadow:0 8px 30px #0007}
.za-tv[hidden]{display:none!important}.za-tv strong{font-size:16px}.za-tv a{color:#d0fff3}.za-tv footer{display:flex;gap:5px;flex-wrap:wrap;margin-top:7px}.za-tv button{background:#ffffff1b;color:#fff;border:1px solid #ffffff52;border-radius:8px;min-height:40px;padding:4px 10px;font:600 12px system-ui;cursor:pointer}.za-tv button:focus-visible{outline:2px solid #fff;outline-offset:2px}
.za-tv button[aria-pressed=true]{background:#fff;color:#122124}
.za-tv .zt-vol{display:flex;align-items:center;flex-wrap:wrap;gap:4px;margin-top:7px}.za-tv .zt-vol button{min-height:40px}
.za-tv.tv-focus{top:auto;left:50%;bottom:calc(12px + env(safe-area-inset-bottom));transform:translateX(-50%);width:max-content;max-width:92vw;max-height:30vh;overflow:auto;padding:7px 10px;background:#11191ec9}
.za-tv.tv-focus .zt-credit,.za-tv.tv-focus .zt-status{display:none}.za-tv.tv-focus:hover .zt-credit,.za-tv.tv-focus:focus-within .zt-credit{display:block}.za-tv.tv-focus footer,.za-tv.tv-focus .zt-vol{justify-content:center;margin-top:4px}
.za-tv.tv-focus strong{font-size:12px}
`;
// Preserve the physical screen as a black backing; only the small video plane
// changes aspect. The 3D furniture geometry never stretches or moves.
export function videoFit(w,h,sw,sh){if(!(w>0&&h>0&&sw>0&&sh>0))return [1,1];const r=w/h,s=sw/sh;return [Math.min(1,r/s),Math.min(1,s/r)];}
export const couchPoint=(home,x,z)=>({x:home.x+x*Math.cos(home.angle)+z*Math.sin(home.angle),z:home.z-x*Math.sin(home.angle)+z*Math.cos(home.angle)});

export class HomeTV {
  constructor(shell){this.shell=shell;this.w=shell.w;this.seated=false;this.powered=false;this.index=0;this.focused=false;this.volumeLevel='medium';this.localMuted=false;}
  // TV focus is purely a view change. It never seeks, changes the selected
  // channel or tears down/recreates a video, texture, or the user's seat.
  setFocus(on){
    if(on&&(!this.seated||!this.powered||!this.w.home?.tvScreen))return false;
    if(this.focused===!!on)return true;
    const c=this.w.a.cam;
    if(on){this.couchView={yaw:c.yaw,pitch:c.pitch,dist:c.dist};this.focused=true;this.clearInput();}
    else{this.focused=false;if(this.couchView)Object.assign(c,this.couchView);this.couchView=null;}
    this.refreshControls();return true;
  }
  toggleFocus(){return this.setFocus(!this.focused);}
  focusCamera(camera){
    const screen=this.w.home?.tvScreen;if(!this.focused||!screen)return false;
    const center=screen.getWorldPosition(new THREE.Vector3()),normal=new THREE.Vector3(0,0,1).applyQuaternion(screen.getWorldQuaternion(new THREE.Quaternion()));
    const scale=screen.getWorldScale(new THREE.Vector3()),g=screen.geometry.parameters||{},distance=tvCameraDistance((g.width||2.7)*Math.abs(scale.x),(g.height||1.38)*Math.abs(scale.y),camera.fov||60,camera.aspect||16/9);
    camera.position.copy(center).addScaledVector(normal,distance);camera.lookAt(center);this.w.a.cam.target?.copy(center);return true;
  }
  applyVolume(){if(this.video){this.video.volume=TV_VOLUME_LEVELS[this.volumeLevel];this.video.muted=this.localMuted||this.w.a.fx?.sound===false;}}
  setVolume(level){if(!Object.hasOwn(TV_VOLUME_LEVELS,level))return false;this.volumeLevel=level;this.localMuted=false;this.applyVolume();this.refreshControls();return true;}
  toggleMute(){this.localMuted=!this.localMuted;this.applyVolume();this.refreshControls();}
  refreshControls(){
    if(!this.panel)return;
    this.panel.classList?.toggle('tv-focus',this.focused);
    const focus=this.panel.querySelector('[data-tv=focus]');if(focus){focus.textContent=this.focused?'Couch view · C':'TV view · C';focus.setAttribute?.('aria-pressed',String(this.focused));}
    for(const level of Object.keys(TV_VOLUME_LEVELS)){const b=this.panel.querySelector('[data-tv="vol:'+level+'"]');if(b)b.setAttribute?.('aria-pressed',String(!this.localMuted&&this.volumeLevel===level));}
    const m=this.panel.querySelector('[data-tv=mute]');if(m){m.textContent=this.localMuted?'Muted · Unmute':'Mute';m.setAttribute?.('aria-pressed',String(this.localMuted));}
  }
  anchor(){return this.w.home?.couchSeat||{x:-3.81,z:1.3,y:.63,yaw:Math.PI/2};}
  clearInput(){const w=this.w;w.a.input.keys.clear();w.brawl.held=w.brawl.aiming=false;}
  sit(){
    const w=this.w;if(!w.home||!w.active||!w.ready||w.mode!=='play'||w.play.panel||this.shell.computer?.opened)return false;
    if(this.seated)return true;
    this.seated=true;const c=w.a.cam,a=this.anchor();this.cam={yaw:c.yaw,pitch:c.pitch,dist:c.dist};this.clearInput();w.brawl.holster?.();
    Object.assign(c,{yaw:w.home.angle-1.0,pitch:.1,dist:2.9});
    this.holdSeat();w.say('Seated · E Watch TV · F Stand',4000);return true;
  }
  holdSeat(){
    const w=this.w,h=w.home;if(!h||!this.seated)return;const a=this.anchor(),p=couchPoint(h,a.x,a.z);
    Object.assign(w.walker,{...p,y:h.y+Math.max(0,a.y-.45),yaw:h.angle+a.yaw,vx:0,vy:0,vz:0,speed:0,onGround:true,jumping:false});
  }
  stand(restore=true){
    this.powerOff(); if(!this.seated)return false;this.seated=false;
    const w=this.w,h=w.home;if(restore&&h){const a=this.anchor(),p=couchPoint(h,a.x+Math.sin(a.yaw)*1.03,a.z+Math.cos(a.yaw)*1.03);Object.assign(w.walker,{...p,y:h.y,vx:0,vy:0,vz:0,speed:0,onGround:true});Object.assign(w.a.cam,this.cam||{});}
    this.cam=null;this.clearInput();return true;
  }
  mount(){
    const panel=document.createElement('section');panel.className='za-tv';panel.hidden=true;panel.setAttribute('data-ui-allow','');panel.setAttribute('aria-label','Television controls');
    panel.innerHTML=`<style>${css}</style><strong class="zt-name"></strong><p class="zt-credit"></p><p class="zt-status" role="status">Ready</p><footer><button data-tv="prev" aria-label="Previous channel">←</button><button data-tv="play">Play</button><button data-tv="next" aria-label="Next channel">→</button><button data-tv="focus" aria-pressed="false">TV view · C</button><button data-tv="off">Power off</button><button data-tv="stand">Stand · F</button></footer><div class="zt-vol" role="group" aria-label="Television volume"><span>Volume</span><button data-tv="vol:low" aria-pressed="false">Low</button><button data-tv="vol:medium" aria-pressed="true">Medium</button><button data-tv="vol:loud" aria-pressed="false">Loud</button><button data-tv="mute" aria-pressed="false">Mute</button></div><details class="zt-providers"><summary>South African TV · official sites</summary><p>Open provider in a new tab. Separate from in-world channels; availability and access terms vary.</p>${SA_TV_PROVIDERS.map(([name,info,url])=>`<p><a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a><br>${info}</p>`).join('')}</details>`;
    panel.addEventListener('pointerdown',e=>e.stopPropagation());panel.addEventListener('click',e=>{const b=e.target.closest('button[data-tv]');if(!b)return;e.stopPropagation();this.clearInput();const k=b.dataset.tv;if(k==='prev'||k==='next')this.cycle(k==='next'?1:-1);else if(k==='play')this.playPause();else if(k==='focus')this.toggleFocus();else if(k.startsWith('vol:'))this.setVolume(k.slice(4));else if(k==='mute')this.toggleMute();else if(k==='off')this.powerOff();else if(k==='stand')this.stand();});
    this.shell.el.append(panel);this.panel=panel;
  }
  watch(){
    if(!this.seated||!this.w.home||!this.shell.el)return false;
    if(this.powered){this.panel.hidden=false;if(this.video?.paused)this.play();return true;}
    if(!this.panel)this.mount();
    const material=this.w.home.tvMaterial||this.w.home.tvScreen?.material;if(!material)return false;
    this.material=material;this.orig={map:material.map,color:material.color.clone()};
    const v=document.createElement('video');v.crossOrigin='anonymous';v.preload='none';v.playsInline=true;v.loop=true;v.volume=TV_VOLUME_LEVELS[this.volumeLevel];v.muted=this.localMuted||this.w.a.fx?.sound===false;
    v.addEventListener('loadeddata',()=>{if(this.video!==v||!this.powered||!this.material)return;if(!this.texture){this.texture=new THREE.VideoTexture(v);this.texture.colorSpace=THREE.SRGBColorSpace;}
      const screen=this.w.home?.tvScreen;
      if(screen){if(!this.videoSurface){this.videoSurface=new THREE.Mesh(screen.geometry,new THREE.MeshBasicMaterial({map:this.texture,color:0xffffff,toneMapped:false}));this.videoSurface.position.z=.005;screen.add(this.videoSurface);}else{this.videoSurface.material.map=this.texture;this.videoSurface.material.needsUpdate=true;}const g=screen.geometry.parameters||{},[x,y]=videoFit(v.videoWidth,v.videoHeight,g.width,g.height);this.videoSurface.scale.set(x,y,1);this.videoSurface.visible=true;}
      else {this.material.map=this.texture;this.material.color.set(0xffffff);this.material.needsUpdate=true;}});
    v.addEventListener('playing',()=>{if(this.video===v)this.note('Playing · ←/→ channel · F stand');});
    v.addEventListener('waiting',()=>{if(this.video===v)this.note('Buffering…');});
    v.addEventListener('pause',()=>{if(this.video===v)this.note('Paused · press Play');});
    v.addEventListener('error',()=>{if(this.video===v){this.blank();this.note('Video unavailable. Try another channel or Power off.');}});
    this.video=v;this.powered=true;this.panel.hidden=false;this.refreshControls();this.loadChannel();return true;
  }
  blank(){if(this.videoSurface)this.videoSurface.visible=false;if(this.material&&this.orig){this.material.map=this.orig.map;this.material.color.copy(this.orig.color);this.material.needsUpdate=true;}}
  note(s){if(this.panel)this.panel.querySelector('.zt-status').textContent=s;}
  loadChannel(){
    if(!this.powered||!this.video)return false;
    const [title,credit,url,source,license]=TV_CHANNELS[this.index],v=this.video;this.blank();
    // Three.VideoTexture dimensions cannot be changed after first upload.
    // Recreate the texture for every source rather than keeping old image size.
    if(this.videoSurface){this.videoSurface.material.map=null;this.videoSurface.material.needsUpdate=true;}
    this.texture?.dispose();this.texture=null;
    v.pause();v.src=url;
    this.panel.querySelector('.zt-name').textContent='CH '+(this.index+1)+' · '+title;
    const p=this.panel.querySelector('.zt-credit'),link=document.createElement('a');p.textContent=credit+' · ';link.href=source;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Source';p.append(link);
    if(license){const a=document.createElement('a');a.href=license;a.target='_blank';a.rel='noopener noreferrer';a.textContent=' · License';p.append(a);}
    this.note('Loading from Wikimedia…');this.play();return true;
  }
  play(){const v=this.video;if(!v)return;this.applyVolume();try{v.play()?.catch(()=>{if(this.video===v)this.note('Press Play to start or retry this video.');});}catch{this.note('Press Play to start or retry this video.');}}
  playPause(){if(this.video?.paused)this.play();else this.video?.pause();}
  cycle(d){if(!this.powered)return false;this.index=((this.index+d)%TV_CHANNELS.length+TV_CHANNELS.length)%TV_CHANNELS.length;return this.loadChannel();}
  powerOff(){
    this.setFocus(false);this.powered=false;const v=this.video;this.video=null;if(v){v.pause();v.removeAttribute('src');v.load();}
    this.blank();if(this.videoSurface){this.videoSurface.removeFromParent();this.videoSurface.material.dispose();this.videoSurface=null;}this.texture?.dispose();this.texture=null;this.material=null;this.orig=null;
    if(this.panel)this.panel.hidden=true;
  }
  tick(){
    const w=this.w;if(!w.home||!w.active||!w.ready||w.mode!=='play'){if(this.seated||this.powered)this.stand(false);return;}
    if(!this.powered||!this.video)return;
    this.applyVolume();const blocked=this.shell.paused||w.play.panel||w.a.ui.modalOpen?.()||w.a.map?.el?.classList.contains('on');
    this.panel.hidden=!!blocked;if(blocked&&!this.video.paused)this.video.pause();
    const b=this.panel.querySelector('[data-tv=play]');b.textContent=this.video.paused?'Play':'Pause';
  }
  key(e){
    if(!this.seated||this.shell.paused||this.w.play.panel||this.w.a.ui.modalOpen?.()||this.w.a.map?.el?.classList.contains('on'))return false;const k=e.key;
    if(k==='Escape'&&this.powered){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){if(this.focused)this.setFocus(false);else this.powerOff();}return true;}
    if(this.powered&&k.toLowerCase()==='c'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)this.toggleFocus();return true;}
    if(this.powered&&['ArrowLeft','ArrowRight'].includes(k)&&!e.ctrlKey&&!e.metaKey){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)this.cycle(k==='ArrowRight'?1:-1);return true;}
    if(e.target?.closest?.('.za-tv')&&['Enter',' '].includes(k)){e.stopImmediatePropagation();return true;}
    return false;
  }
}
