"""Original compact Cape Town terrace furniture; decorative native model source only.
All geometric dimensions in metres. Native authoring; never invokes gated CLI."""
from pathlib import Path
import json, math, random
P=Path(__file__).parent; N=P/'native'; N.mkdir(exist_ok=True)
M={
'bronze':'material("smoked champagne aluminium","#55534b",metallic=.74,roughness=.38,anisotropy=.32)',
'feet':'material("sand-grey foot pads","#454845",roughness=.95)',
'linen':'material("oyster outdoor linen","#d6cebc",pattern="weave",color2="#bdb2a0",scale=.020,bump=.00023,roughness=.86,sheen=.16)',
'olive':'material("Cape olive outdoor textile","#6b7563",pattern="weave",color2="#92977b",scale=.018,bump=.00022,roughness=.84,sheen=.12)',
'welt':'material("sand woven welting","#b5a18b",roughness=.72)',
'brass':'material("muted antique brass","#b49b67",metallic=.82,roughness=.44,anisotropy=.24)',
'stone':'material("oatmeal limestone aggregate","#d5c7b2",look="concrete",color2="#a9a299",scale=.12,bump=.00055,roughness=.73)',
'pot':'material("muted rust slip ceramic","#9b6854",roughness=.77,pattern="grain",color2="#be9279",scale=.10,bump=.00041)',
'soil':'material("dry dark potting surface","#65574a",look="soil",color2="#89786a",scale=.09,bump=.00068,roughness=.95)',
'leaf':'material("dwarf blue aloe outer leaf","#57786b",roughness=.61,coat=.12,coat_rough=.5)',
'leaf2':'material("dwarf aloe new inner leaf","#829780",roughness=.60,coat=.12,coat_rough=.5)',
'leaf3':'material("aloe mature leaf olive","#516a58",roughness=.66,coat=.08)',
'light':'material("opal honey diffuser","#ebd2a1",emit=.35,roughness=.55)',
}
def f(x): return str(round(x,5))
def v(p): return '['+','.join(f(x) for x in p)+']'
class Art:
 def __init__(self,slug,title,dims,placement): self.slug=slug; self.title=title; self.dims=dims; self.placement=placement; self.p=[]
 def add(self,n,q,m,move=None,rot=None):
  s=q+'|mat('+m+')';
  if rot:s+='|rot('+','.join(map(f,rot))+')'
  if move:s+='|move('+','.join(map(f,move))+')'
  self.p.append((n,s,m));
 def rb(self,n,whd,xyz,m,r=.01,rot=None): self.add(n,'rbox('+','.join(map(f,whd))+','+f(min(r,min(whd)*.24))+',segs=3)|surface_normals("angle",crease=45)',m,xyz,rot)
 def cyl(self,n,r,h,xyz,m): self.add(n,f'cyl({f(r)},{f(h)},segs=24)',m,xyz)
 def ring(self,n,R,r,xyz,m): self.add(n,f'torus({f(R)},{f(r)},segs=32,tsegs=8)',m,xyz)
 def tube(self,n,r,points,m,bend=0): self.add(n,'circle('+f(r)+',segs=12)|sweep(path('+','.join(v(p) for p in points)+',bend='+f(bend)+'))',m)
 def save(self):
  used=[m for m in M if any(x[2]==m for x in self.p)]
  # One part per PBR material, reducing runtime GLB draw calls. Intentional physical contacts
  # between components retained without expensive Boolean unions. All authoring components named.
  lines=['# LUS & LIG • '+self.title,'# Original static environment art; furniture or decor only.','units("m")']+[m+'='+M[m] for m in used]+[n+'='+e for n,e,m in self.p]
  for m in used:
   ns=[n for n,e,mm in self.p if mm==m]; lines.append('finish_'+m+'=join('+','.join(ns)+')' if len(ns)>1 else 'finish_'+m+'='+ns[0])
  lines.append('show('+','.join('finish_'+m for m in used)+')')
  (N/(self.slug+'.pipe')).write_text('\n'.join(lines)+'\n')
  return {'recipe':self.slug+'.pipe','title':self.title,'intended_max_dimensions_m':self.dims,'placement':self.placement,'components':len(self.p),'material_batches':len(used)}
