"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { guide, type Aide, type ArticleResume, type Metier } from "../lib/api";
import { duJour, marquerVue, noterActivite, storiesVues } from "../lib/habitudes";

// Stories du jour : 4 bulles, renouvelées chaque jour. Pas de défilement automatique (tu avances quand tu veux),
// pas de compteur de vues, et tout reste accessible ensuite dans les rubriques.
type Story = { id: string; bulle: string; emoji: string; titre: string; texte: string; lien: string; action: string; teinte: string };

export default function Stories() {
  const [stories, setStories] = useState<Story[]>([]);
  const [vues, setVues] = useState<string[]>([]);
  const [ouverte, setOuverte] = useState<number | null>(null);

  useEffect(() => {
    setVues(storiesVues());
    Promise.allSettled([guide.articles(), guide.metiers(), guide.aides()]).then(([a, m, ai]) => {
      const art = a.status === "fulfilled" ? duJour<ArticleResume>(a.value) : undefined;
      const met = m.status === "fulfilled" ? duJour<Metier>(m.value, 3) : undefined;
      const aide = ai.status === "fulfilled" ? duJour<Aide>(ai.value, 7) : undefined;
      const s: Story[] = [];
      if (art) s.push({ id: `a-${art.slug}`, bulle: "Astuce", emoji: "💡", titre: art.titre, texte: art.resume,
        lien: `/conseils/articles/${art.slug}`, action: `Lire (${art.minutes} min)`, teinte: "jaune" });
      if (met) s.push({ id: `m-${met.slug}`, bulle: "Métier", emoji: "🧰", titre: met.titre, texte: met.resume,
        lien: "/conseils/metiers", action: "Voir la fiche", teinte: "violet" });
      if (aide) s.push({ id: `h-${aide.nom}`, bulle: "Aide", emoji: "🎟️", titre: aide.nom, texte: aide.ce_que_ca_apporte,
        lien: "/conseils/aides", action: "Voir les aides", teinte: "vert" });
      s.push({ id: "quiz", bulle: "Quiz", emoji: "🧭", titre: "Que faire plus tard ?",
        texte: "Réponds à quelques questions en images et découvre des métiers qui te ressemblent.",
        lien: "/conseils/orientation", action: "Faire le quiz", teinte: "corail" });
      setStories(s);
    });
  }, []);

  const ouvrir = useCallback((i: number) => {
    setOuverte(i);
    const s = stories[i];
    if (s) { marquerVue(s.id); setVues(storiesVues()); noterActivite(); }
  }, [stories]);
  const fermer = () => setOuverte(null);
  const aller = (i: number) => (i < 0 || i >= stories.length ? fermer() : ouvrir(i));

  useEffect(() => {
    if (ouverte === null) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") fermer();
      else if (e.key === "ArrowRight") aller(ouverte + 1);
      else if (e.key === "ArrowLeft") aller(ouverte - 1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  if (!stories.length) return null;
  const s = ouverte !== null ? stories[ouverte] : null;
  return (
    <>
      <div className="stories" role="list" aria-label="Stories du jour">
        {stories.map((x, i) => (
          <button key={x.id} role="listitem" className={`story-bulle t-${x.teinte}${vues.includes(x.id) ? " vue" : ""}`}
                  onClick={() => ouvrir(i)} aria-label={`${x.bulle} : ${x.titre}${vues.includes(x.id) ? " (vue)" : ""}`}>
            <span className="story-rond" aria-hidden="true">{x.emoji}</span>
            <span className="story-nom">{x.bulle}</span>
          </button>
        ))}
      </div>

      {s && ouverte !== null && (
        <div className="story-fond" role="dialog" aria-modal="true" aria-label={`Story ${ouverte + 1} sur ${stories.length}`}>
          <div className={`story t-${s.teinte}`}>
            <div className="story-barres" aria-hidden="true">
              {stories.map((x, i) => <span key={x.id} className={i <= ouverte ? "pleine" : ""} />)}
            </div>
            <button className="story-fermer" onClick={fermer} aria-label="Fermer">✕</button>
            <button className="story-zone gauche" onClick={() => aller(ouverte - 1)} aria-label="Story précédente" />
            <button className="story-zone droite" onClick={() => aller(ouverte + 1)} aria-label="Story suivante" />
            <div className="story-contenu">
              <span className="story-emoji" aria-hidden="true">{s.emoji}</span>
              <span className="story-type">{s.bulle} du jour</span>
              <h2>{s.titre}</h2>
              <p>{s.texte}</p>
              <Link href={s.lien} className="btn primary" onClick={fermer}>{s.action}</Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
