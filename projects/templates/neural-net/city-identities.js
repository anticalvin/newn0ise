// Authored neighborhoods, not shared city presets. East modules keep the original 8 × 2 identities
// and 26m slots; all block furniture and walkable steps move with its compiled collision body.
const box=(w,h,d,material,x,y,z,o={})=>({shape:'box',size:[w,h,d],material,at:[x,y,z],...o});
const kit=(name,x,z,o={},y=0)=>({kit:name,at:[x,y,z],...o});
const ring=(r,h,material,x,y,z)=>({shape:'torus',size:[r,h,r],material,at:[x,y,z]});
// Stroke-pixel signage is geometry, not unsupported font rendering in FilmKit.
const letters={A:['01110','10001','10001','11111','10001','10001','10001'],B:['11110','10001','10001','11110','10001','10001','11110'],C:['01111','10000','10000','10000','10000','10000','01111'],D:['11110','10001','10001','10001','10001','10001','11110'],E:['11111','10000','10000','11110','10000','10000','11111'],F:['11111','10000','10000','11110','10000','10000','10000'],G:['01111','10000','10000','10111','10001','10001','01111'],H:['10001','10001','10001','11111','10001','10001','10001'],I:['11111','00100','00100','00100','00100','00100','11111'],K:['10001','10010','10100','11000','10100','10010','10001'],L:['10000','10000','10000','10000','10000','10000','11111'],M:['10001','11011','10101','10101','10001','10001','10001'],N:['10001','11001','10101','10011','10001','10001','10001'],O:['01110','10001','10001','10001','10001','10001','01110'],R:['11110','10001','10001','11110','10100','10010','10001'],S:['01111','10000','10000','01110','00001','00001','11110'],T:['11111','00100','00100','00100','00100','00100','00100'],U:['10001','10001','10001','10001','10001','10001','01110'],V:['10001','10001','10001','10001','10001','01010','00100'],Y:['10001','10001','01010','00100','00100','00100','00100'],'9':['01110','10001','10001','01111','00001','00001','01110']};
const text=(value,x,y,z,turn=0,height=.26,material='whitepaint')=>{const d=height/7,a=turn*Math.PI/180,out=[];for(const [j,ch] of [...value].entries()){const g=letters[ch];if(!g)continue;for(const [i,row] of g.entries())for(let b=0;b<5;b++){if(row[b]!=='1')continue;let e=b+1;while(row[e]==='1')e++;const u=(6*j+(b+e-1)/2-(6*value.length-2)/2)*d;out.push(box((e-b)*d*.94,d*.94,.014,material,x+Math.cos(a)*u,y+(6-i)*d,z-Math.sin(a)*u,{turn,bevel:0}));b=e-1;}}return out;};
const pad=(w,d,x,z,mat='slabs',y=0)=>box(w,.07,d,mat,x,y,z);
const step=(w,x,z,turn=0,n=3)=>kit('stairs',x,z,{width:w,steps:n,turn,material:'concrete'},.18);
const plinth=(w,d,x,z,h=.51,mat='limestone')=>box(w,h,d,mat,x,.18,z);
const post=(x,z,h=3.5,y=.18,mat='iron')=>box(.2,h,.2,mat,x,y,z);
const label=(t,name,x,z,turn=0,y=.18)=>{t.push(box(3.55,1.06,.16,'darkconcrete',x,y,z,{turn}),...text(name,x+Math.sin(turn*Math.PI/180)*.10,y+.40,z+Math.cos(turn*Math.PI/180)*.10,turn,.31));};
export function elmSpec(){
 const t=[kit('road',0,0,{length:180,lanes:2,sidewalk:1.9}),kit('maple',14.8,6,{height:13,seed:7}),kit('bench',7.4,-6,{turn:-90}),kit('bicycle',8.2,20.4,{turn:35}),kit('person',-7,14,{pose:'talk',outfit:'shirt',seed:2,turn:80}),kit('person',-5.8,14.2,{pose:'pockets',outfit:'hoodie',seed:6,turn:-90}),kit('person',-9,-31,{pose:'stand',outfit:'coat',hat:'brim',seed:3,turn:90,shadow:{kit:'deadtree',scale:.5}}),kit('chair',5.6,-30,{turn:-90,shadow:{kit:'statue',scale:1.2}})];
 // Three separate house silhouettes, individually paved drives and private hedged gardens.
 const homes=[
 [-20,34,'house','whitewood #d5c4a1','slateroof',1,0],
 [-21,8,'cottage','oldplaster #b3c5ab','rooftile',1,.51],
 [-21,-20,'house','whitewood #d9caad','slateroof',2,0],
 [-22,-43,'house','brick','rooftile',2,.68],
 [21,37,'house','whitewood #a2b0af','slateroof',2,.34],
 [21,-10,'house','whitewood #c9bf9d','slateroof',1,0],
 [21,-39,'cottage','oldplaster #d0a68b','rooftile',1,.51]
 ];
 for(const [i,[x,z,name,wall,roof,floors,h]] of homes.entries()){
  const side=Math.sign(x),facing=-side*90;
  if(h){t.push(box(15,h,17,'limestone',side*20.1,0,z),box(14.6,.08,16.6,'grass',side*20.1,h,z),kit('stairs',side*(12.45-(Math.round(h/.17)-1)*.30),z,{turn:-side*90,width:2.3,steps:Math.round(h/.17),material:'slabs'}));}
  const opts=name==='house'?{width:i===2?11:9.4,depth:7.5,wall,roof,floors,door:i===2?'redpaint':'greenpaint',turn:facing,seed:i+2}:{width:9.4,depth:7.2,wall,roof,timber:i%2,turn:facing,seed:i+2};
  t.push(kit(name,x,z,opts,h+.035),pad(6,2.3,side*9.4,z,'slabs'),kit('fence',side*19,z+8.4,{length:12,height:1.05,style:'picket'},h+.07));
  for(const d of [-5.4,5.4])t.push(kit('bush',side*13.6,z+d,{seed:3+i,scale:.65},h+.07),kit('flowers',side*14.8,z+d,{scale:.85,seed:i},h+.07));
  t.push(kit('plant',side*15.1,z+2.75,{height:.65,seed:i},h+.07),kit('plant',side*15.1,z-3.1,{height:.9,seed:i+1},h+.07));
  if(i!==2)t.push(kit('fence',side*12.5,z+4.6,{length:5.5,height:.92,style:'picket',turn:90},h+.07),kit('fence',side*12.5,z-4.6,{length:5.5,height:.92,style:'picket',turn:90},h+.07));
  if(i===0||i===4)t.push(kit('car',side*10.1,z+6,{model:i===0?'hatch':'saloon',lights:'off',seed:i+12,turn:90}));
 }
 // Smaller infill homes sit nearer the pavement between the raised lots; the varied setbacks
 // retain the close residential enclosure and do not duplicate the original random rows.
 for(const [i,[side,z,wall,roof]] of [[-1,21,'whitewood #a1b6b3','slateroof'],[-1,-6,'brick','rooftile'],[1,22,'whitewood #d8c3a5','slateroof'],[1,-24,'whitewood #9cae95','rooftile']].entries()){
  t.push(kit('house',side*17.65,z,{width:8.3,depth:6.8,floors:i===1?2:1,wall,roof,door:i%2?'bluepaint':'redpaint',porch:1,turn:-side*90,seed:40+i}),pad(5,1.8,side*8.5,z,'slabs'),kit('bush',side*11.8,z+3.2,{seed:i+8,scale:.72}));
 }
 t.push(kit('person',4.85,32.5,{pose:'walk',outfit:'coat',seed:13,turn:180}),kit('person',-4.95,23.1,{pose:'walk',outfit:'shirt',seed:14,turn:0}),kit('person',4.9,-27.3,{pose:'pockets',outfit:'hoodie',seed:15,turn:90}));
 // Number Nine is a specific destination, deliberately unchanged portal coordinate.
 t.push(box(.19,1.35,.19,'darkwood',-11,0,-18.4),box(.66,.43,.44,'redpaint',-11,1.1,-18.4,{bevel:.04}),...text('9',-11+.235,1.19,-18.4,90,.26,'whitepaint'),pad(4.2,2.4,-11.7,-20,'slabs'));
 // The elm green sits between houses, with a low terrace and step approach; the tree symbol stays clear.
 t.push(box(10.5,.34,11.4,'limestone',19.6,0,5.4),box(10.2,.07,11.1,'grass',19.6,.34,5.4),kit('stairs',14.05,3.5,{width:2.8,steps:2,turn:-90,material:'slabs'}),kit('oak',23.1,.5,{height:8.2,seed:4},.34),kit('bench',18.7,8.4,{turn:180,width:2.3},.34),kit('bench',23.5,5.6,{turn:-90,width:2.3},.34),kit('bush',20.5,10.2,{scale:.8},.34),kit('flowers',22.4,9.9,{scale:1.2},.34),kit('fence',23.9,5.5,{length:8.7,height:.8,turn:90,style:'picket'},.34));
 // Open pavement: ball, bench, attic and return are kept in their existing locations.
 for(const z of [-48,-24,0,24,48]){t.push(kit('streetlamp',-4.85,z,{style:'classic',turn:90}),kit('powerpole',6.1,z,{turn:90,span:24}));}
 for(const [x,z] of [[-9,45],[-8.8,1],[-9.1,-42],[9.2,42],[9,-23],[10.2,-47]])t.push(kit('maple',x,z,{height:7+Math.abs(z)%3,seed:Math.abs(z)}));
 // Deep perimeter stands remove the empty horizon without pretending the walkable world is larger.
 // Their trunks stay outside the original legal bounds and collision anchors.
 for(const side of [-1,1])for(let i=0;i<11;i++){const z=-69+i*13.6, x=side*(29+(i%3)*4.2);t.push(kit(i%3===0?'oak':'maple',x,z,{height:10+(i*7%5),seed:i+23}));}
 for(const z of [-68,68])for(const x of [-22,-13,12,22])t.push(kit('oak',x,z,{height:12+Math.abs(x)%4,seed:Math.abs(x)+Math.abs(z)}));
 // Specific lived-in street details and more structured planting on the green.
 for(const [x,z] of [[17.8,10.4],[19.6,10.5],[23.6,2.1],[23.4,7.2]])t.push(kit('bush',x,z,{scale:.82,seed:9},.34));
 for(const [x,z] of [[16.1,8.5],[16.3,9.2],[21.8,9.5],[22.6,9.5]])t.push(kit('flowers',x,z,{scale:1.25,seed:4},.34));
 t.push(kit('car',3.05,22,{model:'saloon',lights:'off',seed:33,turn:0}),kit('car',-3.05,-35,{model:'metro',lights:'off',seed:18,turn:180}),kit('bicycle',-10.8,29.2,{turn:90}),kit('bin',8.7,30),kit('hydrant',-5.8,39),kit('bin',-9,-13),kit('grass',0,0,{scatter:{count:2200,area:[53,116],clear:[[0,0,13,120]],scale:[.22,.48],variants:3}}));
 return {ground:{shape:'flat',material:'grass',size:280},time:'afternoon',weather:'fair',things:t};
}

