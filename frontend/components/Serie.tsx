"use client";
import { useEffect, useState } from "react";
import { serie } from "../lib/habitudes";

// Série de jours actifs, version bienveillante : pas de perte affichée, un jour de repos autorisé.
export default function Serie() {
  const [s, setS] = useState<{ jours: number; aujourdhui: boolean } | null>(null);
  useEffect(() => { setS(serie()); }, []);
  if (!s) return null;
  const texte = s.jours === 0 ? "Lance ta série : une action aujourd'hui"
    : s.aujourdhui ? `${s.jours} jour${s.jours > 1 ? "s" : ""} d'affilée` : `${s.jours} jour${s.jours > 1 ? "s" : ""} : une action aujourd'hui pour continuer`;
  return (
    <span className="serie" title="Un jour sans action ne casse pas ta série : tu as droit au repos.">
      <span aria-hidden="true">🔥</span>{texte}
    </span>
  );
}
