# Shared Blender tools from M01 Pilot 02.
import bpy,sys,os,math,random,shutil,json,collections,warnings
from mathutils import Vector,Matrix
from math import sin,cos,pi,exp,sqrt,atan2
from pathlib import Path
warnings.filterwarnings("ignore",category=DeprecationWarning)
B=bpy.data; S=bpy.context.scene
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
D=Path(__file__).resolve().parents[1]
T=D/'textures'
rng=random.Random(8501); R=rng.random; U=rng.uniform; pick=rng.choice; tau=2*pi
def group(name):
 c=B.collections.new(name);S.collection.children.link(c);return c
def box(o):
 pts=[o.matrix_world@Vector(p) for p in o.bound_box]
 return tuple(Vector([fn(c) for c in zip(*pts)]) for fn in (min,max))
def center(o):
 a,b=box(o);return (a+b)*.5
def obj(name,data,coll):
 o=B.objects.new(name,data);coll.objects.link(o);return o
def use(o,mat):
 if o.data.materials.find(mat.name)<0: 
  for i,v in enumerate(o.data.materials):
   if v==mat:return i
  o.data.materials.append(mat)
 return o.data.materials.find(mat.name)
def tex(name):
 file=name+'.png'
 if file not in B.images:
  im=B.images.load(str(T/file))
  if name.startswith('AM_'):im.colorspace_settings.name='Non-Color'
  im.pack()
 return B.images[file]
def newmat(name):
 global nodes,links,output,pos
 mat=B.materials.new('P03 · '+name);mat.use_nodes=True
 nodes=mat.node_tree.nodes;links=mat.node_tree.links;nodes.clear();pos=0
 output=nodes.new('ShaderNodeOutputMaterial');output.location=(760,100)
 return mat
def node(typ,x,y=100):
 n=nodes.new('ShaderNode'+typ);n.location=(x,y);return n
def plug(n,i,val):
 if isinstance(val,bpy.types.NodeSocket):links.new(val,n.inputs[i])
 else:n.inputs[i].default_value=val
def mult(col,factor,x=-180,y=120,fac=1):
 n=node('MixRGB',x,y);n.blend_type='MULTIPLY';plug(n,0,fac);plug(n,1,col);plug(n,2,(*factor,1) if type(factor)==tuple else factor)
 return n.outputs[0]
def mathop(op,a,b,x,y):
 n=node('Math',x,y);n.operation=op;plug(n,0,a);plug(n,1,b);return n.outputs[0]
def vec(op,a,b,x,y):
 n=node('VectorMath',x,y);n.operation=op;plug(n,0,a);plug(n,1,b);return n.outputs[0]
def palette(f,colors,x,y,steps=False):
 n=node('ValToRGB',x,y);plug(n,0,f);r=n.color_ramp;r.interpolation='CONSTANT' if steps else 'LINEAR';r.elements.remove(r.elements[1])
 for i,(v,col) in enumerate(colors):
  e=r.elements.new(v) if i else r.elements[0];e.position=v;e.color=(*col,1)
 return n.outputs[0]
def surface(col,light,alpha=None,gloss=0,rough=.58):
 if light==1:
  sh=node('Emission',280,100);plug(sh,0,col)
 else:
  sh=node('BsdfPrincipled',240,140);plug(sh,'Base Color',col);plug(sh,'Roughness',rough);plug(sh,'Specular IOR Level',gloss)
  if light:
   plug(sh,'Emission Color',col);plug(sh,'Emission Strength',light)
  if alpha is not None:plug(sh,'Alpha',alpha)
 if light==1 and alpha is not None:
  mix=node('MixShader',520,100);plug(mix,0,alpha);plug(mix,1,node('BsdfTransparent',260,260).outputs[0]);plug(mix,2,sh.outputs[0]);sh=mix
 plug(output,0,sh.outputs[0])
