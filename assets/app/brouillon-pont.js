/* Page de pointage du brouillon sur ciprio.ai : la page du labo (ciprio-lab/brouillon_page.html, affichage validé par le
   fondateur le 01/12/2026) est reprise TELLE QUELLE par tools/porter_brouillon.py ; seules ses adresses changent.
   Ses appels au petit serveur local (brouillon_page.py) sont redirigés ici vers l'API du moteur sur Modal (moteur.js)
   et vers Supabase (avancement : matchs.avance, écrit par le moteur). Les clics sont envoyés tels quels : rien n'est
   déplacé ni recalculé ici. */
(() => {
  const { sb, T } = CIPRIO, MOT = CIPRIO_MOTEUR;
  const MATCH = new URLSearchParams(location.search).get("match");
  const vraiFetch = window.fetch.bind(window);
  const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json" } });

  // ---------- bandeau : retour à la fiche du match ----------
  const bandeau = document.createElement("a");
  bandeau.id = "co-retour";
  bandeau.href = "/app" + (MATCH ? "#/match/" + MATCH : "");
  bandeau.textContent = "← " + T("Back to the match", "Retour au match");
  const style = document.createElement("style");
  style.textContent = `#co-retour{position:fixed;right:12px;bottom:12px;z-index:60;background:#1a1e1c;border:1px solid #39403c;border-radius:999px;padding:7px 12px;color:#fafaf9;text-decoration:none;font-size:13px}
    body:has(#travail:not([hidden])) #co-retour{display:none}`;          // pendant le pointage : « Tous les matchs » suffit
  document.addEventListener("DOMContentLoaded", () => { document.head.appendChild(style); document.body.appendChild(bandeau); });

  let UID = null;
  const pret = sb.auth.getSession().then(({ data }) => {
    if (!data.session) { location.href = "/app"; throw new Error("non connecté"); }
    UID = data.session.user.id;
  });

  // ---------- état d'un match pour la page : « pret » dès que la page de pointage existe ----------
  const APRES = ["a_pointer", "pointage_fini", "calcul", "analyse", "controle", "termine"];
  function etat(m) {
    if (APRES.includes(m.etat)) return { part: 1, etape: "Prêt à pointer", etat: "pret" };
    const a = m.avance || {};
    if (!a.etat) return { part: 0, etape: "En attente", etat: "attente" };
    const arrete = a.etat === "en cours" && a.h && Date.now() / 1000 - a.h > 900;    // rien depuis 15 min : arrêté
    return { part: a.part || 0, etape: a.etape || "", etat: arrete ? "echec" : a.etat === "pret" ? "attente" : a.etat };
  }
  // matchs montrés : celui demandé, et ceux du coach prêts à pointer avec le moteur Modal
  let IDS = [];
  async function lesMatchs() {
    await pret;
    const { data, error } = await sb.from("matchs").select("id,titre,etat,avance").eq("coach_id", UID).order("cree_le", { ascending: false });
    if (error) throw error;
    return (data || []).filter((m) => m.id === MATCH || (m.avance && m.etat === "a_pointer"));
  }
  // « Chargement… » tant que la liste n'est pas là (la page reste vide sinon, plusieurs secondes avec beaucoup de matchs)
  function chargement(fait, total) {
    const el = document.getElementById("matchs");
    if (el && (!el.innerHTML || el.dataset.charge)) {
      el.dataset.charge = "1";
      el.textContent = T("Loading", "Chargement") + "…" + (total ? ` ${fait} / ${total}` : "");
    }
  }
  async function matchs() {
    chargement(0, 0);
    const L = await lesMatchs();
    IDS = L.map((m) => m.id);
    const un = async (m) => {
      const e = etat(m);
      if (e.etat !== "pret") return { id: m.id, titre: m.titre, stade: "", coachee: "", ...e, clics: null };
      const lire = () => MOT.appel("/pointage/" + m.id);
      try { return { ...(await lire().catch((x) => (x.status && x.status < 500 ? Promise.reject(x) : lire()))), ...e }; }   // 1 nouvel essai si l'API a hoqueté
      catch (x) { return { id: m.id, titre: m.titre, stade: "", coachee: "", part: 0, etape: x.message, etat: x.status === 409 ? "attente" : "echec", clics: null }; }
    };
    // 4 demandes à la fois au plus (17 en même temps gênaient l'API, 05/12)
    const out = new Array(L.length);
    let suivant = 0, fait = 0;
    chargement(0, L.length);
    await Promise.all(Array.from({ length: Math.min(4, L.length) }, async () => {
      while (suivant < L.length) { const i = suivant++; out[i] = await un(L[i]); chargement(++fait, L.length); }
    }));
    const el = document.getElementById("matchs");
    if (el) delete el.dataset.charge;
    // le match demandé en premier
    out.sort((a, b) => (b.id === MATCH) - (a.id === MATCH));
    return { matchs: out, noms: window.CIPRIO_NOMS };
  }
  // avancement : lu dans Supabase au plus toutes les 15 s (la page demande toutes les 2 s ; jamais d'appel à Modal)
  let AV = null, avT = 0;
  async function avance() {
    if (!AV || Date.now() - avT > 15000) {
      avT = Date.now();
      const { data } = await sb.from("matchs").select("id,titre,etat,avance").in("id", IDS.length ? IDS : [MATCH]);
      AV = (data || []).map((m) => ({ id: m.id, titre: m.titre, ...etat(m) }));
    }
    return AV;
  }

  window.CIPRIO_IMG = (match, f) => MOT.image(match, f);

  window.fetch = async (url, opts = {}) => {
    const u = typeof url === "string" ? url : url.url;
    if (!u.startsWith("/api/")) return vraiFetch(url, opts);
    const p = u.split("?")[0].split("/").filter(Boolean);           // ["api", "clics", id]
    try {
      if (p[1] === "matchs") return json(await matchs());
      if (p[1] === "avance") return json(await avance());
      if ((p[1] === "clics" || p[1] === "verifier") && p[2] && (opts.method || "GET") === "POST")
        return json(await MOT.appel(`/${p[1]}/${p[2]}`, { method: "POST", corps: opts.body }));
      return json({ erreur: "inconnu" }, 404);
    } catch (x) {
      if (x.status === 401) location.href = "/app";
      // liste des matchs : la page attend {matchs} ; une erreur la ferait planter (page vide) -> échec du fetch,
      // que la page gère déjà (« Le serveur ne répond pas. »)
      if (p[1] === "matchs") { const el = document.getElementById("matchs"); if (el) delete el.dataset.charge; throw x; }
      return json({ erreur: x.message }, x.status || 500);
    }
  };
  // fermeture de la page : dernier état des clics, sans attendre (le jeton ne passe pas par sendBeacon)
  const vraiBeacon = navigator.sendBeacon ? navigator.sendBeacon.bind(navigator) : null;
  navigator.sendBeacon = (url, data) => {
    if (typeof url === "string" && url.startsWith("/api/clics/")) return MOT.envoiFinal(url.slice(4), String(data));
    return vraiBeacon ? vraiBeacon(url, data) : false;
  };
})();
