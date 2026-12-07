"use client";
import { useEffect, useState } from "react";
import { guide } from "../lib/api";

/** Lettre de motivation type : collée ou importée. Sert de modèle de ton pour chaque lettre générée. */
export default function LettreCard({ initiale }: { initiale: string }) {
  const [texte, setTexte] = useState(initiale);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => setTexte(initiale), [initiale]);

  async function run(p: Promise<{ lettre_base: string }>, ok: string) {
    setBusy(true); setMsg("");
    try { setTexte((await p).lettre_base); setMsg(ok); }
    catch (e) { setMsg((e as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <section className="card">
      <h2>Ma lettre de motivation type</h2>
      <p className="muted small">
        Facultatif. On s&apos;en inspire pour garder ton ton dans chaque lettre. Les faits viennent toujours de ton profil.
      </p>
      <textarea value={texte} maxLength={6000} placeholder="Colle ici ta lettre type…" style={{ minHeight: 140 }}
                onChange={(e) => setTexte(e.target.value)} />
      <div className="actions">
        <button type="button" className="btn primary" disabled={busy}
                onClick={() => run(guide.saveLettre(texte), "Lettre enregistrée ✔")}>Enregistrer</button>
        <label className="btn" style={{ color: "inherit" }}>
          Importer (PDF, DOCX)
          <input type="file" accept=".pdf,.docx" hidden disabled={busy}
                 onChange={(e) => { const f = e.target.files?.[0]; if (f) run(guide.uploadLettre(f), "Lettre importée ✔"); }} />
        </label>
        {texte && (
          <button type="button" className="btn ghost danger" disabled={busy}
                  onClick={() => run(guide.saveLettre(""), "Lettre supprimée")}>Supprimer</button>
        )}
      </div>
      {msg && <p className="small">{msg}</p>}
    </section>
  );
}
