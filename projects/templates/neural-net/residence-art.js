import {timberThreshold,thresholdDiningChair,timberPendant} from './timber-threshold.js';
// Original, authored domestic models for the pilot residences. Dimensions are metres and geometry is native Film.
const TAU=Math.PI*2;
const box=(x,y,z,w,h,d,material,opts={})=>({shape:'box',at:[x,y,z],size:[w,h,d],material,...opts});
const kit=(k,x,z,o={},y=0)=>({kit:k,at:[x,y,z],...o});
const model=(id,x,y,z,fn,turn=0)=>({id,mesh:fn,at:[x,y,z],turn});
const col=(color,rough=.65,metal=0)=>({color,rough,metal});
const arc=(cx,cy,z,rx,ry,n=24)=>Array.from({length:n+1},(_,i)=>{const a=i*TAU/n;return [cx+Math.cos(a)*rx,cy+Math.sin(a)*ry,z];});
const mug=(color)=>m=>{m.use(col(color,.34)).lathe([[0,0],[.046,0],[.049,.014],[.052,.094],[.049,.096],[.044,.094],[.041,.015],[0,.015]],{seg:28,crease:55});m.tube(arc(.07,.054,0,.026,.031,20),.008,{seg:10,closed:true});m.use(col('#33251f',.4)).cyl(.041,.001,{at:[0,.049,0],seg:28});};
const ceramic=(color,h=.24,r=.11)=>m=>{m.use(col(color,.4)).lathe([[0,0],[r*.55,0],[r*.85,.025],[r,h*.35],[r*.74,h*.66],[r*.38,h*.86],[r*.41,h],[r*.32,h],[r*.28,h*.86],[r*.55,h*.66],[r*.72,h*.35],[r*.58,.03],[0,.03]],{seg:40,crease:60});for(const y of [h*.22,h*.28])m.use(col('#ded3b6',.45)).tube(Array.from({length:41},(_,i)=>{const a=TAU*i/40;return [Math.cos(a)*r*.945,y,Math.sin(a)*r*.945];}),.003,{seg:5,closed:true});};
const book=(color,w=.24,d=.18,h=.04)=>m=>{m.use(col('#e4dbbf',.84)).box(w-.016,h-.009,d-.01,{at:[.004,.004,0],bevel:.003});m.use(col(color,.67)).box(w,.005,d,{bevel:.002});m.box(w,.006,d,{at:[0,h-.006,0],bevel:.002});m.box(.01,h,d,{at:[-w/2+.005,0,0],bevel:.002});m.use(col('#caa96d')).box(w*.54,.001,d*.035,{at:[0,h,.023]});for(let i=1;i<4;i++)m.use(col('#998a70')).box(w-.02,.001,.001,{at:[.004,.007+i*.007,d/2-.004]});};
const openBook=m=>{for(const s of [-1,1])m.at({at:[s*.135,.014,0],turn:[0,0,s*6]},()=>{m.use(col('#4a655c')).box(.27,.012,.21,{bevel:.004});m.use(col('#ede2c9',.98)).box(.255,.021,.198,{at:[0,.012,0],bevel:.004});for(let i=0;i<8;i++)m.use(col('#64665d')).box(.17-(i%3)*.014,.001,.0016,{at:[-.01,.034,-.07+i*.018]});});m.use(col('#b34a35')).box(.025,.002,.21,{at:[-.025,.036,0],turn:0});};
const radio=m=>{m.use('darkwood').box(.52,.28,.22,{bevel:.022});m.use(col('#313533',.71)).box(.48,.245,.009,{at:[0,.015,.113],bevel:.008});m.use(col('#c4a46b',.52,.2)).box(.18,.075,.015,{at:[.112,.153,.123],bevel:.009});m.use(col('#4c684c',.45)).box(.155,.049,.002,{at:[.112,.166,.133]});for(let i=0;i<13;i++)m.use(col('#e1d6a0')).box(.0015,.017,.002,{at:[.046+i*.0105,.18,.135]});m.use(col('#f0a841')).box(.003,.041,.002,{at:[.115,.17,.137]});
 for(let i=0;i<11;i++)m.use('brass').box(.004,.125,.007,{at:[-.221+i*.022,.06,.128]});for(const x of [.06,.18])m.at({at:[x,.065,.137],turn:[90,0,0]},()=>{m.use('blackplastic').cyl(.037,.025,{seg:24,bevel:.006});m.use('brass').cyl(.023,.002,{at:[0,.026,0],seg:20});});m.use('steel').tube([[.22,.26,-.09],[.19,.39,-.1],[.03,.61,-.1]],.004,{seg:8});m.use('rubber').sphere(.007,{at:[.03,.61,-.1],seg:10});};
