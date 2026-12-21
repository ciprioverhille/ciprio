# Joueurs désignés à l'oeil sur 12 images repères, positions entre les deux par la détection.
import sys,json,pickle,numpy as np
from scipy.ndimage import gaussian_filter1d,median_filter
from scipy.optimize import linear_sum_assignment
M=sys.argv[1];Q=pickle.load(open(M+"/pistes.pkl","rb"));D,eq,X,H=Q["D"],Q["eq"],Q["X"],Q["H"];k0,k1=40,210
KA=[42,56,70,84,98,112,126,140,154,170,190,210]
N=None
A={ # équipe, pieds (x, y) dans la bande 1920 px à chaque image repère
"B12":(1,[(118,225),(25,220)]),
"B6":(1,[(399,170),(330,162),(241,163),(107,162)]),
"Y1":(0,[(511,172),(447,163),(367,165),(250,165),(115,167)]),
"B18":(1,[(541,115),(522,110),(478,106),(377,105),(257,108),(127,112),(36,107),(10,114)]),
"Y11":(0,[(962,120),(990,108),(1080,108),(1096,95),(1045,106),(970,96),(903,88),(877,89),(824,91),(736,90),(553,91),(377,100)]),
"Bq":(1,[(975,118),(1012,112),(1103,105),(1130,100),(1131,102),(1160,95),(1188,77),(1232,77),(1186,86),(1200,78),(1214,80),(1083,110)]),
"AR":(2,[(1040,183),(1080,172),(1118,170),(1094,170),(1047,162),(1018,154),(1036,165),(1090,144),(1125,146),(1152,145),(1094,148),(855,165)]),
"B10":(1,[(1082,152),(1017,148),(962,134),(864,128),(750,120),(645,113),(563,109),(531,111),(484,115),(437,111),(330,120),(198,135)]),
"B8":(1,[(1070,265),(1042,255),(992,246),(880,240),(741,235),(614,226),(517,218),(476,220),(437,220),(446,212),(430,214),(383,200)]),
"Y2":(0,[(1343,142),(1281,135),(1243,133),(1207,120),(1092,95),(1048,83),(1028,72),(1080,65),(1124,68),(1175,72),(1092,83),(922,88)]),
"Y10":(0,[(1336,255),(1250,226),(1133,209),(1005,194),(880,184),(782,169),(713,157),(712,157),(690,160),(671,157),(594,161),(510,167)]),
"Y8":(0,[(1567,246),(1452,218),(1366,192),(1274,173),(1188,155),(1112,140),(1069,121),(1100,115),(1119,100),(1128,109),(1080,114),(905,130)]),
"BR":(1,[(1648,100),(1495,95),(1373,92),(1288,77),(1170,82),(1040,80),(950,78),(963,82),(988,95),(975,91),(911,96),(801,114)]),
"Y3":(0,[(1698,133),(1541,115),(1390,108),(1238,107),(1186,102),(1190,95),(1231,82),(1250,80),(1235,76),(1236,74),(1133,73),(1041,82)]),
"Y5":(0,[N,N,N,(1792,218),(1658,198),(1572,179),(1540,163),(1561,155),(1549,153),(1520,156),(1455,150),(1411,167)]),
"B9":(1,[N,N,N,(1782,210),(1632,188),(1537,167),(1497,157),(1522,152),(1531,158),(1505,160),(1396,148),(1168,140)]),
"Y4":(0,[N,N,N,(1856,175),(1732,153),(1625,136),(1567,120),(1574,115),(1566,98),(1545,107),(1341,96),(1092,103)]),
}
def pr(h,P):
    q=np.c_[P,np.ones(len(P))]@h.T;return q[:,:2]/q[:,2:]
def met(k,p):
    p=np.array([p],float);g=pr(np.linalg.inv(H[0][k-30]),p)[0];d=pr(np.linalg.inv(H[1][k-30]),p)[0];return g if g[0]<=52.5 else d
