"""Rebuild Circuit Rush's fixed-camera game models with Blender 4.3. Run from the repo root."""
import bpy, sys, math, os, random
from math import cos,sin,pi,radians
from mathutils import Vector, Euler, Quaternion
random.seed(26)
mode=sys.argv[sys.argv.index('--')+1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.render.film_transparent=True
sc.render.image_settings.file_format='WEBP'
sc.render.image_settings.quality=82
sc.render.image_settings.color_mode='RGBA'
sc.render.resolution_percentage=100
sc.cycles.samples=22
sc.cycles.use_denoising=False
sc.cycles.max_bounces=4
sc.cycles.transparent_max_bounces=4
sc.cycles.sample_clamp_indirect=4
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.world=bpy.data.worlds.new('Studio')
sc.world.use_nodes=True
sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.55,.63,.8,1)
sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.66
def mat(name,col,metal=0,rough=.34,em=0,coat=0,trans=0):
 m=bpy.data.materials.new(name);m.use_nodes=True
 b=m.node_tree.nodes.get('Principled BSDF')
 rgb=[(int(col[i:i+2],16)/255)**2.2 for i in (0,2,4)]+[1]
 for k,v in [('Base Color',rgb),('Metallic',metal),('Roughness',rough),('Coat Weight',coat),('Transmission Weight',trans),('Emission Color',rgb),('Emission Strength',em)]:
  b.inputs[k].default_value=v
 return m
pcb=mat('Solder mask','02759c',.15,.35,0,.24)
trace=mat('Routes','067fa0',.17,.38)
ink=mat('Silk','f1f8ed',0,.54,.14)
metal=mat('Aluminium','c5c9cb',.85,.3)
shine=mat('Contacts','e0e1e4',.93,.2)
dark=mat('Steel','58616a',.74,.34)
black=mat('ABS','1b1c21',.08,.4)
rubber=mat('Socket','0a0c12',0,.51)
deep=mat('Cavity','020307',0,.97)
ic=mat('Silicon','232327',.12,.58)
cream=mat('Ceramic','c4aa80')
gold=mat('Brass','ffc055',.84,.27)
grey=mat('Laser etch','888a8f',.1,.55)
red=mat('Switch','e52914',.03,.26)
yellow=mat('Signal','ffbb0a',0,.28,2)
green=mat('ON','9eff1a',0,.24,4)
wireCols=[mat('Insulation',c,0,.28,0,.18) for c in ('ec240e','ffb000','009dca','242834','21ac56')]
font=bpy.data.fonts.load('/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf')
mono=bpy.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf')
def obj(data,p,m,rot=(0,0,0)):
 ob=bpy.data.objects.new(m.name,data);sc.collection.objects.link(ob)
 ob.location=p;ob.rotation_euler=rot
 if hasattr(data,'materials') and not data.materials:data.materials.append(m)
 return ob
def shape(v,f):
 me=bpy.data.meshes.new('part');me.from_pydata(v,[],f);return me
def bevel(ob,r):
 if r:
  mod=ob.modifiers.new('radius','BEVEL');mod.width=r;mod.segments=3;mod.harden_normals=True
  ob.modifiers.new('normal','WEIGHTED_NORMAL')
 return ob
def extrude(poly,h):
 n=len(poly)
 return shape([(x,y,z) for z in (-h/2,h/2) for x,y in poly],[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)])
def box(m,x,y,z,w,h,d,r=.04,a=0):
 me=extrude([(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)],d)
 return bevel(obj(me,(x,y,z),m,(0,0,a)),r)
def cyl(m,x,y,z,r,d,rot=(0,0,0),b=.035,n=36):
 me=extrude([(r*cos(i*pi*2/n),r*sin(i*pi*2/n)) for i in range(n)],d)
 ob=obj(me,(x,y,z),m,rot)
 for p in list(me.polygons)[2:]:p.use_smooth=True
 return bevel(ob,b)
def ring(m,x,y,z,r,t=.1):
 path(m,t,[(x+r*cos(.19635*i),y+r*sin(.19635*i),z) for i in range(33)])
