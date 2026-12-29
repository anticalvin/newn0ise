import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,relative} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {registerHooks} from 'node:module';
const root=resolve(process.argv[2]||'.'),rel='projects/templates/open-world/',source=new Set();
registerHooks({resolve(spec,ctx,next){const r=next(spec,ctx);if(r.url.startsWith('file:')){const p=relative(root,fileURLToPath(r.url));if(!p.startsWith('..')&&!p.startsWith('node_modules/'))source.add(p);}return r;}});
const imp=p=>import(pathToFileURL(resolve(root,p)).href);
const {buildGeometry,farColours,facadeStyle}=await imp(rel+'buildings.js');
const {Color}=await imp('node_modules/three/build/three.module.js');
const foot=[7940,2940,8060,2940,8060,3060,7940,3060], area=144;
const hex=c=>c.getHexString();
function run(id,{inside=true,mapped=false,lot=false,region='capetown',mid=false}={}){
 const b={id,k:'terrace',h:5.5,rs:'flat',p:foot,...(mapped?{col:'#c85e8c'}:{})};
 const tile={tx:inside?-3:-4,tz:4,size:1000,region,areas:[],buildings:[b],...(lot?{fronts:new Map([[id,{paint:0x5f77ba}]])}:{})};
 const {geometry}=buildGeometry(tile,()=>0,null,{mid});
 const colour=geometry.getAttribute('color'),n=geometry.getAttribute('normal');
 // First wall quad is direct unlit vertex colour; roof, trim and shader are not sampled.
 assert.equal(n.getY(0),0);const wall=new Color().setRGB(colour.getX(0),colour.getY(0),colour.getZ(0));
 geometry.dispose();
 return {wall:hex(wall),far:hex(farColours(b,area,region).wall),style:facadeStyle(b,b.h,area,tile)};
}
const rows=[];
for(let id=100;id<164;id++){
 const nearInside=run(id),nearOutside=run(id,{inside:false}),midInside=run(id,{mid:true}),tagged=run(id,{mapped:true}),taggedOutside=run(id,{mapped:true,inside:false}),lot=run(id,{lot:true});
 assert.equal(nearInside.style,6);assert.equal(nearInside.wall,nearOutside.wall);assert.equal(nearInside.wall,nearInside.far);
 assert.equal(midInside.wall,nearInside.wall);assert.equal(tagged.wall,taggedOutside.wall);assert.equal(tagged.wall,tagged.far);
 assert.equal(lot.wall,'5f77ba');assert.notEqual(lot.wall,lot.far);
 rows.push({id,nearInside,nearOutside,midInside,tagged,lot});
}
const summary={syntheticPairs:rows.length,insideVsOutsideEqual:rows.filter(r=>r.nearInside.wall===r.nearOutside.wall).length,nearVsMidEqual:rows.filter(r=>r.nearInside.wall===r.midInside.wall).length,nearVsFarEqual:rows.filter(r=>r.nearInside.wall===r.nearInside.far).length,tagNearVsFarEqual:rows.filter(r=>r.tagged.wall===r.tagged.far).length,lotColourVsFarMismatch:rows.filter(r=>r.lot.wall!==r.lot.far).length,distinctInsideColours:new Set(rows.map(r=>r.nearInside.wall)).size,distinctOutsideColours:new Set(rows.map(r=>r.nearOutside.wall)).size};
const blob=path=>{const b=readFileSync(resolve(root,path));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
console.log(JSON.stringify({scope:'Native buildGeometry (near and mid), farColours, facadeStyle, actual Three.js BufferGeometry vertex colour; synthetic low-rise terrace pairs at logical existing heuristic bounds, not actual real properties. No browser, shaders, external source data, or network.',summary,sample:rows.slice(0,6),source:[...source].sort().map(path=>({path,blob:blob(path)}))},null,2));
