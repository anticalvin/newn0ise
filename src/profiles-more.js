/* More hardware profiles. Each entry is [id, name, params, group]; the group sorts the Profiles grid and Studio's Hardware list.
   Two sources:
   - Displays: new standalone sets, written against the CRT Lab controls (see CT in engine.js).
   - Conditions: every original profile in a few states (mint, worn, off-air, overdriven...), made by nudging its own values,
     so a variation always keeps the character of the set it came from. Values are clamped to each control's range. */

const DISPLAYS=[
  ['plasma06','Plasma TV 2006',{lines:576,lbw:5,cbw:5,ycs:100,mask:'1',mstr:25,mpitch:2,curv:0,corner:2,scan:0,beam:5,bloom:30,hal:20,refl:45,glare:35,ar:20,vig:10,csat:125,ccon:115,bez:4,bsh:40,crush:15,band:10}],
  ['lcd2009','Office LCD 2009',{lines:576,lbw:4,cbw:4,ycs:100,mask:'1',mstr:20,mpitch:2,msoft:10,curv:0,corner:0,scan:0,beam:0,spot:5,bloom:8,hal:0,vig:18,temp:-30,blkl:12,ccon:85,refl:15,ar:70,bez:6,bsh:30}],
  ['eink','E-ink reader',{pal:'paper',method:'b4',px:2,lines:576,cbw:0,csat:0,mask:'0',mstr:0,curv:0,corner:3,scan:0,bloom:0,hal:0,vig:6,ghost:8,gdel:4,fblend:35,after:0,blkl:10,ccon:80,micro:35,refl:5,bez:10,bsh:25}],
  ['jumbotron','Stadium screen',{lines:200,px:5,method:'off',mask:'2',mstr:85,mpitch:6,mgap:60,msoft:20,curv:0,corner:0,scan:0,bloom:55,brad:70,hal:45,csat:140,glare:40,room:10,vig:15}],
  ['ledwall','LED wall',{lines:160,mask:'2',mstr:95,mpitch:8,mgap:75,msoft:5,curv:0,corner:0,scan:0,bloom:60,brad:60,hal:40,csat:150,ccon:120,vig:5,refl:5,room:5}],
  ['projector','Slide projector',{lines:576,lbw:20,cbw:15,mask:'0',mstr:0,curv:0,corner:2,scan:0,spot:40,efoc:65,bloom:45,hal:35,vig:70,blkl:20,ccon:85,temp:35,dust:45,scr:20,micro:30,fblend:10}],
  ['dlp','Home cinema projector',{lines:576,lbw:10,cbw:10,mask:'0',mstr:0,curv:0,corner:0,scan:0,spot:20,efoc:30,bloom:25,hal:15,vig:30,blkl:18,rgbs:4,micro:20,room:15}],
  ['hospital','Patient monitor',{phos:'1',pal:'mono',method:'off',edge:55,lines:480,cbw:0,csat:0,mask:'0',mstr:0,scan:15,bloom:70,brad:45,hal:30,dr:180,dg:180,db:180,after:60,scope:70,wfreq:9,wspd:55,curv:10,corner:20,vig:35,ton:true,txt:'HR 72   SpO2 98\nNIBP 118/76',tsz:5,ty:8,tcur:false}],
  ['airport','Departures board',{pal:'amber',method:'thr',px:4,lines:240,cbw:0,mask:'2',mstr:60,mpitch:4,mgap:50,curv:0,corner:4,scan:20,bloom:50,hal:30,vig:20,ton:true,txt:'DEPARTURES\nLIS 14:05 BOARDING\nCPT 14:20 ON TIME',tsz:6,ty:10,tcur:false}],
  ['atm','Cash machine screen',{phos:'1',pal:'phosphor',method:'thr',px:3,lines:240,cbw:0,csat:0,mask:'0',scan:45,bloom:45,hal:25,curv:15,corner:20,vig:40,refl:45,glare:40,smud:55,dust:20,ton:true,txt:'PLEASE INSERT CARD\n> ',tsz:7,ty:30,tcur:true}],
  ['arcadevec','Vector cabinet colour',{method:'off',edge:100,lines:480,mask:'0',mstr:0,scan:0,beam:10,bloom:90,brad:65,hal:45,dr:350,dg:350,db:350,after:80,curv:25,corner:25,csat:160,bright:15,contrast:35}],
  ['pocketlcd','Pocket TV LCD',{lines:144,px:3,method:'b4',lbw:40,cbw:60,mask:'2',mstr:40,mpitch:2,mgap:40,curv:0,corner:8,scan:0,bloom:5,vig:30,fblend:55,ghost:15,blkl:25,ccon:70,snr:25,coh:45,bez:9,bsh:60,refl:20}],
  ['calc','Calculator display',{pal:'gameboy',method:'thr',px:6,lines:120,cbw:0,csat:0,mask:'2',mstr:30,mgap:55,curv:0,corner:6,scan:0,bloom:0,vig:12,fblend:20,blkl:30,micro:40,bez:10,bsh:55}],
  ['microfiche','Microfiche reader',{phos:'3',pal:'mono',lines:480,lbw:35,cbw:0,csat:0,mask:'0',curv:0,corner:10,scan:0,spot:50,efoc:55,bloom:35,hal:20,vig:65,dust:55,scr:35,micro:40,contrast:30,invert:true}],
  ['satfeed','Satellite feed',{lines:480,lbw:15,cbw:25,crush:45,gblock:20,drag:15,band:12,snr:8,jit:5,rgbs:6,mask:'0',mstr:0,curv:0,corner:0,scan:10,vig:15,ton:true,txt:'LIVE  SAT 4B\n{t}',tsz:5,ty:7,tcur:false}],
  ['webcam05','Webcam 2005',{lines:240,px:2,lbw:30,cbw:40,crush:55,gblock:12,band:25,snr:35,coh:55,temp:-25,csat:80,blkl:15,mask:'0',mstr:0,curv:0,corner:0,scan:0,vig:50,sharp:3}],
  ['phone2003','Camera phone 2003',{lines:144,px:3,lbw:40,cbw:55,crush:65,band:35,snr:45,coh:60,temp:25,csat:70,blkl:20,mask:'0',mstr:0,curv:0,corner:0,scan:0,vig:55,sharp:5,depth:5}],
  ['streamlag','Laggy stream',{lines:480,crush:70,gblock:35,drag:40,band:20,sline:20,tear:10,rgbs:5,mask:'0',mstr:0,curv:0,corner:0,scan:0,vig:10,grate:60}],
  ['tvwall','TV showroom wall',{lines:240,lbw:30,cbw:45,mask:'3',mstr:60,curv:35,corner:35,scan:50,bloom:45,hal:30,refl:40,glare:45,room:60,csat:130,bez:7,bsh:70}],
  ['bunker','Bunker command console',{phos:'1',pal:'phosphor',method:'b8',px:2,lines:300,cbw:0,csat:0,mask:'1',mstr:45,scan:60,bloom:60,hal:35,after:70,burn:45,curv:30,corner:30,vig:55,aging:55,ton:true,txt:'DEFCON 5\n> STATUS NOMINAL\n> ',tsz:6,ty:12,tcur:true}],
  ['subway','Subway info screen',{lines:360,lbw:15,cbw:20,mask:'1',mstr:30,curv:0,corner:3,scan:15,bloom:25,vig:25,glare:55,refl:50,room:55,smud:40,scr:25,dust:30,crush:25}],
  ['kiosk','Museum kiosk',{lines:480,lbw:8,cbw:8,mask:'1',mstr:35,curv:5,corner:10,scan:20,bloom:25,vig:30,smud:65,refl:35,glare:30,temp:15,aging:30,bez:8,bsh:45}],
  ['sonar','Sonar display',{phos:'1',pal:'phosphor',method:'off',edge:65,lines:480,cbw:0,csat:0,mask:'0',scan:15,bloom:85,brad:55,hal:40,after:94,dr:600,dg:600,db:600,fbg:65,fbz:1,fbr:-3,curv:15,corner:100,vig:70,snr:10,coh:40,scope:40}],
  ['weather','Weather radar',{pal:'custom',custom:['#020b04','#0a5a1e','#e8d11a','#e23a12','#ff4fd8'],method:'off',lines:300,mask:'0',scan:10,bloom:35,hal:25,vig:30,curv:0,corner:8,blur:2,band:35,ton:true,txt:'DOPPLER  {t}',tsz:5,ty:7,tcur:false}],
  ['xray','X-ray light box',{phos:'3',pal:'mono',invert:true,lines:576,cbw:0,csat:0,mask:'0',curv:0,corner:2,scan:0,bloom:60,brad:70,hal:50,vig:40,contrast:35,temp:-40,micro:25,dust:20}],
  ['ultrasound','Ultrasound',{pal:'mono',method:'off',lines:300,lbw:60,cbw:0,csat:0,snr:55,coh:75,mask:'0',scan:0,bloom:30,hal:15,vig:90,corner:100,curv:0,contrast:30,blur:2,ton:true,txt:'GA 20W3D\nFR 18',tsz:5,ty:7,tcur:false}],
  ['sega16','16-bit console RF',{lines:224,px:3,method:'b4',lbw:40,cbw:65,ycs:25,cper:3,ring:45,snr:18,coh:45,ghost:10,mask:'2',mstr:45,curv:30,corner:30,scan:55,bloom:35,depth:5}],
  ['pcengine','Composite handheld console',{lines:240,px:2,lbw:30,cbw:50,ycs:35,ring:30,mask:'3',mstr:55,curv:30,corner:30,scan:60,bloom:40,csat:130}],
  ['amiga','Home computer monitor 1985',{lines:256,lbw:15,cbw:20,ycs:80,mask:'2',mstr:55,mpitch:3,curv:25,corner:25,scan:55,beam:35,bloom:35,hal:25,csat:115,bez:5,bsh:50}],
  ['pvm','Broadcast PVM',{lines:480,lbw:3,cbw:3,ycs:100,mask:'1',mstr:70,mpitch:2.5,curv:8,corner:12,scan:75,beam:25,spot:8,efoc:8,bloom:20,hal:10,ar:85,vig:12,bez:4}],
  ['trinitron','Aperture grille TV',{lines:480,lbw:10,cbw:20,mask:'1',mstr:65,mpitch:3,curv:12,corner:20,scan:50,beam:35,bloom:35,hal:20,ar:60,csat:115,bez:5,bsh:50}],
  ['baby','Baby monitor',{phos:'3',pal:'mono',lines:200,lbw:55,cbw:0,csat:0,snr:45,coh:65,jit:20,drift:10,hsw:10,mask:'0',scan:20,bloom:55,hal:35,vig:65,curv:20,corner:30,temp:-25,ton:true,txt:'NIGHT MODE  {t}',tsz:5,ty:7,tcur:false}],
  ['drone','Drone downlink',{lines:480,lbw:15,cbw:25,crush:35,gblock:25,drag:20,tear:12,snr:15,coh:40,burst:15,mask:'0',curv:0,corner:0,scan:0,vig:30,ton:true,txt:'ALT 120M  BAT 64%\nREC {t}',tsz:5,ty:7,tcur:false}],
  ['bodycam','Body camera',{lines:480,lbw:20,cbw:25,crush:30,snr:20,coh:40,jit:12,temp:-20,csat:75,mask:'0',curv:-20,corner:0,scan:0,vig:45,sharp:3,ton:true,txt:'UNIT 07  {t}',tsz:5,ty:92,tcur:false}],
  ['spacelink','Deep space downlink',{pal:'mono',lines:300,lbw:45,cbw:0,csat:0,snr:55,coh:65,snow:20,drop:35,sline:25,band:20,mask:'0',scan:25,bloom:45,hal:30,vig:50,curv:5,corner:10,contrast:35}],
  ['newsroom','Newsroom monitor',{lines:480,lbw:8,cbw:12,mask:'1',mstr:40,curv:10,corner:15,scan:35,bloom:25,vig:25,refl:35,glare:30,room:45,ton:true,txt:'LIVE  CAM 1\n{t}',tsz:5,ty:7,tcur:false}],
  ['karaoke','Karaoke TV',{lines:240,lbw:30,cbw:55,ycs:30,mask:'2',mstr:50,curv:30,corner:30,scan:45,bloom:55,hal:40,csat:155,temp:-15,refl:35,glare:35,room:55,ghost:8}],
  ['pachinko','Pachinko parlour screen',{lines:240,mask:'3',mstr:65,curv:20,corner:25,scan:50,bloom:75,brad:65,hal:55,csat:175,ccon:125,glare:45,room:40,band:8}],
  ['aquarium','Aquarium screensaver',{lines:480,lbw:25,cbw:35,mask:'2',mstr:40,curv:25,corner:25,scan:35,bloom:45,hal:30,temp:-55,csat:120,wamp:12,wfreq:3,wspd:15,waxis:'2',vig:35}],
  ['lightbox','Light box',{lines:576,mask:'0',mstr:0,curv:0,corner:0,scan:0,bloom:55,brad:80,hal:45,diff:45,vig:20,csat:110,micro:30}]
];

