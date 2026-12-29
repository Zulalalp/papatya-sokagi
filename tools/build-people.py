# MakeHuman temel gövdesi (CC0) -> assets/person.bin : iki beden, ayrı giysi parçaları, 17 kemik.  Kullanım: python3 build-people.py <mpfb2 klasörü>
import sys,json,gzip,struct,numpy as np
from collections import defaultdict
B=sys.argv[1]+'/src/mpfb/data/'; V=[]; G=defaultdict(list); g=None
for l in open(B+'3dobjs/base.obj'):
    if l[:2]=='v ': V.append([float(x) for x in l.split()[1:4]])
    elif l[:2]=='g ': g=l.split()[1]
    elif l[0]=='f': G[g].append([int(x.split('/')[0])-1 for x in l.split()[1:]])
V=np.array(V); N=len(V); G={k:np.array(v) for k,v in G.items()}
def target(n):
    d=np.zeros((N,3))
    for l in gzip.open(B+'targets/macrodetails/'+n+'.target.gz','rt'):
        if l[0]=='#' or not l.strip(): continue
        i,x,y,z=l.split(); d[int(i)]=[float(x),float(y),float(z)]
    return d
def body(sex):
    v=V+target(f'universal-{sex}-young-averagemuscle-averageweight')+sum(target(f'{e}-{sex}-young')*w for e,w in [('caucasian',.5),('asian',.25),('african',.25)])
    v=v/10; v[:,1]-=v[np.unique(G['body'])][:,1].min(); return v
# kemikler
BN=['hips','spine','chest','neck','head','armL','foreL','handL','armR','foreR','handR','legL','shinL','footL','legR','shinR','footR']; PAR=[-1,0,1,2,3,2,5,6,2,8,9,0,11,12,0,14,15]
SRC=['pelvis','spine_01','spine_02','neck_01','head','upperarm_l','lowerarm_l','hand_l','upperarm_r','lowerarm_r','hand_r','thigh_l','calf_l','foot_l','thigh_r','calf_r','foot_r']
def bone(n):
    s=n[-2:]
    if n in SRC: return SRC.index(n)
    if n=='Root': return 0
    if n=='spine_03' or n.startswith('clavicle'): return 2
    if n.startswith('ball'): return SRC.index('foot'+s)
    return SRC.index('hand'+s)
W=np.zeros((N,17))
for k,l in json.load(open(B+'rigs/standard/weights.game_engine.json'))['weights'].items():
    for i,x in l: W[i,bone(k)]+=x
W/=np.maximum(W.sum(1,keepdims=True),1e-9)
rig=json.load(open(B+'rigs/standard/rig.game_engine.json')); rig=rig.get('bones',rig)
def joints(v):
    o=[]
    for n in SRC:
        h=rig[n]['head']; idx=np.unique(G[h['cube_name']]) if h['strategy']=='CUBE' else h.get('vertex_indices') or [h['vertex_index']]
        o.append(v[idx].mean(0))
    return np.array(o)
vg=json.load(open(B+'mesh_metadata/basemesh_vertex_groups.json')); print([k for k in vg if not k.startswith(('joint','helper'))])
ids=lambda k: np.concatenate([np.arange(a,b+1) for a,b in vg[k]])
F=body('female'); M=body('male'); J=joints(F); dom=W.argmax(1)
nb=lambda faces:(lambda d:[[d[a].update([b,c]) for a,b,c in [(q[i],q[i-1],q[(i+1)%len(q)]) for i in range(len(q))]] for q in faces] and d)(defaultdict(set))
def normals(v,f):
    n=np.zeros_like(v); a,b,c,d=[v[f[:,i]] for i in range(4)]; fn=np.cross(c-a,d-b)
    for i in range(4): np.add.at(n,f[:,i],fn)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def cloth(v,f,it,off,wr=.0,edge=25):
    v=v.copy(); n0=normals(v,f); d=nb(f); k=np.array(sorted(d)); L=[np.array(list(d[i])) for i in k]
    v+=n0*.004
    for _ in range(it):
        s=np.array([v[l].mean(0) for l in L]); v[k]=v[k]*.45+s*.55
    n=normals(v,f); p=v; w=np.sin(p[:,1]*46+np.sin(p[:,0]*31+p[:,2]*22)*1.7)*np.sin(p[:,1]*17+p[:,0]*40)*wr
    o=off(v) if callable(off) else off; v+=n*(o+w)[:,None] if isinstance(o,np.ndarray) else n*(w+o)[:,None]
    # giysi tenin içine batmasın: özgün yüzeyin en az 4 mm dışında kalsın
    # dikişler: açık kenarlar kendi hattı boyunca düzleştirilir
    E=defaultdict(int)
    for q in f:
        for i in range(len(q)):
            a,b=q[i-1],q[i]
            if a!=b: E[(min(a,b),max(a,b))]+=1
    bd=defaultdict(set)
    for (a,b),c in E.items():
        if c==1: bd[a].add(b); bd[b].add(a)
    bk=[i for i in bd if len(bd[i])==2]
    if bk:
        A=np.array([list(bd[i]) for i in bk])
        for _ in range(edge): v[bk]=v[bk]*.4+v[A].mean(1)*.6
    return v
