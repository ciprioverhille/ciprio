import sys,json,glob,os,cv2,numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import linear_sum_assignment
from fenetre import KM,KN
M=sys.argv[1];Z=np.load(M+"/lignes.npz");K=Z["K"];C=Z["C"];L,W=105.,66.;k0,k1=KM+2,KN-2
def A(p):
    a,b=p[1]/640,p[2]/200;c,d=p[4]/640,p[5]/200
    return np.array([[1+a,b,p[0]-a*640-b*430],[c,1+d,p[3]-c*640-d*430],[0,0,1]])
H=[[A(C[j])@Z[h][j] for j in range(len(K))] for h in ("H0","H1")]
def pr(H,P):
    q=np.c_[P,np.ones(len(P))]@H.T;return q[:,:2]/q[:,2:]
def met(k,P):
    g=pr(np.linalg.inv(H[0][k-KM]),P);d=pr(np.linalg.inv(H[1][k-KM]),P);return np.where((g[:,0]<=L/2)[:,None],g,d)
d1=np.vstack([np.load(f)["det"] for f in sorted(glob.glob(M+"/d1_*.npz"))])
src=[(d1,0)]+[(np.load(f)["det"],1) for f in sorted(glob.glob(M+"/d2_*.npz"))]
D=np.vstack([np.c_[d[:,:9],np.full(len(d),s)] for d,s in src]);D=D[(D[:,0]>=k0)&(D[:,0]<=k1)]
h=D[:,4]-D[:,2];w=D[:,3]-D[:,1];pied=np.c_[(D[:,1]+D[:,3])/2,D[:,4]]
X=np.zeros((len(D),2))
for k in range(k0,k1+1):
    s=D[:,0]==k
    if s.any():X[s]=met(k,pied[s])
ab=D[:,6:8]-128;chroma=np.hypot(*ab.T)
eq=np.where((ab[:,1]>14)&(chroma>16),0,1)   # jaune / pas jaune ; l'arbitre est désigné plus bas
ok=(X[:,0]>-.5)&(X[:,0]<L+.5)&(X[:,1]>.25)&(X[:,1]<W)&(D[:,8]>np.where(D[:,9]==1,.28,.3))&(D[:,4]<717)&(h/w>1.1)
D,X,eq,h=D[ok],X[ok],eq[ok],h[ok]
# spectateurs : pas jaunes, au ras de la touche du fond, immobiles
rx=np.round(X[:,0]/.8);vu={}
for i in np.flatnonzero((eq==1)&(X[:,1]<3.1)):vu.setdefault(int(rx[i]),set()).add(int(D[i,0]))
fixe=lambda i:len(set().union(*[vu.get(int(rx[i])+q,set()) for q in (-1,0,1)]))
sp=np.array([eq[i]==1 and X[i,1]<3.1 and fixe(i)>=(14 if X[i,1]<1.9 else 22) for i in range(len(D))])
D,X,eq,h=D[~sp],X[~sp],eq[~sp],h[~sp]
# taille attendue d'un joueur selon la hauteur des pieds dans l'image ; un corps coupé est prolongé jusqu'aux pieds
bon=(D[:,8]>.55);co=np.polyfit(D[bon,4],h[bon],2)
for _ in range(4):
    e=h[bon]/np.polyval(co,D[bon,4]);u=np.abs(e-1)<.14;co=np.polyfit(D[bon,4][u],h[bon][u],2)
att=lambda b:np.polyval(co,b);rap=h/att(D[:,4])
for i in np.flatnonzero(rap<.74):
    b=np.arange(D[i,2]+20,716,.5);b=b[np.argmin(np.abs(b-D[i,2]-att(b)))];D[i,4]=b;h[i]=b-D[i,2];D[i,8]*=.6
    X[i]=met(int(D[i,0]),np.array([[(D[i,1]+D[i,3])/2,b]]))[0]
ok=(rap<1.4)&(X[:,1]>.25);D,X,eq,h=D[ok],X[ok],eq[ok],h[ok]
# fusion des doublons dans chaque image
garde=[]
for k in range(k0,k1+1):
    J=np.flatnonzero(D[:,0]==k);J=J[np.argsort(-(D[J,8]+.25*((D[J,9]==1)&(h[J]<75))))];pris=[]
    for j in J:
        dup=False
        for i in pris:
            x0,y0=np.maximum(D[i,1:3],D[j,1:3]);x1,y1=np.minimum(D[i,3:5],D[j,3:5]);it=max(0,x1-x0)*max(0,y1-y0)
            a=(D[i,3]-D[i,1])*h[i];b=(D[j,3]-D[j,1])*h[j];iou=it/(a+b-it);inc=it/min(a,b)
            tete=abs(D[i,1]+D[i,3]-D[j,1]-D[j,3])/2<.17*h[i] and abs(D[i,2]-D[j,2])<.16*h[i]
            if tete or iou>(.45 if eq[i]==eq[j] else .7) or (eq[i]==eq[j] and inc>.8):dup=True
        if not dup:pris.append(j)
    garde+=pris
