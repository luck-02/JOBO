import type { Metadata } from "next";

export const metadata: Metadata = { title: "Politique de confidentialité" };

type Bloc = { titre: string; points: string[] };

const BLOCS: Bloc[] = [
  {
    titre: "Données collectées",
    points: [
      "Ton e-mail de connexion.",
      "Ton CV et ton profil (formation, expériences, compétences).",
      "Les offres que tu swipes (postuler, passer, favori) et tes préférences.",
      "Le suivi de tes candidatures (statuts, dates, notes).",
      "Ton adresse IP, pour appliquer les quotas d'utilisation.",
    ],
  },
  {
    titre: "Finalités",
    points: [
      "Te proposer des offres adaptées à ton profil.",
      "Générer ton CV et ta lettre sur mesure, et calculer le score ATS.",
      "Suivre tes candidatures et te rappeler les relances.",
      "Limiter les abus grâce aux quotas.",
    ],
  },
  {
    titre: "Base légale",
    points: ["L'exécution du service que tu utilises (article 6.1.b du RGPD)."],
  },
  {
    titre: "Hébergement",
    points: ["Tes données sont hébergées dans l'Union européenne, chez Supabase."],
  },
  {
    titre: "Sous-traitants",
    points: [
      "Supabase : comptes et base de données.",
      "Anthropic : rédaction par IA des CV et lettres. Le contenu de ton profil et de l'offre lui est envoyé pour cette rédaction.",
    ],
  },
  {
    titre: "Durée de conservation",
    points: [
      "Tant que ton compte existe.",
      "Les offres passées sont gardées 30 jours.",
      "Les données d'invité sont supprimées, ou rattachées à ton compte quand tu te connectes.",
    ],
  },
  {
    titre: "Tes droits",
    points: [
      "Tu peux accéder à tes données, les exporter et les supprimer.",
      "Dans l'onglet Profil : bouton « Exporter mes données » et bouton « Supprimer mon compte ».",
      "Tu peux aussi saisir la CNIL si tu estimes que tes droits ne sont pas respectés.",
    ],
  },
];

export default function Confidentialite() {
  return (
    <>
      <section className="card">
        <h1>Politique de confidentialité</h1>
        <p className="muted small" style={{ margin: 0 }}>
          Ce qu'on fait de tes données, en bref. On collecte le minimum nécessaire au service.
        </p>
      </section>
      {BLOCS.map((b) => (
        <section key={b.titre} className="card">
          <h2>{b.titre}</h2>
          <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.5 }}>
            {b.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </section>
      ))}
      <section className="card">
        <h2>Contact</h2>
        <p style={{ margin: 0 }}>
          Pour toute question sur tes données : <strong>[E-MAIL DE CONTACT À COMPLÉTER]</strong>
        </p>
      </section>
    </>
  );
}
