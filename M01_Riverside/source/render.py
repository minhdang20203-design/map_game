from pathlib import Path
import time
exec((Path(__file__).parent/'shared.py').read_text(encoding='utf8'))
start()
subfile('views')
# Virtual detail crops for QA only. No cameras get added to the saved files.
if any(int(j)>=30 for j in args[2].split(',')):cameras()
pr=bpy.context.preferences.addons['cycles'].preferences
pr.compute_device_type='OPTIX';pr.refresh_devices()
for dev in pr.devices:dev.use=dev.type=='OPTIX'
S.cycles.device='GPU' if any(dev.use for dev in pr.devices) else 'CPU'
S.render.use_persistent_data=True
S.render.image_settings.file_format='PNG'
S.render.image_settings.color_mode='RGB'
S.render.image_settings.color_depth='8'
S.cycles.samples=int(args[0]);S.render.resolution_percentage=int(args[1])
S.cycles.use_denoising=False
S.cycles.use_adaptive_sampling=True;S.cycles.adaptive_threshold=.026
S.cycles.adaptive_min_samples=min(48,S.cycles.samples)
S.render.use_border=False;S.render.use_crop_to_border=False
cam=obj("Temporary · render pass",S.camera.data.copy(),S.collection)
S.camera=cam
for j in args[2].split(','):
 name,label,x,y,w,nx,ny=views[int(j)]
 S.render.resolution_x=nx;S.render.resolution_y=ny
 target=B.objects[name]
 cam.location=target.location;cam.rotation_euler=target.rotation_euler;cam.data.ortho_scale=w
 bpy.context.view_layer.update()
 S.render.filepath=str(D/args[3]/(name+'.png'))
 t=time.time();bpy.ops.render.render(write_still=True)
 stamp((name,round(time.time()-t,2)))
