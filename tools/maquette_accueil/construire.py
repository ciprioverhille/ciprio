"""Construit la page d'accueil dans les deux langues à partir de page.html (source unique, en français).

  python tools/maquette_accueil/construire.py             -> APERÇU privé : _local/accueil/index.html (fr) et en.html
  python tools/maquette_accueil/construire.py --publier   -> index.html (en), fr/index.html et assets/accueil/

--publier : SEULEMENT après l'accord des deux clubs et des joueurs filmés (accords.md), celui de Veo et le feu vert du fondateur :
de vraies images de match entrent alors dans le dépôt et sur le site. Rien n'est en ligne avant la fusion dans main.
Ne jamais modifier à la main les pages produites. Un texte français changé dans page.html doit l'être aussi ici.
"""
import os, re, shutil, sys

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(os.path.dirname(ICI))
LOCAL = os.path.join(RACINE, "_local", "accueil")
MEDIAS = ["match.mp4", "debut.jpg", "affiche.jpg", "fondateur.jpg", "suivi.json", "stats.json"]

T = [
    ('<html lang="fr">', '<html lang="en">'),
    ("Ciprio · l'analyse vidéo pour les staffs de football", "Ciprio · video analysis for football staffs"),
    ("Donnez votre vidéo de match et vos consignes. Ciprio repère le terrain, suit les joueurs et vous montre ce qui a été fait, et ce qui ne l'a pas été.",
     "Give us your match video and your instructions. Ciprio maps the pitch, follows the players and shows you what was done, and what wasn't."),
    ("Comment ça marche", "How it works"), ("Où on en est", "Where we are"), ("Qui je suis", "Who I am"),
    ("/app?lang=fr", "/app?lang=en"), ("Se connecter", "Log in"),
    ("""Votre équipe <span style="white-space:nowrap">a-t-elle</span> joué comme vous l'aviez demandé&nbsp;?""", "Did your team play the way you&nbsp;asked?"),
    ("Donnez votre vidéo de match et vos consignes. Ciprio repère le terrain, suit les joueurs et vous montre les moments où c'était fait, et ceux où ça ne l'était pas.",
     "Give us your match video and your instructions. Ciprio maps the pitch, follows the players and shows you the moments when they did it, and the moments when they didn't."),
    ("Demander l'accès", "Request access"),
    ("Votre vidéo</span>", "Your video</span>"), ("Ce que Ciprio y lit", "What Ciprio sees"),
    ("50<sup>e</sup> minute", "50th minute"),
    ("Comparer la vidéo et la lecture de Ciprio", "Compare the video with what Ciprio sees"),
    ("""La même action, <span style="white-space:nowrap">en mètres</span> et en&nbsp;km/h""", """The same play, <span style="white-space:nowrap">in metres</span> and&nbsp;km/h"""),
    ("Chaque joueur filmé retrouve sa place sur le terrain. On en tire sa distance et sa vitesse. La zone claire est ce que la caméra voit : en dehors, Ciprio ne devine pas.",
     "Every player on camera is placed on the pitch. That gives us his distance and his speed. The lighter area is what the camera sees. Outside it, Ciprio doesn't guess."),
    ("Terrain vu du dessus avec la position des joueurs filmés", "The pitch from above, with the position of the players on camera"),
    ("Équipe en jaune", "Team in yellow"), ("Équipe en bleu", "Team in blue"), ("Arbitre", "Referee"),
    (">Joueur</th>", ">Player</th>"), (">Vitesse</th>", ">Speed</th>"), (">Pointe</th>", ">Top speed</th>"),
    ("Mesuré sur ces onze secondes de match, pour des joueurs dont le numéro se lit à l'image. Le match entier est encore en essai.",
     "Measured over these eleven seconds, for players whose number can be read on screen. Full matches are still being tested."),
    ("De la vidéo au terrain, en&nbsp;accéléré", "From video to pitch, speeded&nbsp;up"),
    ("Votre espace", "Your account"), ("Vous n'avez pas encore chargé de vidéo.", "You haven't added a video yet."), ("Nouvelle vidéo", "New video"),
    ("Déposez la vidéo du match", "Drop your match video here"), ("ou collez votre lien Veo", "or paste your Veo link"),
    ("match-samedi.mp4", "saturday-match.mp4"), ("Envoi de la vidéo", "Uploading video"), ("Vidéo reçue", "Video received"),
    ('>0 %<', '>0%<'), ('+" %"', '+"%"'),
    ("Le terrain et les joueurs sont suivis", "Pitch and players are being followed"),
    ("Vous déposez la vidéo", "You add the video"), ("Le fichier du match, ou simplement votre lien Veo.", "The match file, or just your Veo link."),
    ("Elle s'envoie", "It uploads"), ("Environ cinq minutes en vrai. Ici, deux secondes.", "About five minutes in real life. Two seconds here."),
    ("Vous cliquez les lignes du terrain", "You click the pitch markings"),
    ("Cinq minutes environ. Si un clic paraît décalé, Ciprio vous repose la question, il ne le corrige jamais dans votre dos.",
     "About five minutes. If a click looks off, Ciprio asks you again. It never corrects it behind your back."),
    ("Ciprio suit le match", "Ciprio follows the match"), ("Le terrain, puis les joueurs, image par image.", "The pitch, then the players, frame by frame."),
    ("Mettre en pause", "Pause"), ("Lire le tutoriel", "Play the walkthrough"),
    ("Vous écrivez vos consignes comme au vestiaire", "You write your instructions the way you'd say them in the dressing room"),
    ("Pas de formulaire ni de schéma à remplir. Une phrase par consigne, pour l'équipe ou pour un seul joueur.", "No forms, no diagrams. One sentence per instruction, for the team or for a single player."),
    ("On relance court, même pressés.", "We play out short, even under pressure."),
    ("À la perte, on les étouffe pendant cinq secondes.", "When we lose it, we smother them for five seconds."),
    ("Tu sors sur leur central dès qu'il se retourne.", "You go to their centre-back as soon as he turns."),
    ("Tu restes à hauteur quand le ballon est de l'autre côté.", "You stay level when the ball is on the far side."),
    ("Toute l'équipe", "Whole team"), ("<small>Le 9</small>", "<small>Number 9</small>"), ("<small>Le 3</small>", "<small>Number 3</small>"),
    ("Ce qui marche, et ce qui reste à faire", "What works, and what's left to do"),
    ("Marche aujourd'hui", "Works today"),
    ("Le terrain. Ses lignes sont suivies pendant tout le match, même quand la caméra tourne et zoome. Testé sur des vidéos Veo.",
     "The pitch. Its lines are followed for the whole match, even when the camera pans and zooms. Tested on Veo footage."),
    ("<dt>En cours</dt>", "<dt>In progress</dt>"),
    ("Les joueurs et le ballon. Les images, les distances et les vitesses de cette page viennent de ces essais, sur un vrai match.",
     "The players and the ball. The footage, distances and speeds on this page come from those tests, on a real match."),
    ("<dt>Ensuite</dt>", "<dt>Next</dt>"),
    ("Le rapport : chaque consigne, avec les moments du match qui la confirment ou la contredisent.", "The report: each instruction, with the moments in the match that back it up or contradict it."),
    ("J'ai joué dix ans. J'ai vu mes coachs manquer de temps.", "I played for ten years. I saw my coaches run out of time."),
    ("Je m'appelle Ciprio Verhille, j'ai 20 ans et je vis à Toulouse. J'ai joué en régional et en départemental. Mes coachs préparaient leurs matchs pendant des heures, puis n'avaient presque rien pour vérifier ce qui s'était vraiment passé.",
     "My name is Ciprio Verhille. I'm 20 and I live in Toulouse, France. I played at regional and county level. My coaches spent hours preparing for matches, then had almost nothing to check what had really happened."),
    ("Les clubs pros ont des analystes pour ça. Je construis Ciprio pour les autres.", "Professional clubs have analysts for that. I'm building Ciprio for everyone else."),
    ("Soyez parmi les premiers staffs à l'essayer", "Be one of the first staffs to try it"),
    ("Laissez votre adresse. Je vous écris à l'ouverture, avec les tarifs. Aucun engagement.", "Leave your email. I'll write to you when it opens, with prices. No commitment."),
    ('>E-mail<', '>Email<'), ("nom@club.fr", "name@club.com"), ("Votre rôle", "Your role"), (">Choisir<", ">Select<"),
    ("Entraîneur principal", "Head coach"), ("Entraîneur adjoint", "Assistant coach"), ("Analyste vidéo", "Video analyst"),
    ("Directeur sportif", "Sporting director"), ("Éducateur jeunes / formation", "Youth / academy coach"), ("<option>Autre<", "<option>Other<"),
    ("""J'accepte de recevoir des nouvelles sur le lancement, les tarifs et les offres de Ciprio. Désinscription possible à tout moment. Voir la <a href="@S/fr/privacy">politique de confidentialité</a>.""",
     """I agree to receive updates about Ciprio's launch, pricing and plans. Unsubscribe at any time. See the <a href="@S/privacy">privacy policy</a>."""),
    ("Saisissez une adresse e-mail valide, par exemple", "Enter a valid email address, for example"),
    ("Cochez la case pour accepter de recevoir nos nouvelles.", "Tick the box to agree to receive our updates."),
    ("Cette adresse est déjà enregistrée. Je vous écris à l'ouverture.", "This address is already registered. I'll write to you when it opens."),
    ("Demande reçue. Je vous écris à l'ouverture.", "Request received. I'll write to you when it opens."),
    ("Votre demande n'a pas pu être envoyée. Vérifiez votre connexion et réessayez.", "Your request couldn't be sent. Check your connection and try again."),
    ("@S/fr/", "@S/"), (">À propos<", ">About<"), (">Mentions légales<", ">Legal notice<"), (">Confidentialité<", ">Privacy<"), (">Conditions<", ">Terms<"),
    ("Ni cookies ni traceurs.", "No cookies, no trackers."),
    ("la médiane, sur la touche du fond", "the halfway line, on the far touchline"),
    ("la médiane, en haut du rond central", "the halfway line, top of the centre circle"),
    ("la médiane, en bas du rond central", "the halfway line, bottom of the centre circle"),
    ("le bord gauche du rond central", "the left edge of the centre circle"),
    ("le bord droit du rond central", "the right edge of the centre circle"),
    ('"Cliquez "', '"Click "'), ("Le terrain est réglé", "The pitch is set"), ("N° ${", "No. ${"),
]


