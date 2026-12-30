"""AFTER / LINE: original parametric, stylized modular social-world assets.
Blender 4.3+ script: blender -b --python generate.py
All dimensions metres; Blender Z-up, glTF Y-up; individual assets centred at floor.
No imported artwork, fonts, geometry or third-party references.
"""
import bpy, math, os, json, random, struct, shutil
from mathutils import Vector, Matrix
from math import sin,cos,pi
ROOT=os.path.dirname(os.path.abspath(__file__))
os.makedirs(ROOT+'/glb',exist_ok=True);os.makedirs(ROOT+'/renders',exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
random.seed(42)
P={}
def mat(name,rgb,metal=0,rough=.62,emit=0):
    m=bpy.data.materials.new(name); m.diffuse_color=(*rgb,1);m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*rgb,1)
    b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    if emit: b.inputs['Emission Color'].default_value=(*rgb,1);b.inputs['Emission Strength'].default_value=emit
    P[name]=m
for name,rgb,metal,rough,emit in [
('ink',(.025,.039,.055),.1,.65,0),('slate',(.09,.14,.17),.18,.68,0),
('verdigris',(.16,.41,.40),.28,.47,0),('deep_teal',(.036,.19,.19),.1,.68,0),
('porcelain',(.8,.73,.54),0,.58,0),('pale_mint',(.43,.69,.60),0,.6,0),
('terracotta',(.58,.19,.11),0,.62,0),('coral',(.82,.36,.21),0,.56,0),
('brass',(.69,.44,.15),.65,.44,0),('ochre',(.78,.52,.16),0,.65,0),
('wine',(.28,.08,.15),0,.8,0),('lilac',(.38,.29,.48),0,.65,0),
('rose',(.70,.42,.43),0,.72,0),('cream_light',(.98,.79,.37),0,.45,2.0),
('cyan_light',(.25,.88,.73),0,.36,1.5),('rose_light',(.93,.36,.26),0,.46,1.2),
('plant_dark',(.09,.27,.22),0,.8,0),('plant_light',(.31,.48,.24),0,.8,0),
('water',(.12,.46,.50),.35,.18,0),('paper',(.95,.87,.70),0,.8,0)
]: mat(name,rgb,metal,rough,emit)

CURRENT=None; assets=[]
def objmesh(name,verts,faces,material,smooth=False):
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    o=bpy.data.objects.new(name,me);CURRENT.objects.link(o);o.data.materials.append(P[material])
    for p in me.polygons:p.use_smooth=smooth
    return o
def move(o,loc): o.location=loc;return o
def assign(o,name,material):
    o.name=name;o.data.materials.clear();o.data.materials.append(P[material])
    for c in list(o.users_collection): c.objects.unlink(o)
    CURRENT.objects.link(o);return o
def active(o):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
def bevel(o,w=.03,seg=2):
    if not w:return o
    mod=o.modifiers.new('Form bevel','BEVEL');mod.width=w;mod.segments=seg;mod.limit_method='ANGLE';mod.angle_limit=.55
    active(o);bpy.ops.object.modifier_apply(modifier=mod.name)
    mod=o.modifiers.new('Weighted corners','WEIGHTED_NORMAL');mod.keep_sharp=True;mod.weight=50
    try:bpy.ops.object.modifier_apply(modifier=mod.name)
    except:pass
    return o
def box(name,loc,size,material,w=.035,rotation=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.scale=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);assign(o,name,material);bevel(o,w)
    o.rotation_euler[2]=rotation;return o
def cyl(name,loc,r,h,material,vertices=24,rotation=None,w=.012):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=r,depth=h,location=loc);o=bpy.context.object;assign(o,name,material)
    if rotation:o.rotation_euler=rotation
    for p in o.data.polygons:p.use_smooth=len(p.vertices)==4
    bevel(o,min(w,r*.12,h*.15));return o
def sphere(name,loc,sc,material,segments=16,rings=8):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,radius=1,location=loc);o=bpy.context.object;o.scale=sc
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);assign(o,name,material)
    for p in o.data.polygons:p.use_smooth=True
    return o
def lathe(name,loc,profile,material,n=32,sy=1):
    vs=[(r*cos(2*pi*j/n),r*sin(2*pi*j/n)*sy,z) for z,r in profile for j in range(n)]; f=[]
    for i in range(len(profile)-1):
        for j in range(n):a=i*n+j;b=i*n+(j+1)%n;f.append((a,b,b+n,a+n))
    f.extend([tuple(reversed(range(n))),tuple((len(profile)-1)*n+j for j in range(n))])
    o=objmesh(name,vs,f,material,True);return move(o,loc)
def torus(name,loc,R,r,material,rotate=None,n=32,m=8):
    bpy.ops.mesh.primitive_torus_add(major_segments=n,minor_segments=m,location=loc,major_radius=R,minor_radius=r);o=bpy.context.object;assign(o,name,material)
    for p in o.data.polygons:p.use_smooth=True
    if rotate:o.rotation_euler=rotate
    return o
def tube(name,pts,r,material,n=10):
    # Mesh with parallel-transport-ish local frame, smooth seam. Tangents inferred from adjacent points.
    vv=[];ff=[]
    for k,pt in enumerate(pts):
        a=Vector(pts[max(0,k-1)]);b=Vector(pts[min(len(pts)-1,k+1)]);t=(b-a).normalized()
        ref=Vector((0,0,1)) if abs(t.z)<.91 else Vector((0,1,0))
        u=t.cross(ref).normalized();v=t.cross(u).normalized()
        vv.extend([tuple(Vector(pt)+r*(u*cos(2*pi*j/n)+v*sin(2*pi*j/n))) for j in range(n)])
    for k in range(len(pts)-1):
        for j in range(n):a=k*n+j;b=k*n+(j+1)%n;ff.append((a,b,b+n,a+n))
    ff.extend([tuple(reversed(range(n))),tuple((len(pts)-1)*n+j for j in range(n))])
    return objmesh(name,vv,ff,material,True)
def beam(name,p,q,r,material,n=10):
    return tube(name,[p,q],r,material,n)
def polygon(name,pts,y1,y2,material,w=.025):
    # extruded XZ profile: an intentionally sloped/chamfered silhouette
    v=[(x,y,z) for y in (y1,y2) for x,z in pts];n=len(pts)
    f=[tuple(reversed(range(n))),tuple(range(n,n*2))]
    for j in range(n):f.append((j,(j+1)%n,(j+1)%n+n,j+n))
    return bevel(objmesh(name,v,f,material),w)
