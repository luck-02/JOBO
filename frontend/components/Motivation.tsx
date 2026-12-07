"use client";
import { useEffect, useState } from "react";
import { guide } from "../lib/api";

/** Petit message de motivation, le même toute la journée. */
export default function Motivation({ moment = "jour" }: { moment?: string }) {
  const [texte, setTexte] = useState("");
  useEffect(() => { guide.motivation(moment).then((m) => setTexte(m.texte)).catch(() => {}); }, [moment]);
  if (!texte) return null;
  return <p className="motivation" role="status"><span aria-hidden>💪</span> {texte}</p>;
}
