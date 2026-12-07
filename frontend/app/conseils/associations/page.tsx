"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { guide, type Association } from "../../../lib/api";

const BESOINS: [string, string][] = [
  ["", "Tout"], ["mentorat", "Un mentor"], ["alternance", "Alternance"], ["stage", "Stage"],
  ["cdi", "CDI"], ["cdd", "CDD"], ["orientation", "M'orienter"],
];

export default function Associations() {
  const [besoin, setBesoin] = useState("");
  const [as, setAs] = useState<Association[] | null>(null);
  useEffect(() => {
    const b = new URLSearchParams(window.location.search).get("besoin");
    if (b) setBesoin(b);
  }, []);
  useEffect(() => { guide.associations(besoin).then(setAs).catch(() => setAs([])); }, [besoin]);
  return (
    <>
      <Link href="/conseils" className="btn ghost">← Accompagnement</Link>
      <h1>Associations et mentorat</h1>
      <p className="small muted">Des structures gratuites qui aident à trouver un stage, une alternance ou un emploi.</p>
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
          <div className="meta">
            <span>{a.public}</span>
            {a.mentorat && <span className="pill">Mentorat</span>}
            {a.gratuit && <span className="pill">Gratuit</span>}
          </div>
        </a>
      ))}
    </>
  );
}
