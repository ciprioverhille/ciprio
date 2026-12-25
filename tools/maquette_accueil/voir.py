"""Planche de contrôle sur la vidéo livrée : ronds et noms. python voir.py <dossier> <sortie.jpg> k1,k2,..."""
import sys, json, cv2, numpy as np
from fenetre import K0, VIDEO, I0
O, out = sys.argv[1:3]; d = json.load(open(O + "/suivi.json")); v = cv2.VideoCapture(O + "/match.mp4"); T = []
C = [(74, 225, 255), (255, 165, 106), (255, 255, 255), (90, 255, 90)]
for k in map(int, sys.argv[3].split(",")):
    f = k - K0; v.set(1, 2 * f); im = cv2.convertScaleAbs(v.read()[1], alpha=1.4, beta=10)
    for l in (d["lignes"][2 * f - d["l0"]] if 0 <= 2 * f - d["l0"] < len(d["lignes"]) else []): cv2.polylines(im, [np.int32(np.array(l).reshape(-1, 2) * 1.5 * 8)], 0, (255, 255, 255), 1, 16, 3)
    for j in d["joueurs"]:
        i = f - j["d"]; q = j["p"][i] if 0 <= i < len(j["p"]) else None
        if q: x, y, h = int(q[0] * 1.5), int(q[1] * 1.5), q[3] * 1.5; cv2.ellipse(im, (x, y), (int(h * .36), int(h * .12)), 0, 0, 360, C[j["e"]], 2, 16); cv2.putText(im, j["nom"], (x - 14, y + int(h * .12) + 14), 0, .5, C[j["e"]], 1, 16)
    cv2.putText(im, f"k{k}", (20, 930), 0, 1, (255, 255, 255), 2); T.append(im[395:948])
cv2.imwrite(out, np.vstack(T), [1, 86])
