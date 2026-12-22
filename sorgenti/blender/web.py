# prepara la stanza per il browser: blender -b -P web.py -- <cartella> <lato atlante> <campioni>
import sys,os
HERE=os.path.dirname(os.path.abspath(__file__)); __file__=os.path.join(HERE,'stanza.py')
exec(open(__file__,encoding='utf-8').read().split('# ---------- inquadrature')[0])
import numpy as np,json,time
from math import sqrt
OUT,RES,SPP=sys.argv[sys.argv.index('--')+1:][:3]; RES=int(RES); SPP=int(SPP); os.makedirs(OUT+'/tex',exist_ok=True); T0=time.time(); log=lambda *a:print('WEB',round(time.time()-T0),*a,flush=True)
bpy.context.view_layer.update()
def root(o):
    while o.parent: o=o.parent
    return o.name
base=lambda n:n.split('.')[0]
VERT={'potted_plant_01':.12,'potted_plant_02':.2,'tenda':.35,'ceramic_vase_01':1,'ceramic_vase_02':1,'potted_plant_04':.7,'mouse':.6,'tazza':1,'manico':1,'caffe':1}
BOOK={'decorative_book_set_01':.16,'book_encyclopedia_set_01':.12}
FURN={'modern_wooden_cabinet','fancy_picture_frame_01','mid_century_lounge_chair','modern_arm_chair_01','steel_frame_shelves_01','standing_picture_frame_01','coffee_table_round_01','modern_ceiling_lamp_01','monitor','tastiera','tappetino','scrivania','lampada','lavagna','SchoolDesk_01','SchoolChair_01','vintage_microscope','binder_notebook','barra quadro','led quadro'}
G={'stanza':[],'mobili':[],'libri':[],'vivi':[]}
for o in [o for o in S.objects if o.type in('MESH','CURVE')]:
    r=base(root(o)); g='vivi' if r in VERT else 'libri' if r in BOOK else 'mobili' if r in FURN else 'stanza'; k=VERT.get(r) or BOOK.get(r) or {'vintage_microscope':.3,'SchoolChair_01':.5,'SchoolDesk_01':.5,'binder_notebook':.35}.get(r) or 1
    if 'glass' in o.name and r.startswith('standing'): bpy.data.objects.remove(o); continue
    if k<1 and o.type=='MESH' and len(o.data.polygons)>400: d=o.modifiers.new('d','DECIMATE'); d.ratio=k
    for m in o.modifiers:
        if m.type=='BEVEL' and g=='stanza': m.segments=1
    G[g].append(o)
def inside(o,me):                                                             # toglie le facce che nessuno puo' vedere
    n=base(o.name); bm=bmesh.new(); bm.from_mesh(me); K=[]
    for f in bm.faces:
        c,q=f.calc_center_median(),f.normal
        ok={'pavimento':q.z>.9,'soffitto':q.z<-.9,'parete fondo':q.y<-.9,'parete destra':q.x<-.9,'parete dietro':q.y>.9,'parete sinistra':q.x>.9 or (abs(q.x)<.1 and W0-.01<=c.y<=W1+.01 and B0-.01<=c.z<=B1+.01),'trave':q.z<.9 and abs(q.x)<.9,'tappeto':q.z>-.5,'boiserie f':q.y<-.9,'boiserie d':q.x<-.9}.get(n,True)
        if not ok: K.append(f)
    bmesh.ops.delete(bm,geom=K,context='FACES')
    if n in('parete fondo','parete dietro','soffitto'):                             # niente bordi che escono dalla stanza
        for v in bm.verts: v.co.x=max(-X,min(X,v.co.x)); v.co.y=max(-D,min(0,v.co.y))
    bm.to_mesh(me); bm.free()
