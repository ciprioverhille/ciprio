import sys,json,cv2,numpy as np
sys.path.insert(0,r"C:\Users\verhi\Desktop\ciprio-lab")
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import linear_sum_assignment
from etape2_essai import images_suivies,transfo
from etape2_couleurs import trier,hex_lab
z=np.load(sys.argv[1]); det=z["det"]; i0=int(z["i0"]); N=int(z["N"]); L,W=105.,66.
E=images_suivies("_suivi_br/castanet",4389,24)
I=np.array([e["i"] for e in E]); 
fr=np.arange(0,N,2)+i0
def H_de(ids):
    ids=[k for k in ids if all(str(k) in e["points"] for e in E)]
    H=[np.linalg.inv(transfo(e["points"],L,W,ids)) for e in E]
    H=np.array([h/h[2,2] for h in H]); return H,ids
HG,a=H_de(range(0,20)); HD,b=H_de(range(13,33)); print("reperes",a,b)
def interp(H):   # interpole l'image d'un quadrillage du terrain, puis refait H
    G=np.array([[x,y] for x in (20.,52.5,85.) for y in (5.,33.,61.)]); return H
def proj(H,P):
    q=np.c_[P,np.ones(len(P))]@H.T; w=q[:,2]; return q[:,:2]/w[:,None],w
# H interpolés : composantes (H normalisée) lissées en temps
def flux(H):
    return CubicSpline(I,H.reshape(len(H),9),axis=0)(fr).reshape(-1,3,3)
hg,hd=flux(HG),flux(HD)
def seg(p,q,s=1.):
    n=max(2,int(np.hypot(q[0]-p[0],q[1]-p[1])/s)+1); return np.linspace(p,q,n)
def ell(c,a0,a1):
    t=np.radians(np.linspace(a0,a1,61)); return np.c_[c[0]+np.where(np.cos(t)<0,8.65,8.9)*np.cos(t),c[1]+8.95*np.sin(t)]
def arc(c,r,a0,a1): 
    t=np.radians(np.linspace(a0,a1,41)); return np.c_[c[0]+r*np.cos(t),c[1]+r*np.sin(t)]
cy=W/2; Ls=[]
for sg,x0 in ((1,0.),(-1,L)):
    X=lambda d:x0+sg*d; m=L/2
    Ls+= [seg((X(0),0),(X(0),W)),seg((X(0),0),(m,0)),seg((X(0),W),(m,W)),
      seg((X(0),cy-20.16),(X(16.5),cy-20.16)),seg((X(16.5),cy-20.16),(X(16.5),cy+20.16)),seg((X(16.5),cy+20.16),(X(0),cy+20.16)),
      seg((X(0),cy-9.16),(X(5.5),cy-9.16)),seg((X(5.5),cy-9.16),(X(5.5),cy+9.16)),seg((X(5.5),cy+9.16),(X(0),cy+9.16)),
      arc((X(11),cy),9.15,-53,53) if sg==1 else arc((X(11),cy),9.15,127,233),
      ell((m,cy),90,270) if sg==1 else ell((m,cy),-90,90)]
Ls.append(seg((L/2,0),(L/2,W)))
cote=[0]*11+[1]*11+[0]
lignes=[]
sgref=np.sign(proj(hg[0],np.array([[52.5,33.]]))[1][0])
for k in range(len(fr)):
    out=[]
    for P,c in zip(Ls,cote):
        q,w=proj((hg,hd)[c][k],P); cur=[]
        for (x,y),ww in zip(q,w):
            if ww*sgref>0 and -60<x<1340 and -60<y<780: cur+= [round(float(x),1),round(float(y),1)]
            else:
                if len(cur)>2: out.append(cur)
                cur=[]
        if len(cur)>2: out.append(cur)
    lignes.append(out)
