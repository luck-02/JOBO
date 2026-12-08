"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon, { type IconName } from "./Icon";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Offres", icon: "offres" },
  { href: "/suivi", label: "Suivi", icon: "suivi" },
  { href: "/conseils", label: "Pour moi", icon: "conseils" },
  { href: "/profil", label: "Profil", icon: "profil" },
];

// Sur ordinateur, la même barre devient un menu latéral avec des raccourcis vers toutes les fonctions.
const RACCOURCIS: { href: string; label: string; icon: IconName }[] = [
  { href: "/?vue=liste", label: "Chercher une offre", icon: "liste" },
  { href: "/?ajouter=1", label: "Coller un lien d'offre", icon: "lien" },
  { href: "/offres-passees", label: "Offres passées", icon: "corbeille" },
  { href: "/conseils/orientation", label: "Quiz : que faire plus tard ?", icon: "boussole" },
  { href: "/conseils/metiers", label: "Fiches métiers", icon: "metier" },
  { href: "/conseils/aides", label: "Aides pour les jeunes", icon: "aides" },
  { href: "/reglages", label: "Apparence et accessibilité", icon: "reglages" },
];

export default function BottomNav() {
  const path = usePathname();
  return (
    <nav className="bottomnav" aria-label="Navigation principale">
      <Link href="/" className="nav-logo" aria-label="TraverseLaRue, accueil">traverse<span>la rue</span></Link>
      {TABS.map((t) => {
        const active = t.href === "/" ? path === "/" || path.startsWith("/offres") : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className={`nav-tab ${active ? "active" : ""}`} aria-current={active ? "page" : undefined}>
            <Icon name={t.icon} />
            {t.label}
          </Link>
        );
      })}
      <div className="nav-extra">
        <span className="nav-extra-title">Raccourcis</span>
        {RACCOURCIS.map((r) => (
          <Link key={r.href} href={r.href}><Icon name={r.icon} size={18} />{r.label}</Link>
        ))}
      </div>
    </nav>
  );
}
