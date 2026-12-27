import urllib.request, struct, sys, numpy as np
B="https://pds.lroc.im-ldi.com/data/LRO-L-LROC-5-RDR-V1.0/LROLRC_2001/"
U={"dtm":[B+"DATA/SDP/NAC_DTM/VIKRAMSITE1/NAC_DTM_VIKRAMSITE1.TIF",B+"EXTRAS/BROWSE/NAC_DTM/VIKRAMSITE1/NAC_DTM_VIKRAMSITE1.TIF"],"pic":[B+"EXTRAS/BROWSE/NAC_DTM/VIKRAMSITE1/NAC_DTM_VIKRAMSITE1_M1443025251_100CM.TIF"]}
tot=0
def get(u,a,n):
    global tot
    r=urllib.request.urlopen(urllib.request.Request(u,headers={"Range":f"bytes={a}-{a+n-1}","User-Agent":"Mozilla/5.0"}),timeout=60)
    if r.status!=206: raise SystemExit("server gives whole files only, stopping")
    d=r.read(); tot+=len(d); return d
def head(u):
    d=get(u,0,65536); e="<" if d[:2]==b"II" else ">"; big=struct.unpack(e+"H",d[2:4])[0]==43
    off=struct.unpack(e+("Q" if big else "I"),d[8:16] if big else d[4:8])[0]
    if off+4096>len(d): t=get(u,off,65536); base=off
    else: t=d[off:]; base=off
    n=struct.unpack(e+("Q" if big else "H"),t[:8 if big else 2])[0]; p=8 if big else 2; sz=20 if big else 12; T={}
    F={1:"B",2:"c",3:"H",4:"I",5:"II",11:"f",12:"d",16:"Q"}
    for i in range(n):
        s=t[p+i*sz:p+(i+1)*sz]; tag,ty=struct.unpack(e+"HH",s[:4]); c=struct.unpack(e+("Q" if big else "I"),s[4:12] if big else s[4:8])[0]; v=s[12:] if big else s[8:]
        f=F.get(ty,"B"); L=struct.calcsize(e+f)*c; T[tag]=(ty,c,f,L,struct.unpack(e+("Q" if big else "I"),v)[0] if L>len(v) else None,v)
    def val(tag,i0=0,k=None):
        ty,c,f,L,o,v=T[tag]; w=struct.calcsize(e+f); k=k or c; b=v[i0*w:(i0+k)*w] if o is None else get(u,o+i0*w,k*w)
        return b if f=="c" else struct.unpack(e+f*k,b)
    return T,val,e
if __name__=="__main__":
    for k,us in U.items():
        for u in us:
            try: T,val,e=head(u)
            except Exception as x: print(k,u[-60:],x); continue
            print(k,u[-60:],{t:(val(t) if T[t][1]<60 else (T[t][1],"long")) for t in T if T[t][1]<60 or t in(273,279,324,325)}); 
            for t in (34737,42112,270):
                if t in T: print(t,val(t)[:900])
            break
    print("bytes read",tot)
