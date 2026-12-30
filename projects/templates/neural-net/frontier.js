// ASTER BASIN: original authored field study, two connected topographic cells.
// Geometry and all waypoints are deterministic. This does not imply a seamless planet.
const P=Math.PI,T=P*2,mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rock= {color:'#423d38',rough:.94}, shale={color:'#746453',rough:.87}, iron={color:'#b17e57',rough:.61,metal:.2}, salt={color:'#beb49c',rough:.83}, textile={color:'#d6bdae',rough:.88,thin:true}, plant={color:'#758f82',rough:.72,thin:true,leaf:1}, leaftip={color:'#c9b8aa',rough:.72,thin:true,leaf:1};
const mesh=(id,fn,at=[0,0,0])=>({id,mesh:fn,at}), box=(w,h,d,material,x,y,z)=>({shape:'box',size:[w,h,d],material,at:[x,y,z]});
const path=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const routeX=(cell,z)=>3.7*Math.sin((z+54)*P/54)*(cell===0?1:-1);
// The grade of the shallow, eroded wash is gentle. Rounded shoulders rise toward
// stratified escarpments, unlike a plane scattered with props. Every place samples this field.
export function asterHeight(cell,x,z){
 const r=x-routeX(cell,z),edge=clamp((Math.abs(r)-7)/50,0,1);
 const wash=.18+.13*Math.sin((z+12)*.047+cell)+.07*Math.cos(r*.16);
 const shoulder=clamp((Math.abs(r)-18)/29,0,1), ridge=shoulder*shoulder*(3.0+1.5*Math.cos(z*.045-cell*1.3));
 const slope=edge*edge*(3.2+1.9*Math.sin(z*.057+cell*.8)+.5*Math.cos(x*.21))+ridge;
 return Math.max(.06,wash+slope);
}
const at=(c,x,z,y=0)=>[x,asterHeight(c,x,z)+y,z];
const mat=(color,rough=.65,metal=0)=>({color,rough,metal});
const basalt = (v)=>mesh('aster-eroded-basalt-v2-'+v,m=>{
 const segments=7+(v%3),r=.82+v*.13,h=2.4+v*1.17;
 const angles=Array.from({length:segments},(_,i)=>i*T/segments+.10*Math.sin(i*3.4+v));
 const shades=[mat('#4b4741',.97),mat('#5d554a',.95),mat('#665b4d',.93),mat('#796854',.91)];
 const ring=(j)=>{const t=j/8,level=h*t;return angles.map((a,i)=>{
  const rr=r*(1.36-.54*t+.17*Math.sin(i*2.7+v)+.11*Math.sin(j*1.7+i*.7)+.14*Math.sin(P*t));
  return [Math.cos(a)*rr+.28*Math.sin(t*P*.83+v)*t,level+(j===0?0:.19*Math.sin(i*2.1+j*.32+v)),Math.sin(a)*rr+.22*Math.sin(t*P*1.2+v)*t];
 });};
 let prev=ring(0);
 for(let j=1;j<=8;j++){
  const top=ring(j);
  for(let i=0;i<segments;i++){const k=(i+1)%segments;
   m.use(shades[(i+v+(j===3||j===7?2:0))%3]);m.quad(prev[k],prev[i],top[i],top[k]);
  }
  if(j===3||j===7){m.use(shades[3]).tube(top.map(([x,y,z])=>[x*1.015,y,z*1.015]),.022,{closed:true,seg:5});}
  prev=top;
 }
 m.use(shades[(v+1)%3]);
 const centre=[prev.reduce((a,p)=>a+p[0],0)/segments,h+.06,prev.reduce((a,p)=>a+p[2],0)/segments];
 for(let i=0;i<segments;i++)m.tri(centre,prev[(i+1)%segments],prev[i]);
 // Weathered lower talus broadens the column into the local rock rather than a square post.
 const apron=angles.map((a,i)=>[Math.cos(a)*r*(1.6+.17*Math.sin(i+v)),Math.sin(a)*r*(1.5+.19*Math.cos(i*1.7))]);
 m.use(shades[1]).prism(apron,-.12,.20+v*.025,{bottom:true});
});
const succulent=(v)=>mesh('aster-silver-crown-'+v,m=>{
 const count=11+v*2,r=.36+.12*v;
 for(let k=0;k<count;k++){
  const a=k*2.399963, len=r*(.72+(k%5)*.10), dx=Math.cos(a),dz=Math.sin(a),sx=-dz,sz=dx;
  m.use(k%4===0?leaftip:plant);
  const pts=path(8,t=>[dx*len*t,.035+len*Math.sin(t*P*.76)*.58,dz*len*t]);
  for(let i=0;i<8;i++){
   const p=pts[i],q=pts[i+1],w=t=>Math.sin(t*P)*len*.22+.006, u=w(i/8),v=w((i+1)/8);
   m.quad([p[0]+sx*u,p[1],p[2]+sz*u],[q[0]+sx*v,q[1],q[2]+sz*v],[q[0],q[1]+v*.36,q[2]],[p[0],p[1]+u*.36,p[2]]);
   m.quad([p[0],p[1]+u*.36,p[2]],[q[0],q[1]+v*.36,q[2]],[q[0]-sx*v,q[1],q[2]-sz*v],[p[0]-sx*u,p[1],p[2]-sz*u]);
  }
 }
 m.use(shale).cyl(.11,.09,{seg:12,bevel:.025});
});
const crown=Array.from({length:3},(_,i)=>succulent(i));
const columns=Array.from({length:5},(_,i)=>basalt(i));
const cairn=mesh('aster-wayfinding-cairn',m=>{
 for(let i=0;i<3;i++)m.use(i%2?shale:rock).lathe([[.32-i*.06,0+i*.17],[.40-i*.07,.05+i*.17],[.30-i*.065,.15+i*.17],[.01,.17+i*.17]],{seg:8});
 m.use(iron).sphere(.095,{at:[0,.57,0],seg:10,squash:.67});
});
// Broad tilted escarpments form the skyline, with mechanically distinct mineral
// strata. Their irregular ring profiles and long footprint create a field-scale silhouette.
const strata=[{from:'rock',color:'#413f3d',color2:'#5c5348',rough:.91},{from:'rock',color:'#77614c',color2:'#93745a',rough:.94},{from:'rock',color:'#a26946',color2:'#c28757',rough:.92},{from:'rock',color:'#d1a670',color2:'#876a50',rough:.95},{from:'rock',color:'#735c48',color2:'#4a443b',rough:.98}];
const cliff=(v)=>mesh('aster-split-escarpment-v3-'+v,m=>{
 const n=18,levels=[-.8,0,.11,.19,.31,.39,.53,.72,.86,1],h=11.7+2.7*v,rx=7+1.4*v,rz=12.6+v*2.9;
 const ring=(j)=>{let t=levels[j];return Array.from({length:n},(_,i)=>{
  const a=i*T/n,side=1+.14*Math.sin(i*2.2+v)+.09*Math.cos(i*3.3+j*.63);
  const taper=1.06-.36*Math.max(0,t)+.09*Math.sin(j*1.36+i*.25),front=Math.sin(a);
  const y=j<2?(j===0?-3.4:0):h*t+(.9*Math.sin(i*.8+v)+.7*Math.cos(i*1.7+j*.45))*Math.max(.28,t);
  return [Math.cos(a)*rx*side*taper+(t>0?2.1*t*Math.sin(v+1.2):0),y,front*rz*side*taper+2.2*Math.max(0,t)*Math.cos(v+1.2)];
 });};
 let prev=ring(0);
 for(let j=1;j<levels.length;j++){
  const top=ring(j),ix=[0,0,1,2,3,2,4,1,0,0][j];
  for(let i=0;i<n;i++){const k=(i+1)%n;m.use(strata[ix]);m.quad(prev[k],prev[i],top[i],top[k]);}
  if(j===3||j===5||j===7){m.use(strata[Math.max(1,ix)]).tube(top.map(([x,y,z])=>[x*1.009,y,z*1.009]),.045,{closed:true,seg:6});}
  prev=top;
 }
 m.use(strata[0]);const apex=[2.1*Math.sin(v+1.2),h+.31,2.2*Math.cos(v+1.2)];for(let i=0;i<n;i++)m.tri(apex,prev[(i+1)%n],prev[i]);
});
const cliffs=[cliff(0),cliff(1),cliff(2)];
const arch=mesh('aster-mineral-arch-v3',m=>{
 const centre=path(26,t=>[5.65*Math.cos(t*P)+.41*Math.sin(t*T),.70+6.22*Math.sin(t*P)+.34*Math.sin(t*P*3)*Math.sin(t*P),.58*Math.sin(t*T)+.17*Math.sin(t*14)]);
 const n=12, rings=centre.map((p,i)=>{
  const a=centre[Math.max(0,i-1)],b=centre[Math.min(centre.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,N=[-dy/l,dx/l];
  const t=i/(centre.length-1),r=.88+.25*Math.sin(t*P)+.22*Math.sin(t*19)+.12*Math.cos(t*37);
  return Array.from({length:n},(_,j)=>{const q=j*T/n,rr=r*(1+.13*Math.sin(j*2.71+i*.37)+.09*Math.cos(j*1.54-i*.42));return [p[0]+N[0]*Math.cos(q)*rr,p[1]+N[1]*Math.cos(q)*rr,p[2]+Math.sin(q)*rr*1.18];});
 });
 // Clip the facets at actual horizontal mineral strata. Unlike per-face tint,
 // layers continue across neighboring facets and remain exact on the silhouette.
 const bands=[[-Infinity,1.28,0],[1.28,2.02,1],[2.02,2.47,2],[2.47,3.64,0],[3.64,3.86,3],[3.86,5.12,0],[5.12,5.50,2],[5.50,Infinity,0]];
 const clipY=(poly,y,above)=>{
  if(!Number.isFinite(y)||poly.length<3)return poly;
  const out=[];for(let i=0;i<poly.length;i++){
   const p=poly[i],q=poly[(i+1)%poly.length],a=above?p[1]>=y:p[1]<=y,b=above?q[1]>=y:q[1]<=y;
   if(a)out.push(p);if(a!==b){const t=(y-p[1])/(q[1]-p[1]);out.push(p.map((v,k)=>mix(v,q[k],t)));}
  }return out;
 };
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){
  const k=(j+1)%n,A=rings[i][j],B=rings[i][k],C=rings[i+1][k],D=rings[i+1][j];
  for(const tri of [[A,B,C],[A,C,D]])for(const [lo,hi,material] of bands){const poly=clipY(clipY(tri,lo,true),hi,false);if(poly.length<3)continue;
   m.use(strata[material]);for(let p=1;p<poly.length-1;p++)m.tri(poly[0],poly[p],poly[p+1]);
  }
 }
 for(const s of [-1,1]){
  m.at([s*5.65,-.08,0],()=>{
   const p=Array.from({length:10},(_,i)=>[Math.cos(i*T/10)*(1.48+.30*Math.sin(i*2.3+s)),Math.sin(i*T/10)*(1.18+.25*Math.cos(i*1.7+s))]);
   m.use(strata[0]).prism(p,-.22,.97,{bottom:true});
   m.use(strata[1]).prism(p.map(([x,z])=>[x*.78,z*.8]),.95,1.22,{bottom:true});
  });
 }
});
const shade=mesh('aster-survey-shade-v1',m=>{
 // A light structure that preserves wind access and shade, not a building-shaped block.
 m.use(shale).box(6.7,.16,4.9,{at:[0,0,0],bevel:.06});
 for(const x of [-2.65,2.65])for(const z of [-1.9,1.9]){
  m.use(iron).tube([[x,.12,z],[x,2.8,z],[x*.93,3.1,z*.94]],.065,{seg:8});
  m.use(iron).cyl(.17,.12,{at:[x,.12,z],seg:12,bevel:.02});
 }
 m.use(iron).tube(path(24,t=>[-3.25+6.5*t,3.00+.52*Math.sin(t*P),-2.2]),.065,{seg:8});
 m.tube(path(24,t=>[-3.25+6.5*t,3.00+.52*Math.sin(t*P),2.2]),.065,{seg:8});
 m.use(textile);
 for(let i=0;i<28;i++){
  const a=i/28,b=(i+1)/28, x=-3.25+6.5*a,u=-3.25+6.5*b,y=3+.52*Math.sin(a*P),v=3+.52*Math.sin(b*P);
  m.quad([x,y,-2.2],[x,y-.12,0],[u,v-.12,0],[u,v,-2.2]);
  m.quad([x,y-.12,0],[x,y,2.2],[u,v,2.2],[u,v-.12,0]);
 }
 for(let i=1;i<7;i++){
  const x=-3.25+6.5*i/7,y=3.0+.52*Math.sin(i/7*P);
  m.use(mat('#c39778',.88)).tube([[x,y+.018,-2.2],[x,y-.102,0],[x,y+.018,2.2]],.014,{seg:5});
  for(const s of [-1,1])m.use(iron).tube([[x,y+.005,s*2.2],[x-.07,y-.055,s*2.17]],.023,{seg:6});
 }
 for(const s of [-1,1]){
  m.use(iron).tube([[s*2.2,.18,-1.2],[s*2.2,.55,-1.2]],.075,{seg:8});
  m.tube([[s*2.2,.18,1.2],[s*2.2,.55,1.2]],.075,{seg:8});
  m.use(mat('#70584e')).box(.65,.12,2.9,{at:[s*2.2,.55,0],bevel:.06});
 }
 m.use(iron).cyl(.26,.94,{at:[0,.15,-1.8],seg:18,bevel:.035});
 m.use(shale).box(1.15,.12,.88,{at:[0,1.04,-1.8],bevel:.055});
 m.use(mat('#e5cfa3',.89)).box(.36,.012,.27,{at:[-.37,1.17,-1.46],turn:12,bevel:.004});
 for(let j=0;j<4;j++)m.use(iron).box(.26,.006,.012,{at:[-.37,1.184,-1.56+j*.054],turn:12});
 for(const x of [-.32,0,.32])m.at([x,1.17,-1.8],()=>{m.use(salt).lathe([[.07,0],[.078,.025],[.06,.13],[.048,.16]],{seg:16});});
});
const reeds=mesh('aster-moisture-reeds-v3',m=>{
 const green={color:'#857d4c',rough:.91,thin:true,leaf:1}, dry={color:'#b89a65',rough:.92,thin:true,leaf:1};
 for(let i=0;i<22;i++){
  const a=i*2.399963,r=.12+.23*Math.sin(i*1.73)**2, h=.29+.32*Math.sin(i*2.1)**2,dx=Math.cos(a),dz=Math.sin(a);
  m.use(i%4===0?dry:green);const pts=path(5,t=>[dx*(r+t*t*h*.4),h*t,dz*(r+t*t*h*.4)]);
  for(let j=0;j<5;j++){const a=pts[j],b=pts[j+1],w=.025*(1-j/5),v=.025*(1-(j+1)/5);m.quad([a[0]-dz*w,a[1],a[2]+dx*w],[b[0]-dz*v,b[1],b[2]+dx*v],[b[0]+dz*v,b[1],b[2]-dx*v],[a[0]+dz*w,a[1],a[2]-dx*w]);}
 }
});
const fieldSeat=mesh('aster-viewpoint-seat-v3',m=>{
 m.use(strata[1]).box(2.5,.58,.72,{at:[0,-.09,0],bevel:.10});
 m.use(salt).box(2.42,.105,.68,{at:[0,.49,0],bevel:.043});
 m.use(iron).tube([[-1.1,.46,.32],[-1.1,.60,.32],[-1.1,.63,.20]],.028,{seg:6});
 m.tube([[1.1,.46,.32],[1.1,.60,.32],[1.1,.63,.20]],.028,{seg:6});
});
const marker=mesh('aster-survey-stand-v1',m=>{
 m.use(iron).tube([[0,0,0],[0,.84,0],[.18,1.3,0]],.075,{seg:10});
 m.use(shale).box(.98,.11,.56,{at:[.16,1.23,0],turn:0,bevel:.045});
 m.use(iron).lathe([[.18,0],[.29,.045],[.26,.095],[.16,.11]],{seg:18});
 m.use({color:'#ffdfad',glow:'#f5bb85',power:.7}).box(.68,.02,.10,{at:[.16,1.35,0],bevel:.008});
});
const gate=mesh('aster-field-gateway-v1',m=>{
 const arch=path(28,t=>[2.6*Math.cos(t*P),.25+3.25*Math.sin(t*P),0]);
 m.use(iron).tube(arch,.115,{seg:10});m.use(salt).tube(arch.map(([x,y,z])=>[x*.95,y-.035,z+.07]),.07,{seg:8});
 for(const s of [-1,1])m.use(shale).box(.45,.28,.65,{at:[s*2.6,0,0],bevel:.04});
});
function fieldSpec(cell){
 const things=[], w=126,d=132, terrain=mesh('aster-topography-'+cell,m=>{
  m.use({from:'sand',color:cell?'#b59b7e':'#b6a38d',color2:'#81755f',rough:.92,wear:.28});
  m.field(w,d,63,66,(x,z)=>asterHeight(cell,x,z));
  // A dry wash, not a road decal: a triangulated lighter sediment layer follows the
  // analytical grade. Its edge breaks naturally and its margin is physically flush.
  m.use({from:'sand',color:'#d7cbb3',color2:'#baa98d',rough:.88,wear:.22});
  const samples=84;
  for(let i=0;i<samples;i++){
   const z=-58+116*i/samples,q=-58+116*(i+1)/samples;
   const edge=t=>3.65+.72*Math.sin(t*.41+cell)+.28*Math.sin(t*.91);
   for(let j=0;j<8;j++){
    const fx=k=>k/8*2-1; const A=routeX(cell,z)+fx(j)*edge(z),B=routeX(cell,z)+fx(j+1)*edge(z), C=routeX(cell,q)+fx(j+1)*edge(q),D=routeX(cell,q)+fx(j)*edge(q);
    m.quad([A,asterHeight(cell,A,z)+.045,z],[D,asterHeight(cell,D,q)+.045,q],[C,asterHeight(cell,C,q)+.045,q],[B,asterHeight(cell,B,z)+.045,z]);
   }
  }
 });
 things.push(terrain);
 // Layered cliffs flank the route; the openings between them expose a farther,
 // higher skyline rather than a uniform circular boundary.
 const massif=cell===0?[[-30,-24,0,1.04],[31,-37,2,.94],[-38,24,1,.73],[42,31,0,.58]]:[[-31,-23,2,.98],[29,-31,1,1.05],[-41,24,0,.77],[40,29,2,.64]];
 massif.push([-16.8,-51,0,.58],[16.6,-48,1,.52]);
 for(const [x,z,v,scale] of massif)things.push({...cliffs[v],at:at(cell,x,z,-1),turn:cell?12:-9,scale});
 for(const s of [-1,1]){
  for(let i=0;i<20;i++){
   const z=-51+i*5.4+3.9*Math.sin(i*2.31+s+cell),x=s*(21.0+7.5*Math.sin(i*.43+cell+s)+5.0*(i%3));
   things.push({...columns[(i+cell)%5],at:at(cell,x,z,-.08),turn:i*37+s*12,scale:.72+(i%5)*.18});
   if(i%3!==1)things.push({...columns[(i+2+cell)%5],at:at(cell,x+s*(1.35+(i%4)*.24),z+1.1+Math.sin(i),-.1),turn:i*29,scale:.45+(i%4)*.16});
  }
  // Clusters stay beside the wash where the narrow moisture zone is plausible.
  for(let i=0;i<32;i++){
   const z=-53+i*3.35+Math.sin(i*2.3+s),x=routeX(cell,z)+s*(7.4+2.2*Math.sin(i*1.13+cell)+.35*(i%3));
   if((z>18&&z<29&&x>5)||(z>-44&&z<-35&&x<0)||Math.hypot(x-(cell?-9:9),z-(cell?8:-5))<2.8)continue;
   for(let k=0;k<3;k++){const xx=x+s*k*.52,zz=z+.41*k;things.push({...crown[(i+k)%3],at:at(cell,xx,zz,.02),turn:i*47+k*87,scale:.56+(i%4)*.14});}
  }
  for(const z of [-43,-21,11,38]){const x=routeX(cell,z)+s*(6.4+Math.sin(z*.31));things.push({...reeds,at:at(cell,x,z,.02),turn:z*13+s*20,scale:.85+(Math.abs(z)%4)*.09});}
  for(const z of [-45,-28,-12,8,25,42]){const x=routeX(cell,z)+s*5.1;things.push({...cairn,at:at(cell,x,z,.045)});}
 }
 const site=cell===0?[9,24]:[-9,-39],survey=cell===0?[-7,-25]:[7,-33];
 things.push({...shade,at:at(cell,...site,.10)},{...marker,at:at(cell,...survey,.05)},{...fieldSeat,at:at(cell,cell?-9:9,cell?8:-5,.05),turn:cell?90:-90});
 if(cell===0)things.push({...arch,at:at(cell,routeX(cell,-13),-13,.02)});
 else {
  // A larger fractured ridge formation, opening the view along the central wash.
  things.push({...arch,at:at(cell,routeX(cell,-9),-9,.02),turn:12,scale:1.22});
  // Layered rock terraces flank the wash beyond the arch.
  for(const s of [-1,1])for(let j=0;j<12;j++)things.push({...columns[(j+2)%5],at:at(cell,s*(17+j*.7),-17-j*2.0,-.14),turn:j*61,scale:1.0+j*.055});
 }
 const links=cell===0?[[0,57],[0,-56]]:[[0,56],[0,-56]];
 for(const [x,z] of links)things.push({...gate,at:at(cell,x,z,.05)});
 return {name:cell?'Aster Split Ridge':'Aster Salt Basin',things,ground:{shape:'flat',material:'sand',size:180},time:cell?'golden hour':'morning',weather:'haze',fog:cell?.022:.016};
}
function frontierWorld(c,make,door,sym){
 const id=c?'aster-ridge':'aster-basin',site=c?[-9,-39]:[9,24],survey=c?[7,-33]:[-7,-25], [sx,sz]=site;
 const back=c?['aster-basin','ridge']:['railway','aster'];
 const next=c?['railway','aster']:['aster-ridge','start'];
 return make(id,{name:c?'Aster // Split Ridge':'Aster // Salt Basin',address:c?'FR 02':'FR 01',about:c?'The escarpment and its quiet signal':'A weathered world beyond the transit line',layer:'The Frontier',family:'frontier',bounds:[-60,60,-59,59],high:24,low:-1.5,sound:'field',
 anchors:{start:[0,51,P],ridge:[0,-49,0]},links:{
 back:door(0,c?56:57,P,back,c?'Back to Salt Basin':'Return to Bay Line',{w:4.6,h:3,reach:2.5}),
 next:door(0,-56,0,next,c?'Return to Bay Line':'Pass to Split Ridge',{w:4.6,h:3,reach:2.5}),
 shelter:sym(sx,sz+3.1,['railway','aster'],'Step out · Bay Line',{reach:1.8})},
 things:{vista:{at:[c?-9:9,c?8:-5],seat:[.60,c?P/2:-P/2],label:'Sit at the mineral viewpoint'},west:{at:[sx-2.2,sz],seat:[.67,P/2],label:'Rest in the shade'},east:{at:[sx+2.2,sz],seat:[.67,-P/2],label:'Rest in the shade'},
 drink:{at:[sx,sz-1.8],act:'order',what:['Second moon'],label:'Share a drink'},
 survey:{at:survey,act:'survey',label:'Read the field survey',reach:2.3,note:c?'SPLIT RIDGE / The vertical seams record cooling; the broad wash erodes between the stone ribs. The silver crowns collect along its margins.':'SALT BASIN / Fine sediment gathers along the shallow channel. Wind cuts the exposed basalt into ribs. Silver crowns occupy the surviving moisture band.'}},
 signs:[[c?'SPLIT RIDGE':'ASTER BASIN',0,3.4,56.8,180,.36],[c?'BAY LINE':'SPLIT RIDGE',0,3.4,-55.8,0,.36],['FIELD SHADE',sx,2.25,sz+2.5,0,.30],['SURVEY',survey[0],1.65+asterHeight(c,...survey),survey[1],0,.18]],
 look:{style:'painted',ink:'#403d36',gain:c?[1.08,.99,.89]:[1.07,1,.93],vig:[.04,.08,.16],haze:.0012,air:.003,light:1},spec:()=>fieldSpec(c)});
}
export function attachFrontier(worlds,make,door,sym){
 const line=worlds.railway;
 line.anchors.aster=[3,30,-P/2];
 line.links.aster=sym(4.6,26.8,['aster-basin','start'],'Aster Frontier',{reach:2.1});
 const prior=line.spec;line.spec=()=>{const s=prior();s.things.push({...gate,at:[4.6,.04,26.8],scale:.45});return s;};
 worlds['aster-basin']=frontierWorld(0,make,door,sym);
 worlds['aster-ridge']=frontierWorld(1,make,door,sym);
}
