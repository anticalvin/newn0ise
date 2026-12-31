// Dream Field: original linked, quiet architecture. Nothing here records visitors.
import {interlineWaymark} from './journey-motifs.js';
const P = Math.PI, T = P * 2;
const mat = (color, rough = .65, metal = 0) => ({color, rough, metal});
const stone = mat('#627c7c'), ceramic = mat('#e8d7b9', .32), petrol = mat('#233e42'), bronze = mat('#926e42', .36, .65), seat = mat('#785746', .92);
const amber = {color:'#f9e6b7', glow:'#ffc989', power:.8, rough:.46}, milk = {color:'#e7f5f0', glow:'#bed9d3', power:.35, rough:.62};
const mesh = (id, fn, at=[0,0,0]) => ({id, mesh:fn, at});
const box=(w,h,d,material,x,y,z)=>({shape:'box',size:[w,h,d],material,at:[x,y,z]});
const polar=(r,a,y=0)=>[r*Math.cos(a),y,r*Math.sin(a)];
const path=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const rib = mesh('unsent-rib-v1', m=>{
  const curve = path(30,t=>[8.8*Math.cos(t*P),2.1+5.6*Math.sin(t*P),0]);
  m.use(petrol).tube(curve,.24,{seg:10});
  m.use(ceramic).tube(curve.map(([x,y,z])=>[x*.986,y-.25,z+.11]),.12,{seg:8});
  m.use(bronze).tube(curve.map(([x,y,z])=>[x*.985,y-.11,z-.19]),.05,{seg:8});
  for(const s of [-1,1]) {
    m.use(stone).cyl(.36,2.15,{at:[s*8.8,0,0],seg:16,bevel:.04});
    m.use(bronze).cyl(.46,.13,{at:[s*8.8,0,0],seg:16});
  }
});
const bench = mesh('unsent-bench-v1',m=>{
  m.use(bronze).tube([[-1.25,.48,0],[-1.25,.11,0],[-.9,.06,0]],.075);
  m.tube([[1.25,.48,0],[1.25,.11,0],[.9,.06,0]],.075);
  m.use(seat).box(2.95,.18,.83,{at:[0,.38,0],bevel:.09});
  m.use(ceramic).box(2.93,.06,.80,{at:[0,.56,0],bevel:.028});
  m.use(bronze).tube([[-1.45,.59,-.36],[-1.53,.68,-.36],[-1.53,.79,-.2]],.045);
  m.tube([[1.45,.59,-.36],[1.53,.68,-.36],[1.53,.79,-.2]],.045);
});
const lanternShape=(m,lamp)=>{
  m.use(bronze).lathe([[.32,0],[.48,.08],[.46,.14],[.13,.22],[.09,1.12],[.2,1.2]],{seg:24});
  m.use(lamp).lathe([[.16,1.17],[.27,1.24],[.29,1.42],[.20,1.53],[.06,1.57]],{seg:24});
  m.use(bronze).lathe([[.21,1.52],[.24,1.56],[.09,1.61]],{seg:24});
};
const lantern=mesh('unsent-lantern-v1',m=>lanternShape(m,amber));
const reservoirLantern=mesh('first-light-lantern-photo-v1',m=>lanternShape(m,{color:'#dfc9a3',glow:'#e4b97a',power:.22,rough:.58}));
const token = mesh('unsent-address-disc-v1',m=>{
  m.use(bronze).lathe([[.1,0],[1.12,0],[1.2,.04],[1.13,.075],[.12,.075]],{seg:48});
  m.use(amber).lathe([[.88,.076],[.92,.076],[.92,.083],[.88,.083]],{seg:48});
  m.use(petrol).lathe([[.02,.08],[.82,.08],[.82,.085],[.02,.085]],{seg:48});
});
function concourseSpec(){
  const things = [box(18,.25,47,stone,0,-.24,0)];
  // Pattern belongs only to the transit concourse: a repeating, original brass / indigo inlay.
  things.push(mesh('unsent-inlay-v1',m=>{for(const s of [-1,1])for(let z=-19;z<=19;z+=2){
    m.use(mat('#254a54')).prism([[s*3.2,z],[s*4.1,z-.75],[s*5,z],[s*4.1,z+.75]],.017,.021);
    m.use(bronze).prism([[s*4.0,z],[s*4.1,z-.54],[s*4.2,z],[s*4.1,z+.54]],.023,.026);
    m.use(mat('#6e4669')).prism([[s*5.05,z],[s*5.8,z-.7],[s*6.55,z],[s*5.8,z+.7]],.017,.021);
  }}));
  for(let z=-20;z<=20;z+=5) things.push({...rib,at:[0,0,z]});
  things.push(mesh('unsent-vault-v1',m=>{
    for(const [a,b] of [[0,.36],[.44,.86],[1.05,1.4],[1.74,2.09],[2.28,2.7],[2.8,P]]) {
      const v=path(12,t=>a+(b-a)*t).map(t=>[8.9*Math.cos(t),2.1+5.6*Math.sin(t)]);
      m.use(ceramic);
      for(let i=0;i<v.length-1;i++){const [x,y]=v[i],[u,w]=v[i+1];m.quad([x,y,-23],[x,y,23],[u,w,23],[u,w,-23]);}
    }
    for(const s of [-1,1]) {
      m.use(petrol).box(.25,2.1,46,{at:[s*8.92,0,0]});
      for(let z=-20;z<21;z+=5){
        m.use(bronze).tube([[s*8.65,.2,z],[s*8.65,4.15,z]],.03);
        m.use(milk).box(.06,1.1,.18,{at:[s*8.58,.7,z+1.9]});
      }
      m.use(bronze).box(.08,.024,46,{at:[s*2.3,0.014,0]});
      m.use(amber).box(.045,.018,46,{at:[s*2.42,.013,0]});
    }
  }));
  for(const s of [-1,1]) for(const z of [-11,1,13]){
    things.push({...bench,at:[s*5.6,0,z],turn:s*90},{...lantern,at:[s*7,0,z+2]});
  }
  // Two real arrival screens; their central void aligns with the path, not a decorative fake door.
  for(const z of [-22.65,22.65]) {
    things.push(mesh('unsent-end-screen-v1',m=>{
      m.use(petrol);
      for(const s of [-1,1])m.box(6.1,3.25,.36,{at:[s*5.9,0,0],bevel:.06});
      m.box(5.85,1.5,.36,{at:[0,3.25,0],bevel:.08});
      const rim=path(22,t=>[2.65*Math.cos(t*P),2.2+2.05*Math.sin(t*P),.23]);
      m.use(bronze).tube(rim,.07,{seg:8});
      m.use(ceramic).tube(rim.map(([x,y,z])=>[x*.96,y-.08,z]),.04,{seg:6});
    },[0,0,z]));
  }
  for(const z of [-20,21])things.push({...token,at:[0,.005,z]});
  return {name:'Unsent Concourse',things,ground:{shape:'flat', material:petrol,size:80},time:'blue hour',weather:'haze',fog:.018,lamps:[-1,1].flatMap(s=>[-11,1,13].map(z=>({at:[s*7,1.48,z+2],color:'#ffd5a1',power:9,size:.27})))};
}
// Quiet, ordinary architectural materials: fine satin pool tile, matte mineral sail, 
// bronze trim and restrained warm practicals. Reflectance is distinct from roughness.
const poolTile={from:'tiles',color:'#b5baad',color2:'#97a4a1',rough:.64,coat:0,p1:.28,wear:.17,bump:.24};
const sailPlaster={from:'plaster',color:'#c5c5b5',color2:'#a1aaa4',rough:.87,wear:.14,bump:.12};
const poolBed={from:'concrete',color:'#607779',color2:'#4b656c',rough:.84,wear:.13,bump:.15};
const stillWater={from:'pool',color:'#194a53',p1:.016,p2:.8,wear:0};
// Ring deck is cut into solid polygonal sections, not a flat plane painted like water.
const deck = mesh('first-light-deck-v1',m=>{
  m.use(poolTile);
  for(let i=0;i<80;i++){
    const a=i*T/80,b=(i+1)*T/80;
    const p=[polar(9,a),polar(12,a),polar(12,b),polar(9,b)].map(([x,_,z])=>[x,z]);
    m.prism(p,-.38,.02,{bottom:true});
  }
  m.use(bronze);
  for(const r of [9.04,11.95])m.tube(path(80,t=>polar(r,t*T,.038)),.025,{closed:true,seg:6});
  // The central path meets the circular rim directly.
  m.use(poolTile).box(3.2,.485,19,{at:[0,-.46,0],bevel:.06});
  m.box(5,.49,8.2,{at:[0,-.46,15.4],bevel:.08});
  m.use(stone).box(2.4,.485,5.4,{at:[0,-.45,-11.2],bevel:.05});
});
const sail = mesh('first-light-sail-v1',m=>{
  const spine=path(48,t=>[-1.2+2.7*t,1.05+6.7*Math.sin(t*P*.78),-2.6+5.2*t]);
  m.use(sailPlaster);
  for(let i=0;i<spine.length-1;i++){
    const [x,y,z]=spine[i],[u,v,w]=spine[i+1];
    const width=i=>.08+1.48*Math.sin(P*i/48);
    const a=width(i),b=width(i+1);
    m.quad([x-a,y,z],[x+a,y-.18,z+.26],[u+b,v-.18,w+.26],[u-b,v,w]);
    m.quad([u-b,v-.04,w],[u+b,v-.22,w+.26],[x+a,y-.22,z+.26],[x-a,y-.04,z]);
  }
  m.use(bronze).tube(spine,.067,{seg:10});m.use({color:'#bdcbc2',rough:.6}).tube(spine.map(([x,y,z])=>[x,y-.06,z+.025]),.025,{seg:6});
  m.use(stone).cyl(.96,.16,{seg:40,bevel:.06});
  // The impossible-looking sail still has a graceful, visible root into its plinth.
  m.use(bronze).tube([[0,.14,0],[-.48,.39,-.82],[-1.02,.74,-1.92],spine[0]],.055,{seg:10});
});
function reservoirSpec(){
 const things=[{...deck,at:[0,.48,0]},{...sail,at:[-4.8,.48,0]},{...sail,at:[5.0,.48,-2.5],turn:175}];
 const lamps=[];
 for(let i=0;i<12;i++){if(i===3||i===9)continue;const a=i*T/12;let [x,_,z]=polar(11.1,a); things.push({...reservoirLantern,at:[x,.52,z]});
  // Four real, broad warm pools are enough; other lanterns remain low-output markers.
  if(i===1||i===5||i===7||i===11)lamps.push({at:[x,1.9,z],color:'#ffe2b7',power:12,size:.22});
 }
 for(const s of [-1,1])things.push({...bench,at:[s*10.4,.5,-3.6],turn:s*90});
 things.push({...token,at:[0,.505,18]});
 return {name:'First Light Reservoir',things,ground:{shape:'flat',material:poolBed,size:140,flat:[[0,0,70,-.48]]},water:{level:-.22,size:140,material:stillWater},time:'sunrise',weather:{cover:.84,haze:2.1,sky:1,key:.14,cirrus:.15},sky:{sun:7.5,heading:118,ground:[.09,.11,.12]},fog:.0032,lamps};
}
export function attachLiminal(worlds,make,door,sym){
 const line=worlds.railway;
 line.anchors.unsent=[0,30,Math.PI];line.links.unsent=sym(0,26.8,['unsent','start'],'Unsent Concourse',{reach:2.2});
 const prior=line.spec;line.spec=()=>{const s=prior();s.things.push({...token,at:[0,.05,26.8]});return s;};
 worlds.unsent=make('unsent',{name:'Unsent Concourse',address:'DR 01',about:'A station without a timetable',bounds:[-8.4,8.4,-22.8,23.0],high:9,anchors:{start:[0,17.6,P],reservoir:[0,-17,P],interline:[3.7,7,-P/2]},sound:'room',look:{style:'web-liminal',ink:'#162e31',gain:[1,.99,.91],vig:[.12,.20,.33],haze:.0018,light:.48},
 links:{line:sym(0,21,['railway','unsent'],'Return to Bay Line',{reach:2}),reservoir:sym(0,-20,['reservoir','start'],'Pass through to First Light',{reach:2}),interline:door(7,7,-P/2,[passageId(0),'start'],'Walk into the Interline',{w:2.8,h:2.9})},
 signs:[['UNSENT',0,4.7,-22.43,0,.65],['No timetable. Leave when ready.',0,3.7,-22.43,0,.29],['BAY LINE',0,3.3,22.43,180,.4],['FIRST LIGHT',0,2.7,-22.43,0,.3],['THE INTERLINE',7,3.35,7,-90,.32]],
 things:Object.fromEntries([-1,1].flatMap(s=>[-11,1,13].map(z=>['seat'+s+'_'+z,{at:[s*5.6,z],seat:[.62,s*P/2],label:'Sit awhile'}]))),spec:concourseSpec});
 worlds.reservoir=make('reservoir',{name:'First Light Reservoir',address:'DR 02',about:'A horizon that can be shared in silence',bounds:[-12,12,-13,20],high:10,low:-1.8,anchors:{start:[0,15.5,P]},links:{back:sym(0,18,['unsent','reservoir'],'Return to Unsent Concourse',{reach:2})},sound:'moon',look:{style:'architectural',ink:'#294b50',gain:[1,.99,.98],lift:[0,0,0],vig:[.78,.79,.8],light:.48,haze:.00035,air:.00045,fog:1,environment:.48,bounce:.48,lampK:.60},
 things:{west:{at:[-10.4,-3.6],seat:[.64,-P/2],label:'Sit by the water'},east:{at:[10.4,-3.6],seat:[.64,P/2],label:'Sit by the water'}},signs:[['FIRST LIGHT',0,2.6,19.2,180,.3],['Return when ready',0,2,19.2,180,.22]],spec:reservoirSpec});
}

