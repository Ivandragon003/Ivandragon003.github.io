# geometria GLB + elenco materiali: blender -b cotta.blend -P esporta.py -- <cartella>
import bpy,sys,json,os,numpy as np
from math import cos,sin,pi
from mathutils import Matrix
OUT=sys.argv[sys.argv.index('--')+1]; M={}
def up(s):
    if not s.is_linked: return None
    st=[s.links[0].from_node]; seen=set()
    while st:
        n=st.pop(0)
        if n in seen: continue
        seen.add(n)
        if n.bl_idname=='ShaderNodeTexImage' and n.image: return os.path.normpath(bpy.path.abspath(n.image.filepath,library=n.image.library))
        st+=[l.from_node for i in n.inputs for l in i.links]
for g in('stanza','mobili','vivi'):
    o=bpy.data.objects[g]; me=o.data; uv=me.uv_layers['UVMap']; a=np.empty(len(me.loops)*2); uv.data.foreach_get('uv',a); a=a.reshape(-1,2); mi=np.empty(len(me.polygons),int); me.polygons.foreach_get('material_index',mi); lt=np.empty(len(me.polygons),int); me.polygons.foreach_get('loop_total',lt); lm=np.repeat(mi,lt)
    for k,m in enumerate(me.materials):
        t=m.node_tree; b=next(n for n in t.nodes if n.bl_idname=='ShaderNodeBsdfPrincipled'); I=b.inputs; d=dict(diff=up(I['Base Color']),rough=up(I['Roughness']),metal=up(I['Metallic']),nor=up(I['Normal']),alpha=up(I['Alpha']),emis=up(I['Emission Color']),color=list(I['Base Color'].default_value)[:3],r=I['Roughness'].default_value,m=I['Metallic'].default_value,coat=I['Coat Weight'].default_value,spec=I['Specular IOR Level'].default_value,tri=int((lt[mi==k]-2).sum()),gruppo=g)
        mx=[n for n in t.nodes if n.bl_idname=='ShaderNodeMix']; 
        if mx: d['tinta']=list(mx[0].inputs[7].default_value)[:3]; d['quanto']=mx[0].inputs[0].default_value
        mt=[n for n in t.nodes if n.bl_idname=='ShaderNodeMath']; 
        if mt: d['rk']=mt[0].inputs[1].default_value
        mp=[n for n in t.nodes if n.bl_idname=='ShaderNodeMapping']
        if mp:
            s=mp[0].inputs['Scale'].default_value; r=mp[0].inputs['Rotation'].default_value[2]; q=lm==k; p=a[q]*[s[0],s[1]]; a[q]=np.stack([p[:,0]*cos(r)-p[:,1]*sin(r),p[:,0]*sin(r)+p[:,1]*cos(r)],-1)
        for c in('diff','rough','metal','nor','alpha','emis'):
            if d[c]: print('TEX',m.name,c,os.path.basename(d[c]),os.path.exists(d[c]))
        M[m.name]=d
        n=bpy.data.materials.new('w'); n.name='w_'+m.name; me.materials[k]=n
    uv.data.foreach_set('uv',a.ravel())
o=bpy.data.objects['libri']; [o.data.uv_layers.remove(o.data.uv_layers[n]) for n in [u.name for u in o.data.uv_layers if u.name!='lm']]; n=bpy.data.materials.new('w_libri'); o.data.materials.clear(); o.data.materials.append(n)
for p in o.data.polygons: p.material_index=0
ca=bpy.data.objects['vivi'].data.color_attributes; ca.active_color_index=0; ca.render_color_index=0; print('ATTR',[c.name for c in ca])
bpy.ops.object.select_all(action='DESELECT')
for g in('stanza','mobili','libri','vivi'): bpy.data.objects[g].select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT+'/grezza.glb',export_format='GLB',use_selection=True,export_yup=True,export_materials='EXPORT',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_tangents=False,export_animations=False,export_attributes=False)
json.dump(M,open(OUT+'/materiali.json','w'),indent=1); print('OK',os.path.getsize(OUT+'/grezza.glb')//1024,'kB')
