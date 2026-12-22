import bpy,sys,json,os
D=sys.argv[-1]; O=D+'/png'; os.makedirs(O,exist_ok=True); s=set()
for m in json.load(open(D+'/materiali.json')).values(): s|={m[c] for c in('rough','metal','nor') if m[c] and m[c].endswith('.exr')}
bpy.context.scene.view_settings.view_transform='Raw'; bpy.context.scene.render.image_settings.file_format='PNG'
for f in s:
    q=O+'/'+os.path.basename(f)[:-4]+'.png'
    if os.path.exists(q): continue
    i=bpy.data.images.load(f); i.colorspace_settings.name='Non-Color'; i.scale(1024,1024); n=bpy.data.images.new('x',1024,1024); n.colorspace_settings.name='Non-Color'; import numpy as np; p=np.empty(1024*1024*4,dtype='f4'); i.pixels.foreach_get(p); n.pixels.foreach_set(p); n.filepath_raw=q; n.file_format='PNG'; n.save()
print('EXR',len(s))
