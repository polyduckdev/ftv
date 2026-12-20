import bpy,math,sys,os
import numpy as np
from mathutils import Vector
os.chdir('/home/claude/tv/flag');keys=sys.argv[-1].split(',')
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
def lin(h):
  c=[int(h[i:i+2],16)/255 for i in(1,3,5)];return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]+[1]
W,H,R=3.0,2.0,.34;nx,ny=200,136
# Kissenförmige, wehende Flagge mit runden Ecken
def edge(x,y):
  qx,qy=abs(x)-(W/2-R),abs(y)-(H/2-R);return R-(math.hypot(max(qx,0),max(qy,0))+min(max(qx,qy),0))
def warp(u,v):   # Quadrat -> gerundetes Rechteck, Rand liegt exakt auf der Kontur
  x,y=u*W/2,v*H/2
  ax,ay=abs(x),abs(y);cx,cy=W/2-R,H/2-R
  if ax>cx and ay>cy:
    a,b=(ax-cx)/R,(ay-cy)/R;m=max(a,b);l=math.hypot(a,b);k=m/l if l else 1;k=1+(k-1)*m**2;ax,ay=cx+a*R*k,cy+b*R*k
  return math.copysign(ax,x),math.copysign(ay,y)
wave=lambda x:.17*math.sin((x/W+.5)*math.tau*.95+.35);T=.17;B=.3
V=[];F=[];UV=[]
us=[math.sin(math.pi/2*(2*i/nx-1))*.35+(2*i/nx-1)*.65 for i in range(nx+1)];vs=[math.sin(math.pi/2*(2*j/ny-1))*.35+(2*j/ny-1)*.65 for j in range(ny+1)]
for s in(-1,1):
  for j in range(ny+1):
    for i in range(nx+1):
      x,y=warp(us[i],vs[j]);d=min(1,max(0,edge(x,y)/B));t=T*math.sqrt(max(0,1-(1-d)**2));V.append((x,wave(x)*.9+s*t,y+.16*math.sin((x/W+.5)*math.tau*.95+.35)));UV.append((x/W+.5,y/H+.5))
n=(nx+1)*(ny+1)
for s in(0,1):
  for j in range(ny):
    for i in range(nx):
      a=s*n+j*(nx+1)+i;q=(a,a+1,a+nx+2,a+nx+1);F.append(q if s==0 else q[::-1])
m=bpy.data.meshes.new('f');m.from_pydata(V,[],F);ul=m.uv_layers.new();ids=np.empty(len(m.loops),int);m.loops.foreach_get('vertex_index',ids);ul.data.foreach_set('uv',np.array(UV)[ids].ravel());m.polygons.foreach_set('use_smooth',[True]*len(m.polygons));o=bpy.data.objects.new('f',m);S.collection.objects.link(o)
w=o.modifiers.new('w','WELD');w.merge_threshold=.0005
M=bpy.data.materials.new('m');M.use_nodes=True;t=M.node_tree;p=t.nodes['Principled BSDF'];L=t.links.new;im=t.nodes.new('ShaderNodeTexImage');im.extension='EXTEND';p.inputs['Roughness'].default_value=.44;p.inputs['Specular IOR Level'].default_value=.38
g=t.nodes.new('ShaderNodeNewGeometry');s=t.nodes.new('ShaderNodeSeparateXYZ');L(g.outputs['Normal'],s.inputs[0]);q=t.nodes.new('ShaderNodeMapRange');q.inputs['From Min'].default_value=0;q.inputs['From Max'].default_value=-1;q.inputs['To Max'].default_value=.6;L(s.outputs['Z'],q.inputs['Value']);y=t.nodes.new('ShaderNodeMix');y.data_type='RGBA';y.inputs[7].default_value=lin('#8a5cf0');L(q.outputs[0],y.inputs[0]);L(im.outputs[0],y.inputs[6]);L(y.outputs[2],p.inputs['Base Color']);o.data.materials.append(M)
def area(loc,e,size,col):
  l=bpy.data.lights.new('a','AREA');l.energy=e;l.size=size;l.color=lin(col)[:3];a=bpy.data.objects.new('a',l);S.collection.objects.link(a);a.location=loc;a.rotation_euler=(-a.location).to_track_quat('-Z','Y').to_euler()
area((-4,-7,7),600,5,'#fff8f4');area((7,-4,3),170,5,'#ffd9ec');area((-1,-6,-6),130,6,'#b79cff')
wd=bpy.data.worlds.new('w');S.world=wd;wd.use_nodes=True;b=wd.node_tree.nodes['Background'];b.inputs[0].default_value=lin('#e6dcff');b.inputs[1].default_value=.6
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co;cam.type='ORTHO';cam.ortho_scale=3.4;co.location=(0,-12,1.2);co.rotation_euler=(-co.location).to_track_quat('-Z','Y').to_euler()
S.render.engine='CYCLES';S.cycles.samples=24;S.cycles.use_denoising=True;S.render.film_transparent=True;S.view_settings.view_transform='Standard';S.render.resolution_x=384;S.render.resolution_y=288;S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA';S.render.use_persistent_data=True
for k in keys:
  im.image=bpy.data.images.load(os.getcwd()+f'/t_{k}.png');S.render.filepath=os.getcwd()+f'/r_{k}.png';bpy.ops.render.render(write_still=True)