def arch(name,loc,ri,ro,h0,depth,material,n=24):
    # half annulus, leaves actual clear opening (no geometry across aperture)
    x,y,z=loc;vs=[]
    for j in range(n+1):
        a=j*pi/n
        for r,yy in ((ri,-depth/2),(ro,-depth/2),(ro,depth/2),(ri,depth/2)):
            vs.append((x+r*cos(a),y+yy,z+h0+r*sin(a)))
    faces=[]
    for j in range(n):
        for k in range(4):faces.append((j*4+k,j*4+(k+1)%4,(j+1)*4+(k+1)%4,(j+1)*4+k))
    faces.extend([(3,2,1,0),tuple(range(n*4,n*4+4))])
    return bevel(objmesh(name,vs,faces,material,False),.018)
def arcline(cx,cy,z,r,a0,a1,n=24):return [(cx+r*cos(a0+(a1-a0)*i/n),cy+r*sin(a0+(a1-a0)*i/n),z) for i in range(n+1)]
def archline(x,y,z,r,n=24):return [(x+r*cos(pi*i/n),y,z+r*sin(pi*i/n)) for i in range(n+1)]
def textobj(name,txt,loc,size,material,align='CENTER',angle=0):
    cv=bpy.data.curves.new(name,'FONT');cv.body=txt;cv.align_x=align;cv.align_y='CENTER';cv.size=size;cv.extrude=.0015;cv.resolution_u=5
    o=bpy.data.objects.new(name,cv);CURRENT.objects.link(o);o.location=loc;o.rotation_euler=(pi/2,0,angle);active(o);bpy.ops.object.convert(target='MESH');o.data.materials.append(P[material]);return o
def dots(x,y,z,n=4,spacing=.15,r=.03,material='cyan_light'):
    for i in range(n):sphere('Status dot', (x+(i-(n-1)/2)*spacing,y,z),(r,r*.55,r),material,12,6)
def start(id,category,desc):
    global CURRENT
    CURRENT=bpy.data.collections.new(id);scene.collection.children.link(CURRENT);assets.append(dict(id=id,category=category,description=desc,collection=CURRENT))
def rounded_rect_path(w,d,z,r=.2,n=5):
    out=[]
    for cx,cy,a in [(w/2-r,d/2-r,0),(-w/2+r,d/2-r,pi/2),(-w/2+r,-d/2+r,pi),(w/2-r,-d/2+r,pi*1.5)]:
        for j in range(n+1):
            a1=a+pi/2*j/n;out.append((cx+r*cos(a1),cy+r*sin(a1),z))
    return out+[out[0]]
def leaf(name,base,tip,width,material):
    b=Vector(base);t=Vector(tip);cross=(t-b).cross(Vector((0,0,1))).normalized()*width
    if cross.length<1e-5:cross=Vector((width,0,0))
    mid=b.lerp(t,.55)+Vector((0,0,.07))
    v=[tuple(b),tuple(mid-cross),tuple(mid+Vector((0,0,width*.5))),tuple(t),tuple(mid+cross),tuple(mid-Vector((0,0,width*.12)))]
    return objmesh(name,v,[(0,1,2),(1,3,2),(2,3,4),(2,4,0),(0,5,1),(1,5,3),(3,5,4),(4,5,0)],material)

# 01 architectural network portal
start('AL01_switchgate','architecture','Open arch with continuous enamel body, exposed brass conduit, indicator plaque and real pedestrian aperture.')
for side in (-1,1):
    x=side*1.08;box('Pedestal plinth',(x,0,.1),(.60,.62,.2),'ink',.06)
    polygon('Tapered enamel pier',[(x-.25,.2),(x+.25,.2),(x+.18,1.72),(x-.18,1.72)],-.22,.22,'verdigris')
    box('Inset grille',(x,-.24,.62),(.26,.04,.58),'deep_teal',.03)
    for i in range(6):box('Horizontal brass grille',(x,-.27,.40+i*.075),(.22,.03,.018),'brass',.005)
    beam('Front conduit',(x,-.25,1.04),(x,-.25,1.72),.024,'cream_light')
arch('Enamel arch',(0,0,0),.90,1.25,1.70,.44,'verdigris')
tube('Inner continuous light',archline(0,-.246,1.7,.96),.028,'cream_light',8)
arch('Crown inlay',(0,-.232,0),1.09,1.17,1.7,.035,'brass')
box('Sector badge',(0,-.278,2.83),(.62,.06,.22),'ink',.07);textobj('Sector inscription','LINK',(0,-.314,2.84),.14,'porcelain')
for x in (-.42,.42):sphere('Crown fastener',(x,-.27,2.82),(.035,.02,.035),'brass',12,6)

# 02 bay module
start('AL02_open_bay','architecture','Repeatable opened shopfront / lounge storefront with offset pier, curved window frames and panel details.')
for x in (-1.47,1.47):
    box('Column foot',(x,0,.10),(.38,.63,.20),'slate')
    polygon('Facade pier',[(x-.19,.2),(x+.19,.2),(x+.16,2.92),(x-.16,2.92)],-.25,.25,'porcelain',.035)
    beam('Pier seam',(x,-.28,.42),(x,-.28,2.66),.026,'brass')
polygon('Header lintel',[(-1.67,2.75),(1.67,2.75),(1.67,3.15),(1.46,3.30),(-1.46,3.30),(-1.67,3.15)],-.25,.25,'verdigris',.06)
arch('Window crown L',(-.83,-.1,0),.44,.53,2.13,.19,'deep_teal')
arch('Window crown R',(.83,-.1,0),.44,.53,2.13,.19,'deep_teal')
for x in (-1.3,-.36,.36,1.3):
    beam('Window stile',(x,-.10,.55),(x,-.10,2.13),.038,'deep_teal')
for x in (-.83,.83):box('Window sill',(x,-.04,.48),(1.06,.46,.15),'ink',.055)
box('Transom panel',(0,-.29,3.02),(1.46,.07,.28),'ink',.11);textobj('Transom typography','COMMONS',(0,-.335,3.02),.16,'porcelain')
for x in (-1.25,1.25):sphere('Ceramic lantern',(x,-.35,2.95),(.10,.10,.14),'cream_light')

# 03 privacy screen: frame and louvers
start('AL03_louver_screen','architecture','Freestanding split privacy divider; real openings, warm curved shoulder profile.')
for x in (-.82,.82):
    lathe('Weighted foot',(x,0,0),[(0,.22),(.04,.25),(.10,.24),(.135,.17)],'ink',24,1.4)
    beam('Rounded vertical frame',(x,0,.13),(x,0,1.55),.067,'brass',12)
tube('Crown rail',archline(0,0,1.55,.82),.067,'brass',12)
tube('Low rail',[(-.82,0,.25),(.82,0,.25)],.064,'brass',12)
for i in range(13):
    x=-.72+i*.12; top=1.55+math.sqrt(max(.0,.82**2-x*x))
    b=box('Individual curved slat',(x,0,(top+.28)/2),(.069,.19,top-.28),'wine' if i%4==0 else 'deep_teal',.027,rotation=.31)
