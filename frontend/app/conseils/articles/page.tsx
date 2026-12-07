"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CATEGORIE_LABEL, guide, type ArticleResume } from "../../../lib/api";

export default function Articles() {
  const [cat, setCat] = useState("");
  const [arts, setArts] = useState<ArticleResume[] | null>(null);
  useEffect(() => { guide.articles(cat).then(setArts).catch(() => setArts([])); }, [cat]);
  return (
    <>
      <Link href="/conseils" className="btn ghost">← Accompagnement</Link>
      <h1>Conseils</h1>
      <div className="chips">
        {[["", "Tout"], ...Object.entries(CATEGORIE_LABEL)].map(([k, l]) => (
          <button key={k} className={`chip ${cat === k ? "on" : ""}`} onClick={() => setCat(k)}>{l}</button>
        ))}
      </div>
      {arts === null ? <p className="muted">Chargement…</p> : arts.map((a) => (
        <Link key={a.slug} href={`/conseils/articles/${a.slug}`} className="card">
          <div className="offer-title">{a.titre}</div>
          <span className="small muted">{a.resume}</span>
          <div className="meta"><span className="pill">{CATEGORIE_LABEL[a.categorie] ?? a.categorie}</span>{a.minutes} min</div>
        </Link>
      ))}
    </>
  );
}
