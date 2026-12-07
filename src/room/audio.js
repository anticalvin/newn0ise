// Room sound: layered ambience (room tone, city through the window, passing cars, birds by day, crickets at night,
// the clock, CRT whine) and the boombox: live internet radio, talk, any stream or podcast link, an offline
// generative lo-fi station, and the secret tape.
export const STATIONS=[
  {id:'nfm',name:'n0ise FM',sub:'lo-fi, made live in your browser',gen:'lofi'},
  {id:'gs',name:'Groove Salad',sub:'SomaFM · downtempo',url:'https://ice1.somafm.com/groovesalad-128-mp3'},
  {id:'lush',name:'Lush',sub:'SomaFM · vocals, chill',url:'https://ice1.somafm.com/lush-128-mp3'},
  {id:'fluid',name:'Fluid',sub:'SomaFM · instrumental hip-hop',url:'https://ice1.somafm.com/fluid-128-mp3'},
  {id:'vw',name:'Vaporwaves',sub:'SomaFM',url:'https://ice1.somafm.com/vaporwaves-128-mp3'},
  {id:'dz',name:'Drone Zone',sub:'SomaFM · ambient',url:'https://ice1.somafm.com/dronezone-128-mp3'},
  {id:'dc',name:'DEF CON Radio',sub:'SomaFM · music for hacking',url:'https://ice1.somafm.com/defcon-128-mp3'},
  {id:'nts',name:'NTS 1',sub:'live radio, London',url:'https://stream-relay-geo.ntslive.net/stream'},
  {id:'ws',name:'World Service',sub:'BBC · news and talk',url:'https://stream.live.vc.bbcmedia.co.uk/bbc_world_service'}];
