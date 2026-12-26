import math,random,pathlib
P=pathlib.Path(__file__).parent/'sources'
G=['#31594e','#578b6c','#749a67','#416547','#92aa73','#476a57']
M=['#977078','#a88e98','#9a8c9d','#74737e','#685e70','#b19ba4']
def R(seed):return random.Random(seed)
class B:
 def __init__(s):s.l=[];s.n=0
 def part(s,n,expr,x,y,z,c,rot=(0,0,0)):
  s.n+=1
  if any(rot):expr+=f' | rot({rot[0]:.4f},{rot[1]:.4f},{rot[2]:.4f})'
  s.l.append(f'{n}_{s.n:04d} = {expr} | move({x:.5f},{y:.5f},{z:.5f}) | mat("{c}","{c}",roughness=.81)')
 def box(s,n,x,y,z,w,h,d,c,rot=(0,0,0),r=0):
  expr=f'box({w:.5f},{h:.5f},{d:.5f})' if not r else f'rbox({w:.5f},{h:.5f},{d:.5f},{r:.5f})'
  s.part(n,expr,x,y,z,c,rot)
 def ell(s,n,x,y,z,w,h,d,c,rot=(0,0,0)):
  s.part(n,f'sphere(.5,12) | scale({w:.5f},{h:.5f},{d:.5f})',x,y,z,c,rot)
 def cyl(s,n,x,y,z,r,h,c,rot=(0,0,0)):s.part(n,f'cyl({r:.5f},{h:.5f},16)',x,y,z,c,rot)
 def save(s,n): (P/(n+'.pipe')).write_text('# Original fictional ornamental stage scenery; Y up. No operating systems.\n'+'\n'.join(s.l)+'\n')
def planter(b,x,y,z,scale=1,col='#705b54',kind='round'):
 # Closed decorative prop sculpture
 S=scale
 if kind=='round':
  b.cyl('sculpture_display_base',x,y+.19*S,z,.25*S,.38*S,col)
  b.cyl('top_lip',x,y+.38*S,z,.265*S,.052*S,'#967e6b')
  b.cyl('dark_display_top',x,y+.411*S,z,.206*S,.025*S,'#413c49')
 else:
  b.box('plinth',x,y+.17*S,z,.52*S,.34*S,.52*S,col,r=.045*S)
  b.box('plinth_trim',x,y+.35*S,z,.55*S,.055*S,.55*S,'#8d748c',r=.025*S)
 return y+.41*S
def plant(b,x,y,z,S,seed,kind='palmate',col='#705b54'):
 r=R(seed);y=planter(b,x,y,z,S,col,'square' if seed%2 else 'round')
 b.cyl('sculptural_stem',x,y+.35*S,z,.021*S,.70*S,'#61795b')
 for i in range(10):
  angle=i*137.5+r.uniform(-9,9);rad=math.radians(angle)
  reach=(.15+.20*(i%3)/2)*S;h=(.19+i*.062)*S
  xx=x+reach*math.cos(rad);zz=z+reach*math.sin(rad)
  b.ell('sculptural_branch',x+(xx-x)*.5,y+h-.035*S,z+(zz-z)*.5,.04*S,.04*S,reach*1.3,r.choice(G),rot=(0,90-angle,0))
  for k in range(-3,4):
   length=(.30-.035*abs(k))*S*(.83+.17*(i%3)/2)
   width=length*.11
   # stylized pointed serrated leaf silhouette, not biological geometry
   outline=[(0,0)]
   for j in range(1,7):
    t=j/7;ww=width*math.sin(t*math.pi)*(.55 if j%2==0 else 1)
    outline.append((ww,t*length))
   outline.append((0,length))
   for j in range(6,0,-1):
    t=j/7;ww=width*math.sin(t*math.pi)*(.55 if j%2==0 else 1)
    outline.append((-ww,t*length))
   pp='['+','.join(f'[{u:.5f},{v:.5f}]' for u,v in outline)+']'
   expr=f'poly({pp}) | extrude(.00500)'
   b.part('palmate_leaflet',expr,xx,y+h,zz,r.choice(G),rot=(r.uniform(22,43),angle+k*29,0))
def glowbar(b,x,y,z,w=1.5,orientation=0,shade=0):
 colors=['#d877fb','#b58bfa','#f199d7']
 b.box('scenic_housing',x,y,z,w,.12,.28,'#534b61',rot=(0,orientation,0),r=.04)
 b.box('violet_luminous_appearance',x,y-.078,z,w-.13,.07,.19,colors[shade%3],rot=(0,orientation,0),r=.025)
 for s in (-1,1):
  a=math.radians(orientation)
  b.box('end_cap',x+s*(w/2-.055)*math.cos(a),y-.04,z-s*(w/2-.055)*math.sin(a),.11,.15,.26,'#9b879e',rot=(0,orientation,0),r=.01)
