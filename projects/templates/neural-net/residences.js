// Additional residences are private, device-local rooms. The existing shared Home stays exactly as it was.
import {residenceArt,residenceSeats} from './residence-art.js';
import {gameStorage} from '../../../src/core/game-storage.js';
export const RESIDENCE_STORE='n0.neural-residences.v1';
const PI=Math.PI, box=(x,y,z,w,h,d,material,opts={})=>({shape:'box',at:[x,y,z],size:[w,h,d],material,...opts}), kit=(k,x,z,o={},y=0)=>({kit:k,at:[x,y,z],...o});
export const RESIDENCES=Object.freeze({
 sulphur:{id:'sulphur',name:'Sulphur Street',region:'Civilization · The Surface',description:'Your original apartment overlooking the city. Existing shared home and invitations are unchanged.',shared:true},
 ridge:{id:'ridge',name:'Signal Ridge',region:'Frontier · The Long Road',description:'A timber shelter at the edge of the Long Road, looking into a valley of blue peaks and signal lights.',furnish:{x:6.35,z0:-7.5,z1:3.75,y:2.8}},
 tide:{id:'tide',name:'Tideglass House',region:'Civilization · Bay Line headland',description:'A pale-stone reading pavilion above the water, open to a distant breakwater and lighthouse.',furnish:{x:6.35,z0:-7.5,z1:3.75,y:2.8}},
 ring:{id:'ring',name:'Ring House',region:'Frontier · Signal Ridge annex',description:'A separate timber home with an open carved-fretwork threshold, circular opening and intimate adjoining dining room. Its furnishings are independent of Signal Ridge.',furnish:{x:6.35,z0:-7.5,z1:3.75,y:2.8}}
});
const keyOf=id=>Object.hasOwn(RESIDENCES,id)&&!RESIDENCES[id].shared;
export const residenceAddress=id=>keyOf(id)?'private:residence:'+id:null;
const valid=(n,a,b)=>typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b;
function blank(){return {format:2,primary:'sulphur',properties:{ridge:{rev:0,things:[]},tide:{rev:0,things:[]},ring:{rev:0,things:[]}}};}
export function checkedFurnishing(id,list) {
 const B=RESIDENCES[id]?.furnish;if(!B||!Array.isArray(list)||list.length>80)throw Error('Invalid residence furnishings.');
 return list.map(t=>{if(!t||typeof t.p!=='string'||!/^[a-z0-9_]{1,40}$/.test(t.p)||!valid(t.x,-B.x,B.x)||!valid(t.y,0,B.y)||!valid(t.z,B.z0,B.z1)||!valid(t.r,-PI*2,PI*2)||!valid(t.s,.2,3))throw Error('Keep furnishings within the room.');
 // Arrival and physical exit have an unobstructed one-metre corridor.
 if(Math.abs(t.x)<.95+3.2*t.s&&Math.abs(t.z-3.75)<1.15+3.2*t.s)throw Error('Keep the entrance clear.');
 return {p:t.p,x:t.x,y:t.y,z:t.z,r:t.r,s:t.s};});
}
export class ResidenceStore {
 constructor(storage=gameStorage){this.storage=storage;}
 read(){const raw=this.storage.getItem(RESIDENCE_STORE);if(raw==null)return blank();let j;try{j=JSON.parse(raw);}catch{throw Error('Residence data is damaged; no changes were written.');}if(![1,2].includes(j?.format)||!Object.hasOwn(RESIDENCES,j.primary)||j.format===1&&j.primary==='ring')throw Error('Unrecognized residence data; no changes were written.');const q=blank();q.primary=j.primary;for(const id of (j.format===1?['ridge','tide']:['ridge','tide','ring'])){const p=j.properties?.[id];if(!p||!Number.isSafeInteger(p.rev)||p.rev<0)throw Error('Residence revision is invalid.');q.properties[id]={rev:p.rev,things:checkedFurnishing(id,p.things)};}return q;}
 write(q){this.storage.setItem(RESIDENCE_STORE,JSON.stringify(q));}
 primary(id){if(!Object.hasOwn(RESIDENCES,id))throw Error('Unknown residence.');const q=this.read();q.primary=id;this.write(q);return id;}
 property(id){if(!keyOf(id))throw Error('This is the original shared home.');return this.read().properties[id];}
 save(id,rev,things){const q=this.read(),old=q.properties[id];if(!old)throw Error('Unknown residence.');if(old.rev!==rev)throw Error('Another tab changed this room. Reopen it before editing.');const next={rev:rev+1,things:checkedFurnishing(id,things)};q.properties[id]=next;this.write(q);return next;}
}
// Each house is physically built in the same coordinate frame, but roof, furnishing, façade, terrain, water and view are authored per location.
export function residenceSpec(id){
 if(!keyOf(id))throw Error('Unknown local residence.');
 const coast=id==='tide',ringHouse=id==='ring',wall=coast?'limestone':'oldplanks',frame=coast?'whitewood':'darkwood',floor=coast?'floortiles':'oak',H=3.25,ts=[];
 const add=(...a)=>ts.push(...a);
 // Entrance through an actual 1.9 m opening, stone threshold, exposed jambs, rear apertures and terrace.
 add(box(0,-.12,0,14,.18,9,floor),box(0,-.12,-6,14,.18,3,coast?'slate':'planks'),box(-4.15,0,4.5,5.7,H,.24,wall),box(4.15,0,4.5,5.7,H,.24,wall),box(0,2.5,4.5,2.6,.75,.24,wall),box(-1,0,4.5,.13,H,.3,frame),box(1,0,4.5,.13,H,.3,frame),box(0,0,4.48,1.9,.04,.5,'brass'));
 for(const x of [-7,7]){add(box(x,0,0,.24,H,9,wall));for(const z of [-3.8,0,3.8])add(box(x,0,z,.38,H,.24,frame));}
 // The view-facing opening is three broad bays, with low sill and full-height walk-through in the centre.
 for(const x of [-6.7,-2.5,2.5,6.7])add(box(x,0,-4.5,.23,H,.3,frame));
 add(box(-4.6,0,-4.5,4.1,.42,.28,wall),box(4.6,0,-4.5,4.1,.42,.28,wall),box(0,2.84,-4.5,13.8,.36,.28,frame));
 for(let i=0;i<8;i++)add(box(-6.2+i*1.77,0,-7.45,.12,1.02,.12,coast?'steel':'oak'));
 add(box(0,.96,-7.45,14.2,.12,.14,coast?'steel':'oak'),box(-7,.85,-6,.12,.12,3,'steel'),box(7,.85,-6,.12,.12,3,'steel'));
 // Dissimilar roofs: low laminated flat roof in Tideglass, cross-sawn pitched roof with standing seams on Signal Ridge.
 if(coast){add(box(0,H,-.4,15.5,.25,11.2,'limestone'),box(0,H+.23,-.4,15.7,.14,11.4,'steel'));for(let x=-6;x<=6;x+=1.2)add(box(x,H-.16,0,.11,.16,9.6,'whitewood'));}
 else {for(const side of [-1,1]){add(box(side*3.7,4.32,0,8,.2,10.6,'darkwood',{turn:[0,0,side*-16]}));for(let z=-4.8;z<=4.8;z+=.4)add(box(side*3.7,4.45,z,8,.1,.05,'steel',{turn:[0,0,side*-16]}));}add(box(0,5.45,0,.18,.16,10.8,'steel'));for(let z=-4;z<=4;z+=2)add(box(0,3.02,z,13.5,.19,.16,'darkwood'));for(const z of [-4.52,4.52])for(let i=0;i<8;i++)add(box(0,3.22+i*.255,z,Math.max(.3,13.8-i*1.73),.255,.16,'oldplanks'));}
 // The furniture/objects are separately authored by residence identity.
 add(...residenceArt(coast,ringHouse));
 // Physical door control by the entrance, small low marker; private residence does not provide a shared portal.
 add(box(-.95,1.0,4.12,.18,.3,.08,'brass'),box(-.95,1.17,4.06,.12,.04,.05,{from:'lampwarm',glow:'#f5d493',power:1.5}));
 // Local landscape carries visual evidence of the named geographic destination.
 if(coast){for(let i=0;i<7;i++)add(kit('rock',-20+i*6,-22,{size:3.2,material:'slate'},-1));for(let x=-28;x<30;x+=3.1)add(box(x,-2.7,-43,2.7,.7,3.4,'rawconcrete'));add(kit('lighthouse',-24,-51,{scale:.7},-2));for(const x of [-12,12])for(let z=-13;z<10;z+=6)add(kit('reeds',x,z,{height:1.2}));}
 else {for(const [x,z,h] of [[-13,-12,8],[13,-15,10],[-17,-25,12],[20,-25,9],[-15,0,7],[17,4,11]])add(kit('pine',x,z,{height:h},-1));for(let x=-44;x<48;x+=12)add(kit('rock',x,-32,{size:3+Math.abs(x)%3,material:'rock'},-1));add(box(0,-.05,-32,105,.14,4.2,'asphalt'));for(let x=-45;x<50;x+=5)add(box(x,.095,-32,2.4,.018,.12,'whitepaint'));for(const x of [-20,22]){add(box(x,0,-34,.38,8,.38,'steel'),box(x-1.5,7.8,-34,3.4,.18,.18,'steel'),box(x,8.2,-34,.16,.7,.16,{from:'lampwarm',glow:'#da7a51',power:2}));}}
 return {name:RESIDENCES[id].name,time:coast?'morning':'sunset',weather:coast?'clear':'haze',seed:coast?177:293,ground:{shape:coast?'coast':'mountains',size:800,height:coast?6:70,material:coast?'sand':'grass',flat:[[0,-1,25,0]]},...(coast?{water:{level:-2.1,material:'sea',size:800}}:{}),things:ts,lamps:[{at:[-4,2.6,1.5],color:'#ffd7a5',power:5},{at:[3.5,2.2,-1],color:'#ffe2ac',power:4}]};
}
export function residenceManifest(id){
 const R=RESIDENCES[id];if(!keyOf(id))throw Error('Unknown local residence.');
 return {name:R.name,address:'PRIVATE · '+(id==='ring'?'RING':id==='ridge'?'RIDGE':'TIDE'),layer:R.region,about:R.description,private:true,residence:id,bounds:[-15,15,-14,11],high:8,anchors:{start:[0,3.1,PI]},links:{},things:{arrange:{at:[-3,1.5],label:'Arrange this residence',act:'arrange',reach:2.6},exit:{at:[0,4.35],label:'Return to the line',act:'residenceExit',reach:1.7},...residenceSeats(id==='tide',id==='ring')},look:{style:id==='ring'?'console2':'film',ink:id!=='tide'?'#252337':'#152c36',light:.75},sound:id!=='tide'?'field':'room',spec:()=>residenceSpec(id)};
}
