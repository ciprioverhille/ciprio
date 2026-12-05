/* Appels au moteur de calcul sur Modal (contrat site <-> Modal : ciprio-lab/CONTRAT_SITE_MODAL.md, 05/12/2026).
   Chaque appel porte le jeton Supabase du coach connecté ; l'API vérifie que le match est à lui (ou admin).
   Aucune clé secrète ici. Pendant les essais, les calculs (vidéo, brouillon, suivi) sont réservés au fondateur. */
(() => {
  const API = "https://ciprioverhille--ciprio-moteur-api.us-east.modal.run";
  const { sb } = CIPRIO;
  let JETON = null;                                       // gardé pour les envois sans attente (fermeture de la page)
  sb.auth.getSession().then(({ data }) => { JETON = data.session ? data.session.access_token : null; });
  sb.auth.onAuthStateChange((_e, s) => { JETON = s ? s.access_token : null; });
  async function jeton() { const { data } = await sb.auth.getSession(); JETON = data.session ? data.session.access_token : null; return JETON; }

  // appel(chemin, { method, corps, type }) -> réponse JSON ; erreur avec .status et le message de l'API
  async function appel(chemin, { method = "GET", corps, type = "application/json" } = {}) {
    const j = await jeton();
    if (!j) throw Object.assign(new Error("connexion nécessaire"), { status: 401 });
    const headers = { Authorization: "Bearer " + j };
    if (corps !== undefined) headers["Content-Type"] = type;
    const body = corps === undefined ? undefined : type === "application/json" && typeof corps !== "string" ? JSON.stringify(corps) : corps;
    const r = await fetch(API + chemin, { method, headers, body, cache: "no-store" });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(typeof d.detail === "string" ? d.detail : "erreur " + r.status), { status: r.status });
    return d;
  }
  // image du pointage : une balise <img> ne peut pas porter le jeton -> lue ici, affichée depuis la mémoire
  const IMG = {};
  async function image(match, f) {
    const cle = match + "/" + f;
    if (!IMG[cle]) IMG[cle] = (async () => {
      const r = await fetch(`${API}/img/${match}/${f}`, { headers: { Authorization: "Bearer " + (await jeton()) } });
      if (!r.ok) { delete IMG[cle]; return ""; }
      return URL.createObjectURL(await r.blob());
    })();
    return IMG[cle];
  }
  // envoi à la fermeture de la page : sans attendre (keepalive, 64 Ko au plus)
  function envoiFinal(chemin, corps) {
    if (!JETON || corps.length > 60000) return false;
    try { fetch(API + chemin, { method: "POST", keepalive: true, headers: { Authorization: "Bearer " + JETON, "Content-Type": "application/json" }, body: corps }); return true; } catch { return false; }
  }
  window.CIPRIO_MOTEUR = { API, appel, image, envoiFinal };
})();
