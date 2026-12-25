# Cale les lignes calculées sur la peinture visible (extrait de la page d'accueil seulement)
import sys,cv2,numpy as np
sys.path.insert(0,r"C:\Users\verhi\Desktop\ciprio-lab")
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter1d,map_coordinates,median_filter
from scipy.optimize import least_squares
from etape2_essai import images_suivies,transfo
from fenetre import VIDEO,I0,KM,KN,K0,K1,temps
L,W=105.,66.;M=sys.argv[1];K=np.arange(KM,KN+1);i0=I0
E=images_suivies("_suivi_br/castanet",temps(KM)-3,temps(KN)-temps(KM)+6);I=np.array([e["i"] for e in E])
def flux(r):
    ids=[k for k in r if all(str(k) in e["points"] for e in E)]
    H=np.array([np.linalg.inv(transfo(e["points"],L,W,ids)) for e in E]);H/=H[:,2:,2:]
    return CubicSpline(I,H.reshape(-1,9))(K*2+i0).reshape(-1,3,3)
HH=[flux(range(20)),flux(range(13,33))]
def proj(H,P):
    q=np.c_[P,np.ones(len(P))]@H.T;return q[:,:2]/q[:,2:]
def modele(rx,ry):   # (points terrain, tangente, côté)
    out=[]
    for c,(a,b) in ((0,(90,270)),(1,(-90,90))):
        t=np.radians(np.linspace(a,b,150));out.append((np.c_[52.5+rx*np.cos(t),33+ry*np.sin(t)],c))
        x=np.arange(0,52,.7) if c==0 else np.arange(53,105,.7);out.append((np.c_[x,x*0],c))
        s=(0,1) if c==0 else (105,-1);y=np.arange(12.84,53.2,.4)
        out.append((np.c_[y*0+s[0]+s[1]*16.5,y],c));out.append((np.c_[s[0]+s[1]*np.arange(0,16.5,.4),np.arange(0,16.5,.4)*0+53.16],c));out.append((np.c_[s[0]+s[1]*np.arange(0,16.5,.4),np.arange(0,16.5,.4)*0+12.84],c))
    y=np.arange(0,66,.4);out.append((np.c_[y*0+52.5,y],0));return out
cap=cv2.VideoCapture(VIDEO);cap.set(1,i0+2*int(K[0]))
ker=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9));OBS=[]
def mesure(R,H,mod,por=9):
    A,B,N=[],[],[]
    for P,c in mod:
        q=proj(H[c],P);d=np.gradient(q,axis=0);n=np.c_[-d[:,1],d[:,0]]/(np.hypot(*d.T)[:,None]+1e-6)
        ok=(q[:,0]>8)&(q[:,0]<1270)&(q[:,1]>200)&(q[:,1]<710);u=np.arange(-por,por+.1,.5)
        X=q[:,None]+n[:,None]*u[None,:,None];v=map_coordinates(R,[X[...,1],X[...,0]],order=1,mode="constant")
        v=np.apply_along_axis(lambda z:np.convolve(z,np.ones(7)/7,"same"),0,v)          # moyenne le long de la ligne
        k=v.argmax(1);m=v.max(1);good=ok&(m>2.2*np.median(v,1)+3)
        A.append(P[good]);B.append((q+n*u[k][:,None])[good]);N.append(np.c_[n[good],np.full(good.sum(),c)])
    return np.vstack(A),np.vstack(B),np.vstack(N)
Rs=[]
for k in K:
    ok,f=cap.read();cap.grab();g=cv2.cvtColor(cv2.resize(f,(1280,720)),6);Rs.append(cv2.morphologyEx(g,cv2.MORPH_TOPHAT,ker))
mod=modele(8.75,9.0);C=np.zeros((len(K),6))
def app(p,q):        # petite correction affine de l'image (centrée)
    x=(q[:,0]-640)/640;y=(q[:,1]-430)/200;return q+np.c_[p[0]+p[1]*x+p[2]*y,p[3]+p[4]*x+p[5]*y]
res=[]
for t in range(2):   # 2 passes ; correction lissée dans le temps
    for j in range(len(K)):
        base=[HH[0][j],HH[1][j]]
        P,B,N=mesure(Rs[j].astype(np.float32),base,mod,12)
        q=np.where(N[:,2:3]==0,proj(base[0],P),proj(base[1],P))
        fun=lambda p:np.r_[((app(p,q)-B)*N[:,:2]).sum(1),.8*p]
        s=least_squares(fun,C[j],loss="soft_l1",f_scale=1.);C[j]=s.x
        if t==1:res.append(np.median(np.abs(((app(C[j],q)-B)*N[:,:2]).sum(1))))
    C=gaussian_filter1d(median_filter(C,(7,1)),2,axis=0)
print("mauvaises images",[int(K[j]) for j in np.flatnonzero(np.array(res)>1.8)]);print("correction px max",np.abs(C).max(0).round(1),"écart médian à la peinture",np.median(res).round(2),"pire",max(res).round(2))
np.savez(M+"/lignes.npz",C=C,H0=HH[0],H1=HH[1],K=K)
cap.set(1,0);T=[]
for k in np.linspace(K0,K1,16).astype(int):
    j=k-KM;cap.set(1,i0+2*k);im=cv2.resize(cap.read()[1],(1280,720));im=cv2.convertScaleAbs(im,alpha=1.3,beta=10)
    for P,c in mod:
        q=app(C[j],proj(HH[c][j],P));cv2.polylines(im,[np.int32(q*4)],0,(80,80,255),1,16,2)
    cv2.putText(im,str(k),(10,700),0,1,(255,255,255),2);T.append(im[290:720])
cv2.imwrite(M+"/f.jpg",np.vstack([np.hstack(T[i:i+2]) for i in range(0,16,2)]),[1,85])
