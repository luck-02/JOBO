"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { guide, type EtapeParcours } from "../lib/api";

/** Accompagnement pas à pas : les étapes se cochent seules à partir de ce que tu fais dans l'appli. */
export default function Parcours() {
  const [etapes, setEtapes] = useState<EtapeParcours[] | null>(null);
  useEffect(() => { guide.parcours().then((r) => setEtapes(r.etapes)).catch(() => setEtapes([])); }, []);
  if (!etapes?.length) return null;
  const faites = etapes.filter((e) => e.faite).length;
  const prochaine = etapes.find((e) => !e.faite);
  return (
    <section className="card">
      <div className="score-head"><b>Mon parcours</b><span>{faites}/{etapes.length}</span></div>
      <div className="bar"><div style={{ width: `${(100 * faites) / etapes.length}%`, background: "var(--primary)" }} /></div>
      {prochaine && (
        <Link href={prochaine.lien} className="next-step">
          <span className="small muted">Prochaine étape</span>
          <b>{prochaine.titre} →</b>
          <span className="small">{prochaine.detail}</span>
        </Link>
      )}
      <ol className="parcours">
        {etapes.map((e) => (
          <li key={e.id} className={e.faite ? "fait" : ""}>
            <Link href={e.lien}>{e.faite ? "✓" : "○"} {e.titre}</Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
