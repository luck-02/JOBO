"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { auth } from "../../../lib/api";

// Page d'arrivée du lien magique : les jetons sont dans le fragment (#access_token=...), jamais envoyés au serveur web.
export default function Retour() {
  const router = useRouter();
  const [error, setError] = useState("");
  const fait = useRef(false);

  useEffect(() => {
    if (fait.current) return;
    fait.current = true;
    const p = new URLSearchParams(window.location.hash.slice(1));
    const access = p.get("access_token"), refresh = p.get("refresh_token") ?? "";
    history.replaceState(null, "", window.location.pathname);   // le jeton ne reste pas dans l'historique
    if (!access) { setError(p.get("error_description") ?? "Lien invalide ou expiré."); return; }
    auth.open(access, refresh, Number(p.get("expires_in") ?? 3600))
      .then(() => auth.me())
      .then((me) => router.replace(me.onboarded ? "/" : "/bienvenue"))
      .catch((e) => setError((e as Error).message));
  }, [router]);

  return (
    <section className="card">
      {error
        ? <><h1>Connexion impossible</h1><p className="error">{error}</p><a className="btn primary block" href="/connexion">Redemander un lien</a></>
        : <p className="muted">Connexion…</p>}
    </section>
  );
}
