import Link from "next/link";
import Icon, { type IconName } from "./Icon";

const RACCOURCIS: { href: string; titre: string; texte: string; icon: IconName; teinte: string }[] = [
  { href: "/conseils/orientation", titre: "Que faire plus tard ?", texte: "Le quiz en 2 minutes", icon: "boussole", teinte: "jaune" },
  { href: "/suivi", titre: "Mes candidatures", texte: "Favoris, brouillons, relances", icon: "suivi", teinte: "violet" },
  { href: "/offres-passees", titre: "Offres passées", texte: "Tu peux en repêcher", icon: "corbeille", teinte: "corail" },
  { href: "/conseils/aides", titre: "Aides jeunes", texte: "Ce à quoi tu as droit", icon: "aides", teinte: "vert" },
];

export default function Raccourcis() {
  return (
    <div className="shortcuts">
      {RACCOURCIS.map((r) => (
        <Link key={r.href} href={r.href} className={`shortcut t-${r.teinte}`}>
          <span className="shortcut-icon"><Icon name={r.icon} /></span>
          <b>{r.titre}</b>
          <span className="small">{r.texte}</span>
        </Link>
      ))}
    </div>
  );
}
