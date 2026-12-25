"""Vitesse et distance de chaque joueur de l'extrait, d'après ses positions en mètres (suivi.json).
Les pieds détectés tremblent de quelques centimètres : on lisse (0,5 s) avant de dériver, sinon on compte des mètres
qui n'existent pas. Changer le lissage (0,3 à 0,7 s) bouge la distance de ~5 % et la pointe de 1 à 2 km/h : on arrondit.
Joueur hors de l'image : rien n'est compté. Minute : 2e mi-temps commencée à 4109 s dans la vidéo.
Numéros lus à l'oeil sur les maillots ; un numéro illisible ou douteux n'est pas donné.
python stats.py <suivi.json> <stats.json>"""
import json,sys,numpy as np
from scipy.ndimage import gaussian_filter1d as G
from fenetre import K0,temps
S=json.load(open(sys.argv[1]));f=S["ips"];sg=.5*f;b=int(4*sg)
NUM={"Y11":11,"Y10":10,"Y8":8,"Y3":3,"Y5":5,"Y4":4,"Y1":9,"B12":12,"B6":6,"B4":4,"B3":3,"B10":10,"B8":8,"B9":9,"B7":7,"B2":2}
o=[]
for j in S["joueurs"]:
    P=j["p"];N=len(P);V=[None]*N;C=[0]*N;tot=0;i=0
    while i<N:
        if P[i] is None:C[i]=round(tot,1);i+=1;continue
        z=i
        while z<N and P[z] is not None:z+=1
        p=np.array([q[4:6] for q in P[i:z]]);n=len(p);k=min(b,n-1)
        e=np.vstack([2*p[0]-p[k:0:-1],p,2*p[-1]-p[-2:-k-2:-1]]) if k>0 else p     # bords prolongés en ligne droite
        q=G(e,sg,axis=0)[k:k+n];v=np.hypot(*np.gradient(q,1/f,axis=0).T)*3.6 if n>2 else np.zeros(n)
        # entrée ou sortie de l'image : joueur coupé par le bord, position fausse ; on garde la vitesse juste après
        if j["d"]+i and n>20:v[:9]=v[9]
        if j["d"]+z<S["n"] and n>20:v[-9:]=v[-10]
        c=tot+np.r_[0,(v[1:]/3.6/f).cumsum()];tot=float(c[-1])
        V[i:z]=[round(float(x),1) for x in v];C[i:z]=[round(float(x),1) for x in c];i=z
    o.append(dict(n=NUM.get(j["nom"],0),v=V,d=C))
    print(j["nom"],"distance %.0f m  pointe %.0f km/h"%(tot,max(x for x in V if x is not None)))
json.dump(dict(debut=45*60+temps(K0)-4109,joueurs=o),open(sys.argv[2],"w"),separators=(",",":"))