def path(m,r,pts,smooth=False):
 d=bpy.data.curves.new('route','CURVE');d.dimensions='3D';d.bevel_depth=r;d.bevel_resolution=3;d.use_fill_caps=True
 sp=d.splines.new('BEZIER' if smooth else 'POLY')
 if smooth:
  sp.bezier_points.add(len(pts)-1)
  for pt,co in zip(sp.bezier_points,pts):
   pt.co=co;pt.handle_left_type=pt.handle_right_type='AUTO'
 else:
  sp.points.add(len(pts)-1)
  for pt,co in zip(sp.points,pts):pt.co=(*co,1)
 return obj(d,(0,0,0),m)
def label(s,x,y,z,size,m=ink,a=0,f=font):
 d=bpy.data.curves.new('silk','FONT');d.body=s;d.font=f;d.size=size;d.align_x='CENTER';d.align_y='CENTER'
 return obj(d,(x,y,z),m,(0,0,a))
def light(x,y,z,energy,size,color,aim):
 d=bpy.data.lights.new('Studio light','AREA');d.energy=energy;d.shape='RECTANGLE';d.size=size;d.size_y=size*.6;d.color=color
 ob=obj(d,(x,y,z),metal);ob.rotation_euler=(Vector(aim)-ob.location).to_track_quat('-Z','Y').to_euler()
def camera(at,offset,width,wh):
 d=bpy.data.cameras.new('Lens');d.type='ORTHO';d.ortho_scale=width;d.clip_end=1000
 cam=obj(d,Vector(at)+Vector(offset),metal);cam.rotation_euler=(-Vector(offset)).to_track_quat('-Z','Y').to_euler()
 if offset[0]==0 and offset[1]==0:cam.rotation_euler=(0,0,0)
 sc.camera=cam;sc.render.resolution_x,sc.render.resolution_y=wh
def render(name):
 sc.render.filepath=os.path.abspath('public/'+name+'.webp')
 bpy.ops.render.render(write_still=True)
def smd(x,y,a=0,m=black,l=2,w=1.06,z=0):
 box(m,x,y,z+.36,l,w,.6,.08,a)
 for i in (-1,1):
  p=i*(l/2-.1)
  box(metal,x+cos(a)*p,y+sin(a)*p,z+.38,.37,w+.06,.7,.055,a)
def header(coords,names,top):
 for (x,y),s in zip(coords,names):
  box(black,x,y,4.23,2.54,2.55,8.4,.07)
  box(dark,x,y,8.446,1.61,1.61,.046,.022)
  box(rubber,x,y,8.48,1.35,1.35,.04,.018)
  box(deep,x,y,8.504,1.04,1.04,.03,.012)
  box(gold,x-.5,y,8.52,.08,.81,.01,0)
  if top:
   long=len(s)>2
   label(s,x,46.55 if long else 47.06,.056,1.61 if long else 2.3,ink,pi/2)
  else:label(s,x,7.42,.056,1.73,ink,pi/2)
def post(x,y):
 for i in range(3):
  for j in range(2):
   u=x+2.54*j;v=y+2.54*i
   box(black,u,v,1.35,2.52,2.52,2.7,.23)
   box(gold,u,v,5,.63,.63,6.3,.1)
