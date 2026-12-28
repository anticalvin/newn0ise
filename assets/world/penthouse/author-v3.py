"""Original Cape penthouse V3 native art. All authored geometry is static scenery in metres."""
from pathlib import Path
import math,random,json,itertools
P=Path(__file__).parent; N=P/'native';N.mkdir(exist_ok=True)
M={
'clay':'material("Klei warm sand ceramic","#b1a38f",pattern="grain",color2="#867c70",scale=.085,bump=.0004,roughness=.83)',
'charcoal':'material("Basalt charcoal ceramic","#484d4a",pattern="grain",color2="#6b7067",scale=.104,bump=.0003,roughness=.78)',
'ash':'material("honed ash limestone","#d1c4b2",look="concrete",color2="#a39b8d",scale=.13,bump=.00042,roughness=.69)',
'mulch':'material("rich dark bark mulch","#534239",look="soil",color2="#a58d70",scale=.08,bump=.0013,roughness=.98)',
'chip':'material("distinct natural pine bark chips","#8b6548",pattern="wood",color2="#573b2b",scale=.076,bump=.00045,roughness=.9)',
'bark':'material("silver warm branching bark","#7b6c56",pattern="wood",color2="#463d34",scale=.09,bump=.0015,roughness=.90)',
'young':'material("olive green young branches","#767962",roughness=.72)',
'olive1':'material("dusty olive leaf","#466451",roughness=.62,coat=.1)',
'olive2':'material("sage olive leaf","#728873",roughness=.62,coat=.1)',
'olive3':'material("dark olive leaf","#334e3c",roughness=.59,coat=.12)',
'olive4':'material("new olive leaf","#88987a",roughness=.65,coat=.08)',
'palm1':'material("deep forest palm foliage","#31513d",roughness=.52,coat=.15)',
'palm2':'material("sunlit palm foliage","#4c6e4c",roughness=.53,coat=.13)',
'palm3':'material("young chartreuse palm foliage","#749259",roughness=.59,coat=.11)',
'palmstem':'material("palm rachis and green branches","#827a4c",roughness=.72)',
'bronze':'material("cast champagne bronze","#a38858",metallic=.84,roughness=.35,anisotropy=.3)',
'black':'material("smoked architectural graphite","#353b39",roughness=.58,metallic=.42)',
'cloth':'material("soft unbleached cotton","#eee5d5",pattern="weave",color2="#bcb0a0",scale=.015,bump=.00021,sheen=.19,roughness=.87)',
'clothes2':'material("soft coastal olive cotton","#808d79",pattern="weave",color2="#a2af96",scale=.018,bump=.00018,sheen=.18,roughness=.86)',
'clothes3':'material("soft warm rust cotton","#b07660",pattern="weave",color2="#ce9d86",scale=.016,bump=.00019,sheen=.18,roughness=.86)',
'paper':'material("neutral stone-cover paper","#ded4bd",pattern="grain",color2="#afa48f",scale=.11,bump=.0001,roughness=.9)',
'oak':'material("natural white oak","#ac8560",pattern="wood",color2="#74523c",grain="x",scale=.12,bump=.0003,roughness=.74)',
'red':'material("spiced oxide weave","#a16551",roughness=.81,pattern="weave",color2="#d0a289",scale=.02,bump=.0002)',
'ink':'material("warm editorial ink","#4b4842",roughness=.84)',
}
def f(x):return str(round(x,6))
def vv(p):return '['+','.join(map(f,p))+']'
def add(a,b):return tuple(x+y for x,y in zip(a,b))
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def mul(a,k):return tuple(x*k for x in a)
def mix(a,b,t):return add(mul(a,1-t),mul(b,t))
def norm(a):return mul(a,1/max(1e-8,mag(a)))
def mag(a):return math.sqrt(sum(x*x for x in a))
def polar(a,r,y=0):return (r*math.cos(a),y,r*math.sin(a))
def orient(d):
 x,y,z=norm(d);return '|rot(0,0,'+f(-math.degrees(math.atan2(math.hypot(x,z),y)))+')|rot(0,'+f(math.degrees(math.atan2(-z,x)))+',0)'
