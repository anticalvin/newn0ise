from pathlib import Path
from PIL import Image
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
import io,math,json,hashlib
HERE=Path(__file__).resolve().parent;WORK=HERE; A=HERE/'figures'/'runtime';PH=HERE/'figures'/'photos';C=HERE/'captures';O=HERE/'figures'/'owner';D=A
W,H=1056,744;M=40
pdfmetrics.registerFont(TTFont('body','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'));pdfmetrics.registerFont(TTFont('bold','/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'))
OUT=HERE/'NEURAL-NET_LIMINAL_CITY_VISUAL_ATLAS.pdf';c=Canvas(str(OUT),pagesize=(W,H),pageCompression=1)
c.setTitle('Neural-Net | Geometry of belonging — liminal city visual atlas')
BG='#101923';CARD='#182634';LINE='#384c60';FG='#e9eef0';MUTE='#b5c5cd';TEAL='#78ddd4';GOLD='#f1c686'
photos={
'cape':('Cape Town: City Bowl (2012)','Scott Marsland · CC BY 3.0','https://commons.wikimedia.org/wiki/File:Cape_Town,_City_Bowl_-_panoramio.jpg','https://creativecommons.org/licenses/by/3.0/'),
'nathan':('Nathan Road, Kowloon (1991)','rogerwp · CC BY 2.0','https://commons.wikimedia.org/wiki/File:HK_Nathan_Road_1991.jpg','https://creativecommons.org/licenses/by/2.0/'),
'station':('Charing Cross concourse (2015)','The wub · CC BY-SA 4.0','https://commons.wikimedia.org/wiki/File:Charing_Cross_station_concourse_01.jpg','https://creativecommons.org/licenses/by-sa/4.0/'),
'pool':('Kuntatalo empty pool, Helsinki (2026)','JIP · CC BY-SA 4.0','https://commons.wikimedia.org/wiki/File:Empty_swimming_pool_at_Kuntatalo.jpg','https://creativecommons.org/licenses/by-sa/4.0/')}
used=[];pg=0
def rect(x,y,w,h,color,stroke=None):c.setFillColor(HexColor(color));c.setStrokeColor(HexColor(stroke or color));c.rect(x,H-y-h,w,h,fill=1,stroke=bool(stroke))
def line(x,y,x2,y2,color=LINE,width=1):c.setStrokeColor(HexColor(color));c.setLineWidth(width);c.line(x,H-y,x2,H-y2)
def txt(x,y,s,size=12,color=FG,font='body'):
 c.setFont(font,size);c.setFillColor(HexColor(color));c.drawString(x,H-y-size,s)
def wrap(s,maxw,size=12,font='body'):
 out=[]
 for paragraph in s.split('\n'):
  w=''
  for a in paragraph.split():
   if pdfmetrics.stringWidth(w+' '+a,font,size)>maxw and w:out.append(w);w=a
   else:w=(w+' '+a).strip()
  out.append(w)
 return out
def para(x,y,s,w,size=12,color=MUTE,font='body',leading=None):
 for l in wrap(s,w,size,font):
  txt(x,y,l,size,color,font);y+=leading or size*1.38
 return y
def link(x,y,label,url,size=11):
 txt(x,y,label,size,TEAL,'body');ww=pdfmetrics.stringWidth(label,'body',size);c.linkURL(url,(x,H-y-size-2,x+ww,H-y+2),relative=0,thickness=0)
def start(n,title,sub):
 global pg
 pg=n;rect(0,0,W,H,BG);txt(M,24,'N0ISE / NEURAL-NET     •     FIELD PLATES 2026',10,TEAL,'bold');txt(M,44,title,31,FG,'bold');para(M,89,sub,W-2*M,12,MUTE)
def end():
 line(M,710,W-M,710);txt(M,719,'ORIGINAL DESIGN DIAGRAMS · ARCHIVED / CURRENT WEBGL EVIDENCE · LINKED STUDY REFERENCES',8,MUTE)
 txt(W-92,717,f'{pg:02d} / 09',10,FG,'bold');c.showPage()
