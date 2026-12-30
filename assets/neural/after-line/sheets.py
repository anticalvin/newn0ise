"""Asset contact sheets and sample JPEG renders (requires Pillow)."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json
p=Path(__file__).parent
m=json.loads((p/'manifest.json').read_text())
fontdir=Path('/usr/share/fonts/truetype/dejavu')
if not fontdir.exists():fontdir=Path('/usr/share/fonts/truetype/liberation2')
def font(size,bold=False):
    f=fontdir/('DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf')
    try:return ImageFont.truetype(str(f),size)
    except:return ImageFont.load_default()
for suffix,name in [('front','contact-sheet'),('back','reverse-sheet')]:
    W,H=1800,2204;im=Image.new('RGB',(W,H),(13,23,29));d=ImageDraw.Draw(im)
    d.text((38,24),'AFTER / LINE',fill=(246,221,173),font=font(47,True))
    d.text((40,84),'NEURAL-NET  /  25 ORIGINAL MODULAR PROPS  /  '+('FRONT' if suffix=='front' else 'REVERSE'),fill=(170,194,181),font=font(21))
    cw=344;ch=401
    for i,a in enumerate(m['assets']):
        x=35+(i%5)*346;y=140+(i//5)*ch
        r=Image.open(p/'renders'/f"{a['id']}-{suffix}.png").convert('RGB').resize((cw-12,cw-12),Image.Resampling.LANCZOS)
        im.paste(r,(x+6,y+4))
        d.text((x+9,y+341),a['id'].replace('_',' ').upper(),fill=(238,225,189),font=font(18,True))
        s=a['dimensions_m'];d.text((x+9,y+366),f"{s['width']:.2f} × {s['depth']:.2f} × {s['height']:.2f} m   /   {a['triangles']:,} tri",fill=(151,177,173),font=font(15))
    d.text((35,H-38),'Editable Blender collections • Material-batched GLB • Metre scale • Original asset library, not gameplay integration',font=font(16),fill=(128,156,156))
    im.save(p/(name+'.jpg'),quality=91,optimize=True,subsampling=0)
for name in ('AFTERLINE-concourse','AFTERLINE-walkthrough'):
    im=Image.open(p/'renders'/(name+'.png')).convert('RGB')
    im.save(p/(name+'.jpg'),quality=93,optimize=True,subsampling=0)