for z in (.42,1.22):beam('Binding rail',(-.78,-.07,z),(.78,-.07,z),.025,'porcelain',8)

# 04 rain canopy
start('AL04_rain_canopy','transit','Arc-shaped canopy with copper structural ribs and a terminal-ready waiting area.')
for x in (-1.17,1.17):
    cyl('Circular footing',(x,.48,.09),.25,.18,'ink')
    tube('Curved stanchion',[(x,.48,.16),(x,.48,1.1),(x,.4,2.0),(x,.13,2.45),(x,-.42,2.53)],.074,'verdigris',12)
# convex roof skin loft; semicircular-ish roof y axis, x broad
v=[];f=[];nx=12;ny=10
for i in range(nx+1):
    x=-1.56+3.12*i/nx
    for j in range(ny+1):
        y=-.9+1.6*j/ny;z=2.55+.20*sin(pi*j/ny)+.10*cos(pi*x/3.12)
        v.append((x,y,z))
for i in range(nx):
    for j in range(ny):a=i*(ny+1)+j;f.append((a,a+1,a+ny+2,a+ny+1))
roof=objmesh('Folded enamel canopy',v,f,'porcelain',True);mo=roof.modifiers.new('Roof thickness','SOLIDIFY');mo.thickness=.045;active(roof);bpy.ops.object.modifier_apply(modifier=mo.name)
for x in (-1.56,-.8,0,.8,1.56):
    tube('Roof rib',[(x,-.9+1.6*j/16,2.60+.20*sin(pi*j/16)+.10*cos(pi*x/3.12)) for j in range(17)],.025,'brass',8)
for y in (-.89,.7):tube('Longitudinal lip',[(x,y,2.58+.1*cos(pi*x/3.12)) for x in [-1.56+3.12*i/20 for i in range(21)]],.045,'deep_teal')
box('Line board',(0,-.95,2.59),(1.27,.12,.24),'ink',.065);textobj('Line wordmark','SLOW LINE / 02',(0,-1.017,2.60),.11,'porcelain')
beam('Warm underside strip',(-1.10,.25,2.49),(1.10,.25,2.49),.025,'cream_light')
for x in (-.84,.84):
    tube('Seat support',[(x,.48,.17),(x,.22,.45),(x,-.11,.55)],.055,'verdigris')
box('Waiting seat',(0,.15,.57),(1.98,.52,.13),'wine',.065)
for x in [-.72,-.36,0,.36,.72]:box('Seat stitched panel',(x,.12,.637),(.33,.43,.018),'rose',.008)

# 05 curved crescent seating
start('AL05_crescent_sofa','furniture','Crescent sofa made of curved radial upholstery sections, not rectangular blocks.')
def sector(name,ri,ro,a0,a1,z0,z1,material,n=16):
    vv=[]
    for i in range(n+1):
        a=a0+(a1-a0)*i/n
        vv.extend([(ri*cos(a),ri*sin(a),z0),(ro*cos(a),ro*sin(a),z0),(ro*cos(a),ro*sin(a),z1),(ri*cos(a),ri*sin(a),z1)])
    ff=[]
    for i in range(n):
        for k in range(4):ff.append((i*4+k,i*4+(k+1)%4,(i+1)*4+(k+1)%4,(i+1)*4+k))
    ff.extend([(3,2,1,0),tuple(range(4*n,4*n+4))]);return bevel(objmesh(name,vv,ff,material),.045,3)
# visible back arc 45–135 degrees; centre recentered below by normalization.
sector('Curved base',.70,1.55,.19,pi-.19,.17,.41,'ink',24)
sector('Continuous lower shell',.70,1.58,.18,pi-.18,.35,.56,'verdigris',24)
for i in range(5):
    a=.19+(pi-.38)*i/5;b=.19+(pi-.38)*(i+1)/5
    sector('Individually padded seat',.68,1.41,a+.018,b-.018,.52,.69,'wine',10)
    sector('Rounded backrest',1.39,1.64,a+.018,b-.018,.58,1.14,'wine',10)
    tube('Piping',arcline(0,0,.705,1.38,a+.03,b-.03,8),.015,'rose')
for a in (.26,pi/2,pi-.26):
    x,y=1.36*cos(a),1.36*sin(a);cyl('Brass foot',(x,y,.105),.08,.21,'brass')

# 06 tub chair
start('AL06_tub_chair','furniture','Sculpted curved-back chair, shell lip, individual upholstered pad and tapered legs.')
# seat shell radial curve full circumference, back slopes forward
lathe('Seat pan',(0,0,.38),[(0,.43),(.035,.50),(.14,.52),(.19,.46)],'deep_teal',32, .90)
sphere('Seat cushion',(0,-.03,.59),(.43,.37,.10),'wine',24,12)
sector('Embracing shell',.40,.55,.0,pi,.56,1.02,'verdigris',18)
sector('Inner upholstered back',.37,.44,.12,pi-.12,.67,.99,'rose',18)
tube('Fine shell piping',arcline(0,0,1.015,.49,0,pi,24),.022,'brass')
for x in (-.34,.34):
    for y in (-.27,.27):beam('Splayed brass leg',(x*1.28,y*1.30,.03),(x,y,.43),.037,'brass',12)

# 07 pedestal table
start('AL07_orbit_table','furniture','Two-tone hourglass pedestal, lipped round surface and concentric inlay.')
lathe('Foot and tapered stem',(0,0,0),[(.02,.32),(.06,.34),(.10,.31),(.18,.20),(.30,.12),(.42,.14),(.54,.27)],'deep_teal',32)
lathe('Enamel tabletop',(0,0,.53),[(0,.40),(.045,.48),(.075,.49),(.10,.46)],'porcelain',40)
torus('Metal tabletop lip',(0,0,.615),.455,.015,'brass',n=40)
torus('Inset table mark',(0,0,.632),.32,.006,'terracotta',n=40,m=6)
for i in range(8):
    a=i*pi/4; sphere('Decorative base rib',(0.22*cos(a),.22*sin(a),.13),(.035,.035,.052),'brass',10,6)

