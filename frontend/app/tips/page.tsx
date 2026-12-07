type Fiche = { titre: string; intro: string; conseils: string[] };

const FICHES: Fiche[] = [
  {
    titre: "Préparer un entretien",
    intro: "Arrive en connaissant l'entreprise, le poste et ce que tu veux dire.",
    conseils: [
      "Relis l'offre et souligne les trois compétences qui reviennent le plus.",
      "Prépare un exemple concret de ton parcours pour chacune de ces compétences.",
      "Renseigne-toi sur l'entreprise : activité, produits, actualité récente.",
      "Entraîne-toi à te présenter en deux minutes, à voix haute.",
      "Note deux ou trois questions à poser sur l'équipe ou les missions.",
      "Vérifie la veille l'heure, le lieu ou le lien de visio, et ton matériel.",
    ],
  },
  {
    titre: "Optimiser son LinkedIn",
    intro: "Ton profil doit dire en un coup d'œil ce que tu cherches.",
    conseils: [
      "Mets une photo nette, de face, sur un fond simple.",
      "Écris un titre clair : ta formation et le stage ou l'alternance que tu cherches.",
      "Rédige un résumé court : ce que tu sais faire et ce qui t'intéresse.",
      "Détaille tes expériences et projets avec ce que tu as réellement fait.",
      "Ajoute les compétences citées dans les offres qui te correspondent.",
      "Active l'option qui indique aux recruteurs que tu es disponible.",
    ],
  },
  {
    titre: "Améliorer son CV pour les ATS",
    intro: "Les logiciels de tri lisent ton CV avant un humain : rends-le lisible.",
    conseils: [
      "Garde une seule colonne, sans tableau ni zone de texte.",
      "Utilise des titres de section classiques : Expériences, Formation, Compétences.",
      "Reprends les mots-clés exacts de l'offre quand ils décrivent vraiment ton profil.",
      "Évite de mettre des informations importantes dans des images ou des icônes.",
      "Envoie un PDF dont le texte se sélectionne, et tiens sur une page.",
    ],
  },
  {
    titre: "Demander une recommandation",
    intro: "Une recommandation se prépare : facilite la tâche à la personne.",
    conseils: [
      "Choisis quelqu'un qui t'a vu travailler : tuteur, enseignant, responsable.",
      "Demande poliment, assez tôt, et accepte un refus sans insister.",
      "Rappelle le contexte : la mission, la période, ce que tu as fait.",
      "Précise à quoi elle servira et les qualités utiles pour ce poste.",
      "Remercie la personne, puis tiens-la au courant de la suite.",
    ],
  },
  {
    titre: "Réussir ses premières semaines en entreprise",
    intro: "Les débuts servent à comprendre, à observer et à te faire connaître.",
    conseils: [
      "Arrive à l'heure et repère tôt les horaires et les usages de l'équipe.",
      "Prends des notes : outils, noms, process, consignes.",
      "Pose tes questions, en les regroupant quand c'est possible.",
      "Fixe un point régulier avec ton tuteur pour faire le bilan.",
      "Termine ce que tu commences, et préviens tôt si tu bloques.",
      "Présente-toi aux personnes avec qui tu vas travailler.",
    ],
  },
];

export default function Tips() {
  return (
    <>
      <section className="card">
        <h2>Tips</h2>
        <p className="muted small" style={{ margin: 0 }}>
          Des fiches courtes pour avancer dans ta recherche. Touche une fiche pour l'ouvrir.
        </p>
      </section>
      {FICHES.map((f) => (
        <details key={f.titre} className="card">
          <summary style={{ fontWeight: 700, cursor: "pointer" }}>{f.titre}</summary>
          <p className="muted small">{f.intro}</p>
          <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.5 }}>
            {f.conseils.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </details>
      ))}
    </>
  );
}