// New natural-language aliases are explicitly versioned. Old saved ~words resolve through
// the unchanged legacy generator; these three curated compositions never reinterpret one.
const RECIPES = {
  'kitchen-night': {name:'Kitchen at Night', aliases:['kitchen at night','the kitchen at night','a kitchen at night','night kitchen'], about:'A light left on',spec:()=>{
    const things=[box(12,.18,12,ceramic,0,-.16,0),box(12,3.2,.25,petrol,0,0,-5.7),box(.25,3.2,12,stone,-5.8,0,0),box(.25,3.2,12,stone,5.8,0,0),
    mesh('recipe-kitchen-v2',m=>{
      for(let i=0;i<4;i++){const x=-3.9+i*2.1;
        m.use(mat('#7f5d47')).box(1.99,.84,.78,{at:[x,0,-4.9],bevel:.04});
        m.use(ceramic).box(1.99,.06,.87,{at:[x,.84,-4.9],bevel:.02});
        m.use(bronze).tube([[x-.38,.72,-4.44],[x+.38,.72,-4.44]],.025);
      }
      m.use(petrol).box(1.55,.04,.68,{at:[.3,.90,-4.9],bevel:.025});
      for(const x of [-.08,.66]) for(const z of [-5.08,-4.72]) m.at([x,.94,z],()=>{m.use(bronze).lathe([[.1,0],[.17,0],[.17,.025],[.1,.025]],{seg:24});});
      m.at([2.4,.92,-4.9],()=>{m.use(ceramic).lathe([[.18,0],[.27,.08],[.28,.21],[.11,.31]],{seg:28});m.use(bronze).tube([[.1,.29,0],[.14,.46,0],[-.14,.46,0],[-.1,.29,0]],.025);m.tube([[.25,.19,0],[.39,.21,0],[.45,.32,0]],.055);});
      m.use(mat('#855f47')).box(3.2,.15,1.35,{at:[0,.75,0],bevel:.08});
      for(const x of [-1.35,1.35])for(const z of [-.47,.47])m.use(bronze).cyl(.05,.75,{at:[x,0,z],seg:10});
      m.use(amber).sphere(.29,{at:[0,2.55,0],seg:24,squash:.42});m.use(bronze).tube([[0,2.65,0],[0,3.2,0]],.025);
    }),{...bench,at:[0,0,1.6]},{...token,at:[0,.025,4.8]}];
    return {things,ground:{shape:'flat',material:stone,size:30},time:'night',weather:'clear',lamps:[{at:[0,2.47,0],color:'#ffe4b3',power:24,size:.3}]};
  },things:{sit:{at:[0,1.6],seat:[.62,P],label:'Sit at the kitchen table'}}},
 'desk-laptop': {name:'An Old Laptop', aliases:['laptop','old laptop','an old laptop','a laptop'],about:'The computer is the room',spec:()=>{
    const things=[box(12,.16,12,petrol,0,-.14,0),...[-1,1].map(s=>box(.3,3.8,12,stone,s*5.8,0,0)),box(12,3.8,.25,stone,0,0,-5.8),
    mesh('recipe-laptop-v2',m=>{
      m.use(mat('#786762')).box(4.7,.2,2.1,{at:[0,.8,-1.4],bevel:.12});
      for(const x of [-2.05,2.05])m.use(bronze).cyl(.12,.8,{at:[x,0,-1.4],seg:14});
      m.use(mat('#777d78',.32,.35)).box(2.4,.13,1.5,{at:[0,1,-1.4],bevel:.065});
      m.use(petrol).box(2.24,.022,1.38,{at:[0,1.13,-1.4],bevel:.025});
      for(let r=0;r<6;r++)for(let c=0;c<14;c++)m.use(mat('#b4b8a7',.75)).box(.123,.022,.125,{at:[(c-6.5)*.15,1.155,-1.75+r*.15],bevel:.013});
      m.use(stone).box(.55,.013,.28,{at:[0,1.153,-.82],bevel:.018});
      m.at({at:[0,1.13,-2.13],turn:[-12,0,0]},()=>{m.use(mat('#6b7270',.35,.4)).box(2.42,1.52,.15,{bevel:.06});m.use(petrol).box(2.27,1.38,.03,{at:[0,.064,.083],bevel:.035});m.use({color:'#2c5264',glow:'#40667b',power:.25}).box(2.14,1.24,.01,{at:[0,.13,.105]});});
      m.use(bronze).tube([[-1.02,1.13,-2.07],[1.02,1.13,-2.07]],.06);
    }),{...bench,at:[0,0,.9]},{...token,at:[0,.025,4.8]}];
    return {things,ground:{shape:'flat',material:stone,size:30},time:'night',weather:'clear',lamps:[{at:[0,3.2,-.6],color:'#b6dfea',power:17,size:.4}]};
  },things:{sit:{at:[0,.9],seat:[.62,P],label:'Sit at the desk'}}},
 'concert-rain': {name:'A Concert Under Rain', aliases:['concert under rain','a concert under rain','a concert in the rain','concert in the rain'],about:'An outdoor stage after the last set',spec:()=>{
    const things=[box(18,.14,20,stone,0,-.12,0),mesh('recipe-bandstand-v2',m=>{
      m.use(petrol).box(10,.4,5,{at:[0,0,-5],bevel:.07});
      for(const s of [-1,1]){
        m.use(bronze).tube([[s*5,0,-8],[s*5,4,-8],[s*4.8,4.6,-5],[s*5,4,-2],[s*5,0,-2]],.13,{seg:12});
        const curve=path(30,t=>[s*4.9,3.8+1.15*Math.sin(t*P),-8+6*t]);m.use(ceramic).tube(curve,.16,{seg:10});
      }
      for(let i=0;i<11;i++){const x=-5+i;
        m.use(petrol).tube(path(20,t=>[x,3.9+1.15*Math.sin(t*P),-8+6*t]),.06,{seg:8});
        m.use(milk).sphere(.12,{at:[x,3.75,-2],seg:12});
      }
      for(const s of [-1,1]){m.use(mat('#1e292c')).box(.83,1.8,.66,{at:[s*3.9,.4,-5],bevel:.055});for(const y of [.74,1.52])m.at({at:[s*3.9,y,-4.652],turn:[90,0,0]},()=>m.use(bronze).lathe([[.12,0],[.32,0],[.32,.025],[.12,.025]],{seg:24}));}
      m.use(ceramic).box(4,.2,1.2,{at:[0,0,-2.1],bevel:.04});
    }),{...bench,at:[-3,0,3]},{...bench,at:[3,0,3]},{...token,at:[0,.025,7.8]}];
    return {things,ground:{shape:'flat',material:'cobble',size:80},time:'dusk',weather:'rain',lamps:[{at:[0,3.7,-2],color:'#bde2ef',power:20,size:.35}]};
  },things:{west:{at:[-3,3],seat:[.62,P],label:'Sit under rain'},east:{at:[3,3],seat:[.62,P],label:'Sit under rain'}}}
};
export function liminalAddress(words) {
 if (typeof words !== 'string') return null;
 if (words.startsWith('~liminal:')) return passageIndex(words)!==null ? words : null;
 if (['interline','the interline','between rooms','endless passage'].includes(words)) return passageId(0);
 if (words.startsWith('~v2:')) return Object.hasOwn(RECIPES,words.slice(4)) ? words : null;
 const match=Object.entries(RECIPES).find(([,r])=>r.aliases.includes(words));
 return match ? '~v2:'+match[0] : null;
}
export function liminalRecipe(id,make,door,sym) {
 if (id.startsWith('~liminal:')) return passageRecipe(id,make,door);
 const key=id.slice(4), r=Object.hasOwn(RECIPES,key)&&RECIPES[key];if(!r)return null;
 const rain=key==='concert-rain', z=rain?7.8:4.8;
 return make(id,{name:r.name,address:'A remembered place',about:r.about,made:true,syms:[],bounds:rain?[-8.7,8.7,-9.7,9.7]:[-5.5,5.5,-5.5,5.5],high:6,anchors:{start:[0,z-1.8,P]},things:r.things,links:{back:sym(0,z,['unsent','start'],'Back to Unsent Concourse',{reach:2})},sound:'room',look:{style:'memory',light:.5,wet:rain?.75:0,haze:.0015},spec:r.spec});
}