/* condition: suffix, short description, how to change a profile's values */
const CONDITIONS=[
  ['mint','Mint',v=>({snr:v.snr*.25,coh:v.coh*.5,jit:v.jit*.3,drift:v.drift*.2,trk:v.trk*.2,aging:v.aging*.15,dust:0,scr:0,smud:0,burn:v.burn*.3,convs:v.convs*.2,conve:v.conve*.2,cdrift:0})],
  ['worn','Worn',v=>({aging:v.aging+45,dust:v.dust+35,scr:v.scr+25,smud:v.smud+30,burn:v.burn+30,cdrift:v.cdrift+35,convs:v.convs+25,conve:v.conve+30,blkl:v.blkl+6})],
  ['offair','Off-air',v=>({snr:v.snr+30,coh:v.coh+30,snow:v.snow+25,ghost:v.ghost+25,gdel:30,jit:v.jit+12,lbw:v.lbw+15,cbw:v.cbw+20,weather:v.weather+40})],
  ['overdrive','Overdriven',v=>({clip:v.clip+45,bloom:v.bloom+30,hal:v.hal+25,csat:v.csat*1.35,ccon:v.ccon*1.25,bloomb:v.bloomb+30,cbri:v.cbri+12})],
  ['soft','Soft focus',v=>({spot:v.spot+35,efoc:v.efoc+40,lbw:v.lbw+20,bloom:v.bloom+15,diff:v.diff+35,scan:v.scan*.6})],
  ['warm','Warm tube',v=>({temp:v.temp+45,gr:110,gb:88,hal:v.hal+15,ptamt:15})],
  ['cold','Cold tube',v=>({temp:v.temp-45,gb:112,gr:92,bloom:v.bloom+5})],
  ['tracking','Tracking lost',v=>({trk:v.trk+55,tjit:v.tjit+40,hsw:v.hsw+45,drop:v.drop+30,jit:v.jit+25,vhold:v.vhold+10,gen:v.gen+20})],
  ['burned','Burned in',v=>({burn:v.burn+65,after:v.after+20,aging:v.aging+30,sati:v.sati+30})],
  ['night','Night room',v=>({room:5,refl:v.refl*.4,glare:v.glare*.3,bloom:v.bloom+20,hal:v.hal+20,blkl:Math.max(0,v.blkl-3)})],
  ['sunlit','Sunlit room',v=>({room:v.room+50,refl:v.refl+35,glare:v.glare+45,blkl:v.blkl+12,ccon:v.ccon*.85})],
  ['dubbed','Fifth-generation dub',v=>({gen:v.gen+60,lbw:v.lbw+25,cbw:v.cbw+30,ring:v.ring+30,snr:v.snr+20,csat:v.csat*.8,phs:v.phs+8})],
  ['glitched','Failing board',v=>({rgbs:v.rgbs+30,tear:v.tear+25,gblock:v.gblock+20,sline:v.sline+25,ginv:v.ginv+10,grate:55,burst:v.burst+20})]
];