def anglais(s):
    absents = [fr for fr, _ in T if fr not in s]
    if absents:
        sys.exit("Textes introuvables dans page.html (à retraduire ici) :\n  " + "\n  ".join(absents))
    for fr, en in sorted(T, key=lambda c: -len(c[0])):   # les plus longs d'abord : un texte court peut être dans un long
        s = s.replace(fr, en)
    return s


def page(langue, publier):
    s = open(os.path.join(ICI, "page.html"), encoding="utf-8").read()
    if langue == "en":
        s = anglais(s)
    titre = re.search(r"<title>(.*?)</title>", s)[1]
    desc = re.search(r'name="description" content="(.*?)"', s)[1]
    if publier:
        url = "https://ciprio.ai/fr" if langue == "fr" else "https://ciprio.ai/"
        entete = f'''<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="en" href="https://ciprio.ai/">
<link rel="alternate" hreflang="fr" href="https://ciprio.ai/fr">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Ciprio">
<meta property="og:title" content="{titre}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">'''
        jetons = {"@M": "/assets/accueil/", "@EN": "/", "@FR": "/fr", "@S": ""}
    else:
        entete = '<meta name="robots" content="noindex">'
        jetons = {"@M": "", "@EN": "en.html", "@FR": "index.html", "@S": "https://ciprio.ai"}
    ici = 'aria-current="true"'
    jetons |= {" @AEN": " " + ici if langue == "en" else "", " @AFR": " " + ici if langue == "fr" else ""}
    s = s.replace("<!--ENTETE-->", entete)
    for k, v in jetons.items():
        s = s.replace(k, v)
    reste = re.findall(r"@[A-Z]+", s.split("<style>")[0] + s.split("</style>")[1])
    if reste:
        sys.exit(f"Jetons non remplacés : {reste}")
    return s


def ecrire(chemin, texte):
    os.makedirs(os.path.dirname(chemin), exist_ok=True)
    open(chemin, "w", encoding="utf-8", newline="\n").write(texte)
    print("écrit :", os.path.relpath(chemin, RACINE))


publier = "--publier" in sys.argv
if publier:
    ecrire(os.path.join(RACINE, "index.html"), page("en", True))
    ecrire(os.path.join(RACINE, "fr", "index.html"), page("fr", True))
    os.makedirs(os.path.join(RACINE, "assets", "accueil"), exist_ok=True)
    for m in MEDIAS:
        shutil.copy2(os.path.join(LOCAL, m), os.path.join(RACINE, "assets", "accueil", m))
    print("images copiées dans assets/accueil/")
else:
    ecrire(os.path.join(LOCAL, "index.html"), page("fr", False))
    ecrire(os.path.join(LOCAL, "en.html"), page("en", False))