R=[]
# Low terrace chaise. Axis +z points to elevated back. All support feet touch y=0.
a=Art('01-lus-chaise','LUS — low oyster daybed on bronze sleds',[.80,1.01,1.86], 'Replace garden loungers at x=±2.9,±1.3 z=17, y=-.35; yaw 0; only after GLB load. Preserve visible procedural fallback and [x,z,.40,.93] collision.')
for i,x in enumerate([-.32,.32]):
 a.rb(f'sled_{i}',(.055,.04,1.75),(x,.020,-.015),'bronze',.009)
 for j,z in enumerate([-.78,.69]):
  a.rb(f'pad_{i}_{j}',(.062,.012,.09),(x,.006,z),'feet',.003)
  a.rb(f'post_{i}_{j}',(.043,.25,.045),(x,.146,z),'bronze',.008)
 # long frame rail supports the horizontal seat and sloping rear frame
 a.rb(f'rail_{i}',(.052,.055,1.29),(x,.271,-.245),'bronze',.006)
 a.tube(f'backrail_{i}',.027,[(x,.30,.21),(x,.58,.45),(x,.87,.67)],'bronze',.022)
 a.tube(f'back_brace_{i}',.016,[(x,.26,.67),(x,.67,.51)],'bronze')
for i,z in enumerate([-.79,-.35,.14]): a.rb(f'cross_{i}',(.69,.037,.05),(0,.275,z),'bronze',.006)
# Sheet-like support seat slats under tailored cushions, not a monolithic block.
for i in range(5): a.rb(f'seat_slat_{i}',(.68,.03,.19),(0,.299,-.744+i*.222),'bronze',.005)
a.rb('back_plate',(.689,.035,.75),(0,.590,.470),'bronze',.012,(-52,0,0))
# low-grid native relaxed sewn cushion; actual edge bead and subtle gathers, two seams.
a.add('seat_cushion','soft_panel(.745,1.17,.115,nx=28,nz=40,rounding=.13,seam=.025,edge=.006,gather=.045,pleats=8,fullness=.82,seed=31,steps=500)','linen',(0,.364,-.295))
a.add('back_cushion','soft_panel(.745,.80,.108,nx=28,nz=28,rounding=.17,seam=.023,edge=.006,gather=.042,pleats=8,fullness=.82,seed=52,steps=500)','linen',(0,.646,.43),(-52,0,0))
# Visible upholstered edge seam below raised top, decorative real piping in long narrow bands.
for i,x in enumerate([-.343,.343]):
 a.tube(f'seat_welt_{i}',.0045,[(x,.365,-.796),(x*1.064,.365,-.50),(x*1.064,.365,-.295),(x*1.064,.365,-.09),(x,.365,.204)],'welt',.022)
