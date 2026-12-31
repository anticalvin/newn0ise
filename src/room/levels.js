// What every lamp in the room is doing right now, and the order they come on in when you walk through the door. Pure numbers: tools/room-levels-test.mjs
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
/* seconds after the door opens. Tubes stutter, filaments swell, screens snap */
export const ARRIVE={screen:.35,tv:.75,rail:1.05,lamp:1.45,boards:1.8,neon:2.1,lava:2.3,fairy:2.55,park:2.9,sky:0,sun:0,ceiling:0};
export const ARRIVE_END=4.6;
export function gate(id,t){
  if(t==null||!ARRIVE[id])return 1;const u=t-ARRIVE[id];if(u<=0)return 0;
  if(id==='neon'){if(u>.9)return 1;const s=[.06,.10,.17,.21,.38,.46,.5,.62];let on=false;for(const k of s)if(u>k)on=!on;return on?.35+.65*sm(0,.9,u):.03}
  if(id==='screen'||id==='tv')return sm(0,.12,u)*(1+.5*Math.exp(-u*7));
  return sm(0,id==='lamp'?.4:.7,u);
}
/* {id:[colour,level]} for the mixer */
export function levels({day,dusk=0,lamp,ceiling,park,fairy,neon=true,shelf=true,screen=true,tv=false,tvLive=false,blinds=1,sun=[0xfff1d8,0],lava=0xff5a3a,flicker=0,party=null}){
  const night=1-day,open=.08+.92*clamp(blinds);
  return {sky:[dusk>.35?0xffb48c:day>.4?0xcfe2ff:0x6f86c8,(day*210+dusk*26*night+night*13)*open],sun:[sun[0],sun[1]*7*open],
    lamp:[0xffb066,lamp?13:0],ceiling:[0xffd6a0,ceiling?13:0],park:[0xfff0dc,park?1.5:0],rail:[0xffb673,130],boards:[0xffd2a0,shelf?300:0],
    neon:[party??0xff3a5c,neon?230:0],screen:[0x9dbcff,screen?34+flicker*1.6:0],tv:[0x9fc0ff,tv?9+flicker*2:tvLive?2.6:0],fairy:[0xffc48a,fairy?.12:0],lava:[lava,34]};
}
export const exposure=({day,quality})=>(1.85-1.05*day)*(quality==='high'?1:1.05);
