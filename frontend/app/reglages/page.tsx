import Link from "next/link";
import Apparence from "../../components/Apparence";

export const metadata = { title: "Apparence et accessibilité – TraverseLaRue" };

export default function Reglages() {
  return (
    <>
      <Link href="/profil" className="btn ghost small">← Profil</Link>
      <h1>Apparence et accessibilité</h1>
      <p className="muted">Choisis tes couleurs et rends l&apos;appli confortable pour toi.</p>
      <Apparence />
    </>
  );
}
