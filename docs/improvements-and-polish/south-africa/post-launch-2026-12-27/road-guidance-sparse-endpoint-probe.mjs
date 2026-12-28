import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,relative} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {registerHooks} from 'node:module';
const root=resolve(process.argv[2]||'.'), rel='projects/templates/open-world/', source=new Set();
registerHooks({resolve(spec,ctx,next){const r=next(spec,ctx);if(r.url.startsWith('file:')){const p=relative(root,fileURLToPath(r.url));if(!p.startsWith('..')&&!p.startsWith('node_modules/'))source.add(p);}return r;}});
const {Router,roadEnd,nextTurn,far,clock}=await import(pathToFileURL(resolve(root,rel+'router.js')).href);
const {decode}=await import(pathToFileURL(resolve(root,rel+'country.js')).href);
// Synthetic native packed cell, not extracted map data; format follows country.decode.
const row=-136,col=74,Q=65535;
function packed(lines){
 const names=['','Test Street'], xs=[], ys=[], header=Buffer.from(JSON.stringify({n:[lines.length,lines.reduce((n,r)=>n+r.p.length,0),0,0,0],names,pois:[]}));
 const n=Buffer.alloc(4);n.writeUInt32LE(header.length);
 const varints=a=>Buffer.from(a.flatMap(v=>{let out=[];while(v>=128){out.push((v&127)|128);v>>>=7;}return [...out,v];}));
 const zig=a=>{let p=0;return varints(a.map(v=>{const d=v-p;p=v;return d<0?-2*d-1:2*d;}));};
 for(const {p} of lines){for(const [x,y] of p){xs.push(x);ys.push(y);}}
 return Buffer.concat([n,header,Buffer.from(lines.map(r=>r.cls??3)),Buffer.from(lines.map(r=>r.flag??0)),Buffer.from(lines.map(()=>2)),varints(lines.map(()=>1)),varints(lines.map(r=>r.p.length)),zig(xs),zig(ys)]);
}
const xy=(x,y)=>({lon:(col+x/Q)/4,lat:(row+y/Q)/4});
const p=(x)=>xy(x,30000), distance=(a,b)=>Math.hypot((a.lon-b.lon)*Math.cos(a.lat*Math.PI/180)*111320,(a.lat-b.lat)*110570);
const sparse=[{p:[[30000,30000],[32000,30000]]}], dense=[{p:Array.from({length:21},(_,i)=>[30000+i*100,30000])}];
const cases=[
 ['same-nearest-vertex',sparse,30100,30900],
 ['opposite-vertices',sparse,30950,31050],
 ['true-full-edge',sparse,30000,32000],
 ['dense-control',dense,30100,30900],
 ['one-way-forward',sparse.map(r=>({...r,flag:1})),30100,30900],
 ['one-way-reversed',sparse.map(r=>({...r,flag:1})),30900,30100],
 ['one-way-full-reversed-control',sparse.map(r=>({...r,flag:1})),32000,30000],
];
const measurements=[];
for(const [scenario,lines,a,b] of cases){
 const raw=packed(lines), decoded=decode(raw);assert.equal(decoded.lines.n,lines.length);assert.equal(decoded.lines.count[0],lines[0].p.length);
 const A=p(a),B=p(b),r=await new Router(async key=>key===row+'_'+col?raw:null).route(A,B);
 const actual=distance(A,B),end=roadEnd(r,B);
 const result={scenario,physicalStraightSameRoadM:+actual.toFixed(3),vertices:decoded.lines.count[0],oneWay:!!lines[0].flag,
    points:r?.points.length??0,routeM:r?+r.metres.toFixed(3):null,estimatedSeconds:r?+r.seconds.toFixed(3):null,roadEndOffsetM:end?+end.offset.toFixed(3):null,firstTurn:r?nextTurn(r,0):null,
    mapSummary:r?far(r.metres)+' by road · '+clock(r.seconds):'No mapped road route'};
 measurements.push(result);
 if(scenario==='same-nearest-vertex'||scenario==='one-way-forward'||scenario==='one-way-reversed'){assert.equal(result.points,1);assert.equal(result.routeM,0);assert.equal(result.estimatedSeconds,0);assert.ok(actual>250);}
 if(scenario==='opposite-vertices'){assert.equal(result.points,2);assert.ok(result.routeM>actual*19);}
 if(scenario==='true-full-edge'||scenario==='dense-control'){assert.ok(Math.abs(result.routeM-actual)<.01);}
 if(scenario==='one-way-full-reversed-control')assert.equal(r,null);
}
const blob=p=>{const b=readFileSync(resolve(root,p));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
console.log(JSON.stringify({scope:'Native Router.route, country.decode, roadEnd, nextTurn, far and clock. Synthetic minimal packed quarter-degree cell; no user data, real route extraction, browser, network or GPU. Road midpoint inputs are mathematical exact points on the one test road. UI behavior inferred separately from exact Life.stepNav and Map.routeTo source.',measurements,source:[...source].sort().map(path=>({path,blob:blob(path)}))},null,2));
