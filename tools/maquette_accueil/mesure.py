import sys,glob,pickle,numpy as np
from scipy.optimize import linear_sum_assignment as lsa
M=sys.argv[1];V=pickle.load(open(M+"/bons.pkl","rb"))["S"];Q=pickle.load(open(M+"/pistes.pkl","rb"))
d1=np.load(M+"/det.npz")["det"].copy();d1[:,0]/=2;d2=np.vstack([np.load(f)["det"] for f in sorted(glob.glob(M+"/d2_*.npz"))])
print("images normales",len(np.unique(d1[:,0])),"pas",np.unique(np.diff(np.unique(d1[:,0])))[:3],"zoom",len(np.unique(d2[:,0])))
ks=np.intersect1d(np.unique(d1[:,0]),np.unique(d2[:,0]));ks=ks[(ks>=40)&(ks<=210)]
def boite(d,s):return d[d[:,8]>s]
def rappel(d,filtre=lambda h:True):
    n=v=0
    for k in ks:
        T=[s["v"][int(k-s["d"])] for s in V if s["d"]<=k<s["d"]+len(s["v"])];T=np.array([t for t in T if 5<t[0]<1275 and t[1]<712 and filtre(t[3])])
        if not len(T):continue
        B=d[d[:,0]==k];n+=len(T)
        if not len(B):continue
        x=(B[:,1]+B[:,3])/2;C=np.maximum(np.abs(x[None]-T[:,:1])/(.35*T[:,3:4]),np.abs(B[:,4][None]-T[:,1:2])/(.35*T[:,3:4]));C[C>1]=99
        a,b=lsa(C);v+=(C[a,b]<=1).sum()
    return v,n,round(100*v/n,1)
loin=lambda h:h<55
for nom,d in (("comme B : 1280, seuil .30",boite(d1,.30)),("zoom seul",boite(d2,.30)),("les deux",np.vstack([boite(d1,.3),boite(d2,.3)]))):print(nom,"| tous",rappel(d),"| loin (<55 px)",rappel(d,loin),"| proches",rappel(d,lambda h:h>=55))
# suivi entièrement automatique (sans la main) contre la vérité
bon=faux=manq=eqf=0
for k in range(40,211):
    T=[(s["v"][k-s["d"]],s["e"]) for s in V if s["d"]<=k<s["d"]+len(s["v"])];A=[(s["v"][k-s["d"]],s["e"]) for s in Q["S"] if s["d"]<=k<s["d"]+len(s["v"])]
    C=np.array([[max(abs(a[0][0]-t[0][0]),abs(a[0][1]-t[0][1]))/(.35*t[0][3]) for a in A] for t in T]);C[C>1]=99;i,j=lsa(C);o=C[i,j]<=1
    bon+=o.sum();manq+=len(T)-o.sum();faux+=len(A)-o.sum();eqf+=sum(T[a][1]!=A[b][1] for a,b,z in zip(i,j,o) if z)
print("auto : trouvés",round(100*bon/(bon+manq),1),"% ; cercles en trop par image",round(faux/171,1),"; mauvaise équipe",round(100*eqf/bon,1),"%")