def image(p,x,y,w,h,label,cap='',url=None):
 p=Path(p);rect(x,y,w,h,CARD);im=Image.open(p).convert('RGB');im.thumbnail((int(w*2.3),int(h*2.3)),Image.Resampling.LANCZOS);ratio=min(w/im.width,h/im.height);ww=im.width*ratio;hh=im.height*ratio
 ib=io.BytesIO();im.save(ib,'JPEG',quality=94);ib.seek(0);c.drawImage(ImageReader(ib),x+(w-ww)/2,H-y-h+(h-hh)/2,ww,hh)
 txt(x,y+h+5,label,10,FG,'bold');para(x,y+h+20,cap,w,9,MUTE,leading=12)
 if url:c.linkURL(url,(x,H-y-h,x+w,H-y),relative=0,thickness=0)
 used.append({'page':pg,'source':str(p.relative_to(WORK)),'caption':label,'context':cap,'reference_url':url})
def photo(key,x,y,w,h):
 title,credit,url,lic=photos[key];image(PH/(key+'.jpg'),x,y,w,h,('PHOTO · Nathan Road (1991)' if key=='nathan' else 'REFERENCE PHOTO · '+title),credit+' · resized only.',url);link(x,y+h+36,'Source',url,9);link(x+50,y+h+36,'Licence',lic,9)
def shot(name,x,y,w,h,label=None):
 fresh=C/(name+'.png')
 sources={'east':'historic-eastern-district.jpg','elm':None,'flood':None,'tvs':'historic-television.jpg','roofs':None,'archive':'historic-archive.jpg'}
 path=fresh if fresh.exists() and fresh.stat().st_size>1000 else A/(sources.get(name) or f'current-{name}.jpg')
 if not path.exists():
  alt={'elm':'residence-tide-refined.jpg','flood':'current-reservoir.jpg','roofs':'current-overhead.jpg'}.get(name)
  if alt:
   path=A/alt;label='COMPARABLE CURRENT AREA · '+{'elm':'Tideglass residence','flood':'First Light Reservoir','roofs':'Overhead'}[name]
   image(path,x,y,w,h,label,'Different location; an existing Neural-Net angle, not this district.');return
  rect(x,y,w,h,CARD);para(x+12,y+18,'No capture available for '+name+'. See original diagram and source notes.',w-24,13,MUTE);return
 tag='WebGL fixture at inspected current source' if path==fresh else ('HISTORIC runtime capture · baseline' if 'historic-' in path.name else 'Archived actual pre-release WebGL capture')
 image(path,x,y,w,h,label or ('NEURAL-NET · '+name.replace('-',' ').title()),tag)
def panel(x,y,w,h,title,body):
 rect(x,y,w,h,CARD);txt(x+12,y+12,title,13,TEAL,'bold');para(x+12,y+34,body,w-24,11,MUTE,leading=15)
