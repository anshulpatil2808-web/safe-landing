"""Cuts real training ground from the NASA strip, well away from Chandrayaan-3's landing point. Heights: 3 m map plus shading, as in real_site.py.
   python real_blocks.py <nasa folder> <blocks>   Writes real.z (cm) and real.p, 132 x 132 m tiles."""
import sys, numpy as np; from pathlib import Path
D=Path(sys.argv[1]); B=int(sys.argv[2]); p=np.load(D/"pic.npy",mmap_mode="r"); d=np.load(D/"dtm.npy").astype("f8"); d[d<-1e30]=np.nan; r=np.random.default_rng(3); N,W,T=840,640,132
th=np.radians(-128.4+180); u,v=np.meshgrid(np.arange(N)-N/2+.5,np.arange(N)-N/2+.5); X=u*np.cos(th)-v*np.sin(th); Y=u*np.sin(th)+v*np.cos(th)
def at(a,x,y):
    x=np.clip(x,1,a.shape[1]-3); y=np.clip(y,1,a.shape[0]-3); i=np.floor(x).astype(int); j=np.floor(y).astype(int); f=x-i; g=y-j; w=lambda t:[-.5*t**3+t*t-.5*t,1.5*t**3-2.5*t*t+1,-1.5*t**3+2*t*t+.5*t,.5*t**3-.5*t*t]; A,C=w(f),w(g)
    return sum(C[m]*A[n]*a[j+m-1,i+n-1] for m in range(4) for n in range(4))
fx,fy=np.meshgrid(np.fft.fftfreq(N),np.fft.fftfreq(N)); fr=np.hypot(fx,fy); lp=lambda a,s:np.fft.ifft2(np.fft.fft2(a)*np.exp(-(fr/s)**2)).real; win=np.outer(np.hanning(N),np.hanning(N)); edge=np.minimum(1,win*30)
Z,P,n,t=[],[],0,0
while n<B and t<B*20:
    t+=1; x=r.uniform(620,p.shape[1]-620); y=r.uniform(620,p.shape[0]-620)
    if abs(x-11259)<1500: continue                                      # keep the landing area out of training
    x0,y0=int(x)-610,int(y)-610; I=np.asarray(p[y0:y0+1220,x0:x0+1220]).astype("f8"); 
    if (I<=1).mean()>.02 or (I>=254).mean()>.02: continue
    I=at(I,x-x0+X,y-y0+Y); zx,zy=(x+X+.5)/3,(y+Y+.5)/3; q=d[int(zy.min())-3:int(zy.max())+4,int(zx.min())-3:int(zx.max())+4]
    if np.isnan(q).any(): continue
    H0=at(q,zx-(int(zx.min())-3),zy-(int(zy.min())-3)); R=I/(lp(I-I.mean(),1/300)+I.mean())-1; b=lambda a:lp((a-a.mean())*win,1/40)-lp((a-a.mean())*win,1/160); g,b0=b(np.gradient(H0,axis=1)),b(R); c=np.corrcoef(g.ravel(),b0.ravel())[0,1]; k=(g*b0).sum()/(g*g).sum()
    if c<.6 or not 1.5<k<5: continue                                    # photo and height map must agree
    G=k*2j*np.pi*fx; h=np.fft.ifft2(np.fft.fft2(np.clip(R,-.95,1.6)*edge)*np.conj(G)/(np.abs(G)**2+(k*2*np.pi*.012)**2)*(1-np.exp(-(fr*25)**2))).real; F=lp(H0-H0.mean(),1/14)+h; o=(N-W)//2
    for _ in range(25): a,e=r.integers(o,o+W-T,2); z=F[a:a+T,e:e+T]; Z.append(np.clip(np.round((z-z.mean())*100),-32000,32000).astype("<i2")); q=I[a:a+T,e:e+T]; P.append(np.clip(q/q.mean()*.42*255,0,255).round().astype("u1"))
    n+=1
np.array(Z).tofile(D/"real.z"); np.array(P).tofile(D/"real.p"); print(n,"blocks",len(Z),"tiles after",t,"tries")