export function extendProfiles(PROFILES,CTL){
  const clampTo=(k,x)=>{const c=CTL[k];if(!c||c.t!=='r'||typeof x!=='number')return x;return Math.min(c.max,Math.max(c.min,Math.round(x/(c.step||1))*(c.step||1)));};
  const val=(base,k)=>base[k]!==undefined?base[k]:CTL[k]?CTL[k].d:0;
  const clean=o=>{const r={};for(const [k,x] of Object.entries(o))if(CTL[k]||['txt','custom','pal'].includes(k))r[k]=clampTo(k,x);return r;};
  const originals=PROFILES.filter(p=>p[0]!=='none');
  originals.forEach(p=>{p[3]=p[3]||'Classic';});
  for(const d of DISPLAYS)PROFILES.push([d[0],d[1],clean(d[2]),'Displays']);
  const sources=[...originals,...PROFILES.filter(p=>p[3]==='Displays')];
  for(const [sfx,label,fn] of CONDITIONS){
    for(const p of sources){
      const base=p[2],read=new Proxy({},{get:(_,k)=>+val(base,k)||0});
      const change=fn(read);
      PROFILES.push([p[0]+'_'+sfx,p[1]+' · '+label.toLowerCase(),clean({...base,...change}),label]);
    }
  }
  return PROFILES;
}
export const PROFILE_GROUPS=['Classic','Displays',...CONDITIONS.map(c=>c[1])];
