/* Espace coach de Ciprio (ciprio.ai/app) : une page, navigation par #/…
   Écrans : connexion / inscription (code par e-mail), Accueil, Nouvelle vidéo, Vidéos, fiche d'un match (suivi, plan de
   jeu, rapport, infos), Rapports, Plans de jeu, Votre équipe (effectif), Aide, Paramètres.
   Données : Supabase (profils, equipes, joueurs, plans_de_jeu, matchs, images_pointage, pointages) ; règles RLS côté base. */
(() => {
  const { sb, T, esc, ETATS, etatNom } = CIPRIO;
  const $ = (id) => document.getElementById(id);
  const view = $("view");
  const L = () => CIPRIO.lang();
  const fmtDate = (d, o = { day: "numeric", month: "long", year: "numeric" }) => (d ? new Intl.DateTimeFormat(L() === "fr" ? "fr-FR" : "en-GB", o).format(new Date(String(d).length === 10 ? d + "T12:00:00" : d)) : "");
  const msg = (el, text, kind = "") => { if (el) { el.textContent = text; el.className = "form-msg " + kind; } };
  let session = null, codeCtx = null;
  let D = null;                 // données du coach : profil, equipe, joueurs, plans, matchs, nb images / clics

  // ---------------------------------------------------------------- icônes
  const I = (d, w = 1.8) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICON = {
    plus: I('<path d="M12 5v14M5 12h14"/>', 2),
    home: I('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
    video: I('<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>'),
    report: I('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    plan: I('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M12 3v18"/><circle cx="12" cy="12" r="3"/>'),
    team: I('<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.8-3.2 3.2-5 6-5s5.2 1.8 6 5"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 14c2.3.2 3.9 1.8 4.5 4.5"/>'),
    help: I('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 4.9.7c0 1.7-2.4 2.3-2.4 3.8"/><path d="M12 17h.01"/>'),
    gear: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    search: I('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>'),
    trash: I('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
    eye: I('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    eyeOff: I('<path d="M10.6 5.1A10.9 10.9 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a10.5 10.5 0 0 0 5.4-1.5"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="M3 3l18 18"/>'),
    tuto: I('<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z"/>'),
    lock: I('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  };

  // ---------------------------------------------------------------- référentiels
  const SYSTEMES = ["4-3-3", "4-4-2", "4-2-3-1", "4-1-4-1", "4-4-1-1", "3-5-2", "3-4-3", "5-3-2", "5-4-1"];
  const POSTES = [
    ["G", "GK", "Gardien", "Goalkeeper", "G"], ["DD", "RB", "Latéral droit", "Right back", "D"], ["DC", "CB", "Défenseur central", "Centre back", "D"],
    ["DG", "LB", "Latéral gauche", "Left back", "D"], ["MDC", "DM", "Milieu défensif", "Defensive mid", "M"], ["MC", "CM", "Milieu central", "Central mid", "M"],
    ["MOC", "AM", "Milieu offensif", "Attacking mid", "M"], ["AD", "RW", "Ailier droit", "Right winger", "A"], ["AG", "LW", "Ailier gauche", "Left winger", "A"],
    ["BU", "ST", "Avant-centre", "Striker", "A"],
  ];
  const poste = (k) => { const p = POSTES.find((x) => x[0] === k); return p ? (L() === "fr" ? p[0] : p[1]) : ""; };
  const posteNom = (k) => { const p = POSTES.find((x) => x[0] === k); return p ? (L() === "fr" ? p[2] : p[3]) : ""; };
  const ligne = (k) => { const p = POSTES.find((x) => x[0] === k); return p ? p[4] : ""; };
  const THEMES = [["pressing", "Pressing", "Pressing"], ["bloc", "Bloc défensif", "Defensive block"], ["relance", "Relance", "Build-up"],
    ["transition", "Transitions", "Transitions"], ["offensif", "Animation offensive", "Attacking play"], ["cpa", "Coups de pied arrêtés", "Set pieces"]];
  const theme = (k) => { const t = THEMES.find((x) => x[0] === k); return t ? (L() === "fr" ? t[1] : t[2]) : k === "perso" || k === "autre" ? T("Custom", "Personnalisée") : k; };
  // une phrase d'exemple par présélection : le coach la réécrit avec ses mots (c'est un prompt)
  const SUGG = {
    pressing: ["Press the ball carrier within 5 s of losing the ball, 3 players around him.", "Presser le porteur dans les 5 s après la perte du ballon, à 3 autour de lui."],
    bloc: ["Stay compact: less than 35 m between the last defender and the striker.", "Rester compacts : moins de 35 m entre le dernier défenseur et l'attaquant."],
    relance: ["Play out short from the goalkeeper; centre backs split wide.", "Relancer court depuis le gardien ; les centraux s'écartent."],
    transition: ["After winning the ball, 3 players sprint forward within 5 s.", "À la récupération, 3 joueurs se projettent vers l'avant dans les 5 s."],
    offensif: ["Full backs hold the width; wingers attack the half-spaces.", "Les latéraux tiennent la largeur ; les ailiers attaquent les demi-espaces."],
    cpa: ["Zonal marking on corners, 2 players on the posts.", "Marquage en zone sur les corners, 2 joueurs aux poteaux."],
  };
  const SUGG_IND = [["Stay in front of the defence when we lose the ball.", "Rester devant la défense à la perte du ballon."], ["Make runs in behind the full back.", "Faire des appels dans le dos du latéral."],
    ["Press the opposing centre back on his weak foot.", "Presser le défenseur central adverse sur son mauvais pied."], ["Stay wide to stretch the block.", "Rester large pour étirer le bloc."]];
  const CATEGORIES = ["Seniors", "U19", "U18", "U17", "U16", "U15", "U14", "U13", "Féminines / Women"];
  const FONCTIONS = [["entraineur", "Entraîneur principal", "Head coach"], ["adjoint", "Entraîneur adjoint", "Assistant coach"], ["analyste", "Analyste vidéo", "Video analyst"],
    ["preparateur", "Préparateur physique", "Fitness coach"], ["dirigeant", "Dirigeant", "Club official"], ["autre", "Autre", "Other"]];
  // positions (x, y en % du terrain, y = 100 au but de l'équipe) de chaque système, pour le petit schéma
  function placement(sys) {
    const rows = String(sys || "4-3-3").split("-").map(Number).filter(Boolean);
    const out = [[50, 92]];
    rows.forEach((n, r) => {
      const y = rows.length > 1 ? 78 - (r * 58) / (rows.length - 1) : 50;
      for (let i = 0; i < n; i++) out.push([((i + 1) * 100) / (n + 1), y]);
    });
    return out;
  }
  // terrain vu de dessus, but de l'équipe en bas ; compo = [joueur_id | null] par place (0 = gardien)
  function pitchSVG(sys, compo, sombre, positions) {
    const W = 68, H = 105, m = 3, X = (x) => m + (x / 100) * W, Y = (y) => m + (y / 100) * H;
    const stripes = Array.from({ length: 7 }, (_, k) => k % 2 ? `<rect class="stripe" x="${m}" y="${m + (k * H) / 7}" width="${W}" height="${H / 7}"/>` : "").join("");
    const box = (top) => { const y0 = top ? m : m + H - 16.5, y1 = top ? m : m + H - 5.5;
      return `<rect class="ln" x="${m + W / 2 - 20.16}" y="${y0}" width="40.32" height="16.5"/><rect class="ln" x="${m + W / 2 - 9.16}" y="${y1}" width="18.32" height="5.5"/>
        <path class="ln" d="M${m + W / 2 - 7.3} ${top ? m + 16.5 : m + H - 16.5} A9.15 9.15 0 0 ${top ? 0 : 1} ${m + W / 2 + 7.3} ${top ? m + 16.5 : m + H - 16.5}"/>`; };
    const pl = placement(sys).map((d, k) => {
      const [x, y] = (positions && positions[k]) || d;
      const j = compo && compo[k] ? D.joueurs.find((q) => q.id === compo[k]) : null;
      return `<g class="pl${k === 0 ? " gk" : ""}"><circle cx="${X(x)}" cy="${Y(y)}" r="2.9"/>${j && j.numero != null ? `<text x="${X(x)}" y="${Y(y)}">${j.numero}</text>` : ""}${j ? `<text class="nm" x="${X(x)}" y="${Y(y) + 5.2}">${esc(j.nom).slice(0, 12)}</text>` : ""}</g>`;
    }).join("");
    return `<svg class="pitch-svg${compo ? " big" : ""}" viewBox="0 0 ${W + 2 * m} ${H + 2 * m}" role="img" aria-label="${esc(sys || "")}">
      <rect class="turf" x="0" y="0" width="${W + 2 * m}" height="${H + 2 * m}" rx="3"/>${stripes}
      <rect class="ln" x="${m}" y="${m}" width="${W}" height="${H}"/><line class="ln" x1="${m}" y1="${m + H / 2}" x2="${m + W}" y2="${m + H / 2}"/>
      <circle class="ln" cx="${m + W / 2}" cy="${m + H / 2}" r="9.15"/><circle cx="${m + W / 2}" cy="${m + H / 2}" r=".5" fill="rgba(255,255,255,.7)"/>
      ${box(true)}${box(false)}${pl}</svg>`;
  }
  // nom de chaque place d'un système : Gardien, Défenseur 1…, Milieu 1…, Attaquant 1…
  function places(sys) {
    const rows = String(sys || "4-3-3").split("-").map(Number).filter(Boolean);
    const noms = rows.length === 3 ? [["Défenseur", "Defender"], ["Milieu", "Midfielder"], ["Attaquant", "Forward"]]
      : rows.length === 4 ? [["Défenseur", "Defender"], ["Milieu déf.", "Def. mid"], ["Milieu off.", "Att. mid"], ["Attaquant", "Forward"]]
      : rows.map((_, r) => [`Ligne ${r + 1}`, `Line ${r + 1}`]);
    const out = [T("Goalkeeper", "Gardien")];
    rows.forEach((n, r) => { for (let i = 0; i < n; i++) out.push(`${L() === "fr" ? noms[r][0] : noms[r][1]}${n > 1 ? " " + (i + 1) : ""}`); });
    return out;
  }
  // ---------------------------------------------------------------- tableau tactique : grand terrain + effectif
  // On glisse un joueur de l'effectif sur un pion ; on déplace les pions où l'on veut (ailiers plus bas, 6 plus bas…).
  // Positions gardées en coordonnées du petit schéma : [x en travers 0-100, y en profondeur, 100 = notre but].
  function tableau(el, o) {
    let sys = o.sys || "4-3-3", COMPO = (o.compo || []).slice(), POS = (o.positions || []).map((p) => (p ? p.slice() : null));
    const defaut = () => placement(sys);
    const norm = () => { const n = defaut().length; COMPO = Array.from({ length: n }, (_, k) => COMPO[k] || null); POS = Array.from({ length: n }, (_, k) => POS[k] || null); };
    const pos = (k) => POS[k] || defaut()[k];
    const actifs = () => D.joueurs.filter((j) => j.actif);
    const lignesSVG = `<svg class="tb-lines" viewBox="0 0 105 68" preserveAspectRatio="none" aria-hidden="true">
      ${Array.from({ length: 10 }, (_, i) => i % 2 ? `<rect x="${i * 10.5}" y="0" width="10.5" height="68" fill="rgba(255,255,255,.035)"/>` : "").join("")}
      <g fill="none" stroke="rgba(255,255,255,.7)" stroke-width=".35"><rect x=".5" y=".5" width="104" height="67"/><line x1="52.5" y1=".5" x2="52.5" y2="67.5"/><circle cx="52.5" cy="34" r="9.15"/>
      <rect x=".5" y="13.84" width="16.5" height="40.32"/><rect x=".5" y="24.84" width="5.5" height="18.32"/><rect x="88" y="13.84" width="16.5" height="40.32"/><rect x="99" y="24.84" width="5.5" height="18.32"/>
      <path d="M17 26.7A9.15 9.15 0 0 1 17 41.3"/><path d="M88 26.7A9.15 9.15 0 0 0 88 41.3"/></g>
      <text x="3" y="66" font-size="2.2" fill="rgba(255,255,255,.55)" font-family="Geist Mono, monospace">${T("OUR GOAL", "NOTRE BUT")}</text>
      <text x="102" y="66" font-size="2.2" fill="rgba(255,255,255,.55)" text-anchor="end" font-family="Geist Mono, monospace">${T("ATTACK →", "ATTAQUE →")}</text></svg>`;
    // placement → écran (paysage, notre but à gauche)
    const ecran = ([x, y]) => [100 - y, x];
    const monde = (l, t) => [Math.max(3, Math.min(97, t)), Math.max(2, Math.min(98, 100 - l))];
    let choisi = null;   // joueur choisi au doigt (téléphone) : on touche ensuite un pion
    // historique : chaque geste (pion déplacé, joueur placé ou retiré, pions replacés) peut être annulé par le bouton retour
    const HIST = [];
    const memo = () => { HIST.push({ sys, COMPO: COMPO.slice(), POS: POS.map((p) => (p ? p.slice() : null)) }); if (HIST.length > 60) HIST.shift(); };
    function annuler() { const h = HIST.pop(); if (!h) return; const chg = h.sys !== sys; sys = h.sys; COMPO = h.COMPO; POS = h.POS; dessiner(); if (chg && o.onSys) o.onSys(sys); }
    function dessiner() {
      norm();
      const P = places(sys);
      el.innerHTML = `<div class="tb">
        <div class="tb-pitch" id="tbp">${lignesSVG}<button type="button" class="tb-undo" id="tbUndo" ${HIST.length ? "" : "disabled"} title="${T("Undo the last move", "Annuler le dernier mouvement")}" aria-label="${T("Undo", "Annuler")}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg></button>${defaut().map((_, k) => {
          const j = COMPO[k] ? D.joueurs.find((x) => x.id === COMPO[k]) : null, [l, t] = ecran(pos(k));
          return `<div class="tb-pawn${j ? " on" : ""}${k === 0 ? " gk" : ""}" data-k="${k}" style="left:${l}%;top:${t}%" title="${esc(P[k])}${j ? " · " + T("double-click to remove", "double-clic pour retirer") : ""}"><b>${j && j.numero != null ? j.numero : ""}</b><span>${j ? esc(j.nom || j.prenom || "") : esc(P[k])}</span></div>`;
        }).join("")}</div>
        <aside class="tb-squad"><div class="tb-sh"><span class="label">${T("Squad", "Effectif")} · ${actifs().length}</span>${o.inscrire ? `<button type="button" class="linkbtn" id="tbAdd">${T("+ Register", "+ Inscrire")}</button>` : ""}</div>
          <p class="tb-hint">${T("Drag a player onto a pawn. Move the pawns to set your shape.", "Glissez un joueur sur un pion. Déplacez les pions pour régler votre animation.")}</p>
          <div class="tb-list">${actifs().map((j) => `<div class="tb-j${COMPO.includes(j.id) ? " used" : ""}${choisi === j.id ? " sel" : ""}" data-id="${j.id}"><b>${j.numero ?? "–"}</b><span>${esc([j.prenom, j.nom].filter(Boolean).join(" "))}</span><small>${esc(poste(j.poste) || "")}${j.statut && j.statut !== "disponible" ? " · " + esc(statut(j.statut)) : ""}</small></div>`).join("")
            || `<p class="muted small">${T("No player registered yet.", "Aucun joueur inscrit pour l'instant.")}</p>`}</div>
          <div class="tb-foot"><span class="muted small">${COMPO.filter(Boolean).length}/${defaut().length} ${T("placed", "placés")}</span><button type="button" class="linkbtn" id="tbReset">${T("Reset the pawns", "Replacer les pions")}</button></div></aside></div>`;
      brancher();
      if (o.onChange) o.onChange();
    }
    function assigner(k, id) {
      const avant = COMPO.indexOf(id);
      memo();
      if (avant >= 0) COMPO[avant] = COMPO[k] && avant !== k ? COMPO[k] : null;   // un joueur déjà placé échange sa place
      COMPO[k] = id;
    }
    function plusProche(px, py) {
      const r = $("tbp").getBoundingClientRect(), l = ((px - r.left) / r.width) * 100, t = ((py - r.top) / r.height) * 100;
      if (l < -2 || l > 102 || t < -2 || t > 102) return -1;
      let best = -1, d0 = 1e9;
      defaut().forEach((_, k) => { const [a, b] = ecran(pos(k)), d = Math.hypot((a - l) * (r.width / 100), (b - t) * (r.height / 100)); if (d < d0) { d0 = d; best = k; } });
      return d0 < 70 ? best : -1;
    }
    function brancher() {
      const pitch = $("tbp");
      // pions : déplacer (glisser) ; double-clic = retirer le joueur ; toucher après avoir choisi un joueur = le placer
      pitch.querySelectorAll(".tb-pawn").forEach((p) => {
        const k = +p.dataset.k;
        p.addEventListener("dblclick", () => { if (!COMPO[k]) return; memo(); COMPO[k] = null; dessiner(); });
        p.addEventListener("pointerdown", (ev) => {
          ev.preventDefault(); p.setPointerCapture(ev.pointerId);
          const r = pitch.getBoundingClientRect(), x0 = ev.clientX, y0 = ev.clientY; let bouge = false;
          const avantSys = sys, avantC = COMPO.slice(), avantP = POS.map((q) => (q ? q.slice() : null));
          p.classList.add("drag");
          const mv = (e) => {
            if (!bouge && Math.hypot(e.clientX - x0, e.clientY - y0) > 4) { bouge = true; HIST.push({ sys: avantSys, COMPO: avantC, POS: avantP }); }
            if (!bouge) return;
            const l = ((e.clientX - r.left) / r.width) * 100, t = ((e.clientY - r.top) / r.height) * 100, w = monde(l, t), [a, b] = ecran(w);
            p.style.left = a + "%"; p.style.top = b + "%"; POS[k] = w;
          };
          const up = () => {
            p.removeEventListener("pointermove", mv); p.removeEventListener("pointerup", up); p.classList.remove("drag");
            if (!bouge && choisi) { assigner(k, choisi); choisi = null; }
            dessiner();
          };
          p.addEventListener("pointermove", mv); p.addEventListener("pointerup", up);
        });
      });
      // joueurs de l'effectif : glisser vers un pion ; simple clic = fiche (équipe) ou choix (téléphone)
      el.querySelectorAll(".tb-j").forEach((c) => c.addEventListener("pointerdown", (ev) => {
        ev.preventDefault();
        const id = c.dataset.id, x0 = ev.clientX, y0 = ev.clientY; let g = null, cible = -1;
        const mv = (e) => {
          if (!g && Math.hypot(e.clientX - x0, e.clientY - y0) < 5) return;
          if (!g) { g = c.cloneNode(true); g.className = "tb-j tb-ghost"; document.body.appendChild(g); }
          g.style.left = e.clientX + "px"; g.style.top = e.clientY + "px";
          cible = plusProche(e.clientX, e.clientY);
          pitch.querySelectorAll(".tb-pawn").forEach((p) => p.classList.toggle("target", +p.dataset.k === cible));
        };
        const up = () => {
          document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up);
          if (g) { g.remove(); if (cible >= 0) assigner(cible, id); dessiner(); return; }
          if (o.fiche) o.fiche(D.joueurs.find((j) => j.id === id));
          else { choisi = choisi === id ? null : id; dessiner(); }
        };
        document.addEventListener("pointermove", mv); document.addEventListener("pointerup", up);
      }));
      $("tbReset").addEventListener("click", () => { if (!POS.some(Boolean)) return; memo(); POS = []; dessiner(); });
      $("tbUndo").addEventListener("click", annuler);
      if ($("tbAdd")) $("tbAdd").addEventListener("click", o.inscrire);
    }
    dessiner();
    return {
      setSys(s) { if (s === sys) return; memo(); sys = s; POS = []; dessiner(); },
      get: () => ({ composition: COMPO.slice(), positions: POS.map((p) => (p ? p.map((v) => Math.round(v * 10) / 10) : null)) }),
    };
  }

  const nomJoueur = (j) => `${j.numero != null ? "#" + j.numero + " " : ""}${[j.prenom, j.nom].filter(Boolean).join(" ")}`;
  const age = (d) => { if (!d) return null; const b = new Date(d + "T12:00:00"), n = new Date(); let a = n.getFullYear() - b.getFullYear(); if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--; return a; };
  const STATUTS = [["disponible", "Disponible", "Available"], ["blesse", "Blessé", "Injured"], ["suspendu", "Suspendu", "Suspended"], ["absent", "Absent", "Unavailable"]];
  const statut = (k) => { const x = STATUTS.find((s) => s[0] === k); return x ? (L() === "fr" ? x[1] : x[2]) : ""; };

  // ---------------------------------------------------------------- langue
  const langUI = () => document.querySelectorAll(".co-lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === L())));
  document.querySelectorAll(".co-lang button").forEach((b) => b.addEventListener("click", () => { CIPRIO.setLang(b.dataset.lang); langUI(); route(); }));
  langUI();

  // ---------------------------------------------------------------- œil des mots de passe
  function oeils(root = view) {
    root.querySelectorAll('input[type="password"]').forEach((inp) => {
      if (inp.parentNode.classList.contains("pw")) return;
      const box = document.createElement("div"); box.className = "pw";
      inp.parentNode.insertBefore(box, inp); box.appendChild(inp);
      const b = document.createElement("button"); b.type = "button"; b.innerHTML = ICON.eye;
      const lab = () => b.setAttribute("aria-label", inp.type === "password" ? T("Show password", "Afficher le mot de passe") : T("Hide password", "Masquer le mot de passe"));
      lab();
      b.addEventListener("click", () => { inp.type = inp.type === "password" ? "text" : "password"; b.innerHTML = inp.type === "password" ? ICON.eye : ICON.eyeOff; lab(); inp.focus(); });
      box.appendChild(b);
    });
  }

  const authErr = (e) => {
    const m = (e && e.message) || "";
    if (/invalid login/i.test(m)) return T("Wrong e-mail or password.", "E-mail ou mot de passe incorrect.");
    if (/not confirmed/i.test(m)) return T("Your e-mail is not confirmed yet.", "Votre e-mail n'est pas encore confirmé.");
    if (/expired|invalid.*(otp|token)|token.*(expired|invalid)/i.test(m)) return T("This code is wrong or has expired. Ask for a new one.", "Ce code est faux ou a expiré. Demandez-en un nouveau.");
    if (/rate limit|too many|security purposes/i.test(m)) return T("Too many e-mails sent. Please wait a few minutes and try again.", "Trop d'e-mails envoyés. Attendez quelques minutes puis réessayez.");
    if (/password.*(at least|short|weak)/i.test(m)) return T("Password too short: at least 8 characters.", "Mot de passe trop court : au moins 8 caractères.");
    if (/same.*password|different from the old/i.test(m)) return T("Choose a password different from the current one.", "Choisissez un mot de passe différent de l'actuel.");
    return m || T("Something went wrong. Try again.", "Un problème est survenu. Réessayez.");
  };

  // ================================================================ CONNEXION
  const authSide = () => `<aside class="auth-side"><span class="label">Ciprio · ${T("Coach space", "Espace coach")}</span>
      <h2>${T("Your game plan,", "Votre plan de jeu,")} <span>${T("measured on the pitch.", "mesuré sur le terrain.")}</span></h2>
      <ul><li><b>01</b><span>${T("Send the video of your match.", "Envoyez la vidéo de votre match.")}</span></li>
        <li><b>02</b><span>${T("Set up the pitch in five minutes.", "Réglez le terrain en cinq minutes.")}</span></li>
        <li><b>03</b><span>${T("Read how each instruction was followed.", "Lisez comment chaque consigne a été suivie.")}</span></li></ul>
      <div class="mini-pitch">${pitchSVG("4-3-3", null, true)}</div></aside>`;
  function authView(tab = "login") {
    view.innerHTML = `
      <div class="auth-wrap">${authSide()}<div class="co-auth">
        <h1>${T("Your Ciprio space", "Votre espace Ciprio")}</h1>
        <p class="muted">${T("Send your matches, set up the pitch, follow each analysis.", "Envoyez vos matchs, réglez le terrain, suivez chaque analyse.")}</p>
        <div class="co-tabs" role="tablist">
          <button role="tab" data-t="login" aria-selected="${tab === "login"}">${T("Log in", "Se connecter")}</button>
          <button role="tab" data-t="signup" aria-selected="${tab === "signup"}">${T("Create an account", "Créer un compte")}</button>
        </div>
        <form id="f" method="post" action="/app" autocomplete="on" novalidate>
          ${tab === "signup" ? `
          <div class="field"><label for="nom">${T("Your name", "Votre nom")}</label><input id="nom" autocomplete="name" required></div>
          <div class="field"><label for="club">${T("Club", "Club")}</label><input id="club" autocomplete="organization"></div>` : ""}
          <div class="field"><label for="email">${T("E-mail", "E-mail")}</label><input id="email" name="username" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" required></div>
          <div class="field"><label for="mdp">${T("Password", "Mot de passe")}${tab === "signup" ? ` <small>${T("(8 characters min.)", "(8 caractères min.)")}</small>` : ""}</label>
            <input id="mdp" name="password" type="password" autocomplete="${tab === "signup" ? "new-password" : "current-password"}" minlength="8" required></div>
          <div class="co-actions">
            <button class="btn btn-ink" type="submit">${tab === "signup" ? T("Create my account →", "Créer mon compte →") : T("Log in →", "Se connecter →")}</button>
            ${tab === "login" ? `<button class="linkbtn" type="button" id="oubli">${T("Forgot your password?", "Mot de passe oublié ?")}</button>` : ""}
          </div>
          <p class="form-msg" id="m" role="status"></p>
        </form>
      </div></div>`;
    view.querySelectorAll(".co-tabs button").forEach((b) => b.addEventListener("click", () => authView(b.dataset.t)));
    oeils();
    const m = $("m");
    if ($("oubli")) $("oubli").addEventListener("click", () => forgotView($("email").value));
    $("f").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const email = $("email").value.trim().toLowerCase(), password = $("mdp").value;
      if (!email || !password) return msg(m, T("Fill in your e-mail and password.", "Indiquez votre e-mail et votre mot de passe."), "err");
      msg(m, T("One moment…", "Un instant…"));
      const bouton = $("f").querySelector("button[type=submit]"), texte = bouton.textContent;
      bouton.disabled = true; bouton.classList.add("busy"); bouton.textContent = tab === "signup" ? T("Creating…", "Création…") : T("Logging in…", "Connexion…");
      setTimeout(() => { if (bouton.isConnected) { bouton.disabled = false; bouton.classList.remove("busy"); bouton.textContent = texte; } }, 8000);
      if (tab === "signup") {
        if (password.length < 8) return msg(m, T("Password too short: at least 8 characters.", "Mot de passe trop court : au moins 8 caractères."), "err");
        const nom = $("nom").value.trim(), club = $("club").value.trim();
        if (!nom) return msg(m, T("Fill in your name.", "Indiquez votre nom."), "err");
        const { data, error } = await sb.auth.signUp({ email, password, options: { data: { nom, club } } });
        if (error) return msg(m, authErr(error), "err");
        if (data.session) return route();
        if (data.user && (!data.user.identities || data.user.identities.length === 0))
          return msg(m, T("An account already exists with this e-mail: log in (or reset your password).", "Un compte existe déjà avec cet e-mail : connectez-vous (ou « mot de passe oublié »)."), "err");
        codeCtx = { email, type: "email" };
        return codeView();
      }
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error && /not confirmed/i.test(error.message)) {
        await sb.auth.resend({ type: "signup", email });
        codeCtx = { email, type: "email" };
        return codeView(T("Your e-mail isn't confirmed yet: we've just sent you a new code.", "Votre e-mail n'est pas encore confirmé : nous venons de vous envoyer un nouveau code."));
      }
      if (error) return msg(m, authErr(error), "err");
      memoriser(email, password);
      location.hash = "#/";
      route();
    });
    if (tab === "login") proposerEnregistre();
  }
  // Le gestionnaire de mots de passe du navigateur : on lui confie les identifiants après une connexion réussie,
  // et à l'écran de connexion on lui demande ceux déjà enregistrés pour ce site (Chrome, Edge : un clic et c'est fini).
  function memoriser(email, password) {
    try { if (window.PasswordCredential && navigator.credentials) navigator.credentials.store(new PasswordCredential({ id: email, password, name: email })).catch(() => {}); } catch {}
  }
  async function proposerEnregistre() {
    try {
      if (!window.PasswordCredential || !navigator.credentials) return;
      const c = await navigator.credentials.get({ password: true, mediation: "optional" });
      if (!c || !c.password || !$("f") || !$("email")) return;
      $("email").value = c.id; $("mdp").value = c.password;
      $("f").requestSubmit();
    } catch {}
  }

  function codeView(note) {
    const rec = codeCtx.type === "recovery";
    view.innerHTML = `
      <div class="auth-wrap">${authSide()}<div class="co-auth">
        <h1>${T("Check your e-mails", "Regardez vos e-mails")}</h1>
        <p class="muted">${note ? esc(note) + " " : ""}${T("We sent a security code to", "Nous avons envoyé un code de sécurité à")} <b>${esc(codeCtx.email)}</b>. ${T("Type it below.", "Tapez-le ci-dessous.")}</p>
        <form id="f" novalidate>
          <div class="field"><label for="code">${T("Security code", "Code de sécurité")}</label>
            <input id="code" class="code-input" inputmode="numeric" autocomplete="one-time-code" maxlength="10" required></div>
          ${rec ? `<div class="field"><label for="mdp">${T("New password", "Nouveau mot de passe")} <small>${T("(8 characters min.)", "(8 caractères min.)")}</small></label><input id="mdp" type="password" autocomplete="new-password" minlength="8" required></div>` : ""}
          <div class="co-actions">
            <button class="btn btn-ink" type="submit">${rec ? T("Save my password →", "Enregistrer mon mot de passe →") : T("Confirm →", "Valider →")}</button>
            <button class="linkbtn" type="button" id="renvoi">${T("Send a new code", "Renvoyer un code")}</button>
            <button class="linkbtn" type="button" id="retour">${T("Back", "Retour")}</button>
          </div>
          <p class="form-msg" id="m" role="status"></p>
        </form>
      </div></div>`;
    const m = $("m");
    oeils();
    $("code").focus();
    $("retour").addEventListener("click", () => { codeCtx = null; authView("login"); });
    $("renvoi").addEventListener("click", async () => {
      msg(m, T("Sending…", "Envoi…"));
      const { error } = rec ? await sb.auth.resetPasswordForEmail(codeCtx.email) : await sb.auth.resend({ type: "signup", email: codeCtx.email });
      msg(m, error ? authErr(error) : T("New code sent.", "Nouveau code envoyé."), error ? "err" : "ok");
    });
    $("f").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const token = $("code").value.replace(/\D/g, "");
      if (token.length < 6) return msg(m, T("The code has at least 6 digits.", "Le code a au moins 6 chiffres."), "err");
      if (rec && $("mdp").value.length < 8) return msg(m, T("Password too short: at least 8 characters.", "Mot de passe trop court : au moins 8 caractères."), "err");
      msg(m, T("Checking…", "Vérification…"));
      const { error } = await sb.auth.verifyOtp({ email: codeCtx.email, token, type: codeCtx.type });
      if (error) return msg(m, authErr(error), "err");
      if (rec) {
        const { error: e2 } = await sb.auth.updateUser({ password: $("mdp").value });
        if (e2) return msg(m, authErr(e2), "err");
      }
      codeCtx = null;
      location.hash = "#/";
      route();
    });
  }

  function forgotView(email0 = "") {
    view.innerHTML = `
      <div class="auth-wrap">${authSide()}<div class="co-auth">
        <h1>${T("Forgot your password?", "Mot de passe oublié ?")}</h1>
        <p class="muted">${T("Type your e-mail: you'll receive a security code to choose a new password.", "Indiquez votre e-mail : vous recevrez un code de sécurité pour choisir un nouveau mot de passe.")}</p>
        <form id="f" novalidate>
          <div class="field"><label for="email">${T("E-mail", "E-mail")}</label><input id="email" type="email" autocomplete="email" required value="${esc(email0)}"></div>
          <div class="co-actions"><button class="btn btn-ink" type="submit">${T("Receive a code →", "Recevoir un code →")}</button><button class="linkbtn" type="button" id="retour">${T("Back", "Retour")}</button></div>
          <p class="form-msg" id="m" role="status"></p>
        </form>
      </div></div>`;
    $("retour").addEventListener("click", () => authView("login"));
    $("f").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const email = $("email").value.trim().toLowerCase();
      if (!email) return msg($("m"), T("Fill in your e-mail.", "Indiquez votre e-mail."), "err");
      msg($("m"), T("Sending…", "Envoi…"));
      const { error } = await sb.auth.resetPasswordForEmail(email);
      if (error) return msg($("m"), authErr(error), "err");
      codeCtx = { email, type: "recovery" };
      codeView();
    });
  }

  // ================================================================ DONNÉES
  async function charger() {
    const uid = session.user.id;
    const [p, e, j, pl, m, im, pt] = await Promise.all([
      sb.from("profils").select("*").eq("id", uid).maybeSingle(),
      sb.from("equipes").select("*").eq("coach_id", uid).order("cree_le"),
      sb.from("joueurs").select("*").eq("coach_id", uid).order("numero", { nullsFirst: false }).order("nom"),
      sb.from("plans_de_jeu").select("*").eq("coach_id", uid).order("maj_le", { ascending: false }),
      sb.from("matchs").select("*").eq("coach_id", uid).order("date_match", { ascending: false, nullsFirst: false }).order("cree_le", { ascending: false }),
      sb.from("images_pointage").select("match_id"),
      sb.from("pointages").select("match_id").eq("coach_id", uid),
    ]);
    const compte = (r) => (r.data || []).reduce((o, x) => ((o[x.match_id] = (o[x.match_id] || 0) + 1), o), {});
    D = { profil: p.data || { email: session.user.email }, equipes: e.data || [], joueurs: j.data || [], plans: pl.data || [], matchs: m.data || [], nImg: compte(im), nPt: compte(pt) };
    D.equipe = D.equipes[0] || null;
    // moteur sur Modal (contrat 05/12/2026) : matchs.avance {part, etape, etat, h} -> avancement, message, signe de vie.
    // « analyse » (nom du moteur) = « calcul » ici ; brouillon en cours sur une vidéo reçue = « Préparation »
    for (const x of D.matchs) {
      if (x.etat === "analyse") x.etat = "calcul";
      const a = x.avance;
      if (!a) continue;
      x.moteur = true; x.avancement = a.part || 0; x.message = a.etape || ""; x.vivant_le = a.h ? new Date(a.h * 1000).toISOString() : null;
      x.echec = a.etat === "echec" || (a.etat === "en cours" && !!a.h && Date.now() / 1000 - a.h > 900);
      if (x.etat === "video_recue" && a.etat === "en cours") x.etat = "preparation";
    }
    return D;
  }
  // le pointage demande d'abord le terrain exact (fondateur, 29/11/2026 : « tu sais pas sur quel terrain du TFC on
  // joue […] tu es obligé de demander ») : sans terrain choisi, « Régler le terrain » ouvre le choix du terrain
  const aTerrain = (m) => !!((m.video || {}).terrain);
  // équipe coachée : celle enregistrée ; sinon, pour un match du labo, celle qui reçoit (domicile) ou l'autre ;
  // l'équipe du compte seulement si le match ne connaît pas ses deux équipes
  const campDe = (m) => {
    const V = m.video || {}, E = V.equipes || [];
    if (V.camp) return V.camp;
    if (E.length === 2 && m.domicile != null && E[m.domicile ? 0 : 1]) return E[m.domicile ? 0 : 1];
    return E.length ? "" : (m.adversaire && D.equipe && D.equipe.nom) || "";
  };
  const lienPointage = (m) => (!aTerrain(m) ? `#/match/${m.id}/terrain` : m.moteur ? `/app/brouillon?match=${m.id}` : `/app/pointage?match=${m.id}`);
  // ce que le coach doit faire sur chaque match (fondateur, 30/11/2026 : « à vous, il y en a c'est pointer le terrain,
  // il y en a c'est dire sur quel terrain on a joué, il y en a c'est dire quelle équipe ») : un match peut en avoir
  // plusieurs. Terrain et équipe sont de simples informations : demandées à toutes les étapes, même match terminé.
  const ACTIONS = [
    { k: "reperes", nom: () => T("Markings to point", "Repères à pointer"), si: (m) => m.etat === "a_pointer", lien: (m) => lienPointage(m) },
    { k: "terrain", nom: () => T("Pitch to fill in", "Terrain à compléter"), si: (m) => !aTerrain(m), lien: (m) => `#/match/${m.id}/terrain` },
    { k: "equipe", nom: () => T("Team to fill in", "Équipe à indiquer"), si: (m) => !m.adversaire, lien: (m) => `#/match/${m.id}` },
  ];
  const aFaire = (m) => ACTIONS.filter((a) => a.si(m));
  // parti d'une étiquette de l'onglet Vidéos : une fois l'information donnée, retour à la même liste filtrée
  let retour = null;
  const suiviLance = (m) => ["calcul", "controle", "termine"].includes(m.etat);
  const initiales = () => { const n = (D && D.profil.nom) || session.user.email; return n.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join(""); };

  // ---------------------------------------------------------------- états
  const EN_COURS = ["video_recue", "preparation", "a_pointer", "pointage_fini", "calcul", "controle"];
  // Avancement RÉEL (29/11) : chaque étape pèse sa durée ; dans l'étape, la part faite est MESURÉE (matchs.avancement,
  // écrit par le moteur d'après son dossier : suivi_site.py) ; « à vous » = images pointées / images demandées.
  // Une étape de la machine n'est « en cours » que si le moteur a donné signe de vie depuis moins de 5 min (vivant_le).
  const POIDS = { cree: 2, video_recue: 3, preparation: 10, a_pointer: 10, pointage_fini: 2, calcul: 65, controle: 8, termine: 0 };
  const MACHINE = ["video_recue", "preparation", "pointage_fini", "calcul", "controle"];
  const partEtape = (m) => (m.etat === "a_pointer" ? (D && D.nImg[m.id] ? Math.min(1, (D.nPt[m.id] || 0) / D.nImg[m.id]) : 0) : Math.max(0, Math.min(1, m.avancement || 0)));
  const pct = (m) => {
    if (m.etat === "termine") return 100;
    let s = 0;
    for (const e of ETATS) { if (e.k === m.etat) return Math.min(99, Math.floor(s + POIDS[e.k] * partEtape(m))); s += POIDS[e.k]; }
    return 0;
  };
  const actif = (m) => MACHINE.includes(m.etat) && !!m.vivant_le && Date.now() - new Date(m.vivant_le).getTime() < (m.moteur ? 15 : 5) * 60e3;
  const enPause = (m) => MACHINE.includes(m.etat) && !actif(m);
  const pillM = (m) => (enPause(m) ? `<span class="pill pause" title="${esc(m.message || "")}">${T("Paused", "En pause")} · ${esc(etatNom(m.etat))}</span>` : pill(m.etat));
  const pctAttr = (m) => `data-pct="${m.id}"`;
  const pillClass = (e) => (e === "a_pointer" ? "turn" : e === "termine" ? "done" : e === "erreur" ? "err" : ["preparation", "calcul", "controle"].includes(e) ? "work" : "");
  const pill = (e) => `<span class="pill ${pillClass(e)}">${esc(etatNom(e))}</span>`;
  const frise = (e) => { const i = ETATS.findIndex((x) => x.k === e); return `<div class="frise" aria-hidden="true">${ETATS.map((_, j) => `<span class="${j < i ? "on" : j === i ? "now" : ""}"></span>`).join("")}</div>`; };
  const score = (m) => (m.score_nous != null && m.score_eux != null ? `${m.score_nous} – ${m.score_eux}` : "");
  function mrow(m) {
    const d = m.date_match ? new Date(m.date_match + "T12:00:00") : new Date(m.cree_le);
    return `<a class="mrow" href="#/match/${m.id}">
      <div class="date"><b>${d.getDate()}</b><span>${esc(fmtDate(d, { month: "short" }).replace(".", ""))}</span></div>
      <div><h3>${esc(m.titre)}</h3><p class="mmeta">${esc([m.competition, m.domicile === true ? T("Home", "Domicile") : m.domicile === false ? T("Away", "Extérieur") : ""].filter(Boolean).join(" · ") || fmtDate(d))}</p>
        ${m.etat !== "erreur" ? frise(m.etat) : ""}</div>
      <div class="r">${score(m) ? `<span class="score">${esc(score(m))}</span>` : ""}${pillM(m)}</div></a>`;
  }
  const vide = (icone, t1, t2, bouton) => `<div class="co-card empty">${icone}<p><b style="color:var(--ink)">${t1}</b></p>${t2 ? `<p class="small">${t2}</p>` : ""}${bouton || ""}</div>`;

  // ---------------------------------------------------------------- barre du haut + menu
  function majProgression() {
    const el = $("prog");
    if (!session || !D) { el.hidden = true; return; }
    el.hidden = false;
    const m = D.matchs.filter((x) => EN_COURS.includes(x.etat)).sort((a, b) => new Date(b.maj_le) - new Date(a.maj_le))[0];
    if (!m) { el.className = "co-prog idle"; el.href = "#/videos"; el.innerHTML = `<span class="live"><i></i>${T("Idle", "Au calme")}</span><span>${T("No analysis in progress", "Aucune analyse en cours")}</span>`; return; }
    el.className = "co-prog"; el.href = "#/match/" + m.id;
    el.className = "co-prog" + (enPause(m) ? " pause" : "");
    el.innerHTML = `<span class="live"><i></i>${m.etat === "a_pointer" ? T("Your turn", "À vous") : enPause(m) ? T("Paused", "En pause") : T("Live", "En cours")}</span>
      <span class="mid"><b>${esc(m.titre)} · <span class="muted" style="font-weight:500">${esc(etatNom(m.etat))}</span></b><span class="bar"><i ${pctAttr(m)} style="width:${pct(m)}%"></i></span></span><span class="pct"><span ${pctAttr(m)}>${pct(m)}</span> %</span>`;
  }
  // En direct : toutes les 15 s tant qu'une analyse avance. Changement d'étape ou passage en pause -> la page se redessine ;
  // simple progrès dans l'étape -> seuls les pourcentages et messages bougent (la caméra et les lignes ouvertes restent).
  const sigEtapes = () => JSON.stringify(D.matchs.map((m) => [m.id, m.etat, actif(m)]));
  const sigFine = () => JSON.stringify([D.matchs.map((m) => [m.id, m.avancement, m.message]), D.nPt]);
  function majFine() {
    D.matchs.forEach((m) => {
      document.querySelectorAll(`[data-pct="${m.id}"]`).forEach((el) => (el.tagName === "I" ? (el.style.width = pct(m) + "%") : (el.textContent = pct(m))));
      document.querySelectorAll(`[data-msg="${m.id}"]`).forEach((el) => (el.textContent = m.message || ""));
    });
  }
  let garderDefilement = false;
  // nouvelle version du site publiée pendant que la page est ouverte (fondateur 29/11 : page restée sur l'ancienne
  // version, la demande du terrain n'apparaissait pas) : rechargement tout seul, sur un écran de consultation seulement
  let versionVue = null;
  setInterval(async () => {
    if (document.hidden) return;
    try {
      const r = await fetch("/assets/app/espace.js", { method: "HEAD", cache: "no-store" });
      const v = r.ok && (r.headers.get("etag") || r.headers.get("last-modified"));
      if (!v) return;
      if (versionVue && v !== versionVue) {
        const h = location.hash.replace(/^#/, "") || "/";
        const lecture = h === "/" || h === "/rapports" || /^\/videos/.test(h) || /^\/match\/[0-9a-f-]{36}(\/(suivi|rapport))?$/.test(h);
        if (lecture && !document.querySelector("input:focus, textarea:focus, select:focus")) return location.reload();
      }
      versionVue = versionVue || v;
    } catch {}
  }, 60000);
  setInterval(async () => {
    if (!session || !D || document.hidden || !D.matchs.some((x) => EN_COURS.includes(x.etat) || x.etat === "cree")) return;
    const e0 = sigEtapes(), f0 = sigFine();
    try { await charger(); } catch { return; }
    majProgression();
    const h = location.hash.replace(/^#/, "") || "/";
    const affichage = h === "/" || h === "/rapports" || /^\/videos/.test(h) || /^\/match\/[0-9a-f-]{36}(\/suivi)?$/.test(h);
    if (!affichage) return;
    if (sigEtapes() !== e0) { garderDefilement = true; route(); }
    else if (sigFine() !== f0) majFine();
  }, 15000);

  function menu(h) {
    const nAFaire = D.matchs.filter((x) => aFaire(x).length).length;
    const cur = (k) => (k === h || (k === "/videos" && (h.startsWith("/match/") || h.startsWith("/videos"))) || (k === "/plans" && h.startsWith("/plan/")) || (k === "/parametres" && h.startsWith("/parametres")) ? ' aria-current="page"' : "");
    $("side").innerHTML = `
      <a class="primary" href="#/nouveau"${cur("/nouveau")}>${T("+ New video", "+ Nouvelle vidéo")}</a>
      <a class="tuto" href="#/tuto"${cur("/tuto")}>${ICON.tuto}${T("How it works", "Comment ça marche")}</a>
      <a href="#/"${cur("/")}>${ICON.home}${T("Home", "Accueil")}</a>
      <a href="#/videos"${cur("/videos")}>${ICON.video}${T("Videos", "Vidéos")}${nAFaire ? `<span class="badge">${nAFaire}</span>` : ""}</a>
      <a href="#/rapports"${cur("/rapports")}>${ICON.report}${T("Reports", "Rapports")}</a>
      <span class="grp">${T("Preparation", "Préparation")}</span>
      <a href="#/plans"${cur("/plans")}>${ICON.plan}${T("Game plans", "Plans de jeu")}</a>
      <a href="#/equipe"${cur("/equipe")}>${ICON.team}${T("Your team", "Votre équipe")}</a>
      <span class="spacer"></span>
      <a href="#/aide"${cur("/aide")}>${ICON.help}${T("Help", "Aide")}</a>
      <a href="#/parametres"${cur("/parametres")}>${ICON.gear}${T("Settings", "Paramètres")}</a>
      <a class="me" href="#/parametres"><span class="avatar">${esc(initiales())}</span><div><b>${esc(D.profil.nom || T("My account", "Mon compte"))}</b><span>${esc(session.user.email)}</span></div></a>
      <span class="ver">${T("Test access · free", "Accès test · gratuit")}</span>`;
    $("avatar").textContent = initiales();
    $("avatar").hidden = false;
  }

  // ================================================================ ACCUEIL
  let arreterCamera = null;
  function accueilView() {
    const M = D.matchs, nom = D.profil.nom, prenom = nom ? nom.split(" ")[0] : "";
    const aPointer = M.filter((x) => x.etat === "a_pointer");
    const enCours = M.filter((x) => ["video_recue", "preparation", "pointage_fini", "calcul", "controle"].includes(x.etat));
    const finis = M.filter((x) => x.etat === "termine");
    const salut = new Date().getHours() < 18 ? T("Hello", "Bonjour") : T("Good evening", "Bonsoir");
    const cur = aPointer[0] || M.filter((x) => EN_COURS.includes(x.etat)).sort((a, b) => new Date(b.maj_le) - new Date(a.maj_le))[0];
    const iCur = cur ? ETATS.findIndex((x) => x.k === cur.etat) : -1;
    const actifs = D.joueurs.filter((x) => x.actif), indispo = actifs.filter((x) => x.statut && x.statut !== "disponible"), capitaine = actifs.find((x) => x.capitaine);
    const etapes = [
      [!!(D.profil.nom && D.profil.club), T("Complete your profile", "Complétez votre profil"), "#/parametres"],
      [!!D.equipe, T("Create your team", "Créez votre équipe"), "#/equipe"],
      [actifs.length >= 11, T("Register at least 11 players", "Inscrivez au moins 11 joueurs"), "#/equipe"],
      [D.plans.length > 0, T("Write your first game plan", "Écrivez votre premier plan de jeu"), "#/plan/nouveau"],
      [M.length > 0, T("Send your first video", "Envoyez votre première vidéo"), "#/nouveau"],
      [M.some((x) => ["pointage_fini", "calcul", "controle", "termine"].includes(x.etat)), T("Set up the pitch of a match", "Réglez le terrain d'un match"), "#/videos"],
    ];
    const faits = etapes.filter((e) => e[0]).length;

    // ---- vue caméra, toute la largeur : vert = une analyse avance, blanc = rien en cours
    const dateTxt = fmtDate(new Date(), { weekday: "long", day: "numeric", month: "long" });
    const stage = cur ? `
      <section class="stage vert${enPause(cur) ? " pause" : ""}" aria-label="${T("Analysis in progress", "Analyse en cours")}">
        <canvas id="cam" aria-hidden="true"></canvas>
        <div class="stage-top">
          <div class="st-l"><span class="label"><i class="dot${enPause(cur) ? " off" : ""}"></i>${esc(prenom ? `${salut}, ${prenom}` : salut)} · ${esc(dateTxt)}</span>
            <h1>${cur.etat === "a_pointer" ? T("Your turn: set up the pitch", "À vous : réglez le terrain") : enPause(cur) ? T("Analysis paused", "Analyse en pause") : T("Analysis in progress…", "Analyse en cours…")}</h1>
            <p><b>${esc(cur.titre)}</b>${score(cur) ? " · " + esc(score(cur)) : ""} — ${T("step", "étape")} ${iCur + 1}/${ETATS.length} : ${esc(etatNom(cur.etat))}</p>
            ${cur.message && cur.etat !== "a_pointer" ? `<p class="st-msg" data-msg="${cur.id}">${esc(cur.message)}</p>` : ""}</div>
          <div class="st-r"><b class="st-pct"><span ${pctAttr(cur)}>${pct(cur)}</span><small>%</small></b>
            ${cur.etat === "a_pointer" ? `<a class="btn btn-ink btn-sm" href="${lienPointage(cur)}">${T("Set up the pitch →", "Régler le terrain →")}</a>` : `<a class="btn btn-ink btn-sm" href="#/match/${cur.id}">${T("Open the match →", "Ouvrir le match →")}</a>`}</div>
          <div class="st-bar"><i ${pctAttr(cur)} style="width:${pct(cur)}%"></i></div>
          <ol class="st-steps">${ETATS.map((e, j) => `<li class="${j < iCur ? "on" : j === iCur ? "now" : ""}">${esc(T(e.en, e.fr))}</li>`).join("")}</ol>
        </div>
      </section>`
      : (() => {
        // rien ne charge : même caméra, mêmes couleurs ; on montre le dernier match terminé s'il existe
        const der = finis.slice().sort((a, b) => new Date(b.date_match || b.maj_le) - new Date(a.date_match || a.maj_le))[0];
        const nous = D.equipe ? D.equipe.nom : T("Your team", "Votre équipe");
        const affiche = der ? (der.adversaire ? `${nous} ${T("vs", "contre")} ${der.adversaire}` : der.titre) : "";
        return `
      <section class="stage vert repos" aria-label="${T("No match loading", "Aucun match en train de charger")}">
        <canvas id="cam" aria-hidden="true"></canvas>
        <div class="stage-top">
          <div class="st-l"><span class="label">${esc(prenom ? `${salut}, ${prenom}` : salut)} · ${esc(dateTxt)}</span>
            ${der ? `<h1>${T("Your last match", "Votre dernier match")}</h1>
            <p><b>${esc(affiche)}</b>${score(der) ? " · " + esc(score(der)) : ""}${der.date_match ? " — " + esc(fmtDate(der.date_match, { day: "numeric", month: "long" })) : ""}. ${T("No match is loading.", "Aucun match n'est en train de charger.")}</p>`
            : `<h1>${M.length ? T("No match is loading.", "Aucun match n'est en train de charger.") : T("You haven't sent a video yet.", "Vous n'avez pas encore chargé de vidéo.")}</h1>
            <p>${T("Start with the “New video” button: Ciprio takes care of the rest.", "Commencez avec le bouton « Nouvelle vidéo » : Ciprio s'occupe du reste.")}</p>`}</div>
          <div class="st-r">${der ? `<a class="btn btn-line-w" href="#/match/${der.id}/rapport">${T("See the report", "Voir le rapport")}</a>` : ""}<a class="btn btn-ink" href="#/nouveau">${T("New video", "Nouvelle vidéo")}</a></div>
        </div>
      </section>`;
      })();

    // ---- vos derniers rapports : détaillés, match par match
    const carteRapport = (m) => {
      const p = m.plan || {}, nc = (p.consignes || []).length, ni = (p.individuelles || []).length, compo = (p.composition || []).filter(Boolean).length;
      const pret = m.etat === "termine";
      const vic = m.score_nous != null && m.score_eux != null ? (m.score_nous > m.score_eux ? ["V", T("Win", "Victoire")] : m.score_nous < m.score_eux ? ["D", T("Loss", "Défaite")] : ["N", T("Draw", "Nul")]) : null;
      return `<a class="rcard" href="#/match/${m.id}/${pret ? "rapport" : "suivi"}">
        <div class="rc-top"><span class="label">${esc([fmtDate(m.date_match, { day: "numeric", month: "short", year: "numeric" }), m.competition].filter(Boolean).join(" · ") || T("Match", "Match"))}</span>${pret ? `<span class="pill done">${T("Report", "Rapport")}</span>` : pillM(m)}</div>
        <div class="rc-mid"><h3>${esc(m.titre)}</h3>${score(m) ? `<span class="rc-score">${esc(score(m))}${vic ? `<i class="res res-${vic[0]}" title="${vic[1]}">${vic[0]}</i>` : ""}</span>` : ""}</div>
        <dl class="rc-dl">
          <div><dt>${T("Game plan", "Plan de jeu")}</dt><dd>${p.nom ? esc(p.nom) : "—"}</dd></div>
          <div><dt>${T("System", "Système")}</dt><dd>${esc(p.systeme || "—")}</dd></div>
          <div><dt>${T("Instructions", "Consignes")}</dt><dd>${nc + ni ? `${nc} ${T("team", "coll.")} · ${ni} ${T("indiv.", "indiv.")}` : "—"}</dd></div>
          <div><dt>${T("Line-up", "Composition")}</dt><dd>${compo ? `${compo}/11` : "—"}</dd></div>
          <div><dt>${T("Venue", "Lieu")}</dt><dd>${m.domicile == null ? "—" : m.domicile ? T("Home", "Domicile") : T("Away", "Extérieur")}</dd></div>
        </dl>
        ${pret ? "" : `<div class="rc-prog"><span class="frise-txt">${esc(etatNom(m.etat))}</span><span class="bar"><i ${pctAttr(m)} style="width:${pct(m)}%"></i></span></div>`}
        <span class="rc-go">${pret ? T("Open the report", "Ouvrir le rapport") : T("Follow the analysis", "Suivre l'analyse")} →</span></a>`;
    };
    const rapports = finis.length ? finis.slice(0, 3) : M.slice(0, 3);
    const blocRapports = `<section class="home-sec">
        <div class="sec-h"><div><span class="label">${T("Analysis", "Analyse")}</span><h2>${finis.length ? T("Your latest reports", "Vos derniers rapports") : T("Your reports to come", "Vos prochains rapports")}</h2></div><a class="btn btn-line btn-sm" href="#/rapports">${T("All reports", "Tous les rapports")}</a></div>
        ${rapports.length ? `<div class="rgrid">${rapports.map(carteRapport).join("")}</div>`
          : `<div class="co-card empty">${ICON.report}<p><b style="color:var(--ink)">${T("No report yet", "Pas encore de rapport")}</b></p><p class="small">${T("Each analysed match gives a report: your game plan measured, team and player by player.", "Chaque match analysé donne un rapport : votre plan de jeu mesuré, pour l'équipe et joueur par joueur.")}</p><a class="btn btn-ink btn-sm" href="#/nouveau">${T("Send a video", "Envoyer une vidéo")}</a></div>`}
      </section>`;

    // ce qui attend le coach, par action : chaque bouton ouvre la liste triée (onglet Vidéos)
    const pourVous = M.filter((x) => aFaire(x).length);
    const aFaireHtml = pourVous.length ? `<div class="callout" style="margin-bottom:22px"><div><p><b>${T(`To do on ${pourVous.length} match${pourVous.length > 1 ? "es" : ""}`, `À faire sur ${pourVous.length} match${pourVous.length > 1 ? "s" : ""}`)}</b></p>
        <div class="co-actions" style="margin-top:10px">${ACTIONS.map((a) => [a, M.filter(a.si).length]).filter(([, n]) => n).map(([a, n]) => `<a class="btn btn-ink btn-sm" href="#/videos/pour_vous/${a.k}">${a.nom()} · ${n}</a>`).join("")}</div></div></div>` : "";
    view.innerHTML = `${stage}${aFaireHtml}
      <div class="facts" style="margin-bottom:30px">
        <a href="#/videos/tous"><span class="k">${T("Videos", "Vidéos")}</span><b>${M.length}</b><small>${T("sent to Ciprio", "envoyées à Ciprio")}</small><span class="go">→</span></a>
        <a href="#/videos/${aPointer.length ? "pour_vous/reperes" : "en_cours"}"><span class="k">${T("In progress", "En cours")}</span><b>${enCours.length + aPointer.length}</b><small>${aPointer.length ? T(`${aPointer.length} to point`, `dont ${aPointer.length} à pointer`) : T("being analysed", "en analyse")}</small><span class="go">→</span></a>
        <a href="#/rapports"><span class="k">${T("Reports", "Rapports")}</span><b>${finis.length}</b><small>${T("analyses completed", "analyses terminées")}</small><span class="go">→</span></a>
        <a href="#/equipe"><span class="k">${T("Squad", "Effectif")}</span><b>${actifs.length}</b><small>${indispo.length ? T(`${indispo.length} unavailable`, `dont ${indispo.length} indisponible(s)`) : T("active players", "joueurs actifs")}</small><span class="go">→</span></a>
      </div>
      ${blocRapports}
      <div class="grid g-main">
        <div class="stack">
          <div class="co-card">
            <div class="card-h"><div><span class="label">${T("Activity", "Activité")}</span><h2>${T("Latest videos", "Dernières vidéos")}</h2></div><a class="btn btn-line btn-sm" href="#/videos">${T("See all", "Tout voir")}</a></div>
            ${M.length ? `<div class="mlist">${M.slice(0, 5).map(mrow).join("")}</div>` : `<div class="empty">${ICON.video}<p>${T("No video yet.", "Aucune vidéo pour l'instant.")}</p></div>`}
          </div>
          <div class="co-card">
            <div class="card-h"><div><span class="label">${T("Preparation", "Préparation")}</span><h2>${T("Your game plans", "Vos plans de jeu")}</h2></div><a class="btn btn-line btn-sm" href="#/plan/nouveau">${T("New plan", "Nouveau plan")}</a></div>
            ${D.plans.length ? `<div class="plist">${D.plans.slice(0, 4).map((p) => `<a href="#/plan/${p.id}"><span class="sys">${esc(p.systeme || "—")}</span><b>${esc(p.nom)}</b><span class="muted small">${(p.consignes || []).length} ${T("team instr.", "consignes coll.")} · ${(p.individuelles || []).length} ${T("indiv.", "indiv.")} · ${(p.composition || []).filter(Boolean).length}/11</span><span class="go">→</span></a>`).join("")}</div>`
              : `<p class="muted small">${T("No game plan yet: write your instructions once, reuse them match after match.", "Pas encore de plan : écrivez vos consignes une fois, réutilisez-les match après match.")}</p>`}
          </div>
        </div>
        <div class="stack">
          <div class="co-card">
            <div class="card-h"><div><span class="label">${T("Squad", "Effectif")}</span><h2>${D.equipe ? esc(D.equipe.nom) : T("Your team", "Votre équipe")}</h2></div><a class="btn btn-line btn-sm" href="#/equipe">${T("Manage", "Gérer")}</a></div>
            ${D.equipe ? `<dl class="dl">
                <dt>${T("Available", "Disponibles")}</dt><dd><b>${actifs.length - indispo.length}</b> / ${actifs.length}</dd>
                <dt>${T("Usual system", "Système habituel")}</dt><dd>${esc(D.equipe.systeme || "—")}</dd>
                <dt>${T("Captain", "Capitaine")}</dt><dd>${capitaine ? esc(nomJoueur(capitaine)) : "—"}</dd>
                <dt>${T("Category", "Catégorie")}</dt><dd>${esc([D.equipe.categorie, D.equipe.niveau].filter(Boolean).join(" · ") || "—")}</dd></dl>
              ${indispo.length ? `<div class="indispo"><span class="label">${T("Unavailable", "Indisponibles")}</span>${indispo.map((j) => `<span class="ij"><b>${esc(nomJoueur(j))}</b><span class="tag st-${j.statut}">${esc(statut(j.statut))}</span></span>`).join("")}</div>` : ""}`
              : `<p class="muted small">${T("Create your team and register your players: Ciprio uses their numbers to recognise them.", "Créez votre équipe et inscrivez vos joueurs : Ciprio se sert de leurs numéros pour les reconnaître.")}</p><div class="co-actions" style="margin-top:14px"><a class="btn btn-ink btn-sm" href="#/equipe">${T("Create my team", "Créer mon équipe")}</a></div>`}
          </div>
          ${faits < etapes.length ? `<div class="co-card">
            <div class="card-h"><div><span class="label">${T("Set-up", "Mise en route")}</span><h2>${T("Getting started", "Pour bien démarrer")}</h2></div><span class="pill">${faits} / ${etapes.length}</span></div>
            <div class="meter" style="margin-top:0"><i style="width:${Math.round((faits / etapes.length) * 100)}%"></i></div>
            <ul class="check">${etapes.map(([ok, t, h]) => `<li class="${ok ? "ok" : ""}"><a href="${h}"><i>${ok ? "✓" : ""}</i>${esc(t)}</a></li>`).join("")}</ul>
          </div>` : ""}
          <a class="co-card tuto-card" href="#/tuto"><div><span class="k">${T("Guide", "Guide")}</span><h2>${T("How it works, step by step", "Comment ça marche, étape par étape")}</h2>
            <p>${T("From your squad to the report: what you do, what Ciprio does.", "De votre effectif au rapport : ce que vous faites, ce que fait Ciprio.")}</p></div><span class="btn btn-sm">${T("Open →", "Ouvrir →")}</span></a>
        </div>
      </div>`;
    if (arreterCamera) arreterCamera();
    arreterCamera = window.CIPRIO_CAMERA ? CIPRIO_CAMERA.monter($("cam"), { mode: "vert" }) : null;
  }

  // ================================================================ NOUVELLE VIDÉO
  function nouveauView() {
    const fichierOk = CIPRIO_VIDEO.disponible();
    const eq = D.equipe;
    view.innerHTML = `
      <div class="co-head"><div><h1>${T("New video", "Nouvelle vidéo")}</h1><p>${T("Tell Ciprio about the match, then send the video. You can complete the details later.", "Décrivez le match à Ciprio, puis envoyez la vidéo. Vous pourrez compléter plus tard.")}</p></div></div>
      <form id="f" class="co-card" style="padding:0;max-width:820px" novalidate>
        <div class="fsec"><h3><span class="n">1</span>${T("The match", "Le match")}</h3>
          <div class="frow">
            <div class="field"><label for="camp">${T("Team you coach", "Équipe que vous coachez")}</label><input id="camp" required value="${esc((eq && eq.nom) || "")}" placeholder="${T("e.g. FC Riverside U17", "ex. US Colomiers U17")}"></div>
            <div class="field"><label for="adv">${T("Opponent", "Adversaire")}</label><input id="adv" required placeholder="${T("e.g. FC Riverside", "ex. FC Balma")}"></div>
          </div>
          <div class="frow">
            <div class="field"><label for="comp">${T("Competition", "Compétition")} <small>${T("(optional)", "(facultatif)")}</small></label><input id="comp" placeholder="${T("League, cup, friendly…", "Championnat, coupe, amical…")}"></div>
            <div class="field"><label>${T("Ground", "Stade")}</label><p class="muted small" style="margin:6px 0 0">${T("Asked right after: you choose the exact pitch on a map.", "Demandé juste après : vous choisissez le terrain exact sur une carte.")}</p></div>
          </div>
          <div class="frow3">
            <div class="field"><label for="date">${T("Date", "Date")}</label><input id="date" type="date" value="${new Date().toISOString().slice(0, 10)}"></div>
            <div class="field"><label for="dom">${T("Venue", "Lieu")}</label><select id="dom"><option value="1">${T("Home", "Domicile")}</option><option value="0">${T("Away", "Extérieur")}</option></select></div>
            <div class="field"><label>${T("Score", "Score")} <small>${T("(optional)", "(facultatif)")}</small></label><div style="display:flex;gap:8px;align-items:center"><input id="sn" type="number" min="0" max="99" placeholder="${T("Us", "Nous")}"><span class="muted">–</span><input id="se" type="number" min="0" max="99" placeholder="${T("Them", "Eux")}"></div></div>
          </div>
          ${D.equipes.length > 1 ? `<div class="field"><label for="eq">${T("Team", "Équipe")}</label><select id="eq">${D.equipes.map((x) => `<option value="${x.id}">${esc(x.nom)}</option>`).join("")}</select></div>` : ""}
        </div>
        <div class="fsec"><h3><span class="n">2</span>${T("Shirt colours", "Couleurs des maillots")}</h3>
          <p class="muted small" style="margin:-6px 0 14px">${T("Helps Ciprio tell the two teams apart.", "Aide Ciprio à distinguer les deux équipes.")}</p>
          <div class="frow">
            <div class="field"><label for="cn">${T("Your team", "Votre équipe")}</label><input id="cn" type="color" value="${esc((eq && eq.couleur_domicile) || "#12a150")}"></div>
            <div class="field"><label for="ce">${T("Opponent", "Adversaire")}</label><input id="ce" type="color" value="#e5484d"></div>
          </div>
        </div>
        <div class="fsec"><h3><span class="n">3</span>${T("Game plan", "Plan de jeu")}</h3>
          <p class="muted small" style="margin:-6px 0 14px">${T("Ciprio will measure the match against these instructions.", "Ciprio mesurera le match par rapport à ces consignes.")}</p>
          ${D.plans.length ? `<div class="field"><label for="plan">${T("Choose a plan", "Choisir un plan")}</label><select id="plan"><option value="">${T("No plan for this match", "Pas de plan pour ce match")}</option>${D.plans.map((p) => `<option value="${p.id}">${esc(p.nom)}${p.systeme ? " · " + esc(p.systeme) : ""}</option>`).join("")}</select></div>`
            : `<div class="callout info"><p class="small">${T("You don't have a game plan yet. You can add one to this match later.", "Vous n'avez pas encore de plan de jeu. Vous pourrez en ajouter un à ce match plus tard.")}</p><a class="btn btn-line btn-sm" href="#/plan/nouveau">${T("Write a plan", "Écrire un plan")}</a></div>`}
        </div>
        <div class="fsec"><h3><span class="n">4</span>${T("The video", "La vidéo")}</h3>
          <label class="radio"><input type="radio" name="src" value="lien" checked><span>${T("Veo link to copy and paste", "Lien Veo à copier-coller")} <span class="tag">${T("Recommended", "Recommandé")}</span><small>${T("Ciprio uses Veo's panorama view (the two fixed cameras that film the whole pitch): a much more precise analysis. You'll need to be signed in to your Veo account.", "Ciprio utilise la vue panorama de Veo (les deux caméras fixes qui filment tout le terrain) : l'analyse est bien plus précise. Il faudra être connecté à votre compte Veo.")}</small></span></label>
          <label class="radio ${fichierOk ? "" : "off"}"><input type="radio" name="src" value="fichier" ${fichierOk ? "" : "disabled"}><span>${T("Upload the match video", "Déposer la vidéo du match")}<small>${T("Only the video that follows the play can be downloaded, never the panorama: the analysis is less precise.", "Seule la vidéo qui suit le jeu se télécharge, jamais le panorama : l'analyse est moins précise.")}${fichierOk ? "" : " " + T("Coming soon: video storage is being set up.", "Bientôt : le stockage des vidéos est en cours de mise en place.")}</small></span></label>
          <label class="radio"><input type="radio" name="src" value="local"><span>${T("Ciprio already has the video", "Ciprio a déjà la vidéo")}<small>${T("Sent another way (test matches).", "Envoyée autrement (matchs de test).")}</small></span></label>
          <div class="field" id="lienbox" style="margin-top:10px"><label for="lien">${T("Link to your Veo match", "Lien de votre match Veo")}</label><input id="lien" type="url" placeholder="https://app.veo.co/matches/…"></div>
          <div class="field" id="fichbox" hidden><input id="fich" type="file" accept="video/*"></div>
          <div class="co-actions" style="margin-top:14px"><button class="btn btn-ink" type="submit">${T("Send the match →", "Envoyer le match →")}</button><a class="linkbtn" href="#/videos">${T("Cancel", "Annuler")}</a></div>
          <p class="form-msg" id="m" role="status"></p>
        </div>
      </form>`;
    const src = () => view.querySelector("input[name=src]:checked").value;
    view.querySelectorAll("input[name=src]").forEach((r) => r.addEventListener("change", () => { $("lienbox").hidden = src() !== "lien"; $("fichbox").hidden = src() !== "fichier"; }));
    $("f").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const m = $("m"), adv = $("adv").value.trim(), camp = $("camp").value.trim();
      if (!camp) return msg(m, T("Fill in the team you coach.", "Indiquez l'équipe que vous coachez."), "err");
      if (!adv) return msg(m, T("Fill in the opponent.", "Indiquez l'adversaire."), "err");
      const dom = $("dom").value === "1";
      // équipe qui reçoit d'abord, comme les matchs du labo ; lu par le moteur dans matchs.video
      const video = { type: src(), camp, equipes: dom ? [camp, adv] : [adv, camp] };
      if (video.type === "lien") {
        const lien = $("lien").value.trim();
        if (!/^https:\/\/([a-z0-9-]+\.)*veo\.co(\/|$)/i.test(lien)) return msg(m, T("Paste the link to your Veo match (app.veo.co/…).", "Collez le lien de votre match Veo (app.veo.co/…)."), "err");
        video.lien = lien;
        video.vue = "panorama";
      }
      if (video.type === "fichier") video.vue = "suivi";   // vidéo qui suit le jeu : suivi actuel, moins précis
      if (video.type === "fichier" && !$("fich").files[0]) return msg(m, T("Choose the video file.", "Choisissez le fichier vidéo."), "err");
      const plan = $("plan") && $("plan").value ? D.plans.find((p) => p.id === $("plan").value) : null;
      const n = (id) => ($(id).value === "" ? null : Number($(id).value));
      msg(m, T("Sending…", "Envoi…"));
      const rec = { coach_id: session.user.id, titre: (L() === "fr" ? "Contre " : "vs ") + adv, adversaire: adv, competition: $("comp").value.trim() || null,
        date_match: $("date").value || null, domicile: dom, score_nous: n("sn"), score_eux: n("se"),
        couleur_nous: $("cn").value, couleur_eux: $("ce").value, equipe_id: ($("eq") && $("eq").value) || (D.equipe && D.equipe.id) || null,
        plan: plan ? { plan_id: plan.id, nom: plan.nom, systeme: plan.systeme, consignes: plan.consignes, individuelles: plan.individuelles, composition: plan.composition || [], positions: plan.positions || [] } : {}, video, etat: "cree" };
      const { data, error } = await sb.from("matchs").insert(rec).select("id").single();
      if (error) return msg(m, error.message, "err");
      if (video.type === "fichier") {
        try { await CIPRIO_VIDEO.envoyer(data.id, $("fich").files[0], (p) => msg(m, T("Uploading… ", "Envoi… ") + Math.round(p * 100) + " %")); }
        catch (e) { return msg(m, String(e.message || e), "err"); }
      }
      await charger();
      location.hash = "#/match/" + data.id + (video.type === "lien" ? "/veo" : "/terrain");   // Veo d'abord, puis le stade exact
    });
  }

  // ================================================================ VIDÉOS
  let filtre = "tous", action = null, recherche = "";
  const VIG = {};                                   // vignette de chaque match : 1re image choisie par Ciprio (lien signé)
  async function vignettes(ids) {
    const manque = ids.filter((id) => !(id in VIG));
    if (!manque.length) return;
    manque.forEach((id) => (VIG[id] = null));
    const { data } = await sb.from("images_pointage").select("match_id,chemin,ordre").in("match_id", manque).order("ordre");
    const premiere = {};
    (data || []).forEach((x) => { if (!premiere[x.match_id]) premiere[x.match_id] = x.chemin; });
    const chemins = Object.values(premiere);
    if (!chemins.length) return;
    const { data: urls } = await sb.storage.from("pointage").createSignedUrls(chemins, 3600);
    const par = Object.fromEntries((urls || []).map((u) => [u.path, u.signedUrl]));
    for (const [id, c] of Object.entries(premiere)) VIG[id] = par[c] || null;
  }
  const resultat = (m) => (m.score_nous != null && m.score_eux != null ? (m.score_nous > m.score_eux ? "V" : m.score_nous < m.score_eux ? "D" : "N") : "");
  function vrow(m) {
    const d = m.date_match ? new Date(m.date_match + "T12:00:00") : new Date(m.cree_le);
    const i = ETATS.findIndex((x) => x.k === m.etat), p = m.plan || {}, nImg = D.nImg[m.id] || 0, nPt = D.nPt[m.id] || 0;
    const fini = m.etat === "termine", err = m.etat === "erreur", r = resultat(m);
    const lieu = m.domicile == null ? "" : m.domicile ? T("Home", "Domicile") : T("Away", "Extérieur");
    let plus;
    if (fini) {
      plus = `<div class="vr-acts">
          <a class="act" href="#/match/${m.id}/rapport"><b>${T("See the report", "Voir le rapport")}</b><small>${T("Game plan, measured", "Plan de jeu mesuré")}</small></a>
          <a class="act" href="#/match/${m.id}/rapport"><b>${T("See the stats", "Voir les stats")}</b><small>${T("Team and players", "Équipe et joueurs")}</small></a>
          <a class="act" href="#/match/${m.id}/plan"><b>${T("See the team", "Voir l'équipe")}</b><small>${p.systeme ? esc(p.systeme) + " · " : ""}${(p.composition || []).filter(Boolean).length}/11</small></a>
          <a class="act" href="#/match/${m.id}/infos"><b>${T("See the result", "Voir le résultat")}</b><small>${esc(score(m) || T("Add the score", "Ajouter le score"))}</small></a>
          <a class="act" href="#/match/${m.id}/plan"><b>${T("Game plan", "Plan de jeu")}</b><small>${esc(p.nom || T("None", "Aucun"))}</small></a>
          ${nImg ? `<a class="act" href="/app/pointage?match=${m.id}"><b>${T("My markings", "Mes repères")}</b><small>${nPt}/${nImg} images</small></a>` : ""}
        </div>`;
    } else {
      const action = m.etat === "a_pointer" ? `<a class="btn btn-ink btn-sm" href="${lienPointage(m)}">${T("Set up the pitch →", "Régler le terrain →")}</a>`
        : `<a class="btn btn-ink btn-sm" href="#/match/${m.id}">${T("Open the match →", "Ouvrir le match →")}</a>`;
      plus = `<div class="vr-steps"><ol>${ETATS.map((e, j) => `<li class="${err ? "" : j < i ? "on" : j === i ? "now" : ""}"><b>${String(j + 1).padStart(2, "0")}</b>${esc(T(e.en, e.fr))}</li>`).join("")}</ol></div>
        <div class="vr-side">
          <dl class="kv col"><div><dt>${T("Step", "Étape")}</dt><dd>${err ? "—" : `${i + 1} / ${ETATS.length}`}</dd></div>
            <div><dt>${T("Images pointed", "Images pointées")}</dt><dd>${nImg ? `${nPt} / ${nImg}` : "—"}</dd></div>
            <div><dt>${T("Updated", "Mis à jour")}</dt><dd>${esc(fmtDate(m.maj_le, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</dd></div></dl>
          ${err ? `<p class="small" style="color:var(--bad)">${T("A problem occurred. Ciprio has been notified.", "Un problème est survenu. Ciprio est prévenu.")}</p>` : action}
        </div>`;
    }
    return `<div class="vrow ${fini ? "fini" : err ? "err" : "encours"}" data-m="${m.id}" tabindex="0">
      <div class="vr-head">
        <span class="vr-thumb" data-v="${m.id}"><i>${fini ? "▶" : ""}</i></span>
        <div class="vr-tt"><a class="vr-title" href="#/match/${m.id}"><b>${esc(m.titre)}</b><small>${esc([m.competition, lieu].filter(Boolean).join(" · ") || T("Match", "Match"))}</small></a>
          ${aFaire(m).length ? `<span class="vr-todo">${aFaire(m).map((a) => `<a class="todo todo-${a.k}" data-todo="${a.k}" href="${a.lien(m)}">${a.nom()}</a>`).join("")}</span>` : ""}</div>
        <span class="vr-date"><b>${d.getDate()}</b>${esc(fmtDate(d, { month: "short", year: "numeric" }).replace(".", ""))}</span>
        <span class="vr-score">${score(m) ? `${esc(score(m))}${r ? `<i class="res res-${r}">${r}</i>` : ""}` : "—"}</span>
        <span class="vr-plan">${p.nom ? `<b>${esc(p.nom)}</b><small>${esc(p.systeme || "")}</small>` : `<small>${T("No plan", "Pas de plan")}</small>`}</span>
        <span class="vr-state">${pillM(m)}${!fini && !err ? `<span class="vr-bar"><i ${pctAttr(m)} style="width:${pct(m)}%"></i></span><small><span ${pctAttr(m)}>${pct(m)}</span> %</small>` : ""}</span>
        <span class="vr-chev" aria-hidden="true"></span>
      </div>
      <div class="vr-more"><div class="vr-in">
        <div class="vr-vid" data-vid="${m.id}"><canvas></canvas><div class="vr-hud"><span><i></i>${fini ? T("Analysed", "Analysé") : err ? T("Stopped", "Arrêté") : (enPause(m) ? T("Paused", "En pause") : T("Processing", "Traitement"))}</span><b>${fini ? "100 %" : err ? "—" : `<span ${pctAttr(m)}>${pct(m)}</span> %`}</b></div>${!fini && !err ? `<span class="vr-scan"></span>` : ""}</div>
        ${plus}
      </div></div>
    </div>`;
  }
  function videosView(f, act) {
    if (f) { filtre = f; action = act || null; }
    const F = { tous: () => true, pour_vous: (m) => aFaire(m).length > 0, en_cours: (m) => EN_COURS.includes(m.etat) && m.etat !== "a_pointer" || m.etat === "cree", termines: (m) => m.etat === "termine", erreur: (m) => m.etat === "erreur" };
    const noms = { tous: T("All", "Toutes"), pour_vous: T("Your turn", "À vous"), en_cours: T("In progress", "En cours"), termines: T("Done", "Terminées"), erreur: T("Problem", "Problème") };
    const cams = new Map();
    const fermer = (row) => { const s = cams.get(row); if (s) { s(); cams.delete(row); } };
    const ouvrir = (row) => {
      if (cams.has(row)) return;
      const id = row.dataset.m, vid = row.querySelector(".vr-vid");
      if (VIG[id]) { vid.style.backgroundImage = `url("${VIG[id]}")`; vid.classList.add("img"); cams.set(row, () => {}); return; }
      if (window.CIPRIO_CAMERA) cams.set(row, CIPRIO_CAMERA.monter(vid.querySelector("canvas"), { mode: row.classList.contains("fini") ? "blanc" : "vert", haut: 0.36 }));
    };
    const draw = () => {
      cams.forEach((s) => s()); cams.clear();
      const q = recherche.toLowerCase();
      const base = D.matchs.filter(F[filtre]), choisie = ACTIONS.find((a) => a.k === action);
      $("actions").innerHTML = `<span class="flabel">${T("To do", "À faire")}</span>` + ACTIONS.map((a) => `<button type="button" class="todo todo-${a.k}" data-a="${a.k}" aria-pressed="${a === choisie}">${a.nom()}<span class="c">${base.filter(a.si).length}</span></button>`).join("");
      const L2 = base.filter((m) => !choisie || choisie.si(m)).filter((m) => !q || [m.titre, m.adversaire, m.competition].join(" ").toLowerCase().includes(q));
      $("liste").innerHTML = L2.length ? `<div class="vlist"><div class="vl-h"><span></span><span>${T("Match", "Match")}</span><span>${T("Date", "Date")}</span><span>${T("Score", "Score")}</span><span>${T("Game plan", "Plan de jeu")}</span><span>${T("Status", "État")}</span><span></span></div>${L2.map(vrow).join("")}</div>`
        : (D.matchs.length ? `<div class="co-card empty"><p>${T("No video matches this filter.", "Aucune vidéo pour ce filtre.")}</p></div>`
        : vide(ICON.video, T("No video yet", "Aucune vidéo pour l'instant"), T("Send your first match: Ciprio takes care of the rest.", "Envoyez votre premier match : Ciprio s'occupe du reste."), `<a class="btn btn-ink btn-sm" href="#/nouveau">${T("+ New video", "+ Nouvelle vidéo")}</a>`));
      view.querySelectorAll(".seg button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.f === filtre)));
      view.querySelectorAll(".vrow").forEach((row) => {
        row.addEventListener("mouseenter", () => ouvrir(row));
        row.addEventListener("mouseleave", () => { if (!row.classList.contains("open")) fermer(row); });
        row.querySelector(".vr-head").addEventListener("click", (ev) => { if (ev.target.closest("a")) return; row.classList.toggle("open"); if (row.classList.contains("open")) ouvrir(row); else fermer(row); });
        row.addEventListener("keydown", (ev) => { if (ev.key === "Enter" && ev.target === row) { row.classList.toggle("open"); ouvrir(row); } });
      });
      vignettes(L2.map((m) => m.id)).then(() => view.querySelectorAll(".vr-thumb").forEach((t) => { const u = VIG[t.dataset.v]; if (u) { t.style.backgroundImage = `url("${u}")`; t.classList.add("img"); } })).catch(() => {});
    };
    const tot = D.matchs.length, fin = D.matchs.filter((m) => m.etat === "termine").length, cours = D.matchs.filter((m) => EN_COURS.includes(m.etat)).length;
    view.innerHTML = `
      <div class="co-head"><div><h1>${T("Videos", "Vidéos")}</h1><p>${T("All your matches and where each analysis stands. Hover a match to unfold it.", "Tous vos matchs et où en est chaque analyse. Passez la souris sur un match pour le déplier.")}</p></div>
        <dl class="kv"><div><dt>${T("Matches", "Matchs")}</dt><dd>${tot}</dd></div><div><dt>${T("In progress", "En cours")}</dt><dd>${cours}</dd></div><div><dt>${T("Analysed", "Analysés")}</dt><dd>${fin}</dd></div></dl>
        <div class="actions"><a class="btn btn-ink" href="#/nouveau">${T("+ New video", "+ Nouvelle vidéo")}</a></div></div>
      <div class="toolbar">
        <div class="seg" role="group">${Object.keys(F).map((k) => `<button type="button" data-f="${k}">${noms[k]}<span class="c">${D.matchs.filter(F[k]).length}</span></button>`).join("")}</div>
        <label class="search">${ICON.search}<input id="q" type="search" placeholder="${T("Search a match", "Chercher un match")}" value="${esc(recherche)}"></label>
      </div>
      <div class="todo-bar" id="actions" role="group" aria-label="${T("To do", "À faire")}"></div>
      <div id="liste"></div>`;
    // le choix est gardé dans l'adresse : la mise à jour automatique et le bouton Retour retombent sur la même liste
    const adresse = () => `#/videos/${filtre}${action ? "/" + action : ""}`;
    const choisirListe = () => { history.replaceState(null, "", adresse()); draw(); };
    view.querySelectorAll(".seg button").forEach((b) => b.addEventListener("click", () => { filtre = b.dataset.f; action = null; choisirListe(); }));
    $("actions").addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b) { action = action === b.dataset.a ? null : b.dataset.a; choisirListe(); } });
    $("liste").addEventListener("click", (e) => { const a = e.target.closest("[data-todo]"); retour = a && a.dataset.todo !== "reperes" ? adresse() : null; });
    $("q").addEventListener("input", (e) => { recherche = e.target.value; draw(); });
    draw();
  }

  // ================================================================ FICHE D'UN MATCH
  async function matchView(id, onglet = "suivi") {
    const m = D.matchs.find((x) => x.id === id);
    if (!m) { view.innerHTML = `<a class="back" href="#/videos">← ${T("Videos", "Vidéos")}</a>${vide("", T("Match not found", "Match introuvable"), "")}`; return; }
    const i = ETATS.findIndex((x) => x.k === m.etat);
    const nImg = D.nImg[m.id] || 0, nPt = D.nPt[m.id] || 0;
    const tabs = [["suivi", T("Progress", "Suivi")], ["plan", T("Game plan", "Plan de jeu")], ["rapport", T("Report", "Rapport")], ["infos", T("Details", "Infos")]];
    let corps = "";
    if (onglet === "suivi") {
      let action = "";
      if (m.etat === "a_pointer") action = `<div class="callout" style="margin-top:18px"><p><b>${T("It's your turn.", "C'est à vous.")}</b> ${T("Point a few markings of the pitch on the images Ciprio chose. About 5 minutes.", "Pointez quelques repères du terrain sur les images choisies par Ciprio. Environ 5 minutes.")}${nImg ? ` <span class="muted">(${nPt}/${nImg} ${T("images done", "images faites")})</span>` : ""}</p><a class="btn btn-ink btn-sm" href="${lienPointage(m)}">${T("Set up the pitch →", "Régler le terrain →")}</a></div>`;
      else if (m.etat === "erreur") action = `<div class="callout err" style="margin-top:18px"><p><b>${T("A problem occurred.", "Un problème est survenu.")}</b> ${T("Ciprio has been notified and will get back to you.", "Ciprio est prévenu et revient vers vous.")}</p></div>`;
      else if (m.etat === "cree") action = `<div class="callout info" style="margin-top:18px"><p>${T("Ciprio will fetch the video and prepare the images to point. You'll be notified here.", "Ciprio va récupérer la vidéo et préparer les images à pointer. Vous le verrez ici.")}</p>${(m.video || {}).type === "lien" ? `<a class="btn btn-line btn-sm" href="#/match/${m.id}/veo">${T("Veo sign-in", "Connexion à Veo")}</a>` : ""}</div>`;
      else if (["video_recue", "preparation"].includes(m.etat)) action = `<div class="callout ${enPause(m) ? "pause" : "info"}" style="margin-top:18px"><p><b>${enPause(m) ? T("Paused.", "En pause.") : T("In progress.", "En cours.")}</b> <span data-msg="${m.id}">${esc(m.message || T("Ciprio is preparing the images to point.", "Ciprio prépare les images à pointer."))}</span> — <span ${pctAttr(m)}>${pct(m)}</span> %</p><p class="small muted">${T("You'll be asked to set up the pitch as soon as the images are ready.", "On vous demandera de régler le terrain dès que les images seront prêtes.")}</p></div>`;
      else if (m.etat === "termine") action =`<div class="callout" style="margin-top:18px"><p><b>${T("Analysis complete.", "Analyse terminée.")}</b> ${T("Open the report.", "Ouvrez le rapport.")}</p><a class="btn btn-ink btn-sm" href="#/match/${m.id}/rapport">${T("See the report →", "Voir le rapport →")}</a></div>`;
      else if (["pointage_fini", "calcul", "controle"].includes(m.etat)) action = `<div class="callout ${enPause(m) ? "pause" : "info"}" style="margin-top:18px"><p><b>${enPause(m) ? T("Paused.", "En pause.") : T("In progress.", "En cours.")}</b> <span data-msg="${m.id}">${esc(m.message || T("Ciprio is working on the whole match.", "Ciprio travaille sur tout le match."))}</span> — <span ${pctAttr(m)}>${pct(m)}</span> %</p><p class="small muted">${aTerrain(m) ? T("Pitch set up ✓ Nothing to do on your side.", "Terrain réglé ✓ Rien à faire de votre côté.") : T("Markings done ✓ Only the exact pitch is missing (above).", "Repères faits ✓ Il ne manque que le terrain exact (ci-dessus).")}</p>${nImg ? `<a class="btn btn-line btn-sm" href="/app/pointage?match=${m.id}">${T("See my markings", "Revoir mes repères")}</a>` : ""}</div>`;
      // match venu du labo (fondateur 29/11/2026 : « on me propose pas le match, ni le stade, ni l'équipe que je coach ») :
      // les deux équipes sont connues par la vidéo ; Ciprio demande laquelle est la vôtre
      const V = m.video || {}, EQ = (V.equipes || []).filter(Boolean);
      const camp = !m.adversaire && EQ.length ? `<div class="callout" style="margin-bottom:18px"><p><b>${T("Which team do you coach in this match?", "Quelle équipe coachez-vous dans ce match ?")}</b> ${esc((V.equipes || []).map((x) => x || "?").join(" – "))}${V.stade ? ` · ${T("ground", "terrain")} : ${esc(V.stade)}` : ""}</p>
          <div class="co-actions" style="margin-top:10px">${(V.equipes || []).length === 2 && EQ.length === 2 ? V.equipes.map((x, k) => `<button class="btn btn-ink btn-sm" type="button" data-camp="${k}">${esc(x)}</button>`).join("") : ""}<a class="btn btn-line btn-sm" href="#/match/${m.id}/infos">${EQ.length === 2 ? T("Other", "Autre") : T("Fill in", "Compléter")}</a></div><p class="form-msg" id="mc"></p></div>` : "";
      const VT = V.terrain;
      const terrain = !VT ? `<div class="callout" style="margin-bottom:18px"><p><b>${T("Which pitch did you play on?", "Sur quel terrain avez-vous joué ?")}</b> ${suiviLance(m) ? T("This only adds the information: nothing is run again.", "Cela ajoute seulement l'information : rien n'est relancé.") : T("Ciprio needs the exact pitch: its size changes the whole analysis.", "Ciprio a besoin du terrain exact : ses dimensions changent toute l'analyse.")}</p>
          <a class="btn btn-ink btn-sm" href="#/match/${m.id}/terrain">${T("Choose the pitch →", "Choisir le terrain →")}</a></div>` : "";
      corps = `${camp}${terrain}${estFondateur() ? moteurBloc(m) : ""}<div class="grid g-main"><div class="co-card"><h2>${T("Analysis progress", "Avancement de l'analyse")}</h2>
          <ol class="steps">${ETATS.map((e, j) => `<li class="${m.etat === "erreur" ? "" : j < i ? "on" : j === i ? "now" : ""}"><b>${j < i ? "✓" : j + 1}</b>${esc(T(e.en, e.fr))}</li>`).join("")}</ol>${action}</div>
        <div class="stack"><div class="co-card"><h2>${T("Match", "Match")}</h2><dl class="dl" style="margin-top:14px">
          <dt>${T("Your team", "Votre équipe")}</dt><dd>${esc(campDe(m) || "–")}</dd>
          <dt>${T("Opponent", "Adversaire")}</dt><dd>${esc(m.adversaire || "–")}</dd>
          <dt>${T("Ground", "Stade")}</dt><dd>${(m.video || {}).terrain ? `${esc(terrainNom(m.video.terrain))}<br><span class="small muted">${esc(terrainDims(m.video.terrain))}</span> · <a href="#/match/${m.id}/terrain">${T("change", "changer")}</a>` : `${esc((m.video || {}).stade || (m.domicile && D.equipe && D.equipe.stade) || "–")} · <a href="#/match/${m.id}/terrain">${T("choose the exact pitch", "choisir le terrain exact")}</a>`}</dd>
          <dt>${T("Competition", "Compétition")}</dt><dd>${esc(m.competition || "–")}</dd>
          <dt>${T("Date", "Date")}</dt><dd>${esc(fmtDate(m.date_match) || "–")}</dd>
          <dt>${T("Venue", "Lieu")}</dt><dd>${m.domicile == null ? "–" : m.domicile ? T("Home", "Domicile") : T("Away", "Extérieur")}</dd>
          <dt>${T("Score", "Score")}</dt><dd>${esc(score(m) || "–")}</dd>
          <dt>${T("Colours", "Couleurs")}</dt><dd>${m.couleur_nous ? `<span class="swatch" style="background:${esc(m.couleur_nous)}"></span>` : ""}${m.couleur_eux ? `<span class="swatch" style="background:${esc(m.couleur_eux)}"></span>` : ""}${!m.couleur_nous && !m.couleur_eux ? "–" : ""}</dd>
          <dt>${T("Video", "Vidéo")}</dt><dd>${esc(({ lien: T("Veo link", "Lien Veo"), local: T("At Ciprio", "Chez Ciprio"), fichier: (m.video && m.video.nom) || T("File", "Fichier") })[(m.video || {}).type] || "–")}</dd>
        </dl><div class="co-actions" style="margin-top:16px"><a class="btn btn-line btn-sm" href="#/match/${m.id}/infos">${T("Edit", "Modifier")}</a></div></div></div></div>`;
    } else if (onglet === "plan") {
      const p = m.plan || {};
      const joueur = (jid) => { const j = D.joueurs.find((x) => x.id === jid); return j ? `${j.numero != null ? "#" + j.numero + " " : ""}${[j.prenom, j.nom].filter(Boolean).join(" ")}` : T("Player", "Joueur"); };
      corps = `<div class="grid g-main"><div class="co-card">
          <div class="toolbar" style="margin-bottom:6px"><h2>${p.nom ? esc(p.nom) : T("No game plan for this match", "Pas de plan de jeu pour ce match")}</h2>${p.systeme ? `<span class="tag">${esc(p.systeme)}</span>` : ""}</div>
          ${(p.consignes || []).length ? `<h3 class="flabel" style="margin-top:14px">${T("Team instructions", "Consignes collectives")}</h3>${p.consignes.map((c) => `<div class="consigne"><span class="tag">${esc(theme(c.theme))}</span><div>${esc(c.texte)}${c.mesure ? `<small>${T("Target: ", "Objectif : ")}${esc(c.mesure)}</small>` : ""}</div></div>`).join("")}` : ""}
          ${(p.individuelles || []).length ? `<h3 class="flabel" style="margin-top:18px">${T("Individual instructions", "Consignes individuelles")}</h3>${p.individuelles.map((c) => `<div class="consigne"><span class="tag">${esc(joueur(c.joueur_id))}</span><div>${esc(c.texte)}</div></div>`).join("")}` : ""}
          ${!p.nom ? `<p class="muted small" style="margin-top:8px">${T("Choose one of your plans: Ciprio will measure the match against it.", "Choisissez un de vos plans : Ciprio mesurera le match par rapport à lui.")}</p>` : ""}
          <div class="field" style="margin-top:18px"><label for="plan">${T("Plan for this match", "Plan de ce match")}</label><select id="plan"><option value="">${T("No plan", "Aucun plan")}</option>${D.plans.map((x) => `<option value="${x.id}" ${p.plan_id === x.id ? "selected" : ""}>${esc(x.nom)}</option>`).join("")}</select></div>
          <div class="co-actions"><button class="btn btn-ink btn-sm" id="savePlan" type="button">${T("Use this plan", "Utiliser ce plan")}</button><a class="linkbtn" href="#/plan/nouveau">${T("Write a new plan", "Écrire un nouveau plan")}</a></div>
          <p class="form-msg" id="m"></p></div>
        <div class="co-card"><h2>${T("Line-up", "Composition")}</h2><p class="sub">${esc(p.systeme || T("not set", "non précisé"))}</p>${pitchSVG(p.systeme || (D.equipe && D.equipe.systeme) || "4-3-3", p.composition || null, false, p.positions)}</div></div>`;
    } else if (onglet === "rapport") {
      const pret = m.etat === "termine";
      corps = rapportApercu(pret);
    } else {
      const campI = campDe(m);
      corps = `<form id="f" class="co-card" style="max-width:760px" novalidate>
        <div class="frow"><div class="field"><label for="camp">${T("Team you coach", "Équipe que vous coachez")}</label><input id="camp" value="${esc(campI)}"></div>
          <div class="field"><label>${T("Ground", "Stade")}</label><p style="margin:8px 0 0">${(m.video || {}).terrain ? esc(terrainNom(m.video.terrain)) + " · " : ""}<a href="#/match/${m.id}/terrain">${(m.video || {}).terrain ? T("change", "changer") : T("choose the exact pitch", "choisir le terrain exact")}</a></p></div></div>
        <div class="frow"><div class="field"><label for="adv">${T("Opponent", "Adversaire")}</label><input id="adv" value="${esc(m.adversaire || "")}"></div>
          <div class="field"><label for="comp">${T("Competition", "Compétition")}</label><input id="comp" value="${esc(m.competition || "")}"></div></div>
        <div class="frow3"><div class="field"><label for="date">${T("Date", "Date")}</label><input id="date" type="date" value="${esc(m.date_match || "")}"></div>
          <div class="field"><label for="dom">${T("Venue", "Lieu")}</label><select id="dom"><option value="1" ${m.domicile !== false ? "selected" : ""}>${T("Home", "Domicile")}</option><option value="0" ${m.domicile === false ? "selected" : ""}>${T("Away", "Extérieur")}</option></select></div>
          <div class="field"><label>${T("Score", "Score")}</label><div style="display:flex;gap:8px;align-items:center"><input id="sn" type="number" min="0" max="99" value="${m.score_nous ?? ""}"><span class="muted">–</span><input id="se" type="number" min="0" max="99" value="${m.score_eux ?? ""}"></div></div></div>
        <div class="frow"><div class="field"><label for="cn">${T("Your shirts", "Vos maillots")}</label><input id="cn" type="color" value="${esc(m.couleur_nous || "#12a150")}"></div>
          <div class="field"><label for="ce">${T("Opponent's shirts", "Maillots adverses")}</label><input id="ce" type="color" value="${esc(m.couleur_eux || "#e5484d")}"></div></div>
        <div class="field"><label for="notes">${T("Notes", "Notes")} <small>${T("(for you)", "(pour vous)")}</small></label><textarea id="notes">${esc(m.notes || "")}</textarea></div>
        <div class="co-actions"><button class="btn btn-ink" type="submit">${T("Save", "Enregistrer")}</button></div><p class="form-msg" id="m"></p></form>`;
    }
    view.innerHTML = `<a class="back" href="#/videos">← ${T("Videos", "Vidéos")}</a>
      <div class="co-head"><div><span class="label">${esc([fmtDate(m.date_match), m.competition].filter(Boolean).join(" · "))}</span><h1>${esc(m.titre)}${score(m) ? ` <span class="muted" style="font-weight:500">${esc(score(m))}</span>` : ""}</h1></div>${pillM(m)}</div>
      <nav class="tabs">${tabs.map(([k, t]) => `<a href="#/match/${m.id}/${k}"${k === onglet ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>${corps}`;
    view.querySelectorAll("[data-camp]").forEach((b) => b.addEventListener("click", async () => {
      const V = m.video || {}, k = Number(b.dataset.camp), adv = V.equipes[1 - k];
      const { error } = await sb.from("matchs").update({ adversaire: adv, domicile: k === 0, titre: (L() === "fr" ? "Contre " : "vs ") + adv,
        equipe_id: m.equipe_id || (D.equipe && D.equipe.id) || null, video: { ...V, camp: V.equipes[k] } }).eq("id", m.id);
      if (error) return msg($("mc"), error.message, "err");
      await charger();
      if (retour) location.hash = retour; else matchView(id, "suivi");
    }));
    if (onglet === "suivi" && estFondateur()) brancherMoteur(m);
    if (onglet === "plan") $("savePlan").addEventListener("click", async () => {
      const p = D.plans.find((x) => x.id === $("plan").value);
      const plan = p ? { plan_id: p.id, nom: p.nom, systeme: p.systeme, consignes: p.consignes, individuelles: p.individuelles, composition: p.composition || [], positions: p.positions || [] } : {};
      const { error } = await sb.from("matchs").update({ plan }).eq("id", m.id);
      if (error) return msg($("m"), error.message, "err");
      await charger(); matchView(id, "plan");
    });
    if (onglet === "infos") $("f").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const n = (x) => ($(x).value === "" ? null : Number($(x).value));
      const adv = $("adv").value.trim(), camp = $("camp").value.trim(), dom = $("dom").value === "1", V = m.video || {};
      const video = camp ? { ...V, camp, equipes: adv ? (dom ? [camp, adv] : [adv, camp]) : V.equipes } : V;
      const rec = { adversaire: adv || null, video, titre: adv ? (L() === "fr" ? "Contre " : "vs ") + adv : m.titre, competition: $("comp").value.trim() || null, date_match: $("date").value || null,
        domicile: $("dom").value === "1", score_nous: n("sn"), score_eux: n("se"), couleur_nous: $("cn").value, couleur_eux: $("ce").value, notes: $("notes").value.trim() || null };
      const { error } = await sb.from("matchs").update(rec).eq("id", m.id);
      if (error) return msg($("m"), error.message, "err");
      await charger(); msg($("m"), T("Saved.", "Enregistré."), "ok");
    });
  }

  // ================================================================ TERRAIN DU MATCH
  // Le coach choisit le terrain exact : ville -> terrains de foot à 11 recensés (Recensement des équipements sportifs,
  // data-es), sur la carte satellite ; ou ses dimensions à la main. Enregistré dans matchs.video.terrain ; le pont du
  // moteur (pont_site.py) en tire <dossier>/terrain.json et dims.txt (longueur x largeur) avant le suivi du match.
  const GEO = "https://geo.api.gouv.fr/communes", RES = "https://equipements.sports.gouv.fr/api/explore/v2.1/catalog/datasets/data-es/records";
  const terrainNom = (t) => [t.site, t.nom && t.nom !== t.site ? t.nom : ""].filter(Boolean).join(" · ") || T("Pitch", "Terrain");
  const terrainDims = (t) => [t.longueur && t.largeur ? `${t.longueur} × ${t.largeur} m` : T("size unknown", "dimensions inconnues"), t.mixte ? T("football / rugby ground", "terrain foot / rugby") : "", t.ville || ""].filter(Boolean).join(" · ");
  let leaflet = null;
  const chargerCarte = () => leaflet || (leaflet = new Promise((ok, ko) => {
    const c = document.createElement("link"); c.rel = "stylesheet"; c.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"; document.head.appendChild(c);
    const j = document.createElement("script"); j.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"; j.onload = () => ok(window.L.noConflict()); j.onerror = ko; document.head.appendChild(j);
  }));
  // ================================================================ CONNEXION À VEO
  // Le panorama Veo (deux caméras fixes) n'est visible qu'une fois connecté sur Veo. Cet écran l'explique et ouvre le
  // match sur Veo. Ciprio ne demande jamais le mot de passe Veo ; la façon de récupérer le panorama reste à décider.
  function veoView(id) {
    const m = D.matchs.find((x) => x.id === id), lien = m && (m.video || {}).lien;
    if (!m || !lien) { view.innerHTML = `<a class="back" href="#/videos">← ${T("Videos", "Vidéos")}</a>${vide("", T("No Veo link for this match", "Pas de lien Veo pour ce match"), "")}`; return; }
    view.innerHTML = `<a class="back" href="#/match/${m.id}">← ${esc(m.titre)}</a>
      <div class="co-head"><div><span class="label">${T("Video", "Vidéo")}</span><h1>${T("Sign in to Veo", "Connectez-vous à Veo")}</h1><p>${T("One minute, so that Ciprio gets the best view of your match.", "Une minute, pour que Ciprio ait la meilleure vue de votre match.")}</p></div></div>
      <div class="co-card" style="max-width:760px">
        <h2>${T("Why?", "Pourquoi ?")}</h2>
        <p style="margin-top:8px">${T("Ciprio needs the panorama view of your match: Veo's two fixed cameras, which film the whole pitch all the time. Veo only shows it to people who are signed in. It gives a much more precise analysis than the video that follows the ball.", "Ciprio a besoin de la vue panorama de votre match : les deux caméras fixes de Veo, qui filment tout le terrain en permanence. Veo ne la montre qu'aux personnes connectées. Elle donne une analyse bien plus précise que la vidéo qui suit le ballon.")}</p>
        <ol class="steps">
          <li><b>1</b>${T("Open your match on Veo and sign in with your Veo account.", "Ouvrez votre match sur Veo et connectez-vous avec votre compte Veo.")}</li>
          <li><b>2</b>${T("Check that the match opens and that the panorama (interactive mode) is available.", "Vérifiez que le match s'ouvre et que la vue panorama (mode interactif) est disponible.")}</li>
          <li><b>3</b>${T("Come back here and choose the ground.", "Revenez ici et choisissez le stade.")}</li>
        </ol>
        <p class="small muted" style="margin-top:12px">${T("Ciprio never asks for your Veo password. Ciprio will let you know on this match's page when the video has been fetched.", "Ciprio ne vous demande jamais votre mot de passe Veo. Ciprio vous prévient sur la page du match quand la vidéo est récupérée.")}</p>
        <div class="co-actions" style="margin-top:16px"><a class="btn btn-ink" href="${esc(lien)}" target="_blank" rel="noopener noreferrer">${T("Open my match on Veo ↗", "Ouvrir mon match sur Veo ↗")}</a><a class="btn btn-line" href="#/match/${m.id}/terrain">${T("Next: choose the ground →", "Ensuite : choisir le stade →")}</a></div>
      </div>${estFondateur() ? panoramaBloc(m) : ""}`;
    if (estFondateur()) {
      brancherCollage(m);
      if (window.CIPRIO_TUTO && $("favTuto")) CIPRIO_TUTO.monterFavori($("favTuto"), m.titre);   // une animation par étape
    }
  }

  // ---------------------------------------------------------------- PANORAMA VEO : ESSAI (fondateur, 03/12/2026)
  // Favori à glisser dans la barre de Chrome : sur la page du match Veo (connecté, mode interactif, vue panorama), il
  // prend l'adresse de la vidéo panorama et l'envoie à Ciprio (fenêtre Ciprio + postMessage ; copiée aussi dans le
  // presse-papiers, à coller ici en secours). Base : rpc recevoir_panorama -> matchs.video.panorama_url /
  // panorama_recu_le / veo_page, état « video_recue ». L'adresse signée est une clé : jamais affichée ni journalisée.
  // Réservé au fondateur (rpc limitée à is_admin) : rien n'est proposé aux coachs sans accord avec Veo.
  const FONDATEUR = "verhille.ciprio@gmail.com";
  const estFondateur = () => !!(session && session.user && (session.user.email || "").toLowerCase() === FONDATEUR);
  const VEO_ORIGINE = /^https:\/\/([a-z0-9-]+\.)*veo\.co$/i;
  const panoramaOk = (u) => typeof u === "string" && /^https:\/\/c\.veocdn\.com\//.test(u) && u.includes("/panorama/") && u.length < 4000;
  function favoriCode(id, vue = "panorama") {
    const O = location.origin, A = location.origin + location.pathname, std = vue === "standard";
    const code = `(function(){var M=${JSON.stringify(id)},O=${JSON.stringify(O)},A=${JSON.stringify(A)};`
      + `if(!/(^|\\.)veo\\.co$/.test(location.hostname)){alert("Ciprio : ouvrez d'abord votre match sur Veo, puis recliquez sur ce favori.");return;}`
      + `var v=[].slice.call(document.querySelectorAll("video")).map(function(x){return x.currentSrc||x.src||""}).filter(function(s){return s.indexOf(${JSON.stringify(std ? "/standard/" : "/panorama/")})>=0})[0];`
      + `if(!v){alert(${JSON.stringify(std ? "Ciprio : lancez la vidéo du match (pas la vue panorama), puis recliquez sur ce favori." : "Ciprio : ouvrez le mode interactif, puis la vue panorama, et recliquez sur ce favori.")});return;}`
      + `v=v.split("#")[0];try{navigator.clipboard.writeText(v)}catch(e){}`
      + `var w=window.open(A+"#/match/"+M+${JSON.stringify(std ? "/video" : "/panorama")},"ciprio-panorama");`
      + `if(!w){alert("Ciprio : autorisez l'ouverture de la fenêtre Ciprio, puis recliquez.");return;}`
      + `var n=0,t=setInterval(function(){if(++n>240||w.closed){clearInterval(t);return;}try{w.postMessage({type:${JSON.stringify(std ? "ciprio-video" : "ciprio-panorama")},match:M,url:v,page:location.href},O)}catch(e){}},500);`
      + `window.addEventListener("message",function(e){if(e.origin===O&&e.data&&e.data.type==="ciprio-recu"&&e.data.match===M){clearInterval(t);}});})();`;
    return "javascript:" + encodeURIComponent(code);
  }
  function panoramaBloc(m) {
    const V = m.video || {};
    return `<div class="co-card" style="margin-top:18px">
        <div class="card-h"><div><span class="label">${T("Trial · founder only", "Essai · fondateur seulement")}</span><h2>${T("Send the panorama to Ciprio", "Envoyer le panorama à Ciprio")}</h2></div></div>
        ${V.panorama_recu_le ? `<div class="callout" style="margin-top:10px"><p><b>${T("Panorama received", "Panorama reçu")}</b> ${T("on", "le")} ${esc(new Date(V.panorama_recu_le).toLocaleString(L() === "fr" ? "fr-FR" : "en-GB"))}. ${T("Ciprio downloads it.", "Ciprio le télécharge.")}</p></div>` : ""}
        <div class="fav-row"><span class="small">${T("Your button to drag into Chrome's bookmarks bar:", "Votre bouton à glisser dans la barre de favoris de Chrome :")}</span>
          <a class="btn btn-ink btn-sm" href="${favoriCode(m.id)}" onclick="return false" title="${T("Drag me to the bookmarks bar", "Glissez-moi dans la barre de favoris")}">Ciprio · ${esc(m.titre)}</a></div>
        <div id="favTuto" class="fav-tuto"></div>
        <details style="margin-top:12px"><summary class="small">${T("The window didn't confirm? Paste the address here", "La fenêtre n'a rien confirmé ? Collez l'adresse ici")}</summary>
          <p class="small muted" style="margin:8px 0">${T("The bookmark also copied the panorama's address. Paste it below (it stays hidden).", "Le favori a aussi copié l'adresse du panorama. Collez-la ci-dessous (elle reste masquée).")}</p>
          <div class="frow"><div class="field"><input id="panoColle" type="password" autocomplete="off" spellcheck="false" placeholder="https://c.veocdn.com/…/panorama/…"></div>
          <div class="field"><button class="btn btn-ink btn-sm" id="panoEnvoi" type="button">${T("Send", "Envoyer")}</button></div></div></details>
        <p class="form-msg" id="panoMsg" role="status"></p>
        <p class="small muted" style="margin-top:8px">${T("Trial on your own matches only: nothing is offered to coaches without an agreement with Veo.", "Essai sur vos propres matchs seulement : rien n'est proposé aux coachs sans accord avec Veo.")}</p></div>`;
  }
  const pageVeo = (p) => { try { return p && VEO_ORIGINE.test(new URL(p).origin) ? p : null; } catch { return null; } };
  async function envoyerPanorama(id, url, page) {
    if (!panoramaOk(url)) return { ok: false, err: T("This isn't the address of a Veo panorama.", "Ce n'est pas l'adresse d'un panorama Veo.") };
    const { data, error } = await sb.rpc("recevoir_panorama", { p_match: id, p_url: url.split("#")[0], p_page: pageVeo(page) });
    if (error) return { ok: false, err: error.message };
    await charger();
    return { ok: true, etat: data };
  }
  function brancherCollage(m) {
    const b = $("panoEnvoi");
    if (b) b.addEventListener("click", async () => {
      const u = $("panoColle").value.trim();
      msg($("panoMsg"), T("Sending…", "Envoi…"));
      const r = await envoyerPanorama(m.id, u, null);
      $("panoColle").value = "";
      if (r.ok) veoView(m.id); else msg($("panoMsg"), r.err, "err");
    });
  }
  // fenêtre ouverte par le favori : reçoit l'adresse (une seule fois par match et par fenêtre)
  const panoRecus = {};
  window.addEventListener("message", async (e) => {
    const d = e.data;
    if (!VEO_ORIGINE.test(e.origin) || !d || !["ciprio-panorama", "ciprio-video"].includes(d.type) || typeof d.match !== "string") return;
    const vue = d.type === "ciprio-video" ? "video" : "panorama";
    const mm = location.hash.match(/^#\/match\/([0-9a-f-]{36})\/(panorama|video)$/);
    if (!mm || mm[1] !== d.match || mm[2] !== vue || !estFondateur() || !D || !D.matchs) return;
    try { e.source.postMessage({ type: "ciprio-recu", match: d.match }, e.origin); } catch {}
    const cle = vue + d.match;
    if (panoRecus[cle]) return;
    panoRecus[cle] = { attente: 1 };
    panoRecus[cle] = vue === "video" ? await envoyerVideo(d.match, d.url) : await envoyerPanorama(d.match, d.url, d.page);
    if (location.hash === `#/match/${d.match}/${vue}`) panoramaView(d.match, panoRecus[cle], vue);
  });
  function panoramaView(id, r, vue = "panorama") {
    const m = D.matchs.find((x) => x.id === id), v = vue === "video";
    const corps = !estFondateur() ? `<p>${T("Trial reserved for the founder.", "Essai réservé au fondateur.")}</p>`
      : !r || r.attente ? `<p>${T("Waiting for the Ciprio bookmark… Leave this window open.", "En attente du favori Ciprio… Laissez cette fenêtre ouverte.")}</p>`
      : r.ok ? `<div class="callout"><p><b>${v ? T("Video received, Ciprio downloads it.", "Vidéo reçue, Ciprio la télécharge.") : T("Panorama received, Ciprio downloads it.", "Panorama reçu, Ciprio le télécharge.")}</b> ${T("You can close this window.", "Vous pouvez fermer cette fenêtre.")}</p></div>`
      : `<div class="callout err"><p><b>${T("Not received.", "Pas reçu.")}</b> ${esc(r.err)}</p></div>`;
    view.innerHTML = `<a class="back" href="#/match/${id}">← ${esc(m ? m.titre : T("Match", "Match"))}</a>
      <div class="co-head"><div><span class="label">${v ? T("Trial · Veo video", "Essai · vidéo Veo") : T("Trial · Veo panorama", "Essai · panorama Veo")}</span><h1>${v ? T("Video for Ciprio", "Vidéo pour Ciprio") : T("Panorama for Ciprio", "Panorama pour Ciprio")}</h1></div></div>
      <div class="co-card" style="max-width:760px">${corps}</div>`;
  }

  // ================================================================ MOTEUR SUR MODAL : ESSAI (fondateur, 05/12/2026)
  // Parcours complet sans Claude (contrat ciprio-lab/CONTRAT_SITE_MODAL.md) : vidéo (favori Veo « standard » ou dépôt
  // par morceaux de 16 Mo, reprise possible) -> brouillon (quelques minutes, mesuré : ~4-8 min au labo) -> pointage (app/brouillon.html) -> suivi -> vidéo de
  // contrôle. Chaque lancement de calcul est payant : réservé au fondateur (l'API le vérifie aussi) et confirmé.
  const MOT = () => window.CIPRIO_MOTEUR;
  const MORCEAU = 16 * 2 ** 20;
  const videoOk = (u) => typeof u === "string" && /^https:\/\/[a-z0-9.-]*veocdn\.com\//.test(u) && u.includes("/standard/") && u.length < 4000;
  async function envoyerVideo(id, url) {
    if (!videoOk(url)) return { ok: false, err: T("This isn't the address of a Veo match video (standard view).", "Ce n'est pas l'adresse d'une vidéo de match Veo (vue standard).") };
    try { await MOT().appel("/video", { method: "POST", corps: { match_id: id, url: url.split("#")[0] } }); }
    catch (x) { return { ok: false, err: x.message }; }
    await charger();
    return { ok: true };
  }
  function moteurBloc(m) {
    const a = m.avance || {}, enCours = a.etat === "en cours" && !m.echec, V = m.video || {};
    const barre = m.avance ? `<div class="callout ${m.echec ? "err" : "info"}" style="margin-top:12px"><p><b>${m.echec ? T("Stopped.", "Arrêté.") : enCours ? T("In progress.", "En cours.") : T("Last step:", "Dernière étape :")}</b> ${esc(a.etape || "")}${enCours ? ` — ${Math.floor((a.part || 0) * 100)} %` : ""}</p>${enCours ? `<div class="bar" style="margin-top:8px"><i style="width:${Math.floor((a.part || 0) * 100)}%"></i></div>` : ""}</div>` : "";
    let etape = "";
    if (m.etat === "cree" && !enCours) etape = `<h3 class="flabel" style="margin-top:14px">${T("1. The match video", "1. La vidéo du match")}</h3>
        <div class="fav-row"><span class="small">${T("Veo: drag this button into the bookmarks bar, start the match video on Veo (not the panorama), then click it:", "Veo : glissez ce bouton dans la barre de favoris, lancez la vidéo du match sur Veo (pas la vue panorama), puis cliquez dessus :")}</span>
          <a class="btn btn-ink btn-sm" href="${favoriCode(m.id, "standard")}" onclick="return false" title="${T("Drag me to the bookmarks bar", "Glissez-moi dans la barre de favoris")}">Ciprio vidéo · ${esc(m.titre)}</a>${V.lien ? ` <a class="btn btn-line btn-sm" href="${esc(V.lien)}" target="_blank" rel="noopener noreferrer">${T("Open on Veo ↗", "Ouvrir sur Veo ↗")}</a>` : ""}</div>
        <details style="margin-top:8px"><summary class="small">${T("Paste the video address instead", "Coller plutôt l'adresse de la vidéo")}</summary>
          <div class="frow" style="margin-top:8px"><div class="field"><input id="motColle" type="password" autocomplete="off" spellcheck="false" placeholder="https://…veocdn.com/…/standard/…"></div>
          <div class="field"><button class="btn btn-ink btn-sm" id="motLien" type="button">${T("Send", "Envoyer")}</button></div></div></details>
        <div class="frow" style="margin-top:10px"><div class="field"><label for="motFich">${T("Or upload the video file", "Ou déposez le fichier vidéo")}</label><input id="motFich" type="file" accept="video/*"></div>
          <div class="field"><button class="btn btn-line btn-sm" id="motDepot" type="button" style="margin-top:22px">${T("Upload", "Déposer")}</button></div></div>`;
    else if (m.etat === "video_recue" && !enCours) etape = `<h3 class="flabel" style="margin-top:14px">${T("2. The draft", "2. Le brouillon")}</h3>
        <p class="small" style="margin:6px 0 10px">${aTerrain(m) ? T("Ciprio prepares the images to point (paid computing; progress shown here).", "Ciprio prépare les images à pointer (calcul payant ; l'avancement s'affiche ici).") + " " + esc(terrainDims(V.terrain)) : T("Choose the exact pitch first: its size is used by the draft.", "Choisissez d'abord le terrain exact : ses dimensions servent au brouillon.")}</p>
        ${aTerrain(m) ? `<button class="btn btn-ink btn-sm" id="motBrouillon" type="button">${m.echec ? T("Restart the draft", "Relancer le brouillon") : T("Start the draft", "Lancer le brouillon")}</button>` : `<a class="btn btn-ink btn-sm" href="#/match/${m.id}/terrain">${T("Choose the pitch →", "Choisir le terrain →")}</a>`}`;
    else if (m.etat === "a_pointer") etape = `<h3 class="flabel" style="margin-top:14px">${T("3. Pointing, then tracking", "3. Le pointage, puis le suivi")}</h3>
        <div class="co-actions" style="margin-top:8px"><a class="btn btn-ink btn-sm" href="/app/brouillon?match=${m.id}">${T("Point the markings →", "Pointer les repères →")}</a>
          <button class="btn btn-line btn-sm" id="motSuivre" type="button">${T("Pointing finished: start the tracking", "Pointage fini : lancer le suivi")}</button></div>`;
    else if (m.etat === "calcul" && m.echec) etape = `<button class="btn btn-line btn-sm" id="motSuivre" type="button" style="margin-top:12px">${T("Restart the tracking", "Relancer le suivi")}</button>`;
    else if (m.etat === "termine") etape = `<h3 class="flabel" style="margin-top:14px">${T("4. Result", "4. Résultat")}</h3>
        <button class="btn btn-ink btn-sm" id="motResultat" type="button">${T("Show the check video", "Voir la vidéo de contrôle")}</button><div id="motVideo" style="margin-top:12px"></div>`;
    return `<div class="co-card" style="margin-bottom:18px"><div class="card-h"><div><span class="label">${T("Trial · founder only", "Essai · fondateur seulement")}</span><h2>${T("Computing on Modal", "Calcul sur Modal")}</h2></div>
          <a class="btn btn-line btn-sm" href="#/match/${m.id}/joueurs">${T("Name my players at kick-off →", "Nommer mes joueurs à l'engagement →")}</a></div>
        ${barre}${etape}<p class="form-msg" id="motMsg" role="status"></p></div>`;
  }
  async function deposer(m, fichier, dire) {
    const total = Math.ceil(fichier.size / MORCEAU), sig = `${fichier.name}|${fichier.size}|${fichier.lastModified}`, cle = "ciprio-depot-" + m.id;
    let deja = new Set();
    try { if (localStorage.getItem(cle) === sig) deja = new Set((await MOT().appel("/video/etat/" + m.id)).recus || []); localStorage.setItem(cle, sig); } catch {}
    for (let n = 0; n < total; n++) {
      if (deja.has(n)) continue;
      const corps = fichier.slice(n * MORCEAU, Math.min(fichier.size, (n + 1) * MORCEAU));
      for (let essai = 0; ; essai++) {
        try { await MOT().appel(`/video/morceau?match_id=${m.id}&n=${n}&total=${total}&taille=${fichier.size}`, { method: "POST", corps, type: "application/octet-stream" }); break; }
        catch (x) { if (essai >= 4 || [400, 401, 403, 413].includes(x.status)) throw x; await new Promise((ok) => setTimeout(ok, 3000 * (essai + 1))); }
      }
      dire(T(`Uploading… ${Math.floor(((n + 1) / total) * 100)} % — keep this page open.`, `Envoi… ${Math.floor(((n + 1) / total) * 100)} % — gardez cette page ouverte.`));
    }
    dire(T("Assembling the video…", "Assemblage de la vidéo…"));
    await MOT().appel("/video/fin", { method: "POST", corps: { match_id: m.id, nom: fichier.name, taille: fichier.size } });
    try { localStorage.removeItem(cle); } catch {}
    await sb.from("matchs").update({ video: { ...(m.video || {}), type: "fichier", nom: fichier.name, vue: "suivi" } }).eq("id", m.id);
  }
  function brancherMoteur(m) {
    const el = $("motMsg"), dire = (t, k = "") => msg(el, t, k);
    const lancer = (bouton, question, chemin, corps) => bouton && bouton.addEventListener("click", async () => {
      if (!confirm(question)) return;
      bouton.disabled = true; dire(T("Starting…", "Lancement…"));
      try { await MOT().appel(chemin, { method: "POST", corps }); await charger(); matchView(m.id, "suivi"); }
      catch (x) { bouton.disabled = false; dire(x.message, "err"); }
    });
    lancer($("motBrouillon"), T("Start the draft? Paid computing on Modal.", "Lancer le brouillon ? Calcul payant sur Modal."), "/brouillon", { match_id: m.id });
    lancer($("motSuivre"), T("Start the tracking with your clicks? Paid computing on Modal.", "Lancer le suivi avec vos clics ? Calcul payant sur Modal."), "/suivre", { match_id: m.id });
    const lien = $("motLien");
    if (lien) lien.addEventListener("click", async () => {
      const u = $("motColle").value.trim(); $("motColle").value = "";
      dire(T("Sending…", "Envoi…"));
      const r = await envoyerVideo(m.id, u);
      if (r.ok) matchView(m.id, "suivi"); else dire(r.err, "err");
    });
    const dep = $("motDepot");
    if (dep) dep.addEventListener("click", async () => {
      const f = $("motFich").files[0];
      if (!f) return dire(T("Choose the video file.", "Choisissez le fichier vidéo."), "err");
      dep.disabled = true;
      try { await deposer(m, f, dire); await charger(); matchView(m.id, "suivi"); }
      catch (x) { dep.disabled = false; dire(T("Upload stopped: ", "Envoi arrêté : ") + x.message + T(". Click Upload again to resume.", ". Recliquez sur Déposer pour reprendre."), "err"); }
    });
    const res = $("motResultat");
    if (res) res.addEventListener("click", async () => {
      res.disabled = true;
      try {
        const r = await MOT().appel("/resultat/" + m.id);
        if (!r.pret || !r.video) { res.disabled = false; return dire(T("The check video isn't ready yet.", "La vidéo de contrôle n'est pas encore prête.")); }
        $("motVideo").innerHTML = `<video controls preload="metadata" style="width:100%;border-radius:10px;background:#000" src="${esc(MOT().API + r.video)}"></video>`;
      } catch (x) { res.disabled = false; dire(x.message, "err"); }
    });
  }

  // ================================================================ JOUEURS À L'ENGAGEMENT (fondateur, 07/12/2026)
  // « En ayant renseigné la composition d'équipe au préalable, il ne reste qu'à sélectionner un joueur pour chaque
  // personne, accompagné d'un numéro. » 1) titulaires du match (matchs.titulaires), cochés dans l'effectif ;
  // 2) sur l'image d'engagement (juste avant le coup d'envoi), une boîte par personne de l'équipe du coach : le coach
  // choisit un joueur ou « pas un joueur ». Enregistré au fil de l'eau dans pointage_joueurs (match, boîte -> joueur).
  // Boîtes et image : GET /engagement/{id} du moteur (format : ciprio-lab/CONTRAT_SITE_MODAL.md). En local seulement,
  // un exemple posé dans _local/engagement/<match>/ (jamais dans git) passe avant le moteur. ESSAI réservé au fondateur.
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  async function chargerEngagement(id) {
    if (LOCAL) {
      try { const r = await fetch(`/_local/engagement/${id}/engagement_boites.json`, { cache: "no-store" }); if (r.ok) { const E = await r.json(); return { E, img: `/_local/engagement/${id}/${E.image}` }; } } catch {}
    }
    const E = await MOT().appel("/engagement/" + id);
    const img = await MOT().image(id, E.image || "engagement.jpg");
    if (!img) throw new Error(T("image unavailable", "image indisponible"));
    return { E, img };
  }
  async function joueursView(id) {
    const m = D.matchs.find((x) => x.id === id);
    if (!m) { view.innerHTML = `<a class="back" href="#/videos">← ${T("Videos", "Vidéos")}</a>${vide("", T("Match not found", "Match introuvable"), "")}`; return; }
    if (!estFondateur()) { location.hash = `#/match/${id}`; return; }
    const actifs = D.joueurs.filter((j) => j.actif), nomJ = CIPRIO_JOUEURS.nomJ;
    const parNum = (a, b) => (a.numero ?? 999) - (b.numero ?? 999) || String(a.nom).localeCompare(String(b.nom));
    const sauve = Array.isArray(m.titulaires) && m.titulaires.length > 0;
    // pas encore de titulaires : on part de la composition du plan de jeu de ce match
    const TIT = new Set((sauve ? m.titulaires : ((m.plan || {}).composition || []).filter(Boolean)).filter((x) => actifs.some((j) => j.id === x)));
    view.innerHTML = `<a class="back" href="#/match/${m.id}">← ${esc(m.titre)}</a>
      <div class="co-head"><div><span class="label">${T("Trial · founder only", "Essai · fondateur seulement")}</span><h1>${T("Your players at kick-off", "Vos joueurs à l'engagement")}</h1>
        <p>${T("Ciprio follows each player from the kick-off. Tell it who is who, as you pointed the pitch markings.", "Ciprio suit chaque joueur à partir de l'engagement. Dites-lui qui est qui, comme vous avez pointé les repères du terrain.")}</p></div></div>
      <div class="co-card" style="margin-bottom:18px"><div class="card-h"><div><span class="label">${T("Step 1", "Étape 1")}</span><h2>${T("Starters of this match", "Titulaires de ce match")}</h2></div>
          <button class="btn btn-line btn-sm" id="titAjout" type="button">${T("+ Register a player", "+ Inscrire un joueur")}</button></div>
        ${actifs.length ? `<div class="tit-grid">${actifs.slice().sort(parNum).map((j) => `<label><input type="checkbox" value="${j.id}" ${TIT.has(j.id) ? "checked" : ""}>${esc(nomJ(j))}</label>`).join("")}</div>
          <div class="co-actions"><button class="btn btn-ink btn-sm" id="titSave" type="button">${T("Save the starters", "Enregistrer les titulaires")}</button><span class="small muted" id="titN"></span></div>`
          : `<p class="muted small" style="margin-top:10px">${T("Register your squad first (name and shirt number).", "Inscrivez d'abord votre effectif (nom et numéro de maillot).")} <a href="#/equipe">${T("Your team →", "Votre équipe →")}</a></p>`}
        ${!sauve && TIT.size ? `<p class="small muted">${T("Pre-ticked from the game plan of this match: check and save.", "Cochés d'après le plan de jeu de ce match : vérifiez et enregistrez.")}</p>` : ""}
        <p class="form-msg" id="titMsg"></p></div>
      <div class="co-card"><div class="card-h"><div><span class="label">${T("Step 2", "Étape 2")}</span><h2>${T("Who is who on the kick-off image", "Qui est qui sur l'image d'engagement")}</h2>
        <p class="sub">${T("Click a box, then choose the player. Players outside the image have no box: that's normal.", "Cliquez une boîte, puis choisissez le joueur. Les joueurs hors de l'image n'ont pas de boîte : c'est normal.")}</p></div></div>
        <div id="engZone" style="margin-top:12px"><p class="muted small">${T("Loading the image…", "Chargement de l'image…")}</p></div></div>`;
    const compter = () => { const n = view.querySelectorAll(".tit-grid input:checked").length; if ($("titN")) $("titN").textContent = T(`${n} ticked`, `${n} coché(s)`) + (n > 11 ? T(" — more than 11?", " — plus de 11 ?") : ""); };
    compter();
    view.querySelectorAll(".tit-grid input").forEach((c) => c.addEventListener("change", () => { compter(); }));
    $("titAjout").addEventListener("click", () => joueurDlg(null, () => joueursView(id)));
    if ($("titSave")) $("titSave").addEventListener("click", async () => {
      const liste = [...view.querySelectorAll(".tit-grid input:checked")].map((c) => c.value);
      const { error } = await sb.from("matchs").update({ titulaires: liste }).eq("id", m.id);
      if (error) return msg($("titMsg"), error.message, "err");
      await charger(); joueursView(id);
    });
    // image + boîtes du moteur, choix déjà enregistrés
    let eng;
    try { eng = await chargerEngagement(id); }
    catch (x) {
      $("engZone").innerHTML = `<div class="callout info"><p>${x.status === 404 ? T("The kick-off image isn't ready yet: Ciprio prepares it after the tracking of the pitch.", "L'image d'engagement n'est pas encore prête : Ciprio la prépare après le suivi du terrain.") : T("Couldn't load the kick-off image: ", "Impossible de charger l'image d'engagement : ") + esc(x.message)}</p></div>`;
      return;
    }
    const r = await sb.from("pointage_joueurs").select("boite, joueur_id, pas_joueur").eq("match_id", id);
    if (r.error) { $("engZone").innerHTML = `<div class="callout err"><p>${esc(r.error.message)}</p></div>`; return; }
    const choix = {}; for (const x of r.data || []) choix[x.boite] = x;
    const boites = new Map((eng.E.boites || []).map((b) => [b.id, b]));
    CIPRIO_JOUEURS.monter($("engZone"), { E: eng.E, img: eng.img, joueurs: actifs, titulaires: TIT, choix, couleur: m.couleur_nous,
      enregistrer: async (boite, c) => {
        const q = c ? sb.from("pointage_joueurs").upsert({ match_id: id, boite, ...c, cadre: { ...boites.get(boite), t_s: eng.E.t_s ?? null } }, { onConflict: "match_id,boite" })
          : sb.from("pointage_joueurs").delete().eq("match_id", id).eq("boite", boite);
        const { error } = await q;
        if (error) throw new Error(/pointage_joueurs_joueur/.test(error.message) ? T("This player is already in another box.", "Ce joueur est déjà dans une autre boîte.") : error.message);
      } });
  }

  async function terrainView(id) {
    const m = D.matchs.find((x) => x.id === id);
    if (!m) { view.innerHTML = `<a class="back" href="#/videos">← ${T("Videos", "Vidéos")}</a>${vide("", T("Match not found", "Match introuvable"), "")}`; return; }
    const V = m.video || {}, EQ = V.equipes || [];
    const dom = EQ[0] || (m.domicile && D.equipe ? D.equipe.club || D.equipe.nom : "") || "";
    // terrains déjà choisis pour vos autres matchs : un clic
    const vus = new Map();
    for (const x of D.matchs) { const t = (x.video || {}).terrain; if (t && !vus.has(t.id || t.site)) vus.set(t.id || t.site, t); }
    view.innerHTML = `<a class="back" href="${retour || `#/match/${m.id}`}">← ${retour ? T("Videos", "Vidéos") : esc(m.titre)}</a>
      <div class="co-head"><div><span class="label">${T("Your pitch", "Votre terrain")}</span><h1>${T("Which pitch did you play on?", "Sur quel terrain avez-vous joué ?")}</h1>
        <p>${esc(EQ.filter(Boolean).join(" – ") || m.titre)}. ${T("Ciprio needs the exact pitch: amateur pitches don't all have the same size, and the whole analysis depends on it.", "Ciprio a besoin du terrain exact : les terrains amateurs n'ont pas tous la même taille, et toute l'analyse en dépend.")}</p></div></div>
      ${suiviLance(m) ? `<div class="callout info" style="margin-bottom:18px"><p>${T("The tracking of this match has already started or is finished. Your choice is saved, but nothing is run again and your markings don't change.", "Le suivi de ce match est déjà lancé ou terminé. Votre choix est enregistré, mais rien n'est relancé et vos repères ne changent pas.")}</p></div>` : ""}
      ${V.terrain ? `<div class="callout info" style="margin-bottom:18px"><p>${T("Chosen", "Choisi")} : <b>${esc(terrainNom(V.terrain))}</b> · ${esc(terrainDims(V.terrain))}</p></div>` : ""}
      ${vus.size ? `<div class="co-card" style="margin-bottom:18px"><h2>${T("Your grounds", "Vos terrains")}</h2><div class="tr-list" style="margin-top:12px">${[...vus.values()].map((t, i) => `<button type="button" class="tr-g" data-vu="${i}"><b>${esc(t.site || t.nom)}</b><span>${esc(terrainDims(t))}</span></button>`).join("")}</div></div>` : ""}
      <div class="co-card"><h2>${T("Find the pitch", "Trouver le terrain")}</h2>
        <div class="frow" style="margin-top:12px"><div class="field tr-sugg"><label for="ville">${T("Town of the ground", "Ville du terrain")}</label><input id="ville" autocomplete="off" placeholder="${T("Start typing a town", "Tapez le début de la ville")}"><ul id="villes" hidden></ul></div>
          <div class="field"><label for="snom">${T("Name of the ground", "Nom du stade")} <small>${T("(if you know it)", "(si vous le connaissez)")}</small></label><input id="snom" autocomplete="off" value="${esc(V.stade && !/^chez /.test(V.stade) ? V.stade : "")}" placeholder="${T("e.g. Stade Jean-Claude Mazet", "ex. Stade Jean-Claude Mazet")}"></div></div>
        <div class="co-actions" style="margin-top:0"><button class="btn btn-ink btn-sm" id="chercher" type="button" disabled>${T("Find the pitches →", "Chercher les terrains →")}</button><span class="small muted" id="vh"></span></div>
        <div class="tr-res" id="res" hidden><div class="tr-list" id="liste"></div><div id="carte" class="tr-map"></div></div>
        <div class="tr-ok" id="ok" hidden><span><b id="okn"></b> <span class="muted" id="okd"></span></span><button class="btn btn-ink btn-sm" id="oui" type="button">${T("Yes, it's this pitch", "Oui, c'est ce terrain")}</button></div>
        <p class="form-msg" id="tm"></p>
        <details class="tr-main" style="margin-top:14px"><summary class="small">${T("My pitch isn't in the list", "Mon terrain n'est pas dans la liste")}</summary>
          <div class="frow3" style="margin-top:12px"><div class="field"><label for="mn">${T("Ground", "Stade")}</label><input id="mn"></div>
            <div class="field"><label for="ml">${T("Length (m)", "Longueur (m)")}</label><input id="ml" type="number" min="80" max="130"></div>
            <div class="field"><label for="mw">${T("Width (m)", "Largeur (m)")}</label><input id="mw" type="number" min="40" max="95"></div></div>
          <button class="btn btn-line btn-sm" id="manuel" type="button">${T("Use this pitch", "Utiliser ce terrain")}</button><p class="small muted" style="margin-top:8px">${suiviLance(m) ? T("Size unknown? Leave it empty.", "Dimensions inconnues ? Laissez vide.") : T("Size unknown? Leave it empty: Ciprio will measure it on the video.", "Dimensions inconnues ? Laissez vide : Ciprio les mesurera sur la vidéo.")}</p></details></div>`;
    let ville = null, terrains = [], choix = null, carte = null, points = [];
    const pret = () => { $("chercher").disabled = !ville; };
    const communes = async (q) => { if (q.length < 2) return []; try { const r = await fetch(`${GEO}?nom=${encodeURIComponent(q)}&fields=nom,code,codesPostaux,centre&boost=population&limit=6`); return r.ok ? r.json() : []; } catch { return []; } };
    const prendreVille = (c, auto) => { ville = c; $("ville").value = `${c.nom} (${(c.codesPostaux || [""])[0]})`; $("villes").hidden = true; $("vh").textContent = auto ? T("Town guessed from the home team: change it if needed.", "Ville devinée d'après l'équipe qui reçoit : changez-la si besoin.") : ""; pret(); };
    let tv = null;
    $("ville").addEventListener("input", () => {
      ville = null; pret(); clearTimeout(tv);
      tv = setTimeout(async () => {
        const res = await communes($("ville").value.trim());
        $("villes").innerHTML = res.map((c, i) => `<li data-i="${i}">${esc(c.nom)} <span class="muted">${esc((c.codesPostaux || [""])[0])}</span></li>`).join("");
        $("villes").hidden = !res.length;
        $("villes").onclick = (e) => { const li = e.target.closest("li"); if (li) prendreVille(res[+li.dataset.i]); };
      }, 250);
    });
    // la ville est souvent dans le nom de l'équipe qui reçoit (« JS Cugnaux » -> Cugnaux ; « Toulouse FC » -> Toulouse)
    (async () => {
      for (const w of dom.split(/[\s'-]+/).filter((x) => x.length >= 4).reverse()) {
        const hit = (await communes(w)).find((c) => c.nom.toLowerCase() === w.toLowerCase());
        if (hit) { if (!ville) prendreVille(hit, true); return; }
      }
    })();
    async function chercher() {
      $("chercher").disabled = true; $("chercher").textContent = T("Looking…", "Recherche…"); msg($("tm"), "");
      const types = `(equip_type_name like "football" or equip_type_name like "mixte" or equip_type_name like "grands jeux")`;
      const sn = $("snom").value.trim();
      try {
        const [a, b] = await Promise.all([
          fetch(`${RES}?where=${encodeURIComponent(`new_code="${ville.code}" and ${types} and equip_long >= 90 and equip_larg >= 45`)}&limit=100`).then((r) => (r.ok ? r.json() : { results: [] })),
          sn ? fetch(`${RES}?where=${encodeURIComponent(`search("${sn.replace(/"/g, "")}") and dep_code="${ville.code.slice(0, 2)}" and ${types}`)}&limit=20`).then((r) => (r.ok ? r.json() : { results: [] })) : { results: [] },
        ]);
        const vu = new Set();
        terrains = [...b.results, ...a.results].filter((g) => g.equip_coordonnees && !vu.has(g.equip_numero) && vu.add(g.equip_numero)).map((g) => ({
          id: g.equip_numero, nom: g.equip_nom, site: g.inst_nom, adresse: [g.inst_adresse, g.inst_cp, g.new_name].filter(Boolean).join(", "), ville: g.new_name,
          sol: g.equip_sol || null, longueur: g.equip_long || null, largeur: g.equip_larg || null, eclairage: g.equip_eclair === "true",
          mixte: /mixte/i.test(g.equip_type_name || ""), lat: g.equip_coordonnees.lat, lon: g.equip_coordonnees.lon, source: "recensement des équipements sportifs" }));
        const mots = (dom + " " + sn).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length >= 4);
        const rang = (g) => { const t = (g.nom + " " + g.site).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); return (mots.some((w) => t.includes(w)) ? 100 : 0) + (/honneur|principal/.test(t) ? 10 : 0) + (/^stade|stade /.test(t) ? 5 : 0); };
        terrains.sort((x, y) => rang(y) - rang(x) || (y.longueur || 0) - (x.longueur || 0));
      } catch { terrains = []; msg($("tm"), T("The search didn't answer. Try again in a moment.", "La recherche n'a pas répondu. Réessayez dans un instant."), "err"); }
      $("chercher").textContent = T("Find the pitches →", "Chercher les terrains →"); pret();
      $("res").hidden = false; $("ok").hidden = true; choix = null;
      $("liste").innerHTML = terrains.map((g, i) => `<button type="button" class="tr-g" data-i="${i}"><b>${esc(g.site || g.nom)}</b><span>${esc(g.nom)}${g.sol ? " · " + esc(g.sol) : ""}${g.mixte ? " · " + T("football / rugby", "foot / rugby") : ""}</span>${g.longueur ? `<span class="tr-d">${g.longueur} × ${g.largeur} m${g.mixte ? T(" (whole ground)", " (tout le terrain)") : ""}</span>` : ""}</button>`).join("")
        || `<p class="small muted">${T("No 11-a-side pitch found here. Check the town, type the name of the ground, or use « My pitch isn't in the list ».", "Aucun terrain à 11 trouvé ici. Vérifiez la ville, tapez le nom du stade, ou « Mon terrain n'est pas dans la liste ».")}</p>`;
      try {
        const Lf = await chargerCarte();
        if (!carte) { carte = Lf.map("carte"); Lf.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 20, attribution: "Imagery © Esri · Terrains : Recensement des équipements sportifs" }).addTo(carte); }
        points.forEach((p) => p.remove());
        points = terrains.map((g, i) => Lf.circleMarker([g.lat, g.lon], { radius: 9, color: "#fff", weight: 2, fillColor: "#0b0d0c", fillOpacity: 0.9 }).addTo(carte).bindTooltip(g.site || g.nom).on("click", () => choisir(i)));
        setTimeout(() => carte.invalidateSize(), 0);
        if (terrains.length) { carte.fitBounds(Lf.latLngBounds(terrains.map((g) => [g.lat, g.lon])), { padding: [30, 30], maxZoom: 17 }); choisir(0); }
        else if (ville.centre) carte.setView([ville.centre.coordinates[1], ville.centre.coordinates[0]], 13);
      } catch { $("carte").innerHTML = `<p class="small muted" style="padding:14px">${T("Map unavailable: choose in the list.", "Carte indisponible : choisissez dans la liste.")}</p>`; }
    }
    function choisir(i) {
      choix = terrains[i];
      view.querySelectorAll("#liste .tr-g").forEach((el) => el.classList.toggle("sel", +el.dataset.i === i));
      points.forEach((p, j) => p.setStyle({ fillColor: j === i ? "#12a150" : "#0b0d0c", radius: j === i ? 12 : 9 }));
      if (carte) carte.setView([choix.lat, choix.lon], 18);
      $("ok").hidden = false; $("okn").textContent = choix.site || choix.nom; $("okd").textContent = "· " + terrainDims(choix);
    }
    async function garder(t) {
      $("oui").disabled = $("manuel").disabled = true;
      const { error } = await sb.from("matchs").update({ video: { ...V, terrain: { ...t, choisi_le: new Date().toISOString() }, stade: t.site || t.nom } }).eq("id", m.id);
      $("oui").disabled = $("manuel").disabled = false;
      if (error) return msg($("tm"), error.message, "err");
      await charger();
      // venu d'une étiquette : retour à la liste ; sinon pointage à faire : on y va ; sinon retour à la fiche du match
      if (retour) location.hash = retour;
      else if (m.etat === "a_pointer") location.href = `/app/pointage?match=${m.id}`; else location.hash = `#/match/${m.id}`;
    }
    $("chercher").addEventListener("click", chercher);
    $("liste").addEventListener("click", (e) => { const el = e.target.closest(".tr-g"); if (el) choisir(+el.dataset.i); });
    $("oui").addEventListener("click", () => choix && garder(choix));
    view.querySelectorAll("[data-vu]").forEach((b) => b.addEventListener("click", () => garder([...vus.values()][+b.dataset.vu])));
    $("manuel").addEventListener("click", () => {
      const n = $("mn").value.trim(), l = Number($("ml").value) || null, w = Number($("mw").value) || null;
      if (!n) return msg($("tm"), T("Give the name of the ground.", "Indiquez le nom du stade."), "err");
      if ((l || w) && !(l >= 80 && l <= 130 && w >= 40 && w <= 95)) return msg($("tm"), T("Length 80 to 130 m, width 40 to 95 m.", "Longueur de 80 à 130 m, largeur de 40 à 95 m."), "err");
      garder({ id: null, site: n, nom: n, longueur: l, largeur: w, ville: ville ? ville.nom : null, source: "coach" });
    });
  }

  // aperçu du rapport en 3 onglets : le système, les consignes collectives, les consignes individuelles.
  // L'analyse tactique n'est pas encore produite : chiffres d'exemple, flous et verrouillés (honnête).
  function rapportApercu(pret) {
    const u = "rp" + Math.random().toString(36).slice(2, 7);
    const bars = (l) => `<div class="bars">${l.map(([t, v, s]) => `<div><span>${esc(t)}${s ? `<small>${esc(s)}</small>` : ""}</span><span class="b"><i style="width:${v}%"></i></span><b>${v} %</b></div>`).join("")}</div>`;
    const stat = (l) => `<div class="rp-stats">${l.map(([k, v, s]) => `<div><span class="k">${esc(k)}</span><b>${esc(v)}</b><small>${esc(s)}</small></div>`).join("")}</div>`;
    const sys = `<h3 class="rp-h">${T("Did the system work?", "Le système a-t-il fonctionné ?")}</h3>
      <p class="sub">${T("4-3-3 planned · 4-3-3 observed 78 % of the time, 4-4-2 when defending low.", "4-3-3 prévu · 4-3-3 observé 78 % du temps, 4-4-2 en bloc bas.")}</p>
      ${stat([[T("Possession", "Possession"), "54 %", T("opponent 46 %", "adversaire 46 %")], [T("Block height", "Hauteur du bloc"), "41 m", T("from our goal", "de notre but")], [T("Compactness", "Compacité"), "33 m", T("defence → attack", "défense → attaque")],
        ["PPDA", "9,8", T("passes allowed per defensive action", "passes adverses par action défensive")], [T("Balls won high", "Ballons gagnés haut"), "14", T("in their half", "dans leur moitié")], [T("Shots", "Tirs"), "12 – 7", T("for – against", "pour – contre")]])}
      ${bars([[T("Time in planned shape", "Temps dans le système prévu"), 78], [T("Distance between lines respected", "Distance entre les lignes respectée"), 66], [T("Width in attack", "Largeur en attaque"), 58]])}`;
    const col = `<h3 class="rp-h">${T("Team instructions", "Consignes collectives")}</h3><p class="sub">${T("Each instruction of your game plan, measured over the whole match.", "Chaque consigne de votre plan de jeu, mesurée sur tout le match.")}</p>
      ${bars([[T("Press within 5 s of losing the ball", "Presser dans les 5 s après la perte"), 72, T("29 situations", "29 situations")], [T("Block under 35 m", "Bloc à moins de 35 m"), 64, T("whole match", "tout le match")], [T("Short build-up from the keeper", "Relance courte du gardien"), 81, T("16 goal kicks", "16 sorties de but")], [T("Zonal marking on corners", "Marquage en zone sur corners"), 55, T("9 corners", "9 corners")]])}`;
    const ind = `<h3 class="rp-h">${T("Individual instructions", "Consignes individuelles")}</h3><p class="sub">${T("Player by player, with the key video moments for the debrief.", "Joueur par joueur, avec les moments vidéo clés pour le débrief.")}</p>
      ${bars([["#6 · " + T("Stay in front of the defence", "Rester devant la défense"), 78], ["#7 · " + T("Runs behind the full back", "Appels dans le dos du latéral"), 61], ["#9 · " + T("Press the centre back", "Presser le défenseur central"), 84], ["#3 · " + T("Hold the width", "Tenir la largeur"), 59]])}`;
    return `<div class="co-card lock rp"><input type="radio" name="${u}" id="${u}1" checked><input type="radio" name="${u}" id="${u}2"><input type="radio" name="${u}" id="${u}3">
      <div class="rp-tabs"><label for="${u}1"><b>01</b>${T("The system", "Le système")}</label><label for="${u}2"><b>02</b>${T("Team instructions", "Consignes collectives")}</label><label for="${u}3"><b>03</b>${T("Individual instructions", "Consignes individuelles")}</label></div>
      <div class="rp-body"><div class="blur"><div class="rp-p p1">${sys}</div><div class="rp-p p2">${col}</div><div class="rp-p p3">${ind}</div></div>
      <div class="over"><div>${ICON.lock.replace("<svg", '<svg style="width:28px;height:28px;color:var(--muted);margin-bottom:8px"')}
        <b>${pret ? T("Your report is being finalised", "Votre rapport est en cours de finalisation") : T("The report will appear here", "Le rapport apparaîtra ici")}</b>
        <p class="muted small">${T("Three parts once the analysis is complete: the system (did it work, with the statistics), the team instructions, and the individual instructions.", "Trois parties quand l'analyse sera terminée : le système (a-t-il fonctionné, avec les statistiques), les consignes collectives et les consignes individuelles.")}</p></div></div></div></div>`;
  }

  // ================================================================ COMMENT ÇA MARCHE (tutoriel)
  let arreterTuto = null;
  function tutoView() {
    try { localStorage.setItem("ciprio-tuto-vu", "1"); } catch {}
    const n = window.CIPRIO_TUTO ? CIPRIO_TUTO.nombre() : 7;
    view.innerHTML = `<div class="co-head tuto-head"><div><span class="label violet">${T("Guide", "Guide")}</span><h1>${T("How Ciprio works", "Comment fonctionne Ciprio")}</h1>
        <p>${T(`${n} steps, from your squad to the report. Watch each one, then do it.`, `${n} étapes, de votre effectif au rapport. Regardez chacune, puis faites-la.`)}</p></div>
        <dl class="kv"><div><dt>${T("Your time", "Votre temps")}</dt><dd>~20 min</dd></div><div><dt>${T("Per match", "Par match")}</dt><dd>5 min</dd></div><div><dt>${T("Ciprio", "Ciprio")}</dt><dd>${T("the rest", "le reste")}</dd></div></dl></div>
      <div class="tu" id="tu"></div>
      <div class="split" style="margin-top:28px">
        <div class="co-card"><div class="card-h"><div><span class="label">${T("Reference", "Repère")}</span><h2>${T("The stages of an analysis", "Les étapes d'une analyse")}</h2></div></div>
          <p class="sub" style="margin-top:-6px">${T("What you see on each match, in the top bar and in “Videos”.", "Ce que vous voyez sur chaque match, dans la barre du haut et dans « Vidéos ».")}</p>
          <div class="legend" style="margin-top:14px">${ETATS.map((e) => `<span class="pill ${pillClass(e.k)}">${esc(T(e.en, e.fr))}</span>`).join("")}</div></div>
        <div class="callout tuto-end"><p><b>${T("Ready?", "Prêt ?")}</b> ${T("Start with your team: it takes ten minutes, once.", "Commencez par votre équipe : dix minutes, une seule fois.")}</p><a class="btn btn-ink btn-sm" href="${D.equipe ? "#/nouveau" : "#/equipe"}">${D.equipe ? T("Send a video →", "Envoyer une vidéo →") : T("Create my team →", "Créer mon équipe →")}</a></div>
      </div>`;
    if (arreterTuto) arreterTuto();
    if (window.CIPRIO_TUTO) arreterTuto = CIPRIO_TUTO.monter($("tu"));
  }

  // ================================================================ RAPPORTS
  function rapportsView() {
    const finis = D.matchs.filter((m) => m.etat === "termine");
    view.innerHTML = `<div class="co-head"><div><h1>${T("Reports", "Rapports")}</h1><p>${T("The tactical report of each analysed match: your game plan, measured on the pitch.", "Le rapport tactique de chaque match analysé : votre plan de jeu, mesuré sur le terrain.")}</p></div></div>
      ${finis.length ? `<div class="mlist" style="margin-bottom:22px">${finis.map(mrow).join("")}</div>` : `<div class="callout info" style="margin-bottom:18px"><p>${T("No report yet. A report appears here as soon as the analysis of a match is complete.", "Pas encore de rapport. Un rapport apparaît ici dès que l'analyse d'un match est terminée.")}</p><a class="btn btn-line btn-sm" href="#/videos">${T("See my videos", "Voir mes vidéos")}</a></div>`}
      <h2 style="font-size:1.1rem;margin-bottom:12px">${T("What a report contains", "Ce que contient un rapport")}</h2>${rapportApercu(false)}`;
  }

  // ================================================================ PLANS DE JEU
  function plansView() {
    view.innerHTML = `<div class="co-head"><div><h1>${T("Game plans", "Plans de jeu")}</h1><p>${T("Your pre-match instructions. Attach one to a match: Ciprio measures whether it was followed.", "Vos consignes d'avant-match. Attachez-en un à un match : Ciprio mesure s'il a été respecté.")}</p></div>
        <div class="actions"><a class="btn btn-ink" href="#/plan/nouveau">${T("+ New plan", "+ Nouveau plan")}</a></div></div>
      ${D.plans.length ? `<div class="grid g3">${D.plans.map((p) => `<a class="co-card plan-card" href="#/plan/${p.id}"><span class="top"><span class="sys">${esc(p.systeme || "—")}</span><span class="label">${(p.composition || []).filter(Boolean).length}/11</span></span>${pitchSVG(p.systeme, p.composition && p.composition.some(Boolean) ? p.composition : null, false, p.positions)}<h3>${esc(p.nom)}</h3>
          <p class="muted small">${(p.consignes || []).length} ${T("team instructions", "consignes collectives")} · ${(p.individuelles || []).length} ${T("individual", "individuelles")}</p>
          <p class="muted small" style="margin-top:8px">${T("Updated ", "Modifié le ")}${esc(fmtDate(p.maj_le, { day: "numeric", month: "short" }))} · ${D.matchs.filter((m) => m.plan && m.plan.plan_id === p.id).length} ${T("match(es)", "match(s)")}</p></a>`).join("")}</div>`
        : vide(ICON.plan, T("No game plan yet", "Aucun plan de jeu pour l'instant"), T("Write your instructions once (pressing, block, build-up…), then reuse them match after match.", "Écrivez vos consignes une fois (pressing, bloc, relance…), puis réutilisez-les match après match."), `<a class="btn btn-ink btn-sm" href="#/plan/nouveau">${T("Write a plan", "Écrire un plan")}</a>`)}`;
  }

  function planView(id) {
    const p0 = id === "nouveau" ? { nom: "", systeme: (D.equipe && D.equipe.systeme) || "4-3-3", consignes: [], individuelles: [], composition: [], positions: [], notes: "" } : D.plans.find((x) => x.id === id);
    const p = planView.brouillon && planView.brouillon.id === id ? planView.brouillon.p : p0;
    planView.brouillon = null;
    if (!p) { view.innerHTML = `<a class="back" href="#/plans">← ${T("Game plans", "Plans de jeu")}</a>${vide("", T("Plan not found", "Plan introuvable"), "")}`; return; }
    let C = JSON.parse(JSON.stringify(p.consignes || [])), IND = JSON.parse(JSON.stringify(p.individuelles || [])), COMPO = JSON.parse(JSON.stringify(p.composition || []));
    const joueursOpts = (sel) => `<option value="">${T("Choose a player", "Choisir un joueur")}</option>${D.joueurs.filter((j) => j.actif).map((j) => `<option value="${j.id}" ${sel === j.id ? "selected" : ""}>${j.numero != null ? "#" + j.numero + " " : ""}${esc([j.prenom, j.nom].filter(Boolean).join(" "))}</option>`).join("")}`;
    view.innerHTML = `<a class="back" href="#/plans">← ${T("Game plans", "Plans de jeu")}</a>
      <div class="co-head"><div><h1>${id === "nouveau" ? T("New game plan", "Nouveau plan de jeu") : esc(p.nom)}</h1><p>${T("Write instructions Ciprio can measure: who, where, when, how much.", "Écrivez des consignes que Ciprio peut mesurer : qui, où, quand, combien.")}</p></div></div>
      <form id="f" novalidate><div class="grid g-main">
        <div class="stack">
          <div class="co-card"><div class="frow"><div class="field"><label for="nom">${T("Plan name", "Nom du plan")}</label><input id="nom" value="${esc(p.nom)}" placeholder="${T("e.g. High press 4-3-3", "ex. Pressing haut 4-3-3")}"></div>
            <div class="field"><label for="sys">${T("System", "Système")}</label><select id="sys">${SYSTEMES.map((s) => `<option ${s === p.systeme ? "selected" : ""}>${s}</option>`).join("")}</select></div></div></div>
          <div class="co-card cons-card"><div class="cons-h"><span class="label">${T("The team", "L'équipe")}</span><h2>${T("Team instructions", "Consignes collectives")}</h2>
              <p class="sub">${T("Write them as you would say them to your players: Ciprio reads your words and measures them on the match.", "Écrivez-les comme vous les diriez à vos joueurs : Ciprio lit vos mots et les mesure sur le match.")}</p></div>
            <h3 class="cons-t">${T("Presets", "Présélections")}</h3>
            <div class="presets" id="presets">${THEMES.map((t) => `<button type="button" data-t="${t[0]}">+ ${L() === "fr" ? t[1] : t[2]}</button>`).join("")}</div>
            <div class="rowlist" id="lc"></div>
            <h3 class="cons-t">${T("Custom instructions", "Consignes personnalisées")}</h3>
            <div class="rowlist" id="lp"></div>
            <button class="btn btn-line btn-sm" type="button" id="addP">${T("+ Write a custom instruction", "+ Écrire une consigne personnalisée")}</button></div>
          <div class="co-card cons-card"><div class="cons-h"><span class="label">${T("Player by player", "Joueur par joueur")}</span><h2>${T("Individual instructions", "Consignes individuelles")}</h2>
              <p class="sub">${T("Choose a player, then describe what you expect from him.", "Choisissez un joueur, puis décrivez ce que vous attendez de lui.")}</p></div>
            ${D.joueurs.length ? "" : `<p class="muted small" style="margin-bottom:10px">${T("Add your players in “Your team” to assign instructions to them.", "Ajoutez vos joueurs dans « Votre équipe » pour leur donner des consignes.")}</p>`}
            <div class="rowlist" id="li"></div>
            <button class="btn btn-line btn-sm" type="button" id="addI">${T("+ Instruction for a player", "+ Consigne pour un joueur")}</button></div>
          <div class="co-card"><div class="field" style="margin:0"><label for="notes">${T("Notes", "Notes")}</label><textarea id="notes" placeholder="${T("Context, opponent's strengths…", "Contexte, points forts de l'adversaire…")}">${esc(p.notes || "")}</textarea></div></div>
        </div>
        <div class="stack">
          <div class="co-card"><h2>${T("Good instructions", "De bonnes consignes")}</h2><ul class="tips">
            <li><b>1</b><span>${T("One action per line: “Press the centre back within 3 s after losing the ball”.", "Une action par ligne : « Presser le défenseur central dans les 3 s après la perte ».")}</span></li>
            <li><b>2</b><span>${T("A measurable target: distance, time, zone, number.", "Un objectif mesurable : distance, temps, zone, nombre.")}</span></li>
            <li><b>3</b><span>${T("Few instructions, the ones that matter for this match.", "Peu de consignes : celles qui comptent pour ce match.")}</span></li></ul></div>
          <div class="co-card"><div class="co-actions" style="margin:0"><button class="btn btn-ink" type="submit">${T("Save the plan", "Enregistrer le plan")}</button>${id !== "nouveau" ? `<button class="btn btn-danger btn-sm" type="button" id="del">${T("Delete", "Supprimer")}</button>` : ""}</div><p class="form-msg" id="m"></p></div>
        </div></div>
        <div class="co-card" style="margin-top:18px"><div class="card-h"><div><span class="label">${T("Line-up", "Composition")}</span><h2>${T("Your team on the pitch", "Votre équipe sur le terrain")} · <span id="sysLabel">${esc(p.systeme)}</span></h2></div></div><div id="board"></div></div></form>`;
    const prompt = (k, val, ph, f = "texte") => `<textarea class="prompt" data-f="${f}" rows="2" placeholder="${esc(ph)}">${esc(val || "")}</textarea>`;
    const drawC = () => {
      const pre = C.map((c, k) => [c, k]).filter(([c]) => c.theme !== "perso" && c.theme !== "autre");
      const per = C.map((c, k) => [c, k]).filter(([c]) => c.theme === "perso" || c.theme === "autre");
      $("lc").innerHTML = pre.map(([c, k]) => `<div class="prow" data-k="${k}"><div class="prow-h"><span class="tag strong">${esc(theme(c.theme))}</span>
          <input data-f="mesure" value="${esc(c.mesure || "")}" placeholder="${T("Target (optional, e.g. < 5 s)", "Objectif (facultatif, ex. < 5 s)")}">
          <button class="iconbtn" type="button" data-del="${k}" aria-label="${T("Remove", "Retirer")}">${ICON.trash}</button></div>
        ${prompt(k, c.texte, T("Describe the instruction in your own words…", "Décrivez la consigne avec vos mots…"))}</div>`).join("")
        || `<p class="muted small">${T("Pick a preset above: an example is written, rewrite it your way.", "Choisissez une présélection ci-dessus : un exemple s'écrit, réécrivez-le à votre façon.")}</p>`;
      $("lp").innerHTML = per.map(([c, k]) => `<div class="prow perso" data-k="${k}"><div class="prow-h"><span class="tag">${T("Custom", "Personnalisée")}</span>
          <input data-f="mesure" value="${esc(c.mesure || "")}" placeholder="${T("Target (optional)", "Objectif (facultatif)")}">
          <button class="iconbtn" type="button" data-del="${k}" aria-label="${T("Remove", "Retirer")}">${ICON.trash}</button></div>
        ${prompt(k, c.texte, T("e.g. When their number 6 receives facing his goal, our number 10 cuts the pass to the centre back and the winger presses the full back…", "ex. Quand leur 6 reçoit dos au jeu, notre 10 coupe la passe vers le central et l'ailier presse le latéral…"))}</div>`).join("");
      [$("lc"), $("lp")].forEach((box) => {
        box.querySelectorAll("[data-f]").forEach((el) => el.addEventListener("input", () => { C[el.closest(".prow").dataset.k][el.dataset.f] = el.value; }));
        box.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => { C.splice(Number(b.dataset.del), 1); drawC(); }));
      });
    };
    const drawI = () => {
      $("li").innerHTML = IND.map((c, k) => `<div class="prow" data-k="${k}"><div class="prow-h"><select data-f="joueur_id">${joueursOpts(c.joueur_id)}</select>
          <button class="iconbtn" type="button" data-del="${k}" aria-label="${T("Remove", "Retirer")}">${ICON.trash}</button></div>
        ${prompt(k, c.texte, T("Describe what you expect from this player…", "Décrivez ce que vous attendez de ce joueur…"))}
        <div class="sugg">${SUGG_IND.map((x, i) => `<button type="button" data-s="${i}">${esc(L() === "fr" ? x[1] : x[0])}</button>`).join("")}</div></div>`).join("")
        || `<p class="muted small">${T("No individual instruction.", "Aucune consigne individuelle.")}</p>`;
      $("li").querySelectorAll("[data-f]").forEach((el) => el.addEventListener("input", () => { IND[el.closest(".prow").dataset.k][el.dataset.f] = el.value; }));
      $("li").querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => { IND.splice(Number(b.dataset.del), 1); drawI(); }));
      $("li").querySelectorAll("[data-s]").forEach((b) => b.addEventListener("click", () => { const k = b.closest(".prow").dataset.k, x = SUGG_IND[+b.dataset.s]; IND[k].texte = L() === "fr" ? x[1] : x[0]; drawI(); }));
    };
    let POSI = p.positions || [];
    if (id === "nouveau" && !COMPO.some(Boolean) && D.equipe && (D.equipe.composition || []).some(Boolean) && D.equipe.systeme === p.systeme) { COMPO = D.equipe.composition.slice(); POSI = (D.equipe.positions || []).slice(); }
    let TB = null;
    const brouillon = () => ({ ...p, nom: $("nom").value, systeme: $("sys").value, consignes: C, individuelles: IND, ...TB.get(), notes: $("notes").value });
    const drawCompo = () => { TB = tableau($("board"), { sys: $("sys").value, compo: COMPO, positions: POSI, onSys: (v) => { $("sys").value = v; $("sysLabel").textContent = v; }, inscrire: () => joueurDlg(null, () => { planView.brouillon = { id, p: brouillon() }; planView(id); }) }); };
    drawC(); drawI(); drawCompo();
    $("presets").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { const x = SUGG[b.dataset.t]; C.push({ theme: b.dataset.t, texte: x ? (L() === "fr" ? x[1] : x[0]) : "", mesure: "" }); drawC(); }));
    $("addP").addEventListener("click", () => { C.push({ theme: "perso", texte: "", mesure: "" }); drawC(); const t = $("lp").querySelectorAll("textarea"); if (t.length) t[t.length - 1].focus(); });
    $("addI").addEventListener("click", () => { IND.push({ joueur_id: "", texte: "" }); drawI(); });
    $("sys").addEventListener("change", () => { $("sysLabel").textContent = $("sys").value; TB.setSys($("sys").value); });
    if ($("del")) $("del").addEventListener("click", async () => {
      if (!confirm(T("Delete this plan? Matches keep their own copy.", "Supprimer ce plan ? Les matchs gardent leur copie."))) return;
      const { error } = await sb.from("plans_de_jeu").delete().eq("id", p.id);
      if (error) return msg($("m"), error.message, "err");
      await charger(); location.hash = "#/plans";
    });
    $("f").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const nom = $("nom").value.trim();
      if (!nom) return msg($("m"), T("Give the plan a name.", "Donnez un nom au plan."), "err");
      const rec = { nom, systeme: $("sys").value, consignes: C.filter((c) => c.texte.trim()), individuelles: IND.filter((c) => c.texte.trim() && c.joueur_id), ...TB.get(), notes: $("notes").value.trim() || null, equipe_id: (D.equipe && D.equipe.id) || null };
      const r = id === "nouveau" ? await sb.from("plans_de_jeu").insert({ ...rec, coach_id: session.user.id }).select("id").single() : await sb.from("plans_de_jeu").update(rec).eq("id", p.id).select("id").single();
      if (r.error) return msg($("m"), r.error.message, "err");
      await charger();
      if (id === "nouveau") location.hash = "#/plan/" + r.data.id; else { msg($("m"), T("Saved.", "Enregistré."), "ok"); }
    });
  }

  // ================================================================ VOTRE ÉQUIPE
  function equipeView() {
    const e = D.equipe;
    if (!e) return equipeForm(null);
    const J = D.joueurs;
    const par = (l) => J.filter((j) => j.actif && ligne(j.poste) === l).length;
    view.innerHTML = `<div class="co-head"><div class="team-head"><span class="crest" style="background:${esc(e.couleur_domicile || "#12a150")}">${esc((e.club || e.nom).slice(0, 2).toUpperCase())}</span>
          <div><h1>${esc(e.nom)}</h1><p style="margin-top:2px">${esc([e.club, e.categorie, e.niveau].filter(Boolean).join(" · "))}</p></div></div>
        <dl class="kv"><div><dt>${T("Players", "Joueurs")}</dt><dd>${J.filter((j) => j.actif).length}</dd></div><div><dt>${T("Available", "Disponibles")}</dt><dd>${J.filter((j) => j.actif && (!j.statut || j.statut === "disponible")).length}</dd></div><div><dt>${T("System", "Système")}</dt><dd>${esc(e.systeme || "4-3-3")}</dd></div></dl>
        <div class="actions"><button class="btn btn-line" id="edit" type="button">${T("Edit the team", "Modifier l'équipe")}</button><button class="btn btn-ink" id="add" type="button">${T("+ Register a player", "+ Inscrire un joueur")}</button></div></div>
      <div class="co-card">
        <div class="card-h"><div><span class="label">${T("Usual system", "Système habituel")}</span><h2>${T("Your line-up and its shape", "Votre composition et son animation")}</h2></div>
          <div class="co-actions" style="margin:0"><select class="sel" id="sys">${SYSTEMES.map((s) => `<option ${s === (e.systeme || "4-3-3") ? "selected" : ""}>${s}</option>`).join("")}</select><button class="btn btn-ink btn-sm" id="saveC" type="button">${T("Save", "Enregistrer")}</button></div></div>
        <div id="board"></div><p class="form-msg" id="m"></p></div>
      <div class="grid g2" style="margin-top:18px">
        <div class="co-card"><h2>${T("By line", "Par ligne")}</h2><div class="lines">
          <div><b>${par("G")}</b><span>${T("Goalkeepers", "Gardiens")}</span></div><div><b>${par("D")}</b><span>${T("Defenders", "Défenseurs")}</span></div>
          <div><b>${par("M")}</b><span>${T("Midfielders", "Milieux")}</span></div><div><b>${par("A")}</b><span>${T("Forwards", "Attaquants")}</span></div></div></div>
        <div class="co-card"><h2>${T("Team", "Équipe")}</h2><dl class="dl" style="margin-top:12px">
          <dt>${T("Home shirt", "Maillot domicile")}</dt><dd><span class="swatch" style="background:${esc(e.couleur_domicile || "#fff")}"></span></dd>
          <dt>${T("Away shirt", "Maillot extérieur")}</dt><dd><span class="swatch" style="background:${esc(e.couleur_exterieur || "#fff")}"></span></dd>
          <dt>${T("Ground", "Stade")}</dt><dd>${esc(e.stade || "–")}</dd></dl></div>
      </div>`;
    const TB = tableau($("board"), { sys: e.systeme || "4-3-3", compo: e.composition || [], positions: e.positions || [], onSys: (v) => { $("sys").value = v; }, fiche: (j) => joueurDlg(j), inscrire: () => joueurDlg(null) });
    $("sys").addEventListener("change", () => TB.setSys($("sys").value));
    $("saveC").addEventListener("click", async () => {
      const { error } = await sb.from("equipes").update({ systeme: $("sys").value, ...TB.get() }).eq("id", e.id);
      if (error) return msg($("m"), error.message, "err");
      await charger(); msg($("m"), T("Line-up saved.", "Composition enregistrée."), "ok");
    });
    $("edit").addEventListener("click", () => equipeForm(e));
    $("add").addEventListener("click", () => joueurDlg(null));
  }

  function equipeForm(e) {
    const v = e || { nom: "", club: D.profil.club || "", categorie: "Seniors", niveau: "", systeme: "4-3-3", stade: "", couleur_domicile: "#12a150", couleur_exterieur: "#ffffff" };
    view.innerHTML = `${e ? `<a class="back" href="#/equipe">← ${T("Your team", "Votre équipe")}</a>` : ""}
      <div class="co-head"><div><h1>${e ? T("Edit the team", "Modifier l'équipe") : T("Create your team", "Créez votre équipe")}</h1><p>${T("Ciprio uses it to recognise your players and set up your matches faster.", "Ciprio s'en sert pour reconnaître vos joueurs et préparer vos matchs plus vite.")}</p></div></div>
      <form id="f" class="co-card" style="max-width:760px" novalidate>
        <div class="frow"><div class="field"><label for="nom">${T("Team name", "Nom de l'équipe")}</label><input id="nom" value="${esc(v.nom)}" placeholder="${T("e.g. U17 National", "ex. U17 Nationaux")}"></div>
          <div class="field"><label for="club">${T("Club", "Club")}</label><input id="club" value="${esc(v.club || "")}"></div></div>
        <div class="frow3"><div class="field"><label for="cat">${T("Category", "Catégorie")}</label><select id="cat">${CATEGORIES.map((c) => `<option ${c === v.categorie ? "selected" : ""}>${c}</option>`).join("")}</select></div>
          <div class="field"><label for="niv">${T("Level", "Niveau")}</label><input id="niv" value="${esc(v.niveau || "")}" placeholder="${T("National, regional…", "National, régional…")}"></div>
          <div class="field"><label for="sys">${T("Usual system", "Système habituel")}</label><select id="sys">${SYSTEMES.map((s) => `<option ${s === v.systeme ? "selected" : ""}>${s}</option>`).join("")}</select></div></div>
        <div class="frow3"><div class="field"><label for="cd">${T("Home shirt", "Maillot domicile")}</label><input id="cd" type="color" value="${esc(v.couleur_domicile || "#12a150")}"></div>
          <div class="field"><label for="cx">${T("Away shirt", "Maillot extérieur")}</label><input id="cx" type="color" value="${esc(v.couleur_exterieur || "#ffffff")}"></div>
          <div class="field"><label for="stade">${T("Home ground", "Stade")}</label><input id="stade" value="${esc(v.stade || "")}"></div></div>
        <div class="co-actions"><button class="btn btn-ink" type="submit">${e ? T("Save", "Enregistrer") : T("Create the team →", "Créer l'équipe →")}</button>${e ? `<a class="linkbtn" href="#/equipe">${T("Cancel", "Annuler")}</a><span style="margin-left:auto"></span><button class="btn btn-danger btn-sm" type="button" id="delE">${T("Delete the team", "Supprimer l'équipe")}</button>` : ""}</div>
        <p class="form-msg" id="m"></p></form>`;
    if ($("delE")) $("delE").addEventListener("click", async () => {
      const n = D.joueurs.filter((j) => j.equipe_id === e.id).length;
      if (!confirm(T(`Delete “${e.nom}”? Its ${n} player(s) are deleted too. Your matches and game plans are kept. This cannot be undone.`, `Supprimer « ${e.nom} » ? Ses ${n} joueur(s) sont supprimés aussi. Vos matchs et plans de jeu sont gardés. C'est définitif.`))) return;
      const { error } = await sb.from("equipes").delete().eq("id", e.id);
      if (error) return msg($("m"), error.message, "err");
      await charger(); location.hash = "#/equipe"; route();
    });
    $("f").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const nom = $("nom").value.trim();
      if (!nom) return msg($("m"), T("Give the team a name.", "Donnez un nom à l'équipe."), "err");
      const rec = { nom, club: $("club").value.trim() || null, categorie: $("cat").value, niveau: $("niv").value.trim() || null, systeme: $("sys").value, couleur_domicile: $("cd").value, couleur_exterieur: $("cx").value, stade: $("stade").value.trim() || null };
      const r = e ? await sb.from("equipes").update(rec).eq("id", e.id) : await sb.from("equipes").insert({ ...rec, coach_id: session.user.id });
      if (r.error) return msg($("m"), r.error.message, "err");
      await charger(); location.hash = "#/equipe"; route();
    });
  }

  function joueurDlg(j, apres) {
    const dlg = $("dlg");
    if (!D.equipe) { location.hash = "#/equipe"; return; }
    const v = j || { prenom: "", nom: "", numero: null, poste: "", postes_secondaires: [], pied: "", actif: true, statut: "disponible", capitaine: false };
    const sec = new Set(v.postes_secondaires || []);
    dlg.classList.add("wide");
    dlg.innerHTML = `<form id="fj" novalidate><h2>${j ? T("Player profile", "Fiche du joueur") : T("Register a player", "Inscrire un joueur")}</h2>
      <h3 class="dsec">${T("Identity", "Identité")}</h3>
      <div class="frow"><div class="field"><label for="jp">${T("First name", "Prénom")}</label><input id="jp" value="${esc(v.prenom || "")}"></div>
        <div class="field"><label for="jn">${T("Last name", "Nom")}</label><input id="jn" value="${esc(v.nom || "")}"></div></div>
      <div class="frow"><div class="field"><label for="jdn">${T("Date of birth", "Date de naissance")}</label><input id="jdn" type="date" value="${esc(v.date_naissance || "")}"></div>
        <div class="field"><label for="jnat">${T("Nationality", "Nationalité")}</label><input id="jnat" value="${esc(v.nationalite || "")}"></div></div>
      <h3 class="dsec">${T("On the pitch", "Sur le terrain")}</h3>
      <div class="frow3"><div class="field"><label for="jnum">${T("Shirt number", "Numéro")}</label><input id="jnum" type="number" min="0" max="99" value="${v.numero ?? ""}"></div>
        <div class="field"><label for="jpo">${T("Main position", "Poste principal")}</label><select id="jpo"><option value="">–</option>${POSTES.map((p) => `<option value="${p[0]}" ${v.poste === p[0] ? "selected" : ""}>${L() === "fr" ? p[2] : p[3]}</option>`).join("")}</select></div>
        <div class="field"><label for="jpi">${T("Strong foot", "Bon pied")}</label><select id="jpi"><option value="">–</option>${[["droit", T("Right", "Droit")], ["gauche", T("Left", "Gauche")], ["deux", T("Both", "Les deux")]].map(([k, t]) => `<option value="${k}" ${v.pied === k ? "selected" : ""}>${t}</option>`).join("")}</select></div></div>
      <div class="field"><span class="flabel">${T("Other positions", "Autres postes")}</span><div class="chips" id="jsec">${POSTES.map((p) => `<button type="button" data-p="${p[0]}" aria-pressed="${sec.has(p[0])}" title="${esc(L() === "fr" ? p[2] : p[3])}">${esc(L() === "fr" ? p[0] : p[1])}</button>`).join("")}</div></div>
      <div class="frow"><div class="field"><label for="jst">${T("Status", "Statut")}</label><select id="jst">${STATUTS.map((x) => `<option value="${x[0]}" ${v.statut === x[0] ? "selected" : ""}>${L() === "fr" ? x[1] : x[2]}</option>`).join("")}</select></div>
        <div class="field"><span class="flabel">&nbsp;</span><label class="check-inline"><input id="jcap" type="checkbox" ${v.capitaine ? "checked" : ""}>${T("Captain", "Capitaine")}</label></div></div>
      <details class="dopt" ${v.taille_cm != null || v.poids_kg != null ? "open" : ""}><summary class="dsec">${T("Physical", "Physique")} <em>${T("optional", "optionnel")}</em></summary>
      <p class="muted small" style="margin:-4px 0 12px">${T("Only if you have this data: it is not needed for the analysis.", "Seulement si vous avez ces données : ce n'est pas nécessaire à l'analyse.")}</p>
      <div class="frow"><div class="field"><label for="jt">${T("Height (cm)", "Taille (cm)")}</label><input id="jt" type="number" min="100" max="230" value="${v.taille_cm ?? ""}"></div>
        <div class="field"><label for="jw">${T("Weight (kg)", "Poids (kg)")}</label><input id="jw" type="number" min="30" max="150" value="${v.poids_kg ?? ""}"></div></div></details>
      <div class="field"><label for="jno">${T("Notes", "Notes")} <small>${T("(strengths, areas to work on…)", "(points forts, axes de travail…)")}</small></label><textarea id="jno">${esc(v.notes || "")}</textarea></div>
      <label class="switch" style="border:0;padding-top:0"><span>${T("In the current squad", "Dans l'effectif actuel")}</span><input id="ja" type="checkbox" ${v.actif ? "checked" : ""}></label>
      <p class="form-msg" id="jm"></p>
      <div class="co-actions"><span>${j ? `<button class="btn btn-danger btn-sm" type="button" id="jdel">${T("Delete", "Supprimer")}</button>` : ""}</span>
        <span style="display:flex;gap:10px"><button class="btn btn-line btn-sm" type="button" id="jx">${T("Cancel", "Annuler")}</button><button class="btn btn-ink btn-sm" type="submit">${j ? T("Save", "Enregistrer") : T("Register", "Inscrire")}</button></span></div></form>`;
    dlg.showModal();
    const fini = async () => { dlg.close(); await charger(); if (apres) apres(); else equipeView(); };
    $("jsec").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"))));
    $("jx").addEventListener("click", () => dlg.close());
    if ($("jdel")) $("jdel").addEventListener("click", async () => {
      if (!confirm(T("Delete this player?", "Supprimer ce joueur ?"))) return;
      const { error } = await sb.from("joueurs").delete().eq("id", j.id);
      if (error) return msg($("jm"), error.message, "err");
      fini();
    });
    $("fj").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const nom = $("jn").value.trim();
      if (!nom) return msg($("jm"), T("Fill in the last name.", "Indiquez le nom."), "err");
      const n = (x) => ($(x).value === "" ? null : Number($(x).value));
      const num = n("jnum");
      if (num != null && D.joueurs.some((x) => x.actif && x.numero === num && (!j || x.id !== j.id))) return msg($("jm"), T("This number is already taken.", "Ce numéro est déjà pris."), "err");
      const princ = $("jpo").value || null;
      const rec = { prenom: $("jp").value.trim() || null, nom, numero: num, poste: princ, pied: $("jpi").value || null, actif: $("ja").checked,
        postes_secondaires: [...$("jsec").querySelectorAll('button[aria-pressed="true"]')].map((b) => b.dataset.p).filter((x) => x !== princ),
        date_naissance: $("jdn").value || null, nationalite: $("jnat").value.trim() || null, statut: $("jst").value, capitaine: $("jcap").checked,
        taille_cm: n("jt"), poids_kg: n("jw"), notes: $("jno").value.trim() || null };
      const r = j ? await sb.from("joueurs").update(rec).eq("id", j.id) : await sb.from("joueurs").insert({ ...rec, coach_id: session.user.id, equipe_id: D.equipe.id });
      if (r.error) return msg($("jm"), r.error.message, "err");
      fini();
    });
  }

  // ================================================================ AIDE
  function aideView() {
    const q = [
      [T("Which camera can I use?", "Quelle caméra utiliser ?"), T("A fixed camera filming the whole pitch from high up: Veo, or any similar camera. The whole match, without cuts or zooms by hand.", "Une caméra fixe qui filme tout le terrain en hauteur : Veo, ou toute caméra équivalente. Le match entier, sans coupure ni zoom à la main.")],
      [T("Why do I have to point markings?", "Pourquoi dois-je pointer des repères ?"), T("Your clicks tell Ciprio exactly where the pitch is on the video. They are never moved: they are the reference for the whole analysis. It takes about 5 minutes.", "Vos clics indiquent à Ciprio exactement où est le terrain sur la vidéo. Ils ne sont jamais déplacés : ils servent de référence à toute l'analyse. Cela prend environ 5 minutes.")],
      [T("What if I can't see a marking?", "Et si je ne vois pas un repère ?"), T("Say so on the page: Ciprio calculates it from your other markings and shows it to you in orange. You can drag it if it's off.", "Dites-le sur la page : Ciprio le calcule à partir de vos autres repères et vous le montre en orange. Vous pouvez le déplacer s'il est à côté.")],
      [T("How long does an analysis take?", "Combien de temps dure une analyse ?"), T("The progress bar at the top shows where your current match stands. You don't need to keep the page open.", "La barre en haut montre où en est votre match en cours. Inutile de garder la page ouverte.")],
      [T("Who can see my videos?", "Qui voit mes vidéos ?"), T("Only you and the Ciprio team, to run the analysis. Your data is never shared.", "Vous seul et l'équipe Ciprio, pour faire l'analyse. Vos données ne sont jamais partagées.")],
    ];
    view.innerHTML = `<div class="co-head"><div><h1>${T("Help", "Aide")}</h1><p>${T("Everything you need to get a good analysis.", "Tout ce qu'il faut pour obtenir une bonne analyse.")}</p></div></div>
      <div class="grid g-main"><div class="stack">
        <div class="co-card"><h2>${T("Filming a match", "Filmer un match")}</h2><ul class="tips">
          <li><b>1</b><span>${T("Camera high up, at the halfway line, seeing both goals.", "Caméra en hauteur, au niveau de la ligne médiane, qui voit les deux buts.")}</span></li>
          <li><b>2</b><span>${T("The whole match: from the kick-off to the final whistle, both halves.", "Le match entier : du coup d'envoi au coup de sifflet final, les deux mi-temps.")}</span></li>
          <li><b>3</b><span>${T("Don't move the camera during the match.", "Ne déplacez pas la caméra pendant le match.")}</span></li>
          <li><b>4</b><span>${T("Night matches are fine if the lighting covers the whole pitch.", "Les matchs de nuit vont bien si l'éclairage couvre tout le terrain.")}</span></li></ul></div>
        <div class="co-card"><h2>${T("Frequently asked questions", "Questions fréquentes")}</h2>${q.map(([a, b]) => `<details class="faq"><summary>${a}</summary><p>${b}</p></details>`).join("")}</div>
      </div><div class="stack">
        <div class="co-card"><h2>${T("Contact us", "Nous contacter")}</h2><p class="sub">${T("A question, a problem with a match? We answer quickly.", "Une question, un souci sur un match ? Nous répondons vite.")}</p>
          <div class="links"><a href="mailto:contact@ciprio.ai">contact@ciprio.ai<span>→</span></a><a href="${L() === "fr" ? "/fr" : ""}/contact" target="_blank" rel="noopener">${T("Contact form", "Formulaire de contact")}<span>→</span></a></div></div>
        <div class="co-card"><h2>${T("Guides", "Guides")}</h2><div class="links">
          <a href="${L() === "fr" ? "/fr" : ""}/blog/how-to-film-a-football-match" target="_blank" rel="noopener">${T("How to film a match", "Bien filmer un match")}<span>→</span></a>
          <a href="${L() === "fr" ? "/fr" : ""}/blog/how-to-analyse-a-football-match-video" target="_blank" rel="noopener">${T("Analysing a match video", "Analyser une vidéo de match")}<span>→</span></a>
          <a href="${L() === "fr" ? "/fr" : ""}/blog/game-plan-vs-reality" target="_blank" rel="noopener">${T("Game plan vs reality", "Plan de jeu et réalité")}<span>→</span></a></div></div>
      </div></div>`;
  }

  // ================================================================ PARAMÈTRES (à onglets)
  function parametresView(onglet = "profil") {
    const p = D.profil, pref = p.preferences || {};
    const O = [["profil", T("Profile", "Profil")], ["compte", T("Account & security", "Compte et sécurité")], ["club", T("Club & team", "Club et équipe")],
      ["notifications", T("Notifications", "Notifications")], ["preferences", T("Preferences", "Préférences")], ["abonnement", T("Plan", "Abonnement")], ["donnees", T("Privacy & data", "Confidentialité et données")]];
    if (!O.some((o) => o[0] === onglet)) onglet = "profil";
    const savePref = async (k, val) => { const np = { ...(D.profil.preferences || {}), [k]: val }; const { error } = await sb.from("profils").update({ preferences: np }).eq("id", session.user.id); if (!error) D.profil.preferences = np; return error; };
    let corps = "";
    if (onglet === "profil") corps = `<form id="f" class="co-card" novalidate><h2>${T("Profile", "Profil")}</h2><p class="sub">${T("How you appear in Ciprio.", "Comment vous apparaissez dans Ciprio.")}</p>
        <div class="team-head" style="margin:18px 0"><span class="avatar xl">${esc(initiales())}</span><div><b>${esc(p.nom || session.user.email)}</b><p class="muted small">${esc(session.user.email)}</p></div></div>
        <div class="frow"><div class="field"><label for="nom">${T("Full name", "Nom complet")}</label><input id="nom" autocomplete="name" value="${esc(p.nom || "")}"></div>
          <div class="field"><label for="fct">${T("Role", "Fonction")}</label><select id="fct"><option value="">–</option>${FONCTIONS.map((f) => `<option value="${f[0]}" ${p.fonction === f[0] ? "selected" : ""}>${L() === "fr" ? f[1] : f[2]}</option>`).join("")}</select></div></div>
        <div class="frow"><div class="field"><label for="dip">${T("Coaching licence", "Diplôme d'entraîneur")}</label><input id="dip" value="${esc(p.diplome || "")}" placeholder="${T("e.g. UEFA B", "ex. BEF, DES, UEFA B")}"></div>
          <div class="field"><label for="tel">${T("Phone", "Téléphone")}</label><input id="tel" type="tel" autocomplete="tel" value="${esc(p.telephone || "")}"></div></div>
        <div class="field"><label for="bio">${T("About you", "À propos")} <small>${T("(optional)", "(facultatif)")}</small></label><textarea id="bio" placeholder="${T("Your career, your philosophy of play…", "Votre parcours, votre philosophie de jeu…")}">${esc(p.bio || "")}</textarea></div>
        <div class="co-actions"><button class="btn btn-ink btn-sm" type="submit">${T("Save", "Enregistrer")}</button></div><p class="form-msg" id="m"></p></form>`;
    else if (onglet === "compte") corps = `<div class="stack">
        <div class="co-card"><h2>${T("E-mail address", "Adresse e-mail")}</h2><p class="sub">${T("Used to log in and to receive your codes.", "Sert à vous connecter et à recevoir vos codes.")}</p>
          <div class="field" style="margin-top:14px"><input value="${esc(session.user.email)}" disabled></div>
          <p class="muted small">${T("To change it, write to contact@ciprio.ai.", "Pour la changer, écrivez à contact@ciprio.ai.")}</p></div>
        <form id="fs" class="co-card" novalidate><h2>${T("Password", "Mot de passe")}</h2><p class="sub">${T("At least 8 characters.", "Au moins 8 caractères.")}</p>
          <div class="frow" style="margin-top:14px"><div class="field"><label for="mdp">${T("New password", "Nouveau mot de passe")}</label><input id="mdp" type="password" autocomplete="new-password" minlength="8"></div>
            <div class="field"><label for="mdp2">${T("Confirm", "Confirmer")}</label><input id="mdp2" type="password" autocomplete="new-password" minlength="8"></div></div>
          <div class="co-actions"><button class="btn btn-ink btn-sm" type="submit">${T("Change my password", "Changer mon mot de passe")}</button></div><p class="form-msg" id="ms"></p></form>
        <div class="co-card"><h2>${T("Sessions", "Sessions")}</h2><p class="sub">${T("Log out here, or from every device where you are logged in.", "Déconnectez-vous ici, ou de tous les appareils où vous êtes connecté.")}</p>
          <dl class="dl" style="margin-top:14px"><dt>${T("Account created", "Compte créé le")}</dt><dd>${esc(fmtDate(session.user.created_at) || "–")}</dd><dt>${T("Last login", "Dernière connexion")}</dt><dd>${esc(fmtDate(session.user.last_sign_in_at, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) || "–")}</dd></dl>
          <div class="co-actions" style="margin-top:16px"><button class="btn btn-ink btn-sm" id="logout" type="button">${T("Log out", "Se déconnecter")}</button><button class="btn btn-line btn-sm" id="logoutAll" type="button">${T("Log out everywhere", "Se déconnecter partout")}</button></div></div></div>`;
    else if (onglet === "club") { const e = D.equipe; corps = `<div class="co-card"><h2>${T("Club & team", "Club et équipe")}</h2><p class="sub">${T("Your club and the team you analyse.", "Votre club et l'équipe que vous analysez.")}</p>
        ${e ? `<div class="team-head" style="margin:18px 0"><span class="crest" style="background:${esc(e.couleur_domicile || "#12a150")}">${esc((e.club || e.nom).slice(0, 2).toUpperCase())}</span><div><b>${esc(e.nom)}</b><p class="muted small">${esc([e.club, e.categorie, e.niveau].filter(Boolean).join(" · "))}</p></div></div>
          <dl class="dl"><dt>${T("Usual system", "Système habituel")}</dt><dd>${esc(e.systeme || "–")}</dd><dt>${T("Players", "Joueurs")}</dt><dd>${D.joueurs.filter((x) => x.actif).length}</dd><dt>${T("Ground", "Stade")}</dt><dd>${esc(e.stade || "–")}</dd></dl>
          <div class="co-actions" style="margin-top:16px"><a class="btn btn-ink btn-sm" href="#/equipe">${T("Manage the team", "Gérer l'équipe")}</a></div>`
          : `<div class="callout info" style="margin-top:16px"><p>${T("No team yet.", "Pas encore d'équipe.")}</p><a class="btn btn-ink btn-sm" href="#/equipe">${T("Create my team", "Créer mon équipe")}</a></div>`}</div>`; }
    else if (onglet === "notifications") {
      const N = [["analyse", T("An analysis is ready", "Une analyse est prête"), T("The report of a match is available.", "Le rapport d'un match est disponible.")],
        ["pointage", T("It's your turn to set up the pitch", "C'est à vous de régler le terrain"), T("A match is waiting for your 5 minutes of pointing.", "Un match attend vos 5 minutes de pointage.")],
        ["probleme", T("A problem on a match", "Un problème sur un match"), T("Ciprio needs something from you.", "Ciprio a besoin de quelque chose de votre part.")],
        ["nouveautes", T("Ciprio news", "Nouveautés de Ciprio"), T("New features, at most once a month.", "Nouvelles fonctions, au plus une fois par mois.")]];
      const on = (k) => (k === "analyse" ? p.notif_email !== false : (pref.notif || {})[k] !== false && !(k === "nouveautes" && (pref.notif || {})[k] === undefined));
      corps = `<div class="co-card"><h2>${T("E-mail notifications", "Notifications par e-mail")}</h2><p class="sub">${T("Sent to ", "Envoyées à ")}${esc(session.user.email)}</p>
        <div style="margin-top:10px">${N.map(([k, t, d]) => `<label class="switch"><span><b style="font-weight:500">${t}</b><br><span class="muted small">${d}</span></span><input type="checkbox" data-n="${k}" ${on(k) ? "checked" : ""}></label>`).join("")}</div>
        <p class="form-msg" id="m"></p></div>`;
    } else if (onglet === "preferences") corps = `<div class="co-card"><h2>${T("Preferences", "Préférences")}</h2><p class="sub">${T("How Ciprio looks and opens.", "Comment Ciprio s'affiche et s'ouvre.")}</p>
        <div style="margin-top:10px">
          <div class="switch"><span>${T("Language", "Langue")}</span><span class="chips"><button type="button" data-l="fr" aria-pressed="${L() === "fr"}">Français</button><button type="button" data-l="en" aria-pressed="${L() === "en"}">English</button></span></div>
          <div class="switch"><span>${T("Page when I log in", "Page à l'ouverture")}</span><select class="sel" id="acc">${[["/", T("Home", "Accueil")], ["/videos", T("Videos", "Vidéos")], ["/plans", T("Game plans", "Plans de jeu")]].map(([k, t]) => `<option value="${k}" ${(pref.accueil || "/") === k ? "selected" : ""}>${t}</option>`).join("")}</select></div>
          <div class="switch"><span>${T("Distances", "Distances")}</span><select class="sel" id="uni">${[["m", T("Metres", "Mètres")], ["yd", T("Yards", "Yards")]].map(([k, t]) => `<option value="${k}" ${(pref.unites || "m") === k ? "selected" : ""}>${t}</option>`).join("")}</select></div>
          <div class="switch"><span>${T("Show the tutorial again", "Revoir le tutoriel")}</span><a class="btn btn-line btn-sm" href="#/tuto">${T("Open", "Ouvrir")}</a></div>
        </div><p class="form-msg" id="m"></p></div>`;
    else if (onglet === "abonnement") corps = `<div class="stack"><div class="co-card plan-now"><span class="k">${T("Current plan", "Formule actuelle")}</span><h2>${T("Test access", "Accès test")}</h2>
          <p class="sub">${T("Free during the test phase: every feature, no commitment, no payment method.", "Gratuit pendant la phase de test : toutes les fonctions, sans engagement, sans moyen de paiement.")}</p>
          <ul class="tips" style="margin-top:14px"><li><b>✓</b><span>${T("Unlimited matches during the tests", "Matchs illimités pendant les tests")}</span></li><li><b>✓</b><span>${T("Game plans, squad, reports", "Plans de jeu, effectif, rapports")}</span></li><li><b>✓</b><span>${T("Direct support from the Ciprio team", "Accompagnement direct par l'équipe Ciprio")}</span></li></ul></div>
        <div class="co-card"><h2>${T("Invoices", "Factures")}</h2><p class="sub">${T("No invoice: nothing to pay during the tests.", "Aucune facture : rien à payer pendant les tests.")}</p></div></div>`;
    else corps = `<div class="stack">
        <div class="co-card"><h2>${T("Your data", "Vos données")}</h2><p class="sub">${T("Your videos, clicks and plans belong to you. Only you and the Ciprio team (for the analysis) can see them.", "Vos vidéos, vos clics et vos plans vous appartiennent. Seuls vous et l'équipe Ciprio (pour l'analyse) les voient.")}</p>
          <div class="co-actions" style="margin-top:14px"><button class="btn btn-line btn-sm" id="export" type="button">${T("Download my data (JSON)", "Télécharger mes données (JSON)")}</button></div></div>
        <div class="co-card"><h2>${T("Legal", "Documents")}</h2><div class="links"><a href="${L() === "fr" ? "/fr" : ""}/privacy" target="_blank" rel="noopener">${T("Privacy policy", "Politique de confidentialité")}<span>→</span></a><a href="${L() === "fr" ? "/fr" : ""}/terms" target="_blank" rel="noopener">${T("Terms of use", "Conditions d'utilisation")}<span>→</span></a></div></div>
        <div class="co-card danger-zone"><h2>${T("Delete my account", "Supprimer mon compte")}</h2><p class="sub">${T("Your account, your matches and all your data are deleted within 7 days. This cannot be undone.", "Votre compte, vos matchs et toutes vos données sont supprimés sous 7 jours. C'est définitif.")}</p>
          <div class="co-actions" style="margin-top:14px"><a class="btn btn-danger btn-sm" href="mailto:contact@ciprio.ai?subject=${encodeURIComponent(T("Delete my Ciprio account", "Supprimer mon compte Ciprio"))}&body=${encodeURIComponent(session.user.email)}">${T("Ask for deletion", "Demander la suppression")}</a></div></div></div>`;
    view.innerHTML = `<div class="co-head"><div><h1>${T("Settings", "Paramètres")}</h1><p>${T("Your profile, your account and your preferences.", "Votre profil, votre compte et vos préférences.")}</p></div></div>
      <div class="set"><nav class="set-nav">${O.map(([k, t]) => `<a href="#/parametres/${k}"${k === onglet ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav><div class="set-body">${corps}</div></div>`;
    oeils();
    if ($("f") && onglet === "profil") $("f").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const rec = { nom: $("nom").value.trim() || null, fonction: $("fct").value || null, diplome: $("dip").value.trim() || null, telephone: $("tel").value.trim() || null, bio: $("bio").value.trim() || null };
      const { error } = await sb.from("profils").update(rec).eq("id", session.user.id);
      if (error) return msg($("m"), error.message, "err");
      Object.assign(D.profil, rec); menu("/parametres"); msg($("m"), T("Saved.", "Enregistré."), "ok");
    });
    if ($("logout")) $("logout").addEventListener("click", async () => { await sb.auth.signOut({ scope: "local" }); D = null; location.hash = "#/"; route(); });
    if ($("logoutAll")) $("logoutAll").addEventListener("click", async () => { await sb.auth.signOut({ scope: "global" }); D = null; location.hash = "#/"; route(); });
    if ($("fs")) $("fs").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const pw = $("mdp").value;
      if (pw.length < 8) return msg($("ms"), T("Password too short: at least 8 characters.", "Mot de passe trop court : au moins 8 caractères."), "err");
      if (pw !== $("mdp2").value) return msg($("ms"), T("The two passwords differ.", "Les deux mots de passe sont différents."), "err");
      const { error } = await sb.auth.updateUser({ password: pw });
      if (error) return msg($("ms"), authErr(error), "err");
      $("mdp").value = $("mdp2").value = ""; msg($("ms"), T("Password changed.", "Mot de passe changé."), "ok");
    });
    view.querySelectorAll("[data-n]").forEach((el) => el.addEventListener("change", async () => {
      let error;
      if (el.dataset.n === "analyse") { ({ error } = await sb.from("profils").update({ notif_email: el.checked }).eq("id", session.user.id)); if (!error) D.profil.notif_email = el.checked; }
      else error = await savePref("notif", { ...((D.profil.preferences || {}).notif || {}), [el.dataset.n]: el.checked });
      msg($("m"), error ? error.message : T("Saved.", "Enregistré."), error ? "err" : "ok");
    }));
    view.querySelectorAll("[data-l]").forEach((b) => b.addEventListener("click", () => { CIPRIO.setLang(b.dataset.l); langUI(); route(); }));
    if ($("acc")) $("acc").addEventListener("change", async (e) => { const er = await savePref("accueil", e.target.value); msg($("m"), er ? er.message : T("Saved.", "Enregistré."), er ? "err" : "ok"); });
    if ($("uni")) $("uni").addEventListener("change", async (e) => { const er = await savePref("unites", e.target.value); msg($("m"), er ? er.message : T("Saved.", "Enregistré."), er ? "err" : "ok"); });
    if ($("export")) $("export").addEventListener("click", () => {
      const data = { exporte_le: new Date().toISOString(), compte: { email: session.user.email }, profil: D.profil, equipes: D.equipes, joueurs: D.joueurs, plans_de_jeu: D.plans, matchs: D.matchs };
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })); a.download = "ciprio-mes-donnees.json"; a.click();
    });
  }

  // ================================================================ NAVIGATION
  function section(h) {
    if (h.startsWith("/match/") || h.startsWith("/videos") || h === "/nouveau") return [T("Analysis", "Analyse"), T("Videos", "Vidéos")];
    if (h === "/rapports") return [T("Analysis", "Analyse"), T("Reports", "Rapports")];
    if (h.startsWith("/plan")) return [T("Preparation", "Préparation"), T("Game plans", "Plans de jeu")];
    if (h === "/equipe") return [T("Preparation", "Préparation"), T("Your team", "Votre équipe")];
    if (h === "/tuto") return [T("Guide", "Guide"), T("How it works", "Comment ça marche")];
    if (h === "/aide") return [T("Guide", "Guide"), T("Help", "Aide")];
    if (h.startsWith("/parametres")) return [T("Account", "Compte"), T("Settings", "Paramètres")];
    return [T("Coach space", "Espace coach"), T("Home", "Accueil")];
  }
  // après chaque écran : fil d'Ariane en haut, petite étiquette au-dessus du titre de la page
  function poserEtiquette(h) {
    const [a, b] = section(h);
    $("crumb").innerHTML = `${esc(a)} / <b>${esc(b)}</b>`;
    setTimeout(() => { const t = view.querySelector(".co-head > div:first-child"); if (t && !t.querySelector(".label") && !t.classList.contains("team-head")) t.insertAdjacentHTML("afterbegin", `<span class="label">${esc(a)}</span>`); });
  }

  async function route() {
    const ld = view.querySelector(".co-load span"); if (ld) ld.textContent = T("Loading…", "Chargement…");
    ({ data: { session } } = await sb.auth.getSession());
    fermerMenu();
    $("side").hidden = !session;
    $("burger").hidden = !session;
    $("brand").href = session ? "#/" : "/";   // connecté : le logo ramène à l'accueil du compte, pas à la vitrine
    $("shell").classList.toggle("out", !session);
    if (!session) { D = null; $("prog").hidden = true; $("avatar").hidden = true; if (codeCtx) return codeView(); return authView(location.hash === "#/inscription" ? "signup" : "login"); }
    let premier = false;
    if (!D) { view.innerHTML = `<div class="co-load" role="status"><img src="/logo.svg" alt=""><span>${T("Loading your space…", "Chargement de votre espace…")}</span></div>`; await charger(); premier = true; }
    if (premier && (!location.hash || location.hash === "#/" || location.hash === "#/inscription")) {
      const vu = (() => { try { return localStorage.getItem("ciprio-tuto-vu"); } catch { return "1"; } })();
      const acc = (D.profil.preferences || {}).accueil;
      if (!vu && !D.matchs.length) history.replaceState(null, "", "#/tuto");
      else if (acc && acc !== "/") history.replaceState(null, "", "#" + acc);
    }
    const h = location.hash.replace(/^#/, "") || "/";
    menu(h);
    majProgression();
    if (!garderDefilement) window.scrollTo(0, 0);
    garderDefilement = false;
    poserEtiquette(h);
    if (h === "/nouveau") return nouveauView();
    if (!h.startsWith("/match/")) retour = null;
    const mv = h.match(/^\/videos(?:\/(tous|pour_vous|en_cours|termines|erreur)(?:\/(reperes|terrain|equipe))?)?$/);
    if (mv) return videosView(mv[1], mv[2]);
    if (h === "/tuto") return tutoView();
    if (h === "/rapports") return rapportsView();
    if (h === "/plans") return plansView();
    if (h === "/equipe") return equipeView();
    if (h === "/aide") return aideView();
    const ms = h.match(/^\/parametres(?:\/(\w+))?$/);
    if (ms) return parametresView(ms[1]);
    const mp = h.match(/^\/plan\/(nouveau|[0-9a-f-]{36})$/);
    if (mp) return planView(mp[1]);
    const mm = h.match(/^\/match\/([0-9a-f-]{36})(?:\/(suivi|plan|rapport|infos|terrain|veo|panorama|video|joueurs))?$/);
    if (mm && mm[2] === "terrain") return terrainView(mm[1]);
    if (mm && mm[2] === "joueurs") return joueursView(mm[1]);
    if (mm && mm[2] === "veo") return veoView(mm[1]);
    if (mm && mm[2] === "panorama") return panoramaView(mm[1], panoRecus["panorama" + mm[1]] || null);
    if (mm && mm[2] === "video") return panoramaView(mm[1], panoRecus["video" + mm[1]] || null, "video");
    if (mm) return matchView(mm[1], mm[2] || "suivi");
    return accueilView();
  }
  // téléphone : menu vertical qui s'ouvre par les trois traits, contenu derrière flouté en blanc
  function fermerMenu() { document.body.classList.remove("menu-ouvert"); $("voile").hidden = true; $("burger").setAttribute("aria-expanded", "false"); }
  $("burger").addEventListener("click", () => {
    const o = !document.body.classList.contains("menu-ouvert");
    document.body.style.setProperty("--menu-top", Math.round(document.querySelector(".co-top").getBoundingClientRect().bottom) + "px");
    document.body.classList.toggle("menu-ouvert", o); $("voile").hidden = !o; $("burger").setAttribute("aria-expanded", String(o));
  });
  $("voile").addEventListener("click", fermerMenu);
  $("side").addEventListener("click", (e) => { if (e.target.closest("a")) fermerMenu(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") fermerMenu(); });
  window.addEventListener("hashchange", route);
  sb.auth.onAuthStateChange((ev) => { if (ev === "SIGNED_OUT") { D = null; route(); } });
  route();
})();
