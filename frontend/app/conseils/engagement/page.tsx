import Link from "next/link";

export const metadata = { title: "Engagement – TraverseLaRue" };

// Rubrique « Engagement » de Pour moi : bénévolat, mentorat, associations. Les fiches (AFEV, etc.) arrivent avec
// le contenu des associations ; en attendant, la page renvoie vers l'annuaire.
export default function Engagement() {
  return (
    <>
      <Link href="/conseils" className="btn ghost">← Pour moi</Link>
      <h1>Engagement</h1>
      <p className="muted">S&apos;engager dans une association, devenir mentor ou bénévole : ça aide les autres, et ça se raconte
        très bien dans un CV ou en entretien.</p>
      <Link href="/conseils/associations" className="card tile">
        <span className="tile-icon" aria-hidden>🤝</span>
        <b>Associations et mentorat</b>
        <span className="small muted">Trouve une structure près de chez toi.</span>
      </Link>
    </>
  );
}
