// Source-only diagnostic: usage node longstreet-facade-probe.mjs path/to/buildings.js
// This intentionally extracts the existing PURE style classifier and hash verbatim.
// It does not render the actual street, alter gameplay, or infer real site statistics.
import fs from 'node:fs';
const s = fs.readFileSync(process.argv[2], 'utf8');
const p=s.match(/const PITCHED = [^\n]+/)?.[0], h=s.match(/const hash = [^\n]+/)?.[0], f=s.match(/export function facadeStyle\([\s\S]+?\n\}/)?.[0];
if (!p||!h||!f) throw Error('Expected classifier changed; inspect source before adapting.');
const style=new Function(p+'\n'+h+'\n'+f.replace('export ','')+'\nreturn facadeStyle')();
const results=[];
for(const k of ['commercial','retail','terrace','yes']) for(const height of [6.8,8.1,10.2]){
 const count={}, rows=Array.from({length:500},(_,id)=>style({id:id+1,k},height,80,{region:'capetown'}));
 for(const style of rows)count[style]=(count[style]||0)+1;
 results.push({kind:k,height,syntheticAreaM2:80,samples:500,styleCounts:count,styleAndHeightEligibleForVeranda:rows.filter(n=>n<6&&height>6.4).length});
}
console.log(JSON.stringify({note:'Only classifier and style<6,height>6.4 veranda preconditions; actual code also checks parts, grade, pavement, seed and facade geometry. Synthetic records, not real site evidence.',results},null,2));
