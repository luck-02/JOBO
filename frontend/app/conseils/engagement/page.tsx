import Link from "next/link";

export const metadata = { title: "Engagement – TraverseLaRue" };

// Rubrique « Engagement » de Pour moi : renvoie vers l'annuaire filtré « S'engager » et l'article du blog.
export default function Engagement() {
  return (
    <>
      <Link href="/conseils" className="btn ghost">← Pour moi</Link>
      <h1>Engagement</h1>
      <p className="muted">S&apos;engager dans une association, devenir mentor ou bénévole : ça aide les autres, et ça se raconte
        très bien dans un CV ou en entretien.</p>
      <div className="tiles">
        <Link href="/conseils/associations?besoin=engagement" className="card tile">
          <span className="tile-icon" aria-hidden>🙌</span>
          <b>Où s&apos;engager</b>
          <span className="small muted">Associations, mentorat, service civique.</span>
        </Link>
        <Link href="/conseils/articles/s-engager" className="card tile">
          <span className="tile-icon" aria-hidden>📝</span>
          <b>Pourquoi s&apos;engager</b>
          <span className="small muted">Ce que ça t&apos;apporte, et comment le valoriser.</span>
        </Link>
      </div>
    </>
  );
}
