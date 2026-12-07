// Writes data/geomap-sample.json: a SYNTHETIC town (not real map data) in Overpass JSON shape plus an elevation grid, so the Map feature and its tests work offline.
// Run: node tools/make-geomap-sample.mjs
import {writeFileSync,mkdirSync} from 'node:fs';
import {unproject} from '../src/geomap.js';
const lat=52,lon=5,R=250,un=unproject(lat,lon),g=(pts)=>pts.map(([x,z])=>{const [la,lo]=un(x,z);return {lat:+la.toFixed(6),lon:+lo.toFixed(6)};});
const els=[];let id=1;
const way=(tags,pts)=>els.push({type:'way',id:id++,tags,geometry:g(pts)});
const rect=(x,z,w,d)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d],[x,z]];
// street grid (residential) with one main road
for(let i=-3;i<=3;i++){way({highway:i===0?'primary':'residential',name:'Street '+i},[[i*60,-230],[i*60,230]]);way({highway:i===0?'secondary':'residential'},[[-230,i*60],[230,i*60]]);}
way({highway:'footway'},[[-200,-200],[-60,-110],[40,-150]]);
// blocks of buildings, skipping the park and the pond
let n=0;for(let bx=-3;bx<3;bx++)for(let bz=-3;bz<3;bz++){
  if(bx===1&&bz===1)continue;if(bx===-2&&bz===-2)continue;
  const x0=bx*60+8,z0=bz*60+8;
  for(let a=0;a<2;a++)for(let b=0;b<2;b++){n++;const tags={building:n%5===0?'apartments':'house'};if(n%3===0)tags['building:levels']=String(2+n%6);if(n%7===0)tags.height=String(12+n%20);
    way(tags,rect(x0+a*22,z0+b*22,18+(n%3)*2,16+(n%4)*2));}
}
way({leisure:'park',name:'Park'},[[68,68],[112,68],[112,112],[68,112],[68,68]]);
way({natural:'water',name:'Pond'},[[-150,-150],[-120,-158],[-95,-140],[-105,-112],[-140,-108],[-150,-150]]);
way({waterway:'stream'},[[-250,170],[-120,150],[0,175],[130,160],[250,185]]);
way({landuse:'grass'},[[-230,170],[-180,170],[-180,230],[-230,230],[-230,170]]);
const n2=33,h=[];for(let j=0;j<n2;j++)for(let i=0;i<n2;i++){const x=-R+i*2*R/(n2-1),z=-R+j*2*R/(n2-1);h.push(+(40+22*Math.exp(-((x-100)**2+(z+120)**2)/(2*90**2))+4*Math.sin(x/70)*Math.cos(z/90)).toFixed(2));}
mkdirSync('data',{recursive:true});
writeFileSync('data/geomap-sample.json',JSON.stringify({name:'Sample town (synthetic)',synthetic:true,lat,lon,radius:R,osm:{elements:els},elev:{n:n2,h}}));
console.log('sample written:',els.length,'features');