def img(k,x):return pr(H[0 if x[0]<=52.5 else 1][k-30],np.array([x]))[0]
nom=list(A);F=np.arange(k0,k1+1);G={}
for n in nom:
    e,L=A[n];a=[(k,met(k,(p[0]/1.5,(p[1]+425)/1.5))) for k,p in zip(KA,L) if p]
    f=[k for k,_ in a];m=np.array([x for _,x in a])
    G[n]=dict(e=e,f=f,m=m,p=np.stack([np.interp(F,f,m[:,i]) for i in (0,1)],1),d=max(k0,f[0]-(2 if f[0]==42 else 13)),fin=k1 if f[-1]==210 else min(k1,f[-1]+13))
    if f[0]>42:  # entre dans l'image : prolonger vers l'arrière à vitesse constante
        v=(m[1]-m[0])/(f[1]-f[0]);b=F<f[0];G[n]["p"][b]=m[0]+v*(F[b]-f[0])[:,None]
    if f[-1]<210:
        v=(m[-1]-m[-2])/(f[-1]-f[-2]);b=F>f[-1];G[n]["p"][b]=m[-1]+v*(F[b]-f[-1])[:,None]
haut=lambda y:np.interp(y,ys,hs)
b=D[:,8]>.6;o=np.argsort(D[b,4]);ys=D[b,4][o][::25];hh=(D[:,4]-D[:,2])[b][o];hs=np.array([np.median(hh[i:i+60]) for i in range(0,len(hh),25)])
ref={n:G[n]["p"].copy() for n in nom};nb={}
for tour in range(3):
    got={n:{} for n in nom}
    for k in F:
        J=np.flatnonzero((D[:,0]==k));act=[n for n in nom if G[n]["d"]<=k<=G[n]["fin"]]
        if not len(J):continue
        C=np.full((len(act),len(J)),50.)
        for i,n in enumerate(act):
            z=ref[n][k-k0];dm=np.hypot(X[J,0]-z[0],(X[J,1]-z[1])*.6);w=min(abs(k-a) for a in G[n]["f"]);lim=(.9+.09*w) if tour==0 else 1.0
            c=dm+1.5*((eq[J]==0)!=(G[n]["e"]==0))-.4*D[J,8];c[dm>lim]=50;c[(eq[J]==0)!=(G[n]["e"]==0)]=50;C[i]=c
        for i,j in zip(*linear_sum_assignment(C)):
            if C[i,j]<50:got[act[i]][k]=J[j]
    for n in nom:
        g=G[n];pts={k:X[j] for k,j in got[n].items()}
        for k,m in zip(g["f"],g["m"]):                      # l'image repère fait foi
            pts[k]=m if k not in pts or np.hypot(*(pts[k]-m))>.9 else pts[k]
        f=np.array(sorted(pts));Y=np.array([pts[k] for k in f])
        for _ in range(2):                                   # retirer les sauts
            t=np.stack([median_filter(Y[:,i],9,mode="nearest") for i in (0,1)],1);ok=(np.hypot(*(Y-t).T)<1.1)|np.isin(f,g["f"]);f,Y=f[ok],Y[ok]
        z=np.stack([np.interp(F,f,Y[:,i]) for i in (0,1)],1)
        if g["f"][0]>42:q=F<f[0];z[q]=ref[n][q]-ref[n][f[0]-k0]+Y[0]
        if g["f"][-1]<210:q=F>f[-1];z[q]=ref[n][q]-ref[n][f[-1]-k0]+Y[-1]
        ref[n]=gaussian_filter1d(z,2.2,axis=0,mode="nearest");nb[n]=len(f)
S=[]
for i,n in enumerate(nom):
    g=G[n];s=slice(g["d"]-k0,g["fin"]-k0+1);y=ref[n][s];v=[]
    for a,k in zip(y,F[s]):
        p=img(k,a);h=float(haut(p[1]));v.append((p[0],p[1],h*.45,h))
    v=np.array(v);ok=(v[:,0]>-25)&(v[:,0]<1305);a=np.flatnonzero(ok);s0,s1=a[0],a[-1]+1
    S.append(dict(id=i,nom=n,e=g["e"],d=g["d"]+int(s0),v=v[s0:s1],y=y[s0:s1],n=nb[n]))
    print(n,S[-1]["d"],S[-1]["d"]+s1-s0-1,"vus",nb[n],"vitesse max m/s",round(float(np.hypot(*(y[5:]-y[:-5]).T).max()*29.97/10),1))
for j,t in enumerate(t for t in Q["S"] if t["id"] in (6,19,24)):   # les trois joueurs proches, déjà bons
    q=k1-t["d"]+1;S.append(dict(id=len(nom)+j,nom="P%d"%j,e=t["e"],d=t["d"],v=t["v"][:q],y=t["y"][:q],n=t["n"]))
pickle.dump(dict(S=S,H=H,D=D,eq=eq,X=X),open(M+"/bons.pkl","wb"))