def diagram(x,y,w,h,mode):
 # original schematic, no borrowed floor plan. Bound control shapes with fixed grid.
 rect(x,y,w,h,'#202f39');sx=w/100;sy=h/58;R=lambda a,b,z,t,col:rect(x+a*sx,y+b*sy,z*sx,t*sy,col)
 L=lambda a,b,d,e,col=TEAL,lw=2:line(x+a*sx,y+b*sy,x+d*sx,y+e*sy,col,lw)
 if mode=='sulphur':
  R(0,43,100,15,'#38444b')
  for a,z,h0,col in [(4,20,40,'#9b6255'),(22,11,27,'#7a7d88'),(34,9,44,'#b88e62'),(68,13,29,'#8a655b'),(82,15,38,'#a87971')]:
   R(a,43-h0,z,h0,col)
   for j in range(43-h0+4,38,8):
    if z>10:R(a+3,j,5,3,GOLD)
  R(4,34,19,9,'#c8955c');R(84,35,13,8,'#70b4af');L(44,47,65,47,GOLD,4);L(47,52,62,52,TEAL)
 elif mode=='east':
  R(0,42,100,16,'#465761')
  for a,z in [(4,23),(34,23),(69,26)]:
   R(a,10,z,32,'#91887b');R(a+5,20,z-10,15,'#324f55')
   for j in range(13,39,8):R(a+2,j,z-4,2,'#c9c2ad')
  L(0,46,100,46,TEAL);R(59,22,6,20,GOLD)
 elif mode=='elm':
  R(0,44,100,14,'#6d6a52')
  for a in (5,28,52,77):
   R(a,31,14,13,'#b7a17b');L(a,31,a+7,23,GOLD);L(a+7,23,a+14,31,GOLD);R(a+6,37,3,7,'#554c42')
   R(a-2,42,18,2,'#82a180')
  L(0,48,100,50,TEAL);L(0,45,100,47,'#9a9f8c')
 elif mode=='market':
  R(0,44,100,14,'#4b5455')
  for a,col in [(4,'#c48d6b'),(28,'#bba35d'),(55,'#699992'),(79,'#ba746f')]:
   R(a,17,16,26,col);R(a+2,29,12,7,'#334853');R(a-2,15,20,4,GOLD)
  L(0,48,100,48,TEAL,4);R(47,36,4,8,'#8e9594')
 elif mode=='flood':
  R(0,31,100,27,'#457a89');R(0,26,27,5,'#a3a397');R(73,26,27,5,'#a3a397');R(9,10,15,16,'#b3a993');R(77,5,15,21,'#8c8f84');R(27,22,46,4,'#c2bda3');L(29,20,71,20,TEAL,3);L(0,31,100,31,'#8fced4')
 elif mode=='over':
  R(0,0,100,7,'#a28c6f');R(0,51,100,7,'#608792')
  for a,h0 in [(8,15),(30,22),(66,17),(88,13)]:R(a,7,9,h0,'#b09a80')
  for a,h0 in [(4,15),(25,12),(56,16),(78,23)]:R(a,51-h0,10,h0,'#759e9c')
  L(12,31,12,17,GOLD,3);L(85,26,85,42,TEAL,3)
 elif mode=='tvs':
  R(0,45,100,13,'#57566a')
  for a,z,h0 in [(5,18,35),(36,22,42),(77,17,31)]:
   R(a,45-h0,z,h0,'#8b8790');R(a+2,42-h0,z-4,13,'#5c9694')
  L(24,48,73,48,TEAL,3);R(60,40,11,5,GOLD)
 elif mode=='roofs':
  R(0,38,100,20,'#344957')
  for a,b,h0 in [(0,22,32),(25,22,24),(52,20,14),(77,23,5)]:
   R(a,h0,b,40-h0,'#958f87')
  for a,b,yy in [(20,28,29),(45,53,21),(71,78,12)]:R(a,yy,b-a,3,GOLD)
  L(3,28,98,2,TEAL,2)
 elif mode=='station':
  R(0,45,100,13,'#777263')
  for a in (5,25,45,65,85):R(a,10,4,35,'#b7b4a4');R(a,9,14,3,'#c6bd9a')
  for a in (10,45,80):R(a,39,13,5,'#8a664e');R(a+3,5,7,4,GOLD)
  L(0,48,100,48,TEAL)
 elif mode=='pool':
  R(0,22,100,36,'#345d78');R(0,20,23,4,'#c2c9be');R(77,20,23,4,'#c2c9be');R(5,24,18,4,'#c2c9be');R(10,28,13,4,'#c2c9be');R(15,32,8,4,'#c2c9be');R(23,36,54,2,'#8cbbbf');L(0,22,100,22,TEAL,2);L(0,17,100,17,GOLD,1)
 elif mode=='forest':
  R(0,43,100,15,'#514f47');R(33,39,34,5,'#7c7c7a')
  for a,z,hh in [(3,3,31),(14,5,38),(22,4,27),(29,3,19),(71,4,25),(78,6,34),(90,5,40)]:
   R(a+z/2,43-hh*.6,1.5,hh*.6,'#b58f63')
   c.setFillColor(HexColor('#5e8b69'));p=c.beginPath();p.moveTo(x+(a-z)*sx,H-y-(43-hh*.25)*sy);p.lineTo(x+(a+z)*sx,H-y-(43-hh*.25)*sy);p.lineTo(x+(a+z/2)*sx,H-y-(43-hh)*sy);p.close();c.drawPath(p,fill=1,stroke=0)
  L(36,45,64,45,TEAL)
 elif mode=='cape':
  R(0,48,100,10,'#4b717c')
  c.setFillColor(HexColor('#7e9585'));p=c.beginPath();p.moveTo(x,H-y-47*sy)
  for a,b in [(0,20),(15,6),(24,8),(28,5),(53,5),(55,18),(70,30),(83,41),(100,47),(100,47)]:p.lineTo(x+a*sx,H-y-b*sy)
  p.close();c.drawPath(p,fill=1,stroke=0)
  for a,b,h0 in [(57,30,9),(65,35,11),(78,40,15),(86,43,8),(93,45,5)]:R(a,b-h0,5,h0,'#d0ba92')
  L(28,12,58,28,GOLD);L(58,28,90,44,TEAL)
 txt(x+8,y+h-14,'ORIGINAL SECTION / NOT TO SCALE',8,FG,'bold')
