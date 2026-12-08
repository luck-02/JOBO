// Petites habitudes gardées sur l'appareil (localStorage) : série de jours actifs, contenus gardés, stories vues.
// Garde-fous : la série compte les actions utiles (pas les ouvertures d'appli), un jour sans action ne la casse
// pas (jour de repos), et rien n'est envoyé au serveur.

const CLE_JOURS = "tlr-jours";
const CLE_GARDES = "tlr-gardes";
const CLE_VUES = "tlr-stories-vues";

export const aujourdhui = () => new Date().toISOString().slice(0, 10);

function lireJson<T>(cle: string, defaut: T): T {
  try { return JSON.parse(localStorage.getItem(cle) || "") as T; } catch { return defaut; }
}

/** À appeler après une action utile (swipe, réponse, story lue). */
export function noterActivite() {
  const jours = lireJson<string[]>(CLE_JOURS, []);
  const j = aujourdhui();
  if (!jours.includes(j)) localStorage.setItem(CLE_JOURS, JSON.stringify([...jours, j].slice(-60)));
}

/** Série de jours : un seul jour sans action entre deux jours actifs ne casse pas la série. */
export function serie(): { jours: number; aujourdhui: boolean } {
  const set = new Set(lireJson<string[]>(CLE_JOURS, []));
  const jour = (d: Date) => d.toISOString().slice(0, 10);
  const d = new Date();
  const actifAujourdhui = set.has(jour(d));
  if (!actifAujourdhui) d.setDate(d.getDate() - 1);
  let n = 0; let trous = 0;
  for (let i = 0; i < 60; i++) {
    if (set.has(jour(d))) { n++; trous = 0; } else if (++trous > 1) break;
    d.setDate(d.getDate() - 1);
  }
  return { jours: n, aujourdhui: actifAujourdhui };
}

export type Garde = { id: string; titre: string; lien: string; type: string };
export const gardes = () => lireJson<Garde[]>(CLE_GARDES, []);
export function basculerGarde(g: Garde): boolean {
  const liste = gardes();
  const deja = liste.some((x) => x.id === g.id);
  localStorage.setItem(CLE_GARDES, JSON.stringify(deja ? liste.filter((x) => x.id !== g.id) : [g, ...liste].slice(0, 50)));
  return !deja;
}

export function storiesVues(): string[] {
  const v = lireJson<{ jour: string; ids: string[] }>(CLE_VUES, { jour: "", ids: [] });
  return v.jour === aujourdhui() ? v.ids : [];
}
export function marquerVue(id: string) {
  const ids = storiesVues();
  if (!ids.includes(id)) localStorage.setItem(CLE_VUES, JSON.stringify({ jour: aujourdhui(), ids: [...ids, id] }));
}

/** Choix stable pour la journée (le même contenu toute la journée, un autre demain). */
export function duJour<T>(liste: T[], sel = 0): T | undefined {
  if (!liste.length) return undefined;
  const n = Number(aujourdhui().replace(/-/g, "")) + sel;
  return liste[n % liste.length];
}
