import numpy as np,os
from scipy.ndimage import gaussian_filter,map_coordinates
H=np.load('stanza/v/dem.npy').astype(float); M=14.461253668543106; cx,cy=1349.54,965.57; h,w=H.shape; S=gaussian_filter(np.maximum(H,0),1.5); rng=np.random.default_rng(3); gy,gx=np.gradient(gaussian_filter(H,3)); s=lambda A,x,y:map_coordinates(A,[[y],[x]],order=1)[0]
L=np.zeros_like(H); P=np.zeros_like(H); yy,xx=np.mgrid[0:h,0:w]
def cola(a,n,w0,q):
    global L,P
    r=24; x,y=cx+r*np.cos(a),cy+r*np.sin(a)
    while s(S,x,y)<s(S,x+np.cos(a),y+np.sin(a)): x+=np.cos(a); y+=np.sin(a)      # si parte dall'orlo
    dx,dy=np.cos(a),np.sin(a); d=0
    for i in range(n):
        ex,ey=-s(gx,x,y),-s(gy,x,y); m=np.hypot(ex,ey)+1e-6; dx=.86*dx+.14*ex/m*1.3+rng.normal()*.09; dy=.86*dy+.14*ey/m*1.3+rng.normal()*.09; k=np.hypot(dx,dy); dx/=k; dy/=k; x+=dx*.6; y+=dy*.6; d+=.6; t=i/n
        ww=(w0*(.75+.6*t)*(1+.35*np.sin(i*.11+q))); x0,x1,y0,y1=int(x-9),int(x+10),int(y-9),int(y+10); D=np.hypot(xx[y0:y1,x0:x1]-x,yy[y0:y1,x0:x1]-y); v=np.exp(-(D/ww)**2)*(1-t**2.2); q0=L[y0:y1,x0:x1]; P[y0:y1,x0:x1]=np.where(v>q0,d*M/1000,P[y0:y1,x0:x1]); L[y0:y1,x0:x1]=np.maximum(q0,v)
        if s(H,x,y)<40: break
for a,n,w0 in((np.pi*1.02,420,2.0),(np.pi*.93,330,1.5),(np.pi*.80,470,1.9),(np.pi*1.13,210,1.3),(np.pi*.66,260,1.4)): cola(a,n,w0,a*9)
o=np.stack([H/1000,L,P,gaussian_filter((H>.5).astype(float),2)],-1).astype('f4'); o.tofile('stanza/v/golfo.bin'); print(o.shape,o.nbytes//10**6,'MB, orlo',H[int(cy)-30:int(cy)+30,int(cx)-30:int(cx)+30].max())
