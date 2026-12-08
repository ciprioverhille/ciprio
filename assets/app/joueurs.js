/* Joueurs à l'engagement (fondateur, 07/12/2026) : « On peut demander au coach de pointer ses joueurs, comme on le fait
   pour les limites du terrain. En ayant renseigné la composition d'équipe au préalable, il ne reste qu'à sélectionner un
   joueur pour chaque personne, accompagné d'un numéro. »
   Écran SANS accès aux données : espace.js lui donne l'image, les boîtes du moteur (format : ciprio-lab/CONTRAT_SITE_MODAL.md
   § « Joueurs à l'engagement »), l'effectif, les titulaires, les choix déjà faits et la fonction qui enregistre.
   Seules les boîtes de l'équipe du coach (equipe = "nous") sont montrées. Un joueur hors de l'image n'a pas de boîte :
   ce n'est pas une erreur. Chaque joueur ne va que dans une boîte ; « pas un joueur » pour un arbitre, un remplaçant… */
(() => {
  const { T, esc } = CIPRIO;
  const PAS = "pas";                                         // valeur du choix « pas un joueur »
  const nomJ = (j) => `${j.numero != null ? "#" + j.numero + " " : ""}${[j.prenom, j.nom].filter(Boolean).join(" ")}`;
  const parNumero = (a, b) => (a.numero ?? 999) - (b.numero ?? 999) || String(a.nom).localeCompare(String(b.nom));

  // monter(el, { E, img, joueurs, titulaires:Set, choix:{boite:{joueur_id, pas_joueur}}, couleur, enregistrer(boite, choix|null) })
  function monter(el, o) {
    const E = o.E, W = E.w || 1280, H = E.h || 720;
    const B = (E.boites || []).filter((b) => b.equipe === "nous").sort((a, b) => (a.x0 + a.x1) - (b.x0 + b.x1));
    const num = new Map(B.map((b, k) => [b.id, k + 1]));      // numéro affiché : de gauche à droite ; l'id du moteur est gardé
    const coul = (E.equipes && E.equipes.nous && E.equipes.nous.couleur) || o.couleur || "#e6df1e";
    const CH = {};                                              // boite -> "joueur_id" | PAS
    for (const [k, v] of Object.entries(o.choix || {})) CH[k] = v.pas_joueur ? PAS : v.joueur_id || "";
    const J = o.joueurs.slice().sort(parNumero);
    const tit = J.filter((j) => o.titulaires.has(j.id)), autres = J.filter((j) => !o.titulaires.has(j.id));
    let actif = B.length ? B[0].id : null;

    el.innerHTML = `<div class="eng">
        <div class="eng-img" id="engImg" style="aspect-ratio:${W}/${H}"><img src="${esc(o.img)}" alt="${T("Kick-off image", "Image d'engagement")}" draggable="false">
          ${B.map((b) => `<button type="button" class="eng-b" data-b="${b.id}" style="left:${(b.x0 / W) * 100}%;top:${(b.y0 / H) * 100}%;width:${((b.x1 - b.x0) / W) * 100}%;height:${((b.y1 - b.y0) / H) * 100}%;--c:${esc(coul)}"><span>${num.get(b.id)}</span></button>`).join("")}</div>
        <div class="eng-side">
          <div class="eng-zoom" id="engZoom"></div>
          <div class="eng-list" id="engList"></div>
          <p class="small muted" id="engCompte"></p>
          <p class="form-msg" id="engMsg" role="status"></p>
          <div id="engHors"></div>
        </div></div>`;
    const $ = (s) => el.querySelector(s);
    const dire = (t, k = "") => { const m = $("#engMsg"); m.textContent = t; m.className = "form-msg " + k; };
    const utilise = (jid, sauf) => Object.entries(CH).find(([b, v]) => v === jid && String(b) !== String(sauf));
    const options = (b) => {
      const v = CH[b.id] || "";
      const opt = (j) => { const u = utilise(j.id, b.id); return `<option value="${j.id}" ${v === j.id ? "selected" : ""} ${u ? "disabled" : ""}>${esc(nomJ(j))}${u ? ` — ${T("box", "boîte")} ${num.get(Number(u[0])) || u[0]}` : ""}</option>`; };
      return `<option value="">${T("Choose…", "Choisir…")}</option>
        ${tit.length ? `<optgroup label="${T("Starters", "Titulaires")}">${tit.map(opt).join("")}</optgroup>` : ""}
        ${autres.length ? `<optgroup label="${tit.length ? T("Rest of the squad", "Reste de l'effectif") : T("Squad", "Effectif")}">${autres.map(opt).join("")}</optgroup>` : ""}
        <option value="${PAS}" ${v === PAS ? "selected" : ""}>${T("Not a player (referee, sub, spectator…)", "Pas un joueur (arbitre, remplaçant, public…)")}</option>`;
    };
    const etiquette = (b) => { const v = CH[b.id]; if (!v) return ""; if (v === PAS) return "✕"; const j = J.find((x) => x.id === v); return j ? (j.numero != null ? "#" + j.numero : (j.nom || "").slice(0, 3)) : "?"; };
    function dessiner() {
      $("#engList").innerHTML = B.map((b) => `<label class="eng-row${b.id === actif ? " on" : ""}" data-b="${b.id}"><span class="eng-n" style="--c:${esc(coul)}">${num.get(b.id)}</span><select data-b="${b.id}">${options(b)}</select></label>`).join("");
      el.querySelectorAll(".eng-b").forEach((x) => {
        const b = B.find((y) => y.id === Number(x.dataset.b)), v = CH[b.id];
        x.classList.toggle("on", b.id === actif); x.classList.toggle("fait", !!v); x.classList.toggle("pas", v === PAS);
        x.querySelector("span").textContent = v ? `${num.get(b.id)} · ${etiquette(b)}` : num.get(b.id);
      });
      const n = B.filter((b) => CH[b.id]).length;
      $("#engCompte").textContent = T(`${n} / ${B.length} boxes named.`, `${n} / ${B.length} boîtes nommées.`);
      const places = new Set(Object.values(CH)), hors = tit.filter((j) => !places.has(j.id));
      $("#engHors").innerHTML = tit.length ? `<div class="callout info eng-hors"><p><b>${T("Starters without a box", "Titulaires sans boîte")} (${hors.length})</b> ${hors.length ? esc(hors.map(nomJ).join(", ")) + ". " : ""}${T("A player outside the image has no box: that's normal, Ciprio finds them later.", "Un joueur hors de l'image n'a pas de boîte : c'est normal, Ciprio le retrouve ensuite.")}</p></div>` : "";
      zoom();
    }
    // loupe : la boîte choisie, agrandie (joueurs lointains = quelques pixels)
    function zoom() {
      const b = B.find((x) => x.id === actif), z = $("#engZoom");
      if (!b) { z.hidden = true; return; }
      z.hidden = false;
      const bw = b.x1 - b.x0, bh = b.y1 - b.y0, cw = Math.max(bw * 3, bh * 1.6, 90), ch = cw * 0.75;     // cadre autour de la boîte
      const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, k = z.clientWidth / cw || 2;
      z.style.height = Math.round(ch * k) + "px";
      z.style.backgroundImage = `url("${o.img}")`;
      z.style.backgroundSize = `${W * k}px ${H * k}px`;
      z.style.backgroundPosition = `${-(cx - cw / 2) * k}px ${-(cy - ch / 2) * k}px`;
      z.innerHTML = `<i style="left:${(cw / 2 - bw / 2) * k}px;top:${(ch / 2 - bh / 2) * k}px;width:${bw * k}px;height:${bh * k}px;--c:${esc(coul)}"></i><span>${T("Box", "Boîte")} ${num.get(b.id)}</span>`;
    }
    const choisirBoite = (id, focus) => { actif = id; dessiner(); if (focus) { const s = el.querySelector(`select[data-b="${id}"]`); if (s) s.focus(); } };
    el.querySelectorAll(".eng-b").forEach((x) => x.addEventListener("click", () => choisirBoite(Number(x.dataset.b), true)));
    $("#engList").addEventListener("focusin", (e) => { const s = e.target.closest("select"); if (s && Number(s.dataset.b) !== actif) { actif = Number(s.dataset.b); el.querySelectorAll(".eng-row").forEach((r) => r.classList.toggle("on", Number(r.dataset.b) === actif)); el.querySelectorAll(".eng-b").forEach((r) => r.classList.toggle("on", Number(r.dataset.b) === actif)); zoom(); } });
    $("#engList").addEventListener("change", async (e) => {
      const s = e.target.closest("select"); if (!s) return;
      const id = Number(s.dataset.b), v = s.value, avant = CH[id] || "";
      if (v) CH[id] = v; else delete CH[id];
      // boîte suivante sans nom : on enchaîne comme au pointage du terrain
      const suivante = v ? B.find((b) => !CH[b.id] && b.id !== id) : null;
      actif = suivante ? suivante.id : id; dessiner();
      dire(T("Saving…", "Enregistrement…"));
      try { await o.enregistrer(id, v ? (v === PAS ? { joueur_id: null, pas_joueur: true } : { joueur_id: v, pas_joueur: false }) : null); dire(T("Saved ✓", "Enregistré ✓"), "ok"); }
      catch (x) { if (avant) CH[id] = avant; else delete CH[id]; dessiner(); dire(x.message || String(x), "err"); }
    });
    const auRedim = () => { if (!$("#engZoom")) window.removeEventListener("resize", auRedim); else zoom(); };   // écran quitté : on se retire
    window.addEventListener("resize", auRedim);
    dessiner();
    if (!B.length) $("#engList").innerHTML = `<p class="muted small">${T("No player of your team was found on this image.", "Aucun joueur de votre équipe n'a été trouvé sur cette image.")}</p>`;
  }
  window.CIPRIO_JOUEURS = { monter, nomJ };
})();
