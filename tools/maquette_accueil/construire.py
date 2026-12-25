"""Construit la page d'accueil dans les deux langues à partir de page.html (source unique, en français).

  python tools/maquette_accueil/construire.py             -> APERÇU privé : _local/accueil/index.html (fr) et en.html
  python tools/maquette_accueil/construire.py --publier   -> index.html (en), fr/index.html et assets/accueil/

--publier : rien ne change en ligne avant le push sur main.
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
    ("Cliquez sur un joueur", "Click on a player"), (">Statistiques<", ">Statistics<"), ("Consignes du coach", "Coach's instructions"),
    ("Vitesse mesurée. Autres chiffres : exemples.", "Speed is measured. Other figures are examples."),
    ("50<sup>e</sup> minute", "50th minute"),
    ("""La même action, <span style="white-space:nowrap">en mètres</span> et en&nbsp;km/h""", """The same play, <span style="white-space:nowrap">in metres</span> and&nbsp;km/h"""),
    ("Chaque joueur filmé retrouve sa place sur le terrain. On en tire sa distance et sa vitesse. La zone claire est ce que la caméra voit : en dehors, Ciprio ne devine pas.",
     "Every player on camera is placed on the pitch. That gives us his distance and his speed. The lighter area is what the camera sees. Outside it, Ciprio doesn't guess."),
    ("Terrain vu du dessus avec la position des joueurs filmés", "The pitch from above, with the position of the players on camera"),
    ("Équipe en jaune", "Team in yellow"), ("Équipe en bleu", "Team in blue"), ("Arbitre", "Referee"),
    (">Joueur</th>", ">Player</th>"), (">Vitesse</th>", ">Speed</th>"), (">Pointe</th>", ">Top speed</th>"),
    ("Mesuré sur ces vingt-sept secondes de match, tant que le joueur est à l'image, pour ceux dont le numéro se lit. Le match entier est encore en essai.",
     "Measured over these twenty-seven seconds, while the player is on camera, for those whose number can be read. Full matches are still being tested."),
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
    ("Les joueurs et le ballon. Les images, les distances et les vitesses de cette page viennent de ces essais, sur un vrai match. En haut de page, les totaux du match et les notes des consignes sont des exemples.",
     "The players and the ball. The footage, distances and speeds on this page come from those tests, on a real match. At the top of the page, the match totals and the instruction scores are examples."),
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
    ('"Cliquez "', '"Click "'), ("Le terrain est réglé", "The pitch is set"), ("N° ${", "No. ${"), ('"N° "', '"No. "'),
    # fiche du joueur, en haut de page
    ('SUR=" sur ",VIRG=","', 'SUR=" of ",VIRG="."'), ('", dont "+ti[1]+" cadré"+(ti[1]>1?"s":""):", non cadré"', '", "+ti[1]+" on target":", off target"'),
    ('"Vitesse actuelle"', '"Current speed"'), ('"Temps de jeu"', '"Time played"'), ('"Distance parcourue"', '"Distance covered"'),
    ('"Passes réussies"', '"Passes completed"'), ('"Tirs"', '"Shots"'),
    ('"Respectée"', '"Followed"'), ('"En partie"', '"Partly"'), ('"Pas assez"', '"Not enough"'),
    ('["Gardien"', '["Goalkeeper"'), ('["Latéral gauche"', '["Left-back"'), ('["Latéral droit"', '["Right-back"'), ('["Défenseur central"', '["Centre-back"'),
    ('["Milieu"', '["Midfielder"'), ('["Milieu offensif"', '["Attacking midfielder"'), ('["Ailier gauche"', '["Left winger"'), ('["Ailier droit"', '["Right winger"'), ('["Attaquant"', '["Striker"'),
    ('"Arrêts"', '"Saves"'), ('"Duels gagnés"', '"Duels won"'), ('"Ballons récupérés"', '"Balls won"'), ("\"Passes vers l'avant\"", '"Forward passes"'),
    ('"Dribbles réussis"', '"Dribbles completed"'), ('"Duels aériens gagnés"', '"Aerial duels won"'),
    ("Tu relances court sur tes centraux.", "You play short to your centre-backs."), ("Tu sors sur les ballons dans leur dos.", "You come out for balls behind the defence."), ("Tu fais remonter la ligne.", "You push the line up."),
    ("Tu ne laisses pas leur ailier se retourner.", "You don't let their winger turn."), ("Tu couvres ton central quand il sort.", "You cover your centre-back when he steps out."), ("Tu montes quand le 11 rentre.", "You go forward when the 11 cuts inside."),
    ("Tu restes à hauteur quand le ballon est loin.", "You stay level when the ball is far away."), ("Tu fermes l'intérieur.", "You close the inside."), ("Tu dédoubles sur l'aile.", "You overlap down the wing."),
    ("Tu relances court, même pressé.", "You play out short, even under pressure."), ("Tu suis ton attaquant quand il décroche.", "You follow your striker when he drops off."), ("Tu montes avec la ligne.", "You step up with the line."),
    ("À la perte, tu presses dans les cinq secondes.", "When we lose it, you press within five seconds."), ("Tu te rends disponible sous le ballon.", "You make yourself available behind the ball."), ("Tu changes de côté dès que tu peux.", "You switch play whenever you can."),
    ("À la perte, pressing dans les cinq secondes.", "When we lose it, press within five seconds."), ("Tu demandes le ballon entre les lignes.", "You ask for the ball between the lines."), ("Tu frappes quand l'axe s'ouvre.", "You shoot when the middle opens up."),
    ("Tu restes large, le long de la ligne.", "You stay wide, along the touchline."), ("Tu reviens fermer leur latéral.", "You track back on their full-back."), ("Tu attaques l'espace dans leur dos.", "You attack the space behind them."),
    ("Tu presses leur latéral dès sa prise de balle.", "You press their full-back on his first touch."), ("Tu rentres sur ton pied gauche.", "You cut in on your left foot."), ("Tu attaques le second poteau.", "You attack the far post."),
    ("Tu gardes le ballon dos au but.", "You hold the ball up with your back to goal."), ("Tu attaques le premier poteau.", "You attack the near post."),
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