def uno():
 poly=[(0,0),(66.04,0),(66.04,2.54),(68.58,5.08),(68.58,37.85),(66.04,40.39),(66.04,52.84),(65.54,53.34),(.5,53.34),(0,52.84)]
 bevel(obj(extrude(poly,1.6),(0,0,-.8),pcb),.16)
 for i in range(72):
  x=random.randrange(12,64);y=random.randrange(6,45)
  path(trace,.078,[(x,y,.003),(x,y+2,.003),(x-3,y+5,.003),(x-3,y+8,.003)])
 for x,y in [(13.97,2.54),(15.24,50.8),(66.04,35.56),(66.04,7.62)]:
  cyl(metal,x,y,.06,2.05,.13);cyl(dark,x,y,.14,1.66,.07);cyl(deep,x,y,.18,1.49,.02,b=0)
 for i in range(85):
  x=random.uniform(3,63);y=random.uniform(12,39)
  if 26<x<60 and 23<y<43:continue
  cyl(shine,x,y,.022,.28,.045,b=.01,n=12);cyl(rubber,x,y,.054,.16,.02,b=0,n=12)
 header([(18.796+i*2.54,50.8) for i in range(10)],['SCL','SDA','AREF','GND','13','12','~11','~10','~9','8'],True)
 header([(45.72+i*2.54,50.8) for i in range(8)],['7','~6','~5','4','~3','2','TX→1','RX←0'],True)
 header([(27.94+i*2.54,2.54) for i in range(8)],['','IOREF','RESET','3.3V','5V','GND','GND','Vin'],False)
 header([(50.8+i*2.54,2.54) for i in range(6)],['A'+str(i) for i in range(6)],False)
 # Main USB type B shell, flanges, stamped top and contacts
 box(metal,1.7,38,5.63,16.7,12.1,11.25,.39)
 box(shine,-6.6,38,5.63,.49,12.24,11.37,.16)
 box(rubber,-6.88,38,5.63,.1,10.8,9.99,.04)
 box(dark,-6.96,38,5.63,.1,9.5,8.7,.04)
 box(deep,-7.035,38,5.63,.06,8.8,8.18,.02)
 box(ink,-7.17,38,5.54,.34,5.55,3.57,.15)
 for j in (35,41):
  box(dark,2,j,11.263,5.33,1.8,.04,.015)
  box(metal,2.33,j,11.29,4.68,1.47,.06,.028)
  box(shine,1.7,j,11.34,3,.16,.08)
 for z in (3.76,7.32):
  for y in (36.5,39.5):box(gold,-7.33,y,z,.08,1,.21)
 for y in [35,41]:box(shine,11,y,.18,1,2,.3)
 # Barrel jack
 box(rubber,5.76,7.62,2.82,13.51,9.26,5.5,.3)
 cyl(black,5.9,7.62,5.1,4.62,13.8,(0,pi/2,0),.21)
 box(black,.25,7.62,5.1,3.05,9.48,10.25,.24)
 for z,r,m in [(-1.31,4.1,rubber),(-1.38,3.36,metal),(-1.52,2.99,deep),(-1.61,1.02,shine)]:
  cyl(m,z,7.62,5.1,r,.13,(0,pi/2,0))
 for y in (6,9):box(dark,6,y,9.31,2,1,.35)
 # reset cap
 box(black,3.85,49.4,1.4,6.3,5.69,2.8,.44)
 box(shine,3.85,49.4,2.9,6.2,5.5,.4,.13)
 cyl(red,3.85,49.4,3.94,1.78,1.86,b=.16)
 for x in (1.6,6.1):
  for y in (47.5,51.3):cyl(black,x,y,3.17,.41,.2)
 label('RESET',10.5,51.6,.06,1.62)
 post(63.5,24.13);post(11.43,44.2)
 label('ICSP',60.5,26.5,.057,1.76,ink,pi/2)
 # ATmega328P DIP package
 box(rubber,44.45,16.51,1.64,35.8,10.1,3.25,.28)
 for i in range(14):
  for s in (-1,1):
   x=27.94+i*2.54
   box(shine,x,16.51+s*3.82,3.75,1.04,.3,1.53,.08)
   box(metal,x,16.51+s*3.45,4.48,1.04,1.01,.24,.04)
 box(ic,44.45,16.51,4.92,34.84,6.76,3.25,.39)
 cyl(rubber,28.18,16.51,6.56,1.18,.04,b=.01)
 label('ATMEL',34.4,17.55,6.58,2.15,grey)
 label('ATMEGA328P-PU',46.1,15.58,6.58,1.57,grey,f=mono)
 label('1847',55.8,17.52,6.58,1.29,grey)
 # USB interface chip
 for j in range(4):
  a=j*pi/2
  for i in range(8):
   x=4.02;y=(i-3.5)*.83
   box(shine,19+x*cos(a)-y*sin(a),34+x*sin(a)+y*cos(a),.58,1.53,.36,1.1,.06,a)
 box(ic,19,34,1.09,7.22,7.22,1.91,.2);cyl(grey,16.4,36.5,2.07,.33,.09)
 label('16U2',19.2,34,2.07,1.28,grey)
 box(metal,15.9,25.4,1.22,10.12,3.66,2.44,.95)
 label('16.000',15.9,25.4,2.46,1.48,dark)
 # regulator, capacitors, passive arrays
 for y in (12,18):
  cyl(black,22.16,y,1,3,2);cyl(metal,22.16,y,4.78,2.86,7.74,b=.24)
  cyl(shine,22.16,y,8.58,2.51,.26,b=.11)
  box(black,20.24,y,8.76,.81,3.2,.07)
  label('47',22.72,y+.81,8.73,1.45,black)
  label('25V',22.72,y-.57,8.73,1.32,black)
 box(metal,6.2,18.2,.21,7,6,.42,.2)
 box(ic,6.85,18.2,1.15,4.1,6.25,2,.21)
 for y in (15.97,18.2,20.43):box(shine,10.29,y,.62,2.8,.89,1.04,.13)
 smd(15.7,9.3,pi/2,black,6.2,3.2)
 for x,y in [(3,25.6),(7,26.3),(13.5,31),(13.5,34),(16,41),(17.9,41),(20,41),(22,41),(24.6,38),(24.6,30),(15,16),(16.8,16),(18,21.5),(23,23),(24,26.6),(27,25),(51,25),(54,25),(57,25),(62.8,15),(64.5,15),(13,22),(56,37),(58,37),(60,37)]:
  smd(x,y,pi/2,random.choice([black,cream]))
 for i,s in enumerate(['L','TX','RX']):
  y=36.8-i*3.45
  smd(28,y,0,cream,2.58,1.44)
  box(yellow if i==0 else ink,28,y,.78,1.4,1,.28)
  label(s,31.28,y,.08,1.7)
 smd(62.94,33,0,green,2.4,1.3)
 label('ON',59.7,33,.07,1.83)
 # silk markings
 label('DIGITAL  (PWM~)',46,40.6,.082,1.85)
 label('POWER',38,11.05,.09,1.59)
 label('ANALOG IN',56.8,10.37,.09,1.57)
 for x1,x2,y in [(29,63,39.32),(27,47,10.21),(50,64.4,9.51)]:
  path(ink,.075,[(x1,y-1,.065),(x1,y,.065),(x2,y,.065),(x2,y-1,.065)])
 pts=[(39.38+6.72*cos(t*.02*pi),33.15+3.03*sin(t*.04*pi),.085) for t in range(101)]
 path(ink,.53,pts)
 label('−',35.65,33.2,.1,3.6);label('+',43.22,33.2,.1,3.6)
 label('ARDUINO',39.55,28,.097,2.96)
 label('UNO',52,33,.1,4.46)
 path(ink,.19,[(48.88,35.94,.091),(54.9,35.94,.091),(57,33,.091),(54.9,30.06,.091),(48.88,30.06,.091),(46.99,33,.091),(48.88,35.94,.091)],True)
 label('R3',53,28,.1,1.74)
