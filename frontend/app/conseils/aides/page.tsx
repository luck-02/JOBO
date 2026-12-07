"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { guide, type Aide } from "../../../lib/api";

export default function Aides() {
  const [as, setAs] = useState<Aide[] | null>(null);
  useEffect(() => { guide.aides().then(setAs).catch(() => setAs([])); }, []);
  return (
    <>
      <Link href="/conseils" className="btn ghost">← Accompagnement</Link>
      <h1>Aides jeunes</h1>
      <p className="small muted">Les conditions changent : vérifie toujours sur le site officiel avant de demander.</p>
      {as === null ? <p className="muted">Chargement…</p> : as.map((a) => (
        <a key={a.nom} href={a.url} target="_blank" rel="noreferrer" className="card">
          <div className="offer-title">{a.nom} ↗</div>
          <span className="small">{a.ce_que_ca_apporte}</span>
          <div className="meta"><span>Pour : {a.pour_qui}</span></div>
        </a>
      ))}
      <Link href="/conseils/associations" className="btn">Trouver une structure pour m&apos;accompagner</Link>
    </>
  );
}