# 08 street lounge floor lamp
start('AL08_two_moons_lamp','lighting','Two offset ceramic lamp shades suspended on a branching curved stem.')
lathe('Weighted base',(0,0,0),[(0,.29),(.055,.31),(.10,.27),(.16,.13)],'terracotta')
tube('Arched upright',[(0,0,.12),(0,0,.45),(0,0,1.10),(-.04,0,1.37),(-.32,0,1.62),(-.48,0,1.70)],.038,'brass')
tube('Second branch',[(0,0,.90),(.10,0,1.15),(.34,0,1.30),(.50,0,1.33)],.031,'brass')
for x,z,r in [(-.48,1.52,.26),(.50,1.16,.21)]:
    lathe('Bell shade',(x,0,z),[(0,r),(.04,r*1.05),(.12,r*.82),(.20,r*.37),(.23,r*.15)],'porcelain',28)
    cyl('Inset luminous diffuser',(x,0,z-.012),r*.89,.015,'cream_light',24,w=.004)
    torus('Shade ring',(x,0,z+.04),r*1.04,.012,'terracotta')

# 09 display kiosk
start('AL09_market_display','market','Open display stall; shaped striped fabric awning, hanging valance, tapered shelf supports and actual stock.')
for x in (-.90,.90):
    for y in (-.38,.36):cyl('Pedestal',(x,y,.075),.12,.15,'ink')
    polygon('Splayed end panel',[(x-.11,.15),(x+.11,.15),(x+.14,1.95),(x-.14,1.95)],-.39,.36,'verdigris',.04)
for z in (.22,.69,1.12):
    box('Shelf slab',(0,.0,z),(1.72,.67,.1),'porcelain',.045)
    box('Shelf rolled face',(0,-.355,z+.015),(1.72,.065,.08),'brass',.022)
# roof awning, actual stripes and scalloped edge
for i in range(9):
    x0=-1.05+i*2.1/9;x1=x0+2.1/9;vv=[]
    for j in range(11):
        y=-.73+1.18*j/10;z=1.99+.22*sin(pi*j/10)+.10*j/10
        vv.extend([(x0,y,z),(x1,y,z)])
    ff=[(2*j,2*j+1,2*j+3,2*j+2) for j in range(10)];o=objmesh('Sewn awning stripe',vv,ff,'terracotta' if i%2==0 else 'porcelain',True);mod=o.modifiers.new('Fabric thickness','SOLIDIFY');mod.thickness=.025;active(o);bpy.ops.object.modifier_apply(modifier=mod.name)
    pp=[(x0,1.99),(x1,1.99)]+[(x0+(x1-x0)*j/10,1.99-.12*sin(pi*j/10)) for j in reversed(range(11))]
    polygon('Scalloped awning valance',pp,-.75,-.725,'terracotta' if i%2==0 else 'porcelain',.005)
box('Header plate',(0,.48,2.10),(1.5,.09,.21),'deep_teal',.07);textobj('Market label','FOUND / THINGS',(0,.426,2.10),.11,'porcelain')
for i in range(6):
    x=-.66+(i%3)*.55;y=.06
    if i<3:
        lathe('Stacked ceramic pot',(x,y,.75),[(0,.13),(.03,.15),(.10,.18),(.20,.14),(.24,.095)],['ochre','coral','lilac'][i])
        torus('Ceramic lip',(x,y,.99),.09,.012,'porcelain',n=20)
    else:
        box('Collected object case',(x,y,.41),(.39,.33,.28),['lilac','deep_teal','terracotta'][i%3],.045)
        box('Case label',(x,-.12,.43),(.21,.015,.09),'paper',.012)
for i in range(8):
    x=-.75+i*.21;lathe('Small bottle',(x,.04,1.18),[(0,.07),(.12,.08),(.17,.065),(.19,.036),(.26,.036)],['coral','ochre','pale_mint','wine'][i%4],16)

# 10 portable produce tray
start('AL10_found_crate','market','Open molded crate with handles, visibly stacked abstract produce and real hollow cavity.')
for x in (-.43,.43):
    box('Tray long end',(x,0,.16),(.08,.73,.30),'verdigris',.035)
for y in (-.32,.32):
    for x in (-.30,.30):box('Tray rail side',(x,y,.165),(.28,.08,.30),'verdigris',.025)
    box('Handle top bar',(0,y,.26),(.31,.08,.115),'verdigris',.026)
    box('Handle lower bar',(0,y,.069),(.31,.08,.11),'verdigris',.026)