if mode=='uno':
 uno()
 camera((31,26.5,0),(0,0,140),79,(1422,1080))
 light(-12,68,87,78500,65,(1,.955,.88),(30,26,0))
 light(90,45,64,35800,47,(.76,.88,1),(30,26,0))
 light(37,-40,42,28500,18,(1,.87,.69),(30,26,0))
 render('uno')
def orient(p,q):
 return Vector(p).rotation_difference(Vector(q)).to_euler()
def pivot(new,loc,rot):
 empty=bpy.data.objects.new('Part',None);sc.collection.objects.link(empty)
 for ob in new:ob.parent=empty
 empty.location=loc;empty.rotation_euler=rot
def assembly(fn,loc,rot,*args):
 before=set(sc.objects)
 fn(*args)
 pivot(set(sc.objects)-before,loc,rot)
def plug(c,length=7):
 box(black,0,0,0,2.41,2.48,10.6,.14)
 box(dark,0,-1.253,.81,1.24,.05,2.88,.02)
 box(metal,0,-1.32,.65,.92,.05,1.48,.02)
 box(shine,0,0,-5.3-length/2,.62,.62,length,.07)
 cyl(c,0,0,5.84,.78,1.64)
def patch(x,y,c,end):
 assembly(plug,(x,y,14),(0,0,0),c,.5)
 a,b,h=end
 path(c,.76,[(x,y,19.5),(x+1,y-.4,24),(x+5,y-1,h),(a-6,b,h*.77),(a,b,5),(a+8,b,0)],True)
