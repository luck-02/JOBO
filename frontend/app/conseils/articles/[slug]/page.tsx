"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { guide, type Article } from "../../../../lib/api";

export default function ArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const [a, setA] = useState<Article | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { guide.article(slug).then(setA).catch((e) => setErr(e.message)); }, [slug]);
  if (!a) return <p className="muted">{err || "Chargement…"}</p>;
  return (
    <>
      <Link href="/conseils/articles" className="btn ghost">← Conseils</Link>
      <article className="card">
        <h1>{a.titre}</h1>
        <p className="muted">{a.resume}</p>
        {a.sections.map((s) => (
          <div key={s.titre}>
            <h3>{s.titre}</h3>
            <ul className="points">{s.points.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        ))}
      </article>
    </>
  );
}
