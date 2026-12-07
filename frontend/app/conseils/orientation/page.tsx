"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { guide, type ProfilOrientation, type QuestionOrientation, type ResultatOrientation } from "../../../lib/api";

const COULEUR: Record<string, string> = {
  concret: "#ea580c", curieux: "#0891b2", creatif: "#c026d3", social: "#16a34a", leader: "#dc2626", organise: "#4f46e5",
};
const CHOIX = [
  { v: 0, emoji: "🙅", label: "Pas moi" },
  { v: 1, emoji: "🤔", label: "Un peu" },
  { v: 2, emoji: "😍", label: "Tout moi" },
];

export default function Orientation() {
  const [qs, setQs] = useState<QuestionOrientation[]>([]);
  const [profils, setProfils] = useState<ProfilOrientation[]>([]);
  const [rep, setRep] = useState<Record<string, number>>({});
  const [i, setI] = useState(0);
  const [res, setRes] = useState<ResultatOrientation | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    guide.questions().then((d) => { setQs(d.questions); setProfils(d.profils); }).catch((e) => setErr(e.message));
  }, []);

  async function choisir(v: number) {
    const next = { ...rep, [qs[i].id]: v };
    setRep(next);
    if (i + 1 < qs.length) setI(i + 1);
    else {
      try { setRes(await guide.resultat(next)); } catch (e) { setErr((e as Error).message); }
    }
  }

  function recommencer() { setRep({}); setI(0); setRes(null); }

  if (err) return <p className="error">{err}</p>;
  if (!qs.length) return <p className="muted">Chargement…</p>;

  if (res) {
    const parCode = Object.fromEntries(profils.map((p) => [p.code, p]));
    const tries = [...profils].sort((a, b) => res.scores[b.code] - res.scores[a.code]);
    return (
      <>
        <Link href="/conseils" className="btn ghost">← Accompagnement</Link>
        <section className="card">
          <h1>Ton profil</h1>
          {res.dominants.length ? (
            <div className="dominants">
              {res.dominants.map((c) => (
                <div key={c} className="dominant" style={{ borderColor: COULEUR[c] }}>
                  <b style={{ color: COULEUR[c] }}>{parCode[c]?.label}</b>
                  <span className="small">{parCode[c]?.description}</span>
                </div>
              ))}
            </div>
          ) : <p className="muted">Tu as répondu « pas moi » partout : refais le quiz en pensant à ce qui te plaît un peu.</p>}
          <div className="profil-bars">
            {tries.map((p) => (
              <div key={p.code} className="profil-bar">
                <span>{p.label}</span>
                <div className="bar"><div style={{ width: `${res.scores[p.code]}%`, background: COULEUR[p.code] }} /></div>
                <span className="small">{res.scores[p.code]}%</span>
              </div>
            ))}
          </div>
          <p className="small muted">Ce quiz donne des pistes, pas une vérité. Parle-en avec un conseiller ou un mentor.</p>
        </section>
        {res.metiers.length > 0 && <h2 className="section-title">Des métiers à explorer</h2>}
        {res.metiers.map((m) => (
          <Link key={m.slug} href={`/conseils/metiers#${m.slug}`} className="card">
            <div className="offer-title">{m.titre}</div>
            <span className="small muted">{m.resume}</span>
            <div className="meta">
              {m.profils.map((c) => <span key={c} className="pill" style={{ color: COULEUR[c] }}>{parCode[c]?.label}</span>)}
              {m.alternance && <span>Accessible en alternance</span>}
            </div>
          </Link>
        ))}
        <div className="actions">
          <button className="btn" onClick={recommencer}>Refaire le quiz</button>
          <Link href="/conseils/formations" className="btn">Voir les formations</Link>
        </div>
      </>
    );
  }

  const q = qs[i];
  return (
    <>
      <Link href="/conseils" className="btn ghost">← Accompagnement</Link>
      <div className="score-head"><span>Qu&apos;est-ce qui te ressemble ?</span><span>{i + 1}/{qs.length}</span></div>
      <div className="bar"><div style={{ width: `${(100 * i) / qs.length}%`, background: "var(--primary)" }} /></div>
      <section className="card quiz-card" key={q.id}>
        <div className="quiz-emoji" aria-hidden>{q.emoji}</div>
        <p className="quiz-q">{q.texte}</p>
      </section>
      <div className="quiz-choices">
        {CHOIX.map((c) => (
          <button key={c.v} className="btn quiz-choice" onClick={() => choisir(c.v)}>
            <span aria-hidden>{c.emoji}</span>{c.label}
          </button>
        ))}
      </div>
      {i > 0 && <button className="btn ghost" onClick={() => setI(i - 1)}>← Question précédente</button>}
    </>
  );
}