def move(p):return '|move('+','.join(map(f,p))+')'
class Art:
 def __init__(self,id,title,target,notes):self.id=id;self.title=title;self.target=target;self.notes=notes;self.parts=[];self.leaf_count=0;self.segments=[];self.leaf_anchors=[]
 def emit(self,n,e,m): self.parts.append((n,e,m))
 def add(self,n,q,m,p=None,r=None):
  e=q+'|mat('+m+')';
  if r:e+='|rot('+','.join(map(f,r))+')'
  if p:e+=move(p)
  self.emit(n,e,m)
 def rev(self,n,coords,m,segs=48,ring=False,p=None):self.add(n,'revolve(['+','.join(vv(a) for a in coords)+'],segs='+str(segs)+(',ring=true' if ring else '')+')',m,p)
 def ring(self,n,R,r,p,m):self.add(n,f'torus({f(R)},{f(r)},segs=48,tsegs=8)',m,p)
 def rb(self,n,w,h,d,r,p,m,rot=None):self.add(n,f'rbox({f(w)},{f(h)},{f(d)},{f(r)},segs=3)|surface_normals("angle",crease=45)',m,p,rot)
 def branch(self,n,a,b,r0,r1,m='young',seg=8):
  # Extend ends by 1-3mm into parent and child geometry for actual connected joints, not floaters.
  d=norm(sub(b,a));l=mag(sub(b,a));aa=add(a,mul(d,-min(.003,r0*.35)));bb=add(b,mul(d,min(.002,r1*.4)))
  e=f'loft({f(mag(sub(bb,aa)))},circle({f(r0)},segs={seg}),circle({f(r1)},segs={seg}))|mat({m})'+orient(d)+move(mix(aa,bb,.5));self.emit(n,e,m);self.segments.append((n,a,b,r0,r1))
 def leaf(self,n,p,d,L,W,T,m,roll=0):
  d=norm(d); q=add(p,mul(d,L*.47));self.leaf_count+=1
  self.emit(n,f'superquad({f(W)},{f(L)},{f(T)},round_v=.85,round_h=.91,segs=8)|rot(0,{f(roll)},0)|mat({m})'+orient(d)+move(q),m)
  self.leaf_anchors.append((n,p,q,L,W,T))
 def curved_leaf(self,n,p,d,L,W,T,m,drop=.13):
  d=norm(d);self.leaf_count+=1
  profile=[(0,.002,.003,0),(.25*L,T*.48,W*.43,0),(.68*L,T*.50,W*.50,L*drop*.42),(L,.0014,.0018,L*drop)]
  stations='['+','.join('['+f(y)+',ellipse('+f(rx)+','+f(rz)+',segs=10),'+f(bend)+',0]' for y,rx,rz,bend in profile)+']'
  self.emit(n,'loft_sections('+stations+',samples=12,steps=1,smooth=false,tolerance=.00035)|mat('+m+')'+orient(d)+move(p),m)
  self.leaf_anchors.append((n,p,add(p,mul(d,L*.47)),L,W,T))
 def save(self):
  used=[m for m in M if any(q[2]==m for q in self.parts)]; lines=['# GAAN & GROEI • '+self.title,'# Original native static visual asset, interpretive botanical and decorative art.','units("m")']+[m+'='+M[m] for m in used]+[n+'='+e for n,e,m in self.parts];
  for m in used:
   ns=[n for n,e,mm in self.parts if mm==m];lines.append('batch_'+m+'=join('+','.join(ns)+')' if len(ns)>1 else 'batch_'+m+'='+ns[0]);
  lines.append('show('+','.join('batch_'+m for m in used)+')');(N/(self.id+'.pipe')).write_text('\n'.join(lines)+'\n');return {'id':self.id,'title':self.title,'target_dimensions_m':self.target,'placement':self.notes,'components':len(self.parts),'material_batches':len(used),'solid_leaf_count':self.leaf_count,'branch_segments':len(self.segments),'author_contact_anchors':{'stems':self.segments,'leaves':self.leaf_anchors}}

