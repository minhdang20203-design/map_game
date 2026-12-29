"""Run with Blender in background, factory startup. Rebuild editable static scene from the exported GLB."""
from pathlib import Path
from math import radians, sin, cos
import json
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
if not bpy.app.background:
    raise RuntimeError("Use a separate Blender background process")
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = 'Bạch Ngọc Kinh R9'
bpy.ops.import_scene.gltf(filepath=str(ROOT/'BachNgocKinh_R9.glb'))
roots = [o for o in scene.objects if not o.parent]
assert len(roots) == 14, [o.name for o in roots]
def collection(name):
    col=bpy.data.collections.new(name)
    scene.collection.children.link(col)
    return col
for parent in roots:
    col = collection(parent.name)
    for obj in [parent,*parent.children_recursive]:
        for prev in list(obj.users_collection):
            prev.objects.unlink(obj)
        col.objects.link(obj)
for m in bpy.data.materials:
    if not m.node_tree:continue
    for node in m.node_tree.nodes:
        if node.type == 'TEX_IMAGE':node.interpolation='Closest'
rig = collection('15. Studio')
world = bpy.data.worlds.new('Warm sky')
world.color=(0.25,0.28,0.34)
scene.world=world
sun = bpy.data.lights.new('Morning','SUN')
sun.energy=3.25
sun.angle=radians(7)
sun.color=(1.0,0.79,0.48)
key=bpy.data.objects.new('Morning',sun)
rig.objects.link(key)
key.location=(-34,-20,39)
key.rotation_euler=(-key.location).to_track_quat('-Z','Y').to_euler()
report=json.loads((ROOT/'proof'/'checks.json').read_text(encoding='utf8'))
for i,(x,y,z,power) in enumerate(report['fixtures'],1):
    lamp=bpy.data.lights.new('Amber %02d'%i,'POINT')
    lamp.energy=power*12.566*.06
    lamp.color=(1,.418,.072)
    lamp.shadow_soft_size=.20
    lamp.use_custom_distance=True
    lamp.cutoff_distance=7.5
    obj=bpy.data.objects.new(lamp.name,lamp)
    obj.location=(x,-z,y)
    rig.objects.link(obj)
layout=json.loads((ROOT/'src'/'world.json').read_text(encoding='utf8'))
scene.render.resolution_x=1280
scene.render.resolution_y=720
scene.render.resolution_percentage=100
scene.view_settings.view_transform='Standard'
for i in range(len(layout['spots'])):
    place,x,z,y=layout['spots'][i]
    v=layout['camera'].copy()
    for cue in layout['camera']['cues']:
        if cue['spot']==place:v.update(cue)
    yaw=.068
    pitch=radians(v['pitch'])
    target=Vector((x,-z,y+v['lift']))
    data=bpy.data.cameras.new(place)
    data.sensor_fit='VERTICAL'
    data.angle_y=radians(v['fov'])
    cam=bpy.data.objects.new('View %02d • '%i+place,data)
    rig.objects.link(cam)
    cam.location=target+v['distance']*Vector((sin(yaw)*cos(pitch),-cos(yaw)*cos(pitch),sin(pitch)))
    cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
    if i==0:scene.camera=cam
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.region_3d.view_perspective='CAMERA'
            space.overlay.show_overlays=False
            space.shading.type='SOLID'
            space.shading.color_type='TEXTURE'
            space.shading.light='STUDIO'
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.file.pack_all()
bpy.context.preferences.filepaths.save_version=0
bpy.context.preferences.filepaths.file_preview_type='NONE'
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'BachNgocKinh_R9.blend'),compress=True)
print('STUDIO',len(roots),'layers',len(bpy.data.meshes),'meshes',len(bpy.data.images),'images')
