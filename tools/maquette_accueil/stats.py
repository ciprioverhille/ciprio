"""Statistiques de l'extrait : distance et vitesse de chaque joueur, d'après ses positions en mètres (suivi.json).
Les pieds détectés tremblent de quelques centimètres : on lisse (0,5 s) avant de dériver, sinon on compte des mètres
qui n'existent pas. Changer le lissage (0,3 à 0,7 s) bouge la distance de ~5 % et la pointe de 1 à 2 km/h : on arrondit.
Minute : reprise de la 2e mi-temps vue à 4109 s dans la vidéo, extrait à 4394,2 s -> 45:00 + 285 s = 49:45.
Numéros lus à l'œil sur les maillots ; un numéro illisible ou douteux n'est pas donné.
python stats.py <suivi.json> <stats.json>"""
import json,sys,numpy as np
from scipy.ndimage import gaussian_filter1d as G
S=json.load(open(sys.argv[1]));f=S["ips"];sg=.5*f;b=int(4*sg)
NUM={5:3,7:10,8:8,10:10,14:5,15:9,16:4,17:11,18:7,19:3}
o=[]
for i,j in enumerate(S["joueurs"]):
    p=np.array([q[4:6] for q in j["p"]]);n=len(p);k=min(b,n-1)
    e=np.vstack([2*p[0]-p[k:0:-1],p,2*p[-1]-p[-2:-k-2:-1]])          # bords prolongés en ligne droite
    q=G(e,sg,axis=0)[k:k+n];v=np.hypot(*np.gradient(q,1/f,axis=0).T)*3.6
    # entrée ou sortie de l'image : joueur coupé par le bord, position fausse ; on garde la vitesse juste après
    if j["d"]:v[:9]=v[9]
    if j["d"]+n<S["n"]:v[-9:]=v[-10]
    c=np.r_[0,(v[1:]/3.6/f).cumsum()]
    o.append(dict(n=NUM.get(i,0),v=[round(float(x),1) for x in v],d=[round(float(x),1) for x in c]))
    if i in NUM:print(i,"jaune bleu".split()[j["e"]],NUM[i],"distance %.1f m  pointe %.1f km/h  en %.1f s"%(c[-1],v.max(),n/f))
json.dump(dict(debut=45*60+4394.2-4109,joueurs=o),open(sys.argv[2],"w"),separators=(",",":"))