export function createAudio(){
  let ctx=null,master=null,bus=null,muted=false,inited=false;const L={};let el=null,gen=null,cur=null,vol=.7,onState=()=>{};
  const noiseBuf=(type)=>{const len=ctx.sampleRate*3,b=ctx.createBuffer(2,len,ctx.sampleRate);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let l=0,b0=0,b1=0,b2=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;
    if(type==='brown'){l=(l+.02*w)/1.02;d[i]=l*3.5}else if(type==='pink'){b0=.99765*b0+w*.099;b1=.963*b1+w*.2965;b2=.57*b2+w*1.0526;d[i]=(b0+b1+b2+w*.1848)*.18}else d[i]=w}}return b};
  const loop=(buf,f,type='lowpass',q=.7,g=0)=>{const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;s.loopStart=Math.random();const fl=ctx.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const gn=ctx.createGain();gn.gain.value=g;s.connect(fl).connect(gn).connect(bus);s.start();return {g:gn,f:fl}};
  function init(c,m){if(inited)return;inited=true;ctx=c;master=m;bus=ctx.createGain();bus.gain.value=1;bus.connect(master);
    const br=noiseBuf('brown'),pk=noiseBuf('pink');L.pink=pk;L.brown=br;
    L.room=loop(br,180,'lowpass',.7,.05);
    L.city=loop(pk,500,'bandpass',.5,0);L.cityLow=loop(br,120,'lowpass',.7,0);
    L.rain=null;
    // CRT line-output whine (15.7 kHz) and mains hum
    const w=ctx.createOscillator();w.frequency.value=15734;L.whine=ctx.createGain();L.whine.gain.value=0;w.connect(L.whine).connect(bus);w.start();
    setTimeout(sched,2000)}
  // one-shots
  const env=(node,t,a,peak,d)=>{node.gain.setValueAtTime(0,t);node.gain.linearRampToValueAtTime(peak,t+a);node.gain.exponentialRampToValueAtTime(.0001,t+a+d)};
  function car(){const t=ctx.currentTime,s=ctx.createBufferSource();s.buffer=L.pink;const f=ctx.createBiquadFilter();f.type='bandpass';f.Q.value=.9;const g=ctx.createGain(),p=ctx.createStereoPanner();
    const dur=3+Math.random()*3,dir=Math.random()<.5?-1:1;f.frequency.setValueAtTime(260,t);f.frequency.linearRampToValueAtTime(520,t+dur*.5);f.frequency.linearRampToValueAtTime(220,t+dur);
    p.pan.setValueAtTime(-.8*dir,t);p.pan.linearRampToValueAtTime(.8*dir,t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16*S.out,t+dur*.5);g.gain.linearRampToValueAtTime(0,t+dur);
    s.connect(f).connect(g).connect(p).connect(bus);s.start(t);s.stop(t+dur+.1)}
  function bird(){const t=ctx.currentTime,n=2+(Math.random()*5|0),base=2400+Math.random()*1800,p=ctx.createStereoPanner();p.pan.value=Math.random()*1.6-.8;p.connect(bus);
    for(let i=0;i<n;i++){const o=ctx.createOscillator(),g=ctx.createGain(),st=t+i*(.11+Math.random()*.08);o.frequency.setValueAtTime(base,st);o.frequency.exponentialRampToValueAtTime(base*(1.3+Math.random()*.6),st+.06);o.frequency.exponentialRampToValueAtTime(base*.9,st+.1);
      env(g,st,.01,.025*S.out,.1);o.connect(g).connect(p);o.start(st);o.stop(st+.15)}}
  function cricket(){const t=ctx.currentTime,o=ctx.createOscillator(),am=ctx.createOscillator(),ag=ctx.createGain(),g=ctx.createGain(),p=ctx.createStereoPanner();p.pan.value=Math.random()*1.4-.7;
    o.frequency.value=4300+Math.random()*500;am.frequency.value=28+Math.random()*10;ag.gain.value=.5;am.connect(ag.gain);
    const dur=.25+Math.random()*.35;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.012*S.out,t+.03);g.gain.setValueAtTime(.012*S.out,t+dur);g.gain.linearRampToValueAtTime(0,t+dur+.05);
    o.connect(ag).connect(g).connect(p).connect(bus);o.start(t);am.start(t);o.stop(t+dur+.1);am.stop(t+dur+.1)}
  function tick(){const t=ctx.currentTime,s=ctx.createBufferSource();s.buffer=L.pink;const f=ctx.createBiquadFilter();f.type='highpass';f.frequency.value=3000;const g=ctx.createGain();env(g,t,.001,.03,.02);s.connect(f).connect(g).connect(bus);s.start(t);s.stop(t+.05)}
  const S={day:0,out:.3,blinds:1,power:false};
  let tickT=0;
  function sched(){if(!ctx)return;setTimeout(sched,250);if(muted)return;
    if(Math.random()<.018*(.4+S.day))car();
    if(S.day>.4&&Math.random()<.03*S.day)bird();
    if(S.day<.4&&Math.random()<.12*(1-S.day))cricket();
    tickT++;if(tickT%4===0)tick()}
  function update(o){Object.assign(S,o);if(!ctx)return;const t=ctx.currentTime;
    // outside is louder when the blinds are up and by day; the window glass muffles it
    S.out=(.35+.65*S.blinds)*(.45+.55*S.day);
    L.city.g.gain.setTargetAtTime(.05*S.out,t,.5);L.cityLow.g.gain.setTargetAtTime(.06*S.out,t,.5);
    L.whine.gain.setTargetAtTime(S.power?.0035:0,t,.2)}
  /* ---------- the boombox ---------- */
  function stop(){if(el){el.pause();el.removeAttribute('src');el.load();el=null}if(gen){gen.stop();gen=null}cur=null;onState(null)}
  function play(st){initGuard();stop();cur=st;
    if(st.gen){gen=lofi(ctx,bus,vol,st.gen==='tape'?1:st.v||0);onState(st);return}
    el=new Audio();el.preload='none';el.src=st.url;el.volume=muted?0:vol;el.play().then(()=>onState(st,'playing')).catch(()=>onState(st,'error'));
    el.onerror=()=>onState(st,'error');el.onwaiting=()=>onState(st,'buffering');el.onplaying=()=>onState(st,'playing');onState(st,'buffering')}
  function initGuard(){}
  function setVol(v){vol=v;if(el)el.volume=muted?0:v;if(gen)gen.vol(v)}
  function setMuted(m){muted=m;if(el)el.volume=m?0:vol;if(master)master.gain.setTargetAtTime(m?0:.6,ctx.currentTime,.05)}
  return {init,update,play,stop,setVol,setMuted,get current(){return cur},set onState(f){onState=f},get level(){return gen?gen.level():el&&!el.paused?.5+.5*Math.random():0}};
}
// a small generative lo-fi track: dusty drums, a jazzy chord loop on an electric-piano-ish voice, bass, vinyl crackle
function lofi(ctx,out,vol,secret){
  const g=ctx.createGain();g.gain.value=vol*.9;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=secret===1||secret===5?2400:3800;g.connect(lp).connect(out);
  const comp=ctx.createDynamicsCompressor();comp.connect(g);
  const V=[{bpm:74,p:[[62,65,69,72],[67,71,74,77],[60,64,67,71],[57,60,64,67]]},{bpm:84,p:[[57,60,64,67],[53,57,60,64],[55,59,62,65],[52,55,59,62]]},
    {bpm:78,p:[[60,64,67,71],[57,60,64,67],[62,65,69,72],[55,59,62,65]]},{bpm:68,p:[[64,67,71,74],[60,64,67,71],[57,60,64,67],[59,62,66,69]]},{bpm:90,p:[[55,58,62,65],[53,57,60,63],[51,55,58,62],[50,53,57,60]]},{bpm:62,p:[[49,52,56,59],[54,57,61,64],[47,51,54,57],[52,56,59,63]]}][secret|0]||{bpm:74,p:[]};
  const bpm=V.bpm,beat=60/bpm,six=beat/4;let next=ctx.currentTime+.1,step=0,stopped=false,level=0;
  const prog=V.p;
  const hz=m=>440*Math.pow(2,(m-69)/12);
  const nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);{const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const crackle=ctx.createBufferSource();{const b=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()<.0009?(Math.random()-.5)*.8:(Math.random()-.5)*.01;crackle.buffer=b;crackle.loop=true;const cg=ctx.createGain();cg.gain.value=.35;crackle.connect(cg).connect(g);crackle.start()}
  const kick=t=>{const o=ctx.createOscillator(),e=ctx.createGain();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(42,t+.12);e.gain.setValueAtTime(.9,t);e.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(e).connect(comp);o.start(t);o.stop(t+.32);level=1};
  const snare=t=>{const s=ctx.createBufferSource();s.buffer=nb;const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=1800;f.Q.value=.6;const e=ctx.createGain();e.gain.setValueAtTime(.45,t);e.gain.exponentialRampToValueAtTime(.001,t+.18);s.connect(f).connect(e).connect(comp);s.start(t);s.stop(t+.2)};
  const hat=(t,v)=>{const s=ctx.createBufferSource();s.buffer=nb;const f=ctx.createBiquadFilter();f.type='highpass';f.frequency.value=7000;const e=ctx.createGain();e.gain.setValueAtTime(v,t);e.gain.exponentialRampToValueAtTime(.001,t+.05);s.connect(f).connect(e).connect(comp);s.start(t);s.stop(t+.06)};
  const keys=(t,notes,d)=>notes.forEach((m,i)=>{const o=ctx.createOscillator(),o2=ctx.createOscillator(),e=ctx.createGain();o.type='sine';o2.type='triangle';o.frequency.value=hz(m);o2.frequency.value=hz(m)*2.001;
    const tt=t+i*.012;e.gain.setValueAtTime(0,tt);e.gain.linearRampToValueAtTime(.07,tt+.015);e.gain.exponentialRampToValueAtTime(.02,tt+.5);e.gain.exponentialRampToValueAtTime(.001,tt+d);
    const e2=ctx.createGain();e2.gain.value=.25;o.connect(e);o2.connect(e2).connect(e);e.connect(comp);o.start(tt);o2.start(tt);o.stop(tt+d+.05);o2.stop(tt+d+.05)});
  const bass=(t,m,d)=>{const o=ctx.createOscillator(),e=ctx.createGain();o.type='sine';o.frequency.value=hz(m-24);e.gain.setValueAtTime(.35,t);e.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(e).connect(comp);o.start(t);o.stop(t+d+.05)};
  const swing=i=>i%2?six*.18:0;
  function run(){if(stopped)return;while(next<ctx.currentTime+.25){const i=step%16,bar=Math.floor(step/16)%4,t=next+swing(i);
      if(i===0||i===10||(i===7&&Math.random()<.4))kick(t);if(i===4||i===12)snare(t+.01);if(i%2===0)hat(t,i%4?.08:.14);else if(Math.random()<.3)hat(t,.04);
      if(i===0)keys(t,prog[bar],beat*3.6);if(i===8&&Math.random()<.6)keys(t,prog[bar].slice(1).map(m=>m+12),beat*1.5);
      if(i===0)bass(t,prog[bar][0],beat*1.8);if(i===10)bass(t,prog[bar][0]+(Math.random()<.5?7:0),beat*1.2);
      next+=six;step++}level*=.9;setTimeout(run,50)}
  run();
  return {stop(){stopped=true;g.gain.setTargetAtTime(0,ctx.currentTime,.1);setTimeout(()=>{try{crackle.stop()}catch(e){}g.disconnect()},600)},vol(v){g.gain.setTargetAtTime(v*.9,ctx.currentTime,.05)},level(){return level}};
}
