import Link from "next/link";
import Fil from "../../components/Fil";
import Gardes from "../../components/Gardes";
import Motivation from "../../components/Motivation";
import Parcours from "../../components/Parcours";
import Raccourcis from "../../components/Raccourcis";
import Serie from "../../components/Serie";
import Stories from "../../components/Stories";

export const metadata = { title: "Pour moi – TraverseLaRue" };

const RUBRIQUES = [
  { href: "/conseils/articles", icon: "📝", titre: "Blog", texte: "Candidater, trouver une alternance, LinkedIn, entretien, relance." },
  { href: "/conseils/orientation", icon: "🧭", titre: "Que faire plus tard ?", texte: "Un quiz visuel pour trouver des pistes de métiers." },
  { href: "/conseils/metiers", icon: "🧰", titre: "Fiches métiers", texte: "Missions, qualités, formations pour y arriver." },
  { href: "/conseils/formations", icon: "🎓", titre: "Écoles et formations", texte: "BTS, BUT, licence pro… ce que c'est, comment y entrer." },
  { href: "/conseils/engagement", icon: "🙌", titre: "Engagement", texte: "Bénévolat, mentorat, associations : agir et gagner en expérience." },
  { href: "/conseils/associations", icon: "🤝", titre: "Associations et mentorat", texte: "Des structures gratuites pour t'aider, et des mentors." },
  { href: "/conseils/aides", icon: "🎟️", titre: "Aides jeunes", texte: "Les dispositifs auxquels tu as peut-être droit." },
];

// « Pour moi » (ex-Conseils) : stories du jour, raccourcis, parcours, fil à découvrir, puis toutes les rubriques.
export default function PourMoi() {
  return (
    <>
      <div className="pourmoi-tete">
        <h1>Pour moi</h1>
        <Serie />
      </div>
      <Stories />
      <Motivation />
      <h2 className="section-title">Raccourcis</h2>
      <Raccourcis />
      <Parcours />
      <h2 className="section-title">À découvrir</h2>
      <Fil />
      <Gardes />
      <h2 className="section-title">Toutes les rubriques</h2>
      <div className="tiles">
        {RUBRIQUES.map((r) => (
          <Link key={r.href} href={r.href} className="card tile">
            <span className="tile-icon" aria-hidden>{r.icon}</span>
            <b>{r.titre}</b>
            <span className="small muted">{r.texte}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
