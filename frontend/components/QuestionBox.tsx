"use client";
import type { Question } from "../lib/api";

// Réponse à une question : choix cliqués + texte (précision, ou réponse libre si « Autre »).
export type Choice = { sel: string[]; autre: boolean; texte: string };
export const VIDE: Choice = { sel: [], autre: false, texte: "" };

export function toText(c: Choice | undefined): string {
  if (!c) return "";
  const texte = c.texte.trim();
  if (c.autre) return [...c.sel, texte].filter(Boolean).join(", ");
  return c.sel.join(", ") + (c.sel.length && texte ? ` : ${texte}` : texte);
}

// Une question à la fois, comme un encart à choix : on clique, ou on écrit dans « Autre ».
// onPicked : appelé quand un choix unique est cliqué (le quiz passe alors à la question suivante).
// sansEntete : le quiz affiche lui-même le numéro et la catégorie.
export default function QuestionBox({ q, num, total, value, onChange, onPicked, sansEntete = false }: {
  q: Question; num: number; total: number; value: Choice; onChange: (v: Choice) => void;
  onPicked?: () => void; sansEntete?: boolean;
}) {
  const sansChoix = q.options.length === 0;
  function pick(opt: string) {
    if (q.multiple) {
      const sel = value.sel.includes(opt) ? value.sel.filter((s) => s !== opt) : [...value.sel, opt];
      onChange({ ...value, sel });
    } else {
      const deselect = value.sel[0] === opt;
      onChange(deselect ? VIDE : { sel: [opt], autre: false, texte: value.autre ? "" : value.texte });
      if (!deselect) onPicked?.();
    }
  }
  function autre() {
    if (q.multiple) onChange({ ...value, autre: !value.autre });
    else onChange(value.autre ? VIDE : { sel: [], autre: true, texte: "" });
  }
  const showTexte = sansChoix || value.autre || value.sel.length > 0;
  return (
    <div className="qbox">
      <div className="qbox-head">
        {!sansEntete && <span className="small muted">Question {num}/{total}{q.multiple && " · plusieurs choix possibles"}</span>}
        <div className="qbox-title" id={`q-${q.id}`}>{q.question}</div>
        {sansEntete && q.multiple && <span className="small muted">Plusieurs choix possibles</span>}
      </div>
      {!sansChoix && (
        <div className="opts" role={q.multiple ? "group" : "radiogroup"} aria-labelledby={`q-${q.id}`}>
          {q.options.map((opt, i) => {
            const on = value.sel.includes(opt);
            return (
              <button key={opt} type="button" role={q.multiple ? "checkbox" : "radio"} aria-checked={on}
                      className={`opt${on ? " on" : ""}`} onClick={() => pick(opt)}>
                <span className={`mark${q.multiple ? " sq" : ""}`} aria-hidden="true">{on ? "✓" : i + 1}</span>{opt}
              </button>
            );
          })}
          <button type="button" role={q.multiple ? "checkbox" : "radio"} aria-checked={value.autre}
                  className={`opt${value.autre ? " on" : ""}`} onClick={autre}>
            <span className={`mark${q.multiple ? " sq" : ""}`} aria-hidden="true">{value.autre ? "✓" : "✎"}</span>Autre, je l&apos;écris…
          </button>
        </div>
      )}
      {showTexte && (
        <textarea className="qbox-text" maxLength={600} value={value.texte}
                  autoFocus={value.autre} onChange={(e) => onChange({ ...value, texte: e.target.value })}
                  placeholder={sansChoix || value.autre
                    ? (q.exemple ? `Ta réponse. Ex. : ${q.exemple}` : "Ta réponse")
                    : (q.exemple ? `Préciser (facultatif). Ex. : ${q.exemple}` : "Préciser (facultatif)")} />
      )}
    </div>
  );
}