# Accent bolster rests across inclined back, scaled soft panel meshes not generic pillow cube.
a.add('olive_headrest','soft_panel(.45,.235,.10,nx=20,nz=16,rounding=.35,seam=.017,edge=.004,gather=.033,pleats=5,fullness=.90,seed=17,steps=420)','olive',(0,.893,.510),(-52,0,0))
R.append(a.save())
# Round stool/side table: a sculpted stone top is supported along a tapered stem.
a=Art('02-sill-table','SILL — honed stone pedestal and brass detail',[.46,.49,.46], 'Side deck between chaise pairs x±2.1 z16.75; position only if no umbrella at same coordinates. y=-.35; collision half .23,.23. Alternative front terrace near seating with separate footprint.')
a.add('pedestal','revolve([[0,0],[.167,0],[.184,.022],[.184,.053],[.119,.091],[.091,.247],[.117,.385],[.142,.421],[0,.421]],segs=48)','stone')
a.ring('brass_shadow_line',.184,.0065,(0,.045,0),'brass')
a.add('tabletop','revolve([[0,.412],[.18,.412],[.212,.419],[.23,.436],[.23,.46],[.221,.482],[.207,.487],[0,.487]],segs=48)','stone')
a.ring('underside_ring',.221,.006,(0,.426,0),'brass'); R.append(a.save())
# Lantern: real lattice openings, warm interior material, not a live light source.
a=Art('03-lig-cage-lantern','LIG — smoked-bronze lantern with open lattice',[.28,.60,.28], 'Garden lamps replacement at x±4.6,z11.2 and 15.2 (never duplicate or block stairs). y=-.35. If retaining floor bollards then omit this optional prop. Collision half .14,.14; no implied lighting functionality.')
a.rb('base',(.278,.052,.278),(0,.026,0),'bronze',.014)
a.rb('opal_foot',(.177,.026,.177),(0,.063,0),'brass',.005)
a.add('opal_diffuser','loft_sections([[.074,rrect(.146,.146,.022)],[.13,rrect(.169,.169,.024)],[.39,rrect(.169,.169,.024)],[.445,rrect(.131,.131,.02)]],samples=32,steps=3,tolerance=.0003)','light')
for side,d in [(0,.122),(1,-.122)]: a.add('grid_z_'+str(side),'open_grid(.244,.402,4,6,.008,.016,border=.014)','bronze',(0,.249,d))
for side,d in [(0,.122),(1,-.122)]: a.add('grid_x_'+str(side),'open_grid(.227,.402,4,6,.008,.016,border=.014)','bronze',(d,.249,0),(0,90,0))
a.rb('cap',(.265,.042,.265),(0,.470,0),'bronze',.01)
a.rb('roof',(.20,.014,.20),(0,.495,0),'bronze',.005)
a.tube('lift_handle',.011,[(-.077,.499,0),(-.075,.556,0),(0,.587,0),(.075,.556,0),(.077,.499,0)],'brass',.023)
R.append(a.save())
# Actual leaf geometries from authored offset loft sections, inspired by compact Cape aloes.
a=Art('04-kloof-aloe-bowl','KLOOF — sculpted rust ceramic with dwarf aloe rosette',[.69,.94,.69], 'Optional compact planter replacing foliage pots or set on outer edge x±8.1,z11.2 y=-.35 (garden agent to confirm); use ground contact, collision half .35,.35; preserve aisle and non-plant ID.')
a.add('foot','revolve([[0,0],[.167,0],[.174,.019],[.178,.066],[0,.066]],segs=48)','pot')
a.add('bowl','revolve([[.166,.046],[.228,.08],[.285,.19],[.313,.346],[.309,.383],[.281,.393],[.266,.373],[.251,.329],[.238,.209],[.178,.095]],segs=56,ring=true)','pot')
a.ring('rim_bead',.299,.008,(0,.381,0),'pot')
a.add('soil_disk','revolve([[0,.16],[.194,.16],[.247,.27],[.267,.345],[.257,.353],[0,.357]],segs=40)','soil')
# three offset tiers with varying leaf angles, lofted elliptical profile and real solid tapered end.
rng=random.Random(2812)
for tier,n,offset,h,w,spread in [(0,8,0,.35,.069,.264),(1,7,24,.45,.064,.20),(2,5,5,.52,.045,.106)]:
 for i in range(n):
  ang=360*i/n+offset+rng.uniform(-6,6); h0=h*rng.uniform(.88,1.05); sp=spread*rng.uniform(.91,1.04); wd=w*rng.uniform(.9,1.05)
  # Offset grows with height to suggest naturally recurving succulent foliage, not tube-like foliage blobs.
  sta=[[.319,.021,.022,.018],[.319+h0*.24,wd*.92,.022,sp*.25],[.319+h0*.48,wd,.021,sp*.60],[.319+h0*.76,wd*.60,.013,sp*.89],[.319+h0,.004,.004,sp]]
  st='['+','.join('['+f(y)+',ellipse('+f(wx)+','+f(d)+',segs=16),0,'+f(z)+']' for y,wx,d,z in sta)+']'
  m=['leaf3','leaf','leaf2'][tier]
  a.add('leaf_'+str(tier)+'_'+str(i),'loft_sections('+st+',samples=20,steps=2,tolerance=.00025)',m,rot=(0,ang,0))
R.append(a.save())
(P/'metadata.json').write_text(json.dumps({'collection':'LUS & LIG | Cape Town roof terrace','orientation':'+Y up; chaise +Z is headrest; origin centered floor contact','assets':R},indent=2)+'\n')