def pot(a,r,h,mat,style,seed):
 # Distinct profile vessel foot, hollow wall, thick rim, inset soil and real bark chippings.
 if style=='round':coords=[(.52*r,0),(.74*r,.033*h),(.88*r,.15*h),(.97*r,.48*h),(r,.89*h),(.99*r,h),(.92*r,h),(.89*r,.91*h),(.86*r,.48*h),(.73*r,.17*h),(.62*r,.06*h)]
 else:coords=[(.66*r,0),(.73*r,.04*h),(.77*r,.11*h),(.85*r,.5*h),(.94*r,.84*h),(r,.96*h),(.99*r,h),(.91*r,h),(.87*r,.92*h),(.78*r,.5*h),(.69*r,.10*h),(.63*r,.05*h)]
 a.rev('ceramic_hollow_vessel',coords,mat,56,True)
 a.rev('inner_soil',[(0,.22*h),(.72*r,.22*h),(.85*r,.70*h),(.91*r,.89*h),(0,.89*h)],'mulch',48)
 a.ring('finished_mouth',.947*r,.014,(0,.982*h,0),mat)
 # Each chip strictly lies inside the soil margin, isn't perched on the lip.
 rng=random.Random(seed)
 for i in range(26):
  t=i*2.399963;r0=r*.79*math.sqrt((i+.5)/26);x,y,z=polar(t,r0,h*.891)
  a.add(f'bark_chip_{i}',f'superquad({f(rng.uniform(.037,.067))},{f(rng.uniform(.018,.03))},{f(rng.uniform(.027,.046))},round_v=.45,round_h=.55,segs=8)','chip',(x,y,z),(rng.uniform(-12,12),rng.uniform(0,360),rng.uniform(-12,12)))
 return h*.87
