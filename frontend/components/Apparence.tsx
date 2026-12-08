"use client";
import { useEffect, useState } from "react";
import { AMBIANCES_LIBRES, DEFAUT, enregistrer, lire, type Apparence as A } from "../lib/apparence";

type Choix<K extends keyof A> = { valeur: A[K]; label: string; aide?: string };

const AMBIANCES: { valeur: A["ambiance"]; label: string; texte: string; couleur: A["couleur"]; fond: string; accent: string }[] = [
  { valeur: "pop", label: "Pop", texte: "Violet, jaune, gros contours", couleur: "violet", fond: "#F1EDFF", accent: "#5B2EE0" },
  { valeur: "neon", label: "Néon", texte: "Noir et vert fluo, esprit street", couleur: "violet", fond: "#0E0E11", accent: "#C6FF3D" },
  { valeur: "calme", label: "Calme", texte: "Clair, doux, rassurant", couleur: "vert", fond: "#F6F8F7", accent: "#0A7552" },
  { valeur: "soleil", label: "Soleil", texte: "Orange et rose, chaleureux", couleur: "orange", fond: "#FFF1E6", accent: "#C8341B" },
  { valeur: "nuit", label: "Nuit", texte: "Bleu nuit et cyan, pour le soir", couleur: "bleu", fond: "#0A1630", accent: "#38D6FF" },
  { valeur: "carnet", label: "Carnet", texte: "Papier, stylo bleu, surligneur", couleur: "bleu", fond: "#FBF7EE", accent: "#2445A8" },
  { valeur: "bonbon", label: "Bonbon", texte: "Pastels et formes rondes", couleur: "rose", fond: "#FFF0F7", accent: "#B5179E" },
];

const COULEURS: { valeur: A["couleur"]; label: string; hex: string }[] = [
  { valeur: "violet", label: "Violet", hex: "#5B2EE0" },
  { valeur: "rose", label: "Rose", hex: "#C21D66" },
  { valeur: "vert", label: "Vert", hex: "#0A7552" },
  { valeur: "bleu", label: "Bleu", hex: "#1D56C9" },
  { valeur: "orange", label: "Orange", hex: "#B93C0B" },
];

function Groupe<K extends keyof A>({ cle, titre, aide, choix, a, set }: {
  cle: K; titre: string; aide?: string; choix: Choix<K>[]; a: A; set: (k: K, v: A[K]) => void;
}) {
  return (
    <fieldset className="reglage">
      <legend>{titre}</legend>
      {aide && <p className="small muted">{aide}</p>}
      <div className="reglage-choix">
        {choix.map((c) => (
          <label key={String(c.valeur)} className={`choix ${a[cle] === c.valeur ? "on" : ""}`}>
            <input type="radio" name={String(cle)} checked={a[cle] === c.valeur} onChange={() => set(cle, c.valeur)} />
            <span>{c.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function Apparence() {
  const [a, setA] = useState<A | null>(null);
  useEffect(() => { setA(lire()); }, []);
  // Suit le thème du téléphone en direct quand « Auto » est choisi
  useEffect(() => {
    if (!a || a.theme !== "auto") return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const on = () => enregistrer(a);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [a]);
  if (!a) return <p className="muted">Chargement…</p>;

  const set = <K extends keyof A>(k: K, v: A[K]) => { const n = { ...a, [k]: v }; setA(n); enregistrer(n); };

  return (
    <div className="apparence">
      <section className="card">
        <h2>Ambiance</h2>
        <fieldset className="reglage">
          <legend className="sr-only">Ambiance</legend>
          <div className="ambiances">
            {AMBIANCES.map((m) => (
              <label key={m.valeur} className={`ambiance ${a.ambiance === m.valeur ? "on" : ""}`}>
                <input type="radio" name="ambiance" checked={a.ambiance === m.valeur}
                       onChange={() => { const n = { ...a, ambiance: m.valeur, couleur: m.couleur }; setA(n); enregistrer(n); }} />
                <span className="ambiance-apercu" style={{ background: m.fond }} aria-hidden="true">
                  <span style={{ background: m.accent }} />
                </span>
                <b>{m.label}</b>
                <span className="small">{m.texte}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <section className="card">
        <h2>Couleurs</h2>
        {!AMBIANCES_LIBRES.includes(a.ambiance) ? (
          <p className="small muted">Cette ambiance a ses propres couleurs. Choisis Pop ou Calme pour régler le thème et la couleur.</p>
        ) : (<>
        <Groupe cle="theme" titre="Thème" a={a} set={set} choix={[
          { valeur: "auto", label: "Comme mon téléphone" }, { valeur: "clair", label: "Clair" }, { valeur: "sombre", label: "Sombre" },
        ]} />
        <fieldset className="reglage">
          <legend>Couleur principale</legend>
          <div className="reglage-choix">
            {COULEURS.map((c) => (
              <label key={c.valeur} className={`choix pastille ${a.couleur === c.valeur ? "on" : ""}`}>
                <input type="radio" name="couleur" checked={a.couleur === c.valeur} onChange={() => set("couleur", c.valeur)} />
                <span className="rond" style={{ background: c.hex }} aria-hidden="true" />
                <span>{c.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {a.ambiance === "pop" && (
          <Groupe cle="style" titre="Style" aide="Marqué : contours épais et ombres. Doux : plus calme." a={a} set={set} choix={[
            { valeur: "pop", label: "Marqué" }, { valeur: "sobre", label: "Doux" },
          ]} />
        )}
        </>)}
      </section>

      <section className="card">
        <h2>Accessibilité</h2>
        <Groupe cle="texte" titre="Taille du texte" a={a} set={set} choix={[
          { valeur: "normal", label: "Normale" }, { valeur: "grand", label: "Grande" }, { valeur: "tres-grand", label: "Très grande" },
        ]} />
        <Groupe cle="contraste" titre="Contraste" aide="Renforce les bordures et assombrit les textes secondaires." a={a} set={set} choix={[
          { valeur: "normal", label: "Normal" }, { valeur: "eleve", label: "Élevé" },
        ]} />
        <Groupe cle="police" titre="Police" aide="La police lisible distingue mieux les lettres (utile en cas de dyslexie ou de fatigue visuelle)." a={a} set={set} choix={[
          { valeur: "normale", label: "Normale" }, { valeur: "lisible", label: "Très lisible" },
        ]} />
        <Groupe cle="animations" titre="Animations" aide="« Auto » suit le réglage de ton appareil." a={a} set={set} choix={[
          { valeur: "auto", label: "Auto" }, { valeur: "reduites", label: "Réduites" },
        ]} />
      </section>

      <div className="apercu card" aria-hidden="true">
        <span className="pill">Aperçu</span>
        <b className="apercu-titre">Assistant·e marketing digital</b>
        <span className="muted small">Exemple de carte avec tes réglages</span>
        <span className="btn primary">Je postule</span>
      </div>

      <button type="button" className="btn block" onClick={() => { setA(DEFAUT); enregistrer(DEFAUT); }}>Revenir aux réglages d&apos;origine</button>
      <p className="small muted center">Ces réglages restent sur cet appareil.</p>
    </div>
  );
}
