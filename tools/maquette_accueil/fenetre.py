"""Passage montré sur la page d'accueil, à un seul endroit. Un « k » = une image sur deux de la vidéo (15 par seconde)."""
VIDEO = "NOUVELLES_VIDEOS/US Castanet - Colomiers.mp4"
IPS = 29.9700305
I0 = int(4391.5 * IPS) - 240      # image k = 0
KM, KN = 26, 454                  # images analysées (un peu plus large que montré)
K0, K1 = 40, 440                  # images montrées
temps = lambda k: (I0 + 2 * k) / IPS


def images(deja, i, n):
    """part i/n des images à analyser ; deja = "150-351" : images dont le repérage existe déjà (sinon "")"""
    import numpy as np
    a, b = map(int, deja.split("-")) if deja else (0, -1)
    return np.array_split([k for k in range(KM, KN + 1) if not a <= k <= b], n)[i]
