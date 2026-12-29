"""Inspect the exported GLB in Blender's Python. Run after studio.py."""
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from struct import iter_unpack
from statistics import median
import json

ROOT = Path(__file__).resolve().parent.parent
raw = (ROOT / "BachNgocKinh_R9.glb").read_bytes()
n = int.from_bytes(raw[12:16], 'little')
doc = json.loads(raw[20:20+n])
buffer = memoryview(raw)[28+n:]

def attribute(ix):
    a = doc["accessors"][ix]
    v = doc["bufferViews"][a["bufferView"]]
    addr = v.get("byteOffset", 0) + a.get("byteOffset", 0)
    fmt = {5126:"f",5125:"I",5123:"H"}[a["componentType"]]
    dim = {"SCALAR":1,"VEC2":2,"VEC3":3}[a["type"]]
    return list(iter_unpack("<" + fmt*dim, buffer[addr:addr+v["byteLength"]]))

def points(p):
    return [Vector(xyz) for xyz in attribute(p["attributes"]["POSITION"])]

# R9 batches geometry into layer coordinates before export. Project the
# lowest opaque texel of each fern cell onto the matching support mesh.
roots, surfaces, density = [], [], []
seen = {}
for mesh in doc["meshes"]:
    p = mesh["primitives"][0]
    name = mesh["name"]
    material = doc["materials"][p["material"]]
    key = material["name"]
    if key == "S_Decal_Fernlet":
        P = points(p)
        tex = attribute(p["attributes"]["TEXCOORD_0"])
        for i in range(0,len(P),4):
            # Indices are remapped on batching. Recover the original cell
            # corners by UV so the count also covers flipped planes.
            corners = sorted(zip(tex[i:i+4],P[i:i+4]),key=lambda item:item[0][::-1])
            a,b,c,d = [pair[1] for pair in corners]
            root = a + (b-a)*(16.5/32) + (c-a)*(29.5/32)
            roots.append((name,root))
    elif key in ("Bedrock dry","Split shale","Moss crown","Wet basalt") or (
          " Steps /" in name and key not in ("brass","S_Decal_Lichen")):
        if "gorge /" in name or "Far peaks /" in name:continue
        P = points(p)
        inds = [a for a, in attribute(p["indices"])]
        surfaces.append(BVHTree.FromPolygons(P, [inds[i:i+3] for i in range(0,len(inds),3)], all_triangles=True))
    elif key.startswith("S_Puff_") and name.startswith(("goldBirch ","oak ","autumnMaple ","alpinePine ")):
        P = points(p)
        uv = attribute(p["attributes"]["TEXCOORD_0"])
        for i in range(0,len(P),4):
            left,right = [v for t,v in zip(uv[i:i+4],P[i:i+4]) if t[1]<.5]
            density.append(64/(right-left).length)

errors = []
for name,root in roots:
    gap = min(surface.find_nearest(root)[3] for surface in surfaces)
    errors.append(gap)
    if gap > .011:
        print("GAP",name,list(root),gap)
    seen[name] = seen.get(name,0)+1
report = json.loads((ROOT/"proof"/"checks.json").read_text(encoding="utf8"))
result = dict(ferns=len(roots),groups=seen,maxDistanceMetres=round(max(errors),6),
              gapsOver11mm=sum(gap>.011 for gap in errors),
              nearPuffs=len(density),minPixelsPerMetre=round(min(density),3),
              medianPixelsPerMetre=round(median(density),3))
print("DETAILS",result)
(ROOT/"proof"/"details.json").write_text(json.dumps(result,indent=2),encoding="utf8")
assert len(roots) == report["masonry"]["fernAnchors"]
assert min(density)>=47.98
assert max(errors)<.011
