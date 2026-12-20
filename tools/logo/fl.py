import bpy,math,sys,os
from mathutils import Vector
src=open('logo.py').read()
i=src.index("root=bpy.data.objects.new('r',None)");j=src.index("if mode!='text':")
exec(src[:src.index("def mat(")])
C=bpy.context;OUT=sys.argv[-1]
# Material wie bei den Emojis: matt, weich, Schatten und Kanten kippen ins Violette
def mat(n,a,b,lo=-1,hi=1,rough=.46,edge='#9a6cff',ef=.5,emit=.0,sp=.35):
  m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;p=t.nodes['Principled BSDF'];L=t.links.new;p.inputs['Roughness'].default_value=rough;p.inputs['Specular IOR Level'].default_value=sp
  p.inputs['Subsurface Weight'].default_value=.08;p.inputs['Subsurface Radius'].default_value=(.3,.2,.25)
  g=t.nodes.new('ShaderNodeNewGeometry');s=t.nodes.new('ShaderNodeSeparateXYZ');r=t.nodes.new('ShaderNodeMapRange');r.inputs['From Min'].default_value=lo;r.inputs['From Max'].default_value=hi;r.interpolation_type='SMOOTHSTEP'
  x=t.nodes.new('ShaderNodeMix');x.data_type='RGBA';x.inputs[6].default_value=lin(b);x.inputs[7].default_value=lin(a)
  L(g.outputs['Position'],s.inputs[0]);L(s.outputs['Z'],r.inputs['Value']);L(r.outputs[0],x.inputs[0])
  # Kante nach unten/seitlich: violett
  n2=t.nodes.new('ShaderNodeSeparateXYZ');L(g.outputs['Normal'],n2.inputs[0]);q=t.nodes.new('ShaderNodeMapRange');q.inputs['From Min'].default_value=.05;q.inputs['From Max'].default_value=-.95;q.inputs['To Max'].default_value=ef;L(n2.outputs['Z'],q.inputs['Value'])
  y=t.nodes.new('ShaderNodeMix');y.data_type='RGBA';y.inputs[7].default_value=lin(edge);L(q.outputs[0],y.inputs[0]);L(x.outputs[2],y.inputs[6]);L(y.outputs[2],p.inputs['Base Color'])
  if emit:L(y.outputs[2],p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=emit
  return m
exec(src[i:j])
body=mat('body','#3fe6d0','#2f9cf0',-1.35,1.2,edge='#7a5cf0',ef=.75);rim=mat('rim','#fff3f6','#dccbf5',-1,1,edge='#a98bea',ef=.7)
scr=mat('scr','#4a3f8f','#2c2360',-.95,.95,rough=.36,ef=0,sp=.5);let=mat('let','#ffb03a','#ff5a1f',-.55,.55,edge='#e0236a',ef=.7,emit=.1)
kn=mat('kn','#ffd84a','#ffb12b',-.6,.7,edge='#f0603a',ef=.6);kn2=mat('kn2','#ff5f7d','#f02a5c',-.3,.4,edge='#a01c7a',ef=.6);ye=mat('ye','#ff6f8a','#f02a5c',1.95,2.55,edge='#a01c7a',ef=.6)
dk=mat('dk','#4a3a86','#2a1f55',-1.9,-1.2,ef=.2);sl=mat('sl','#3b2f78','#2a2260',-.9,-.3,ef=0);met=mat('met','#efe8fb','#b9a8dc',1.1,2.3,ef=.6)
def rr(w,h,r,y0,y1,bev,m,x=0,z=0,segs=24):
  c=bpy.data.curves.new('s','CURVE');c.dimensions='2D';c.fill_mode='BOTH';q=c.splines.new('POLY');w-=2*bev;h-=2*bev;r=max(.001,r-bev);P=[]
  for cx,cy,a0 in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
    for k in range(segs+1):a=math.radians(a0+90*k/segs);P.append((cx+r*math.cos(a),cy+r*math.sin(a),0,1))
  q.points.add(len(P)-1);q.use_cyclic_u=True
  for a,b in zip(q.points,P):a.co=b
  c.extrude=(y1-y0)/2-bev;c.bevel_depth=bev;c.bevel_resolution=14;o=bpy.data.objects.new('s',c);S.collection.objects.link(o);o.rotation_euler=(math.pi/2,0,0);o.location=(x,(y0+y1)/2,z);o.data.materials.append(m);o.parent=root;return o
F=-.75
rr(4.5,2.95,.62,F,.75,.26,body)
rr(3.46,2.34,.46,F-.09,F+.2,.075,rim,x=-.36)
rr(3.2,2.08,.37,F-.12,F+.2,.05,scr,x=-.36)
f=bpy.data.fonts.load('/home/claude/tv/logo/fredoka.ttf')
for ch_,x in (() if os.environ.get('NOLET') else zip('FTV',(-.95,-.02,.93))):
  c=bpy.data.curves.new(ch_,'FONT');c.body=ch_;c.font=f;c.size=1.55;c.extrude=.1;c.bevel_depth=.085;c.offset=-.02;c.bevel_resolution=12;c.resolution_u=32;c.align_x='CENTER';o=bpy.data.objects.new(ch_,c);S.collection.objects.link(o);o.rotation_euler=(math.pi/2,0,0);o.location=(x-.36,F-.26,-.51);o.data.materials.append(let);o.parent=root
for z,m in((.72,kn),(.22,kn2)):rr(.4,.4,.2,F-.14,F+.1,.07,m,x=1.76,z=z,segs=32)
for z in(-.34,-.58,-.82):rr(.5,.115,.0575,F-.022,F+.1,.02,sl,x=1.76,z=z)
for x in(-1.35,1.35):rr(.5,.6,.2,-.4,.4,.14,dk,x=x,z=-1.6)
tube([(-.1,0,1.35),(-.5,0,1.82),(-.92,0,2.28)],.07,met);tube([(.1,0,1.35),(.5,0,1.82),(.92,0,2.28)],.07,met)
for x in(-.95,.95):ball(.24,(x,0,2.32),ye)
ball(.4,(0,0,1.42),rim,(1.15,.9,.5))
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co;cam.lens=90;root.rotation_euler=(0,0,math.radians(float(os.environ.get('RZ','0'))));co.location=(0,-17,2.4);t=Vector((0,0,.28));co.rotation_euler=(t-co.location).to_track_quat('-Z','Y').to_euler()
def area(loc,e,size,col):
  l=bpy.data.lights.new('a','AREA');l.energy=e;l.size=size;l.color=lin(col)[:3];o=bpy.data.objects.new('a',l);S.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
area((-4,-7,7),float(os.environ.get('K','560')),7,'#fff8f4');area((7,-4,3),170,5,'#ffd9ec');area((-1,-6,-6),130,6,'#b79cff')
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;b=w.node_tree.nodes['Background'];b.inputs[0].default_value=lin('#e6dcff');b.inputs[1].default_value=float(os.environ.get('W','.62'))
S.render.engine='CYCLES';S.cycles.samples=int(os.environ.get('SP','40'));S.cycles.use_denoising=True;S.render.film_transparent=True;S.view_settings.view_transform='Standard';S.view_settings.look='None'
z=int(os.environ.get('SZ','600'));S.render.resolution_x=z;S.render.resolution_y=z;S.render.resolution_percentage=100;S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA';S.render.filepath=OUT
from bpy_extras.object_utils import world_to_camera_view as W2
for n,p in dict(scr=((-1.96,F-.12,1.04),(1.24,F-.12,-1.04)),k1=((1.56,F-.14,.92),(1.96,F-.14,.52)),k2=((1.56,F-.14,.42),(1.96,F-.14,.02))).items():print('POS',n,[[round(W2(S,co,Vector(q))[0],4),round(1-W2(S,co,Vector(q))[1],4)] for q in p]) if os.environ.get('NOLET') else 0
bpy.ops.render.render(write_still=True)
