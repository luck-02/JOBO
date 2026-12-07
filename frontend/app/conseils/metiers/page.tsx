"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { guide, type Metier } from "../../../lib/api";

export default function Metiers() {
  const [ms, setMs] = useState<Metier[] | null>(null);
  const [domaine, setDomaine] = useState("");
  const [ouvert, setOuvert] = useState("");
  useEffect(() => {
    guide.metiers().then(setMs).catch(() => setMs([]));
    setOuvert(decodeURIComponent(window.location.hash.slice(1)));
  }, []);
  useEffect(() => { if (ouvert) document.getElementById(ouvert)?.scrollIntoView({ block: "start" }); }, [ouvert, ms]);
  if (!ms) return <p className="muted">Chargement…</p>;
  const domaines = [...new Set(ms.map((m) => m.domaine))].sort();
  return (
    <>
      <Link href="/conseils" className="btn ghost">← Accompagnement</Link>
      <h1>Fiches métiers</h1>
      <p className="small muted">Pas d&apos;idée ? <Link href="/conseils/orientation">Fais le quiz d&apos;orientation</Link>.</p>
      <div className="chips">
        {["", ...domaines].map((d) => (
          <button key={d} className={`chip ${domaine === d ? "on" : ""}`} onClick={() => setDomaine(d)}>{d || "Tous"}</button>
        ))}
      </div>
      {ms.filter((m) => !domaine || m.domaine === domaine).map((m) => (
        <details key={m.slug} id={m.slug} className="card" open={ouvert === m.slug}>
          <summary className="offer-title" style={{ cursor: "pointer" }}>{m.titre}</summary>
          <p className="small muted">{m.domaine} · {m.resume}</p>
          <h3>Ce que tu fais</h3>
          <ul className="points">{m.missions.map((x) => <li key={x}>{x}</li>)}</ul>
          <h3>Qualités utiles</h3>
          <div className="kws">{m.qualites.map((x) => <span key={x} className="kw">{x}</span>)}</div>
          <h3>Pour y arriver</h3>
          <ul className="points">{m.formations.map((x) => <li key={x}>{x}</li>)}</ul>
          <p className="small muted">
            Salaires et débouchés détaillés : <a href="https://www.onisep.fr/metiers" target="_blank" rel="noreferrer">ONISEP</a>.
          </p>
          <Link href="/" className="btn primary">Voir des offres</Link>
        </details>
      ))}
    </>
  );
}