# Mesh detail library and placement in V4 world coordinates
from mathutils.bvhtree import BVHTree
V=Vector;UP=V((0,0,1));down=-UP
class Batch:
 def __init__(self):
  self.v=[];self.f=[];self.m=[];self.uv=[]
 def face(self,pts,m,uv=None):
  k=len(self.v);self.v.extend(pts);self.f.append(tuple(range(k,k+len(pts))));self.m.append(m);self.uv.append(uv)
 def prism(self,low,top,m,side=None):
  k=len(self.v);n=len(low);self.v.extend(low);self.v.extend(top)
  self.f.extend([tuple(range(k,k+n))[::-1],tuple(range(k+n,k+2*n))]);self.m.extend([side or m,m]);self.uv.extend([None,None])
  for i in range(n):
   a=k+i;b=k+(i+1)%n
   self.f.append((a,b,b+n,a+n));self.m.append(side or m);self.uv.append(None)
 def block(self,at,size,m,side=None):
  x,y,z=at;u,v,w=[a*.5 for a in size]
  self.prism(*[[(x+u*i,y+v*j,z+k) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]] for k in [-w,w]],m,side)
 def pole(self,p,q,r,m,r2=None,n=7):
  p,q=V(p),V(q);axis=(q-p).normalized();ax=axis.orthogonal().normalized();ay=axis.cross(ax)
  circ=[cos(tau*i/n)*ax+sin(tau*i/n)*ay for i in range(n)]
  self.prism([p+r*u for u in circ],[q+(r2 if r2 is not None else r)*u for u in circ],m)
 def rock(self,p,sz,m,n=6,top=None):
  x,y,z=p;rx,ry,rz=sz
  coords=[(rx*cos((i+.32)*tau/n)*U(.82,1.1),ry*sin((i+.32)*tau/n)*U(.81,1.12)) for i in range(n)]
  b=U(.46,.84)
  self.prism([(x+u,y+v,z-rz*.48) for u,v in coords],[(x+u*b,y+v*b,z+rz*U(.55,1)) for u,v in coords],top or m,m)
 def card(self,p,right,up,mat,uv=None):
  p=V(p);r=V(right)*.5;u=V(up)
  self.face([p-r,p+r,p+r+u,p-r+u],mat,uv or [(0,0),(1,0),(1,1),(0,1)])
 def make(self,name,c,bevel=0):
  if not self.v:return
  mesh=B.meshes.new(name);mesh.from_pydata(self.v,[],self.f);mesh.update()
  o=obj(name,mesh,c)
  lut=dict.fromkeys(self.m)
  for i,m in enumerate(lut):mesh.materials.append(m);lut[m]=i
  mesh.polygons.foreach_set('material_index',[lut[m] for m in self.m])
  if not any(self.uv):uvbase(o)
  else:
   uv=mesh.uv_layers.new(name='Atlas')
   for p,coords in zip(mesh.polygons,self.uv):
    if coords:
     for li,t in zip(p.loop_indices,coords):uv.data[li].uv=t
  if bevel:
   m=o.modifiers.new('Carved bevel','BEVEL');m.width=bevel;m.segments=1;m.angle_limit=.43
  return o
def bvh(objects):
 vs=[];tri=[];names=[]
 for o in objects:
  k=len(vs);vs.extend(o.matrix_world@v.co for v in o.data.vertices)
  for p in o.data.loop_triangles:
   tri.append([k+j for j in p.vertices]);names.append((o.name,o.data.materials[p.material_index]))
 b=BVHTree.FromPolygons(vs,tri,all_triangles=True)
 def test(x,y):
  p,n,i,d=b.ray_cast((x,y,20),down,64)
  if p is None:return (-99,'',None)
  return (p.z,*names[i])
 return test
import struct,re,hashlib,numpy as np
AM=D.parents[1]/'external_gamedev_repos'/'anime-meadow'
def old(key):return B.materials['M01 · '+key]
timber=old('Chestnut')
def uvbase(o):
 uv=o.data.uv_layers.new()
 for p in o.data.polygons:
  for li,vi in zip(p.loop_indices,p.vertices):
   x,y,z=o.data.vertices[vi].co;uv.data[li].uv=(x*.7+y*.34,z*.62)
def smooth(t):
 t=max(0,min(1,t));return t*t*(3-2*t)
def lin(h):
 return tuple(((c/255+.055)/1.055)**2.4 for c in bytes.fromhex(h))
def dot(a,b,x,y): 
 n=node('VectorMath',x,y);n.operation='DOT_PRODUCT';plug(n,0,a);plug(n,1,b);return n.outputs[1]
def attr(name,x,y,out='Fac'):
 n=node('Attribute',x,y);n.attribute_name=name;return n.outputs[out]
def mix(f,a,b,x,y):
 n=node('MixRGB',x,y);plug(n,0,f);plug(n,1,a);plug(n,2,b);return n.outputs[0]
def add(a,b,x,y):return mathop('ADD',a,b,x,y)
def mul(a,b,x,y):return mathop('MULTIPLY',a,b,x,y)
def noise(v,scale,x,y,detail=2):
 q=node('TexNoise',x,y);plug(q,'Vector',v);plug(q,'Scale',scale);plug(q,'Detail',detail);plug(q,'Roughness',.55);return q.outputs[0]
def imageNode(name,v,x,y,box=False):
 n=node('TexImage',x,y);n.image=tex(name);n.interpolation='Closest';plug(n,0,v)
 if box:n.projection='BOX';n.projection_blend=.25
 return n
def snap(v,rate,x,y):
 a=vec('MULTIPLY',v,(rate,)*3,x,y)
 a=vec('FLOOR',a,(0.,)*3,x+180,y)
 return vec('MULTIPLY',a,(1/rate,)*3,x+360,y)
