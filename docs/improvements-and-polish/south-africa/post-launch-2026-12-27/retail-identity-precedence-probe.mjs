// Source-native commercial identity precedence, with current mapped occurrence totals.
// Usage: node probe.mjs /source-checkout /git-repo [ref or aggregate JSON from exact-matching source manifest]
// Never emits independent names, addresses or coordinates.
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import {spawnSync,execFileSync} from 'node:child_process';import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]||'.'),git=path.resolve(process.argv[3]||root),ref=process.argv[4]||'HEAD';
const folder='projects/templates/open-world/';
const load=async n=>import(pathToFileURL(path.join(root,folder+n)).href);
const {BUSINESS_ALIASES,displayBusinessName}=await load('business-names.js'),{dub}=await load('invented.js'),{mappedBusinessFields,indexBusinessPlace,displayBuildingName}=await load('business-display.js');
const {stock}=await load('goods.js'),{Daily}=await load('daily.js');
const visit=(rel,seen=new Set())=>{if(seen.has(rel))return seen;seen.add(rel);const t=fs.readFileSync(path.join(root,rel),'utf8');for(const m of t.matchAll(/(?:from\s*|import\s*)['"]([.][^'"]+\.js)['"]/g)){const p=path.posix.normalize(path.posix.join(path.posix.dirname(rel),m[1]));if(fs.existsSync(path.join(root,p)))visit(p,seen);}return seen;};
const route=p=>{let called=null;const D={w:{},l:{resale:{open(x){called={kind:'resale',name:x.name,id:x.id}}}},own:{shop(x){called={kind:'shop',name:x.n,id:x.id}}},sells:()=>false,stay(x){called={kind:'stay',name:x.n,id:x.id}}};Daily.prototype.use.call(D,{kind:'door',d:p});return called;};
const sh=(s)=>createHash('sha256').update(s).digest('hex');
const sourceNames=['business-names.js','invented.js','business-display.js','cash-confusers-brand.js','places.js','map.js','country.js','manager.js','daily.js','goods.js'];
const seen=new Set();for(const n of sourceNames)visit(folder+n,seen);
const sourceBlobs=Object.fromEntries([...seen].sort().map(n=>{const b=fs.readFileSync(path.join(root,n));return[n,createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')]}));
const tree=execFileSync('git',['-C',git,'ls-tree','-r',ref,'data/world/za'],{encoding:'utf8'}).split('\n').filter(l=>/\/(t_.*\.json|.*\.n0c)$/.test(l)).join('\n')+'\n';
const input=process.argv[5]?JSON.parse(fs.readFileSync(process.argv[5])):(()=>{
 const py=`import json,sys,subprocess,gzip,struct,collections,os
git,ref=sys.argv[1:]; regions={'capetown','johannesburg','durban','robben','country'}; files=[]
for line in subprocess.check_output(['git','-C',git,'ls-tree','-r',ref,'data/world/za'],text=True).splitlines():
 h,p=line.split('\\t'); r=p.split('/')[-2]; f=p.split('/')[-1]
 if r in regions and ((r=='country' and f.endswith('.n0c')) or (r!='country' and f.startswith('t_') and f.endswith('.json'))):files.append((h.split()[2],r))
proc=subprocess.Popen(['git','-C',git,'cat-file','--batch'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,env=dict(os.environ,GIT_NO_LAZY_FETCH='1'))
counts=collections.Counter(); stats=collections.Counter()
for h,r in files:
 proc.stdin.write((h+'\\n').encode());proc.stdin.flush();header=proc.stdout.readline().split();assert len(header)==3,(h,header)
 data=proc.stdout.read(int(header[2]));assert proc.stdout.read(1)==b'\\n'
 if r=='country':
  if data[:2]==b'\\x1f\\x8b':data=gzip.decompress(data)
  n=struct.unpack_from('<I',data)[0];pois=[(x[0],x[1]) for x in json.loads(data[4:4+n])['pois']]
 else:pois=[(x['k'],x.get('n','')) for x in json.loads(data)['pois']]
 for k,n in pois:
  if n:counts[r,k,n]+=1
 stats[r]+=1
proc.stdin.close(); assert proc.wait()==0
print(json.dumps({'filesByRegion':stats,'missing':[],'named':[{'region':r,'k':k,'n':n,'count':c} for (r,k,n),c in counts.items()]},ensure_ascii=False))`;
 const r=spawnSync('python',['-c',py,git,ref],{encoding:'utf8',maxBuffer:20*1024*1024,timeout:180000});if(r.status!==0)throw Error(r.stderr||r.error);return JSON.parse(r.stdout)
})();
assert.equal(input.missing.length,0);
const same=(a,b)=>a.k===b.k&&a.n===b.n;
const canonicalFirst=(k,n)=>{const v=displayBusinessName(k,n);return v!==n?{k,n:v}:dub(k,n);}; // Diagnostic policy only, no save-aware migration.
const fold=s=>s.toLowerCase();
const aliases=BUSINESS_ALIASES.flatMap(([title,raw,cats])=>cats.flatMap(k=>raw.map(n=>({k,n,title}))));
const fixture=aliases.flatMap(({k,n,title})=>{const r=dub(k,n),expected={k,n:title};if(same(r,expected))return [];const p={id:314,k,n,x:10,z:20,lat:-33,lon:18};const fields=mappedBusinessFields(k,n),index=indexBusinessPlace(p,fold);const again=dub(k,title),rawProtocol=displayBuildingName({k:'retail',shop:k.split(':')[1],n});return [{k,n,title,r,again,field:{...p,...fields},index:{id:index.id,k:index.k,n:index.n,sourceName:index.sourceName},buildingDisplay:rawProtocol,diagnostic:canonicalFirst(k,n),normalShelf:stock(k),resolvedShelf:stock(r.k),nativeRoute:route({...p,...r}),diagnosticRoute:route({...p,...canonicalFirst(k,n)})}]});
let named=0,recognized=0,diverted=0,explicitCash=0,unmappedSame=0,unmappedPolicyChange=0,region={},brands={};
for(const {region:g,k,n,count:c} of input.named){named+=c;const v=displayBusinessName(k,n),r=dub(k,n),diag=canonicalFirst(k,n);if(v!==n){recognized+=c;if(r.k!==k||r.n!==v){diverted+=c;region[g]=(region[g]||0)+c;const a=brands[v]||(brands[v]={count:0,rows:[]});a.count+=c;a.rows.push({region:g,k,rawAlias:n,count:c,observed:r});assert.deepEqual(diag,{k,n:v});}}else{unmappedSame+=c;if(!same(r,diag))unmappedPolicyChange+=c;if(r.k==='shop:second_hand'&&/cash (converters|crusaders)/i.test(n))explicitCash+=c;}}
assert.equal(unmappedPolicyChange,0);assert.equal(fixture.length,7);assert.equal(diverted,46);assert.equal(fixture.filter(x=>x.diagnostic.n===x.title&&x.diagnostic.k===x.k).length,7);
for(const x of fixture){assert.equal(x.field.id,314);assert.equal(x.index.id,314);assert.equal(x.again.n,x.title);assert.equal(x.index.n,x.r.n);assert.equal(x.field.sourceName,x.n);assert.equal(x.nativeRoute.kind,'resale');assert.equal(x.diagnosticRoute.kind,'shop');assert.notDeepEqual(x.normalShelf,x.resolvedShelf)}
const sorted=Object.fromEntries(Object.entries(brands).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,{...v,rows:v.rows.sort((a,b)=>a.region.localeCompare(b.region)||a.k.localeCompare(b.k)||a.rawAlias.localeCompare(b.rawAlias))}]));
console.log(JSON.stringify({sourceBlobs,treeManifestSha256:sh(tree),filesByRegion:input.filesByRegion,namedOccurrences:named,recognizedOccurrences:recognized,divertedOccurrences:diverted,divertedByRegion:region,divertedByBrand:sorted,registryCombinationCount:aliases.length,registryDivertedFixtures:fixture,unmappedSame,unmappedPolicyChange,explicitCash,scope:'Static source-native resolver, Goods.stock, native Daily.use with instrumented target actions, and exact checked-in map occurrence counts, not unique establishments or rendered live play. The canonical-first diagnostic changes only aliases whose display name differs and is not a migration.'},null,2));
