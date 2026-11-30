"use client";
import { useEffect, useState } from "react";
import { auth, type Me } from "../lib/api";

// Haut du Profil : qui est connecté, ou invitation à créer un compte pour ne rien perdre.
export default function CompteCard() {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => { auth.me().then(setMe).catch(() => {}); }, []);
  if (!me) return null;

  if (!me.connecte) {
    return (
      <a href="/connexion" className="card onboarding-cta">
        <b>Crée ton compte</b>
        <span className="small">Pour retrouver tes swipes et ton suivi sur tous tes appareils</span>
      </a>
    );
  }
  return (
    <section className="card">
      <p className="small">Connecté avec <b>{me.email}</b></p>
      <button type="button" className="btn ghost block"
              onClick={() => { auth.logout(); window.location.href = "/"; }}>Se déconnecter</button>
    </section>
  );
}
