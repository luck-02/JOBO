"use client";
import { useEffect, useRef, useState } from "react";
import type { Question } from "../lib/api";
import { noterActivite } from "../lib/habitudes";
import QuestionBox, { toText, VIDE, type Choice } from "./QuestionBox";

// Les questions pour adapter le CV, en mini-jeu : une carte à la fois, barre de progression,
// un tap suffit (passage automatique), petits encouragements et un écran de fin.
// Rien n'est inventé : les questions et les choix viennent du serveur (domain/questions.py).

const CATEGORIES: Record<string, { label: string; emoji: string }> = {
  attrait: { label: "Motivation", emoji: "💜" },
  situation: { label: "Expérience", emoji: "🎬" },
  chiffre: { label: "Résultat", emoji: "📈" },
  priorite: { label: "Ton atout", emoji: "🏆" },
  projet: { label: "Projet", emoji: "🛠️" },
  qualite: { label: "Qualité", emoji: "✨" },
  dispo: { label: "Dispo", emoji: "📅" },
  eviter: { label: "À éviter", emoji: "🙈" },
  ton: { label: "Style", emoji: "🎨" },
};
const categorie = (id: string) => CATEGORIES[id] ?? { label: "Compétence", emoji: "🎯" };

const BRAVO = ["Bien vu !", "Noté.", "Ça marche.", "Top, ça va servir.", "Parfait.", "Et une de plus !"];

function reduit(): boolean {
  if (typeof window === "undefined") return false;
  const d = document.documentElement.dataset.animations;
  return d === "reduites" || matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function QuizCV({ questions, choix, onAnswer, gain = null, onFini, fin }: {
  questions: Question[];
  choix: Record<string, Choice>;
  onAnswer: (qid: string, v: Choice) => void;
  gain?: number | null;            // points d'adéquation gagnés grâce aux réponses (calculés sans IA)
  onFini?: () => void;             // bouton principal de l'écran de fin
  fin?: string;                    // libellé de ce bouton
}) {
  const [etape, setEtape] = useState(0);
  const [bravo, setBravo] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const zone = useRef<HTMLDivElement>(null);
  const total = questions.length;
  const fini = etape >= total;
  const repondues = questions.filter((q) => toText(choix[q.id])).length;
  const q = questions[etape];

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function aller(i: number) {
    if (timer.current) clearTimeout(timer.current);
    setEtape(Math.max(0, Math.min(total, i)));
    zone.current?.focus({ preventScroll: true });
  }
  function suivante(applaudir: boolean) {
    if (applaudir) setBravo(BRAVO[Math.floor(Math.random() * BRAVO.length)]);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { setBravo(""); aller(etape + 1); }, reduit() ? 150 : 550);
  }

  // Clavier : 1-9 pour choisir, Entrée pour valider, ← → pour naviguer (hors champ de texte)
  function onKey(e: React.KeyboardEvent) {
    if ((e.target as HTMLElement).tagName === "TEXTAREA" || !q) return;
    const n = Number(e.key);
    if (n >= 1 && n <= q.options.length) {
      e.preventDefault();
      (zone.current?.querySelectorAll<HTMLButtonElement>(".opt")[n - 1])?.click();
    } else if (e.key === "Enter" || e.key === "ArrowRight") { e.preventDefault(); suivante(!!toText(choix[q.id])); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); aller(etape - 1); }
  }

  if (!total) return null;
  const pct = Math.round((100 * Math.min(etape, total)) / total);

  return (
    <div className="quiz" ref={zone} tabIndex={-1} onKeyDown={onKey}>
      <div className="quiz-top">
        <div className="quiz-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.min(etape, total)}
             aria-label="Progression des questions">
          {questions.map((x, i) => (
            <button key={x.id} type="button" onClick={() => aller(i)} aria-label={`Question ${i + 1}${toText(choix[x.id]) ? ", répondue" : ""}`}
                    className={`seg-q${i === etape ? " cur" : ""}${toText(choix[x.id]) ? " done" : ""}`} />
          ))}
        </div>
        <span className="quiz-count">{fini ? `${repondues}/${total}` : `${etape + 1}/${total}`}</span>
      </div>

      {!fini && q && (
        <div className="quiz-card" key={q.id}>
          <div className="quiz-card-top">
            <div className="quiz-cat"><span aria-hidden="true">{categorie(q.id).emoji}</span>{categorie(q.id).label}</div>
            <span className={`quiz-bravo${bravo ? " on" : ""}`} role="status" aria-live="polite">{bravo}</span>
          </div>
          <QuestionBox q={q} num={etape + 1} total={total} value={choix[q.id] ?? VIDE} sansEntete
                       onChange={(v) => { onAnswer(q.id, v); noterActivite(); }} onPicked={() => suivante(true)} />
          <div className="quiz-nav">
            <button type="button" className="btn ghost small" disabled={etape === 0} onClick={() => aller(etape - 1)}>← Retour</button>
            {toText(choix[q.id])
              ? <button type="button" className="btn primary small" onClick={() => suivante(true)}>
                  {etape === total - 1 ? "Terminer" : "Suivante →"}</button>
              : <button type="button" className="btn small" onClick={() => suivante(false)}>Passer</button>}
          </div>
          <p className="quiz-astuce small muted">Un tap suffit. Rien n&apos;est obligatoire, et l&apos;IA n&apos;invente rien : elle
            utilise seulement ce que tu dis.</p>
        </div>
      )}

      {fini && (
        <div className="quiz-card quiz-fin" role="status">
          <div className="quiz-medaille" aria-hidden="true">{repondues >= total * 0.7 ? "🏆" : repondues ? "⭐" : "🙂"}</div>
          <h3>{repondues === total ? "Sans-faute !" : repondues ? `${repondues} réponse${repondues > 1 ? "s" : ""}, bien joué.` : "Tu as tout passé."}</h3>
          <p className="muted">
            {repondues
              ? "Ton CV et ta lettre vont mettre en avant ce que tu viens de dire."
              : "Pas grave : on part de ton profil. Plus tu réponds, plus le CV colle à l'offre."}
          </p>
          {gain !== null && gain > 0 && (
            <p className="quiz-gain">+{gain.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}/10 d&apos;adéquation</p>
          )}
          <div className="actions">
            {onFini && <button type="button" className="btn primary" onClick={onFini}>{fin ?? "Continuer"}</button>}
            <button type="button" className="btn" onClick={() => aller(0)}>Revoir mes réponses</button>
          </div>
        </div>
      )}
    </div>
  );
}