// The Interline is an authored family of connected, bounded rooms. Directions and identity
// are a deterministic function of the index, never the observer or a hidden random seed.
export const PASSAGE_COUNT = 256;
const passageId = n => '~liminal:passage:'+n;
const passageIndex = id => {
 const match=/^~liminal:passage:(0|[1-9][0-9]{0,2})$/.exec(id);
 if(!match)return null;const n=Number(match[1]);return n<PASSAGE_COUNT?n:null;
};
const ARCH=[
 {name:'The empty gallery',floor:'#69556c',wall:'#756585',ceiling:'#c7a2af',trim:'#c6a75d',light:'#f5c47d',rise:4.5,spacing:3.8,style:'web-dream',time:'dusk'},
 {name:'Under the glass',floor:'#486765',wall:'#355b59',ceiling:'#c9ddd2',trim:'#c3ad6d',light:'#b2dfd0',rise:6.6,spacing:5.6,style:'deep',time:'morning'},
 {name:'The service passage',floor:'#605b53',wall:'#4a4541',ceiling:'#b6a98f',trim:'#8f6946',light:'#efb16f',rise:3.2,spacing:2.6,style:'web-terminal',time:'blue hour'},
 {name:'The long blue hour',floor:'#365563',wall:'#273c56',ceiling:'#729bb1',trim:'#98b3b5',light:'#b5d6ff',rise:5.6,spacing:4.8,style:'web-liminal',time:'blue hour'},
 {name:'Room for the horizon',floor:'#9b9580',wall:'#7b7866',ceiling:'#d7d3bb',trim:'#966b46',light:'#fff0c4',rise:5.2,spacing:6.0,style:'painted',time:'sunrise'}
];
const passageShape = n => {
 const a=ARCH[n%ARCH.length], half=[12,18,15,21][Math.floor(n/ARCH.length)%4], width=n%5===4?7.0:6.0;
 return {a,half,width,seat:n%3===0||n%5===4};
};
// Small recurring room landmark: actual original shaped geometry, mounted
// against the side wall, never across the center lane or either exit.
function memoryStation(mark,n){
 const {motif}=mark,accent=mat(motif.tone,.48,.12),dark=mat('#263a43',.71);
 return mesh('interline-memory-'+motif.id+'-'+n,m=>{
  m.use(stone).box(1.65,.18,.64,{at:[0,0,0],bevel:.06});
  m.use(dark).box(.84,.79,.48,{at:[0,.18,0],bevel:.065});
  m.use(bronze).box(1.29,.065,.58,{at:[0,.96,0],bevel:.025});
  if(motif.id==='clock'){
   m.use(bronze).tube(path(28,t=>[.51*Math.cos(t*T),1.58+.51*Math.sin(t*T),.03]),.056,{seg:8,closed:true});
   m.use(ceramic).cyl(.47,.075,{at:[0,1.58,.02],turn:[90,0,0],seg:28});
   for(let i=0;i<12;i++){const a=i*T/12;m.use(dark).tube([[.33*Math.sin(a),1.58+.33*Math.cos(a),.09],[.40*Math.sin(a),1.58+.4*Math.cos(a),.09]],.017,{seg:5});}
   m.use(bronze).tube([[0,1.58,.10],[-.19,1.78,.10]],.027,{seg:6});m.tube([[0,1.58,.11],[.31,1.48,.11]],.021,{seg:6});
  }else if(motif.id==='letters'){
   m.use(bronze).box(1.1,.70,.43,{at:[0,1.03,0],bevel:.035});
   for(let row=0;row<3;row++)for(let col=0;col<3;col++){
    const x=(col-1)*.36,y=1.1+row*.22;m.use(accent).box(.30,.15,.055,{at:[x,y,.25],bevel:.012});
    m.use(dark).tube([[x-.12,y+.125,.284],[x,y+.04,.284],[x+.12,y+.125,.284]],.009,{seg:5});
   }
  }else if(motif.id==='ring'){
   m.use(bronze).tube(path(30,t=>[.55*Math.cos(t*T),1.59+.59*Math.sin(t*T),0]),.073,{seg:9,closed:true});
   m.use(accent).tube(path(30,t=>[.45*Math.cos(t*T),1.59+.49*Math.sin(t*T),.035]),.023,{seg:7,closed:true});
   m.use(dark).tube([[-.33,1.08,0],[-.16,1.27,0],[0,1.40,0]],.035,{seg:6});
  }else{
   m.use(bronze).lathe([[.28,0],[.29,.055],[.14,.12],[.09,.54],[.23,.60]],{at:[0,1.0,0],seg:18});
   m.use(accent).lathe([[.22,0],[.38,.13],[.34,.31],[.20,.42]],{at:[0,1.57,0],seg:24});
   m.use(milk).lathe([[.20,0],[.29,.13],[.17,.25]],{at:[0,1.63,0],seg:22});
  }
 },[mark.x,0,mark.z]);
}
function passageSpec(n,sh){
 const {a,half:h,width:w,seat:hasSeat}=sh,mark=interlineWaymark(n,h,w),
  floor=mat(a.floor,.57),wall=mat(a.wall,.68),roof=mat(a.ceiling,.48),trim=mat(a.trim,.37,.4),
  glow={color:a.light,glow:a.light,power:.65,rough:.6}, family=n%5;
 const things=[box(w*2+.1,.20,h*2+.4,floor,0,-.18,0)];
 things.push(mesh('interline-shell-v1-'+n,m=>{
  // Door mouths remain physically open. The automated portal frame sits in the aperture.
  for(const z of [-h,h]){
   for(const s of [-1,1])m.use(wall).box(w-2.4,3.2,.36,{at:[s*(w+2.4)/2,0,z],bevel:.03});
   m.use(wall).box(w*2,a.rise-3.2+.52,.36,{at:[0,3.2,z],bevel:.03});
  }
  for(const s of [-1,1]){
   m.use(wall).box(.2,1.0,h*2,{at:[s*w,0,0],bevel:.018});
   m.use(trim).box(.08,.035,h*2,{at:[s*2.45,.025,0]});
   m.use(glow).box(.038,.022,h*2,{at:[s*2.5,.031,0]});
   const bays=Math.ceil(h*2/a.spacing);
   for(let i=0;i<bays;i++){
    const z=-h+(i+.5)*h*2/bays, space=h*2/bays;
    m.use(wall).box(.26,Math.min(a.rise,3.35),.32,{at:[s*w,0,z],bevel:.04});
    m.use(trim).box(.29,.12,.60,{at:[s*w,1,z],bevel:.02});
    if(family===0||family===2){
      m.use(wall).box(.16,2.5,Math.max(.3,space-.35),{at:[s*w,1,z+space/2],bevel:.02});
      // Original repeated inset geometry; not a borrowed pattern.
      for(const y of [1.35,2.0,2.65]){
       m.use(roof).box(.05,.28,.28,{at:[s*(w-.11),y,z+space/2],turn:0,bevel:.025});
       m.use(glow).box(.025,.06,.28,{at:[s*(w-.15),y+.11,z+space/2]});
      }
    }else{
      // Thick framed apertures, a distant lit plane and a horizon beyond the walkable room.
      m.use(trim).tube([[s*(w-.14),1.12,z-.4],[s*(w-.14),3.0,z-.4],[s*(w-.14),3.36,z],[s*(w-.14),3.0,z+.4],[s*(w-.14),1.12,z+.4]],.055,{seg:6});
      m.use(roof).box(.1,2.1,space*.63,{at:[s*(w+1.25),1.18,z],bevel:.03});
    }
    if(family===0||family===3){
      m.use(trim).prism([[s*2.85,z],[s*3.45,z-.48],[s*4.05,z],[s*3.45,z+.48]],.028,.032);
      m.use(roof).prism([[s*3.13,z],[s*3.45,z-.28],[s*3.77,z],[s*3.45,z+.28]],.033,.039);
    }
   }
  }
  // A separate architectural rule changes the silhouette, not merely its color.
  const count=Math.ceil(h*2/a.spacing);
  for(let i=0;i<=count;i++){
   const z=-h+i*h*2/count;
   const arc=path(24,t=>[w*Math.cos(P*t),1.65+(a.rise-1.65)*Math.sin(P*t),z]);
   if(family===2) {
    m.use(trim).tube([[-w,1.65,z],[-w,3,z],[-w+.55,a.rise,z],[w-.55,a.rise,z],[w,3,z],[w,1.65,z]],.12,{seg:6});
    m.use(roof).box(w*2,.1,h*2/count*.82,{at:[0,a.rise+.04,z],bevel:.015});
   } else if(family===4) {
    const bow=path(24,t=>[w*Math.cos(t*P),1.25+(a.rise-1.25)*Math.sin(t*P),z+Math.sin(t*P)*.72]);
    m.use(trim).tube(bow,.10,{seg:9});m.use(roof).tube(bow.map(([x,y,z])=>[x,y+.2,z]),.17,{seg:9});
   } else {
    m.use(trim).tube(arc,.14,{seg:9});
    m.use(roof).tube(arc.map(([x,y,z])=>[x*.97,y-.13,z]),family===1?.07:.13,{seg:8});
    if(family!==1&&i<count){m.use(roof);const next=h*2/count*.68;for(let j=0;j<arc.length-1;j++){const [x,y,z]=arc[j],[u,v]=arc[j+1];m.quad([x,y,z],[x,y,z+next],[u,v,z+next],[u,v,z]);}}
   }
  }
 }));
 if(hasSeat)for(const s of [-1,1])things.push({...bench,at:[s*(w-1.4),.02,0],turn:s*90});
 if(mark.station)things.push({...memoryStation(mark,n),turn:mark.side>0?-90:90});
 const lightPositions=[-h*.6,0,h*.6];
 for(const z of lightPositions)for(const s of [-1,1])things.push({...lantern,at:[s*(w-.72),.02,z]});
 return {name:'Interline '+(n+1),things,ground:{shape:'flat',material:wall,size:Math.max(84,h*4)},time:a.time,weather:'haze',fog:.01,lamps:lightPositions.flatMap(z=>[-1,1].map(s=>({at:[s*(w-.72),1.5,z],color:a.light,power:8*(.91+.12*Math.sin((n+z)*1.37)),size:.3}))).concat(mark.station?[{at:[mark.stand,2.6,mark.z],color:mark.motif.tone,power:3.8,size:.38}]:[])};
}
function passageRecipe(id,make,door){
 const n=passageIndex(id);if(n===null)return null;
 const sh=passageShape(n),{a,half:h,width:w,seat:hasSeat}=sh, num=String(n+1).padStart(3,'0'),mark=interlineWaymark(n,h,w);
 const next=n+1<PASSAGE_COUNT?[passageId(n+1),'start']:['unsent','interline'];
 const prev=n>0?[passageId(n-1),'reverse']:['unsent','interline'];
 const backLink=['unsent','interline'];
 // Spawn beyond the touch radius. Both directions use a real open 4.8m mouth and
 // directional door crossing, and each arrival has a nearby opt-out threshold.
 return make(id,{name:'Interline '+num+' · '+a.name,address:'Interline '+num,about:mark.chapterName+' · Go onwards, turn back, or step out',made:true,syms:[],layer:'The Dream Field',bounds:[-w+.2,w-.2,-h-.12,h+.12],high:a.rise+1.2,anchors:{start:[0,h-3.6,P],reverse:[0,-h+3.6,0]},sound:'room',
  links:{next:door(0,-h+.24,0,next,n+1<PASSAGE_COUNT?'Continue through':'End of this line · Return',{w:4.6,h:2.9,reach:2.3}),prev:door(0,h-.24,P,prev,n?'Return one room':'Back to Unsent Concourse',{w:4.6,h:2.9,reach:2.3}),
   exitNear:door(w-1.25,h-3.6,-P/2,backLink,'Step out · Unsent Concourse',{w:1.8,h:2.8,reach:2}),
   exitFar:door(-w+1.25,-h+3.6,P/2,backLink,'Step out · Unsent Concourse',{w:1.8,h:2.8,reach:2})},
  signs:[['INTERLINE '+num,0,3.38,-h+.45,0,.36],['INTERLINE '+num,0,3.38,h-.45,180,.36],['STEP OUT',w-1.25,3.13,h-3.6,-90,.27],['STEP OUT',-w+1.25,3.13,-h+3.6,90,.27],
   [mark.chapterName.toUpperCase(),0,3.0,-h+.45,0,.20],[n===255?'END OF THE LINE':('NEXT '+String(n+2).padStart(3,'0')),0,2.73,-h+.46,0,.17],
   ...(mark.station?[[mark.motif.name,mark.x,2.47,mark.z,mark.side>0?-90:90,.21]]:[])],
  look:{style:a.style,ink:a.wall,gain:[1+.035*Math.sin(mark.chapter*.8),1,1+.045*Math.cos(mark.chapter*.9)],vig:[.08,.16,.28],haze:.0014+.00012*mark.chapter,light:.57+.035*Math.cos(mark.chapter*.85)},
  waymark:{chapter:mark.chapterName,number:n+1,station:mark.station?mark.motif.id:null},
  things:{...(hasSeat?{west:{at:[-w+1.4,0],seat:[.64,-P/2],label:'Sit and wait'},east:{at:[w-1.4,0],seat:[.64,P/2],label:'Sit and wait'}}:{}),
   ...(mark.station?{memory:{at:[mark.stand,mark.z],act:'survey',label:'Read · '+mark.motif.name,reach:2.0,note:mark.chapterName+' / '+mark.motif.name+'. '+mark.motif.note+(mark.next===null?' The end of this line leads back to Unsent.':' Another waymark waits in Interline '+String(mark.next+1).padStart(3,'0')+'.')}}:{})},
  spec:()=>passageSpec(n,sh)});
}
