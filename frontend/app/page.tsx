"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import Icon from "../components/Icon";
import LinkImport from "../components/LinkImport";
import Motivation from "../components/Motivation";
import SwipeDeck from "../components/SwipeDeck";
import { api, CONTRAT_LABEL, type OfferSummary } from "../lib/api";

export default function Accueil() {
  return (
    <Suspense fallback={<p className="muted">Chargement…</p>}>
      <AccueilContenu />
    </Suspense>
  );
}

// Swipe sur mobile ET sur ordinateur ; la liste avec recherche reste à un clic (bouton Liste).
function AccueilContenu() {
  const params = useSearchParams();
  const router = useRouter();
  const vue = params.get("vue") === "liste" ? "liste" : "swipe";
  const ajouter = params.get("ajouter") === "1";
  const ajoutRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (ajouter && ajoutRef.current) { ajoutRef.current.open = true; ajoutRef.current.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
  }, [ajouter, vue]);

  return (
    <>
      <div className={`home-head mode-${vue}`}>
        <div>
          <h1 className="hero">Ton prochain job est dans la pile.</h1>
          <p className="muted">Droite pour postuler, gauche pour passer. On s&apos;occupe du CV et de la lettre.</p>
        </div>
        <div className="seg" role="group" aria-label="Affichage des offres">
          <button className={vue === "swipe" ? "on" : ""} aria-pressed={vue === "swipe"} onClick={() => router.replace("/")}>
            <Icon name="cartes" size={18} />Swipe</button>
          <button className={vue === "liste" ? "on" : ""} aria-pressed={vue === "liste"} onClick={() => router.replace("/?vue=liste")}>
            <Icon name="liste" size={18} />Liste</button>
        </div>
      </div>
      {vue === "liste" && <Motivation />}
      <div className="home-grid">
        <section className="home-main">{vue === "swipe" ? <SwipeDeck /> : <Liste />}</section>
        <aside className="home-side">
          <details className="add-offer card" ref={ajoutRef}>
            <summary><Icon name="lien" size={18} />Une offre trouvée ailleurs ? Colle le lien</summary>
            <LinkImport />
          </details>
          <Link href="/conseils" className="card pourmoi-cta">
            <b>Pour moi</b>
            <span className="small muted">Stories du jour, quiz, aides, raccourcis</span>
          </Link>
        </aside>
      </div>
    </>
  );
}

function Liste() {
  const [q, setQ] = useState("");
  const [lieu, setLieu] = useState("");
  const [contrat, setContrat] = useState("alternance");
  const [offers, setOffers] = useState<OfferSummary[] | null>(null);
  const [error, setError] = useState("");
  const [onboarded, setOnboarded] = useState(true);

  async function search(e?: React.FormEvent) {
    e?.preventDefault();
    setError("");
    try {
      setOffers(await api.search(q, lieu, contrat));
    } catch (err) {
      setError((err as Error).message);
      setOffers([]);
    }
  }

  useEffect(() => { api.profile().then((p) => setOnboarded(!!p.onboarded)).catch(() => {}); }, []);
  useEffect(() => { search(); }, [contrat]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      {!onboarded && (
        <Link href="/bienvenue" className="card onboarding-cta">
          <b>Crée ton profil en 3 minutes</b>
          <span className="small">Importe ton CV de base : ensuite, un lien d&apos;offre suffit.</span>
        </Link>
      )}
      <form className="card search" onSubmit={search}>
        <input placeholder="Poste, mot-clé (ex. commercial)" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="row">
          <input placeholder="Département (44)" inputMode="numeric" maxLength={3} value={lieu}
                 onChange={(e) => setLieu(e.target.value)} />
          <select value={contrat} onChange={(e) => setContrat(e.target.value)} aria-label="Type de contrat">
            <option value="alternance">Alternance</option>
            <option value="stage">Stage</option>
            <option value="cdi">CDI</option>
            <option value="cdd">CDD</option>
            <option value="tous">Tous</option>
          </select>
        </div>
        <button className="btn primary">Rechercher</button>
      </form>

      {error && <p className="error">{error}</p>}
      {offers === null && <p className="muted">Chargement…</p>}
      {offers?.length === 0 && !error && <p className="muted">Aucune offre trouvée.</p>}

      <ul className="list">
        {offers?.map((o) => (
          <li key={o.id}>
            <Link href={`/offres/${encodeURIComponent(o.id)}`} className="card offer">
              <div className="offer-title">{o.intitule}</div>
              <div className="muted">{o.entreprise}</div>
              <div className="meta">
                <span className="pill">{CONTRAT_LABEL[o.contrat] ?? o.contrat}</span>
                <span>{o.lieu}</span>
                {o.date_publication && <span>{new Date(o.date_publication).toLocaleDateString("fr-FR")}</span>}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
