"""Turns the NASA strip around Chandrayaan-3's landing point into web/vikram.js.
   Large shapes come from the 3 m height map. Detail finer than about 25 m is estimated from the shading in the 1 m photo."""
import sys, base64, numpy as np; from pathlib import Path
D=Path(sys.argv[1]); N,W=840,640; p=np.load(D/"near_pic.npy").astype("f8"); d=np.load(D/"near_dtm.npy").astype("f8")
th=np.radians(-128.4+180)            # light comes from this way in the photo; turn it so light comes from the left
u,v=np.meshgrid(np.arange(N)-N/2+.5,np.arange(N)-N/2+.5); X=u*np.cos(th)-v*np.sin(th); Y=u*np.sin(th)+v*np.cos(th)
def at(a,x,y):
    x=np.clip(x,1,a.shape[1]-3); y=np.clip(y,1,a.shape[0]-3); i=np.floor(x).astype(int); j=np.floor(y).astype(int); f=x-i; g=y-j; w=lambda t:[-.5*t**3+t*t-.5*t,1.5*t**3-2.5*t*t+1,-1.5*t**3+2*t*t+.5*t,.5*t**3-.5*t*t]; A,B=w(f),w(g)
    return sum(B[m]*A[n]*a[j+m-1,i+n-1] for m in range(4) for n in range(4))
I=at(p,600+X,600+Y); Z=at(d,(X+0.5)/3+210,(Y+0.5)/3+210)
fx,fy=np.meshgrid(np.fft.fftfreq(N),np.fft.fftfreq(N)); fr=np.hypot(fx,fy); lp=lambda a,s:np.fft.ifft2(np.fft.fft2(a)*np.exp(-(fr/s)**2)).real
win=np.outer(np.hanning(N),np.hanning(N)); band=lambda a:lp((a-a.mean())*win,1/40)-lp((a-a.mean())*win,1/160)
R=I/lp(I-I.mean(),1/300).__add__(I.mean())-1; g,b0=band(np.gradient(Z,axis=1)),band(R); k=(g*b0).sum()/(g*g).sum(); print("photo and height map match",np.corrcoef(g.ravel(),b0.ravel())[0,1].round(3),"brightness change per unit slope",k.round(2),"sun about",np.degrees(np.arctan(1/k)).round(),"deg up")
Rl=lp(R*win,1/20)
edge=np.minimum(1,win*30); F=np.fft.fft2(np.clip(R,-.95,1.6)*edge); G=abs(k)*2j*np.pi*fx; H=np.fft.ifft2(F*np.conj(G)/(np.abs(G)**2+(abs(k)*2*np.pi*.012)**2)*(1-np.exp(-(fr*25)**2))).real
c=(N-W)//2; T=(lp(Z,1/14)+H)[c:c+W,c:c+W]; I=I[c:c+W,c:c+W]; H=H[c:c+W,c:c+W]; N=W; fr=np.hypot(*np.meshgrid(np.fft.fftfreq(N),np.fft.fftfreq(N))); s=np.degrees(np.arctan(np.hypot(*np.gradient(T)))); print("detail std",H.std().round(3),"range",H.min().round(2),H.max().round(2),"slope median/90/99",np.percentile(s,[50,90,99]).round(1),"over 10 deg",(s>10).mean().round(3))
b=lambda a:base64.b64encode(a.tobytes()).decode(); z=np.round((T-T.mean())*100).astype("<i2")
Path(sys.argv[2]).write_text("// Real ground around Chandrayaan-3's landing point. Data: NASA/GSFC/Arizona State University, products NAC_DTM_VIKRAMSITE1 and M1443025251.\nconst VIKRAM = "+'{"n":%d,"z":"%s","p":"%s"}'%(N,b(z),b(np.clip(I/I.mean()*.42*255,0,255).round().astype("u1")))+";\nif (typeof module !== 'undefined') module.exports = VIKRAM;\n")