def board(title,desc,x,y,w,h,mode):diagram(x,y,w,h,mode);txt(x,y+h+5,title,11,FG,'bold');para(x,y+h+20,desc,w,10,MUTE,leading=13)
# 1
start(1,'A city is a section, not a colour','Distinct topology, everyday purpose, material and physical laws. A production atlas for existing places only.')
shot('sulphur',40,124,316,200,'CURRENT · Sulphur Street')
shot('market',370,124,316,200,'CURRENT · Night Market')
shot('overhead',700,124,316,200,'CURRENT · Overhead')
for x,mode,head,detail in [(40,'sulphur','NARROW CANYON','Stacked signs, mixed plot widths, short view and intimate thresholds.'),(370,'market','LOW COVERED SPINE','Lower volumes, offset stall bays, open aisle and local stock.'),(700,'over','TWO URBAN PLANES','Opposite enclosed floors with readable geometry and gravity.')]:
 board(head,detail,x,379,316,132,mode)
panel(40,565,976,118,'ACCEPTANCE  /  Greyscale no-label test','Produce matched street-level entry, middle, landmark and close-use views. Remove the grade and labels. A player must still recognize the location from outline, block rhythm, actual openings, terrain and movement. Keep existing stable addresses and verified interactions. Reuse model catalog; no new maps.')
end()
# 2
start(2,'Sulphur Street / a social cinema canyon','Actual geometry first. Do not solve the owner’s “same cities” criticism by changing only the hue of towers.')
shot('sulphur',40,124,480,283,'NEURAL-NET · actual Sulphur street scene')
photo('nathan',542,124,240,283)
# owner-supplied old game viewport as evidence if present
ref=O/'IMG_4744.jpeg'
if not ref.exists():
 xs=sorted(O.glob('IMG_4744*'));ref=xs[0] if xs else None