def diode(col='ff2812'):
 m=mat('Polycarbonate',col,.05,.15,0.15,.46,.25)
 for s in (-1,1):
  cyl(metal,1.27*s,0,-4+s*.45,.265,9.2-s*.9)
 cyl(m,0,0,.5,2.91,1,b=.12)
 cyl(m,0,0,3.38,2.51,5,b=.13)
 bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=2.508,location=(0,0,5.75))
 ob=bpy.context.object;ob.data.materials.append(m)
 for p in ob.data.polygons:p.use_smooth=True
 box(metal,-.73,0,2.6,.67,.78,4,.09)
 box(metal,.98,0,1.68,.53,.87,3.32,.05)
def resistor():
 m=mat('Carbon film','e9c396')
 cyl(shine,0,0,0,.21,18)
 cyl(m,0,0,0,1.15,6.53,b=.36)
 for s in (-1,1):cyl(m,0,0,s*2.45,1.34,1.69,b=.39)
 for z,rad,c in [(-2.26,1.37,'f8760c'),(-1.11,1.17,'fa7710'),(.22,1.17,'67301c'),(2.36,1.37,'c39831')]:
  cyl(mat('Band',c,.55 if z>2 else 0),0,0,z,rad,.52,b=.03)
def pushbutton():
 box(black,0,0,1.8,7,7,3.6,.54)
 box(metal,0,0,3.6,6.7,6.7,.5,.21)
 cyl(red,0,0,5.21,2.19,2.91,b=.25)
 for x in (-2.5,2.5):
  for y in (-2.5,2.5):cyl(rubber,x,y,3.91,.51,.49)
  box(shine,x,0,-1.78,.77,.55,4.31)
def piezo():
 cyl(black,0,0,4.8,6,9.59,b=.42)
 cyl(deep,0,0,9.64,1.35,.15)
 ring(rubber,0,0,9.65,1.42,.16)
 label('+',-3.7,0,9.66,3.45)
 for x in (-2.5,2.5):cyl(shine,x,0,-2,.31,5)
def bolt():
 cyl(metal,0,0,1.38,2.22,2.76,b=.14,n=6)
 cyl(black,0,0,2.78,1.18,.12)
 ring(shine,0,0,2.84,1.23,.11)
def driver():
 cyl(shine,0,0,10,1.23,23,b=.06)
 cyl(dark,0,0,-1.53,.99,3,n=6)
 cyl(gold,0,0,24,2.85,6,b=.35)
 cyl(black,0,0,44,4.82,37,b=1.56)
 cyl(wireCols[1],0,0,27,4.91,2.41,b=.57)
 for i in range(10):
  a=i*pi/5
  cyl(wireCols[1],4.42*cos(a),4.42*sin(a),45,.73,26,b=.61)
if mode=='hero':
 uno()
 for i,(x,y) in enumerate([(53.34,50.8),(45.72,50.8),(36.576,50.8)]):
  patch(x,y,wireCols[[0,1,2][i]],(120-9*i,27+17*i,31+1*i))
 assembly(diode,(14,-9,1.26),(1.09,.86,.42))
 assembly(diode,(2,-9,1.71),(1.21,-.1,-.42),'0cc87c')
 assembly(resistor,(38,-7,.1),(.43,pi/2,.22))
 assembly(resistor,(43,-13,.1),(.3,pi/2,-.15))
 assembly(driver,(71.3,-.5,3.1),(.21,pi/2,1.11))
 assembly(bolt,(3,64,-1),(0,0,.48))
 assembly(bolt,(11,61,-1),(0,0,0))
 assembly(bolt,(52,-5,-1),(0,0,-.24))
 assembly(plug,(-12,22,0),(.8,1.57,1.99),wireCols[1])
 path(wireCols[1],.74,[(-9.8,27.55,.2),(-10,45,1),(-5,57,.7),(7,74,1),(39,84,0),(55,98,1)],True)
 camera((34,27,4),(-48,-95,133),105,(1456,1275))
 light(-29,35,88,92000,42,(1,.972,.92),(30,26,0))
 light(96,64,49,88900,41,(.44,.73,1),(30,26,0))
 light(30,-43,50,42500,36,(1,.82,.55),(30,26,0))
 light(41,103,57,62900,24,(.65,.86,1),(30,26,0))
 render('hero')
