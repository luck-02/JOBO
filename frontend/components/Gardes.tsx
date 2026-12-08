"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { gardes, type Garde } from "../lib/habitudes";

// Ce que tu as gardé depuis le fil (comme des favoris), sur cet appareil.
export default function Gardes() {
  const [liste, setListe] = useState<Garde[]>([]);
  useEffect(() => {
    const maj = () => setListe(gardes());
    maj();
    window.addEventListener("focus", maj);
    const t = setInterval(maj, 1500);
    return () => { window.removeEventListener("focus", maj); clearInterval(t); };
  }, []);
  if (!liste.length) return null;
  return (
    <details className="card gardes">
      <summary><b>★ Gardés ({liste.length})</b></summary>
      <ul className="list">
        {liste.map((g) => (
          <li key={g.id}><Link href={g.lien}>{g.titre}</Link> <span className="small muted">· {g.type}</span></li>
        ))}
      </ul>
    </details>
  );
}
