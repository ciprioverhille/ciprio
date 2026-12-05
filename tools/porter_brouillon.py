"""Porte la page de pointage du BROUILLON sur le site : ciprio-lab/brouillon_page.html -> app/brouillon.html.

Affichage validé par le fondateur le 01/12/2026 : la page est reprise TELLE QUELLE, seules les adresses changent
(contrat site <-> Modal, ciprio-lab/CONTRAT_SITE_MODAL.md, 05/12/2026). Retouches :
  1. charger Supabase + commun.js + moteur.js + brouillon-pont.js avant le script de la page, avec les noms des
     repères (pitch_points.NAMES, comme brouillon_page.py) ; brouillon-pont.js redirige /api/... vers l'API Modal ;
  2. les images viennent de l'API Modal (jeton du coach) : i.src = await CIPRIO_IMG(...) au lieu de /img/... ;
  3. page non indexée par les moteurs de recherche.
À relancer après chaque modification de la page du labo :  python tools/porter_brouillon.py [chemin/vers/ciprio-lab]
"""
import json
import os
import sys

ICI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LAB = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.expanduser("~"), "Desktop", "ciprio-lab")
SRC = os.path.join(LAB, "brouillon_page.html")
DST = os.path.join(ICI, "app", "brouillon.html")

sys.path.insert(0, LAB)
from pitch_points import NAMES  # noqa: E402  mêmes noms que le serveur du labo (brouillon_page.py)
NOMS = NAMES + ["Médiane : point le plus bas visible"]

html = open(SRC, encoding="utf-8").read()


def remplace_une_fois(texte, avant, apres):
    n = texte.count(avant)
    if n != 1:
        sys.exit(f"ARRÊT : « {avant[:60]} » trouvé {n} fois dans la page du labo (attendu : 1). Adapter ce script.")
    return texte.replace(avant, apres)


html = remplace_une_fois(html, "<script>\nconst $ = (i)",
                         '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js"></script>\n'
                         '<script src="/assets/app/commun.js"></script>\n'
                         '<script src="/assets/app/moteur.js"></script>\n'
                         f"<script>window.CIPRIO_NOMS = {json.dumps(NOMS, ensure_ascii=False)};</script>\n"
                         '<script src="/assets/app/brouillon-pont.js"></script>\n'
                         "<script>\nconst $ = (i)")
html = remplace_une_fois(html, "const i = im = new Image(); i.src = `/img/${M.id}/${M.images[a].f}`;",
                         "const i = im = new Image(); i.src = await CIPRIO_IMG(M.id, M.images[a].f);")
html = remplace_une_fois(html, '<meta charset="utf-8">', '<meta charset="utf-8"><meta name="robots" content="noindex,nofollow">')
html = remplace_une_fois(html, "<!doctype html>\n", "<!doctype html>\n<!-- FICHIER GÉNÉRÉ par tools/porter_brouillon.py depuis "
                         "ciprio-lab/brouillon_page.html : ne pas modifier ici. -->\n")
os.makedirs(os.path.dirname(DST), exist_ok=True)
open(DST, "w", encoding="utf-8", newline="\n").write(html)
print("page portée :", DST)
