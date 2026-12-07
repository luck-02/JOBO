"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { guide, type Filiere } from "../../../lib/api";

export default function Formations() {
  const [fs, setFs] = useState<Filiere[] | null>(null);
  useEffect(() => { guide.filieres().then(setFs).catch(() => setFs([])); }, []);
  return (
    <>
      <Link href="/conseils" className="btn ghost">← Accompagnement</Link>
      <h1>Écoles et formations</h1>
      <p className="small muted">
        Les grands types de diplômes, du plus court au plus long. Pour chercher une école précise :{" "}
        <a href="https://www.onisep.fr" target="_blank" rel="noreferrer">ONISEP</a>,{" "}
        <a href="https://www.parcoursup.gouv.fr" target="_blank" rel="noreferrer">Parcoursup</a>,{" "}
        <a href="https://labonnealternance.apprentissage.beta.gouv.fr" target="_blank" rel="noreferrer">La bonne alternance</a> (formations en alternance).
      </p>
      {fs === null ? <p className="muted">Chargement…</p> : (
        <ol className="timeline">
          {fs.map((f) => (
            <li key={f.slug} className="card">
              <div className="cand-head">
                <b>{f.nom}</b><span className="pill">{f.niveau}</span>
              </div>
              <p className="small">{f.resume}</p>
              <dl className="fiche small">
                <dt>Durée</dt><dd>{f.duree}</dd>
                <dt>Accès</dt><dd>{f.acces}</dd>
                <dt>Alternance</dt><dd>{f.alternance ? "Oui, possible" : "Rarement"}</dd>
              </dl>
              <a href={f.lien} target="_blank" rel="noreferrer" className="small">En savoir plus</a>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
