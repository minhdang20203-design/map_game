"""Blender 5.3 -b Riverside_M01_Bac_Nam_04.blend --python scripts/extract_meadow.py
Extract mesh data only. The source scene is never saved. Anime Meadow MIT,
Andrew DiZenzo. See vendor/LICENSE_Anime_Meadow.txt.
"""
import bpy, math, json, hashlib, base64
from pathlib import Path
from mathutils import Vector
import numpy as np
root=Path(__file__).resolve().parents[1]
B=bpy.data
assert Path(B.filepath).name=='Riverside_M01_Bac_Nam_04.blend'
def flat(items):
 return [round(float(c),5) for v in items for c in v]
def y_up(p):
 return (p.x,p.z,-p.y)
def timber(o):
 m=o.data
 m.calc_loop_triangles()
 return dict(p=flat(y_up(v.co) for v in m.vertices),uv=flat(v.uv for v in m.uv_layers.active.data),
   i=[i for t in m.loop_triangles for i in t.vertices],j=[j for t in m.loop_triangles for j in t.loops])
def crown(o,bush=False):
 m=o.data;light=m.attributes['Sun on mass'].data;uv=m.uv_layers.active.data
 sprays=[]
 for face in m.polygons:
  pts=[m.vertices[i].co for i in face.vertices]
  assert len(pts)==4
  center=sum(pts,Vector())/4
  x=pts[1]-pts[0];y=pts[3]-pts[0]
  q=uv[face.loop_start].uv
  sprays.append([*y_up(center),x.length,math.atan2(x.z,y.z),int(q.x>.49)+2*int(q.y>.49),light[face.index].value])
 assert len(sprays)>0
 obj=dict(id=o.name,s=flat(sprays))
 if not bush:obj.update(t=timber(B.objects[o.name[:-6]+'timber']))
 return obj
def rock(o):
 w=np.zeros((len(o.vertices),4),dtype='f')
 o.attributes['Weather'].data.foreach_get('color',w.ravel())
 assert all(len(p.vertices)==3 for p in o.polygons)
 return dict(id=o.name,p=flat(y_up(v.co) for v in o.vertices),
  w=np.round(w[:,:2].reshape(-1).astype(float),3).tolist(),i=[i for f in o.polygons for i in f.vertices])
def palette(name):
 mat=B.materials['P03 · '+name]
 r=next(n.color_ramp for n in mat.node_tree.nodes if n.type=='VALTORGB' and len(n.color_ramp.elements)==8)
 return [[round(e.position,4)]+[round(v,6) for v in e.color[:3]] for e in r.elements]
trees={}
inks={}
for k in ['Orchard oak','Hornbeam','Windswept','Aspen','Fir','Birch']:
 items=[o for o in B.objects if o.name.startswith(k+' · ') and o.name.endswith(' · sprays') and o.users_collection[0].name.startswith('14')]
 # Keep the distinct rotations of the original grove. The Sun on mass
 # attribute and branch anchors are both expressed in that orientation.
 trees[k]=[crown(o) for o in sorted(items,key=lambda o:o.name)]
 print('M01 tree variants',k,len(trees[k]))
 inks[k]=palette('Crown · '+k)
for k in ['Copper maple','Bank willow','Apple blossom']:inks[k]=palette(k)
hedges=[crown(o,True) for o in list(B.collections['15 · Meadow / hedges'].objects)[:16]]
rocks={o.name[9:]:rock(o) for o in B.meshes if o.name.startswith('Meadow · ')}
assert len(rocks)==18 and len(hedges)>=4
data=dict(sha256=hashlib.sha256(Path(B.filepath).read_bytes()).hexdigest(),trees=trees,palette=inks,hedges=hedges,rocks=rocks)
file=root/'assets_source'/'meadow04.json'
file.write_text(json.dumps(data,separators=(',',':')),encoding='utf8')
print('Meadow',file.stat().st_size, 'bytes,',len(rocks),'rocks',sum(len(a['s'])//7 for p in trees.values() for a in p),'leaf groups')

