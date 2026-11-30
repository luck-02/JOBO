"use client";
import { useEffect, useState } from "react";
import { auth, type Me } from "../lib/api";

// Haut du Profil : qui est connecté, export et suppression des données (RGPD).
export default function CompteCard() {
  const [me, setMe] = useState<Me | null>(null);
  const [confirmer, setConfirmer] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => { auth.me().then(setMe).catch(() => {}); }, []);
  if (!me) return null;

  async function exporter() {
    try {
      const data = await auth.exportData();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: "mes-donnees.json" });
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) { setMsg((e as Error).message); }
  }

  async function supprimer() {
    try { await auth.deleteAccount(); window.location.href = "/"; }
    catch (e) { setMsg((e as Error).message); }
  }

  const rgpd = (
    <>
      <button type="button" className="btn ghost block" onClick={exporter}>Exporter mes données</button>
      {confirmer ? (
        <>
          <p className="small error">Tout sera effacé : profil, CV, swipes, suivi et fichiers. C&apos;est définitif.</p>
          <button type="button" className="btn block danger" onClick={supprimer}>Oui, tout supprimer</button>
          <button type="button" className="btn ghost block" onClick={() => setConfirmer(false)}>Annuler</button>
        </>
      ) : (
        <button type="button" className="btn ghost block" onClick={() => setConfirmer(true)}>
          {me.connecte ? "Supprimer mon compte" : "Supprimer mes données"}
        </button>
      )}
      {msg && <p className="small error">{msg}</p>}
      <p className="small muted center"><a href="/confidentialite">Confidentialité</a> · <a href="/mentions-legales">Mentions légales</a></p>
    </>
  );

  if (!me.connecte) {
    return (
      <>
        <a href="/connexion" className="card onboarding-cta">
          <b>Crée ton compte</b>
          <span className="small">Pour retrouver tes swipes et ton suivi sur tous tes appareils</span>
        </a>
        <details className="card"><summary className="small">Mes données</summary>{rgpd}</details>
      </>
    );
  }
  return (
    <section className="card">
      <p className="small">Connecté avec <b>{me.email}</b></p>
      <button type="button" className="btn ghost block"
              onClick={() => { auth.logout(); window.location.href = "/"; }}>Se déconnecter</button>
      <details><summary className="small">Mes données</summary>{rgpd}</details>
    </section>
  );
}
