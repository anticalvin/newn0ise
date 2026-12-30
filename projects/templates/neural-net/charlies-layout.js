// Charlie's fixed social clusters. The same footprint provides collision, seats
// and actual model placement; no extra realm, client-local seats or scripted warp.
const chair=(id,x,z,yaw,kind='dining')=>({id,x,z,yaw,kind,h:kind==='lounge'?.46:.50,r:kind==='lounge'?.51:.43});
export const CHARLIES_SEATS=Object.freeze([
 chair('booth-c0',-6.67,3.18,.08),chair('booth-c1',-5.23,3.18,-.08),
 chair('booth-c2',-1.97,3.18,.08),chair('booth-c3',-.53,3.18,-.08),
 chair('listen-c0',2.05,1.90,.57,'lounge'),chair('listen-c1',3.45,1.90,.57,'lounge'),
 chair('listen-c2',4.85,1.90,.57,'lounge'),chair('listen-c3',9.28,3.09,-Math.PI/2,'lounge'),
]);
export const CHARLIES_SIDE_TABLES=Object.freeze([{x:2.75,z:2.23,r:.16},{x:4.15,z:2.23,r:.16},{x:9.76,z:3.69,r:.17}]);
export const CHARLIES_NEW_SOLID=Object.freeze([...CHARLIES_SEATS.map(q=>['c',q.x,q.z,q.r]),...CHARLIES_SIDE_TABLES.map(q=>['c',q.x,q.z,q.r]),['b',5.0,7.0,.23,.185],['b',7.0,7.0,.23,.185]]);
export const CHARLIES_NEW_THINGS=Object.freeze(Object.fromEntries(CHARLIES_SEATS.map(q=>[q.id,{at:[q.x,q.z],seat:[q.h,q.yaw],label:q.kind==='lounge'?'Sit · listen':'Sit · booth',reach:1.48}])));
export function chairStand(q){return {x:q.x+Math.sin(q.yaw)*.85,z:q.z+Math.cos(q.yaw)*.85};}
