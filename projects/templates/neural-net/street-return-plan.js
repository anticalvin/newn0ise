// Return Court, CH 01. Shared metre-space plan; renderer and movement consume the same measurements.
// A normal open arch and ordinary room doorway, never a new reality/portal.
const PI=Math.PI;
export const RETURN_COURT=Object.freeze({west:-36.0,east:-17,z0:-5.5,z1:12.5,gate0:-3.9,gate1:-.3,gateZ:-2.1,floor:.16});
const R=RETURN_COURT;
const box=(id,x,z,w,d,h,col,y=R.floor,solid=true)=>({id,at:[x,y,z],size:[w,h,d],col,solid});
const span=(id,x,z0,z1,w,h,col,y=R.floor,solid=true)=>box(id,x,(z0+z1)/2,w,z1-z0,h,col,y,solid);
// Retain the old west courtyard back wall, cutting only one 3.6m width at ground level.
export const RETURN_GATE=[
 span('old-south',-17,-5.5,R.gate0,.6,13,'#5a3a4a',0),
 span('old-north',-17,R.gate1,12.5,.6,13,'#5a3a4a',0),
 span('old-lintel',-17,R.gate0,R.gate1,.6,9.2,'#5a3a4a',3.8,false),
];
// Exterior perimeter + actual walk-in Letter Hall, 6.6 × 8.5m; frontage includes a physical door void.
// Building back / side walls and room roof have no token destination or teleport.
export const RETURN_WALLS=[
 box('west',-36.35,3.5,.7,18.7,10.4,'#596160',0),
 box('south',-26.7,-5.72,19.4,.66,10.8,'#735c4c',0),
 box('north',-26.7,12.72,19.4,.66,8.6,'#595569',0),
 box('hall-west',-35.3,7.55,.26,8.5,3.86,'#4f7772'),
 box('hall-south',-31.95,3.32,6.7,.26,3.86,'#806653'),
 box('hall-north',-31.95,11.78,6.7,.26,3.86,'#40716e'),
 span('hall-front-south',-28.6,3.32,5.95,.26,3.86,'#5e7975'),
 span('hall-front-north',-28.6,8.65,11.78,.26,3.86,'#5e7975'),
 span('hall-front-top',-28.6,5.95,8.65,.26,1.03,'#806b55',2.99,false),
 box('hall-roof',-31.95,7.55,7.05,8.85,.24,'#5a5149',4.02,false),
 // South service kiosk is a physically open counter alcove, not another falsely accessible building.
 box('kiosk-back',-25.0,-5.24,6.5,.30,3.20,'#70554a'),
 box('kiosk-side-a',-28.25,-4.12,.26,2.44,3.20,'#655048'),
 box('kiosk-side-b',-21.75,-4.12,.26,2.44,3.20,'#655048'),
 box('kiosk-roof',-25,-4.05,6.9,2.95,.20,'#755f4c',3.42,false),
];
const chair=(id,x,z,yaw,inside=false)=>({id,x,z,yaw,inside,kind:'chair',r:.38,seat:.49});
const bench=(id,x,z,yaw)=>({id,x,z,yaw,inside:false,kind:'bench',r:.38,seat:.47});
// Single person-sized chairs; benches share a physical bench object but have separate seat IDs.
export const RETURN_SEATS=[
 chair('court-east',-23.08,5.2,-PI/2),chair('court-west',-25.92,5.2,PI/2),
 chair('court-south',-24.5,3.78,0),chair('court-north',-24.5,6.62,PI),
 bench('court-bench-a',-20.35,10.68,PI),bench('court-bench-b',-21.63,10.68,PI),
 chair('hall-s1',-31.71,9.0,PI/2,true),chair('hall-s2',-29.85,9.0,-PI/2,true),
 chair('hall-s3',-31.71,10.68,PI/2,true),chair('hall-s4',-29.85,10.68,-PI/2,true)
];
export const RETURN_ROUNDS=[
 {id:'court-table',x:-24.5,z:5.2,r:.86,h:.79},
 {id:'hall-table-a',x:-30.78,z:9.0,r:.39,h:.70},
 {id:'hall-table-b',x:-30.78,z:10.68,r:.39,h:.70},
 {id:'planter-east',x:-19,z:8.85,r:.48,h:.68},
 {id:'planter-west',x:-33.7,z:1.1,r:.62,h:.68},
];
export const RETURN_FURNITURE=[
 box('hall-shelf',-34.63,8.6,.5,4.72,2.45,'#75543c'),
 box('hall-counter',-33.8,4.44,2.15,.7,.98,'#795a3f'),
 box('kiosk-counter',-25,-3.99,4.95,.62,.98,'#684d3e'),
 box('kiosk-shelf',-25,-4.89,5.1,.42,2.15,'#815e47'),
 box('bench-proxy',-20.99,10.68,2.65,.68,.47,'#72543e'),
 // Slim structural supports of the open-air canopy, not arbitrary blockers.
 ...[-27.4,-21.6].flatMap(x=>[2.1,8.05].map(z=>box('canopy-post',x,z,.18,.18,3.75,'#4c5656')))
];
export const RETURN_THINGS=Object.fromEntries([
 ...RETURN_SEATS.map(s=>[s.id,{at:[s.x,s.z],seat:[s.seat,s.yaw],label:s.inside?'Sit · Letter Hall':'Sit · Return Court',reach:1.5}]),
 ['return-tea',{at:[-33.8,5.55],label:'Pour tea · Letter Hall',act:'order',what:['Evening tea','Mint tea','Honeybush'],reach:1.55}],
 ['return-note',{at:[-25,-3.1],label:'Pick a postcard',act:'fortune',reach:1.5}]
]);
export const RETURN_NEIGHBOURS={
 returnkeeper:{name:'Ari of Letter Hall',sector:'street',body:'casual',tint:'#a87842',path:[[-33.4,5.9],[-32.6,6.7],[-33.4,7.35]],wait:5,speed:.82,lines:['The street carries on through the arch.','The tables outside are for everyone.','Have some tea. No hurry.']},
 returnreader:{name:'Noa',sector:'street',body:'neighbour',tint:'#597d72',path:[[-19.5,.2],[-20.5,2.7],[-19.7,5.4],[-20.5,2.7]],wait:7,speed:.72,lines:['I always come back through the old clock courtyard.','The postcards go nowhere. That is why I collect them.']}
};
export const streetWestAllowed=z=>z>R.z0&&z<R.z1;
export function attachReturnCourt(street){
 const kept=street.solid.filter(c=>!(c[0]==='b'&&c[1]===-17&&c[2]===3.5&&c[3]===.6&&c[4]===9));
 // Exact matching of the old wall is intentional: a changed base must not silently drop other solids.
 if(kept.length!==street.solid.length-1)throw Error('Return Court requires original west courtyard wall');
 const body=q=>['b',q.at[0],q.at[2],q.id.startsWith('old-')?.6:q.size[0]/2,q.size[2]/2];
 street.solid=[...kept,...[...RETURN_GATE,...RETURN_WALLS,...RETURN_FURNITURE].filter(q=>q.solid).map(body),
 ...RETURN_ROUNDS.map(q=>['c',q.x,q.z,q.r]),...RETURN_SEATS.filter(s=>s.kind==='chair').map(s=>['c',s.x,s.z,s.r])];
 street.bounds=[R.west,street.bounds[1],street.bounds[2],street.bounds[3]];
 street.floors.push([R.west-.6,R.east,R.z0-.3,R.z1+.3,R.floor]);
 Object.assign(street.things,RETURN_THINGS);
}
