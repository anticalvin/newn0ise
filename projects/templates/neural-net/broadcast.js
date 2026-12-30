// Pure shared manifest for CH 90: a late-night network service room surrounded
// by CRTs. Exterior district and its established CH99 address are untouched.
import { shell,box,cyl,lit } from './districts.js';
const PI=Math.PI, S=['tide','bars','vines','coral','swarm','slime','snow'];
export const BROADCAST_SEATS=Object.freeze([
 {id:'seat-1',x:-3.85,z:2.4,yaw:PI},{id:'seat-2',x:-2.10,z:2.4,yaw:PI},
 {id:'seat-3',x:2.10,z:2.4,yaw:PI},{id:'seat-4',x:3.85,z:2.4,yaw:PI},
 {id:'seat-5',x:-3.85,z:5.0,yaw:PI},{id:'seat-6',x:-2.10,z:5.0,yaw:PI},
 {id:'seat-7',x:2.10,z:5.0,yaw:PI},{id:'seat-8',x:3.85,z:5.0,yaw:PI}
]);
const screen=(what,x,y,z,yaw,w,h,style='rack')=>({what,x,y,z,yaw,w,h,style});
// First set is the tuning target (existing act:channel changes list[0]).
const screens=[screen('tide',0,1.36,-4.85,0,1.35,.92,'console')];
for(const side of [-1,1]){
 for(let col=0;col<7;col++)for(let row=0;row<3;row++){
   const z=-8.6+col*2.43,y=1.25+row*1.78;
   screens.push(screen(S[(col+row*2+(side<0?1:4))%S.length],side*8.63,y,z,-side*90,1.60+(col%3)*.12,1.20+(row%2)*.10,(row+col)%5===0?'wood':'rack'));
 }
 for(let col=0;col<3;col++)for(let row=0;row<3;row++){
   const x=side*(3.0+col*2.14),y=1.15+row*1.82;
   screens.push(screen(S[(col+row+3+(side<0?3:0))%S.length],x,y,-10.10,0,1.64,1.22,row===0?'wood':'rack'));
 }
}
export const BROADCAST_SCREENS=Object.freeze(screens);
export function attachBroadcast(A,make,door,sym){
 const tv=A.tvs;tv.anchors.broadcast=[5.5,33.2,PI];tv.links.broadcast=sym(5.5,35.2,['broadcast','tvs'],'Tune to Channel 90 — Broadcast chamber',{reach:2.4});
 // An explicit return route from the existing Mainframe is near its own arrival.
 A.main.anchors.broadcast=[3.7,28.5,PI];A.main.links.broadcast=sym(3.7,30.5,['broadcast','main'],'Back to Channel 90',{reach:2.4});
 const things=Object.fromEntries(BROADCAST_SEATS.map(q=>[q.id,{at:[q.x,q.z],seat:[.47,q.yaw],label:'Sit · watch the signal',reach:1.6}]));
 things.tune={at:[0,-3.70],label:'Turn the channel dial · local display',act:'channel',reach:2.1};
 things.receiver={at:[-6.25,-3.70],label:'Pick up the spare receiver',item:'receiver',reach:1.8};
 A.broadcast=make('broadcast',{name:'Channel 90 · The Broadcast Chamber',address:'CH 90',layer:'The Dream Field',about:'a room listening to the internet',bounds:[-9.65,9.65,-11.2,11.2],high:7.2,anchors:{start:[0,8.5,PI],tvs:[0,8.5,PI],main:[0,-8.5,0]},
 links:{back:door(0,11.05,PI,['tvs','broadcast'],'Return to Television District',{w:2.1,h:2.8}),main:{kind:'tv',at:[0,-10.82],y:1.02,w:3.56,h:2.36,yaw:0,to:['main','broadcast'],label:'Tune through to the Mainframe',how:'portal',touch:false,reach:2.8}},
 things,pick:{receiver:['receiver',[-6.25,.98,-3.70]]},
 glass:BROADCAST_SCREENS.map(q=>[q.what,q.x,q.y,q.z,q.yaw,q.w,q.h,0]),
 signs:[['CHANNEL 90 / THE SIGNAL ROOM',0,6.32,-10.76,0,.34],['CORE 1 · through the large set',0,4.10,-10.72,0,.21],['TV DISTRICT / RETURN',0,3.35,10.96,180,.24],['TUNE · LOCAL MONITOR',0,2.45,-4.92,0,.18],['SIGNALS GENERATED IN THIS ROOM',-8.85,6.50,1.1,90,.20]],
 look:{style:'console2',ink:'#161c24',gain:[.99,1.01,1.05],vig:[.36,.39,.48],sat:.95,light:.48,haze:.0008,air:.001,wet:0,grime:.24},sound:'machine',broadcast:true,
 solid:[['b',-9.2,0,.62,10.4],['b',9.2,0,.62,10.4],['b',-5.45,-10.0,4.1,.65],['b',5.45,-10.0,4.1,.65],['b',0,-5.32,1.52,.61],['b',-6.25,-4.05,.70,.38],...BROADCAST_SEATS.map(q=>['c',q.x,q.z,.44])],
 spec:()=>{
 const t=shell(19.3,22.4,7.1,{floor:{from:'darkconcrete',color:'#242d31',rough:.94},wall:{from:'darkconcrete',color:'#25383c',rough:.86},ceil:{from:'darkconcrete',color:'#262c2d',rough:.88},gaps:{s:[[0,2.55,3.05]]}});
 // Real structural bases support the CRT stacks; model detail sits just inside
 // these backplates, outside the walkable floor. Portal monitor's space open.
 for(const s of [-1,1]){
   t.push(box(1.14,.26,20.8,'darkwood',s*9.12,0,0),box(.14,6.45,20.8,'darkconcrete',s*9.50,.25,0));
   t.push(box(8.18,.24,1.15,'darkwood',s*5.50,0,-10.65),box(8.15,6.35,.10,'darkconcrete',s*5.50,.24,-11.07));
   for(const z of [-8.6,-6.17,-3.74,-1.31,1.12,3.55,5.98,8.41])t.push(box(.18,6.3,.13,'bronze',s*8.98,.25,z));
 }
 t.push(box(3.04,1.00,1.09,'darkwood',0,0,-5.30,{bevel:.055}),box(3.16,.08,1.18,'brass',0,1,-5.3),box(1.40,.88,.76,'darkwood',-6.25,0,-4.05,{bevel:.04}),box(1.47,.08,.82,'blackplastic',-6.25,.88,-4.05));
 for(const q of BROADCAST_SEATS){for(const sx of [-1,1])for(const sz of [-1,1])t.push(box(.075,.40,.075,'darkwood',q.x+sx*.28,0,q.z+sz*.28));t.push(box(.72,.07,.72,'leather',q.x,.4,q.z,{bevel:.04}));}
 // Low-frequency architecture: ceiling light baffles and copper conduit ridges.
 for(const z of [-7.5,-3.0,1.5,6.0,10.1]){t.push(box(18.4,.23,.19,'darkwood',0,6.63,z));for(const s of [-1,1])t.push(box(.11,.08,3.75,lit('#d0a778',.48),s*5.1,6.46,z-1.53));}
 for(const s of [-1,1])t.push(box(.11,.09,19.3,lit('#70b5ba',.28),s*8.77,6.14,0));
 return {things:t,ground:{shape:'flat',material:{from:'darkconcrete',color:'#242d31',rough:.94},size:68},time:'midnight',weather:'clear',lamps:[{at:[0,5.0,6],color:'#d1bd91',power:24},{at:[0,5.2,-3],color:'#a2c2c0',power:32},{at:[-6,4.5,-6],color:'#d59f79',power:24},{at:[6,4.5,-6],color:'#87b6ba',power:24}]};
 }});
}