def join(g):
    dg=bpy.context.evaluated_depsgraph_get(); new=[]
    for o in G[g]:
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg); me.transform(o.matrix_world); 
        if o.matrix_world.determinant()<0: me.flip_normals()
        if g=='stanza': inside(o,me)
        if g!='libri':
            if not me.uv_layers: me.uv_layers.new(name='UVMap')
            me.uv_layers[0].name='UVMap'
            while len(me.uv_layers)>1: me.uv_layers.remove(me.uv_layers[-1])
        for a in [a.name for a in me.color_attributes]: me.color_attributes.remove(me.color_attributes[a])
        q=bpy.data.objects.new(g,me); new.append(q)
    for o in G[g]: bpy.data.objects.remove(o)
    for q in new: C.objects.link(q)
    bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in new]; bpy.context.view_layer.objects.active=new[0]; bpy.ops.object.join(); o=bpy.context.object; o.name=g
    for i in range(len(o.data.materials)):                                        # materiali doppi (.001) riuniti
        m=o.data.materials[i]; b=bpy.data.materials.get(base(m.name)); 
        if g!='libri' and b and b is not m: o.data.materials[i]=b
    if g!='libri': bpy.ops.object.material_slot_remove_unused()
    return o
O={g:join(g) for g in G}; log('triangoli',{g:sum(len(p.vertices)-2 for p in o.data.polygons) for g,o in O.items()})
def only(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
def unwrap(o):
    only(o); me=o.data
    if o.name=='libri':
        for n in('UVMap',): pass
    lm=me.uv_layers.new(name='lm',do_init=False); me.uv_layers.active=lm; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=R(66),island_margin=0,area_weight=0,correct_aspect=True,scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    from bpy_extras.mesh_utils import mesh_linked_uv_islands
    lay=me.uv_layers['lm']; uv=np.empty(len(me.loops)*2); lay.data.foreach_get('uv',uv); uv=uv.reshape(-1,2); IS=[]
    for fs in mesh_linked_uv_islands(me):
        li=np.concatenate([np.arange(me.polygons[f].loop_start,me.polygons[f].loop_start+me.polygons[f].loop_total) for f in fs]); q=uv[li]; c=q-q.mean(0); best=None
        for th in np.linspace(0,pi/2,31)[:-1]:                                    # rettangolo piu' piccolo
            r=c@np.array([[cos(th),-sin(th)],[sin(th),cos(th)]]); e=np.ptp(r,axis=0); 
            if best is None or e[0]*e[1]<best[0]-1e-12: best=(e[0]*e[1],r-r.min(0))
        r=best[1]; r=r if np.ptp(r[:,0])>=np.ptp(r[:,1]) else r[:,::-1]*[1,1]; A3=sum(me.polygons[f].area for f in fs); A2=0
        for f in fs: pl=me.polygons[f]; z=uv[pl.loop_start:pl.loop_start+pl.loop_total]; A2+=abs(np.dot(z[:,0],np.roll(z[:,1],1))-np.dot(z[:,1],np.roll(z[:,0],1)))/2
        ce=np.mean([me.polygons[f].center for f in fs],axis=0); nz=np.mean([me.polygons[f].normal.z for f in fs]); k=1
        if o.name=='stanza': k=.35 if ce[1]<-5.8 else .55 if ce[2]>2.95 else 1.25 if ce[2]<.02 else .3 if ce[0]<-3.62 else 1
        if o.name=='mobili': k=(2 if ce[0]>2.55 and -3.2<ce[1]<-1.5 and ce[2]>.55 else 1)*(.35 if nz<-.8 else 1)
        if o.name=='libri': k=.25 if ce[1]<-.5 or nz<-.8 else 1
        IS.append((li,r*k,sqrt(A3/max(A2,1e-14))))
    md=float(np.median([t[2] for t in IS])); IS=[(a_,b_*min(c_,md*1.5)) for a_,b_,c_ in IS]; log('piu lunga',max(np.ptp(t[1][:,0]) for t in IS))
    IS.sort(key=lambda t:-np.ptp(t[1][:,1])); W_=np.array([np.ptp(t[1][:,0]) for t in IS]); H_=np.array([np.ptp(t[1][:,1]) for t in IS]); PD=4
    def pack(px):
        w=np.maximum(W_*px,2)+PD; h=np.maximum(H_*px,2)+PD; x=y=PD/2; sh=0; P_=[]
        for a_,b_ in zip(w,h):
            if a_>RES-PD: return None
            if x+a_>RES-PD/2: x=PD/2; y+=sh; sh=0
            P_.append((x,y)); x+=a_; sh=max(sh,b_)
        return P_ if y+sh<=RES-PD/2 else None
    lo,hi=1,20000
    for _ in range(40): mi=(lo+hi)/2; lo,hi=(mi,hi) if pack(mi) else (lo,mi)
    for (li,r),(x,y),w_,h_ in zip(IS,pack(lo),W_,H_): uv[li]=((r*lo+[x+PD/2,y+PD/2])/RES)
    lay.data.foreach_set('uv',uv.ravel()); log(o.name,'isole',len(IS),'mm per texel',round(1000/lo,2))
for g in('stanza','mobili'): unwrap(O[g])
RES//=2; unwrap(O['libri']); RES*=2
if SPP==0: sys.exit(0)
K=S.cycles; S.render.engine='CYCLES'; K.device='CPU'; K.samples=SPP; K.use_adaptive_sampling=False; K.use_denoising=False; K.max_bounces=8; K.diffuse_bounces=5; K.caustics_reflective=K.caustics_refractive=False; K.sample_clamp_indirect=6; S.render.threads_mode='FIXED'; S.render.threads=14; S.render.use_persistent_data=True
LU=[o for o in S.objects if o.type=='LIGHT']; NAT={o.name for o in LU if o.data.type=='SUN' or (o.data.type=='AREA' and o.location.x<-X)}; BG=S.world.node_tree.nodes['Background'].inputs[1]; BG0=BG.default_value
EM=[(m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'],m.name) for m in bpy.data.materials if m.node_tree and 'Principled BSDF' in m.node_tree.nodes and (m.name=='luce led' or m.name.startswith('schermo'))]; EM=[(k,k.default_value) for k,_ in EM]
tb=bpy.data.materials['tela'].node_tree; tp_=tb.nodes['Principled BSDF']; tb.links.new(next(n for n in tb.nodes if n.bl_idname=='ShaderNodeTexImage').outputs[0],tp_.inputs['Emission Color']); tp_.inputs['Emission Strength'].default_value=0
def luci(k):                                                                  # n = giorno, l = lampade, v = lava del quadro, t = giorno + lampade
    for o in LU: o.hide_render=not((o.name in NAT and k in 'nt') or (o.name not in NAT and k in 'lt'))
    BG.default_value=BG0 if k in 'nt' else 0
    for e_,v_ in EM: e_.default_value=v_ if k in 'lt' else 0
    tp_.inputs['Emission Strength'].default_value=16 if k=='v' else 0
    K.samples={'n':SPP,'l':SPP,'v':max(4,SPP*2//3),'t':SPP}[k]
def bake(o,color,RES=RES,k='n'):
    luci(k); i=bpy.data.images.new('b_'+o.name+k,RES,RES,float_buffer=True,alpha=False); i.colorspace_settings.name='Non-Color'
    for m in o.data.materials: t=m.node_tree; n=t.nodes.new('ShaderNodeTexImage'); n.name='BAKE'; n.image=i; [setattr(x,'select',False) for x in t.nodes]; n.select=True; t.nodes.active=n
    only(o); bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'}|({'COLOR'} if color else set()),margin=3,margin_type='EXTEND',uv_layer='lm',use_clear=True)
    for m in o.data.materials: t=m.node_tree; t.nodes.remove(t.nodes['BAKE'])
    i.filepath_raw=f'{OUT}/{o.name}_{k}.exr'; i.file_format='OPEN_EXR'; i.save(); log('luce',o.name,k)
VR={}; vm=O['vivi'].data
for k in 'nlv':
    only(O['vivi']); a=vm.color_attributes.new('Luce_'+k,'FLOAT_COLOR','POINT'); vm.color_attributes.active_color=a; luci(k); K.samples=K.samples*2; bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},target='VERTEX_COLORS')
    a=vm.color_attributes['Luce_'+k]; v=np.empty(len(a.data)*4,dtype='f4'); a.data.foreach_get('color',v); v=v.reshape(-1,4); VR[k]=round(float(np.percentile(v[:,:3],99.7)),2)+.1; v[:,:3]=np.sqrt(np.clip(v[:,:3]/VR[k],0,1)); v[:,3]=1; a.data.foreach_set('color',v.ravel()); log('vertici',k,VR[k])
json.dump(VR,open(OUT+'/vertici.json','w'))
for k in 'nlv': bake(O['stanza'],False,k=k); bake(O['mobili'],False,k=k); bake(O['libri'],True,RES//2,k)
luci('t')
# denoise e salvataggio delle luci
sc=bpy.data.scenes.new('dn'); sc.use_nodes=True; nt=sc.node_tree; nt.nodes.clear(); I0=nt.nodes.new('CompositorNodeImage'); DN=nt.nodes.new('CompositorNodeDenoise'); CO=nt.nodes.new('CompositorNodeComposite'); nt.links.new(I0.outputs[0],DN.inputs[0]); nt.links.new(DN.outputs[0],CO.inputs[0]); sc.render.resolution_x=sc.render.resolution_y=RES; sc.render.image_settings.file_format='OPEN_EXR'; sc.view_settings.view_transform='Raw'; sc.camera=None
for g in[a_+'_'+b_ for a_ in('stanza','mobili','libri') for b_ in 'nlv']: 
    im=bpy.data.images.load(f'{OUT}/{g}.exr'); im.colorspace_settings.name='Non-Color'; RES=im.size[0]; sc.render.resolution_x=sc.render.resolution_y=RES; I0.image=im; sc.render.filepath=f'{OUT}/{g}_dn.exr'; bpy.ops.render.render(write_still=True,scene='dn'); d=bpy.data.images.load(f'{OUT}/{g}_dn.exr'); d.colorspace_settings.name='Non-Color'; p=np.empty(RES*RES*4,dtype='f4'); d.pixels.foreach_get(p); np.save(f'{OUT}/{g}.npy',p.reshape(RES,RES,4)[::-1,:,:3].astype('f4')); log('pulito',g)
# panorama per i riflessi
cd=bpy.data.cameras.new('p'); cam=bpy.data.objects.new('p',cd); C.objects.link(cam); S.camera=cam; cd.type='PANO'; cd.panorama_type='EQUIRECTANGULAR'; cam.location=(.2,-2.7,1.45); cam.rotation_euler=(pi/2,0,0); S.render.resolution_x,S.render.resolution_y=1024,512; K.samples=SPP*2; K.use_denoising=True; S.render.image_settings.file_format='OPEN_EXR'; S.view_settings.view_transform='Raw'; S.render.filepath=OUT+'/pano.exr'
for g in('vivi',): O[g].visible_camera=False
for o in S.objects:
    if o.type=='LIGHT': o.visible_camera=True                                       # le lampade si devono vedere nei riflessi
bpy.ops.render.render(write_still=True); d=bpy.data.images.load(OUT+'/pano.exr'); d.colorspace_settings.name='Non-Color'; p=np.empty(1024*512*4,dtype='f4'); d.pixels.foreach_get(p); np.save(OUT+'/pano.npy',p.reshape(512,1024,4)[::-1,:,:3]); log('panorama')
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/cotta.blend',compress=True); log('FINE')
