// Usage: node probe.mjs <source checkout> <Git checkout> <ref>
// Native mission selection only; no user state, exact map coordinates or private names in output.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {registerHooks} from 'node:module';
const root=resolve(process.argv[2]||'.'), git=resolve(process.argv[3]||root),ref=process.argv[4]||'HEAD';
const prefix='projects/templates/open-world/', imported=new Set();
registerHooks({resolve(spec,ctx,next){const r=next(spec,ctx);if(r.url.startsWith('file:')){const p=relative(root,fileURLToPath(r.url));if(!p.startsWith('..')&&!p.startsWith('node_modules/'))imported.add(p);}return r;}});
const imp=n=>import(pathToFileURL(resolve(root,prefix+n)).href);
const {placeJob,GIVES}=await imp('daily-rules.js');
const {mappedBusinessFields,businessSearchIdentity}=await imp('business-display.js');
const {BUSINESS_ALIASES}=await imp('business-names.js');
const {Life}=await imp('life.js');
const {Country,Cell,decode}=await imp('country.js');
const {RegionFrame,fromLatLon}=await imp('georef.js');
const {h1}=await imp('stalls.js');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const sha=b=>createHash('sha256').update(b).digest('hex');
const makeFrame=(lat,lon)=>{const {e,n,zone}=fromLatLon(lat,lon);return new RegionFrame(zone,e,n,true);};
const frame=makeFrame(-26.2,28.04);
const [brand,aliases,kinds]=BUSINESS_ALIASES.find(([n])=>n==='Grab ’n Gooi');
const point=(id,k,n,x,z)=>({id,k,n,x,z,...frame.toLatLon(x,z),yaw:0});
const mapped=p=>({...p,...mappedBusinessFields(p.k,p.n)});
const rawOnly=p=>({...p,n:p.sourceName??p.n}); // keep already-resolved service and stable coordinates
const site=p=>({...p,key:p.n.toLowerCase()});
const jobSummary=(q,sites)=>q?{id:q.id,pay:q.pay,steps:q.steps.map(({at,do:d})=>({do:d,at:Array.isArray(at)?sites.find(s=>s.lat===at[0]&&s.lon===at[1])?.id:at}))}:null;
const fixtureRows=[];
for(const [x,z] of [[100,100],[1100,-900],[-900,1100]]) {
 const giver=mapped(point(1001,'shop:supermarket',aliases[0],x,z));
 const branch=mapped(point(1002,'shop:supermarket',aliases[1],x+610,z));
 const unique=mapped(point(1003,'shop:supermarket','Independent fixture store',x+760,z));
 const school=point(1004,'amenity:school','Fixture school',x+850,z);
 const near=mapped(point(1005,'shop:supermarket',aliases[2],x+45,z)); // distance negative control
 assert.equal(giver.n,brand);assert.equal(branch.n,brand);assert.notEqual(giver.sourceName,branch.sourceName);assert.notEqual(businessSearchIdentity(site(giver)),businessSearchIdentity(site(branch)));
 const rank=point(1200,'amenity:taxi','Fixture Rank',x-850,z-130);
 function nativeLife(p, candidates, raw=false) {
   const point0=raw?rawOnly(p):p, source=raw?candidates.map(rawOnly):candidates;
   const land=Object.create(Country.prototype); land.cells=new Map([['fixture',{pois:source}]]);
   const w={land,frame,bi:{inside:()=>false}};const t={tx:Math.floor(x/1000),tz:Math.floor(z/1000),doors:[point0]};
   Life.prototype.realJobs.call({w},t);return t.work.map(o=>jobSummary(o.q,source));
 }
 for(const [scenario,p,candidates] of [
 ['same-chain-giver-branch',giver,[giver,branch]],['different-name-branch',giver,[giver,unique]],['same-chain-too-near',giver,[giver,near]],['rank-two-same-brand-branches',rank,[rank,giver,branch]],['rank-two-different-names',rank,[rank,giver,unique]],['rank-school-and-branch',rank,[rank,branch,school]]]){
   const pure=jobSummary(placeJob(p,candidates,.71),candidates), raw=jobSummary(placeJob(rawOnly(p),candidates.map(rawOnly),.71),candidates);
   const life=nativeLife(p,candidates), rawLife=nativeLife(p,candidates,true);
   // All taxi stop candidates are more than 220m from this rank.
   fixtureRows.push({translation:[x,z],scenario,pure,raw,life,rawLife});
 }
}
// Separate taxi case: two valid distinct POIs, both beyond the 220m minimum.
const rank=point(2001,'amenity:taxi','Fixture Rank',100,100);
const a=mapped(point(2002,'shop:supermarket',aliases[0],700,100)),b=mapped(point(2003,'shop:supermarket',aliases[1],100,800));
const c=point(2004,'amenity:school','Fixture school',100,800);
const taxiRows=[];
for(const s of [.1,.3,.5,.7,.9]){
 for(const [scenario,ctx] of [['same-brand',[a,b]],['unique-name',[a,c]],['duplicate-id',[a,{...c,id:a.id}]],['co-located-different-id',[a,{...a,id:2005,n:'Fixture alternate record',sourceName:undefined}]],['same-record-repeated',[a,a]]]){
  const q=placeJob(rank,ctx,s),r=placeJob(rank,ctx.map(rawOnly),s);const dest=q?.steps.filter(x=>Array.isArray(x.at)).map(x=>frame.toLocal(x.at[0],x.at[1]))||[];taxiRows.push({scenario,seed:s,mapped:jobSummary(q,ctx),raw:jobSummary(r,ctx),distanceBetweenSelectedStopsM:dest.length===2?Math.round(Math.hypot(dest[0].x-dest[1].x,dest[0].z-dest[1].z)*1000)/1000:null});
 }
}
for(const row of fixtureRows.filter(r=>r.scenario==='same-chain-giver-branch')){assert.equal(row.pure,null);assert.ok(row.raw);assert.equal(row.life.length,0);assert.equal(row.rawLife.length,1);}
for(const row of fixtureRows.filter(r=>r.scenario==='different-name-branch')){assert.ok(row.pure);assert.deepEqual(row.pure,row.raw);assert.equal(row.life.length,1);assert.deepEqual(row.life,row.rawLife);}
for(const row of fixtureRows.filter(r=>r.scenario==='same-chain-too-near')){assert.equal(row.pure,null);assert.equal(row.raw,null);}
for(const row of fixtureRows.filter(r=>r.scenario==='rank-two-same-brand-branches')){assert.equal(row.pure,null);assert.ok(row.raw);assert.equal(row.life.length,0);assert.equal(row.rawLife.length,1);}
for(const row of fixtureRows.filter(r=>r.scenario==='rank-two-different-names')){assert.ok(row.pure);assert.deepEqual(row.pure,row.raw);assert.equal(row.life.length,1);assert.deepEqual(row.life,row.rawLife);}
assert.equal(taxiRows.filter(r=>r.scenario==='same-brand'&&!r.mapped&&r.raw).length,5);
assert.equal(taxiRows.filter(r=>r.scenario==='unique-name'&&r.mapped&&r.raw).length,5);
assert.equal(taxiRows.filter(r=>r.scenario==='duplicate-id'&&r.mapped?.steps.filter(s=>s.at===a.id).length===2).length,5);
assert.equal(taxiRows.filter(r=>r.scenario==='co-located-different-id'&&r.mapped&&r.distanceBetweenSelectedStopsM===0).length,5);
assert.equal(taxiRows.filter(r=>r.scenario==='same-record-repeated'&&r.mapped===null).length,5);
// Exact checked-in country POI selection, sample one town cell plus each metro-adjacent country cell.
// No claim of instantiated doors; intentionally skip non-POI arrays for inexpensive source diagnosis.
const samples=[['Makhanda',-134,106],['Upington',-114,84],['Polokwane',-96,117],['Cape Town national-cell',-136,73],['Joburg national-cell',-105,112],['Durban national-cell',-120,124]];
const mapRows=[];
for(const [region,row,col] of samples){
 const pth='data/world/za/country/'+row+'_'+col+'.n0c';
 const rawBytes=execFileSync('git',['-C',git,'show',ref+':'+pth],{maxBuffer:128*1024*1024,env:{...process.env,GIT_NO_LAZY_FETCH:'1'}});
 const d=decode(rawBytes[0]===31&&rawBytes[1]===139?gunzipSync(rawBytes):rawBytes);
 const f=makeFrame((row+.5)/4,(col+.5)/4), cell=new Cell({...d,lines:{n:0},areas:{n:0},blds:{n:0}},f,row,col);
 const land=Object.create(Country.prototype);land.cells=new Map([['only',{pois:cell.pois}]]);
 const totals={names:cell.pois.filter(p=>p.n).length,changed:cell.pois.filter(p=>p.sourceName!==undefined).length,givers:0,normalJobs:0,sourceSpellingJobs:0,sourceSpellingOnly:0,canonicalOnly:0,bothDifferentDestinations:0,sourceSpellingOnlyWithSameBrandEligible:0,identityLabelDiagnosticJobs:0,identityLabelDiagnosticOnly:0,identityLabelDiagnosticDestinationsChanged:0};
 const reasons={},identityLabelOnlyCases=[];
 for(const giver of cell.pois.filter(GIVES)){
  totals.givers++;
  const tx=Math.floor(giver.x/1000),tz=Math.floor(giver.z/1000);
  const around=land.pois(tx*1000+500,tz*1000+500,4600).filter(p=>p.n).map(p=>({...p,...f.toLatLon(p.x,p.z)}));
  const seed=h1(giver.id%1e6,tx,tz), q=placeJob(giver,around,seed), s=placeJob(rawOnly(giver),around.map(rawOnly),seed);
  // Diagnostic labels encode stable IDs ONLY for native selection. Not actual user-facing names or a proposed UI.
  const unique=p=>({...p,n:p.n+' #'+p.id}), u=placeJob(unique(giver),around.map(unique),seed);
  if(u)totals.identityLabelDiagnosticJobs++;if(u&&!q){totals.identityLabelDiagnosticOnly++;const d=u.steps.filter(x=>Array.isArray(x.at)).map(x=>around.find(p=>p.lat===x.at[0]&&p.lon===x.at[1]));identityLabelOnlyCases.push({giverCategory:giver.k,stopCategories:d.map(p=>p?.k??null),distinctIds:new Set(d.map(p=>p?.id)).size,distancesFromGiverM:d.map(p=>Math.round(Math.hypot(p.x-giver.x,p.z-giver.z)*1000)/1000),distanceBetweenStopsM:d.length===2?Math.round(Math.hypot(d[0].x-d[1].x,d[0].z-d[1].z)*1000)/1000:null,allNamesEqual:d.every(p=>p?.n===d[0]?.n),anyStopNameEqualsGiver:d.some(p=>p?.n===giver.n)});}if(u&&q&&JSON.stringify(jobSummary(q,around).steps)!==JSON.stringify(jobSummary(u,around).steps))totals.identityLabelDiagnosticDestinationsChanged++;
  if(q)totals.normalJobs++;if(s)totals.sourceSpellingJobs++;
  if(s&&!q){totals.sourceSpellingOnly++;const ids=s.steps.filter(q=>Array.isArray(q.at)).map(q=>around.find(p=>p.lat===q.at[0]&&p.lon===q.at[1]));
   const sameName=ids.some(p=>p?.n===giver.n)||new Set(ids.map(p=>p?.n)).size!==ids.length;
   if(sameName){totals.sourceSpellingOnlyWithSameBrandEligible++;const k=giver.k;reasons[k]=(reasons[k]||0)+1;}
  }
  if(q&&!s)totals.canonicalOnly++;
  if(q&&s&&JSON.stringify(jobSummary(q,around).steps)!==JSON.stringify(jobSummary(s,around).steps))totals.bothDifferentDestinations++;
 }
 mapRows.push({region,path:pth,blob:blob(rawBytes),totals,sourceSpellingOnlyWithSameLabelByGiverCategory:reasons,identityLabelOnlyCases});
}
const source=[...imported].sort().map(path=>({path,blob:blob(readFileSync(resolve(root,path)))}));
const tree=execFileSync('git',['-C',git,'ls-tree','-r',ref],{encoding:'utf8',maxBuffer:32*1024*1024});
const manifest=new Map(tree.trimEnd().split('\n').map(l=>{const [h,p]=l.split('\t');return [p,h.split(' ')[2]]}));
for(const {path,blob:b} of [...source,...mapRows])assert.equal(manifest.get(path),b,path+' differs from Git source');
console.log(JSON.stringify({baseline:execFileSync('git',['-C',git,'rev-parse',ref],{encoding:'utf8'}).trim(),scope:'Native placeJob and Life.realJobs / Country.pois with source-native alias resolution. Synthetic fixture and country-cell POI selection, no actual doors, routes, render, player data, runtime edit or source-spelling UI recommendation.',fixtureRows,taxiRows,mapRows,source},null,2));
