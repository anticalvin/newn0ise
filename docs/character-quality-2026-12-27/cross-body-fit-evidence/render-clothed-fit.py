"""CPU orthographic diagnostic of actual *clothed* fitted surfaces.
No internal body surface is rendered; visible body uses bodyHide's index array.
Neutral material and calibrated lighting only, not a production renderer.
"""
from pathlib import Path
import numpy as np,json,base64,sys
from PIL import Image,ImageDraw
root=Path(__file__).parent
def arr(x,t='<f4',w=3):return np.frombuffer(base64.b64decode(x),dtype=t).reshape(-1,w)
def draw_scene(f,side=False,W=250,H=420):
    scale=H/1.28; center_y=.68
    rgba=np.full((H,W,3),[24,28,33],np.float32);depth=np.full((H,W),-1e9)
    for slot in ['body','top','bottom','shoes']:
        m=f['meshes'][slot];v=arr(m['p']).copy();i=arr(m['i'],'<u4')
        if side: v=v[:,[2,1,0]];v[:,0]*=-1
        world=v.copy()
        px=v[:,0]*scale+W*.5;py=-(v[:,1]-center_y)*scale+H*.5
        p=np.column_stack([px,py,v[:,2]])
        col={'body':[150,143,132],'top':[179,179,177],'bottom':[93,119,150],'shoes':[125,124,121]}[slot]
        # Weighted smooth normals by welded position, UV seams stay visually neutral.
        normal=np.zeros_like(v);tri=world[i];fn=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
        for k in range(3):np.add.at(normal,i[:,k],fn)
        _,g=np.unique(np.round(v,6),axis=0,return_inverse=True)
        gnorm=np.zeros((int(g.max())+1,3),np.float32);np.add.at(gnorm,g,normal);normal=gnorm[g];normal/=np.linalg.norm(normal,axis=1,keepdims=True).clip(1e-10)
        light=np.array([-.45,.72,.53]);lit=.32+.68*np.maximum(0,normal@light)
        for ids in i:
            a,b,c=p[ids]
            lo=np.maximum(0,np.ceil(np.min([a[:2],b[:2],c[:2]],0)-.5).astype(int));hi=np.minimum([W-1,H-1],np.floor(np.max([a[:2],b[:2],c[:2]],0)-.5).astype(int))
            if (hi<lo).any():continue
            u=b-a;w=c-a;den=u[0]*w[1]-u[1]*w[0]
            if abs(den)<1e-8:continue
            X,Y=np.meshgrid(np.arange(lo[0],hi[0]+1)+.5,np.arange(lo[1],hi[1]+1)+.5);dx=X-a[0];dy=Y-a[1]
            s=(dx*w[1]-dy*w[0])/den;t=(u[0]*dy-u[1]*dx)/den
            z=a[2]+s*u[2]+t*w[2]
            sub=depth[lo[1]:hi[1]+1,lo[0]:hi[0]+1];q=(s>=-1e-5)&(t>=-1e-5)&(s+t<=1+1e-5)&(z>sub)
            if not q.any():continue
            shade=(1-s-t)*lit[ids[0]]+s*lit[ids[1]]+t*lit[ids[2]]
            rgb=rgba[lo[1]:hi[1]+1,lo[0]:hi[0]+1];rgb[q]=np.asarray(col)*shade[q,None];sub[q]=z[q]
    return Image.fromarray(np.asarray(rgba.clip(0,255),np.uint8))
names=['FemaleClassic','MidClassic','MaleClassic','FemaleStraight','SiennaClassic']
labels=['175cm female morph / classic','175cm intermediate / classic','175cm male morph / classic','175cm female / straight-leg','Sienna / classic']
W,H=250,420
im=Image.new('RGB',(5*(W*2+10)+20,H+90),(17,20,24));d=ImageDraw.Draw(im);d.text((14,10),'Actual fitted geometry 9c9ac49c · A-pose · matched orthographic views · neutral clay diagnostic',fill=(255,255,255))
for j,(name,label) in enumerate(zip(names,labels)):
    f=json.load(open(root/'before'/(name+'-A-pose.json')))
    X=15+j*(W*2+10);d.text((X,34),label,fill=(255,255,255))
    for k in range(2):
        im.paste(draw_scene(f,k==1,W,H),(X+k*W,54))
        d.text((X+k*W+10,H+60),['Front','Side'][k],fill=(200,208,213))
im.save(root/'actual-clothed-fit-contact.png')
