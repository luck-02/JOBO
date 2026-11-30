"use client";
import { useState } from "react";
import { auth } from "../../lib/api";

// Connexion sans mot de passe : on envoie un lien par e-mail. Le même lien crée le compte la première fois.
export default function Connexion() {
  const [email, setEmail] = useState("");
  const [etat, setEtat] = useState<"saisie" | "envoi" | "envoye">("saisie");
  const [lienDemo, setLienDemo] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    setEtat("envoi"); setError("");
    try {
      const r = await auth.sendLink(email);
      setLienDemo(r.lien_demo);
      setEtat("envoye");
    } catch (err) {
      setError((err as Error).message);
      setEtat("saisie");
    }
  }

  if (etat === "envoye") {
    return (
      <section className="card">
        <h1>Regarde ta boîte mail 📬</h1>
        <p className="muted">On t&apos;a envoyé un lien de connexion à <b>{email}</b>. Ouvre-le sur cet appareil :
          tes swipes et ton CV seront gardés.</p>
        {lienDemo && <a className="btn primary block" href={lienDemo}>Mode démo : ouvrir le lien</a>}
        <button className="btn ghost block" onClick={() => setEtat("saisie")}>Changer d&apos;adresse</button>
      </section>
    );
  }

  return (
    <form className="card" onSubmit={envoyer}>
      <h1>Connexion</h1>
      <p className="muted">Pas de mot de passe : entre ton e-mail, on t&apos;envoie un lien. Première fois ? Le compte se crée tout seul.</p>
      <input type="email" required autoComplete="email" placeholder="ton.email@exemple.fr" value={email}
             onChange={(e) => setEmail(e.target.value)} />
      {error && <p className="error small">{error}</p>}
      <button className="btn primary block" disabled={etat === "envoi"}>
        {etat === "envoi" ? "Envoi…" : "Recevoir mon lien"}
      </button>
      <p className="small muted">En continuant, tu acceptes nos <a href="/confidentialite">règles de confidentialité</a>.</p>
    </form>
  );
}