const blanket=(color,w=.52,d=.35)=>m=>{for(let i=0;i<3;i++)m.use({from:'cloth',color,rough:.9}).box(w-i*.014,.034,d-i*.02,{at:[0,i*.032,0],bevel:.018});for(let s of [-1,1])for(let i=0;i<16;i++)m.use(col('#c3ab85')).tube([[s*w*.46,.094,-d*.43+i*d*.055],[s*w*.52,.08,-d*.43+i*d*.055]],.0015,{seg:4});};
const tray=m=>{m.use('oak').box(.36,.012,.25,{bevel:.008});for(let s of [-1,1]){m.box(.36,.035,.015,{at:[0,.01,s*.116],bevel:.004});m.box(.015,.035,.23,{at:[s*.174,.01,0],bevel:.004});}m.use('brass').tube(arc(.18,.049,0,.027,.018,18),.004,{seg:5,closed:true});};
const paperArt=(coast)=>m=>{const W=.91,H=.68;m.use(coast?'whitewood':'darkwood');for(const s of [-1,1]){m.box(.038,H+.076,.035,{at:[s*(W/2+.019),0,0],bevel:.006});m.box(W,.038,.035,{at:[0,s*(H/2+.019)+H/2,0],bevel:.006});}m.use(col(coast?'#d8cbaf':'#dbcd9f',.92)).box(W,H,.013,{at:[0,0,.015]});const pal=coast?['#32737b','#789e9a','#ad6d43','#e8d7b5']:['#283b4b','#546b60','#b97c45','#e5c68a'];for(let i=0;i<7;i++){const y=.06+i*.084,phase=coast?i*.8:i*.95;const pts=Array.from({length:22},(_,j)=>{const x=-.39+j*.037;return [x,y+Math.sin(j*.31+phase)*.023+Math.cos(j*.7+i)*.008,.032];});m.use(col(pal[i%4])).tube(pts,.006,{seg:6});}m.use(col(coast?'#bd7759':'#d7b356')).tube(arc(coast?.19:-.18,.49,.035,.11,.11),.012,{seg:8,closed:true});};
const chart=m=>{m.use(col('#e2d3ae')).box(.66,.006,.38,{bevel:.012});for(let i=0;i<8;i++)m.use(col(i%2?'#436c70':'#85948a')).tube(Array.from({length:20},(_,j)=>[-.29+j*.03,.008,-.14+i*.04+Math.sin(j*.47+i*.65)*.013]),.0018,{seg:4});m.use('brass').tube(arc(.18,.009,.09,.061,.04,20).map(([x,y,z])=>[x,.01,y-.009+.09]),.002,{seg:5,closed:true});};
const sculpture=m=>{m.use(col('#b6b7a1',.39,.38)).lathe([[.12,0],[.14,.025],[.1,.055],[.055,.12],[.07,.19],[.02,.27],[.055,.36],[.025,.42]],{seg:32});m.use('brass').tube(arc(0,.34,0,.13,.18,36),.009,{seg:8,closed:true});m.use(col('#608d92',.3,.2)).sphere(.042,{at:[.05,.43,.015],seg:22});};
// A decorative model always lives above an actual support surface; no unattached floating clutter.
export function residenceArt(coast,ringHouse=false){
 const ts=[],add=(...o)=>ts.push(...o),B=box,K=kit,M=model;
 const accent=coast?'#347778':'#965738';
 // Skirting, thresholds and wall rails keep the building from reading as raw primitive surfaces.
 for(const x of [-6.84,6.84]){add(B(x,.035,0,.085,.115,8.7,coast?'whitewood':'darkwood'),B(x,2.37,0,.07,.06,8.7,coast?'whitewood':'oak'));}
 for(const x of [-4.21,4.21])add(B(x,.035,4.32,5.45,.115,.08,coast?'whitewood':'darkwood'),B(x,2.38,4.32,5.45,.055,.08,coast?'whitewood':'oak'));
 if(!coast){
   // Signal Ridge: outward-facing listening workstation, warm practicals and an analogue cabinet.
   add(B(-6.45,.06,1.7,.88,.84,3.6,'greenpaint',{bevel:.012}),B(-6.37,.91,1.7,1.04,.07,3.73,'oak'));
   for(let i=0;i<5;i++){const z=.2+i*.72;add(B(-5.983,.14,z,.045,.62,.67,'greenpaint',{bevel:.014}),B(-5.95,.68,z,.05,.045,.19,'brass',{bevel:.008}));}
   add(B(-6.6,1.47,1.7,.48,.035,3.55,'darkwood'),B(-6.64,2.14,1.7,.45,.035,3.55,'darkwood'));
   for(const z of [.1,1.25,2.45,3.3]){add(B(-6.65,1.3,z,.36,.17,.04,'darkwood'));add(M('ridge-shelf-vase-'+z,-6.6,1.51,z,ceramic(z<2?'#a86e45':'#66705b',.20,.09),-90));}
   add(M('ridge-enamel-mug',-6.28,.98,.5,mug('#e3d3a2')),...[0,1,2].map(i=>M('ridge-cookbook-'+i,-6.36,1.52,2.97+i*.035,book(['#8b3c35','#6a7357','#ceb47a'][i],.24,.2,.033),85)));
   // Distinct desk in the left view bay; chair pulls back toward open floor but outside the central route.
   add(B(-4.6,.80,-3.16,3.2,.08,.72,'darkwood',{bevel:.015}),B(-5.9,.06,-3.16,.67,.74,.65,'oak'),B(-3.29,.06,-3.16,.28,.74,.59,'oak'),K('chair',-4.6,-2.38,{style:'wood',turn:180},.06));
   add(M('ridge-radio',-5.55,.885,-3.16,radio),M('ridge-field-journal',-4.57,.88,-3.07,openBook,6),M('ridge-lamp-tray',-3.63,.88,-3.15,tray),M('ridge-desk-cup',-3.62,.9,-3.14,mug('#c9c3a9')),K('lamp',-5.94,-3.3,{style:'table',color:'#ffd49e',power:5},.88));
   add(K('rug',-4.1,-1.37,{width:3.6,depth:1.55,color:'#556450',color2:'#c2ad78'},.065));
   if(ringHouse){add(K('rug',-4.2,1.65,{width:3.6,depth:2.8,color:'#594538',color2:'#b89968'},.065),K('table',-4.2,1.65,{width:2,depth:.95,wood:'darkwood'},.06),...[-4.85,-3.55].flatMap((x,i)=>[M('ring-dining-chair-near-'+i,x,.06,2.52,thresholdDiningChair(),180),M('ring-dining-chair-far-'+i,x,.06,.78,thresholdDiningChair(),0)]));}
   else add(K('table',-4.2,1.65,{width:2,depth:.95,wood:'oak'},.06),...[-4.85,-3.55].flatMap(x=>[K('chair',x,2.52,{turn:180},.06),K('chair',x,.78,{turn:0},.06)]));
   add(M('ridge-supper-tray',-4.25,.805,1.66,tray),M('ridge-supper-cup',-4.22,.825,1.59,mug('#c59563')),M('ridge-second-cup',-3.95,.805,1.78,mug('#657b69')));
   // An actual adjoining room: the ring aperture and fretwork form the threshold between
   // the listening nook and the dining room. Main circulation still runs independently down the central aisle.
   if(ringHouse){add(timberThreshold({id:'ridge-dining-ring',at:[-4.25,.06,-.17],width:5.08}));
   // Dark casing and wall-mounted open timber rails pick up the same joinery elsewhere.
   add(B(-4.25,3.09,-.17,5.08,.12,.31,'darkwood',{bevel:.01}),B(-6.78,.06,-.17,.13,3.03,.27,'darkwood',{bevel:.009}));}
   // A compact living nook rather than empty gallery space. Tactile furnishings and shelf-backed wall.
   add(K('rug',3.35,-1.5,{width:4.7,depth:3.25,color:'#95563b',color2:'#d0b77b'},.065),K('sofa',4.25,-.85,{width:2.85,color:accent,turn:-90},.06),K('table',2.82,-1.7,{width:1.2,depth:.82,height:.43,wood:'oak'},.06),K('chair',2.8,-3.15,{style:'wood',turn:0},.06),K('lamp',5.5,-2.8,{style:'floor',color:'#ffc187',power:7},.06));
   add(M('ridge-table-journal',2.78,.49,-1.72,book('#57635c'),-16),M('ridge-table-cup',3.02,.49,-1.55,mug('#e0c087')),M('ridge-table-pot',2.58,.49,-1.92,ceramic('#967b57',.16,.07)));
   add(K('bookshelf',6.54,.9,{width:2.45,height:2.35,wood:'darkwood',seed:313,turn:-90},.06),M('ridge-art-west',-6.78,1.65,-1.9,paperArt(false),90),M('ridge-art-entrance',-3.5,1.55,4.32,paperArt(false),180));
   add(K('bed',4.6,2.9,{color:'#c7b196',turn:90},.06),B(6,.06,3.3,.66,.5,.72,'darkwood',{bevel:.018}),M('ridge-bedside-book',6,.56,3.28,book('#723c32')),K('lamp',6.15,3.35,{style:'table',power:4},.56),M('ridge-bed-throw',4.35,.62,2.6,blanket('#745d4d'),90));
   add(K('plant',-2.02,-4.07,{height:1.35},.06),K('plant',6.13,-4.03,{height:1.7},.06));
   // Exposed woven-cable practicals align with the rafters, no low fixture in the walking route.
   add(ringHouse?M('tiered-timber-pendant',-4.25,3.02,1.65,timberPendant()):K('lamp',-4.3,1.65,{style:'hanging',color:'#ffd5a0',power:8},3.02),K('lamp',3.3,-1.7,{style:'hanging',color:'#ffc68a',power:7},3.02));
 }else{
   // Tideglass: asymmetrical coastal gallery, built-in book wall, reading lounge, ceramic display and discreet sleeping screen.
   add(K('sofa',-4.75,-1.2,{width:3.1,color:'#a4bdba',turn:90},.06),K('rug',-3.85,-1.8,{width:3.8,depth:3.65,color:'#547d82',color2:'#d0c1a2'},.065),
      K('table',-3.17,-1.62,{width:1.12,depth:1,height:.42,round:1,wood:'oak'},.06),K('chair',-3.4,-3.32,{style:'cafe',color:'#bc805c',turn:0},.06),K('chair',-3.3,-.04,{style:'cafe',color:'#bc805c',turn:180},.06));
   add(M('tide-open-book',-3.17,.49,-1.63,openBook,30),M('tide-tea-cup',-3.45,.49,-1.53,mug('#91b5b0')),M('tide-coffee-vase',-2.9,.49,-1.86,ceramic('#c9b798',.18,.082)));
   // Slim book shelving and an alternating collection of glazed, hand-turned ceramic vessels.
   add(K('bookshelf',-6.68,-1.2,{width:3.15,height:2.3,wood:'whitewood',seed:611,turn:90},.06),K('lamp',-5.7,-3.4,{style:'floor',color:'#f4d7ac',power:6},.06));
   add(B(-6.42,.06,2.3,.79,.88,2.75,'whitewood',{bevel:.017}),B(-6.39,.94,2.3,.95,.06,2.85,'limestone'));
   for(let i=0;i<4;i++)add(B(-6.0,.19,1.3+i*.65,.025,.60,.61,'whitewood',{bevel:.01}),B(-5.981,.66,1.3+i*.65,.035,.025,.14,'brass'));
   add(M('tide-wash-vase',-6.37,1.0,1.7,ceramic('#bd795c',.21,.11)),M('tide-stacked-book',-6.37,1.0,2.5,book('#4b898b')),M('tide-note',-6.36,1.04,2.54,book('#cfb78a'),12),M('tide-ceramic-cup',-6.3,1.0,3,mug('#b5c9c6')));
   for(const zz of [1.5,2.45,3.4])add(B(-6.65,1.48,zz,.42,.035,.75,'whitewood'),M('tide-shelf-ceramic-'+zz,-6.65,1.515,zz,ceramic(zz<2?'#6a9fa3':'#d3b88b',.23,.1)));
   add(M('tide-gallery-front',-3.6,1.52,4.32,paperArt(true),180),M('tide-gallery-west',-6.8,1.65,.96,paperArt(true),90));
   // Broad coastal chart/work table occupies opposite view bay, with seating tucked to either side.
   add(K('table',3.9,-2.82,{width:2.55,depth:1.0,height:.8,wood:'oak'},.06),K('chair',3,-1.92,{style:'wood',turn:180},.06),K('chair',4.8,-1.92,{style:'wood',turn:180},.06));
   add(M('tide-chart',3.85,.86,-2.78,chart,5),M('tide-journal',4.67,.86,-2.88,book('#477e84'),-12),M('tide-chart-cup',3.02,.86,-2.92,mug('#d4aa77')),K('lamp',4.9,-2.99,{style:'table',power:5,color:'#f5d1a0'},.86),M('tide-abstract',3.05,.86,-2.77,sculpture));
   // A slender timber screen separates the sleeping area but keeps the outer walkway open.
   for(let i=0;i<9;i++)add(B(3.02+i*.36,.06,.91,.07,2.35,.19,'whitewood',{bevel:.007}));add(B(4.47,.06,.91,3.18,.09,.23,'darkwood'),B(4.47,2.4,.91,3.18,.13,.24,'whitewood'));
   add(K('bed',4.55,2.86,{color:'#b0c9c4',turn:90},.06),B(6,.06,3.3,.66,.5,.72,'whitewood',{bevel:.018}),M('tide-bed-throw',4.32,.62,2.86,blanket('#9ca797'),90),M('tide-nightbook',6,.56,3.28,book('#55838e')),K('lamp',6.12,3.35,{style:'table',power:4,color:'#fbe1b0'},.56),K('rug',4.35,2.7,{width:3.7,depth:2.35,color:'#b1aa92',color2:'#e1d8bd'},.065));
   add(B(6.67,.06,-.83,.42,1.02,2.45,'whitewood',{bevel:.01}),B(6.64,1.08,-.83,.5,.055,2.54,'limestone'));
   for(const [i,z] of [-1.57,-.83,-.1].entries())add(M('tide-display-vessel-'+i,6.62,1.14,z,ceramic(['#5b9699','#bf8c66','#d1bf92'][i],.22+i*.05,.084+i*.01)));
   add(M('tide-wall-relief',6.8,1.63,-.68,paperArt(true),-90),K('plant',-2.05,-4.12,{height:1.45},.06),K('plant',6.03,-4.05,{height:1.6},.06));
   // Three pendant pools sit above occupied surfaces rather than washing the room in uniform white light.
   add(K('lamp',-3.2,-1.6,{style:'hanging',color:'#ffe1b5',power:5},3.06),K('lamp',3.45,-2.82,{style:'hanging',color:'#f5d8a5',power:6},3.06),K('lamp',4.45,-2.82,{style:'hanging',color:'#ffd8b1',power:6},3.06));
 }
 // Terrace seats retain their original interaction location, with side furniture never in the center opening.
 add(K('bench',0,-6.3,{width:2,turn:180},.06),K('plant',-6.2,-6.4,{height:1.4},.06),K('plant',6.2,-6.4,{height:1.3},.06),
   K('table',-3.9,-6.3,{width:.64,depth:.64,height:.6,round:coast?1:0},.06),M('terrace-vessel',-3.9,.66,-6.3,ceramic(coast?'#90b5af':'#946c48',.19,.09)),K('chair',-4.7,-6.3,{style:coast?'cafe':'wood',turn:90},.06),
   B(3.5,.06,-6.7,1.9,.38,.67,coast?'limestone':'oak',{bevel:.022}),M('terrace-linen',3.55,.44,-6.7,blanket(coast?'#658b8a':'#7d6d52',.57,.33),0));
 return ts;
}

