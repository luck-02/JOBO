"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { guide } from "../lib/api";
import { aujourdhui, basculerGarde, gardes, noterActivite, type Garde } from "../lib/habitudes";

// Fil vertical « À découvrir » : une carte par écran, on glisse vers le haut. Volontairement FINI (8 cartes par jour)
// avec une carte de fin : pas de défilement infini. « Garder » range la carte dans « Gardés ».
type Item = Garde & { texte: string; meta: string; emoji: string };
const PAR_JOUR = 8;

function melange<T>(xs: T[], graine: number): T[] {
  const a = [...xs]; let s = graine;
  for (let i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor((s / 233280) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export default function Fil() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [gardesIds, setGardesIds] = useState<string[]>([]);

  useEffect(() => {
    setGardesIds(gardes().map((g) => g.id));
    Promise.allSettled([guide.articles(), guide.metiers(), guide.aides()]).then(([a, m, ai]) => {
      const tout: Item[] = [
        ...(a.status === "fulfilled" ? a.value.map((x) => ({ id: `a-${x.slug}`, type: "Astuce", titre: x.titre, texte: x.resume,
          lien: `/conseils/articles/${x.slug}`, meta: `${x.minutes} min de lecture`, emoji: "💡" })) : []),
        ...(m.status === "fulfilled" ? m.value.map((x) => ({ id: `m-${x.slug}`, type: "Métier", titre: x.titre, texte: x.resume,
          lien: "/conseils/metiers", meta: x.alternance ? "Possible en alternance" : x.domaine, emoji: "🧰" })) : []),
        ...(ai.status === "fulfilled" ? ai.value.map((x) => ({ id: `h-${x.nom}`, type: "Aide", titre: x.nom, texte: x.ce_que_ca_apporte,
          lien: "/conseils/aides", meta: x.pour_qui, emoji: "🎟️" })) : []),
      ];
      setItems(melange(tout, Number(aujourdhui().replace(/-/g, ""))).slice(0, PAR_JOUR));
    });
  }, []);

  function garder(it: Item) {
    basculerGarde({ id: it.id, titre: it.titre, lien: it.lien, type: it.type });
    setGardesIds(gardes().map((g) => g.id));
    noterActivite();
  }

  if (!items?.length) return null;
  return (
    <section aria-label="À découvrir">
      <div className="fil" tabIndex={0} aria-label="Fil à découvrir, fais défiler vers le bas">
        {items.map((it, i) => {
          const garde = gardesIds.includes(it.id);
          return (
            <article key={it.id} className="fil-carte" onDoubleClick={() => !garde && garder(it)}>
              <div className="fil-haut"><span className="pill">{it.emoji} {it.type}</span><span className="small muted">{i + 1}/{items.length}</span></div>
              <h3>{it.titre}</h3>
              <p>{it.texte}</p>
              <span className="small muted">{it.meta}</span>
              <div className="fil-actions">
                <Link href={it.lien} className="btn primary small">Voir</Link>
                <button className={`btn small${garde ? " garde" : ""}`} aria-pressed={garde} onClick={() => garder(it)}>
                  {garde ? "★ Gardé" : "☆ Garder"}</button>
              </div>
              {i === 0 && <span className="fil-astuce small muted" aria-hidden="true">↓ Glisse pour la suite</span>}
            </article>
          );
        })}
        <article className="fil-carte fil-fin">
          <span className="fil-fin-emoji" aria-hidden="true">👋</span>
          <h3>C&apos;est tout pour aujourd&apos;hui</h3>
          <p>De nouvelles cartes demain. En attendant, une candidature vaut mieux que dix vidéos.</p>
          <Link href="/" className="btn primary small">Voir les offres</Link>
        </article>
      </div>
    </section>
  );
}
