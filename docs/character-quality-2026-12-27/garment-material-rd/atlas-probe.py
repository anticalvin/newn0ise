from __future__ import annotations
import argparse,json,numpy as np
from PIL import Image,ImageDraw
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('assets',type=Path,nargs='?',default=Path('assets/human'));a=p.parse_args();root=a.assets/'a'
ids=['toigo_fisherman_sweater','elvs_male_shirt_untucked_bd1','namuhekam_male_polo_shirt','elvs_hooded_sweat_jacket1','toigo_long_full_skirt','toigo_tiered_skirt','elvs_jeans_straight_leg','toigo_female_double-breasted_suit','elvs_male_logo_tshirt1']
def srgb_to_lin(a):return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
def lin_to_srgb(a):return np.where(a<=.0031308,12.92*a,1.055*np.power(a,1/2.4)-.055)
tints={'white':'ffffff','cream':'eee9dd','royal_blue':'3468e5','sage':'87af8a'}
res={}
for id in ids:
 p=json.loads((root/(id+'.json')).read_text());b=(root/(id+'.bin')).read_bytes();uv=np.frombuffer(b,dtype='<f4',count=p['n']*2,offset=p['uv']).reshape(-1,2);tri=np.frombuffer(b,dtype='<u4' if p.get('big') else '<u2',count=p['tris'],offset=p['idx']).reshape(-1,3)
 N=512;original=Image.open(root/p['tex']);im=original.convert('RGBA').resize((N,N),Image.Resampling.BILINEAR);raw=np.asarray(im);mask=Image.new('1',(N,N));d=ImageDraw.Draw(mask);u=uv.copy();u[:,0]*=N-1;u[:,1]=(1-uv[:,1])*(N-1)
 for aa,bb,cc in tri:d.polygon([tuple(u[aa]),tuple(u[bb]),tuple(u[cc])],fill=1)
 valid=np.asarray(mask).astype(bool)&(raw[:,:,3]>=128);rgb=raw[:,:,:3][valid].astype(np.float32)/255
 info={'texture':p['tex'],'original_size':original.size,'UV_covered_opaque_texels_n':len(rgb),'transparent_meta':p['transparent'],'median_rgb':np.median(rgb*255,axis=0).round().astype(int).tolist(),'p95_rgb':np.percentile(rgb*255,95,axis=0).round().astype(int).tolist(),'tint_results':{}}
 for label,h in tints.items():
  col=np.array([int(h[i:i+2],16)/255 for i in range(0,6,2)]);out=lin_to_srgb(srgb_to_lin(rgb)*srgb_to_lin(col));Y=srgb_to_lin(out)@np.array([.2126,.7152,.0722])
  info['tint_results'][label]={'median_rgb':np.median(out*255,axis=0).round().astype(int).tolist(),'median_linear_luma':round(float(np.median(Y)),3),'p05_95_linear_luma':[round(float(v),3) for v in np.percentile(Y,[5,95])]}
 res[id]=info
print(json.dumps({'scope':'UV-covered alpha >= 0.5 native atlas samples at 512x512, texture RGB linear tint multiplication, no lighting or in-game render claim','results':res},indent=2))