def parts(v,x,y):
 n=node('SeparateXYZ',x,y);plug(n,0,v);return n.outputs
def principled(c,em=.1,mask=None,normal=None):
 surface(c,em,mask,0)
 if normal is not None:plug(next(q for q in nodes if q.type=='BSDF_PRINCIPLED'),'Normal',normal)
def mute(o):
 o.hide_render=True;o.hide_set(True);o.hide_viewport=True
def values(me,name,data,domain='POINT'):
 att=me.attributes.new(name,'FLOAT',domain)
 att.data.foreach_set('value',np.asarray(data,dtype=np.float32))
def centered(o,pos=None):
 mid=V(pos) if pos!=None else center(o)
 o.data.transform(Matrix.Translation(-mid));o.location=mid
 return o
def remap(v,a,b):return max(0.,min(1.,(v-a)/(b-a)))
def show(x,y,z=0):return (abs(.707*(x-y)-1.3)<22.8 and abs(.354*(x+y)+.866*z-.6)<14.7) or (abs(x)<22 and abs(.5*y+.866*z-1.3)<14.7)
def subfile(k):
 p=D/'source'/(k+'.py')
 exec(compile(p.read_text(encoding="utf-8"),str(p),'exec'),globals())

def p3(key):return B.materials['P03 · '+key]
timber,plank,stone,cap,cobb,meadow,slate,tile,plaster,earth,crag,moss,red,honey,crystal,pumpkin,leaf,petal,brass,iron,blue,foam=[old(x) for x in ('Chestnut','Honey oak','Rough limestone','Sandstone coping','Warm cobbles','May grass','Cornflower slate','Vermilion tile','Plaster','Soil','Broken crag','Cliff turf','Lacquer','Lit windows','Crystal','Squash','Lilypad','Waterlily','Brass','Forged metal','River · jade','Spray · pearl')]
highrock,midrock,wetrock,turf,stems=[p3(x) for x in ('Cliff · silver strata','Stone · lichens','Stone · water line','Grassland · brush','Bentgrass · sun and shade')]
tomat={'Grass_Meadow':meadow,'Water_Brook':blue,'Waterfall':foam,'Stone_Ashlar':stone,'Cobble_Neutral':cobb,'Roof_BlueSlate':slate,'Roof_Terracotta':tile,'Wood_Timber':timber,'Door_Carmine':red,'Emissive_Cyan':crystal,'Soil_Garden':earth,'Emissive_Warm':honey,'Plaster_Cream':plaster}
def uvbase(o):
 mesh=o.data
 uv=mesh.uv_layers.new(name='Riverside · local tiling',do_init=False)
 vs=[o.matrix_world@v.co for v in mesh.vertices]
 mats=list(mesh.materials)
 for p in mesh.polygons:
  m=mats[p.material_index]
  n=(o.matrix_world.to_3x3()@p.normal).normalized()
  x,y,z=n; ax,ay,az=abs(x),abs(y),abs(z)
  a,b=((0,1) if az>max(ax,ay) else (1,2) if ax>ay else (0,2))
  wx,wy={timber:(1.14,2.2),plank:(1.22,2.4),stone:(3.36,2.71),cap:(1.58,1.58),meadow:(7.5,7.5),cobb:(6.9,6.9),highrock:(2.65,2.65),crag:(2.65,2.65),ochre:(7,7),moss:(2.5,2.5)}.get(m,(3.8,3.8))
  if m in (tile,slate):
   a,b=(1,0) if ax>ay else (0,1)
   wx=3.28;wy=2.04
  elif m in (plank,timber):
   v=[vs[i] for i in p.vertices]
   if max(t[a] for t in v)-min(t[a] for t in v)>max(t[b] for t in v)-min(t[b] for t in v):a,b=b,a
  for li,vi in zip(p.loop_indices,p.vertices):
   v=vs[vi];s,t=v[a]/wx,v[b]/wy
   if m in (tile,slate):
    t=(v.z/wy if min(.99,max(ax,ay))>.14 else v[b]/wx)
   uv.data[li].uv=(s,t)

SUN=V((-.60,-.38,.70)).normalized()
def project(p):
 x,y,z=p
 return 480+7.542472*(x-y-1.8),270-3.771236*(x+y-.2)-9.237604*(z-.7)
def core(p):
 u,v=project(p)
 return abs(u-480)<216 and abs(v-270)<123
def start():
 S.frame_set(1)
 bpy.context.preferences.filepaths.save_version=0
 bpy.context.view_layer.update()
def save(path):
 bpy.context.view_layer.update()
 bpy.ops.wm.save_as_mainfile(filepath=str(D/path),compress=True,relative_remap=False)
def stamp(label):
 print('RIVERSIDE',label,flush=True)

ochre=B.materials.get("P03 · Cart tracks")
