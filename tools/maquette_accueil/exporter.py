import sys,json,pickle,cv2,numpy as np
from fenetre import K0,K1,KM
M,O=sys.argv[1:3];Q=pickle.load(open(M+"/bons.pkl","rb"));H=Q["H"];k0,k1=K0,K1;KS=np.arange(k0,k1+1)
def pr(h,P):
    q=np.c_[P,np.ones(len(P))]@h.T;return q[:,:2]/q[:,2:]
def met(k,P):
    g=pr(np.linalg.inv(H[0][k-KM]),P);d=pr(np.linalg.inv(H[1][k-KM]),P);return np.where((g[:,0]<=52.5)[:,None],g,d)
seg=lambda a,b,n:np.c_[np.linspace(a[0],b[0],n),np.linspace(a[1],b[1],n)]
mod=[]
for c,(a,b) in ((0,(90,270)),(1,(-90,90))):
    t=np.radians(np.linspace(a,b,61));mod.append((np.c_[52.5+8.75*np.cos(t),33+9*np.sin(t)],c))
    s,z=(0,1) if c==0 else (105,-1);mod.append((seg((52.5,0),(s,0),40),c))
    mod+=[(seg((s,12.84),(s+z*16.5,12.84),14),c),(seg((s+z*16.5,12.84),(s+z*16.5,53.16),30),c),(seg((s+z*16.5,53.16),(s,53.16),14),c)]
    t=np.linspace(-.927,.927,15);mod.append((np.c_[s+z*(11+9.15*np.cos(t)),33+9.15*np.sin(t)],c))
mod.append((seg((52.5,0),(52.5,66),50),0))
def px(k,P,c):
    q=pr(H[c][k-KM],P);w=(np.c_[P,np.ones(len(P))]@H[c][k-KM].T)[:,2];ref=(np.array([52.5,20,1.])@H[c][k-KM].T)[2]
    q[(w*np.sign(ref))<=1e-6]=np.nan;return q
def coupe(q):
    ok=np.isfinite(q[:,0])&(q[:,0]>-90)&(q[:,0]<1370)&(q[:,1]>150)&(q[:,1]<800);o=[];z=[]
    for p,g in zip(q,ok):
        if g:z+=[round(float(p[0]),1),round(float(p[1]),1)]
        else:
            if len(z)>2:o.append(z)
            z=[]
    if len(z)>2:o.append(z)
    return o
A=[[px(k,P,c) for P,c in mod] for k in KS];lignes=[]
for i in range(2*len(KS)-1):                      # une position par image de la vidéo
    a=A[i//2];b=A[(i+1)//2];lignes.append([z for u,v in zip(a,b) for z in coupe((u+v)/2)])
champ=[]
for k in KS:
    r=np.arange(300,633,6.);g=met(k,np.c_[r*0,r]);d=met(k,np.c_[r*0+1280,r]);b=met(k,np.c_[np.linspace(0,1280,20),np.full(20,632.)])
    g=g[(g[:,1]>0)&(g[:,1]<66)];d=d[(d[:,1]>0)&(d[:,1]<66)]
    pts=np.vstack([[g[0,0],0],g,b,d[::-1],[d[0,0],0]]);champ.append([[round(float(np.clip(x,0,105)),1),round(float(np.clip(y,0,66)),1)] for x,y in pts])
J=[]                                              # une fiche par joueur ; null = hors de l'image
for n in dict.fromkeys(s["nom"] for s in Q["S"]):
    p={}
    for s in Q["S"]:
        if s["nom"]==n:p|={s["d"]+i:[round(float(a),1) for a in v]+[round(float(a),2) for a in y] for i,(v,y) in enumerate(zip(s["v"],s["y"])) if k0<=s["d"]+i<=k1}
    d=min(p);J.append(dict(nom=n,e=next(s["e"] for s in Q["S"] if s["nom"]==n),d=d-k0,p=[p.get(k) for k in range(d,max(p)+1)]))
ka=246;c=[px(ka,np.array([p]),q)[0] for p,q in (((52.5,0),0),((52.5,24),0),((52.5,42),0),((43.75,33),0),((61.25,33),1))]
L0=236                                            # lignes : seulement le passage montré par le tutoriel (images de la vidéo)
json.dump(dict(ips=29.9700305/2,n=len(KS),arret=ka-k0,l0=L0,lignes=lignes[L0:L0+200],joueurs=J,champ=champ,clics=[[round(float(a),1) for a in q] for q in c]),open(O+"/suivi.json","w"),separators=(",",":"))
print("clics",np.round(c),"lignes",len(lignes))
