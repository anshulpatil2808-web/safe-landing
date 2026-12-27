import sys, numpy as np; sys.path.insert(0,"train"); import nasa; from pathlib import Path
D=Path("data/nasa"); D.mkdir(parents=True,exist_ok=True)
def rows(u,r0,n,w,ty):
    T,val,e=nasa.head(u); o=val(273,r0,n); w8=np.dtype(ty).itemsize; assert all(o[i+1]-o[i]==w*w8 for i in range(n-1)),"strips not in order"
    b=b"".join(nasa.get(u,o[0]+a,min(8<<20,n*w*w8-a)) for a in range(0,n*w*w8,8<<20)); return np.frombuffer(b,ty).reshape(n,w)
# landing point 69.3741 S, 32.32 E -> photo col 11259, row 26380; height map col 3753, row 8794
p=rows(nasa.U["pic"][0],26380-1200,2400,23003,"u1"); np.save(D/"pic.npy",p); print("photo",p.shape,p.min(),p.mean(),p.max())
d=rows(nasa.U["dtm"][0],8794-400,800,7668,"<f4"); np.save(D/"dtm.npy",d); v=d[d>-1e30]; print("height",d.shape,v.min(),v.mean(),v.max(),"MB read",nasa.tot/1e6)
np.save(D/"near_pic.npy",p[1200-600:1200+600,11259-600:11259+600]); np.save(D/"near_dtm.npy",d[400-210:400+210,3753-210:3753+210])
