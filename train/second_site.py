"""Cuts test windows from a second real place: the Taurus-Littrow valley, where Apollo 17 landed. The AI never trained on it.
   Heights are NASA's 3 m map only, made from stereo pictures. Nothing is estimated from the photo here, so the AI is checked against an independent map.
   python second_site.py <folder with pic.npy and dtm.npy> <windows>   Writes second.z, second.p"""
import sys, numpy as np; from pathlib import Path
D=Path(sys.argv[1]); B=int(sys.argv[2]); p=np.load(D/"pic.npy",mmap_mode="r"); d=np.load(D/"dtm.npy").astype("f8"); d[d<-1e30]=np.nan; r=np.random.default_rng(17); T=132
def at(a,x,y):
    x=np.clip(x,1,a.shape[1]-3); y=np.clip(y,1,a.shape[0]-3); i=np.floor(x).astype(int); j=np.floor(y).astype(int); f=x-i; g=y-j; w=lambda t:[-.5*t**3+t*t-.5*t,1.5*t**3-2.5*t*t+1,-1.5*t**3+2*t*t+.5*t,.5*t**3-.5*t*t]; A,C=w(f),w(g)
    return sum(C[m]*A[n]*a[j+m-1,i+n-1] for m in range(4) for n in range(4))
def light():                                                          # which way the light comes from: fit brightness to slope at 12 to 60 m sizes, over the whole strip
    h,w=min(d.shape[0],p.shape[0]//3),min(d.shape[1],p.shape[1]//3); q=d[:h,:w]; I=np.asarray(p[:h*3,:w*3]).reshape(h,3,w,3).mean((1,3)).astype("f8"); ok=np.isfinite(q)&(I>2)
    def blur(a,s):
        k=np.exp(-.5*(np.arange(-3*s,3*s+1)/s)**2); k/=k.sum(); f=lambda z:np.apply_along_axis(lambda v:np.convolve(v,k,"same"),1,np.apply_along_axis(lambda v:np.convolve(v,k,"same"),0,z)); m=f(ok*1.); return np.where(m>.99,f(np.where(ok,a,0))/np.maximum(m,1e-9),np.nan)
    b=lambda a:blur(a,2)-blur(a,10); R=I/blur(I,10)-1; R=blur(np.where(ok,np.nan_to_num(R),0),2); gy,gx=np.gradient(b(q),3.); m=np.isfinite(gx)&np.isfinite(gy)&np.isfinite(R)&ok; A=np.c_[gx[m],gy[m]]; c=np.linalg.lstsq(A,R[m],rcond=None)[0]; print("light angle",np.degrees(np.arctan2(-c[1],-c[0])).round(1),"strength",np.hypot(*c).round(2),"match",np.corrcoef(A@c,R[m])[0,1].round(3)); return np.arctan2(-c[1],-c[0])
th=light()+np.pi; u,v=np.meshgrid(np.arange(T)-T/2+.5,np.arange(T)-T/2+.5); X=u*np.cos(th)-v*np.sin(th); Y=u*np.sin(th)+v*np.cos(th); Z,P,C,t=[],[],[],0
while len(Z)<B:
    t+=1; x=r.uniform(110,p.shape[1]-110); y=r.uniform(110,p.shape[0]-110); I=np.asarray(p[int(y)-100:int(y)+101,int(x)-100:int(x)+101])
    zx,zy=(x+X+.5)/3-.5,(y+Y+.5)/3-.5; q=d[int(zy.min())-3:int(zy.max())+4,int(zx.min())-3:int(zx.max())+4]
    if (I==0).mean()>.002 or np.isnan(q).any(): continue               # only windows that fall off the edge of the data are skipped
    z=at(q,zx-(int(zx.min())-3),zy-(int(zy.min())-3)); i=at(I.astype("f8"),x-int(x)+100+X,y-int(y)+100+Y); Z.append(np.clip(np.round((z-z.mean())*100),-32000,32000).astype("<i2")); P.append(np.clip(i/i.mean()*.42*255,0,255).round().astype("u1")); C.append((x,y))
np.array(Z).tofile(D/"second.z"); np.array(P).tofile(D/"second.p"); print(len(Z),"windows from",t,"tries")
