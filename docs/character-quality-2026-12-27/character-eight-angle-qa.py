#!/usr/bin/env python3
"""Eight-angle actual-page regression. Run on GPU/WebGL2 capable machine.
python docs/character-quality-2026-12-27/character-eight-angle-qa.py http://localhost:8791/character.html?from=mzanzi out/before
python docs/character-quality-2026-12-27/character-eight-angle-qa.py http://localhost:8792/character.html?from=mzanzi out/after
CHROME=/path/to/chromium optional. PLAYWRIGHT must already be installed. Does not use synthetic images."""
import math,sys,os,time,json,base64,io
from PIL import Image, ImageStat
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
url,out=sys.argv[1],Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
if urlparse(url).scheme not in ('http','https'):raise ValueError('Serve the candidate checkout over HTTP')
tiers=os.environ.get('QA_TIERS','High,Low').split(',')
looks=[('male','short03'),('male','g:slick'),('male','g:ivy'),('male','g:buzz'),('male','none'),('female','g:loosepony'),('female','g:cornrows'),('female','g:afro')]
with sync_playwright() as P:
 args=['--disable-dev-shm-usage','--ignore-gpu-blocklist']
 if os.environ.get('SOFTWARE_WEBGL')=='1':args+=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
 launch={'headless':True,'args':args}
 if os.environ.get('CHROME'): launch['executable_path']=os.environ['CHROME']
 browser=P.chromium.launch(**launch)
 reports=[]
 for tier in tiers:
  context=browser.new_context(viewport={'width':1280,'height':900},device_scale_factor=1,service_workers='block')
  context.add_init_script("localStorage.setItem('n0.figtier',"+json.dumps(tier)+");localStorage.setItem('n0.figlight','Showroom');localStorage.setItem('n0.figtab','0');")
  page=context.new_page();page.set_default_timeout(120000);errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url,wait_until='domcontentloaded')
  page.wait_for_function("!!(window.__hum&&window.__three&&window.__cam&&window.__setState&&document.body.dataset.fstate==='ready')")
  info=page.evaluate("""()=>{const gl=__three.renderer.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info');return{tier:__hum.portrait.tier,gl:gl.getParameter(gl.VERSION),renderer:x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),lost:gl.isContextLost(),webgl2:gl instanceof WebGL2RenderingContext,canvas: [gl.drawingBufferWidth,gl.drawingBufferHeight]}}""")
  if not info['webgl2'] or info['lost']:raise RuntimeError('No functioning WebGL2: '+str(info))
  if info['tier']!=tier:raise RuntimeError('Unexpected render tier '+str(info))
  print(tier,info,flush=True)
  for base,style in looks:
   name=base+'-'+style.replace(':','_');d=out/tier/name;d.mkdir(parents=True,exist_ok=True)
   state=page.evaluate("""async ([base,style])=>{const H=__hum, s=structuredClone(H.S);s.base=base;s.gender=base==='male'?1:0;s.hair={style,color:'#291c15'};s.seed=42;s.pose='Normal';s.living=false;s.head={style:'none',color:'#000000'};s.beard={style:'none',color:'#291c15'};await __setState(s);await H.groom().settled();__motion?.snap();return {style:H.S.hair.style,pose:H.S.pose,base:H.S.base}}""",[base,style])
   if state!={'style':style,'pose':'Normal','base':base}:raise RuntimeError('State mismatch '+str(state))
   page.wait_for_timeout(1000)
   for i in range(9):
    a=i*math.pi/4; direction=[math.sin(a),.06,math.cos(a)] if i<8 else [0,1,.08]
    frame=page.evaluate("""direction=>{const {THREE,camera,scene,renderer}=__three,H=__hum,gl=renderer.getContext();if(gl.isContextLost())throw Error('context lost');H.root.updateMatrixWorld(true);const a=H.root.getObjectByName('Eye.L'),b=H.root.getObjectByName('Eye.R'),l=a.getWorldPosition(new THREE.Vector3()),r=b.getWorldPosition(new THREE.Vector3()),target=l.add(r).multiplyScalar(.5);target.z-=.033;target.y+=.018;__cam.snapCam(target,.55,new THREE.Vector3(...direction));camera.clearViewOffset();camera.updateProjectionMatrix();renderer.render(scene,camera);return renderer.domElement.toDataURL('image/png').split(',')[1]}""",direction)
    blob=base64.b64decode(frame)
    im=Image.open(io.BytesIO(blob)).convert('RGB')
    if max(ImageStat.Stat(im).stddev)<3:raise RuntimeError('Blank frame: '+name)
    (d/(f'{i*45:03}.png' if i<8 else 'crown.png')).write_bytes(blob)
   # Eight azimuths plus crown share the same distance.
   print(tier,name,'9 actual frames captured',flush=True);reports.append({'tier':tier,'look':name,'state':state,'capabilities':info})
  if errors:raise RuntimeError('Page errors '+repr(errors))
  context.close()
 browser.close()
 (out/'report.json').write_text(json.dumps(reports,indent=2))