// Eight recognizable public typologies. Scene geometry is limited to 21m square, corridors are 5m.
function deck(){const t=[box(21,.18,21,'darkconcrete',0,0,0,{bevel:.04}),box(20.4,.055,20.4,'paving',0,.18,0),box(20.5,.74,20.5,'iron',0,-.74,0,{bevel:.10})];for(const x of [-7.5,-2.5,2.5,7.5]){t.push(box(.22,.20,20.6,'steel',x,-.78,0),box(20.6,.20,.22,'steel',0,-.78,x));}for(const s of [-1,1]){t.push(box(20,.035,.14,'brass',0,.24,s*9.8),box(.14,.035,20,'brass',s*9.8,.24,0));}for(const x of [-9.3,9.3])for(const z of [-9.3,9.3])t.push(box(.38,.35,.38,'iron',x,.18,z),box(.30,.05,.30,'lampcool',x,.53,z));return t;}
export const EAST_BLOCK_NAMES=['REGISTRY','CONCOURSE','HABITAT','BOTANIC','MEMORY BANK','CIVIC FORUM','MECHANICAL','OBSERVATORY'];
export function easternParts(){
 return EAST_BLOCK_NAMES.map((name,k)=>{const t=deck();
  if(k===0){ // registry: terraced stone governmental building, clock face and exterior steps
   t.push(plinth(14,11,0,-2,.51,'limestone'),step(5,0,4.25,0),box(12,8.5,8.1,'limestone',0,.69,-2,{bevel:.08}),box(11,.26,8.8,'darkwood',0,9.18,-2),box(8,2.8,6,'limestone',0,9.44,-2));
   for(const x of [-4.5,-1.5,1.5,4.5]){t.push(box(.48,7.3,.52,'whitepaint',x,.69,2.36),box(1.65,5.4,.10,'bluewall',x,.91,2.18));}
   t.push(box(3.25,3.25,.16,'darkconcrete',0,8.4,2.55),{...ring(2.6,.11,'brass',0,9.9,2.66),turn:[90,0,0]},box(3.5,.4,.16,'brass',0,3.1,2.58));
  }else if(k===1){ // open station concourse, long shaded platform and accessible shallow stairs
   t.push(plinth(14,12,0,0,.34,'slabs'),step(5,0,6.45,0,2),step(5,0,-6.45,180,2));
   for(const x of [-5.8,5.8])for(const z of [-4.7,0,4.7])t.push(post(x,z,3.7,.52,'steel'));
   t.push(box(14,.27,11,'darkconcrete',0,4.22,0,{bevel:.14}),box(8,.22,10.4,'whitepaint',0,4.50,0,{bevel:.09}));
   for(const x of [-4.4,4.4]) for(const z of [-2.9,2.9])t.push(kit('bench',x,z,{width:2.4,turn:x<0?90:-90},.52));
   for(const x of [-5,5])t.push(box(.08,.05,9.6,'yellowpaint',x,.53,0),box(.18,.18,9.4,'lampcool',x,4.04,0));
   t.push(kit('vending',5.2,-.4,{color:'#38666a'},.52));
  }else if(k===2){ // residential cluster, different silhouettes and small common terrace
   t.push(kit('building',-3.5,-.8,{style:'brownstone',floors:4,width:8,depth:8,seed:19},.24),kit('building',4.1,-3,{style:'mediterranean',floors:2,width:6.6,depth:7.4,seed:3},.24),plinth(7,4,3.4,5.1,.34,'slabs'),step(2.8,3.4,7.55,0,2),kit('bench',3.4,4.1,{width:2.5},.52),kit('cherry',7.1,3.2,{height:5,seed:8},.24),kit('plant',.5,5.9,{height:1.2},.24));
  }else if(k===3){ // botanical island, two terraced gardens and genuine broad public passage
   for(const s of [-1,1]){t.push(plinth(6.1,12,s*5.45,-.6,.51,'limestone'),box(5.8,.08,11.7,'grass',s*5.45,.69,-.6),step(2,s*5.45,6.15,0),kit('cherry',s*5.45,-3.4,{height:7.5,seed:s+5},.73),kit('bench',s*5.45,2.8,{width:2.2,turn:s<0?90:-90},.73));for(const z of [-.7,4.4])t.push(kit('flowers',s*5.45,z,{seed:s+6,scale:1.1},.73));}
   t.push(pad(3.2,14,0,0,'slabs',.24),kit('statue',0,-7.8,{height:2.4,material:'marble'},.24));
  }else if(k===4){ // silent data archive: layered stacked bands and external ribbed cooling channels
   t.push(box(12,10,11,'darkconcrete',0,.24,-1,{bevel:.36}),box(9,4,8,'iron',0,10.24,-1,{bevel:.16}));
   for(const y of [1.6,4,6.4,8.8])t.push(box(12.4,.58,11.4,'steel',0,y,-1,{bevel:.12}));
   for(const x of [-4.6,-2.3,0,2.3,4.6]){t.push(box(.78,9.2,.25,{from:'steel',color:'#8da3ad',rough:.58},x,.6,4.7),box(.12,1.1,.08,'lampcool',x,8.45,4.86));}
   t.push(box(4.5,3.2,.8,'darkconcrete',0,.24,5.04),kit('bench',-5.5,7.1,{turn:-90},.24),kit('plant',6.4,6.8,{height:1.7},.24));
  }else if(k===5){ // public forum: seating around a now-traversable sunlit stepped stage
   t.push(plinth(13,9,0,-2,.51,'limestone'),step(5,0,3.25,0),box(10.2,.08,6,'slabs',0,.69,-2),kit('statue',0,-4.2,{height:3.6},.77));
   for(const x of [-5.1,5.1]){t.push(kit('bench',x,1.5,{width:2.6,turn:x<0?90:-90},.24),kit('planetree',x,-5,{height:5,seed:5},.24));}
   for(const x of [-4.5,4.5])for(const z of [-5.7,1.7])t.push(post(x,z,4,.73,'whitepaint'));
   t.push(box(10.2,.26,8.1,'darkwood',0,4.73,-2,{bevel:.22}),box(9.6,.16,7.5,'brass',0,4.99,-2));
  }else if(k===6){ // service works: separate tanks, gallery roof, pipe rack, original industrial tools
   t.push(kit('warehouse',-3.1,-1.2,{width:8.7,depth:10,height:4.8,doors:2,color:'#48635d'},.24),kit('watertank',5.8,-4.2,{style:'plastic'},.24),kit('watertank',5.8,2.9,{style:'wood'},.24));
   for(const z of [-4.2,2.9]){t.push(post(3.6,z,3.8,.24,'iron'),post(8.2,z,3.8,.24,'iron'),box(4.85,.18,.24,'brass',5.9,3.7,z));}
   t.push(box(.2,.2,7.4,'brass',3.6,3.7,-.65),kit('crate',-6.3,6.9,{seed:2}),kit('crate',-4.5,6.9,{seed:3}),kit('bin',7.1,7.5));
  }else{ // observation/research tower: the dominant vertical silhouette, contrasting open forecourt
   t.push(kit('tower',0,-2,{shape:'round',height:30,width:12,seed:5},.24),plinth(12,5,0,5,.34,'paving'),step(3,0,7.95,0,2),kit('bench',-5.3,5.7,{turn:90},.52),kit('bench',5.3,5.7,{turn:-90},.52),kit('plant',-4.5,2.8,{height:1.4},.24),kit('plant',4.5,2.8,{height:1.4},.24));
  }
  label(t,name,-6.5,8.85,0,.24);label(t,name,6.5,-8.85,180,.24);
  return {id:'block'+k,spec:{ground:false,things:t},copies:2};
 });
}
export function easternSpec(){
 const t=[box(1.6,2.2,.14,'darkwood',5,.6,49),kit('streetlamp',7,52,{style:'modern'}),kit('streetlamp',-7,52,{style:'modern',turn:180}),box(2.6,.12,2.6,'iron',0,0,0),ring(1.4,.12,'brass',0,.14,0)];
 // Permanent lattice of raised curbs remains below the moving islands, each crossing stays open.
 for(const x of [-52,-26,0,26,52])for(const z of [-52,-26,0,26,52])if(x||z)t.push(box(.9,.022,.9,'slabs',x,.005,z));
 for(const x of [-52,-26,26,52])t.push(box(.075,.015,104,'whitepaint',x,.006,0));
 for(const z of [-52,-26,26,52])t.push(box(104,.015,.075,'whitepaint',0,.006,z));
 for(let i=0;i<26;i++){const a=i*Math.PI*2/26;t.push(kit('tower',Math.cos(a)*126,Math.sin(a)*126,{shape:['step','plain','taper'][i%3],height:45+(i*23%65),width:18,seed:i}));}
 t.push(...text('EASTERN DISTRICT',0,3.5,58,180,.45,'whitepaint'));
 return {ground:{shape:'flat',material:'asphalt',size:460},time:'morning',weather:'haze',things:t};
}