if mode=='parts':
 for j,(name,width,fn,rz,rx) in enumerate([('led',19,diode,.66,.89),('r',18,resistor,.93,1.32),('button',16,pushbutton,.5,.28),('tone',21,piezo,.26,.12),('wire',33,None,0,0)]):
  for ob in list(sc.objects):bpy.data.objects.remove(ob,do_unlink=True)
  if fn:assembly(fn,(0,0,-2 if j in (2,3) else 0),(rx,0,rz))
  else:
   for i in range(2):
    assembly(plug,(-8+i*7,-3,1),(pi/2,0,0),wireCols[1-i],4.4)
    assembly(plug,(2+i*7,-2,1),(pi/2,0,0),wireCols[1-i],4.4)
    path(wireCols[1-i],.92,[(-8+i*7,-8,1),(-7+i*7,-13,1),(-2+i*7,-14,1),(2+i*7,-7,1)],True)
  camera((0,0,1),(0,-88 if j<4 else -37,128),width,(360,360))
  light(-13,-18,38,16780,20,(1,.95,.91),(0,0,0))
  light(15,12,27,10500,12,(.71,.86,1),(0,0,0))
  light(-13,12,4,6390,10,(.95,.95,1),(0,0,0))
  render(name)
if mode=='bread':
 shell=mat('ABS ivory','f3f2eb',0,.47)
 inset=mat('Plastic','d3d1c7',.05,.36)
 printed=mat('Legend','364353')
 blue=mat('Rail','0169cb')
 box(inset,40,18.1,-1.55,79.55,35.4,3.05,.68)
 box(shell,40,18.53,-.57,79.55,35.48,1.29,.59)
 for row,y in enumerate([31.4,27,22.6,18.2,13.8,7.8,3.4]):
  for i in range(16):
   x=7+4.4*i
   box(inset,x,y,.105,2.57,2.57,.075,.036)
   box(dark,x,y,.16,1.99,1.99,.04,.019)
   box(rubber,x,y,.19,1.62,1.62,.03,.014)
   box(metal,x,y+.61,.21,1.33,.17,.03,.01)
   if row==0:label(str(i+1),x,34.5,.16,2.54,printed)
  for x in [2.65,77.35]:
   label('ABCDE−+'[row],x,y,.16,2.9 if row<5 else 4.25,([printed]*5+[blue,red])[row])
 for y,c in [(10.56,blue),(1.56,red)]:
  box(c,40,y,.12,70,.26,.02,0)
 box(inset,40,11.53,.13,79.14,.34,.04,.015)
 camera((40,18.5,0),(0,0,100),80,(1600,740))
 light(-12,68,87,59600,65,(1,.955,.88),(30,26,0))
 light(90,45,64,16000,47,(.76,.88,1),(30,26,0))
 render('bread')

