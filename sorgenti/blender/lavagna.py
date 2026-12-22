import numpy as np,os
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import gaussian_filter
H=os.path.dirname(os.path.abspath(__file__)); W,Hh=2048,1186; rng=np.random.default_rng(2)
ink=Image.new('L',(W,Hh),0); col=Image.new('RGB',(W,Hh),(238,236,226)); d=ImageDraw.Draw(ink); c=ImageDraw.Draw(col); F=lambda s,n='segoepr.ttf':ImageFont.truetype('C:/Windows/Fonts/'+n,s)
def T(x,y,t,s,k=(238,236,226),n='segoepr.ttf'): d.text((x,y),t,font=F(s,n),fill=235); c.rectangle((x-9,y-9,x+len(t)*s*.75,y+s*1.9),fill=k)
Y=(246,214,120); A=(150,205,235)
def L(p,w=6,k=None):
    q=[(x+rng.normal()*.7,y+rng.normal()*.7) for x,y in p]; d.line(q,fill=230,width=w,joint='curve')
    if k: c.line(q,fill=k,width=w+12)
T(90,40,'Liceo scientifico',92,Y,'segoeprb.ttf'); L([(95,215),(560,222),(960,212)],5,Y)
ox,oy=360,880; L([(90,oy),(800,oy)]); L([(ox,1110),(ox,330)]); L([(775,oy-16),(800,oy),(775,oy+16)]); L([(ox-15,355),(ox,330),(ox+15,355)])
L([(ox+t*82,oy+110-t*t*48) for t in np.linspace(-3.0,3.4,60)][::-1] if 0 else [(ox+t*88,oy+130-(t*t)*62) for t in np.linspace(-2.9,2.9,60)],8,A)
T(520,300,'y = x² − 2',58,A); T(770,900,'x',46); T(385,300,'y',46)
T(1050,60,'f ′(x) = lim',64); T(1405,30,'f(x+h) − f(x)',50); L([(1400,122),(1840,120)],5); T(1590,122,'h',50); T(1215,150,'h → 0',34)
T(1050,270,'sin²α + cos²α = 1',66,Y); T(1050,420,'F = m · a',74); T(1500,425,'E = m c²',74,A)
cx,cy,r=1270,860,190; a=np.linspace(0,2*np.pi,90); L(list(zip(cx+r*np.cos(a),cy+r*np.sin(a)))); L([(cx-r-50,cy),(cx+r+50,cy)],4); L([(cx,cy-r-50),(cx,cy+r+50)],4); t=.85; px,py=cx+r*np.cos(t),cy-r*np.sin(t); L([(cx,cy),(px,py)],7,Y); L([(px,py),(px,cy)],6,A); T(cx+38,cy-62,'α',46,Y); T(px+16,cy-105,'sin α',42,A)
T(1590,640,'H',84); T(1658,700,'2',46); T(1700,640,'O',84); L([(1640,960),(1730,860),(1830,960)],6); [d.ellipse((x-q,y-q,x+q,y+q),outline=230,width=6) for x,y,q in((1730,850,46),(1630,970,30),(1840,970,30))]
g=np.asarray(ink)/255.; n=gaussian_filter(rng.normal(size=g.shape),1.1); n/=n.std(); g=np.clip(g*(.86+.24*n),0,1); g=np.maximum(gaussian_filter(g,.8),gaussian_filter(g,9)*.22)
sm=gaussian_filter(rng.normal(size=g.shape),(14,110)); sm/=sm.std(); sm2=gaussian_filter(rng.normal(size=g.shape),60); sm2/=sm2.std(); base=np.array([38,58,50])[None,None]*(1+.07*sm+.1*sm2)[...,None]+7
Image.fromarray(np.clip(base*(1-g[...,None])+np.asarray(col)*g[...,None],0,255).astype('uint8')).save(H+'/t/lavagna.jpg',quality=94)
