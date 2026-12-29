# Kedi: yumuşak birleşimli hacimden (SDF) örgü -> assets/cat.bin
import numpy as np,json,struct
from skimage.measure import marching_cubes
# (a,b,ra,rb,kemik)  +z ön, metre
BN=['body','chest','head','fl','fr','bl','br','tail1','tail2','tail3']
C=[([0,.215,-.13],[0,.225,.0],.066,.070,0),([0,.225,.0],[0,.215,.12],.070,.062,1),([0,.215,.12],[0,.245,.165],.056,.047,1),([0,.245,.165],[0,.292,.215],.044,.040,2),([0,.305,.225],[0,.303,.236],.052,.050,2),([0,.288,.262],[0,.286,.277],.027,.021,2)]
for s,b in((1,3),(-1,4)): C+=[([s*.036,.20,.12],[s*.036,.10,.118],.034,.018,b),([s*.036,.10,.118],[s*.036,.022,.118],.018,.0155,b),([s*.036,.016,.122],[s*.036,.015,.14],.0175,.016,b)]
for s,b in((1,5),(-1,6)): C+=[([s*.036,.20,-.12],[s*.042,.125,-.105],.050,.030,b),([s*.042,.125,-.105],[s*.04,.075,-.155],.026,.016,b),([s*.04,.075,-.155],[s*.04,.02,-.142],.015,.0145,b),([s*.04,.016,-.138],[s*.04,.015,-.118],.0165,.016,b)]
T=[[0,.235,-.18],[0,.275,-.245],[0,.36,-.285],[0,.44,-.275],[0,.49,-.245]]
for i,b in enumerate((7,8,8,9)): C.append((T[i],T[i+1],.019-.001*i,.018-.001*i,b))
for s in(1,-1): C.append(([s*.031,.338,.222],[s*.040,.377,.224],.020,.0035,2))
h=.0065; ax=[np.arange(a,b,h) for a,b in((-.13,.13),(-.02,.53),(-.33,.33))]; P=np.stack(np.meshgrid(*ax,indexing='ij'),-1)
def cap(P,a,b,ra,rb):
    a,b=np.array(a,float),np.array(b,float); d=b-a; t=np.clip(((P-a)@d)/(d@d),0,1); return np.linalg.norm(P-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
D=np.full(P.shape[:-1],9.); k=.022
for a,b,ra,rb,bn in C:
    e=cap(P,a,b,ra,rb); kk=.010 if ra<.021 and bn==2 else k if bn<3 or ra>.028 else .012; q=np.clip(.5+.5*(D-e)/kk,0,1); D=D*(1-q)+e*q-kk*q*(1-q)
v,f,_,_=marching_cubes(D,0,spacing=(h,)*3); v+=np.array([a[0] for a in ax])
w=np.zeros((len(v),len(BN)))
for a,b,ra,rb,bn in C: w[:,bn]=np.maximum(w[:,bn],np.exp(-np.maximum(cap(v,a,b,ra,rb),0)/.007)*(1 if bn<3 else .98))
w/=w.sum(1,keepdims=True); ix=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,ix,1); ww/=ww.sum(1,keepdims=True)
J=[[0,.22,-.06],[0,.22,.06],[0,.26,.18],[.036,.19,.12],[-.036,.19,.12],[.04,.18,-.12],[-.04,.18,-.12],T[0],T[1],T[3]]; PAR=[-1,0,1,1,1,0,0,0,7,8]
out=b''
def add(a):
    global out; o=len(out); out+=a.tobytes(); out+=b'\0'*(-len(out)%4); return [o,int(a.size)]
m={'joints':J,'parent':PAR,'i':add(f[:,::-1].astype(np.uint16)),'p':add((v*10000).round().astype(np.int16)),'b':add(ix.astype(np.uint8)),'w':add((ww*255).round().astype(np.uint8))}
j=json.dumps(m,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); open('assets/cat.bin','wb').write(struct.pack('<I',len(j))+j+out); print(len(v),len(f))