# Macro views for the timing and signal benches. One unit is 1% of the frame width.
if mode in ('pads','relay','iron'):
 aim=(50,32,0)
 light(12,79,95,76000,64,(1,.95,.82),aim)
 light(105,30,55,53000,28,(.72,.87,1),aim)
 light(34,-55,38,23000,38,(1,.78,.59),aim)
 turquoise=mat('Teal paint','037452',.13,.39,0,.25)
 track=mat('Copper paths','0c9065',.26,.4)
 graphite=mat('Anodized','314354',.26,.35)
 amber=mat('Yellow silkscreen','ffc543',0,.5)
 if mode=='pads':
  box(turquoise,50,32,-1.7,98,61,3.4,1.6)
  for x in (6,94):
   for y in (6,58):
    cyl(shine,x,y,.18,2.7,.29);cyl(black,x,y,.42,1.8,.29)
  for j in range(3):
   for s in [-1,1]:
    x=21+29*j;y=32+s*12.5
    for a in [-1,1]:
     for l in range(3):
      h=(l+1)*1.3
      path(track,.36,[(x,y+.05,.04),(x+a*(3+h),y,.04),(x+a*(6+h),y-s*3,.04),(x+a*(6+h),y-s*7,.04)])
    for a in range(-2,3):smd(x+a*2.16,y+s*8.6,pi/2,cream if a%2==0 else ic,2.6,1.27)
    cyl(gold,x,y,.24,4.04,.41,b=.16)
    cyl(rubber,x,y,.56,1.63,.37)
    cyl(shine,x,y,1.32,.87,2.1,b=.16)
    ring(ink,x,y,.07,5.32,.12)
    label('J'+str(j+(1 if s==1 else 4)),x-8.3,y+3,.14,2.43)
    for a in (-1,1):
     for t in (0,1,2):
      cyl(metal,x+11*a,y+s*(3+t*1.5),.09,.53,.14)
      cyl(black,x+11*a,y+s*(3+t*1.5),.18,.3,.09)
  for x in [6,94]:
   for j in range(12):
    y=15.5+j*3
    box(black,x,y,.7,3,3,1.3,.24)
    box(gold,x,y,2,1,1,3,.14)
  for x in (27.5,72.5):
   box(ic,x,32,1.2,11,5.6,2.4,.35)
   for s in (-1,1):
    for i in range(6):box(shine,x-4.25+i*1.7,32+3.54*s,.6,.86,1.53,1.1)
   label('CR-106',x,32,2.48,1.7,grey,f=mono)
  label('CIRCUIT RUSH',50,32,.1,3.18)
  label('SOLDER   /   06',50,57.6,.1,2.1,amber,f=mono)
  for x in (21,79):
   for j in range(7):box(amber,x+1.7*j-5,57.5,.09,1.1,2.6,.15,.04,-.35)
  for i in range(19):box(gold,23+i*3,4.5,.1,2.41,4.6,.2,.09)
  camera(aim,(0,0,160),100,(1500,960))
 if mode=='iron':
  def shaft(x,l,r,m,b=.1):cyl(m,x,32,0,r,l,(0,pi/2,0),b)
  bpy.ops.mesh.primitive_cone_add(vertices=40,radius1=.44,radius2=2.33,depth=12,location=(6.25,32,0),rotation=(0,pi/2,0))
  bpy.context.object.data.materials.append(shine)
  shaft(14,5,2.4,dark);shaft(27,21,3.2,metal);shaft(39,5,4,dark)
  for i in range(5):shaft(16+i*1.38,.66,3.3,black)
  shaft(46,10,5.63,metal);shaft(53,6,8.3,rubber)
  shaft(58,5,10.52,wireCols[1],.6);shaft(80,39,9,graphite,1)
  for i in range(10):shaft(62+i*1.74,1,9.34,black)
  shaft(81,3,9.3,wireCols[1]);shaft(98,3,8.95,rubber)
  label('CR',90,32,9.3,5.35,ink)
  camera(aim,(0,0,150),100,(1000,220))
 if mode=='relay':
  box(black,50,31,-.6,98,60,8,3.9)
  box(graphite,50,32,2.4,97.5,59,6.2,3)
  box(black,50,32,5.22,92,54,.91,.45)
  box(graphite,50,32,5.57,91,53,.51,.22)
  for x in (8,92):
   for y in (9,55):
    cyl(dark,x,y,6,1.76,.5)
    cyl(metal,x,y,6.2,1.46,.54)
    box(black,x,y,6.55,2.3,.38,.12,.02,.7);box(black,x,y,6.55,2.3,.38,.12,.02,-.87)
  label('SIGNAL',50,35,5.98,3.6,amber,f=mono)
  label('CR  /  04',50,30,6,2.5,ink,f=mono)
  for i,(x,y,c) in enumerate([(27,44,'e42d33'),(73,44,'0091de'),(27,20,'ffad0d'),(73,20,'09bc82')]):
   cap=mat('Button '+str(i),c,.03,.28,.18,.34)
   cyl(black,x,y,6.9,11.2,2.3,b=.4)
   cyl(dark,x,y,8.1,10.56,1.4,b=.4)
   cyl(rubber,x,y,8.7,9.5,.8)
   cyl(cap,x,y,10.3,8.92,4.52,b=1.76)
   label(str(i+1),x,y,12.66,9.3,ink)
  for i in range(7):
   for y in (13,51):box(rubber,42+i*2.64,y,5.97,1.17,5,.16,.07)
  camera(aim,(0,0,150),100,(1300,832))
 render(mode)