if ref and ref.exists():image(ref,797,124,219,283,'OWNER REFERENCE · older game','Supplied image; title/build not independently verified.')
else:panel(797,124,219,283,'OLD-GAME STUDY','Open publisher galleries: contextual authored space, not a borrowed level. See links below.')
board('AUTHORED STREET SECTION','Narrow enclosure, offset fascia, deep window returns, a real pedestrian aisle and a unique distant silhouette.',40,480,400,130,'sulphur')
panel(460,480,556,174,'Build the canyon, not another tower row','2–5 storey target band; shop widths differ, upper walls recede, signs hang at different heights. Warm window pocket against cooler street. Existing Charlie’s / Glass Jaw doors and sidewalk collision survive. Props cluster where used. Camera at avatar eye level should read merchandise and doorway structure.')
link(460,662,'Rockstar official San Andreas screenshots','https://www.rockstargames.com/games/sanandreas',10)
end()
# 3
start(3,'Eastern District / Elm Close','Two types of city living: collective dense blocks versus the domestic ground. Change urban DNA, not surface colour.')
shot('east',40,124,480,246,'NEURAL-NET · Eastern District')
shot('elm',536,124,480,246)
board('EASTERN: civic courts and changing blocks','3–6-storey courtyard/plinth rhythm; broad passages; one stable tower anchor survives each rearrangement.',40,425,480,135,'east')
board('ELM: recognizable private houses','1–2-storey plots, gardens, gates, sloped side streets and individual window/porch lights.',536,425,480,135,'elm')
panel(40,613,480,78,'Eastern checks','Walk the same route before/after scheduled rearrangement without lost collision, access or friends.')
panel(536,613,480,78,'Elm checks','Recognize the neighbor’s house in silhouette; verify mail, door, porch and clear pavement.')
end()
# 4
start(4,'Night Market / the ordinary becomes extraordinary','Architecture gives the social action room to occur. Contrast a compact low market with the tall Sulphur enclosure.')
shot('market',40,124,480,230,'NEURAL-NET · Night Market')
image(A/'v4-coil-close.jpg',536,124,480,230,'NEURAL-NET · actual shop detail','Archived actual earlier WebGL close-up; detailed fixture and signage, not a new asset.')
board('PLAN SECTION / alternating bays','Low roof overhang, narrow stock bay, wide uninterrupted aisle, recognizable vendor rather than repeated concrete towers.',40,405,476,150,'market')
panel(536,405,480,181,'Everyday use + actual material','Art-direct each of the existing stall front identities (wood, glass, fabric, paper). Use the existing AFTER/LINE and packed retail libraries. Counter height and interior depth matter more than decoration count. Keep warm light at the exchange surface, not the entire roof.')
panel(40,624,976,66,'Test at hand height and street height','Readable goods and signs, one genuine open counter, same usable walkway and place ID on two clients; no duplicate fixture/collider overlaps.')
end()
# 5
start(5,'Flooded City / Overhead / Television / Rooftops','When geometry changes, the laws and navigation must change consistently with it. These are four distinct spatial structures.')
for x,name,mode,title,descr in [(40,'flood','flood','FLOODED · horizontal waterline','Walkable deck, water level, bridge and dry return; no invisible barrier.'),(536,'overhead','over','OVERHEAD · opposite planes','Two locally coherent gravity fields, stable camera and usable stairs.')]:
 shot(name,x,124,480,162);board(title,descr,x,324,480,82,mode)
for x,name,mode,title,descr in [(40,'tvs','tvs','TELEVISION · plazas and screens','Vary building silhouette and screen size; explicit watch / enter.'),(536,'roofs','roofs','ROOFTOPS · tiered skyline','Real steps, lifts/ramps, a safe walking return distinct from time trial.')]:
 shot(name,x,453,236,156);board(title,descr,x+248,453,232,110,mode)