# personnes -> mètres
k=(det[:,0]//2).astype(int); pied=np.c_[(det[:,1]+det[:,3])/2,det[:,4]]
def met(H,p):
    return proj(np.linalg.inv(H),p)[0]
M=np.zeros((len(det),2))
for f in range(len(fr)):
    s=k==f; g=met(hg[f],pied[s]); d=met(hd[f],pied[s]); M[s]=np.where((g[:,0]<=L/2)[:,None],g,d)
hh=det[:,4]-det[:,2]
ok=(M[:,0]>-.3)&(M[:,0]<L+.3)&(M[:,1]>.35)&(M[:,1]<W+.3)
# proche du bas : pieds hors image
ok&=det[:,4]<715
D=np.c_[k,det[:,1:5],M,det[:,5:8],det[:,8]][ok]
eq,_=trier(D,hex_lab("#e6df1e"),hex_lab("#2348a8"),L,W)
# suivi image (px)
tr=[];act=[]
for f in range(len(fr)):
    J=np.flatnonzero(D[:,0]==f); act=[t for t in act if f-t[-1][0]<=12]
    prendre={}
    if act and len(J):
        C=np.zeros((len(act),len(J)))
        for a,t in enumerate(act):
            g,j=t[-1]; p=D[j,5:7].copy(); v=0
            if len(t)>4:
                g2,j2=t[-5]; v=(D[j,5:7]-D[j2,5:7])/(g-g2)
            p=p+v*(f-g); d=np.hypot(*(D[J,5:7]-p).T); 
            hr=np.abs(np.log((D[J,4]-D[J,2])/(D[j,4]-D[j,2])))
            C[a]=d+3*hr+3*(eq[J]!=eq[j]); C[a][d>1.2+.25*(f-g)]=99
        for a,b in zip(*linear_sum_assignment(C)):
            if C[a,b]<8: act[a].append((f,J[b])); prendre[b]=1
    for b,j in enumerate(J):
        if b not in prendre and D[j,10]>.4: t=[(f,j)]; tr.append(t); act.append(t)
# arbitre : torse sans couleur
def terne(t): 
    j=[x[1] for x in t]; return float(np.median(np.hypot(D[j,8]-128,D[j,9]-128))),float(np.median(D[j,7]))
# recoller les morceaux d'un même joueur
tr=[t for t in tr if len(t)>=6]; tr.sort(key=lambda t:t[0][0]); maj=lambda t:np.bincount(eq[[x[1] for x in t]],minlength=3).argmax()
ch=True
while ch:
    ch=False
    for a in tr:
        best=None
        for b in tr:
            g=b[0][0]-a[-1][0]
            if b is a or not 0<g<=30 or maj(a)!=maj(b): continue
            d=np.hypot(*(D[a[-1][1],5:7]-D[b[0][1],5:7]))
            if d<1+.25*g and (best is None or d<best[0]): best=(d,b)
        if best: a+=best[1]; tr=[t for t in tr if t is not best[1]]; ch=True; break
# doublons : la plus courte disparaît
sup=set()
for a in range(len(tr)):
    for b in range(len(tr)):
        if a==b or a in sup or b in sup or len(tr[a])<len(tr[b]): continue
        A=dict(tr[a]); c=[(A[f],j) for f,j in tr[b] if f in A]
        if len(c)>.35*len(tr[b]) and np.median([np.hypot(*(D[i,5:7]-D[j,5:7])) for i,j in c])<1.3 and maj(tr[a])==maj(tr[b]): sup.add(b)
tr=[t for i,t in enumerate(tr) if i not in sup]
J=[]
for t in tr:
    if len(t)<18: continue
    f=np.array([x[0] for x in t]); j=np.array([x[1] for x in t])
    e=np.bincount(eq[j],minlength=3); eqt=int(e.argmax()); 
    if e[2]>0 and eqt==2 and max(e[0],e[1])>.3*len(j): eqt=int(e[:2].argmax())
    print(len(J),f[0],len(t),eqt,terne(t))
    eqt=2 if len(J) in (6,20) else (1 if eqt==2 or terne(t)[0]<7 else eqt)   # arbitre reconnu à l'oeil sur cet extrait
    F=np.arange(f[0],f[-1]+1); V=np.stack([np.interp(F,f,D[j,c]) for c in range(1,7)],1)
    V=gaussian_filter1d(V,1.6,axis=0,mode="nearest"); V[:,4:]=gaussian_filter1d(V[:,4:],3,axis=0,mode="nearest")
    J.append(dict(e=eqt,d=int(F[0]),p=[[round(float((v[0]+v[2])/2),1),round(float(v[3]),1),round(float(v[2]-v[0]),1),round(float(v[3]-v[1]),1),round(float(v[4]),2),round(float(v[5]),2)] for v in V]))
ordre=sorted(range(len(J)),key=lambda i:-len(J[i]["p"])); jeter=set()
for a_,a in enumerate(ordre):
    if a in jeter: continue
    for b in ordre[a_+1:]:
        A,Bb=J[a],J[b]
        if b in jeter or (A["e"]!=Bb["e"]): continue
        n=[f for f in range(max(A["d"],Bb["d"]),min(A["d"]+len(A["p"]),Bb["d"]+len(Bb["p"]))) if A["p"][f-A["d"]] and Bb["p"][f-Bb["d"]] and np.hypot(A["p"][f-A["d"]][4]-Bb["p"][f-Bb["d"]][4],A["p"][f-A["d"]][5]-Bb["p"][f-Bb["d"]][5])<1.7]
        if len(n)>.4*len(Bb["p"]): jeter.add(b)
        elif n:
            for f in range(n[0],n[-1]+1): Bb["p"][f-Bb["d"]]=None
J=[x for i,x in enumerate(J) if i not in jeter]
print(len(J),"pistes",[(x["e"],x["d"],len(x["p"])) for x in J])
json.dump(dict(ips=29.9700305/2,n=len(fr),lignes=lignes,joueurs=J),open(sys.argv[2],"w"),separators=(",",":"))
champ=[]
for f in range(len(fr)):
    ys=np.linspace(719,200,60); out=[]
    for x in (0.,1279.):
        P=np.c_[np.full(60,x),ys]; g=met(hg[f],P); d=met(hd[f],P); q=np.where((g[:,0]<=L/2)[:,None],g,d); e=[]
        for a,b in q:
            if len(e) and (b>e[-1][1]+.01 or abs(a)>400): break
            e.append([round(float(a),1),round(float(b),1)])
            if b<-3: break
        out.append(e)
    champ.append(out[0]+out[1][::-1])
B=126; pts=[proj(hg[B],np.array([p]))[0][0].round(1).tolist() for p in [(52.5,0),(52.5,cy-8.95),(52.5,cy+8.95),(52.5-8.62,cy),(52.5+8.62,cy)]]
json.dump(dict(ips=29.9700305/2,n=len(fr),lignes=lignes,joueurs=J,champ=champ,clics=pts),open(sys.argv[2],"w"),separators=(",",":"))
c=cv2.VideoCapture("NOUVELLES_VIDEOS/US Castanet - Colomiers.mp4");T=[]
for f in (10,90,125,170,210,245):
    c.set(1,int(fr[f]));_,im=c.read(); im=cv2.resize(im,(1280,720))
    for l in lignes[f]: cv2.polylines(im,[np.int32(np.array(l).reshape(-1,2))],0,(255,255,255),1,16)
    for n,x in enumerate(J):
        g=f-x["d"]
        if 0<=g<len(x["p"]) and x["p"][g]: p=x["p"][g]; cv2.ellipse(im,(int(p[0]),int(p[1])),(int(p[3]*.35),int(p[3]*.12)),0,0,360,[(0,230,255),(255,120,40),(0,0,255)][x["e"]],2,16); cv2.putText(im,str(n),(int(p[0]),int(p[1]-p[3]-4)),0,.4,(255,255,255),1)
    T.append(im)
cv2.imwrite(sys.argv[3],np.vstack([np.hstack(T[i:i+2]) for i in (0,2,4)]),[1,85])