// Every advertised seat is a real built seat, with an explicit nearby clear standing destination.
export function residenceSeats(coast,ringHouse=false){
 const s={},a=(id,x,z,yaw,stand,role,height=.46)=>s[id]={at:[x,z],seat:[height,yaw],standAt:stand,label:'Sit · '+role,reach:1.35};
 if(!coast){
   a('desk-seat',-4.6,-2.38,Math.PI,[-4.6,-1.65],'Listening desk');
   [-4.85,-3.55].forEach((x,i)=>{a('dining-near-'+i,x,2.52,Math.PI,[x,3.25],'Communal table');a('dining-far-'+i,x,.78,0,ringHouse?[i===0?-4.5:-3.75,-.75]:[x,0],'Communal table');});
   [-.8,0,.8].forEach((d,i)=>a('lounge-sofa-'+i,4.05,-.85+d,-Math.PI/2,[3.25,-.45+i*.6],'Lounge sofa',.48));
   a('lounge-chair',2.8,-3.15,0,[1.65,-3.3],'Conversation chair');
 }else{
   [-.8,0,.8].forEach((d,i)=>a('reading-sofa-'+i,-4.55,-1.2+d,Math.PI/2,[-3.9,-.9+i*.65],'Reading sofa',.48));
   a('reading-north',-3.4,-3.32,0,[-2.4,-3.15],'Reading chair');a('reading-south',-3.3,-.04,Math.PI,[-2.4,.05],'Reading chair');
   a('chart-chair-0',3,-1.92,Math.PI,[3,-1.15],'Chart table');a('chart-chair-1',4.8,-1.92,Math.PI,[4.8,-1.15],'Chart table');
 }
 [-.64,0,.64].forEach((x,i)=>a('terrace-bench-'+i,x,-6.3,Math.PI,[x,-5.35],'Horizon bench'));
 a('terrace-chair',-4.7,-6.3,Math.PI/2,[-4.7,-5.5],'Terrace chair');
 return s;
}
