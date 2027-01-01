// Audit exact packed N1/rail intersections. Use --cached on sparse partial
// clones to avoid fetching unrelated data. Reports map grade tags, NOT
// surveyed heights or whether an untagged crossing is a lawful level crossing.
// Usage: node tools/world/rail-road-audit.mjs [--cached]
import {execFileSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
import {decode} from '../../projects/templates/open-world/country.js';
const root='data/world/za/country/',cached=process.argv.includes('--cached'),git=(a,opts={})=>execFileSync('git',a,{encoding:'utf8',maxBuffer:40e6,...opts});
const tree=git(['ls-tree','-r','HEAD',root]).trim().split('\n').map(line=>{const [h,path]=line.split('\t');return {sha:h.split(' ')[2],path};}).filter(r=>r.path.endsWith('.n0c'));
const available=new Set(cached?git(['cat-file','--batch-check=%(objectname) %(objecttype)'],{input:tree.map(r=>r.sha).join('\n')+'\n',env:{...process.env,GIT_NO_LAZY_FETCH:'1'}}).trim().split('\n').filter(s=>s.endsWith(' blob')).map(s=>s.split(' ')[0]):tree.map(r=>r.sha));
const totals={available:available.size,countryCells:tree.length,n1Cells:0,n1Ways:0,railWays:0,railOver:0,roadOver:0,bothTagged:0,neitherTagged:0,tunnelTagged:0},reported=[];
for(const {path,sha} of tree){if(!available.has(sha))continue;
 const D=decode(gunzipSync(git(['show','HEAD:'+path],{encoding:'buffer'}))),L=D.lines,roads=[],rails=[],bins=new Map(),C=2048,key=(x,y)=>x+','+y;
 for(let i=0,o=0;i<L.n;i++){const n=L.count[i],nm=D.names[L.name[i]]||'',ref=nm.split('|')[1]||'',flag=L.flag[i];
  if(L.cls[i]===16||L.cls[i]<15&&/\bN1\b/.test(ref)){const p=Array.from({length:n},(_,j)=>[L.x[o+j],L.y[o+j]]),w={i,p,nm,flag};(L.cls[i]===16?rails:roads).push(w);}o+=n;}
 if(!roads.length)continue;totals.n1Cells++;totals.n1Ways+=roads.length;totals.railWays+=rails.length;
 function eachBin(a,b,fn){for(let x=Math.floor(Math.min(a[0],b[0])/C);x<=Math.floor(Math.max(a[0],b[0])/C);x++)for(let y=Math.floor(Math.min(a[1],b[1])/C);y<=Math.floor(Math.max(a[1],b[1])/C);y++)fn(key(x,y));}
 for(const road of roads)for(let j=1;j<road.p.length;j++){const a=road.p[j-1],b=road.p[j],seg={road,a,b};eachBin(a,b,k=>(bins.get(k)||bins.set(k,[]).get(k)).push(seg));}
 const [row,col]=path.slice(root.length,-4).split('_').map(Number),seen=new Set();
 for(const rail of rails)for(let i=1;i<rail.p.length;i++){const a=rail.p[i-1],b=rail.p[i],dx=b[0]-a[0],dz=b[1]-a[1],segs=new Set();eachBin(a,b,k=>{for(const seg of bins.get(k)||[])segs.add(seg);});
  for(const {road,a:c,b:d} of segs){const ex=d[0]-c[0],ez=d[1]-c[1],det=dx*ez-dz*ex;if(!det)continue;const t=((c[0]-a[0])*ez-(c[1]-a[1])*ex)/det,u=((c[0]-a[0])*dz-(c[1]-a[1])*dx)/det;if(t<0||t>1||u<0||u>1)continue;
   const x=a[0]+dx*t,z=a[1]+dz*t,id=rail.i+','+road.i+','+Math.round(x)+','+Math.round(z);if(seen.has(id))continue;seen.add(id);
   const rb=!!(rail.flag&2),hb=!!(road.flag&2),kind=rail.flag&16||road.flag&16?'tunnelTagged':rb&&hb?'bothTagged':rb?'railOver':hb?'roadOver':'neitherTagged';totals[kind]++;
   if(kind==='railOver')reported.push({cell:row+'_'+col,rail:rail.i,road:road.i,lat:+((row+z/65535)*.25).toFixed(6),lon:+((col+x/65535)*.25).toFixed(6)});
  }
 }
}
console.log(JSON.stringify({totals,taggedRailOverN1:reported},null,2));
