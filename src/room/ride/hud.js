// The words on screen while you skate. Quiet until something happens, then loud for as long as it matters.
const CSS=`
#ride{position:fixed;inset:0;z-index:5;pointer-events:none;color:#fff;font-family:var(--f-ui,Inter,sans-serif);display:none;--hot:#ff4a62;--gold:#ffc65a}
body[data-s=skate] #ride{display:block}body[data-s=skate] :is(#score,#combo,#bal,#run,#letters){display:none!important}
#ride .tl{position:absolute;left:max(18px,env(safe-area-inset-left));top:calc(14px + env(safe-area-inset-top));text-shadow:0 1px 10px #000a}
#ride .pts{font-size:34px;font-weight:750;letter-spacing:-.045em;line-height:1;font-variant-numeric:tabular-nums}#ride .sub{font-size:12px;font-weight:550;opacity:.8;margin-top:5px}
#ride .let{display:flex;gap:5px;margin-top:10px}#ride .let i{font-style:normal;font-size:12px;font-weight:800;width:21px;height:21px;border-radius:50%;display:grid;place-items:center;border:1px solid #ffffff4d;color:#ffffff66;transition:.3s}#ride .let i.on{background:var(--gold);border-color:var(--gold);color:#3a1c00;transform:scale(1.08)}
#ride .spd{position:absolute;right:max(18px,env(safe-area-inset-right));bottom:calc(20px + env(safe-area-inset-bottom));text-align:right;font-variant-numeric:tabular-nums;text-shadow:0 1px 8px #000a}#ride .spd b{font-size:30px;font-weight:700;letter-spacing:-.04em}#ride .spd span{font-size:12px;opacity:.75;margin-left:4px}#ride .spd small{display:block;font-size:12px;font-weight:600;opacity:.85}
#ride .sp{position:absolute;left:max(18px,env(safe-area-inset-left));bottom:calc(24px + env(safe-area-inset-bottom));width:min(210px,34vw)}#ride .sp em{display:block;height:5px;border-radius:3px;background:#ffffff26;overflow:hidden}#ride .sp em i{display:block;height:100%;width:100%;transform-origin:left;transform:scaleX(0);background:linear-gradient(90deg,var(--hot),var(--gold));transition:transform .25s}#ride .sp.full em i{animation:ridePulse .5s infinite alternate}#ride .sp span{font-size:11px;font-weight:600;opacity:.7;display:block;margin-bottom:5px}
@keyframes ridePulse{to{filter:brightness(1.6)}}
#ride .mid{position:absolute;left:50%;bottom:calc(17vh + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(760px,88vw);text-align:center}
#ride .now{font-size:clamp(24px,3.5vw,42px);font-weight:800;letter-spacing:-.045em;line-height:1.02;text-shadow:0 2px 18px #000b;min-height:1em}#ride .now.pop{animation:ridePop .32s cubic-bezier(.2,1.5,.4,1)}@keyframes ridePop{from{transform:scale(1.35);opacity:.2}}
#ride .line{font-size:14px;font-weight:560;opacity:.88;margin-top:7px;text-shadow:0 1px 8px #000c;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}#ride .mul{font-size:20px;font-weight:750;margin-top:6px;font-variant-numeric:tabular-nums;text-shadow:0 1px 8px #000c}#ride .mul b{color:var(--gold)}
#ride .mid.bank .mul{animation:rideBank .5s;font-size:30px}#ride .mid.bad .now{color:var(--hot)}@keyframes rideBank{from{transform:translateY(12px);opacity:0}}
#ride .bal{position:absolute;left:50%;top:44%;width:190px;height:60px;margin-left:-95px;opacity:0;transition:opacity .15s}#ride .bal.on{opacity:1}
#ride .gap{position:absolute;left:50%;top:18%;transform:translateX(-50%);font-size:13px;font-weight:700;padding:9px 18px;border-radius:99px;background:#fff;color:#111;opacity:0;transition:opacity .25s,transform .35s;white-space:nowrap}#ride .gap.on{opacity:1;transform:translate(-50%,6px)}
#ride .keys{position:absolute;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;flex-wrap:wrap;justify-content:center;gap:5px 14px;width:min(900px,66vw);font-size:12px;font-weight:520;opacity:.92;transition:opacity 1s;text-shadow:0 1px 6px #000}#ride .keys kbd{font:650 11px var(--f-ui,Inter);padding:2px 7px;margin-right:5px;border-radius:6px;background:#ffffffe8;color:#111}#ride .keys.off{opacity:0}
#rideTape{position:fixed;inset:0;z-index:6;pointer-events:none;display:none;color:#fff;font:700 clamp(15px,2.1vw,25px)/1.25 "VT323","Courier New",monospace;text-shadow:2px 2px 0 #000a}
#rideTape.on{display:block}#rideTape:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,#0000 0 2px,#0002 2px 3px);mix-blend-mode:multiply}#rideTape:after{content:"";position:absolute;left:0;right:0;height:13%;top:-20%;background:linear-gradient(#fff0,#ffffff14,#fff0);animation:rideTrack 5s linear infinite}@keyframes rideTrack{to{top:115%}}
#rideTape span{position:absolute}#rideTape .a{left:5%;top:6%}#rideTape .b{right:5%;top:6%;text-align:right}#rideTape .c{left:5%;bottom:7%}#rideTape .d{right:5%;bottom:7%;font-size:.7em;opacity:.9}#rideTape i{position:absolute;left:0;bottom:0;height:4px;width:100%;background:var(--gold,#ffc65a);transform-origin:left;transform:scaleX(0)}
body.ride-replay :is(#ride,#skateActions,#touch){visibility:hidden}
#rideCut{position:fixed;inset:0;z-index:7;pointer-events:none;opacity:0;background:repeating-linear-gradient(0deg,#e8ecff 0 2px,#5a6074 2px 5px,#0c0d14 5px 9px)}#rideCut.on{animation:rideCut .3s steps(5)}@keyframes rideCut{0%{opacity:.9;transform:translateY(-9%) scaleY(1.2)}40%{opacity:.55;transform:translateY(6%)}100%{opacity:0;transform:none}}
@media(max-width:700px){#ride .keys{display:none}#ride .pts{font-size:26px}#ride .spd{bottom:auto;top:70px}#ride .sp{bottom:auto;top:112px;width:110px}#ride .mid{bottom:36vh}}
@media(prefers-reduced-motion:reduce){#ride *,#rideTape:after,#rideCut.on{animation:none!important}}`;
const SPOT={park:'The table',free:'The floor',mega:'The drop'};
export function createRideHud({onReplay=()=>{}}={}){
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  const el=(id,html)=>{const d=document.createElement('div');d.id=id;d.innerHTML=html;document.body.appendChild(d);return d};
  const R=el('ride',`<div class="tl"><div class="pts">0</div><div class="sub"></div><div class="let" aria-label="Letters found">${'N0ISE'.split('').map(c=>`<i data-c="${c}">${c}</i>`).join('')}</div></div><div class="gap" role="status"></div><div class="bal"><svg viewBox="0 0 190 60" width="190" height="60" fill="none"><path d="M12 52A110 110 0 0 1 178 52" stroke="#fff" stroke-opacity=".28" stroke-width="7" stroke-linecap="round"/><path d="M68 25A110 110 0 0 1 122 25" stroke="#7dffa8" stroke-opacity=".85" stroke-width="7" stroke-linecap="round"/><g class="nd"><circle cx="95" cy="20" r="9" fill="#fff"/></g></svg></div><div class="mid"><div class="now"></div><div class="line"></div><div class="mul"></div></div><div class="sp"><span>Special</span><em><i></i></em></div><div class="spd"><b>0</b><span>km/h</span><small></small></div><div class="keys"></div>`),T=el('rideTape','<span class="a">PLAY ▶</span><span class="b">SP<br>0:00:00</span><span class="c"></span><span class="d">V or Esc to go back</span><i></i>'),X=el('rideCut','');
  const $=s=>R.querySelector(s),mid=$('.mid'),now=$('.now'),line=$('.line'),mul=$('.mul'),bal=$('.bal'),nd=$('.nd'),gap=$('.gap'),keys=$('.keys');let t0=0,tg=0,seen=0,fade=0,shown=0,goal=0,bankT=0;
  const name=n=>n.replace(/\b[a-z]/g,c=>c.toUpperCase()).replace(/\bBs\b/,'Backside').replace(/\bFs\b/,'Frontside');
  const call=(s,cls='')=>{now.textContent=s;now.classList.remove('pop');void now.offsetWidth;now.classList.add('pop');mid.className='mid '+cls;t0=1.7};void onReplay;
  const KEYS=[['W','Push'],['A D','Turn'],['Space','Hold, let go to pop'],['J + arrow','Flip'],['K + arrow','Grab'],['Q E','Spin'],['Shift','Manual'],['C','Pump'],['V','Replay'],['1 2 3','Spots']];
  return {
    open(mode,best,pad){shown=goal=0;$('.sub').textContent=SPOT[mode]+(best?' · best line '+best.toLocaleString():'');keys.innerHTML=(pad?[['A','Push'],['Right stick','Down, then flick up'],['Triggers','Grab, pump'],['LB RB','Spin'],['Y','Manual']]:KEYS).map(([k,v])=>`<span><kbd>${k}</kbd>${v}</span>`).join('');keys.classList.remove('off');fade=seen>6?3:14;now.textContent=line.textContent=mul.textContent='';call(SPOT[mode]);t0=1.4;bal.classList.remove('on')},
    letters(l){R.querySelectorAll('.let i').forEach(i=>i.classList.toggle('on',l.includes(i.dataset.c)))},
    event(k,a,b,c){
      if(k==='trick'){seen++;call(name(a));if(seen===6)fade=Math.min(fade,2)}
      else if(k==='combo'){if(a.mult>0){line.textContent=a.mult>1?name(a.text):'';mul.innerHTML=`${a.base.toLocaleString()} <b>× ${a.mult}</b>`;t0=Math.max(t0,1)}bal.classList.toggle('on',a.bal!=null);if(a.bal!=null)nd.setAttribute('transform',`rotate(${Math.max(-1,Math.min(1,a.bal))*43} 95 130)`)}
      else if(k==='bank'){goal+=b;mid.className='mid bank';now.textContent=c?'Best line':'';line.textContent=name(a);mul.innerHTML=`<b>+${b.toLocaleString()}</b>`;t0=c?2.4:1.5}
      else if(k==='bail'){line.textContent='';mul.textContent='';call(name(a),'bad');t0=1.6;bal.classList.remove('on')}
      else if(k==='rise'){this.cut();now.textContent='';t0=0}
      else if(k==='grind'){call(name(a));t0=3}
      else if(k==='hot'){gap.textContent='Special · double points';gap.classList.add('on');tg=2.4}
      else if(k==='gap'){gap.textContent=name(a.toLowerCase());gap.classList.add('on');tg=2.2}
      else if(k==='letter'){gap.textContent=b===5?'N 0 I S E · all five':a+' · '+b+' of 5';gap.classList.add('on');tg=2.2}},
    cut(){X.classList.remove('on');void X.offsetWidth;X.classList.add('on')},
    replay(on,clip=''){document.body.classList.toggle('ride-replay',on);T.classList.toggle('on',on);if(on)T.querySelector('.c').innerHTML=clip;this.cut()},
    tape(k,t,slow){T.querySelector('i').style.transform=`scaleX(${k})`;const f=Math.max(0,t);T.querySelector('.b').innerHTML=(slow<.7?'SLOW':'SP')+`<br>0:00:${String(f|0).padStart(2,'0')}:${String(f*25%25|0).padStart(2,'0')}`},
    tick(dt,s){if(t0>0&&(t0-=dt)<=0){now.textContent=line.textContent=mul.textContent='';mid.className='mid'}if(tg>0&&(tg-=dt)<=0)gap.classList.remove('on');if(fade>0&&(fade-=dt)<=0)keys.classList.add('off');
      if(shown!==goal){shown=goal-shown<4?goal:shown+(goal-shown)*Math.min(1,dt*8);$('.pts').textContent=Math.round(shown).toLocaleString()}
      const v=Math.round(s.speed*3.6),b=$('.spd b');if(b.textContent!=v)b.textContent=v;const w=s.P.grind?'Grinding':s.P.manual?'Manual':s.P.air?Math.max(0,s.P.high-s.P.air0).toFixed(1)+' m up':s.P.fakie?'Fakie':'';const m=$('.spd small');if(m.textContent!==w)m.textContent=w;$('.sp i').style.transform=`scaleX(${s.special})`;$('.sp').classList.toggle('full',s.sim.st.hot>0);void bankT}};
}