T=G['helper-tights']; Y=F[:,1]; cy=Y[T].mean(1); dT=np.array([np.bincount(dom[q],minlength=17).argmax() for q in T])
waist=J[0,1]+.04
def armT(v,j,a,b): d=j[b]-j[a]; return ((v-j[a])@d)/(d@d)
foreT=np.where(np.isin(dom,[6,7]),armT(F,J,6,7),armT(F,J,9,10))
isArm=np.isin(dT,[5,6,7,8,9,10])
shirtF=T[((np.isin(dT,[0,1,2,3])&(cy>waist-.06)&(cy<J[3,1]+.035))|np.isin(dT,[5,8])|(np.isin(dT,[6,9])&(foreT[T].mean(1)<.55)))]
pantsF=T[(np.isin(dT,[0,1,11,12,14,15])&(cy<waist+.055)&(cy>.085))]
shoeF=T[(np.isin(dT,[12,13,15,16])&(cy<.125))]
SK=G['helper-skirt']; skirtF=SK[Y[SK].mean(1)>.40]
bf=G['body']; dB=np.array([np.bincount(dom[q],minlength=17).argmax() for q in bf]); by=Y[bf].mean(1)
headF=bf[np.isin(dB,[3,4])|(np.isin(dB,[2])&(by>J[3,1]-.05))]; armF=bf[np.isin(dB,[7,10])|(np.isin(dB,[6,9])&(foreT[bf].mean(1)>.35))]; legF=bf[np.isin(dB,[12,15])|(np.isin(dB,[11,14])&(by<.62))|np.isin(dB,[13,16])]
apS=SK[(F[SK][:,:,2].mean(1)>np.abs(F[SK][:,:,0]).mean(1)*.75-.02)&(Y[SK].mean(1)>.50)&(Y[SK].mean(1)<1.03)]
bib=T[(np.isin(dT,[0,1,2])&(cy>waist)&(cy<J[2,1]+.16)&(F[T][:,:,2].mean(1)>.03)&(np.abs(F[T][:,:,0]).max(1)<.115))]
eyeF=np.concatenate([G['helper-l-eye'],G['helper-r-eye']]); lashF=np.concatenate([G[k] for k in G if 'eyelash' in k])
def parts(v):
    hem=lambda p:.013+.012*np.clip((.35-p[:,1])/.35,0,1)
    return {'head':v,'arms':v,'legs':v,'eyes':v,'lash':v,'shirt':cloth(v,shirtF,5,lambda p:.0125-.009*np.clip((waist+.02-p[:,1])/.03,0,1),.003),'pants':cloth(v,pantsF,4,hem,.003),'shoes':cloth(v,shoeF,3,.012),'skirt':cloth(v,skirtF,3,.012,.003),'apron':cloth(v,apS,3,.026,.002,4),'bib':cloth(v,bib,5,.0225,.001,3)}
FC={'head':headF,'arms':armF,'legs':legF,'eyes':eyeF,'lash':lashF,'shirt':shirtF,'pants':pantsF,'shoes':shoeF,'skirt':skirtF,'apron':apS,'bib':bib}
pf,pm=parts(F),parts(M); lips=np.zeros(N); 
if 'lips' in vg: lips[ids('lips')]=1
scalp=np.zeros(N)
if 'scalp' in vg: scalp[ids('scalp')]=1
out=b''; meta={'bones':BN,'parent':PAR,'joints':[joints(F).round(4).tolist(),joints(M).round(4).tolist()],'parts':{}}
def add(a):
    global out; o=len(out); out+=a.tobytes(); out+=b'\0'*(-len(out)%4); return [o,int(a.size)]
for k,f in FC.items():
    f=np.array(f); u,inv=np.unique(f,return_inverse=True); q=inv.reshape(f.shape); tri=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]); tri=tri[(tri[:,0]!=tri[:,1])&(tri[:,1]!=tri[:,2])&(tri[:,0]!=tri[:,2])]
    w=W[u]; ix=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,ix,1); ww/=ww.sum(1,keepdims=True); m={'n':len(u),'i':add(tri.astype(np.uint16)),'b':add(ix.astype(np.uint8)),'w':add((ww*255).round().astype(np.uint8)),'p':[add((p[k][u]*10000).round().astype(np.int16)) for p in (pf,pm)]}
    if k=='head': m['t']=add(np.stack([lips[u],scalp[u]],1).astype(np.uint8))
    meta['parts'][k]=m; print(k,len(u),len(tri))
j=json.dumps(meta,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); open('assets/person.bin','wb').write(struct.pack('<I',len(j))+j+out); print(len(out))
