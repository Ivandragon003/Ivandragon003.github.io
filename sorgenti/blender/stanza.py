# THE ERUPTION - Fase 1. blender -b -P stanza.py -- <cartella> <larghezza> <campioni> <A,B,...>
import bpy,bmesh,json,os,sys,math,random
from math import radians as R,pi,sin,cos
from mathutils import Vector,Matrix
H=os.path.dirname(os.path.abspath(__file__)); I=json.load(open(H+'/indice.json')); P=lambda f:os.path.join(H,f); random.seed(3)
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=S.collection
def img(f,data=False):
    i=bpy.data.images.load(P(f),check_existing=True)
    if data: i.colorspace_settings.name='Non-Color'
    return i
def hexc(h): h=h.lstrip('#'); g=lambda c:c/12.92 if c<=.04045 else((c+.055)/1.055)**2.4; return tuple(g(int(h[i:i+2],16)/255) for i in(0,2,4))+(1,)
def mat(name,color='#888888',rough=.5,metal=0,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=hexc(color); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
def pbr(name,tex,scale,tint=None,amt=1,rough=1,bump=1,rot=0,coat=0):      # materiale da texture fotografiche, coordinate in metri
    m=mat(name); t=m.node_tree; b=t.nodes['Principled BSDF']; N=lambda k:t.nodes.new('ShaderNode'+k); L=t.links.new; tc=N('TexCoord'); mp=N('Mapping'); mp.inputs['Scale'].default_value=(1/scale,)*3; mp.inputs['Rotation'].default_value[2]=rot; L(tc.outputs['UV'],mp.inputs[0])
    def T(k,d=True): n=N('TexImage'); n.image=img(I[f'{tex}/{k}'],d); L(mp.outputs[0],n.inputs[0]); return n.outputs[0]
    c=T('Diffuse',False)
    if tint: x=N('Mix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=amt; x.inputs[7].default_value=hexc(tint); h=N('HueSaturation'); h.inputs['Saturation'].default_value=.25; h.inputs['Value'].default_value=1.5; L(c,h.inputs['Color']); L(h.outputs[0],x.inputs[6]); c=x.outputs[2]
    L(c,b.inputs['Base Color']); r=N('Math'); r.operation='MULTIPLY'; r.inputs[1].default_value=rough; L(T('Rough'),r.inputs[0]); L(r.outputs[0],b.inputs['Roughness']); n=N('NormalMap'); n.inputs[0].default_value=bump; L(T('nor_gl'),n.inputs[1]); L(n.outputs[0],b.inputs['Normal']); b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.15; return m
def add(name,me,m=None,loc=(0,0,0),rot=(0,0,0),bevel=0,seg=3,smooth=None,parent=None):
    o=bpy.data.objects.new(name,me); C.objects.link(o); o.location=loc; o.rotation_euler=rot; o.parent=parent
    if m: me.materials.append(m)
    if bevel: q=o.modifiers.new('b','BEVEL'); q.width=bevel; q.segments=seg; q.limit_method='ANGLE'; q.angle_limit=R(35)
    if smooth: me.set_sharp_from_angle(angle=R(smooth))
    return o
def box(name,x0,x1,y0,y1,z0,z1,m,bevel=.003,parent=None):                  # parallelepipedo con UV in metri
    v=[(x,y,z) for z in(z0,z1) for y in(y0,y1) for x in(x0,x1)]; me=bpy.data.meshes.new(name); me.from_pydata(v,[],[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]); uv=me.uv_layers.new(name='uv')
    for p in me.polygons:
        n=p.normal; a,b=((1,2) if abs(n.x)>.5 else (0,2) if abs(n.y)>.5 else (0,1))
        if abs(n.z)>.5 and (y1-y0)>(x1-x0)*2 and 'pav' not in name: a,b=1,0
        for l in p.loop_indices: c=me.vertices[me.loops[l].vertex_index].co; uv.data[l].uv=(c[a],c[b])
    return add(name,me,m,bevel=bevel,parent=parent)
def sweep(name,prof,path,m,closed=False,smooth=30):                        # profilo (fuori, su) lungo un percorso in pianta
    n=len(path); v=[];f=[]; k=len(prof)
    for i,p in enumerate(path):
        p=Vector(p); a=Vector(path[i-1]) if(i or closed) else None; b=Vector(path[(i+1)%n]) if(i<n-1 or closed) else None; d1=(p-a).normalized() if a else None; d2=(b-p).normalized() if b else None; q=lambda d:Vector((-d.y,d.x)); n1=q(d1) if d1 else q(d2); n2=q(d2) if d2 else n1; mt=(n1+n2).normalized(); mt/=max(.3,mt.dot(n1)); v+=[(p.x+mt.x*o,p.y+mt.y*o,z) for o,z in prof]
    for i in range(n if closed else n-1):
        for j in range(k-1): a,b=i*k+j,((i+1)%n)*k+j; f.append((a,b,b+1,a+1))
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.update(); return add(name,me,m,smooth=smooth)
def put(name,x,y,z,rot=0,size=None,axis=2,pick=None,tilt=(0,0)):           # inserisce un modello Poly Haven gia' "congelato": centro in pianta x,y e base a z
    with bpy.data.libraries.load(P(I[name])) as(a,b): b.objects=a.objects
    al=[o for o in b.objects if o]; [C.objects.link(o) for o in al]; bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); fz=[]
    for o in al:
        if o.type!='MESH' or o.name.startswith(('wdg','Sphere_stash')) or not len(o.data.polygons) or (pick and not pick(o)): continue
        ev=o.evaluated_get(dg); fz.append((o.name,bpy.data.meshes.new_from_object(ev,preserve_all_data_layers=True,depsgraph=dg),ev.matrix_world.copy()))
    [bpy.data.objects.remove(o) for o in al]; q=[M@v.co for _,me,M in fz for v in me.vertices]; lo=[min(p[i] for p in q) for i in range(3)]; hi=[max(p[i] for p in q) for i in range(3)]; c=Vector(((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2])); k=size/(hi[axis]-lo[axis]) if size else 1; e=bpy.data.objects.new(name,None); C.objects.link(e)
    for n_,me,M in fz: o=bpy.data.objects.new(n_,me); C.objects.link(o); o.parent=e; o.matrix_local=Matrix.Translation(-c)@M
    e.location=(x,y,z); e.rotation_euler=(tilt[0],tilt[1],rot); e.scale=(k,)*3; e['dim']=[(hi[i]-lo[i])*k for i in range(3)]; bpy.context.view_layer.update(); return e
def light(kind,loc,power,color,size=.2,target=None,sy=None,spread=None):
    l=bpy.data.lights.new('luce',kind); l.energy=power; l.color=hexc(color)[:3]
    if kind=='AREA': l.size=size; l.shape='RECTANGLE' if sy else 'DISK'; l.size_y=sy or size; l.spread=spread or pi
    else: l.shadow_soft_size=size
    o=bpy.data.objects.new('luce',l); C.objects.link(o); o.location=loc
    if target: o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    o.visible_camera=False; return o
# ---------- involucro: 7,2 x 6 m, altezza 3,3 ----------
X,D,Z=3.6,6.0,3.0; WALL=mat('parete','#d5d1c7',.75); CEIL=mat('soffitto','#e6e1d7',.85); FLOOR=pbr('parquet','laminate_floor_02',2.2,None,1,.85,.7,0,.08); OAK=pbr('rovere','oak_veneer_05',1.2,None,1,.8,.6); LINEN=pbr('tenda','rough_linen',.5,'#d9d2c4',.8,1,.8); RUG2=pbr('tappeto','poly_wool_herringbone',.8,'#d6cdbd',.8,1,2.5); WHITE=mat('battiscopa','#cfc9be',.45); NERO=mat('metallo nero','#17181a',.38); LED=mat('luce led','#ffe2bd'); LED.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=hexc('#ffd3a0'); LED.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=7
box('pavimento',-X,X,-D,0,-.1,0,FLOOR,0); box('parete fondo',-X-.2,X+.2,0,.2,0,Z,WALL,0); box('parete destra',X,X+.2,-D,0,0,Z,WALL,0); box('parete dietro',-X-.2,X+.2,-D-.2,-D,0,Z,WALL,0); box('soffitto',-X-.2,X+.2,-D-.2,.2,Z,Z+.1,CEIL,0)
W0,W1,B0,B1=-4.1,-1.9,.12,2.72
for a in((-D,W0,0,Z),(W1,0,0,Z),(W0,W1,0,B0),(W0,W1,B1,Z)): box('parete sinistra',-X-.3,-X,a[0],a[1],a[2],a[3],WALL,0)
for a in((-X,X,-.014,0),(-X,X,-D,-D+.014)): box('zoccolo',*a,0,.075,WHITE,.002)
box('zoccolo',X-.014,X,-D,0,0,.075,WHITE,.002); box('zoccolo',-X,-X+.014,-D,W0,0,.075,WHITE,.002); box('zoccolo',-X,-X+.014,W1,0,0,.075,WHITE,.002)
# finestra
for a in((W0,W0+.05,B0,B1),(W1-.05,W1,B0,B1),(W0,W1,B0,B0+.05),(W0,W1,B1-.05,B1),((W0+W1)/2-.035,(W0+W1)/2+.035,B0,B1)): box('telaio',-X-.17,-X-.11,*a,NERO,.004)
box('davanzale',-X-.3,-X+.02,W0,W1,B0-.03,B0,WHITE,.004)
def curtain(y0,y1,seed):
    nu,nv=170,44; v=[];f=[]; rr=random.Random(seed); ph=[rr.random()*6 for _ in range(4)]
    for j in range(nv+1):
        t=j/nv; z=.02+(2.9-.02)*(1-t)
        for i in range(nu+1): u=i/nu; w=.045*(.55+.45*t); d=w*sin(u*2*pi*8+ph[0]+.5*sin(t*3+u*9))+.016*sin(u*2*pi*19+ph[1]+t*2); v.append((-X+.16+d,y0+(y1-y0)*(u+(.012*sin(u*50+ph[2]))),z))
    f=[(j*(nu+1)+i,j*(nu+1)+i+1,(j+1)*(nu+1)+i+1,(j+1)*(nu+1)+i) for j in range(nv) for i in range(nu)]; me=bpy.data.meshes.new('tenda'); me.from_pydata(v,[],f); uv=me.uv_layers.new(name='uv')
    for l in me.loops: q=l.vertex_index; uv.data[l.index].uv=((q%(nu+1))/nu*1.6,(q//(nu+1))/nv*3)
    me.shade_smooth(); o=add('tenda',me,LINEN); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=.004
curtain(W0-.5,W0+.12,1); curtain(W1-.12,W1+.5,2)
def rod(a,b,r,m,n=24): a,b=Vector(a),Vector(b); me=bpy.data.meshes.new('asta'); q=bmesh.new(); bmesh.ops.create_cone(q,cap_ends=True,segments=n,radius1=r,radius2=r,depth=(b-a).length); q.to_mesh(me); q.free(); o=add('asta',me,m,(a+b)/2,smooth=40); o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler(); return o
box('binario',-X+.13,-X+.19,W0-.6,W1+.6,2.9,2.93,NERO,.003)
# ---------- quadro ----------
QX=-.55; fr=put('fancy_picture_frame_01',QX,-.05,1.06,0,2.15,0); tl=next(o for o in fr.children if 'canvas' in o.name); PT=mat('tela',rough=.62,Specular_IOR_Level=.22); tt=PT.node_tree; ti=tt.nodes.new('ShaderNodeTexImage'); ti.image=img('t/vesuvio.jpg'); tt.links.new(ti.outputs[0],tt.nodes['Principled BSDF'].inputs['Base Color']); nz=tt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=420; bp=tt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.12; bp.inputs['Distance'].default_value=.002; tt.links.new(nz.outputs[0],bp.inputs['Height']); tt.links.new(bp.outputs[0],tt.nodes['Principled BSDF'].inputs['Normal']); tl.data.materials.clear(); tl.data.materials.append(PT); vs=[v.co for v in tl.data.vertices]; a0,a1=min(v.x for v in vs),max(v.x for v in vs); b0,b1=min(v.z for v in vs),max(v.z for v in vs); ul=tl.data.uv_layers[0]
for l in tl.data.loops: v=tl.data.vertices[l.vertex_index].co; ul.data[l.index].uv=((v.x-a0)/(a1-a0)*.98+.01,(v.z-b0)/(b1-b0)*.98+.01)
# ---------- zona salotto ----------
cab=put('modern_wooden_cabinet',QX,-.3,0,0,2.0,0); cz=cab['dim'][2]; put('ceramic_vase_01',QX+.72,-.28,cz,R(30),.36); put('ceramic_vase_02',QX+.48,-.26,cz,0,.2)
put('mid_century_lounge_chair',-2.35,-2.0,.012,R(38)); put('potted_plant_02',-3.05,-.6,0,R(30),.95); put('coffee_table_round_01',-.75,-2.6,.014,R(20),.92,0)
tp=box('tappeto',-2.2,.95,-3.7,-1.5,0,.014,RUG2,.005); put('modern_ceiling_lamp_01',-2.35,-1.15,Z-1.02,0,1.02)
# lama di luce sopra il quadro
box('barra quadro',QX-.55,QX+.55,-.2,-.17,2.78,2.8,NERO,.003); box('led quadro',QX-.54,QX+.54,-.197,-.173,2.776,2.781,LED,0); [box('barra quadro',QX+k-.008,QX+k+.008,-.19,0,2.8,2.812,NERO,.002) for k in(-.35,.35)]
# ---------- scrivania informatica, contro la parete destra ----------
DX=X-.42; dz=.74; dsk=bpy.data.objects.new('scrivania',None); C.objects.link(dsk); box('piano',X-.8,X-.03,-3.2,-1.5,dz-.032,dz,OAK,.003,dsk)
for y in(-3.1,-1.6): [box('gamba',x-.02,x+.02,y-.02,y+.02,0,dz-.032,NERO,.002,dsk) for x in(X-.74,X-.09)]; box('traversa',X-.74,X-.09,y-.02,y+.02,dz-.072,dz-.032,NERO,.002,dsk); box('traversa',X-.74,X-.09,y-.02,y+.02,0,.02,NERO,.002,dsk)
put('modern_arm_chair_01',X-1.75,-1.6,0,R(-60)); BLK=mat('plastica nera','#15161a',.42); ALU=mat('alluminio','#9a9ca2',.3,1); GL=mat('vetro monitor','#000000',.12)
def monitor(x,y,z,rot,w,h,screen,power):
    e=bpy.data.objects.new('monitor',None); C.objects.link(e); e.location=(x,y,z); e.rotation_euler[2]=rot; t=.16; box('scocca',-w/2-.006,w/2+.006,0,.018,t-.012,t+h+.006,BLK,.004,e); box('retro',-w*.3,w*.3,.018,.045,t+h*.25,t+h*.75,BLK,.012,e)
    m=bpy.data.materials.new('schermo'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.image=img(screen); m.node_tree.links.new(n.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=power; b.inputs['Base Color'].default_value=(.004,.004,.005,1); b.inputs['Roughness'].default_value=.22
    me=bpy.data.meshes.new('pannello'); me.from_pydata([(-w/2,-.0008,t),(w/2,-.0008,t),(w/2,-.0008,t+h),(-w/2,-.0008,t+h)],[],[(0,1,2,3)]); uv=me.uv_layers.new(name='uv'); [setattr(uv.data[i],'uv',c) for i,c in enumerate(((0,0),(1,0),(1,1),(0,1)))]; add('pannello',me,m,parent=e)
    box('collo',-.03,.03,.045,.06,.01,t+h*.45,ALU,.006,e); box('piede',-.13,.13,-.07,.12,0,.01,ALU,.004,e); return e
RZ=-pi/2; monitor(DX+.16,-2.3,dz,RZ,.61,.343,'s/codice.png',1.8)
def keyboard(x,y,z,rot):
    e=bpy.data.objects.new('tastiera',None); C.objects.link(e); e.location=(x,y,z); e.rotation_euler[2]=rot; box('base',-.18,.18,-.062,.062,.002,.014,ALU,.005,e); K=mat('tasti','#e4e1da',.5); K2=mat('tasti scuri','#50545c',.5); K3=mat('tasto arancio','#d9702b',.5)
    for r_,row in enumerate(([1.25,1,1,1,3.6,1,1,1.25,1,1,1],[1.75]+[1]*10+[2.25],[1.5]+[1]*11+[1.5],[1]*13+[1],[1]*14)):
        u=.35/sum(row); xx=-.175
        for i,k in enumerate(row): a,b=xx+.0012,xx+k*u-.0012; yy=-.056+r_*.0225; box('tasto',a,b,yy,yy+.0203,.013,.0215,K3 if(r_==4 and i==0) or(r_==1 and i==len(row)-1) else K2 if k>1 or r_==4 and i==13 else K,.0022,e); xx+=k*u
keyboard(DX-.17,-2.32,dz,RZ)
mo=bm=bpy.data.meshes.new('mouse'); q=bmesh.new(); bmesh.ops.create_uvsphere(q,u_segments=48,v_segments=24,radius=1); [setattr(v.co,'z',max(v.co.z,-.1)) for v in q.verts]; bmesh.ops.scale(q,vec=(.031,.056,.034),verts=q.verts); q.to_mesh(mo); q.free(); mo.shade_smooth(); add('mouse',mo,BLK,(DX-.17,-2.62,dz+.0035),(0,0,RZ+.1)); box('tappetino',DX-.3,DX-.04,-2.75,-2.5,dz,dz+.003,mat('panno','#2a2c31',.9),.001)
def mug(x,y,z,m):
    pr=[(.0,.0),(.034,0),(.04,.006),(.041,.09),(.0385,.093),(.036,.09),(.035,.012),(0,.008)]; n=64; v=[(r*cos(2*pi*j/n),r*sin(2*pi*j/n),h) for r,h in pr for j in range(n)]; f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(pr)-1) for j in range(n)]; me=bpy.data.meshes.new('tazza'); me.from_pydata(v,[],f); add('tazza',me,m,(x,y,z),smooth=50); c=bpy.data.curves.new('manico','CURVE'); c.dimensions='3D'; c.bevel_depth=.0055; c.bevel_resolution=4; s=c.splines.new('BEZIER'); s.bezier_points.add(2)
    for p,co in zip(s.bezier_points,((.038,0,.075),(.069,0,.047),(.038,0,.02))): p.co=co; p.handle_left_type=p.handle_right_type='AUTO'
    o=bpy.data.objects.new('manico',c); C.objects.link(o); c.materials.append(m); o.location=(x,y,z); o.rotation_euler[2]=2.3; me=bpy.data.meshes.new('caffe'); q=bmesh.new(); bmesh.ops.create_circle(q,cap_ends=True,segments=48,radius=.0355); q.to_mesh(me); q.free(); add('caffe',me,mat('caffe','#1c0c05',.08),(x,y,z+.078))
mug(DX-.22,-1.93,dz,mat('ceramica','#e4ded2',.25,Coat_Weight=.6))
put('potted_plant_04',DX+.2,-2.95,dz,0,.19); ld=bpy.data.objects.new('lampada',None); C.objects.link(ld)
LX,LY=DX+.24,-1.72; box('base',LX-.07,LX+.07,LY-.07,LY+.07,dz,dz+.014,NERO,.004,ld); box('stelo',LX-.008,LX+.008,LY-.008,LY+.008,dz+.014,dz+.47,NERO,.002,ld); box('braccio',LX-.34,LX+.012,LY-.013,LY+.013,dz+.47,dz+.486,NERO,.003,ld); box('led',LX-.33,LX-.03,LY-.01,LY+.01,dz+.467,dz+.4705,LED,0,ld)
def phone(x,y,z,rot,screen,power):
    e=bpy.data.objects.new('telefono',None); C.objects.link(e); e.location=(x,y,z+.012); e.rotation_euler=(R(-18),0,rot); w,h=.072,.156; box('telaio tel',-w/2,w/2,0,.008,0,h,NERO,.0035,e); m=bpy.data.materials.new('schermo telefono'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.image=img(screen); m.node_tree.links.new(n.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=power; b.inputs['Base Color'].default_value=(.004,.004,.005,1); a=.003; c=h/2; hh=(w-2*a)*1127/520/2; me=bpy.data.meshes.new('pannello'); me.from_pydata([(-w/2+a,-.0006,c-hh),(w/2-a,-.0006,c-hh),(w/2-a,-.0006,c+hh),(-w/2+a,-.0006,c+hh)],[],[(0,1,2,3)]); uv=me.uv_layers.new(name='uv'); [setattr(uv.data[i],'uv',q) for i,q in enumerate(((0,0),(1,0),(1,1),(0,1)))]; add('pannello',me,m,parent=e)
    s_=bpy.data.objects.new('telefono',None); C.objects.link(s_); s_.location=(x,y,z); s_.rotation_euler[2]=rot; box('supporto',-.03,.03,-.012,.07,0,.008,ALU,.003,s_); box('labbro',-.03,.03,-.012,-.006,.008,.018,ALU,.002,s_); return e
SX=2.0; sh=put('steel_frame_shelves_01',SX,-.27,0,0,1.95); put('potted_plant_01',X-.42,-.5,0,R(60),1.1); k_=1.95/2.141; put('potted_plant_04',SX+.3,-.25,2.13*k_,0,.2); put('standing_picture_frame_01',SX+.25,-.24,1.145*k_,R(-10),.24); put('ceramic_vase_02',SX-.3,-.25,1.65*k_,0,.24)
def books(nm,ok,start,width,cx,z,lean=0):                                      # riempie un vano con volumi contigui, senza superare la larghezza
    with bpy.data.libraries.load(P(I[nm])) as(a,b): b.objects=[n for n in a.objects if ok(n)]
    ob=[o for o in b.objects if o and o.type=='MESH']; [C.objects.link(o) for o in ob]; bpy.context.view_layer.update(); ob.sort(key=lambda o:min((o.matrix_world@Vector(c)).x for c in o.bound_box)); names=set(); x0=None
    for o in ob[start:]:
        xs=[(o.matrix_world@Vector(c)).x for c in o.bound_box]; x0=min(xs) if x0 is None else x0
        if max(xs)-x0>width: break
        names.add(o.name.split('.0')[0])
    [bpy.data.objects.remove(o) for o in ob]; return put(nm,cx,-.24,z,0,None,2,lambda o:o.name.split('.0')[0] in names)
lv=[q*k_+.001 for q in(.135,.645,1.147,1.652)]; E_=lambda n:'book' in n and 'Sphere' not in n; D_=lambda n:'book' in n
books('decorative_book_set_01',D_,2,.42,SX-.25,lv[2]); books('decorative_book_set_01',D_,16,.4,SX+.22,lv[1]); books('decorative_book_set_01',D_,30,.34,SX+.24,lv[3]); books('decorative_book_set_01',D_,44,.36,SX-.28,lv[1])
# ---------- angolo del liceo, contro la parete alle spalle ----------
LV=-1.95; BO=mat('lavagna',rough=.8,Specular_IOR_Level=.2); q=BO.node_tree.nodes.new('ShaderNodeTexImage'); q.image=img('t/lavagna.jpg'); BO.node_tree.links.new(q.outputs[0],BO.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
lv_=bpy.data.objects.new('lavagna',None); C.objects.link(lv_); lv_.location=(LV,-D,0); bw,b0_,b1_=1.0,1.0,2.16; me=bpy.data.meshes.new('ardesia'); me.from_pydata([(bw,.03,b0_),(-bw,.03,b0_),(-bw,.03,b1_),(bw,.03,b1_)],[],[(0,1,2,3)]); uv=me.uv_layers.new(name='uv'); [setattr(uv.data[i],'uv',c_) for i,c_ in enumerate(((0,0),(1,0),(1,1),(0,1)))]; add('ardesia',me,BO,parent=lv_)
for a in((-bw-.045,bw+.045,b0_-.045,b0_),(-bw-.045,bw+.045,b1_,b1_+.045),(-bw-.045,-bw,b0_,b1_),(bw,bw+.045,b0_,b1_)): box('cornice lav',a[0],a[1],.002,.045,a[2],a[3],OAK,.004,lv_)
box('mensola lav',-.6,.6,.045,.11,b0_-.045,b0_-.03,OAK,.003,lv_); GE=mat('gesso','#eeebe2',.9); [box('gessetto',x,x+.07,.07,.081,b0_-.03,b0_-.019,GE,.002,lv_) for x in(-.3,-.17,.05)]; box('cancellino',.25,.38,.055,.1,b0_-.03,b0_+.005,mat('feltro','#4a5560',.95),.004,lv_)
put('SchoolDesk_01',LV-.05,-D+.95,0,pi); put('SchoolChair_01',LV+.02,-D+1.62,0,R(170))
bpy.context.view_layer.update()
def top(x,y): h,co,*_=S.ray_cast(bpy.context.evaluated_depsgraph_get(),Vector((x,y,1.4)),Vector((0,0,-1))); return co.z
for n_,x,y,ro,sz in(('vintage_microscope',LV-.24,-D+.9,R(150),.27),('binder_notebook',LV+.13,-D+1.0,pi,None)): put(n_,x,y,top(x,y),ro,sz,2,(lambda o:not o.name.endswith('closed')) if n_[0]=='b' else None)
put('potted_plant_02',LV+1.62,-D+.4,0,R(80),.95)
# ---------- luce ----------
w=bpy.data.worlds.new('m'); S.world=w; w.use_nodes=True; n=w.node_tree; e=n.nodes.new('ShaderNodeTexEnvironment'); e.image=img(I['hdri']); mp=n.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value[2]=R(100); tc=n.nodes.new('ShaderNodeTexCoord'); n.links.new(tc.outputs['Generated'],mp.inputs[0]); n.links.new(mp.outputs[0],e.inputs[0]); n.links.new(e.outputs[0],n.nodes['Background'].inputs[0]); n.nodes['Background'].inputs[1].default_value=1.3
po=light('AREA',(-X-.32,(W0+W1)/2,(B0+B1)/2),300,'#ffe6cc',2.2,(0,-3,1.2),2.6); sun=light('SUN',(0,0,0),7.5,'#ffb478',.03); sun.data.angle=R(1.2); sun.rotation_euler=Vector((-1,-.62,.4)).to_track_quat('Z','Y').to_euler()
light('SPOT',(QX,-1.55,Z-.08),95,'#ffe3c0',.06,(QX,0,1.95)).data.spot_size=R(62); light('POINT',(-2.35,-1.15,Z-.84),14,'#ffd9ae',.12); light('AREA',(.8,-5.2,Z-.05),30,'#ffe4c8',2.4,(.3,-1,1)); light('AREA',(LX-.18,LY,dz+.46),2.2,'#ffdcb4',.3,(LX-.18,LY,dz),.02)
bpy.context.view_layer.update()
exec(open(P('extra.py'),encoding='utf-8').read()) if os.path.exists(P('extra.py')) else None
# ---------- inquadrature ----------
CAM={'A':((1.55,-5.7,1.42),(-.62,0,1.34),24,5.6),'B':((2.05,-3.25,1.36),(3.42,-2.22,.98),34,3.5),'Q':((-.62,-3.35,1.5),(-.62,0,1.5),45,4),'L':((-.7,-3.2,1.55),(-1.93,-D,1.3),25,5),'T':((0,-5.9,3.0),(.6,-1.6,.6),20,8)}
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); C.objects.link(cam); S.camera=cam; cd.sensor_width=36; cd.clip_start=.02
K=S.cycles; S.render.engine='CYCLES'; K.device='CPU'; K.use_adaptive_sampling=True; K.adaptive_threshold=.03; K.use_denoising=True; K.denoiser='OPENIMAGEDENOISE'; K.max_bounces=8; K.diffuse_bounces=4; K.glossy_bounces=4; K.transmission_bounces=4; K.caustics_reflective=K.caustics_refractive=False; K.sample_clamp_indirect=8; K.blur_glossy=1; S.render.use_persistent_data=True; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=.3; S.render.threads_mode='FIXED'; S.render.threads=14; S.render.image_settings.file_format='PNG'
out,wd,sp,which=sys.argv[sys.argv.index('--')+1:][:4]; out=os.path.abspath(out); os.makedirs(out,exist_ok=True)
for c in which.split(','):
    p,t,l,fs=CAM[c]; cam.location=p; d=Vector(t)-Vector(p); cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); cd.lens=l; cd.dof.use_dof=True; cd.dof.focus_distance=d.length; cd.dof.aperture_fstop=fs; S.render.resolution_x=int(wd); S.render.resolution_y=int(int(wd)*9/16); K.samples=int(sp); S.render.filepath=os.path.join(out,c+'.png'); bpy.ops.render.render(write_still=True); print('FATTO',c,flush=True)
