"""Reads a 49 MB strip of the Taurus-Littrow valley (Apollo 17) from NASA's archive. Run from the project's main folder: python train/second_strip.py"""
import sys, numpy as np; sys.path.insert(0,"train"); import nasa; from pathlib import Path
D=Path("data/apollo17"); D.mkdir(parents=True,exist_ok=True); N="APOLLO17_10"; B=nasa.B; R=30104     # photo row at the latitude of the Apollo 17 lander, 20.19 N
def rows(u,r0,n,w,ty):
    T,val,e=nasa.head(u); o=val(273,r0,n); s=np.dtype(ty).itemsize; L=n*w*s; assert all(o[i+1]-o[i]==w*s for i in range(n-1)),"strips not in order"
    return np.frombuffer(b"".join(nasa.get(u,o[0]+a,min(4<<20,L-a)) for a in range(0,L,4<<20)),ty).reshape(n,w)
np.save(D/"pic.npy",rows(B+f"EXTRAS/BROWSE/NAC_DTM/{N}/NAC_DTM_{N}_M1212869689_100CM.TIF",R-1200,2400,14054,"u1")); np.save(D/"dtm.npy",rows(B+f"DATA/SDP/NAC_DTM/{N}/NAC_DTM_{N}.TIF",R//3-400,800,4685,"<f4")); print("MB read",nasa.tot/1e6)