g=np.array(garde);D,X,eq,h=D[g],X[g],eq[g],h[g]
# suivi en mètres, aller
P=[];act=[]
def eqp(t):return np.bincount(eq[[j for _,j in t]],minlength=3).argmax()
def pred(t,k):
    a=[(f,X[j]) for f,j in t[-9:]];f1,x1=a[-1]
    v=(x1-a[0][1])/(f1-a[0][0]) if f1-a[0][0]>=4 else np.zeros(2);n=np.hypot(*v)
    return x1+(v*min(1,.6/n) if n>0 else v)*min(k-f1,12)
for k in range(k0,k1+1):
    J=np.flatnonzero(D[:,0]==k);act=[t for t in act if k-t[-1][0]<=20];pris=set()
    if act and len(J):
        Q=np.array([pred(t,k) for t in act]);G=np.array([k-t[-1][0] for t in act]);dd=X[J][None]-Q[:,None]
        c=np.hypot(dd[...,0],dd[...,1]*.7)+1.6*(np.array([eqp(t) for t in act])[:,None]!=eq[J][None])+.8*np.abs(np.log(h[J][None]/np.array([h[t[-1][1]] for t in act])[:,None]))
        c[c>1.5+.16*G[:,None]]=50
        for a,b in zip(*linear_sum_assignment(c)):
            if c[a,b]<50:act[a].append((k,J[b]));pris.add(b)
    for b,j in enumerate(J):
        if b not in pris:t=[(k,j)];P.append(t);act.append(t)
P=[t for t in P if len(t)>=8]
# recoller
while True:
    best=None
    for a in P:
        for b in P:
            gap=b[0][0]-a[-1][0]
            if a is b or not 0<gap<=45 or eqp(a)!=eqp(b):continue
            d=np.hypot(*(pred(a,b[0][0])-X[b[0][1]]))
            if d<1.8+.07*gap and (best is None or d+.05*gap<best[0]):best=(d+.05*gap,a,b)
    if not best:break
    best[1].extend(best[2]);P=[t for t in P if t is not best[2]]
P=[t for t in P if len(t)>=14];P.sort(key=lambda t:t[0][0])
COR=json.load(open(M+"/cor.json")) if os.path.exists(M+"/cor.json") else {}
ARB=[(180,(43.7,21.5)),(242,(53.8,23)),(310,(62.3,20.6)),(330,(65.6,20.6))]   # arbitre désigné à l'oeil
arb=set()
for k,q in ARB:
    c=[(np.hypot(*(X[j]-q)),n) for n,t in enumerate(P) for f,j in t if f==k and eqp(t)==1]
    if c and min(c)[0]<4:arb.add(min(c)[1])
S=[]
for n,t in enumerate(P):
    f=np.array([a for a,_ in t]);j=[b for _,b in t];F=np.arange(f[0],f[-1]+1)
    V=np.stack([np.interp(F,f,z) for z in ((D[j,1]+D[j,3])/2,D[j,4],D[j,3]-D[j,1],h[j])],1)
    V[:,2:]=gaussian_filter1d(V[:,2:],5,axis=0,mode="nearest");V[:,:2]=gaussian_filter1d(V[:,:2],1.1,axis=0,mode="nearest")
    Y=np.vstack([met(int(k),V[i:i+1,:2]) for i,k in enumerate(F)]);Y=gaussian_filter1d(Y,3,axis=0,mode="nearest")
    S.append(dict(id=n,e=2 if n in arb else int(eqp(t)),d=int(f[0]),v=V,y=Y,n=len(t)))
import pickle;pickle.dump(dict(S=S,H=H,D=D,eq=eq,X=X),open(M+"/pistes.pkl","wb"))
print(len(S),[(s["id"],s["e"],s["d"],s["d"]+len(s["v"])-1,s["n"]) for s in S])
print("détections/image",len(D)/(k1-k0+1),"suivies",sum(s["n"] for s in S)/(k1-k0+1))