def wall(b,x,y,z,w,h,seed=4):
 r=R(seed);b.box('plaster_wall',x,y+h/2,z,w,h,.21,'#8b788e')
 for i in range(32):
  xx=x+r.uniform(-w*.43,w*.43); yy=y+r.uniform(.16,h-.15)
  b.box('flake',xx,yy,z+.114,r.uniform(.08,.30),r.uniform(.06,.13),.014,r.choice(M),rot=(0,0,r.uniform(-15,15)))
 for j in range(5):
  ax=x+r.uniform(-w*.33,w*.33);ay=y+r.uniform(.15,h*.7)
  for i in range(3):
   b.box('hairline',ax+i*.025,ay+i*.075,z+.12,.016,.10,.01,'#544454',rot=(0,0,-17+i*17))
for i,(k,c) in enumerate([('palmate','#69445b'),('palmate','#77816e')]):
 b=B();plant(b,0,0,0,1+i*.055,100+i,k,c);b.save(f'{i+1:02d}-ornamental-{k}-{i+1}')
for i in range(3):
 b=B();glowbar(b,0,.13,0,1.40+i*.42,0,i);b.save(f'{i+9:02d}-violet-scenic-bar-{i+1}')
b=B();wall(b,0,0,0,3.4,2.6);b.save('12-weathered-theatrical-wall')
b=B()
for i in range(7):b.box('old_rafter',i*.40-1.2,.13,0,.12,.22,2.7,'#554a5b')
for i in range(5):b.box('overhead_fragment',i*.55-1.05,.29,-.4+i*.1,.48,.10,1.2,'#796f7c',rot=(0,0,(i%3-1)*3))
b.save('13-loft-ceiling-fragments')
def stage(b,variant):
 r=R(601+variant);w=6.2+variant*.7;d=4.9+variant*.2
 b.box('scenic_platform',0,-.10,0,w,.2,d,'#4b4650')
 for i in range(10):
  for j in range(7):
   b.box('floor_slab',-w/2+(i+.5)*w/10,.018,-d/2+(j+.5)*d/7,w/10-.022,.036,d/7-.022,r.choice(['#62586c','#6b586e','#716079','#565060']))
 wall(b,0,.036,-d/2+.1,w,3.25,variant+20)
 b.box('side_wall',-w/2+.1,1.64,0,.2,3.26,d,'#796a81')
 for i in range(6): b.box('ceiling_joist',-w*.36+i*w*.14,3.21,-.74,.115,.20,3.25,'#4d4057')
 # scenic bars are visible decorative props attached to beams, not plant equipment.
 for i in range(3):
  xx=-w*.25+i*w*.25
  b.box('scenic_mount',xx,3.14,-1.72,.36,.20,.25,'#6d5a78')
  glowbar(b,xx,3.02,-1.72,1.27+variant*.12,0,i)
 b.box('purple_wall_inlay',0,2.43,-d/2+.23,w*.82,.12,.06,'#ad63c1')
 # Interior ornamental stage cluster rather than equipment rows
 for i in range(9+variant*2):
  angle=i*137.5;rad=math.radians(angle)
  x=math.cos(rad)*(1.1+(i%3)*.55)-.15
  z=math.sin(rad)*(.62+(i%3)*.27)-.20
  plant(b,x,.036,z,.68+(i%4)*.11,variant*100+i,'palmate',r.choice(['#60485f','#93758e','#79637b','#5c636f','#a4899b']))
 # vintage frontage benches and plaster fragments
 b.box('worn_bench',w*.31,.42,1.62,1.34,.16,.50,'#704c65',r=.035)
 for dx in (-.52,.52):b.box('bench_leg',w*.31+dx,.21,1.62,.12,.34,.40,'#655763')
 for i in range(15):
  x=r.uniform(-w*.42,w*.42);z=r.uniform(d*.29,d*.46)
  b.box('scenic_scrap',x,.059,z,r.uniform(.10,.22),.044,r.uniform(.07,.19),r.choice(M),rot=(0,r.uniform(0,180),0))
for i in range(3):
 b=B();stage(b,i);b.save(f'{14+i:02d}-hero-violet-palmate-stage-v2-{i+1}')
