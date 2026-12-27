# Mesa surfaceless GLES3 isolated production eye-catchlight and tone-map arithmetic.
# This intentionally does NOT render the full eye/mesh, lights, iris texture or browser app.
# Requires libEGL, libGLESv2 and the companion source-probe mjs. No files or user data written.
import ctypes as c, os, json, sys, subprocess
from pathlib import Path
os.environ['EGL_PLATFORM']='surfaceless';os.environ['LIBGL_ALWAYS_SOFTWARE']='1';os.environ['LP_NUM_THREADS']='1'
base=Path(__file__).resolve().parent
repo=sys.argv[1] if len(sys.argv)>1 else '.'
d0=json.loads(subprocess.check_output(['node',str(base/'eyes-lighting-probe.mjs'),repo],text=True))
E=c.CDLL('libEGL.so.1');G=c.CDLL('libGLESv2.so.2')
I=c.c_int;U=c.c_uint;F=c.c_float;P=c.c_void_p;C=c.c_char_p
def fn(lib,id,result,*types):
 a=getattr(lib,id);a.restype=result;a.argtypes=list(types);return a
def ee(id,r,*a):return fn(E,'egl'+id,r,*a)
def gg(id,r,*a):return fn(G,'gl'+id,r,*a)
def ints(*vs):return (I*len(vs))(*vs)
d=ee('GetDisplay',P,P)(None);ma=I();mi=I()
assert ee('Initialize',U,P,P,P)(d,c.byref(ma),c.byref(mi))
assert ee('BindAPI',U,U)(0x30a0)
conf=P();n=I();assert ee('ChooseConfig',U,P,P,P,I,P)(d,ints(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3038),c.byref(conf),1,c.byref(n)) and n.value
W,H=8,8;pbuf=ee('CreatePbufferSurface',P,P,P,P)(d,conf,ints(0x3057,W,0x3056,H,0x3038));ctx=ee('CreateContext',P,P,P,P,P)(d,conf,None,ints(0x3098,3,0x3038));assert ee('MakeCurrent',U,P,P,P,P)(d,pbuf,pbuf,ctx)
def shader(kind,src):
 i=gg('CreateShader',U,U)(kind);s=C(src.encode());gg('ShaderSource',None,U,I,c.POINTER(C),P)(i,1,c.byref(s),None);gg('CompileShader',None,U)(i);ok=I();gg('GetShaderiv',None,U,U,P)(i,0x8B81,c.byref(ok))
 if not ok.value:
  log=c.create_string_buffer(4096);gg('GetShaderInfoLog',None,U,I,P,P)(i,4096,None,log);raise Exception(log.value.decode())
 return i
vert=shader(0x8B31,'#version 300 es\nprecision highp float;void main(){vec2 xy=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(xy*2.-1.,0.,1.);}')
frag='#version 300 es\nprecision highp float;out vec4 outColor;uniform vec3 incomingLight,viewDir;uniform float occ,neutral,enableFake;\n'+d0['toneSource']+'\n'+d0['colorSource']+'\nvoid main(){vec3 outgoingLight=incomingLight,normal=vec3(0.,0.,1.),vViewPosition=viewDir;float eyOcc=occ;\nif(enableFake>.5){\n'+d0['catchBlock']+'\n}outColor=sRGBTransferOETF(vec4(neutral>.5?NeutralToneMapping(outgoingLight):ACESFilmicToneMapping(outgoingLight),1.));}'
f=shader(0x8B30,frag);p=gg('CreateProgram',U)()
for sh in (vert,f):gg('AttachShader',None,U,U)(p,sh)
gg('LinkProgram',None,U)(p);ok=I();gg('GetProgramiv',None,U,U,P)(p,0x8B82,c.byref(ok));assert ok.value
gg('UseProgram',None,U)(p)
def uniform(key,*v):gg('Uniform%df'%len(v),None,I,*([F]*len(v)))(gg('GetUniformLocation',I,U,C)(p,key.encode()),*v)
def sample(L,occ,mode,exp,match,enabled):
 uniform('toneMappingExposure',exp);uniform('incomingLight',*L);uniform('viewDir',*(.28,-.26,(1-.28**2-.26**2)**.5) if match else (0.,0.,1.));uniform('occ',occ);uniform('neutral',1. if mode=='Neutral' else 0.);uniform('enableFake',1. if enabled else 0.)
 gg('Viewport',None,I,I,I,I)(0,0,W,H);gg('DrawArrays',None,U,I,I)(4,0,3)
 pix=(c.c_ubyte*(W*H*4))();gg('ReadPixels',None,I,I,I,I,U,U,P)(0,0,W,H,0x1908,0x1401,pix)
 return list(pix[:3])
# These RGB inputs are deliberate linear input probes, NOT a scene light integrator, nor measured iris albedo.
cases={'blackout':(0.,0.,0.),'darkBrownProbe':(.035,.014,.007),'blueProbe':(.015,.045,.10),'offWhiteProbe':(.38,.35,.31)}
rows={}
for L in d0['lightRows']:
 name=L['name'];m=L['tone'];e=L['exposure']
 if name not in ('Studio','Dusk','Portrait','Showroom','Grazing'):continue
 rows[name]={tag:{'noCard':sample(rgb,1,m,e,True,False),'alignedCard':sample(rgb,1,m,e,True,True),'offCard':sample(rgb,1,m,e,False,True),'shade20PercentCard':sample(rgb,.2,m,e,True,True)} for tag,rgb in cases.items()}
d0.pop('catchBlock');d0.pop('toneSource');d0.pop('colorSource');d0['renderer']=gg('GetString',C,U)(0x1F01).decode();d0['scope']='Isolated exact synthetic camera catchlight + production Three tone mapping, RGB display bytes. No full eye geometry/lighting/browser.'
d0['displayRGB']=rows
assert rows['Dusk']['blackout']['noCard']==[0,0,0]
assert rows['Dusk']['blackout']['alignedCard'][0]>200
print(json.dumps(d0,indent=2))
