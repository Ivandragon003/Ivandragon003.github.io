# texture e luci compresse per il sito: python pacchetto.py <cartella cotta> <public>
import sys,json,os,numpy as np,colorsys
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
D,P=sys.argv[1:3]; os.makedirs(P+'/tex',exist_ok=True); M=json.load(open(D+'/materiali.json')); out={}
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4); srgb=lambda a:np.where(a<=.0031308,a*12.92,1.055*np.clip(a,1e-9,None)**(1/2.4)-.055)
def op(f): return Image.open(f if not f.endswith('.exr') else D+'/png/'+os.path.basename(f)[:-4]+'.png')
BIG={'lavagna':2048,'tela':2048,'schermo':2048,'parquet':1024}; NOR1={'modern_arm_chair_01_pillow','mid_century_lounge_chair','fancy_picture_frame_01','parquet','rovere'}; SMALL={'modern_ceiling_lamp_01','modern_ceiling_lamp_01_glass','ceramic_vase_01','ceramic_vase_02','binder_notebook','vintage_microscope','SchoolChair_01','standing_picture_frame_01','standing_picture_frame_01_artwork','brass_vase_03','potted_plant_04','potted_plant_01_pot','potted_plant_02_pot','marble_bust_01','tenda','soffitto'}
SKIP={'vintage_microscope_glass','standing_picture_frame_01_glass','modern_ceiling_globe'}
def save(im,n,q): im.save(f'{P}/tex/{n}.webp',quality=q,method=6); return n
for k,m in M.items():
    if k in SKIP: continue
    e=dict(c=m['color'],r=m['r'],m=m['m'],s=m['spec']); kk=k.replace(' ','_')
    if m['emis'] and k=='tela': m['emis']=None
    if m['emis'] and k.startswith('schermo'): z=op(m['emis']).convert('RGB'); e['map']=save(z.resize((2048,1152),3) if k=='schermo' else z,kk,90)
    if m['diff']:
        im=op(m['diff']).convert('RGB'); n=BIG.get(k,512 if k in SMALL else 1024); im=im.resize((n,round(n*im.height/im.width)),3)
        if m.get('tinta'):
            a=lin(np.asarray(im)/255.); mx=a.max(-1,keepdims=True); a=(mx-(mx-a)*.25)*1.5; a=a*(1-m['quanto'])+a*np.array(m['tinta'])*m['quanto']; im=Image.fromarray((np.clip(srgb(a),0,1)*255).round().astype('uint8'))
        e['map']=save(im,kk,90 if k=='tela' else 80); e['c']=[1,1,1]
    if m['rough'] or m['metal']:
        g=lambda f,v:np.asarray(op(f).convert('RGB').resize((512,512),3))[...,0].astype(float) if f else np.full((512,512),v*255.)
        R=np.clip(g(m['rough'],m['r'])*(m.get('rk') or 1),0,255); Q=g(m['metal'],m['m']); e['arm']=save(Image.fromarray(np.stack([np.full_like(R,255),R,Q],-1).astype('uint8')),kk+'_arm',72); e['r']=1; e['m']=1 if m['metal'] else m['m']
    if m['nor']: n=1024 if k in NOR1 else 512; e['nor']=save(op(m['nor']).convert('RGB').resize((n,n),3),kk+'_n',78)
    if k=='industrial_pipe_lamp': e['m']=.3
    out[k]=e
L={}
for g,q in(('stanza',95),('mobili',93),('libri',88)):
    for k in 'nlv':
        a=np.maximum(np.load(f'{D}/{g}_{k}.npy'),0); 
        if k=='v' and g!='libri': n2=a.shape[0]//2; a=a.reshape(n2,2,n2,2,3).mean((1,3))
        z=a.max(-1); r=round(max(.05,float(np.percentile(z[z>1e-4],99.8))*1.05),3); b=np.clip(a/r,0,1)**.25; Image.fromarray((b*255).round().astype('uint8')).save(f'{P}/tex/luce_{g}_{k}.webp',quality=q-(4 if k=='v' else 0),method=6); L[g+'_'+k]=r
a=np.load(D+'/pano.npy'); a=a.reshape(256,2,512,2,3).mean((1,3)); Image.fromarray((np.clip(np.roll(a,-128,1)/1000,0,1)**.25*255).round().astype('uint8')).save(P+'/tex/riflessi.webp',quality=92,method=6)
json.dump(dict(materiali=out,luci=L,vertici=json.load(open(D+'/vertici.json'))),open(P+'/materiali.json','w'),separators=(',',':'))
s=[(os.path.getsize(os.path.join(r,f)),f) for r,_,F in os.walk(P) for f in F]; print(sum(x for x,_ in s)//1024,'kB',sorted(s)[-8:])
