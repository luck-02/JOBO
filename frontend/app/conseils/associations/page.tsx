"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, guide, type Association } from "../../../lib/api";

const BESOINS: [string, string][] = [
  ["", "Tout"], ["mentorat", "Un mentor"], ["alternance", "Alternance"], ["stage", "Stage"],
  ["cdi", "CDI"], ["cdd", "CDD"], ["orientation", "M'orienter"], ["engagement", "S'engager"],
];

export default function Associations() {
  const [besoin, setBesoin] = useState("");
  const [ville, setVille] = useState("");
  const [villes, setVilles] = useState<string[]>([]);
  const [as, setAs] = useState<Association[] | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("besoin")) setBesoin(q.get("besoin")!);
    guide.villes().then(async (vs) => {
      setVilles(vs);
      const demandee = q.get("ville");
      if (demandee) return setVille(demandee);
      // Ville du profil si on a des structures locales pour elle
      const p = await api.profile().catch(() => null);
      const v = vs.find((x) => x.toLowerCase() === (p?.ville ?? "").trim().toLowerCase());
      if (v) setVille(v);
    }).catch(() => {});
  }, []);
  useEffect(() => { guide.associations(besoin, ville).then(setAs).catch(() => setAs([])); }, [besoin, ville]);
  return (
    <>
      <Link href="/conseils" className="btn ghost">← Accompagnement</Link>
      <h1>Associations et mentorat</h1>
      <p className="small muted">Des structures gratuites qui aident à trouver un stage, une alternance ou un emploi.</p>
      {villes.length > 0 && (
        <div className="chips" aria-label="Ville">
          {["", ...villes].map((v) => (
            <button key={v} className={`chip ${ville === v ? "on" : ""}`} onClick={() => setVille(v)}>
              {v ? `📍 ${v}` : "Partout en France"}
            </button>
          ))}
        </div>
      )}
      <div className="chips">
        {BESOINS.map(([k, l]) => (
          <button key={k} className={`chip ${besoin === k ? "on" : ""}`} onClick={() => setBesoin(k)}>{l}</button>
        ))}
      </div>
      {besoin === "mentorat" && (
        <section className="card onboarding-cta">
          <b>C&apos;est quoi, un mentor ?</b>
          <span className="small">
            Un ou une pro bénévole qui te conseille quelques heures par mois : relire ton CV, préparer un entretien,
            t&apos;ouvrir son réseau. Ces associations font la mise en relation gratuitement.
          </span>
        </section>
      )}
      {as === null ? <p className="muted">Chargement…</p> : as.map((a) => (
        <a key={a.nom} href={a.url} target="_blank" rel="noreferrer" className="card">
          <div className="offer-title">{a.nom} ↗</div>
          <span className="small">{a.aide}</span>
          {a.adresse && <span className="small muted" style={{ display: "block" }}>📍 {a.adresse}</span>}
          <div className="meta">
            {a.ville && <span className="pill">{a.ville}</span>}
            <span>{a.public}</span>
            {a.mentorat && <span className="pill">Mentorat</span>}
            {a.gratuit && <span className="pill">Gratuit</span>}
          </div>
        </a>
      ))}
    </>
  );
}
