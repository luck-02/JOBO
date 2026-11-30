import type { Metadata } from "next";

export const metadata: Metadata = { title: "Mentions légales" };

const MENTIONS: [string, string][] = [
  ["Éditeur", "[NOM DE L'ÉDITEUR À COMPLÉTER]"],
  ["Adresse", "[ADRESSE À COMPLÉTER]"],
  ["Directeur de publication", "[DIRECTEUR DE PUBLICATION À COMPLÉTER]"],
  ["Contact", "[E-MAIL DE CONTACT À COMPLÉTER]"],
  ["Hébergeur", "[HÉBERGEUR À CONFIRMER : Vercel (front) / Render (API), raison sociale et adresse]"],
];

export default function MentionsLegales() {
  return (
    <>
      <section className="card">
        <h1>Mentions légales</h1>
        <p className="muted small" style={{ margin: 0 }}>
          Informations sur l'éditeur et l'hébergement de l'appli.
        </p>
      </section>
      <section className="card">
        <dl className="fiche">
          {MENTIONS.map(([k, v]) => (
            <div key={k} style={{ display: "contents" }}>
              <dt>{k}</dt>
              <dd>
                <strong>{v}</strong>
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="card">
        <p className="small" style={{ margin: 0 }}>
          Pour savoir comment tes données sont utilisées, lis la{" "}
          <a href="/confidentialite">politique de confidentialité</a>.
        </p>
      </section>
    </>
  );
}
