"""Prepare CPU fixture input bytes from existing source asset, no network.
Pillow decodes photograph and creates deterministic fixture-only star ink mask."""
import sys, math
from pathlib import Path
from PIL import Image, ImageDraw
repo=Path(sys.argv[1]); out=Path(sys.argv[2] if len(sys.argv)>2 else '.');out.mkdir(exist_ok=True)
im=Image.open(repo/'assets/human/a/skin_young_african_male.jpg').convert('RGBA')
for n in (1024,2048):
 (out/('photo-%d.rgba'%n)).write_bytes(im.resize((n,n),Image.Resampling.BILINEAR).tobytes())
c=Image.new('RGBA',(256,256));d=ImageDraw.Draw(c)
q=[(128+math.cos(-math.pi/2+i*math.pi/5)*(44 if i%2 else 110),128+math.sin(-math.pi/2+i*math.pi/5)*(44 if i%2 else 110)) for i in range(10)]
d.line(q+[q[0]],fill=(0,0,0,255),width=5,joint='curve');d.ellipse((6,6,250,250),outline=(0,0,0,255),width=5)
(out/'ink-star.rgba').write_bytes(c.tobytes())