box('Recessed crate floor',(0,0,.055),(.78,.64,.11),'deep_teal',.025)
for i in range(12):
    x=(i%4-1.5)*.18;y=(i//4-1)*.18;z=.16+random.uniform(0,.04)
    sphere('Dream fruit',(x,y,z),(.10,.095,.105),['ochre','coral','rose','pale_mint'][i%4],12,7);beam('Stalk',(x,y,z+.07),(x+.02,y,z+.14),.009,'plant_dark',6)

# 11 curved counter body
start('AL11_tea_counter','market','Curved front counter, vertical enamel fluting, ledge, cup storage and heating urn.')
box('Base plinth',(0,0,.12),(1.85,.82,.24),'ink',.09)
box('Curved enamel volume',(0,0,.57),(1.96,.90,.73),'deep_teal',.15)
for x in [-.80+.16*i for i in range(11)]:cyl('Vertical ceramic fluting',(x,-.445,.57),.048,.66,'verdigris',12)
box('Counter cap',(0,0,.99),(2.10,1.02,.16),'porcelain',.085)
box('Order label',(0,-.533,.86),(.97,.03,.16),'ink',.07);textobj('Order type','TEA / MEMORY',(0,-.553,.86),.095,'cream_light')
lathe('Urn foot',(.70,.13,1.07),[(0,.17),(.035,.18),(.065,.16)],'brass',24)
lathe('Urn body',(.70,.13,1.14),[(0,.13),(.07,.18),(.28,.18),(.35,.12),(.39,.10)],'terracotta',24)
sphere('Lid knob',(.70,.13,1.57),(.045,.045,.055),'brass')
tube('Pouring spout',[(.70,-.04,1.34),(.70,-.19,1.28),(.70,-.23,1.18)],.028,'brass',10)
for i in range(3):
    x=-.71+i*.25
    lathe('Ceramic cup',(x,.0,1.07),[(0,.07),(.03,.08),(.12,.10),(.14,.10),(.14,.079),(.04,.06)],'paper',20)
    torus('Cup handle',(x+.10,0,1.15),.045,.014,'porcelain',rotate=(pi/2,0,0),n=16)

# 12 potted fan
start('AL12_fan_planter','nature','Ribbed ceramic planter containing sculptural leafy geometry with folded leaf surfaces.')
lathe('Planter shell',(0,0,0),[(0,.30),(.08,.31),(.16,.34),(.53,.42),(.59,.43),(.62,.38)],'terracotta',32)
torus('Ceramic lip',(0,0,.595),.405,.031,'ochre')
cyl('Visible dark soil',(0,0,.58),.365,.03,'ink',28)
for i in range(20):
    a=i*2*pi/20;beam('Thrown vertical rib',(.32*cos(a),.32*sin(a),.12),(.404*cos(a),.404*sin(a),.54),.018,'coral',8)
for i in range(17):
    a=i*2.399;rad=.35+.26*(i%3)/2;zz=.82+random.random()*.72
    tip=(rad*cos(a),rad*sin(a),zz);base=(.03*cos(a),.03*sin(a),.6)
    beam('Leaf stem',base,(tip[0]*.60,tip[1]*.60,(zz+.60)*.5),.011,'plant_dark',6)
    leaf('Folded fan leaf',base,tip,.10+.03*(i%3),'plant_light' if i%3==0 else 'plant_dark')

# 13 street dial phone
start('AL13_dial_phone','interface','Standing sculptural public phone with perforated speaker, cradle, curved handheld silhouette.')
lathe('Circular plinth',(0,0,0),[(0,.31),(.035,.34),(.09,.31),(.15,.20)],'ink',28)
lathe('Waisted stem',(0,0,.12),[(0,.15),(.16,.14),(.84,.10),(1.12,.14),(1.2,.20)],'verdigris',24)
polygon('Terminal housing',[(-.32,1.26),(.32,1.26),(.37,1.64),(.26,1.91),(-.26,1.91),(-.37,1.64)],-.20,.23,'deep_teal',.07)
box('Face plate',(0,-.235,1.60),(.53,.07,.51),'porcelain',.07)
# inset dark plate, dial ring
cyl('Recessed ring plate',(0,-.281,1.60),.175,.03,'ink',32,rotation=(pi/2,0,0))
torus('Dial ring',(0,-.31,1.60),.13,.019,'brass',rotate=(pi/2,0,0),n=28)
for i in range(10):
    a=pi*.13+i*2*pi/10;sphere('Dial finger marker',(.133*cos(a),-.33,1.60+.133*sin(a)),(.026,.012,.026),'porcelain',12,6)
for i in range(4):
    for j in range(2):sphere('Speaker recess',(-.12+i*.075,-.285,1.83+j*.038),(.012,.008,.012),'ink',10,6)
# separate recognizable handset offset
tube('Handset curved backbone',[(.31,-.27,1.35),(.46,-.31,1.36),(.50,-.31,1.51),(.50,-.31,1.72),(.43,-.31,1.86),(.30,-.27,1.86)],.052,'terracotta',12)
for z in (1.35,1.86):sphere('Handset earpiece',(.32,-.27,z),(.105,.075,.078),'terracotta',16,8)
tube('Hanging cable',[(.35,-.20,1.31),(.39,-.22,1.0),(.31,-.25,.88),(.13,-.22,.94),(-.02,-.20,1.24)],.015,'ink',8)

# 14 reading terminal
start('AL14_index_terminal','interface','Grounded slanted information terminal with a canted face, inset screen and keyboard panel.')
lathe('Circular footing',(0,0,0),[(0,.29),(.06,.31),(.12,.27),(.16,.19)],'ink',28)
polygon('Sculpted terminal stem',[(-.16,.14),(.16,.14),(.29,.85),(.36,1.08),(-.34,1.08),(-.21,.81)],-.13,.18,'verdigris',.045)
polygon('Wedge monitor body',[(-.49,.96),(.49,.96),(.47,1.67),(.31,1.82),(-.31,1.82),(-.47,1.67)],-.25,.16,'porcelain',.065)
box('Inset glass-like display',(0,-.286,1.45),(.75,.075,.53),'ink',.055)
box('Soft luminous strip',(0,-.332,1.61),(.52,.012,.025),'cyan_light',.008)
textobj('Terminal heading','GO ANYWHERE',(0,-.34,1.49),.105,'cyan_light')
for i in range(3):box('Data indicator',(-.12+i*.12,-.333,1.28),(.09,.016,.035),'pale_mint',.01)
box('Input deck',(0,-.28,1.055),(.79,.24,.12),'deep_teal',.045)
for i in range(6):
    for j in range(2):box('Individual keys',(-.28+i*.11,-.34+j*.08,1.128),(.079,.064,.025),'porcelain' if j==0 else 'slate',.012)

# 15 ticket/waypoint post
start('AL15_line_validator','transit','Distinct ticket / passage validator with slender taper and illuminated round contact disc.')
lathe('Base',(0,0,0),[(0,.20),(.055,.23),(.11,.19),(.14,.11)],'ink',24)
lathe('Waisted stem',(0,0,.10),[(0,.11),(.2,.08),(.74,.08),(.89,.15)],'terracotta',24)
polygon('Round shouldered cap',[(-.16,.93),(.16,.93),(.22,1.09),(.21,1.30),(.15,1.39),(-.15,1.39),(-.21,1.30),(-.22,1.09)],-.14,.15,'porcelain',.04)
cyl('Contact ring',(0,-.17,1.18),.135,.045,'deep_teal',28,rotation=(pi/2,0,0))
torus('Contact glow',(0,-.202,1.18),.094,.013,'cyan_light',rotate=(pi/2,0,0))
sphere('Centre indicator',(0,-.20,1.18),(.043,.016,.043),'brass')

# 16 directional signage
start('AL16_wayfinder','signage','Two divergent tapered signs with actual raised typography and arrows.')
lathe('Ballast',(0,0,0),[(0,.25),(.06,.28),(.11,.25),(.15,.15)],'slate',28)
cyl('Post',(0,0,1.28),.06,2.3,'brass',16)
polygon('Left wing sign',[(-.95,1.74),(-.67,1.92),(.08,1.92),(.08,1.62),(-.67,1.62)],-.105,.105,'verdigris',.045)
polygon('Right wing sign',[(-.08,2.11),(.67,2.11),(.95,1.93),(.67,1.75),(-.08,1.75)],-.085,.085,'terracotta',.045)
textobj('Left direction','QUIET  /',( -.39,-.14,1.77),.10,'porcelain')
textobj('Right direction','COMMONS',( .37,-.12,1.94),.10,'porcelain')
torus('Sign collar',(0,0,1.91),.08,.015,'ink');sphere('Post finial',(0,0,2.46),(.095,.095,.095),'porcelain',16,8)

# 17 hanging blade sign
start('AL17_shop_blade','signage','Double-textured original venue sign with genuine metal hanger, lettering, and a glowing center lozenge.')
# hangs from structure; standard preview grounded with integral post
cyl('Mounting column',(-.55,0,1.30),.055,2.60,'ink',16)
tube('Suspension bracket',[(-.55,0,2.48),(-.43,0,2.65),(.42,0,2.65)],.035,'brass',10)
for x in (-.30,.30):beam('Suspension link',(x,0,2.65),(x,0,2.41),.013,'brass',8)
polygon('Sign silhouette',[(-.48,1.56),(.48,1.56),(.56,1.72),(.56,2.22),(.44,2.4),(-.44,2.4),(-.56,2.22),(-.56,1.72)],-.10,.10,'wine',.06)
polygon('Inset enamel sign',[(-.36,1.68),(.36,1.68),(.45,1.79),(.45,2.16),(.36,2.28),(-.36,2.28),(-.45,2.16),(-.45,1.79)],-.127,-.103,'porcelain',.03)
textobj('Shop brand','AFTER',(0,-.151,2.08),.18,'wine')
textobj('Shop subtitle','ROOM / 17',(0,-.151,1.87),.105,'wine')
cyl('Ground socket',(-.55,0,.045),.14,.09,'slate')

# 18 abstract server sculpture
start('AL18_signal_column','system','Tall sculptural network column with curved radiator shells, actual spaced fins and status lights.')
lathe('Base',(0,0,0),[(0,.42),(.05,.45),(.12,.40),(.20,.35)],'ink',32)
lathe('Main column',(0,0,.16),[(0,.30),(.12,.36),(.48,.32),(1.30,.28),(1.64,.34),(1.75,.30)],'deep_teal',32,.79)
for i in range(12):
    a=i*2*pi/12
    pp=[(.37*cos(a),.29*sin(a),.32),(.42*cos(a),.33*sin(a),.5),(.40*cos(a),.31*sin(a),1.29),(.37*cos(a),.29*sin(a),1.63)]
    tube('Radiator fin',pp,.047,'verdigris',8)
for z in (.34,.68,1.04,1.45):
    torus('Reinforcing ring',(0,0,z),.345,.022,'brass',n=32)
box('Front status window',(0,-.36,1.30),(.24,.045,.47),'ink',.035)
for i in range(5):box('Independent status bars',(0,-.392,1.12+i*.08),(.16,.013,.032),'cyan_light' if i<4 else 'rose_light',.01)
sphere('Crown broadcast bulb',(0,0,1.94),(.21,.19,.18),'cream_light',20,10)
torus('Crown protective ring',(0,0,1.90),.27,.027,'brass')

# 19 light relay / lantern
start('AL19_relay_lantern','lighting','Low portable caged luminaire; real open cage and luminous inner glass.')
lathe('Foot and ceramic collar',(0,0,0),[(0,.20),(.04,.23),(.10,.21),(.14,.15)],'deep_teal',24)
lathe('Luminous lens',(0,0,.14),[(0,.13),(.04,.15),(.38,.14),(.43,.095)],'cream_light',24)
for i in range(8):
    a=i*pi/4;rr=.185
    tube('Protective arch strut',[(rr*cos(a),rr*sin(a),.13),(rr*cos(a),rr*sin(a),.47),(.12*cos(a),.12*sin(a),.60)],.018,'ink',8)
for z,r in ((.13,.185),(.47,.185),(.60,.13)):torus('Cage hoop',(0,0,z),r,.022,'brass',n=24)
tube('Handle',[(-.12,0,.60),(-.12,0,.73),(0,0,.78),(.12,0,.73),(.12,0,.60)],.017,'ink',8)

# 20 sculptural infinity loop
start('AL20_continuum','sculpture','An original folded continuous ribbon with a twisting strip silhouette; quiet centerpiece.')
lathe('Display base',(0,0,0),[(0,.38),(.06,.42),(.12,.38),(.16,.27)],'ink',32)
cyl('Support',(0,0,.31),.065,.34,'brass')
# toroidal strip, not exact mathematical Mobius (closed orientable ribbon with full twist)
vv=[];ff=[];N=64
for i in range(N):
    a=i*2*pi/N
    c=Vector((.68*cos(a),.12*sin(2*a),.98+.62*sin(a)))
    tangent=Vector((-.68*sin(a),.24*cos(2*a),.62*cos(a))).normalized()
    radial=Vector((cos(a),0,sin(a))).normalized();normal=tangent.cross(radial).normalized()
    u=radial*cos(a)+normal*sin(a)
    for side in (-1,1):vv.append(tuple(c+u*.135*side))
for i in range(N):j=(i+1)%N;ff.append((2*i,2*j,2*j+1,2*i+1))
o=objmesh('Continuous twisted ribbon',vv,ff,'verdigris',True);mod=o.modifiers.new('Ribbon thickness','SOLIDIFY');mod.thickness=.038;active(o);bpy.ops.object.modifier_apply(modifier=mod.name);bevel(o,.012)
for side in (0,1):tube('Brass ribbon edge',[vv[2*i+side] for i in range(N)]+[vv[side]],.013,'brass',8)

# 21 memory vessel
start('AL21_memory_basin','meditative','Carved open-top reflecting vessel, real inset water surface, suspended rings and pebbles.')
lathe('Bowl exterior and interior',(0,0,0),[(0,.26),(.05,.34),(.17,.45),(.30,.55),(.37,.59),(.42,.55),(.42,.50),(.36,.48),(.24,.39),(.17,.29),(.17,.01)],'porcelain',40)
cyl('Water disc',(0,0,.335),.475,.015,'water',40,w=.005)
for i in range(7):
    a=i*2.399;r=.22+.1*sin(i);sphere('Water-worn stone',(r*cos(a),r*sin(a),.34),(.07,.05,.028),'slate' if i%2 else 'terracotta',12,6)
for r,z in ((.18,.355),(.30,.354),(.40,.353)):torus('Ripple inlay',(0,0,z),r,.006,'pale_mint',n=40,m=6)
torus('Outer brass seam',(0,0,.385),.555,.017,'brass',n=40)

# 22 pedestrian modular rail
start('AL22_bridge_rail','architecture','Two-metre decorative barrier with open metal arches and shaped posts; repeatable ends.')
for x in (-1,0,1):
    lathe('Pedestal',(x,0,0),[(0,.14),(.05,.15),(.10,.10),(.16,.07)],'ink',20,.8)
    beam('Upright',(x,0,.12),(x,0,.93),.05,'verdigris',12)
    sphere('Post finial',(x,0,.96),(.075,.075,.075),'brass',12,6)
beam('Continuous handrail',(-1.05,0,1.0),(1.05,0,1.0),.05,'verdigris',12)
for x in (-.5,.5):
    tube('Ornamental arch',archline(x,0,.22,.43,16),.028,'brass',10)
    tube('Inverted inner arch',[(x+.31*cos(a),0,.79-.31*sin(a)) for a in [pi*i/16 for i in range(17)]],.020,'porcelain',8)
beam('Lower rail',(-1.02,0,.22),(1.02,0,.22),.025,'deep_teal',8)

# 23 arcade cabinet
start('AL23_signal_arcade','entertainment','Original compact arcade cabinet with shaped side profile, inset screen, individual buttons and exposed speaker recesses.')
polygon('Sculpted cabinet',[(-.45,.04),(.45,.04),(.49,.24),(.44,1.15),(.40,1.92),(.27,2.01),(-.27,2.01),(-.40,1.92),(-.44,1.15),(-.49,.24)],-.30,.31,'wine',.065)
box('Screen surround',(0,-.34,1.43),(.72,.10,.62),'deep_teal',.075)
box('Screen glass',(0,-.405,1.43),(.57,.04,.46),'ink',.04)
for i in range(6):
    x=-.20+.08*i;box('Abstract equalizer',(x,-.428,1.34+.035*i),(.035,.008,.11+.04*i),'cyan_light',.009)
box('Control desk',(0,-.42,1.03),(.75,.24,.15),'porcelain',.05)
cyl('Joystick stem',(-.22,-.47,1.16),.025,.14,'brass',12)
sphere('Joystick cap',(-.22,-.47,1.25),(.058,.058,.058),'terracotta')
for i in range(4):cyl('Action button',(.03+.09*i,-.47,1.115),.034,.025,['coral','ochre','verdigris','wine'][i],16)
box('Marquee',(0,-.34,1.88),(.65,.07,.17),'ink',.055)
textobj('Cabinet wordmark','AFTER / SIGNAL',(0,-.384,1.88),.095,'cream_light')
for i in range(6):
    for j in range(3):sphere('Speaker hole',(-.20+i*.08,-.339,.66+j*.055),(.018,.01,.018),'ink',10,6)
box('Coin panel',(0,-.33,.40),(.21,.06,.19),'brass',.025)
box('Coin slot',(0,-.366,.42),(.09,.015,.02),'ink',.005)

# 24 street bollard
start('AL24_walk_light','lighting','Short street marker with enamel shoulder, inset ring and narrow luminous seam.')
lathe('Bollard base',(0,0,0),[(0,.18),(.06,.21),(.10,.18),(.20,.12),(.64,.12),(.72,.15),(.77,.15)],'ink',24)
lathe('Enamel body',(0,0,.16),[(0,.125),(.08,.14),(.34,.14),(.52,.15)],'verdigris',24)
torus('Lower brass seam',(0,0,.25),.141,.017,'brass')
torus('Light ring',(0,0,.66),.153,.020,'cream_light')
lathe('Porcelain cap',(0,0,.68),[(0,.15),(.035,.17),(.07,.15),(.10,.06)],'porcelain',24)

# 25 personal display table
start('AL25_postcard_display','furniture','Small personal display for room artifacts: angled original paper cards on a low curved stand.')
lathe('Disk base',(0,0,0),[(0,.22),(.04,.25),(.09,.21),(.15,.13)],'ink',24)
tube('Arch stand',[(-.19,0,.14),(-.22,0,.38),(0,0,.58),(.22,0,.38),(.19,0,.14)],.032,'brass',10)
box('Picture ledge',(0,-.05,.29),(.58,.14,.06),'verdigris',.03)
for i,(x,z,a) in enumerate([(-.14,.45,-.16),(.14,.46,.16)]):
    o=box('Original printed card',(x,-.07,z),(.29,.03,.37),'paper',.018);o.rotation_euler[1]=a
    # stamped graphic on paper face, abstract original shapes
    sphere('Printed moon',(x-.02,-.094,z+.055),(.055,.008,.055),'terracotta' if i==0 else 'deep_teal',12,6)
    tube('Printed horizon',[(x-.095,-.095,z-.05),(x,-.095,z-.08),(x+.09,-.095,z-.04)],.008,'wine',6)

# Validate/normalize while keeping semantic editable objects.
def bounds(objs):
    coords=[o.matrix_world@Vector(c) for o in objs if o.type=='MESH' for c in o.bound_box]
    return [min(v[i] for v in coords) for i in range(3)],[max(v[i] for v in coords) for i in range(3)]
def export(a):
    col=a['collection'];objs=list(col.objects);bpy.context.view_layer.update()
    lo,hi=bounds(objs);dx=(lo[0]+hi[0])/2;dy=(lo[1]+hi[1])/2;dz=lo[2]
    # normalize origin at centre of footprint; source remains fully editable in collection
    for o in objs:o.location-=Vector((dx,dy,dz))
    bpy.context.view_layer.update();lo,hi=bounds(objs)
    for o in objs:
        if o.type=='MESH':
            # Ensure face orientation is coherent for glTF culling.
            active(o);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
    dims=[round(hi[i]-lo[i],4) for i in range(3)]
    a['dimensions_m']=dict(width=dims[0],depth=dims[1],height=dims[2]);a['ground_error_m']=round(lo[2],6)
    # export optimized draw batches: duplicate, then combine meshes using the same material.
    exp=bpy.data.collections.new('EXPORT_'+a['id']);scene.collection.children.link(exp);groups={}
    for o in objs:
        n=o.copy();n.data=o.data.copy();exp.objects.link(n);groups.setdefault(n.data.materials[0].name,[]).append(n)
    all_batches=[]
    for m,group in groups.items():
        bpy.ops.object.select_all(action='DESELECT')
        for g in group:g.select_set(True)
        bpy.context.view_layer.objects.active=group[0]
        if len(group)>1:bpy.ops.object.join()
        o=bpy.context.object;o.name=a['id']+'__'+m;all_batches.append(o)
        bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in all_batches:o.select_set(True)
    bpy.context.view_layer.objects.active=all_batches[0]
    out=ROOT+'/glb/'+a['id']+'.glb'
    bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_yup=True,export_materials='EXPORT',export_texcoords=True,export_normals=True)
    with open(out,'rb') as f:
        magic,version,total=struct.unpack('<4sII',f.read(12));length,typ=struct.unpack('<II',f.read(8));g=json.loads(f.read(length))
    assert magic==b'glTF' and version==2 and total==os.path.getsize(out)
    tri=sum(g['accessors'][p['indices']]['count']//3 for me in g['meshes'] for p in me['primitives'] if p.get('mode',4)==4)
    a['triangles']=tri;a['materials']=len(g.get('materials',[]));a['draw_batches']=len(all_batches);a['editable_parts']=len(objs);a['bytes']=total
    for o in all_batches:bpy.data.objects.remove(o,do_unlink=True)
    bpy.data.collections.remove(exp)
    # move collection contents to spaced catalogue positions later, after rendering.
    return a

for a in assets:
    export(a);print('ASSET',a['id'],a['triangles'],a['materials'],a['dimensions_m'],flush=True)

# Camera and rendering utilities
def aim(cam,loc,target):cam.location=loc;cam.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def setup_workbench():
    scene.render.engine='BLENDER_WORKBENCH';scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False
    sh=scene.display.shading;sh.light='STUDIO';sh.studio_light='paint.sl';sh.color_type='MATERIAL';sh.show_shadows=True;sh.show_cavity=True;sh.cavity_type='BOTH';sh.curvature_ridge_factor=1.25;sh.curvature_valley_factor=1.1;sh.show_specular_highlight=True;sh.background_type='WORLD'
    scene.world=bpy.data.worlds.new('Neutral petrol background');scene.world.color=(.045,.055,.064)
    scene.view_settings.view_transform='Standard';scene.display.render_aa='16'
def camera():
    ca=bpy.data.cameras.new('Asset-camera');cam=bpy.data.objects.new('Asset-camera',ca);scene.collection.objects.link(cam);scene.camera=cam;ca.type='ORTHO';return cam
setup_workbench();cam=camera()
# isolate assets, individually frame 3/4 front and reverse
for a in assets:a['collection'].hide_render=True
scene.render.resolution_x=510;scene.render.resolution_y=510;scene.render.resolution_percentage=100
for a in assets:
    col=a['collection'];col.hide_render=False;di=a['dimensions_m'];h=di['height'];w=di['width'];d=di['depth'];s=max(w,d,h)
    cam.data.ortho_scale=max(w*1.17,d*1.22,h*1.21,s*1.25)
    aim(cam,(s*2.8,-s*4.7,h*.5+s*2.3),(0,0,h*.48))
    scene.render.filepath=ROOT+'/renders/'+a['id']+'-front.png';bpy.ops.render.render(write_still=True)
    aim(cam,(-s*2.8,s*4.7,h*.5+s*2.1),(0,0,h*.48))
    scene.render.filepath=ROOT+'/renders/'+a['id']+'-back.png';bpy.ops.render.render(write_still=True)
    col.hide_render=True
# create composed scene with linked duplicates, no source transform dependencies.
layout=bpy.data.collections.new('AFTERLINE / sample social concourse');scene.collection.children.link(layout);CURRENT=layout
def place(id,x,y,rot=0,z=0):
    a=next(a for a in assets if a['id']==id)
    for o in a['collection'].objects:
        n=o.copy();n.data=o.data;layout.objects.link(n)
        n.matrix_world=Matrix.Translation(Vector((x,y,z)))@Matrix.Rotation(rot,4,'Z')@o.matrix_world
    return dict(asset=id,x=x,y=y,z=z,rotation_deg=round(rot*180/pi,1))
positions=[]
for x,y,id,rot in [
(-3.65,3.4,'AL02_open_bay',0),(0,3.4,'AL02_open_bay',0),(3.65,3.4,'AL02_open_bay',0),
(-5.4,1,'AL04_rain_canopy',0),(-5.1,-2.1,'AL13_dial_phone',.12),(-3.3,1.25,'AL09_market_display',-.12),
(-.87,1.5,'AL11_tea_counter',-.1),(.18,2.6,'AL17_shop_blade',0),(2.6,1.05,'AL05_crescent_sofa',.1),
(2.55,-.35,'AL07_orbit_table',0),(1.45,-.95,'AL06_tub_chair',pi*.76),(4.0,-.8,'AL06_tub_chair',-pi*.7),
(4.3,1.9,'AL08_two_moons_lamp',.1),(5.25,2.05,'AL03_louver_screen',pi/2),
(5.3,-1.5,'AL12_fan_planter',0),(-2.4,-.25,'AL10_found_crate',0),(0,-2.6,'AL20_continuum',0),
(-1.4,-2.75,'AL21_memory_basin',0),(1.4,-2.75,'AL21_memory_basin',0),
(-4.45,-.8,'AL14_index_terminal',0),(-4.5,-3.25,'AL16_wayfinder',.1),
(5.4,3.3,'AL18_signal_column',0),(5.9,1.35,'AL01_switchgate',pi/2),(5.5,.4,'AL15_line_validator',pi/2),
(-6.1,.0,'AL23_signal_arcade',pi/2),(5.2,-3.35,'AL22_bridge_rail',pi/2),
(-3.8,-3.6,'AL24_walk_light',0),(3.6,-3.6,'AL24_walk_light',0),
(2.55,-.35,'AL19_relay_lantern',0),(0,1.48,'AL25_postcard_display',0)]:
    elevation=.64 if id=='AL19_relay_lantern' else 1.07 if id=='AL25_postcard_display' else 0
    positions.append(place(id,x,y,rot,elevation))
box('Street ground',(0,0,-.115),(13.8,9.0,.23),'slate',.06)
box('Communal inset plaza',(1.8,-1.60,.018),(6.65,4.20,.036),'deep_teal',.04)
for x in range(-6,7):
    box('Street inset pavers',(x*.97,2.70,.01),(.90,1.06,.022),'porcelain' if x%3 else 'brass',.014)
for y in [-3.9,-1.9,.1,2.1]:
    for x in [-6.4,6.4]:box('Edge marker',(x,y,.02),(.21,.34,.035),'ochre',.018)
# no enclosing untested geometry, just art prototype sample.
scene.render.resolution_x=1500;scene.render.resolution_y=1030;cam.data.ortho_scale=18.5;aim(cam,(12,-19,16),(0,.15,.4))
scene.render.filepath=ROOT+'/renders/AFTERLINE-concourse.png';bpy.ops.render.render(write_still=True)
# low ground camera shows the world as a place, not just prop grid.
cam.data.type='PERSP';cam.data.lens=28;aim(cam,(.4,-6.9,2.35),(.3,1.2,1.28))
scene.render.resolution_x=1500;scene.render.resolution_y=900;scene.render.filepath=ROOT+'/renders/AFTERLINE-walkthrough.png';bpy.ops.render.render(write_still=True)
# Keep source collections hidden except layout, preserving origins; users can reveal individual asset in Blender.
for a in assets:a['collection'].hide_render=True;a['collection'].hide_viewport=True
layout.hide_render=False
bpy.ops.wm.save_as_mainfile(filepath=ROOT+'/AFTERLINE-editable.blend')
manifest={'title':'AFTER / LINE','version':1,'license':'Original artwork produced for the user; no third-party assets.','coordinate_system':'metres; GLB Y-up; centre of footprint at floor','source_base':'anticalvin/newn0ise main ca46427dae59407f037c010226e52359a30d9197','assets':[{k:v for k,v in a.items() if k!='collection'} for a in assets],'sample_layout':positions}
with open(ROOT+'/manifest.json','w') as f:json.dump(manifest,f,indent=2)
print('COMPLETE',len(assets),sum(a['triangles'] for a in assets),sum(a['bytes'] for a in assets),flush=True)
