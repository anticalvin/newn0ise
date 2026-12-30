// Ground-floor public rooms physically occupy the original Sulphur storefront footprints.
// Like Core's footprint-first house planner, one source describes the floor, wall openings,
// furniture and clear paths. Unlike a realm portal, nothing changes sector or origin.
const PI=Math.PI, depth=5, floor=.16, ceiling=3.48, wall=.22;
const defs=[
 {id:'coil', name:'Coil & Kettle', side:1,z0:-19,z1:-10, color:'#804f37', sign:'#ca6936', floor:'#b99868', wall:'#67483d', style:'tea', drinks:['Honeybush steam','Black coffee','Pepper tea']},
 {id:'afterprint',name:'Afterprint',side:-1,z0:-17,z1:-4.4,color:'#4a3a6a',sign:'#476c78',floor:'#a18d78',wall:'#594b60',style:'print'},
 {id:'radiorepair',name:'Radio Repair',side:1,z0:9.4,z1:18,color:'#5a2f3e',sign:'#a16d3a',floor:'#77695d',wall:'#414c51',style:'repair'},
];
const cut=(a,b,l,h)=>[[a,Math.max(a,l)],[Math.min(b,h),b]].filter(([x,y])=>y-x>.01);
function build(d){
 const w=d.z1-d.z0, zc=(d.z0+d.z1)/2, doorZ=zc-w*.33, doorW=1.45, B=[],details=[],labels=[],things={};
 const X=v=>d.side*(9+v), Z=u=>doorZ+u;
 const box=(v,u,dx,dz,h,col,y=floor,solid=false,kind='furniture')=>B.push({at:[X(v),y,Z(u)],size:[dx,h,dz],col,solid,kind});
 const lathe=(v,u,y,profile,col)=>details.push({kind:'lathe',at:[X(v),y,Z(u)],profile,col});
 const tube=(points,r,col)=>details.push({kind:'tube',pts:points.map(([v,y,u])=>[X(v),y,Z(u)]),r,col});
 const dial=(v,u,y,r,col)=>details.push({kind:'dial',at:[X(v),y,Z(u)],r,col,side:d.side});
 const badge=(text,v,u,y,col,w=1.25)=>labels.push({text,at:[X(v),y,Z(u)],yaw:-d.side*PI/2,col,w});
 const cup=(v,u,y,col,scale=1,handle=true)=>{const p=[[0,0],[.048,0],[.066,.018],[.083,.108],[.084,.124],[.073,.124],[.071,.110],[.052,.025],[0,.025]].map(([a,b])=>[a*scale,b*scale]);lathe(v,u,y,p,col);lathe(v,u,y+.122*scale,[[.073*scale,0],[.084*scale,0],[.083*scale,.006]],'#eee0c3');if(handle)tube([[v,y+.04*scale,u+.075*scale],[v,y+.038*scale,u+.13*scale],[v,y+.08*scale,u+.145*scale],[v,y+.10*scale,u+.08*scale]],.013*scale,col);};
 const jar=(v,u,y,col,i)=>{const r=.065+(i%3)*.011,h=.17+(i%2)*.055;lathe(v,u,y,[[0,0],[r*.84,0],[r,.025],[r,h-.03],[r*.77,h-.01],[r*.77,h],[0,h]],col);lathe(v,u,y+h,[[0,0],[r*.82,0],[r*.89,.014],[r*.62,.022],[0,.022]],i%2?'#b78c4e':'#635348');box(v-r-.003,u,.008,r*1.32,h*.38,'#e0ceb0',y+h*.32);};
 const zz0=d.z0-doorZ,zz1=d.z1-doorZ;
 const windows=[2,3.15,4.3].filter(u=>u+.45<zz1);
 let spans=cut(zz0,zz1,-doorW/2,doorW/2);for(const u of windows)spans=spans.flatMap(([l,h])=>h<=u-.435||l>=u+.435?[[l,h]]:cut(l,h,u-.435,u+.435));
 const panel=([l,h])=>box(.11,(l+h)/2,wall,h-l,ceiling-floor,d.wall,floor,true,'wall');
 spans.forEach(panel);for(const u of windows){box(.11,u,wall,.87,.72-floor,d.wall,floor,false,'wall');box(.11,u,wall,.87,ceiling-2.47,d.wall,2.47,false,'wall');box(.11,u,wall,.87,ceiling-floor,d.wall,floor,true,'proxy');}
 box(.11,0,wall,doorW,ceiling-2.72,d.wall,2.72,false,'head');
 box(depth-.11,(zz0+zz1)/2,wall,zz1-zz0,ceiling-floor,d.wall,floor,true,'wall');
 for(const u of [zz0+.11,zz1-.11])box(2.5,u,depth,wall,ceiling-floor,d.wall,floor,true,'wall');
 box(2.5,(zz0+zz1)/2,depth,zz1-zz0,.18,d.floor,floor-.18,false,'floor');
 box(2.5,(zz0+zz1)/2,depth,zz1-zz0,.14,'#3b292c',ceiling,false,'ceiling');
 // A door held open against the jamb, no invisible collider, no teleport shader.
 box(.68,-doorW/2-.055,1.28,.09,2.37,d.sign,floor,true,'door');
 box(.68,-doorW/2-.055,.07,.16,.11,'#d3ad62',1.21,false,'handle');
 for(const y of [.44,1.73]){box(.68,-doorW/2+.002,1.02,.026,.53,d.sign,y);for(const u of [-.48,.48])box(.68+u,-doorW/2+.021,.028,.018,.54,'#c89e6d',y);for(const t of [0,.53])box(.68,-doorW/2+.021,1.04,.018,.028,'#c89e6d',y+t);}
 for(const u of [-doorW/2-.05,doorW/2+.05]) box(.02,u,.28,.10,2.58,d.sign,floor,false,'trim');
 box(.01,0,.29,doorW+.22,.16,d.sign,2.72,false,'trim');
 // Real transparent windows show the same world and interior; collision pane is shared separately.
 for(const u of windows) {box(.12,u,.025,.87,1.75,'#eadfc9',.72,false,'glass');box(-.045,u,.07,.045,1.75,'#352b2b',.72,false,'trim');box(.01,u,.23,.94,.11,'#3b2e2e',.61,false,'trim');for(const su of [-1,1])box(.02,u+su*.455,.19,.06,1.83,d.sign,.68,false,'trim');for(const y of [.69,2.48])box(.02,u,.19,.98,.06,d.sign,y,false,'trim');box(.02,u,.13,.91,.045,'#b59b73',1.51,false,'trim');}
 // These thin trim strips, plinths and alternating tile seams give the ground level a distinct constructed scale.
 for(const v of [.3,4.72])box(v,(zz0+zz1)/2,.06,zz1-zz0-.5,.115,'#493c31',floor);for(let u=zz0+.52;u<zz1-.42;u+=.72)box(2.5,u,4.48,.012,.006,'#8f7960',floor+.002);
 for(let v=.7;v<4.8;v+=.72)box(v,(zz0+zz1)/2,.012,zz1-zz0-.45,.007,'#8f7960',floor+.003);
 // Furniture occupies either wall; the entrance and traversable aisle are kept free.
 const shelf=(v,u,n,cols)=>{box(v,u,.48,2.2,2.25,'#644d3c',floor,true,'proxy');box(v+.21,u,.06,2.2,2.25,'#644d3c');for(const s of [-1,1])box(v,u+s*1.06,.48,.08,2.25,'#795b41');box(v,u,.48,2.2,.09,'#b49a73',floor+2.16);for(let row=0;row<3;row++){box(v,u,.48,2.18,.08,'#b49a73',floor+.5+row*.52);for(let i=0;i<n;i++){const z=u-.94+i*1.88/Math.max(1,n-1),y=floor+.59+row*.52,col=cols[(i+row)%cols.length];if(d.style==='tea')jar(v-.09,z,y,col,i+row);else if(d.style==='print'){const h=.25+(i%4)*.05,t=.08+(i%3)*.022;box(v-.08,z,.25,t,h,col,y);box(v-.208,z,.012,t*.9,h*.91,'#dfc8a4',y+.015);for(const a of [.05,h-.055])box(v-.222,z,.008,t,.015,col,y+a);box(v-.227,z,.008,t*.65,.038,'#a18b68',y+h*.52);}else{const h=.20+(i%2)*.045;box(v-.07,z,.29,.29,h,col,y);box(v-.225,z,.023,.24,h*.65,'#383637',y+.04);for(let k=0;k<4;k++)box(v-.241,z-.065+k*.028,.007,.009,h*.49,'#807764',y+.055);dial(v-.25,z+.078,y+h*.55,.035,'#d2b17f');}}}};
 const seat=(v,u,face,col)=>{const x=X(v),z=Z(u),id=d.id+'-seat-'+Object.keys(things).length;box(v,u,.73,.71,.44,col,floor,true,'proxy');const back=face===-d.side*PI/2?1:-1;for(const a of [-1,1])for(const b of [-1,1])tube([[v+a*.29,floor,u+b*.27],[v+a*.23,floor+.38,u+b*.24]],.028,'#544239');box(v,u,.72,.69,.085,'#6d4b39',floor+.355);box(v,u,.70,.67,.11,col,floor+.40);for(const q of [-1,1])tube([[v+back*.26,floor+.38,u+q*.28],[v+back*.34,floor+.65,u+q*.26],[v+back*.30,floor+.86,u+q*.21]],.035,'#59473c');box(v+back*.30,u,.11,.61,.28,col,floor+.60);tube([[v+back*.25,floor+.85,u-.27],[v+back*.32,floor+.89,u],[v+back*.25,floor+.85,u+.27]],.031,'#6d4f3c');things[id]={at:[x,z],seat:[.48,face],label:'Sit · '+d.name,reach:1.45};};
 const counter=(u,cols)=>{box(4.05,u,.72,1.85,.95,cols[0],floor,true);box(4.05,u,.86,1.98,.075,cols[1],floor+.95);for(let j=0;j<3;j++){const z=u-.61+j*.61;box(3.677,z,.025,.55,.69,cols[0],floor+.12);box(3.66,z,.014,.49,.035,cols[1],floor+.77);box(3.646,z,.018,.14,.035,'#b8a27e',floor+.66);}box(3.61,u,.09,1.87,.11,'#665444',floor+.09);for(let i=0;i<5;i++){const z=u-.74+.36*i,y=floor+1.025;if(d.style==='tea')cup(3.83,z,y,cols[2+i%2],1.12,true);else if(d.style==='print'){for(let k=0;k<4;k++)box(3.83,z,.22,.23,.017,k===3?cols[2+i%2]:'#d5c3a4',y+k*.019);}else if(i<2){box(3.83,z,.19,.20,.17,cols[2+i%2],y);dial(3.72,z,y+.09,.045,'#3b3c39');}}};
 if(d.style==='tea'){counter(3.1,['#6f352e','#bd9b63','#d2a85e','#5e7767']);shelf(4.56,5.6,7,['#ddb878','#8b4e3f','#9a936b']);seat(3.75,.9,-d.side*PI/2,'#9d6742');seat(3.75,-.1,-d.side*PI/2,'#b16d43');things[d.id+'-order']={at:[X(3.05),Z(3.1)],label:'Order tea',act:'order',what:d.drinks,reach:1.45};box(2.35,1.95,.64,.67,.64,'#a27a4c',floor,true,'proxy');lathe(2.35,1.95,floor,[[0,0],[.24,0],[.24,.045],[.055,.075],[.055,.58],[.23,.60],[.31,.61],[.31,.64],[0,.64]],'#a27a4c');cup(2.35,1.86,floor+.64,'#a95336',1.1);lathe(3.98,2.56,floor+1.03,[[0,0],[.105,0],[.14,.055],[.13,.155],[.075,.19],[.065,.20],[0,.20]],'#8e9c82');tube([[3.98,floor+1.16,2.44],[3.98,floor+1.29,2.37],[3.98,floor+1.29,2.21]],.024,'#8e9c82');tube([[3.98,floor+1.15,2.69],[3.98,floor+1.26,2.77],[3.98,floor+1.34,2.71],[3.98,floor+1.30,2.62],[3.98,floor+1.20,2.63]],.022,'#5c4435');badge('COIL & KETTLE',4.69,3.12,2.64,'#ba7148',1.65);badge('TEA • SLOW COFFEE',4.69,5.6,2.62,'#5d7368',1.65);seat(1.07,5.65,d.side*PI/2,'#9a664d');seat(1.07,6.65,d.side*PI/2,'#b18058');}
 if(d.style==='print'){shelf(4.55,2.35,10,['#d1b485','#73908b','#8f6468','#cb8158']);shelf(4.55,5.2,10,['#bdaa83','#576d77','#a57468']);counter(7.5,['#54435b','#c6a575','#d6c7a9','#a26155']);seat(3.8,.9,-d.side*PI/2,'#9b6955');seat(3.8,-.1,-d.side*PI/2,'#846a7e');box(2.1,4.3,1.25,1.55,.72,'#8b6d53',floor,true,'proxy');for(const a of [-1,1])for(const b of [-1,1])box(2.1+a*.53,4.3+b*.64,.105,.105,.68,'#655047',floor);box(2.1,4.3,1.28,1.57,.07,'#a28c66',floor+.65);for(let i=0;i<4;i++){for(let k=0;k<6;k++)box(2.1,3.94+i*.25,.7,.18,.013,k===5?['#e5d6b7','#88728a','#a26657','#d9b47b'][i]:'#ddd0b2',floor+.72+k*.013);for(let k=0;k<3;k++)box(2.1,3.88+i*.25+k*.056,.48,.012,.007,'#675a55',floor+.801);}badge('AFTERPRINT',4.75,3.1,2.67,'#746785',1.7);badge('EDITIONS / PAPER',4.75,6.8,2.67,'#687a83',1.7);seat(1.12,7.15,d.side*PI/2,'#9a695c');seat(1.12,8.2,d.side*PI/2,'#7b687e');seat(1.12,5.9,d.side*PI/2,'#a18a65');}
 if(d.style==='repair'){counter(3.25,['#596266','#9a8067','#baa16c','#6b7778']);shelf(4.54,5.1,5,['#282e35','#7a8b87','#b7a177']);seat(3.75,.9,-d.side*PI/2,'#9a815f');seat(3.75,-.1,-d.side*PI/2,'#7c7770');for(let i=0;i<3;i++){const z=3+i*.47,y=floor+1.025;box(4.05,z,.27,.4,.25,'#805f47',y);box(3.90,z,.03,.37,.22,'#353839',y+.018);box(3.88,z-.07,.018,.18,.14,'#6c9179',y+.065,false,'screen');for(let k=0;k<6;k++)box(3.87,z+.036+k*.018,.018,.007,.14,'#a39172',y+.06);dial(3.856,z-.13,y+.052,.035,'#d5b780');dial(3.856,z-.05,y+.052,.028,'#9b8e74');tube([[4.12,y+.26,z+.12],[4.18,y+.41,z+.12],[4.21,y+.53,z+.16]],.007,'#baa98c');}badge('RADIO REPAIR',4.72,3.25,2.64,'#667f78',1.7);badge('LISTEN / TUNE / REPAIR',4.72,5.3,2.67,'#8f734d',1.7);seat(1.1,5.45,d.side*PI/2,'#7b776d');seat(1.1,6.43,d.side*PI/2,'#9a825c');}
 return {...d,doorZ,doorW,boxes:B,details,labels,things, y:floor, ceiling, extent:[Math.min(X(0),X(depth)),Math.max(X(0),X(depth)),d.z0,d.z1],lights:[{at:[X(2.65),2.96,Z(2.2)],col:d.style==='print'?'#ffe1b2':'#ffc889'},{at:[X(3.15),2.96,Z(5.1)],col:d.style==='repair'?'#b2d3ba':'#ffd6a3'}].filter(q=>q.at[2]<d.z1-.6)};
}
export const STREET_INTERIORS=defs.map(build);
export const streetEastAllowed = z => STREET_INTERIORS.some(q=>q.side>0&&z>q.z0&&z<q.z1);
export function streetInteriorAt(x,z){return STREET_INTERIORS.find(q=>x>=q.extent[0]&&x<=q.extent[1]&&z>=q.extent[2]&&z<=q.extent[3]);}
// Grade follows the actual camera, not a teleport or a global change to Sulphur Street.
export function streetInteriorLight(lighting,x,z){const d=streetInteriorAt(x,z);if(!d)return lighting;const k=Math.max(0,Math.min(1,(Math.abs(x)-9)/.65)),blend=(v,to)=>v+(to-v)*k;return {...lighting,wet:blend(lighting.wet??0,0),haze:blend(lighting.haze??.012,.001),air:blend(lighting.air??.006,0),lampK:blend(lighting.lampK??1,.82)};}
export function attachStreetInteriors(street){
 const old=street.solid.slice(),solids=[];
 for(const c of old){const side=Math.sign(c[1]);if(c[0]!=='b'||Math.abs(c[1])!==9.9||c[3]!==.9){solids.push(c);continue;}let spans=[[c[2]-c[4],c[2]+c[4]]];for(const d of STREET_INTERIORS.filter(q=>q.side===side))spans=spans.flatMap(([a,b])=>b<=d.z0||a>=d.z1?[[a,b]]:cut(a,b,d.z0,d.z1));for(const [a,b] of spans)solids.push(['b',c[1],(a+b)/2,c[3],(b-a)/2]);}
 for(const d of STREET_INTERIORS){for(const b of d.boxes)if(b.solid)solids.push(['b',b.at[0],b.at[2],b.size[0]/2,b.size[2]/2,0,b.kind==='wall'||b.kind==='proxy'&&b.size[1]>3]);street.floors.push([...d.extent,d.y]);Object.assign(street.things,d.things);}
 street.solid=solids;street.bounds=[street.bounds[0],13.76,street.bounds[2],street.bounds[3]];
}
