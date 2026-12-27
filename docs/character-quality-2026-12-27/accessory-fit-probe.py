import base64,subprocess,sys,json,mimetypes,os,shutil
from pathlib import Path
from urllib.parse import urlparse,unquote
from playwright.sync_api import sync_playwright
root=Path(os.environ.get('N0ISE_EVIDENCE_DIR','accessory-fit-evidence')).resolve();root.mkdir(parents=True,exist_ok=True)
owner=Path(os.environ.get('N0ISE_SOURCE','.')).resolve(); out=root/'mesh';out.mkdir(exist_ok=True)
tmpdir=root/'tmp';tmpdir.mkdir(exist_ok=True);os.environ['TMPDIR']=str(tmpdir)
chrome=os.environ.get('N0ISE_CHROMIUM') or shutil.which('chromium') or shutil.which('google-chrome')
if not chrome:raise RuntimeError('Set N0ISE_CHROMIUM to a working Chromium/headless-shell executable')
entry=r"""
import * as THREE from 'three';
import {createHuman} from '__ROOT__/src/human.js';
import {MZANZI_PRESETS} from '__ROOT__/ui/mzanzi-presets.js';
const fixtures={
 Sienna:{base:'Sienna',detail:{}}, Jules:{base:'Jules',detail:{}},
 NoseCheek:{base:'Sienna',detail:{'nose/nose-trans-backward-forward':.75,'nose/nose-hump-decr-incr':.85,'nose/nose-width1-decr-incr':.65,'cheek/cheek-bones-decr-incr':.70}},
 WideEar:{base:'Jules',detail:{'head/head-scale-horiz-decr-incr':.7,'ears/ear-trans-backward-forward':.72,'ears/ear-scale-decr-incr':.65}},
 NarrowEar:{base:'Sienna',detail:{'head/head-scale-horiz-decr-incr':-.7,'ears/ear-trans-backward-forward':-.72,'ears/ear-scale-decr-incr':-.65}}
};
const glasses=['none','toigo_round_glasses_leopard','spamrakuen_sagerfrogs_glasses_01','elvs_ladies_sunglass1','round'];
let H=null;
const v=new THREE.Vector3(), q=new THREE.Quaternion();
const enc=(arr)=>{const bytes=new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength);let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(s)}
function bone(k){return H.bones.find(b=>b.name===k)}
function geometry(m){
 const g=m.geometry,at=g.attributes.position,p=new Float32Array(at.count*3);
 for(let i=0;i<at.count;i++){m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld);p.set(v.toArray(),i*3)}
 const idx=g.index?new Uint32Array(g.index.array):Uint32Array.from({length:at.count},(_,i)=>i);
 return {name:m.name,p:enc(p),i:enc(idx),alpha:m.material?.alphaTest??null,transparent:m.material?.transparent??null};
}
function capture(pose){
 H.pose(pose);H.root.updateMatrixWorld(true);
 const imported=H.slotMesh('glasses');let meshes=[];
 if(imported)meshes=[geometry(imported)];else H.root.traverse(n=>{if(n.isMesh&&n.name.startsWith('Glasses.'))meshes.push(geometry(n))});
 const landmarks=Object.fromEntries(['head','eye.L','eye.R','neck01','neck02'].map(k=>[k,bone(k)?.getWorldPosition(v).toArray()]));
 const headQ=bone('head').getWorldQuaternion(q).toArray();
 return {pose,body:geometry(H.body),glasses:meshes,landmarks,headQ,valid:H.validate().ok,actual:imported?.name||meshes.map(x=>x.name),selected:structuredClone(H.S.glasses)};
}
window.setup=async function(key){
 const f=fixtures[key];const preset=structuredClone(MZANZI_PRESETS[f.base]);
 const initial={...preset,living:false,pose:'Normal',seed:42,hair:{style:'none',color:'#222222'},beard:{style:'none',color:'#222222'},glasses:{style:'none',color:'#ffffff'},detail:{...(preset.detail||{}),...f.detail}};
 if(!H){H=await createHuman({THREE,initial});H.setTier('Low')}else{H.load(initial);await H.apply();await H.outfit()}
 H.pose('Normal');H.root.updateMatrixWorld(true);
 const validIds=new Set(H.man.detail.map(d=>d.id));return {fixture:key,applied:Object.keys(f.detail).map(k=>[k,H.S.detail[k],validIds.has(k)]),valid:H.validate().ok}
};
window.measure=async function(style,opts,poses){
 H.pose('Normal'); H.S.glasses={style,color:'#ffffff',...opts};await H.outfit();await H.apply();
 return poses.map(capture);
};
window.fixtureNames=Object.keys(fixtures); window.styles=glasses;
""".replace('__ROOT__',str(owner))
bundle=root/'accessory-probe.bundle.js'
es=owner/'node_modules/esbuild/bin/esbuild'
r=subprocess.run([str(es),'--bundle','--format=iife','--target=es2022','--log-level=error','--outfile='+str(bundle)],input=entry.encode(),cwd=owner,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
if r.returncode:raise RuntimeError(r.stderr.decode())
def getAsset(url):
 p=unquote(urlparse(url).path).lstrip('/')
 if p.startswith('assets/human/') and '..' not in p.split('/'):
  f=owner/p
  if f.is_file():return [200,mimetypes.guess_type(p)[0] or 'application/octet-stream',base64.b64encode(f.read_bytes()).decode()]
 return [404,'text/plain','']
boot="""()=>{
 function storage(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,''+v),removeItem:k=>m.delete(k)}}
 for(const key of ['localStorage','sessionStorage'])Object.defineProperty(window,key,{value:storage(),configurable:true});
 const lookup=async input=>{let [status,type,b64]=await __asset(new URL(typeof input==='string'?input:input.url,'https://fixture.test/').href);const a=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));return {status,type,b64,a};};
 window.fetch=async input=>{let {status,type,a}=await lookup(input);return new Response(a,{status,headers:{'content-type':type}})};
 const d=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
 Object.defineProperty(HTMLImageElement.prototype,'src',{get:d.get,set(v){if(String(v).startsWith('data:')||String(v).startsWith('blob:'))return d.set.call(this,v);lookup(v).then(({status,type,b64})=>{if(status===200)d.set.call(this,'data:'+type+';base64,'+b64);else this.dispatchEvent(new Event('error'));})}});
}"""
with sync_playwright() as PW:
 B=PW.chromium.launch(executable_path=chrome,args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage','--disable-gpu-compositing','--disable-gpu'])
 page=B.new_page(viewport={'width':760,'height':760})
 page.on('pageerror',lambda e:print('PAGE ERROR',str(e)[:240],flush=True))
 page.goto('data:text/html,<p>Accessory fit: real n0ise CPU rig geometry</p>')
 page.expose_function('__asset',getAsset);page.evaluate(boot)
 page.evaluate("(code)=>{const s=document.createElement('script');s.textContent=code;document.body.append(s)}",bundle.read_text())
 for fixture in (sys.argv[1:] or page.evaluate('fixtureNames')):
  info=page.evaluate('async k=>await setup(k)',fixture);print(info,flush=True)
  for style in page.evaluate('styles'):
   poses=['Normal','Walk'] if style!='none' else ['Normal']
   data=page.evaluate('async ([s,o,p])=>await measure(s,o,p)',[style,{},poses])
   (out/f'{fixture}--{style}.json').write_text(json.dumps({'info':info,'rows':data}))
   print(fixture,style,[(r['pose'],r['valid'],r['actual']) for r in data],flush=True)
  if fixture=='NoseCheek':
   for name,opts in [('depth25',{'depth':.025}),('depthminus15',{'depth':-.015})]:
    style='toigo_round_glasses_leopard';data=page.evaluate('async ([s,o,p])=>await measure(s,o,p)',[style,opts,['Normal']])
    (out/f'{fixture}--{style}--{name}.json').write_text(json.dumps({'info':info,'rows':data}))
    print(fixture,style,name,[(r['valid'],r['actual']) for r in data],flush=True)
 B.close()
