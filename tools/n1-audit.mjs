import fs from 'node:fs';import {HeightField,terrainGeometry,landMask,press} from '../projects/templates/open-world/terrain.js';import {carveRoads,meetDecks,roadGeometries,resample,carriageWidth,toGeometry,CLASSES} from '../projects/templates/open-world/roads.js';import {Decks,level,StreetFloor} from '../projects/templates/open-world/decks.js';
const all=new Map();for(const f of fs.readdirSync('fixtures').filter(q=>/^(capetown|johannesburg)_/.test(q))){const d=JSON.parse(fs.readFileSync('fixtures/'+f)),hf=new HeightField(d),T=d.size,H=(x,z)=>hf.at(Math.max(0,Math.min(T,x)),Math.max(0,Math.min(T,z)));if(hf.baked)meetDecks(hf,d);else carveRoads(hf,d);const decks=new Decks(),roads=roadGeometries(d,H,new Set(),decks),geom=terrainGeometry(hf,landMask(d),1);press(geom,hf,[roads.major,roads.minor]);all.set(f.replace('.json',''),{d,hf,decks,roads,H});}
const totals={ways:0,deck:0,badDeckLength:0,bridgeUnbaked:0,samples:0,missing:0,raised:0,terrainAbove:0,drop:0,ends:0},bad=[],ends=new Map();
for(const [file,{d,hf,H,decks,roads}] of all){
 const walls=[...new Set([...decks.walls.values()].flat())],rlist=d.roads.filter(r=>r.ref==='N1'||r.c==='motorway_link');if(!rlist.length)continue;
 for(const r of rlist){totals.ways++;const pts=[];for(let i=0;i<r.p.length;i+=2)pts.push([r.p[i]/10,r.p[i+1]/10]);const sub=resample(pts,r.deck?5:3),isDeck=!!r.deck&&r.deck.length===sub.length;if(r.deck){totals.deck++;if(!isDeck)totals.badDeckLength++;}if(r.bridge&&!isDeck)totals.bridgeUnbaked++;
 const origin=[d.tx*d.size,d.tz*d.size],city=file.split('_')[0];for(const [e,p] of [[0,sub[0]],[1,sub.at(-1)]]){const k=city+':'+Math.round((p[0]+origin[0])*10)+':'+Math.round((p[1]+origin[1])*10),y=isDeck?r.deck[e?r.deck.length-1:0]/100:H(...p),rec={file,id:r.id,e,p,y,deck:isDeck,ref:r.ref,c:r.c,dir:e?[sub.at(-2)[0]-p[0],sub.at(-2)[1]-p[1]]:[sub[1][0]-p[0],sub[1][1]-p[1]],half:carriageWidth(r)*.5};(ends.get(k)||ends.set(k,[]).get(k)).push(rec);}
 if(!isDeck)continue;let last=null,prefer=null;
 for(let i=1;i<sub.length;i++){const a=sub[i-1],b=sub[i],N=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.75),dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);
 for(let j=0;j<=N;j++){const f=j/N,x=a[0]+dx*f,z=a[1]+dz*f,expected=(r.deck[i-1]*(1-f)+r.deck[i]*f)/100+.09,g=H(x,z);
 if(x<0||x>=1000||z<0||z>=1000)continue;
 for(const off of [0,-carriageWidth(r)*.3,carriageWidth(r)*.3]){const u=x-dz/L*off,v=z+dx/L*off,ground=H(u,v),y=decks.at(u,v,ground,expected,r.id);totals.samples++;
 if(y===ground&&Math.abs(ground-expected)>1){totals.missing++;bad.push({kind:'missing',file,id:r.id,u,v,expected,ground,y});}
 else if(y-expected>.5){totals.raised++;bad.push({kind:'raised',file,id:r.id,u,v,expected,ground,y});}
 const buried=hf.seen(u,v)-y;if(buried>.10&&buried<3){totals.terrainAbove++;bad.push({kind:'terrain',file,id:r.id,u,v,buried,y});}
 if(off===0){const contact={},h=level([[decks,u,v]],ground,last??expected,undefined,prefer,contact);prefer=contact.way??null;if(last!=null&&last-h>.7){totals.drop++;bad.push({kind:'drop',file,id:r.id,u,v,last,h,expected,ground});}last=h;}
 }
 } }
 }
 console.log(file,'ways',rlist.length,'unique barrier segments',walls.length);
}
let seam=[];for(const l of ends.values())for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const a=l[i],b=l[j],ax=a.dir[0],az=a.dir[1],bx=b.dir[0],bz=b.dir[1],cos=(ax*bx+az*bz)/(Math.hypot(ax,az)*Math.hypot(bx,bz));if(cos<-.9&&Math.abs(a.y-b.y)>.35){seam.push({a,b,delta:Math.abs(a.y-b.y)});}}
console.log(totals);console.log('bad sample examples',bad.filter(r=>r.kind==='drop').slice(0,8),bad.filter(r=>r.kind==='missing').slice(0,6),bad.filter(r=>r.kind==='raised').sort((a,b)=>b.y-b.expected-a.y+a.expected).slice(0,5));console.log('seam > .35m',seam.sort((a,b)=>b.delta-a.delta).slice(0,6));
fs.writeFileSync('audit.json',JSON.stringify({totals,bad,seam},null,2));