end()
# 6
start(6,'Unsent and Interline / liminal architecture','Reference: ordinary transport interiors with precise detail and expected purposes. Keep both forward and reverse thresholds.')
photo('station',40,124,480,230)
shot('unsent',536,124,480,230,'NEURAL-NET · Unsent Concourse')
shot('interline-001',40,419,230,145)
shot('interline-018',286,419,230,145)
shot('interline-101',532,419,230,145)
board('SCHEMATIC','Ribs, bench, long sightline, real illuminated departure mouth.',778,419,238,145,'station')
panel(40,620,976,68,'Liminal without a trap','Each of five existing architecture families should feature one familiar anchor, one strange detail, real forward/previous and near/far step-out. Verify 15 successive rooms, both exit directions and calm mode. Do not reward getting lost.')
end()
# 7
start(7,'First Light Reservoir / water as architecture','Make the waterline, floor, reflection and route legible. Horror is optional; the social sanctuary should be welcoming.')
photo('pool',40,124,480,245)
image(A/'reservoir-after.jpg',536,124,480,245,'NEURAL-NET · First Light Reservoir','Actual matched-grade WebGL A/B; corrected exposure candidate, not live deployment evidence.')
board('WATER SECTION / original geometry','Physically separate walkable ledge, waterline, submerged steps and reflection. Keep the exit sheltered and dry.',40,432,480,146,'pool')
panel(536,432,480,183,'Quiet is a use, not a failure','Real ceramic material, water highlight, drain and reflected sky. A bench lets two people face the horizon without performing a task. Preserve actual bounded water and safe deck geometry from the current source. No unsupported swimming or depth claim.')
link(40,644,'Andrew Quist: Anemoiapolis official page','https://q-andrew.itch.io/anemoiapolis',10)
link(536,644,'POOLS developer gallery','https://store.steampowered.com/app/2663530/POOLS/',10)
end()
# 8
start(8,'Terrain: no city floats on a plane','Cape Town is a reference for how terrain makes an urban area physically recognizable, not a new world to copy.')
photo('cape',40,124,976,215)
board('CITY BOWL / terrain-first profile','Mountain edge, stepped urban neighborhoods, descent to a waterfront. Original schematic, not measured ground survey.',40,404,600,165,'cape')
panel(656,404,360,213,'N0ISE terrain contract','Compare real ground elevation at approach, threshold and interior. Street grades, hillside cuts, retaining walls and curb heights must agree with navigation and vehicle grounding. Use distinct skyline and terrain identities in MZANZI as well; do not flatten every city to the same plot.')
link(40,640,'Rockstar San Andreas official gallery · study transitions between urban fabric and countryside','https://www.rockstargames.com/games/sanandreas',10)
para(40,660,'No map copied. For Neural-Net refine existing districts only: gentle grades in Elm, contrasting courts in Eastern, layered roofs in Sulphur. Preserve stable addresses.',976,11,MUTE)
end()
# 9
start(9,'A place worth returning to','Green Distance and the Archive: a journey and a memory. Actual engine evidence, not a new asset package.')
image(A/'forest-deep.jpg',40,124,480,246,'NEURAL-NET · Green Distance','Actual pre-release browser screenshot after 824 m / 12 chunks; local driving.')
shot('archive',536,124,480,246,'NEURAL-NET · Archive')
board('FOREST / changing depth and landscape','Dense conifer band, broadleaf and mossy clearings, open road, real purposeful pull-off. Deterministic signed-region LOD.',40,426,480,124,'forest')
panel(536,426,480,184,'GALLERY / attention is voluntary','Actual art at eye height with labels, creator and source. Private postcard by explicit choice, optional reviewed exhibition, real bench and a dependable route. Never extract mood from which art someone selects. Keep local/shared and consent boundaries clear.')
link(40,624,'Jung’s Dreams — Princeton University Press','https://press.princeton.edu/books/paperback/9780691150482/dreams',10)
link(40,643,'Ram Dass on being present','https://www.ramdass.org/what-does-it-mean-to-be-here-now/',10)
link(536,624,'Osamu Sato creator interview','https://daily.redbullmusicacademy.com/2017/11/osamu-sato-interview/',10)
link(536,643,'Subliminal official developer page','https://store.steampowered.com/app/2300840/Subliminal/',10)
para(40,666,'Final QA: two independent clients where supported; human-scale collision; view, action, return; truthful local/published state; source license; bounded memory and actual device measurement.',976,10,MUTE)
end()
c.save()
(HERE/'visual_reference_manifest.json').write_text(json.dumps({'pdf':OUT.name,'photographs':[dict(id=k,title=v[0],creator_license=v[1],source=v[2],license=v[3],sha256=hashlib.sha256((PH/(k+'.jpg')).read_bytes()).hexdigest()) for k,v in photos.items()],'images':used,'notes':'Original diagrams. Royalty/rights are not inferred. Archive WebGL proof identified by source; comparable alternatives never claimed as the missing world. No external commercial game screenshots embedded.'},indent=2))
print(OUT)