R=[]
# A grounded, irregular Cape wild-olive inspired multi-stem specimen; contrast dusty foliage with charcoal planter.
a=Art('05-wild-olive-courtyard','OUDER — multi-stem olive courtyard planter',[1.28,2.03,1.28], 'Replace one existing tall rooftop tree or indoor statement pot. Collision vessel max half .32; foliage deliberately spreads wider above circulation. Keep mover/camera and canopy away from glass. No exact site or botanical claim.')
rng=random.Random(175); y=pot(a,.33,.62,'charcoal','round',311)
# Three crooked stems rooted independently; cap continues into each branch tier.
for j,(az,lean,ht) in enumerate([(0.5,.13,1.00),(2.7,.17,.86),(4.8,.16,.94)]):
 base=add(polar(az,.047),(0,y,0));p1=add(base,polar(az+.35,lean*.4,.27));p2=add(base,polar(az-.20,lean*.86,.58));p3=add(base,polar(az+.17,lean,ht));pts=[base,p1,p2,p3]
 for k,(q,w) in enumerate(zip(pts,pts[1:])):a.branch(f'trunk_{j}_{k}',q,w,[.06,.045,.029][k],[.045,.029,.012][k],'bark',12)
 # Broad tiers and fork cascades, not spherical clumps.
 for k,t in enumerate([.38,.67,.91]):
  origin=(mix(p1,p2,t*2) if t<=.5 else mix(p2,p3,(t-.5)*2)); theta=az + (k-1)*.83 + rng.uniform(-.12,.12); L=.29+(1-t)*.22; mid=add(origin,polar(theta,L*.53,.10));end=add(mid,polar(theta+.15,L*.49,rng.uniform(.07,.14)));a.branch(f'arm_{j}_{k}_a',origin,mid,.025,.016,'bark',10);a.branch(f'arm_{j}_{k}_b',mid,end,.016,.006,'young',8)
  # Three forked finer shoots per major arm, radial and staggered.
  for n in range(3):
   st=mix(mid,end,.22+.35*n); phi=theta+(-1 if n%2 else 1)*(1.0 if n<2 else .42);out=add(st,polar(phi,.18+rng.uniform(-.03,.05),rng.uniform(.08,.16)));a.branch(f'twig_{j}_{k}_{n}',st,out,.007,.0025,'young',7)
   for li in range(12):
    pos=mix(st,out,.07+(li//2)*.172); side=-1 if li%2 else 1; d=polar(phi+side*(.86+rng.uniform(-.28,.28)),1,rng.uniform(-.23,.47));a.leaf(f'olive_leaf_{j}_{k}_{n}_{li}',pos,d,rng.uniform(.125,.175),rng.uniform(.039,.060),.006,rng.choice(['olive1','olive2','olive3','olive4']),rng.uniform(-48,48))
  # Additional mid-arm side shoots, rather than a foliage ball, form organic inner clusters.
  for n,(startp,endp) in enumerate([(origin,mid),(mid,end)]):
   st=mix(startp,endp,.46+.1*n); phi=theta + (-1 if (j+k+n)%2 else 1)*rng.uniform(.8,1.65); twigend=add(st,polar(phi,rng.uniform(.18,.27),rng.uniform(.045,.15)));a.branch(f'inner_twig_{j}_{k}_{n}',st,twigend,.008,.0026,'young',8)
   for li in range(12):
    pos=mix(st,twigend,.07+(li//2)*.172); side=-1 if li%2 else 1; d=polar(phi+side*rng.uniform(.68,1.17),1,rng.uniform(-.33,.42));a.leaf(f'inner_leaf_{j}_{k}_{n}_{li}',pos,d,rng.uniform(.105,.155),rng.uniform(.039,.061),.006,rng.choice(['olive1','olive1','olive2','olive3','olive4']),rng.uniform(-42,42))
 # Crown-growing inward twigs rooted on the actual upper trunk segment, soften most of the clear centre.
 for n in range(3):
  st=mix(p2,p3,.2+.26*n);phi=az+math.pi+(-1 if n%2 else 1)*.58;tip=add(st,polar(phi,rng.uniform(.18,.25),rng.uniform(.1,.18)));a.branch(f'crown_inner_twig_{j}_{n}',st,tip,.009,.0026,'young',8)
  for li in range(10):
   pos=mix(st,tip,.08+(li//2)*.20);side=-1 if li%2 else 1;a.leaf(f'crown_inner_leaf_{j}_{n}_{li}',pos,polar(phi+side*rng.uniform(.50,1.0),1,rng.uniform(-.3,.42)),rng.uniform(.105,.150),rng.uniform(.036,.056),.006,['olive1','olive2','olive3'][li%3],rng.uniform(-35,35))
 # central upward tip foliage
 for n in range(9):
  pos=mix(p2,p3,.4+n*.063);a.leaf(f'olive_tip_{j}_{n}',pos,polar(az+n*2.39996,.9,.35),rng.uniform(.083,.118),rng.uniform(.028,.042),.006,['olive1','olive2','olive4'][n%3],rng.uniform(-35,35))
R.append(a.save())
# Dramatic slender palm of the sheltered courtyard. Broad layered pinnate fronds, individually rooted slivers/leaflets.
a=Art('06-green-crown-palm','PALM — layered fan of pinnate fronds in sandstone vessel',[1.52,2.30,1.52], 'Large protected planter on open rooftop or glazed room corner, collision half .31. Fronds require >1.5m total overhead envelope, position away from walk-through door opening. Use title/collision not an exact real species designation.')
y=pot(a,.323,.56,'clay','tall',901);rng=random.Random(16001)
base=(0,y,0); crown=(.028,1.54,-.032);a.branch('palm_trunk_base',base,(.028,.92,-.018),.065,.046,'bark',16);a.branch('palm_trunk_upper',(.028,.92,-.018),crown,.046,.036,'bark',14)
# Discrete ring scars and sheath collars seated into tapered trunk.
for i in range(11):
 t=.05+.084*i; pos=mix(base,crown,t); rr=.066-.027*t; a.ring('palm_leaf_scar_'+str(i),rr,.006,pos,'bark')
# Staggered tiers, older fronds sweep down and young central spears arch above them.
for i in range(15):
 tier=0 if i<8 else 1 if i<13 else 2; local_i=i if tier==0 else i-8 if tier==1 else i-13; n=[8,5,2][tier]
 az=local_i*math.tau/n+[.09,.42,1.2][tier]+rng.uniform(-.10,.1);r=[.78,.68,.40][tier]*rng.uniform(.92,1.11);peak=[.25,.43,.59][tier]*rng.uniform(.87,1.13);droop=[.45,.24,.035][tier]*rng.uniform(.87,1.13)
 start=add(crown,polar(az,.016,[-.035,.025,.05][tier]+rng.uniform(-.015,.015)))
 def rachis(t):return add(start,polar(az+.055*math.sin(t*math.pi),r*t,peak*math.sin(math.pi*t*.83)-droop*t*t))
 pts=[rachis(j/8) for j in range(9)]
 for j,(q,w) in enumerate(zip(pts,pts[1:])):
  a.branch(f'rachis_{i}_{j}',q,w,.021*(1-j/8)+.002,.021*(1-(j+1)/8)+.0018,'palmstem',9)
 for k in range(15):
  t=.085+.058*k;j=min(7,int(t*8));pos=mix(pts[j],pts[j+1],t*8-j);ll=(.28 if tier==2 else .39)*math.sin(math.pi*min(.97,t+.13))+.024;w=(.058 if tier==2 else .070)*(1-.45*t);shade=rng.choice(['palm1','palm1','palm2','palm2','palm3']);
  for side in [-1,1]:
   d=polar(az+side*rng.uniform(.67,1.16),1,rng.uniform(-.32,.01) if tier==0 else rng.uniform(-.16,.10));a.curved_leaf(f'pinna_{i}_{k}_{side+1}',pos,d,ll*rng.uniform(.90,1.07),w*rng.uniform(.91,1.07),.006,shade,drop=.11 if tier==2 else rng.uniform(.14,.26))
 a.curved_leaf('terminal_leaflet_'+str(i),pts[-1],polar(az,.9,-.31 if tier==0 else .10),.104,.030,.005,'palm2',drop=.12)
R.append(a.save())
# Statement interior sculptural tabletop piece. Distinct oblong hand-cast bronze loops with open centres and stone support.
a=Art('07-tidal-trace-sculpture','TIDAL TRACE — cast bronze double-loop on travertine',[.62,.73,.38], 'Statement tabletop object or console/end table display; footprint .42×.28 base, needs actual supporting surface; if used as floor sculpture place atop a pedestal, not in doorway.')
a.rb('stone_foot',.43,.08,.29,.023,(0,.04,0),'ash')
a.rb('graphite_shadow_reveal',.39,.022,.25,.005,(0,.091,0),'black')
a.rb('plinth_finish',.41,.037,.27,.008,(0,.121,0),'ash')
# Outer loop and an offset inner loop actually grounded via separate bronze sockets.
a.add('bronze_large_loop','torus(.239,.034,segs=72,tsegs=12)|scale(.92,1,1.17)','bronze',(-.06,.409,-.025),(85,0,15))
a.add('bronze_inner_loop','torus(.178,.027,segs=64,tsegs=10)|scale(.86,1,1.16)','bronze',(.126,.361,.056),(79,0,-28))
a.add('bronze_mount_large','rbox(.083,.062,.067,.012,segs=3)','bronze',(-.111,.170,-.025))
a.add('bronze_mount_small','rbox(.077,.062,.073,.012,segs=3)','bronze',(.208,.17,.056))
R.append(a.save())
# Spa/pool towel stack in a shallow crafted timber tray. True relaxed cloth skins plus visible folded bands.
a=Art('08-spa-folded-towels','DRY DOCK — coast linen spa tray and folded towels',[.58,.26,.40], 'Actual supporting table/counter at existing top height, or inside bathroom on vanity clear of sink and mirror. Do not place directly on walkable pool stair. Tray is centred in XZ, ground y=0, 0.58×0.40 footprint.')
a.rb('tray_bottom',.56,.029,.38,.012,(0,.0145,0),'oak')
for i,z in enumerate([-.181,.181]):a.rb('tray_long_edge_'+str(i),.565,.053,.027,.006,(0,.039,z),'oak')
for i,x in enumerate([-.265,.265]):a.rb('tray_short_edge_'+str(i),.027,.053,.332,.006,(x,.039,0),'oak')
# Staggered folded panels are seeded, slightly imperfect, and actually seat onto tray.
for i,(w,d,h,y,z,rot,mat) in enumerate([(.465,.293,.061,.057,-.008,2,'cloth'),(.447,.275,.061,.106,0,-2,'clothes2'),(.421,.267,.060,.156,.01,3,'cloth')]):
 a.add('soft_towel_'+str(i),f'soft_panel({w},{d},{h},nx=30,nz=24,rounding=.13,seam=.016,edge=.004,gather=.035,pleats=7,fullness=.75,seed={33+i},steps=450)',mat,(0,y,z),(0,rot,0))
R.append(a.save())
# Coffee-table stack, carved bowl, journal and tiny cup: original layered lived-in arrangement, not labels from real brands.
a=Art('09-evening-coffee-tray','HOUR & HUSH — coffee table lived-in vignette',[.56,.24,.40], 'Place on actual living-room coffee table or outside dry side table, no player collision beyond supporting table. 0.56×0.40 local tabletop footprint. Static styling only.')
a.rb('dark_wood_tray',.54,.024,.37,.011,(0,.012,0),'oak')
for i,x in enumerate([-.259,.259]):a.rb('tray_end_'+str(i),.021,.031,.352,.004,(x,.027,0),'oak')
for i,z in enumerate([-.176,.176]):a.rb('tray_rim_'+str(i),.54,.031,.020,.004,(0,.028,z),'oak')
# Two original unbranded book objects with page block, binding/spine and inlaid restrained graphic.
for i,(x,y,z,w,d,ang,mat) in enumerate([(-.095,.035,-.058,.258,.177,-7,'black'),(-.086,.065,-.055,.239,.168,8,'red')]):
 a.rb('cover_bottom_'+str(i),w,.005,d,.001,(x,y,z),mat,(0,ang,0));a.rb('paper_block_'+str(i),w-.012,.023,d-.012,.003,(x,y+.014,z),'paper',(0,ang,0));a.rb('cover_top_'+str(i),w,.005,d,.001,(x,y+.028,z),mat,(0,ang,0))
 a.rb('book_spine_'+str(i),.007,.031,d,.0015,(x-w*.49*math.cos(math.radians(ang)),y+.014,z+w*.49*math.sin(math.radians(ang))),mat,(0,ang,0))
# Copper-shadow ceramic cup, actual hollow vessel wall and curved small loop.
a.rev('coffee_cup',[(.038,.027),(.054,.035),(.060,.055),(.060,.119),(.051,.119),(.048,.11),(.047,.050),(.036,.035)],'clay',40,True,(.156,0,.038))
a.rev('coffee_surface',[(0,.093),(.049,.093),(.049,.096),(0,.096)],'ink',36,False,(.156,0,.038))
a.add('cup_handle','torus(.032,.006,segs=28,tsegs=8)|rot(90,0,0)','clay',(.217,.078,.038),(0,0,0))
a.rev('saucer',[(0,.021),(.084,.021),(.091,.026),(.082,.034),(.05,.031),(0,.03)],'ash',40,False,(.156,0,.038))
# Small carved catchall bowl with true open rim, sculpted walnut finish.
a.rev('catchall_bowl',[(.030,.025),(.042,.031),(.052,.051),(.052,.060),(.044,.060),(.043,.047),(.024,.033)],'oak',36,True,(-.185,0,.112))
R.append(a.save())
# Fine sculptural flower vessel for the interior, inspired by dried Cape arrangements but original abstract bract forms.
a=Art('10-bracts-in-stone','VELDBLOM — sand-ceramic floor vase and sculpted stems',[.64,1.42,.64], 'Large dry arrangement; near a blank wall or corner and outside routes. Actual floor vase footprint about .40, foliage/bracts overhead wider ~.64; keep clear of glazing.')
a.rev('vase_hollow',[(.128,0),(.180,.035),(.194,.12),(.18,.37),(.122,.58),(.088,.69),(.09,.735),(.075,.735),(.068,.69),(.094,.58),(.148,.37),(.163,.12),(.121,.05)],'ash',64,True)
a.ring('vase_mouth',.085,.009,(0,.729,0),'ash')
a.rev('inset_arrangement_support',[(0,.59),(.103,.59),(.071,.67),(0,.67)],'mulch',32)
# Three actual long rising stems with attached subtending leaves and layered bracts, no detached flower balls.
rng=random.Random(286);base=(0,.67,0);stem_points=[]
for i,(az,h,r) in enumerate([(0.7,.61,.235),(2.85,.50,.228),(4.88,.67,.195),(1.9,.36,.185),(5.8,.41,.176)]):
 p0=add(base,polar(az,.018));mid=add(p0,polar(az,r*.39,h*.45));end=add(p0,polar(az,r,h));a.branch('tall_stem_'+str(i),p0,mid,.010,.006,'bark',9);a.branch('upper_stem_'+str(i),mid,end,.006,.004,'young',8)
 for j in range(5):
  pos=mix(mid,end,.12+.17*j);d=polar(az+(-1 if j%2 else 1)*.8,1,.18);a.leaf(f'bract_leaf_{i}_{j}',pos,d,rng.uniform(.10,.145),rng.uniform(.029,.052),.006,rng.choice(['olive2','olive3','olive4']),rng.uniform(-24,24))
 stem_points.append(end)
 # Layered petal/bract silhouette. Closed tapered leaf forms directed up/out from stem terminal.
 a.add('flower_centre_'+str(i),'superquad(.065,.090,.065,round_v=.72,round_h=.8,segs=12)','ink',add(end,(0,.035,0)))
 for layer,n,spread,L,W in [(0,9,.80,.105,.040),(1,8,.48,.095,.038),(2,6,.20,.083,.030)]:
  for j in range(n):
   ang=j*math.tau/n+layer*.38+i*.71; pos=add(end,polar(ang,.021+layer*.006,.012+layer*.018));d=polar(ang,spread,1);mat=('clothes3','red','cloth')[layer];a.leaf(f'flower_bract_{i}_{layer}_{j}',pos,d,L,W,.009,mat,rng.uniform(-12,12))
R.append(a.save())
(P/'metadata.json').write_text(json.dumps({'collection':'GAAN & GROEI | Rooftop interiors','assets':R},indent=2)+'\n')
