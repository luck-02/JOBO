import Link from "next/link";
import Motivation from "../../components/Motivation";
import Parcours from "../../components/Parcours";

const RUBRIQUES = [
  { href: "/conseils/orientation", icon: "🧭", titre: "Que faire plus tard ?", texte: "Un quiz visuel pour trouver des pistes de métiers." },
  { href: "/conseils/metiers", icon: "🧰", titre: "Fiches métiers", texte: "Missions, qualités, formations pour y arriver." },
  { href: "/conseils/formations", icon: "🎓", titre: "Écoles et formations", texte: "BTS, BUT, licence pro… ce que c'est, comment y entrer." },
  { href: "/conseils/articles", icon: "📝", titre: "Conseils", texte: "CV, lettre, entretien, relance, moral." },
  { href: "/conseils/associations", icon: "🤝", titre: "Associations et mentorat", texte: "Des structures gratuites pour t'aider, et des mentors." },
  { href: "/conseils/aides", icon: "🎟️", titre: "Aides jeunes", texte: "Les dispositifs auxquels tu as peut-être droit." },
];

export default function Conseils() {
  return (
    <>
      <Motivation />
      <Parcours />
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
