import base64,subprocess,sys,json,mimetypes,os
from pathlib import Path
from urllib.parse import urlparse,unquote
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent; owner=Path(sys.argv[1]).resolve(); old=owner
out=root/'heels-grounding-evidence';out.mkdir(exist_ok=True)
entry=f"""
import * as THREE from 'three';
import {{createHuman}} from '{(owner/'src/human.js').as_posix()}';
import {{createMotion}} from '{(owner/'src/hx/motion-live.js').as_posix()}';
import {{MZANZI_PRESETS}} from '{(owner/'ui/mzanzi-presets.js').as_posix()}';
const v=new THREE.Vector3();
function vertices(m,indexed=true){{if(!m)return [];const g=m.geometry,ids=indexed&&g.index?new Set(g.index.array):Array.from({{length:g.attributes.position.count}},(_,i)=>i);const pts=[];m.updateMatrixWorld(true);for(const i of ids){{m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld);pts.push([v.x,v.y,v.z])}}return pts;}}
function mm(x){{return Math.round(x*10000)/10}}
function minY(p){{return p.length?Math.min(...p.map(x=>x[1])):null}}
function shoeMetrics(pts){{const sides={{}};for(const [n,sgn] of [['positiveX',1],['negativeX',-1]]){{const p=pts.filter(x=>sgn*x[0]>=0);if(!p.length)continue;const z0=Math.min(...p.map(x=>x[2])),z1=Math.max(...p.map(x=>x[2])),lo=minY(p),hi=Math.max(...p.map(x=>x[1])),back=minY(p.filter(x=>x[2]<z0+(z1-z0)*.25)),fore=minY(p.filter(x=>x[2]>z1-(z1-z0)*.25));sides[n]={{min:mm(lo),spanY:mm(hi-lo),lengthZ:mm(z1-z0),rearMin:mm(back),foreMin:mm(fore),frontRearDiff:mm(fore-back)}};}}return sides;}}
function measure(H,label){{H.root.updateMatrixWorld(true);const b=vertices(H.body,false),bv=vertices(H.body,true),shoe=H.slotMesh('shoes'),sp=vertices(shoe,true);const z={{label,selected:H.S.shoes.style,actual:shoe?.name||null,rootY:mm(H.root.position.y),bodyAllMin:mm(minY(b)),bodyVisibleMin:mm(minY(bv)),shoeMin:sp.length?mm(minY(sp)):null,shoeVertices:sp.length,shoe:shoeMetrics(sp),valid:H.validate().ok}};return z;}}
window.run=async function(name,ids,tier){{
 const initial={{...structuredClone(MZANZI_PRESETS[name]),living:false,pose:'Normal',seed:42,shoes:{{style:'none',color:'#333333'}},hair:{{style:'none',color:'#222222'}},beard:{{style:'none',color:'#222222'}}}};
 const H=await createHuman({{THREE,initial}});H.setTier(tier);H.pose('Normal');
 const rows=[];
 for(const id of ids){{
  H.pose('Normal');H.S.shoes={{style:id,color:'#333333'}};await H.outfit();rows.push(measure(H,'after outfit'));
  for(const pose of ['Normal','A-pose','Walk']){{H.pose(pose);rows.push(measure(H,pose));}}
  H.pose('Normal');const MO=createMotion({{THREE,H}});MO.play('Walk'); const stages=[];
  for(let i=0;i<160;i++){{MO.begin(1/60);MO.end(1/60);if(i%20===19)stages.push(measure(H,'motion Walk '+((i+1)/60).toFixed(2)))}}
  rows.push(...stages);MO.play(null);H.pose('Normal');
 }}
 return {{name,rows}};
}};
"""
bundle=out/'native-heel-probe-bundle.js'
es=old/'node_modules/esbuild/bin/esbuild'
r=subprocess.run([str(es),'--bundle','--format=iife','--target=es2022','--log-level=error','--outfile='+str(bundle)],input=entry.encode(),cwd=old,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
if r.returncode:raise RuntimeError(r.stderr.decode())
def getAsset(url):
 path=unquote(urlparse(url).path).lstrip('/')
 if path.startswith('assets/human/') and not '..' in path.split('/'):
  f=owner/path
  if not f.is_file():f=old/path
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
with sync_playwright() as P:
 B=P.chromium.launch(**({'executable_path':os.environ['CHROME']} if 'CHROME' in os.environ else {}),args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage','--disable-gpu-compositing','--disable-gpu'])
 page=B.new_page(viewport={'width':760,'height':760},device_scale_factor=1)
 page.on('pageerror',lambda e:print('PAGE ERROR',str(e),flush=True))
 page.on('console',lambda m:print('WEB',m.text[:210],flush=True) if m.type in ['error','warning'] else None)
 page.goto('data:text/html,<p>Character heel geometry fixture</p>');page.expose_function('__asset',getAsset);page.evaluate(boot)
 page.evaluate("(code)=>{const s=document.createElement('script');s.textContent=code;document.body.append(s)}",bundle.read_text())
 for name,ids in [('Sienna',['none','shoes05','toigo_ballet_flats','toigo_stiletto_booties','elvs_knee_high_heel_boots1','elvs_wedge_tall_boots1']),('Jules',['none','shoes05'])]:
  print('measuring',name,flush=True)
  info=page.evaluate('async ([name,ids])=>await run(name,ids,"Low")',[name,ids])
  (out/f'{name}.json').write_text(json.dumps(info,indent=2))
  print(name,[(r['selected'],r['label'],r['shoeMin'],r['bodyVisibleMin'],r['shoeVertices']) for r in info['rows'] if r['label'] in ('Normal','A-pose','Walk')],flush=True)
 B.close()
