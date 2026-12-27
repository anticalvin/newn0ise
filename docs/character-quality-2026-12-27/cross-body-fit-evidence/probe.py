
import base64,subprocess,sys,json,mimetypes,os
from pathlib import Path
from urllib.parse import urlparse,unquote
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
owner=Path(sys.argv[1]).resolve()
mode=sys.argv[2]
out=root/mode
out.mkdir(exist_ok=True)
assert mode in ['before','age-fixed']
assets=Path(os.environ.get('CLOTH_ASSET_ROOT',str(owner))).resolve()
chrome=os.environ.get('CLOTH_CHROME_BIN')
if not chrome:
 candidate=assets.parent/'gallery-capture-tools/chrome-headless-shell-linux64/chrome-headless-shell'
 chrome=str(candidate) if candidate.exists() else None
entry=f"""
import * as THREE from 'three';
import {{createHuman}} from '{(owner/'src/human.js').as_posix()}';
import {{MZANZI_PRESETS}} from '{(assets/'ui/mzanzi-presets.js').as_posix()}';
const base={{
  Female: {{base:'female',gender:0,stature:175,statureUser:true,age:.5,muscle:.5,weight:.5,prop:.5,asym:0,anat:0,race:{{african:1,asian:1,caucasian:1}},ident:null}},
  Mid: {{base:'female',gender:.5,stature:175,statureUser:true,age:.5,muscle:.5,weight:.5,prop:.5,asym:0,anat:0,race:{{african:1,asian:1,caucasian:1}},ident:null}},
  Male: {{base:'male',gender:1,stature:175,statureUser:true,age:.5,muscle:.5,weight:.5,prop:.5,asym:0,anat:0,race:{{african:1,asian:1,caucasian:1}},ident:null}},
  Sienna: {{...MZANZI_PRESETS.Sienna}},
  Jules: {{...MZANZI_PRESETS.Jules}}
}};
const pants={{Classic:'punkduck_male_classic_jeans',Trouser:'elvs_male_trouser',Shorts:'elvs_male_trouser_short_1',Straight:'elvs_jeans_straight_leg'}};
const fixtures=[];
for(const body of ['Female','Mid','Male','Sienna','Jules']) for(const [cut,id] of Object.entries(pants)){{
 if(['Sienna','Jules'].includes(body)&&cut!=='Classic'&&cut!=='Shorts')continue;
 fixtures.push([body+cut,body,'toigo_basic_tucked_t-shirt',id,'punkduck_comfortable_sneakers']);
}}
const cfg=s=>({{style:s,color:'#cccccc'}});
window.fixtureNames=fixtures.map(f=>f[0]); let H=null;
window.run=async function(name){{
 const f=fixtures.find(f=>f[0]===name);
 const initial={{...structuredClone(base[f[1]]),living:false,pose:'Normal',seed:42,top:cfg(f[2]),bottom:cfg(f[3]),shoes:cfg(f[4]),outer:cfg('none'),suit:cfg('none'),hair:cfg('short03'),brows:cfg('none'),lashes:false}};
 if(H===null)H=await createHuman({{THREE,initial}});else {{H.load(initial);await H.apply();await H.outfit();}} 
 H.setTier('Low');await H.groom().update(true);await H.groom().settled();
 H.pose('Normal');H.root.updateMatrixWorld(true);
 const got=Object.fromEntries(['top','bottom','shoes'].map(s=>[s,H.slotMesh(s)?.name]));
 window.__human=H;return {{validated:H.validate(),types:got,body:H.body.geometry.attributes.position.count,gender:H.S.gender,age:H.S.age,volume:[...H.weights(H.S)].filter(e=>e[0].includes('bulge'))}};
}};
window.measure=function(pose){{
 const H=window.__human;H.pose(pose);H.root.updateMatrixWorld(true);const a=new THREE.Vector3(); const out={{}};
 function enc(array){{const b=new Uint8Array(array.buffer,array.byteOffset,array.byteLength);let data='';for(let i=0;i<b.length;i+=16384)data+=String.fromCharCode(...b.subarray(i,i+16384));return btoa(data);}}
 for(const [slot,m] of [['body',H.body],['top',H.slotMesh('top')],['bottom',H.slotMesh('bottom')],['shoes',H.slotMesh('shoes')],['hair',H.slotMesh('hair')]]){{
  if(!m)continue;const g=m.geometry,at=g.attributes.position;const p=new Float32Array(at.count*3),rest=new Float32Array(at.array);for(let i=0;i<at.count;i++){{m.getVertexPosition(i,a);a.applyMatrix4(m.matrixWorld);p.set(a.toArray(),i*3);}} 
  out[slot]={{name:m.name,p:enc(p),rest:enc(rest),i:enc(new Uint32Array(g.index.array)),full:slot==='body'?enc(new Uint32Array(H.fullIndex())):null}};
 }}
 const landmarks={{}};for(const k of ['root','neck01','neck02','jaw','head','spine05','spine04','spine03','pelvis.L','pelvis.R','upperleg02.L','upperleg02.R','foot.L','foot.R','lowerleg01.L','lowerleg01.R','upperleg01.L','upperleg01.R']){{const b=H.bones.find(b=>b.name===k);if(b)landmarks[k]=b.getWorldPosition(a).toArray();}}
 const fit=window.__fitAudit?.[out.bottom.name];const stages=fit?{{raw:enc(fit.raw),kept:enc(fit.kept),pv:enc(fit.pv),ref:fit.ref,an:enc(fit.an||new Int32Array()),d0:enc(fit.d0||new Float32Array())}}:null;return {{pose,meshes:out,landmarks,stages}};
}};
"""
bundle=out/'native-bundle.js'
buildcode="""const {build}=require(process.argv[1]); const owner=process.argv[2], mode=process.argv[3], out=process.argv[4]; const path=require('path'),fs=require('fs'); const entry=fs.readFileSync(0,'utf8'); let x=fs.readFileSync(path.join(owner,'src/human.js'),'utf8'); if(mode==='age-fixed'){if(!x.includes('gender:g,age:25,'))throw Error('age probe source moved'); x=x.replace('gender:g,age:25,','gender:g,age:ageFromYears(25),');} const marker="    if(!layered)relaxOpenings(p.bnd,tmp);";if(!x.includes(marker))throw Error('proxy marker absent');const rawMarker="    const slot=slotOf(p),layered=";if(!x.includes(rawMarker))throw Error('bind marker absent'); const snap="const __raw=Float32Array.from(tmp); ";x=x.replace(rawMarker,"    "+snap+"const slot=slotOf(p),layered=");x=x.replace("return {R,off,adj,an,d0,solids,","return {pick,R,off,adj,an,d0,solids,");x=x.replace(marker,"    if(slot==='bottom'){window.__fitAudit??={};const m=C=>Float32Array.from(C,(v,i)=>(v+(i%3===1?yOff:0))*.1);window.__fitAudit[p.pm.name]={raw:m(__raw),kept:m(tmp),pv:Uint16Array.from(A.pv),ref:p.shape?.pick,an:p.shape?.an,d0:p.shape?.d0};} "+marker); build({stdin:{contents:entry,resolveDir:owner,sourcefile:'checks.js'},bundle:true,format:'iife',target:'es2022',outfile:out,logLevel:'error',plugins:[{name:'isolated-human-override',setup(b){b.onLoad({filter:/\\/src\\/human\\.js$/},args=>args.path===path.join(owner,'src/human.js')?{contents:x,loader:'js',resolveDir:path.dirname(args.path)}:null)}}]}).catch(e=>{console.error(e);process.exit(1)})"""
r=subprocess.run(['node','-e',buildcode,str(owner/'node_modules/esbuild'),str(owner),mode,str(bundle)],input=entry.encode(),cwd=owner,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
if r.returncode:raise RuntimeError(r.stderr.decode())
def getAsset(url):
 path=unquote(urlparse(url).path).lstrip('/')
 if path.startswith('assets/human/') and not '..' in path.split('/'):
  f=assets/path
  if f.is_file():return [200,mimetypes.guess_type(path)[0] or 'application/octet-stream',base64.b64encode(f.read_bytes()).decode()]
 return [404,'text/plain','']
boot="""()=>{
 function storage(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,''+v),removeItem:k=>m.delete(k)}}
 for(const key of ['localStorage','sessionStorage'])Object.defineProperty(window,key,{value:storage(),configurable:true});
 const lookup=async input=>{let [status,type,b64]=await __asset(new URL(typeof input==='string'?input:input.url,'https://fixture.test/').href);const a=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));return {status,type,b64,a};};
 window.fetch=async input=>{let {status,type,a}=await lookup(input);return new Response(a,{status,headers:{'content-type':type}})};
 const imdesc=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
 Object.defineProperty(HTMLImageElement.prototype,'src',{get:imdesc.get,set(v){if(String(v).startsWith('data:')||String(v).startsWith('blob:'))return imdesc.set.call(this,v);lookup(v).then(({status,type,b64})=>{if(status===200)imdesc.set.call(this,'data:'+type+';base64,'+b64);else this.dispatchEvent(new Event('error'));})}});
}"""
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage','--disable-gpu-compositing','--disable-gpu'])
 page=b.new_page(viewport={'width':760,'height':760},device_scale_factor=1)
 page.on('pageerror',lambda e:print('PAGE ERROR',str(e),flush=True))
 page.goto('data:text/html,<p>Garment fit fixture</p>');page.expose_function('__asset',getAsset);page.evaluate(boot)
 page.evaluate("(code)=>{const s=document.createElement('script');s.textContent=code;document.body.append(s)}",bundle.read_text())
 names=sys.argv[3:] or page.evaluate('fixtureNames')
 for name in names:
  info=page.evaluate('async name=>await run(name)',name);print(name,info,flush=True)
  for pose in ['Normal','A-pose','Walk']:
   f=page.evaluate('pose=>measure(pose)',pose);(out/f'{name}-{pose}.json').write_text(json.dumps(f));print('mesh',name,pose,flush=True)
 b.close()
